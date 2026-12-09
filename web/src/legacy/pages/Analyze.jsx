'use client';

import { useState, useEffect, useRef } from 'react';
import { api, streamAnalysis } from '@legacy/lib/api';
import { Button } from '@legacy/components/ui/button';
import { Input } from '@legacy/components/ui/input';
import { Textarea } from '@legacy/components/ui/textarea';
import { Label } from '@legacy/components/ui/label';
import { Alert } from '@legacy/components/ui/alert';
import { Card, CardContent } from '@legacy/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@legacy/components/ui/select';
import { quoteDeck } from '@legacy/lib/quotes';
import { ArrowLeft, ArrowRight, Compass, X, Check, RotateCcw } from 'lucide-react';
import { fa, faDuration } from '@legacy/lib/fa';
import { SAMPLE_DILEMMAS } from '@legacy/lib/samples';
import { LensOctagon } from '@legacy/components/LensOctagon';
import { cacheMeta, isNetworkFailure, readMeta, readResult } from '@legacy/lib/offline';

/**
 * New analysis: a two-step form, then a waiting screen while the model works.
 *
 * The split comes from the mobile handoff — the dilemma alone on step one, the
 * six optional context fields on step two. It replaces a single long form with
 * an expander that most people never opened, which meant most analyses arrived
 * with no context at all.
 *
 * The waiting screen is deliberately not a live transcript. An analysis runs
 * for a minute or more and watching half-formed reasoning scroll past invites
 * reading conclusions the model has not reached yet. It shows progress through
 * the eight lenses instead, with something worth reading while you wait.
 */

const MIN_LEN = 20;
const MAX_LEN = 8000;

const CONTEXT_FIELDS = [
  { key: 'domain',       label: 'حوزه',                    placeholder: 'محیط کار، خانواده، سلامت…' },
  { key: 'stakeholders', label: 'چه کسانی درگیرند؟',        placeholder: 'خودم، همسرم، مدیر، مشتریان…', multiline: true },
  { key: 'options',      label: 'گزینه‌هایی که به آن‌ها فکر کرده‌اید', placeholder: '۱. قبول کنم ۲. رد کنم ۳. گزارش بدهم', multiline: true },
  { key: 'urgency',      label: 'فوریت',                   placeholder: 'همین امروز، چند روز، چند هفته…' },
  { key: 'values',       label: 'ارزش‌ها و محدودیت‌های شخصی', placeholder: 'صداقت برایم از امنیت شغلی مهم‌تر است، ولی…', multiline: true }
];

function formFromAnalysis(a) {
  const ctx = a?.context && typeof a.context === 'object' ? a.context : {};
  return {
    dilemma: a.dilemma || '',
    domain: ctx.domain || '',
    stakeholders: ctx.stakeholders || '',
    options: ctx.options || '',
    urgency: ctx.urgency || '',
    values: ctx.values || ''
  };
}

export default function Analyze({ onDone, revisitId, onRevisitLoaded }) {
  const [meta, setMeta] = useState(null);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    dilemma: '', domain: '', stakeholders: '', options: '', urgency: '', values: '', model: ''
  });
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [fromPrior, setFromPrior] = useState(false);

  useEffect(() => {
    api.get('/api/analyze/meta')
      .then(d => {
        cacheMeta(d);
        setMeta(d);
        setForm(f => ({ ...f, model: d.defaultModel || d.models?.[0]?.ref || '' }));
      })
      .catch(e => {
        const cached = readMeta();
        if (cached) {
          setMeta(cached);
          setForm(f => ({ ...f, model: f.model || cached.defaultModel || cached.models?.[0]?.ref || '' }));
        } else {
          setError(e.message);
        }
      });
  }, []);

  // A revisit is a new analysis with the old dilemma and context already
  // filled. The query is stripped after load so submitting does not look
  // like an edit of the previous row, and a later refresh is a blank form.
  useEffect(() => {
    if (!revisitId) return;
    let alive = true;
    const apply = (a) => {
      if (!alive || !a) return;
      setForm(f => ({ ...f, ...formFromAnalysis(a) }));
      setFromPrior(true);
      onRevisitLoaded?.();
    };
    api.get(`/api/history/${revisitId}`)
      .then(apply)
      .catch(err => {
        const cached = readResult(revisitId);
        if (cached && isNetworkFailure(err)) apply(cached);
        else if (alive) setError(err.message);
      });
    return () => { alive = false; };
  }, [revisitId]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const tooShort = form.dilemma.trim().length < MIN_LEN;

  if (running) {
    return <Waiting form={form} meta={meta} onDone={onDone}
                    onCancel={() => setRunning(false)}
                    onError={(m) => { setError(m); setRunning(false); }} />;
  }

  return (
    <div className="mx-auto max-w-xl md:max-w-2xl px-5 pb-24 pt-6">
      <StepHeader step={step} />

      {error && <Alert variant="destructive" className="mb-4">{error}</Alert>}

      {fromPrior && (
        <Alert className="mb-4">
          <div className="flex items-start gap-2">
            <RotateCcw className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0 grow">
              <p className="text-sm font-bold">متن از تحلیل قبلی آمده است</p>
              <p className="mt-1 text-xs leading-loose text-muted-foreground">
                ویرایش کنید و دوباره بفرستید. این یک تحلیل تازه است، نه بازنویسی همان نتیجه.
              </p>
              <Button type="button" variant="ghost" size="sm" className="mt-2 h-8 px-2"
                      onClick={() => {
                        setFromPrior(false);
                        setForm(f => ({
                          ...f,
                          dilemma: '', domain: '', stakeholders: '',
                          options: '', urgency: '', values: ''
                        }));
                      }}>
                شروع از صفر
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <h1 className="display">
              چه دوراهی‌ای پیش رویتان است؟
            </h1>
            <p className="text-sm leading-loose text-muted-foreground">
              موقعیت را با جزئیات بنویسید. هرچه دقیق‌تر، تحلیل کمتر کلی‌گویانه.
            </p>
          </div>

          <div className="space-y-1.5">
            <Textarea
              value={form.dilemma}
              onChange={(e) => set('dilemma', e.target.value.slice(0, MAX_LEN))}
              rows={9}
              autoFocus
              placeholder="مثلاً: مدیرم از من خواسته گزارشی را طوری بنویسم که ایراد یک محصول در آن دیده نشود. اگر قبول نکنم احتمالاً شغلم را از دست می‌دهم، و همسرم بیکار است…"
            />
            <div className="flex justify-between text-[11px] text-text-5">
              <span>{tooShort ? `دست‌کم ${fa(MIN_LEN)} نویسه` : 'کافی است'}</span>
              <span className="nums">{fa(form.dilemma.length)} / {fa(MAX_LEN)}</span>
            </div>
          </div>

          <Samples current={form.dilemma} onPick={(t) => set('dilemma', t)} />

          <div className="flex gap-2">
            <Button variant="primary" className="flex-1" disabled={tooShort} onClick={() => setStep(2)}>
              ادامه <ArrowLeft className="size-4" />
            </Button>
            <Button variant="outline" disabled={tooShort} onClick={() => setRunning(true)}>
              بدون جزئیات
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <h2 className="display">اطلاعات تکمیلی</h2>
            <p className="text-sm leading-loose text-text-3">
              همه اختیاری‌اند. هرکدام را پر کنید، تحلیل همان‌قدر دقیق‌تر می‌شود.
            </p>
          </div>

          {CONTEXT_FIELDS.map(f => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={f.key}>{f.label}</Label>
              {f.multiline ? (
                <Textarea
                  id={f.key} rows={2} value={form[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  className="min-h-[72px] text-sm"
                />
              ) : (
                <Input id={f.key} value={form[f.key]}
                       onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} />
              )}
            </div>
          ))}

          {meta?.models?.length > 1 && (
            <div className="space-y-1.5">
              <Label htmlFor="model">مدل تحلیل</Label>
              <Select value={form.model || undefined} onValueChange={(v) => set('model', v)}>
                <SelectTrigger id="model">
                  <SelectValue placeholder="انتخاب مدل" />
                </SelectTrigger>
                <SelectContent>
                  {meta.models.map(m => (
                    <SelectItem key={m.ref} value={m.ref}>{m.label} — {m.provider}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {meta.models.find(m => m.ref === form.model)?.note && (
                <p className="text-[11px] text-text-5">
                  {meta.models.find(m => m.ref === form.model).note}
                </p>
              )}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={() => setStep(1)}>
              <ArrowRight className="size-4" /> بازگشت
            </Button>
            <Button variant="primary" className="flex-1" onClick={() => setRunning(true)}>
              <Compass className="size-4" /> شروع تحلیل
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Five worked examples under the textarea.
 *
 * A blank box is the form's hardest moment: most people write two lines,
 * which produces a two-line analysis, and nothing on the screen tells them
 * how much detail is worth giving. Each sample is at the length that actually
 * analyses well, so picking one is also a demonstration of the ask.
 *
 * Picking replaces the field rather than appending — two dilemmas in one box
 * analyse as neither — so anything already typed is confirmed first.
 */
function Samples({ current, onPick }) {
  const [picked, setPicked] = useState(null);

  const choose = (s) => {
    const typed = current.trim();
    if (typed && typed !== SAMPLE_DILEMMAS.find(x => x.label === picked)?.text
        && !window.confirm('متن فعلی با این نمونه جایگزین شود؟')) return;
    onPick(s.text);
    setPicked(s.label);
  };

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-text-5">
        نمی‌دانید از کجا شروع کنید؟ یکی از این نمونه‌ها را بردارید و به موقعیت خودتان تغییرش دهید.
      </p>
      <div className="flex flex-wrap gap-1.5">
        {SAMPLE_DILEMMAS.map(s => {
          const active = picked === s.label && current === s.text;
          return (
            <button key={s.label} type="button" onClick={() => choose(s)}
                    aria-pressed={active}
                    className={`chip ${active ? 'chip-on' : ''}`}>
              {active && <Check className="size-3.5" aria-hidden="true" />}
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepHeader({ step }) {
  return (
    <div className="mb-5 flex items-center gap-2">
      {[1, 2].map(n => (
        <span key={n}
              className={`h-1 flex-1 rounded-full ${n <= step ? 'bg-primary' : 'bg-muted'}`} />
      ))}
      <span className="nums shrink-0 text-[11px] font-bold text-text-4">{fa(step)} / ۲</span>
    </div>
  );
}

/* ==========================================================================
   Waiting screen
   ========================================================================== */
function Waiting({ form, meta, onDone, onCancel, onError }) {
  const [progress, setProgress] = useState(0);
  const [doneLenses, setSeen] = useState([]);
  const [quote, setQuote] = useState(null);
  const [elapsed, setElapsed] = useState(0);

  const deck = useRef(quoteDeck());
  const at = useRef(0);
  const controller = useRef(null);
  // Accumulated text is a ref, not state: it grows on every token and
  // re-rendering the page for each one would spend the whole wait in React.
  const acc = useRef('');

  useEffect(() => {
    setQuote(deck.current[0]);
    const rotate = setInterval(() => {
      at.current = (at.current + 1) % deck.current.length;
      setQuote(deck.current[at.current]);
    }, 9000);
    const tick = setInterval(() => setElapsed(e => e + 1), 1000);

    controller.current = new AbortController();

    streamAnalysis(
      {
        dilemma: form.dilemma.trim(),
        domain: form.domain, stakeholders: form.stakeholders,
        options: form.options, urgency: form.urgency, values: form.values,
        model: form.model || undefined
      },
      {
        signal: controller.current.signal,
        onDelta: (t) => {
          acc.current += t;
          // Progress is measured by how many of the 26 marked blocks have
          // opened — the only honest signal available mid-stream. A timer
          // would be a guess, and token count says nothing about structure.
          const marks = acc.current.match(/^\s*@@\s*[a-zA-Z:_-]+\s*@@\s*$/gm) || [];
          setProgress(Math.min(99, Math.round((marks.length / 26) * 100)));
          // A marker means its block has opened, not that it is finished, so
          // the last one is still being written. Lighting a lens on the
          // marker alone showed it done while its verdict was mid-sentence.
          setSeen(marks.slice(0, -1)
            .map(m => m.replace(/[@\s]/g, ''))
            .filter(k => k.startsWith('school:'))
            .map(k => k.slice('school:'.length)));
        },
        onDone: (result) => onDone?.(result)
      }
    ).catch(err => {
      if (err.name !== 'AbortError') onError?.(err.message);
    });

    return () => {
      clearInterval(rotate);
      clearInterval(tick);
      controller.current?.abort();
    };
  }, []);

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-xl md:max-w-2xl flex-col justify-between px-5 pb-24 pt-8">
      <div className="space-y-6">
        <LensOctagon schools={meta?.schools || []} done={doneLenses}
                     label={`${fa(doneLenses.length)} از ${fa(meta?.schools?.length || 8)} لنز بررسی شد`} />

        <div className="space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-bold text-text-3">در حال تحلیل</span>
            <span className="nums text-xs text-text-5">{faDuration(elapsed)}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all duration-700"
                 style={{ width: `${Math.max(4, progress)}%` }} />
          </div>
          <p className="text-[11px] text-text-5">
            {progress < 15 && 'مدل در حال خواندن موقعیت است…'}
            {progress >= 15 && progress < 60 && 'در حال سنجش از منظر مکاتب…'}
            {progress >= 60 && 'در حال جمع‌بندی و آزمون تصمیم…'}
          </p>
        </div>

        {meta?.schools && (
          <div className="flex flex-wrap gap-1.5">
            {meta.schools.map(s => {
              const done = doneLenses.includes(s.key);
              return (
                <span key={s.key}
                      className="rounded-full border px-2.5 py-1 text-[10px] font-bold transition-opacity"
                      style={{
                        borderColor: done ? s.color : 'var(--color-border)',
                        color: done ? s.color : 'var(--color-text-5)',
                        opacity: done ? 1 : 0.55
                      }}>
                  {s.name}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {quote && (
        <Card className="my-8 border-0 bg-transparent">
          <CardContent className="space-y-4 p-0 text-center">
            <blockquote className="display text-[26px] font-medium leading-relaxed text-foreground">
              {quote.text}
            </blockquote>
            <cite className="block text-xs not-italic text-text-4">
              <span className="font-bold">{quote.who}</span>
              <span className="mt-0.5 block text-[11px] text-text-5">{quote.work}</span>
            </cite>
          </CardContent>
        </Card>
      )}

      <Button variant="ghost" className="mx-auto text-text-4" onClick={() => { controller.current?.abort(); onCancel?.(); }}>
        <X className="size-4" /> لغو تحلیل
      </Button>
    </div>
  );
}
