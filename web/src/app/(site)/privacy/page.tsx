import type { Metadata } from 'next';

import { Prose } from '@/components/prose';
import { readContent } from '@/lib/content';

export const metadata: Metadata = { title: 'سیاست حریم خصوصی' };

export default function Page() {
  return (
    <div className="container max-w-3xl py-16">
      <Prose html={readContent('privacy')} />
    </div>
  );
}
