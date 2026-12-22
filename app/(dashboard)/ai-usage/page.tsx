'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchAiUsage, saveCreditBalance } from '@/store/aiUsage/aiUsageSlice';
import { useLocale } from '@/lib/i18n/LocaleContext';
import { recentMonths } from './format';
import { BilledCard, BudgetCard } from './SpendCards';
import { CreditCard } from './CreditCard';
import { DailySpendChart } from './DailySpendChart';
import { BreakdownPanel } from './BreakdownPanel';
import { SettingsPanel } from './SettingsPanel';

type Tab = 'usage' | 'settings';

/**
 * AI Usage module: what the Xico Peças assistant costs — our estimate vs.
 * the monthly budget, Anthropic's real billed cost, the remaining prepaid
 * credit (admin-entered balance minus spend since), daily spend, the cost
 * breakdown and the budget alerts sent — plus a Settings tab where admins
 * switch the AI on/off and set the model, monthly budget and alert
 * thresholds without a deploy. Covers the client's §4.3 ask.
 */
export default function AiUsagePage() {
  const dispatch = useAppDispatch();
  const { t } = useLocale();
  const { report, status, error, saveStatus, saveError } = useAppSelector((state) => state.aiUsage);
  const months = recentMonths();
  const [month, setMonth] = useState(months[0]);
  const [tab, setTab] = useState<Tab>('usage');

  // Re-fetched when coming back from Settings too, so a budget change shows.
  useEffect(() => {
    if (tab === 'usage') dispatch(fetchAiUsage(month));
  }, [dispatch, month, tab]);

  /**
   * Saves a new credit balance. The API answers with the current month's
   * report, so the picker jumps back to the current month to match it.
   */
  const handleSaveCredit = async (balanceUsd: number): Promise<boolean> => {
    const result = await dispatch(saveCreditBalance(balanceUsd));
    if (saveCreditBalance.fulfilled.match(result)) {
      setMonth(months[0]);
      return true;
    }
    return false;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">{t('aiUsage.title')}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{t('aiUsage.subtitle')}</p>
        </div>
        {tab === 'usage' && (
        <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          {t('aiUsage.month')}
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        )}
      </div>

      <div className="flex gap-1 border-b border-border">
        {(['usage', 'settings'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold transition-colors ${
              tab === key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t(`aiUsage.tabs.${key}`)}
          </button>
        ))}
      </div>

      {tab === 'settings' ? (
        <SettingsPanel />
      ) : status === 'loading' && !report ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t('aiUsage.loading')}
        </div>
      ) : !report ? (
        <p className="text-sm text-destructive">{error || t('aiUsage.error')}</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <BudgetCard report={report} />
            <BilledCard report={report} />
            <CreditCard
              credit={report.credit}
              saving={saveStatus === 'saving'}
              saveError={saveStatus === 'failed' ? saveError : null}
              onSave={handleSaveCredit}
            />
          </div>
          <DailySpendChart report={report} />
          <BreakdownPanel report={report} />
        </>
      )}
    </div>
  );
}
