import type { ReactNode } from 'react';
import { AirlineTabs } from '@/components/airline/AirlineTabs';

/** The airline moderator's area: one small navigation shared by its pages. */
export default function AirlineLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <AirlineTabs />
      {children}
    </div>
  );
}
