'use client';

import { Button } from '@/components/ui/Button';

/**
 * Where Ahmed's shared report button mounts (GEN-09). This is the only file
 * to change when it lands: render
 *   <ReportButton type="review" id={id} />
 * here.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function ReportSlot(_props: { type: 'review'; id: string }) {
  return (
    <Button variant="ghost" disabled title="Reporting is being added">
      Report
    </Button>
  );
}
