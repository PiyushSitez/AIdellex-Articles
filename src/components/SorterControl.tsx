import React, { useState, useEffect } from 'react';
import { 
  SlidersHorizontal, Flame, Cpu, Laptop, Smartphone, TrendingUp, 
  Globe, Zap, Wallet, GraduationCap, Brain, ArrowLeft, GripVertical, 
  Search, RefreshCw, Save, Check, Filter, ChevronRight, AlertCircle, Info,
  HelpCircle, Plus
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getCategorySlug, getArticleBrand } from '../categories';
import { Article } from '../types';
import { 
  getTrendingArticlesOrder, saveTrendingArticlesOrder,
  getCategoryArticlesOrder, saveCategoryArticlesOrder,
  getCompanyArticlesOrder, saveCompanyArticlesOrder
} from '../lib/supabaseSorter';

interface SorterControlProps {
  articles: Article[];
  onRefreshAll?: () => void;
  onNavigate?: (path: string) => void;
}

interface SorterItem {
  id: string; // matches Article.id
  title: string;
  thumbnail: string;
  category: string;
  views: number;
  publishDate: string;
}

export default function SorterControl({ articles, onRefreshAll, onNavigate }: SorterControlProps) {
  // Current active sub-screen
  // 'menu' | 'trending' | 'category' | 'mobile_brand_select' | 'mobile_brand_detail'
  const [currentScreen, setCurrentScreen] = useState<'menu' | 'trending' | 'category' | 'mobile_brand_select' | 'mobile_brand_detail'>('menu');
  
  // Selected category info
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>('');
  
  // Selected brand company Info (for smartphone company views)
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [selectedBrandName, setSelectedBrandName] = useState<string>('');

  // Sorter State lists (all articles + selected order)
  const [allArticlesList, setAllArticlesList] = useState<SorterItem[]>([]);
  const [selectedOrderList, setSelectedOrderList] = useState<SorterItem[]>([]);

  // Sorting / Filtering States
  const [filterType, setFilterType] = useState<'newest' | 'oldest' | 'az' | 'za'>('newest');
  const [categoryFilterValue, setCategoryFilterValue] = useState<string>('all'); // only for Trending Sort
  const [articleSearchText, setArticleSearchText] = useState<string>('');

  // UI status indicators
  const [isLoadingOrder, setIsLoadingOrder] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Drag and Drop tracking index
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // AI assistant visibility state
  const [aiAssistantVisible, setAiAssistantVisible] = useState<boolean>(true);
  const [isUpdatingSettings, setIsUpdatingSettings] = useState<boolean>(false);

  // Load platform settings on mount
  useEffect(() => {
    async function loadSettings() {
      try {
        console.log('[SorterControl] Fetching platform settings from Supabase...');
        const { data, error } = await supabase
          .from('platform_settings')
          .select('*')
          .eq('key', 'ai_assistant_visible')
          .single();

        if (error) {
          console.warn('[SorterControl] Could not fetch setting from database, falling back to local storage setting:', error.message);
          // Check local storage fallback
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
      console.log(`[SorterControl] Toggling AI assistant visibility to: ${nextValue}`);
      
      // Update Supabase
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

      // Update state & client-side cache
      setAiAssistantVisible(nextValue);
      localStorage.setItem('aidellex_ai_assistant_visible', String(nextValue));
      
      // Dispatch custom window event to notify other components instantly without refreshing!
      window.dispatchEvent(new Event('aidellex_settings_updated'));
      
      triggerNotification(`AI Assistant is now successfully ${nextValue ? 'VISIBLE (ON)' : 'HIDDEN (OFF)'} in public sections!`, 'success');
    } catch (e: any) {
      console.error('[SorterControl] Failed to update toggle in database:', e);
      // Fallback update on local state to keep UI working
      setAiAssistantVisible(nextValue);
      localStorage.setItem('aidellex_ai_assistant_visible', String(nextValue));
      window.dispatchEvent(new Event('aidellex_settings_updated'));
      
      triggerNotification(`Saved to browser cache only. (Paste the provided SQL into your Supabase SQL editor to enable database storage): ${e.message}`, 'info');
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  // Initialize and load articles list values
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

  // Show self-destructing custom notification banner
  const triggerNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 5000);
  };

  // --- RENDERING MANAGEMENT DECK CARDS ---
  const menuCards = [
    { id: 'trending', name: 'Trending Sort', subtitle: 'Homepage slider matrix', icon: Flame, color: 'text-rose-400 border-rose-500/10 hover:border-rose-500/30' },
    { id: 'ai-intel', name: 'AI Intelligence', categoryId: 'ai', categoryName: 'AI Intelligence', subtitle: 'AI tools and networks', icon: Cpu, color: 'text-purple-400 border-purple-500/10 hover:border-purple-500/30' },
    { id: 'future-tech', name: 'Future Tech', categoryId: 'tech', categoryName: 'Future Tech', subtitle: 'R-TC superconductivity', icon: Laptop, color: 'text-blue-400 border-blue-500/10 hover:border-blue-500/30' },
    { id: 'mobile-tech', name: 'Mobiles || Tech', categoryId: 'smart-phones', categoryName: 'MOBILES || TECH', subtitle: 'Smartphone custom registry', icon: Smartphone, color: 'text-cyan-400 border-cyan-500/10 hover:border-cyan-500/30' },
    { id: 'crypto', name: 'Crypto Currency', categoryId: 'crypto', categoryName: 'Crypto Currency', subtitle: 'High frequency ledger updates', icon: TrendingUp, color: 'text-orange-400 border-orange-500/10 hover:border-orange-500/30' },
    { id: 'business_2026', name: '2026 Business', categoryId: 'business_2026', categoryName: '2026 Business', subtitle: 'Market strategies & predictions', icon: Globe, color: 'text-cyan-400 border-cyan-500/10 hover:border-cyan-500/30' },
    { id: 'genz_earning', name: 'GenZ Earning', categoryId: 'genz_earning', categoryName: 'GenZ Earning', subtitle: 'Online income multipliers', icon: Zap, color: 'text-amber-400 border-amber-500/10 hover:border-amber-500/30' },
    { id: 'investment', name: 'Investment', categoryId: 'investment', categoryName: 'Investment', subtitle: 'Liquid capital portfolios', icon: Wallet, color: 'text-teal-400 border-teal-500/10 hover:border-teal-500/30' },
    { id: 'india_education', name: 'India Education System', categoryId: 'india_education', categoryName: 'India Education System', subtitle: 'Neurological learning hubs', icon: GraduationCap, color: 'text-indigo-400 border-indigo-500/10 hover:border-indigo-500/30' },
    { id: 'ai_careers', name: 'AI Careers', categoryId: 'ai_careers', categoryName: 'AI Careers', subtitle: 'Prompting and orchestrations', icon: Brain, color: 'text-fuchsia-400 border-fuchsia-500/10 hover:border-fuchsia-500/30' },
    { id: 'online_income', name: 'Online Income', categoryId: 'online_income', categoryName: 'Online Income', subtitle: 'Affiliate stream dashboards', icon: Laptop, color: 'text-sky-400 border-sky-500/10 hover:border-sky-500/30' },
  ];

  // --- SMARTPHONE COMPANIES (8 Default Brands) ---
  const mobileCompanies = [
    { id: 'apple', name: 'APPLE', tagline: 'Apple Hardware', image: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80' },
    { id: 'samsung', name: 'SAMSUNG', tagline: 'Galaxy AI Systems', image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&auto=format&fit=crop&q=80' },
    { id: 'google-pixel', name: 'GOOGLE PIXEL', tagline: 'Google AI Tensor', image: 'https://images.unsplash.com/photo-1565630916779-e303be97b6f5?w=400&auto=format&fit=crop&q=80' },
    { id: 'oneplus', name: 'ONEPLUS', tagline: 'High Frame Gaming', image: 'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=400&auto=format&fit=crop&q=80' },
    { id: 'vivo', name: 'VIVO', tagline: 'Professional ZEISS Camera', image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&auto=format&fit=crop&q=80' },
    { id: 'xiaomi', name: 'XIAOMI', tagline: 'HyperOS Integration', image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=80' },
    { id: 'oppo', name: 'OPPO', tagline: 'Optics Master Class', image: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&auto=format&fit=crop&q=80' },
    { id: 'realme', name: 'REALME', tagline: 'Speed Charging systems', image: 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80' },
  ];

  const handleCardClick = async (card: typeof menuCards[0]) => {
    // Reset search counters and filter values
    setArticleSearchText('');
    setCategoryFilterValue('all');
    setFilterType('newest');

    if (card.id === 'trending') {
      setIsLoadingOrder(true);
      setCurrentScreen('trending');
      try {
        const orderIds = await getTrendingArticlesOrder();
        // Resolve order objects sequentially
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

  // --- SELECTION UTILITY FOR TRENDING ---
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

  // --- SAVE MECHANISM ---
  const handleSaveOrder = async () => {
    setIsSaving(true);
    const orderedIds = selectedOrderList.map(x => x.id);
    try {
      if (currentScreen === 'trending') {
        await saveTrendingArticlesOrder(orderedIds);
        triggerNotification('Trending Homepage articles order synchronized successfully to Supabase!');
      } else if (currentScreen === 'category') {
        const catSlug = getCategorySlug(selectedCategoryId);
        await saveCategoryArticlesOrder(catSlug, orderedIds);
        triggerNotification(`Category [${selectedCategoryName}] priority order synchronized successfully!`);
      } else if (currentScreen === 'mobile_brand_detail') {
        await saveCompanyArticlesOrder(selectedBrandId, orderedIds);
        triggerNotification(`SmartPhones [${selectedBrandName}] company articles priority synchronized!`);
      }

      if (onRefreshAll) {
        onRefreshAll();
      }
    } catch (err: any) {
      console.error('Failed to persist sorting configurations:', err);
      triggerNotification(`Supabase write pipeline blocked: ${err.message}`, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // --- HELPER FILTER RESOLVERS ---
  // Apply sorting rules (alphabetical or chronological)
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

  // Apply search query filters
  const applySearchFilters = (items: SorterItem[]) => {
    if (!articleSearchText) return items;
    const query = articleSearchText.toLowerCase();
    return items.filter(x => 
      x.title.toLowerCase().includes(query) || 
      x.category.toLowerCase().includes(query)
    );
  };

  // Resolve grid selection of all available candidate articles
  const getCandidateArticles = () => {
    let list = [...allArticlesList];

    if (currentScreen === 'trending') {
      // Allow category restriction filter for trending choices
      if (categoryFilterValue !== 'all') {
        list = list.filter(item => {
          const itemCatSlug = getCategorySlug(item.category);
          return itemCatSlug === categoryFilterValue || item.category.toLowerCase() === categoryFilterValue;
        });
      }
    } else if (currentScreen === 'category') {
      // ONLY category items are shown
      list = list.filter(item => {
        const targetSlug = getCategorySlug(selectedCategoryId);
        const itemSlug = getCategorySlug(item.category);
        
        // Match specific rules or master rules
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
      // ONLY smartphones items resolved search match on activeBrandId
      list = list.filter(item => {
        const brand = getArticleBrand(item);
        return brand === selectedBrandId;
      });
    }

    return applySortRules(applySearchFilters(list));
  };

  // Move items in priority list manually via index swaps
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
    <div className="w-full space-y-6 text-left animate-fade-in relative z-10" id="admin-sorter-matrix">
      
      {/* Top Banner Alert / Notification Banner */}
      {notification && (
        <div className={`p-4 rounded-xl flex items-center justify-between border select-none transition-all duration-300 ${
          notification.type === 'success' 
            ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400' 
            : notification.type === 'error'
              ? 'bg-rose-950/40 border-rose-500/20 text-rose-400'
              : 'bg-cyan-950/40 border-cyan-500/20 text-cyan-400'
        }`}>
          <div className="flex items-center gap-2.5">
            <Info className="h-4 w-4 animate-bounce" />
            <span className="text-xs font-mono uppercase tracking-wide font-bold">{notification.message}</span>
          </div>
          <button 
            onClick={() => setNotification(null)}
            className="text-zinc-400 hover:text-white transition-colors"
          >
            <span className="text-xs uppercase font-mono cursor-pointer">&times; Dismiss</span>
          </button>
        </div>
      )}

      {/* RENDER SCREEN 1: CATEGORIES SELECTOR GRID MENU */}
      {currentScreen === 'menu' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 bg-amber-950/45 border border-amber-500/20 px-3 py-1 rounded-full text-[10px] font-mono uppercase text-amber-400 font-bold select-none leading-none">
              <SlidersHorizontal className="h-3 w-3 text-amber-400" />
              <span>CONTENT COORDINATION SYSTEM // ACTIVE</span>
            </div>
            <h2 className="font-display font-black text-2.5xl text-white tracking-tight uppercase font-extrabold">Sorter Control Dashboard</h2>
            <p className="text-xs text-zinc-500 leading-relaxed font-sans">
              Choose a page segment or category below to customize the priority and visual layout order of your articles. All custom prioritization metrics load live programmatically from Supabase.
            </p>
          </div>

          {/* TWO-COLUMN OWNER CONTROLS ROW */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* LEFT CARD: AI Visibility Owner settings control card */}
            <div className="p-4 bg-gradient-to-r from-zinc-950 via-[#0a0f1d] to-zinc-950 border border-cyan-500/15 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-[120px] h-[120px] bg-cyan-500/5 blur-[40px] pointer-events-none rounded-full" />
              <div className="absolute bottom-0 left-0 w-[120px] h-[120px] bg-purple-500/5 blur-[40px] pointer-events-none rounded-full" />
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />
              
              <div className="flex items-start gap-3 z-10 text-left">
                <div className="p-2.5 bg-zinc-900/80 border border-zinc-805 rounded-xl shrink-0 mt-0.5">
                  <Brain className={`h-55 w-55 transition-all duration-500 ${aiAssistantVisible ? 'text-cyan-400 rotate-6 animate-pulse' : 'text-zinc-650'}`} />
                </div>
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-black text-[12px] text-white uppercase tracking-wider">AI Assistant Switch</span>
                    <span className={`px-1.5 py-0.5 rounded-full text-[7px] font-mono font-bold uppercase tracking-widest leading-none ${
                      aiAssistantVisible 
                        ? 'bg-cyan-950/50 border border-cyan-500/20 text-cyan-400' 
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-550'
                    }`}>
                      {aiAssistantVisible ? 'Visible' : 'Hidden'}
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-450 leading-relaxed font-sans max-w-xs">
                    Toggle visibility of <strong>Aidellex AI Assistant</strong> globally across the Contact us page.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleAiAssistant}
                disabled={isUpdatingSettings}
                className={`shrink-0 w-full sm:w-auto px-4 py-2 rounded-xl text-[9px] font-mono font-bold uppercase tracking-widest transition-all duration-300 relative flex items-center justify-center gap-1.5 border cursor-pointer select-none z-10 ${
                  aiAssistantVisible
                    ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white border-cyan-500/30 hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] active:scale-95'
                    : 'bg-zinc-900 text-zinc-400 border-zinc-850 hover:bg-zinc-850 hover:text-zinc-200'
                }`}
              >
                {isUpdatingSettings ? (
                  <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                ) : aiAssistantVisible ? (
                  <Zap className="h-2.5 w-2.5 text-cyan-100" />
                ) : (
                  <Zap className="h-2.5 w-2.5 text-zinc-500" />
                )}
                <span>{isUpdatingSettings ? 'Saving...' : aiAssistantVisible ? 'Hide' : 'Show'}</span>
              </button>
            </div>

            {/* RIGHT CARD: FAQ Management Access Control */}
            <div className="p-4 bg-gradient-to-r from-zinc-950 via-[#0d091e] to-zinc-950 border border-purple-500/15 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-[120px] h-[120px] bg-purple-500/5 blur-[40px] pointer-events-none rounded-full" />
              <div className="absolute bottom-0 left-0 w-[120px] h-[120px] bg-cyan-500/5 blur-[40px] pointer-events-none rounded-full" />
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-purple-500/20 to-transparent" />

              <div className="flex items-start gap-3 z-10 text-left">
                <div className="p-2.5 bg-zinc-900/80 border border-zinc-805 rounded-xl shrink-0 mt-0.5">
                  <HelpCircle className="h-5.5 w-5.5 text-purple-400 animate-pulse" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-black text-[12px] text-white uppercase tracking-wider">FAQ Management</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[7px] font-mono font-bold uppercase tracking-widest leading-none bg-purple-950/50 border border-purple-500/20 text-purple-400">
                      Settings Core
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-450 leading-relaxed font-sans max-w-xs">
                    Manage website FAQs displayed across public pages with active drag-and-drop.
                  </p>
                </div>
              </div>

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
                className="shrink-0 w-full sm:w-auto px-4 py-2 rounded-xl text-[9px] font-mono font-bold uppercase tracking-widest transition-all duration-300 relative flex items-center justify-center gap-1.5 border cursor-pointer select-none bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-500/30 hover:shadow-[0_0_15px_rgba(168,85,247,0.3)] active:scale-95 z-10"
              >
                <Plus className="h-3 w-3 text-purple-100" />
                <span>Add FAQ</span>
              </button>
            </div>

          </div>

          {/* Bento list grid layout of 11 management cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {menuCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  onClick={() => handleCardClick(card)}
                  className={`group relative overflow-hidden text-left bg-zinc-950/80 hover:bg-zinc-900/40 border p-5 rounded-2.5xl transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between h-[135px] ${card.color}`}
                >
                  {/* Subtle inner radial gradient shadow */}
                  <div className="absolute -right-6 -bottom-6 h-20 w-20 bg-white/[0.01] rounded-full blur-2xl group-hover:scale-125 transition-transform duration-550" />
                  
                  <div className="flex items-start justify-between w-full">
                    <div className="p-3 bg-zinc-900/60 border border-zinc-850/60 rounded-xl group-hover:bg-zinc-800/40 transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-650 font-bold group-hover:text-zinc-500">
                      INDEX #0{idx + 1}
                    </span>
                  </div>

                  <div className="space-y-0.5 text-left pt-3">
                    <h4 className="font-display font-bold text-[14px] text-white group-hover:text-amber-300 transition-colors leading-tight uppercase font-medium">
                      {card.name}
                    </h4>
                    <p className="text-[10px] text-zinc-500 leading-tight font-sans overflow-hidden text-ellipsis whitespace-nowrap max-w-[210px]">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* RENDER SCREEN 2: MOBILE BRANDS MENU SELECT */}
      {currentScreen === 'mobile_brand_select' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-900 pb-4">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setCurrentScreen('menu')}
                className="p-2.5 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-all cursor-pointer mr-1 shadow-sm"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <div>
                <h3 className="font-display font-black text-xl text-white tracking-tight leading-none uppercase">Smartphone Companies Directory</h3>
                <p className="text-[10px] text-zinc-500 font-sans mt-1">Select a manufacturing core to customize specific smartphone catalogs</p>
              </div>
            </div>
            <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest border border-cyan-500/20 bg-cyan-950/25 px-2.5 py-1 rounded-full font-bold select-none">
              MOBILES || TECH Special Mode
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 pt-2">
            {mobileCompanies.map((comp) => {
              return (
                <button
                  key={comp.id}
                  onClick={() => handleOpenBrandDetail(comp)}
                  className="group bg-[#0a0a0d] hover:bg-[#0f0f14]/80 border border-zinc-900/80 hover:border-cyan-500/35 rounded-2.5xl overflow-hidden transition-all duration-300 transform hover:-translate-y-1 flex flex-col text-left cursor-pointer h-[240px]"
                >
                  {/* Image banner aspect wrapper */}
                  <div className="w-full h-24 bg-zinc-950 relative overflow-hidden border-b border-zinc-900 select-none">
                    <img 
                      src={comp.image} 
                      alt={comp.name} 
                      className="w-full h-full object-cover opacity-60 group-hover:scale-105 group-hover:opacity-85 transition-all duration-550"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
                  </div>

                  <div className="p-4 flex flex-col justify-between flex-1">
                    <div className="space-y-1">
                      <h4 className="font-display font-black text-md text-white tracking-tight uppercase group-hover:text-cyan-400 transition-colors">
                        {comp.name} Company
                      </h4>
                      <p className="text-[10px] text-zinc-500 leading-tight font-sans italic">
                        {comp.tagline}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between pt-2 border-t border-zinc-950 text-[10px] font-mono text-zinc-400 mt-2">
                      <span className="uppercase tracking-widest text-[#06b6d4]">MANAGE BRAND</span>
                      <ChevronRight className="h-3.5 w-3.5 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* RENDER SCREEN 3, 4, 5: MAIN SORTER GRID PANES */}
      {(currentScreen === 'trending' || currentScreen === 'category' || currentScreen === 'mobile_brand_detail') && (
        <div className="space-y-6">
          
          {/* Dashboard Header Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => {
                  if (currentScreen === 'mobile_brand_detail') {
                    setCurrentScreen('mobile_brand_select');
                  } else {
                    setCurrentScreen('menu');
                  }
                }}
                className="p-2.5 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-all cursor-pointer ring-offset-zinc-900 shadow-sm"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <div>
                <h3 className="font-display font-black text-xl text-white tracking-tight uppercase flex items-center gap-2">
                  {currentScreen === 'trending' && 'Trending Sort Management'}
                  {currentScreen === 'category' && `${selectedCategoryName} Page Sorter`}
                  {currentScreen === 'mobile_brand_detail' && `${selectedBrandName} Company Articles Sorter`}
                </h3>
                <p className="text-[10px] text-zinc-550 font-sans mt-0.5">
                  {currentScreen === 'trending' && 'Click articles below to assign them to Trending list, then drag and drop to configure display sequence.'}
                  {currentScreen === 'category' && `Drag and drop cards below to customize exact reading priority for ${selectedCategoryName} categories.`}
                  {currentScreen === 'mobile_brand_detail' && `Customize which articles display first for ${selectedBrandName} Company smartphone files.`}
                </p>
              </div>
            </div>

            {/* Persistence & Sync Controller Buttons */}
            <div className="flex items-center gap-2.5 self-start md:self-center select-none">
              <button
                onClick={handleSaveOrder}
                disabled={isSaving}
                className="px-4.5 py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 disabled:from-zinc-800 disabled:to-zinc-800 text-white rounded-xl text-xs font-mono uppercase tracking-wider font-extrabold transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/5 hover:shadow-amber-500/15"
              >
                {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                {isSaving ? 'Synchronizing...' : 'Save Changes'}
              </button>
            </div>
          </div>

          {/* ACTIVE DRAG-AND-DROP ORDER BOARD */}
          <div className="bg-[#08080b] border border-zinc-905 rounded-3xl p-5 md:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <div className="flex items-center gap-2 text-zinc-300">
                <GripVertical className="h-4 w-4 animate-pulse text-amber-500" />
                <h4 className="font-display font-bold text-xs uppercase tracking-widest text-[#f59e0b] font-extrabold select-none">
                  Active Display Priority List ({selectedOrderList.length} articles)
                </h4>
              </div>
              <p className="text-[9px] font-mono text-zinc-600 font-bold select-none uppercase">
                ⚙️ Drag elements or use buttons to sort
              </p>
            </div>

            {isLoadingOrder ? (
              <div className="py-12 text-center text-zinc-550 font-mono text-xs animate-pulse select-none flex flex-col items-center gap-2">
                <RefreshCw className="h-5 w-5 animate-spin text-amber-500" />
                <span>Loading display configurations from Supabase nodes...</span>
              </div>
            ) : selectedOrderList.length === 0 ? (
              <div className="py-10 border border-dashed border-zinc-850 rounded-2xl flex flex-col items-center justify-center text-center p-6 space-y-2 text-zinc-500">
                <AlertCircle className="h-6 w-6 text-zinc-650" />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-zinc-400">Empty Display Queue</p>
                  <p className="text-[10px] text-zinc-550 max-w-sm">
                    {currentScreen === 'trending' 
                      ? 'No trending entries specified. Select articles below with "add" checkbox triggers to build custom boards.' 
                      : 'All articles in this section currently follow chronological fallback order. Use drag filters to rearrange priority.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1.5 custom-scrollbar">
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
                      className={`flex items-center justify-between p-2.5 bg-zinc-950 border rounded-xl hover:border-zinc-800 transition-all text-left ${
                        isDragged ? 'opacity-30 border-dashed border-amber-500/40 bg-zinc-900' : 'border-zinc-900'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Drag Handle & Ordering Indicator */}
                        <div className="flex items-center gap-1.5 shrink-0 select-none">
                          <span className="cursor-grab p-1 text-zinc-650 hover:text-zinc-400">
                            <GripVertical className="h-4 w-4" />
                          </span>
                          <span className="w-5 h-5 rounded-full bg-zinc-900 text-[10px] font-mono text-zinc-440 font-bold flex items-center justify-center border border-zinc-800">
                            {index + 1}
                          </span>
                        </div>

                        {/* Article Banner image */}
                        <img 
                          src={item.thumbnail} 
                          alt="thumbnail" 
                          className="w-10 h-10 object-cover rounded-lg bg-zinc-900 border border-zinc-900 shrink-0 select-none"
                          referrerPolicy="no-referrer"
                        />
                        
                        <div className="min-w-0">
                          <h5 className="font-sans text-[12px] font-semibold text-zinc-100 truncate max-w-lg leading-snug">
                            {item.title}
                          </h5>
                          <div className="flex items-center gap-2 mt-0.5 text-[9px] font-mono uppercase text-zinc-550 select-none">
                            <span className="text-[#a855f7] font-bold">{item.category}</span>
                            <span>&bull;</span>
                            <span>Views: {item.views}</span>
                          </div>
                        </div>
                      </div>

                      {/* Moving Controls Buttons / Fast-Action triggers */}
                      <div className="flex items-center gap-1 shrink-0 select-none">
                        <button
                          onClick={() => handleMoveOrderItem(index, 'up')}
                          disabled={index === 0}
                          className="p-1 px-[5px] bg-zinc-900 border border-zinc-850 hover:border-zinc-750 text-zinc-400 hover:text-white rounded disabled:opacity-20 cursor-pointer"
                        >
                          &uarr;
                        </button>
                        <button
                          onClick={() => handleMoveOrderItem(index, 'down')}
                          disabled={index === selectedOrderList.length - 1}
                          className="p-1 px-[5px] bg-zinc-900 border border-zinc-850 hover:border-zinc-750 text-zinc-400 hover:text-white rounded disabled:opacity-20 cursor-pointer"
                        >
                          &darr;
                        </button>
                        {currentScreen === 'trending' && (
                          <button
                            onClick={() => handleToggleSelectTrending(item)}
                            className="p-1 text-xs text-rose-500 hover:text-rose-400 font-mono ml-2.5 cursor-pointer uppercase font-bold"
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

          {/* LOWER DECK: CANDIDATE SELECTOR OR PRIORITY ARRAYS GIRD */}
          <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-5 md:p-6 space-y-4">
            
            {/* Filter and Search Bar controller for Candidate list */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-zinc-900 pb-4 select-none">
              <h4 className="font-display font-bold text-xs uppercase tracking-widest text-zinc-400 font-bold">
                {currentScreen === 'trending' ? 'Available Editorial Articles Selector' : 'Full Category Articles Catalog List'}
              </h4>

              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto relative z-20">
                {/* Search Bar input */}
                <div className="relative flex-1 sm:w-48">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    value={articleSearchText}
                    onChange={(e) => setArticleSearchText(e.target.value)}
                    placeholder="Search articles..."
                    className="w-full bg-[#0a0a0d] border border-zinc-850 hover:border-zinc-700 focus:border-amber-500 focus:outline-none rounded-xl py-1.5 pl-9 pr-3 text-xs text-white"
                  />
                </div>

                {/* Main Filter Dropdown Selector (Newest, AZ, etc.) */}
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="bg-[#0a0a0d] border border-zinc-850 hover:border-zinc-700 text-zinc-400 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-amber-500 shrink-0 font-mono"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="az">Alphabetic [A-Z]</option>
                  <option value="za">Alphabetic [Z-A]</option>
                </select>

                {/* Dynamic Category filter for Trending selector specifically */}
                {currentScreen === 'trending' && (
                  <select
                    value={categoryFilterValue}
                    onChange={(e) => setCategoryFilterValue(e.target.value)}
                    className="bg-[#0a0a0d] border border-zinc-850 hover:border-zinc-700 text-zinc-400 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-amber-500 shrink-0 font-mono"
                  >
                    <option value="all">All Category Domains</option>
                    <option value="ai-intelligence">AI Intelligence</option>
                    <option value="future-tech">Future Tech</option>
                    <option value="Mobile_Tech">MOBILES || TECH</option>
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

            {/* CANDIDATES ARTICLE FLAT LIST GIRD (Compact 1 Row-Col grids) */}
            {(() => {
              const candidates = getCandidateArticles();
              if (candidates.length === 0) {
                return (
                  <div className="py-12 text-center text-zinc-600 text-xs select-none">
                    No matching candidates found under the specified search parameters.
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {candidates.map((cand) => {
                    // Check if current article is assigned to ordered lists
                    const isSelected = selectedOrderList.some(x => x.id === cand.id);
                    
                    return (
                      <div
                        key={`cand-${cand.id}`}
                        onClick={() => {
                          if (currentScreen === 'trending') {
                            handleToggleSelectTrending(cand);
                          } else {
                            // Category details or brand details -> Clicking adds or toggles from prioritizer lists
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
                        className={`group relative flex flex-col bg-[#07070a] border rounded-2xl overflow-hidden transition-all duration-300 transform hover:scale-[1.02] cursor-pointer text-left focus:outline-none ${
                          isSelected 
                            ? 'border-amber-500 bg-amber-950/5 shadow-[0_0_15px_rgba(245,158,11,0.08)]' 
                            : 'border-zinc-900 hover:border-zinc-800'
                        }`}
                      >
                        {/* Selected overlay indicator badge */}
                        {isSelected && (
                          <div className="absolute top-2 right-2 z-10 p-1 bg-amber-500 text-black rounded-lg shadow-md select-none">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </div>
                        )}

                        {/* Banner thumbnails */}
                        <div className="w-full aspect-[4/3] bg-zinc-950 relative overflow-hidden select-none border-b border-zinc-900">
                          <img 
                            src={cand.thumbnail} 
                            alt={cand.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-550"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        {/* Article parameters listing */}
                        <div className="p-2.5 flex-1 flex flex-col justify-between">
                          <h5 className="font-sans text-[11px] font-bold text-zinc-100 line-clamp-2 leading-snug group-hover:text-amber-200 transition-colors">
                            {cand.title}
                          </h5>
                          <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-zinc-950 text-[8px] font-mono text-zinc-500 uppercase tracking-widest select-none">
                            <span className="truncate max-w-[50px]">{cand.category}</span>
                            <span>INDEX</span>
                          </div>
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
