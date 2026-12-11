import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsMongoId, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination';
import { FavouriteType } from '../schemas/favourite.schema';

const TYPE_MESSAGE = 'type must be hotel or itinerary';

/** Body of `POST /api/favourites` (BON-02). */
export class AddFavouriteDto {
  @ApiProperty({ enum: FavouriteType, example: FavouriteType.HOTEL })
  @IsEnum(FavouriteType, { message: TYPE_MESSAGE })
  type!: FavouriteType;

  @ApiProperty({
    example: '6650f1c2a1b2c3d4e5f60789',
    description: 'The hotel id or the public itinerary id',
  })
  @IsMongoId({ message: 'id must be a valid id' })
  id!: string;
}

/** Query of `GET /api/favourites` (BON-02): 10 per page, optionally one type. */
export class ListFavouritesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: FavouriteType,
    description: 'Only hotels or only itineraries; both when left out',
  })
  @IsOptional()
  @IsEnum(FavouriteType, { message: TYPE_MESSAGE })
  type?: FavouriteType;
}

/** Path of `DELETE` and `GET /api/favourites/:type/:id` (BON-02). */
export class FavouriteTargetParamsDto {
  @ApiProperty({ enum: FavouriteType })
  @IsEnum(FavouriteType, { message: TYPE_MESSAGE })
  type!: FavouriteType;

  @ApiProperty({ example: '6650f1c2a1b2c3d4e5f60789' })
  @IsMongoId({ message: 'id must be a valid id' })
  id!: string;
}
