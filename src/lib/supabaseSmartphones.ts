import { supabase } from './supabase';
import { Smartphone } from '../types';

// Default initial smartphones to populate local flow
const DEFAULT_SMARTPHONES: Smartphone[] = [
  {
    id: 'phone-iphone',
    name: 'iPhone 16 Pro',
    brand: 'apple',
    image: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80',
    highlight: 'Premium Performance',
    specs: 'A18 Pro architectures, titanium chassis, and ProRAW computational cameras'
  },
  {
    id: 'phone-samsung',
    name: 'Galaxy S24 Ultra',
    brand: 'samsung',
    image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&auto=format&fit=crop&q=80',
    highlight: 'AI Camera Systems',
    specs: 'Galaxy AI offline enclaves, 200MP ISOCELL optics, and Knox Vault enforcements'
  },
  {
    id: 'phone-vivo',
    name: 'Vivo X100 Pro',
    brand: 'vivo',
    image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&auto=format&fit=crop&q=80',
    highlight: 'Pro Photography',
    specs: 'V3 Imaging micro-processors, ZEISS APO chromatics, and extreme sensor setups'
  },
  {
    id: 'phone-xiaomi',
    name: 'Xiaomi 14 Ultra',
    brand: 'xiaomi',
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=80',
    highlight: 'Smart Ecosystem',
    specs: 'Leica Summilux optics larger arrays, dynamic HyperOS cross-device execution'
  },
  {
    id: 'phone-oneplus',
    name: 'OnePlus 12',
    brand: 'oneplus',
    image: 'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=400&auto=format&fit=crop&q=80',
    highlight: 'Gaming Power',
    specs: 'Trinity cooling chambers, 120Hz native frame interpolation multipliers'
  },
  {
    id: 'phone-realme',
    name: 'Realme GT 6',
    brand: 'realme',
    image: 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80',
    highlight: 'Speed Edition',
    specs: 'Dual-cell battery, super-fast charging, and high gaming performance optimization'
  },
  {
    id: 'phone-oppo',
    name: 'Oppo Find X7 Ultra',
    brand: 'oppo',
    image: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&auto=format&fit=crop&q=80',
    highlight: 'Ultra Imaging',
    specs: 'Dual periscope camera array, Hasselblad tone mapping, high-contrast display'
  },
  {
    id: 'phone-google',
    name: 'Google Pixel 9 Pro',
    brand: 'google-pixel',
    image: 'https://images.unsplash.com/photo-1565630916779-e303be97b6f5?w=400&auto=format&fit=crop&q=80',
    highlight: 'AI Enclave Intelligence',
    specs: 'Gemini Nano native integrations, clean Pixel UI, and outstanding astrophotography mode'
  }
];

// Helper to interact with LocalStorage as a local fallback
function sortSmartphones(array: Smartphone[]): Smartphone[] {
  return array.sort((a, b) => {
    const orderA = typeof a.sort_order === 'number' ? a.sort_order : 9999;
    const orderB = typeof b.sort_order === 'number' ? b.sort_order : 9999;
    if (orderA !== orderB) return orderA - orderB;
    const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
    return dateB - dateA;
  });
}

// Safe global in-memory cache buffer to insulate against any LocalStorage quota limits
let memorySmartphonesCache: Smartphone[] = [...DEFAULT_SMARTPHONES];

function getLocalSmartphones(): Smartphone[] {
  try {
    const data = localStorage.getItem('aidellex_smartphones');
    if (data && data !== '[]') {
      const parsed = JSON.parse(data) as Smartphone[];
      return sortSmartphones(parsed);
    }
    // Initialize defaults if empty or empty array with safe try-catch
    try {
      localStorage.setItem('aidellex_smartphones', JSON.stringify(DEFAULT_SMARTPHONES));
    } catch (e) {}
    return DEFAULT_SMARTPHONES;
  } catch (err) {
    console.error('LocalStorage error fetching smartphones:', err);
    return memorySmartphonesCache;
  }
}

function saveLocalSmartphones(phones: Smartphone[]) {
  memorySmartphonesCache = phones;
  try {
    localStorage.setItem('aidellex_smartphones', JSON.stringify(phones));
    window.dispatchEvent(new Event('aidellex_smartphones_updated'));
  } catch (err) {
    console.warn('[LocalStorage Overflow] Smartphones backup saved in-memory instead:', err);
    try {
      window.dispatchEvent(new Event('aidellex_smartphones_updated'));
    } catch (eventErr) {}
  }
}

/**
 * Fetch all smartphones. Automatically falls back to local storage if PostgreSQL table doesn't exist yet.
 */
export async function getSmartphones(): Promise<Smartphone[]> {
  try {
    const { data, error } = await supabase
      .from('smartphones')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Supabase query failed or table smartphones does not exist yet. Using LocalStorage fallback.', error.message);
      return getLocalSmartphones();
    }
    
    if (data && data.length > 0) {
      return sortSmartphones(data as Smartphone[]);
    }
    
    // Auto-seed table if it is queried successfully but has 0 rows
    try {
      console.log('Seeding Supabase smartphones table with default targets...');
      const rows = DEFAULT_SMARTPHONES.map((p, idx) => ({
        id: p.id,
        name: p.name,
        brand: p.brand,
        image: p.image,
        highlight: p.highlight,
        specs: p.specs,
        created_at: new Date().toISOString(),
        sort_order: idx
      }));
      await supabase.from('smartphones').insert(rows);
      
      const { data: seededData } = await supabase
        .from('smartphones')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (seededData && seededData.length > 0) {
        return sortSmartphones(seededData as Smartphone[]);
      }
    } catch (seedErr) {
      console.warn('Could not auto-seed database table. Defaulting to LocalStorage.', seedErr);
    }

    return getLocalSmartphones();
  } catch (err: any) {
    console.warn('Supabase connection failed. Pulling from local cache.', err.message || err);
    return getLocalSmartphones();
  }
}

/**
 * Inserts a new smartphone.
 */
export async function insertSmartphone(phone: Smartphone): Promise<Smartphone> {
  try {
    const row = {
      id: phone.id,
      name: phone.name,
      brand: phone.brand,
      image: phone.image,
      highlight: phone.highlight,
      specs: phone.specs,
      created_at: new Date().toISOString(),
      sort_order: typeof phone.sort_order === 'number' ? phone.sort_order : 9999
    };

    const { data, error } = await supabase
      .from('smartphones')
      .insert([row])
      .select();

    if (error) {
      console.warn('Inserting into database failed. Saving to LocalStorage fallback...', error.message);
      const locals = getLocalSmartphones();
      const updated = [phone, ...locals];
      saveLocalSmartphones(updated);
      return phone;
    }
    return (data && data.length > 0) ? data[0] : phone;
  } catch (err: any) {
    console.warn('Adding smartphone failed. Synced local caches.', err.message || err);
    const locals = getLocalSmartphones();
    const updated = [phone, ...locals];
    saveLocalSmartphones(updated);
    return phone;
  }
}

/**
 * Updates an existing smartphone image or details.
 */
export async function updateSmartphone(phone: Smartphone): Promise<Smartphone> {
  try {
    const { data, error } = await supabase
      .from('smartphones')
      .update({
        name: phone.name,
        brand: phone.brand,
        image: phone.image,
        highlight: phone.highlight,
        specs: phone.specs,
        sort_order: typeof phone.sort_order === 'number' ? phone.sort_order : 9999
      })
      .eq('id', phone.id)
      .select();

    if (error) {
      console.warn('Updating database failed. Syncing with LocalStorage fallback...', error.message);
      const locals = getLocalSmartphones();
      const idx = locals.findIndex(p => p.id === phone.id);
      if (idx !== -1) {
        locals[idx] = phone;
        saveLocalSmartphones(locals);
      }
      return phone;
    }
    return (data && data.length > 0) ? data[0] : phone;
  } catch (err: any) {
    console.warn('Updating smartphone failed. Synchronizing locally.', err.message || err);
    const locals = getLocalSmartphones();
    const idx = locals.findIndex(p => p.id === phone.id);
    if (idx !== -1) {
      locals[idx] = phone;
      saveLocalSmartphones(locals);
    }
    return phone;
  }
}

/**
 * Deletes a smartphone.
 */
export async function deleteSmartphone(id: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('smartphones')
      .delete()
      .eq('id', id);

    if (error) {
      console.warn('Deleting from database failed. Syncing locally...', error.message);
      const locals = getLocalSmartphones();
      const filtered = locals.filter(p => p.id !== id);
      saveLocalSmartphones(filtered);
      return;
    }
  } catch (err: any) {
    console.warn('Deleting smartphone failed. Synchronizing locally.', err.message || err);
    const locals = getLocalSmartphones();
    const filtered = locals.filter(p => p.id !== id);
    saveLocalSmartphones(filtered);
  }
}

/**
 * Save smartphones custom brand ordering sequence to database and local store.
 */
export async function saveSmartphonesOrder(orderedIds: string[]): Promise<void> {
  // 1. Update fallback data in LocalStorage first
  const locals = getLocalSmartphones();
  const updatedLocals = locals.map(p => {
    const idx = orderedIds.indexOf(p.id);
    return {
      ...p,
      sort_order: idx !== -1 ? idx : 9999
    };
  });
  saveLocalSmartphones(sortSmartphones(updatedLocals));

  // 2. Perform optimistic updates on PostgreSQL
  try {
    const updatePromises = orderedIds.map((id, index) => {
      return supabase
        .from('smartphones')
        .update({ sort_order: index })
        .eq('id', id);
    });
    
    // Fire all updates in parallel for absolute efficiency
    await Promise.all(updatePromises);
    console.log("Successfully synchronized custom mobile ordering in Supabase.");
  } catch (err: any) {
    console.warn("Failed to propagate custom brand ordering to database table:", err.message || err);
  }
}
