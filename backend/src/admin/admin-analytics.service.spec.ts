import { Types } from 'mongoose';
import { AdminAnalyticsService } from './admin-analytics.service';
import type { AdminBookingRecord, BookingSources } from './booking-sources';

const ID = {
  flightPaid: new Types.ObjectId(),
  flightCancelled: new Types.ObjectId(),
  hotelPaid: new Types.ObjectId(),
  hotelUnpaid: new Types.ObjectId(),
  dearerChange: new Types.ObjectId(),
  cheaperChange: new Types.ObjectId(),
};

function booking(
  id: Types.ObjectId,
  type: 'flight' | 'hotel',
  providerId: string,
  providerName: string,
  status: string,
): AdminBookingRecord {
  return {
    id: id.toString(),
    reference: 'REF',
    type,
    userId: 'u1',
    provider: { id: providerId, name: providerName },
    startDate: new Date('2027-01-10'),
    amount: 100,
    currency: 'USD',
    status,
    createdAt: new Date('2026-12-01'),
  };
}

interface MoneyRow {
  bookingType: string;
  bookingId: Types.ObjectId;
  amount: number;
}
type MoneyFilter = {
  $or: { bookingType: string; bookingId: { $in: unknown[] } }[];
};

/** Applies the type and id parts of the filter, like the real collection. */
function modelReturning(rows: MoneyRow[]) {
  return {
    find: (filter: MoneyFilter) => ({
      select: () => ({
        lean: () =>
          Promise.resolve(
            rows.filter((row) =>
              filter.$or.some(
                (part) =>
                  part.bookingType === row.bookingType &&
                  part.bookingId.$in
                    .map(String)
                    .includes(String(row.bookingId)),
              ),
            ),
          ),
      }),
    }),
  };
}

function build(
  items: AdminBookingRecord[],
  changes: {
    owners?: Map<string, string>;
    payments?: MoneyRow[];
    refunds?: MoneyRow[];
  } = {},
) {
  const sources = {
    changeOwners: jest.fn().mockResolvedValue(changes.owners ?? new Map()),
    list: jest.fn().mockResolvedValue({
      items,
      total: items.length,
      page: 1,
      limit: 500,
    }),
  };
  const payments = modelReturning([
    { bookingType: 'flight', bookingId: ID.flightPaid, amount: 200 },
    { bookingType: 'flight', bookingId: ID.flightCancelled, amount: 150 },
    { bookingType: 'hotel', bookingId: ID.hotelPaid, amount: 300.5 },
    ...(changes.payments ?? []),
  ]);
  const refunds = modelReturning([
    { bookingType: 'flight', bookingId: ID.flightCancelled, amount: 100 },
    ...(changes.refunds ?? []),
  ]);
  const service = new AdminAnalyticsService(
    sources as unknown as BookingSources,
    payments as never,
    refunds as never,
  );
  return { service, sources };
}

describe('AdminAnalyticsService (BON-01)', () => {
  const items = [
    booking(ID.flightPaid, 'flight', 'a1', 'Air One', 'CONFIRMED'),
    booking(ID.flightCancelled, 'flight', 'a1', 'Air One', 'CANCELLED'),
    booking(ID.hotelPaid, 'hotel', 'h1', 'Hotel One', 'COMPLETED'),
    booking(ID.hotelUnpaid, 'hotel', 'h1', 'Hotel One', 'CANCELLED'),
  ];

  it('counts paid bookings and reports revenue net of refunds per provider', async () => {
    const { service } = build(items);
    const report = await service.report({});

    expect(report.currency).toBe('USD');
    const air = report.providers.find((p) => p.providerId === 'a1');
    expect(air).toMatchObject({
      providerType: 'airline',
      confirmedBookings: 1,
      cancelledBookings: 1,
      totalBookings: 2,
      grossRevenue: 350,
      refunded: 100,
      netRevenue: 250,
    });
    const hotel = report.providers.find((p) => p.providerId === 'h1');
    expect(hotel).toMatchObject({
      providerType: 'hotel',
      confirmedBookings: 1,
      cancelledBookings: 0,
      grossRevenue: 300.5,
      refunded: 0,
      netRevenue: 300.5,
    });
  });

  it('credits flight-change charges and refunds to the airline of the booking', async () => {
    // FLT-27: these records carry the id of the change, not of the booking.
    const { service } = build(items, {
      owners: new Map([
        [ID.dearerChange.toString(), ID.flightPaid.toString()],
        [ID.cheaperChange.toString(), ID.flightPaid.toString()],
      ]),
      payments: [
        {
          bookingType: 'flight-change',
          bookingId: ID.dearerChange,
          amount: 50,
        },
      ],
      refunds: [
        {
          bookingType: 'flight-change',
          bookingId: ID.cheaperChange,
          amount: 140,
        },
      ],
    });
    const report = await service.report({});

    expect(report.providers.find((p) => p.providerId === 'a1')).toMatchObject({
      confirmedBookings: 1,
      cancelledBookings: 1,
      totalBookings: 2,
      grossRevenue: 400,
      refunded: 240,
      netRevenue: 160,
    });
  });

  it('adds up the totals and lists the best revenue first', async () => {
    const { service } = build(items);
    const report = await service.report({});

    expect(report.totals).toMatchObject({
      confirmedBookings: 2,
      cancelledBookings: 1,
      totalBookings: 3,
      grossRevenue: 650.5,
      refunded: 100,
      netRevenue: 550.5,
    });
    expect(report.providers.map((p) => p.providerId)).toEqual(['h1', 'a1']);
  });

  it('passes the period to the booking list as whole days', async () => {
    const { service, sources } = build(items);
    await service.report({ from: '2027-01-01', to: '2027-01-31' });

    const [filter] = sources.list.mock.calls[0] as [{ from: Date; to: Date }];
    expect(filter.from.toISOString()).toBe('2027-01-01T00:00:00.000Z');
    expect(filter.to.toISOString()).toBe('2027-01-31T23:59:59.999Z');
  });

  it('returns empty totals when nothing is booked in the period', async () => {
    const { service } = build([]);
    const report = await service.report({ from: '2030-01-01' });

    expect(report.providers).toEqual([]);
    expect(report.totals.netRevenue).toBe(0);
    expect(report.period).toEqual({ from: '2030-01-01', to: null });
  });
});
