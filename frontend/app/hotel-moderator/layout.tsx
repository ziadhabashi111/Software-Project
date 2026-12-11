import type { ReactNode } from 'react';
import { ModeratorTabs } from '@/components/hotel-moderator/ModeratorTabs';

/**
 * The hotel moderator section (HTL-01 to 10). Each page checks the role and
 * the linked hotel itself; this layout only adds the section links.
 */
export default function HotelModeratorLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <ModeratorTabs />
      {children}
    </>
  );
}