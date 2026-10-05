import React, { useState, useEffect } from 'react';
import { UploadCloud, CheckCircle2, RefreshCcw, Sparkles, Image as ImageIcon, Copy, Check, ExternalLink } from 'lucide-react';
import { Logo } from './Logo';
import { getCachedLogoUrl, fetchCustomLogoUrl, uploadLogoToSupabase, saveCustomLogoUrl } from '../lib/supabaseLogo';

export default function BrandingSettings() {
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string | null>(getCachedLogoUrl());
  const [inputUrl, setInputUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedSql, setCopiedSql] = useState<boolean>(false);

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
        text: 'Logo successfully uploaded to Supabase Storage and saved to platform_settings!'
      });
    } catch (err: any) {
      console.error(err);
      setStatusMsg({
        type: 'error',
        text: `Upload failed: ${err.message || 'Please check Supabase Storage settings'}`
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
          text: trimmed 
            ? 'Custom Supabase Logo URL saved successfully!' 
            : 'Reset to default official circular logo.'
        });
      } else {
        setStatusMsg({
          type: 'error',
          text: 'Failed to update Supabase. Please ensure platform_settings table exists.'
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
      setStatusMsg({ type: 'success', text: 'Reset to default official circular logo.' });
    } finally {
      setIsSaving(false);
    }
  };

  const sampleSql = `-- Run this in Supabase -> SQL Editor:
CREATE TABLE IF NOT EXISTS public.platform_settings (
    key VARCHAR(255) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Read Settings" ON public.platform_settings FOR SELECT USING (true);
CREATE POLICY "Public Upsert Settings" ON public.platform_settings FOR ALL USING (true) WITH CHECK (true);`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(sampleSql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-6 sm:p-8 space-y-8 animate-fade-in text-zinc-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-black text-white flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-purple-400" />
            Website & Navbar Branding (Logo Setup)
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Configure circular logo with Purple-Blue gradient ring in Navbar, and original clean display in Mobile & PWA.
          </p>
        </div>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-2xl border text-sm flex items-center gap-3 ${
          statusMsg.type === 'success' 
            ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300' 
            : 'bg-red-950/40 border-red-500/30 text-red-300'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <RefreshCcw className="h-5 w-5 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Live Previews */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Navbar Preview */}
        <div className="bg-[#050505] border border-zinc-800/80 rounded-2xl p-6 flex flex-col items-center justify-center space-y-4 text-center">
          <span className="text-xs uppercase font-mono tracking-widest text-purple-400">
            Navbar Live Preview (With Purple-Blue Gradient Ring)
          </span>
          <div className="p-4 bg-black/90 rounded-2xl border border-white/5 flex items-center gap-3">
            <Logo size="md" hasRing={true} />
            <span className="font-display font-black text-xl bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500">
              Aidellex
            </span>
          </div>
          <p className="text-[11px] text-zinc-500">
            Purple-Blue gradient ring exclusively active in Navbar. Perfectly fitted circular center.
          </p>
        </div>

        {/* Mobile / Clean Preview */}
        <div className="bg-[#050505] border border-zinc-800/80 rounded-2xl p-6 flex flex-col items-center justify-center space-y-4 text-center">
          <span className="text-xs uppercase font-mono tracking-widest text-cyan-400">
            Mobile / Footer Preview (Clean Original Circular)
          </span>
          <div className="p-4 bg-black/90 rounded-2xl border border-white/5 flex items-center gap-3">
            <Logo size="md" hasRing={false} />
            <span className="font-display font-black text-xl bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500">
              Aidellex
            </span>
          </div>
          <p className="text-[11px] text-zinc-500">
            Clean authentic original logo without outer rings for Mobile PWA, tabs, and Footer.
          </p>
        </div>
      </div>

      {/* Supabase Upload / URL Input */}
      <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6 space-y-5">
        <h3 className="text-base font-semibold text-white flex items-center gap-2">
          <UploadCloud className="h-5 w-5 text-purple-400" />
          Option 1: Upload Logo Directly to Supabase Storage
        </h3>
        <p className="text-xs text-zinc-400">
          Upload any PNG, SVG, or JPG logo file. It will be uploaded to the Supabase <code className="text-cyan-300">site-assets</code> storage bucket and saved to the <code className="text-purple-300">platform_settings</code> table.
        </p>

        <label className={`inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium text-sm hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-purple-600/20 ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
          <UploadCloud className="h-4 w-4" />
          <span>{isUploading ? 'Uploading to Supabase...' : 'Choose Logo Image File'}</span>
          <input 
            type="file" 
            accept="image/png,image/jpeg,image/svg+xml,image/webp" 
            onChange={handleFileUpload} 
            className="hidden" 
          />
        </label>
      </div>

      {/* Direct URL Input */}
      <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6 space-y-5">
        <h3 className="text-base font-semibold text-white flex items-center gap-2">
          <ImageIcon className="h-5 w-5 text-cyan-400" />
          Option 2: Enter Supabase Storage Public URL
        </h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder="https://<project-ref>.supabase.co/storage/v1/object/public/site-assets/logo.png"
            className="flex-1 bg-black/60 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-purple-500 font-mono"
          />
          <button
            onClick={handleSaveUrl}
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-black font-bold text-xs uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save URL'}
          </button>
          <button
            onClick={handleReset}
            disabled={isSaving}
            className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs transition-colors cursor-pointer"
          >
            Reset Default
          </button>
        </div>
      </div>

      {/* Supabase SQL Instructions */}
      <div className="bg-black/50 border border-zinc-800/80 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
            <ExternalLink className="h-4 w-4 text-purple-400" />
            Supabase Setup SQL Reference
          </h4>
          <button
            onClick={copyToClipboard}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 transition-colors cursor-pointer"
          >
            {copiedSql ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedSql ? 'Copied!' : 'Copy SQL'}</span>
          </button>
        </div>
        <pre className="p-4 bg-zinc-950 rounded-xl text-[11px] font-mono text-zinc-400 overflow-x-auto border border-zinc-900">
          {sampleSql}
        </pre>
      </div>
    </div>
  );
}
