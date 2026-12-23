'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { CheckCircle2, ImageIcon, Loader2, Upload, X, AlertTriangle } from 'lucide-react';
import type { BulkImageUploadResult } from '@/store/inventory/inventoryService';
import { useLocale } from '@/lib/i18n/LocaleContext';

/**
 * Reusable modal for bulk-uploading product or service images from the
 * administrator's computer into the image library. Each file keeps its own
 * name; the import sheet's images column links names to products/services.
 */
export function BulkImageUploadModal({
  mode,
  onUpload,
  onCompleted,
  onClose,
}: {
  mode: 'products' | 'services';
  onUpload: (files: File[]) => Promise<{ data: { data: BulkImageUploadResult } }>;
  onCompleted: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<BulkImageUploadResult | null>(null);

  const handleSelect = (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    setResult(null);
    const selected = Array.from(e.target.files ?? []);
    setFiles(selected);
  };

  const handleSubmit = async () => {
    if (!files.length) return;
    setUploading(true);
    setError('');
    try {
      const res = await onUpload(files);
      setResult(res.data.data);
      if (res.data.data.matchedCount > 0) {
        onCompleted();
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        t('inventory.common.imageUploadFailed');
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-xl border border-border bg-background shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h3 className="text-base font-bold text-foreground">{t('inventory.common.bulkImagesTitle')}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('inventory.common.close')}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <p className="text-xs text-muted-foreground">
            {mode === 'products'
              ? t('inventory.common.bulkImagesHintProducts')
              : t('inventory.common.bulkImagesHintServices')}
          </p>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/20 px-4 py-6 text-center transition-colors hover:bg-accent/40"
          >
            <ImageIcon className="h-7 w-7 text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">{t('inventory.common.bulkImagesSelect')}</span>
            {files.length > 0 && (
              <span className="text-xs font-medium text-primary">
                {t('inventory.common.bulkImagesSelectedCount', { count: files.length })}
              </span>
            )}
          </button>

          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleSelect}
            className="hidden"
          />

          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3 text-xs">
              <div className="flex items-center gap-4 font-semibold">
                <span className="inline-flex items-center gap-1 text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  {t('inventory.common.bulkImagesMatched', { count: result.matchedCount })}
                </span>
                {result.unmatchedCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-warning">
                    <AlertTriangle className="h-4 w-4" />
                    {t('inventory.common.bulkImagesUnmatched', { count: result.unmatchedCount })}
                  </span>
                )}
              </div>

              {!!result.unusedCount && (
                <p className="text-2xs text-muted-foreground">
                  {t('inventory.common.bulkImagesUnused', { count: result.unusedCount })}
                </p>
              )}

              {result.matched.length > 0 && (
                <ul className="max-h-32 space-y-1 overflow-y-auto text-2xs text-muted-foreground">
                  {result.matched.map((m, idx) => (
                    <li key={`${m.filename}-${idx}`} className="font-mono">
                      {m.reference}
                    </li>
                  ))}
                </ul>
              )}

              {result.unmatched.length > 0 && (
                <ul className="max-h-32 space-y-1 overflow-y-auto pt-1 text-2xs text-muted-foreground">
                  {result.unmatched.map((u, idx) => (
                    <li key={`${u.filename}-${idx}`} className="font-mono">
                      {u.filename} ({u.reason})
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent"
          >
            {t('inventory.common.close')}
          </button>
          <button
            type="button"
            disabled={!files.length || uploading}
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            {t('inventory.common.bulkImagesUploadAction')}
          </button>
        </div>
      </div>
    </div>
  );
}
