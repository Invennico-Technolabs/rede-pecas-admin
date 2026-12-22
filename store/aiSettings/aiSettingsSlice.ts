import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import * as aiSettingsService from './aiSettingsService';

/** A Claude model an admin may choose, with its list price per million tokens. */
export interface AllowedModel {
  id: string;
  label: string;
  inputPerMTok: number;
  outputPerMTok: number;
}

/** The editable AI controls, as sent to PUT /admin/ai/settings. */
export interface AiSettingsInput {
  enabled: boolean;
  monthlyBudgetUsd: number;
  alertThresholds: number[];
  model: string;
}

/** AI settings as returned by the API: the controls plus who changed them last. */
export interface AiSettings extends AiSettingsInput {
  updatedAt: string;
  updatedByName: string | null;
  allowedModels: AllowedModel[];
}

interface AiSettingsState {
  settings: AiSettings | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  saveStatus: 'idle' | 'saving' | 'saved' | 'failed';
  saveError: string | null;
}

const initialState: AiSettingsState = {
  settings: null,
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

/** Fetches the current AI settings. */
export const fetchAiSettings = createAsyncThunk('aiSettings/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await aiSettingsService.getAiSettings();
    return res.data.data as AiSettings;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Failed to load AI settings.'));
  }
});

/** Saves the AI settings and stores what the API returns. */
export const saveAiSettings = createAsyncThunk(
  'aiSettings/save',
  async (input: AiSettingsInput, { rejectWithValue }) => {
    try {
      const res = await aiSettingsService.putAiSettings(input);
      return res.data.data as AiSettings;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to save AI settings.'));
    }
  },
);

const aiSettingsSlice = createSlice({
  name: 'aiSettings',
  initialState,
  reducers: {
    /** Clears the "saved" / error banner once the admin edits the form again. */
    resetSaveStatus(state) {
      state.saveStatus = 'idle';
      state.saveError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      /** Marks the settings fetch as in progress. */
      .addCase(fetchAiSettings.pending, (state) => {
        state.status = 'loading';
      })
      /** Stores the fetched settings. */
      .addCase(fetchAiSettings.fulfilled, (state, action: PayloadAction<AiSettings>) => {
        state.status = 'succeeded';
        state.error = null;
        state.settings = action.payload;
      })
      /** Records the error message when the fetch fails. */
      .addCase(fetchAiSettings.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Failed to load AI settings.';
      })
      /** Marks the save as in progress. */
      .addCase(saveAiSettings.pending, (state) => {
        state.saveStatus = 'saving';
        state.saveError = null;
      })
      /** Stores the saved settings and shows the "saved" confirmation. */
      .addCase(saveAiSettings.fulfilled, (state, action: PayloadAction<AiSettings>) => {
        state.saveStatus = 'saved';
        state.settings = action.payload;
      })
      /** Records the error message when the save fails. */
      .addCase(saveAiSettings.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.saveError = (action.payload as string) || 'Failed to save AI settings.';
      });
  },
});

export const { resetSaveStatus } = aiSettingsSlice.actions;
export default aiSettingsSlice.reducer;
