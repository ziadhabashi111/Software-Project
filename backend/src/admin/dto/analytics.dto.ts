import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, Validate } from 'class-validator';
import { IsNotBeforeFrom } from '../date-range';

/** Query for `GET /api/admin/analytics` (BON-01). */
export class AnalyticsQueryDto {
  @ApiPropertyOptional({
    example: '2027-01-01',
    description:
      'Start of the period, on the booking start date (departure or check-in). YYYY-MM-DD or a full ISO timestamp. Leave out for no lower limit.',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  from?: string;

  @ApiPropertyOptional({
    example: '2027-01-31',
    description:
      'End of the period (inclusive). A plain date covers that whole day (UTC). Leave out for no upper limit.',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  @Validate(IsNotBeforeFrom)
  to?: string;
}
