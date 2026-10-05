import { supabase } from './supabase';

const DEFAULT_LOGO_URL = 'https://xftdvhmuzylwzdcmrefk.supabase.co/storage/v1/object/public/site-assets/logo.png';
const LOGO_CACHE_KEY = 'aidellex_custom_logo_url';
let memoryLogoCache: string | null = DEFAULT_LOGO_URL;

try {
  const stored = localStorage.getItem(LOGO_CACHE_KEY);
  if (stored) {
    memoryLogoCache = stored;
  } else {
    localStorage.setItem(LOGO_CACHE_KEY, DEFAULT_LOGO_URL);
  }
} catch (e) {
  console.warn('[SupabaseLogo] Cache access warning:', e);
}

/**
 * Returns currently cached logo URL synchronously (0ms delay)
 */
export function getCachedLogoUrl(): string | null {
  return memoryLogoCache;
}

/**
 * Fetches the custom logo URL from Supabase platform_settings table.
 * If found, updates local cache and dispatches an update event.
 */
export async function fetchCustomLogoUrl(): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('*')
      .eq('key', 'site_logo_url')
      .maybeSingle();

    if (error) {
      console.warn('[SupabaseLogo] Could not fetch site_logo_url from Supabase:', error.message);
      return memoryLogoCache;
    }

    if (data && data.value) {
      let url = '';
      if (typeof data.value === 'string') {
        url = data.value;
      } else if (typeof data.value === 'object' && data.value.url) {
        url = data.value.url;
      }

      if (url && url !== memoryLogoCache) {
        memoryLogoCache = url;
        try {
          localStorage.setItem(LOGO_CACHE_KEY, url);
        } catch {
          // ignore localStorage errors
        }
        window.dispatchEvent(new CustomEvent('aidellex_logo_updated', { detail: url }));
      }
      return url || memoryLogoCache;
    }

    return memoryLogoCache;
  } catch (err: any) {
    console.warn('[SupabaseLogo] Error reading site_logo_url:', err);
    return memoryLogoCache;
  }
}

/**
 * Uploads a logo file directly to the Supabase Storage bucket 'site-assets'
 * and updates public.platform_settings.
 */
export async function uploadLogoToSupabase(file: File): Promise<string> {
  const bucketName = 'site-assets';

  // Verify / attempt bucket check
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some(b => b.name === bucketName);
    if (!exists) {
      await supabase.storage.createBucket(bucketName, {
        public: true,
        allowedMimeTypes: ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'],
        fileSizeLimit: 5242880 // 5MB
      }).catch((e) => console.warn('[SupabaseLogo] Bucket auto-create notice:', e));
    }
  } catch (e: any) {
    console.warn('[SupabaseLogo] Bucket check note:', e.message);
  }

  const cleanExt = (file.name.split('.').pop() || 'png').toLowerCase();
  const safeFilename = `logo-${Date.now()}.${cleanExt}`;

  const { error: uploadError } = await supabase.storage
    .from(bucketName)
    .upload(safeFilename, file, {
      cacheControl: '31536000',
      upsert: true
    });

  if (uploadError) {
    throw new Error(`Upload to Supabase Storage failed: ${uploadError.message}`);
  }

  const { data: publicData } = supabase.storage
    .from(bucketName)
    .getPublicUrl(safeFilename);

  if (!publicData?.publicUrl) {
    throw new Error('Failed to retrieve public URL from Supabase Storage');
  }

  const publicUrl = publicData.publicUrl;

  // Persist into platform_settings table
  await saveCustomLogoUrl(publicUrl);

  return publicUrl;
}

/**
 * Persists the logo URL in Supabase platform_settings table.
 */
export async function saveCustomLogoUrl(url: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('platform_settings')
      .upsert({
        key: 'site_logo_url',
        value: url,
        updated_at: new Date().toISOString()
      });

    if (error) {
      console.error('[SupabaseLogo] Failed to save logo URL into platform_settings:', error.message);
      return false;
    }

    memoryLogoCache = url;
    try {
      localStorage.setItem(LOGO_CACHE_KEY, url);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent('aidellex_logo_updated', { detail: url }));
    return true;
  } catch (err: any) {
    console.error('[SupabaseLogo] Exception saving logo URL:', err);
    return false;
  }
}
