import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Smartphone } from 'lucide-react';
import { formatBrandUrl } from '../categories';
import { getSmartphones } from '../lib/supabaseSmartphones';
import { Smartphone as SmartphoneType } from '../types';

interface CategoriesProps {
  onSelectCategory: (cat: string | null) => void;
  onSelectBrand?: (brandId: string) => void;
  onSearch?: (query: string) => void;
  articlesCount?: {
    [key: string]: number;
  };
}

interface BrandItem {
  id: string;
  name: string;
  bgClass: string;
  logoCircleClass: string;
}

const DEFAULT_TECH_BRANDS: BrandItem[] = [
  {
    id: 'apple',
    name: 'Apple',
    bgClass: 'bg-[#F4F6F9] hover:bg-[#E9EEF6] dark:bg-[#12141C] dark:hover:bg-[#191C26]',
    logoCircleClass: 'bg-white text-[#1F1F1F] dark:bg-white/10 dark:text-white',
  },
  {
    id: 'samsung',
    name: 'Samsung',
    bgClass: 'bg-[#E8F0FE] hover:bg-[#DCE7FC] dark:bg-[#111826] dark:hover:bg-[#162033]',
    logoCircleClass: 'bg-[#D2E3FC] text-[#174EA6] dark:bg-[#1D2D47] dark:text-[#93C5FD]',
  },
  {
    id: 'vivo',
    name: 'Vivo',
    bgClass: 'bg-[#E8F5E9] hover:bg-[#DCF0DF] dark:bg-[#111C16] dark:hover:bg-[#16251D]',
    logoCircleClass: 'bg-[#C8E6C9] text-[#1B5E20] dark:bg-[#1A3123] dark:text-[#A7F3D0]',
  },
  {
    id: 'xiaomi',
    name: 'Xiaomi',
    bgClass: 'bg-[#FEF7E0] hover:bg-[#FCEFC7] dark:bg-[#1D1911] dark:hover:bg-[#262015]',
    logoCircleClass: 'bg-[#FEEFC3] text-[#B06000] dark:bg-[#332A16] dark:text-[#FDBA74]',
  },
  {
    id: 'oneplus',
    name: 'OnePlus',
    bgClass: 'bg-[#FCE8E6] hover:bg-[#FADAD7] dark:bg-[#1F1315] dark:hover:bg-[#29181B]',
    logoCircleClass: 'bg-[#F9D2CE] text-[#C5221F] dark:bg-[#381D20] dark:text-[#FCA5A5]',
  },
  {
    id: 'realme',
    name: 'Realme',
    bgClass: 'bg-[#FEF7E0] hover:bg-[#FCEFC7] dark:bg-[#1D1A11] dark:hover:bg-[#262215]',
    logoCircleClass: 'bg-[#FEEFC3] text-[#7A4F01] dark:bg-[#332B14] dark:text-[#FDE047]',
  },
  {
    id: 'oppo',
    name: 'Oppo',
    bgClass: 'bg-[#E8F5E9] hover:bg-[#DCF0DF] dark:bg-[#101C18] dark:hover:bg-[#152620]',
    logoCircleClass: 'bg-[#C8E6C9] text-[#137333] dark:bg-[#183329] dark:text-[#6EE7B7]',
  },
  {
    id: 'google-pixel',
    name: 'Google Pixel',
    bgClass: 'bg-[#F3E8FD] hover:bg-[#EAD8FA] dark:bg-[#181324] dark:hover:bg-[#201930]',
    logoCircleClass: 'bg-[#E8D0FB] text-[#4A148C] dark:bg-[#2B2042] dark:text-[#E9D5FF]',
  },
];

function BrandLogoSvg({ brandId }: { brandId: string }) {
  const id = brandId.toLowerCase();

  if (id === 'apple' || id === 'iphone') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94.99-3.07-.96.04-2.13.64-2.82 1.45-.61.71-1.15 1.86-1.01 2.97 1.08.08 2.17-.54 2.84-1.35" />
      </svg>
    );
  }

  if (id === 'samsung') {
    return (
      <svg viewBox="0 0 48 24" fill="none" className="w-9 h-7">
        <ellipse cx="24" cy="12" rx="21" ry="9" stroke="currentColor" strokeWidth="2.2" transform="rotate(-10 24 12)" />
        <text x="24" y="15" textAnchor="middle" fill="currentColor" className="font-display font-bold text-[10px] tracking-widest">
          S
        </text>
      </svg>
    );
  }

  if (id === 'xiaomi') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
        <path d="M4.5 6.75A2.25 2.25 0 0 1 6.75 4.5h10.5A2.25 2.25 0 0 1 19.5 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 17.25V6.75Zm3.25 2.5v5.5h1.6v-3.9c0-.35.25-.6.6-.6h1.35c.35 0 .6.25.6.6v3.9h1.6v-4.2c0-1.05-.8-1.8-1.85-1.8H7.75Zm2.45 2v3.5h1.5v-3.5H10.2Zm4.75-2v5.5h1.6v-5.5h-1.6Z" />
      </svg>
    );
  }

  if (id === 'oneplus') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7">
        <rect x="4" y="6" width="14" height="14" rx="2.5" stroke="currentColor" strokeWidth="2" />
        <path d="M18 3v5M15.5 5.5h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M10.5 10v6M9 11.2l1.5-1.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (id === 'google-pixel' || id === 'google' || id === 'pixel') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
        <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 1.81-1.5 3.34-3.2 4.37v3.62h5.18c3.03-2.79 4.78-6.9 4.78-11.77 0-.8-.08-1.58-.23-2.33l-3.87 3.38z" opacity="0.9" />
        <path d="M12.18 22c4.32 0 7.95-1.43 10.6-3.88l-5.18-3.62c-1.43.96-3.27 1.53-5.42 1.53-4.17 0-7.7-2.81-8.96-6.59H2v3.73C4.64 18.41 8.13 22 12.18 22z" />
        <path d="M3.22 9.44C2.9 10.4 2.72 11.43 2.72 12.5s.18 2.1.5 3.06V19.3H2C.73 16.77 0 13.92 0 11s.73-5.77 2-8.3l1.22 6.74z" opacity="0.85" />
        <path d="M12.18 5.97c2.35 0 4.46.81 6.12 2.4l4.59-4.59C20.12 1.19 16.5 0 12.18 0 8.13 0 4.64 3.59 2 8.83l1.22 3.73c1.26-3.78 4.79-6.59 8.96-6.59z" />
      </svg>
    );
  }

  if (id === 'vivo') {
    return (
      <svg viewBox="0 0 36 24" fill="none" className="w-8 h-7">
        <path d="M4 8.5L9.5 17.5L15 8.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="19.5" cy="6" r="1.4" fill="currentColor" />
        <path d="M19.5 9.5V17.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M23.5 8.5L28 17.5L32.5 8.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (id === 'realme') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7">
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="2" />
        <path d="M9 16.5V7.5h4.2a2.5 2.5 0 0 1 0 5H9m3.5 0 3 4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (id === 'oppo') {
    return (
      <svg viewBox="0 0 36 24" fill="none" className="w-8 h-7">
        <ellipse cx="18" cy="12" rx="12" ry="7.5" stroke="currentColor" strokeWidth="2.3" />
        <circle cx="18" cy="12" r="3" fill="currentColor" />
      </svg>
    );
  }

  return <Smartphone className="w-7 h-7" />;
}

export function Categories({ onSelectBrand }: CategoriesProps) {
  const [smartphones, setSmartphones] = useState<SmartphoneType[]>(() => {
    try {
      const cached = localStorage.getItem('aidellex_smartphones_cache');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    async function loadBrands() {
      try {
        const data = await getSmartphones();
        if (data && data.length > 0) {
          setSmartphones(data);
        }
      } catch {}
    }
    loadBrands();
  }, []);

  const brandsList: BrandItem[] = React.useMemo(() => {
    if (smartphones && smartphones.length > 0) {
      const mapped = smartphones.map((phone, idx) => {
        let normalizedId = phone.brand === 'iphone' ? 'apple' : phone.brand;
        if (normalizedId === 'xiaomic' || normalizedId === 'xiaomy' || normalizedId === 'xiaomi_company') {
          normalizedId = 'xiaomi';
        }
        if (normalizedId === 'google' || normalizedId === 'pixel') {
          normalizedId = 'google-pixel';
        }
        const matched = DEFAULT_TECH_BRANDS.find(
          b => b.id === normalizedId || b.id === phone.id.replace('phone-', '')
        );
        const fallbackPalette = DEFAULT_TECH_BRANDS[idx % DEFAULT_TECH_BRANDS.length];
        const displayName = (phone.name?.toLowerCase() === 'iphone' || normalizedId === 'apple') ? 'Apple' : (phone.name || matched?.name || normalizedId);

        return {
          id: normalizedId,
          name: displayName,
          bgClass: matched?.bgClass || fallbackPalette.bgClass,
          logoCircleClass: matched?.logoCircleClass || fallbackPalette.logoCircleClass,
        };
      });

      // Ensure all 8 core brands are always present
      const seen = new Set(mapped.map(m => m.id));
      DEFAULT_TECH_BRANDS.forEach(def => {
        if (!seen.has(def.id)) {
          mapped.push(def);
        }
      });
      return mapped;
    }
    return DEFAULT_TECH_BRANDS;
  }, [smartphones]);

  const handleBrandClick = (brandId: string) => {
    if (onSelectBrand) {
      onSelectBrand(brandId);
      return;
    }
    const targetUrl = `/category/Mobile_Tech/${formatBrandUrl(brandId)}`;
    window.history.pushState(null, '', targetUrl);
    window.dispatchEvent(new Event('popstate'));
  };

  return (
    <section id="top-categories" className="relative w-full pt-4 md:pt-8 pb-6 bg-transparent overflow-hidden" style={{ scrollMarginTop: '85px' }}>
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 md:space-y-8">
        
        {/* SIMPLE MODERN SECTION HEADER */}
        <div className="text-center space-y-2">
          <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#1F1F1F] dark:text-white tracking-tight leading-tight transition-colors duration-500">
            AIdelleX Tech
          </h2>
        </div>

        {/* ULTRA-SIMPLE MODERN BRAND BOXES: Logo + Company Name underneath */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {brandsList.map((brand) => (
            <motion.button
              key={brand.id}
              type="button"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.18 }}
              onClick={() => handleBrandClick(brand.id)}
              className={`group relative overflow-hidden rounded-[28px] py-8 px-6 ${brand.bgClass} transition-colors duration-300 cursor-pointer flex flex-col items-center justify-center text-center gap-4`}
            >
              {/* Brand Logo Circle */}
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${brand.logoCircleClass}`}>
                <BrandLogoSvg brandId={brand.id} />
              </div>

              {/* Company Name */}
              <span className="font-display font-bold text-base sm:text-lg text-[#1F1F1F] dark:text-white tracking-tight transition-colors duration-300">
                {brand.name}
              </span>
            </motion.button>
          ))}
        </div>

      </div>
    </section>
  );
}
