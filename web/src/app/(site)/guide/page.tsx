import type { Metadata } from 'next';
import Link from 'next/link';

import { Markdown } from '@/components/markdown';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'دانشنامه اخلاق',
  description: 'هشت مکتب فلسفه اخلاق، پنج دروازه تصمیم و آزمایش‌های فکری، با ارجاع به منابع اصلی.',
};

// The text lives in Express's database and admins edit it, so it is fetched
// at request time and cached for two minutes, matching the API's own header.
export const revalidate = 120;
// Never prerender at build time: the API may be down then, and the error
// state would be baked in until the first revalidation.
export const dynamic = 'force-dynamic';

const API = process.env.API_ORIGIN || 'http://localhost:3000';

type Section = {
  key: string;
  title: string;
  subtitle?: string;
  lead?: string;
  body?: string;
  extra?: any;
};
type Guide = {
  prose: Record<string, Section>;
  phases: Section[];
  lenses: Section[];
  gates: Section[];
  experiments: Section[];
};

async function loadGuide(): Promise<Guide | null> {
  try {
    const res = await fetch(`${API}/api/guide`, { next: { revalidate } });
    return res.ok ? ((await res.json()) as Guide) : null;
  } catch {
    return null;
  }
}

function Prose({ p }: { p?: Section }) {
  if (!p) return null;
  if (p.extra?.style === 'note') {
    return (
      <Alert className="my-8">
        <strong>{p.title}</strong> <Markdown className="inline">{p.body}</Markdown>
      </Alert>
    );
  }
  return (
    <section className="mt-16">
      <h2 id={p.key.replace(/^intro:/, '')} className="mb-4 scroll-mt-24 text-2xl font-bold">
        {p.subtitle && <span className="text-muted-foreground me-2 text-lg">{p.subtitle}</span>}
        {p.title}
      </h2>
      <Markdown className="text-muted-foreground">{p.body}</Markdown>
    </section>
  );
}

export default async function GuidePage() {
  const g = await loadGuide();
  if (!g) {
    return (
      <div className="container max-w-3xl py-24">
        <Alert variant="destructive">دانشنامه در حال حاضر بارگذاری نشد. کمی بعد دوباره تلاش کنید.</Alert>
      </div>
    );
  }
  const P = g.prose || {};
  const toc = [
    P.framework && ['framework', P.framework.title],
    P.lenses && ['lenses', P.lenses.title],
    P.gates && ['gates', P.gates.title],
    ['compare', 'جدول تطبیقی'],
    P.experiments && ['experiments', P.experiments.title],
    P.bibliography && ['bibliography', P.bibliography.title],
  ].filter(Boolean) as [string, string][];

  return (
    <div className="container max-w-4xl py-16">
      <header className="text-center">
        {P.hero?.subtitle && <Badge className="mb-4">{P.hero.subtitle}</Badge>}
        <h1 className="text-4xl font-bold md:text-5xl">{P.hero?.title || 'دانشنامه'}</h1>
        <Markdown className="text-muted-foreground mx-auto mt-5 max-w-2xl">{P.hero?.body}</Markdown>
      </header>

      <nav aria-label="فهرست" className="bg-muted mt-12 rounded-2xl p-6">
        <h2 className="mb-3 font-bold">فهرست</h2>
        <ol className="grid gap-x-4 text-sm sm:grid-cols-2">
          {toc.map(([id, t], i) => (
            <li key={id}>
              <a href={`#${id}`} className="flex min-h-11 items-center hover:underline">
                <span className="text-muted-foreground me-2">{(i + 1).toLocaleString('fa-IR')}</span>
                {t}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <Prose p={P.framework} />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {g.phases.map((p) => (
          <Card key={p.key} className={p.extra?.accent ? 'border-foreground/40' : ''}>
            <CardContent className="space-y-3 p-6">
              <h3 className="font-bold">
                <span className="text-muted-foreground me-2">{p.subtitle}</span>
                {p.title}
              </h3>
              <Markdown className="text-muted-foreground text-sm">{p.body}</Markdown>
              {p.extra?.points?.length > 0 && (
                <ul className="list-disc space-y-1 ps-5 text-sm">
                  {p.extra.points.map((t: string, i: number) => (
                    <li key={i}>
                      <Markdown className="inline">{t}</Markdown>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
      <Prose p={P['method-note']} />

      <Prose p={P.lenses} />
      <div className="mt-6 space-y-5">
        {g.lenses.map((l) => {
          const x = l.extra || {};
          return (
            <article
              key={l.key}
              id={`lens-${l.key.split(':')[1] || ''}`}
              className="bg-card scroll-mt-24 rounded-2xl border border-t-4 p-6"
              style={{ borderTopColor: x.color || 'currentColor' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold">
                  {l.title}
                  {l.subtitle && <span className="text-muted-foreground ms-2 text-sm font-normal">{l.subtitle}</span>}
                </h3>
                {x.thinkers && <Badge>{x.thinkers}</Badge>}
              </div>
              {l.lead && <p className="text-muted-foreground mt-2 italic">{l.lead}</p>}
              <Markdown className="mt-4 text-sm">{l.body}</Markdown>
              {x.concepts?.length > 0 && (
                <>
                  <h4 className="mt-6 mb-3 font-bold">مفاهیم کلیدی</h4>
                  <dl className="grid gap-3 text-sm md:grid-cols-2">
                    {x.concepts.map((c: any) => (
                      <div key={c.name} className="bg-muted rounded-lg p-3">
                        <dt className="font-bold">
                          {c.name}
                          {c.term && (
                            <span dir="ltr" className="text-muted-foreground ms-2 text-xs font-normal">
                              {c.term}
                            </span>
                          )}
                        </dt>
                        <dd className="text-muted-foreground mt-1">{c.desc}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
              {x.critique && (
                <div className="mt-5 text-sm">
                  <strong>نقطه کور: </strong>
                  <Markdown className="inline">{x.critique}</Markdown>
                </div>
              )}
              {x.sources && (
                <div className="text-muted-foreground mt-5 border-t pt-4 text-xs">
                  <strong className="text-foreground">منابع اصلی</strong>
                  <Markdown>{x.sources}</Markdown>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <Prose p={P.gates} />
      <ol className="mt-6 space-y-3">
        {g.gates.map((gt) => {
          const x = gt.extra || {};
          return (
            <li key={gt.key} className="bg-card flex gap-4 rounded-2xl border p-5">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-full font-bold text-white"
                style={{ background: `color-mix(in oklab, ${x.color || 'hsl(var(--primary))'} 72%, black)` }}
              >
                {x.n}
              </span>
              <div>
                <h3 className="font-bold">
                  {gt.title}
                  {gt.lead && <span className="text-muted-foreground ms-2 text-sm font-normal">{gt.lead}</span>}
                </h3>
                {gt.subtitle && <p className="text-muted-foreground text-sm">{gt.subtitle}</p>}
                <Markdown className="mt-2 text-sm">{gt.body}</Markdown>
              </div>
            </li>
          );
        })}
      </ol>
      <Prose p={P['gates-why']} />

      <section className="mt-16">
        <h2 id="compare" className="mb-2 scroll-mt-24 text-2xl font-bold">
          جدول تطبیقی
        </h2>
        <p className="text-muted-foreground mb-4">مقایسه سریع لنزها بر اساس پرسش بنیادین و مهم‌ترین نقد.</p>
        <ul className="space-y-3 md:hidden">
          {g.lenses.map((l) => {
            const x = l.extra || {};
            const critique = String(x.critique || '').replace(/\*/g, '').split(/[.،]/)[0].trim().slice(0, 45);
            return (
              <li key={l.key} className="bg-card rounded-xl border p-4 text-sm">
                <h3 className="font-bold">{l.title.replace(/^[۰-۹\d]+\.\s*/, '')}</h3>
                <dl className="mt-2 space-y-1.5">
                  {[
                    ['پرسش بنیادین', l.lead],
                    ['چهره‌های شاخص', x.thinkers],
                    ['نقد اصلی', critique],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-muted-foreground text-xs">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            );
          })}
        </ul>
        <div className="hidden overflow-x-auto rounded-xl border md:block">
          <table className="w-full text-sm">
            <thead className="bg-muted text-start">
              <tr>
                {['لنز', 'پرسش بنیادین', 'چهره‌های شاخص', 'نقد اصلی'].map((h) => (
                  <th key={h} className="p-3 text-start font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {g.lenses.map((l) => {
                const x = l.extra || {};
                const critique = String(x.critique || '').replace(/\*/g, '').split(/[.،]/)[0].trim().slice(0, 45);
                return (
                  <tr key={l.key} className="border-t align-top">
                    <td className="p-3 font-bold">{l.title.replace(/^[۰-۹\d]+\.\s*/, '')}</td>
                    <td className="p-3">{l.lead}</td>
                    <td className="p-3">{x.thinkers}</td>
                    <td className="p-3">{critique}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <Prose p={P.experiments} />
      <div className="mt-6 space-y-4">
        {g.experiments.map((e) => (
          <Card key={e.key}>
            <CardContent className="p-6">
              <h3 className="mb-2 font-bold">{e.title}</h3>
              <Markdown className="text-sm">{e.body}</Markdown>
              {e.extra?.ref && <Markdown className="text-muted-foreground mt-3 text-xs">{e.extra.ref}</Markdown>}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="bg-secondary mt-16 rounded-2xl px-6 py-12 text-center">
        <h2 className="text-xl font-bold">حالا این لنزها را روی موقعیت خودتان بگذارید</h2>
        <p className="text-muted-foreground mx-auto mt-3 mb-6 max-w-lg leading-loose">
          دیدگاه اخلاق دوراهی شما را از هر {g.lenses.length.toLocaleString('fa-IR')} منظر می‌سنجد، از{' '}
          {g.gates.length.toLocaleString('fa-IR')} دروازه می‌گذراند و تعارض‌ها را نشان می‌دهد — نه اینکه به‌جای
          شما تصمیم بگیرد.
        </p>
        <Button asChild size="lg" className="h-11">
          <Link href="/login?mode=register">شروع تحلیل</Link>
        </Button>
      </div>

      <Prose p={P.bibliography} />
      <Prose p={P.method} />
    </div>
  );
}
