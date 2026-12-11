import type { ReactNode } from 'react';

/** Login, sign-up and the password and email pages: one ticket-shaped card. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-md rounded-lg border-t-8 border-signal bg-surface p-6 shadow-lift sm:mt-6 sm:p-10">
      {children}
    </div>
  );
}
