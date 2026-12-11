import { api } from '@/lib/api';
import type {
  CreateAirlineRequest,
  CreateHotelRequest,
  CreatedProvider,
} from '@/lib/types/admin-providers';

/** FLT-01: an admin creates an airline profile. 409 when the code is taken. */
export function createAirline(input: CreateAirlineRequest): Promise<CreatedProvider> {
  return api<CreatedProvider>('/airlines', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

/** HTL-01: an admin creates a hotel profile. */
export function createHotel(input: CreateHotelRequest): Promise<CreatedProvider> {
  return api<CreatedProvider>('/hotels', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
