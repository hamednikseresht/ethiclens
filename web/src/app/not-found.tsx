import Link from 'next/link';

import { Footer } from '@/components/layout/footer';
import Navbar from '@/components/layout/navbar';
import { StatusPage } from '@/components/status-page';
import { Button } from '@/components/ui/button';

export const metadata = { title: 'صفحه پیدا نشد', robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main>
        <StatusPage
          code="404"
          title="این صفحه پیدا نشد"
          actions={
            <>
              <Button asChild size="lg">
                <Link href="/">برگشت به خانه</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/app">تحلیل تازه</Link>
              </Button>
            </>
          }
        >
          نشانی ممکن است اشتباه نوشته شده باشد یا آن صفحه دیگر وجود نداشته باشد.
        </StatusPage>
      </main>
      <Footer />
    </>
  );
}
