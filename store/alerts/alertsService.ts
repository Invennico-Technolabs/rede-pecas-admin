import { api } from '@/lib/api';

/** Requests the newest 100 admin alerts plus the total unread count. */
export const getAlerts = () => {
  return api.get('/admin/alerts');
};

/** Marks one alert as read. */
export const markAlertRead = (id: number) => {
  return api.post(`/admin/alerts/${id}/read`);
};

/** Marks every unread alert as read. */
export const markAllAlertsRead = () => {
  return api.post('/admin/alerts/read/all');
};
