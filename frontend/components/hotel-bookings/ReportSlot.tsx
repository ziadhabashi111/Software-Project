'use client';

import { ReportButton } from '@/components/report/ReportButton';

/**
 * Where Ahmed's shared report button mounts on a hotel review (GEN-09). For an
 * admin it shows Hide and Delete instead (GEN-10).
 */
export function ReportSlot({ type, id }: { type: 'review'; id: string }) {
  return <ReportButton type={type} id={id} />;
}
