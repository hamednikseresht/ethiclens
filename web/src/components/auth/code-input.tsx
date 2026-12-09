'use client';

import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

/**
 * Six-digit code entry, one box per digit. Handles paste into any box, Persian
 * and Arabic-Indic digits (the email renders the code in Persian numerals),
 * and stays left-to-right inside the RTL page: a code is a number, and
 * reversing it looks like a wrong code rather than a layout fault.
 */
const FA = '۰۱۲۳۴۵۶۷۸۹';
const AR = '٠١٢٣٤٥٦٧٨٩';
const toLatin = (s: string) =>
  String(s)
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)))
    .replace(/\D/g, '');

export function CodeInput({
  length = 6,
  value,
  onChange,
  onComplete,
  disabled,
  autoFocus,
}: {
  length?: number;
  value: string;
  onChange?: (v: string) => void;
  onComplete?: (v: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const [digits, setDigits] = useState<string[]>(() => Array(length).fill(''));
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (value === '') setDigits(Array(length).fill(''));
  }, [value, length]);

  const push = (next: string[]) => {
    setDigits(next);
    const joined = next.join('');
    onChange?.(joined);
    if (joined.length === length && !next.includes('')) onComplete?.(joined);
  };

  const setAt = (i: number, raw: string) => {
    const clean = toLatin(raw);
    if (!clean) return;
    const next = [...digits];
    for (let k = 0; k < clean.length && i + k < length; k++) next[i + k] = clean[k];
    push(next);
    refs.current[Math.min(i + clean.length, length - 1)]?.focus();
  };

  const onKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[i]) next[i] = '';
      else if (i > 0) {
        next[i - 1] = '';
        refs.current[i - 1]?.focus();
      }
      push(next);
    } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === 'ArrowRight' && i < length - 1) refs.current[i + 1]?.focus();
  };

  return (
    <div className="flex justify-center gap-2" dir="ltr">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          inputMode="numeric"
          aria-label={`رقم ${i + 1}`}
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={length}
          onChange={(e) => setAt(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          className={cn(
            'border-input bg-card h-14 w-11 rounded-md border text-center text-xl font-bold',
            'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50',
            d && 'border-primary',
          )}
        />
      ))}
    </div>
  );
}
