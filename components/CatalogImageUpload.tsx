'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { ImageIcon, Trash2, Upload } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/api';
import { useLocale } from '@/lib/i18n/LocaleContext';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

/**
 * Direct computer file-picker with live preview, format/size validation,
 * and replace/remove controls for product and service images.
 */
export function CatalogImageUpload({
  currentUrl,
  pendingFile,
  onSelectFile,
  onClear,
  alt,
}: {
  currentUrl: string | null | undefined;
  pendingFile: File | null;
  onSelectFile: (file: File | null) => void;
  onClear: () => void;
  alt: string;
}) {
  const { t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState('');

  const previewUrl = useMemo(() => (pendingFile ? URL.createObjectURL(pendingFile) : null), [pendingFile]);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const displaySrc = previewUrl || resolveMediaUrl(currentUrl);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setLocalError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      setLocalError(t('inventory.common.imageInvalidType'));
      e.target.value = '';
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setLocalError(t('inventory.common.imageTooLarge'));
      e.target.value = '';
      return;
    }

    onSelectFile(file);
  };

  const handleRemove = () => {
    setLocalError('');
    if (inputRef.current) inputRef.current.value = '';
    onClear();
  };

  return (
    <div className="space-y-2">
      <label className="mb-1 block text-xs font-semibold text-muted-foreground">
        {t('inventory.common.imageLabel')}
      </label>

      <div className="flex items-center gap-3 rounded-lg border border-input p-3">
        {displaySrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={displaySrc}
            alt={alt}
            className="h-16 w-16 shrink-0 rounded-lg border border-border object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 text-muted-foreground">
            <ImageIcon className="h-6 w-6" />
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <Upload className="h-3.5 w-3.5" />
              {displaySrc ? t('inventory.common.replaceImage') : t('inventory.common.uploadImage')}
            </button>

            {displaySrc && (
              <button
                type="button"
                onClick={handleRemove}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('inventory.common.removeImage')}
              </button>
            )}
          </div>

          <p className="text-2xs text-muted-foreground">
            {pendingFile ? pendingFile.name : t('inventory.common.imageUploadHint')}
          </p>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {localError && <p className="text-2xs font-normal text-destructive">{localError}</p>}
    </div>
  );
}
