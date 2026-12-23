'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { ChevronLeft, ChevronRight, ImageIcon, Upload, X } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/api';
import { useLocale } from '@/lib/i18n/LocaleContext';
import type { CatalogImage } from '@/store/inventory/inventorySlice';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

const iconButton =
  'rounded-md bg-background/90 p-0.5 text-foreground shadow transition-colors hover:bg-accent disabled:opacity-30';

/**
 * All images of a product or service. The first image is the main photo
 * (shown in lists and on WhatsApp). Read-only it shows thumbnails; editable
 * it adds reorder (←/→), remove (✕) and an "Add images" picker. New files are
 * kept as `pendingFiles` and uploaded by the caller on save; names listed in
 * the import sheet whose file isn't uploaded yet show a "not uploaded" badge.
 */
export function CatalogImageGallery({
  images,
  alt,
  editable = false,
  onChange,
  pendingFiles = [],
  onPendingChange,
}: {
  images: CatalogImage[];
  alt: string;
  editable?: boolean;
  onChange?: (images: CatalogImage[]) => void;
  pendingFiles?: File[];
  onPendingChange?: (files: File[]) => void;
}) {
  const { t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState('');

  const pendingPreviews = useMemo(() => pendingFiles.map((f) => URL.createObjectURL(f)), [pendingFiles]);
  useEffect(() => () => pendingPreviews.forEach((u) => URL.revokeObjectURL(u)), [pendingPreviews]);

  /** Moves image `index` one place left (-1) or right (+1). */
  const move = (index: number, step: -1 | 1) => {
    const target = index + step;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange?.(next);
  };

  const handleFiles = (e: ChangeEvent<HTMLInputElement>) => {
    setLocalError('');
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const valid = files.filter((f) => ALLOWED_TYPES.has(f.type) && f.size <= MAX_SIZE_BYTES);
    if (valid.length < files.length) {
      setLocalError(t('inventory.common.imageSomeRejected'));
    }
    if (valid.length) onPendingChange?.([...pendingFiles, ...valid]);
  };

  const empty = !images.length && !pendingFiles.length;

  return (
    <div className="space-y-2">
      <label className="mb-1 block text-xs font-semibold text-muted-foreground">
        {t('inventory.common.imagesLabel', { count: images.length + pendingFiles.length })}
      </label>

      {empty ? (
        <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 text-muted-foreground">
          <ImageIcon className="h-6 w-6" />
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {images.map((img, i) => {
            const src = resolveMediaUrl(img.url);
            return (
              <div key={img.name} className="relative w-20" title={img.name}>
                {src ? (
                  <a href={src} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`${alt} ${i + 1}`}
                      className={`h-20 w-20 rounded-lg border object-cover ${i === 0 ? 'border-primary ring-2 ring-primary/40' : 'border-border'}`}
                    />
                  </a>
                ) : (
                  <div className="flex h-20 w-20 flex-col items-center justify-center rounded-lg border border-dashed border-warning bg-warning/10 p-1 text-center">
                    <ImageIcon className="h-4 w-4 text-warning" />
                    <span className="mt-0.5 text-[9px] font-semibold leading-tight text-warning">
                      {t('inventory.common.imageNotUploaded')}
                    </span>
                  </div>
                )}
                <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                  {i === 0 ? `★ ${img.name}` : img.name}
                </p>
                {editable && (
                  <div className="absolute inset-x-0 top-0 flex justify-between p-0.5">
                    <div className="flex gap-0.5">
                      <button
                        type="button"
                        className={iconButton}
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                        aria-label={t('inventory.common.moveImageLeft')}
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        className={iconButton}
                        disabled={i === images.length - 1}
                        onClick={() => move(i, 1)}
                        aria-label={t('inventory.common.moveImageRight')}
                      >
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      className={`${iconButton} text-destructive`}
                      onClick={() => onChange?.(images.filter((_, j) => j !== i))}
                      aria-label={t('inventory.common.removeImage')}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {pendingFiles.map((file, i) => (
            <div key={`${file.name}-${i}`} className="relative w-20" title={file.name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pendingPreviews[i]}
                alt={file.name}
                className="h-20 w-20 rounded-lg border border-dashed border-primary object-cover opacity-80"
              />
              <p className="mt-0.5 truncate text-[10px] text-primary">{t('inventory.common.imageNew')}</p>
              {editable && (
                <button
                  type="button"
                  className={`${iconButton} absolute right-0.5 top-0.5 text-destructive`}
                  onClick={() => onPendingChange?.(pendingFiles.filter((_, j) => j !== i))}
                  aria-label={t('inventory.common.removeImage')}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {editable && (
        <>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
          >
            <Upload className="h-3.5 w-3.5" />
            {t('inventory.common.addImages')}
          </button>
          <p className="text-2xs text-muted-foreground">{t('inventory.common.imagesEditHint')}</p>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFiles}
            className="hidden"
          />
        </>
      )}

      {localError && <p className="text-2xs font-normal text-destructive">{localError}</p>}
    </div>
  );
}
