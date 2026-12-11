import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import type { AuthUser } from '../auth/auth.types';
import {
  type Paginated,
  skipFor,
  toPage,
} from '../common/pagination/pagination';
import { HotelRatings } from '../hotel-bookings/hotel-ratings';
import type { RatingSummary } from '../hotel-bookings/review-view';
import { Hotel } from '../hotels/schemas/hotel.schema';
import { Itinerary, Visibility } from '../itineraries/schemas/itinerary.schema';
import { User } from '../users/schemas/user.schema';
import { UserStatus } from '../users/user-status';
import type {
  FavouriteHotel,
  FavouriteItem,
  FavouriteItinerary,
  FavouriteState,
} from './favourite-view';
import { Favourite, FavouriteType } from './schemas/favourite.schema';

const isDuplicateKey = (error: unknown): boolean =>
  (error as { code?: number }).code === 11000;

const NOT_FOUND: Record<FavouriteType, string> = {
  [FavouriteType.HOTEL]: 'Hotel not found',
  [FavouriteType.ITINERARY]: 'Itinerary not found',
};

/** A hotel as the list reads it: only the fields the card needs. */
type HotelRow = Pick<
  Hotel,
  | 'name'
  | 'address'
  | 'city'
  | 'country'
  | 'starClass'
  | 'amenities'
  | 'isActive'
> & { _id: Types.ObjectId; photos: { url: string }[] };

type ItineraryRow = Pick<
  Itinerary,
  | 'title'
  | 'countries'
  | 'startDate'
  | 'visibility'
  | 'isHidden'
  | 'owner'
  | 'updatedAt'
> & { _id: Types.ObjectId; days: unknown[] };

type OwnerRow = { _id: Types.ObjectId; name: string; status: UserStatus };

/** One favourite joined with its target, as the list pipeline returns it. */
interface JoinedRow {
  type: FavouriteType;
  targetId: Types.ObjectId;
  createdAt: Date;
  hotel: HotelRow[];
  itinerary: ItineraryRow[];
  owner: OwnerRow[];
}

/**
 * The rule for what may appear in favourites, the same as the public pages:
 * a hotel that is active (an admin deactivating its provider deactivates the
 * hotel, ACC-15), and an itinerary that is public, not hidden by an admin
 * (GEN-10) and whose owner is not deactivated (ITN-21).
 */
const VISIBLE: PipelineStage.Match['$match'] = {
  $or: [
    { type: FavouriteType.HOTEL, 'hotel.isActive': true },
    {
      type: FavouriteType.ITINERARY,
      'itinerary.visibility': Visibility.PUBLIC,
      'itinerary.isHidden': { $ne: true },
      'owner.0': { $exists: true },
      'owner.status': { $ne: UserStatus.DEACTIVATED },
    },
  ],
};

const formatDate = (date: Date): string => date.toISOString().slice(0, 10);

const UNRATED: RatingSummary = { averageRating: null, ratingCount: 0 };

function hotelView(hotel: HotelRow, rating: RatingSummary): FavouriteHotel {
  return {
    id: hotel._id.toString(),
    name: hotel.name,
    address: hotel.address,
    city: hotel.city,
    country: hotel.country,
    starClass: hotel.starClass,
    amenities: hotel.amenities,
    photo: hotel.photos[0]?.url ?? null,
    rating,
  };
}

function itineraryView(
  itinerary: ItineraryRow,
  owner: OwnerRow,
): FavouriteItinerary {
  return {
    id: itinerary._id.toString(),
    title: itinerary.title,
    countries: itinerary.countries,
    startDate: formatDate(itinerary.startDate),
    dayCount: itinerary.days.length,
    author: { id: owner._id.toString(), name: owner.name },
    updatedAt: itinerary.updatedAt.toISOString(),
  };
}

/**
 * BON-02: a user's favourite hotels and public itineraries. Every call is
 * scoped to the signed-in user, so nobody can read or change another user's
 * favourites. Hidden, deactivated and private items are never saved and
 * drop off the list while they are not visible.
 */
@Injectable()
export class FavouritesService {
  constructor(
    @InjectModel(Favourite.name)
    private readonly favourites: Model<Favourite>,
    @InjectModel(Hotel.name) private readonly hotels: Model<Hotel>,
    @InjectModel(Itinerary.name)
    private readonly itineraries: Model<Itinerary>,
    @InjectModel(User.name) private readonly users: Model<User>,
    private readonly ratings: HotelRatings,
  ) {}

  /** Saves a visible hotel or public itinerary; 409 ALREADY_FAVOURITE when saved before. */
  async add(
    user: AuthUser,
    type: FavouriteType,
    id: string,
  ): Promise<FavouriteItem> {
    const targetId = new Types.ObjectId(id);
    const target = await this.visibleTarget(type, targetId);
    if (!target) throw new NotFoundException(NOT_FOUND[type]);
    let createdAt: Date;
    try {
      const saved = await this.favourites.create({
        user: new Types.ObjectId(user.id),
        type,
        targetId,
      });
      createdAt = saved.createdAt;
    } catch (error) {
      if (isDuplicateKey(error)) {
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: 'This is already in your favourites',
          code: 'ALREADY_FAVOURITE',
        });
      }
      throw error;
    }
    const savedAt = createdAt.toISOString();
    return target.type === FavouriteType.HOTEL
      ? { type: target.type, id, savedAt, hotel: target.hotel }
      : { type: target.type, id, savedAt, itinerary: target.itinerary };
  }

  /** Removes one of my favourites; 404 when it is not saved. */
  async remove(user: AuthUser, type: FavouriteType, id: string): Promise<void> {
    const { deletedCount } = await this.favourites.deleteOne({
      user: new Types.ObjectId(user.id),
      type,
      targetId: new Types.ObjectId(id),
    });
    if (deletedCount !== 1) {
      throw new NotFoundException('This is not in your favourites');
    }
  }

  /** Whether I saved this item (for the favourite button). */
  async state(
    user: AuthUser,
    type: FavouriteType,
    id: string,
  ): Promise<FavouriteState> {
    const saved = await this.favourites.exists({
      user: new Types.ObjectId(user.id),
      type,
      targetId: new Types.ObjectId(id),
    });
    return { type, id, saved: saved !== null };
  }

  /**
   * My favourites, newest first, 10 per page. Visibility is checked inside
   * the query, so the page and the total count only visible items.
   */
  async list(
    user: AuthUser,
    query: { type?: FavouriteType; page: number; limit: number },
  ): Promise<Paginated<FavouriteItem>> {
    const pipeline: PipelineStage[] = [
      {
        $match: {
          user: new Types.ObjectId(user.id),
          ...(query.type ? { type: query.type } : {}),
        },
      },
      { $sort: { createdAt: -1, _id: -1 } },
      {
        $lookup: {
          from: this.hotels.collection.name,
          localField: 'targetId',
          foreignField: '_id',
          as: 'hotel',
          pipeline: [
            {
              $project: {
                name: 1,
                address: 1,
                city: 1,
                country: 1,
                starClass: 1,
                amenities: 1,
                isActive: 1,
                photos: { $slice: ['$photos', 1] },
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: this.itineraries.collection.name,
          localField: 'targetId',
          foreignField: '_id',
          as: 'itinerary',
          pipeline: [
            {
              $project: {
                title: 1,
                countries: 1,
                startDate: 1,
                visibility: 1,
                isHidden: 1,
                owner: 1,
                updatedAt: 1,
                days: { $map: { input: '$days', in: 1 } },
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: this.users.collection.name,
          localField: 'itinerary.owner',
          foreignField: '_id',
          as: 'owner',
          pipeline: [{ $project: { name: 1, status: 1 } }],
        },
      },
      { $match: VISIBLE },
      {
        $facet: {
          items: [{ $skip: skipFor(query) }, { $limit: query.limit }],
          total: [{ $count: 'count' }],
        },
      },
    ];
    const [result] = await this.favourites.aggregate<{
      items: JoinedRow[];
      total: { count: number }[];
    }>(pipeline);
    const rows = result?.items ?? [];
    // One ratings query for the hotels on this page (HTL-24 rule).
    const ratings = await this.ratings.forHotels(
      rows
        .filter((row) => row.type === FavouriteType.HOTEL)
        .map((row) => row.targetId.toString()),
    );
    const items = rows.map((row) => this.itemOf(row, ratings));
    return toPage(items, result?.total[0]?.count ?? 0, query);
  }

  private itemOf(
    row: JoinedRow,
    ratings: Map<string, RatingSummary>,
  ): FavouriteItem {
    const id = row.targetId.toString();
    const savedAt = row.createdAt.toISOString();
    if (row.type === FavouriteType.HOTEL) {
      const rating = ratings.get(id) ?? UNRATED;
      return {
        type: row.type,
        id,
        savedAt,
        hotel: hotelView(row.hotel[0], rating),
      };
    }
    return {
      type: row.type,
      id,
      savedAt,
      itinerary: itineraryView(row.itinerary[0], row.owner[0]),
    };
  }

  /** The target with its card, only when it may be saved (see VISIBLE). */
  private async visibleTarget(
    type: FavouriteType,
    targetId: Types.ObjectId,
  ): Promise<
    | { type: FavouriteType.HOTEL; hotel: FavouriteHotel }
    | { type: FavouriteType.ITINERARY; itinerary: FavouriteItinerary }
    | null
  > {
    if (type === FavouriteType.HOTEL) {
      const hotel = await this.hotels
        .findOne({ _id: targetId, isActive: true })
        .select('name address city country starClass amenities isActive photos')
        .lean<HotelRow>();
      if (!hotel) return null;
      const rating = await this.ratings.forHotel(hotel._id.toString());
      return { type, hotel: hotelView(hotel, rating) };
    }
    const itinerary = await this.itineraries
      .findOne({
        _id: targetId,
        visibility: Visibility.PUBLIC,
        isHidden: { $ne: true },
      })
      .select(
        'title countries startDate visibility isHidden owner updatedAt days',
      )
      .lean<ItineraryRow>();
    if (!itinerary) return null;
    const owner = await this.users
      .findOne({
        _id: itinerary.owner,
        status: { $ne: UserStatus.DEACTIVATED },
      })
      .select('name status')
      .lean<OwnerRow>();
    return owner ? { type, itinerary: itineraryView(itinerary, owner) } : null;
  }
}
