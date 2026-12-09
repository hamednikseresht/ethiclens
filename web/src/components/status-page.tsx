import type { ReactNode } from 'react';

/**
 * The shell for a page that says "nothing here" or "something broke".
 *
 * Shared by not-found, the error boundary and the global fallback so all three
 * read as the same product: a big quiet code, one plain sentence in Persian,
 * and one or two ways forward. Buttons stay 44px tall for thumbs.
 */
export function StatusPage({
  code,
  title,
  children,
  actions,
}: {
  code: string;
  title: string;
  children?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="container flex min-h-[60vh] max-w-md flex-col items-center justify-center py-16 text-center">
      <p dir="ltr" className="text-muted-foreground text-sm font-semibold tracking-widest">
        {code}
      </p>
      <h1 className="mt-3 text-2xl font-bold leading-snug">{title}</h1>
      {children ? (
        <p className="text-muted-foreground mt-3 text-sm leading-loose">{children}</p>
      ) : null}
      <div className="mt-8 flex w-full flex-col gap-2 sm:w-auto sm:flex-row [&>*]:h-11">{actions}</div>
    </div>
  );
}
