'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AiUsageReport } from '@/store/aiUsage/aiUsageSlice';
import { useLocale } from '@/lib/i18n/LocaleContext';
import { formatUsd } from './format';

/**
 * Merges our per-day estimate with Anthropic's per-day billed cost into one
 * row per date (days with neither are left out), oldest first.
 */
function buildRows(report: AiUsageReport) {
  const byDate = new Map<string, { estimate: number; billed: number | null }>();
  for (const d of report.daily) {
    byDate.set(d.date, { estimate: d.spendUsd, billed: null });
  }
  for (const d of report.billing.daily) {
    const row = byDate.get(d.date) ?? { estimate: 0, billed: null };
    byDate.set(d.date, { ...row, billed: d.usd });
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ label: date.slice(8, 10), ...v }));
}

/**
 * Bar chart of the month's daily AI spend: our estimate next to Anthropic's
 * billed figure (the billed bar only when the Admin API key is configured).
 */
export function DailySpendChart({ report }: { report: AiUsageReport }) {
  const { t } = useLocale();
  const rows = useMemo(() => buildRows(report), [report]);
  const showBilled = report.billing.available && report.billing.daily.length > 0;

  return (
    <div className="rounded-xl border border-border/80 bg-background p-5 shadow-sm">
      <h3 className="text-sm font-bold text-foreground">{t('aiUsage.daily.title')}</h3>
      <div className="mt-4 h-64">
        {rows.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            {t('aiUsage.daily.empty')}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                axisLine={false}
                tickLine={false}
                width={64}
                tickFormatter={(value: number) => formatUsd(value)}
              />
              <Tooltip
                formatter={(value, name) => [formatUsd(Number(value ?? 0)), String(name)]}
                contentStyle={{ borderRadius: 8, borderColor: 'var(--border)', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="estimate" name={t('aiUsage.daily.estimate')} fill="var(--primary)" radius={[4, 4, 0, 0]} />
              {showBilled && (
                <Bar dataKey="billed" name={t('aiUsage.daily.billed')} fill="var(--info)" radius={[4, 4, 0, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
