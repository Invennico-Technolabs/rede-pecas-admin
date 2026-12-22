'use client';

import { Gauge, Receipt } from 'lucide-react';
import type { AiUsageReport } from '@/store/aiUsage/aiUsageSlice';
import { useLocale } from '@/lib/i18n/LocaleContext';
import { budgetBarColor, formatDateTime, formatUsd } from './format';

const CARD = 'rounded-xl border border-border/80 bg-background p-5 shadow-sm';

/**
 * Our own estimated spend for the month against the monthly budget — the
 * figure the API's hard limit uses, since it updates on every AI call.
 */
export function BudgetCard({ report }: { report: AiUsageReport }) {
  const { t } = useLocale();
  const percent = Math.min(report.percentUsed, 100);

  return (
    <div className={CARD}>
      <CardHeader icon={<Gauge className="h-5 w-5" />} iconClass="bg-primary/10 text-primary" title={t('aiUsage.budget.title')} />
      <p className="mt-3 font-mono text-2xl font-bold text-foreground">
        {formatUsd(report.spendUsd)}
        <span className="text-sm font-semibold text-muted-foreground"> / {formatUsd(report.budgetUsd)}</span>
      </p>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${budgetBarColor(report.percentUsed, report.limitReached)}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {t('aiUsage.summary', {
          percent: report.percentUsed,
          remaining: formatUsd(report.remainingUsd),
          calls: report.totalCalls,
        })}
      </p>
      {report.limitReached && (
        <p className="mt-3 rounded-lg bg-destructive/10 p-3 text-xs font-semibold text-destructive">
          {t('aiUsage.limitReached')}
        </p>
      )}
      <p className="mt-3 text-[11px] text-muted-foreground">{t('aiUsage.budget.hint')}</p>
    </div>
  );
}

/**
 * Anthropic's real billed cost for the month (Cost API), or why it can't
 * be shown: no Admin API key on the server, or Anthropic didn't respond.
 */
export function BilledCard({ report }: { report: AiUsageReport }) {
  const { t } = useLocale();
  const { billing } = report;

  return (
    <div className={CARD}>
      <CardHeader icon={<Receipt className="h-5 w-5" />} iconClass="bg-info/10 text-info" title={t('aiUsage.billed.title')} />
      {!billing.available ? (
        <p className="mt-3 text-xs text-muted-foreground">{t('aiUsage.billed.notConnected')}</p>
      ) : billing.billedUsd === null ? (
        <p className="mt-3 text-xs text-destructive">{t('aiUsage.billed.unavailable')}</p>
      ) : (
        <>
          <p className="mt-3 font-mono text-2xl font-bold text-foreground">{formatUsd(billing.billedUsd)}</p>
          {billing.dataRefreshedAt && (
            <p className="mt-2 text-xs text-muted-foreground">
              {t('aiUsage.billed.refreshedAt', { date: formatDateTime(billing.dataRefreshedAt) })}
            </p>
          )}
        </>
      )}
      <p className="mt-3 text-[11px] text-muted-foreground">{t('aiUsage.billed.hint')}</p>
    </div>
  );
}

/** Title row shared by the AI Usage cards: label on the left, tinted icon on the right. */
export function CardHeader({ icon, iconClass, title }: { icon: React.ReactNode; iconClass: string; title: string }) {
  return (
    <div className="flex items-start justify-between">
      <h3 className="text-sm font-bold text-foreground">{title}</h3>
      <div className={`rounded-lg p-2.5 ${iconClass}`}>{icon}</div>
    </div>
  );
}
