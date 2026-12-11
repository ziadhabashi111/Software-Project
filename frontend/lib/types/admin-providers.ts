/** Types for creating airlines and hotels as an admin (FLT-01, HTL-01). */

/** `POST /airlines` body. `code` is 2 to 3 letters or digits, unique. */
export interface CreateAirlineRequest {
  name: string;
  code: string;
}

/** `POST /hotels` body. `city` and `country` come from the official lists. */
export interface CreateHotelRequest {
  name: string;
  address: string;
  city: string;
  country: string;
  starClass: number;
  description?: string;
  amenities?: string[];
}

/** The part of the created airline or hotel the admin needs next. */
export interface CreatedProvider {
  id: string;
  name: string;
}
