import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { SiteFooter } from '@/components/nav/SiteFooter';
import { SiteNav } from '@/components/nav/SiteNav';
import { Providers } from '@/components/providers';

// Self-hosted (SIL Open Font License, see app/fonts), so a build never needs
// the network and the pages never call a font service.
const b612 = localFont({
  src: [
    { path: './fonts/b612-400.woff2', weight: '400', style: 'normal' },
    { path: './fonts/b612-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-b612',
  display: 'swap',
});
const figtree = localFont({
  src: './fonts/figtree.woff2',
  weight: '400 700',
  variable: '--font-figtree',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Safar',
  description: 'Safar — search and book flights and hotels, and plan itineraries.',
};

export const viewport: Viewport = { colorScheme: 'light' };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${b612.variable} ${figtree.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#content"
          className="sr-only z-50 rounded-md bg-signal px-4 py-3 font-semibold text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Providers>
          <SiteNav />
          {/* Each page renders its own <main> with an <h1> (see the shell guide). */}
          <div
            id="content"
            tabIndex={-1}
            className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 outline-none"
          >
            {children}
          </div>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
