import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BookingStatus } from '../common/booking-status/booking-status';
import { PLATFORM_CURRENCY } from '../payments/platform-currency';
import type {
  BookingType,
  RefundStatus,
} from '../payments/refund.service.interface';
import { Payment } from '../payments/schemas/payment.schema';
import type { PaymentDocument } from '../payments/schemas/payment.schema';
import { Refund } from '../payments/schemas/refund.schema';
import type { RefundDocument } from '../payments/schemas/refund.schema';
import { BookingSources } from './booking-sources';
import type { AdminBookingRecord, AdminBookingType } from './booking-sources';
import { parseRangeDate } from './date-range';
import { AnalyticsQueryDto } from './dto/analytics.dto';

export interface AnalyticsFigures {
  /** Bookings that are Confirmed or Completed. */
  confirmedBookings: number;
  /** Bookings that were paid and then cancelled. */
  cancelledBookings: number;
  /** confirmedBookings + cancelledBookings. */
  totalBookings: number;
  /** Money received for the bookings. */
  grossRevenue: number;
  /** Money sent back (refunds that are Refunded or still Pending). */
  refunded: number;
  /** grossRevenue minus refunded. */
  netRevenue: number;
}

export interface ProviderAnalytics extends AnalyticsFigures {
  providerType: 'airline' | 'hotel';
  providerId: string;
  providerName: string;
}

export interface AnalyticsReport {
  period: { from: string | null; to: string | null };
  currency: string;
  totals: AnalyticsFigures;
  providers: ProviderAnalytics[];
}

const PAGE_SIZE = 500;
const PAID_STATES = ['succeeded', 'refunded'];
const COUNTED_REFUNDS: RefundStatus[] = ['REFUNDED', 'PENDING'];
const KEPT_STATES: string[] = [
  BookingStatus.CONFIRMED,
  BookingStatus.COMPLETED,
];
const CANCELLED_STATE: string = BookingStatus.CANCELLED;

const round2 = (value: number): number => Math.round(value * 100) / 100;

function emptyFigures(): AnalyticsFigures {
  return {
    confirmedBookings: 0,
    cancelledBookings: 0,
    totalBookings: 0,
    grossRevenue: 0,
    refunded: 0,
    netRevenue: 0,
  };
}

/** The finished numbers: totals counted, money rounded to cents. */
function finish(figures: AnalyticsFigures): AnalyticsFigures {
  const grossRevenue = round2(figures.grossRevenue);
  const refunded = round2(figures.refunded);
  return {
    confirmedBookings: figures.confirmedBookings,
    cancelledBookings: figures.cancelledBookings,
    totalBookings: figures.confirmedBookings + figures.cancelledBookings,
    grossRevenue,
    refunded,
    netRevenue: round2(grossRevenue - refunded),
  };
}

/**
 * BON-01: bookings and revenue per provider over a period.
 *
 * Revenue is net of refunds: what travellers paid for a provider's bookings,
 * minus what was sent back to them. Fare differences of flight changes
 * (FLT-27) count too. The period is applied to the booking's start date
 * (departure or check-in), the same as the admin booking list.
 */
@Injectable()
export class AdminAnalyticsService {
  constructor(
    private readonly sources: BookingSources,
    @InjectModel(Payment.name)
    private readonly payments: Model<PaymentDocument>,
    @InjectModel(Refund.name) private readonly refunds: Model<RefundDocument>,
  ) {}

  async report(query: AnalyticsQueryDto): Promise<AnalyticsReport> {
    const from = query.from ? parseRangeDate(query.from, false) : undefined;
    const to = query.to ? parseRangeDate(query.to, true) : undefined;
    const bookings = await this.bookingsIn(from, to);

    const rows = new Map<string, AnalyticsFigures & ProviderAnalytics>();
    const keyOf = (booking: AdminBookingRecord): string =>
      `${booking.type}:${booking.id}`;
    const rowOf = (booking: AdminBookingRecord) => {
      const key = `${booking.type}:${booking.provider.id}`;
      let row = rows.get(key);
      if (!row) {
        row = {
          ...emptyFigures(),
          providerType: booking.type === 'flight' ? 'airline' : 'hotel',
          providerId: booking.provider.id,
          providerName: booking.provider.name,
        };
        rows.set(key, row);
      }
      return row;
    };

    const byBooking = new Map<string, AdminBookingRecord>();
    for (const booking of bookings) {
      byBooking.set(keyOf(booking), booking);
      const row = rowOf(booking);
      if (KEPT_STATES.includes(booking.status)) row.confirmedBookings += 1;
    }

    if (bookings.length > 0) {
      const idsOf = (type: AdminBookingType): string[] =>
        bookings.filter((b) => b.type === type).map((b) => b.id);
      const changeOwners = await this.sources.changeOwners(
        'flight',
        idsOf('flight'),
      );
      const recordsOf = (bookingType: BookingType, ids: string[]) => ({
        bookingType,
        bookingId: { $in: ids.map((id) => new Types.ObjectId(id)) },
      });
      const ofTheseBookings = [
        recordsOf('flight', idsOf('flight')),
        recordsOf('hotel', idsOf('hotel')),
        recordsOf('flight-change', [...changeOwners.keys()]),
      ];
      /** The booking a payment or refund belongs to. */
      const bookingOf = (record: {
        bookingType: string;
        bookingId: Types.ObjectId;
      }): AdminBookingRecord | undefined => {
        const id = record.bookingId.toString();
        return byBooking.get(
          record.bookingType === 'flight-change'
            ? `flight:${changeOwners.get(id)}`
            : `${record.bookingType}:${id}`,
        );
      };
      const [payments, refunds] = await Promise.all([
        this.payments
          .find({ $or: ofTheseBookings, status: { $in: PAID_STATES } })
          .select('bookingType bookingId amount')
          .lean(),
        this.refunds
          .find({ $or: ofTheseBookings, status: { $in: COUNTED_REFUNDS } })
          .select('bookingType bookingId amount')
          .lean(),
      ]);

      const paid = new Set<string>();
      for (const payment of payments) {
        const booking = bookingOf(payment);
        if (!booking) continue;
        rowOf(booking).grossRevenue += payment.amount;
        paid.add(keyOf(booking));
      }
      for (const refund of refunds) {
        const booking = bookingOf(refund);
        if (booking) rowOf(booking).refunded += refund.amount;
      }
      for (const booking of bookings) {
        if (booking.status === CANCELLED_STATE && paid.has(keyOf(booking))) {
          rowOf(booking).cancelledBookings += 1;
        }
      }
    }

    const providers = [...rows.values()]
      .map((row): ProviderAnalytics => ({
        providerType: row.providerType,
        providerId: row.providerId,
        providerName: row.providerName,
        ...finish(row),
      }))
      .sort(
        (a, b) =>
          b.netRevenue - a.netRevenue ||
          a.providerName.localeCompare(b.providerName),
      );

    const totals = emptyFigures();
    for (const provider of providers) {
      totals.confirmedBookings += provider.confirmedBookings;
      totals.cancelledBookings += provider.cancelledBookings;
      totals.grossRevenue += provider.grossRevenue;
      totals.refunded += provider.refunded;
    }

    return {
      period: { from: query.from ?? null, to: query.to ?? null },
      currency: PLATFORM_CURRENCY,
      totals: finish(totals),
      providers,
    };
  }

  /** Every booking whose start date is in the period, read a page at a time. */
  private async bookingsIn(
    from?: Date,
    to?: Date,
  ): Promise<AdminBookingRecord[]> {
    const all: AdminBookingRecord[] = [];
    for (let page = 1; ; page += 1) {
      const result = await this.sources.list(
        { ...(from ? { from } : {}), ...(to ? { to } : {}) },
        { page, limit: PAGE_SIZE },
      );
      all.push(...result.items);
      if (result.items.length === 0 || all.length >= result.total) break;
    }
    return all;
  }
}
