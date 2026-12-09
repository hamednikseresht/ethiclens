'use client';

import { useEffect } from 'react';
import Link from 'next/link';

import { StatusPage } from '@/components/status-page';
import { Button } from '@/components/ui/button';

/**
 * Anything a page throws while rendering lands here instead of a blank
 * screen. The message stays generic on purpose: the real error is in the
 * server log and in `error.digest`, and a stack trace helps nobody here.
 */
export default function Error({
  error,
  reset,
}: {
  error: globalThis.Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      code="خطا"
      title="مشکلی پیش آمد"
      actions={
        <>
          <Button size="lg" onClick={reset}>
            دوباره تلاش کنید
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">برگشت به خانه</Link>
          </Button>
        </>
      }
    >
      صفحه بارگذاری نشد. معمولاً با یک بار تلاش دوباره درست می‌شود؛ اگر نشد، کمی بعد سر بزنید.
      {error.digest ? (
        <span dir="ltr" className="mt-3 block text-xs opacity-70">
          {error.digest}
        </span>
      ) : null}
    </StatusPage>
  );
}
