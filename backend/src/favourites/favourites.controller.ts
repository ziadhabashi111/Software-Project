import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Role, type AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { Paginated } from '../common/pagination/pagination';
import { ApiReq } from '../common/swagger/api-req.decorator';
import {
  AddFavouriteDto,
  FavouriteTargetParamsDto,
  ListFavouritesQueryDto,
} from './dto/favourite.dto';
import type { FavouriteItem, FavouriteState } from './favourite-view';
import { FavouritesService } from './favourites.service';

const HOTEL_ITEM_EXAMPLE = {
  type: 'hotel',
  id: '6650f1c2a1b2c3d4e5f60789',
  savedAt: '2026-12-11T10:00:00.000Z',
  hotel: {
    id: '6650f1c2a1b2c3d4e5f60789',
    name: 'Nile View Hotel',
    address: '12 Corniche El Nil',
    city: 'cairo',
    country: 'EG',
    starClass: 4,
    amenities: ['Wi-Fi', 'Pool'],
    photo: '/uploads/hotels/nile-view.jpg',
    rating: { averageRating: 4.5, ratingCount: 12 },
  },
};

const ITINERARY_ITEM_EXAMPLE = {
  type: 'itinerary',
  id: '6650f1c2a1b2c3d4e5f60aaa',
  savedAt: '2026-12-10T09:00:00.000Z',
  itinerary: {
    id: '6650f1c2a1b2c3d4e5f60aaa',
    title: 'A week in Egypt',
    countries: ['EG'],
    startDate: '2027-03-01',
    dayCount: 7,
    author: { id: '6650f1c2a1b2c3d4e5f60111', name: 'Amina' },
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
};

/** Bonus BON-02: save hotels and public itineraries to my favourites. */
@ApiTags('favourites')
@ApiCookieAuth()
@Roles(Role.USER)
@ApiUnauthorizedResponse({ description: 'Not signed in' })
@ApiForbiddenResponse({ description: 'Only registered users have favourites' })
@Controller('favourites')
export class FavouritesController {
  constructor(private readonly favourites: FavouritesService) {}

  @Post()
  @ApiReq(
    'BON-02',
    'Save a hotel or a public itinerary to my favourites',
    'Saves an active hotel or a public itinerary (not hidden by an admin, owner not deactivated) to your favourites, once. Anything else answers 404, so a private itinerary is never revealed.',
  )
  @ApiCreatedResponse({ schema: { example: HOTEL_ITEM_EXAMPLE } })
  @ApiBadRequestResponse({ description: 'type or id is not valid' })
  @ApiNotFoundResponse({
    description: 'No such active hotel or public itinerary',
  })
  @ApiConflictResponse({
    description: 'Already in your favourites (ALREADY_FAVOURITE)',
  })
  add(
    @CurrentUser() user: AuthUser,
    @Body() dto: AddFavouriteDto,
  ): Promise<FavouriteItem> {
    return this.favourites.add(user, dto.type, dto.id);
  }

  @Get()
  @ApiReq(
    'BON-02',
    'List my favourites',
    'Your favourites, newest first, 10 per page; filter with `type`. Only you can see them. Hotels that are deactivated and itineraries that became private or hidden, or whose owner is deactivated, are left out while that lasts.',
  )
  @ApiOkResponse({
    schema: {
      example: {
        items: [HOTEL_ITEM_EXAMPLE, ITINERARY_ITEM_EXAMPLE],
        total: 2,
        page: 1,
        limit: 10,
      },
    },
  })
  @ApiBadRequestResponse({ description: 'type or page is not valid' })
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListFavouritesQueryDto,
  ): Promise<Paginated<FavouriteItem>> {
    return this.favourites.list(user, query);
  }

  @Get(':type/:id')
  @ApiReq(
    'BON-02',
    'Is this in my favourites?',
    'For the favourite button on hotel and itinerary pages.',
  )
  @ApiOkResponse({
    schema: {
      example: { type: 'hotel', id: '6650f1c2a1b2c3d4e5f60789', saved: true },
    },
  })
  @ApiBadRequestResponse({ description: 'type or id is not valid' })
  state(
    @CurrentUser() user: AuthUser,
    @Param() params: FavouriteTargetParamsDto,
  ): Promise<FavouriteState> {
    return this.favourites.state(user, params.type, params.id);
  }

  @Delete(':type/:id')
  @HttpCode(204)
  @ApiReq('BON-02', 'Remove from my favourites')
  @ApiNoContentResponse({ description: 'Removed' })
  @ApiBadRequestResponse({ description: 'type or id is not valid' })
  @ApiNotFoundResponse({ description: 'Not in your favourites' })
  remove(
    @CurrentUser() user: AuthUser,
    @Param() params: FavouriteTargetParamsDto,
  ): Promise<void> {
    return this.favourites.remove(user, params.type, params.id);
  }
}
