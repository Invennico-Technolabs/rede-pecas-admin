'use client';

import type { AiUsageReport } from '@/store/aiUsage/aiUsageSlice';
import { useLocale } from '@/lib/i18n/LocaleContext';
import { formatDateTime, formatUsd, groupByLabel } from './format';

const CARD = 'rounded-xl border border-border/80 bg-background p-5 shadow-sm';

/**
 * Two panels: the month's cost by type of AI call (most expensive first) and
 * the budget alerts (80/90/100%) that were sent to admins.
 */
export function BreakdownPanel({ report }: { report: AiUsageReport }) {
  const { t } = useLocale();
  const rows = groupByLabel(report, t);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className={`${CARD} lg:col-span-2`}>
        <h3 className="text-sm font-bold text-foreground">{t('aiUsage.breakdownTitle')}</h3>
        {rows.length === 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">{t('aiUsage.daily.empty')}</p>
        ) : (
          <table className="mt-4 w-full text-xs">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="pb-2 font-semibold">{t('aiUsage.columns.type')}</th>
                <th className="pb-2 text-right font-semibold">{t('aiUsage.columns.calls')}</th>
                <th className="pb-2 text-right font-semibold">{t('aiUsage.columns.cost')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-border/60 last:border-0">
                  <td className="py-2 text-foreground">{row.label}</td>
                  <td className="py-2 text-right font-mono text-muted-foreground">{row.calls}</td>
                  <td className="py-2 text-right font-mono text-foreground">{formatUsd(row.spendUsd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className={CARD}>
        <h3 className="text-sm font-bold text-foreground">{t('aiUsage.alertsTitle')}</h3>
        {report.alertsSent.length === 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">{t('aiUsage.noAlerts')}</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {report.alertsSent.map((alert) => (
              <li key={alert.thresholdPct} className="text-xs text-foreground">
                {t('aiUsage.alertRow', {
                  pct: alert.thresholdPct,
                  date: formatDateTime(alert.sentAt),
                  spend: formatUsd(alert.spendUsd),
                })}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
