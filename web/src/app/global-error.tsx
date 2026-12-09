'use client';

import './globals.css';

/**
 * The last resort: it replaces the root layout, so it brings its own html and
 * body, and cannot rely on the theme provider or the navbar.
 */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 text-center">
          <h1 className="text-2xl font-bold">مشکلی پیش آمد</h1>
          <p className="text-muted-foreground mt-3 text-sm leading-loose">
            برنامه بارگذاری نشد. یک بار دوباره تلاش کنید.
          </p>
          <button
            type="button"
            onClick={reset}
            className="bg-primary text-primary-foreground mt-8 h-11 rounded-lg px-8 text-sm font-semibold"
          >
            دوباره تلاش کنید
          </button>
        </div>
      </body>
    </html>
  );
}
