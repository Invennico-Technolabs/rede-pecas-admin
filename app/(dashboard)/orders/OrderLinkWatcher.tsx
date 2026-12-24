'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/**
 * Opens an order passed in the URL (`/orders?order=<number>`, used by the
 * header notifications bell), then removes the parameter so the same link
 * works again later. Lives in its own component because useSearchParams
 * must sit inside a <Suspense> boundary.
 */
export function OrderLinkWatcher({ onOpenOrder }: { onOpenOrder: (number: string) => void }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const orderNumber = searchParams.get('order');

  useEffect(() => {
    if (!orderNumber) return;
    onOpenOrder(orderNumber);
    router.replace(pathname, { scroll: false });
  }, [orderNumber, onOpenOrder, router, pathname]);

  return null;
}
