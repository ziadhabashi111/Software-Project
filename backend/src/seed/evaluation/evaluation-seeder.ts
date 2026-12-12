import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import type Stripe from 'stripe';
import { Role } from '../../auth/auth.types';
import { LOCK_DURATION_MS, MAX_FAILED_LOGINS } from '../../auth/login-policy';
import { PasswordService } from '../../auth/password.service';
import { BookingStatus } from '../../common/booking-status/booking-status';
import { Session } from '../../auth/sessions/session.schema';
import { Post } from '../../blog/schemas/post.schema';
import { FlightBookingExpiryService } from '../../flight-bookings/flight-booking-expiry.service';
import { FlightBooking } from '../../flight-bookings/schemas/flight-booking.schema';
import { FlightStatus } from '../../flights/flight-status';
import { Flight } from '../../flights/schemas/flight.schema';
import { localToUtc, utcToLocal } from '../../flights/time-zones';
import { HotelReservationsService } from '../../hotel-bookings/hotel-reservations.service';
import { HotelReservation } from '../../hotel-bookings/schemas/hotel-reservation.schema';
import { HotelReview } from '../../hotel-bookings/schemas/hotel-review.schema';
import { RoomNight } from '../../hotel-bookings/schemas/room-night.schema';
import { FxService } from '../../itineraries/budget/fx/fx.service';
import { PLATFORM_CURRENCY } from '../../payments/platform-currency';
import { STRIPE_CLIENT } from '../../payments/stripe.provider';
import { Airport } from '../../flights/schemas/airport.schema';
import { User } from '../../users/schemas/user.schema';
import { UsersService } from '../../users/users.service';
import { ApiClient, Json } from './api-client';
import {
  addDays,
  AIRLINES,
  emailOf,
  HOTELS,
  LIVE,
  TRAVELLERS,
} from './evaluation-data';
import { gradientPng, sampleJpg, samplePng } from './evaluation-files';

const DAY = 86_400_000;
const HOUR = 3_600_000;
/** Sign in again well before the 15-minute access token runs out. */
const SIGN_IN_AGAIN_MS = 5 * 60_000;
const TIERS = [
  { daysBefore: 7, refundPercent: 100 },
  { daysBefore: 3, refundPercent: 50 },
  { daysBefore: 1, refundPercent: 20 },
];

/** One line of the list printed at the end, for the demo and the TA. */
export interface ManifestEntry {
  seedId: string;
  what: string;
  id?: string;
}

export interface SeedOptions {
  /** D, the evaluation date (`YYYY-MM-DD`). */
  date: string;
  /** Password of every seeded account. Never stored or printed. */
  password: string;
  webhookSecret: string;
  baseUrl: string;
  log?: (line: string) => void;
}

interface Place {
  airport: string;
  city: string;
  country: string;
  label: string;
}

interface Cabin {
  cabinClass: string;
  seats: number;
  price: number;
}

const idOf = (body: Json): string => body.id as string;
const oid = (id: string): Types.ObjectId => new Types.ObjectId(id);
const midnight = (date: string): Date => new Date(`${date}T00:00:00Z`);

/**
 * Creates every row of the evaluation guide's Seed List for evaluation date D.
 * Bookings are made through the API and paid with real Stripe test cards; only
 * what must lie in the past (departed flights, finished stays, expired holds)
 * is moved there afterwards in the database.
 */
export class EvaluationSeeder {
  readonly manifest: ManifestEntry[] = [];

  private readonly db: Connection;
  private readonly stripe: Stripe;
  private readonly zones = new Map<string, string>();
  private readonly clients = new Map<
    string,
    { client: ApiClient; since: number }
  >();
  private readonly ids = new Map<string, string>();
  /** Days that are over both today and on D. */
  private readonly pastBase: string;
  private south!: Place;

  constructor(
    private readonly app: INestApplication,
    private readonly options: SeedOptions,
  ) {
    this.db = app.get<Connection>(getConnectionToken());
    this.stripe = app.get<Stripe>(STRIPE_CLIENT);
    const today = new Date().toISOString().slice(0, 10);
    if (options.date < today) {
      throw new Error('The evaluation date is in the past');
    }
    this.pastBase = today;
  }

  async run(): Promise<ManifestEntry[]> {
    const steps: [string, () => Promise<void>][] = [
      ['reference data', () => this.reference()],
      ['accounts', () => this.accounts()],
      ['airlines and hotels', () => this.providers()],
      ['flights', () => this.flights()],
      ['rooms', () => this.rooms()],
      ['flight bookings (Stripe test payments)', () => this.flightBookings()],
      ['hotel bookings and reviews', () => this.hotelBookings()],
      ['itineraries', () => this.itineraries()],
      ['blog posts', () => this.blog()],
      ['reports and account states', () => this.moderation()],
      ['items that expire', () => this.reapply()],
    ];
    for (const [name, step] of steps) {
      this.log(`- ${name}`);
      await step();
    }
    return this.manifest;
  }

  // --- helpers ---

  private log(line: string): void {
    (this.options.log ?? (() => undefined))(line);
  }

  private note(seedId: string, what: string, id?: string): void {
    this.manifest.push({ seedId, what, ...(id ? { id } : {}) });
    if (id) this.ids.set(seedId, id);
  }

  private id(seedId: string): string {
    const id = this.ids.get(seedId);
    if (!id) throw new Error(`${seedId} was not created`);
    return id;
  }

  /** D + n as `YYYY-MM-DD`. */
  private day(n: number): string {
    return addDays(this.options.date, n);
  }

  private async as(seedId: string): Promise<ApiClient> {
    const known = this.clients.get(seedId);
    if (known && Date.now() - known.since < SIGN_IN_AGAIN_MS) {
      return known.client;
    }
    const client = await new ApiClient(this.options.baseUrl, seedId).login(
      emailOf(seedId),
      this.options.password,
    );
    this.clients.set(seedId, { client, since: Date.now() });
    return client;
  }

  private images(...files: Buffer[]): FormData {
    const form = new FormData();
    files.forEach((data, i) => {
      const jpg = data[0] === 0xff;
      form.append(
        'images',
        new Blob([new Uint8Array(data)], {
          type: jpg ? 'image/jpeg' : 'image/png',
        }),
        `image-${i + 1}.${jpg ? 'jpg' : 'png'}`,
      );
    });
    return form;
  }

  // --- REF, FX1 ---

  private async reference(): Promise<void> {
    const airports = await this.db.model<Airport>(Airport.name).find().lean();
    if (airports.length === 0) {
      throw new Error('No airports found: run `npm run seed` first');
    }
    for (const a of airports) this.zones.set(a.iataCode, a.timeZone);
    const luxor = airports.find((a) => a.iataCode === 'LXR');
    // The guide asks for Luxor but also for official ids only. Until the
    // dataset has it, Dubai takes its place; a later run picks Luxor up.
    this.south = luxor
      ? {
          airport: 'LXR',
          city: luxor.cityId,
          country: luxor.countryCode,
          label: 'Luxor',
        }
      : { airport: 'DXB', city: 'dubai', country: 'AE', label: 'Dubai' };
    this.note(
      'REF',
      luxor
        ? `${airports.length} official airports, Luxor included`
        : `${airports.length} official airports. LUXOR IS NOT IN THE DATASET: Dubai (DXB) is used instead in F1, F2, H4 and I1`,
    );
    this.note('CFG', `Platform currency: ${PLATFORM_CURRENCY}`);
    try {
      const rates = await this.app.get(FxService).getRates();
      this.note('FX1', `Rates cached, rate date ${rates.rateDate}`);
    } catch {
      this.note('FX1', 'NOT CACHED: the exchange rate API did not answer');
    }
  }

  // --- accounts ---

  private async accounts(): Promise<void> {
    const users = this.app.get(UsersService);
    const passwordHash = await this.app
      .get(PasswordService)
      .hash(this.options.password);
    const admin = await users.create({
      name: 'Evaluation Admin',
      email: emailOf('A1'),
      passwordHash,
      role: Role.ADMIN,
    });
    this.note('A1', `Admin, ${emailOf('A1')}`, admin.id);
    for (const [seedId, name] of Object.entries(TRAVELLERS)) {
      const user = await users.create({
        name,
        email: emailOf(seedId),
        passwordHash,
      });
      this.note(seedId, `Traveller ${name}, ${emailOf(seedId)}`, user.id);
    }
    await (
      await this.as('U1')
    ).patch('/users/me', { preferredCurrency: 'EGP' });
  }

  private async moderator(
    seedId: string,
    name: string,
    role: 'airline_moderator' | 'hotel_moderator',
    provider: string,
  ): Promise<void> {
    const admin = await this.as('A1');
    const temporaryPassword = `${this.options.password}Tmp1`;
    const email = emailOf(seedId);
    await admin.post('/admin/moderators', {
      name,
      email,
      role,
      providerId: this.id(provider),
      temporaryPassword,
    });
    const first = await new ApiClient(this.options.baseUrl, seedId).login(
      email,
      temporaryPassword,
    );
    await first.patch('/auth/change-password', {
      currentPassword: temporaryPassword,
      newPassword: this.options.password,
    });
    const user = await this.db.model<User>(User.name).findOne({ email });
    this.note(seedId, `Moderator of ${provider}, ${email}`, user?.id);
  }

  // --- airlines, hotels ---

  private async providers(): Promise<void> {
    const admin = await this.as('A1');
    for (const [seedId, airline] of Object.entries(AIRLINES)) {
      const id = idOf(await admin.post('/airlines', airline));
      this.note(seedId, `Airline ${airline.name} (${airline.code})`, id);
    }
    const cities: Record<string, Pick<Place, 'city' | 'country'>> = {
      H1: { city: 'cairo', country: 'EG' },
      H2: { city: 'cairo', country: 'EG' },
      H4: this.south,
    };
    for (const [seedId, hotel] of Object.entries(HOTELS)) {
      const { city, country } = cities[seedId];
      const id = idOf(
        await admin.post('/hotels', {
          ...hotel,
          description: `${hotel.name}: synthetic hotel for the evaluation.`,
          city,
          country,
        }),
      );
      this.note(seedId, `Hotel ${hotel.name}, ${city}`, id);
    }
    await this.moderator('M1', 'Amr Airline One', 'airline_moderator', 'AL1');
    await this.moderator('M2', 'Aya Airline Two', 'airline_moderator', 'AL2');
    await this.moderator('M5', 'Ali Airline Four', 'airline_moderator', 'AL4');
    await this.moderator('M3', 'Hana Hotel One', 'hotel_moderator', 'H1');
    await this.moderator('M4', 'Hadi Hotel Two', 'hotel_moderator', 'H2');
    await this.moderator('M6', 'Heba Hotel Four', 'hotel_moderator', 'H4');

    const moderators = { M1: 'AL1', M2: 'AL2', M5: 'AL4' };
    for (const [moderator, airline] of Object.entries(moderators)) {
      const client = await this.as(moderator);
      const path = `/airlines/${this.id(airline)}`;
      await client.put(`${path}/baggage-policy`, {
        extraBagPrice: 200,
        maxExtraBags: 2,
      });
      await client.put(`${path}/cancellation-policy`, { tiers: TIERS });
    }
    await (
      await this.as('M1')
    ).post(
      `/airlines/${this.id('AL1')}/logo`,
      this.images(gradientPng(256, 256, [14, 116, 144], [8, 47, 73])),
    );
    for (const [moderator, hotel] of Object.entries({
      M3: 'H1',
      M4: 'H2',
      M6: 'H4',
    })) {
      const client = await this.as(moderator);
      const path = `/hotels/${this.id(hotel)}`;
      await client.put(`${path}/policies`, {
        checkInTime: '14:00',
        checkOutTime: '12:00',
        tiers: TIERS,
      });
      if (hotel === 'H1') {
        await client.post(
          `${path}/images`,
          this.images(samplePng(0), samplePng(1), samplePng(2)),
        );
      }
    }
    this.note('NEW-MOD', `Not seeded. Use ${LIVE.moderatorEmail}`);
    this.note('NEW-USER', `Not seeded. Register ${LIVE.registrationEmail}`);
    this.note(
      'AL3 / H3',
      `Not seeded. Use "${LIVE.airline.name}" with code ${LIVE.airline.code}, and "${LIVE.hotel.name}", ${LIVE.hotel.address}`,
    );
  }

  // --- flights ---

  private async flight(
    seedId: string,
    moderator: string,
    flightNumber: string,
    route: [string, string],
    departsOn: number,
    hours: number,
    cabins: Cabin[],
  ): Promise<void> {
    const client = await this.as(moderator);
    const [from, to] = route;
    const departureTime = `${this.day(departsOn)}T10:00`;
    const departure = localToUtc(departureTime, this.zones.get(from)!);
    if (!departure) throw new Error(`${departureTime} does not exist`);
    const arrivalUtc = new Date(departure.getTime() + hours * HOUR);
    const arrival = utcToLocal(arrivalUtc, this.zones.get(to)!);
    const id = idOf(
      await client.post('/flights', {
        flightNumber,
        departureAirport: from,
        arrivalAirport: to,
        departureTime,
        arrivalTime: `${arrival.date}T${arrival.time}`,
      }),
    );
    for (const cabin of cabins) {
      await client.post(`/flights/${id}/cabins`, {
        ...cabin,
        freeBags: 1,
        maxBagWeightKg: 23,
      });
    }
    this.note(
      seedId,
      `${flightNumber} ${from}-${to}, departs ${departureTime} local (${departure.toISOString()}), arrives ${arrival.date}T${arrival.time} local (${arrivalUtc.toISOString()})`,
      id,
    );
  }

  private async flights(): Promise<void> {
    const economy = (price: number, seats = 60): Cabin => ({
      cabinClass: 'Economy',
      seats,
      price,
    });
    const business: Cabin = { cabinClass: 'Business', seats: 12, price: 2000 };
    const both = [economy(1000), business];
    const south = this.south.airport;
    await this.flight('F1', 'M1', 'E1101', ['CAI', south], 5, 2, both);
    await this.flight('F2', 'M1', 'E1102', [south, 'CAI'], 9, 2, both);
    await this.flight('F3', 'M1', 'E1103', ['CAI', 'FRA'], 7, 4, [
      economy(1000, 1),
    ]);
    await this.flight('F4', 'M1', 'E1104', ['CAI', 'RUH'], 5, 3, both);
    await this.flight('F5', 'M1', 'E1105', ['CAI', 'CDG'], 6, 5, both);
    await this.flight('F6', 'M1', 'E1106', ['CAI', 'RUH'], 4, 3, both);
    await this.flight('F7', 'M1', 'E1107', ['CAI', 'JFK'], 10, 12, both);
    // BON-CHG: same route and cabin as F4, one dearer and one cheaper.
    await this.flight('BON-CHG1', 'M1', 'E1114', ['CAI', 'RUH'], 6, 3, [
      economy(1200),
    ]);
    await this.flight('BON-CHG2', 'M1', 'E1124', ['CAI', 'RUH'], 7, 3, [
      economy(800),
    ]);
    await this.flight('F8', 'M2', 'E2201', ['CDG', 'LHR'], 8, 1, both);
    await this.flight('F10', 'M2', 'E2210', ['LHR', 'CAI'], 5, 5, both);
    await this.flight('F11', 'M2', 'E2211', ['CAI', 'LHR'], 8, 5, both);
    await this.flight('F9', 'M5', 'E4401', ['CAI', 'HND'], 9, 13, both);
    this.note('EMPTY', `No flights: RUH to HND on ${this.day(5)}`);
  }

  // --- rooms ---

  private async rooms(): Promise<void> {
    const add = async (
      seedId: string,
      moderator: string,
      hotel: string,
      name: string,
      price: number,
      from: number,
      to: number,
    ): Promise<void> => {
      const client = await this.as(moderator);
      const path = `/hotels/${this.id(hotel)}/rooms`;
      const id = idOf(
        await client.post(path, {
          name,
          type: 'Double',
          beds: 1,
          maxOccupancy: 2,
          pricePerNight: price,
        }),
      );
      await client.post(`${path}/${id}/availability`, {
        from: this.day(from),
        to: this.day(to),
      });
      this.note(seedId, `${hotel} room ${name}, ${price} a night`, id);
    };
    const prices = [1000, 1500, 1200, 1100, 1300, 2000, 2000, 900];
    for (const [i, price] of prices.entries()) {
      await add(`R${i + 1}`, 'M3', 'H1', `${101 + i}`, price, 1, 30);
    }
    await (
      await this.as('M3')
    ).post(`/hotels/${this.id('H1')}/rooms/${this.id('R5')}/blocks`, {
      from: this.day(5),
      to: this.day(8),
    });
    await add('H2-201', 'M4', 'H2', '201', 800, 5, 8);
    await add('H2-202', 'M4', 'H2', '202', 800, 5, 8);
    await add('H4-301', 'M6', 'H4', '301', 900, 7, 9);
    await add('H4-302', 'M6', 'H4', '302', 1100, 7, 9);
  }

  // --- payments ---

  /** Accepts the policies and creates the PaymentIntent, as the UI does. */
  private async startPayment(
    client: ApiClient,
    bookingType: 'flight' | 'hotel',
    bookingId: string,
  ): Promise<string> {
    await client.post(`/bookings/${bookingType}/${bookingId}/accept-policies`);
    const payment = await client.post<{ clientSecret: string }>('/payments', {
      bookingType,
      bookingId,
    });
    return payment.clientSecret.split('_secret')[0];
  }

  /**
   * STR: pays with Stripe's test card, then hands our webhook the signed event
   * for that real payment. `stripe listen` may deliver it too: the backend
   * handles the same payment only once.
   */
  private async pay(
    client: ApiClient,
    bookingType: 'flight' | 'hotel',
    bookingId: string,
  ): Promise<void> {
    const intentId = await this.startPayment(client, bookingType, bookingId);
    const paid = await this.stripe.paymentIntents.confirm(intentId, {
      payment_method: 'pm_card_visa',
      return_url: 'https://example.com',
    });
    if (paid.status !== 'succeeded') {
      throw new Error(`Stripe answered ${paid.status} for ${intentId}`);
    }
    const payload = JSON.stringify({
      id: `evt_seed_${randomUUID()}`,
      object: 'event',
      type: 'payment_intent.succeeded',
      created: Math.floor(Date.now() / 1000),
      data: { object: paid },
    });
    const path =
      bookingType === 'flight' ? 'flight-bookings' : 'hotel-bookings';
    let problem: unknown;
    // A running `stripe listen` can confirm the same booking at this very
    // moment, so a refused event is only a problem if it stays unconfirmed.
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        await new ApiClient(this.options.baseUrl, 'stripe').send(
          'POST',
          '/payments/webhook',
          payload,
          {
            'stripe-signature': this.stripe.webhooks.generateTestHeaderString({
              payload,
              secret: this.options.webhookSecret,
            }),
          },
        );
      } catch (error) {
        problem = error;
      }
      const booking = await client.get(`/${path}/${bookingId}`);
      if (booking.status === (BookingStatus.CONFIRMED as string)) return;
      await new Promise((done) => setTimeout(done, 1000));
    }
    throw new Error(`${bookingId} was paid but is not confirmed`, {
      cause: problem,
    });
  }

  // --- flight bookings ---

  private async holdFlight(user: string, flight: string): Promise<string> {
    const client = await this.as(user);
    return idOf(
      await client.post('/flight-bookings/hold', {
        outbound: { flightId: this.id(flight), cabinClass: 'Economy' },
        passengers: [
          {
            fullName: TRAVELLERS[user],
            dateOfBirth: '1995-04-12',
            documentNumber: `A${String(1000000 + user.charCodeAt(1) * 111)}`,
            type: 'adult',
          },
        ],
      }),
    );
  }

  private async flightBookings(): Promise<void> {
    const confirmed = async (
      seedId: string,
      user: string,
      flight: string,
    ): Promise<string> => {
      const id = await this.holdFlight(user, flight);
      await this.pay(await this.as(user), 'flight', id);
      this.note(seedId, `${user} on ${flight}, Confirmed`, id);
      return id;
    };
    await confirmed('FB1', 'U1', 'F4');
    await confirmed('FB3', 'U2', 'F4');
    await confirmed('FB4', 'U6', 'F9');
    await confirmed('FB5', 'U2', 'F5');

    const cancelled = await confirmed('FB2', 'U1', 'F7');
    await (
      await this.as('U1')
    ).post(`/flight-bookings/${cancelled}/cancel`, { confirm: true });
    this.relabel('FB2', 'U1 on F7, Cancelled with a full Stripe refund');

    await confirmed('FB6', 'U1', 'F6');
    await this.departF6();

    const expired = await this.holdFlight('U2', 'F7');
    await this.startPayment(await this.as('U2'), 'flight', expired);
    await this.db
      .model<FlightBooking>(FlightBooking.name)
      .updateOne(
        { _id: oid(expired) },
        { $set: { holdExpiresAt: new Date(Date.now() - 60_000) } },
      );
    // Reading it expires the hold: seats back, PaymentIntent cancelled.
    const view = await (await this.as('U2')).get(`/flight-bookings/${expired}`);
    this.note('FB7', `U2 on F7, ${String(view.status)}`, expired);

    // GEN-06: U1 and U2 are told about the new time (NOT1).
    await (
      await this.as('M1')
    ).patch(`/flights/${this.id('F4')}`, {
      departureTime: `${this.day(5)}T10:30`,
      arrivalTime: `${this.day(5)}T13:30`,
    });
    this.relabel('F4', `E1104 CAI-RUH, moved to ${this.day(5)}T10:30 local`);
  }

  private relabel(seedId: string, what: string): void {
    const entry = this.manifest.find((e) => e.seedId === seedId);
    if (entry) entry.what = what;
  }

  /** F6 and FB6 happened ten days ago: flight departed, booking Completed. */
  private async departF6(): Promise<void> {
    const flights = this.db.model<Flight>(Flight.name);
    const flight = await flights.findById(this.id('F6')).lean();
    if (!flight) throw new Error('F6 was not created');
    const date = addDays(this.pastBase, -10);
    const departureUtc = localToUtc(`${date}T10:00`, this.zones.get('CAI')!)!;
    const duration =
      flight.arrivalUtc.getTime() - flight.departureUtc.getTime();
    await flights.updateOne(
      { _id: flight._id },
      {
        $set: {
          departureUtc,
          arrivalUtc: new Date(departureUtc.getTime() + duration),
          departureLocalDate: date,
          status: FlightStatus.DEPARTED,
        },
      },
    );
    await this.app.get(FlightBookingExpiryService).completeDue();
    this.relabel('F6', `E1106 CAI-RUH, Departed on ${date}`);
    this.relabel('FB6', 'U1 on F6, Completed (Past)');
  }

  // --- hotel bookings, reviews ---

  private async holdRoom(
    user: string,
    room: string,
    from: number,
    to: number,
  ): Promise<string> {
    const client = await this.as(user);
    return idOf(
      await client.post('/hotel-bookings', {
        hotelId: this.id('H1'),
        checkIn: this.day(from),
        checkOut: this.day(to),
        rooms: [{ roomId: this.id(room), adults: 1 }],
      }),
    );
  }

  /** A paid stay, then moved so that its check-out was `daysAgo` days ago. */
  private async finishedStay(user: string, daysAgo: number): Promise<string> {
    const id = await this.holdRoom(user, 'R7', 12, 13);
    await this.pay(await this.as(user), 'hotel', id);
    const checkOut = midnight(addDays(this.pastBase, -daysAgo));
    const checkIn = new Date(checkOut.getTime() - DAY);
    await this.db.model<HotelReservation>(HotelReservation.name).updateOne(
      { _id: oid(id) },
      {
        $set: {
          checkIn,
          checkOut,
          status: BookingStatus.COMPLETED,
          completedAt: checkOut,
        },
      },
    );
    await this.db
      .model<RoomNight>(RoomNight.name)
      .updateOne({ reservation: oid(id) }, { $set: { night: checkIn } });
    return id;
  }

  private async hotelBookings(): Promise<void> {
    const confirmed = async (
      seedId: string,
      user: string,
      room: string,
      from: number,
      to: number,
    ): Promise<string> => {
      const id = await this.holdRoom(user, room, from, to);
      await this.pay(await this.as(user), 'hotel', id);
      this.note(
        seedId,
        `${user}, H1 ${room}, ${this.day(from)} to ${this.day(to)}, Confirmed`,
        id,
      );
      return id;
    };
    this.note(
      'HB1',
      'U1, H1 R7, Completed, no review yet',
      await this.finishedStay('U1', 3),
    );
    await confirmed('HB2', 'U1', 'R1', 20, 22);
    await confirmed('HB4', 'U2', 'R8', 5, 6);
    await confirmed('HB5', 'U2', 'R4', 6, 7);
    const cancelled = await confirmed('HB6', 'U1', 'R2', 15, 17);
    await (
      await this.as('U1')
    ).post(`/hotel-bookings/${cancelled}/cancel?confirm=true`);
    this.relabel('HB6', 'U1, H1 R2, Cancelled with a full Stripe refund');

    const expired = await this.holdRoom('U2', 'R2', 10, 11);
    await this.startPayment(await this.as('U2'), 'hotel', expired);
    const past = { $set: { holdExpiresAt: new Date(Date.now() - 60_000) } };
    await this.db
      .model<HotelReservation>(HotelReservation.name)
      .updateOne({ _id: oid(expired) }, past);
    await this.db
      .model<RoomNight>(RoomNight.name)
      .updateMany({ reservation: oid(expired) }, past);
    await this.app.get(HotelReservationsService).expireDueHolds();
    const view = await (await this.as('U2')).get(`/hotel-bookings/${expired}`);
    this.note('HB3', `U2, H1 R2, ${String(view.status)}`, expired);

    // RV1: eleven finished stays of different travellers, each reviewed.
    const ratings = [5, 4, 5, 3, 4, 5, 2, 4, 5, 4, 3];
    const reviewers = [
      'U5',
      ...Array.from({ length: 10 }, (_, i) => `T${i + 1}`),
    ];
    for (const [i, user] of reviewers.entries()) {
      const daysAgo = 6 + i * 2;
      const stay = await this.finishedStay(user, daysAgo);
      const review = idOf(
        await (
          await this.as(user)
        ).post(`/hotel-bookings/${stay}/review`, {
          rating: ratings[i],
          text: `Stay ${i + 1}: ${ratings[i] >= 4 ? 'clean room and a great Nile view.' : 'good location, but the room was noisy.'}`,
        }),
      );
      const createdAt = new Date(Date.now() - (daysAgo - 1) * DAY);
      await this.db
        .model<HotelReview>(HotelReview.name)
        .collection.updateOne(
          { _id: oid(review) },
          { $set: { createdAt, updatedAt: createdAt } },
        );
      this.note(`RV1-${i + 1}`, `Review by ${user}, ${ratings[i]}/5`, review);
    }
  }

  // --- itineraries ---

  /** Creates an itinerary and returns the ids of its days. */
  private async itinerary(
    seedId: string,
    user: string,
    title: string,
    startsOn: number,
    cities: string[],
    countries: string[],
    isPublic: boolean,
  ): Promise<string[]> {
    const client = await this.as(user);
    const id = idOf(
      await client.post('/itineraries', {
        title,
        countries,
        startDate: this.day(startsOn),
      }),
    );
    for (const [i, city] of cities.entries()) {
      await client.post(`/itineraries/${id}/days`, {
        city,
        notes: `Day ${i + 1} in ${city}`,
      });
    }
    if (isPublic) {
      await client.patch(`/itineraries/${id}`, { visibility: 'public' });
    }
    this.note(
      seedId,
      `${user}, "${title}", ${cities.length} days, ${isPublic ? 'public' : 'private'}`,
      id,
    );
    const view = await client.get<{ days: { id: string }[] }>(
      `/itineraries/${id}`,
    );
    return view.days.map((day) => day.id);
  }

  private async activity(
    user: string,
    itinerary: string,
    dayId: string,
    body: Json,
    image?: Buffer,
  ): Promise<void> {
    const client = await this.as(user);
    const path = `/itineraries/${this.id(itinerary)}`;
    await client.post(`${path}/days/${dayId}/activities`, body);
    if (!image) return;
    const view = await client.get<{
      days: { id: string; activities: { id: string; name: string }[] }[];
    }>(path);
    const activity = view.days
      .find((day) => day.id === dayId)
      ?.activities.find((a) => a.name === body.name);
    if (!activity) throw new Error(`Activity ${String(body.name)} is missing`);
    await client.post(`/activities/${activity.id}/images`, this.images(image));
  }

  private async itineraries(): Promise<void> {
    const u1 = await this.as('U1');
    const { city, country } = this.south;
    const budget = (
      itinerary: string,
      dayId: string,
      category: string,
      amount: number,
    ) =>
      u1.post(`/itineraries/${this.id(itinerary)}/days/${dayId}/budgets`, {
        category,
        amount,
        currency: 'EGP',
      });
    const transport = (
      itinerary: string,
      dayId: string,
      toCity: string,
      amount: number,
    ) =>
      u1.post(`/itineraries/${this.id(itinerary)}/transport-costs`, {
        dayId,
        mode: 'flight',
        fromCity: 'cairo',
        toCity,
        amount,
        currency: 'EGP',
      });

    const i1 = await this.itinerary(
      'I1',
      'U1',
      `Cairo and ${this.south.label}`,
      5,
      ['cairo', 'cairo', city, city],
      [...new Set(['EG', country])],
      false,
    );
    const plans = ['Pyramids tour', 'Egyptian Museum', 'City walk', 'Old town'];
    for (const [i, name] of plans.entries()) {
      await this.activity('U1', 'I1', i1[i], { name, time: '10:00' });
    }

    const i2 = await this.itinerary(
      'I2',
      'U1',
      'Along the Nile in five days',
      12,
      Array<string>(5).fill('cairo'),
      ['EG'],
      true,
    );
    for (const [i, name] of ['Felucca ride', 'Nile dinner cruise'].entries()) {
      await this.activity(
        'U1',
        'I2',
        i2[i],
        { name, time: '18:00', cost: 400, currency: 'EGP' },
        samplePng(i + 3),
      );
    }
    await budget('I2', i2[0], 'food', 600);
    await budget('I2', i2[1], 'accommodation', 1500);
    await transport('I2', i2[4], city, 900);

    await this.itinerary(
      'I3',
      'U1',
      'Sixty days in Egypt',
      30,
      Array<string>(60).fill('cairo'),
      ['EG'],
      true,
    );
    const clone = await (
      await this.as('U2')
    ).post(`/itineraries/${this.id('I3')}/clone`);
    this.note('I3c', "U2's private copy of I3", idOf(clone));

    const i4 = await this.itinerary(
      'I4',
      'U1',
      'Budget trip',
      14,
      ['cairo', 'cairo'],
      ['EG'],
      false,
    );
    await budget('I4', i4[0], 'food', 500);
    await budget('I4', i4[0], 'accommodation', 2000);
    await budget('I4', i4[0], 'in_city_transport', 300);
    await this.activity('U1', 'I4', i4[0], {
      name: 'Guided museum visit',
      cost: 700,
      currency: 'EGP',
    });
    await transport('I4', i4[1], city, 1000);

    const i5 = await this.itinerary(
      'I5',
      'U1',
      'Mixed currencies',
      16,
      ['cairo'],
      ['EG'],
      false,
    );
    await budget('I5', i5[0], 'food', 1000);
    await this.activity('U1', 'I5', i5[0], {
      name: 'Desert safari',
      cost: 50,
      currency: 'USD',
    });

    for (const [seedId, user, title] of [
      ['I6', 'U5', 'A quiet week in Cairo'],
      ['I7', 'U2', 'Cairo for food lovers'],
    ]) {
      const days = await this.itinerary(
        seedId,
        user,
        title,
        10,
        ['cairo', 'cairo', 'cairo'],
        ['EG'],
        true,
      );
      await this.activity(user, seedId, days[0], { name: 'Local market' });
    }
  }

  // --- blog ---

  private async post(
    seedId: string,
    author: string,
    title: string,
    tags: string[],
    options: { draft?: boolean; daysAgo?: number; images?: Buffer[] } = {},
  ): Promise<void> {
    const client = await this.as(author);
    const id = idOf(
      await client.post('/posts', {
        title,
        body: `${title}. Synthetic text written for the evaluation, with a few tips for the trip.`,
        tags,
        status: options.draft ? 'draft' : 'published',
      }),
    );
    if (options.images) {
      await client.post(`/posts/${id}/images`, this.images(...options.images));
    }
    if (options.daysAgo) {
      const date = new Date(Date.now() - options.daysAgo * DAY);
      await this.db
        .model<Post>(Post.name)
        .collection.updateOne(
          { _id: oid(id) },
          { $set: { publishedAt: date, createdAt: date } },
        );
    }
    this.note(
      seedId,
      `${options.draft ? 'Draft' : 'Post'} by ${author}: ${title}`,
      id,
    );
  }

  private async comment(
    seedId: string | null,
    user: string,
    post: string,
    body: string,
  ): Promise<void> {
    const id = idOf(
      await (
        await this.as(user)
      ).post(`/posts/${this.id(post)}/comments`, { body }),
    );
    if (seedId) this.note(seedId, `Comment by ${user} on ${post}`, id);
  }

  private async like(user: string, post: string): Promise<void> {
    await (await this.as(user)).post(`/posts/${this.id(post)}/like`);
  }

  private async blog(): Promise<void> {
    await this.post('P1', 'U1', 'Packing list for Egypt', ['egypt', 'tips'], {
      draft: true,
      images: [samplePng(4)],
    });
    await this.post('P2', 'U1', 'A morning on the Nile', ['egypt', 'nile'], {
      daysAgo: 2,
      images: [samplePng(0), sampleJpg()],
    });
    await this.post('P3', 'U2', 'Street food in Cairo', ['egypt', 'food'], {
      daysAgo: 3,
    });
    const topics = [
      'Luxor temples at sunrise',
      'Two days in Luxor',
      'Luxor on a small budget',
      'Hot air balloons over Luxor',
      'The Luxor museum, slowly',
      'Luxor with children',
      'Cycling the west bank of Luxor',
      'Luxor by night train',
      'Where to eat in Luxor',
      'Luxor in winter',
      'A photographer in Luxor',
    ];
    // Ten travellers and U7, so every post has another author.
    const authors = [
      ...Array.from({ length: 10 }, (_, i) => `T${i + 1}`),
      'U7',
    ];
    for (const [i, title] of topics.entries()) {
      const seedId = `P${i + 4}`;
      await this.post(seedId, authors[i], title, ['luxor', 'egypt'], {
        daysAgo: 5 + i,
      });
      // Scores 1 to 10; P13 and P14 share 10 and differ only in date.
      const score = Math.min(i + 1, 10);
      const likes = Math.ceil(score / 2);
      const fans = authors.filter((a) => a !== authors[i]);
      for (const fan of fans.slice(0, likes)) await this.like(fan, seedId);
      for (const fan of fans.slice(0, score - likes)) {
        await this.comment(null, fan, seedId, `Thanks, ${fan} will try this.`);
      }
      this.relabel(seedId, `Post by ${authors[i]}: ${title} (score ${score})`);
    }
    await this.post('P15', 'U5', 'My favourite Cairo walks', ['egypt'], {
      daysAgo: 4,
    });
    await this.post('P16', 'U6', 'Tokyo on a layover', ['tokyo'], {
      daysAgo: 6,
    });
    await this.comment('C1', 'U2', 'P2', 'Beautiful, we went last spring.');
    await this.like('U2', 'P2');
    await this.comment('C2', 'T1', 'P2', 'Buy cheap tickets from my page!');
    await this.comment('C-U5', 'U5', 'P2', 'The felucca ride is the best.');
    await this.comment('C3', 'T4', 'P3', 'This comment is not reported yet.');
    this.note('MOD1', 'P6 and C3: not reported, for direct moderation');
  }

  // --- reports, suspended account ---

  private async moderation(): Promise<void> {
    const report = async (
      seedId: string,
      user: string,
      contentType: string,
      target: string,
      reason: string,
    ): Promise<void> => {
      const body = { contentType, contentId: this.id(target), reason };
      const id = idOf(await (await this.as(user)).post('/reports', body));
      this.note(seedId, `${user} reported ${target}`, id);
    };
    await report('REP1', 'U7', 'post', 'P5', 'Copied from another site');
    await report('REP2', 'U2', 'comment', 'C2', 'Advertising');
    await report('REP3', 'U6', 'review', 'RV1-8', 'Not about the hotel');
    await report('REP4', 'T3', 'itinerary', 'I7', 'Misleading title');
    await (
      await this.as('A1')
    ).patch(`/admin/accounts/${this.id('U3')}/suspend`);
    this.relabel('U3', `Suspended traveller, ${emailOf('U3')}`);
    this.note('LOG1', 'Moderators created and U3 suspended: in the audit log');
    this.note('NOT1', 'U1: unread confirmation, refund and time change');
  }

  // --- items that expire ---

  /** U4, S1 and HOLD-F5: run again right before the evaluation slot. */
  async reapply(): Promise<void> {
    const lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
    await this.db
      .model<User>(User.name)
      .updateOne(
        { email: emailOf('U4') },
        { $set: { failedLoginAttempts: MAX_FAILED_LOGINS, lockUntil } },
      );
    this.note('U4', `Locked until ${lockUntil.toISOString()}`);

    const idle = await new ApiClient(this.options.baseUrl, 'S1').login(
      emailOf('U2'),
      this.options.password,
    );
    const u2 = await this.db
      .model<User>(User.name)
      .findOne({ email: emailOf('U2') });
    const sessions = this.db.model<Session>(Session.name);
    const session = await sessions
      .findOne({ user: u2?._id })
      .sort({ createdAt: -1, _id: -1 });
    await sessions.updateOne(
      { _id: session?._id },
      { $set: { lastActivityAt: new Date(Date.now() - 31 * 60_000) } },
    );
    this.inactiveCookie = idle.cookieHeader();
    this.note('S1', 'U2 session idle for 31 minutes: see s1-cookie.txt');

    if (!this.ids.has('F5')) {
      const f5 = await this.db
        .model<Flight>(Flight.name)
        .findOne({ flightNumber: 'E1105' })
        .sort({ createdAt: -1 });
      if (!f5) throw new Error('F5 does not exist: run the seed first');
      this.ids.set('F5', f5.id);
    }
    const hold = await this.holdFlight('T10', 'F5');
    this.note('HOLD-F5', 'T10 on F5, Pending Payment for 10 minutes', hold);
  }

  /** The `Cookie` header of S1, after `reapply()`. */
  inactiveCookie = '';
}
