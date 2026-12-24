'use client';

import { ImageOff } from 'lucide-react';
import { useLocale } from '@/lib/i18n/LocaleContext';

/**
 * After an import, lists the image names the sheet's `images` column gave
 * that have no uploaded file yet. The rows were imported anyway; each photo
 * appears as soon as a file with that name is bulk-uploaded.
 */
export function MissingImagesNotice({ missing }: { missing?: { record: string; name: string }[] }) {
  const { t } = useLocale();
  if (!missing?.length) return null;

  return (
    <div className="rounded-lg border border-warning/30 bg-warning/10 p-4">
      <div className="flex items-center gap-2">
        <ImageOff className="h-4 w-4 shrink-0 text-warning" />
        <p className="text-sm font-bold text-warning">
          {t('inventory.common.missingImagesTitle', { count: missing.length })}
        </p>
      </div>
      <p className="mt-1 text-xs text-warning">{t('inventory.common.missingImagesHint')}</p>
      <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto font-mono text-2xs text-warning">
        {missing.map((m, i) => (
          <li key={`${m.record}-${m.name}-${i}`}>
            {m.name} → {m.record}
          </li>
        ))}
      </ul>
    </div>
  );
}
