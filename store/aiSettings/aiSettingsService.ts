import { api } from '@/lib/api';
import type { AiSettingsInput } from './aiSettingsSlice';

/** Reads the AI controls (on/off, model, monthly budget, alert thresholds) and the allowed models. */
export const getAiSettings = () => {
  return api.get('/admin/ai/settings');
};

/** Saves the AI controls; the API applies them immediately. */
export const putAiSettings = (settings: AiSettingsInput) => {
  return api.put('/admin/ai/settings', settings);
};
