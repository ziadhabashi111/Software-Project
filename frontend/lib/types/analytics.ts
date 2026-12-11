/** The numbers for one provider, or for all of them together (BON-01). */
export interface AnalyticsFigures {
  /** Bookings that are Confirmed or Completed. */
  confirmedBookings: number;
  /** Bookings that were paid and then cancelled. */
  cancelledBookings: number;
  totalBookings: number;
  /** Money received for the bookings. */
  grossRevenue: number;
  /** Money sent back to travellers. */
  refunded: number;
  /** grossRevenue minus refunded. */
  netRevenue: number;
}

export interface ProviderAnalytics extends AnalyticsFigures {
  providerType: 'airline' | 'hotel';
  providerId: string;
  providerName: string;
}

/** What `GET /admin/analytics` answers (BON-01). */
export interface AnalyticsReport {
  period: { from: string | null; to: string | null };
  currency: string;
  totals: AnalyticsFigures;
  providers: ProviderAnalytics[];
}

/** The period filter, as `YYYY-MM-DD` dates. */
export interface AnalyticsFilters {
  from?: string;
  to?: string;
}