import { Suspense } from 'react';

import { VerifyRoute } from '@legacy/pages/Wrappers';

export const metadata = { title: 'تأیید ایمیل', robots: { index: false } };

// Outside the sign-in gate on purpose: a verification link may be opened on a
// device that has never signed in, and the token must be spent here.
export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyRoute />
    </Suspense>
  );
}
