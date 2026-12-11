import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export enum FavouriteType {
  HOTEL = 'hotel',
  ITINERARY = 'itinerary',
}

export type FavouriteDocument = HydratedDocument<Favourite>;

/**
 * BON-02: one hotel or public itinerary a user saved. The unique
 * `{ user, type, targetId }` index makes "saved at most once" a database
 * rule, so parallel requests cannot save the same item twice. The target is
 * not copied: the list reads it live, so a hidden or deactivated item drops
 * off and comes back if it is shown again.
 */
@Schema({
  collection: 'favourites',
  timestamps: { createdAt: true, updatedAt: false },
})
export class Favourite {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  user!: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(FavouriteType), required: true })
  type!: FavouriteType;

  /** The hotel's or the itinerary's id. */
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  targetId!: Types.ObjectId;

  createdAt!: Date;
}

export const FavouriteSchema = SchemaFactory.createForClass(Favourite);
FavouriteSchema.index({ user: 1, type: 1, targetId: 1 }, { unique: true });
FavouriteSchema.index({ user: 1, createdAt: -1 });
