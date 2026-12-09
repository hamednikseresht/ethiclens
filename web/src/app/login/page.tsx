import { Suspense } from 'react';

import type { Metadata } from 'next';

import { LoginFlow } from '@/components/auth/login-flow';

export const metadata: Metadata = { title: 'ورود و ثبت‌نام', robots: { index: false } };

export default function LoginPage() {
  return (
    <Suspense>
      <LoginFlow />
    </Suspense>
  );
}
