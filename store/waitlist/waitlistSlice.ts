import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import * as waitlistService from './waitlistService';

/** waiting (not told yet) -> notified (restock message sent) -> ordered | declined. */
export type WaitlistStatus = 'waiting' | 'notified' | 'ordered' | 'declined';

/** One customer waiting for one offer, as returned by GET /admin/waitlist. */
export interface WaitlistRequest {
  id: number;
  status: WaitlistStatus;
  // Display-formatted by the API ("DD/MM/YYYY HH:mm", Luanda time).
  created_at: string | null;
  notified_at: string | null;
  responded_at: string | null;
  customer_phone: string;
  customer_name: string | null;
  product_id: number;
  product_name: string;
  reference: string | null;
  supplier: string | null;
  price: number;
  quantity: number;
  active: boolean;
  vehicle: string | null;
}

export type WaitlistCounts = Record<WaitlistStatus, number>;

interface WaitlistState {
  requests: WaitlistRequest[];
  counts: WaitlistCounts;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: WaitlistState = {
  requests: [],
  counts: { waiting: 0, notified: 0, ordered: 0, declined: 0 },
  status: 'idle',
  error: null,
};

/**
 * Pulls a human-readable message out of an Axios error's response body,
 * falling back to the error's own message or a given default.
 */
function extractErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(err)) {
    return err.response?.data?.message || err.message || fallback;
  }
  return fallback;
}

/** Fetches every waitlist request and the count per status. */
export const fetchWaitlist = createAsyncThunk('waitlist/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await waitlistService.getWaitlist();
    return res.data.data as { requests: WaitlistRequest[]; counts: WaitlistCounts };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Failed to load the waitlist.'));
  }
});

/** Sends one customer the restock message now. */
export const notifyWaitlistRequest = createAsyncThunk(
  'waitlist/notify',
  async (id: number, { rejectWithValue }) => {
    try {
      await waitlistService.notifyWaitlistRequest(id);
      return id;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to notify the customer.'));
    }
  },
);

/** Removes one waitlist request. */
export const removeWaitlistRequest = createAsyncThunk(
  'waitlist/remove',
  async (id: number, { rejectWithValue }) => {
    try {
      await waitlistService.removeWaitlistRequest(id);
      return id;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to remove the request.'));
    }
  },
);

const waitlistSlice = createSlice({
  name: 'waitlist',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      /** Marks the first load as in progress (a refresh keeps the list visible). */
      .addCase(fetchWaitlist.pending, (state) => {
        if (state.status === 'idle') state.status = 'loading';
      })
      /** Stores the requests and counts. */
      .addCase(
        fetchWaitlist.fulfilled,
        (state, action: PayloadAction<{ requests: WaitlistRequest[]; counts: WaitlistCounts }>) => {
          state.status = 'succeeded';
          state.error = null;
          state.requests = action.payload.requests;
          state.counts = action.payload.counts;
        },
      )
      /** Records the error message when the fetch fails. */
      .addCase(fetchWaitlist.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Failed to load the waitlist.';
      })
      /** Drops the removed request straight away and adjusts its status count. */
      .addCase(removeWaitlistRequest.fulfilled, (state, action: PayloadAction<number>) => {
        const removed = state.requests.find((r) => r.id === action.payload);
        if (removed) state.counts[removed.status] = Math.max(0, state.counts[removed.status] - 1);
        state.requests = state.requests.filter((r) => r.id !== action.payload);
      });
  },
});

export default waitlistSlice.reducer;
