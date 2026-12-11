import { Badge } from '@/components/ui/Badge';
import type { FlightStatus } from '@/lib/types/flights';

const TONES = {
  Scheduled: 'info',
  Cancelled: 'danger',
  Departed: 'neutral',
} as const;

/** The status of a flight (FLT-30) as one coloured label, everywhere. */
export function FlightStatusBadge({ status }: { status: FlightStatus }) {
  return <Badge tone={TONES[status]}>{status}</Badge>;
}
