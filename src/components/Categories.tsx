import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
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
  logoUrl: string;
  boxBg: string;
  imgPadding?: string;
}

const DEFAULT_TECH_BRANDS: BrandItem[] = [
  {
    id: 'apple',
    name: 'APPLE',
    logoUrl: '/assets/aistudio/266565_b093cb69.webp',
    boxBg: 'bg-[#FFFFFF]',
    imgPadding: 'p-0',
  },
  {
    id: 'samsung',
    name: 'SAMSUNG',
    logoUrl: '/assets/aistudio/587_dbd5210f.png',
    boxBg: 'bg-[#FFFFFF]',
    imgPadding: 'p-2 sm:p-3',
  },
  {
    id: 'vivo',
    name: 'VIVO',
    logoUrl: '/assets/aistudio/55646_a63fd37e.jpg',
    boxBg: 'bg-[#FFFFFF]',
    imgPadding: 'p-2 sm:p-3',
  },
  {
    id: 'xiaomi',
    name: 'XIAOMI',
    logoUrl: '/assets/aistudio/546959_9306841c.PNG',
    boxBg: 'bg-[#FF6700]',
    imgPadding: 'p-2 sm:p-3',
  },
  {
    id: 'oneplus',
    name: 'ONEPLUS',
    logoUrl: '/assets/aistudio/65959656_2802bf80.webp',
    boxBg: 'bg-[#FFFFFF]',
    imgPadding: 'p-0',
  },
  {
    id: 'realme',
    name: 'REALME',
    logoUrl: '/assets/aistudio/554545_53f46835.png',
    boxBg: 'bg-[#FFC915]',
    imgPadding: 'p-3 sm:p-4',
  },
  {
    id: 'oppo',
    name: 'OPPO',
    logoUrl: '/assets/aistudio/56565446_fb77743c.jpg',
    boxBg: 'bg-[#FFFFFF]',
    imgPadding: 'p-2 sm:p-3',
  },
  {
    id: 'google-pixel',
    name: 'GOOGLE',
    logoUrl: '/assets/aistudio/595956__3b50bf52.webp',
    boxBg: 'bg-[#F6F6F6]',
    imgPadding: 'p-1 sm:p-2',
  },
];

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
        const fallback = DEFAULT_TECH_BRANDS[idx % DEFAULT_TECH_BRANDS.length];
        const rawName =
          phone.name?.toLowerCase() === 'iphone' || normalizedId === 'apple'
            ? 'APPLE'
            : matched?.name || phone.name || normalizedId;

        return {
          id: normalizedId,
          name: rawName.toUpperCase(),
          logoUrl: matched?.logoUrl || phone.image || fallback.logoUrl,
          boxBg: matched?.boxBg || fallback.boxBg,
          imgPadding: matched?.imgPadding || 'p-0',
        };
      });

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
    const targetUrl = `/company/${formatBrandUrl(brandId)}`;
    window.history.pushState(null, '', targetUrl);
    window.dispatchEvent(new Event('popstate'));
  };

  return (
    <section id="top-categories" className="relative w-full pt-4 md:pt-8 pb-6 bg-transparent overflow-hidden" style={{ scrollMarginTop: '85px' }}>
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 md:space-y-8">
        
        {/* SIMPLE MODERN SECTION HEADER */}
        <div className="text-center space-y-2">
          <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#1F1F1F] dark:text-white tracking-tight leading-tight transition-colors duration-500">
            Tech Articles
          </h2>
        </div>

        {/* LOGO BOX WITH THIN GREY BORDER + CAPITAL COMPANY NAME UNDERNEATH (No nested box inside box) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
          {brandsList.map((brand) => (
            <motion.button
              key={brand.id}
              type="button"
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.18 }}
              onClick={() => handleBrandClick(brand.id)}
              className="group flex flex-col items-center text-center gap-3 cursor-pointer focus:outline-none w-full"
            >
              {/* Single Box that IS the Logo with a very thin grey border */}
              <div
                className={`w-full aspect-[16/10] rounded-[24px] sm:rounded-[28px] overflow-hidden flex items-center justify-center border border-gray-200 dark:border-white/10 ${brand.boxBg} transition-transform duration-300`}
              >
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  loading="lazy"
                  decoding="async"
                  className={`w-full h-full object-contain ${brand.imgPadding || ''} transition-transform duration-300 group-hover:scale-105 select-none`}
                />
              </div>

              {/* Company Name in CAPITAL outside/underneath the box */}
              <span className="font-display font-bold text-sm sm:text-base md:text-lg text-[#1F1F1F] dark:text-white tracking-wider uppercase transition-colors duration-300 group-hover:text-[#1967D2] dark:group-hover:text-[#60A5FA]">
                {brand.name.toUpperCase()}
              </span>
            </motion.button>
          ))}
        </div>

      </div>
    </section>
  );
}
