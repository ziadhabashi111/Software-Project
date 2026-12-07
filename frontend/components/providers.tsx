'use client';

import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider } from '@/lib/auth';

/**
 * Client providers mounted once at the root (shell). AuthProvider loads the
 * user in the browser, so wrapping the app here does not make server/ISR pages
 * dynamic.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ToastProvider>{children}</ToastProvider>
    </AuthProvider>
  );
}
