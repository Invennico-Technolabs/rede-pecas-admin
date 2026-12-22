import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import * as aiUsageService from './aiUsageService';

/** One row of the per-call-type breakdown (e.g. sales_agent, vision_vehicle_doc). */
export interface AiUsageByCallType {
  callType: string;
  calls: number;
  spendUsd: number;
}

/** Remaining prepaid credit, from the balance an admin last entered. */
export interface AiCredit {
  enteredBalanceUsd: number;
  enteredAt: string;
  enteredBy: string | null;
  spentSinceUsd: number;
  remainingUsd: number;
  /** 'anthropic' = real billed cost (plus our estimate for the latest hours); 'estimate' = ours only. */
  source: 'anthropic' | 'estimate';
}

/** A month's AI usage report as returned by GET /admin/ai/usage. */
export interface AiUsageReport {
  month: string;
  budgetUsd: number;
  spendUsd: number;
  remainingUsd: number;
  percentUsed: number;
  limitReached: boolean;
  totalCalls: number;
  tokens: { input: number; output: number; cacheRead: number };
  byCallType: AiUsageByCallType[];
  daily: { date: string; calls: number; spendUsd: number }[];
  alertsSent: { thresholdPct: number; spendUsd: number; sentAt: string }[];
  billing: {
    /** False when the API has no Anthropic Admin key configured. */
    available: boolean;
    billedUsd: number | null;
    daily: { date: string; usd: number }[];
    dataRefreshedAt: string | null;
  };
  credit: AiCredit | null;
}

interface AiUsageState {
  report: AiUsageReport | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  saveStatus: 'idle' | 'saving' | 'failed';
  saveError: string | null;
}

const initialState: AiUsageState = {
  report: null,
  status: 'idle',
  error: null,
  saveStatus: 'idle',
  saveError: null,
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

/** Fetches the AI usage report for a month (`YYYY-MM`; omitted = current month). */
export const fetchAiUsage = createAsyncThunk(
  'aiUsage/fetchAiUsage',
  async (month: string | undefined, { rejectWithValue }) => {
    try {
      const res = await aiUsageService.getAiUsage(month);
      return res.data.data as AiUsageReport;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to load AI usage.'));
    }
  },
);

/** Saves a new prepaid credit balance and stores the refreshed current-month report. */
export const saveCreditBalance = createAsyncThunk(
  'aiUsage/saveCreditBalance',
  async (balanceUsd: number, { rejectWithValue }) => {
    try {
      const res = await aiUsageService.putCreditBalance(balanceUsd);
      return res.data.data as AiUsageReport;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to save the credit balance.'));
    }
  },
);

const aiUsageSlice = createSlice({
  name: 'aiUsage',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      /** Marks the AI usage fetch as in progress. */
      .addCase(fetchAiUsage.pending, (state) => {
        state.status = 'loading';
      })
      /** Stores the fetched report on success. */
      .addCase(fetchAiUsage.fulfilled, (state, action: PayloadAction<AiUsageReport>) => {
        state.status = 'succeeded';
        state.error = null;
        state.report = action.payload;
      })
      /** Records the error message when the fetch fails. */
      .addCase(fetchAiUsage.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Failed to load AI usage.';
      })
      /** Marks the credit balance save as in progress. */
      .addCase(saveCreditBalance.pending, (state) => {
        state.saveStatus = 'saving';
        state.saveError = null;
      })
      /** Replaces the report with the refreshed one returned by the save. */
      .addCase(saveCreditBalance.fulfilled, (state, action: PayloadAction<AiUsageReport>) => {
        state.saveStatus = 'idle';
        state.report = action.payload;
      })
      /** Records the error message when the save fails. */
      .addCase(saveCreditBalance.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.saveError = (action.payload as string) || 'Failed to save the credit balance.';
      });
  },
});

export default aiUsageSlice.reducer;
