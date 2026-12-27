import { supabase } from './supabase';
import { Ebook } from '../types';

const EBOOKS_BUCKET = 'ebooks';
const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_COVER_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_COVER_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

function generateSafeFilename(prefix: 'covers' | 'pdfs', ext: string): string {
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8) || 'file';
  return `${prefix}/${Date.now()}-${rand}.${ext}`;
}

function isMissingTableError(error: any): boolean {
  const code = String(error?.code || '');
  const msg = String(error?.message || '').toLowerCase();
  return code === '42P01' || code === 'PGRST205' || msg.includes('could not find the table') || msg.includes('relation "public.ebooks" does not exist');
}

/**
 * Center-crops an uploaded cover image into an exact 1:1 square so ebook cards
 * always look balanced and crisp across desktop and mobile.
 */
export async function cropEbookCoverToSquare(file: File): Promise<File> {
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

        if (w === h && w <= 1080) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        const side = Math.min(w, h);
        const sx = Math.floor((w - side) / 2);
        const sy = Math.floor((h - side) / 2);
        const targetSide = Math.min(side, 1080);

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
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'ebook-cover';

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            resolve(
              new File([blob], `${baseName}-1x1.${outExt}`, {
                type: outMime,
                lastModified: Date.now(),
              })
            );
          },
          outMime,
          0.92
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

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isMissingColumnError(error: any, col: string): boolean {
  const code = String(error?.code || '');
  const msg = String(error?.message || '').toLowerCase();
  return (code === '42703' || code === 'PGRST204' || msg.includes('column')) && msg.includes(col.toLowerCase());
}

export async function getSupabaseEbooks(): Promise<{ ebooks: Ebook[]; missingTable?: boolean; error?: string }> {
  try {
    let { data, error } = await supabase
      .from('ebooks')
      .select('id, title, cover_url, front_cover_url, pdf_url, file_size, page_count, created_at')
      .order('created_at', { ascending: false });

    if (error && isMissingColumnError(error, 'front_cover_url')) {
      const retry = await supabase
        .from('ebooks')
        .select('id, title, cover_url, pdf_url, file_size, page_count, created_at')
        .order('created_at', { ascending: false });
      data = retry.data as any;
      error = retry.error;
    }

    if (error) {
      if (isMissingTableError(error)) {
        return { ebooks: [], missingTable: true };
      }
      console.error('Error fetching ebooks:', error);
      return { ebooks: [], error: error.message };
    }

    return { ebooks: (data as Ebook[]) || [] };
  } catch (err: any) {
    console.error('Unexpected error fetching ebooks:', err);
    return { ebooks: [], error: err?.message || 'Could not load ebooks.' };
  }
}

export async function uploadEbookCover(file: File): Promise<string> {
  if (!file) throw new Error('Please choose a cover image.');
  const mimeLower = (file.type || '').toLowerCase();
  if (mimeLower && !ALLOWED_COVER_MIMES.has(mimeLower)) {
    throw new Error('Unsupported cover format. Please upload a JPG, PNG, WebP, AVIF, or GIF image.');
  }
  if (file.size <= 0) throw new Error('Selected cover image is empty.');
  if (file.size > MAX_COVER_BYTES) {
    throw new Error('Cover image exceeds the 10 MB limit.');
  }

  const squareFile = await cropEbookCoverToSquare(file);
  const finalMime = (squareFile.type || 'image/webp').toLowerCase();
  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
    'image/gif': 'gif',
  };
  const ext = extMap[finalMime] || 'webp';
  const path = generateSafeFilename('covers', ext);

  const { error } = await supabase.storage.from(EBOOKS_BUCKET).upload(path, squareFile, {
    contentType: finalMime,
    cacheControl: '31536000',
    upsert: false,
  });

  if (error) {
    throw new Error(error.message || 'Cover image upload failed. Make sure the ebooks storage bucket exists in Supabase.');
  }

  const { data } = supabase.storage.from(EBOOKS_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Uploads an optional dedicated book front cover (preserves portrait/book aspect ratio)
 * under covers/ so it satisfies existing storage bucket RLS policies.
 */
export async function uploadEbookFrontCover(file: File): Promise<string> {
  if (!file) throw new Error('Please choose a front cover image.');
  const mimeLower = (file.type || '').toLowerCase();
  if (mimeLower && !ALLOWED_COVER_MIMES.has(mimeLower)) {
    throw new Error('Unsupported front cover format. Please upload a JPG, PNG, WebP, AVIF, or GIF image.');
  }
  if (file.size <= 0) throw new Error('Selected front cover image is empty.');
  if (file.size > MAX_COVER_BYTES) {
    throw new Error('Front cover image exceeds the 10 MB limit.');
  }

  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
    'image/gif': 'gif',
  };
  const rawExt = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const ext = extMap[mimeLower] || (['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'].includes(rawExt) ? rawExt : 'webp');
  const path = generateSafeFilename('covers', ext);

  const { error } = await supabase.storage.from(EBOOKS_BUCKET).upload(path, file, {
    contentType: mimeLower || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    cacheControl: '31536000',
    upsert: false,
  });

  if (error) {
    throw new Error(error.message || 'Front cover upload failed.');
  }

  const { data } = supabase.storage.from(EBOOKS_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadEbookPdf(file: File): Promise<string> {
  if (!file) throw new Error('Please choose a PDF file.');
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const mimeLower = (file.type || '').toLowerCase();
  if (ext !== 'pdf' && mimeLower !== 'application/pdf') {
    throw new Error('Only PDF files (.pdf) are supported.');
  }
  if (file.size <= 0) throw new Error('Selected PDF file is empty.');
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('PDF file exceeds the 50 MB limit.');
  }

  const path = generateSafeFilename('pdfs', 'pdf');

  const { error } = await supabase.storage.from(EBOOKS_BUCKET).upload(path, file, {
    contentType: 'application/pdf',
    cacheControl: '31536000',
    upsert: false,
  });

  if (error) {
    throw new Error(error.message || 'PDF upload failed. Make sure the ebooks storage bucket exists in Supabase.');
  }

  const { data } = supabase.storage.from(EBOOKS_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function createSupabaseEbook(payload: {
  title: string;
  cover_url: string;
  front_cover_url?: string | null;
  pdf_url: string;
  file_size?: number | null;
  page_count?: number | null;
}): Promise<Ebook> {
  const cleanTitle = payload.title.trim();
  if (!cleanTitle) throw new Error('Please enter an ebook title.');
  if (!payload.cover_url) throw new Error('Cover image URL is missing.');
  if (!payload.pdf_url) throw new Error('PDF URL is missing.');

  let { data, error } = await supabase
    .from('ebooks')
    .insert({
      title: cleanTitle,
      cover_url: payload.cover_url,
      front_cover_url: payload.front_cover_url || null,
      pdf_url: payload.pdf_url,
      file_size: payload.file_size ?? null,
      page_count: payload.page_count ?? null,
    })
    .select('id, title, cover_url, front_cover_url, pdf_url, file_size, page_count, created_at')
    .single();

  if (error && isMissingColumnError(error, 'front_cover_url')) {
    const retry = await supabase
      .from('ebooks')
      .insert({
        title: cleanTitle,
        cover_url: payload.cover_url,
        pdf_url: payload.pdf_url,
        file_size: payload.file_size ?? null,
        page_count: payload.page_count ?? null,
      })
      .select('id, title, cover_url, pdf_url, file_size, page_count, created_at')
      .single();
    data = retry.data as any;
    error = retry.error;
  }

  if (error) {
    if (isMissingTableError(error)) {
      throw new Error('The ebooks table has not been created in Supabase yet. Run the SQL migration first.');
    }
    throw new Error(error.message || 'Could not save ebook.');
  }

  return data as Ebook;
}

function extractEbooksBucketPath(publicUrl: string): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${EBOOKS_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return publicUrl.slice(idx + marker.length).split('?')[0] || null;
}

export async function deleteSupabaseEbook(ebook: Ebook): Promise<void> {
  const { error } = await supabase.from('ebooks').delete().eq('id', ebook.id);
  if (error) {
    throw new Error(error.message || 'Could not delete ebook.');
  }

  // Best-effort cleanup of uploaded files inside the 'ebooks' bucket
  const paths = [
    extractEbooksBucketPath(ebook.cover_url),
    ebook.front_cover_url ? extractEbooksBucketPath(ebook.front_cover_url) : null,
    extractEbooksBucketPath(ebook.pdf_url),
  ].filter(Boolean) as string[];

  if (paths.length > 0) {
    await supabase.storage.from(EBOOKS_BUCKET).remove(paths).catch(() => {});
  }
}
