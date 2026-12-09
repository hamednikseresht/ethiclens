import { num } from './settings.js';

/**
 * Generic client for any OpenAI-compatible API (NVIDIA, OpenAI, OpenRouter, …).
 * The provider arrives as { label, base_url, api_key }.
 */

function endpoint(provider, path) {
  const base = String(provider?.base_url || '').replace(/\/+$/, '');
  if (!base) {
    const e = new Error(`آدرس پایه برای «${provider?.label || 'ارائه‌دهنده'}» تنظیم نشده است.`);
    e.code = 'NO_BASE_URL';
    throw e;
  }
  return `${base}${path}`;
}

function requireKey(provider) {
  const key = provider?.api_key || '';
  if (!key) {
    const e = new Error(`کلید API برای «${provider?.label || 'ارائه‌دهنده'}» تنظیم نشده است. از پنل مدیریت آن را وارد کنید.`);
    e.code = 'NO_API_KEY';
    throw e;
  }
  return key;
}

/* ==========================================================================
   Parameter compatibility across model generations
   --------------------------------------------------------------------------
   The newer OpenAI families (GPT-5 and the o series) want
   max_completion_tokens instead of max_tokens, and reject a custom
   temperature/top_p. Two layers of defence:
     1. an initial guess from the model name, so the first request is right
     2. automatic adaptation after a 400, so future models work too
   ========================================================================== */

/** Models that require max_completion_tokens instead of max_tokens */
const NEW_PARAM_STYLE = /(^|\/)(o[1-9](-|$|\d)|gpt-5|gpt-4\.5)/i;

/** Models that accept only the default temperature */
const FIXED_SAMPLING = /(^|\/)(o[1-9](-|$|\d)|gpt-5)/i;

/**
 * Models that spend part of the token ceiling on hidden reasoning.
 *
 * Deliberately separate from NEW_PARAM_STYLE, because the two properties do
 * not travel together. The OpenAI reasoning families want
 * max_completion_tokens AND bill their thinking to it, so treating the two as
 * one thing worked for a while. DeepSeek breaks that: it takes plain
 * max_tokens, accepts a custom temperature — and still charges reasoning
 * against the same ceiling.
 *
 * Measured on deepseek-v4-flash with the real analysis prompt: 10,451
 * completion tokens, of which 6,153 were reasoning. Nearly sixty percent of
 * the budget went to thinking the user never sees. Against a 12,000 ceiling
 * that leaves very little room, and a heavier dilemma runs past it — the
 * answer is then cut mid-sentence with finish_reason "length" and the
 * analysis arrives missing its last blocks.
 */
const REASONING_MODELS = /(^|\/)(o[1-9](-|$|\d)|gpt-5|deepseek-(v[4-9]|reasoner)|qwq|deepthink)/i;

function buildBody({ model, messages, overrides, stream, quirks = {} }) {
  const maxTokens = overrides.max_tokens ?? num('max_tokens', 4096);
  const body = { model, messages };

  if (stream) {
    body.stream = true;
    // OpenAI reports no usage at all on a stream unless this is asked for,
    // which meant every OpenAI analysis was stored with zero tokens — and a
    // user on OpenAI never consumed their monthly tier allowance. NVIDIA
    // sends usage either way and accepts the option, so it is sent to
    // everyone; a provider that rejects it is handled by the retry below.
    if (!quirks.noStreamOptions) body.stream_options = { include_usage: true };
  }

  // The headroom follows whether the model reasons, not which parameter name
  // it wants — those are independent, and conflating them left DeepSeek with
  // no allowance at all.
  const reasons = quirks.reasoning ?? REASONING_MODELS.test(model);
  const ceiling = reasons
    ? maxTokens + (overrides.reasoning_headroom ?? num('reasoning_headroom', 4000))
    : maxTokens;

  const useCompletionTokens = quirks.completionTokens ?? NEW_PARAM_STYLE.test(model);
  if (useCompletionTokens) body.max_completion_tokens = ceiling;
  else body.max_tokens = ceiling;

  const fixedSampling = quirks.fixedSampling ?? FIXED_SAMPLING.test(model);
  if (!fixedSampling) {
    body.temperature = overrides.temperature ?? num('temperature', 0.6);
    body.top_p = overrides.top_p ?? num('top_p', 0.95);
  }
  return body;
}

/** Work out from the service's error text which parameter it objected to */
function quirksFromError(detail, current = {}) {
  const text = String(detail || '').toLowerCase();
  const next = { ...current };
  let changed = false;

  if (/max_tokens.*not supported|use ['"]?max_completion_tokens|unsupported parameter: ['"]?max_tokens/.test(text)
      && !current.completionTokens) {
    next.completionTokens = true;
    changed = true;
  }
  if (/(temperature|top_p).*(not supported|unsupported|does not support)/.test(text)
      && !current.fixedSampling) {
    next.fixedSampling = true;
    changed = true;
  }
  if (/stream_options/.test(text) && !current.noStreamOptions) {
    next.noStreamOptions = true;
    changed = true;
  }
  return changed ? next : null;
}

/**
 * Send the request; if the service complains about a parameter, retry once
 * with corrected parameters.
 */
async function postChat({ provider, key, model, messages, overrides, stream, signal, timeoutMs }) {
  let quirks = {};

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(endpoint(provider, '/chat/completions'), {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        ...(stream ? { 'Accept': 'text/event-stream' } : {})
      },
      body: JSON.stringify(buildBody({ model, messages, overrides, stream, quirks })),
      signal: signal ?? (timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined)
    });

    if (res.ok && (!stream || res.body)) return res;

    const detail = await res.text().catch(() => '');

    // Is this something a parameter change could fix?
    if (res.status === 400 && attempt === 0) {
      const adjusted = quirksFromError(detail, quirks);
      if (adjusted) {
        quirks = adjusted;
        console.warn(`[llm] "${model}" wants different parameters — retrying`,
                     JSON.stringify(quirks));
        continue;
      }
    }

    const err = new Error(upstreamMessage(res.status, detail, provider));
    err.status = res.status;
    err.detail = detail.slice(0, 800);
    throw err;
  }
}

/**
 * Streaming chat/completions call.
 * onDelta(text) fires for each chunk of text.
 * Returns { text, usage, finishReason }.
 */
export async function streamChat({ provider, messages, model, signal, onDelta, overrides = {} }) {
  const key = requireKey(provider);
  const res = await postChat({ provider, key, model, messages, overrides, stream: true, signal });

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '', text = '', usage = null, finishReason = null;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let idx;
      while ((idx = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') continue;

        let json;
        try { json = JSON.parse(payload); } catch { continue; }

        const choice = json.choices?.[0];
            // Some reasoning models put the text in reasoning_content instead
        const delta = choice?.delta?.content ?? choice?.text ?? '';
        if (delta) { text += delta; onDelta?.(delta); }
        if (choice?.finish_reason) finishReason = choice.finish_reason;
        if (json.usage) usage = json.usage;
      }
    }
  } catch (err) {
    // Hand the tokens already received back so the analysis row can be stored
    // as partial instead of error-with-no-text. The caller decides whether
    // that is a 499 (client gone) or a Gaps screen (upstream died).
    const aborted = signal?.aborted || err?.name === 'AbortError';
    if (aborted) return { text, usage, finishReason: 'abort' };
    throw err;
  }

  return { text, usage, finishReason };
}

/**
 * Ids that name something other than a chat model.
 *
 * A provider's /models lists everything the account can reach — embeddings,
 * speech, image generation, rerankers. None of them answer /chat/completions,
 * so testing them only spends a request to learn what the name already says.
 * A miss here is harmless: the model is tested like any other and fails.
 */
const NON_CHAT = /embed|whisper|tts|dall-e|moderation|rerank|transcribe|image|audio|realtime|speech|diffusion|sdxl|flux|retriever/i;

export function isChatModel(id) {
  return !NON_CHAT.test(String(id));
}

/** Models available on a given provider account */
export async function listRemoteModels(provider) {
  const key = requireKey(provider);
  const res = await fetch(endpoint(provider, '/models'), {
    headers: { Authorization: `Bearer ${key}` }
  });
  if (!res.ok) throw new Error(upstreamMessage(res.status, await res.text().catch(() => ''), provider));
  const json = await res.json();
  return (json.data || []).map(m => m.id).filter(Boolean).sort();
}

/**
 * Whether one model is on the account, without running it.
 *
 * Reads the model's record from GET /models/{id}, the OpenAI-compatible
 * retrieve call, so nothing is generated and nothing is billed. The time is
 * how long the service took to answer that lookup, not how fast the model
 * writes — the only way to learn that is to run it.
 *
 * Slashes stay unencoded: NVIDIA ids are "vendor/model", and NVIDIA answers
 * 404 to the encoded form. Each segment is still encoded on its own, so an id
 * cannot add a query string or climb out of /models.
 */
export async function checkModel(provider, model, timeoutMs = 15000) {
  const key = requireKey(provider);
  const segments = String(model).split('/');
  if (segments.some(s => !s || s === '.' || s === '..')) {
    const e = new Error('شناسه مدل معتبر نیست.');
    e.code = 'BAD_MODEL_ID';
    throw e;
  }
  const path = segments.map(s => encodeURIComponent(s).replace(/%3A/gi, ':')).join('/');

  const started = Date.now();
  const res = await fetch(endpoint(provider, `/models/${path}`), {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(timeoutMs)
  });
  const latencyMs = Date.now() - started;

  if (!res.ok) {
    const err = new Error(upstreamMessage(res.status, await res.text().catch(() => ''), provider));
    err.status = res.status;
    throw err;
  }
  // A service without the retrieve call can still answer 200 — with a web
  // page, or with the whole list. Only a record naming a model counts.
  const json = await res.json().catch(() => null);
  if (!json?.id) {
    const e = new Error(`«${provider?.label || 'سرویس'}» بررسی تک‌مدل را پشتیبانی نمی‌کند.`);
    e.code = 'NO_RETRIEVE';
    throw e;
  }
  return { latencyMs };
}

/** Quick probe of one model with a small non-streaming request */
export async function pingModel(provider, model, timeoutMs = 45000) {
  const key = requireKey(provider);
  const started = Date.now();

  const res = await postChat({
    provider, key, model,
    messages: [{ role: 'user', content: 'به فارسی فقط یک کلمه بنویس: سالم' }],
    // The old ceiling here was 256, which reasoning models can exhaust before
    // writing anything: o4-mini was measured spending 192 tokens of reasoning
    // on this very prompt. An empty reply then looks like a broken model, so
    // a healthy one would be reported as failing — and `--fix` would disable
    // it. The allowance is generous because nothing is billed for headroom
    // that goes unused.
    overrides: { max_tokens: 256, reasoning_headroom: 2000, temperature: 0 },
    stream: false, timeoutMs
  });

  const latencyMs = Date.now() - started;
  const j = await res.json();
  const reply = (j.choices?.[0]?.message?.content || '').trim();
  const reasoning = j.usage?.completion_tokens_details?.reasoning_tokens ?? 0;

  // An empty reply is worth distinguishing from a refusal or an error: it
  // usually means the budget went entirely to reasoning.
  if (!reply && reasoning) {
    const e = new Error(`مدل «${model}» کل بودجه را صرف استدلال کرد (${reasoning} توکن) و متنی برنگرداند.`);
    e.code = 'REASONING_BUDGET';
    throw e;
  }

  return { latencyMs, reply: reply.slice(0, 120), reasoning };
}

function upstreamMessage(status, detail, provider) {
  const who = provider?.label || 'سرویس';
  let apiMsg = '';
  let quota = false;
  try {
    const j = JSON.parse(detail);
    apiMsg = j?.detail || j?.error?.message || j?.message || '';
    // OpenAI (and compatible APIs) answer an empty balance with 429, the same
    // status as a real rate limit. Telling them apart is the whole point:
    // "try again soon" is wrong advice when the account has no credit.
    quota = /insufficient_quota|credit_balance|billing_hard_limit|exceeded your current quota/i
      .test(`${j?.error?.code || ''} ${j?.error?.type || ''} ${apiMsg}`);
  } catch { /* plain-text response */ }

  if (status === 401 || status === 403) return `کلید API «${who}» نامعتبر یا فاقد دسترسی است.`;
  if (status === 404) return `این مدل روی «${who}» در دسترس نیست؛ شناسه مدل را بررسی کنید.`;
  if (status === 410) return `این مدل روی «${who}» بازنشسته شده است. مدل دیگری انتخاب کنید.`;
  if (quota) return `اعتبار حساب «${who}» تمام شده است. حساب را شارژ کنید یا مدل دیگری انتخاب کنید.`;
  if (status === 429) return `محدودیت نرخ درخواست «${who}» فعال شد. کمی بعد دوباره تلاش کنید.`;
  if (status === 402) return `اعتبار حساب «${who}» کافی نیست.`;
  if (status >= 500) return `سرویس «${who}» موقتاً در دسترس نیست.`;
  return apiMsg ? `${who}: ${apiMsg}` : `خطای سرویس «${who}» (کد ${status}).`;
}
