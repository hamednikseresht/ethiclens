import type { Metadata } from 'next';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: { absolute: 'دیدگاه اخلاق — Ethic Lens' },
  description:
    'دوراهی‌های اخلاقی‌تان را از منظر هشت مکتب بزرگ فلسفه اخلاق بررسی کنید: فضیلت‌گرایی، وظیفه‌گرایی، فایده‌گرایی، خیر مشترک، قراردادگرایی، اخلاق مراقبت، اگزیستانسیالیسم و تبارشناسی نیچه.',
};

const LENSES = [
  { name: 'فضیلت‌گرایی', who: 'ارسطو', color: '#7c3aed' },
  { name: 'وظیفه‌گرایی', who: 'کانت', color: '#2563eb' },
  { name: 'فایده‌گرایی', who: 'میل و بنتام', color: '#0d9488' },
  { name: 'خیر مشترک', who: 'سنت خیر مشترک', color: '#0891b2' },
  { name: 'قراردادگرایی', who: 'رالز', color: '#ea580c' },
  { name: 'اخلاق مراقبت', who: 'گیلیگان', color: '#db2777' },
  { name: 'اگزیستانسیالیسم', who: 'کی‌یرکگور', color: '#65a30d' },
  { name: 'تبارشناسی', who: 'نیچه', color: '#b45309' },
];

const STEPS = [
  {
    n: '۱',
    title: 'موقعیت را شرح دهید',
    body: 'دوراهی‌تان را با جزئیات بنویسید: چه کسانی درگیرند، چه گزینه‌هایی دارید و چه چیزی برایتان مهم است.',
  },
  {
    n: '۲',
    title: 'فلوچارت پالایش اجرا می‌شود',
    body: 'ابتدا دو دروازه وتوکننده — کرامت کانتی و عدالت رالزی. گزینه‌ای که از این‌ها رد نشود، اصلاح یا حذف می‌شود.',
  },
  {
    n: '۳',
    title: 'تعارض‌ها و مسیر پیشنهادی',
    body: 'حکم هر مکتب، نقاط اختلافشان، پرسش‌هایی که باید از خودتان بپرسید و گام‌های عملی مشخص.',
  },
];

const MAKERS = [
  { initial: 'ع', name: 'علی مهبودی', role: 'دانش‌آموخته فلسفه و منطق' },
  { initial: 'ح', name: 'حامد نیک‌سرشت', role: 'دانش‌آموخته مهندسی کامپیوتر' },
];

export default function Home() {
  return (
    <>
      <section className="container py-20 text-center md:py-28">
        <Badge className="mb-6">هشت مکتب فلسفه اخلاق، در یک تحلیل</Badge>
        <h1 className="mx-auto max-w-3xl text-4xl leading-tight font-bold md:text-6xl md:leading-tight">
          تصمیم سختت را <span className="text-muted-foreground">از هشت منظر</span> ببین
        </h1>
        <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-base leading-loose md:text-lg md:leading-loose">
          موقعیتی که در آن گیر کرده‌ای را بنویس. دیدگاه اخلاق آن را با معیارهای کانت، میل، ارسطو، رالز،
          گیلیگان، کی‌یرکگور و نیچه می‌سنجد، جایی که این مکاتب به هم می‌رسند و جایی که در تضادند را نشان
          می‌دهد، و یک مسیر موجه با گام‌های عملی پیشنهاد می‌کند.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/login?mode=register">شروع رایگان</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/guide">دانشنامه اخلاق</Link>
          </Button>
        </div>
      </section>

      <section className="container" aria-label="هشت مکتب">
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {LENSES.map((l) => (
            <li key={l.name}>
              <Card className="h-full border-t-2 text-center" style={{ borderTopColor: l.color }}>
                <CardContent className="p-5">
                  <p className="font-bold">{l.name}</p>
                  <p className="text-muted-foreground mt-1 text-sm">{l.who}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="container py-24">
        <h2 className="text-center text-2xl font-bold md:text-3xl">چطور کار می‌کند؟</h2>
        <p className="text-muted-foreground mx-auto mt-3 max-w-xl text-center leading-loose">
          دیدگاه اخلاق به‌جای دادن یک پاسخ قطعی، ساختار استدلال را در اختیارتان می‌گذارد.
        </p>
        <ol className="mt-12 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n}>
              <Card className="h-full">
                <CardContent className="p-6">
                  <span className="bg-muted mb-4 grid size-8 place-items-center rounded-full text-sm font-bold">
                    {s.n}
                  </span>
                  <h3 className="mb-2 font-bold">{s.title}</h3>
                  <p className="text-muted-foreground text-sm leading-loose">{s.body}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section className="container">
        <div className="bg-secondary rounded-2xl px-6 py-14 text-center">
          <h2 className="text-2xl font-bold">آماده‌اید؟</h2>
          <p className="text-muted-foreground mx-auto mt-3 mb-8 max-w-lg leading-loose">
            یک حساب بسازید، دوراهی‌تان را بنویسید و تحلیل کامل را در کمتر از یک دقیقه ببینید. تاریخچه
            تحلیل‌هایتان ذخیره می‌شود.
          </p>
          <Button asChild size="lg">
            <Link href="/login?mode=register">ساخت حساب رایگان</Link>
          </Button>
        </div>
      </section>

      <section className="container py-24">
        <h2 className="text-center text-2xl font-bold md:text-3xl">پشت Ethic Lens چه کسانی هستند؟</h2>
        <p className="text-muted-foreground mx-auto mt-3 max-w-xl text-center leading-loose">
          دو علاقه‌مند به فلسفه و اخلاق؛ یکی از راه فلسفه و منطق آمده و دیگری از راه مهندسی نرم‌افزار.
        </p>
        <ul className="mx-auto mt-10 grid max-w-2xl gap-4 md:grid-cols-2">
          {MAKERS.map((m) => (
            <li key={m.name}>
              <Link href="/about" className="block">
                <Card className="hover:border-foreground/30 transition-colors">
                  <CardContent className="flex items-center gap-4 p-5">
                    <span className="bg-primary text-primary-foreground grid size-12 shrink-0 place-items-center rounded-full font-bold">
                      {m.initial}
                    </span>
                    <div>
                      <p className="font-bold">{m.name}</p>
                      <p className="text-muted-foreground text-sm">{m.role}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
