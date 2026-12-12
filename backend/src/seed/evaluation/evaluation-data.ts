/**
 * The fixed names of the evaluation data ("Seed List" of the final evaluation
 * guide). The reset finds everything through these, so nothing that the team
 * created by hand is ever touched.
 */
const DOMAIN = 'eval.example.com';
export const SEED_EMAIL = /^[a-z0-9-]+@eval\.example\.com$/;

export const emailOf = (seedId: string): string =>
  `${seedId.toLowerCase()}@${DOMAIN}`;

/** Travellers, by seed id. T1-T10 write posts and reviews (P4-P14, RV1). */
export const TRAVELLERS: Record<string, string> = {
  U1: 'Salma Adel',
  U2: 'Omar Nabil',
  U3: 'Karim Suspended',
  U4: 'Laila Locked',
  U5: 'Dina Leaving',
  U6: 'Hossam Fathy',
  U7: 'Mariam Reset',
  T1: 'Youssef Amin',
  T2: 'Nour Hassan',
  T3: 'Farida Samir',
  T4: 'Tamer Lotfy',
  T5: 'Jana Ehab',
  T6: 'Adam Wael',
  T7: 'Malak Sherif',
  T8: 'Seif Maged',
  T9: 'Habiba Ola',
  T10: 'Ziad Kamal',
};

export const AIRLINES = {
  AL1: { name: 'Nile Falcon Airlines', code: 'E1' },
  AL2: { name: 'Delta Crescent Air', code: 'E2' },
  AL4: { name: 'Red Dune Airways', code: 'E4' },
} as const;

export const HOTELS = {
  H1: {
    name: 'Nile Corniche Palace',
    address: '12 Corniche El Nil',
    starClass: 5,
    amenities: ['wifi', 'pool', 'breakfast', 'parking', 'gym'],
  },
  H2: {
    name: 'Garden City Rooms',
    address: '4 Garden City Square',
    starClass: 3,
    amenities: ['wifi'],
  },
  H4: {
    name: 'Southern Star Hotel',
    address: '7 Riverside Road',
    starClass: 4,
    amenities: ['wifi', 'breakfast'],
  },
} as const;

/** Created live during the evaluation; prepared here so the reset knows them. */
export const LIVE = {
  moderatorEmail: emailOf('NEW-MOD'),
  registrationEmail: emailOf('NEW-USER'),
  airline: { name: 'Live Demo Airline', code: 'E3' },
  hotel: { name: 'Live Demo Hotel', address: '1 Evaluation Street' },
} as const;

const DAY = 86_400_000;

/** `YYYY-MM-DD` moved by whole days. */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY)
    .toISOString()
    .slice(0, 10);
}

export function assertDate(value: string | undefined): string {
  if (
    !value ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(Date.parse(value)) ||
    addDays(value, 0) !== value
  ) {
    throw new Error('Give the evaluation date as --date YYYY-MM-DD');
  }
  return value;
}
