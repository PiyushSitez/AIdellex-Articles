import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, GripVertical, Search, RefreshCw, Check, ChevronRight, ArrowUp, ArrowDown
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getCategorySlug, getArticleBrand } from '../categories';
import { Article } from '../types';
import {
  getTrendingArticlesOrder, saveTrendingArticlesOrder,
  getCategoryArticlesOrder, saveCategoryArticlesOrder,
  getCompanyArticlesOrder, saveCompanyArticlesOrder
} from '../lib/supabaseSorter';
import { getResponsiveImageProps, handleResponsiveImageError } from '../lib/imageOptimizer';

interface SorterControlProps {
  articles: Article[];
  onRefreshAll?: () => void;
  onNavigate?: (path: string) => void;
}

interface SorterItem {
  id: string;
  title: string;
  thumbnail: string;
  category: string;
  views: number;
  publishDate: string;
}

export default function SorterControl({ articles, onRefreshAll, onNavigate }: SorterControlProps) {
  const [currentScreen, setCurrentScreen] = useState<'menu' | 'trending' | 'category' | 'mobile_brand_select' | 'mobile_brand_detail'>('menu');

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>('');

  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [selectedBrandName, setSelectedBrandName] = useState<string>('');

  const [allArticlesList, setAllArticlesList] = useState<SorterItem[]>([]);
  const [selectedOrderList, setSelectedOrderList] = useState<SorterItem[]>([]);

  const [filterType, setFilterType] = useState<'newest' | 'oldest' | 'az' | 'za'>('newest');
  const [categoryFilterValue, setCategoryFilterValue] = useState<string>('all');
  const [articleSearchText, setArticleSearchText] = useState<string>('');

  const [isLoadingOrder, setIsLoadingOrder] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const [aiAssistantVisible, setAiAssistantVisible] = useState<boolean>(true);
  const [isUpdatingSettings, setIsUpdatingSettings] = useState<boolean>(false);

  useEffect(() => {
    async function loadSettings() {
      try {
        const { data, error } = await supabase
          .from('platform_settings')
          .select('*')
          .eq('key', 'ai_assistant_visible')
          .single();

        if (error) {
          const localVal = localStorage.getItem('aidellex_ai_assistant_visible');
          if (localVal !== null) {
            setAiAssistantVisible(localVal === 'true');
          }
          return;
        }

        if (data && data.value !== undefined) {
          const visible = Boolean(data.value);
          setAiAssistantVisible(visible);
          localStorage.setItem('aidellex_ai_assistant_visible', String(visible));
        }
      } catch (err: any) {
        console.error('[SorterControl] Failed to load platform settings:', err);
      }
    }

    loadSettings();
  }, []);

  const handleToggleAiAssistant = async () => {
    setIsUpdatingSettings(true);
    const nextValue = !aiAssistantVisible;
    try {
      const { error } = await supabase
        .from('platform_settings')
        .upsert({
          key: 'ai_assistant_visible',
          value: nextValue,
          updated_at: new Date().toISOString()
        });

      if (error) {
        throw error;
      }

      setAiAssistantVisible(nextValue);
      localStorage.setItem('aidellex_ai_assistant_visible', String(nextValue));
      window.dispatchEvent(new Event('aidellex_settings_updated'));

      triggerNotification(`AI Assistant is now ${nextValue ? 'visible' : 'hidden'}.`, 'success');
    } catch (e: any) {
      console.error('[SorterControl] Failed to update toggle in database:', e);
      setAiAssistantVisible(nextValue);
      localStorage.setItem('aidellex_ai_assistant_visible', String(nextValue));
      window.dispatchEvent(new Event('aidellex_settings_updated'));

      triggerNotification('Saved locally.', 'info');
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  useEffect(() => {
    if (articles && articles.length > 0) {
      const items: SorterItem[] = articles.map(art => ({
        id: art.id,
        title: art.title,
        thumbnail: art.thumbnail || 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop',
        category: art.category,
        views: art.views || 0,
        publishDate: art.publishDate || ''
      }));
      setAllArticlesList(items);
    }
  }, [articles]);

  const triggerNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  const menuCards = [
    { id: 'trending', name: 'Trending' },
    { id: 'ai-intel', name: 'AI Intelligence', categoryId: 'ai', categoryName: 'AI Intelligence' },
    { id: 'future-tech', name: 'Future Tech', categoryId: 'tech', categoryName: 'Future Tech' },
    { id: 'mobile-tech', name: 'Company', categoryId: 'smart-phones', categoryName: 'Company' },
    { id: 'crypto', name: 'Crypto Currency', categoryId: 'crypto', categoryName: 'Crypto Currency' },
    { id: 'business_2026', name: '2026 Business', categoryId: 'business_2026', categoryName: '2026 Business' },
    { id: 'genz_earning', name: 'GenZ Earning', categoryId: 'genz_earning', categoryName: 'GenZ Earning' },
    { id: 'investment', name: 'Investment', categoryId: 'investment', categoryName: 'Investment' },
    { id: 'india_education', name: 'India Education', categoryId: 'india_education', categoryName: 'India Education' },
    { id: 'ai_careers', name: 'AI Careers', categoryId: 'ai_careers', categoryName: 'AI Careers' },
    { id: 'online_income', name: 'Online Income', categoryId: 'online_income', categoryName: 'Online Income' },
  ];

  const mobileCompanies = [
    { id: 'apple', name: 'Apple', image: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80' },
    { id: 'samsung', name: 'Samsung', image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&auto=format&fit=crop&q=80' },
    { id: 'google-pixel', name: 'Google Pixel', image: 'https://images.unsplash.com/photo-1565630916779-e303be97b6f5?w=400&auto=format&fit=crop&q=80' },
    { id: 'oneplus', name: 'OnePlus', image: 'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=400&auto=format&fit=crop&q=80' },
    { id: 'vivo', name: 'Vivo', image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&auto=format&fit=crop&q=80' },
    { id: 'xiaomi', name: 'Xiaomi', image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=80' },
    { id: 'oppo', name: 'Oppo', image: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&auto=format&fit=crop&q=80' },
    { id: 'realme', name: 'Realme', image: 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80' },
  ];

  const handleCardClick = async (card: typeof menuCards[0]) => {
    setArticleSearchText('');
    setCategoryFilterValue('all');
    setFilterType('newest');

    if (card.id === 'trending') {
      setIsLoadingOrder(true);
      setCurrentScreen('trending');
      try {
        const orderIds = await getTrendingArticlesOrder();
        const resolved = orderIds
          .map(id => articles.find(art => art.id === id))
          .filter(Boolean) as Article[];

        setSelectedOrderList(resolved.map(art => ({
          id: art.id,
          title: art.title,
          thumbnail: art.thumbnail || '',
          category: art.category,
          views: art.views || 0,
          publishDate: art.publishDate || ''
        })));
      } catch (err) {
        console.error('Error opening trending dashboard:', err);
      } finally {
        setIsLoadingOrder(false);
      }
    } else if (card.id === 'mobile-tech') {
      setCurrentScreen('mobile_brand_select');
      setSelectedCategoryId(card.categoryId || '');
      setSelectedCategoryName(card.categoryName || '');
    } else {
      setIsLoadingOrder(true);
      setCurrentScreen('category');
      setSelectedCategoryId(card.categoryId || '');
      setSelectedCategoryName(card.categoryName || '');

      const catSlug = getCategorySlug(card.categoryId || '');
      try {
        const orderIds = await getCategoryArticlesOrder(catSlug);
        const resolved = orderIds
          .map(id => articles.find(art => art.id === id))
          .filter(Boolean) as Article[];

        setSelectedOrderList(resolved.map(art => ({
          id: art.id,
          title: art.title,
          thumbnail: art.thumbnail || '',
          category: art.category,
          views: art.views || 0,
          publishDate: art.publishDate || ''
        })));
      } catch (err) {
        console.error('Error opening category dashboard:', err);
      } finally {
        setIsLoadingOrder(false);
      }
    }
  };

  const handleOpenBrandDetail = async (brand: typeof mobileCompanies[0]) => {
    setIsLoadingOrder(true);
    setSelectedBrandId(brand.id);
    setSelectedBrandName(brand.name);
    setCurrentScreen('mobile_brand_detail');

    try {
      const orderIds = await getCompanyArticlesOrder(brand.id);
      const resolved = orderIds
        .map(id => articles.find(art => art.id === id))
        .filter(Boolean) as Article[];

      setSelectedOrderList(resolved.map(art => ({
        id: art.id,
        title: art.title,
        thumbnail: art.thumbnail || '',
        category: art.category,
        views: art.views || 0,
        publishDate: art.publishDate || ''
      })));
    } catch (err) {
      console.error(`Error opening mobile company brand list for ${brand.id}:`, err);
    } finally {
      setIsLoadingOrder(false);
    }
  };

  const handleToggleSelectTrending = (item: SorterItem) => {
    setSelectedOrderList(prev => {
      const exists = prev.some(x => x.id === item.id);
      if (exists) {
        return prev.filter(x => x.id !== item.id);
      } else {
        return [...prev, item];
      }
    });
  };

  const handleSaveOrder = async () => {
    setIsSaving(true);
    const orderedIds = selectedOrderList.map(x => x.id);
    try {
      if (currentScreen === 'trending') {
        await saveTrendingArticlesOrder(orderedIds);
        triggerNotification('Trending order saved.');
      } else if (currentScreen === 'category') {
        const catSlug = getCategorySlug(selectedCategoryId);
        await saveCategoryArticlesOrder(catSlug, orderedIds);
        triggerNotification(`${selectedCategoryName} order saved.`);
      } else if (currentScreen === 'mobile_brand_detail') {
        await saveCompanyArticlesOrder(selectedBrandId, orderedIds);
        triggerNotification(`${selectedBrandName} order saved.`);
      }

      if (onRefreshAll) {
        onRefreshAll();
      }
    } catch (err: any) {
      console.error('Failed to persist sorting configurations:', err);
      triggerNotification(`Failed to save: ${err.message}`, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const applySortRules = (items: SorterItem[]) => {
    const sorted = [...items];
    if (filterType === 'newest') {
      sorted.sort((a, b) => new Date(b.publishDate || 0).getTime() - new Date(a.publishDate || 0).getTime());
    } else if (filterType === 'oldest') {
      sorted.sort((a, b) => new Date(a.publishDate || 0).getTime() - new Date(b.publishDate || 0).getTime());
    } else if (filterType === 'az') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (filterType === 'za') {
      sorted.sort((a, b) => b.title.localeCompare(a.title));
    }
    return sorted;
  };

  const applySearchFilters = (items: SorterItem[]) => {
    if (!articleSearchText) return items;
    const query = articleSearchText.toLowerCase();
    return items.filter(x =>
      x.title.toLowerCase().includes(query) ||
      x.category.toLowerCase().includes(query)
    );
  };

  const getCandidateArticles = () => {
    let list = [...allArticlesList];

    if (currentScreen === 'trending') {
      if (categoryFilterValue !== 'all') {
        list = list.filter(item => {
          const itemCatSlug = getCategorySlug(item.category);
          return itemCatSlug === categoryFilterValue || item.category.toLowerCase() === categoryFilterValue;
        });
      }
    } else if (currentScreen === 'category') {
      list = list.filter(item => {
        const targetSlug = getCategorySlug(selectedCategoryId);
        const itemSlug = getCategorySlug(item.category);

        if (targetSlug === itemSlug) return true;
        const isMaster = ['ai', 'earning', 'tech'].includes(selectedCategoryId);
        if (isMaster) {
          if (selectedCategoryId === 'ai' && (itemSlug === 'ai-intelligence' || itemSlug === 'ai-careers')) return true;
          if (selectedCategoryId === 'earning' && (itemSlug === 'digital-earning' || itemSlug === 'online-income' || itemSlug === 'genz-earning')) return true;
          if (selectedCategoryId === 'tech' && (itemSlug === 'future-tech' || itemSlug === 'investment')) return true;
        }
        return false;
      });
    } else if (currentScreen === 'mobile_brand_detail') {
      list = list.filter(item => {
        const brand = getArticleBrand(item);
        return brand === selectedBrandId;
      });
    }

    return applySortRules(applySearchFilters(list));
  };

  const handleMoveOrderItem = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= selectedOrderList.length) return;

    setSelectedOrderList(prev => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  return (
    <div className="w-full space-y-6 text-left relative z-10" id="admin-sorter-matrix">
      {notification && (
        <div
          className={`px-4 py-3 rounded-2xl flex items-center justify-between border text-sm font-sans ${
            notification.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
              : notification.type === 'error'
                ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-300'
                : 'bg-[#E8F0FE] dark:bg-[#1967D2]/15 border-[#1967D2]/20 text-[#1967D2] dark:text-[#8AB4F8]'
          }`}
        >
          <span>{notification.message}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-xs font-medium opacity-70 hover:opacity-100 cursor-pointer ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* SCREEN 1: MENU */}
      {currentScreen === 'menu' && (
        <div className="space-y-6">
          <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
            Page Order
          </h2>

          {/* Site Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-display font-semibold text-base text-[#1F1F1F] dark:text-white">
                  AI Assistant
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-sans font-medium ${
                    aiAssistantVisible
                      ? 'bg-[#1967D2]/10 text-[#1967D2] dark:text-[#8AB4F8]'
                      : 'bg-gray-200/80 dark:bg-white/10 text-[#5F6368] dark:text-zinc-400'
                  }`}
                >
                  {aiAssistantVisible ? 'On' : 'Off'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleToggleAiAssistant}
                disabled={isUpdatingSettings}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-sans font-medium transition-colors cursor-pointer ${
                  aiAssistantVisible
                    ? 'bg-white dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 text-[#1F1F1F] dark:text-zinc-200 hover:border-gray-300 dark:hover:border-white/20'
                    : 'bg-[#1967D2] hover:bg-[#1557B0] text-white'
                }`}
              >
                {isUpdatingSettings ? 'Saving...' : aiAssistantVisible ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-5 flex items-center justify-between gap-4">
              <span className="font-display font-semibold text-base text-[#1F1F1F] dark:text-white">
                FAQs
              </span>

              <button
                type="button"
                onClick={() => {
                  if (onNavigate) {
                    onNavigate('/admin/faqs');
                  } else {
                    window.history.pushState(null, '', '/admin/faqs');
                    window.dispatchEvent(new Event('popstate'));
                  }
                }}
                className="px-4 py-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white text-xs sm:text-sm font-sans font-medium transition-colors cursor-pointer"
              >
                Manage FAQs
              </button>
            </div>
          </div>

          {/* Categories Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {menuCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => handleCardClick(card)}
                className="group text-left rounded-[20px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 hover:border-[#1967D2] dark:hover:border-[#8AB4F8] px-5 py-4 transition-colors cursor-pointer flex items-center justify-between gap-3"
              >
                <span className="font-display font-semibold text-sm sm:text-base text-[#1F1F1F] dark:text-white group-hover:text-[#1967D2] dark:group-hover:text-[#8AB4F8] transition-colors">
                  {card.name}
                </span>
                <ChevronRight className="h-4 w-4 text-[#5F6368] dark:text-zinc-500 group-hover:text-[#1967D2] dark:group-hover:text-[#8AB4F8] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SCREEN 2: MOBILE BRANDS */}
      {currentScreen === 'mobile_brand_select' && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentScreen('menu')}
              className="p-2 rounded-full bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 text-[#3C4043] dark:text-zinc-300 hover:border-[#1967D2] dark:hover:border-[#8AB4F8] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
              Company
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {mobileCompanies.map((comp) => (
              <button
                key={comp.id}
                type="button"
                onClick={() => handleOpenBrandDetail(comp)}
                className="group rounded-[20px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 hover:border-[#1967D2] dark:hover:border-[#8AB4F8] overflow-hidden transition-colors text-left cursor-pointer"
              >
                <div className="w-full aspect-[16/10] bg-gray-200 dark:bg-[#0B0C10] overflow-hidden">
                  <img
                    {...getResponsiveImageProps(comp.image, 'sorter-card')}
                    alt={comp.name}
                    loading="lazy"
                    onError={(e) => handleResponsiveImageError(e, comp.image)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="px-4 py-3.5 flex items-center justify-between">
                  <span className="font-display font-semibold text-sm sm:text-base text-[#1F1F1F] dark:text-white group-hover:text-[#1967D2] dark:group-hover:text-[#8AB4F8] transition-colors">
                    {comp.name}
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#5F6368] dark:text-zinc-500" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SCREEN 3: SORTER */}
      {(currentScreen === 'trending' || currentScreen === 'category' || currentScreen === 'mobile_brand_detail') && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (currentScreen === 'mobile_brand_detail') {
                    setCurrentScreen('mobile_brand_select');
                  } else {
                    setCurrentScreen('menu');
                  }
                }}
                className="p-2 rounded-full bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 text-[#3C4043] dark:text-zinc-300 hover:border-[#1967D2] dark:hover:border-[#8AB4F8] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
                {currentScreen === 'trending' && 'Trending'}
                {currentScreen === 'category' && selectedCategoryName}
                {currentScreen === 'mobile_brand_detail' && selectedBrandName}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleSaveOrder}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-full bg-[#1967D2] hover:bg-[#1557B0] disabled:opacity-50 text-white text-xs sm:text-sm font-sans font-medium transition-colors flex items-center gap-2 cursor-pointer"
            >
              {isSaving && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
              <span>{isSaving ? 'Saving...' : 'Save Order'}</span>
            </button>
          </div>

          {/* Active Order List */}
          <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200/80 dark:border-white/10">
              <h3 className="font-display font-semibold text-base text-[#1F1F1F] dark:text-white">
                Selected Order ({selectedOrderList.length})
              </h3>
            </div>

            {isLoadingOrder ? (
              <div className="py-10 text-center text-sm font-sans text-[#5F6368] dark:text-zinc-400 flex flex-col items-center gap-2">
                <RefreshCw className="h-4 w-4 animate-spin text-[#1967D2] dark:text-[#8AB4F8]" />
                <span>Loading...</span>
              </div>
            ) : selectedOrderList.length === 0 ? (
              <div className="py-10 text-center text-sm font-sans text-[#5F6368] dark:text-zinc-400">
                No articles selected
              </div>
            ) : (
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {selectedOrderList.map((item, index) => {
                  const isDragged = draggedIndex === index;
                  return (
                    <div
                      key={`ord-${item.id}`}
                      draggable
                      onDragStart={() => setDraggedIndex(index)}
                      onDragOver={(e) => e.preventDefault()}
                      onDragEnd={() => setDraggedIndex(null)}
                      onDrop={() => {
                        if (draggedIndex !== null && draggedIndex !== index) {
                          const copy = [...selectedOrderList];
                          const [removed] = copy.splice(draggedIndex, 1);
                          copy.splice(index, 0, removed);
                          setSelectedOrderList(copy);
                        }
                        setDraggedIndex(null);
                      }}
                      className={`flex items-center justify-between gap-3 p-3 bg-white dark:bg-[#0B0C10] border rounded-2xl transition-colors ${
                        isDragged
                          ? 'opacity-40 border-[#1967D2]'
                          : 'border-gray-200/80 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="cursor-grab text-[#5F6368] dark:text-zinc-500">
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <span className="w-6 h-6 rounded-full bg-[#F4F6F9] dark:bg-white/[0.07] text-xs font-sans font-semibold text-[#3C4043] dark:text-zinc-300 flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        <img
                          {...getResponsiveImageProps(item.thumbnail, 'sorter-thumb')}
                          alt={item.title}
                          loading="lazy"
                          onError={(e) => handleResponsiveImageError(e, item.thumbnail)}
                          className="w-10 h-10 object-cover rounded-xl shrink-0 bg-gray-100 dark:bg-zinc-900"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <h5 className="font-display font-semibold text-sm text-[#1F1F1F] dark:text-white truncate">
                            {item.title}
                          </h5>
                          <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-400">
                            {item.category}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveOrderItem(index, 'up')}
                          disabled={index === 0}
                          className="p-1.5 rounded-lg bg-[#F4F6F9] dark:bg-white/[0.07] text-[#3C4043] dark:text-zinc-300 hover:text-[#1967D2] dark:hover:text-[#8AB4F8] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveOrderItem(index, 'down')}
                          disabled={index === selectedOrderList.length - 1}
                          className="p-1.5 rounded-lg bg-[#F4F6F9] dark:bg-white/[0.07] text-[#3C4043] dark:text-zinc-300 hover:text-[#1967D2] dark:hover:text-[#8AB4F8] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        {currentScreen === 'trending' && (
                          <button
                            type="button"
                            onClick={() => handleToggleSelectTrending(item)}
                            className="px-2.5 py-1 rounded-full text-xs font-sans font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer ml-1"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Candidate Articles */}
          <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-200/80 dark:border-white/10">
              <h3 className="font-display font-semibold text-base text-[#1F1F1F] dark:text-white">
                Articles
              </h3>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-52">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F6368] dark:text-zinc-400" />
                  <input
                    type="text"
                    value={articleSearchText}
                    onChange={(e) => setArticleSearchText(e.target.value)}
                    placeholder="Search..."
                    className="w-full bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] rounded-xl py-2 pl-9 pr-3 text-sm font-sans text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-zinc-500 focus:outline-none"
                  />
                </div>

                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] text-[#1F1F1F] dark:text-zinc-200 text-sm font-sans rounded-xl px-3 py-2 focus:outline-none"
                >
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="az">A–Z</option>
                  <option value="za">Z–A</option>
                </select>

                {currentScreen === 'trending' && (
                  <select
                    value={categoryFilterValue}
                    onChange={(e) => setCategoryFilterValue(e.target.value)}
                    className="bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] text-[#1F1F1F] dark:text-zinc-200 text-sm font-sans rounded-xl px-3 py-2 focus:outline-none"
                  >
                    <option value="all">All Categories</option>
                    <option value="ai-intelligence">AI Intelligence</option>
                    <option value="future-tech">Future Tech</option>
                    <option value="Mobile_Tech">Company</option>
                    <option value="crypto-currency">Crypto Currency</option>
                    <option value="business-2026">2026 Business</option>
                    <option value="genz-earning">GenZ Earning</option>
                    <option value="investment">Investment</option>
                    <option value="india-education">India Education</option>
                    <option value="ai-careers">AI Careers</option>
                    <option value="online-income">Online Income</option>
                  </select>
                )}
              </div>
            </div>

            {(() => {
              const candidates = getCandidateArticles();
              if (candidates.length === 0) {
                return (
                  <div className="py-10 text-center text-sm font-sans text-[#5F6368] dark:text-zinc-400">
                    No articles found
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
                  {candidates.map((cand) => {
                    const isSelected = selectedOrderList.some(x => x.id === cand.id);

                    return (
                      <div
                        key={`cand-${cand.id}`}
                        onClick={() => {
                          if (currentScreen === 'trending') {
                            handleToggleSelectTrending(cand);
                          } else {
                            setSelectedOrderList(prev => {
                              const exists = prev.some(x => x.id === cand.id);
                              if (exists) {
                                return prev.filter(x => x.id !== cand.id);
                              } else {
                                return [...prev, cand];
                              }
                            });
                          }
                        }}
                        className={`group relative flex flex-col bg-white dark:bg-[#0B0C10] border rounded-2xl overflow-hidden transition-colors cursor-pointer text-left ${
                          isSelected
                            ? 'border-[#1967D2] dark:border-[#8AB4F8] ring-1 ring-[#1967D2]/30'
                            : 'border-gray-200/80 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                        }`}
                      >
                        {isSelected && (
                          <div className="absolute top-2 right-2 z-10 p-1 bg-[#1967D2] text-white rounded-full">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </div>
                        )}

                        <div className="w-full aspect-video bg-gray-100 dark:bg-zinc-900 overflow-hidden">
                          <img
                            {...getResponsiveImageProps(cand.thumbnail, 'sorter-card')}
                            alt={cand.title}
                            loading="lazy"
                            onError={(e) => handleResponsiveImageError(e, cand.thumbnail)}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                          <h5 className="font-display font-semibold text-xs sm:text-sm text-[#1F1F1F] dark:text-white line-clamp-2 leading-snug">
                            {cand.title}
                          </h5>
                          <span className="text-[11px] font-sans text-[#5F6368] dark:text-zinc-400 truncate">
                            {cand.category}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
