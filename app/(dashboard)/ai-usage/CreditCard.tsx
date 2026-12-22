'use client';

import { useState, type FormEvent } from 'react';
import { AlertCircle, Wallet } from 'lucide-react';
import type { AiCredit } from '@/store/aiUsage/aiUsageSlice';
import { useLocale } from '@/lib/i18n/LocaleContext';
import { formatDateTime, formatUsd } from './format';
import { CardHeader } from './SpendCards';

/**
 * Remaining Anthropic prepaid credit. Anthropic has no API for the balance,
 * so an admin enters it from the Console's Billing page and the API
 * subtracts what was spent since. Includes the inline "update balance" form.
 */
export function CreditCard({
  credit,
  saving,
  saveError,
  onSave,
}: {
  credit: AiCredit | null;
  saving: boolean;
  saveError: string | null;
  onSave: (balanceUsd: number) => Promise<boolean>;
}) {
  const { t } = useLocale();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);

  /** Validates the typed amount and saves it; closes the form on success. */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(value.replace(',', '.'));
    if (value.trim() === '' || !Number.isFinite(amount) || amount < 0) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (await onSave(Math.round(amount * 100) / 100)) {
      setEditing(false);
      setValue('');
    }
  };

  return (
    <div className="rounded-xl border border-border/80 bg-background p-5 shadow-sm">
      <CardHeader icon={<Wallet className="h-5 w-5" />} iconClass="bg-success/10 text-success" title={t('aiUsage.credit.title')} />

      {credit ? (
        <>
          <p className="mt-3 font-mono text-2xl font-bold text-foreground">{formatUsd(credit.remainingUsd)}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {t('aiUsage.credit.enteredOn', {
              balance: formatUsd(credit.enteredBalanceUsd),
              date: formatDateTime(credit.enteredAt),
            })}
            {credit.enteredBy ? ` ${t('aiUsage.credit.enteredBy', { name: credit.enteredBy })}` : ''}
            {' · '}
            {t('aiUsage.credit.spentSince', { spent: formatUsd(credit.spentSinceUsd) })}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
            {credit.source === 'anthropic' ? t('aiUsage.credit.sourceAnthropic') : t('aiUsage.credit.sourceEstimate')}
          </p>
        </>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">{t('aiUsage.credit.empty')}</p>
      )}

      {editing ? (
        <form onSubmit={handleSubmit} className="mt-4 space-y-2">
          <label htmlFor="credit-balance" className="block text-xs font-medium text-foreground">
            {t('aiUsage.credit.inputLabel')}
          </label>
          <input
            id="credit-balance"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full rounded-lg border border-input px-3 py-2 text-sm text-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {(invalid || saveError) && (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-2.5 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {invalid ? t('aiUsage.credit.invalid') : saveError}
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-60"
            >
              {saving ? t('aiUsage.credit.saving') : t('aiUsage.credit.save')}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setInvalid(false);
              }}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {t('aiUsage.credit.cancel')}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="mt-4 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent"
        >
          {credit ? t('aiUsage.credit.update') : t('aiUsage.credit.set')}
        </button>
      )}

      <p className="mt-3 text-[11px] text-muted-foreground">{t('aiUsage.credit.hint')}</p>
    </div>
  );
}
