'use client';

import { useEffect, useState } from 'react';

import Link from 'next/link';

import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { api, type SessionInfo } from '@/lib/api';

const LINKS = [
  { href: '/guide', label: 'دانشنامه' },
  { href: '/explore', label: 'تحلیل‌های منتشرشده' },
  { href: '/about', label: 'درباره ما' },
];

export default function Navbar() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    api
      .get<SessionInfo>('/api/auth/me')
      .then((r) => setSignedIn(!!r.user))
      .catch(() => setSignedIn(false));
  }, []);

  return (
    <header className="bg-background/80 sticky top-0 z-40 border-b backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/mark.svg" alt="" width={28} height={28} className="size-7 rounded-md" />
          دیدگاه اخلاق
        </Link>

        <nav aria-label="پیمایش اصلی" className="hidden items-center gap-6 text-sm md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-muted-foreground hover:text-foreground transition-colors">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {signedIn ? (
            <Button asChild>
              <a href="/app">تحلیل تازه</a>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="hidden sm:inline-flex">
                <Link href="/login">ورود</Link>
              </Button>
              <Button asChild>
                <Link href="/login?mode=register">شروع رایگان</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
