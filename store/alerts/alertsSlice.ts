import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import * as alertsService from './alertsService';

/** Alert types the API records (`admin_alerts.type`). */
export type AlertType =
  | 'payment_proof'
  | 'in_person_payment'
  | 'order_status_request'
  | 'supplier_inquiry'
  | 'ai_budget_alert';

/** One row of the admin notification feed, as returned by GET /admin/alerts. */
export interface AdminAlert {
  id: number;
  type: AlertType | string;
  order_number: string | null;
  message: string; // English
  message_pt: string | null; // Portuguese; null on old alerts
  // Display-formatted by the API ("DD/MM/YYYY HH:mm UTC"); null when unread.
  read_at: string | null;
  created_at: string | null;
}

interface AlertsState {
  alerts: AdminAlert[];
  unreadCount: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: AlertsState = {
  alerts: [],
  unreadCount: 0,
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

/** Fetches the alert feed and the unread count. */
export const fetchAlerts = createAsyncThunk('alerts/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await alertsService.getAlerts();
    return res.data.data as { alerts: AdminAlert[]; unreadCount: number };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Failed to load alerts.'));
  }
});

/** Marks one alert as read on the API. */
export const markAlertRead = createAsyncThunk('alerts/markRead', async (id: number, { rejectWithValue }) => {
  try {
    await alertsService.markAlertRead(id);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Failed to mark the alert as read.'));
  }
});

/** Marks every alert as read on the API. */
export const markAllAlertsRead = createAsyncThunk('alerts/markAllRead', async (_, { rejectWithValue }) => {
  try {
    await alertsService.markAllAlertsRead();
    return true;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Failed to mark alerts as read.'));
  }
});

const alertsSlice = createSlice({
  name: 'alerts',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      /** Marks the first load as in progress (later polls keep the list visible). */
      .addCase(fetchAlerts.pending, (state) => {
        if (state.status === 'idle') state.status = 'loading';
      })
      /** Stores the feed and unread count. */
      .addCase(fetchAlerts.fulfilled, (state, action: PayloadAction<{ alerts: AdminAlert[]; unreadCount: number }>) => {
        state.status = 'succeeded';
        state.error = null;
        state.alerts = action.payload.alerts;
        state.unreadCount = action.payload.unreadCount;
      })
      /** Records the error message when the fetch fails. */
      .addCase(fetchAlerts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Failed to load alerts.';
      })
      /** Shows the alert as read straight away; the next poll confirms it. */
      .addCase(markAlertRead.fulfilled, (state, action: PayloadAction<number>) => {
        const alert = state.alerts.find((a) => a.id === action.payload);
        if (alert && !alert.read_at) {
          alert.read_at = 'now';
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      /** Shows every alert as read straight away. */
      .addCase(markAllAlertsRead.fulfilled, (state) => {
        state.alerts.forEach((a) => {
          if (!a.read_at) a.read_at = 'now';
        });
        state.unreadCount = 0;
      });
  },
});

export default alertsSlice.reducer;
