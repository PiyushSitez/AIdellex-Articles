import React, { useState, useEffect } from 'react';
import { UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react';
import { Logo } from './Logo';
import { getCachedLogoUrl, fetchCustomLogoUrl, uploadLogoToSupabase, saveCustomLogoUrl } from '../lib/supabaseLogo';

export default function BrandingSettings() {
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string | null>(getCachedLogoUrl());
  const [inputUrl, setInputUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchCustomLogoUrl().then((url) => {
      if (url) {
        setCurrentLogoUrl(url);
        setInputUrl(url);
      }
    });

    const handleUpdate = (e: any) => {
      if (e.detail !== undefined) {
        setCurrentLogoUrl(e.detail);
        setInputUrl(e.detail || '');
      }
    };
    window.addEventListener('aidellex_logo_updated', handleUpdate);
    return () => window.removeEventListener('aidellex_logo_updated', handleUpdate);
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setStatusMsg(null);
    try {
      const publicUrl = await uploadLogoToSupabase(file);
      setCurrentLogoUrl(publicUrl);
      setInputUrl(publicUrl);
      setStatusMsg({
        type: 'success',
        text: 'Logo updated.'
      });
    } catch (err: any) {
      console.error(err);
      setStatusMsg({
        type: 'error',
        text: err.message || 'Upload failed.'
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveUrl = async () => {
    setIsSaving(true);
    setStatusMsg(null);
    try {
      const trimmed = inputUrl.trim();
      const success = await saveCustomLogoUrl(trimmed);
      if (success) {
        setCurrentLogoUrl(trimmed || null);
        setStatusMsg({
          type: 'success',
          text: trimmed ? 'Logo URL saved.' : 'Reset to default logo.'
        });
      } else {
        setStatusMsg({
          type: 'error',
          text: 'Could not save logo URL.'
        });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    setInputUrl('');
    setIsSaving(true);
    try {
      await saveCustomLogoUrl('');
      setCurrentLogoUrl(null);
      setStatusMsg({ type: 'success', text: 'Reset to default logo.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
        Branding
      </h2>

      {statusMsg && (
        <div
          className={`px-4 py-3 rounded-2xl border text-sm font-sans flex items-center gap-2.5 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-300'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Previews */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-6 flex flex-col items-center justify-center gap-4">
          <span className="text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
            Navbar
          </span>
          <div className="px-5 py-3 bg-white dark:bg-[#0B0C10] rounded-2xl border border-gray-200/80 dark:border-white/10 flex items-center gap-3">
            <Logo size="md" hasRing={true} />
            <span className="font-display font-bold text-lg text-[#1F1F1F] dark:text-white">
              Aidellex
            </span>
          </div>
        </div>

        <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-6 flex flex-col items-center justify-center gap-4">
          <span className="text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
            Mobile &amp; Footer
          </span>
          <div className="px-5 py-3 bg-white dark:bg-[#0B0C10] rounded-2xl border border-gray-200/80 dark:border-white/10 flex items-center gap-3">
            <Logo size="md" hasRing={false} />
            <span className="font-display font-bold text-lg text-[#1F1F1F] dark:text-white">
              Aidellex
            </span>
          </div>
        </div>
      </div>

      {/* Upload & URL */}
      <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200/80 dark:border-white/10">
          <h3 className="font-display font-semibold text-base text-[#1F1F1F] dark:text-white">
            Upload Logo
          </h3>
          <label
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white font-sans font-medium text-sm transition-colors cursor-pointer ${
              isUploading ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            <UploadCloud className="h-4 w-4" />
            <span>{isUploading ? 'Uploading...' : 'Choose Image'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/svg+xml,image/webp"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        <div className="space-y-3">
          <label className="block font-display font-semibold text-base text-[#1F1F1F] dark:text-white">
            Logo URL
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="url"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder={currentLogoUrl || 'https://...'}
              className="flex-1 bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] rounded-xl px-4 py-2.5 text-sm font-sans text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-zinc-500 focus:outline-none transition-colors"
            />
            <button
              type="button"
              onClick={handleSaveUrl}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white font-sans font-medium text-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-full bg-white dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 text-[#1F1F1F] dark:text-zinc-200 font-sans font-medium text-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
