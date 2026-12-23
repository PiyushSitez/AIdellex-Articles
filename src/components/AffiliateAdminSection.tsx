import React, { useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  UploadCloud,
  Loader2,
  ArrowUp,
  ArrowDown,
  ShoppingBag,
  X,
  Link2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AffiliateProduct } from '../types';
import { uploadSupabaseImage } from '../lib/supabaseBlog';
import { formatAffiliateDiscount } from './AffiliateProductBox';

interface AffiliateAdminSectionProps {
  enabled: boolean;
  onToggle: (next: boolean) => void;
  image: string;
  onImageChange: (url: string) => void;
  products: AffiliateProduct[];
  onProductsChange: (next: AffiliateProduct[]) => void;
  onNotify?: (message: string) => void;
}

/**
 * Center-crops an uploaded image file to an exact 1:1 square so affiliate
 * thumbnails always fit cleanly with zero stretching or awkward cropping.
 * Skips animated GIFs and falls back to the original file if canvas fails.
 */
async function cropImageToSquare(file: File): Promise<File> {
  const mime = (file.type || '').toLowerCase();
  if (mime === 'image/gif' || typeof document === 'undefined') {
    return file;
  }

  return new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        // Already exact 1:1 square and reasonably sized
        if (w === h && w <= 1000) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        const side = Math.min(w, h);
        const sx = Math.floor((w - side) / 2);
        const sy = Math.floor((h - side) / 2);
        const targetSide = Math.min(side, 1000);

        const canvas = document.createElement('canvas');
        canvas.width = targetSide;
        canvas.height = targetSide;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSide, targetSide);

        const outMime = mime === 'image/png' ? 'image/png' : 'image/webp';
        const outExt = outMime === 'image/png' ? 'png' : 'webp';
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'product';

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            const cropped = new File([blob], `${baseName}-1x1.${outExt}`, {
              type: outMime,
              lastModified: Date.now(),
            });
            resolve(cropped);
          },
          outMime,
          0.9
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export function AffiliateAdminSection({
  enabled,
  onToggle,
  image,
  onImageChange,
  products,
  onProductsChange,
  onNotify,
}: AffiliateAdminSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);
    setUploadProgress(5);

    try {
      const squareFile = await cropImageToSquare(file);
      // Upload without subfolder so it complies directly with existing Storage RLS policies
      const url = await uploadSupabaseImage(squareFile, 'article-images', {
        preset: 'avatar',
        optimize: false,
        onProgress: (pct) => setUploadProgress(pct),
      });
      onImageChange(url);
      onNotify?.('1:1 affiliate product image uploaded.');
    } catch (err: any) {
      const msg = err?.message || 'Could not upload product image.';
      setUploadError(msg);
      onNotify?.(msg);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddProduct = () => {
    const newId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `aff-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    onProductsChange([
      ...products,
      {
        id: newId,
        name: products.length === 0 ? 'Visit Store' : '',
        url: '',
        discount: '',
      },
    ]);
  };

  const handleUpdateProduct = (
    id: string,
    field: keyof Omit<AffiliateProduct, 'id'>,
    value: string
  ) => {
    onProductsChange(
      products.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveProduct = (id: string) => {
    onProductsChange(products.filter((item) => item.id !== id));
  };

  const handleMoveProduct = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= products.length) return;
    const copy = [...products];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onProductsChange(copy);
  };

  return (
    <div className="space-y-4 rounded-2xl bg-white dark:bg-[#0B0C10] border border-gray-200/80 dark:border-white/10 p-4">
      {/* Header row with ON/OFF toggle */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="block font-display font-semibold text-sm text-[#1F1F1F] dark:text-white">
            Affiliate
          </span>
          <p className="text-[11px] font-sans text-[#5F6368] dark:text-zinc-400">
            {enabled
              ? 'Affiliate box and disclosure are active on this article.'
              : 'Off — nothing affiliate-related will appear on this article.'}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Toggle affiliate section"
          onClick={() => onToggle(!enabled)}
          className="inline-flex items-center gap-2 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1967D2] rounded-full"
        >
          <span
            className={`text-[11px] font-sans font-semibold tabular-nums ${
              enabled
                ? 'text-[#1967D2] dark:text-[#8AB4F8]'
                : 'text-[#5F6368] dark:text-zinc-400'
            }`}
          >
            {enabled ? 'ON' : 'OFF'}
          </span>
          <span
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
              enabled ? 'bg-[#1967D2]' : 'bg-gray-300 dark:bg-white/20'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </span>
        </button>
      </div>

      {/* Expandable Affiliate Config */}
      <AnimatePresence initial={false}>
        {enabled && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4 pt-3 border-t border-gray-200/80 dark:border-white/10"
          >
            {/* 1:1 Product Image Uploader (Required when ON) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                  Product Image (1:1 Square) <span className="text-[#D93025]">*</span>
                </label>
                {image && (
                  <button
                    type="button"
                    onClick={() => onImageChange('')}
                    className="inline-flex items-center gap-1 text-[11px] font-sans text-[#5F6368] hover:text-[#D93025] dark:text-zinc-400 dark:hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {/* 1:1 preview / drop target */}
                <div
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(false);
                    handleImageFile(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => !isUploading && fileInputRef.current?.click()}
                  className={`relative w-24 h-24 aspect-square shrink-0 rounded-2xl border border-dashed overflow-hidden flex items-center justify-center cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-[#1967D2] bg-[#E8F0FE]/60 dark:bg-[#1967D2]/15'
                      : 'border-gray-300 dark:border-white/15 bg-[#F4F6F9] dark:bg-[#111217] hover:border-[#1967D2]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    onChange={(e) => handleImageFile(e.target.files?.[0])}
                    className="hidden"
                  />

                  {image ? (
                    <img
                      src={image}
                      alt="Product 1:1 preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-center px-2">
                      <ShoppingBag className="h-5 w-5 text-[#5F6368] dark:text-zinc-400" />
                      <span className="text-[10px] font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                        1:1 Photo
                      </span>
                    </div>
                  )}

                  {isUploading && (
                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-1 text-white">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span className="text-[10px] font-sans font-semibold tabular-nums">
                        {uploadProgress}%
                      </span>
                    </div>
                  )}
                </div>

                {/* Upload trigger + direct URL input */}
                <div className="flex-1 min-w-0 space-y-2">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E8F0FE] hover:bg-[#D2E3FC] dark:bg-[#1967D2]/20 dark:hover:bg-[#1967D2]/30 text-[#174EA6] dark:text-[#8AB4F8] text-xs font-sans font-medium transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isUploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="h-3.5 w-3.5" />
                    )}
                    <span>{image ? 'Replace 1:1 Image' : 'Upload 1:1 Image'}</span>
                  </button>

                  <input
                    type="text"
                    value={image}
                    onChange={(e) => onImageChange(e.target.value)}
                    placeholder="Or paste 1:1 product image URL"
                    className="w-full text-xs font-sans rounded-xl bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none px-3 py-2 text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-zinc-500"
                  />

                  <p className="text-[10.5px] font-sans text-[#5F6368] dark:text-zinc-400">
                    Uploaded images are automatically center-cropped to an exact 1:1 square.
                  </p>
                </div>
              </div>

              {uploadError && (
                <p className="text-[11px] font-sans text-[#D93025] dark:text-red-400">
                  {uploadError}
                </p>
              )}
            </div>

            {/* Product Store Buttons List */}
            <div className="space-y-2.5 pt-2 border-t border-gray-200/80 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                  Store Buttons {products.length > 0 ? `(${products.length})` : ''}
                </span>
                <span className="text-[10.5px] font-sans text-[#5F6368] dark:text-zinc-400">
                  Add Amazon, Flipkart, or any store link
                </span>
              </div>

              {products.length > 0 && (
                <div className="space-y-2.5">
                  {products.map((product, index) => {
                    const previewDiscount = formatAffiliateDiscount(product.discount);
                    return (
                      <div
                        key={product.id}
                        className="rounded-xl bg-[#F4F6F9] dark:bg-[#111217] p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-sans font-semibold text-[#5F6368] dark:text-zinc-400 tabular-nums">
                            Product #{index + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => handleMoveProduct(index, -1)}
                              aria-label="Move product up"
                              className="p-1 rounded-lg text-[#5F6368] hover:text-[#1F1F1F] hover:bg-black/5 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer disabled:cursor-default transition-colors"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={index === products.length - 1}
                              onClick={() => handleMoveProduct(index, 1)}
                              aria-label="Move product down"
                              className="p-1 rounded-lg text-[#5F6368] hover:text-[#1F1F1F] hover:bg-black/5 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer disabled:cursor-default transition-colors"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveProduct(product.id)}
                              aria-label="Remove product"
                              className="p-1 rounded-lg text-[#5F6368] hover:text-[#D93025] hover:bg-red-500/10 dark:text-zinc-400 dark:hover:text-red-400 cursor-pointer transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_130px] gap-2.5">
                          <div className="space-y-1">
                            <label className="text-[11px] font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                              Button Name
                            </label>
                            <input
                              type="text"
                              value={product.name}
                              onChange={(e) => handleUpdateProduct(product.id, 'name', e.target.value)}
                              placeholder="Visit Store (or Amazon, Flipkart)"
                              className="w-full text-xs font-sans rounded-xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none px-3 py-2 text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368]/70 dark:placeholder:text-zinc-500"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="flex items-center justify-between text-[11px] font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                              <span>Discount</span>
                              {previewDiscount && (
                                <span className="text-[10px] font-bold text-[#D93025] dark:text-red-400 tabular-nums">
                                  {previewDiscount}
                                </span>
                              )}
                            </label>
                            <input
                              type="text"
                              value={product.discount || ''}
                              onChange={(e) =>
                                handleUpdateProduct(product.id, 'discount', e.target.value)
                              }
                              placeholder="e.g. 5%"
                              className="w-full text-xs font-sans rounded-xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none px-3 py-2 text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368]/70 dark:placeholder:text-zinc-500 tabular-nums"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="inline-flex items-center gap-1 text-[11px] font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                            <Link2 className="h-3 w-3" />
                            <span>Store Link (URL)</span>
                          </label>
                          <input
                            type="url"
                            value={product.url}
                            onChange={(e) => handleUpdateProduct(product.id, 'url', e.target.value)}
                            placeholder="https://www.amazon.in/dp/..."
                            className="w-full text-xs font-sans rounded-xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none px-3 py-2 text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368]/70 dark:placeholder:text-zinc-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={handleAddProduct}
                className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[#1967D2]/50 hover:border-[#1967D2] bg-[#E8F0FE]/50 hover:bg-[#E8F0FE] dark:bg-[#1967D2]/10 dark:hover:bg-[#1967D2]/20 text-[#174EA6] dark:text-[#8AB4F8] text-xs font-sans font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add Product</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
