import { axiosInstance } from '../lib/axios';

export interface NotificationData {
  id: number;
  user_id: number | null;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const notificationsService = {
  getNotifications: async (params?: { page?: number; limit?: number }): Promise<{ items: NotificationData[]; total: number; page: number; limit: number }> => {
    const response = await axiosInstance.get('/notifications', { params });
    return response.data;
  },
  markRead: async (notificationIds: number[]): Promise<{ success: boolean }> => {
    const response = await axiosInstance.post('/notifications/read', { notification_ids: notificationIds });
    return response.data;
  },
};
