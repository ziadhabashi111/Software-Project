import { ConflictException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { Model, PipelineStage } from 'mongoose';
import { Role } from '../auth/auth.types';
import type { AuthUser } from '../auth/auth.types';
import type { Hotel } from '../hotels/schemas/hotel.schema';
import type { Itinerary } from '../itineraries/schemas/itinerary.schema';
import type { User } from '../users/schemas/user.schema';
import { FavouritesService } from './favourites.service';
import { FavouriteType } from './schemas/favourite.schema';
import type { Favourite } from './schemas/favourite.schema';

const me: AuthUser = { id: new Types.ObjectId().toString(), role: Role.USER };
const HOTEL_ID = new Types.ObjectId();

const duplicateKey = () => Object.assign(new Error('dup'), { code: 11000 });

/** `findOne(...).select(...).lean()` resolving to `row`. */
function findOneReturning(row: unknown) {
  return jest.fn(() => ({
    select: () => ({ lean: () => Promise.resolve(row) }),
  }));
}

const activeHotel = {
  _id: HOTEL_ID,
  name: 'Nile View',
  city: 'cairo',
  country: 'EG',
  starClass: 4,
  isActive: true,
  photos: [{ url: '/uploads/a.jpg' }, { url: '/uploads/b.jpg' }],
};

function build(options: { hotel?: unknown } = {}) {
  const favourites = {
    create: jest.fn().mockResolvedValue({ createdAt: new Date('2026-12-11') }),
    deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }),
    exists: jest.fn().mockResolvedValue({ _id: new Types.ObjectId() }),
    aggregate: jest.fn().mockResolvedValue([{ items: [], total: [] }]),
  };
  const hotels = {
    findOne: findOneReturning(
      options.hotel === undefined ? activeHotel : options.hotel,
    ),
    collection: { name: 'hotels' },
  };
  const itineraries = {
    findOne: findOneReturning(null),
    collection: { name: 'itineraries' },
  };
  const users = {
    findOne: findOneReturning(null),
    collection: { name: 'users' },
  };
  const service = new FavouritesService(
    favourites as unknown as Model<Favourite>,
    hotels as unknown as Model<Hotel>,
    itineraries as unknown as Model<Itinerary>,
    users as unknown as Model<User>,
  );
  return { service, favourites, hotels, itineraries };
}

describe('FavouritesService (BON-02)', () => {
  describe('add', () => {
    it('saves an active hotel for the caller and returns its card', async () => {
      const { service, favourites, hotels } = build();
      const item = await service.add(
        me,
        FavouriteType.HOTEL,
        HOTEL_ID.toString(),
      );
      expect(hotels.findOne).toHaveBeenCalledWith({
        _id: HOTEL_ID,
        isActive: true,
      });
      expect(favourites.create).toHaveBeenCalledWith({
        user: new Types.ObjectId(me.id),
        type: FavouriteType.HOTEL,
        targetId: HOTEL_ID,
      });
      expect(item).toEqual({
        type: FavouriteType.HOTEL,
        id: HOTEL_ID.toString(),
        savedAt: '2026-12-11T00:00:00.000Z',
        hotel: {
          id: HOTEL_ID.toString(),
          name: 'Nile View',
          city: 'cairo',
          country: 'EG',
          starClass: 4,
          photoUrl: '/uploads/a.jpg',
        },
      });
    });

    it('answers 404 and saves nothing for a deactivated or missing hotel', async () => {
      const { service, favourites } = build({ hotel: null });
      await expect(
        service.add(me, FavouriteType.HOTEL, HOTEL_ID.toString()),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(favourites.create).not.toHaveBeenCalled();
    });

    it('answers 404 for an itinerary that is not public, hidden or missing', async () => {
      const { service, favourites, itineraries } = build();
      await expect(
        service.add(me, FavouriteType.ITINERARY, HOTEL_ID.toString()),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(itineraries.findOne).toHaveBeenCalledWith({
        _id: HOTEL_ID,
        visibility: 'public',
        isHidden: { $ne: true },
      });
      expect(favourites.create).not.toHaveBeenCalled();
    });

    // The unique { user, type, targetId } index decides, so parallel saves cannot duplicate.
    it('turns a duplicate key into 409 ALREADY_FAVOURITE', async () => {
      const { service, favourites } = build();
      favourites.create.mockRejectedValueOnce(duplicateKey());
      const error = await service
        .add(me, FavouriteType.HOTEL, HOTEL_ID.toString())
        .catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(ConflictException);
      expect((error as ConflictException).getResponse()).toMatchObject({
        code: 'ALREADY_FAVOURITE',
      });
    });
  });

  describe('ownership', () => {
    it('removes only from the caller’s own favourites', async () => {
      const { service, favourites } = build();
      await service.remove(me, FavouriteType.HOTEL, HOTEL_ID.toString());
      expect(favourites.deleteOne).toHaveBeenCalledWith({
        user: new Types.ObjectId(me.id),
        type: FavouriteType.HOTEL,
        targetId: HOTEL_ID,
      });
    });

    it('answers 404 when the item is not in the caller’s favourites', async () => {
      const { service, favourites } = build();
      favourites.deleteOne.mockResolvedValueOnce({ deletedCount: 0 });
      await expect(
        service.remove(me, FavouriteType.HOTEL, HOTEL_ID.toString()),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('reads the saved state for the caller only', async () => {
      const { service, favourites } = build();
      favourites.exists.mockResolvedValueOnce(null);
      await expect(
        service.state(me, FavouriteType.HOTEL, HOTEL_ID.toString()),
      ).resolves.toEqual({
        type: FavouriteType.HOTEL,
        id: HOTEL_ID.toString(),
        saved: false,
      });
      expect(favourites.exists).toHaveBeenCalledWith({
        user: new Types.ObjectId(me.id),
        type: FavouriteType.HOTEL,
        targetId: HOTEL_ID,
      });
    });

    it('lists only the caller’s favourites and filters visibility before paging', async () => {
      const { service, favourites } = build();
      const page = await service.list(me, {
        type: FavouriteType.HOTEL,
        page: 2,
        limit: 10,
      });
      expect(page).toEqual({ items: [], total: 0, page: 2, limit: 10 });
      const [pipeline] = favourites.aggregate.mock.calls[0] as [
        PipelineStage[],
      ];
      expect(pipeline[0]).toEqual({
        $match: { user: new Types.ObjectId(me.id), type: FavouriteType.HOTEL },
      });
      const visible = pipeline.findIndex(
        (stage) => '$match' in stage && '$or' in stage.$match,
      );
      const facet = pipeline.findIndex((stage) => '$facet' in stage);
      expect(visible).toBeGreaterThan(0);
      expect(facet).toBeGreaterThan(visible);
    });
  });
});
