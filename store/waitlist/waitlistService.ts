import { api } from '@/lib/api';
import type { WaitlistStatus } from './waitlistSlice';

/** Requests waitlist requests (one status, or all) plus the count per status. */
export const getWaitlist = (status?: WaitlistStatus) => {
  return api.get('/admin/waitlist', { params: status ? { status } : undefined });
};

/** Sends the customer the restock message now (the product must be in stock). */
export const notifyWaitlistRequest = (id: number) => {
  return api.post(`/admin/waitlist/${id}/notify`);
};

/** Removes a waitlist request. */
export const removeWaitlistRequest = (id: number) => {
  return api.delete(`/admin/waitlist/${id}`);
};
