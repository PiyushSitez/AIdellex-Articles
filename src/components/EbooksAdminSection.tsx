import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  X,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  Loader2,
  Trash2,
  BookOpen,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Ebook } from '../types';
import {
  getSupabaseEbooks,
  uploadEbookCover,
  uploadEbookFrontCover,
  uploadEbookPdf,
  createSupabaseEbook,
  deleteSupabaseEbook,
  cropEbookCoverToSquare,
  formatFileSize,
} from '../lib/supabaseEbooks';
import { EbookBookReader } from './EbookBookReader';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface EbooksAdminSectionProps {
  onNotify?: (message: string) => void;
  onCountChange?: (count: number) => void;
}

async function detectPdfPageCount(file: File): Promise<number | null> {
  try {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: buffer });
    const doc = await loadingTask.promise;
    const count = doc.numPages;
    await loadingTask.destroy().catch(() => {});
    return count;
  } catch {
    return null;
  }
}

export function EbooksAdminSection({ onNotify, onCountChange }: EbooksAdminSectionProps) {
  const [ebooks, setEbooks] = useState<Ebook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [missingTable, setMissingTable] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddPanel, setShowAddPanel] = useState(false);

  // Add Ebook form state
  const [title, setTitle] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string>('');
  const [frontCoverFile, setFrontCoverFile] = useState<File | null>(null);
  const [frontCoverPreviewUrl, setFrontCoverPreviewUrl] = useState<string>('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfPageCount, setPdfPageCount] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Reader & Delete state
  const [previewEbook, setPreviewEbook] = useState<Ebook | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const frontCoverInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const loadEbooks = async () => {
    setIsLoading(true);
    const { ebooks: list, missingTable: tableMissing } = await getSupabaseEbooks();
    setEbooks(list);
    setMissingTable(Boolean(tableMissing));
    onCountChange?.(list.length);
    setIsLoading(false);
  };

  useEffect(() => {
    void loadEbooks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup object URL previews
  useEffect(() => {
    return () => {
      if (coverPreviewUrl && coverPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
      if (frontCoverPreviewUrl && frontCoverPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(frontCoverPreviewUrl);
      }
    };
  }, [coverPreviewUrl, frontCoverPreviewUrl]);

  const filteredEbooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ebooks;
    return ebooks.filter((b) => b.title.toLowerCase().includes(q));
  }, [ebooks, searchQuery]);

  const resetForm = () => {
    setTitle('');
    setCoverFile(null);
    if (coverPreviewUrl && coverPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(coverPreviewUrl);
    }
    setCoverPreviewUrl('');
    setFrontCoverFile(null);
    if (frontCoverPreviewUrl && frontCoverPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(frontCoverPreviewUrl);
    }
    setFrontCoverPreviewUrl('');
    setPdfFile(null);
    setPdfPageCount(null);
    setFormError(null);
    setUploadStatus('');
    if (coverInputRef.current) coverInputRef.current.value = '';
    if (frontCoverInputRef.current) frontCoverInputRef.current.value = '';
    if (pdfInputRef.current) pdfInputRef.current.value = '';
  };

  const handleCoverSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    const squared = await cropEbookCoverToSquare(file);
    if (coverPreviewUrl && coverPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(coverPreviewUrl);
    }
    setCoverFile(squared);
    setCoverPreviewUrl(URL.createObjectURL(squared));
  };

  const handleFrontCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    if (frontCoverPreviewUrl && frontCoverPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(frontCoverPreviewUrl);
    }
    setFrontCoverFile(file);
    setFrontCoverPreviewUrl(URL.createObjectURL(file));
  };

  const handlePdfSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (ext !== 'pdf' && file.type !== 'application/pdf') {
      setFormError('Please select a valid PDF (.pdf) file.');
      return;
    }
    setPdfFile(file);
    const pages = await detectPdfPageCount(file);
    setPdfPageCount(pages);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploading) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Please enter an ebook title.');
      return;
    }
    if (!coverFile) {
      setFormError('Please upload a 1:1 cover image.');
      return;
    }
    if (!pdfFile) {
      setFormError('Please select a PDF file.');
      return;
    }

    setFormError(null);
    setIsUploading(true);
    try {
      setUploadStatus('Uploading cover...');
      const coverUrl = await uploadEbookCover(coverFile);

      let frontCoverUrl: string | null = null;
      if (frontCoverFile) {
        setUploadStatus('Uploading front cover...');
        frontCoverUrl = await uploadEbookFrontCover(frontCoverFile);
      }

      setUploadStatus('Uploading PDF...');
      const pdfUrl = await uploadEbookPdf(pdfFile);

      setUploadStatus('Saving ebook...');
      const created = await createSupabaseEbook({
        title: cleanTitle,
        cover_url: coverUrl,
        front_cover_url: frontCoverUrl,
        pdf_url: pdfUrl,
        file_size: pdfFile.size,
        page_count: pdfPageCount,
      });

      const nextList = [created, ...ebooks];
      setEbooks(nextList);
      setMissingTable(false);
      onCountChange?.(nextList.length);
      onNotify?.('Ebook uploaded successfully.');
      resetForm();
      setShowAddPanel(false);
    } catch (err: any) {
      setFormError(err?.message || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  const handleDelete = async (ebook: Ebook) => {
    setDeletingId(ebook.id);
    try {
      await deleteSupabaseEbook(ebook);
      const nextList = ebooks.filter((item) => item.id !== ebook.id);
      setEbooks(nextList);
      onCountChange?.(nextList.length);
      setConfirmDeleteId(null);
      onNotify?.('Ebook deleted.');
    } catch (err: any) {
      onNotify?.(err?.message || 'Could not delete ebook.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Top Bar: Search Ebooks + Add Ebook */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F6368] dark:text-zinc-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search ebooks by title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] rounded-full py-3 pl-11 pr-10 text-sm font-sans text-[#1F1F1F] dark:text-white placeholder-[#5F6368] dark:placeholder-zinc-500 outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear ebook search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-400 dark:hover:text-white rounded-full transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (showAddPanel) {
              resetForm();
              setShowAddPanel(false);
            } else {
              setShowAddPanel(true);
            }
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#1A73E8] hover:bg-[#1666CC] dark:bg-[#2B7EF2] dark:hover:bg-[#1E6FE0] text-white text-sm font-sans font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          {showAddPanel ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showAddPanel ? 'Close Panel' : 'Add Ebook'}</span>
        </button>
      </div>

      {/* Missing Supabase Table Notice */}
      {missingTable && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-400/20 px-4 py-3 text-xs sm:text-sm font-sans text-amber-800 dark:text-amber-200">
          The <code className="font-mono">ebooks</code> table has not been set up in Supabase yet. Run the provided SQL migration in Supabase SQL Editor first.
        </div>
      )}

      {/* Add Ebook Upload Panel */}
      <AnimatePresence initial={false}>
        {showAddPanel && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleUploadSubmit}
            className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-5 sm:p-7 space-y-6"
          >
            <div className="flex items-center justify-between border-b border-gray-200/80 dark:border-white/10 pb-4">
              <h2 className="font-display font-bold text-lg text-[#1F1F1F] dark:text-white">
                Add New Ebook
              </h2>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowAddPanel(false);
                }}
                className="p-1.5 rounded-full text-[#5F6368] hover:text-[#1F1F1F] hover:bg-black/5 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close add ebook panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[200px_165px_1fr] gap-5 sm:gap-6">
              {/* 1:1 Card Cover Image Upload */}
              <div className="space-y-2">
                <label className="block text-xs font-sans font-semibold text-[#5F6368] dark:text-zinc-400">
                  Card Image (1:1)
                </label>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  onChange={handleCoverSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="group relative w-full aspect-square rounded-2xl overflow-hidden bg-white dark:bg-[#181A22] border-2 border-dashed border-gray-300 dark:border-white/15 hover:border-[#1A73E8] dark:hover:border-[#8AB4F8] flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
                >
                  {coverPreviewUrl ? (
                    <>
                      <img
                        src={coverPreviewUrl}
                        alt="Ebook card image preview"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium">
                        Change 1:1 Image
                      </span>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="h-7 w-7 text-[#5F6368] dark:text-zinc-500" />
                      <span className="text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400 px-3">
                        Upload 1:1 Image
                      </span>
                    </>
                  )}
                </button>
              </div>

              {/* Optional Book Front Cover Page (Closed Book View) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-sans font-semibold text-[#5F6368] dark:text-zinc-400">
                    Front Cover (Optional)
                  </label>
                  {frontCoverPreviewUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setFrontCoverFile(null);
                        if (frontCoverPreviewUrl.startsWith('blob:')) {
                          URL.revokeObjectURL(frontCoverPreviewUrl);
                        }
                        setFrontCoverPreviewUrl('');
                        if (frontCoverInputRef.current) frontCoverInputRef.current.value = '';
                      }}
                      className="text-[11px] font-sans text-red-500 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  ref={frontCoverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  onChange={handleFrontCoverSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => frontCoverInputRef.current?.click()}
                  className="group relative w-full aspect-[3/4] max-h-[210px] rounded-2xl overflow-hidden bg-white dark:bg-[#181A22] border-2 border-dashed border-gray-300 dark:border-white/15 hover:border-[#1A73E8] dark:hover:border-[#8AB4F8] flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer"
                >
                  {frontCoverPreviewUrl ? (
                    <>
                      <img
                        src={frontCoverPreviewUrl}
                        alt="Book front cover preview"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium">
                        Change Cover
                      </span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-6 w-6 text-[#5F6368] dark:text-zinc-500" />
                      <span className="text-[11px] font-sans font-medium text-[#5F6368] dark:text-zinc-400 px-3 leading-snug">
                        Book Front Cover
                      </span>
                    </>
                  )}
                </button>
                <p className="text-[11px] font-sans text-[#5F6368] dark:text-zinc-500 leading-snug">
                  Uses PDF Page 1 if left empty.
                </p>
              </div>

              {/* Title + PDF File Upload */}
              <div className="flex flex-col justify-between gap-5">
                <div className="space-y-5">
                  <div className="space-y-2">
                    <label
                      htmlFor="ebook-title-input"
                      className="block text-xs font-sans font-semibold text-[#5F6368] dark:text-zinc-400"
                    >
                      Ebook Title
                    </label>
                    <input
                      id="ebook-title-input"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Enter short ebook title"
                      maxLength={120}
                      className="w-full bg-white dark:bg-[#181A22] border border-gray-200 dark:border-white/10 focus:border-[#1A73E8] dark:focus:border-[#8AB4F8] rounded-xl px-4 py-3 text-sm font-sans text-[#1F1F1F] dark:text-white placeholder-[#5F6368]/70 dark:placeholder-zinc-500 outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-sans font-semibold text-[#5F6368] dark:text-zinc-400">
                      PDF File
                    </label>
                    <input
                      ref={pdfInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handlePdfSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => pdfInputRef.current?.click()}
                      className="w-full rounded-xl bg-white dark:bg-[#181A22] border-2 border-dashed border-gray-300 dark:border-white/15 hover:border-[#1A73E8] dark:hover:border-[#8AB4F8] px-4 py-5 flex items-center gap-3.5 text-left transition-colors cursor-pointer"
                    >
                      <div className="h-10 w-10 rounded-xl bg-[#E8F0FE] dark:bg-[#1A73E8]/20 text-[#1A73E8] dark:text-[#8AB4F8] flex items-center justify-center shrink-0">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        {pdfFile ? (
                          <>
                            <p className="text-sm font-sans font-medium text-[#1F1F1F] dark:text-white truncate">
                              {pdfFile.name}
                            </p>
                            <p className="text-xs font-sans text-[#5F6368] dark:text-zinc-400 mt-0.5">
                              {formatFileSize(pdfFile.size)}
                              {pdfPageCount ? ` · ${pdfPageCount} pages` : ''}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                              Select PDF file
                            </p>
                            <p className="text-xs font-sans text-[#5F6368] dark:text-zinc-500 mt-0.5">
                              PDF up to 50 MB
                            </p>
                          </>
                        )}
                      </div>
                      <UploadCloud className="h-5 w-5 text-[#5F6368] dark:text-zinc-400 shrink-0" />
                    </button>
                  </div>
                </div>

                {formError && (
                  <p className="text-xs sm:text-sm font-sans text-red-600 dark:text-red-400">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => {
                      resetForm();
                      setShowAddPanel(false);
                    }}
                    className="px-5 py-2.5 rounded-full text-sm font-sans font-medium text-[#5F6368] hover:text-[#1F1F1F] hover:bg-black/5 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploading}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#1A73E8] hover:bg-[#1666CC] dark:bg-[#2B7EF2] dark:hover:bg-[#1E6FE0] text-white text-sm font-sans font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{uploadStatus || 'Uploading...'}</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="h-4 w-4" />
                        <span>Upload</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Ebooks List */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-3 animate-pulse">
              <div className="w-full aspect-square rounded-2xl bg-[#F4F6F9] dark:bg-zinc-900" />
              <div className="h-4 w-2/3 rounded bg-[#F4F6F9] dark:bg-zinc-900" />
            </div>
          ))}
        </div>
      ) : filteredEbooks.length === 0 ? (
        <div className="py-20 text-center space-y-2.5">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#F4F6F9] dark:bg-white/[0.06] flex items-center justify-center text-[#5F6368] dark:text-zinc-400">
            <BookOpen className="h-6 w-6" />
          </div>
          <p className="font-display font-semibold text-xl text-[#1F1F1F] dark:text-white">
            {searchQuery.trim() ? 'No matching ebooks' : 'NoBooks'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {filteredEbooks.map((ebook) => (
            <div
              key={ebook.id}
              className="flex flex-col h-full rounded-[20px] bg-[#F4F6F9] dark:bg-[#111217] p-3.5"
            >
              <div className="w-full aspect-square rounded-2xl overflow-hidden bg-gray-200 dark:bg-zinc-900">
                <img
                  src={ebook.cover_url}
                  alt={ebook.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="mt-3.5 space-y-1">
                <h3 className="font-display font-semibold text-base text-[#1F1F1F] dark:text-white line-clamp-2">
                  {ebook.title}
                </h3>
                {(ebook.page_count || ebook.file_size) && (
                  <p className="text-xs font-sans text-[#5F6368] dark:text-zinc-400">
                    {[
                      ebook.page_count ? `${ebook.page_count} pages` : '',
                      formatFileSize(ebook.file_size),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>

              <div className="mt-auto pt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewEbook(ebook)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1A73E8] hover:bg-[#1666CC] dark:bg-[#2B7EF2] dark:hover:bg-[#1E6FE0] px-4 py-2 text-xs sm:text-sm font-sans font-medium text-white transition-colors cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Read</span>
                </button>

                {confirmDeleteId === ebook.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deletingId === ebook.id}
                      onClick={() => handleDelete(ebook)}
                      className="px-3 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-sans font-medium transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {deletingId === ebook.id ? '...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-2 rounded-full bg-black/5 dark:bg-white/10 text-[#1F1F1F] dark:text-zinc-200 text-xs font-sans font-medium cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(ebook.id)}
                    aria-label={`Delete ${ebook.title}`}
                    className="h-9 w-9 rounded-full flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {previewEbook && (
        <EbookBookReader
          ebook={previewEbook}
          onClose={() => setPreviewEbook(null)}
        />
      )}
    </div>
  );
}
