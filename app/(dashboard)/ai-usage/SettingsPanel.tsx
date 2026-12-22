'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Settings } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchAiSettings, resetSaveStatus, saveAiSettings, type AiSettings } from '@/store/aiSettings/aiSettingsSlice';
import { useLocale } from '@/lib/i18n/LocaleContext';
import { formatDateTime } from './format';

const FIELD =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring';
const LABEL = 'mb-1.5 block text-sm font-medium text-foreground';
const HELP = 'mt-1 text-xs text-muted-foreground';

/** Parses "80, 90, 100" into [80, 90, 100]; null when any part isn't a whole number 1–100. */
function parseThresholds(text: string): number[] | null {
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
  if (!parts.length || parts.length > 5) return null;
  const values = parts.map(Number);
  if (values.some((v) => !Number.isInteger(v) || v < 1 || v > 100)) return null;
  return [...new Set(values)].sort((a, b) => a - b);
}

/**
 * AI controls admins manage without a deploy: the AI assistant on/off, the
 * Claude model, the monthly budget (hard limit) and the budget alert
 * thresholds. Saved to the API's ai_settings table and applied immediately.
 */
export function SettingsPanel() {
  const dispatch = useAppDispatch();
  const { t } = useLocale();
  const { settings, status, error } = useAppSelector((state) => state.aiSettings);

  useEffect(() => {
    dispatch(resetSaveStatus()); // a "saved" banner from an earlier visit shouldn't linger
    dispatch(fetchAiSettings());
  }, [dispatch]);

  if (status === 'loading' && !settings) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t('aiUsage.settings.loading')}
      </div>
    );
  }
  if (!settings) {
    return <p className="text-sm text-destructive">{error || t('aiUsage.settings.loadError')}</p>;
  }
  // Keyed on updatedAt: after a save the form remounts with the saved values.
  return <SettingsForm key={settings.updatedAt} settings={settings} />;
}

/** The editable form; its fields start from the saved settings. */
function SettingsForm({ settings }: { settings: AiSettings }) {
  const dispatch = useAppDispatch();
  const { t } = useLocale();
  const { saveStatus, saveError } = useAppSelector((state) => state.aiSettings);

  const [enabled, setEnabled] = useState(settings.enabled);
  const [budget, setBudget] = useState(String(settings.monthlyBudgetUsd));
  const [thresholds, setThresholds] = useState(settings.alertThresholds.join(', '));
  const [model, setModel] = useState(settings.model);
  const [invalid, setInvalid] = useState<string | null>(null);

  /** Marks the form as edited: hides the last save's success/error banner. */
  const touch = () => {
    setInvalid(null);
    if (saveStatus !== 'idle') dispatch(resetSaveStatus());
  };

  /** Validates the form and saves it. */
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const budgetValue = Number(budget.replace(',', '.'));
    if (!Number.isFinite(budgetValue) || budgetValue < 1 || budgetValue > 10000) {
      setInvalid(t('aiUsage.settings.invalidBudget'));
      return;
    }
    const parsedThresholds = parseThresholds(thresholds);
    if (!parsedThresholds) {
      setInvalid(t('aiUsage.settings.invalidThresholds'));
      return;
    }
    dispatch(
      saveAiSettings({
        enabled,
        monthlyBudgetUsd: Math.round(budgetValue * 100) / 100,
        alertThresholds: parsedThresholds,
        model,
      }),
    );
  };

  const selectedModel = settings.allowedModels.find((m) => m.id === model);

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6 rounded-xl border border-border/80 bg-background p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <Settings className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-bold text-foreground">{t('aiUsage.settings.title')}</h2>
      </div>

      {/* AI on/off */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t('aiUsage.settings.enabledLabel')}</p>
          <p className={HELP}>{t('aiUsage.settings.enabledHelp')}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={t('aiUsage.settings.enabledLabel')}
          onClick={() => {
            setEnabled((v) => !v);
            touch();
          }}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
            enabled ? 'bg-success' : 'bg-muted'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-background shadow transition-transform ${
              enabled ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
      {!enabled && (
        <p className="rounded-lg bg-warning/10 p-3 text-xs font-semibold text-foreground">{t('aiUsage.settings.disabledWarning')}</p>
      )}

      {/* Monthly budget */}
      <div>
        <label htmlFor="ai-budget" className={LABEL}>
          {t('aiUsage.settings.budgetLabel')}
        </label>
        <input
          id="ai-budget"
          type="number"
          inputMode="decimal"
          min="1"
          max="10000"
          step="0.01"
          value={budget}
          onChange={(e) => {
            setBudget(e.target.value);
            touch();
          }}
          className={FIELD}
        />
        <p className={HELP}>{t('aiUsage.settings.budgetHelp')}</p>
      </div>

      {/* Alert thresholds */}
      <div>
        <label htmlFor="ai-thresholds" className={LABEL}>
          {t('aiUsage.settings.thresholdsLabel')}
        </label>
        <input
          id="ai-thresholds"
          type="text"
          value={thresholds}
          onChange={(e) => {
            setThresholds(e.target.value);
            touch();
          }}
          placeholder="80, 90, 100"
          className={FIELD}
        />
        <p className={HELP}>{t('aiUsage.settings.thresholdsHelp')}</p>
      </div>

      {/* Model */}
      <div>
        <label htmlFor="ai-model" className={LABEL}>
          {t('aiUsage.settings.modelLabel')}
        </label>
        <select
          id="ai-model"
          value={model}
          onChange={(e) => {
            setModel(e.target.value);
            touch();
          }}
          className={FIELD}
        >
          {settings.allowedModels.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        {selectedModel && (
          <p className={HELP}>
            {t('aiUsage.settings.modelPrice', {
              input: selectedModel.inputPerMTok,
              output: selectedModel.outputPerMTok,
            })}
          </p>
        )}
        <p className={HELP}>{t('aiUsage.settings.modelHelp')}</p>
      </div>

      {(invalid || saveStatus === 'failed') && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {invalid || saveError}
        </div>
      )}
      {saveStatus === 'saved' && (
        <div className="flex items-center gap-2 rounded-lg bg-success/10 p-3 text-xs font-semibold text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {t('aiUsage.settings.saved')}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">
          {settings.updatedByName
            ? t('aiUsage.settings.lastUpdatedBy', { date: formatDateTime(settings.updatedAt), name: settings.updatedByName })
            : t('aiUsage.settings.lastUpdated', { date: formatDateTime(settings.updatedAt) })}
        </p>
        <button
          type="submit"
          disabled={saveStatus === 'saving'}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-60"
        >
          {saveStatus === 'saving' ? t('aiUsage.settings.saving') : t('aiUsage.settings.save')}
        </button>
      </div>
    </form>
  );
}
