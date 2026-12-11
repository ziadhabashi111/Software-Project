import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MailService } from '../mail/mail.service';
import { User, UserDocument } from '../users/schemas/user.schema';
import { emailSubjectForType } from './notification-email';
import { NotificationService } from './notification.service.interface';
import {
  Notification,
  NotificationDocument,
} from './schemas/notification.schema';

export interface NotificationPage {
  items: NotificationDocument[];
  total: number;
  page: number;
  limit: number;
}

@Injectable()
export class NotificationsService implements NotificationService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectModel(Notification.name)
    private readonly model: Model<NotificationDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly mail: MailService,
  ) {}

  /** Called by other modules (bookings, payments) through NOTIFICATION_SERVICE. */
  async notify(userId: string, type: string, message: string): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) {
      // Callers treat notify as fire-and-forget, so a bad id must not throw.
      this.logger.warn(`Skipped ${type} notification: invalid user id`);
      return;
    }
    await this.model.create({
      userId: new Types.ObjectId(userId),
      type,
      message,
    });
    // GEN-01-B: also deliver it by email, best-effort. The in-app notification
    // is already saved, so an email failure must never surface to the caller.
    await this.emailNotification(userId, type, message);
  }

  /** GEN-01-B: email a copy of the notification. Swallows every error. */
  private async emailNotification(
    userId: string,
    type: string,
    message: string,
  ): Promise<void> {
    try {
      const user = await this.userModel
        .findById(userId)
        .select('email name')
        .lean()
        .exec();
      if (!user?.email) return;
      await this.mail.send({
        to: user.email,
        subject: emailSubjectForType(type),
        text: `${message}\n\nLog in to Safar to see more.`,
      });
    } catch (err) {
      this.logger.warn(
        `Could not email ${type} notification to ${userId}: ${String(err)}`,
      );
    }
  }

  /** One page of this user's notifications, newest first. */
  async findForUser(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<NotificationPage> {
    const filter = { userId: new Types.ObjectId(userId) };
    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);
    return { items, total, page, limit };
  }

  countUnread(userId: string): Promise<number> {
    return this.model
      .countDocuments({ userId: new Types.ObjectId(userId), read: false })
      .exec();
  }

  /** Marks one notification read, only if it belongs to this user. */
  async markRead(userId: string, id: string): Promise<NotificationDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Notification not found');
    }
    const updated = await this.model
      .findOneAndUpdate(
        { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
        { read: true },
        { new: true },
      )
      .exec();
    if (!updated) {
      throw new NotFoundException('Notification not found');
    }
    return updated;
  }

  /** Marks all of this user's unread notifications read; returns how many. */
  async markAllRead(userId: string): Promise<number> {
    const result = await this.model
      .updateMany(
        { userId: new Types.ObjectId(userId), read: false },
        { read: true },
      )
      .exec();
    return result.modifiedCount;
  }
}
