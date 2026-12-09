import { Fragment, type ReactNode } from 'react';

/**
 * The small markdown subset the guide and the model emit: paragraphs, bullet
 * and numbered lists, bold, italic, inline code and safe links. Rendered as
 * React elements, so text stays text however it is written.
 */
const SAFE_HREF = /^(https?:\/\/|\/(?!\/)|#)/i;

function inline(text: string, key: string): ReactNode {
  const parts: ReactNode[] = [];
  const pattern = /(\[[^\]\n]+\]\([^)\s]+\)|\*\*[^*]+\*\*|`[^`]+`|(?:^|[\s(])\*[^*\n]+\*)/g;
  let last = 0;
  let i = 0;
  let m: RegExpExecArray | null;

  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith('[')) {
      const [, label, href] = token.match(/^\[([^\]\n]+)\]\(([^)\s]+)\)$/)!;
      if (!SAFE_HREF.test(href)) parts.push(token);
      else {
        const external = /^https?:\/\//i.test(href);
        parts.push(
          <a key={`${key}a${i++}`} href={href} className="underline underline-offset-4" {...(external ? { target: '_blank', rel: 'noopener' } : {})}>
            {label}
          </a>,
        );
      }
    } else if (token.startsWith('**')) {
      parts.push(<strong key={`${key}b${i++}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('`')) {
      parts.push(
        <code key={`${key}c${i++}`} dir="ltr" className="bg-muted rounded px-1 py-0.5 text-[0.9em]">
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      const lead = token.match(/^[\s(]/)?.[0] ?? '';
      parts.push(
        <Fragment key={`${key}i${i++}`}>
          {lead}
          <em>{token.slice(lead.length + 1, -1)}</em>
        </Fragment>,
      );
    }
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length ? parts : text;
}

export function Markdown({ children, className = '' }: { children?: string | null; className?: string }) {
  const src = String(children || '').replace(/\r/g, '');
  if (!src.trim()) return null;

  const blocks: ReactNode[] = [];
  let list: { type: 'ul' | 'ol'; items: string[] } | null = null;
  let para: string[] = [];
  let n = 0;

  const flushPara = () => {
    if (!para.length) return;
    blocks.push(
      <p key={`p${n++}`} className="mb-3 leading-[2] last:mb-0">
        {inline(para.join(' '), `p${n}`)}
      </p>,
    );
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const Tag = list.type;
    blocks.push(
      <Tag key={`l${n++}`} className={`mb-3 space-y-1.5 ps-5 leading-[1.9] last:mb-0 ${list.type === 'ol' ? 'list-decimal' : 'list-disc'}`}>
        {list.items.map((it, k) => (
          <li key={k}>{inline(it, `l${n}-${k}`)}</li>
        ))}
      </Tag>,
    );
    list = null;
  };

  for (const raw of src.split('\n')) {
    const t = raw.trim();
    if (!t) {
      flushPara();
      flushList();
      continue;
    }
    const ol = t.match(/^(\d+)[.)]\s+(.*)$/);
    const ul = t.match(/^[-*•–]\s+(.*)$/);
    if (ol) {
      flushPara();
      if (list?.type !== 'ol') {
        flushList();
        list = { type: 'ol', items: [] };
      }
      list.items.push(ol[2]);
    } else if (ul) {
      flushPara();
      if (list?.type !== 'ul') {
        flushList();
        list = { type: 'ul', items: [] };
      }
      list.items.push(ul[1]);
    } else {
      flushList();
      para.push(t);
    }
  }
  flushPara();
  flushList();
  return <div className={className}>{blocks}</div>;
}
