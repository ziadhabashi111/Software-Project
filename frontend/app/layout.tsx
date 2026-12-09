import type { Metadata } from 'next';
import './globals.css';
import { VerifyEmailBanner } from '@/components/auth/VerifyEmailBanner';
import { SiteNav } from '@/components/nav/SiteNav';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  title: 'Travel Planning and Booking Platform',
  description: 'Search and book flights and hotels, and plan itineraries.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <SiteNav />
          <VerifyEmailBanner />
          {/* Each page renders its own <main> with an <h1> (see the shell guide). */}
          <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
        </Providers>
      </body>
    </html>
  );
}
