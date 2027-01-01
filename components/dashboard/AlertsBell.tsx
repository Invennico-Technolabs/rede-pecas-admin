'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchAlerts, markAlertRead, markAllAlertsRead, type AdminAlert } from '@/store/alerts/alertsSlice';
import { useLocale } from '@/lib/i18n/LocaleContext';
import { ALERTS_POLL_INTERVAL_MS } from '@/lib/constants';

const KNOWN_TYPES = new Set([
  'payment_proof',
  'in_person_payment',
  'order_status_request',
  'supplier_inquiry',
  'ai_budget_alert',
]);

/**
 * Header bell for the admin notification feed (`admin_alerts`): polls the
 * API, shows the unread count as a badge, and opens a dropdown listing the
 * newest alerts. Clicking an alert marks it read and, when it belongs to an
 * order, opens that order on the Orders page (`/orders?order=<number>`).
 */
export function AlertsBell() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { t, locale } = useLocale();
  const { alerts, unreadCount, status } = useAppSelector((state) => state.alerts);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dispatch(fetchAlerts());
    const interval = setInterval(() => dispatch(fetchAlerts()), ALERTS_POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [dispatch]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  /** Marks the alert read and jumps to its order when it has one. */
  const handleAlertClick = (alert: AdminAlert) => {
    if (!alert.read_at) dispatch(markAlertRead(alert.id));
    if (alert.order_number) {
      setOpen(false);
      router.push(`/orders?order=${encodeURIComponent(alert.order_number)}`);
    }
  };

  const typeLabel = (type: string) => t(`alerts.types.${KNOWN_TYPES.has(type) ? type : 'other'}`);
  const badge = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={t('alerts.open')}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-white">
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-2 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-border bg-background shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <span className="text-sm font-semibold text-foreground">{t('alerts.title')}</span>
            {unreadCount > 0 && (
              <button
                onClick={() => dispatch(markAllAlertsRead())}
                className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {t('alerts.markAllRead')}
              </button>
            )}
          </div>

          <div className="max-h-[28rem] overflow-y-auto">
            {status === 'failed' && alerts.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-destructive">{t('alerts.loadError')}</p>
            )}
            {status !== 'failed' && alerts.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t('alerts.empty')}</p>
            )}
            {alerts.map((alert) => {
              const unread = !alert.read_at;
              return (
                <button
                  key={alert.id}
                  onClick={() => handleAlertClick(alert)}
                  className={`flex w-full gap-3 border-b border-border px-4 py-3 text-left last:border-b-0 hover:bg-accent ${
                    unread ? 'bg-primary/5' : ''
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${unread ? 'bg-primary' : 'bg-transparent'}`}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`text-sm ${unread ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
                        {typeLabel(alert.type)}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">{alert.created_at}</span>
                    </span>
                    <span className="mt-0.5 block break-words text-xs text-muted-foreground">{(locale === 'pt' && alert.message_pt) || alert.message}</span>
                    {alert.order_number && (
                      <span className="mt-1 block text-xs font-semibold text-primary">
                        {t('alerts.viewOrder', { number: alert.order_number })}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
