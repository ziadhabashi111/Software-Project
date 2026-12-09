import { getModelToken } from '@nestjs/mongoose';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Model, Types } from 'mongoose';
import request from 'supertest';
import { AdminModule } from '../src/admin/admin.module';
import { AuditModule } from '../src/audit/audit.module';
import { Role } from '../src/auth/auth.types';
import { PasswordService } from '../src/auth/password.service';
import { FlightsModule } from '../src/flights/flights.module';
import {
  Airline,
  AirlineDocument,
} from '../src/flights/schemas/airline.schema';
import { UsersService } from '../src/users/users.service';
import { createTestApp, TestApp } from './helpers/app';

jest.setTimeout(60_000);

const PASSWORD = 'Passw0rdOk';

/** The helper checks the real format from the first bytes (GEN-08). */
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(64, 1),
]);
const JPG = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.alloc(64, 2),
]);

interface AirlineBody {
  id: string;
  logoUrl: string | null;
}

interface ErrorBody {
  errors?: { field: string; messages: string[] }[];
}

describe('Airline logo (FLT-01, GEN-08; real upload helper, MongoDB in memory)', () => {
  let ctx: TestApp;
  let users: UsersService;
  let passwords: PasswordService;
  let airlines: Model<AirlineDocument>;
  let uploadDir: string;
  let counter = 0;

  beforeAll(async () => {
    // A private folder for this test's files; nothing lands in backend/uploads.
    uploadDir = await mkdtemp(join(tmpdir(), 'airline-logo-'));
    process.env.UPLOAD_DIR = uploadDir;
    ctx = await createTestApp({
      extraModules: [AuditModule, AdminModule, FlightsModule],
    });
    users = ctx.moduleRef.get(UsersService);
    passwords = ctx.moduleRef.get(PasswordService);
    airlines = ctx.moduleRef.get(getModelToken(Airline.name));
  }, 180_000);

  afterAll(async () => {
    await ctx.close();
    delete process.env.UPLOAD_DIR;
    await rm(uploadDir, { recursive: true, force: true });
  });

  async function loggedInAs(role: Role, providerId?: string) {
    counter += 1;
    const email = `logo${counter}@example.com`;
    await users.create({
      name: `User ${counter}`,
      email,
      passwordHash: await passwords.hash(PASSWORD),
      role,
      ...(providerId ? { providerId } : {}),
    });
    const client = request.agent(ctx.server);
    await client
      .post('/api/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);
    return client;
  }

  const newAirline = async () => {
    counter += 1;
    return airlines.create({
      name: `Logo Air ${counter}`,
      code: `L${String(counter).padStart(2, '0')}`.slice(0, 3),
    });
  };

  const files = () => readdir(uploadDir);
  const fileOf = (url: string) => join(uploadDir, url.split('/').pop() ?? '');

  it('lets the airline’s moderator upload a logo, stored through the helper', async () => {
    const airline = await newAirline();
    const mod = await loggedInAs(Role.AIRLINE_MODERATOR, airline.id);

    const res = await mod
      .post(`/api/airlines/${airline.id}/logo`)
      .attach('images', PNG, { filename: 'logo.png', contentType: 'image/png' })
      .expect(201);
    const body = res.body as AirlineBody;

    expect(body.logoUrl).toMatch(/\/uploads\/[0-9a-f-]+\.png$/);
    expect(existsSync(fileOf(body.logoUrl as string))).toBe(true);
    expect((await airlines.findById(airline._id))?.logoUrl).toBe(body.logoUrl);
  });

  it('replaces the old logo and deletes its file (one logo per airline)', async () => {
    const airline = await newAirline();
    const mod = await loggedInAs(Role.AIRLINE_MODERATOR, airline.id);
    const url = `/api/airlines/${airline.id}/logo`;

    const first = (
      await mod.post(url).attach('images', PNG, 'a.png').expect(201)
    ).body as AirlineBody;
    const second = (
      await mod.post(url).attach('images', JPG, 'b.jpg').expect(201)
    ).body as AirlineBody;

    expect(second.logoUrl).toMatch(/\.jpg$/);
    expect(second.logoUrl).not.toBe(first.logoUrl);
    expect(existsSync(fileOf(first.logoUrl as string))).toBe(false);
    expect(existsSync(fileOf(second.logoUrl as string))).toBe(true);
  });

  it('rejects a file that is not really a JPG or PNG, and stores nothing', async () => {
    const airline = await newAirline();
    const mod = await loggedInAs(Role.AIRLINE_MODERATOR, airline.id);
    const before = (await files()).length;

    const res = await mod
      .post(`/api/airlines/${airline.id}/logo`)
      .attach('images', Buffer.from('MZ not an image at all'), {
        filename: 'logo.png',
        contentType: 'image/png',
      })
      .expect(400);
    expect((res.body as ErrorBody).errors?.[0]).toMatchObject({
      field: 'images',
    });
    expect((res.body as ErrorBody).errors?.[0].messages[0]).toMatch(
      /JPG or PNG/,
    );
    expect((await files()).length).toBe(before);
    expect((await airlines.findById(airline._id))?.logoUrl).toBeUndefined();
  });

  it('rejects a file over 5 MB, and stores nothing', async () => {
    const airline = await newAirline();
    const mod = await loggedInAs(Role.AIRLINE_MODERATOR, airline.id);
    const before = (await files()).length;
    const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024, 0)]);

    const res = await mod
      .post(`/api/airlines/${airline.id}/logo`)
      .attach('images', big, 'big.png')
      .expect(400);
    expect((res.body as ErrorBody).errors?.[0].messages[0]).toMatch(/5 MB/);
    expect((await files()).length).toBe(before);
  });

  it('accepts only one file', async () => {
    const airline = await newAirline();
    const mod = await loggedInAs(Role.AIRLINE_MODERATOR, airline.id);
    await mod
      .post(`/api/airlines/${airline.id}/logo`)
      .attach('images', PNG, 'a.png')
      .attach('images', JPG, 'b.jpg')
      .expect(400);
  });

  it('keeps another airline’s moderator, travellers and guests out (403/401), storing nothing', async () => {
    const airline = await newAirline();
    const other = await newAirline();
    const url = `/api/airlines/${airline.id}/logo`;
    const before = (await files()).length;

    const stranger = await loggedInAs(Role.AIRLINE_MODERATOR, other.id);
    await stranger.post(url).attach('images', PNG, 'a.png').expect(403);
    const traveller = await loggedInAs(Role.USER);
    await traveller.post(url).attach('images', PNG, 'a.png').expect(403);
    await request(ctx.server)
      .post(url)
      .attach('images', PNG, 'a.png')
      .expect(401);

    expect((await files()).length).toBe(before);
    expect((await airlines.findById(airline._id))?.logoUrl).toBeUndefined();
  });

  it('lets an admin upload the logo, and answers 404 for an unknown airline', async () => {
    const airline = await newAirline();
    const admin = await loggedInAs(Role.ADMIN);
    await admin
      .post(`/api/airlines/${airline.id}/logo`)
      .attach('images', PNG, 'a.png')
      .expect(201);
    await admin
      .post(`/api/airlines/${new Types.ObjectId().toString()}/logo`)
      .attach('images', PNG, 'a.png')
      .expect(404);
  });

  describe('PATCH logoUrl takes only an upload made through the helper', () => {
    it('refuses any other URL', async () => {
      const airline = await newAirline();
      const mod = await loggedInAs(Role.AIRLINE_MODERATOR, airline.id);
      const res = await mod
        .patch(`/api/airlines/${airline.id}`)
        .send({ logoUrl: 'https://example.com/someone-elses-logo.png' })
        .expect(400);
      expect((res.body as ErrorBody).errors?.[0].field).toBe('logoUrl');
      expect((await airlines.findById(airline._id))?.logoUrl).toBeUndefined();
    });

    it('accepts my own stand-alone upload once, and not for a second airline', async () => {
      const airline = await newAirline();
      const mod = await loggedInAs(Role.AIRLINE_MODERATOR, airline.id);
      const uploaded = await mod
        .post('/api/uploads/images?kind=airlineLogo')
        .attach('images', PNG, 'logo.png')
        .expect(201);
      const logoUrl = (uploaded.body as { images: { url: string }[] }).images[0]
        .url;

      const res = await mod
        .patch(`/api/airlines/${airline.id}`)
        .send({ logoUrl })
        .expect(200);
      expect((res.body as AirlineBody).logoUrl).toBe(logoUrl);

      // The same file cannot be claimed again (by this or any airline).
      await mod
        .patch(`/api/airlines/${airline.id}`)
        .send({ logoUrl })
        .expect(400);
    });

    it('refuses an upload made by someone else', async () => {
      const airline = await newAirline();
      const other = await newAirline();
      const mod = await loggedInAs(Role.AIRLINE_MODERATOR, airline.id);
      const stranger = await loggedInAs(Role.AIRLINE_MODERATOR, other.id);
      const uploaded = await stranger
        .post('/api/uploads/images?kind=airlineLogo')
        .attach('images', PNG, 'logo.png')
        .expect(201);
      const logoUrl = (uploaded.body as { images: { url: string }[] }).images[0]
        .url;
      await mod
        .patch(`/api/airlines/${airline.id}`)
        .send({ logoUrl })
        .expect(400);
    });
  });
});
