import { getModelToken } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import request from 'supertest';
import { Role } from '../src/auth/auth.types';
import { PasswordService } from '../src/auth/password.service';
import { FavouritesModule } from '../src/favourites/favourites.module';
import {
  Favourite,
  FavouriteDocument,
} from '../src/favourites/schemas/favourite.schema';
import { Hotel } from '../src/hotels/schemas/hotel.schema';
import {
  Itinerary,
  Visibility,
} from '../src/itineraries/schemas/itinerary.schema';
import { User } from '../src/users/schemas/user.schema';
import { UserStatus } from '../src/users/user-status';
import { UsersService } from '../src/users/users.service';
import { createTestApp, TestApp } from './helpers/app';

const PASSWORD = 'Passw0rdOk';
type Agent = ReturnType<typeof request.agent>;

interface Item {
  type: string;
  id: string;
  hotel?: { name: string; photo: string | null };
  itinerary?: { title: string; dayCount: number; author: { name: string } };
}
interface Page {
  items: Item[];
  total: number;
  page: number;
  limit: number;
}

describe('Favourites (BON-02; MongoDB in memory)', () => {
  let ctx: TestApp;
  let hotels: Model<Hotel>;
  let itineraries: Model<Itinerary>;
  let users: Model<User>;
  let favourites: Model<FavouriteDocument>;
  let count = 0;

  beforeAll(async () => {
    ctx = await createTestApp({ extraModules: [FavouritesModule] });
    hotels = ctx.moduleRef.get(getModelToken(Hotel.name));
    itineraries = ctx.moduleRef.get(getModelToken(Itinerary.name));
    users = ctx.moduleRef.get(getModelToken(User.name));
    favourites = ctx.moduleRef.get(getModelToken(Favourite.name));
    await favourites.syncIndexes();
  }, 180_000);

  afterAll(async () => {
    await ctx.close();
  });

  async function account(role: Role = Role.USER) {
    count += 1;
    const email = `fav${count}@example.com`;
    const doc = await ctx.moduleRef.get(UsersService).create({
      name: `Fav ${count}`,
      email,
      passwordHash: await ctx.moduleRef.get(PasswordService).hash(PASSWORD),
      role,
    });
    const agent = request.agent(ctx.server);
    await agent
      .post('/api/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);
    return { id: doc.id, agent };
  }

  const makeHotel = (name = 'Nile View', isActive = true) =>
    hotels.create({
      name,
      address: '1 Corniche',
      city: 'cairo',
      country: 'EG',
      starClass: 4,
      isActive,
      photos: [{ url: '/uploads/nile.jpg' }],
    });

  const makeItinerary = (
    owner: string,
    options: { visibility?: Visibility; isHidden?: boolean } = {},
  ) =>
    itineraries.create({
      owner: new Types.ObjectId(owner),
      title: 'A week in Egypt',
      countries: ['EG'],
      startDate: new Date('2027-03-01'),
      visibility: options.visibility ?? Visibility.PUBLIC,
      isHidden: options.isHidden ?? false,
      days: [{ city: 'cairo' }, { city: 'luxor' }],
    });

  const save = (agent: Agent, type: string, id: string) =>
    agent.post('/api/favourites').send({ type, id });
  const list = async (agent: Agent, query = '') =>
    (await agent.get(`/api/favourites${query}`).expect(200)).body as Page;

  describe('who may use favourites', () => {
    it('turns away a guest (401) and every role but user (403)', async () => {
      await request(ctx.server).get('/api/favourites').expect(401);
      for (const role of [Role.ADMIN, Role.HOTEL_MODERATOR]) {
        const { agent } = await account(role);
        await agent.get('/api/favourites').expect(403);
      }
    });

    it('validates the body and the path', async () => {
      const { agent } = await account();
      const res = await save(agent, 'flight', 'nope').expect(400);
      const fields = (res.body as { errors: { field: string }[] }).errors.map(
        (e) => e.field,
      );
      expect(fields).toEqual(expect.arrayContaining(['type', 'id']));
      await agent.delete('/api/favourites/hotel/nope').expect(400);
      await agent.get('/api/favourites?type=post').expect(400);
    });
  });

  describe('saving', () => {
    it('saves a hotel once, shows it, and answers 409 ALREADY_FAVOURITE after', async () => {
      const { agent } = await account();
      const hotel = await makeHotel();
      const res = await save(agent, 'hotel', hotel.id).expect(201);
      expect(res.body).toMatchObject({
        type: 'hotel',
        id: hotel.id,
        hotel: {
          name: 'Nile View',
          address: '1 Corniche',
          photo: '/uploads/nile.jpg',
          rating: { averageRating: null, ratingCount: 0 },
        },
      });
      const again = await save(agent, 'hotel', hotel.id).expect(409);
      expect((again.body as { code: string }).code).toBe('ALREADY_FAVOURITE');
      const page = await list(agent);
      expect(page.total).toBe(1);
      expect(
        (await agent.get(`/api/favourites/hotel/${hotel.id}`).expect(200)).body,
      ).toEqual({ type: 'hotel', id: hotel.id, saved: true });
    });

    it('never stores two copies under parallel saves', async () => {
      const { id, agent } = await account();
      const hotel = await makeHotel();
      const results = await Promise.all(
        Array.from({ length: 5 }, () => save(agent, 'hotel', hotel.id)),
      );
      expect(results.filter((r) => r.status === 201)).toHaveLength(1);
      expect(results.filter((r) => r.status === 409)).toHaveLength(4);
      expect(
        await favourites.countDocuments({ user: new Types.ObjectId(id) }),
      ).toBe(1);
    });

    it('saves only public, visible itineraries (404 otherwise, nothing revealed)', async () => {
      const author = await account();
      const { agent } = await account();
      const priv = await makeItinerary(author.id, {
        visibility: Visibility.PRIVATE,
      });
      const hidden = await makeItinerary(author.id, { isHidden: true });
      const inactiveHotel = await makeHotel('Closed', false);
      await save(agent, 'itinerary', priv.id).expect(404);
      await save(agent, 'itinerary', hidden.id).expect(404);
      await save(agent, 'hotel', inactiveHotel.id).expect(404);
      await save(agent, 'hotel', priv.id).expect(404);

      const shown = await makeItinerary(author.id);
      const res = await save(agent, 'itinerary', shown.id).expect(201);
      expect(res.body).toMatchObject({
        type: 'itinerary',
        itinerary: {
          title: 'A week in Egypt',
          dayCount: 2,
          startDate: '2027-03-01',
          author: { name: (await users.findById(author.id))!.name },
        },
      });
    });
  });

  describe('ownership', () => {
    it('keeps each user’s favourites to themselves', async () => {
      const owner = await account();
      const other = await account();
      const hotel = await makeHotel();
      await save(owner.agent, 'hotel', hotel.id).expect(201);

      expect((await list(other.agent)).total).toBe(0);
      expect(
        (await other.agent.get(`/api/favourites/hotel/${hotel.id}`).expect(200))
          .body,
      ).toMatchObject({ saved: false });
      await other.agent.delete(`/api/favourites/hotel/${hotel.id}`).expect(404);
      expect((await list(owner.agent)).total).toBe(1);

      await owner.agent.delete(`/api/favourites/hotel/${hotel.id}`).expect(204);
      await owner.agent.delete(`/api/favourites/hotel/${hotel.id}`).expect(404);
      expect((await list(owner.agent)).total).toBe(0);
    });
  });

  describe('items that stop being visible', () => {
    it('drops a deactivated hotel off the list and brings it back when reactivated', async () => {
      const { agent } = await account();
      const hotel = await makeHotel();
      await save(agent, 'hotel', hotel.id).expect(201);
      await hotels.updateOne({ _id: hotel._id }, { isActive: false });
      expect(await list(agent)).toMatchObject({ items: [], total: 0 });
      await hotels.updateOne({ _id: hotel._id }, { isActive: true });
      expect((await list(agent)).total).toBe(1);
    });

    it('drops an itinerary made private, hidden, or whose owner is deactivated', async () => {
      const author = await account();
      const { agent } = await account();
      const a = await makeItinerary(author.id);
      const b = await makeItinerary(author.id);
      await save(agent, 'itinerary', a.id).expect(201);
      await save(agent, 'itinerary', b.id).expect(201);
      expect((await list(agent)).total).toBe(2);

      await itineraries.updateOne(
        { _id: a._id },
        { visibility: Visibility.PRIVATE },
      );
      await itineraries.updateOne({ _id: b._id }, { isHidden: true });
      expect((await list(agent)).total).toBe(0);

      await itineraries.updateMany(
        { _id: { $in: [a._id, b._id] } },
        { visibility: Visibility.PUBLIC, isHidden: false },
      );
      expect((await list(agent)).total).toBe(2);
      await users.updateOne(
        { _id: author.id },
        { status: UserStatus.DEACTIVATED },
      );
      expect((await list(agent)).total).toBe(0);
    });

    it('counts and pages only visible items, newest first, and filters by type', async () => {
      const author = await account();
      const { agent } = await account();
      const saved: string[] = [];
      for (let i = 0; i < 12; i += 1) {
        const hotel = await makeHotel(`Hotel ${i}`);
        await save(agent, 'hotel', hotel.id).expect(201);
        saved.push(hotel.id);
      }
      await hotels.updateOne({ _id: saved[0] }, { isActive: false });
      const itinerary = await makeItinerary(author.id);
      await save(agent, 'itinerary', itinerary.id).expect(201);

      const first = await list(agent, '?page=1');
      expect(first.total).toBe(12);
      expect(first.items).toHaveLength(10);
      expect(first.items[0]).toMatchObject({
        type: 'itinerary',
        id: itinerary.id,
      });
      const second = await list(agent, '?page=2');
      expect(second.items).toHaveLength(2);
      expect(second.items.map((i) => i.id)).not.toContain(saved[0]);

      const onlyHotels = await list(agent, '?type=hotel');
      expect(onlyHotels.total).toBe(11);
      expect(onlyHotels.items.every((i) => i.type === 'hotel')).toBe(true);
      const onlyItineraries = await list(agent, '?type=itinerary');
      expect(onlyItineraries.total).toBe(1);
    });
  });
});
