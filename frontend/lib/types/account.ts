/** `PATCH /users/me` (ACC-09). Only these three fields can be edited. */
export interface UpdateProfileRequest {
  name?: string;
  /** `null` clears the phone number. */
  phone?: string | null;
  /** ISO 4217 code, for example `EGP`. */
  preferredCurrency?: string;
}

/** `PATCH /auth/change-password` (ACC-08). */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** One supported currency from `GET /currencies` (GEN-12). */
export interface Currency {
  code: string;
  countryCodes: string[];
}
