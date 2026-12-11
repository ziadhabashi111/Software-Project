import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Role } from '../auth/auth.types';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiReq } from '../common/swagger/api-req.decorator';
import { AdminAnalyticsService } from './admin-analytics.service';
import type { AnalyticsReport } from './admin-analytics.service';
import { AnalyticsQueryDto } from './dto/analytics.dto';

/** Administrators only. */
@ApiTags('admin')
@ApiCookieAuth()
@Roles(Role.ADMIN)
@Controller('admin/analytics')
export class AdminAnalyticsController {
  constructor(private readonly analytics: AdminAnalyticsService) {}

  @Get()
  @ApiReq(
    'BON-01',
    'Bookings and revenue per provider',
    'One row per airline and hotel for the period, best revenue first, plus totals. **Revenue is net of refunds:** `grossRevenue` is what travellers paid for bookings with the provider, `refunded` is what was sent back (refunds that are Refunded or still Pending), and `netRevenue = grossRevenue - refunded`. `confirmedBookings` counts Confirmed and Completed bookings; `cancelledBookings` counts bookings that were paid and then cancelled. The period applies to the booking start date (departure or check-in), like the admin booking list. All money is in the platform currency (USD). Fare differences paid for flight changes are not included.',
  )
  @ApiOkResponse({ description: 'Totals and one row per provider' })
  get(@Query() query: AnalyticsQueryDto): Promise<AnalyticsReport> {
    return this.analytics.report(query);
  }
}
