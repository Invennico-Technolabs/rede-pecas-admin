import { api } from '@/lib/api';

/**
 * Requests the AI usage report for a month (`YYYY-MM`, default current):
 * our estimated spend vs. the monthly budget, Anthropic's billed cost, the
 * remaining prepaid credit, and the breakdown by call type and day.
 */
export const getAiUsage = (month?: string) => {
  return api.get('/admin/ai/usage', { params: month ? { month } : undefined });
};

/**
 * Records the prepaid credit balance read off the Anthropic Console's
 * Billing page (Anthropic has no API for it). Returns the refreshed
 * current-month report.
 */
export const putCreditBalance = (balanceUsd: number) => {
  return api.put('/admin/ai/credit', { balanceUsd });
};
