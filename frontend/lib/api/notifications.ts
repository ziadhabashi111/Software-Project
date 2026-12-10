import {api} from '@/lib/api';
import type { Paginated } from '@/lib/types/common';
import type { AppNotification } from '@/lib/types/notifications';

export function getUnreadCount(): Promise<{count: number}>{
    return api<{count: number}>('/notifications/unread-count', {cache: 'no-store'});
}

export function getNotifications(page: number = 1): Promise<Paginated<AppNotification>> {
    return api<Paginated<AppNotification>>(`/notifications?page=${page}`, {cache: 'no-store'});
}

export function markNotificationRead(id: string): Promise<AppNotification> {
    return api <AppNotification> (`/notifications/${id}/read`, {cache: 'no-store' , method: 'PATCH'});
}

export function markAllNotificationsRead(): Promise<{updated: number}>{
    return api <{updated:number}>(`/notifications/read-all`, {cache: 'no-store' , method: 'PATCH'});
}