import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { Connection, Types } from 'mongoose';
import Stripe from 'stripe';
import { configureApp } from '../src/app.setup';
import { Role } from '../src/auth/auth.types';
import { PasswordService } from '../src/auth/password.service';
import { STRIPE_CLIENT } from '../src/payments/stripe.provider';
import { ReferenceDataSeeder } from '../src/reference-data/reference-data.seeder';
import { ApiClient } from '../src/seed/evaluation/api-client';
import { addDays, emailOf } from '../src/seed/evaluation/evaluation-data';
import {
  SITE_IMAGES,
  useSiteImages,
} from '../src/seed/evaluation/evaluation-images';
import { testFiles } from '../src/seed/evaluation/evaluation-files';
import { EvaluationReset } from '../src/seed/evaluation/evaluation-reset';
import {
  EvaluationSeeder,
  ManifestEntry,
} from '../src/seed/evaluation/evaluation-seeder';
import { UsersService } from '../src/users/users.service';

/**
 * GEN-12: the evaluation seed against the real AppModule, with a fake Stripe
 * and an in-memory MongoDB. Checks the rows of the guide's Seed List, then
 * that the reset takes back exactly what the seed added.
 */
const PASSWORD = 'Evaluation2026';
const WEBHOOK_SECRET = 'whsec_evaluation_test';
const D = addDays(new Date().toISOString().slice(0, 10), 5);
const REFERENCE = [
  'airports',
  'attractions',
  'cities',
  'countries',
  'currencies',
  'exchange_rates',
];

interface Intent {
  id: string;
  status: string;
  amount: number;
  amount_received: number;
  currency: string;
  client_secret: string;
  metadata: Record<string, string>;
}

/** Only the calls the backend makes; signatures are checked for real. */
function fakeStripe() {
  const intents = new Map<string, Intent>();
  let sequence = 0;
  const next = (prefix: string) => `${prefix}_seed${(sequence += 1)}`;
  return {
    intents,
    webhooks: new Stripe('sk_test_fake').webhooks,
    paymentIntents: {
      create: (params: Pick<Intent, 'amount' | 'currency' | 'metadata'>) => {
        const id = next('pi');
        const intent: Intent = {
          id,
          status: 'requires_payment_method',
          amount: params.amount,
          amount_received: 0,
          currency: params.currency,
          client_secret: `${id}_secret_x`,
          metadata: params.metadata,
        };
        intents.set(id, intent);
        return Promise.resolve(intent);
      },
      retrieve: (id: string) => Promise.resolve(intents.get(id)),
      confirm: (id: string) => {
        const intent = intents.get(id)!;
        intent.status = 'succeeded';
        intent.amount_received = intent.amount;
        return Promise.resolve(intent);
      },
      cancel: (id: string) => {
        const intent = intents.get(id)!;
        intent.status = 'canceled';
        return Promise.resolve(intent);
      },
    },
    refunds: {
      create: () => Promise.resolve({ id: next('re'), status: 'succeeded' }),
      retrieve: (id: string) => Promise.resolve({ id, status: 'succeeded' }),
    },
  };
}

describe('Evaluation seed (GEN-12; real AppModule, MongoDB replica set)', () => {
  let mongo: MongoMemoryReplSet;
  let app: INestApplication;
  let db: Connection;
  let baseUrl: string;
  let uploadDir: string;
  let manifest: ManifestEntry[];
  const stripe = fakeStripe();
  const saved = { ...process.env };

  const row = (collection: string, seedId: string) => {
    const id = manifest.find((e) => e.seedId === seedId)?.id;
    if (!id) throw new Error(`${seedId} is not in the manifest`);
    return db.collection(collection).findOne({ _id: new Types.ObjectId(id) });
  };
  const idOf = (seedId: string): string =>
    manifest.find((e) => e.seedId === seedId)!.id!;
  const signIn = (seedId: string) =>
    new ApiClient(baseUrl, seedId).login(emailOf(seedId), PASSWORD);

  async function counts(): Promise<Record<string, number>> {
    const result: Record<string, number> = {};
    for (const { name } of await db.db!.listCollections().toArray()) {
      if (REFERENCE.includes(name)) continue;
      const count = await db.collection(name).countDocuments();
      if (count > 0) result[name] = count;
    }
    return result;
  }

  async function seed(): Promise<EvaluationSeeder> {
    const seeder = new EvaluationSeeder(app, {
      date: D,
      password: PASSWORD,
      webhookSecret: WEBHOOK_SECRET,
      baseUrl,
    });
    manifest = await seeder.run();
    return seeder;
  }

  beforeAll(async () => {
    mongo = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
      instanceOpts: [{ launchTimeout: 120_000 }],
    });
    uploadDir = mkdtempSync(join(tmpdir(), 'evaluation-uploads-'));
    Object.assign(process.env, {
      MONGODB_URI: mongo.getUri('evaluation'),
      JWT_SECRET: 'an-e2e-secret-with-more-than-16-chars',
      JWT_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
      COOKIE_SECURE: 'false',
      STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
      UPLOAD_DIR: uploadDir,
      SMTP_HOST: '',
      NODE_ENV: 'test',
    });
    const { AppModule } =
      jest.requireActual<typeof import('../src/app.module')>(
        '../src/app.module',
      );
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STRIPE_CLIENT)
      .useValue(stripe)
      .compile();
    app = moduleRef.createNestApplication({ rawBody: true });
    configureApp(app);
    await app.listen(0, '127.0.0.1');
    const address = (
      app.getHttpServer() as { address(): { port: number } }
    ).address();
    baseUrl = `http://127.0.0.1:${address.port}/api`;
    db = app.get<Connection>(getConnectionToken());
    await Promise.all(Object.values(db.models).map((m) => m.syncIndexes()));
    await app.get(ReferenceDataSeeder).seedFromFiles();
    // Cached today, so no test calls the exchange rate API.
    await db.collection('exchange_rates').insertOne({
      base: 'USD',
      rates: { USD: 1, EGP: 50, EUR: 0.9 },
      rateDate: new Date().toISOString().slice(0, 10),
      fetchedAt: new Date(),
    });
  }, 180_000);

  afterAll(async () => {
    await app?.close();
    await mongo?.stop();
    rmSync(uploadDir, { recursive: true, force: true });
    process.env = saved;
  });

  it('seeds every row and takes back exactly that', async () => {
    // Someone else's data, which the seed and the reset must leave alone.
    const other = await app.get(UsersService).create({
      name: 'Other Admin',
      email: 'other@example.com',
      passwordHash: await app.get(PasswordService).hash(PASSWORD),
      role: Role.ADMIN,
    });
    const before = await counts();

    const seeder = await seed();

    // Accounts (U1-U7, M1-M5, ACC-LIST)
    const users = db.collection('users');
    expect(await users.countDocuments()).toBeGreaterThanOrEqual(12);
    expect((await row('users', 'U3'))?.status).toBe('suspended');
    const locked = await users.findOne({ email: emailOf('U4') });
    expect(locked?.failedLoginAttempts).toBe(5);
    expect(+(locked?.lockUntil as Date)).toBeGreaterThan(Date.now());
    for (const m of ['M1', 'M2', 'M3', 'M4', 'M5']) {
      expect((await row('users', m))?.mustChangePassword).toBe(false);
    }
    await expect(signIn('U7')).resolves.toBeDefined();
    await expect(signIn('U4')).rejects.toThrow();
    await expect(signIn('U3')).rejects.toThrow();

    // Flight bookings
    const status = async (collection: string, seedId: string) =>
      (await row(collection, seedId))?.status as string;
    for (const id of ['FB1', 'FB3', 'FB4', 'FB5']) {
      expect(await status('flightbookings', id)).toBe('CONFIRMED');
    }
    expect(await status('flightbookings', 'FB2')).toBe('CANCELLED');
    expect(await status('flightbookings', 'FB6')).toBe('COMPLETED');
    expect(await status('flightbookings', 'FB7')).toBe('EXPIRED');
    const fb7 = await row('flightbookings', 'FB7');
    const fb7Payment = fb7?.payment as { paymentIntentId: string };
    expect(stripe.intents.get(fb7Payment.paymentIntentId)?.status).toBe(
      'canceled',
    );
    expect((await row('flightbookings', 'FB3'))?.price).toMatchObject({
      total: 1000,
    });
    const f3 = await row('flights', 'F3');
    expect(f3?.cabins).toMatchObject([
      { cabinClass: 'Economy', totalSeats: 1, bookedSeats: 0, heldSeats: 0 },
    ]);
    const f5 = await row('flights', 'F5');
    expect(f5?.cabins).toMatchObject([
      { cabinClass: 'Economy', bookedSeats: 1, heldSeats: 1 },
      { cabinClass: 'Business' },
    ]);

    // What cancelling FB3 and HB4 would pay back today is date dependent; the
    // policy in force on D is what the guide counts on.
    expect((await row('airlines', 'AL1'))?.cancellationPolicy).toMatchObject([
      { daysBefore: 7, refundPercent: 100 },
      { daysBefore: 3, refundPercent: 50 },
      { daysBefore: 1, refundPercent: 20 },
    ]);

    // Hotel bookings and reviews
    for (const id of ['HB2', 'HB4', 'HB5']) {
      expect(await status('hotel_reservations', id)).toBe('CONFIRMED');
    }
    expect(await status('hotel_reservations', 'HB1')).toBe('COMPLETED');
    expect(await status('hotel_reservations', 'HB3')).toBe('EXPIRED');
    expect(await status('hotel_reservations', 'HB6')).toBe('CANCELLED');
    const hb3 = await row('hotel_reservations', 'HB3');
    const hb3Payment = hb3?.payment as { stripePaymentIntentId: string };
    expect(stripe.intents.get(hb3Payment.stripePaymentIntentId)?.status).toBe(
      'canceled',
    );
    const guest = new ApiClient(baseUrl);
    const reviews = await guest.get<{ total: number }>(
      `/hotels/${idOf('H1')}/reviews`,
    );
    expect(reviews.total).toBe(11);

    // Searches of the demo
    const search = (from: string, to: string, day: number) =>
      guest.get<{ outbound?: { total: number }; total?: number }>(
        `/flights/search?from=${from}&to=${to}&date=${addDays(D, day)}`,
      );
    expect(JSON.stringify(await search('CAI', 'DXB', 5))).toContain('E1101');
    expect(JSON.stringify(await search('DXB', 'CAI', 9))).toContain('E1102');
    expect(JSON.stringify(await search('RUH', 'HND', 5))).not.toContain('E1');

    // Itineraries: 60 days, the clone, and the budget total of I4
    expect((await row('itineraries', 'I3'))?.days).toHaveLength(60);
    expect((await row('itineraries', 'I3c'))?.days).toHaveLength(60);
    const u1 = await signIn('U1');
    const summary = await u1.get<{ totals: Record<string, number> }>(
      `/itineraries/${idOf('I4')}/budget-summary`,
    );
    expect(summary.totals.total).toBe(4500);

    // Blog scores: P4 = 1 ... P12 = 9, P13 = P14 = 10
    const scores: number[] = [];
    for (let i = 4; i <= 14; i += 1) {
      const post = await row('posts', `P${i}`);
      scores.push((post?.likeCount as number) + (post?.commentCount as number));
    }
    expect(scores).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10]);
    expect((await row('posts', 'P13'))?.publishedAt).not.toEqual(
      (await row('posts', 'P14'))?.publishedAt,
    );

    // Reports, audit log, U1's unread notifications
    expect(
      await db.collection('reports').countDocuments({ status: 'open' }),
    ).toBe(4);
    expect(
      await db.collection('auditlogs').countDocuments(),
    ).toBeGreaterThanOrEqual(3);
    const unread = await u1.get<{ items: { type: string; read: boolean }[] }>(
      '/notifications',
    );
    expect(new Set(unread.items.map((n) => n.type)).size).toBeGreaterThan(2);
    expect(unread.items.every((n) => !n.read)).toBe(true);

    // FB1 and HB2 keep U1 from deactivating the account (ACC-S07)
    await expect(u1.send('DELETE', '/users/me?confirm=true')).rejects.toThrow(
      /answered 409/,
    );

    // S1 is refused, and the expiring items can be created again
    const idle = (path: string) =>
      fetch(`${baseUrl}${path}`, {
        headers: { cookie: seeder.inactiveCookie },
      });
    expect((await idle('/users/me')).status).toBe(401);
    const again = new EvaluationSeeder(app, {
      date: D,
      password: PASSWORD,
      webhookSecret: WEBHOOK_SECRET,
      baseUrl,
    });
    await again.reapply();
    expect(again.manifest.map((e) => e.seedId)).toEqual([
      'U4',
      'S1',
      'HOLD-F5',
    ]);

    // Reset: only the other admin is left, and seeding works once more
    await new EvaluationReset(app).run();
    expect(await counts()).toEqual(before);
    expect(await users.findOne({ _id: other._id })).not.toBeNull();
    await seed();
    expect(await status('flightbookings', 'FB1')).toBe('CONFIRMED');
  }, 300_000);

  it('points every seeded image at the deployed site with --site', async () => {
    // Every local link of the app, wherever it is stored
    const all = async () =>
      JSON.stringify(
        await Promise.all(
          ['airlines', 'hotels', 'posts', 'itineraries'].map((name) =>
            db.collection(name).find().toArray(),
          ),
        ),
      );
    expect(await all()).toContain('/uploads/');
    const moved = await useSiteImages(app, 'https://site.example');
    expect(moved).toBe(9);
    const after = await all();
    expect(after).not.toContain('/uploads/');
    expect(after.match(/https:\/\/site\.example\/evaluation\//g)).toHaveLength(
      9,
    );
    expect((await row('hotels', 'H1'))?.photos).toMatchObject(
      [1, 2, 3].map((n) => ({
        url: `https://site.example/evaluation/image-${n}.png`,
      })),
    );
    expect(readdirSync(uploadDir)).toEqual([]);
    // The frontend serves exactly these files
    for (const name of SITE_IMAGES) {
      const served = readFileSync(
        join(__dirname, '../../frontend/public/evaluation', name),
      );
      expect(served.equals(testFiles()[name])).toBe(true);
    }
  });

  it("keeps other people's records when it resets", async () => {
    const u1 = await signIn('U1');
    const other = await new ApiClient(baseUrl).login(
      'other@example.com',
      PASSWORD,
    );
    // Another airline's flight that a seeded traveller books, and another
    // author's post that a seeded traveller likes and comments on.
    const airline = await other.post('/airlines', {
      name: 'Kept Airline',
      code: 'KA',
    });
    const flight = new Types.ObjectId();
    const template = await row('flights', 'F4');
    const cabins = template?.cabins as Record<string, unknown>[];
    await db.collection('flights').insertOne({
      ...template,
      _id: flight,
      airlineId: new Types.ObjectId(airline.id as string),
      flightNumber: 'KA900',
      cabins: cabins.map((c) => ({
        ...c,
        _id: new Types.ObjectId(),
        bookedSeats: 3,
        heldSeats: 0,
      })),
    });
    await u1.post('/flight-bookings/hold', {
      outbound: { flightId: String(flight), cabinClass: 'Economy' },
      passengers: [
        {
          fullName: 'Salma Adel',
          dateOfBirth: '1995-04-12',
          documentNumber: 'A1234567',
          type: 'adult',
        },
      ],
    });
    const otherUser = await db
      .collection('users')
      .findOne({ email: 'other@example.com' });
    const post = new Types.ObjectId();
    await db.collection('posts').insertOne({
      ...(await row('posts', 'P3')),
      _id: post,
      author: otherUser?._id,
    });
    await db.collection('comments').insertOne({
      post,
      author: otherUser?._id,
      body: 'Mine',
      isHidden: false,
    });
    await u1.post(`/posts/${String(post)}/like`);
    await u1.post(`/posts/${String(post)}/comments`, { body: 'Seeded' });

    await new EvaluationReset(app).run();

    const kept = await db.collection('flights').findOne({ _id: flight });
    expect(kept?.cabins).toMatchObject([
      { cabinClass: 'Economy', bookedSeats: 3, heldSeats: 0 },
      { cabinClass: 'Business', bookedSeats: 3 },
    ]);
    expect(await db.collection('posts').findOne({ _id: post })).toMatchObject({
      likeCount: 0,
      commentCount: 1,
    });
    expect(await db.collection('airlines').countDocuments()).toBe(1);
    expect(await db.collection('users').countDocuments()).toBe(1);
    expect(await db.collection('flightbookings').countDocuments()).toBe(0);
  }, 120_000);
});
