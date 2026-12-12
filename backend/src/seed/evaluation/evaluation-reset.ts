import type { INestApplicationContext } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { AuditLog } from '../../audit/audit-log.schema';
import { EmailToken } from '../../auth/email-tokens/email-token.schema';
import { Session } from '../../auth/sessions/session.schema';
import { Report } from '../../blog/reports/report.schema';
import { Comment } from '../../blog/schemas/comment.schema';
import { Like } from '../../blog/schemas/like.schema';
import { Post } from '../../blog/schemas/post.schema';
import { BookingStatus } from '../../common/booking-status/booking-status';
import { Favourite } from '../../favourites/schemas/favourite.schema';
import { FlightBookingChange } from '../../flight-bookings/schemas/flight-booking-change.schema';
import { FlightBooking } from '../../flight-bookings/schemas/flight-booking.schema';
import { SeatAssignment } from '../../flight-bookings/schemas/seat-assignment.schema';
import { Airline } from '../../flights/schemas/airline.schema';
import { Flight } from '../../flights/schemas/flight.schema';
import { HotelReservation } from '../../hotel-bookings/schemas/hotel-reservation.schema';
import { HotelReview } from '../../hotel-bookings/schemas/hotel-review.schema';
import { RoomNight } from '../../hotel-bookings/schemas/room-night.schema';
import { Hotel } from '../../hotels/schemas/hotel.schema';
import { Room } from '../../hotels/schemas/room.schema';
import { BudgetEntry } from '../../itineraries/budget/schemas/budget-entry.schema';
import { TransportCost } from '../../itineraries/budget/schemas/transport-cost.schema';
import { ItineraryBooking } from '../../itineraries/schemas/itinerary-booking.schema';
import { Itinerary } from '../../itineraries/schemas/itinerary.schema';
import { Notification } from '../../notifications/schemas/notification.schema';
import { Payment } from '../../payments/schemas/payment.schema';
import { PolicyAcceptance } from '../../payments/schemas/policy-acceptance.schema';
import { ProcessedStripeEvent } from '../../payments/schemas/processed-stripe-event.schema';
import { Refund } from '../../payments/schemas/refund.schema';
import { Upload } from '../../uploads/upload.schema';
import { UploadsService } from '../../uploads/uploads.service';
import { User } from '../../users/schemas/user.schema';
import { AIRLINES, HOTELS, LIVE, SEED_EMAIL } from './evaluation-data';

type Filter = Record<string, unknown>;

/**
 * Deletes the evaluation data and everything that hangs on it. Only records
 * reached from a seeded account, airline or hotel are touched. Those three
 * go last, so a reset that was interrupted can simply be run again.
 */
export class EvaluationReset {
  private readonly db: Connection;
  private deleted = 0;

  constructor(private readonly app: INestApplicationContext) {
    this.db = app.get<Connection>(getConnectionToken());
  }

  /** Returns how many records were deleted. */
  async run(): Promise<number> {
    this.deleted = 0;
    const users = await this.ids(User.name, { email: SEED_EMAIL });
    const airlines = await this.ids(Airline.name, {
      $or: [...Object.values(AIRLINES), LIVE.airline].map(({ name, code }) => ({
        name,
        code,
      })),
    });
    const hotels = await this.ids(Hotel.name, {
      $or: [...Object.values(HOTELS), LIVE.hotel].map(({ name, address }) => ({
        name,
        address,
      })),
    });
    await this.bookings(users, airlines, hotels);
    await this.content(users);
    await this.remove(Favourite.name, {
      $or: [{ user: { $in: users } }, { targetId: { $in: hotels } }],
    });
    await this.remove(Report.name, { reporter: { $in: users } });
    await this.remove(Notification.name, { userId: { $in: users } });
    await this.remove(AuditLog.name, { actor: { $in: users } });
    await this.remove(EmailToken.name, { user: { $in: users } });
    await this.remove(Session.name, { user: { $in: users } });
    await this.uploads(users);
    await this.remove(Airline.name, { _id: { $in: airlines } });
    await this.remove(Hotel.name, { _id: { $in: hotels } });
    await this.remove(User.name, { _id: { $in: users } });
    return this.deleted;
  }

  private async bookings(
    users: Types.ObjectId[],
    airlines: Types.ObjectId[],
    hotels: Types.ObjectId[],
  ): Promise<void> {
    const flights = await this.ids(Flight.name, {
      airlineId: { $in: airlines },
    });
    const flightBookings = await this.ids(FlightBooking.name, {
      $or: [{ user: { $in: users } }, { 'segments.flight': { $in: flights } }],
    });
    const stays = await this.ids(HotelReservation.name, {
      $or: [{ user: { $in: users } }, { hotel: { $in: hotels } }],
    });
    const all = { $in: [...flightBookings, ...stays] };
    for (const name of [Payment.name, Refund.name, PolicyAcceptance.name]) {
      await this.remove(name, {
        $or: [{ userId: { $in: users } }, { bookingId: all }],
      });
    }
    await this.remove(ProcessedStripeEvent.name, { eventId: /^evt_seed_/ });
    await this.remove(ItineraryBooking.name, { bookingId: all });

    await this.remove(SeatAssignment.name, {
      $or: [{ booking: all }, { flight: { $in: flights } }],
    });
    await this.releaseSeats(flightBookings, flights);
    await this.remove(Flight.name, { _id: { $in: flights } });

    const reviews = await this.ids(HotelReview.name, {
      $or: [{ user: { $in: users } }, { hotel: { $in: hotels } }],
    });
    await this.reports('review', reviews);
    await this.remove(HotelReview.name, { _id: { $in: reviews } });
    await this.remove(RoomNight.name, { reservation: all });
    await this.remove(HotelReservation.name, { _id: all });
    await this.remove(Room.name, { hotel: { $in: hotels } });
  }

  /**
   * A seeded traveller may have booked a flight that stays. Each booking (and
   * pending change) is deleted first and its seats given back right after.
   */
  private async releaseSeats(
    bookings: Types.ObjectId[],
    seededFlights: Types.ObjectId[],
  ): Promise<void> {
    const seeded = new Set(seededFlights.map(String));
    const giveBack = async (
      segment: { flight: Types.ObjectId; cabinClass: string },
      status: BookingStatus,
      seats: number,
    ): Promise<void> => {
      const field =
        status === BookingStatus.PENDING_PAYMENT
          ? 'heldSeats'
          : status === BookingStatus.CONFIRMED
            ? 'bookedSeats'
            : null;
      if (!field || seeded.has(String(segment.flight))) return;
      await this.db.model<Flight>(Flight.name).updateOne(
        {
          _id: segment.flight,
          cabins: {
            $elemMatch: {
              cabinClass: segment.cabinClass,
              [field]: { $gte: seats },
            },
          },
        },
        { $inc: { [`cabins.$.${field}`]: -seats } },
      );
    };
    const changes = this.db.model<FlightBookingChange>(
      FlightBookingChange.name,
    );
    const changeIds = await this.ids(FlightBookingChange.name, {
      booking: { $in: bookings },
    });
    for (const _id of changeIds) {
      const change = await changes.findOneAndDelete({ _id }).lean();
      if (!change) continue;
      this.deleted += 1;
      // A finished change is already part of its booking's segments.
      if (change.status === BookingStatus.PENDING_PAYMENT) {
        await giveBack(change.segment, change.status, change.seats);
      }
    }
    for (const _id of bookings) {
      const booking = await this.db
        .model<FlightBooking>(FlightBooking.name)
        .findOneAndDelete({ _id })
        .lean();
      if (!booking) continue;
      this.deleted += 1;
      for (const segment of booking.segments) {
        await giveBack(segment, booking.status, booking.seats);
      }
    }
  }

  private async content(users: Types.ObjectId[]): Promise<void> {
    const itineraries = await this.ids(Itinerary.name, {
      owner: { $in: users },
    });
    for (const name of [
      BudgetEntry.name,
      TransportCost.name,
      ItineraryBooking.name,
    ]) {
      await this.remove(name, { itineraryId: { $in: itineraries } });
    }
    await this.db
      .model(Post.name)
      .collection.updateMany(
        { itinerary: { $in: itineraries } },
        { $unset: { itinerary: '' } },
      );
    await this.reports('itinerary', itineraries);
    await this.remove(Favourite.name, { targetId: { $in: itineraries } });
    await this.remove(Itinerary.name, { _id: { $in: itineraries } });

    const posts = await this.ids(Post.name, { author: { $in: users } });
    const comments = await this.ids(Comment.name, {
      $or: [{ author: { $in: users } }, { post: { $in: posts } }],
    });
    const likes = {
      $or: [{ user: { $in: users } }, { post: { $in: posts } }],
    };
    const touched = [
      ...(await this.db
        .model<Comment>(Comment.name)
        .distinct('post', { _id: { $in: comments } })),
      ...(await this.db.model<Like>(Like.name).distinct('post', likes)),
    ];
    await this.reports('comment', comments);
    await this.reports('post', posts);
    await this.remove(Comment.name, { _id: { $in: comments } });
    await this.remove(Like.name, likes);
    await this.remove(Post.name, { _id: { $in: posts } });
    await this.recount(touched);
  }

  /** Other people's posts lose the seeded likes and comments: count again. */
  private async recount(posts: Types.ObjectId[]): Promise<void> {
    for (const post of posts) {
      const likeCount = await this.db
        .model<Like>(Like.name)
        .countDocuments({ post });
      const commentCount = await this.db
        .model<Comment>(Comment.name)
        .countDocuments({ post, isHidden: { $ne: true } });
      await this.db
        .model(Post.name)
        .collection.updateOne(
          { _id: post },
          { $set: { likeCount, commentCount } },
        );
    }
  }

  private async uploads(users: Types.ObjectId[]): Promise<void> {
    const service = this.app.get(UploadsService);
    const files = await this.db
      .model<Upload>(Upload.name)
      .find({ ownerId: { $in: users } })
      .lean();
    for (const file of files) {
      if (await service.removeForItem(file.filename)) this.deleted += 1;
    }
  }

  private reports(contentType: string, ids: Types.ObjectId[]): Promise<void> {
    return this.remove(Report.name, { contentType, contentId: { $in: ids } });
  }

  private async ids(model: string, filter: Filter): Promise<Types.ObjectId[]> {
    const found = await this.db
      .model(model)
      .collection.find(filter, { projection: { _id: 1 } })
      .toArray();
    return found.map((doc) => doc._id);
  }

  private async remove(model: string, filter: Filter): Promise<void> {
    const result = await this.db.model(model).collection.deleteMany(filter);
    this.deleted += result.deletedCount;
  }
}
