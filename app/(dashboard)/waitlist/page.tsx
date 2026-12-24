'use client';

import { useEffect, useMemo, useState } from 'react';
import { BellRing, ChevronDown, Loader2, Search, Trash2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchWaitlist,
  notifyWaitlistRequest,
  removeWaitlistRequest,
  type WaitlistRequest,
  type WaitlistStatus,
} from '@/store/waitlist/waitlistSlice';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Toast } from '@/components/dashboard/Toast';
import { useToast } from '@/components/dashboard/useToast';
import { useLocale } from '@/lib/i18n/LocaleContext';
import { formatKwanza } from '@/lib/format';

type TabValue = 'all' | WaitlistStatus;
const TABS: TabValue[] = ['all', 'waiting', 'notified', 'ordered', 'declined'];

const STATUS_BADGE: Record<WaitlistStatus, string> = {
  waiting: 'bg-warning/10 text-warning border-warning/30',
  notified: 'bg-info/10 text-info border-info/30',
  ordered: 'bg-success/10 text-success border-success/30',
  declined: 'bg-muted text-muted-foreground border-border',
};

/** All requests for one offer, shown as one expandable card. */
interface ProductGroup {
  productId: number;
  productName: string;
  reference: string | null;
  supplier: string | null;
  price: number;
  quantity: number;
  active: boolean;
  requests: WaitlistRequest[];
  waitingCount: number;
}

/**
 * Groups requests by offer, busiest first (most customers still waiting,
 * then most requests overall).
 */
function groupByProduct(requests: WaitlistRequest[]): ProductGroup[] {
  const groups = new Map<number, ProductGroup>();
  for (const r of requests) {
    let group = groups.get(r.product_id);
    if (!group) {
      group = {
        productId: r.product_id,
        productName: r.product_name,
        reference: r.reference,
        supplier: r.supplier,
        price: r.price,
        quantity: r.quantity,
        active: r.active,
        requests: [],
        waitingCount: 0,
      };
      groups.set(r.product_id, group);
    }
    group.requests.push(r);
    if (r.status === 'waiting') group.waitingCount += 1;
  }
  return [...groups.values()].sort(
    (a, b) => b.waitingCount - a.waitingCount || b.requests.length - a.requests.length,
  );
}

/**
 * Waitlist page: customers waiting for out-of-stock products, grouped by
 * product. Filter by status and search; per customer, "Notify now" sends the
 * restock message (only while the product is in stock) and "Remove" takes
 * them off the list. Customers are also told automatically when stock comes
 * back, by an inventory import or a stock edit.
 */
export default function WaitlistPage() {
  const dispatch = useAppDispatch();
  const { t } = useLocale();
  const { requests, counts, status } = useAppSelector((state) => state.waitlist);
  const [tab, setTab] = useState<TabValue>('all');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());
  const [removeTarget, setRemoveTarget] = useState<WaitlistRequest | null>(null);
  const { toast, showToast } = useToast();

  useEffect(() => {
    dispatch(fetchWaitlist());
  }, [dispatch]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = requests.filter((r) => {
      if (tab !== 'all' && r.status !== tab) return false;
      if (!q) return true;
      return [r.product_name, r.reference, r.supplier, r.customer_name, r.customer_phone].some((field) =>
        (field ?? '').toLowerCase().includes(q),
      );
    });
    return groupByProduct(filtered);
  }, [requests, tab, query]);

  const totalCount = counts.waiting + counts.notified + counts.ordered + counts.declined;

  const setBusy = (id: number, value: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });

  const toggleGroup = (productId: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });

  /** Sends the restock message to one customer, then refreshes the list. */
  const handleNotify = async (request: WaitlistRequest) => {
    setBusy(request.id, true);
    const result = await dispatch(notifyWaitlistRequest(request.id));
    if (notifyWaitlistRequest.fulfilled.match(result)) {
      showToast(t('waitlist.notifySuccess', { name: request.customer_name || request.customer_phone }), 'success');
      await dispatch(fetchWaitlist());
    } else {
      showToast((result.payload as string) || t('waitlist.notifyFailure'), 'error');
    }
    setBusy(request.id, false);
  };

  /** Removes the request chosen in the confirm dialog. */
  const handleRemove = async () => {
    const request = removeTarget;
    setRemoveTarget(null);
    if (!request) return;
    setBusy(request.id, true);
    const result = await dispatch(removeWaitlistRequest(request.id));
    showToast(
      removeWaitlistRequest.fulfilled.match(result) ? t('waitlist.removeSuccess') : t('waitlist.removeFailure'),
      removeWaitlistRequest.fulfilled.match(result) ? 'success' : 'error',
    );
    setBusy(request.id, false);
  };

  return (
    <div className="space-y-6">
      <Toast toast={toast} />

      <div>
        <h1 className="text-xl font-bold text-foreground">{t('waitlist.title')}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{t('waitlist.subtitle')}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((value) => {
            const count = value === 'all' ? totalCount : counts[value];
            return (
              <button
                key={value}
                onClick={() => setTab(value)}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                  tab === value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent'
                }`}
              >
                {t(`waitlist.tabs.${value}`)} <span className="opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('waitlist.search')}
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>
      </div>

      {status === 'loading' && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t('waitlist.loading')}
        </div>
      )}
      {status === 'failed' && requests.length === 0 && (
        <p className="py-16 text-center text-sm text-destructive">{t('waitlist.loadError')}</p>
      )}
      {status === 'succeeded' && groups.length === 0 && (
        <p className="py-16 text-center text-sm text-muted-foreground">
          {requests.length === 0 ? t('waitlist.empty') : t('waitlist.noMatches')}
        </p>
      )}

      <div className="space-y-3">
        {groups.map((group) => {
          const open = expanded.has(group.productId);
          const inStock = group.active && group.quantity > 0;
          return (
            <div key={group.productId} className="overflow-hidden rounded-xl border border-border bg-background">
              <button
                onClick={() => toggleGroup(group.productId)}
                className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-accent/50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{group.productName}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {[group.reference, group.supplier, formatKwanza(group.price)].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    !group.active
                      ? 'border-border bg-muted text-muted-foreground'
                      : inStock
                        ? 'border-success/30 bg-success/10 text-success'
                        : 'border-destructive/30 bg-destructive/10 text-destructive'
                  }`}
                >
                  {!group.active
                    ? t('waitlist.inactive')
                    : inStock
                      ? t('waitlist.inStock', { qty: group.quantity })
                      : t('waitlist.outOfStock')}
                </span>
                <span className="shrink-0 text-right text-xs text-muted-foreground">
                  {group.waitingCount > 0 && (
                    <span className="block font-semibold text-warning">
                      {t('waitlist.waiting', { count: group.waitingCount })}
                    </span>
                  )}
                  {t('waitlist.customers', { count: group.requests.length })}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
                />
              </button>

              {open && (
                <ul className="divide-y divide-border border-t border-border">
                  {group.requests.map((request) => {
                    const busy = busyIds.has(request.id);
                    return (
                      <li key={request.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {request.customer_name || request.customer_phone}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-2xs font-semibold ${STATUS_BADGE[request.status]}`}
                            >
                              {t(`waitlist.status.${request.status}`)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {[request.customer_phone, request.vehicle || t('waitlist.noVehicle')].join(' · ')}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {[
                              request.created_at && t('waitlist.joined', { date: request.created_at }),
                              request.notified_at && t('waitlist.notifiedAt', { date: request.notified_at }),
                              request.responded_at && t('waitlist.answeredAt', { date: request.responded_at }),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <button
                            onClick={() => handleNotify(request)}
                            disabled={!inStock || busy}
                            title={inStock ? undefined : t('waitlist.notifyDisabled')}
                            className="flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellRing className="h-3.5 w-3.5" />}
                            {t('waitlist.notifyNow')}
                          </button>
                          <button
                            onClick={() => setRemoveTarget(request)}
                            disabled={busy}
                            className="flex items-center gap-1.5 rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {t('waitlist.remove')}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {removeTarget && (
        <ConfirmDialog
          title={t('waitlist.removeTitle', { name: removeTarget.customer_name || removeTarget.customer_phone })}
          message={t('waitlist.removeMessage', { product: removeTarget.product_name })}
          confirmLabel={t('waitlist.removeConfirm')}
          destructive
          onConfirm={handleRemove}
          onCancel={() => setRemoveTarget(null)}
        />
      )}
    </div>
  );
}
