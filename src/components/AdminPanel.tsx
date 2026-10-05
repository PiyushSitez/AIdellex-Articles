import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Edit3, Trash2, CheckCircle2, ChevronRight, LayoutDashboard, 
  Settings, FileText, Database, Radio, Globe, RefreshCcw, LogOut, ArrowLeft, Eye, UploadCloud, Sparkles,
  Undo, Redo, Users, DollarSign, TrendingUp, BellOff, Activity, Smartphone,
  GripVertical, Save, X, ArrowUp, ArrowDown, Download, Lock, Shield, Laptop, Search, SlidersHorizontal
} from 'lucide-react';
import { Article } from '../types';
import { getSecurityState, saveSecurityState, getAdminSession, terminateAdminSession } from '../data';
import { uploadSupabaseImage, mapArticleToRow } from '../lib/supabaseBlog';
import { getSmartphones, insertSmartphone, updateSmartphone, deleteSmartphone, saveSmartphonesOrder } from '../lib/supabaseSmartphones';
import { supabase } from '../lib/supabase';
import { Smartphone as SmartphoneType } from '../types';
import { AdminGuard } from './AdminGuard';
import { CATEGORIES_LIST, getArticleBrand } from '../categories';
import { prepareHighFidelityHtml } from '../lib/htmlParser';
import SorterControl from './SorterControl';
import BrandingSettings from './BrandingSettings';

interface AdminPanelProps {
  articles: Article[];
  onAddArticle: (article: Article) => void;
  onUpdateArticle: (article: Article) => void;
  onDeleteArticle: (id: string) => void;
  currentPath: string;
  onNavigate: (path: string) => void;
  activeVisitorsCount?: number;
}

export default function AdminPanel({
  articles,
  onAddArticle,
  onUpdateArticle,
  onDeleteArticle,
  currentPath,
  onNavigate,
  activeVisitorsCount: activeVisitorsCountProp
}: AdminPanelProps) {
  // Guard access states
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return getAdminSession().authenticated;
  });

  // Editor states
  const [activeTab, setActiveTab] = useState<'overview' | 'manage' | 'editor' | 'logs' | 'smartphones' | 'data-center' | 'sorter-control' | 'branding'>('overview');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [adminSearchQuery, setAdminSearchQuery] = useState('');

  // Secure data extraction states
  const [dataCenterPin, setDataCenterPin] = useState('');
  const [isDataCenterUnlocked, setIsDataCenterUnlocked] = useState(false);
  const [backupFileDetails, setBackupFileDetails] = useState<{
    date: string;
    articlesCount: number;
    smartphonesCount: number;
    rawArticles: any[];
    rawSmartphones: any[];
  } | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  // Smartphones state
  const [smartphones, setSmartphones] = useState<SmartphoneType[]>([]);
  const [isAddingSmartphone, setIsAddingSmartphone] = useState(false);
  const [isArrangingSmartphones, setIsArrangingSmartphones] = useState(false);
  const [arrangeList, setArrangeList] = useState<SmartphoneType[]>([]);
  const [smartphoneName, setSmartphoneName] = useState('');
  const [smartphoneBrand, setSmartphoneBrand] = useState('apple');
  const [smartphoneHighlight, setSmartphoneHighlight] = useState('');
  const [smartphoneSpecs, setSmartphoneSpecs] = useState('');
  const [smartphoneImage, setSmartphoneImage] = useState('');
  const [isUploadingSmartphoneImage, setIsUploadingSmartphoneImage] = useState(false);
  const [smartphoneDeleteId, setSmartphoneDeleteId] = useState<string | null>(null);
  const [smartphoneDeleteName, setSmartphoneDeleteName] = useState('');
  const [editingSmartphoneId, setEditingSmartphoneId] = useState<string | null>(null);

  // Form input registers
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formCategory, setFormCategory] = useState<string>('ai');
  const [formThumbnail, setFormThumbnail] = useState('https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop');
  const [formAuthorName, setFormAuthorName] = useState('Anjali Desai');
  const [formAuthorAvatar, setFormAuthorAvatar] = useState('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop');
  const [formAuthorRole, setFormAuthorRole] = useState('Principal Intelligence Researcher');
  const [formReadTime, setFormReadTime] = useState('5 min read');
  
  // Custom futuristic states
  const [dragActive, setDragActive] = useState(false);
  const [authorDragActive, setAuthorDragActive] = useState(false);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [isUploadingAuthorAvatar, setIsUploadingAuthorAvatar] = useState(false);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [showStorageGuide, setShowStorageGuide] = useState(false);
  const [deployedArticle, setDeployedArticle] = useState<{title: string, category: string, slug: string} | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteTitle, setDeleteTitle] = useState<string>('');
  const editorRef = useRef<HTMLDivElement>(null);
  
  // Publish / SEO Flags
  const [formTrending, setFormTrending] = useState(false);
  const [formLatest, setFormLatest] = useState(true);
  const [formDraft, setFormDraft] = useState(false);
  const [formNavbarCategories, setFormNavbarCategories] = useState<string[]>([]);
  const [formSelectedSmartphoneBrand, setFormSelectedSmartphoneBrand] = useState<string>('apple');
  const [formProductType, setFormProductType] = useState<string>('smart-phone');
  const [customDeviceTypes, setCustomDeviceTypes] = useState<Array<{ id: string; label: string; borderClass: string }>>(() => {
    const defaults = [
      { id: 'smart-phone', label: 'MOBILE', borderClass: 'border-cyan-500/30 text-cyan-300 bg-cyan-950/20 shadow-[0_0_12px_rgba(6,182,212,0.1)]' },
      { id: 'laptop', label: 'LAPTOP', borderClass: 'border-purple-500/30 text-purple-300 bg-purple-950/20 shadow-[0_0_12px_rgba(168,85,247,0.1)]' },
      { id: 'tablet', label: 'TABLET', borderClass: 'border-teal-500/30 text-teal-300 bg-teal-950/20 shadow-[0_0_12px_rgba(20,184,166,0.1)]' },
      { id: 'led', label: 'LED', borderClass: 'border-emerald-500/30 text-emerald-300 bg-emerald-950/20 shadow-[0_0_12px_rgba(16,185,129,0.1)]' },
      { id: 'tech', label: 'TECH', borderClass: 'border-orange-500/30 text-orange-300 bg-orange-950/20 shadow-[0_0_12px_rgba(249,115,22,0.1)]' },
      { id: 'watch', label: 'WATCH', borderClass: 'border-rose-500/30 text-rose-300 bg-rose-950/20 shadow-[0_0_12px_rgba(244,63,94,0.1)]' }
    ];
    try {
      const saved = localStorage.getItem('aidellex_custom_device_types');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const merged = [...defaults];
          parsed.forEach(p => {
            if (!merged.some(m => m.id === p.id)) {
              merged.push(p);
            }
          });
          return merged;
        }
      }
    } catch (e) {}
    return defaults;
  });
  const [newDeviceInput, setNewDeviceInput] = useState('');
  const [showAddNewDevice, setShowAddNewDevice] = useState(false);

  const handleRegisterCustomDevice = () => {
    const cleanName = newDeviceInput.trim();
    if (!cleanName) return;
    
    const label = cleanName.toUpperCase();
    const id = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (!id) return;

    // Check if duplicate
    if (customDeviceTypes.some(d => d.id === id || d.label === label)) {
      setFormProductType(id);
      setNewDeviceInput('');
      setShowAddNewDevice(false);
      playSpaceChime();
      return;
    }

    // Border classes pool
    const borderClassesPool = [
      'border-indigo-500/30 text-indigo-300 bg-indigo-950/20 shadow-[0_0_12px_rgba(99,102,241,0.1)]',
      'border-rose-500/30 text-rose-300 bg-rose-950/20 shadow-[0_0_12px_rgba(244,63,94,0.1)]',
      'border-cyan-500/30 text-cyan-300 bg-cyan-950/20 shadow-[0_0_12px_rgba(6,182,212,0.1)]',
      'border-purple-500/30 text-purple-300 bg-purple-950/20 shadow-[0_0_12px_rgba(168,85,247,0.1)]',
      'border-teal-500/30 text-teal-300 bg-teal-950/20 shadow-[0_0_12px_rgba(20,184,166,0.1)]',
      'border-emerald-500/30 text-emerald-300 bg-emerald-950/20 shadow-[0_0_12px_rgba(16,185,129,0.1)]',
      'border-orange-500/30 text-orange-300 bg-orange-950/20 shadow-[0_0_12px_rgba(249,115,22,0.1)]'
    ];
    const randomClass = borderClassesPool[customDeviceTypes.length % borderClassesPool.length];

    const newItem = { id, label, borderClass: randomClass };
    const updated = [...customDeviceTypes, newItem];
    setCustomDeviceTypes(updated);
    
    try {
      const defaultsIds = ['smart-phone', 'laptop', 'tablet', 'led', 'tech', 'watch'];
      const customOnly = updated.filter(u => !defaultsIds.includes(u.id));
      localStorage.setItem('aidellex_custom_device_types', JSON.stringify(customOnly));
    } catch (e) {
      console.warn('Could not save custom device types to Localstorage', e);
    }

    setFormProductType(id);
    setNewDeviceInput('');
    setShowAddNewDevice(false);
    playSpaceChime();
  };
  const [brandImages, setBrandImages] = useState<Record<string, string>>(() => {
    const defaults = {
      apple: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80',
      iphone: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80',
      samsung: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&auto=format&fit=crop&q=80',
      vivo: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&auto=format&fit=crop&q=80',
      xiaomi: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=80',
      oneplus: 'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=400&auto=format&fit=crop&q=80',
      realme: 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80',
      oppo: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&auto=format&fit=crop&q=80',
      'google-pixel': 'https://images.unsplash.com/photo-1565630916779-e303be97b6f5?w=400&auto=format&fit=crop&q=80'
    };
    try {
      const found = localStorage.getItem('aidellex_brand_images');
      if (found) {
        return { ...defaults, ...JSON.parse(found) };
      }
    } catch (e) {}
    return defaults;
  });

  const updateBrandImage = (newUrl: string) => {
    setBrandImages(prev => {
      const updated = { ...prev, [formSelectedSmartphoneBrand]: newUrl };
      if (formSelectedSmartphoneBrand === 'apple') {
        updated.iphone = newUrl;
      }
      try {
        localStorage.setItem('aidellex_brand_images', JSON.stringify(updated));
        window.dispatchEvent(new Event('aidellex_brand_images_updated'));
      } catch (e) {}
      return updated;
    });
  };

  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoKeywords, setSeoKeywords] = useState('');

  // Rich Typography configuration state
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg' | 'xl'>('base');
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'justify'>('left');

  // Modern Undo/Redo Engine State Stack
  const [editorHistory, setEditorHistory] = useState<string[]>([]);
  const [editorHistoryIndex, setEditorHistoryIndex] = useState<number>(-1);

  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    h1: false,
    h2: false,
    h3: false,
    p: false,
    blockquote: false,
    pre: false,
    list: false,
    orderedList: false,
    alignLeft: true,
    alignCenter: false,
    alignRight: false,
    fontFamily: 'Inter',
    textColor: '#e4e4e7',
    fontSize: '14px',
    lineHeight: '1.6',
    letterSpacing: '0px',
    textTransform: 'none',
    glow: false,
  });
  
  const [isFontDropdownOpen, setIsFontDropdownOpen] = useState(false);
  const [isColorDropdownOpen, setIsColorDropdownOpen] = useState(false);
  const [customColor, setCustomColor] = useState('#3b82f6');
  
  // Previewing switches
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  
  // Status feedback flags
  const [notification, setNotification] = useState<string | null>(null);

  // Real active visitors state tracking across tabs with BroadcastChannel
  const [activeVisitorsCountState, setActiveVisitorsCountState] = useState<number>(1);
  const activeVisitorsCount = activeVisitorsCountProp !== undefined ? activeVisitorsCountProp : activeVisitorsCountState;
  const setActiveVisitorsCount = setActiveVisitorsCountState;

  // Pulse trigger on visitor count change
  const [triggerPulse, setTriggerPulse] = useState(false);
  const prevCountRef = useRef(activeVisitorsCount);

  useEffect(() => {
    if (activeVisitorsCount !== prevCountRef.current) {
      setTriggerPulse(true);
      const timer = setTimeout(() => {
        setTriggerPulse(false);
      }, 1000);
      prevCountRef.current = activeVisitorsCount;
      return () => clearTimeout(timer);
    }
  }, [activeVisitorsCount]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (typeof BroadcastChannel === 'undefined') return;

    const channel = new BroadcastChannel('aidellex_active_sessions');
    const sessionToken = Math.random().toString(36).substring(7);
    const activeSessions = new Set<string>();
    activeSessions.add(sessionToken);

    const sendPing = () => {
      channel.postMessage({ type: 'ping', session: sessionToken });
    };

    const handleMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'ping') {
        if (!activeSessions.has(e.data.session)) {
          activeSessions.add(e.data.session);
          setActiveVisitorsCount(activeSessions.size);
          channel.postMessage({ type: 'pong', session: sessionToken });
        }
      } else if (e.data && e.data.type === 'pong') {
        if (!activeSessions.has(e.data.session)) {
          activeSessions.add(e.data.session);
          setActiveVisitorsCount(activeSessions.size);
        }
      } else if (e.data && e.data.type === 'unload') {
        activeSessions.delete(e.data.session);
        setActiveVisitorsCount(Math.max(1, activeSessions.size));
      }
    };

    channel.addEventListener('message', handleMessage);

    sendPing();
    const interval = setInterval(sendPing, 3000);

    const handleUnload = () => {
      channel.postMessage({ type: 'unload', session: sessionToken });
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleUnload);
      channel.postMessage({ type: 'unload', session: sessionToken });
      channel.close();
    };
  }, []);

  // Lock body scroll of the browser when delete confirmation modal is showing
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (deleteId) {
      const originalStyle = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalStyle || '';
      };
    }
  }, [deleteId]);

  // Futuristic Custom Dropdown states
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCategoryDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownRef]);

  const selectedCategoryInfo = CATEGORIES_LIST.find(c => c.id === formCategory) || CATEGORIES_LIST[0];

  const getGlowStyles = (theme: string) => {
    switch (theme) {
      case 'purple':
        return {
          glow: 'shadow-[0_0_20px_rgba(168,85,247,0.25)] border-purple-500/40 text-purple-300 bg-purple-950/20',
          hover: 'hover:border-purple-500/30 hover:bg-purple-950/10',
          iconBg: 'bg-purple-950/30 text-purple-400 border-purple-500/20'
        };
      case 'blue':
        return {
          glow: 'shadow-[0_0_20px_rgba(59,130,246,0.25)] border-blue-500/40 text-blue-300 bg-blue-950/20',
          hover: 'hover:border-blue-500/30 hover:bg-blue-950/10',
          iconBg: 'bg-blue-950/30 text-blue-400 border-blue-500/20'
        };
      case 'emerald':
        return {
          glow: 'shadow-[0_0_20px_rgba(16,185,129,0.25)] border-emerald-500/40 text-emerald-300 bg-emerald-950/20',
          hover: 'hover:border-emerald-500/30 hover:bg-emerald-950/10',
          iconBg: 'bg-emerald-950/30 text-emerald-400 border-emerald-500/20'
        };
      case 'pink':
        return {
          glow: 'shadow-[0_0_20px_rgba(236,72,153,0.25)] border-pink-500/40 text-pink-300 bg-pink-950/20',
          hover: 'hover:border-pink-500/30 hover:bg-pink-950/10',
          iconBg: 'bg-pink-950/30 text-pink-400 border-pink-500/20'
        };
      case 'yellow':
        return {
          glow: 'shadow-[0_0_20px_rgba(234,179,8,0.25)] border-yellow-500/40 text-yellow-300 bg-yellow-950/20',
          hover: 'hover:border-yellow-500/30 hover:bg-yellow-950/10',
          iconBg: 'bg-yellow-950/30 text-yellow-500 border-yellow-500/20'
        };
      case 'violet':
        return {
          glow: 'shadow-[0_0_20px_rgba(139,92,246,0.25)] border-violet-500/40 text-violet-300 bg-violet-950/20',
          hover: 'hover:border-violet-500/30 hover:bg-violet-950/10',
          iconBg: 'bg-violet-950/30 text-violet-400 border-violet-500/20'
        };
      case 'orange':
        return {
          glow: 'shadow-[0_0_20px_rgba(249,115,22,0.25)] border-orange-500/40 text-orange-300 bg-orange-950/20',
          hover: 'hover:border-orange-500/30 hover:bg-orange-950/10',
          iconBg: 'bg-orange-950/30 text-orange-400 border-orange-500/20'
        };
      case 'cyan':
        return {
          glow: 'shadow-[0_0_20px_rgba(6,182,212,0.25)] border-cyan-500/40 text-cyan-300 bg-cyan-950/20',
          hover: 'hover:border-cyan-500/30 hover:bg-cyan-950/10',
          iconBg: 'bg-cyan-950/30 text-cyan-400 border-cyan-500/20'
        };
      case 'amber':
        return {
          glow: 'shadow-[0_0_20px_rgba(245,158,11,0.25)] border-amber-500/40 text-amber-300 bg-amber-950/20',
          hover: 'hover:border-amber-500/30 hover:bg-amber-950/10',
          iconBg: 'bg-amber-950/30 text-amber-400 border-amber-500/20'
        };
      case 'teal':
        return {
          glow: 'shadow-[0_0_20px_rgba(20,184,166,0.25)] border-teal-500/40 text-teal-300 bg-teal-950/20',
          hover: 'hover:border-teal-500/30 hover:bg-teal-950/10',
          iconBg: 'bg-teal-950/30 text-teal-400 border-teal-500/20'
        };
      case 'rose':
        return {
          glow: 'shadow-[0_0_20px_rgba(244,63,94,0.25)] border-rose-500/40 text-rose-300 bg-rose-950/20',
          hover: 'hover:border-rose-500/30 hover:bg-rose-950/10',
          iconBg: 'bg-rose-950/30 text-rose-400 border-rose-500/20'
        };
      case 'indigo':
        return {
          glow: 'shadow-[0_0_20px_rgba(99,102,241,0.25)] border-indigo-500/40 text-indigo-305 bg-indigo-950/20',
          hover: 'hover:border-indigo-500/30 hover:bg-indigo-950/10',
          iconBg: 'bg-indigo-950/30 text-indigo-400 border-indigo-500/20'
        };
      case 'fuchsia':
        return {
          glow: 'shadow-[0_0_20px_rgba(217,70,239,0.25)] border-fuchsia-500/40 text-fuchsia-300 bg-fuchsia-950/20',
          hover: 'hover:border-fuchsia-500/30 hover:bg-fuchsia-950/10',
          iconBg: 'bg-fuchsia-950/30 text-fuchsia-400 border-fuchsia-500/20'
        };
      case 'sky':
        return {
          glow: 'shadow-[0_0_20px_rgba(14,165,233,0.25)] border-sky-500/40 text-sky-305 bg-sky-950/20',
          hover: 'hover:border-sky-500/30 hover:bg-sky-950/10',
          iconBg: 'bg-sky-950/30 text-sky-400 border-sky-500/20'
        };
      default:
        return {
          glow: 'shadow-[0_0_20px_rgba(168,85,247,0.25)] border-purple-500/40 text-purple-300 bg-purple-950/20',
          hover: 'hover:border-purple-500/30 hover:bg-purple-950/10',
          iconBg: 'bg-purple-950/30 text-purple-400 border-purple-500/20'
        };
    }
  };

  const getCategoryDetails = (catId: string) => {
    return CATEGORIES_LIST.find(c => c.id === catId.toLowerCase());
  };

  // Auto-redirect unauthorized visits or path mappings
  useEffect(() => {
    const isDashboardPath = currentPath === '/admin-financerevealex/PiyushSharma-Dashboard' || currentPath === '/admin-financerevealex/piyushsharma';
    
    if (isDashboardPath && !isAuthenticated) {
      // Force guard route redirect
      onNavigate('/admin-financerevealex');
    } else if (currentPath === '/admin-financerevealex' && isAuthenticated) {
      // Smooth redirect directly into the Website Visual Editor Dashboard
      onNavigate('/admin-financerevealex/piyushsharma');
    }
  }, [currentPath, isAuthenticated]);

  const triggerNotify = (text: string) => {
    setNotification(text);
    setTimeout(() => setNotification(null), 3000);
  };

  // Pre-fill editor on selecting existing draft
  const handleEditInit = (article: Article) => {
    setSelectedArticleId(article.id);
    setFormTitle(article.title);
    setFormSlug(article.slug);
    setFormSummary(article.summary);
    setFormContent(article.content);
    setFormCategory(article.category);
    setFormThumbnail(article.thumbnail || '');
    setFormAuthorName(article.author?.name || 'Anjali Desai');
    setFormAuthorAvatar(article.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop');
    setFormAuthorRole(article.author?.role || 'Principal Intelligence Researcher');
    setFormReadTime(article.readTime || '6 min read');
    setFormTrending(article.trending || false);
    setFormLatest(article.latest || false);
    setFormDraft(false); // default edited is active
    setFormNavbarCategories(article.navbarCategories || []);
    setSeoTitle(article.seoTitle || article.title);
    setSeoDescription(article.seoDescription || article.summary);
    setSeoKeywords(article.seoKeywords || '');

    // Set brand for smartphone category
    if (article.category === 'smart-phones') {
      let matchedBrand = getArticleBrand(article);
      if (matchedBrand === 'none') {
        matchedBrand = 'apple';
      }
      setFormSelectedSmartphoneBrand(matchedBrand);

      // Set product subtype logic
      let matchedProductType = article.productType;
      if (!matchedProductType) {
        const titleLower = (article.title || '').toLowerCase();
        const seoLower = (article.seoKeywords || '').toLowerCase();
        const slugLower = (article.slug || '').toLowerCase();
        const textToAnalyze = `${titleLower} ${seoLower} ${slugLower}`;
        if (textToAnalyze.includes('laptop') || textToAnalyze.includes('macbook')) {
          matchedProductType = 'laptop';
        } else if (textToAnalyze.includes('ar') || textToAnalyze.includes('vision pro') || textToAnalyze.includes('glass')) {
          matchedProductType = 'ar';
        } else if (textToAnalyze.includes('tablet') || textToAnalyze.includes('ipad') || textToAnalyze.includes('tab')) {
          matchedProductType = 'tablet';
        } else if (textToAnalyze.includes('tech')) {
          matchedProductType = 'tech';
        } else {
          matchedProductType = 'smart-phone';
        }
      }
      setFormProductType(matchedProductType);
    }
    
    // Switch to composer views tab
    setActiveTab('editor');
    triggerNotify(`Loaded core matrix parameters for: ${article.title}`);
  };

  // Synthesize futuristic cosmic success chime
  const playSpaceChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      // Beautiful space age ascending major 7th sweep (Cmaj7 arpeggio)
      const freqs = [261.63, 329.63, 392.00, 493.88, 523.25]; // C4, E4, G4, B4, C5
      freqs.forEach((f, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        const delay = index * 0.08; // staggered arpeggio sweep delay
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + delay + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 1.0);
      });
    } catch (e) {
      console.log("Audio feedback synthesizer unavailable:", e);
    }
  };

  // Build clean automatic slugs on title edits (No Manual Edit required)
  useEffect(() => {
    const generated = formTitle
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
    setFormSlug(generated);
  }, [formTitle]);

  // Sync state to the contentEditable instance
  useEffect(() => {
    if (editorRef.current) {
      if (editorRef.current.innerHTML !== formContent) {
        editorRef.current.innerHTML = formContent;
      }
    }
  }, [selectedArticleId, activeTab]);

  // Selection observer to auto-track formatting active states
  useEffect(() => {
    const handleSelectionChange = () => {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0 && editorRef.current) {
        const range = selection.getRangeAt(0);
        if (editorRef.current.contains(range.startContainer)) {
          updateActiveStates();
        }
      }
    };
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, []);

  // History action triggers & hooks
  const saveToHistory = (newHTML?: string) => {
    if (!editorRef.current) return;
    const html = newHTML !== undefined ? newHTML : editorRef.current.innerHTML;

    setEditorHistory(prev => {
      const sliced = prev.slice(0, editorHistoryIndex + 1);
      if (sliced.length > 0 && sliced[sliced.length - 1] === html) {
        return prev;
      }
      const updated = [...sliced, html];
      setEditorHistoryIndex(updated.length - 1);
      return updated;
    });
  };

  const handleUndo = () => {
    if (editorHistoryIndex > 0) {
      const nextIndex = editorHistoryIndex - 1;
      const html = editorHistory[nextIndex];
      setEditorHistoryIndex(nextIndex);
      if (editorRef.current) {
        editorRef.current.innerHTML = html;
      }
      setFormContent(html);
      setTimeout(() => updateActiveStates(), 10);
      triggerNotify("Undo operation complete");
    }
  };

  const handleRedo = () => {
    if (editorHistoryIndex < editorHistory.length - 1) {
      const nextIndex = editorHistoryIndex + 1;
      const html = editorHistory[nextIndex];
      setEditorHistoryIndex(nextIndex);
      if (editorRef.current) {
        editorRef.current.innerHTML = html;
      }
      setFormContent(html);
      setTimeout(() => updateActiveStates(), 10);
      triggerNotify("Redo operation complete");
    }
  };

  // Stack initializer and event binds
  useEffect(() => {
    if (activeTab === 'editor' && editorRef.current) {
      const currentHTML = editorRef.current.innerHTML || '';
      setEditorHistory([currentHTML]);
      setEditorHistoryIndex(0);
    }
  }, [activeTab, selectedArticleId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'editor') return;
      const isZ = e.key === 'z' || e.key === 'Z';
      const isY = e.key === 'y' || e.key === 'Y';
      
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
        if (isZ) {
          e.preventDefault();
          handleUndo();
        } else if (isY) {
          e.preventDefault();
          handleRedo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && isZ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [editorHistory, editorHistoryIndex, activeTab]);

  const getActiveBlock = (node: Node): HTMLElement | null => {
    let curr: Node | null = node;
    while (curr && curr !== editorRef.current) {
      if (curr.nodeType === Node.ELEMENT_NODE) {
        const tagName = (curr as HTMLElement).tagName.toUpperCase();
        if (['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE', 'PRE'].includes(tagName)) {
          return curr as HTMLElement;
        }
      }
      curr = curr.parentNode;
    }
    return null;
  };

  const selectAllInEditor = () => {
    if (!editorRef.current) return false;
    const selection = window.getSelection();
    if (!selection) return false;
    const range = document.createRange();
    range.selectNodeContents(editorRef.current);
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
  };

  const updateActiveStates = () => {
    const selection = window.getSelection();
    if (!selection || !editorRef.current) return;
    
    let isBold = false;
    let isItalic = false;
    let isUnderline = false;
    let isStrikethrough = false;
    let isH1 = false;
    let isH2 = false;
    let isH3 = false;
    let isP = false;
    let isBlockquote = false;
    let isPre = false;
    let isList = false;
    let isOrderedList = false;
    let isLeft = true;
    let isCenter = false;
    let isRight = false;
    let activeFont = 'Inter';
    let activeColor = '#e4e4e7';
    let sizePx = '14px';
    let heightMultiplier = '1.6';
    let spacingPx = '0px';
    let transform = 'none';
    let hasGlow = false;

    const hasSel = selection.rangeCount > 0 && !selection.getRangeAt(0).collapsed && editorRef.current.contains(selection.getRangeAt(0).commonAncestorContainer);

    if (!hasSel) {
      const style = editorRef.current.style;
      isBold = style.fontWeight === 'bold';
      isItalic = style.fontStyle === 'italic';
      const dec = style.textDecoration || '';
      isUnderline = dec.includes('underline');
      isStrikethrough = dec.includes('line-through');
      
      const align = style.textAlign || 'left';
      isLeft = align === 'left';
      isCenter = align === 'center';
      isRight = align === 'right';

      activeFont = style.fontFamily ? style.fontFamily.replace(/['"]/g, '').split(',')[0] : 'Inter';
      activeColor = style.color || '#e4e4e7';
      sizePx = style.fontSize || '14px';
      heightMultiplier = style.lineHeight || '1.6';
      spacingPx = style.letterSpacing || '0px';
      transform = style.textTransform || 'none';
      hasGlow = !!(style.textShadow && style.textShadow !== 'none');

      const html = editorRef.current.innerHTML.trim();
      if (html.startsWith('<h1') && html.endsWith('</h1>') && !html.includes('</h1><h1')) isH1 = true;
      else if (html.startsWith('<h2') && html.endsWith('</h2>') && !html.includes('</h2><h2')) isH2 = true;
      else if (html.startsWith('<h3') && html.endsWith('</h3>') && !html.includes('</h3><h3')) isH3 = true;
      else if (html.startsWith('<p') && html.endsWith('</p>') && !html.includes('</p><p')) isP = true;
      else if (html.startsWith('<blockquote') && html.endsWith('</blockquote>')) isBlockquote = true;
      else if (html.startsWith('<pre') && html.endsWith('</pre>')) isPre = true;
      else if (html.startsWith('<ul') && html.endsWith('</ul>')) isList = true;
      else if (html.startsWith('<ol') && html.endsWith('</ol>')) isOrderedList = true;
    } else {
      const range = selection.getRangeAt(0);
      const activeBlock = getActiveBlock(range.startContainer);
      if (activeBlock) {
        const tag = activeBlock.tagName.toUpperCase();
        isH1 = tag === 'H1';
        isH2 = tag === 'H2';
        isH3 = tag === 'H3';
        isP = tag === 'P';
        isBlockquote = tag === 'BLOCKQUOTE';
        isPre = tag === 'PRE';
      }

      try {
        isBold = document.queryCommandState('bold');
        isItalic = document.queryCommandState('italic');
        isUnderline = document.queryCommandState('underline');
        isStrikethrough = document.queryCommandState('strikeThrough');
        isLeft = document.queryCommandState('justifyLeft');
        isCenter = document.queryCommandState('justifyCenter');
        isRight = document.queryCommandState('justifyRight');
        isList = document.queryCommandState('insertUnorderedList');
        isOrderedList = document.queryCommandState('insertOrderedList');
      } catch (err) {}

      if (!isLeft && !isCenter && !isRight && activeBlock) {
        const displayStyle = window.getComputedStyle(activeBlock).textAlign;
        isLeft = displayStyle === 'left' || displayStyle === 'start';
        isCenter = displayStyle === 'center';
        isRight = displayStyle === 'right' || displayStyle === 'end';
      }

      if (!isLeft && !isCenter && !isRight) {
        isLeft = true;
      }

      try {
        const targetNode = range.startContainer.nodeType === Node.TEXT_NODE 
          ? range.startContainer.parentNode 
          : range.startContainer;

        if (targetNode && targetNode.nodeType === Node.ELEMENT_NODE) {
          const style = window.getComputedStyle(targetNode as Element);
          activeFont = style.fontFamily.replace(/['"]/g, '').split(',')[0] || 'Inter';
          activeColor = style.color || '#e4e4e7';
          sizePx = style.fontSize || '14px';
          heightMultiplier = style.lineHeight || '1.6';
          spacingPx = style.letterSpacing || '0px';
          transform = style.textTransform || 'none';
          
          const shadow = style.textShadow;
          hasGlow = !!(shadow && shadow !== 'none' && shadow.includes('px'));
        }
      } catch (err) {}
    }

    setActiveFormats({
      bold: isBold,
      italic: isItalic,
      underline: isUnderline,
      strikeThrough: isStrikethrough,
      h1: isH1,
      h2: isH2,
      h3: isH3,
      p: isP,
      blockquote: isBlockquote,
      pre: isPre,
      list: isList,
      orderedList: isOrderedList,
      alignLeft: isLeft,
      alignCenter: isCenter,
      alignRight: isRight,
      fontFamily: activeFont,
      textColor: activeColor,
      fontSize: sizePx,
      lineHeight: heightMultiplier,
      letterSpacing: spacingPx,
      textTransform: transform,
      glow: hasGlow,
    });
  };

  const wrapSelectionInTag = (tagName: string) => {
    const selection = window.getSelection();
    if (!selection || !editorRef.current) return;
    
    saveToHistory();

    const hasSelection = selection.rangeCount > 0 && !selection.getRangeAt(0).collapsed && editorRef.current.contains(selection.getRangeAt(0).commonAncestorContainer);

    if (!hasSelection) {
      selectAllInEditor();
    }

    const range = selection.getRangeAt(0);
    const element = document.createElement(tagName);
    if (tagName.toLowerCase() === 'h1') {
      element.className = 'text-2xl font-black text-white mt-5 mb-3 block font-sans tracking-tight';
    } else if (tagName.toLowerCase() === 'h2') {
      element.className = 'text-xl font-bold text-white mt-4 mb-2 block font-sans tracking-tight';
    } else if (tagName.toLowerCase() === 'h3') {
      element.className = 'text-lg font-semibold text-zinc-200 mt-3 mb-1 block font-sans tracking-tight';
    } else if (tagName.toLowerCase() === 'p') {
      element.className = 'text-sm text-zinc-350 my-2 block leading-relaxed';
    } else if (tagName.toLowerCase() === 'blockquote') {
      element.className = 'border-l-2 border-purple-500 pl-4 my-3 text-zinc-400 italic block';
    } else if (tagName.toLowerCase() === 'pre') {
      element.className = 'bg-zinc-950 border border-zinc-900 p-3 rounded-lg text-xs font-mono my-2 block overflow-x-auto text-cyan-400';
    }
    
    try {
      range.surroundContents(element);
    } catch (e) {
      const contents = range.extractContents();
      element.appendChild(contents);
      range.insertNode(element);
    }
    
    if (!hasSelection) {
      selection.collapseToEnd();
    } else {
      const newRange = document.createRange();
      newRange.selectNodeContents(element);
      selection.removeAllRanges();
      selection.addRange(newRange);
    }
    
    setFormContent(editorRef.current.innerHTML);
    updateActiveStates();
    saveToHistory(editorRef.current.innerHTML);
  };

  const applyCustomStyle = (styles: Record<string, string>) => {
    const selection = window.getSelection();
    if (!selection || !editorRef.current) return;

    saveToHistory();

    const hasSelection = selection.rangeCount > 0 && !selection.getRangeAt(0).collapsed && editorRef.current.contains(selection.getRangeAt(0).commonAncestorContainer);

    if (!hasSelection) {
      selectAllInEditor();
    }

    const range = selection.getRangeAt(0);
    const span = document.createElement('span');
    Object.entries(styles).forEach(([prop, val]) => {
      (span.style as any)[prop] = val;
    });

    try {
      range.surroundContents(span);
    } catch (e) {
      const contents = range.extractContents();
      span.appendChild(contents);
      range.insertNode(span);
    }

    if (!hasSelection) {
      selection.collapseToEnd();
    } else {
      const newRange = document.createRange();
      newRange.selectNodeContents(span);
      selection.removeAllRanges();
      selection.addRange(newRange);
    }

    setFormContent(editorRef.current.innerHTML);
    updateActiveStates();
    saveToHistory(editorRef.current.innerHTML);
  };

  const handleEditorChange = (e: React.FormEvent<HTMLDivElement>) => {
    setFormContent(e.currentTarget.innerHTML);
  };
  
  const handleEditorBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    setFormContent(e.currentTarget.innerHTML);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    
    // Retrieve the text and HTML representations from the clipboard
    const plainText = e.clipboardData.getData('text/plain') || '';
    const htmlData = e.clipboardData.getData('text/html') || '';

    // Robust regex to detect if standard HTML tags are present in plain text (either raw or escaped)
    const commonHtmlPattern = /<([a-z1-6]+)([^>]*?)>|&lt;([a-z1-6]+)([^&]*?)&gt;/i;
    const hasRawHtmlTags = commonHtmlPattern.test(plainText);

    let contentToInsert = '';

    if (hasRawHtmlTags) {
      // Decode any escaped HTML entities like &lt;h2&gt; to <h2>
      let decodedText = plainText;
      if (plainText.includes('&lt;') || plainText.includes('&gt;')) {
        const doc = new DOMParser().parseFromString(plainText, 'text/html');
        decodedText = doc.documentElement.textContent || plainText;
      }
      contentToInsert = decodedText;
    } else if (htmlData) {
      // Use the HTML data if pasting is already in formatted rich HTML
      contentToInsert = htmlData;
    } else {
      // Paste plain text naturally. Turn double newlines into clean paragraphs!
      contentToInsert = plainText
        .split(/\n{2,}/)
        .map(p => p.trim() ? `<p>${p.replace(/\n/g, '<br>')}</p>` : '')
        .filter(Boolean)
        .join('');
    }

    // Modern cleaning and DOM consolidation logic
    const parser = new DOMParser();
    const doc = parser.parseFromString(contentToInsert, 'text/html');
    
    // Clean up unwanted inline styling elements while fully supporting custom HTML tables, specs, and alignments
    const sanitizeAndClean = (root: Node) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
      let currentNode = walker.nextNode() as HTMLElement | null;
      
      while (currentNode) {
        // Remove tracking attributes used by old platforms or external editor telemetry
        currentNode.removeAttribute('data-attrs');
        currentNode.removeAttribute('data-id');
        
        // Avoid stripping custom styles & classes entirely.
        // Instead, clean up Microsoft Word intrusive formatting attributes while keeping responsive grids, specs, tables, flex classes, etc.
        const cAttr = currentNode.getAttribute('class');
        if (cAttr && (cAttr.startsWith('Mso') || cAttr.includes('Apple-'))) {
          currentNode.removeAttribute('class');
        }
        
        const sAttr = currentNode.getAttribute('style');
        if (sAttr && (sAttr.includes('mso-') || sAttr.includes('font-family:'))) {
          // Keep text-align, background, color, borders, padding and flex box layouts, discard Word's font family limits
          const prevAlign = currentNode.style.textAlign;
          const prevBg = currentNode.style.backgroundColor || currentNode.style.background;
          const prevColor = currentNode.style.color;
          const prevPadding = currentNode.style.padding;
          const prevMargin = currentNode.style.margin;
          const prevBorder = currentNode.style.border;
          const prevBorderRadius = currentNode.style.borderRadius;
          const prevWidth = currentNode.style.width;
          const prevHeight = currentNode.style.height;
          const prevDisplay = currentNode.style.display;
          
          currentNode.removeAttribute('style');
          
          if (prevAlign) currentNode.style.textAlign = prevAlign;
          if (prevBg) currentNode.style.background = prevBg;
          if (prevColor) currentNode.style.color = prevColor;
          if (prevPadding) currentNode.style.padding = prevPadding;
          if (prevMargin) currentNode.style.margin = prevMargin;
          if (prevBorder) currentNode.style.border = prevBorder;
          if (prevBorderRadius) currentNode.style.borderRadius = prevBorderRadius;
          if (prevWidth) currentNode.style.width = prevWidth;
          if (prevHeight) currentNode.style.height = prevHeight;
          if (prevDisplay) currentNode.style.display = prevDisplay;
        }
        
        // Transform archaic inline styling elements
        const tag = currentNode.tagName.toLowerCase();
        if (tag === 'font') {
          const span = document.createElement('span');
          span.innerHTML = currentNode.innerHTML;
          currentNode.replaceWith(span);
        }
        
        currentNode = walker.nextNode() as HTMLElement | null;
      }
    };
    
    sanitizeAndClean(doc.body);
    
    // Extract nodes from the cleaned body to insert
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      
      const fragment = document.createDocumentFragment();
      let lastNode: Node | null = null;
      
      while (doc.body.firstChild) {
        lastNode = doc.body.firstChild;
        fragment.appendChild(lastNode);
      }
      
      range.insertNode(fragment);
      
      // Focus and reposition cursor at the end of the newly pasted block
      if (lastNode) {
        const newRange = document.createRange();
        newRange.setStartAfter(lastNode);
        newRange.collapse(true);
        selection.removeAllRanges();
        selection.addRange(newRange);
      }
    }

    // Sync state values with reactive updates instantly
    if (editorRef.current) {
      const htmlValue = editorRef.current.innerHTML;
      setFormContent(htmlValue);
      saveToHistory(htmlValue);
      updateActiveStates();
    }
  };

  const handleFormat = (command: string, value: string = '') => {
    const selection = window.getSelection();
    if (!selection || !editorRef.current) return;

    saveToHistory();

    const hasSelection = selection.rangeCount > 0 && !selection.getRangeAt(0).collapsed && editorRef.current.contains(selection.getRangeAt(0).commonAncestorContainer);

    if (command === 'formatBlock' && (value === 'blockquote' || value === 'pre')) {
      wrapSelectionInTag(value);
      return;
    }

    if (!hasSelection) {
      selectAllInEditor();
    }

    document.execCommand(command, false, value);

    if (!hasSelection) {
      selection.collapseToEnd();
    }

    setFormContent(editorRef.current.innerHTML);
    updateActiveStates();
    saveToHistory(editorRef.current.innerHTML);
  };

  const handleHeading = (tag: string) => {
    wrapSelectionInTag(tag);
  };

  const handleAlignment = (align: 'left' | 'center' | 'right') => {
    const selection = window.getSelection();
    if (!selection || !editorRef.current) return;

    saveToHistory();

    const hasSelection = selection.rangeCount > 0 && !selection.getRangeAt(0).collapsed && editorRef.current.contains(selection.getRangeAt(0).commonAncestorContainer);

    if (!hasSelection) {
      selectAllInEditor();
    }

    if (align === 'left') document.execCommand('justifyLeft', false);
    if (align === 'center') document.execCommand('justifyCenter', false);
    if (align === 'right') document.execCommand('justifyRight', false);
    
    setTextAlign(align === 'right' ? 'justify' : align);

    if (!hasSelection) {
      selection.collapseToEnd();
    }

    setFormContent(editorRef.current.innerHTML);
    updateActiveStates();
    saveToHistory(editorRef.current.innerHTML);
  };

  // Image Upload File Handlers
  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      triggerNotify("ERROR: Please upload an image format asset.");
      return;
    }
    setIsUploadingThumbnail(true);
    triggerNotify("UPLOADING: Core asset streaming to Supabase Storage...");
    try {
      const url = await uploadSupabaseImage(file, 'article-images');
      setFormThumbnail(url);
      triggerNotify("SUCCESS: Hero featured image stored permanently.");
    } catch (err: any) {
      console.error("Featured image upload failed:", err);
      setShowStorageGuide(true);
      triggerNotify(`STORAGE REQUIRED: Please configure the 'article-images' public bucket.`);
      
      // Fallback
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result && typeof e.target.result === 'string') {
          setFormThumbnail(e.target.result);
          triggerNotify("FALLBACK ACTIVE: Preview loaded using high-capacity transient stream.");
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingThumbnail(false);
    }
  };

  const handleAuthorAvatarFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      triggerNotify("ERROR: Please upload an image format asset.");
      return;
    }
    setIsUploadingAuthorAvatar(true);
    triggerNotify("UPLOADING: Author profile streaming to Supabase Storage...");
    try {
      const url = await uploadSupabaseImage(file, 'author-images');
      setFormAuthorAvatar(url);
      triggerNotify("SUCCESS: Author profile picture stored permanently.");
    } catch (err: any) {
      console.error("Author avatar upload failed:", err);
      setShowStorageGuide(true);
      triggerNotify(`STORAGE REQUIRED: Please configure the 'author-images' public bucket.`);
      
      // Fallback
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result && typeof e.target.result === 'string') {
          setFormAuthorAvatar(e.target.result);
          triggerNotify("FALLBACK ACTIVE: Preview loaded using high-capacity transient stream.");
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingAuthorAvatar(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleImageFile(e.target.files[0]);
    }
  };

  const handleAuthorDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setAuthorDragActive(true);
    } else if (e.type === "dragleave") {
      setAuthorDragActive(false);
    }
  };

  const handleAuthorDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setAuthorDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleAuthorAvatarFile(e.dataTransfer.files[0]);
    }
  };

  const handleAuthorFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleAuthorAvatarFile(e.target.files[0]);
    }
  };

  const handleCreateNewInit = () => {
    setSelectedArticleId(null);
    setFormTitle('');
    setFormSlug('');
    setFormSummary('');
    setFormContent(
      `<h2>Future Pulse Intelligence Node Briefing</h2>\n<p>Start composing your premium publication briefing. Use standard formatting helpers, type naturally or select text to apply visual styles instantly.</p>\n\n<blockquote>This represents a premium breakout highlight note. Spacing, alignment, and layouts can be previewed live on the right side pane.</blockquote>`
    );
    setFormCategory('ai');
    setFormSelectedSmartphoneBrand('apple');
    setFormProductType('smart-phone');
    setFormThumbnail('https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop');
    setFormAuthorName('Anjali Desai');
    setFormAuthorAvatar('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop');
    setFormAuthorRole('Principal Intelligence Researcher');
    setFormReadTime('5 min read');
    setFormTrending(false);
    setFormLatest(true);
    setFormNavbarCategories([]);
    setSeoTitle('');
    setSeoDescription('');
    setSeoKeywords('');
    
    setActiveTab('editor');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formContent) {
      triggerNotify("CRITICAL ERROR: Briefing Title & Content cannot be empty.");
      return;
    }

    let finalSeoKeywords = seoKeywords || '';
    if (formCategory === 'smart-phones' && formSelectedSmartphoneBrand) {
      const activeBrand = formSelectedSmartphoneBrand.toLowerCase().trim();
      
      // Split keywords to process elements cleanly
      let words = finalSeoKeywords
        .split(/[,\s]+/)
        .map(w => w.trim())
        .filter(Boolean);

      // Filter out any existing explicit "brand_" pre-fixed tags (stale tags)
      words = words.filter(w => !w.toLowerCase().startsWith('brand_'));

      // Clean competing manufacturer names from keywords to prevent confusion 
      // when a user changes an article's manufacturer selection
      const otherBrands = ['samsung', 'apple', 'iphone', 'xiaomi', 'xiaomic', 'xiaomy', 'oppo', 'realme', 'oneplus', 'vivo', 'pixel', 'google-pixel'];
      words = words.filter(w => {
        const lw = w.toLowerCase();
        if (otherBrands.includes(lw) && lw !== activeBrand) {
          if (activeBrand === 'google-pixel' && lw === 'pixel') return true;
          return false;
        }
        return true;
      });

      // Add explicit, high-priority metadata tag and clean active brand keyword
      const brandTag = `brand_${activeBrand}`;
      if (!words.some(w => w.toLowerCase() === brandTag)) {
        words.push(brandTag);
      }
      if (!words.some(w => w.toLowerCase() === activeBrand)) {
        words.push(activeBrand);
      }

      finalSeoKeywords = words.join(', ');
    }

    const payload: Article = {
      id: selectedArticleId || `art-${Date.now()}`,
      slug: formSlug || 'automated-endpoint',
      title: formTitle,
      summary: formSummary || formTitle.substring(0, 150) + '...',
      content: formContent,
      category: formCategory,
      thumbnail: formThumbnail,
      publishDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      readTime: formReadTime || '5 min read',
      views: selectedArticleId ? (articles.find(a => a.id === selectedArticleId)?.views || 142) : 24,
      trending: formTrending,
      latest: formLatest,
      seoTitle: seoTitle || formTitle,
      seoDescription: seoDescription || formSummary,
      seoKeywords: finalSeoKeywords || 'ai, trading, finance',
      author: {
        name: formAuthorName || 'Anjali Desai',
        avatar: formAuthorAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop",
        role: formAuthorRole || "Principal Intelligence Researcher"
      },
      highlights: [formSummary || formTitle.substring(0, 150) + '...'],
      navbarCategories: formNavbarCategories,
      productType: formCategory === 'smart-phones' ? formProductType : undefined
    };

    if (selectedArticleId) {
      onUpdateArticle(payload);
    } else {
      onAddArticle(payload);
    }

    // Play satisfactory space chord
    playSpaceChime();

    // Trigger Success Overlay
    setDeployedArticle({
      title: formTitle,
      category: formCategory,
      slug: formSlug || 'automated-endpoint',
    });
    setShowSuccessOverlay(true);
  };

  const playWarningChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      // 1. Deep solid sub-impact (serious, minimal, high-tech alert tone)
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(90, ctx.currentTime);
      subOsc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.3);
      
      subGain.gain.setValueAtTime(0.18, ctx.currentTime);
      subGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      
      // 2. High-tech cyber metal-tap tick
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(1400, ctx.currentTime);
      clickOsc.frequency.setValueAtTime(900, ctx.currentTime + 0.015);
      
      clickGain.gain.setValueAtTime(0.07, ctx.currentTime);
      clickGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      
      clickOsc.connect(clickGain);
      clickGain.connect(ctx.destination);
      
      subOsc.start();
      subOsc.stop(ctx.currentTime + 0.35);
      clickOsc.start();
      clickOsc.stop(ctx.currentTime + 0.05);
    } catch (e) {
      console.log(e);
    }
  };

  const playEraseChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const duration = 0.8;
      
      // 1. Deep cinematic shutdown sweep (serious physical system shutdown)
      const sweepOsc1 = ctx.createOscillator();
      const sweepGain1 = ctx.createGain();
      sweepOsc1.type = 'sine';
      sweepOsc1.frequency.setValueAtTime(150, ctx.currentTime);
      sweepOsc1.frequency.exponentialRampToValueAtTime(32, ctx.currentTime + duration);
      
      sweepGain1.gain.setValueAtTime(0.22, ctx.currentTime);
      sweepGain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      
      sweepOsc1.connect(sweepGain1);
      sweepGain1.connect(ctx.destination);
      
      // 2. High frequency digital friction/dissolve sweep (cyber decompression wave)
      const sweepOsc2 = ctx.createOscillator();
      const sweepGain2 = ctx.createGain();
      sweepOsc2.type = 'triangle';
      sweepOsc2.frequency.setValueAtTime(750, ctx.currentTime);
      sweepOsc2.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + duration * 0.75);
      
      sweepGain2.gain.setValueAtTime(0.05, ctx.currentTime);
      sweepGain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration * 0.75);
      
      sweepOsc2.connect(sweepGain2);
      sweepGain2.connect(ctx.destination);
      
      // 3. Ultra-refined system confirmation "tick" sequence at the beginning
      const popOsc = ctx.createOscillator();
      const popGain = ctx.createGain();
      popOsc.type = 'sine';
      popOsc.frequency.setValueAtTime(550, ctx.currentTime);
      popOsc.frequency.setValueAtTime(160, ctx.currentTime + 0.08);
      
      popGain.gain.setValueAtTime(0.07, ctx.currentTime);
      popGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      
      popOsc.connect(popGain);
      popGain.connect(ctx.destination);
      
      sweepOsc1.start();
      sweepOsc1.stop(ctx.currentTime + duration);
      sweepOsc2.start();
      sweepOsc2.stop(ctx.currentTime + duration * 0.75);
      popOsc.start();
      popOsc.stop(ctx.currentTime + 0.12);
    } catch (e) {
      console.log(e);
    }
  };

  const handleDeleteTrigger = (id: string, title: string) => {
    setDeleteId(id);
    setDeleteTitle(title);
    playWarningChime();
  };

  const handleConfirmDelete = () => {
    if (deleteId) {
      onDeleteArticle(deleteId);
      playEraseChime();
      triggerNotify(`ERASED SYS NODE: ${deleteTitle}`);
      setDeleteId(null);
      setDeleteTitle('');
    }
  };

  // --- SOURCE-SAFE SMARTPHONE METADATA ENGINE ---
  const loadAllSmartphones = async () => {
    try {
      const data = await getSmartphones();
      setSmartphones(data);
    } catch (e) {
      console.error("Failed to fetch smartphones:", e);
    }
  };

  // Reordering & Drag-and-Drop Controllers
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIdx(index);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
    }
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === index) return;
    const list = [...arrangeList];
    const draggedItem = list[draggedIdx];
    list.splice(draggedIdx, 1);
    list.splice(index, 0, draggedItem);
    setDraggedIdx(index);
    setArrangeList(list);
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
  };

  const handleMoveBrand = (index: number, direction: 'up' | 'down') => {
    const list = [...arrangeList];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;
    setArrangeList(list);
  };

  const handleSaveOrder = async () => {
    try {
      const orderedIds = arrangeList.map(item => item.id);
      await saveSmartphonesOrder(orderedIds);
      triggerNotify("SUCCESS: Saved custom mobile brand order sequences!");
      await loadAllSmartphones();
      setIsArrangingSmartphones(false);
    } catch (err: any) {
      triggerNotify(`FAILED: ${err.message || 'Error occurred while saving order font'}`);
    }
  };

  // --- SECURE DATA EXTRACTION GATEWAY ---
  const handleUnlockDataCenter = (e: React.FormEvent) => {
    e.preventDefault();
    if (dataCenterPin.trim() === '937032') {
      setIsDataCenterUnlocked(true);
      setDataCenterPin('');
      triggerNotify("DATABASE INTEGRITY SECURED: Extraction terminal online.");
    } else {
      triggerNotify("INVALID ADMINISTRATIVE PIN: Access request rejected!");
    }
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportFullJSON = () => {
    try {
      const consolidatedSchema = {
        meta: {
          exporter: 'AidelleX Administration Terminal',
          timestamp: new Date().toISOString(),
          version: '1.2.6',
          total_articles: articles.length,
          total_smartphones: smartphones.length
        },
        articles: articles,
        smartphones: smartphones
      };
      const jsonString = JSON.stringify(consolidatedSchema, null, 2);
      downloadFile(jsonString, `aidellex_complete_backup_${Date.now()}.json`, 'application/json;charset=utf-8;');
      triggerNotify("SUCCESS: Whole website data downloaded as JSON backup!");
    } catch (err: any) {
      triggerNotify(`EXPORT ERROR: ${err.message || 'Operation failed'}`);
    }
  };

  const handleParseBackupFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        const parsedArticles = parsed.articles || [];
        const parsedSmartphones = parsed.smartphones || [];

        if (!Array.isArray(parsedArticles) && !Array.isArray(parsedSmartphones)) {
          triggerNotify("ERROR: Invalid backup format. Could not locate articles or smartphones catalogs.");
          return;
        }

        setBackupFileDetails({
          date: parsed.meta?.timestamp ? new Date(parsed.meta.timestamp).toLocaleString() : 'Unknown Creation Date',
          articlesCount: parsedArticles.length,
          smartphonesCount: parsedSmartphones.length,
          rawArticles: parsedArticles,
          rawSmartphones: parsedSmartphones
        });
        triggerNotify("VALIDATED: Backup parsed successfully! Choose ingestion parameters.");
      } catch (err: any) {
        triggerNotify(`FILE PARSE FAIL: ${err.message || 'Check JSON syntax'}`);
      }
    };
    reader.readAsText(file);
  };

  const handleRestoreFromParsed = async (mode: 'wipe' | 'merge') => {
    if (!backupFileDetails) return;
    setIsRestoring(false);
    triggerNotify("INGESTION SEQUENCE ONLINE: Reconstructing tables...");

    try {
      const restoredArticles = backupFileDetails.rawArticles || [];
      const restoredSmartphones = backupFileDetails.rawSmartphones || [];

      let finalArticles = [];
      let finalSmartphones = [];

      if (mode === 'wipe') {
        finalArticles = restoredArticles;
        finalSmartphones = restoredSmartphones;
      } else {
        // Merge & Append Mode
        const currentIds = new Set(articles.map(a => a.id));
        finalArticles = [...articles];
        for (const art of restoredArticles) {
          if (!currentIds.has(art.id)) {
            finalArticles.push(art);
          }
        }
        
        const phoneIds = new Set(smartphones.map(s => s.id));
        finalSmartphones = [...smartphones];
        for (const phone of restoredSmartphones) {
          if (!phoneIds.has(phone.id)) {
            finalSmartphones.push(phone);
          }
        }
      }

      // 1. Write back to LocalStorage fallbacks with safe try-catch to prevent QuotaExceededError
      try {
        localStorage.setItem('aidellex_custom_articles_v2', JSON.stringify(finalArticles));
        localStorage.setItem('aidellex_smartphones', JSON.stringify(finalSmartphones));
      } catch (e) {
        console.warn('[LocalStorage Overflow] Could not write Backup copy of articles and phones to disc storage:', e);
      }

      // 2. Perform optimistic batch updates to Supabase
      try {
        if (finalArticles.length > 0) {
          const articleRows = finalArticles.map((art: any) => {
            const r = mapArticleToRow(art);
            delete r.navbar_categories;
            return r;
          });
          const { error: artError } = await supabase
            .from('articles')
            .upsert(articleRows, { onConflict: 'id' });
          if (artError) {
            console.warn("Supabase articles upsert warning:", artError.message);
          }
        }

        if (finalSmartphones.length > 0) {
          const phoneRows = finalSmartphones.map((p: any, idx: number) => ({
            id: p.id,
            name: p.name,
            brand: p.brand,
            image: p.image,
            highlight: p.highlight,
            specs: p.specs,
            created_at: p.created_at || new Date().toISOString(),
            sort_order: typeof p.sort_order === 'number' ? p.sort_order : idx
          }));
          const { error: phoneError } = await supabase
            .from('smartphones')
            .upsert(phoneRows, { onConflict: 'id' });
          if (phoneError) {
            console.warn("Supabase smartphones upsert warning:", phoneError.message);
          }
        }
        triggerNotify("DATABASE SYNC SECURED: Postgres clusters reorganized.");
      } catch (dbErr: any) {
        console.warn("Database sync warning. Falls back to LocalStorage.", dbErr.message || dbErr);
      }

      triggerNotify("SUCCESS: System state successfully recovered! Reloading viewport...");
      setTimeout(() => {
        window.location.reload();
      }, 1500);

    } catch (err: any) {
      triggerNotify(`RECOVERY SEQUENCE FAULT: ${err.message || 'Operation failed'}`);
    }
  };

  useEffect(() => {
    loadAllSmartphones();
  }, []);

  const handleCreateSmartphone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smartphoneBrand.trim()) {
      triggerNotify("Error: Mobile Company Name is required");
      return;
    }

    const finalName = smartphoneBrand.trim();
    const brandSlug = finalName.toLowerCase().replace(/\s+/g, '-');

    if (editingSmartphoneId) {
      // Edit Mode
      const updatedPhone: SmartphoneType = {
        id: editingSmartphoneId,
        name: finalName,
        brand: brandSlug,
        image: smartphoneImage || 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80',
        highlight: smartphoneHighlight.trim() || 'Premium Performance',
        specs: smartphoneSpecs.trim() || 'Holographic hardware integration'
      };

      try {
        await updateSmartphone(updatedPhone);
        playSpaceChime();
        triggerNotify(`SUCCESSFULLY UPDATED: ${finalName}`);
        setIsAddingSmartphone(false);
        setEditingSmartphoneId(null);
        // reset
        setSmartphoneName('');
        setSmartphoneBrand('');
        setSmartphoneHighlight('');
        setSmartphoneSpecs('');
        setSmartphoneImage('');
        
        // refresh
        loadAllSmartphones();
      } catch (err: any) {
        triggerNotify(`ERROR UPDATING MOBILE: ${err.message || 'Operation failed'}`);
      }
    } else {
      // Add Mode
      const uniqueId = `phone-${brandSlug}-${Date.now()}`;
      const newPhone: SmartphoneType = {
        id: uniqueId,
        name: finalName,
        brand: brandSlug,
        image: smartphoneImage || 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80',
        highlight: smartphoneHighlight.trim() || 'Premium Performance',
        specs: smartphoneSpecs.trim() || 'Holographic hardware integration'
      };

      try {
        await insertSmartphone(newPhone);
        playSpaceChime();
        triggerNotify(`SUCCESSFULLY ADDED: ${finalName}`);
        setIsAddingSmartphone(false);
        // reset
        setSmartphoneName('');
        setSmartphoneBrand('');
        setSmartphoneHighlight('');
        setSmartphoneSpecs('');
        setSmartphoneImage('');
        
        // refresh
        loadAllSmartphones();
      } catch (err: any) {
        triggerNotify(`ERROR ADDING MOBILE: ${err.message || 'Operation failed'}`);
      }
    }
  };

  const handleEditSmartphoneTrigger = (phone: SmartphoneType) => {
    setEditingSmartphoneId(phone.id);
    setSmartphoneName(phone.name);
    setSmartphoneBrand(phone.name);
    setSmartphoneHighlight(phone.highlight);
    setSmartphoneSpecs(phone.specs);
    setSmartphoneImage(phone.image);
    setIsAddingSmartphone(true);
    playSpaceChime();
    triggerNotify(`EDITING HARDWARE TARGET: ${phone.name}`);
  };

  const handleDirectSmartphoneImageChange = async (phone: SmartphoneType, file: File) => {
    try {
      triggerNotify(`Uploading new display visual to bucket...`);
      try {
        const url = await uploadSupabaseImage(file, 'article-images');
        const updatedPhone = { ...phone, image: url };
        await updateSmartphone(updatedPhone);
        playSpaceChime();
        triggerNotify(`IMAGE UPDATED: Synchronized ${phone.name} display.`);
        loadAllSmartphones();
      } catch (uploadErr) {
        console.warn("Storage upload failed, falling back to FileReader Data URL:", uploadErr);
        triggerNotify("Storage upload failed. Fallback to Local Data URL...");

        const reader = new FileReader();
        reader.onload = async (e) => {
          if (e.target?.result && typeof e.target.result === 'string') {
            const updatedPhone = { ...phone, image: e.target.result };
            await updateSmartphone(updatedPhone);
            playSpaceChime();
            triggerNotify(`IMAGE UPDATED (FALLBACK): Synchronized ${phone.name} display.`);
            loadAllSmartphones();
          }
        };
        reader.readAsDataURL(file);
      }
    } catch (err: any) {
      triggerNotify(`UPLOAD FAILED: ${err.message || 'Operation failed'}`);
    }
  };

  const handleDirectSmartphoneImageUrlChange = async (phone: SmartphoneType, url: string) => {
    try {
      const updatedPhone = { ...phone, image: url };
      await updateSmartphone(updatedPhone);
      triggerNotify(`IMAGE URL UPDATED: Synchronized ${phone.name} display.`);
      loadAllSmartphones();
    } catch (err: any) {
      triggerNotify(`URL CHANGE FAILED: ${err.message || 'Operation failed'}`);
    }
  };

  // Sound effect for deletion (high-tech laser/power down)
  const playDeleteSoundEffect = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc1.type = 'sawtooth';
      osc2.type = 'sine';
      
      const now = ctx.currentTime;
      osc1.frequency.setValueAtTime(300, now);
      osc1.frequency.exponentialRampToValueAtTime(70, now + 0.45);
      
      osc2.frequency.setValueAtTime(155, now);
      osc2.frequency.exponentialRampToValueAtTime(40, now + 0.45);
      
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      
      osc1.start(now);
      osc2.start(now);
      
      osc1.stop(now + 0.45);
      osc2.stop(now + 0.45);
    } catch (e) {
      console.warn("Degauss audio playback error:", e);
    }
  };

  const handleSmartphoneDeleteTrigger = (id: string, name: string) => {
    setSmartphoneDeleteId(id);
    setSmartphoneDeleteName(name);
    playWarningChime();
  };

  const handleConfirmDeleteSmartphone = async () => {
    if (smartphoneDeleteId) {
      try {
        await deleteSmartphone(smartphoneDeleteId);
        playDeleteSoundEffect();
        triggerNotify(`ERASED PHONE NODE: ${smartphoneDeleteName}`);
        setSmartphoneDeleteId(null);
        setSmartphoneDeleteName('');
        loadAllSmartphones();
      } catch (err: any) {
        triggerNotify(`ERROR DELETING PHONE: ${err.message || 'Operation failed'}`);
      }
    }
  };

  const handleLogout = () => {
    terminateAdminSession();
    setIsAuthenticated(false);
    onNavigate('/');
  };

  // Editor rich helper injectors
  const injectTag = (openTag: string, closeTag: string = '') => {
    const textEl = document.getElementById('content-textarea') as HTMLTextAreaElement;
    if (!textEl) return;
    const start = textEl.selectionStart;
    const end = textEl.selectionEnd;
    const text = textEl.value;
    const selected = text.substring(start, end);
    const replacement = openTag + selected + closeTag;
    
    setFormContent(text.substring(0, start) + replacement + text.substring(end));
    
    // Refocus with short delay
    setTimeout(() => {
      textEl.focus();
      textEl.setSelectionRange(start + openTag.length, start + openTag.length + selected.length);
    }, 50);
  };

  // Render Lock Screen if route doesn't have active session tokens
  if (!isAuthenticated) {
    if (currentPath === '/admin-financerevealex') {
      return (
        <AdminGuard 
          onAccessGranted={() => {
            setIsAuthenticated(true);
            onNavigate('/admin-financerevealex/piyushsharma');
          }} 
        />
      );
    } else {
      return (
        <div className="min-h-screen bg-[#050505] flex items-center justify-center font-mono p-6">
          <div className="text-red-500 text-xs tracking-wider animate-pulse uppercase">
            [SECURE ACCESS FILTER] INVALID ADMINISTRATIVE SESSION. REDIRECTING...
          </div>
        </div>
      );
    }
  }

  // Dashboard Control Interface
  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100 font-sans p-4 md:p-8 relative select-text selection:bg-purple-600 selection:text-white">
      {/* Dynamic Floating Glows */}
      <div className="absolute top-10 left-1/4 w-96 h-96 bg-purple-600/5 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[150px] pointer-events-none" />

      {/* Top Notification Toast */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-[99] bg-zinc-950 border border-purple-500/30 text-purple-400 font-mono text-xs px-6 py-3 rounded-full shadow-[0_0_20px_rgba(168,85,247,0.2)]"
          >
            {notification}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Dynamic header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-900 pb-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 bg-purple-950/40 border border-purple-500/20 text-[10px] uppercase font-mono tracking-widest text-purple-400">
              <span className="h-1.5 w-1.5 rounded-full bg-purple-500 animate-ping" />
              <span>Admin Dashboard</span>
            </div>
            <h1 className="text-xl md:text-2xl font-display font-black tracking-tight text-white uppercase flex items-center gap-2">
              Aidellex Admin Dashboard
            </h1>
            <p className="text-xs text-zinc-500 font-mono">Website Controls &amp; Content Manager &bull; Active</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate('/')}
              className="px-4 py-2 bg-transparent text-zinc-400 hover:text-white border border-zinc-900 hover:border-zinc-800 rounded-xl text-xs font-mono uppercase transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              View Website
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-950/20 text-red-400 hover:text-white border border-red-950 hover:bg-red-950/40 rounded-xl text-xs font-mono uppercase transition-colors flex items-center gap-1.5 cursor-pointer animate-pulse"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log Out
            </button>
          </div>
        </div>

        {/* Dynamic Nav-Tabs Section */}
        <div className="flex flex-wrap items-center gap-2 bg-zinc-950/60 border border-zinc-900 rounded-2xl p-1.5">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2.5 rounded-xl text-xs uppercase font-mono tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'overview' 
                ? 'bg-purple-600/10 border border-purple-500/30 text-purple-400' 
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40 border border-transparent'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Overview
          </button>
          
          <button
            onClick={() => setActiveTab('manage')}
            className={`px-4 py-2.5 rounded-xl text-xs uppercase font-mono tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'manage' 
                ? 'bg-purple-600/10 border border-purple-500/30 text-purple-400' 
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40 border border-transparent'
            }`}
          >
            <FileText className="h-4 w-4" />
            Blog Posts ({articles.length})
          </button>

          <button
            onClick={() => setActiveTab('smartphones')}
            className={`px-4 py-2.5 rounded-xl text-xs uppercase font-mono tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'smartphones' 
                ? 'bg-purple-600/10 border border-purple-500/30 text-purple-400' 
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40 border border-transparent'
            }`}
          >
            <Smartphone className="h-4 w-4" />
            Smart Phones ({smartphones.length})
          </button>

          <button
            onClick={() => setActiveTab('data-center')}
            className={`px-4 py-2.5 rounded-xl text-xs uppercase font-mono tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'data-center' 
                ? 'bg-cyan-600/10 border border-cyan-500/30 text-cyan-400' 
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40 border border-transparent'
            }`}
          >
            <Database className="h-4 w-4" />
            Data Extraction Vault
          </button>

          <button
            onClick={() => setActiveTab('sorter-control')}
            className={`px-4 py-2.5 rounded-xl text-xs uppercase font-mono tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'sorter-control' 
                ? 'bg-amber-600/10 border border-amber-500/30 text-amber-500' 
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40 border border-transparent'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            SORTER CONTROL
          </button>

          <button
            onClick={() => setActiveTab('branding')}
            className={`px-4 py-2.5 rounded-xl text-xs uppercase font-mono tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'branding' 
                ? 'bg-purple-600/10 border border-purple-500/30 text-purple-400' 
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40 border border-transparent'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            BRANDING & LOGO
          </button>
        </div>

        {/* Long Responsive Search Navbar (Below tabs) for Blog Posts */}
        <AnimatePresence>
          {activeTab === 'manage' && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="overflow-hidden mt-4"
            >
              <div className="w-full bg-[#0e0e12]/90 border border-zinc-900/80 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4 shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
                <div className="relative flex-1 w-full">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-400 animate-pulse" />
                  <input
                    type="text"
                    placeholder="Search your articles by title, slug, category, or summary..."
                    value={adminSearchQuery}
                    onChange={(e) => setAdminSearchQuery(e.target.value)}
                    className="w-full bg-zinc-950/80 border border-zinc-900 focus:border-purple-500/50 rounded-xl py-2.5 pl-11 pr-10 text-xs font-sans text-white placeholder-zinc-500 outline-none focus:ring-1 focus:ring-purple-500/20 transition-all duration-300"
                  />
                  {adminSearchQuery && (
                    <button
                      onClick={() => setAdminSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-white rounded-md hover:bg-zinc-900 transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                
                {/* Search status summary */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-950/20 border border-purple-900/30 font-mono text-[10px] text-purple-400 self-stretch justify-center md:justify-start">
                  <Sparkles className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '4s' }} />
                  <span>
                    {adminSearchQuery.trim() ? (
                      `Matched articles pushed to the top`
                    ) : (
                      `Live interactive sorting active`
                    )}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Multi-Tab Render Screens */}
        <div className="mt-8">
          
          {/* TAB 1: OVERVIEW METRIC SCREEN */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                
                {/* Stat card 1: Total Articles */}
                <div className="bg-gradient-to-b from-[#0e0e12]/90 to-[#07070a]/95 backdrop-blur-md border border-zinc-900/80 p-6 rounded-3xl space-y-3 relative overflow-hidden group hover:-translate-y-1.5 hover:border-purple-500/40 hover:shadow-[0_0_30px_rgba(168,85,247,0.12)] transition-all duration-500 ease-out shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
                  {/* Glowing background circles */}
                  <div className="absolute top-0 right-0 h-28 w-28 bg-purple-500/5 rounded-full blur-2xl group-hover:bg-purple-500/10 transition-all duration-700 -mr-6 -mt-6 pointer-events-none" />
                  <div className="absolute -left-6 -bottom-6 h-12 w-12 bg-purple-500/3 rounded-full blur-xl pointer-events-none" />
                  
                  {/* Subtle technical corner marker */}
                  <div className="absolute top-3 right-3 font-mono text-[7px] text-zinc-700 select-none tracking-widest uppercase opacity-40 group-hover:opacity-75 transition-opacity">
                    NODE // 01
                  </div>

                  <div className="flex items-center justify-between text-zinc-500">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-medium">Total Articles</span>
                    <Database className="h-4 w-4 text-purple-500 group-hover:scale-110 transition-transform duration-300" />
                  </div>
                  
                  <div className="space-y-1 pt-1">
                    <div className="text-4xl font-extrabold font-display text-white tracking-tight group-hover:text-purple-300 transition-colors duration-300">
                      {articles.length}
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono">Synced database records</div>
                  </div>

                  {/* Interactive custom hover highlight line */}
                  <div className="absolute left-0 bottom-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-purple-500/50 to-transparent transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500" />
                </div>

                {/* Stat card 2: Admin Profile */}
                <div className="bg-gradient-to-b from-[#0e0e12]/90 to-[#07070a]/95 backdrop-blur-md border border-zinc-900/80 p-6 rounded-3xl space-y-3 relative overflow-hidden group hover:-translate-y-1.5 hover:border-indigo-500/40 hover:shadow-[0_0_30px_rgba(99,102,241,0.12)] transition-all duration-500 ease-out shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
                  {/* Glowing background circles */}
                  <div className="absolute top-0 right-0 h-28 w-28 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-all duration-700 -mr-6 -mt-6 pointer-events-none" />
                  <div className="absolute -left-6 -bottom-6 h-12 w-12 bg-indigo-500/3 rounded-full blur-xl pointer-events-none" />

                  {/* Subtle technical corner marker */}
                  <div className="absolute top-3 right-3 font-mono text-[7px] text-zinc-700 select-none tracking-widest uppercase opacity-40 group-hover:opacity-75 transition-opacity">
                    NODE // 02
                  </div>

                  <div className="flex items-center justify-between text-zinc-500">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-medium">Logged In As</span>
                    <Globe className="h-4 w-4 text-indigo-500 group-hover:scale-110 transition-transform duration-300" />
                  </div>
                  
                  <div className="space-y-1 pt-1">
                    <div className="text-xl md:text-2xl font-extrabold font-display text-white tracking-tight uppercase truncate">
                      Piyush Sharma
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono">Root Administrator profile</div>
                  </div>

                  {/* Interactive custom hover highlight line */}
                  <div className="absolute left-0 bottom-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500" />
                </div>

                {/* Stat card 3: Live Visitors */}
                <div className={`bg-gradient-to-b from-[#0e0e12]/95 to-[#050508]/100 border p-6 rounded-3xl space-y-3 relative overflow-hidden group hover:-translate-y-1.5 transition-all duration-500 ease-out shadow-[0_8px_36px_rgba(0,0,0,0.65)] ${
                  triggerPulse 
                    ? 'border-cyan-400/80 shadow-[0_0_40px_rgba(6,182,212,0.25)] scale-[1.02]' 
                    : 'border-zinc-900 hover:border-cyan-500/50 hover:shadow-[0_0_35px_rgba(6,182,212,0.18)]'
                }`}>
                  {/* Cyan premium flash expanding ring around card */}
                  <AnimatePresence>
                    {triggerPulse && (
                      <motion.div 
                        initial={{ opacity: 0.65, scale: 0.96 }}
                        animate={{ opacity: 0, scale: 1.12 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                        className="absolute inset-0 border border-cyan-400/80 rounded-3xl pointer-events-none z-10"
                      />
                    )}
                  </AnimatePresence>

                  {/* Sweeping radar/signal scan lines */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/[0.01] via-transparent to-cyan-400/[0.02] pointer-events-none" />
                  <div className="absolute top-0 right-0 h-28 w-28 bg-cyan-400/5 rounded-full blur-2xl group-hover:bg-cyan-400/10 transition-all duration-700 -mr-6 -mt-6 pointer-events-none" />
                  <div className="absolute left-1/2 bottom-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-2xl -translate-x-1/2 translate-y-8 pointer-events-none" />

                  {/* Subtle technical corner marker */}
                  <div className="absolute top-3 right-3 font-mono text-[7px] text-cyan-400 select-none tracking-widest uppercase opacity-60 group-hover:opacity-95 transition-opacity flex items-center gap-1">
                    <span className="h-1 w-1 bg-cyan-400 rounded-full animate-ping"></span>
                    SECURE NODE // 03
                  </div>

                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold">Active Telemetry</span>
                    
                    {/* Multilayer complex high fidelity blinking online indicator (Heartbeat / Radar Wave effect) */}
                    <div className="flex items-center gap-2">
                      <div className="relative flex h-3.5 w-3.5 items-center justify-center">
                        {/* Outermost signal ripple */}
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400/30 opacity-75"></span>
                        {/* Mid focus glowing ring */}
                        <span className="absolute inline-flex h-2.5 w-2.5 rounded-full bg-cyan-400/40 blur-[1px] animate-pulse"></span>
                        {/* High density core */}
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,1)]"></span>
                      </div>
                      <Radio className="h-4 w-4 text-cyan-400 animate-pulse hidden sm:block" />
                    </div>
                  </div>
                  
                  <div className="space-y-1 pt-1">
                    <div className="text-4xl font-extrabold font-display text-white tracking-tight flex items-center gap-2 group-hover:text-cyan-300 transition-colors duration-300 select-none h-11">
                      <motion.div
                        animate={{
                          scale: triggerPulse ? [1, 1.1, 1] : 1,
                          filter: triggerPulse ? "drop-shadow(0 0 12px rgba(34,211,238,0.75))" : "drop-shadow(0 0 0px rgba(0,0,0,0))"
                        }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                        className="flex items-center"
                      >
                        {String(activeVisitorsCount).split('').map((digit, i) => (
                          <div key={i} className="h-10 w-[0.62em] relative overflow-hidden flex items-center justify-center font-mono">
                            <AnimatePresence mode="popLayout" initial={false}>
                              <motion.span
                                key={`${i}-${digit}`}
                                initial={{ y: "-100%", opacity: 0 }}
                                animate={{ y: "0%", opacity: 1 }}
                                exit={{ y: "100%", opacity: 0 }}
                                transition={{
                                  type: "spring",
                                  stiffness: 400,
                                  damping: 24,
                                  mass: 0.5
                                }}
                                className="absolute inset-0 flex items-center justify-center text-white font-extrabold"
                              >
                                {digit}
                              </motion.span>
                            </AnimatePresence>
                          </div>
                        ))}
                      </motion.div>
                      
                      {/* Premium interactive "LIVE" badge */}
                      <span className="inline-flex items-center gap-1 text-[8.5px] font-mono tracking-wider font-extrabold text-cyan-400 bg-cyan-950/40 border border-cyan-500/35 px-2 py-0.5 rounded-full uppercase scale-90 select-none animate-pulse">
                        <span className="h-1 w-1 rounded-full bg-cyan-400 animate-ping"></span>
                        LIVE
                      </span>
                    </div>
                    
                    <div className="text-[10px] text-cyan-400/80 font-mono tracking-tight flex items-center gap-1">
                      {activeVisitorsCount > 0 ? (
                        <>
                          <span className="h-1 w-1 bg-cyan-400 rounded-full"></span>
                          <span>Active reader connections stable</span>
                        </>
                      ) : (
                        '0 Active Visitors'
                      )}
                    </div>
                  </div>

                  {/* Interactive custom hover highlight line */}
                  <div className="absolute left-0 bottom-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500" />
                </div>

                {/* Stat card 4: Ledger Revenue */}
                <div className="bg-gradient-to-b from-[#0e0e12]/90 to-[#07070a]/95 backdrop-blur-md border border-zinc-900/80 p-6 rounded-3xl space-y-3 relative overflow-hidden group hover:-translate-y-1.5 hover:border-emerald-500/40 hover:shadow-[0_0_30px_rgba(16,185,129,0.12)] transition-all duration-500 ease-out shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
                  {/* Glowing background circles */}
                  <div className="absolute top-0 right-0 h-28 w-28 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-all duration-700 -mr-6 -mt-6 pointer-events-none" />
                  <div className="absolute -left-6 -bottom-6 h-12 w-12 bg-emerald-500/3 rounded-full blur-xl pointer-events-none" />

                  {/* Subtle technical corner marker */}
                  <div className="absolute top-3 right-3 font-mono text-[7px] text-zinc-700 select-none tracking-widest uppercase opacity-40 group-hover:opacity-75 transition-opacity">
                    NODE // 04
                  </div>

                  <div className="flex items-center justify-between text-zinc-500">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-medium">Ledger Revenue</span>
                    <DollarSign className="h-4 w-4 text-emerald-500 group-hover:scale-110 transition-transform duration-300" />
                  </div>
                  
                  <div className="space-y-1 pt-1">
                    <div className="text-4xl font-extrabold font-display text-zinc-500 tracking-tight">
                      $0.00
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono">Hardware payment bridge node</div>
                  </div>

                  {/* Interactive custom hover highlight line */}
                  <div className="absolute left-0 bottom-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500" />
                </div>

              </div>

              {/* Dynamic Empty Analytics Traffic Section */}
              <div className="bg-zinc-950 border border-zinc-900 p-6 rounded-3xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="font-display font-semibold text-xs text-zinc-300 tracking-widest uppercase">Analytical Traffic Matrix</h3>
                  <span className="text-[9px] font-mono text-cyan-400/80 bg-cyan-950/20 border border-cyan-900/30 px-2 py-0.5 rounded self-start uppercase tracking-wider font-bold">
                    No analytics integration detected
                  </span>
                </div>
                
                <div className="relative h-[240px] rounded-2xl border border-zinc-900/60 bg-[#040406] overflow-hidden flex flex-col items-center justify-center p-4 group/graph">
                  {/* Grid background lines */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#08080a_1px,transparent_1px),linear-gradient(to_bottom,#08080a_1px,transparent_1px)] bg-[size:28px_28px] pointer-events-none opacity-40" />
                  
                  {/* Real-time Cyber graph container */}
                  <div className="absolute inset-x-4 bottom-10 top-6 flex items-end justify-between gap-1 sm:gap-1.5 select-none pointer-events-auto">
                    {Array.from({ length: 30 }).map((_, idx) => {
                      const day = idx + 1;
                      // Predefined heights for aesthetic backdrop shape
                      const baseHeights = [
                        35, 40, 55, 30, 45, 60, 75, 50, 38, 52,
                        68, 82, 58, 62, 70, 45, 50, 64, 55, 42,
                        48, 66, 74, 55, 45, 50, 58, 42, 32, 28
                      ];
                      const heightPercent = baseHeights[idx];
                      
                      return (
                        <div 
                          key={day}
                          className="flex-1 flex flex-col items-center h-full justify-end group/bar relative"
                        >
                          {/* Rich Interactive Bar with Neon Cyan/Purple gradient borders */}
                          <div 
                            style={{ height: `${heightPercent}%` }}
                            className="w-full rounded-t-[3px] bg-gradient-to-t from-purple-950/5 to-cyan-950/5 border-t border-x border-zinc-900/40 group-hover/bar:border-cyan-400 group-hover/bar:from-purple-950/20 group-hover/bar:to-cyan-400/20 transition-all duration-300 ease-out relative"
                          />
                          
                          {/* Day marker label */}
                          <span className="absolute -bottom-6 text-[8px] font-mono text-zinc-650 tracking-tighter scale-90 group-hover/bar:text-cyan-400 group-hover/bar:font-bold transition-colors">
                            {day}
                          </span>

                          {/* Futuristic interactive custom tooltip */}
                          <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 p-2 bg-zinc-950 border border-zinc-850 rounded-xl pointer-events-none opacity-0 group-hover/bar:opacity-100 transition-opacity duration-200 shadow-[0_4px_24px_rgba(0,0,0,0.95)] z-40 whitespace-nowrap text-center space-y-0.5 min-w-[130px] border-cyan-500/20">
                            <div className="text-[9px] font-mono uppercase tracking-widest text-cyan-400 font-bold">Day {day} Status</div>
                            <div className="text-[8px] font-mono text-zinc-400">0 Active Sessions</div>
                            <div className="text-[7.5px] font-sans italic text-purple-400">Waiting for live data...</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* High Quality Glassmorphic overlay */}
                  <div className="relative z-10 flex flex-col items-center justify-center text-center max-w-sm space-y-3 p-5 bg-zinc-950/80 border border-zinc-850/60 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.9)] backdrop-blur-md">
                    <div className="p-2.5 bg-zinc-900 border border-zinc-805 rounded-xl text-cyan-400 shadow-inner">
                      <TrendingUp className="h-5 w-5 animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-widest">Waiting for live visitor data…</div>
                      <p className="text-[9.5px] text-zinc-500 leading-normal font-sans">
                        Traffic visual ledger is live. Link interactive external user metric APIs or database traffic listener nodes to activate dynamic graph rendering.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent activity board */}
              <div className="bg-zinc-950 border border-zinc-900 p-6 rounded-3xl space-y-4">
                <h3 className="font-display font-bold text-sm tracking-wider uppercase text-zinc-300">Recent Article Updates</h3>
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {articles.slice(0, 4).map((art, idx) => (
                    <div key={idx} className="p-4 bg-zinc-900/20 border border-zinc-900/60 rounded-2xl flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-white">{art.title}</div>
                        <div className="text-[10px] font-mono text-zinc-500">Status: Published • Author: {art.author?.name} • Category: {art.category.toUpperCase()}</div>
                      </div>
                      <button 
                        onClick={() => handleEditInit(art)}
                        className="p-1 px-3 bg-zinc-950 border border-zinc-800 text-[10px] font-mono hover:text-purple-400 hover:border-purple-500/20 rounded-lg transition-all cursor-pointer"
                      >
                        Edit Post
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ARTICLE DATABASE LISTING */}
          {activeTab === 'manage' && (() => {
            const searchLower = adminSearchQuery.trim().toLowerCase();
            const sortedArticles = [...articles];

            if (searchLower) {
              sortedArticles.sort((a, b) => {
                const aTitle = a.title?.toLowerCase() || '';
                const bTitle = b.title?.toLowerCase() || '';
                const aSlug = a.slug?.toLowerCase() || '';
                const bSlug = b.slug?.toLowerCase() || '';
                const aCat = a.category?.toLowerCase() || '';
                const bCat = b.category?.toLowerCase() || '';
                const aSum = a.summary?.toLowerCase() || '';
                const bSum = b.summary?.toLowerCase() || '';

                const aMatch = aTitle.includes(searchLower) || aSlug.includes(searchLower) || aCat.includes(searchLower) || aSum.includes(searchLower);
                const bMatch = bTitle.includes(searchLower) || bSlug.includes(searchLower) || bCat.includes(searchLower) || bSum.includes(searchLower);

                if (aMatch && !bMatch) return -1;
                if (!aMatch && bMatch) return 1;
                return 0;
              });
            }

            return (
              <div className="bg-zinc-950 border border-zinc-900 rounded-3xl overflow-hidden animate-fade-in text-left">
                <div className="p-6 border-b border-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-display font-bold text-sm text-white tracking-widest uppercase">Content Manager</h3>
                    {searchLower ? (
                      <p className="text-[10px] text-zinc-500 font-mono">
                        Filtered view: search-matched articles prioritized at the top ({sortedArticles.filter(art => {
                          const aTitle = art.title?.toLowerCase() || '';
                          const aSlug = art.slug?.toLowerCase() || '';
                          const aCat = art.category?.toLowerCase() || '';
                          const aSum = art.summary?.toLowerCase() || '';
                          return aTitle.includes(searchLower) || aSlug.includes(searchLower) || aCat.includes(searchLower) || aSum.includes(searchLower);
                        }).length} matches found).
                      </p>
                    ) : (
                      <p className="text-[10px] text-zinc-500 font-mono">Total articles size: {articles.length} records in active state</p>
                    )}
                  </div>
                  <button
                    onClick={handleCreateNewInit}
                    className="px-4 py-2 text-xs font-mono uppercase bg-purple-600 hover:bg-purple-500 rounded-xl text-white transition-colors flex items-center gap-1.5 self-start cursor-pointer font-bold animate-pulse"
                  >
                    <Plus className="h-4 w-4" />
                    Write Article
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs md:text-sm">
                    <thead>
                      <tr className="bg-zinc-900/30 text-zinc-400 border-b border-zinc-900 font-mono text-[10px] uppercase">
                        <th className="p-4 md:p-6">Article Details</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Active Tags</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedArticles.map((art) => {
                        const isMatch = searchLower && (
                          (art.title?.toLowerCase() || '').includes(searchLower) ||
                          (art.slug?.toLowerCase() || '').includes(searchLower) ||
                          (art.category?.toLowerCase() || '').includes(searchLower) ||
                          (art.summary?.toLowerCase() || '').includes(searchLower)
                        );

                        return (
                          <tr 
                            key={art.id} 
                            className={`border-b border-zinc-900/40 hover:bg-zinc-900/20 transition-all ${
                              isMatch ? 'bg-purple-950/15 border-l-4 border-l-purple-500' : ''
                            }`}
                          >
                            <td className="p-4 md:p-6 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2 max-w-md">
                                <span className="font-semibold text-white leading-snug line-clamp-1">{art.title}</span>
                                {isMatch && (
                                  <span className="text-[8px] font-mono font-bold tracking-widest bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1.5 py-0.5 rounded uppercase">
                                    MATCHED
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-zinc-500 font-mono line-clamp-1">/{art.slug} • By {art.author?.name} • {art.publishDate}</div>
                            </td>
                            <td className="p-4 uppercase font-mono text-[10px]">
                              <span className={`inline-block rounded-md px-2.5 py-0.5 text-[10px] font-medium ${
                                art.category === 'ai' ? 'bg-purple-950/40 text-purple-400 border border-purple-900/30' :
                                art.category === 'earning' ? 'bg-amber-950/40 text-amber-400 border border-amber-900/30' :
                                'bg-cyan-950/40 text-cyan-400 border border-cyan-900/30'
                              }`}>
                                {art.category === 'ai' ? 'AI Highlights' : art.category === 'earning' ? 'Earning Tips' : 'Future Tech'}
                              </span>
                            </td>
                            <td className="p-4 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {art.trending && <span className="text-[9px] font-mono tracking-widest bg-purple-950/50 text-purple-400 border border-purple-500/20 px-1.5 py-0.5 rounded uppercase">Trending</span>}
                                {art.latest && <span className="text-[9px] font-mono tracking-widest bg-cyan-950/50 text-cyan-400 border border-cyan-500/20 px-1.5 py-0.5 rounded uppercase font-bold">Latest</span>}
                              </div>
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleEditInit(art)}
                                  className="p-2 border border-zinc-900 hover:border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-purple-400 rounded-xl transition-all cursor-pointer"
                                  title="Edit details"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteTrigger(art.id, art.title)}
                                  className="p-2 border border-zinc-900 hover:border-red-950 bg-zinc-950 text-zinc-500 hover:text-red-400 rounded-xl transition-all cursor-pointer"
                                  title="Delete post"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}

          {/* TAB: SMARTPHONES MANAGEMENT REGISTRY */}
          {activeTab === 'smartphones' && (
            <div className="space-y-6 animate-fade-in text-left">
              {isAddingSmartphone ? (
                /* ADD SMARTPHONE VIEW (NEW PAGE / SUB-VIEW) */
                <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-6 sm:p-8 space-y-6">
                  {/* Form Header */}
                  <div className="flex items-center justify-between border-b border-zinc-900 pb-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 bg-purple-950/40 border border-purple-500/20 px-3 py-1 rounded-full text-[10px] font-mono uppercase text-purple-400 font-bold">
                        <Smartphone className="h-3 w-3 animate-pulse" />
                        <span>{editingSmartphoneId ? 'Edit Smartphone Node' : 'Add Smartphone Node'}</span>
                      </div>
                      <h3 className="font-display font-black text-xl text-white tracking-tight font-extrabold">{editingSmartphoneId ? 'Modify Mobile Target' : 'Provision Mobile Target'}</h3>
                    </div>
                    <button
                      onClick={() => {
                        setIsAddingSmartphone(false);
                        setEditingSmartphoneId(null);
                        // reset
                        setSmartphoneName('');
                        setSmartphoneBrand('apple');
                        setSmartphoneHighlight('');
                        setSmartphoneSpecs('');
                        setSmartphoneImage('');
                      }}
                      className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 rounded-xl text-xs font-mono uppercase text-zinc-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to Registry
                    </button>
                  </div>

                  <form onSubmit={handleCreateSmartphone} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Form: Meta input fields */}
                    <div className="space-y-6">

                      {/* 1. Mobile Company Name (Brand Slug Text Input) */}
                      <div className="space-y-2">
                        <label htmlFor="smart-brand" className="block text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">Mobile Company Name</label>
                        <input
                          id="smart-brand"
                          type="text"
                          required
                          value={smartphoneBrand}
                          onChange={(e) => setSmartphoneBrand(e.target.value)}
                          placeholder="e.g. apple, samsung, vivo, xiaomi, oneplus, realme, oppo, google-pixel"
                          className="w-full bg-black/40 border border-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl px-4 py-3 font-sans text-sm text-zinc-200 placeholder-zinc-700 focus:outline-none transition-all"
                        />
                        <p className="text-[10px] text-zinc-500 font-mono mt-1">
                          Tip: Use lowercase slugs like <span className="text-purple-400">apple</span>, <span className="text-purple-400">samsung</span>, <span className="text-purple-400">vivo</span>, <span className="text-purple-400">xiaomi</span>, <span className="text-purple-400">oneplus</span>, <span className="text-purple-400">realme</span>, <span className="text-purple-400">oppo</span>, or <span className="text-purple-400">google-pixel</span> to link device records dynamically.
                        </p>
                      </div>

                      {/* 3. Highlight/Tagline */}
                      <div className="space-y-2">
                        <label htmlFor="smart-highlight" className="block text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">Highlight Feature Tagline</label>
                        <input
                          id="smart-highlight"
                          type="text"
                          value={smartphoneHighlight}
                          onChange={(e) => setSmartphoneHighlight(e.target.value)}
                          placeholder="e.g. AI Camera Systems or Premium Performance"
                          className="w-full bg-black/40 border border-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl px-4 py-3 font-sans text-sm text-zinc-200 placeholder-zinc-700 focus:outline-none transition-all"
                        />
                      </div>

                      {/* 4. Special Specs Box */}
                      <div className="space-y-2">
                        <label htmlFor="smart-specs" className="block text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">Engine Specifications Box</label>
                        <textarea
                          id="smart-specs"
                          rows={3}
                          value={smartphoneSpecs}
                          onChange={(e) => setSmartphoneSpecs(e.target.value)}
                          placeholder="e.g. A18 pro architectures, titanium chassis, Knox Vault enclaves..."
                          className="w-full bg-black/40 border border-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl px-4 py-3 font-mono text-xs text-zinc-300 placeholder-zinc-700 focus:outline-none transition-all"
                        />
                      </div>

                    </div>

                    {/* Right Form: Image setup */}
                    <div className="space-y-6 flex flex-col justify-between">
                      
                      {/* Image Preview & Upload Controls */}
                      <div className="space-y-4">
                        <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">Mobile Graphic Display Visual</label>
                        
                        <div className="flex items-center gap-6 bg-black/40 border border-zinc-900 rounded-2xl p-4">
                          {/* Image Box */}
                          <div className="relative w-28 h-28 shrink-0 rounded-xl overflow-hidden bg-zinc-950 border border-zinc-850">
                            <img
                              src={smartphoneImage || 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80'}
                              alt="Hologram preview"
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center font-mono text-[7px] text-zinc-400 tracking-widest uppercase font-bold">1:1 VISUAL AREA</div>
                          </div>

                          <div className="flex-1 space-y-3">
                            <h4 className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest">Upload or paste visual link coordinates</h4>
                            
                            {/* file pick */}
                            <label className="flex items-center justify-center gap-2 bg-purple-950/30 hover:bg-purple-950/60 border border-purple-800/60 text-xs font-mono font-bold text-purple-400 uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all cursor-pointer select-none">
                              <UploadCloud className="h-4 w-4 animate-bounce shrink-0" />
                              <span>{isUploadingSmartphoneImage ? 'Uploading Device Graphic...' : 'Upload Device Image'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={isUploadingSmartphoneImage}
                                onChange={async (e) => {
                                  if (e.target.files && e.target.files[0]) {
                                    const file = e.target.files[0];
                                    try {
                                      setIsUploadingSmartphoneImage(true);
                                      triggerNotify("Uploading device image to cloud bucket...");
                                      try {
                                        const url = await uploadSupabaseImage(file, 'article-images');
                                        setSmartphoneImage(url);
                                        triggerNotify("Device image upload successful!");
                                      } catch (uploadErr) {
                                        console.warn("Storage upload failed, falling back to FileReader Data URL:", uploadErr);
                                        triggerNotify("Storage upload failed. Fallback to Local Data URL...");

                                        const reader = new FileReader();
                                        reader.onload = (e) => {
                                          if (e.target?.result && typeof e.target.result === 'string') {
                                            setSmartphoneImage(e.target.result);
                                            triggerNotify("Device image upload successful (using local fallback)!");
                                          }
                                        };
                                        reader.readAsDataURL(file);
                                      }
                                    } catch (err: any) {
                                      triggerNotify(`Upload Error: ${err.message || "Failed"}`);
                                    } finally {
                                      setIsUploadingSmartphoneImage(false);
                                    }
                                  }
                                }}
                                className="hidden"
                              />
                            </label>

                            {/* input field link */}
                            <input
                              type="text"
                              value={smartphoneImage}
                              onChange={(e) => setSmartphoneImage(e.target.value)}
                              placeholder="Or paste display image link directly here..."
                              className="w-full bg-black/60 border border-zinc-900 focus:border-purple-500/50 rounded-lg px-3 py-1.5 font-mono text-[10px] text-zinc-400 placeholder-zinc-800 focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Provision Register Trigger */}
                      <div className="pt-4">
                        <button
                          type="submit"
                          className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-2xl text-xs uppercase font-mono tracking-widest font-bold shadow-[0_0_30px_rgba(168,85,247,0.3)] hover:shadow-[0_0_40px_rgba(168,85,247,0.55)] transition-all cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Smartphone className="h-4 w-4" />
                          {editingSmartphoneId ? 'UPDATE SMART PHONE TARGET UNIT' : 'PROVISION SMART PHONE TARGET UNIT'}
                        </button>
                      </div>

                    </div>
                  </form>
                </div>
              ) : isArrangingSmartphones ? (
                /* ARRANGE SEQUENCE VIEW (NEW SORT PAGE) */
                <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-6 sm:p-8 space-y-6">
                  {/* Arrange Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 bg-cyan-950/45 border border-cyan-500/25 px-3 py-1 rounded-full text-[10px] font-mono uppercase text-cyan-400 font-bold animate-pulse">
                        <GripVertical className="h-3 w-3" />
                        <span>LAYOUT CONFIGURATION</span>
                      </div>
                      <h3 className="font-display font-black text-xl text-white tracking-tight font-extrabold text-white">Arrange Brand Sequence</h3>
                      <p className="text-xs text-zinc-500 font-sans leading-relaxed">Drag and drop the cards using the grip handle, or press order buttons (↑ / ↓) to adjust mobile layout hierarchy. Changes take effect on the frontend home brand feed.</p>
                    </div>
                    
                    <div className="flex items-center gap-2.5 self-start sm:self-center">
                      <button
                        onClick={() => {
                          setIsArrangingSmartphones(false);
                          setArrangeList([]);
                        }}
                        className="px-4.5 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white rounded-xl text-xs uppercase font-mono tracking-wider font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <X className="h-4 w-4" />
                        Cancel
                      </button>

                      <button
                        onClick={handleSaveOrder}
                        className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 border border-cyan-500/30 text-white rounded-xl text-xs uppercase font-mono tracking-wider font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(6,182,212,0.2)] hover:shadow-[0_0_30px_rgba(6,182,212,0.4)]"
                      >
                        <Save className="h-4 w-4" />
                        Save Order
                      </button>
                    </div>
                  </div>

                  {/* Arrange List Content */}
                  {arrangeList.length === 0 ? (
                    <div className="py-16 text-center border-2 border-dashed border-zinc-900 rounded-2xl space-y-4">
                      <Smartphone className="h-10 w-10 text-zinc-800 mx-auto animate-pulse" />
                      <div className="space-y-1">
                        <h4 className="text-sm font-mono text-zinc-400 font-bold uppercase tracking-wider">No Brands Registered</h4>
                        <p className="text-xs text-zinc-650 font-sans max-w-sm mx-auto leading-relaxed">Create some smartphones or mobile companies first to arrange them.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {arrangeList.map((phone, index) => {
                        const brandColors: Record<string, string> = {
                          apple: 'border-amber-500/10 hover:border-amber-500/30 bg-amber-950/5 text-amber-400',
                          iphone: 'border-amber-500/10 hover:border-amber-500/30 bg-amber-950/5 text-amber-400',
                          samsung: 'border-blue-500/10 hover:border-blue-500/30 bg-blue-950/5 text-blue-400',
                          vivo: 'border-cyan-500/10 hover:border-cyan-500/30 bg-cyan-950/5 text-cyan-400',
                          xiaomi: 'border-orange-500/10 hover:border-orange-500/30 bg-orange-950/5 text-orange-400',
                          oneplus: 'border-red-500/10 hover:border-red-500/30 bg-red-950/5 text-red-400',
                          realme: 'border-yellow-500/10 hover:border-yellow-500/30 bg-yellow-950/5 text-yellow-400',
                          oppo: 'border-emerald-500/10 hover:border-emerald-500/30 bg-emerald-950/5 text-emerald-400',
                          'google-pixel': 'border-purple-500/10 hover:border-purple-500/30 bg-purple-950/5 text-purple-400'
                        };
                        const borderAndBg = brandColors[phone.brand] || 'border-zinc-900 bg-zinc-950/25 text-cyan-400';

                        return (
                          <div
                            key={phone.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, index)}
                            onDragOver={(e) => handleDragOver(e, index)}
                            onDragEnd={handleDragEnd}
                            className={`bg-zinc-950/70 border ${borderAndBg} rounded-2xl p-3 sm:p-4 transition-all duration-200 flex items-center gap-3 md:gap-4 group cursor-grab active:cursor-grabbing hover:shadow-[0_0_15px_rgba(255,255,255,0.01)] ${draggedIdx === index ? 'opacity-40 scale-[0.99] border-cyan-500/40' : ''}`}
                          >
                            {/* Grab & Sequence Handles */}
                            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                              {/* Grab Handle UI (3 horizontal lines mockup) */}
                              <div className="p-2 bg-zinc-900/80 border border-zinc-855 hover:border-zinc-750 rounded-lg text-zinc-400 hover:text-white transition-colors">
                                <GripVertical className="h-4 w-4 select-none pointer-events-none text-zinc-500" />
                              </div>

                              {/* Manual Order Buttons (↑ / ↓) */}
                              <div className="flex flex-col gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleMoveBrand(index, 'up')}
                                  disabled={index === 0}
                                  className="p-1 bg-zinc-900/60 hover:bg-zinc-800 disabled:opacity-20 disabled:hover:bg-zinc-900/60 border border-zinc-850 text-zinc-500 hover:text-white rounded transition-colors cursor-pointer"
                                  title="Move Up"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveBrand(index, 'down')}
                                  disabled={index === arrangeList.length - 1}
                                  className="p-1 bg-zinc-900/60 hover:bg-zinc-800 disabled:opacity-20 disabled:hover:bg-zinc-900/60 border border-zinc-850 text-zinc-500 hover:text-white rounded transition-colors cursor-pointer"
                                  title="Move Down"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            {/* Thumbnail display */}
                            <div className="w-16 h-10 md:w-24 md:h-12 bg-zinc-900/80 rounded-lg border border-zinc-850 overflow-hidden shrink-0 relative">
                              <img
                                src={phone.image}
                                alt={phone.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>

                            {/* Dynamic telemetry information details */}
                            <div className="flex-1 min-w-0 text-left">
                              <div className="flex flex-wrap items-baseline gap-x-2">
                                <h4 className="font-display font-black text-xs sm:text-sm text-white tracking-tight leading-none">{phone.name}</h4>
                                <span className="font-mono text-[8px] sm:text-[9px] text-zinc-500 sm:font-bold uppercase tracking-widest">{phone.brand}</span>
                              </div>
                              <div className="space-y-0.5 mt-1 select-none">
                                <p className="font-sans text-[10px] sm:text-[11px] text-zinc-300 font-bold truncate">{phone.highlight}</p>
                                <p className="font-sans text-[9px] sm:text-[10px] text-zinc-500 leading-tight line-clamp-1">{phone.specs}</p>
                              </div>
                            </div>

                            {/* Visual Order Badge */}
                            <div className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-zinc-900/80 border border-zinc-850 rounded-lg text-[9px] sm:text-[10px] font-mono font-black text-zinc-400 select-none shrink-0 border-zinc-800">
                              #{index + 1}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                /* SMARTPHONES REGISTRY LIST VIEW */
                <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-6 sm:p-8 space-y-6">
                  {/* Registry Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 bg-cyan-950/40 border border-cyan-500/20 px-3 py-1 rounded-full text-[10px] font-mono uppercase text-cyan-400 font-bold">
                        <Database className="h-3 w-3" />
                        <span>INTELLIGENCE ARCHIVE</span>
                      </div>
                      <h3 className="font-display font-black text-xl text-white tracking-tight font-extrabold text-white">Smartphone Hardware Registry</h3>
                      <p className="text-xs text-zinc-500 font-sans leading-relaxed">System diagnostics, custom branding overrides, and provisioned devices currently routing to the visual terminal hubs.</p>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
                      <button
                        onClick={() => {
                          setArrangeList([...smartphones]);
                          setIsArrangingSmartphones(true);
                        }}
                        className="px-5 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500/20 text-zinc-300 hover:text-cyan-400 rounded-xl text-xs uppercase font-mono tracking-wider font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <GripVertical className="h-4 w-4 text-zinc-500" />
                        Sort Order
                      </button>

                      <button
                        onClick={() => setIsAddingSmartphone(true)}
                        className="px-5 py-3 bg-purple-600 hover:bg-purple-500 border border-purple-500/30 text-white rounded-xl text-xs uppercase font-mono tracking-wider font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(168,85,247,0.2)] hover:shadow-[0_0_30px_rgba(168,85,247,0.4)]"
                      >
                        <Plus className="h-4 w-4" />
                        Add Mobile
                      </button>
                    </div>
                  </div>

                  {/* Smartphones Inventory Group */}
                  {smartphones.length === 0 ? (
                    <div className="py-16 text-center border-2 border-dashed border-zinc-900 rounded-2xl space-y-4">
                      <Smartphone className="h-10 w-10 text-zinc-700 mx-auto animate-pulse" />
                      <div className="space-y-1">
                        <h4 className="text-sm font-mono text-zinc-400 font-bold uppercase tracking-wider">Empty Core Registry</h4>
                        <p className="text-xs text-zinc-600 font-sans max-w-sm mx-auto leading-relaxed">No provisioned smart phone mobile device records verified. Press "Add Mobile" above to spawn a hardware node.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {smartphones.map((phone) => {
                        // determine coloring according to brand
                        const brandColors: Record<string, {pill: string, label: string}> = {
                          apple: { pill: 'bg-amber-950/30 border border-amber-500/20 text-amber-400', label: 'Apple' },
                          iphone: { pill: 'bg-amber-950/30 border border-amber-500/20 text-amber-400', label: 'Apple' },
                          samsung: { pill: 'bg-blue-950/30 border border-blue-500/20 text-blue-400', label: 'Samsung' },
                          vivo: { pill: 'bg-cyan-950/30 border border-cyan-500/20 text-cyan-400', label: 'Vivo' },
                          xiaomi: { pill: 'bg-orange-950/30 border border-orange-500/20 text-orange-400', label: 'Xiaomi' },
                          oneplus: { pill: 'bg-red-950/30 border border-red-500/20 text-red-400', label: 'OnePlus' },
                          realme: { pill: 'bg-yellow-950/30 border border-yellow-500/20 text-yellow-400', label: 'Realme' },
                          oppo: { pill: 'bg-emerald-950/30 border border-emerald-500/20 text-emerald-400', label: 'Oppo' },
                          'google-pixel': { pill: 'bg-purple-950/30 border border-purple-500/20 text-purple-400', label: 'Google Pixel' }
                        };
                        const config = brandColors[phone.brand] || { pill: 'bg-zinc-900 border border-zinc-800 text-zinc-400', label: phone.brand.toUpperCase() };

                        return (
                          <div
                            key={phone.id}
                            className="bg-black/30 border border-zinc-900 rounded-2xl p-4.5 backdrop-blur-sm hover:border-zinc-800 transition-all flex items-start gap-4 hover:shadow-[0_0_20px_rgba(0,0,0,0.5)] group relative"
                          >
                            {/* Left Pane: Square Device display picture */}
                            <div className="relative w-24 h-24 bg-zinc-950 rounded-xl border border-zinc-900 overflow-hidden shrink-0 group">
                              <img
                                src={phone.image}
                                alt={phone.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                referrerPolicy="no-referrer"
                              />
                              
                              {/* Overlay Instant File Changer trigger element */}
                              <label className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-center px-1">
                                <UploadCloud className="h-4 w-4 text-cyan-400 animate-bounce" />
                                <span className="text-[7px] font-mono text-cyan-300 uppercase tracking-widest font-bold mt-1">Change Image</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      handleDirectSmartphoneImageChange(phone, e.target.files[0]);
                                    }
                                  }}
                                  className="hidden"
                                />
                              </label>
                            </div>

                            {/* Middle Pane: Specs and details fields */}
                            <div className="flex-1 min-w-0 space-y-1.5 text-left">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-display font-bold text-sm text-white group-hover:text-cyan-400 transition-colors">{phone.name}</span>
                                <span className={`px-2 py-0.5 rounded-md text-[8px] font-mono uppercase tracking-widest font-bold ${config.pill}`}>
                                  {config.label}
                                </span>
                              </div>

                              <div className="text-[10px] text-cyan-400/80 font-mono italic font-semibold leading-none">
                                {phone.highlight}
                              </div>

                              <div className="bg-black/40 border border-zinc-900 rounded-lg p-2 font-mono text-[9px] text-zinc-400 line-clamp-2 leading-relaxed">
                                {phone.specs}
                              </div>

                              {/* Direct text URL modifier box */}
                              <div className="flex items-center gap-1 bg-black/40 border border-zinc-905 rounded p-1">
                                <span className="text-[7px] font-mono text-zinc-650 uppercase px-1">URL:</span>
                                <input
                                  type="text"
                                  defaultValue={phone.image}
                                  onBlur={(e) => {
                                    if (e.target.value !== phone.image && e.target.value.trim() !== '') {
                                      handleDirectSmartphoneImageUrlChange(phone, e.target.value.trim());
                                    }
                                  }}
                                  placeholder="Paste visual URL to override..."
                                  className="w-full bg-transparent font-mono text-[8px] text-zinc-500 hover:text-zinc-400 focus:text-white transition-colors focus:outline-none"
                                />
                              </div>
                            </div>

                            {/* Action Buttons: Delete and Edit */}
                            <div className="flex items-center gap-1.5 shrink-0 align-self-start self-start">
                              <button
                                onClick={() => handleSmartphoneDeleteTrigger(phone.id, phone.name)}
                                className="p-1.5 bg-red-950/20 hover:bg-red-950 text-red-500 hover:text-white rounded-lg border border-red-950/60 transition-colors flex items-center justify-center cursor-pointer"
                                title="Delete Mobile Node Entry"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>

                              <button
                                onClick={() => handleEditSmartphoneTrigger(phone)}
                                className="p-1.5 bg-purple-950/20 hover:bg-purple-600 text-purple-400 hover:text-white rounded-lg border border-purple-950/60 transition-colors flex items-center justify-center cursor-pointer"
                                title="Edit Mobile Node Entry"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2.5: SECURE DATA EXTRACTION VAULT */}
          {activeTab === 'data-center' && (
            <div className="space-y-6 animate-fade-in text-left">
              {!isDataCenterUnlocked ? (
                /* SECURITY GATEWAY ENCLAVE */
                <div className="max-w-md mx-auto bg-zinc-950 border border-zinc-900 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 h-40 w-40 bg-red-500/5 rounded-full blur-3xl pointer-events-none" />
                  <div className="absolute -left-10 -bottom-10 h-40 w-40 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
                  
                  <div className="text-center space-y-3 relative z-10">
                    <div className="mx-auto w-12 h-12 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-center text-cyan-400 shadow-md">
                      <Lock className="h-6 w-6 animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 bg-cyan-950/45 border border-cyan-500/20 px-3 py-1 rounded-full text-[9px] font-mono uppercase text-cyan-400 font-bold tracking-widest leading-none">
                        <span>SECURITY SYSTEM LEVEL 03</span>
                      </div>
                      <h3 className="font-display font-black text-lg text-white uppercase tracking-tight font-extrabold mt-1.5">DATA EXTRACTION VAULT</h3>
                      <p className="text-xs text-zinc-400 font-sans max-w-xs mx-auto leading-relaxed">Warning: Entering private intelligence matrices. Access passcode authorization credentials verified on-the-fly.</p>
                    </div>
                  </div>

                  <form onSubmit={handleUnlockDataCenter} className="space-y-4 relative z-10">
                    <div className="space-y-2">
                      <label className="block text-[10px] font-mono text-zinc-400 uppercase tracking-widest font-bold">DEC-GATE PASSPHRASE PIN</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500 select-none">
                          <Lock className="h-4 w-4" />
                        </span>
                        <input
                          type="password"
                          value={dataCenterPin}
                          onChange={(e) => setDataCenterPin(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-[#0a0a0d] border border-zinc-850 hover:border-zinc-700 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20 rounded-xl py-3 pl-10 pr-4 text-center text-sm font-mono tracking-widest text-white transition-all shadow-inner focus:outline-none"
                          maxLength={10}
                          autoFocus
                        />
                      </div>
                      <p className="text-[10px] font-mono text-zinc-650 text-center leading-relaxed">Enter administrative security PIN to authorized credentials.</p>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 border border-cyan-500/20 text-white rounded-xl text-xs uppercase font-mono tracking-wider font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg hover:shadow-[0_0_25px_rgba(6,182,212,0.3)] font-black"
                    >
                      <Shield className="h-4 w-4 text-white" />
                      Decrypt &amp; Access Vault
                    </button>
                  </form>
                </div>
              ) : (
                /* AUTHORIZED ACCESS HUB - REDESIGNED SYSTEM CLOUD DESK WITH EXACTLY 2 CRITICAL OPTIONS */
                <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-6 sm:p-8 space-y-8 animate-fade-in text-left">
                  
                  {/* Dashboard Header Banner */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-zinc-900 pb-6">
                    <div className="space-y-1 text-left">
                      <div className="inline-flex items-center gap-1.5 bg-emerald-950/45 border border-emerald-500/25 px-3 py-1 rounded-full text-[10px] font-mono uppercase text-emerald-400 font-bold leading-none select-none">
                        <Shield className="h-3 w-3 animate-pulse text-emerald-400" />
                        <span>INTEGRITY VERIFIED // DECRYPTED</span>
                      </div>
                      <h3 className="font-display font-black text-2xl text-white tracking-tight font-extrabold mt-1 uppercase">DATA ENCLAVE &amp; BACKUP CENTER</h3>
                      <p className="text-xs text-zinc-500 font-sans leading-relaxed">
                        Securely manage, download, and restore your system data. Save complete copies of the entire website or reload saved backups to protect against accidental data deletions.
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setIsDataCenterUnlocked(false);
                        setBackupFileDetails(null);
                        triggerNotify("DE-AUTH SUCCESS: Secure data extraction enclave locked.");
                      }}
                      className="px-4.5 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white rounded-xl text-xs uppercase font-mono tracking-wider font-bold transition-all flex items-center gap-1.5 self-start md:self-center cursor-pointer shadow-sm select-none"
                    >
                      <Lock className="h-4 w-4 text-zinc-500" />
                      Lock Terminal
                    </button>
                  </div>

                  {/* Redesigned Single-Enclave Storage Portal */}
                  <div className="max-w-xl mx-auto w-full">
                    
                    {/* BACKUP DOWNLOAD CONSOLE CARD */}
                    <div className="bg-[#0c0c10]/95 border border-zinc-900/80 rounded-2.5xl p-6 sm:p-8 space-y-6 flex flex-col justify-between group hover:border-cyan-500/20 transition-all duration-300 relative overflow-hidden text-left">
                      <div className="absolute top-0 right-0 h-32 w-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />
                      
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-zinc-900/60 pb-3">
                          <div className="p-3 bg-cyan-950/30 border border-cyan-500/20 text-cyan-400 rounded-xl">
                            <Download className="h-6 w-6" />
                          </div>
                          <div className="text-right">
                            <span className="block text-[8px] font-mono text-zinc-500 uppercase tracking-widest leading-none">BACKUP FORMAT</span>
                            <span className="font-mono text-xs text-cyan-400 font-bold uppercase tracking-wider">UNIFIED TEXT / JSON</span>
                          </div>
                        </div>

                        <div className="space-y-2 text-left">
                          <h4 className="font-display font-black text-lg text-white tracking-tight uppercase">DOWNLOAD WHOLE WEBSITE DATA</h4>
                          <p className="font-sans text-xs text-zinc-400 leading-relaxed">
                            Compresses your entire database state (including <strong className="text-cyan-400">all Blog posts</strong>, categories, stats, <strong className="text-purple-400">Smartphones catalog</strong>, specific specifications, and indices) into a single secure text snapshot.
                          </p>
                          <div className="bg-[#050508] border border-zinc-900/60 rounded-xl p-4 text-[11px] text-zinc-400 font-mono space-y-2.5">
                            <div className="flex justify-between items-center">
                              <span className="text-zinc-500">Total Live Articles:</span>
                              <span className="text-cyan-400 font-bold">{articles.length} posts</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-zinc-500">Live Smartphone Specs:</span>
                              <span className="text-purple-400 font-bold">{smartphones.length} devices</span>
                            </div>
                          </div>
                          <p className="text-[10px] font-sans text-zinc-500 italic">
                            💡 Download safe text records anytime to maintain backup logs. The restore utility has been de-commissioned for server safety to protect critical production data.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={handleExportFullJSON}
                        className="w-full mt-4 py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 border border-cyan-500/20 text-white rounded-xl text-xs font-mono uppercase tracking-wider font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-[0_0_20px_rgba(6,182,212,0.2)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Website Backup (.json)
                      </button>
                    </div>

                  </div>

                  {/* Informational telemetry footer */}
                  <div className="border-t border-zinc-900 pt-5 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-3 text-zinc-550 select-none">
                    <p className="font-sans text-[10px] tracking-wide leading-relaxed text-zinc-500">
                      Unified backup system protects database columns autonomously. Backup tokens remain readable on any standard text processor.
                    </p>
                    <p className="font-mono text-[9px] uppercase tracking-widest text-[#06b6d4] font-bold">
                      AIDELLEX ULTRA-SECURE BACKUP CONSOLE // STEADY STATE
                    </p>
                  </div>

                </div>
              )}
            </div>
          )}

          {/* TAB 2.75: SORTER CONTROL BOARD */}
          {activeTab === 'sorter-control' && (
            <SorterControl 
              articles={articles} 
              onRefreshAll={() => {
                window.dispatchEvent(new Event('aidellex_articles_updated'));
              }} 
              onNavigate={onNavigate}
            />
          )}

          {/* TAB 2.85: BRANDING & LOGO CONTROL */}
          {activeTab === 'branding' && (
            <BrandingSettings />
          )}

          {/* TAB 3: DUAL-PANE SCI-FI COMPOSER & LIVE PREVIEW */}
          {activeTab === 'editor' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in items-start">
              
              {/* Form Input Container */}
              <form onSubmit={handleFormSubmit} className="bg-zinc-950 border border-zinc-900 rounded-3xl p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-zinc-905 pb-3">
                  <h3 className="font-display font-bold text-xs text-white uppercase tracking-widest flex items-center gap-2">
                    <Settings className="h-4 w-4 text-purple-500" />
                    {selectedArticleId ? 'Edit Briefing Core' : 'Write New Briefing'}
                  </h3>
                  <span className="text-[10px] font-mono text-cyan-400 uppercase font-bold">{selectedArticleId ? `ID: ${selectedArticleId}` : 'New Broadcast Node'}</span>
                </div>

                <div className="space-y-4">
                  {/* Title and Category */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2 space-y-1.5">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Briefing Headline</label>
                      <input
                        type="text"
                        required
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        placeholder="Enter briefing headline..."
                        className="w-full text-xs font-sans rounded-xl bg-black border border-zinc-800 focus:border-purple-500/50 outline-none p-3 text-zinc-200 transition-colors"
                      />
                    </div>
                    
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Category Selection</label>
                      
                      {/* Custom Futuristic Dropdown Select */}
                      <div className="relative z-[60]" ref={dropdownRef}>
                        <div 
                          onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                          className={`w-full text-xs font-mono rounded-xl bg-black border px-3 py-2 flex items-center justify-between cursor-pointer transition-all duration-300 select-none ${
                            isCategoryDropdownOpen 
                              ? getGlowStyles(selectedCategoryInfo.glowTheme).glow 
                              : 'border-zinc-800 text-zinc-300 hover:border-zinc-700/80 hover:bg-zinc-950/40 shadow-sm'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`p-1 rounded-lg border flex items-center justify-center transition-colors duration-200 ${
                              getGlowStyles(selectedCategoryInfo.glowTheme).iconBg
                            }`}>
                              {React.createElement(selectedCategoryInfo.icon, { className: 'h-3.5 w-3.5' })}
                            </div>
                            <div className="truncate max-w-[130px] sm:max-w-none text-left leading-tight">
                              <div className="font-bold tracking-wide uppercase text-white text-[11px] truncate">{selectedCategoryInfo.name}</div>
                              <div className="text-[7.5px] text-zinc-500 font-mono font-medium tracking-wider">ACTIVE CHANNEL</div>
                            </div>
                          </div>
                          {/* Dynamic Direction indicator */}
                          <div className="text-zinc-500 hover:text-zinc-400 transition-colors pointer-events-none pl-1 flex items-center">
                            <span className="font-mono text-[8px] select-none transition-transform duration-300" style={{ transform: isCategoryDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>▼</span>
                          </div>
                        </div>

                        <AnimatePresence>
                          {isCategoryDropdownOpen && (
                            <motion.div
                              initial={{ opacity: 0, y: 8, scale: 0.98 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 8, scale: 0.98 }}
                              transition={{ duration: 0.15, ease: "easeOut" }}
                              className="absolute z-[70] right-0 w-full md:min-w-[280px] md:max-w-[340px] mt-2 max-h-64 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950/95 p-1.5 shadow-[0_15px_35px_rgba(0,0,0,0.95),_0_0_15px_rgba(6,182,212,0.05)] backdrop-blur-xl cyber-dropdown-scrollbar"
                            >
                              <div className="grid grid-cols-1 gap-1">
                                {CATEGORIES_LIST.map((cat) => {
                                  const isSelected = cat.id === formCategory;
                                  const itemStyles = getGlowStyles(cat.glowTheme);
                                  return (
                                    <div
                                      key={cat.id}
                                      onClick={() => {
                                        setFormCategory(cat.id);
                                        setIsCategoryDropdownOpen(false);
                                      }}
                                      className={`flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer transition-all duration-200 select-none ${
                                        isSelected 
                                          ? `${itemStyles.glow} border shadow-[0_0_12px_rgba(255,255,255,0.02)] scale-[1.015]` 
                                          : `text-zinc-400 hover:text-white hover:bg-white/5 hover:scale-[1.012]`
                                      }`}
                                    >
                                      <div className="flex items-center gap-2">
                                        <div className={`p-1.5 rounded-md border flex items-center justify-center transition-all duration-200 ${
                                          isSelected ? itemStyles.iconBg : 'bg-black border-zinc-900 text-zinc-500 hover:text-zinc-300'
                                        }`}>
                                          {React.createElement(cat.icon, { className: 'h-3.5 w-3.5' })}
                                        </div>
                                        <div className="text-left leading-tight">
                                          <div className="text-[11px] font-bold uppercase tracking-wider">{cat.name}</div>
                                          <div className="text-[8px] text-zinc-500 font-mono uppercase tracking-widest font-normal">{cat.subtext}</div>
                                        </div>
                                      </div>
                                      {isSelected && (
                                        <span className="text-[8px] font-mono text-cyan-400 bg-cyan-950/30 border border-cyan-500/10 px-1.5 py-0.5 rounded uppercase font-bold tracking-widest select-none scale-90">
                                          ACTIVE
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  {/* DYNAMIC ROUTING TARGETS SECTION */}
                  <AnimatePresence mode="wait">
                    {formCategory !== 'smart-phones' ? (
                      <motion.div
                        key="navbar-targets"
                        initial={{ opacity: 0, height: 0, y: -10 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: 10 }}
                        transition={{ duration: 0.25 }}
                        className="bg-[#0b0b0f]/80 border border-zinc-900 rounded-2xl p-4 space-y-3 overflow-hidden"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-900/60 pb-2">
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-purple-400" />
                            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold">Navbar Category Targets</span>
                          </div>
                          <span className="text-[8px] font-mono text-zinc-600 uppercase tracking-wider">Multi-Select Routing Matrix</span>
                        </div>
                        
                        <p className="text-[10px] text-zinc-400 font-sans leading-relaxed">
                          Select map routes to distribute this article into specific main sectors. The briefing will instantly stream live into the navbar targets and corresponding sections.
                        </p>

                        <div className="flex flex-wrap gap-3 pt-1">
                          {[
                            { id: 'AI', label: 'AI Intelligence', colorClass: 'border-purple-500/30 text-purple-300 bg-purple-950/20 shadow-[0_0_15px_rgba(168,85,247,0.15)] bg-gradient-to-tr from-purple-500/10 to-purple-500/0' },
                            { id: 'EARNING', label: 'Earning', colorClass: 'border-emerald-500/30 text-emerald-300 bg-[#064e3b]/30 shadow-[0_0_15px_rgba(16,185,129,0.15)] bg-gradient-to-tr from-emerald-500/10 to-emerald-500/0' },
                            { id: 'TECH', label: 'Tech Focus', colorClass: 'border-cyan-500/30 text-cyan-300 bg-cyan-950/20 shadow-[0_0_15px_rgba(6,182,212,0.15)] bg-gradient-to-tr from-cyan-500/10 to-cyan-500/0' }
                          ].map((item) => {
                            const isSelected = formNavbarCategories.includes(item.id);
                            return (
                              <button
                                id={`navbar-target-${item.id.toLowerCase()}`}
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  if (isSelected) {
                                    setFormNavbarCategories(formNavbarCategories.filter(x => x !== item.id));
                                  } else {
                                    setFormNavbarCategories([...formNavbarCategories, item.id]);
                                  }
                                }}
                                className={`flex-1 min-w-[100px] text-center px-4 py-2.5 rounded-xl border text-[11px] font-mono font-bold uppercase tracking-wider transition-all duration-300 select-none cursor-pointer flex items-center justify-center gap-2 ${
                                  isSelected
                                    ? item.colorClass
                                    : 'bg-black border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-current animate-ping' : 'bg-zinc-700'}`} />
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="smart-phone-targets"
                        initial={{ opacity: 0, height: 0, y: -10 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: 10 }}
                        transition={{ duration: 0.25 }}
                        className="bg-[#0b0b0f]/80 border border-zinc-900 rounded-2xl p-4 space-y-4 overflow-hidden"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-900/60 pb-2">
                          <div className="flex items-center gap-2">
                            <Smartphone className="h-4 w-4 text-cyan-400" />
                            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold">Smart Phone Targets</span>
                          </div>
                          <span className="text-[8px] font-mono text-cyan-400 uppercase tracking-wider">Device Model Router</span>
                        </div>
                        
                        <p className="text-[10px] text-zinc-400 font-sans leading-relaxed">
                          Select target smart phone brand sub-sector. This briefing will automatically route and display live within the designated manufacturer node.
                        </p>

                        {/* Brand choice buttons */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                          {[
                            { id: 'apple', label: 'Apple', borderClass: 'border-amber-500/30 text-amber-300 bg-amber-950/20 shadow-[0_0_12px_rgba(245,158,11,0.1)]' },
                            { id: 'samsung', label: 'Samsung', borderClass: 'border-blue-500/30 text-blue-300 bg-blue-950/20 shadow-[0_0_12px_rgba(59,130,246,0.15)]' },
                            { id: 'vivo', label: 'Vivo', borderClass: 'border-cyan-500/30 text-cyan-300 bg-cyan-950/20 shadow-[0_0_12px_rgba(6,182,212,0.15)]' },
                            { id: 'xiaomi', label: 'Xiaomi', borderClass: 'border-orange-500/30 text-orange-300 bg-orange-950/20 shadow-[0_0_12px_rgba(249,115,22,0.15)]' },
                            { id: 'oneplus', label: 'OnePlus', borderClass: 'border-red-500/30 text-red-300 bg-red-950/20 shadow-[0_0_12px_rgba(239,68,68,0.15)]' },
                            { id: 'realme', label: 'Realme', borderClass: 'border-yellow-500/30 text-yellow-300 bg-yellow-950/20 shadow-[0_0_12px_rgba(234,179,8,0.15)]' },
                            { id: 'oppo', label: 'Oppo', borderClass: 'border-emerald-500/30 text-emerald-300 bg-emerald-950/20 shadow-[0_0_12px_rgba(16,185,129,0.15)]' },
                            { id: 'google-pixel', label: 'Google Pixel', borderClass: 'border-purple-500/30 text-purple-300 bg-purple-950/20 shadow-[0_0_12px_rgba(192,132,252,0.15)]' }
                          ].map((b) => {
                            const isSelected = formSelectedSmartphoneBrand === b.id;
                            return (
                              <button
                                id={`smartphone-brand-btn-${b.id}`}
                                key={b.id}
                                type="button"
                                onClick={() => setFormSelectedSmartphoneBrand(b.id)}
                                className={`text-center py-2 px-3 rounded-xl border text-[11px] font-mono font-bold uppercase tracking-wider transition-all duration-350 select-none cursor-pointer flex items-center justify-center gap-1.5 ${
                                  isSelected
                                    ? b.borderClass
                                    : 'bg-black border-zinc-850 text-zinc-500 hover:text-zinc-350 hover:border-zinc-700'
                                }`}
                              >
                                <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-current animate-pulse' : 'bg-transparent'}`} />
                                {b.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Product Sub-Category Selector */}
                        <div className="pt-3 border-t border-zinc-900/60 space-y-3">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2">
                              <Laptop className="h-4 w-4 text-cyan-400" />
                              <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold">Product Category</span>
                            </div>
                            
                            <button
                              type="button"
                              onClick={() => {
                                setShowAddNewDevice(!showAddNewDevice);
                                if (!showAddNewDevice) {
                                  playSpaceChime();
                                }
                              }}
                              className="text-[9px] font-mono px-2 py-1 rounded bg-cyan-950/40 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-900/30 transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-2.5 h-2.5" />
                              ADD DEVICE
                            </button>
                          </div>
                          
                          <p className="text-[10px] text-zinc-400 font-sans leading-relaxed">
                            Specify the correct hardware product category. Opting for <span className="text-cyan-400 font-mono font-semibold">MOBILE</span>, <span className="text-cyan-400 font-mono font-semibold font-bold">LAPTOP</span>, <span className="text-cyan-400 font-mono font-semibold">TABLET</span>, <span className="text-cyan-400 font-mono font-semibold">LED</span>, <span className="text-cyan-400 font-mono font-semibold">TECH</span> or <span className="text-cyan-400 font-mono font-semibold">WATCH</span> formats the article's badge on live cards.
                          </p>

                          {/* Dynamic Custom Device / Sub-category creator */}
                          <AnimatePresence>
                            {showAddNewDevice && (
                              <motion.div 
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                className="flex items-center gap-2 p-2.5 rounded-xl bg-[#030305]/85 border border-cyan-500/20 text-left"
                              >
                                <input
                                  type="text"
                                  value={newDeviceInput}
                                  onChange={(e) => setNewDeviceInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleRegisterCustomDevice();
                                    }
                                  }}
                                  placeholder="Type new device (e.g. EARBUDS, TOY)..."
                                  className="flex-1 min-w-0 bg-black/90 text-xs text-white px-3 py-1.5 rounded-lg border border-zinc-800 focus:border-cyan-500/50 outline-none font-sans"
                                />
                                <button
                                  type="button"
                                  onClick={handleRegisterCustomDevice}
                                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-black text-[10px] font-mono font-bold uppercase transition-all whitespace-nowrap cursor-pointer"
                                >
                                  ADD
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNewDeviceInput('');
                                    setShowAddNewDevice(false);
                                  }}
                                  className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-450 hover:text-white transition-all cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                            {customDeviceTypes.map((pt) => {
                              const isSelected = formProductType === pt.id;
                              return (
                                <button
                                  id={`product-type-btn-${pt.id}`}
                                  key={pt.id}
                                  type="button"
                                  onClick={() => setFormProductType(pt.id)}
                                  className={`text-center py-2 px-1.5 rounded-xl border text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider transition-all duration-350 select-none cursor-pointer flex items-center justify-center gap-1 ${
                                    isSelected
                                      ? pt.borderClass
                                      : 'bg-black border-zinc-850 text-zinc-500 hover:text-zinc-350 hover:border-zinc-700'
                                  }`}
                                >
                                  <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-current animate-pulse' : 'bg-transparent'}`} />
                                  {pt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Author metadata and profile image uploader */}
                  <div className="bg-[#0b0b0f]/80 border border-zinc-900 rounded-2xl p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-900/60 pb-2 mb-1">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-cyan-400" />
                        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold">Author Intel Metadata</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowStorageGuide(!showStorageGuide)}
                          className="text-[9px] font-mono text-cyan-400 hover:text-cyan-300 bg-cyan-950/40 border border-cyan-800/60 px-2 py-0.5 rounded-lg transition-all flex items-center gap-1 uppercase select-none cursor-pointer"
                        >
                          <Database className="h-2.5 w-2.5" /> {showStorageGuide ? "Hide Guide" : "Storage Setup Guide"}
                        </button>
                        <span className="hidden sm:inline text-[8px] font-mono text-zinc-650 uppercase tracking-wider">Identity Encrypted Matrix</span>
                      </div>
                    </div>

                    {/* Highly aesthetic Storage Setup Guide */}
                    {showStorageGuide && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-black/90 border border-cyan-500/25 rounded-xl p-4 text-left space-y-3.5 relative overflow-hidden"
                      >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/5 rounded-full blur-2xl pointer-events-none" />
                        <div className="flex items-start gap-2.5">
                          <Database className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">Supabase Storage Configuration Required</h4>
                            <p className="text-[10px] text-zinc-405 mt-1 leading-relaxed">
                              Supabase Storage requires public buckets for asset serving. Follow these steps to enable dynamic image uploads directly:
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10px]">
                          <div className="bg-zinc-950/60 border border-zinc-900 rounded-lg p-3 space-y-1.5 hover:border-zinc-800 transition-all">
                            <span className="text-[9px] font-mono text-cyan-400 font-bold uppercase tracking-wider">Option A: Simple GUI Manual Drag (Fast)</span>
                            <ol className="list-decimal pl-4 text-zinc-400 space-y-1">
                              <li>Navigate to your <strong className="text-white">Supabase Dashboard &rarr; Storage</strong>.</li>
                              <li>Click <strong className="text-white">Create a new bucket</strong>.</li>
                              <li>Enter exactly: <code className="bg-black border border-zinc-900 px-1 py-0.5 rounded text-cyan-400 text-[9px] font-mono">author-images</code></li>
                              <li>Set bucket type to <strong className="text-cyan-400">Public bucket</strong> (<strong className="text-white">ON</strong>) and click save.</li>
                              <li>Create another public bucket named: <code className="bg-black border border-zinc-900 px-1 py-0.5 rounded text-cyan-400 text-[9px] font-mono">article-images</code></li>
                              <li>Under <strong className="text-white">Policies</strong>, allow public inserts.</li>
                            </ol>
                          </div>

                          <div className="bg-zinc-950/60 border border-zinc-900 rounded-lg p-3 space-y-1.5 hover:border-zinc-800 transition-all">
                            <span className="text-[9px] font-mono text-purple-400 font-bold uppercase tracking-wider">Option B: SQL Editor (Instant)</span>
                            <p className="text-[9px] text-zinc-400 leading-normal mb-1">
                              Paste and run inside <strong className="text-white">SQL Editor</strong> in Supabase to provision buckets and security policies automatically:
                            </p>
                            <pre className="bg-black text-[7.5px] font-mono text-zinc-400 border border-zinc-900 p-2 rounded max-h-32 overflow-y-auto select-all leading-normal whitespace-pre-wrap">
{`-- Create buckets securely
insert into storage.buckets (id, name, public)
values ('author-images', 'author-images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('article-images', 'article-images', true)
on conflict (id) do nothing;

-- Configure storage select/insert policies
create policy "Public upload for author images" on storage.objects for insert with check (bucket_id = 'author-images');
create policy "Public select for author images" on storage.objects for select using (bucket_id = 'author-images');
create policy "Public upload for article images" on storage.objects for insert with check (bucket_id = 'article-images');
create policy "Public select for article images" on storage.objects for select using (bucket_id = 'article-images');`}
                            </pre>
                          </div>
                        </div>

                        <div className="text-[9px] text-zinc-500 font-mono flex items-center justify-between border-t border-zinc-900/60 pt-2 bg-black/40 px-1.5 py-1 rounded">
                          <span>💡 While buckets are unconfigured, base64 data preview acts as an automatic safe fallback!</span>
                          <button 
                            type="button" 
                            onClick={() => setShowStorageGuide(false)}
                            className="text-cyan-400 hover:underline uppercase text-[8px]"
                          >
                            Close Guide
                          </button>
                        </div>
                      </motion.div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1.5 text-left">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Security Author Name</label>
                        <input
                          type="text"
                          value={formAuthorName}
                          onChange={(e) => setFormAuthorName(e.target.value)}
                          placeholder="Author Name"
                          className="w-full text-xs font-mono rounded-xl bg-black border border-zinc-800 focus:border-purple-500/50 outline-none p-3 text-zinc-200 transition-colors"
                        />
                      </div>
                      <div className="space-y-1.5 text-left">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Author Professional Role</label>
                        <input
                          type="text"
                          value={formAuthorRole}
                          onChange={(e) => setFormAuthorRole(e.target.value)}
                          placeholder="e.g. Chief Intelligence Officer"
                          className="w-full text-xs font-mono rounded-xl bg-black border border-zinc-800 focus:border-purple-500/50 outline-none p-3 text-zinc-200 transition-colors"
                        />
                      </div>
                      <div className="space-y-1.5 text-left">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Estimated Reading Time</label>
                        <input
                          type="text"
                          value={formReadTime}
                          onChange={(e) => setFormReadTime(e.target.value)}
                          placeholder="e.g. 5 min read"
                          className="w-full text-xs font-mono rounded-xl bg-black border border-zinc-800 focus:border-purple-500/50 outline-none p-3 text-zinc-200 transition-colors"
                        />
                      </div>
                    </div>

                    {/* Author Profile Image Upload System */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                      <div className="md:col-span-8 space-y-2 text-left">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold">Author Profile Image (1:1 Ratio)</label>
                          {isUploadingAuthorAvatar && (
                            <span className="text-[8px] font-mono text-cyan-400 animate-pulse uppercase">UPLOADING...</span>
                          )}
                        </div>
                        <div
                          onDragEnter={handleAuthorDrag}
                          onDragOver={handleAuthorDrag}
                          onDragLeave={handleAuthorDrag}
                          onDrop={handleAuthorDrop}
                          className={`relative h-24 border border-dashed rounded-xl flex flex-col items-center justify-center p-2 transition-all overflow-hidden ${
                            authorDragActive 
                              ? 'border-cyan-400 bg-cyan-950/25 shadow-[0_0_15px_rgba(6,182,212,0.2)]' 
                              : 'border-zinc-800 bg-black hover:border-cyan-400/50'
                          }`}
                        >
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={handleAuthorFileChange}
                            className="absolute inset-0 opacity-0 cursor-pointer z-30 font-sans" 
                          />
                          <div className="relative z-20 flex flex-col items-center justify-center text-center pointer-events-none space-y-1">
                            <UploadCloud className={`h-4 w-4 text-cyan-400 ${isUploadingAuthorAvatar ? 'animate-bounce' : ''}`} />
                            <span className="text-[10px] text-zinc-400">Drag &amp; drop profile image or <span className="text-cyan-400 underline decoration-cyan-400/40">browse</span></span>
                            <span className="text-[7.5px] font-mono text-zinc-600 uppercase tracking-widest">Supports PNG, JPEG, WEBP up to 5MB</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Premium Preview Card */}
                      <div className="md:col-span-4 bg-[#07070a] border border-zinc-900 rounded-xl p-3 flex items-center gap-3 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-12 h-12 bg-cyan-400/5 rounded-full blur-xl pointer-events-none" />
                        <div className="relative w-12 h-12 shrink-0 rounded-lg overflow-hidden border border-zinc-900 shadow-[0_0_10px_rgba(34,211,238,0.1)] bg-black">
                          {isUploadingAuthorAvatar && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
                              <RefreshCcw className="h-4 w-4 text-cyan-400 animate-spin" />
                            </div>
                          )}
                          <img 
                            src={formAuthorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop'} 
                            alt="Author Preview" 
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover rounded-lg aspect-square"
                          />
                        </div>
                        <div className="text-left min-w-0 flex-1">
                          <div className="text-[11px] font-bold text-white truncate">{formAuthorName || 'Unknown Scientist'}</div>
                          <div className="text-[8.5px] font-mono text-zinc-400 truncate uppercase mt-0.5">{formAuthorRole || 'Identity Agent'}</div>
                          <span className="inline-block text-[7.5px] font-mono text-cyan-400 bg-cyan-950/40 px-1 py-0.2 rounded mt-1 uppercase tracking-wider scale-90 -translate-x-1 font-extrabold select-none">Live Node</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1 text-left">
                      <span className="text-[8px] font-mono uppercase text-zinc-500">Avatar Direct Web URL link (Alternative)</span>
                      <input
                        type="text"
                        value={formAuthorAvatar}
                        onChange={(e) => setFormAuthorAvatar(e.target.value)}
                        placeholder="Or override using an asset address link..."
                        className="w-full text-[10px] font-mono rounded-lg bg-black border border-zinc-800 focus:border-purple-500/20 px-2.5 py-1.5 text-zinc-400 outline-none"
                      />
                    </div>
                  </div>

                  {/* Summary Brief */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Short Summary Brief</label>
                    <textarea
                      required
                      value={formSummary}
                      onChange={(e) => setFormSummary(e.target.value)}
                      placeholder="Enter a short high-impact description summary for preview cards..."
                      rows={2}
                      className="w-full text-xs font-sans rounded-xl bg-black border border-zinc-800 focus:border-purple-500/50 outline-none p-3 text-zinc-200 transition-colors resize-none leading-relaxed"
                    />
                  </div>

                  {/* Dual Image Option: Cover URL + Glow Drag & Drop Upload Zone */}
                  <div className="space-y-3 bg-zinc-950/40 border border-zinc-900/60 p-4 rounded-2xl text-left">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold">Featured Main Image</label>
                      <span className="text-[8px] font-mono text-zinc-505 uppercase tracking-wider">Drag-and-drop or use live web url</span>
                    </div>

                    <div
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      className={`relative h-28 border border-dashed rounded-xl flex flex-col items-center justify-center p-3 transition-all overflow-hidden ${
                        dragActive 
                          ? 'border-cyan-405 bg-cyan-950/20 shadow-[0_0_15px_rgba(6,182,212,0.2)] scale-[1.005]' 
                          : 'border-zinc-800 bg-black hover:border-cyan-400/50'
                      }`}
                    >
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer z-30 font-sans text-xs" 
                      />

                      {formThumbnail ? (
                        <>
                          <img 
                            src={formThumbnail} 
                            alt="Background thumbnail override" 
                            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none" 
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-black/60 pointer-events-none" />
                        </>
                      ) : null}

                      <div className="relative z-20 flex flex-col items-center justify-center text-center pointer-events-none space-y-1">
                        <UploadCloud className={`h-5 w-5 text-cyan-400 transition-transform ${dragActive ? 'scale-110 animate-pulse' : ''}`} />
                        <span className="text-[11px] font-medium text-zinc-350">Drag &amp; drop file or <span className="text-cyan-400 underline decoration-cyan-400/40">browse locale</span></span>
                        <span className="text-[8px] font-mono text-zinc-500 uppercase tracking-widest">Base64 secure encoding storage</span>
                      </div>
                    </div>

                    <div className="space-y-1 text-left">
                      <span className="text-[8px] font-mono uppercase text-zinc-500">Image Web Address / URL Link override</span>
                      <input
                        type="text"
                        value={formThumbnail}
                        onChange={(e) => setFormThumbnail(e.target.value)}
                        placeholder="Or paste an external web address link directly..."
                        className="w-full text-[10px] font-mono rounded-lg bg-black border border-zinc-800 focus:border-purple-500/20 px-2.5 py-1.5 text-zinc-405"
                      />
                    </div>
                  </div>

                  {/* Content Editor with Visual Formatting Helpers (Visual WYSIWYG) */}
                  <div className="space-y-2 text-left">
                    <div className="flex items-center justify-between border-b border-zinc-900/60 pb-1.5 mb-1.5">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-[#a855f7] font-bold">Visual Briefing Body (Visual Rich Editor)</label>
                      <span className="text-[8px] font-mono text-zinc-500 uppercase tracking-widest">Dynamic selection formatting is live</span>
                    </div>

                    <div className="flex flex-col md:flex-row gap-2.5 items-stretch w-full">
                      {/* Left Badge/Title aligned perfectly with toolbar height */}
                      <div className="hidden md:flex flex-col items-center justify-center bg-[#0d0d12]/80 border border-zinc-800/80 rounded-2xl px-2.5 select-none shrink-0 w-10 transition-all duration-300 hover:border-purple-500/30 group relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-purple-500/40 to-transparent group-hover:h-[3px] group-hover:via-purple-400 transition-all" />
                        <span className="text-[8.5px] font-mono font-bold text-zinc-500 group-hover:text-purple-400 tracking-[0.25em] uppercase select-none leading-none mx-auto whitespace-nowrap" style={{ writingMode: 'vertical-lr', transform: 'rotate(180deg)' }}>
                          VISUAL RICH EDITOR
                        </span>
                      </div>

                      {/* Premium Cyber Glass Tool Suite */}
                      <div className="flex-1 flex flex-col gap-2 bg-[#08080c]/60 border border-zinc-800/80 rounded-2xl p-2 md:p-3 select-none backdrop-blur-md shadow-[0_4px_30px_rgba(0,0,0,0.4)] overflow-hidden">
                        {/* Unified Subgroups wrapper: Works perfectly on desktop, tablet, and mobile */}
                        <div className="flex flex-wrap items-center justify-start gap-1.5 md:gap-2">
                          
                          {/* Group 0: History Controls */}
                          <div className="flex items-center gap-1 bg-black/40 border border-zinc-900/40 p-1 rounded-xl shrink-0">
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleUndo(); }} 
                              disabled={editorHistoryIndex <= 0}
                              className={`h-7 w-7 flex items-center justify-center rounded-lg border transition-all duration-200 cursor-pointer ${
                                editorHistoryIndex <= 0
                                  ? 'opacity-30 cursor-not-allowed border-transparent text-zinc-650'
                                  : 'bg-[#050508] border-zinc-900 text-zinc-300 hover:border-purple-500/30 hover:text-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.1)] active:scale-95'
                              }`}
                              title="Undo Change (Ctrl + Z)"
                            >
                              <Undo className="h-3.5 w-3.5" />
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleRedo(); }} 
                              disabled={editorHistoryIndex >= editorHistory.length - 1}
                              className={`h-7 w-7 flex items-center justify-center rounded-lg border transition-all duration-200 cursor-pointer ${
                                editorHistoryIndex >= editorHistory.length - 1
                                  ? 'opacity-30 cursor-not-allowed border-transparent text-zinc-650'
                                  : 'bg-[#050508] border-zinc-900 text-zinc-300 hover:border-purple-500/30 hover:text-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.1)] active:scale-95'
                              }`}
                              title="Redo Change (Ctrl + Y)"
                            >
                              <Redo className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* Group A: Core Blocks & Headings */}
                          <div className="flex items-center gap-1 bg-black/40 border border-zinc-900/40 p-1 rounded-xl shrink-0">
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleHeading('h1'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.h1 
                                  ? 'text-purple-400 bg-purple-950/20 border-purple-500/30 shadow-[0_0_8px_rgba(168,85,247,0.15)] font-bold' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Heading 1"
                            >
                              H1
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleHeading('h2'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.h2 
                                  ? 'text-purple-400 bg-purple-950/20 border-purple-500/30 shadow-[0_0_8px_rgba(168,85,247,0.15)] font-bold' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Heading 2"
                            >
                              H2
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleHeading('h3'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.h3 
                                  ? 'text-emerald-400 bg-emerald-950/20 border-emerald-500/30 shadow-[0_0_8px_rgba(16,185,129,0.15)] font-bold' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Heading 3"
                            >
                              H3
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleHeading('p'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.p 
                                  ? 'text-blue-400 bg-blue-950/20 border-blue-500/30 shadow-[0_0_8px_rgba(59,130,246,0.15)] font-bold' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Paragraph"
                            >
                              P
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleFormat('formatBlock', 'blockquote'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.blockquote 
                                  ? 'text-violet-400 bg-violet-950/20 border-violet-500/30 shadow-[0_0_8px_rgba(139,92,246,0.15)]' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Quote block"
                            >
                              “ ”
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleFormat('formatBlock', 'pre'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.pre 
                                  ? 'text-cyan-400 bg-cyan-950/20 border-cyan-500/30 shadow-[0_0_8px_rgba(6,182,212,0.15)]' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Code block"
                            >
                              &lt;/&gt;
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleFormat('insertHorizontalRule'); }} 
                              className="text-[10px] font-mono h-7 px-2.5 bg-[#050508] hover:bg-zinc-900 border border-zinc-900 hover:border-zinc-700 text-zinc-400 hover:text-white rounded-lg transition-all duration-200 cursor-pointer whitespace-nowrap"
                              title="Insert divider line"
                            >
                              ― Divider
                            </button>
                          </div>

                          {/* Group B: Character Styles */}
                          <div className="flex items-center gap-1 bg-black/40 border border-zinc-900/40 p-1 rounded-xl shrink-0">
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleFormat('bold'); }} 
                              className={`text-[11px] font-mono h-7 w-7 flex items-center justify-center rounded-lg border font-bold transition-all duration-200 cursor-pointer ${
                                activeFormats.bold 
                                  ? 'text-pink-400 bg-pink-950/30 border-pink-500/50 shadow-[0_0_8px_rgba(236,72,153,0.3)]' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Bold Selection (B)"
                            >
                              B
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleFormat('italic'); }} 
                              className={`text-[11px] font-mono h-7 w-7 flex items-center justify-center rounded-lg border italic transition-all duration-200 cursor-pointer ${
                                activeFormats.italic 
                                  ? 'text-yellow-400 bg-yellow-950/30 border-yellow-500/50 shadow-[0_0_8px_rgba(234,179,8,0.3)]' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Italic Selection (I)"
                            >
                              I
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleFormat('underline'); }} 
                              className={`text-[11px] font-mono h-7 w-7 flex items-center justify-center rounded-lg border underline transition-all duration-200 cursor-pointer ${
                                activeFormats.underline 
                                  ? 'text-cyan-400 bg-cyan-950/30 border-cyan-500/50 shadow-[0_0_8px_rgba(6,182,212,0.3)]' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Underline Selection (U)"
                            >
                              U
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleFormat('strikeThrough'); }} 
                              className={`text-[11px] font-mono h-7 w-7 flex items-center justify-center rounded-lg border line-through transition-all duration-200 cursor-pointer ${
                                activeFormats.strikeThrough 
                                  ? 'text-zinc-300 bg-zinc-950/30 border-zinc-500/50 shadow-[0_0_8px_rgba(161,161,170,0.3)]' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Strikethrough Selection (S)"
                            >
                              S
                            </button>
                          </div>

                          {/* Group C: Lists & Structural Alignments */}
                          <div className="flex items-center gap-1 bg-black/40 border border-zinc-900/40 p-1 rounded-xl shrink-0">
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleFormat('insertUnorderedList'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.list 
                                  ? 'text-amber-400 bg-amber-950/20 border-amber-500/30 shadow-[0_0_8px_rgba(245,158,11,0.2)] font-bold' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Bullet standard list"
                            >
                              • List
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleFormat('insertOrderedList'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.orderedList 
                                  ? 'text-amber-400 bg-amber-950/20 border-amber-500/30 shadow-[0_0_8px_rgba(245,158,11,0.2)] font-bold' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white'
                              }`}
                              title="Numbered Ordered List"
                            >
                              1. List
                            </button>
                            
                            <div className="h-4 w-px bg-zinc-805 mx-1" />

                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleAlignment('left'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.alignLeft 
                                  ? 'text-cyan-400 bg-cyan-950/20 border border-cyan-500/30 font-bold shadow-[0_0_8px_rgba(6,182,212,0.15)] animate-[pulse_3s_infinite]' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-500 hover:text-zinc-300'
                              }`}
                              title="Left Align"
                            >
                              Left
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleAlignment('center'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.alignCenter 
                                  ? 'text-cyan-400 bg-cyan-950/20 border border-cyan-500/30 font-bold shadow-[0_0_8px_rgba(6,182,212,0.15)] animate-[pulse_3s_infinite]' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-500 hover:text-zinc-300'
                              }`}
                              title="Center Align"
                            >
                              Center
                            </button>
                            <button 
                              type="button" 
                              onMouseDown={(e) => { e.preventDefault(); handleAlignment('right'); }} 
                              className={`text-[10px] font-mono h-7 px-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                activeFormats.alignRight 
                                  ? 'text-cyan-400 bg-cyan-950/20 border border-cyan-500/30 font-bold shadow-[0_0_8px_rgba(6,182,212,0.15)] animate-[pulse_3s_infinite]' 
                                  : 'bg-[#050508] border-zinc-900 text-zinc-500 hover:text-zinc-300'
                              }`}
                              title="Right Align"
                            >
                              Right
                            </button>
                          </div>

                          {/* Group D: Font Family with LIVE Preview Popover */}
                          <div className="relative shrink-0">
                            <button 
                              type="button" 
                              onClick={() => { setIsFontDropdownOpen(!isFontDropdownOpen); setIsColorDropdownOpen(false); }}
                              className="bg-[#0b0c11]/80 hover:bg-[#13151f] border border-zinc-800/80 hover:border-zinc-650 text-zinc-300 hover:text-white text-[10px] font-mono h-7 px-3 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                              <span className="opacity-60">Font:</span> 
                              <span className="font-bold underline text-cyan-400 tracking-tight" style={{ fontFamily: activeFormats.fontFamily }}>
                                {activeFormats.fontFamily}
                              </span>
                              <span className="text-[7px]">▼</span>
                            </button>

                            {isFontDropdownOpen && (
                              <div className="absolute top-9 left-0 z-[100] w-52 max-h-64 overflow-y-auto bg-black/95 border border-zinc-800/90 rounded-xl p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-xl cyber-dropdown-scrollbar flex flex-col gap-0.5 animate-fadeIn">
                                {[
                                  { name: 'Inter', value: 'Inter, sans-serif' },
                                  { name: 'Space Grotesk', value: 'Space Grotesk, sans-serif' },
                                  { name: 'Orbitron', value: 'Orbitron, sans-serif' },
                                  { name: 'Rajdhani', value: 'Rajdhani, sans-serif' },
                                  { name: 'Exo 2', value: 'Exo 2, sans-serif' },
                                  { name: 'Audiowide', value: 'Audiowide, sans-serif' },
                                  { name: 'Bebas Neue', value: 'Bebas Neue, sans-serif' },
                                  { name: 'Cinzel', value: 'Cinzel, serif' },
                                  { name: 'JetBrains Mono', value: 'JetBrains Mono, monospace' }
                                ].map((f) => (
                                  <button
                                    key={f.name}
                                    type="button"
                                    onClick={() => {
                                      applyCustomStyle({ fontFamily: f.value });
                                      setIsFontDropdownOpen(false);
                                    }}
                                    className="w-full text-left text-[11px] text-zinc-400 hover:text-white hover:bg-zinc-900/60 transition-colors p-2 rounded-lg flex flex-col cursor-pointer border border-transparent hover:border-zinc-800/20"
                                  >
                                    <span style={{ fontFamily: f.value }} className="text-[11.5px] font-semibold tracking-wide">
                                      {f.name}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Group E: Text Color palette selector with custom preset color hexpicker */}
                          <div className="relative shrink-0">
                            <button 
                              type="button" 
                              onClick={() => { setIsColorDropdownOpen(!isColorDropdownOpen); setIsFontDropdownOpen(false); }}
                              className="bg-[#0b0c11]/80 hover:bg-[#13151f] border border-zinc-800/80 hover:border-zinc-650 text-zinc-300 hover:text-white text-[10px] font-mono h-7 px-3 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
                            >
                              <span className="h-3.5 w-3.5 rounded border border-white/20 shadow-sm shrink-0" style={{ backgroundColor: activeFormats.textColor }} />
                              <span className="font-bold tracking-wider text-[10px]" style={{ color: activeFormats.textColor }}>Format Color</span>
                              <span className="text-[7px]">▼</span>
                            </button>

                            {isColorDropdownOpen && (
                              <div className="absolute top-9 left-0 z-[100] w-60 bg-black/95 border border-zinc-800 rounded-xl p-3 shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-xl animate-fadeIn space-y-2.5">
                                <div>
                                  <span className="text-[8px] font-mono uppercase text-zinc-500 tracking-widest block mb-1.5 font-bold">Presets</span>
                                  <div className="grid grid-cols-4 gap-1.5">
                                    {[
                                      { name: 'Cyan', color: '#06b6d4' },
                                      { name: 'Purple', color: '#a855f7' },
                                      { name: 'Gold', color: '#fbbf24' },
                                      { name: 'Green', color: '#10b981' },
                                      { name: 'Rose', color: '#f43f5e' },
                                      { name: 'White', color: '#ffffff' },
                                      { name: 'Zinc', color: '#a1a1aa' }
                                    ].map((p) => (
                                      <button
                                        key={p.name}
                                        type="button"
                                        onClick={() => {
                                          applyCustomStyle({ color: p.color });
                                          setIsColorDropdownOpen(false);
                                        }}
                                        className="h-8 rounded-lg flex flex-col items-center justify-center p-0.5 border border-zinc-800 hover:border-zinc-500 hover:scale-[1.03] transition-all cursor-pointer relative group bg-[#08080c]"
                                        title={p.name}
                                      >
                                        <span className="h-3 w-3 rounded-full border border-white/10 shrink-0" style={{ backgroundColor: p.color }} />
                                        <span className="text-[6px] font-mono text-[#71717a] group-hover:text-zinc-300 uppercase mt-0.5">{p.name}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className="border-t border-zinc-900 pt-2 flex items-center justify-between gap-2">
                                  <span className="text-[8px] font-mono uppercase text-[#71717a]">Custom Solid</span>
                                  <div className="flex items-center gap-1.5">
                                    <input 
                                      type="color" 
                                      value={customColor}
                                      onChange={(e) => {
                                        setCustomColor(e.target.value);
                                        applyCustomStyle({ color: e.target.value });
                                      }}
                                      className="w-6 h-6 bg-transparent border-0 rounded cursor-pointer shrink-0" 
                                    />
                                    <input 
                                      type="text" 
                                      value={customColor}
                                      onChange={(e) => {
                                        setCustomColor(e.target.value);
                                        applyCustomStyle({ color: e.target.value });
                                      }}
                                      className="w-16 h-6 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-center text-zinc-300 outline-none focus:border-zinc-655 shrink-0"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Font Size Selector */}
                          <div className="flex items-center gap-1.5 bg-black/40 px-2 py-1 rounded-xl border border-zinc-900/40 shrink-0">
                            <span className="text-[8px] font-mono text-[#71717a] uppercase tracking-wider">Size:</span>
                            <select 
                              value={activeFormats.fontSize}
                              onChange={(e) => applyCustomStyle({ fontSize: e.target.value })}
                              className="bg-zinc-950 text-zinc-300 text-[10px] px-1 py-0.5 font-mono rounded border border-zinc-800 outline-none cursor-pointer"
                            >
                              <option value="12px">12px (Small)</option>
                              <option value="14px">14px (Base)</option>
                              <option value="16px">16px (Medium)</option>
                              <option value="18px">18px (Large)</option>
                              <option value="24px">24px (XL)</option>
                              <option value="32px">32px (XXL)</option>
                              <option value="40px">40px (Hero)</option>
                            </select>
                          </div>

                          {/* Line Height Selector */}
                          <div className="flex items-center gap-1.5 bg-black/40 px-2 py-1 rounded-xl border border-zinc-900/40 shrink-0">
                            <span className="text-[8px] font-mono text-[#71717a] uppercase tracking-wider">Line:</span>
                            <select 
                              value={activeFormats.lineHeight}
                              onChange={(e) => applyCustomStyle({ lineHeight: e.target.value })}
                              className="bg-zinc-950 text-zinc-300 text-[10px] px-1 py-0.5 font-mono rounded border border-zinc-800 outline-none cursor-pointer"
                            >
                              <option value="1.0">1.0 (Tight)</option>
                              <option value="1.4">1.4 (Default)</option>
                              <option value="1.6">1.6 (Relaxed)</option>
                              <option value="2.0">2.0 (Double)</option>
                            </select>
                          </div>

                          {/* Letter Spacing Selector */}
                          <div className="flex items-center gap-1.5 bg-black/40 px-2 py-1 rounded-xl border border-zinc-900/40 shrink-0">
                            <span className="text-[8px] font-mono text-[#71717a] uppercase tracking-wider">Spacing:</span>
                            <select 
                              value={activeFormats.letterSpacing}
                              onChange={(e) => applyCustomStyle({ letterSpacing: e.target.value })}
                              className="bg-zinc-950 text-zinc-300 text-[10px] px-1 py-0.5 font-mono rounded border border-zinc-800 outline-none cursor-pointer"
                            >
                              <option value="-0.5px">Tight</option>
                              <option value="0px">Normal</option>
                              <option value="1px">Track-Wide</option>
                              <option value="3px">Wide</option>
                              <option value="5px">Expansion</option>
                            </select>
                          </div>

                          {/* Transform Case Cases */}
                          <div className="flex items-center gap-1 shrink-0 bg-black/35 px-1.5 py-0.5 rounded-xl border border-zinc-900/40">
                            <button
                              type="button"
                              onMouseDown={(e) => { e.preventDefault(); applyCustomStyle({ textTransform: 'uppercase' }); }}
                              className={`text-[8.5px] font-mono h-6 px-1.5 rounded-md border transition-colors cursor-pointer ${activeFormats.textTransform === 'uppercase' ? 'text-purple-400 bg-purple-950/20 border-purple-500/30 font-bold' : 'bg-transparent border-transparent text-zinc-500 hover:text-zinc-300'}`}
                              title="UPPERCASE Text"
                            >
                              AA
                            </button>
                            <button
                              type="button"
                              onMouseDown={(e) => { e.preventDefault(); applyCustomStyle({ textTransform: 'lowercase' }); }}
                              className={`text-[8.5px] font-mono h-6 px-1.5 rounded-md border transition-colors cursor-pointer ${activeFormats.textTransform === 'lowercase' ? 'text-purple-400 bg-purple-950/20 border-purple-500/30 font-bold' : 'bg-transparent border-transparent text-zinc-500 hover:text-zinc-300'}`}
                              title="lowercase text"
                            >
                              aa
                            </button>
                            <button
                              type="button"
                              onMouseDown={(e) => { e.preventDefault(); applyCustomStyle({ textTransform: 'none' }); }}
                              className={`text-[8.5px] font-mono h-6 px-1.5 rounded-md border transition-all duration-200 cursor-pointer ${activeFormats.textTransform === 'none' ? 'text-zinc-300 bg-zinc-900 border-zinc-800 font-bold' : 'bg-transparent border-transparent text-[#71717a] hover:text-zinc-300'}`}
                              title="Reset standard capitalization and cases"
                            >
                              None
                            </button>
                          </div>

                          {/* Custom Sci-Fi Glow Shader Effect */}
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              if (activeFormats.glow) {
                                applyCustomStyle({ textShadow: 'none' });
                              } else {
                                applyCustomStyle({ 
                                  textShadow: `0 0 8px ${activeFormats.textColor !== '#e4e4e7' ? activeFormats.textColor : '#a855f7'}, 0 0 15px rgba(168,85,247,0.2)`
                                });
                              }
                            }}
                            className={`text-[9px] font-mono h-7 px-2.5 rounded-xl border transition-all duration-300 shrink-0 cursor-pointer flex items-center gap-1.5 ${
                              activeFormats.glow 
                                ? 'text-cyan-400 bg-cyan-950/20 border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.3)] font-bold animate-[pulse_2s_infinite]' 
                                : 'bg-[#050508] border-zinc-900 hover:border-cyan-500 hover:text-cyan-400 text-zinc-500 animate-none'
                            }`}
                          >
                            <span className={`inline-block w-1.5 h-1.5 rounded-full ${activeFormats.glow ? 'bg-cyan-400 animate-ping' : 'bg-[#18181b]'}`} />
                            CYBER GLOW LIGHT
                          </button>

                        </div>
                      </div>
                    </div>

                    {/* ContentEditable High Fidelity Editor area */}
                    <div 
                      ref={editorRef}
                      contentEditable={true}
                      onInput={handleEditorChange}
                      onBlur={handleEditorBlur}
                      onPaste={handlePaste}
                      onKeyUp={updateActiveStates}
                      onClick={updateActiveStates}
                      onMouseUp={updateActiveStates}
                      placeholder="Write your beautiful article content naturally here..."
                      className="w-full text-xs font-sans rounded-2xl bg-black border border-zinc-800 hover:border-zinc-700 focus:border-purple-500/50 outline-none p-5 text-zinc-200 transition-all min-h-[300px] max-h-[500px] overflow-y-auto prose prose-invert select-text leading-relaxed pointer-events-auto cyber-dropdown-scrollbar"
                      style={{
                        outline: 'none',
                        textAlign: textAlign,
                        fontSize: fontSize === 'sm' ? '0.85rem' : fontSize === 'lg' ? '1.1rem' : fontSize === 'xl' ? '1.2rem' : '0.925rem'
                      }}
                    />
                  </div>

                  {/* SEO METADATA CHANNELS */}
                  <div className="bg-zinc-900/10 border border-zinc-900/60 rounded-2xl p-4 space-y-4 text-left">
                    <div className="text-[11px] font-mono text-purple-400 tracking-widest uppercase font-bold flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5" />
                      Google SEO Details (Optional)
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans text-xs">
                      <div className="space-y-1">
                        <label className="text-[9px] font-mono uppercase text-zinc-500">SEO Title</label>
                        <input
                          type="text"
                          value={seoTitle}
                          onChange={(e) => setSeoTitle(e.target.value)}
                          placeholder="Enter a search-engine optimized title"
                          className="w-full text-[11px] font-sans rounded-lg bg-black/50 border border-zinc-800 focus:border-purple-500/20 outline-none p-2.5 text-zinc-300 animate-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-mono uppercase text-zinc-500">SEO Keywords</label>
                        <input
                          type="text"
                          value={seoKeywords}
                          onChange={(e) => setSeoKeywords(e.target.value)}
                          placeholder="ai, earning, money, tech"
                          className="w-full text-[11px] font-mono rounded-lg bg-black/50 border border-zinc-800 focus:border-purple-500/20 outline-none p-2.5 text-zinc-350 animate-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1 text-xs font-sans">
                      <label className="text-[9px] font-mono uppercase text-zinc-500">SEO Description</label>
                      <input
                        type="text"
                        value={seoDescription}
                        onChange={(e) => setSeoDescription(e.target.value)}
                        placeholder="Brief description of the article for Google search..."
                        className="w-full text-[11px] font-sans rounded-lg bg-black/50 border border-zinc-800 focus:border-purple-500/20 outline-none p-2.5 text-zinc-300 animate-none"
                      />
                    </div>
                  </div>

                  {/* Operational Settings Parameters */}
                  <div className="bg-zinc-900/20 border border-zinc-900 p-4 rounded-2xl flex flex-col sm:flex-row justify-between gap-4 text-left">
                    <div className="space-y-1">
                      <div className="text-[9px] font-mono uppercase text-zinc-500 mb-1">Feature Flag Settings</div>
                      <div className="flex flex-wrap gap-4">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={formTrending}
                            onChange={(e) => setFormTrending(e.target.checked)}
                            className="accent-purple-500 h-3.5 w-3.5 cursor-pointer"
                          />
                          <span className="text-[11px] font-mono text-zinc-400">Show in Trending Section</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={formLatest}
                            onChange={(e) => setFormLatest(e.target.checked)}
                            className="accent-cyan-500 h-3.5 w-3.5 cursor-pointer"
                          />
                          <span className="text-[11px] font-mono text-zinc-400">Show in Latest Articles List</span>
                        </label>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Submit Panel Action buttons */}
                <div className="flex gap-4">
                  <button
                    type="submit"
                    className="flex-1 py-3 text-xs font-mono uppercase font-black text-white rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-cyan-500 hover:shadow-[0_0_25px_rgba(168,85,247,0.4)] transition-all cursor-pointer text-center select-none active:scale-[0.99]"
                  >
                    {selectedArticleId ? '⚡️ RE-DEPLOY BRIEFING CORE' : '🚀 DEPLOY BRIEFING TO THE NETWORK'}
                  </button>
                  {selectedArticleId && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedArticleId(null);
                        handleCreateNewInit();
                      }}
                      className="px-5 py-3 text-xs font-mono uppercase bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:text-white text-zinc-300 rounded-xl transition-all cursor-pointer select-none"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

              </form>

              {/* Side-by-side Dual Real-time preview panel */}
              {showLivePreview ? (
                <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-6 space-y-4 lg:sticky lg:top-8 animate-fade-in text-left">
                  <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
                    <div className="flex items-center gap-2">
                      <Eye className="h-4 w-4 text-cyan-400" />
                      <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-300">Preview Deck Simulator</span>
                    </div>

                    {/* Responsive viewport simulators */}
                    <div className="flex items-center gap-1 bg-zinc-900/50 p-1 rounded-lg border border-zinc-900">
                      {(['desktop', 'tablet', 'mobile'] as const).map((dev) => (
                        <button
                          key={dev}
                          type="button"
                          onClick={() => setPreviewDevice(dev)}
                          className={`text-[8px] font-mono uppercase px-2 py-0.5 rounded transition-all cursor-pointer ${
                            previewDevice === dev 
                              ? 'bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 font-bold shadow-[0_0_10px_rgba(6,182,212,0.15)]' 
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          {dev}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Responsive simulation framing container */}
                  <div className="bg-black/40 border border-zinc-900/60 rounded-2xl p-4 overflow-hidden shadow-inner max-h-[70vh] overflow-y-auto font-sans text-left">
                    <div className={`mx-auto bg-black transition-all duration-350 p-3 md:p-6 text-zinc-200 border border-zinc-950 rounded-xl ${
                      previewDevice === 'mobile' ? 'max-w-[340px] text-xs' :
                      previewDevice === 'tablet' ? 'max-w-[550px]' :
                      'max-w-full'
                    }`}>
                      <div className="space-y-4">
                        {formThumbnail && (
                          <img
                            src={formThumbnail} 
                            alt="Cover thumbnail" 
                            className="w-full h-36 md:h-48 object-cover rounded-xl opacity-80 border border-zinc-900" 
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              // fallback
                              (e.target as HTMLImageElement).src="https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop";
                            }}
                          />
                        )}
                        
                        <div className="space-y-1.5 text-left">
                          <span className="inline-block px-2 py-0.5 rounded bg-purple-950/40 text-purple-400 border border-purple-500/30 font-mono text-[9px] uppercase tracking-wider">
                            {formCategory.toUpperCase()} Briefing
                          </span>
                          <h1 className="text-lg md:text-xl font-display font-medium text-white tracking-tight leading-snug">{formTitle || 'Placeholder Briefing Headline'}</h1>
                          <div className="flex items-center gap-3 text-[10px] text-zinc-400 font-mono py-1">
                            <img 
                              src={formAuthorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop'} 
                              alt="author preview" 
                              className="w-5 h-5 rounded-full object-cover border border-zinc-800"
                              referrerPolicy="no-referrer"
                            />
                            <div className="flex items-center gap-2">
                              <span>By <strong className="text-zinc-200">{formAuthorName || 'Author'}</strong> ({formAuthorRole || 'Researcher'})</span>
                              <span>•</span>
                              <span>{formReadTime || '5 min read'}</span>
                              <span>•</span>
                              <span className="text-cyan-400 font-bold">Broadcast Live</span>
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-zinc-900 pt-4 font-sans leading-relaxed text-zinc-300 text-left">
                          <div 
                            style={{ 
                              textAlign: textAlign,
                              fontSize: fontSize === 'sm' ? '0.8rem' : fontSize === 'lg' ? '1.15rem' : fontSize === 'xl' ? '1.25rem' : '0.925rem'
                            }}
                            className="prose prose-invert max-w-none text-zinc-300 block font-sans"
                            dangerouslySetInnerHTML={{ __html: prepareHighFidelityHtml(formContent) || '<p className="text-zinc-500 italic">Add visual body content above to see simulation...</p>' }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

            </div>
          )}

          {/* FUTURISTIC NETWORK DEPLOY SUCCESS CONFIRMATION OVERLAY */}
          <AnimatePresence>
            {showSuccessOverlay && deployedArticle && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-md font-sans"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 20 }}
                  className="relative max-w-lg w-full bg-[#0a0a0f] border-2 border-purple-500/30 rounded-3xl p-8 shadow-[0_0_50px_rgba(168,85,247,0.25)] overflow-hidden text-center space-y-6"
                >
                  {/* Tech Grid Background Deco */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-purple-600/10 rounded-full blur-[80px]" />
                  
                  {/* Spinning Glyph & Checkmark Icon */}
                  <div className="relative mx-auto h-20 w-20 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border border-dashed border-cyan-400/40 animate-[spin_10s_linear_infinite]" />
                    <div className="absolute inset-2 rounded-full border border-purple-500/30 animate-[spin_6s_linear_infinite_reverse]" />
                    <motion.div 
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, type: "spring", stiffness: 120 }}
                      className="h-12 w-12 rounded-full bg-gradient-to-tr from-purple-600 to-cyan-500 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.4)] relative z-10"
                    >
                      <svg className="h-6 w-6 text-white stroke-[3px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </motion.div>
                  </div>

                  <div className="space-y-2">
                    <motion.span 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.3 }}
                      className="inline-block px-3 py-1 font-mono text-[9px] uppercase tracking-[0.25em] text-cyan-400 bg-cyan-950/40 border border-cyan-500/20 rounded-full"
                    >
                      Aidellex Network Mainframe Synced
                    </motion.span>
                    <motion.h2 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                      className="text-xl md:text-2xl font-display font-black text-white tracking-tight uppercase"
                    >
                      ARTICLE SUCCESSFULLY DEPLOYED
                    </motion.h2>
                    <motion.p 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.5 }}
                      className="text-xs text-zinc-400 font-mono"
                    >
                      Your administrative publication is now fully decentralized and live.
                    </motion.p>
                  </div>

                  {/* Deployed Preview Card */}
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6 }}
                    className="p-4 bg-black/60 border border-zinc-900 rounded-2xl text-left font-mono text-xs space-y-2"
                  >
                    <div className="flex justify-between border-b border-zinc-950 pb-1.5 text-zinc-500 text-[10px]">
                      <span>TITLE</span>
                      <span className="text-cyan-400">/{deployedArticle.slug}</span>
                    </div>
                    <div className="font-semibold text-zinc-200 uppercase line-clamp-1 truncate">{deployedArticle.title}</div>
                    <div className="flex items-center gap-1.5 pt-1 text-[10px]">
                      <span className="text-zinc-650">CATEGORY:</span>
                      <span className="text-purple-400 uppercase tracking-widest font-bold">{deployedArticle.category.replace(/-/g, ' ')}</span>
                    </div>
                  </motion.div>

                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.7 }}
                    className="pt-2 flex flex-col sm:flex-row gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setShowSuccessOverlay(false);
                        setActiveTab('manage');
                        setSelectedArticleId(null);
                      }}
                      className="flex-1 py-3 text-xs font-mono uppercase bg-zinc-900 hover:bg-zinc-850 text-zinc-300 border border-zinc-855 rounded-xl transition-all font-semibold hover:text-white cursor-pointer"
                    >
                      Back to Manager
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSuccessOverlay(false);
                        handleCreateNewInit();
                      }}
                      className="flex-1 py-3 text-xs font-mono uppercase rounded-xl text-white bg-gradient-to-r from-purple-600 to-cyan-500 hover:shadow-[0_0_15px_rgba(168,85,247,0.3)] transition-all font-bold cursor-pointer"
                    >
                      Write Another
                    </button>
                  </motion.div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* FUTURISTIC PREMIUM RED WARNING DELETE CONFIRMATION INTERFACE */}
          {typeof document !== 'undefined' && createPortal(
            <AnimatePresence>
              {deleteId && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md font-sans"
                >
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0, y: 15 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 15 }}
                    transition={{ type: "spring", duration: 0.5 }}
                    className="relative max-w-md w-full bg-[#0a0505] border-2 border-red-500/30 rounded-3xl p-8 shadow-[0_0_50px_rgba(239,68,68,0.15)] overflow-hidden space-y-6"
                  >
                    {/* Tech Grid Background Deco */}
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-red-600/5 rounded-full blur-[80px]" />
                    
                    {/* Blinking Sci-fi Signal & Trash Icon */}
                    <div className="relative mx-auto h-20 w-20 flex items-center justify-center">
                      <div className="absolute inset-0 rounded-full border border-dashed border-red-500/20 animate-[spin_12s_linear_infinite]" />
                      <div className="absolute inset-2 rounded-full border border-red-500/30 animate-[spin_8s_linear_infinite_reverse]" />
                      <div className="absolute inset-0 rounded-full bg-red-500/5 animate-pulse" />
                      <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.15, type: "spring", stiffness: 120 }}
                        className="h-12 w-12 rounded-full bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.45)] relative z-10 text-white"
                      >
                        <Trash2 className="h-5 w-5 stroke-[2.5px]" />
                      </motion.div>
                    </div>

                    <div className="space-y-2 text-center">
                      <span className="inline-block px-3 py-1 font-mono text-[9px] uppercase tracking-[0.25em] text-red-400 bg-red-950/40 border border-red-500/20 rounded-full">
                        CRITICAL ACCESS CONTROL
                      </span>
                      <h2 className="text-lg font-display font-black text-white tracking-tight uppercase">
                        Confirm Permanent Erase
                      </h2>
                      <p className="text-xs text-zinc-450 leading-relaxed font-sans px-2">
                        Are you sure you want to permanently delete this article?
                      </p>
                      <div className="p-3 bg-red-950/20 border border-red-950/40 rounded-2xl max-w-sm mx-auto mt-2">
                        <p className="text-[11px] font-mono text-zinc-300 font-bold tracking-tight truncate">
                          "{deleteTitle}"
                        </p>
                        <p className="text-[9px] font-mono text-red-400 uppercase mt-1">This action cannot be undone</p>
                      </div>
                    </div>

                    {/* Operational Buttons */}
                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteId(null);
                          setDeleteTitle('');
                        }}
                        className="px-4 py-3 text-xs font-mono uppercase bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 hover:border-zinc-700 text-zinc-300 rounded-xl transition-all cursor-pointer font-bold"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmDelete}
                        className="px-4 py-3 text-xs font-mono uppercase bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white rounded-xl transition-all shadow-[0_4px_20px_rgba(239,68,68,0.25)] hover:shadow-[0_4px_24px_rgba(239,68,68,0.4)] hover:scale-[1.02] active:scale-95 cursor-pointer font-bold"
                      >
                        Delete Permanently
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )}

          {/* FUTURISTIC SMARTPHONE DELETION CONFIRMATION PORTAL */}
          {typeof document !== 'undefined' && createPortal(
            <AnimatePresence>
              {smartphoneDeleteId && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-md font-sans text-left"
                >
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0, y: 15 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 15 }}
                    transition={{ type: "spring", duration: 0.5 }}
                    className="relative max-w-md w-full bg-[#0a0505] border-2 border-red-500/30 rounded-3xl p-8 shadow-[0_0_50px_rgba(239,68,68,0.15)] overflow-hidden space-y-6 text-center"
                  >
                    {/* Tech Grid Background Deco */}
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-red-600/5 rounded-full blur-[80px]" />
                    
                    {/* Blinking Sci-fi Signal & Trash Icon */}
                    <div className="relative mx-auto h-20 w-20 flex items-center justify-center">
                      <div className="absolute inset-0 rounded-full border border-dashed border-red-500/20 animate-[spin_12s_linear_infinite]" />
                      <div className="absolute inset-2 rounded-full border border-red-500/30 animate-[spin_8s_linear_infinite_reverse]" />
                      <div className="absolute inset-0 rounded-full bg-red-500/5 animate-pulse" />
                      <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.15, type: "spring", stiffness: 120 }}
                        className="h-12 w-12 rounded-full bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.45)] relative z-10 text-white"
                      >
                        <Trash2 className="h-5 w-5 stroke-[2.5px]" />
                      </motion.div>
                    </div>

                    <div className="space-y-2 text-center">
                      <span className="inline-block px-3 py-1 font-mono text-[9px] uppercase tracking-[0.25em] text-red-400 bg-red-950/40 border border-red-500/20 rounded-full">
                        HARDWARE RECONSTRUCTION SYSTEM
                      </span>
                      <h2 className="text-lg font-display font-black text-white tracking-tight uppercase">
                        Confirm Permanent Delete
                      </h2>
                      <p className="text-xs text-zinc-400 leading-relaxed font-sans px-2">
                        Are you sure you want to permanently erase this smartphone hardware target entry?
                      </p>
                      <div className="p-3 bg-red-950/20 border border-red-950/40 rounded-2xl max-w-sm mx-auto mt-2">
                        <p className="text-[11px] font-mono text-zinc-300 font-bold tracking-tight truncate">
                          "{smartphoneDeleteName}"
                        </p>
                        <p className="text-[9px] font-mono text-red-400 uppercase mt-1">This action cannot be undone</p>
                      </div>
                    </div>

                    {/* Operational Buttons */}
                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSmartphoneDeleteId(null);
                          setSmartphoneDeleteName('');
                        }}
                        className="px-4 py-3 text-xs font-mono uppercase bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 hover:border-zinc-700 text-zinc-300 rounded-xl transition-all cursor-pointer font-bold"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmDeleteSmartphone}
                        className="px-4 py-3 text-xs font-mono uppercase bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white rounded-xl transition-all shadow-[0_4px_20px_rgba(239,68,68,0.25)] hover:shadow-[0_4px_24px_rgba(239,68,68,0.4)] hover:scale-[1.02] active:scale-95 cursor-pointer font-bold"
                      >
                        Confirm Delete
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )}

        </div>

      </div>
    </div>
  );
}
