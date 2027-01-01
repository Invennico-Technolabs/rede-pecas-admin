import type { AiUsageReport } from '@/store/aiUsage/aiUsageSlice';

// Spend can be fractions of a cent early in the month, so keep up to 4 decimals.
const USD = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

/** Formats a USD amount, e.g. 0.0042 → "$0.0042", 12.3 → "$12.30". */
export function formatUsd(value: number): string {
  return USD.format(value);
}

// Must stay in step with the API's first budget alert threshold (80%).
export const WARNING_PERCENT = 80;

/** Tailwind background class for a budget bar at the given state. */
export function budgetBarColor(percentUsed: number, limitReached: boolean): string {
  if (limitReached) return 'bg-destructive';
  return percentUsed >= WARNING_PERCENT ? 'bg-warning' : 'bg-success';
}

const KNOWN_CALL_TYPES = [
  'sales_agent',
  'interpret',
  'humanize',
  'vision_vehicle_doc',
  'vision_payment_proof',
  'extract_products',
  'extract_vehicle',
];

/**
 * Maps an API call type to its translation key. The four `validate_*` field
 * checks share one label; anything unknown returns null (shown raw).
 */
function callTypeKey(callType: string): string | null {
  if (callType.startsWith('validate_')) return 'aiUsage.callTypes.validation';
  return KNOWN_CALL_TYPES.includes(callType) ? `aiUsage.callTypes.${callType}` : null;
}

/**
 * Sums the per-call-type rows by display label (so the `validate_*` types
 * become one row), most expensive first. `limit` keeps only the top N.
 */
export function groupByLabel(report: AiUsageReport, t: (path: string) => string, limit?: number) {
  const totals = new Map<string, { calls: number; spendUsd: number }>();
  for (const row of report.byCallType) {
    const key = callTypeKey(row.callType);
    const label = key ? t(key) : row.callType;
    const current = totals.get(label) ?? { calls: 0, spendUsd: 0 };
    totals.set(label, { calls: current.calls + row.calls, spendUsd: current.spendUsd + row.spendUsd });
  }
  const rows = [...totals.entries()]
    .map(([label, value]) => ({ label, ...value }))
    .sort((a, b) => b.spendUsd - a.spendUsd);
  return limit ? rows.slice(0, limit) : rows;
}

/** The current UTC month and the five before it, newest first, as `YYYY-MM`. */
export function recentMonths(count = 6): string[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  });
}

/** Formats an ISO timestamp as "DD/MM/YYYY HH:mm UTC", the format the API uses everywhere else. */
export function formatDateTime(iso: string): string {
  const [day, time] = new Date(iso).toISOString().split('T');
  return `${day.split('-').reverse().join('/')} ${time.slice(0, 5)} UTC`;
}
