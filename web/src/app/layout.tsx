import type { Metadata } from 'next';

import { ThemeProvider } from '@/components/theme-provider';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'دیدگاه اخلاق', template: '%s | دیدگاه اخلاق' },
  manifest: '/manifest.webmanifest',
  description:
    'تحلیل یک دوراهی اخلاقی از منظر هشت مکتب فلسفه اخلاق و رسیدن به یک تصمیم قابل دفاع.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
