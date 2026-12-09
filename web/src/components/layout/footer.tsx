import Link from 'next/link';

const COLUMNS = [
  {
    title: 'محصول',
    links: [
      { href: '/guide', label: 'دانشنامه اخلاق' },
      { href: '/explore', label: 'تحلیل‌های منتشرشده' },
      { href: '/login?mode=register', label: 'ساخت حساب' },
    ],
  },
  {
    title: 'درباره',
    links: [
      { href: '/about', label: 'درباره دیدگاه اخلاق' },
      { href: '/privacy', label: 'حریم خصوصی' },
      { href: '/account-deletion', label: 'حذف حساب' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t">
      <div className="container grid gap-10 py-12 md:grid-cols-3">
        <div className="space-y-3">
          <p className="text-lg font-bold">دیدگاه اخلاق</p>
          <p className="text-muted-foreground max-w-xs text-sm leading-loose">
            دوراهی اخلاقی‌تان را از هشت مکتب فلسفه اخلاق بسنجید و به تصمیمی قابل دفاع برسید.
          </p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title} className="space-y-3 text-sm">
            <p className="font-bold">{c.title}</p>
            <ul className="space-y-2">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-muted-foreground hover:text-foreground transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t py-5">
        <div className="text-muted-foreground container space-y-2 text-xs leading-loose">
          <p>
            فرایند پنج‌فازی این ابزار برگرفته از «چارچوب تصمیم‌گیری اخلاقی»{' '}
            <a
              href="https://www.scu.edu/ethics/ethics-resources/a-framework-for-ethical-decision-making/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground underline underline-offset-4"
            >
              مرکز اخلاق کاربردی مارکولا، دانشگاه سانتا کلارا
            </a>{' '}
            است. دیدگاه اخلاق پروژه‌ای مستقل است و وابسته به آن مرکز نیست و از سوی آن تأیید نشده است.
          </p>
          <p>این ابزار جایگزین مشاوره حقوقی، پزشکی یا روان‌شناختی نیست.</p>
        </div>
      </div>
    </footer>
  );
}
