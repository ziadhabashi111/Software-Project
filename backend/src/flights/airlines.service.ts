import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { ProviderDirectory, ProviderType } from '../admin/provider-directory';
import type {
  ProviderChange,
  ProviderHandler,
} from '../admin/provider-directory';
import { Role } from '../auth/auth.types';
import type { AuthUser } from '../auth/auth.types';
import { fieldError } from '../common/validation/validation-errors';
import { assertOwnAirline, isOwnAirlineModerator } from './airline-access';
import { normalizeTiers } from './airline-policies';
import { toAirlineView } from './airline-view';
import type { AirlineView } from './airline-view';
import { UploadsService } from '../uploads/uploads.service';
import type { ImageFile } from '../uploads/uploads.service';
import { FlightBookingHooks } from './flight-booking-hooks';
import { BaggagePolicyDto } from './dto/baggage-policy.dto';
import { CancellationPolicyDto } from './dto/cancellation-policy.dto';
import { CreateAirlineDto } from './dto/create-airline.dto';
import { UpdateAirlineDto } from './dto/update-airline.dto';
import { Airline } from './schemas/airline.schema';
import type { AirlineDocument } from './schemas/airline.schema';

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: number }).code === 11000
  );
}

const codeTaken = () =>
  fieldError('code', 'Another airline already uses this code', 409);

/** FLT-01, FLT-08, FLT-09 and the provider switch used by the admin (ACC-15). */
@Injectable()
export class AirlinesService implements OnModuleInit, ProviderHandler {
  private readonly logger = new Logger(AirlinesService.name);

  constructor(
    @InjectModel(Airline.name) private readonly airlines: Model<Airline>,
    private readonly directory: ProviderDirectory,
    private readonly bookings: FlightBookingHooks,
    private readonly uploads: UploadsService,
  ) {}

  onModuleInit(): void {
    this.directory.register(ProviderType.AIRLINE, this);
  }

  /** FLT-01: admin creates the airline profile. */
  async create(dto: CreateAirlineDto): Promise<AirlineView> {
    try {
      const airline = await this.airlines.create({
        name: dto.name,
        code: dto.code,
      });
      return toAirlineView(airline);
    } catch (error) {
      if (isDuplicateKey(error)) throw codeTaken();
      throw error;
    }
  }

  /**
   * A deactivated airline is hidden from everyone except admins and its own
   * moderator (ACC-15), so it answers 404 like a missing one.
   */
  async get(id: string, user?: AuthUser): Promise<AirlineView> {
    const airline = await this.airlines.findById(id);
    const canSeeInactive =
      user?.role === Role.ADMIN || isOwnAirlineModerator(user, id);
    if (!airline || (!airline.isActive && !canSeeInactive)) {
      throw new NotFoundException('Airline not found');
    }
    return toAirlineView(airline);
  }

  /** FLT-01: the airline's own moderator edits name, code and logo. */
  async update(
    id: string,
    user: AuthUser,
    dto: UpdateAirlineDto,
  ): Promise<AirlineView> {
    assertOwnAirline(user, id);
    const changes: Partial<Pick<Airline, 'name' | 'code' | 'logoUrl'>> = {};
    if (dto.name !== undefined) changes.name = dto.name;
    if (dto.code !== undefined) changes.code = dto.code;
    if (dto.logoUrl === undefined) return this.apply(id, changes);

    // GEN-08: only a logo this moderator uploaded through the helper and that
    // nothing else uses yet; `attach` claims it so it cannot be reused.
    await this.uploads.attach([dto.logoUrl], user.id, 'logoUrl');
    changes.logoUrl = dto.logoUrl;
    try {
      const before = await this.replace(id, changes);
      await this.discardOldLogo(before.logoUrl, dto.logoUrl);
    } catch (error) {
      await this.uploads.detach([dto.logoUrl]);
      throw error;
    }
    return this.view(id);
  }

  /**
   * FLT-01, GEN-08: upload the airline's one logo through the shared helper
   * (JPG or PNG, real format checked, at most 5 MB). A new logo replaces the
   * old one, whose file is deleted. The airline's own moderator or an admin;
   * access is checked before a single byte is written.
   */
  async uploadLogo(
    id: string,
    user: AuthUser,
    files: ImageFile[] | undefined,
  ): Promise<AirlineView> {
    if (user.role !== Role.ADMIN) assertOwnAirline(user, id);
    if (!(await this.exists(id))) {
      throw new NotFoundException('Airline not found');
    }
    // Replacing, so no existing logo counts against the limit of 1.
    const [logo] = await this.uploads.saveImages(
      files,
      'airlineLogo',
      user.id,
      0,
    );
    try {
      const before = await this.replace(id, { logoUrl: logo.url });
      await this.discardOldLogo(before.logoUrl, logo.url);
    } catch (error) {
      await this.discardOldLogo(logo.url, undefined);
      throw error;
    }
    return this.view(id);
  }

  /** FLT-08 */
  async setBaggagePolicy(
    id: string,
    user: AuthUser,
    dto: BaggagePolicyDto,
  ): Promise<AirlineView> {
    assertOwnAirline(user, id);
    return this.apply(id, {
      baggagePolicy: {
        extraBagPrice: dto.extraBagPrice,
        maxExtraBags: dto.maxExtraBags,
      },
    });
  }

  /** FLT-09 */
  async setCancellationPolicy(
    id: string,
    user: AuthUser,
    dto: CancellationPolicyDto,
  ): Promise<AirlineView> {
    assertOwnAirline(user, id);
    return this.apply(id, { cancellationPolicy: normalizeTiers(dto.tiers) });
  }

  /** Reads an airline for other modules (flights, bookings). Active only unless told otherwise. */
  async findForFlights(
    id: string,
    options: { includeInactive?: boolean } = {},
  ): Promise<AirlineDocument | null> {
    const airline = await this.airlines.findById(id);
    if (!airline) return null;
    if (!airline.isActive && !options.includeInactive) return null;
    return airline;
  }

  /** Airlines by id, for building flight results in one query. */
  findByIds(ids: string[]): Promise<AirlineDocument[]> {
    return this.airlines.find({ _id: { $in: ids } });
  }

  /** Ids of airlines that are not deactivated: only their flights are searchable (ACC-15). */
  async findActiveIds(): Promise<Types.ObjectId[]> {
    const rows = await this.airlines.find({ isActive: true }).select('_id');
    return rows.map((row) => row._id);
  }

  // ProviderHandler (ACC-13, ACC-15) -----------------------------------

  async exists(id: string): Promise<boolean> {
    return (await this.airlines.exists({ _id: id })) !== null;
  }

  async setActive(id: string, active: boolean): Promise<ProviderChange | null> {
    const airline = await this.airlines.findById(id);
    if (!airline) return null;
    const changed = airline.isActive !== active;
    if (changed) {
      airline.isActive = active;
      await airline.save();
    }
    // Deactivating: tell the travellers with an upcoming Confirmed booking
    // (their bookings stay valid). The admin module sends the notices (ACC-15).
    const affectedUserIds =
      changed && !active ? await this.travellersOf(id) : [];
    return { name: airline.name, changed, affectedUserIds };
  }

  /**
   * Best effort: the airline is already deactivated, so a failure here is
   * logged and the deactivation still succeeds.
   */
  private async travellersOf(airlineId: string): Promise<string[]> {
    const link = this.bookings.get();
    if (!link?.getConfirmedUserIdsForAirline) return [];
    try {
      return await link.getConfirmedUserIdsForAirline(airlineId);
    } catch (error) {
      this.logger.error(
        `Could not find the travellers of airline ${airlineId}`,
        error instanceof Error ? error.stack : String(error),
      );
      return [];
    }
  }

  /**
   * Sets the fields and returns the airline as it was before, so a request
   * deletes exactly the logo it replaced (two parallel uploads never orphan a
   * file or delete the logo that won).
   */
  private async replace(
    id: string,
    changes: Partial<Airline>,
  ): Promise<AirlineDocument> {
    try {
      const before = await this.airlines.findByIdAndUpdate(
        id,
        { $set: changes },
        { returnDocument: 'before', runValidators: true },
      );
      if (!before) throw new NotFoundException('Airline not found');
      return before;
    } catch (error) {
      if (isDuplicateKey(error)) throw codeTaken();
      throw error;
    }
  }

  private async view(id: string): Promise<AirlineView> {
    const airline = await this.airlines.findById(id);
    if (!airline) throw new NotFoundException('Airline not found');
    return toAirlineView(airline);
  }

  /**
   * Deletes a logo file that no airline uses any more. It belonged to this
   * airline, so it goes even when another moderator or an admin uploaded it.
   * Best effort: the airline is already right, so a failure is only logged.
   */
  private async discardOldLogo(
    oldUrl: string | undefined,
    keepUrl: string | undefined,
  ): Promise<void> {
    if (!oldUrl || oldUrl === keepUrl) return;
    try {
      await this.uploads.removeForItem(oldUrl);
    } catch (error) {
      this.logger.error(
        'Could not delete the old airline logo file',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private async apply(
    id: string,
    changes: Partial<Airline>,
  ): Promise<AirlineView> {
    try {
      const airline = await this.airlines.findByIdAndUpdate(
        id,
        { $set: changes },
        { returnDocument: 'after', runValidators: true },
      );
      if (!airline) throw new NotFoundException('Airline not found');
      return toAirlineView(airline);
    } catch (error) {
      if (isDuplicateKey(error)) throw codeTaken();
      throw error;
    }
  }
}
