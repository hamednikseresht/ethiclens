'use client';

import { Fragment, useEffect, useRef, useState } from 'react';

/**
 * The waiting-screen quotation, with a choreographed change.
 *
 * Leaving: the old quote fades up and blurs out (.q-out). Arriving: each word
 * rises in on a short stagger, the author line slides in after the last word,
 * and a hairline in the lens's colour draws across. A thin bar under the text
 * counts down to the next quote so the rotation is never a surprise.
 *
 * All motion is CSS (transform and opacity only) and switched off under
 * prefers-reduced-motion, where the quote simply swaps.
 */

const LENS_COLOR = {
  virtue: 'var(--color-school-virtue)',
  deontology: 'var(--color-school-deontology)',
  utilitarianism: 'var(--color-school-utilitarian)',
  commongood: 'var(--color-school-commongood)',
  contractualism: 'var(--color-school-contractual)',
  contractual: 'var(--color-school-contractual)',
  care: 'var(--color-school-care)',
  existentialism: 'var(--color-school-existential)',
  nietzsche: 'var(--color-school-genealogy)'
};

const OUT_MS = 450;

export default function QuoteStage({ quote, interval = 9000 }) {
  const [shown, setShown] = useState(quote);
  const [leaving, setLeaving] = useState(false);
  const [cycle, setCycle] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; setShown(quote); return; }
    if (!quote || quote === shown) return;
    setLeaving(true);
    const t = setTimeout(() => { setShown(quote); setLeaving(false); setCycle(c => c + 1); }, OUT_MS);
    return () => clearTimeout(t);
  }, [quote]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!shown) return null;
  const color = LENS_COLOR[shown.lens] || 'hsl(var(--foreground))';
  const words = shown.text.split(/\s+/);
  const step = Math.min(55, 900 / words.length);

  return (
    <figure className="q-stage my-8 text-center" style={{ '--q': color }} aria-live="polite">
      <div className={leaving ? 'q-out' : ''} key={cycle}>
        <span aria-hidden className="q-mark">”</span>

        <blockquote className="display q-text text-[26px] font-medium leading-relaxed text-foreground">
          {words.map((w, i) => (
            // The space sits outside the inline-block so it is not collapsed,
            // and so the line can still break between words.
            <Fragment key={i}>
              <span className="q-word" style={{ animationDelay: `${i * step}ms` }}>{w}</span>{' '}
            </Fragment>
          ))}
        </blockquote>

        <span aria-hidden className="q-rule" style={{ animationDelay: `${words.length * step}ms` }} />

        <figcaption className="q-cite mt-3 text-xs text-text-4" style={{ animationDelay: `${words.length * step + 120}ms` }}>
          <span className="font-bold">{shown.who}</span>
          <span className="mt-0.5 block text-[11px] text-text-5">{shown.work}</span>
        </figcaption>
      </div>

      <div aria-hidden className="q-timer mx-auto mt-6">
        <span key={cycle} className="q-timer-fill" style={{ animationDuration: `${interval}ms` }} />
      </div>
    </figure>
  );
}
