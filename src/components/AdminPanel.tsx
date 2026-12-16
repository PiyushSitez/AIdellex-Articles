import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Edit3, Trash2, CheckCircle2, ChevronRight, LayoutDashboard, 
  Settings, FileText, Database, Radio, Globe, RefreshCcw, LogOut, ArrowLeft, Eye, UploadCloud, Sparkles,
  Undo, Redo, Users, DollarSign, TrendingUp, BellOff, Activity, Smartphone,
  GripVertical, Save, X, ArrowUp, ArrowDown, Download, Lock, Shield, Laptop, Search, SlidersHorizontal, Calendar, Clock,
  AlignLeft, AlignCenter, AlignRight, AlignJustify, Code2, Palette, Type, AlertCircle, AlertTriangle, RotateCcw, ImagePlus, Loader2, Braces
} from 'lucide-react';
import { Article } from '../types';
import { getSecurityState, saveSecurityState, getAdminSession, terminateAdminSession } from '../data';
import {
  uploadSupabaseImage,
  mapArticleToRow,
  getSupabaseArticleById,
  formatDateInputLocal,
  formatTimeInputLocal,
  buildPublishDateFields,
  parseArticleDateTimeForInput
} from '../lib/supabaseBlog';
import { getSmartphones, insertSmartphone, updateSmartphone, deleteSmartphone, saveSmartphonesOrder } from '../lib/supabaseSmartphones';
import { supabase } from '../lib/supabase';
import { Smartphone as SmartphoneType } from '../types';
import { AdminGuard } from './AdminGuard';
import { CATEGORIES_LIST, getArticleBrand } from '../categories';
import {
  GOOGLE_FONTS_CATALOG,
  DEFAULT_TYPOGRAPHY_SETTINGS,
  ArticleTypographySettings,
  composeArticleContent,
  extractEditorParts,
  extractHeadingFontFromKeywords,
  extractPlainTextExcerpt,
  insertFigureIntoSectionHtml,
  resolveGoogleFontCssValue,
  syncHeadingFontKeyword,
  validateArticleContent
} from '../lib/articleEngine';
import { isReactOrJsxCode, looksLikeStandaloneReactModule } from '../lib/articleCodeCompiler';
import { IsolatedArticleRenderer } from './IsolatedArticleRenderer';
import { isIPhone18ProArticle } from './IPhone18ProHeroBanner';
import SorterControl from './SorterControl';
import BrandingSettings from './BrandingSettings';
import { Logo } from './Logo';

interface AdminPanelProps {
  articles: Article[];
  onAddArticle: (article: Article) => Promise<void> | void;
  onUpdateArticle: (article: Article) => Promise<void> | void;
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
  // Guard access state (PIN sessionStorage gate)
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
  const [formCustomCss, setFormCustomCss] = useState('');
  const [formCustomJs, setFormCustomJs] = useState('');
  const [formSectionImages, setFormSectionImages] = useState<Record<string, string[]>>({});
  const [previewRuntimeError, setPreviewRuntimeError] = useState<string | null>(null);
  const [formTypography, setFormTypography] = useState<ArticleTypographySettings>({
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
  });
  const [editorMode, setEditorMode] = useState<'visual' | 'html' | 'css' | 'js'>('visual');
  const [showTypographyPanel, setShowTypographyPanel] = useState(false);
  const [formCategory, setFormCategory] = useState<string>('smart-phones');
  const [formThumbnail, setFormThumbnail] = useState('https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop');
  const [formAuthorName, setFormAuthorName] = useState('Aidellex Research Team');
  const [formAuthorAvatar, setFormAuthorAvatar] = useState('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop');
  const [formAuthorRole, setFormAuthorRole] = useState('Tech Specialist');
  const [formReadTime, setFormReadTime] = useState('5 min read');
  const [formPublishDate, setFormPublishDate] = useState<string>(() => formatDateInputLocal(new Date()));
  const [formPublishTime, setFormPublishTime] = useState<string>(() => formatTimeInputLocal(new Date()));
  const [hasCustomPublishDateTime, setHasCustomPublishDateTime] = useState<boolean>(false);
  
  // Custom futuristic states
  const [dragActive, setDragActive] = useState(false);
  const [authorDragActive, setAuthorDragActive] = useState(false);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [isUploadingAuthorAvatar, setIsUploadingAuthorAvatar] = useState(false);
  const [isUploadingInlineImage, setIsUploadingInlineImage] = useState(false);
  const [inlineImageProgress, setInlineImageProgress] = useState(0);
  const [inlineImageName, setInlineImageName] = useState('');
  const [inlineImageError, setInlineImageError] = useState<string | null>(null);
  const [uploadingSectionIndex, setUploadingSectionIndex] = useState<number | null>(null);
  const [uploadingSectionProgress, setUploadingSectionProgress] = useState(0);
  const [sectionUploadError, setSectionUploadError] = useState<{ index: number; message: string } | null>(null);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [showStorageGuide, setShowStorageGuide] = useState(false);
  const [isLoadingArticleForEdit, setIsLoadingArticleForEdit] = useState(false);
  const [isSavingArticle, setIsSavingArticle] = useState(false);
  const editFetchTokenRef = useRef<number>(0);
  const [deployedArticle, setDeployedArticle] = useState<{title: string, category: string, slug: string} | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteTitle, setDeleteTitle] = useState<string>('');
  const editorRef = useRef<HTMLDivElement>(null);
  const htmlTextareaRef = useRef<HTMLTextAreaElement>(null);
  const jsTextareaRef = useRef<HTMLTextAreaElement>(null);
  const inlineImageInputRef = useRef<HTMLInputElement>(null);
  const sectionImageInputRef = useRef<HTMLInputElement>(null);
  const pendingSectionTargetRef = useRef<{ index: number; name: string } | null>(null);
  const uploadingSectionRef = useRef<number | null>(null);
  uploadingSectionRef.current = uploadingSectionIndex;
  const savedVisualRangeRef = useRef<Range | null>(null);
  const htmlCursorRef = useRef<{ start: number; end: number } | null>(null);
  const jsCursorRef = useRef<{ start: number; end: number } | null>(null);
  const formContentRef = useRef<string>('');
  formContentRef.current = formContent;
  const formCustomJsRef = useRef<string>('');
  formCustomJsRef.current = formCustomJs;
  const formSectionImagesRef = useRef<Record<string, string[]>>({});
  formSectionImagesRef.current = formSectionImages;
  const visualInputTimerRef = useRef<number | null>(null);

  // Debounced preview & validation state (eliminates iframe reloads & heavy parsing on every keystroke)
  const [debouncedPreviewHtml, setDebouncedPreviewHtml] = useState('');
  const [debouncedPreviewCss, setDebouncedPreviewCss] = useState('');
  const [debouncedPreviewJs, setDebouncedPreviewJs] = useState('');
  const [debouncedPreviewSectionImages, setDebouncedPreviewSectionImages] = useState<Record<string, string[]>>({});
  const [debouncedPreviewTypography, setDebouncedPreviewTypography] = useState<ArticleTypographySettings>({
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
  });

  // Debounce HTML/CSS/JS typing for lag-free editing
  useEffect(() => {
    if (activeTab !== 'editor') return;
    const timer = window.setTimeout(() => {
      setDebouncedPreviewHtml(formContent);
      setDebouncedPreviewCss(formCustomCss);
      setDebouncedPreviewJs(formCustomJs);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [formContent, formCustomCss, formCustomJs, activeTab]);

  // Apply Heading & Body font changes immediately so Live Preview crossfades smoothly with zero delay
  useEffect(() => {
    if (activeTab !== 'editor') return;
    setDebouncedPreviewTypography(formTypography);
  }, [formTypography, activeTab]);

  // Live HTML5, CSS3 & JS/JSX validation (runs only on debounced editor content while in editor tab)
  const validationResult = useMemo(() => {
    if (activeTab !== 'editor') {
      return {
        valid: true,
        errors: [],
        warnings: [],
        detectedFonts: [],
        hasCustomCss: false,
        hasCustomJs: false,
        isReactArticle: false,
      };
    }
    return validateArticleContent(debouncedPreviewHtml, debouncedPreviewCss, debouncedPreviewJs);
  }, [debouncedPreviewHtml, debouncedPreviewCss, debouncedPreviewJs, activeTab]);

  // Detect if HTML contains document/stylesheet/script/React markup that contentEditable would strip
  const hasRichDocumentMarkup = useMemo(
    () =>
      /<!doctype|<html\b|<head\b|<style\b|<script\b/i.test(formContent) ||
      looksLikeStandaloneReactModule(formContent),
    [formContent]
  );
  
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
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right' | 'justify'>('left');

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

  const formatCompanyLabel = (brandId: string, fallbackName?: string) => {
    const known: Record<string, string> = {
      'apple': 'Apple',
      'samsung': 'Samsung',
      'vivo': 'Vivo',
      'xiaomi': 'Xiaomi',
      'oneplus': 'OnePlus',
      'realme': 'Realme',
      'oppo': 'Oppo',
      'google-pixel': 'Google Pixel',
    };
    const key = (brandId || '').toLowerCase().trim();
    if (known[key]) return known[key];
    if (fallbackName && fallbackName.trim() && fallbackName.toLowerCase().includes(key.replace(/-/g, ' '))) {
      return fallbackName.trim();
    }
    return key
      .split(/[-_\s]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  const availableCompanies = React.useMemo(() => {
    const defaults = [
      { id: 'apple', label: 'Apple' },
      { id: 'samsung', label: 'Samsung' },
      { id: 'vivo', label: 'Vivo' },
      { id: 'xiaomi', label: 'Xiaomi' },
      { id: 'oneplus', label: 'OnePlus' },
      { id: 'realme', label: 'Realme' },
      { id: 'oppo', label: 'Oppo' },
      { id: 'google-pixel', label: 'Google Pixel' },
    ];
    if (!smartphones || smartphones.length === 0) return defaults;

    const seen = new Set<string>();
    const list: Array<{ id: string; label: string }> = [];
    for (const phone of smartphones) {
      const id = (phone.brand || '').toLowerCase().trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      list.push({ id, label: formatCompanyLabel(id, phone.name) });
    }
    return list.length > 0 ? list : defaults;
  }, [smartphones]);

  const selectedCompanyInfo =
    availableCompanies.find((c) => c.id === formSelectedSmartphoneBrand) ||
    (formSelectedSmartphoneBrand
      ? { id: formSelectedSmartphoneBrand, label: formatCompanyLabel(formSelectedSmartphoneBrand) }
      : availableCompanies[0]);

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

  const applyLoadedContentToEditor = (rawContent: string, articleSeoKeywords?: string) => {
    const parsedParts = extractEditorParts(rawContent || '');
    const isJsOnly = !parsedParts.html.trim() && parsedParts.js.trim().length > 0;
    const shouldOpenHtmlMode =
      /<!doctype|<html\b|<head\b|<style\b|<script\b|<section\b|<article\b|<table\b|class="/i.test(parsedParts.html) ||
      looksLikeStandaloneReactModule(parsedParts.html) ||
      parsedParts.css.trim().length > 0;

    const resolvedTypography: ArticleTypographySettings = {
      headingFont: parsedParts.typography.headingFont || extractHeadingFontFromKeywords(articleSeoKeywords),
      bodyFont: parsedParts.typography.bodyFont || '',
      fontWeight: '',
      fontSize: '',
    };

    const nextMode: 'visual' | 'html' | 'js' = isJsOnly
      ? 'js'
      : shouldOpenHtmlMode
        ? 'html'
        : 'visual';

    formContentRef.current = parsedParts.html;
    formCustomJsRef.current = parsedParts.js;
    formSectionImagesRef.current = parsedParts.sectionImages || {};
    setFormContent(parsedParts.html);
    setFormCustomCss(parsedParts.css);
    setFormCustomJs(parsedParts.js);
    setFormSectionImages(parsedParts.sectionImages || {});
    setFormTypography(resolvedTypography);
    setDebouncedPreviewHtml(parsedParts.html);
    setDebouncedPreviewCss(parsedParts.css);
    setDebouncedPreviewJs(parsedParts.js);
    setDebouncedPreviewSectionImages(parsedParts.sectionImages || {});
    setDebouncedPreviewTypography(resolvedTypography);
    setPreviewRuntimeError(null);
    setSectionUploadError(null);
    setUploadingSectionIndex(null);
    setUploadingSectionProgress(0);
    setEditorMode(nextMode);
    if (editorRef.current && nextMode === 'visual') {
      editorRef.current.innerHTML = parsedParts.html;
    }
  };

  // Pre-fill editor on selecting existing article (automatically hydrates full content from Supabase)
  const handleEditInit = async (article: Article) => {
    const fetchToken = ++editFetchTokenRef.current;

    setSelectedArticleId(article.id);
    setFormTitle(article.title);
    setFormSlug(article.slug);
    setFormSummary(article.summary);
    setFormCategory(article.category);
    setFormThumbnail(article.thumbnail || '');
    setFormAuthorName(article.author?.name || 'Aidellex Research Team');
    setFormAuthorAvatar(article.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop');
    setFormAuthorRole(article.author?.role || 'Tech Specialist');
    setFormReadTime(article.readTime || '5 min read');
    const parsedDt = parseArticleDateTimeForInput(article);
    setFormPublishDate(parsedDt.date);
    setFormPublishTime(parsedDt.time);
    setHasCustomPublishDateTime(true);
    setFormTrending(article.trending || false);
    setFormLatest(article.latest || false);
    setFormDraft(false);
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

    // Apply any content already on the object immediately
    applyLoadedContentToEditor(article.content || '', article.seoKeywords);
    setActiveTab('editor');

    // Because lightweight list queries omit `content`, fetch the full article body from Supabase
    if (!article.content || article.content.trim().length < 5) {
      setIsLoadingArticleForEdit(true);
      try {
        const fullArticle = await getSupabaseArticleById(article.id);
        if (editFetchTokenRef.current !== fetchToken) return;
        if (fullArticle) {
          const fullDt = parseArticleDateTimeForInput(fullArticle);
          setFormPublishDate(fullDt.date);
          setFormPublishTime(fullDt.time);
          if (fullArticle.content) {
            applyLoadedContentToEditor(fullArticle.content, fullArticle.seoKeywords || article.seoKeywords);
          }
        }
      } catch (err) {
        console.warn('[Admin Edit] Failed to fetch full article content:', err);
      } finally {
        if (editFetchTokenRef.current === fetchToken) {
          setIsLoadingArticleForEdit(false);
        }
      }
    } else {
      setIsLoadingArticleForEdit(false);
    }

    triggerNotify(`Loaded article: ${article.title}`);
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

  // Build clean automatic slugs ONLY for newly created articles (preserve existing slug when editing)
  useEffect(() => {
    if (selectedArticleId) return;
    const generated = formTitle
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
    setFormSlug(generated);
  }, [formTitle, selectedArticleId]);

  // Sync state to the contentEditable instance
  useEffect(() => {
    if (editorRef.current) {
      if (editorRef.current.innerHTML !== formContent) {
        editorRef.current.innerHTML = formContent;
      }
    }
  }, [selectedArticleId, activeTab]);

  // Selection observer to auto-track formatting active states (RAF-throttled & active only in Visual mode)
  useEffect(() => {
    if (activeTab !== 'editor' || editorMode !== 'visual') return;
    let rafId: number | null = null;
    const handleSelectionChange = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0 && editorRef.current) {
          const range = selection.getRangeAt(0);
          if (editorRef.current.contains(range.startContainer)) {
            updateActiveStates();
          }
        }
      });
    };
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [activeTab, editorMode]);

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

  // Sync Visual contentEditable when switching into visual mode or loading an article
  useEffect(() => {
    if (activeTab === 'editor' && editorMode === 'visual' && editorRef.current) {
      if (editorRef.current.innerHTML !== formContent) {
        editorRef.current.innerHTML = formContent || '';
      }
      setEditorHistory([formContent || '']);
      setEditorHistoryIndex(0);
    }
  }, [activeTab, selectedArticleId, editorMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'editor' || editorMode !== 'visual') return;
      if (document.activeElement !== editorRef.current) return;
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
  }, [editorHistory, editorHistoryIndex, activeTab, editorMode]);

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

    const nextFormats = {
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
    };

    // Skip state update when toolbar state hasn't changed (prevents 3900-line re-renders on every keystroke)
    setActiveFormats((prev) => {
      const keys = Object.keys(nextFormats) as Array<keyof typeof nextFormats>;
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (prev[k] !== nextFormats[k]) {
          return nextFormats;
        }
      }
      return prev;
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

  const flushVisualEditorContent = (): string => {
    if (visualInputTimerRef.current !== null) {
      window.clearTimeout(visualInputTimerRef.current);
      visualInputTimerRef.current = null;
    }
    if (editorMode === 'visual' && editorRef.current) {
      const latest = editorRef.current.innerHTML;
      setFormContent(latest);
      return latest;
    }
    return formContent;
  };

  const handleEditorChange = (e: React.FormEvent<HTMLDivElement>) => {
    const html = e.currentTarget.innerHTML;
    if (visualInputTimerRef.current !== null) {
      window.clearTimeout(visualInputTimerRef.current);
    }
    // Debounce React state sync so typing in Visual mode stays 100% native 60fps
    visualInputTimerRef.current = window.setTimeout(() => {
      visualInputTimerRef.current = null;
      setFormContent(html);
    }, 180);
  };
  
  const handleEditorBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (visualInputTimerRef.current !== null) {
      window.clearTimeout(visualInputTimerRef.current);
      visualInputTimerRef.current = null;
    }
    setFormContent(e.currentTarget.innerHTML);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    
    // Retrieve the text and HTML representations from the clipboard
    const plainText = e.clipboardData.getData('text/plain') || '';
    const htmlData = e.clipboardData.getData('text/html') || '';

    // If user pasted standalone React/JSX code into Visual mode, route cleanly to the JS / React editor
    if (looksLikeStandaloneReactModule(plainText)) {
      formCustomJsRef.current = plainText;
      setFormCustomJs(plainText);
      setDebouncedPreviewJs(plainText);
      setEditorMode('js');
      triggerNotify('React / JSX detected — switched to JS / React mode.');
      return;
    }

    // If user pasted a complete HTML/CSS/Script document (e.g. from ChatGPT/Claude) into Visual mode,
    // preserve every single HTML5 tag, CSS3 rule, and <script> verbatim and switch to HTML mode.
    const isFullHtmlCssPaste = /<!doctype|<html\b|<head\b|<style\b|<script\b|@media\b|@keyframes\b|@import\b/i.test(plainText);
    if (isFullHtmlCssPaste) {
      let decodedFull = plainText;
      if (plainText.includes('&lt;') && !plainText.includes('<')) {
        const doc = new DOMParser().parseFromString(plainText, 'text/html');
        decodedFull = doc.documentElement.textContent || plainText;
      }
      setFormContent(decodedFull);
      setEditorMode('html');
      triggerNotify('Full HTML/CSS/Script detected — switched to HTML mode to preserve all code.');
      return;
    }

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
        if (sAttr && sAttr.includes('mso-')) {
          // Strip only Microsoft Word mso-* declarations while preserving all CSS3 properties including font-family
          const cleanedStyle = sAttr
            .split(';')
            .map((decl) => decl.trim())
            .filter((decl) => decl && !/^mso-/i.test(decl))
            .join('; ');
          if (cleanedStyle) {
            currentNode.setAttribute('style', cleanedStyle);
          } else {
            currentNode.removeAttribute('style');
          }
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

  const handleAlignment = (align: 'left' | 'center' | 'right' | 'justify') => {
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
    if (align === 'justify') document.execCommand('justifyFull', false);

    setTextAlign(align);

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

  // Inline Article Content Image Upload & Cursor-Aware <figure> Insertion
  const escapeHtmlAttr = (val: string) =>
    val
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const formatAltFromFilename = (name: string) => {
    const base = name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
    return base || 'Article image';
  };

  const saveVisualSelectionPosition = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current) {
      const range = sel.getRangeAt(0);
      if (editorRef.current.contains(range.commonAncestorContainer)) {
        savedVisualRangeRef.current = range.cloneRange();
        return;
      }
    }
    savedVisualRangeRef.current = null;
  };

  const saveHtmlCursorPosition = () => {
    const el = htmlTextareaRef.current;
    if (el) {
      htmlCursorRef.current = {
        start: el.selectionStart ?? el.value.length,
        end: el.selectionEnd ?? el.value.length,
      };
    }
  };

  const saveJsCursorPosition = () => {
    const el = jsTextareaRef.current;
    if (el) {
      jsCursorRef.current = {
        start: el.selectionStart ?? el.value.length,
        end: el.selectionEnd ?? el.value.length,
      };
    }
  };

  const triggerInlineImagePicker = () => {
    if (isUploadingInlineImage) return;
    setInlineImageError(null);
    if (editorMode === 'visual') {
      saveVisualSelectionPosition();
    } else if (editorMode === 'html') {
      saveHtmlCursorPosition();
    } else if (editorMode === 'js') {
      saveJsCursorPosition();
    }
    if (inlineImageInputRef.current) {
      inlineImageInputRef.current.value = '';
      inlineImageInputRef.current.click();
    }
  };

  const insertFigureIntoVisualEditor = (publicUrl: string, altText: string) => {
    const editorEl = editorRef.current;
    if (!editorEl) return;

    const figure = document.createElement('figure');
    figure.className = 'aidellex-article-figure';
    const img = document.createElement('img');
    img.src = publicUrl;
    img.alt = altText;
    img.loading = 'lazy';
    img.decoding = 'async';
    figure.appendChild(img);

    const trailingPara = document.createElement('p');
    trailingPara.innerHTML = '<br>';

    let inserted = false;
    const savedRange = savedVisualRangeRef.current;

    if (savedRange && editorEl.contains(savedRange.commonAncestorContainer)) {
      // Find the top-level child block inside editorEl so <figure> is never nested inside <p>/<h1>
      let topBlock: Node | null = savedRange.startContainer;
      while (topBlock && topBlock.parentNode !== editorEl) {
        topBlock = topBlock.parentNode;
      }

      if (topBlock && topBlock.parentNode === editorEl) {
        const isEmptyTextBlock =
          topBlock.nodeType === Node.ELEMENT_NODE &&
          ['P', 'DIV'].includes((topBlock as HTMLElement).tagName) &&
          (topBlock.textContent || '').trim() === '' &&
          !(topBlock as HTMLElement).querySelector('img, figure, table, video');

        if (isEmptyTextBlock) {
          editorEl.insertBefore(figure, topBlock);
          editorEl.replaceChild(trailingPara, topBlock);
        } else {
          const refNode = topBlock.nextSibling;
          editorEl.insertBefore(figure, refNode);
          editorEl.insertBefore(trailingPara, refNode);
        }
        inserted = true;
      }
    }

    if (!inserted) {
      editorEl.appendChild(figure);
      editorEl.appendChild(trailingPara);
    }

    // Place caret inside trailing paragraph so multiple images & text can follow cleanly
    const nextRange = document.createRange();
    nextRange.selectNodeContents(trailingPara);
    nextRange.collapse(true);
    savedVisualRangeRef.current = nextRange.cloneRange();

    const sel = window.getSelection();
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(nextRange);
    }

    if (visualInputTimerRef.current !== null) {
      window.clearTimeout(visualInputTimerRef.current);
      visualInputTimerRef.current = null;
    }

    const updatedHtml = editorEl.innerHTML;
    setFormContent(updatedHtml);
    setDebouncedPreviewHtml(updatedHtml);
    saveToHistory(updatedHtml);
    updateActiveStates();
  };

  const insertFigureIntoHtmlEditor = (snippet: string) => {
    const current = formContentRef.current || '';
    const cursor = htmlCursorRef.current;
    let insertAt = current.length;
    let selectionEnd = current.length;

    if (cursor && (cursor.start > 0 || cursor.end > 0 || document.activeElement === htmlTextareaRef.current)) {
      insertAt = Math.max(0, Math.min(cursor.start, current.length));
      selectionEnd = Math.max(insertAt, Math.min(cursor.end, current.length));
    } else {
      const bodyCloseIdx = current.search(/<\/body>/i);
      if (bodyCloseIdx !== -1) {
        insertAt = bodyCloseIdx;
        selectionEnd = bodyCloseIdx;
      }
    }

    const before = current.slice(0, insertAt);
    const after = current.slice(selectionEnd);
    const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
    const suffix = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
    const block = `${prefix}${snippet}${suffix}`;
    const next = `${before}${block}${after}`;
    const nextCaret = before.length + block.length;

    formContentRef.current = next;
    htmlCursorRef.current = { start: nextCaret, end: nextCaret };
    setFormContent(next);
    setDebouncedPreviewHtml(next);

    window.requestAnimationFrame(() => {
      const el = htmlTextareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const insertFigureIntoJsEditor = (snippet: string) => {
    const current = formCustomJsRef.current || '';
    const cursor = jsCursorRef.current;
    let insertAt = current.length;
    let selectionEnd = current.length;

    if (cursor && (cursor.start > 0 || cursor.end > 0 || document.activeElement === jsTextareaRef.current)) {
      insertAt = Math.max(0, Math.min(cursor.start, current.length));
      selectionEnd = Math.max(insertAt, Math.min(cursor.end, current.length));
    }

    const before = current.slice(0, insertAt);
    const after = current.slice(selectionEnd);
    const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
    const suffix = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
    const block = `${prefix}${snippet}${suffix}`;
    const next = `${before}${block}${after}`;
    const nextCaret = before.length + block.length;

    formCustomJsRef.current = next;
    jsCursorRef.current = { start: nextCaret, end: nextCaret };
    setFormCustomJs(next);
    setDebouncedPreviewJs(next);

    window.requestAnimationFrame(() => {
      const el = jsTextareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const handleInlineImageFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const selectedFiles = Array.from(files);
    setIsUploadingInlineImage(true);
    setInlineImageError(null);
    setInlineImageProgress(4);

    let uploadedCount = 0;

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        setInlineImageName(file.name);

        const publicUrl = await uploadSupabaseImage(file, 'article-images', {
          folder: 'inline',
          onProgress: (pct) => {
            const overall = Math.round(((i * 100 + pct) / selectedFiles.length));
            setInlineImageProgress(overall);
          },
        });

        const altText = formatAltFromFilename(file.name);
        const safeSrc = escapeHtmlAttr(publicUrl);
        const safeAlt = escapeHtmlAttr(altText);

        if (editorMode === 'visual') {
          insertFigureIntoVisualEditor(publicUrl, altText);
        } else if (editorMode === 'js') {
          const currentJs = formCustomJsRef.current || '';
          const usesJsx =
            !currentJs.trim() ||
            isReactOrJsxCode(currentJs) ||
            looksLikeStandaloneReactModule(currentJs);
          const snippet = usesJsx
            ? `<figure className="aidellex-article-figure">\n  <img src="${safeSrc}" alt="${safeAlt}" loading="lazy" decoding="async" />\n</figure>`
            : `"${safeSrc}"`;
          insertFigureIntoJsEditor(snippet);
        } else {
          const attrName = looksLikeStandaloneReactModule(formContentRef.current || '') ? 'className' : 'class';
          const figureSnippet = `<figure ${attrName}="aidellex-article-figure">\n  <img src="${safeSrc}" alt="${safeAlt}" loading="lazy" decoding="async" />\n</figure>`;
          insertFigureIntoHtmlEditor(figureSnippet);
        }

        uploadedCount++;
      }

      setInlineImageProgress(100);
      triggerNotify(
        uploadedCount > 1
          ? `SUCCESS: ${uploadedCount} images uploaded & inserted into article.`
          : 'SUCCESS: Image uploaded & inserted into article.'
      );
    } catch (err: any) {
      const msg = err?.message || 'Image upload failed. Please verify your Supabase Storage setup.';
      setInlineImageError(msg);
      if (/bucket|permission|row-level security|policy/i.test(msg)) {
        setShowStorageGuide(true);
      }
      triggerNotify(`UPLOAD ERROR: ${msg}`);
    } finally {
      window.setTimeout(() => {
        setIsUploadingInlineImage(false);
        setInlineImageProgress(0);
        setInlineImageName('');
      }, 320);
    }
  };

  // Section-Specific Preview Upload (inserts <figure> below target section heading without moving cursor)
  const handleSectionAddImageClick = useCallback((sectionIndex: number, sectionName: string) => {
    if (uploadingSectionRef.current !== null) return;
    setSectionUploadError(null);
    pendingSectionTargetRef.current = { index: sectionIndex, name: sectionName };
    if (sectionImageInputRef.current) {
      sectionImageInputRef.current.value = '';
      sectionImageInputRef.current.click();
    }
  }, []);

  const dismissSectionUploadError = useCallback(() => {
    setSectionUploadError(null);
  }, []);

  const insertFigureIntoVisualSection = (
    sectionIndex: number,
    publicUrl: string,
    altText: string
  ): boolean => {
    const editorEl = editorRef.current;
    if (!editorEl) return false;

    const matchedSections = editorEl.querySelectorAll(
      '.aidellex-section[data-aidellex-section], [data-aidellex-section]'
    );
    const targetSection = matchedSections[sectionIndex];
    if (!targetSection) return false;

    const figure = document.createElement('figure');
    figure.className = 'aidellex-article-figure';
    const img = document.createElement('img');
    img.src = publicUrl;
    img.alt = altText;
    img.loading = 'lazy';
    img.decoding = 'async';
    figure.appendChild(img);

    const headingEl = targetSection.querySelector('h1, h2, h3, h4, h5, h6');
    if (headingEl && headingEl.parentNode) {
      const headingParent = headingEl.parentElement;
      if (
        headingParent &&
        headingParent.tagName === 'HEADER' &&
        headingParent.parentElement === targetSection
      ) {
        headingParent.parentNode?.insertBefore(figure, headingParent.nextSibling);
      } else {
        headingEl.parentNode.insertBefore(figure, headingEl.nextSibling);
      }
    } else {
      targetSection.insertBefore(figure, targetSection.firstChild);
    }

    if (visualInputTimerRef.current !== null) {
      window.clearTimeout(visualInputTimerRef.current);
      visualInputTimerRef.current = null;
    }

    const updatedHtml = editorEl.innerHTML;
    formContentRef.current = updatedHtml;
    setFormContent(updatedHtml);
    setDebouncedPreviewHtml(updatedHtml);
    saveToHistory(updatedHtml);
    return true;
  };

  const handleSectionImageFile = async (files: FileList | null) => {
    const target = pendingSectionTargetRef.current;
    pendingSectionTargetRef.current = null;
    if (!files || files.length === 0 || !target) return;

    const file = files[0];
    setUploadingSectionIndex(target.index);
    setUploadingSectionProgress(4);
    setSectionUploadError(null);

    try {
      const publicUrl = await uploadSupabaseImage(file, 'article-images', {
        folder: 'inline',
        onProgress: (pct) => setUploadingSectionProgress(pct),
      });

      const altText = formatAltFromFilename(file.name);
      const safeSrc = escapeHtmlAttr(publicUrl);
      const safeAlt = escapeHtmlAttr(altText);
      const figureHtmlSnippet = `<figure class="aidellex-article-figure">\n  <img src="${safeSrc}" alt="${safeAlt}" loading="lazy" decoding="async" />\n</figure>`;
      const figureJsxSnippet = `<figure className="aidellex-article-figure">\n  <img src="${safeSrc}" alt="${safeAlt}" loading="lazy" decoding="async" />\n</figure>`;

      let inserted = false;

      if (editorMode === 'visual' && !hasRichDocumentMarkup && editorRef.current) {
        inserted = insertFigureIntoVisualSection(target.index, publicUrl, altText);
      }

      if (!inserted) {
        const latestHtmlSource =
          editorMode === 'visual' && editorRef.current
            ? editorRef.current.innerHTML
            : formContentRef.current || '';
        if (latestHtmlSource.trim()) {
          const isHtmlReact = looksLikeStandaloneReactModule(latestHtmlSource);
          const result = insertFigureIntoSectionHtml(
            latestHtmlSource,
            target.index,
            isHtmlReact ? figureJsxSnippet : figureHtmlSnippet,
            target.name
          );
          if (result.inserted) {
            inserted = true;
            formContentRef.current = result.html;
            setFormContent(result.html);
            setDebouncedPreviewHtml(result.html);
            if (editorMode === 'visual' && editorRef.current) {
              editorRef.current.innerHTML = result.html;
              saveToHistory(result.html);
            }
          }
        }
      }

      if (!inserted && formCustomJsRef.current.trim()) {
        const latestJsSource = formCustomJsRef.current;
        const jsIsReact = isReactOrJsxCode(latestJsSource);
        const jsResult = insertFigureIntoSectionHtml(
          latestJsSource,
          target.index,
          jsIsReact ? figureJsxSnippet : figureHtmlSnippet,
          target.name
        );
        if (jsResult.inserted) {
          inserted = true;
          formCustomJsRef.current = jsResult.html;
          setFormCustomJs(jsResult.html);
          setDebouncedPreviewJs(jsResult.html);
        }
      }

      // Dynamic sections (e.g. React `.map(...)` loops or JS DOM builders): bind image strictly to that exact section
      if (!inserted) {
        const sectionKey = (target.name || '').trim() || `__idx_${target.index}`;
        const prevMap = formSectionImagesRef.current || {};
        const existingUrls = Array.isArray(prevMap[sectionKey]) ? prevMap[sectionKey] : [];
        const nextMap: Record<string, string[]> = {
          ...prevMap,
          [sectionKey]: [...existingUrls, publicUrl],
        };
        formSectionImagesRef.current = nextMap;
        setFormSectionImages(nextMap);
        setDebouncedPreviewSectionImages(nextMap);
        inserted = true;
      }

      setUploadingSectionProgress(100);
      triggerNotify(`SUCCESS: Image added to "${target.name}".`);
    } catch (err: any) {
      const msg = err?.message || 'Section image upload failed. Please verify your Supabase Storage setup.';
      setSectionUploadError({ index: target.index, message: msg });
      if (/bucket|permission|row-level security|policy|unauthorized/i.test(msg)) {
        setShowStorageGuide(true);
      }
      triggerNotify(`UPLOAD ERROR: ${msg}`);
    } finally {
      window.setTimeout(() => {
        setUploadingSectionIndex(null);
        setUploadingSectionProgress(0);
      }, 280);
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
    editFetchTokenRef.current++;
    setIsLoadingArticleForEdit(false);
    setIsSavingArticle(false);
    setSelectedArticleId(null);
    setFormTitle('');
    setFormSlug('');
    setFormSummary('');
    formContentRef.current = '';
    formCustomJsRef.current = '';
    formSectionImagesRef.current = {};
    setFormContent('');
    setFormCustomCss('');
    setFormCustomJs('');
    setFormSectionImages({});
    setFormTypography({ ...DEFAULT_TYPOGRAPHY_SETTINGS });
    setDebouncedPreviewHtml('');
    setDebouncedPreviewCss('');
    setDebouncedPreviewJs('');
    setDebouncedPreviewSectionImages({});
    setDebouncedPreviewTypography({ ...DEFAULT_TYPOGRAPHY_SETTINGS });
    setPreviewRuntimeError(null);
    setSectionUploadError(null);
    setUploadingSectionIndex(null);
    setUploadingSectionProgress(0);
    setEditorMode('visual');
    setShowTypographyPanel(false);
    if (editorRef.current) {
      editorRef.current.innerHTML = '';
    }
    setFormCategory('smart-phones');
    setFormSelectedSmartphoneBrand(availableCompanies[0]?.id || 'apple');
    setFormProductType('smart-phone');
    setFormThumbnail('https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop');
    setFormAuthorName('Aidellex Research Team');
    setFormAuthorAvatar('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop');
    setFormAuthorRole('Tech Specialist');
    setFormReadTime('5 min read');
    const nowDt = new Date();
    setFormPublishDate(formatDateInputLocal(nowDt));
    setFormPublishTime(formatTimeInputLocal(nowDt));
    setHasCustomPublishDateTime(false);
    setFormTrending(false);
    setFormLatest(true);
    setFormNavbarCategories([]);
    setSeoTitle('');
    setSeoDescription('');
    setSeoKeywords('');
    
    setActiveTab('editor');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingArticle) return;
    if (isLoadingArticleForEdit) {
      triggerNotify("Loading full article content... please wait a moment.");
      return;
    }

    const latestHtml = flushVisualEditorContent();
    if (!formTitle.trim() || (!latestHtml.trim() && !formCustomJs.trim())) {
      triggerNotify("Title and content (HTML or JS/React) are required.");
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

    finalSeoKeywords = syncHeadingFontKeyword(finalSeoKeywords, formTypography.headingFont);

    const normalizedTypography: ArticleTypographySettings = {
      headingFont: formTypography.headingFont,
      bodyFont: formTypography.bodyFont,
      fontWeight: '',
      fontSize: '',
    };

    const composedContent = composeArticleContent(
      latestHtml,
      formCustomCss,
      normalizedTypography,
      formCustomJs,
      formSectionImages
    );
    const autoSummary = looksLikeStandaloneReactModule(latestHtml)
      ? ''
      : extractPlainTextExcerpt(composedContent, 160);
    const resolvedSummary = autoSummary || formSummary.trim() || formTitle;

    const existingArticle = selectedArticleId
      ? articles.find((a) => a.id === selectedArticleId)
      : undefined;

    const resolvedSlug =
      (formSlug && formSlug.trim()) ||
      existingArticle?.slug ||
      formTitle
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-') ||
      `article-${Date.now()}`;

    // Auto-stamp live current date & time for new articles unless user customized date/time;
    // when customized or editing, apply the exact selected date & time to both publishDate & publishedAt.
    const resolvedDateFields =
      !selectedArticleId && !hasCustomPublishDateTime
        ? buildPublishDateFields()
        : buildPublishDateFields(formPublishDate, formPublishTime);

    const payload: Article = {
      id: selectedArticleId || `art-${Date.now()}`,
      slug: resolvedSlug,
      title: formTitle,
      summary: resolvedSummary,
      content: composedContent,
      category: formCategory || 'smart-phones',
      thumbnail: formThumbnail,
      publishDate: resolvedDateFields.publishDate,
      publishedAt: resolvedDateFields.publishedAt,
      createdAt: existingArticle?.createdAt,
      readTime: formReadTime || '5 min read',
      views: existingArticle?.views || 24,
      trending: formTrending,
      latest: formLatest,
      seoTitle: seoTitle || formTitle,
      seoDescription: seoDescription || resolvedSummary,
      seoKeywords: finalSeoKeywords || formSelectedSmartphoneBrand || 'tech',
      author: {
        name: formAuthorName || 'Aidellex Research Team',
        avatar: formAuthorAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop",
        role: formAuthorRole || "Tech Specialist"
      },
      highlights: [resolvedSummary],
      navbarCategories: formNavbarCategories,
      productType: formCategory === 'smart-phones' ? formProductType : undefined
    };

    setIsSavingArticle(true);
    try {
      if (selectedArticleId) {
        await onUpdateArticle(payload);
      } else {
        await onAddArticle(payload);
      }

      // Play satisfactory space chord
      playSpaceChime();

      // Trigger Success Overlay
      setDeployedArticle({
        title: formTitle,
        category: payload.category,
        slug: payload.slug,
      });
      setShowSuccessOverlay(true);
    } catch (err: any) {
      console.error('[Admin Save Error]:', err);
      triggerNotify(`Save failed: ${err?.message || 'Could not update article in Supabase.'}`);
    } finally {
      setIsSavingArticle(false);
    }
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

  // Render Lock Screen if route doesn't have active authenticated admin session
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
  const navTabs: { id: 'overview' | 'manage' | 'smartphones' | 'sorter-control' | 'data-center' | 'branding'; label: string; count?: number }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'manage', label: 'Articles', count: articles.length },
    { id: 'smartphones', label: 'Devices', count: smartphones.length },
    { id: 'sorter-control', label: 'Order' },
    { id: 'data-center', label: 'Backup' },
    { id: 'branding', label: 'Branding' },
  ];

  const getCleanCategoryLabel = (cat: string) => {
    const cleanMap: Record<string, string> = {
      ai: 'AI',
      earning: 'Finance',
      tech: 'Tech',
      'smart-phones': 'Company',
      apps: 'Apps',
      business: 'Business',
      tips: 'Tips',
      crypto: 'Crypto',
    };
    return cleanMap[(cat || '').toLowerCase()] || (cat || 'General').replace(/[-_]/g, ' ');
  };

  const getArticleCompanyLabel = (art: Article) => {
    if ((art.category || '').toLowerCase() === 'smart-phones') {
      const brand = getArticleBrand(art);
      if (brand && brand !== 'none') {
        return formatCompanyLabel(brand);
      }
      return 'Company';
    }
    return getCleanCategoryLabel(art.category);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#050507] text-[#1F1F1F] dark:text-zinc-100 font-sans px-4 py-6 sm:px-6 lg:px-8 relative select-text transition-colors duration-300">
      {/* Clean Floating Notification Toast */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[99] bg-[#1F1F1F] dark:bg-white text-white dark:text-[#1F1F1F] font-sans text-xs sm:text-sm font-medium px-5 py-2.5 rounded-full shadow-lg"
          >
            {notification}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Clean Minimal Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-zinc-800/80">
          <div className="text-left">
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#1F1F1F] dark:text-white">
              Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => onNavigate('/')}
              className="px-4 py-2 rounded-full text-sm font-sans font-medium bg-[#F4F6F9] hover:bg-[#E8EAED] text-[#1F1F1F] dark:bg-white/[0.07] dark:hover:bg-white/12 dark:text-zinc-200 transition-colors cursor-pointer"
            >
              View Site
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-full text-sm font-sans font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              Log Out
            </button>
          </div>
        </div>

        {/* Minimalist Typography-Only Navigation Tabs (No Icons) */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-gray-200 dark:border-zinc-800/80 -mt-2">
          {navTabs.map((tab) => {
            const isTabActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-3 text-sm font-sans font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isTabActive
                    ? 'text-[#1967D2] dark:text-white'
                    : 'text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className={`ml-1.5 text-xs ${isTabActive ? 'text-[#1967D2]/80 dark:text-zinc-300' : 'text-[#5F6368]/70 dark:text-zinc-500'}`}>
                    {tab.count}
                  </span>
                )}
                {isTabActive && (
                  <motion.span
                    layoutId="admin-active-tab-line"
                    transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                    className="absolute left-3 right-3 bottom-0 h-[2px] rounded-full bg-[#1967D2] dark:bg-white"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Clean Search Bar for Articles Tab */}
        <AnimatePresence>
          {activeTab === 'manage' && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full"
            >
              <div className="relative w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F6368] dark:text-zinc-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search articles by title, category, or slug..."
                  value={adminSearchQuery}
                  onChange={(e) => setAdminSearchQuery(e.target.value)}
                  className="w-full bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] rounded-full py-3 pl-11 pr-10 text-sm font-sans text-[#1F1F1F] dark:text-white placeholder-[#5F6368] dark:placeholder-zinc-500 outline-none transition-colors"
                />
                {adminSearchQuery && (
                  <button
                    onClick={() => setAdminSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-400 dark:hover:text-white rounded-full transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Multi-Tab Render Screens with Smooth GPU-Composited Section Transitions */}
        <div className="pt-2">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
          
          {/* TAB 1: CLEAN OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* 3 Clean Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
                <div className="p-6 rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 space-y-2 text-left transition-colors">
                  <div className="text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                    Total Articles
                  </div>
                  <div className="text-3xl sm:text-4xl font-display font-bold text-[#1F1F1F] dark:text-white tracking-tight">
                    {articles.length}
                  </div>
                  <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-500">
                    Published on Aidellex
                  </div>
                </div>

                <div className="p-6 rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 space-y-2 text-left transition-colors">
                  <div className="text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                    Active Readers
                  </div>
                  <div className="text-3xl sm:text-4xl font-display font-bold text-[#1967D2] dark:text-[#8AB4F8] tracking-tight">
                    {activeVisitorsCount}
                  </div>
                  <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-500">
                    Currently browsing
                  </div>
                </div>

                <div className="p-6 rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 space-y-2 text-left transition-colors">
                  <div className="text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                    Signed In As
                  </div>
                  <div className="text-2xl sm:text-[26px] font-display font-bold text-[#1F1F1F] dark:text-white tracking-tight truncate pt-1">
                    Piyush Sharma
                  </div>
                  <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-500">
                    Administrator
                  </div>
                </div>
              </div>

              {/* Recent Articles Card */}
              <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 overflow-hidden text-left">
                <div className="px-6 py-5 border-b border-gray-200/80 dark:border-white/10 flex items-center justify-between gap-4">
                  <h2 className="font-display font-bold text-base sm:text-lg text-[#1F1F1F] dark:text-white">
                    Recent Articles
                  </h2>
                  <button
                    onClick={handleCreateNewInit}
                    className="px-4 py-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white text-xs sm:text-sm font-sans font-medium transition-colors cursor-pointer"
                  >
                    New Article
                  </button>
                </div>

                <div className="divide-y divide-gray-200/70 dark:divide-white/5">
                  {articles.length === 0 ? (
                    <div className="p-8 text-center text-sm font-sans text-[#5F6368] dark:text-zinc-400">
                      No articles published yet.
                    </div>
                  ) : (
                    articles.slice(0, 6).map((art) => (
                      <div
                        key={art.id}
                        className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="font-display font-semibold text-sm sm:text-base text-[#1F1F1F] dark:text-white truncate">
                            {art.title}
                          </div>
                          <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-400">
                            {getArticleCompanyLabel(art)} &middot; {art.publishDate}
                          </div>
                        </div>
                        <button
                          onClick={() => handleEditInit(art)}
                          className="px-3.5 py-1.5 rounded-full text-xs font-sans font-medium bg-white dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 text-[#1F1F1F] dark:text-zinc-200 hover:border-[#1967D2] dark:hover:border-[#8AB4F8] transition-colors cursor-pointer shrink-0"
                        >
                          Edit
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CLEAN ARTICLES LIST */}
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
              <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 overflow-hidden text-left">
                <div className="px-6 py-5 border-b border-gray-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="font-display font-bold text-base sm:text-lg text-[#1F1F1F] dark:text-white">
                    All Articles
                  </h2>
                  <button
                    onClick={handleCreateNewInit}
                    className="px-4 py-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white text-xs sm:text-sm font-sans font-medium transition-colors self-start sm:self-auto cursor-pointer"
                  >
                    New Article
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-gray-200/80 dark:border-white/10 text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                        <th className="py-3.5 px-6">Title</th>
                        <th className="py-3.5 px-4">Company</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200/70 dark:divide-white/5">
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
                            className={`hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors ${
                              isMatch ? 'bg-[#E8F0FE]/60 dark:bg-[#1967D2]/10' : ''
                            }`}
                          >
                            <td className="py-4 px-6 space-y-1">
                              <div className="font-display font-semibold text-sm text-[#1F1F1F] dark:text-white leading-snug line-clamp-1 max-w-md">
                                {art.title}
                              </div>
                              <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-400 line-clamp-1">
                                {art.publishDate} &middot; {art.author?.name || 'Aidellex Team'}
                              </div>
                            </td>
                            <td className="py-4 px-4 text-xs font-sans text-[#3C4043] dark:text-zinc-300 whitespace-nowrap">
                              {getArticleCompanyLabel(art)}
                            </td>
                            <td className="py-4 px-4 whitespace-nowrap">
                              <div className="flex flex-wrap items-center gap-1.5 text-xs font-sans">
                                {art.trending && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 font-medium">
                                    Trending
                                  </span>
                                )}
                                {art.latest && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-[#1967D2]/10 text-[#1967D2] dark:text-[#8AB4F8] font-medium">
                                    Latest
                                  </span>
                                )}
                                {!art.trending && !art.latest && (
                                  <span className="text-[#5F6368] dark:text-zinc-500">Published</span>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-6 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleEditInit(art)}
                                  className="px-3 py-1.5 rounded-full text-xs font-sans font-medium bg-white dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 text-[#1F1F1F] dark:text-zinc-200 hover:border-[#1967D2] dark:hover:border-[#8AB4F8] transition-colors cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteTrigger(art.id, art.title)}
                                  className="px-3 py-1.5 rounded-full text-xs font-sans font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
                                >
                                  Delete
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

          {/* TAB: DEVICES */}
          {activeTab === 'smartphones' && (
            <div className="space-y-6 text-left">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={isAddingSmartphone ? 'add-device' : isArrangingSmartphones ? 'arrange-devices' : 'devices-list'}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
              {isAddingSmartphone ? (
                <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-6 sm:p-8 space-y-6">
                  <div className="flex items-center justify-between border-b border-gray-200/80 dark:border-white/10 pb-4">
                    <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
                      {editingSmartphoneId ? 'Edit Device' : 'Add Device'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingSmartphone(false);
                        setEditingSmartphoneId(null);
                        setSmartphoneName('');
                        setSmartphoneBrand('apple');
                        setSmartphoneHighlight('');
                        setSmartphoneSpecs('');
                        setSmartphoneImage('');
                      }}
                      className="px-4 py-2 rounded-full bg-white dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 text-xs sm:text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back
                    </button>
                  </div>

                  <form onSubmit={handleCreateSmartphone} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label htmlFor="smart-brand" className="block text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                          Brand
                        </label>
                        <input
                          id="smart-brand"
                          type="text"
                          required
                          value={smartphoneBrand}
                          onChange={(e) => setSmartphoneBrand(e.target.value)}
                          placeholder="apple, samsung, google-pixel..."
                          className="w-full bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] rounded-xl px-4 py-2.5 font-sans text-sm text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-zinc-500 focus:outline-none transition-colors"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="smart-highlight" className="block text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                          Highlight
                        </label>
                        <input
                          id="smart-highlight"
                          type="text"
                          value={smartphoneHighlight}
                          onChange={(e) => setSmartphoneHighlight(e.target.value)}
                          placeholder="AI Camera Systems"
                          className="w-full bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] rounded-xl px-4 py-2.5 font-sans text-sm text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-zinc-500 focus:outline-none transition-colors"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="smart-specs" className="block text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                          Specs
                        </label>
                        <textarea
                          id="smart-specs"
                          rows={3}
                          value={smartphoneSpecs}
                          onChange={(e) => setSmartphoneSpecs(e.target.value)}
                          placeholder="Key specs..."
                          className="w-full bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] rounded-xl px-4 py-2.5 font-sans text-sm text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-zinc-500 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <div className="space-y-5 flex flex-col justify-between">
                      <div className="space-y-2">
                        <label className="block text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                          Image
                        </label>

                        <div className="flex items-center gap-4 bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 rounded-2xl p-4">
                          <div className="w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-gray-100 dark:bg-zinc-900 border border-gray-200/80 dark:border-white/10">
                            <img
                              src={smartphoneImage || 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80'}
                              alt="Device preview"
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>

                          <div className="flex-1 space-y-3 min-w-0">
                            <label className="inline-flex items-center justify-center gap-2 bg-[#1967D2] hover:bg-[#1557B0] text-white text-xs sm:text-sm font-sans font-medium px-4 py-2 rounded-full transition-colors cursor-pointer">
                              <UploadCloud className="h-4 w-4 shrink-0" />
                              <span>{isUploadingSmartphoneImage ? 'Uploading...' : 'Upload Image'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={isUploadingSmartphoneImage}
                                onChange={async (e) => {
                                  if (e.target.files && e.target.files[0]) {
                                    const file = e.target.files[0];
                                    try {
                                      setIsUploadingSmartphoneImage(true);
                                      triggerNotify("Uploading device image...");
                                      try {
                                        const url = await uploadSupabaseImage(file, 'article-images');
                                        setSmartphoneImage(url);
                                        triggerNotify("Device image uploaded.");
                                      } catch (uploadErr) {
                                        console.warn("Storage upload failed, falling back to FileReader Data URL:", uploadErr);
                                        const reader = new FileReader();
                                        reader.onload = (ev) => {
                                          if (ev.target?.result && typeof ev.target.result === 'string') {
                                            setSmartphoneImage(ev.target.result);
                                            triggerNotify("Device image loaded.");
                                          }
                                        };
                                        reader.readAsDataURL(file);
                                      }
                                    } catch (err: any) {
                                      triggerNotify(`Upload error: ${err.message || "Failed"}`);
                                    } finally {
                                      setIsUploadingSmartphoneImage(false);
                                    }
                                  }
                                }}
                                className="hidden"
                              />
                            </label>

                            <input
                              type="text"
                              value={smartphoneImage}
                              onChange={(e) => setSmartphoneImage(e.target.value)}
                              placeholder="Image URL"
                              className="w-full bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] rounded-xl px-3 py-2 font-sans text-xs text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-zinc-500 focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white text-sm font-sans font-medium transition-colors cursor-pointer"
                      >
                        {editingSmartphoneId ? 'Update Device' : 'Save Device'}
                      </button>
                    </div>
                  </form>
                </div>
              ) : isArrangingSmartphones ? (
                <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200/80 dark:border-white/10 pb-4">
                    <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
                      Sort Devices
                    </h2>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsArrangingSmartphones(false);
                          setArrangeList([]);
                        }}
                        className="px-4 py-2 rounded-full bg-white dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 text-[#1F1F1F] dark:text-zinc-200 text-xs sm:text-sm font-sans font-medium transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveOrder}
                        className="px-5 py-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white text-xs sm:text-sm font-sans font-medium transition-colors cursor-pointer"
                      >
                        Save Order
                      </button>
                    </div>
                  </div>

                  {arrangeList.length === 0 ? (
                    <div className="py-12 text-center text-sm font-sans text-[#5F6368] dark:text-zinc-400">
                      No devices found
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {arrangeList.map((phone, index) => (
                        <div
                          key={phone.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, index)}
                          onDragOver={(e) => handleDragOver(e, index)}
                          onDragEnd={handleDragEnd}
                          className={`bg-white dark:bg-[#0B0C10] border rounded-2xl p-3.5 transition-colors flex items-center gap-3.5 cursor-grab active:cursor-grabbing ${
                            draggedIdx === index
                              ? 'opacity-40 border-[#1967D2]'
                              : 'border-gray-200/80 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                          }`}
                        >
                          <GripVertical className="h-4 w-4 text-[#5F6368] dark:text-zinc-500 shrink-0" />

                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveBrand(index, 'up')}
                              disabled={index === 0}
                              className="p-1 rounded bg-[#F4F6F9] dark:bg-white/[0.07] text-[#3C4043] dark:text-zinc-300 hover:text-[#1967D2] disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveBrand(index, 'down')}
                              disabled={index === arrangeList.length - 1}
                              className="p-1 rounded bg-[#F4F6F9] dark:bg-white/[0.07] text-[#3C4043] dark:text-zinc-300 hover:text-[#1967D2] disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="w-14 h-10 rounded-lg overflow-hidden bg-gray-100 dark:bg-zinc-900 shrink-0">
                            <img
                              src={phone.image}
                              alt={phone.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="font-display font-semibold text-sm text-[#1F1F1F] dark:text-white truncate">
                              {phone.name}
                            </div>
                            <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-400 truncate">
                              {phone.brand}
                            </div>
                          </div>

                          <span className="text-xs font-sans font-semibold text-[#5F6368] dark:text-zinc-400 shrink-0">
                            #{index + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200/80 dark:border-white/10 pb-4">
                    <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
                      Devices
                    </h2>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setArrangeList([...smartphones]);
                          setIsArrangingSmartphones(true);
                        }}
                        className="px-4 py-2 rounded-full bg-white dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 text-[#1F1F1F] dark:text-zinc-200 text-xs sm:text-sm font-sans font-medium transition-colors cursor-pointer"
                      >
                        Sort Order
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsAddingSmartphone(true)}
                        className="px-4 py-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white text-xs sm:text-sm font-sans font-medium transition-colors cursor-pointer"
                      >
                        Add Device
                      </button>
                    </div>
                  </div>

                  {smartphones.length === 0 ? (
                    <div className="py-12 text-center text-sm font-sans text-[#5F6368] dark:text-zinc-400">
                      No devices added
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {smartphones.map((phone) => (
                        <div
                          key={phone.id}
                          className="bg-white dark:bg-[#0B0C10] border border-gray-200/80 dark:border-white/10 rounded-2xl p-4 flex items-start gap-4"
                        >
                          <div className="relative w-20 h-20 bg-gray-100 dark:bg-zinc-900 rounded-xl overflow-hidden shrink-0 group">
                            <img
                              src={phone.image}
                              alt={phone.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <label className="absolute inset-0 bg-black/65 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                              <UploadCloud className="h-4 w-4 text-white" />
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

                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="font-display font-semibold text-sm text-[#1F1F1F] dark:text-white truncate">
                                  {phone.name}
                                </h3>
                                <span className="text-xs font-sans text-[#5F6368] dark:text-zinc-400 capitalize">
                                  {phone.brand.replace(/-/g, ' ')}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleEditSmartphoneTrigger(phone)}
                                  className="px-2.5 py-1 rounded-full text-xs font-sans font-medium bg-[#F4F6F9] dark:bg-white/[0.07] text-[#1F1F1F] dark:text-zinc-200 hover:text-[#1967D2] dark:hover:text-[#8AB4F8] cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSmartphoneDeleteTrigger(phone.id, phone.name)}
                                  className="px-2.5 py-1 rounded-full text-xs font-sans font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>

                            {phone.highlight && (
                              <p className="text-xs font-sans text-[#3C4043] dark:text-zinc-300 truncate">
                                {phone.highlight}
                              </p>
                            )}

                            <input
                              type="text"
                              defaultValue={phone.image}
                              onBlur={(e) => {
                                if (e.target.value !== phone.image && e.target.value.trim() !== '') {
                                  handleDirectSmartphoneImageUrlChange(phone, e.target.value.trim());
                                }
                              }}
                              placeholder="Image URL"
                              className="w-full bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] rounded-lg px-2.5 py-1.5 font-sans text-xs text-[#3C4043] dark:text-zinc-300 focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}

          {/* TAB: BACKUP */}
          {activeTab === 'data-center' && (
            <div className="text-left">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={isDataCenterUnlocked ? 'backup-unlocked' : 'backup-locked'}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
              {!isDataCenterUnlocked ? (
                <div className="max-w-sm mx-auto rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-6 sm:p-8 space-y-5">
                  <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white text-center">
                    Backup
                  </h2>

                  <form onSubmit={handleUnlockDataCenter} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="block text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                        PIN
                      </label>
                      <input
                        type="password"
                        value={dataCenterPin}
                        onChange={(e) => setDataCenterPin(e.target.value)}
                        placeholder="Enter PIN"
                        className="w-full bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] rounded-xl py-2.5 px-4 text-center text-sm font-sans tracking-widest text-[#1F1F1F] dark:text-white focus:outline-none"
                        maxLength={10}
                        autoFocus
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white text-sm font-sans font-medium transition-colors cursor-pointer"
                    >
                      Unlock
                    </button>
                  </form>
                </div>
              ) : (
                <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-6 sm:p-8 space-y-6">
                  <div className="flex items-center justify-between gap-4 border-b border-gray-200/80 dark:border-white/10 pb-4">
                    <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
                      Backup
                    </h2>

                    <button
                      type="button"
                      onClick={() => {
                        setIsDataCenterUnlocked(false);
                        setBackupFileDetails(null);
                        triggerNotify("Backup locked.");
                      }}
                      className="px-4 py-2 rounded-full bg-white dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 text-[#1F1F1F] dark:text-zinc-200 text-xs sm:text-sm font-sans font-medium transition-colors cursor-pointer"
                    >
                      Lock
                    </button>
                  </div>

                  <div className="max-w-md bg-white dark:bg-[#0B0C10] border border-gray-200/80 dark:border-white/10 rounded-2xl p-6 space-y-5">
                    <div className="space-y-2.5 text-sm font-sans">
                      <div className="flex justify-between items-center">
                        <span className="text-[#5F6368] dark:text-zinc-400">Articles</span>
                        <span className="font-display font-bold text-[#1F1F1F] dark:text-white">{articles.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[#5F6368] dark:text-zinc-400">Devices</span>
                        <span className="font-display font-bold text-[#1F1F1F] dark:text-white">{smartphones.length}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportFullJSON}
                      className="w-full py-2.5 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white text-sm font-sans font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      Download Backup (.json)
                    </button>
                  </div>
                </div>
              )}
                </motion.div>
              </AnimatePresence>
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

          {/* TAB: ARTICLE EDITOR & LIVE PREVIEW */}
          {activeTab === 'editor' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start text-left">
              <form
                onSubmit={handleFormSubmit}
                className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-6 sm:p-7 space-y-6"
              >
                <div className="flex items-center justify-between border-b border-gray-200/80 dark:border-white/10 pb-4">
                  <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
                    {selectedArticleId ? 'Edit Article' : 'New Article'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedArticleId(null);
                      setActiveTab('manage');
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 text-xs font-sans font-medium text-[#1F1F1F] dark:text-zinc-200 transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                </div>

                <div className="space-y-5">
                  {/* Title & Company */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2 space-y-1.5">
                      <label className="block text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                        Title
                      </label>
                      <input
                        type="text"
                        required
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        placeholder="Article title"
                        className="w-full text-sm font-sans rounded-xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none px-4 py-2.5 text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-zinc-500 transition-colors"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                        Company
                      </label>

                      <div className="relative z-[60]" ref={dropdownRef}>
                        <button
                          type="button"
                          onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                          className="w-full text-sm font-sans rounded-xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors text-[#1F1F1F] dark:text-white"
                        >
                          <span className="truncate font-medium">{selectedCompanyInfo?.label || 'Select Company'}</span>
                          <span
                            className="text-xs text-[#5F6368] dark:text-zinc-400 transition-transform"
                            style={{ transform: isCategoryDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                          >
                            ▾
                          </span>
                        </button>

                        <AnimatePresence>
                          {isCategoryDropdownOpen && (
                            <motion.div
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 6 }}
                              transition={{ duration: 0.14 }}
                              className="absolute z-[70] right-0 w-full md:min-w-[220px] mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111217] p-1.5 shadow-xl"
                            >
                              <div className="space-y-0.5">
                                {availableCompanies.map((comp) => {
                                  const isSelected = comp.id === formSelectedSmartphoneBrand;
                                  return (
                                    <button
                                      key={comp.id}
                                      type="button"
                                      onClick={() => {
                                        setFormCategory('smart-phones');
                                        setFormSelectedSmartphoneBrand(comp.id);
                                        setIsCategoryDropdownOpen(false);
                                      }}
                                      className={`w-full text-left px-3 py-2 rounded-xl text-sm font-sans transition-colors cursor-pointer flex items-center justify-between ${
                                        isSelected
                                          ? 'bg-[#E8F0FE] dark:bg-[#1967D2]/20 text-[#1967D2] dark:text-[#8AB4F8] font-semibold'
                                          : 'text-[#3C4043] dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-white/5'
                                      }`}
                                    >
                                      <span className="truncate">{comp.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  {/* Author */}
                  <div className="space-y-3 rounded-2xl bg-white dark:bg-[#0B0C10] border border-gray-200/80 dark:border-white/10 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="block font-display font-semibold text-sm text-[#1F1F1F] dark:text-white">
                        Author
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const now = new Date();
                          setFormPublishDate(formatDateInputLocal(now));
                          setFormPublishTime(formatTimeInputLocal(now));
                          setHasCustomPublishDateTime(false);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4F6F9] hover:bg-[#E8F0FE] dark:bg-white/[0.06] dark:hover:bg-white/10 text-[11px] font-sans font-medium text-[#174EA6] dark:text-[#8AB4F8] transition-colors cursor-pointer"
                        title="Reset publish date and time to current time"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Use Today</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">Name</label>
                        <input
                          type="text"
                          value={formAuthorName}
                          onChange={(e) => setFormAuthorName(e.target.value)}
                          placeholder="Author name"
                          className="w-full text-sm font-sans rounded-xl bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none px-3 py-2 text-[#1F1F1F] dark:text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">Role</label>
                        <input
                          type="text"
                          value={formAuthorRole}
                          onChange={(e) => setFormAuthorRole(e.target.value)}
                          placeholder="Tech Editor"
                          className="w-full text-sm font-sans rounded-xl bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none px-3 py-2 text-[#1F1F1F] dark:text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">Read Time</label>
                        <input
                          type="text"
                          value={formReadTime}
                          onChange={(e) => setFormReadTime(e.target.value)}
                          placeholder="5 min read"
                          className="w-full text-sm font-sans rounded-xl bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none px-3 py-2 text-[#1F1F1F] dark:text-white"
                        />
                      </div>
                    </div>

                    {/* Publish Date & Time (controls displayed date and chronological sorting order) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1">
                        <label className="flex items-center justify-between text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-[#1967D2] dark:text-[#8AB4F8]" />
                            <span>Publish Date</span>
                          </span>
                          {!selectedArticleId && !hasCustomPublishDateTime && (
                            <span className="text-[10px] text-[#5F6368]/80 dark:text-zinc-500">Auto today</span>
                          )}
                        </label>
                        <input
                          type="date"
                          value={formPublishDate}
                          onChange={(e) => {
                            setFormPublishDate(e.target.value);
                            setHasCustomPublishDateTime(Boolean(e.target.value));
                          }}
                          className="w-full text-sm font-sans rounded-xl bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none px-3 py-2 text-[#1F1F1F] dark:text-white dark:[color-scheme:dark]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="flex items-center justify-between text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-[#1967D2] dark:text-[#8AB4F8]" />
                            <span>Publish Time</span>
                          </span>
                          {!selectedArticleId && !hasCustomPublishDateTime && (
                            <span className="text-[10px] text-[#5F6368]/80 dark:text-zinc-500">Auto now</span>
                          )}
                        </label>
                        <input
                          type="time"
                          value={formPublishTime}
                          onChange={(e) => {
                            setFormPublishTime(e.target.value);
                            setHasCustomPublishDateTime(true);
                          }}
                          className="w-full text-sm font-sans rounded-xl bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none px-3 py-2 text-[#1F1F1F] dark:text-white dark:[color-scheme:dark]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Image */}
                  <div className="space-y-2.5">
                    <label className="block text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                      Image
                    </label>

                    <div
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      className={`relative h-28 border border-dashed rounded-2xl flex flex-col items-center justify-center p-3 transition-colors overflow-hidden ${
                        dragActive
                          ? 'border-[#1967D2] bg-[#E8F0FE]/60 dark:bg-[#1967D2]/15'
                          : 'border-gray-300 dark:border-white/15 bg-white dark:bg-[#0B0C10] hover:border-[#1967D2]'
                      }`}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer z-30"
                      />

                      {formThumbnail && (
                        <>
                          <img
                            src={formThumbnail}
                            alt="Cover preview"
                            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-black/40 pointer-events-none" />
                        </>
                      )}

                      <div className="relative z-20 flex flex-col items-center justify-center text-center pointer-events-none gap-1">
                        <UploadCloud className={`h-5 w-5 ${formThumbnail ? 'text-white' : 'text-[#1967D2] dark:text-[#8AB4F8]'}`} />
                        <span className={`text-xs font-sans font-medium ${formThumbnail ? 'text-white' : 'text-[#3C4043] dark:text-zinc-300'}`}>
                          Upload or drop image
                        </span>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={formThumbnail}
                      onChange={(e) => setFormThumbnail(e.target.value)}
                      placeholder="Image URL"
                      className="w-full text-sm font-sans rounded-xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] px-4 py-2 text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-zinc-500 outline-none"
                    />
                  </div>

                  {/* Content Editor (Visual / HTML5 / CSS3 + Dynamic Google Fonts) */}
                  <div className="space-y-3">
                    <input
                      ref={inlineImageInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                      multiple
                      onChange={(e) => handleInlineImageFiles(e.target.files)}
                      className="hidden"
                    />
                    <input
                      ref={sectionImageInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                      onChange={(e) => handleSectionImageFile(e.target.files)}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="block text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                        Content
                      </label>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Mode Switcher: Visual | HTML | CSS | JS / React */}
                        <div className="inline-flex items-center bg-white dark:bg-[#0B0C10] p-1 rounded-full border border-gray-200 dark:border-white/10">
                          {([
                            { id: 'visual' as const, label: 'Visual' },
                            { id: 'html' as const, label: 'HTML' },
                            { id: 'css' as const, label: 'CSS' },
                            { id: 'js' as const, label: 'JS / React' },
                          ]).map((tab) => {
                            const isActive = editorMode === tab.id;
                            const hasCssIndicator = tab.id === 'css' && formCustomCss.trim().length > 0;
                            const hasJsIndicator = tab.id === 'js' && formCustomJs.trim().length > 0;
                            const showIndicator = hasCssIndicator || hasJsIndicator;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => {
                                  if (editorMode === 'visual' && tab.id !== 'visual') {
                                    flushVisualEditorContent();
                                  }
                                  if (tab.id === 'visual' && hasRichDocumentMarkup) {
                                    triggerNotify('HTML / JS mode keeps custom <style>, <script>, and React code intact.');
                                  }
                                  setEditorMode(tab.id);
                                }}
                                className={`relative px-3 py-1 rounded-full text-xs font-sans font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                                  isActive
                                    ? 'text-white'
                                    : 'text-[#5F6368] dark:text-zinc-400 hover:text-[#1F1F1F] dark:hover:text-white'
                                }`}
                              >
                                {isActive && (
                                  <motion.span
                                    layoutId="admin-editor-mode-pill"
                                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                                    className="absolute inset-0 rounded-full bg-[#1967D2]"
                                  />
                                )}
                                <span className="relative z-10">{tab.label}</span>
                                {showIndicator && (
                                  <span
                                    className={`relative z-10 h-1.5 w-1.5 rounded-full ${
                                      isActive ? 'bg-white' : 'bg-[#1967D2] dark:bg-[#8AB4F8]'
                                    }`}
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* Google Fonts Toggle */}
                        <button
                          type="button"
                          onClick={() => setShowTypographyPanel((prev) => !prev)}
                          className={`h-8 px-3 rounded-full border text-xs font-sans font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                            showTypographyPanel ||
                            formTypography.headingFont ||
                            formTypography.bodyFont
                              ? 'bg-[#E8F0FE] dark:bg-[#1967D2]/20 border-[#1967D2]/40 text-[#1967D2] dark:text-[#8AB4F8]'
                              : 'bg-white dark:bg-[#0B0C10] border-gray-200 dark:border-white/10 text-[#3C4043] dark:text-zinc-300 hover:border-gray-300 dark:hover:border-white/20'
                          }`}
                        >
                          <Type className="h-3.5 w-3.5" />
                          <span>Fonts</span>
                        </button>
                      </div>
                    </div>

                    {/* Clean 2-Option Font Selector: Heading Font & Body Font */}
                    <AnimatePresence initial={false}>
                    {showTypographyPanel && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 rounded-2xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-sans font-semibold text-[#1F1F1F] dark:text-zinc-200">
                            Fonts
                          </span>
                          {(formTypography.headingFont || formTypography.bodyFont) && (
                            <button
                              type="button"
                              onClick={() => setFormTypography({ ...DEFAULT_TYPOGRAPHY_SETTINGS })}
                              className="inline-flex items-center gap-1 text-[11px] font-sans text-[#5F6368] dark:text-zinc-400 hover:text-[#1967D2] dark:hover:text-[#8AB4F8] cursor-pointer transition-colors"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>Reset</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                              Heading Font
                            </label>
                            <select
                              value={formTypography.headingFont}
                              onChange={(e) =>
                                setFormTypography((prev) => ({
                                  ...prev,
                                  headingFont: e.target.value,
                                  fontWeight: '',
                                  fontSize: '',
                                }))
                              }
                              style={
                                formTypography.headingFont
                                  ? { fontFamily: resolveGoogleFontCssValue(formTypography.headingFont) }
                                  : undefined
                              }
                              className="w-full h-10 px-3 rounded-xl bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 text-sm text-[#1F1F1F] dark:text-zinc-100 outline-none focus:border-[#1967D2] transition-colors cursor-pointer"
                            >
                              <option value="">Default</option>
                              {GOOGLE_FONTS_CATALOG.map((font) => (
                                <option key={font.name} value={font.name} style={{ fontFamily: font.cssValue }}>
                                  {font.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="block text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                              Body Font
                            </label>
                            <select
                              value={formTypography.bodyFont}
                              onChange={(e) =>
                                setFormTypography((prev) => ({
                                  ...prev,
                                  bodyFont: e.target.value,
                                  fontWeight: '',
                                  fontSize: '',
                                }))
                              }
                              style={
                                formTypography.bodyFont
                                  ? { fontFamily: resolveGoogleFontCssValue(formTypography.bodyFont) }
                                  : undefined
                              }
                              className="w-full h-10 px-3 rounded-xl bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 text-sm text-[#1F1F1F] dark:text-zinc-100 outline-none focus:border-[#1967D2] transition-colors cursor-pointer"
                            >
                              <option value="">Default</option>
                              {GOOGLE_FONTS_CATALOG.map((font) => (
                                <option key={font.name} value={font.name} style={{ fontFamily: font.cssValue }}>
                                  {font.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </motion.div>
                    )}
                    </AnimatePresence>

                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={editorMode}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                        className="space-y-2.5"
                      >
                    {/* VISUAL MODE */}
                    {editorMode === 'visual' && (
                      <>
                        {hasRichDocumentMarkup && (
                          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 text-xs font-sans text-amber-800 dark:text-amber-200">
                            <span>This article contains custom HTML, CSS, or script/React code. Edit in HTML or JS/React mode to preserve everything.</span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditorMode(looksLikeStandaloneReactModule(formContent) ? 'js' : 'html')
                              }
                              className="shrink-0 font-semibold underline cursor-pointer"
                            >
                              {looksLikeStandaloneReactModule(formContent) ? 'Switch to JS / React' : 'Switch to HTML'}
                            </button>
                          </div>
                        )}

                        <div className="bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 rounded-2xl p-2.5 select-none">
                          <div className="flex flex-wrap items-center gap-2">
                            {/* Undo / Redo */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onMouseDown={(e) => { e.preventDefault(); handleUndo(); }}
                                disabled={editorHistoryIndex <= 0}
                                className="h-8 w-8 flex items-center justify-center rounded-lg border border-gray-200 dark:border-white/10 text-[#3C4043] dark:text-zinc-300 hover:border-[#1967D2] disabled:opacity-30 cursor-pointer transition-colors"
                                title="Undo"
                              >
                                <Undo className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onMouseDown={(e) => { e.preventDefault(); handleRedo(); }}
                                disabled={editorHistoryIndex >= editorHistory.length - 1}
                                className="h-8 w-8 flex items-center justify-center rounded-lg border border-gray-200 dark:border-white/10 text-[#3C4043] dark:text-zinc-300 hover:border-[#1967D2] disabled:opacity-30 cursor-pointer transition-colors"
                                title="Redo"
                              >
                                <Redo className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="h-5 w-px bg-gray-200 dark:bg-white/10" />

                            {/* Alignment */}
                            <div className="flex items-center gap-1">
                              {[
                                { id: 'left' as const, label: 'Align Left', icon: AlignLeft, active: textAlign === 'left' && activeFormats.alignLeft },
                                { id: 'center' as const, label: 'Align Center', icon: AlignCenter, active: textAlign === 'center' || activeFormats.alignCenter },
                                { id: 'right' as const, label: 'Align Right', icon: AlignRight, active: textAlign === 'right' || activeFormats.alignRight },
                                { id: 'justify' as const, label: 'Justify', icon: AlignJustify, active: textAlign === 'justify' },
                              ].map((item) => {
                                const Icon = item.icon;
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onMouseDown={(e) => { e.preventDefault(); handleAlignment(item.id); }}
                                    title={item.label}
                                    className={`h-8 w-8 flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                                      item.active
                                        ? 'bg-[#1967D2] border-[#1967D2] text-white'
                                        : 'border-gray-200 dark:border-white/10 text-[#3C4043] dark:text-zinc-300 hover:border-gray-300 dark:hover:border-white/20'
                                    }`}
                                  >
                                    <Icon className="h-3.5 w-3.5" />
                                  </button>
                                );
                              })}
                            </div>

                            <div className="h-5 w-px bg-gray-200 dark:bg-white/10" />

                            {/* Font Styles (24 Google Fonts) */}
                            <div className="relative">
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => { setIsFontDropdownOpen(!isFontDropdownOpen); setIsColorDropdownOpen(false); }}
                                className="h-8 px-3 rounded-lg border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 text-xs font-sans text-[#1F1F1F] dark:text-zinc-200 flex items-center gap-2 cursor-pointer transition-colors min-w-[140px] justify-between"
                              >
                                <span className="truncate" style={{ fontFamily: activeFormats.fontFamily }}>
                                  {activeFormats.fontFamily || 'Inter'}
                                </span>
                                <span className="text-[10px] opacity-60">▾</span>
                              </button>

                              {isFontDropdownOpen && (
                                <div className="absolute top-9 left-0 z-[100] w-60 max-h-72 overflow-y-auto bg-white dark:bg-[#111217] border border-gray-200 dark:border-white/10 rounded-2xl p-1.5 shadow-xl flex flex-col gap-0.5">
                                  {GOOGLE_FONTS_CATALOG.map((f) => {
                                    const cssValue = f.cssValue;
                                    const isActiveFont = (activeFormats.fontFamily || '').toLowerCase() === f.name.toLowerCase();
                                    return (
                                      <button
                                        key={f.name}
                                        type="button"
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => {
                                          applyCustomStyle({ fontFamily: cssValue });
                                          setActiveFormats((prev) => ({ ...prev, fontFamily: f.name }));
                                          setIsFontDropdownOpen(false);
                                        }}
                                        className={`w-full text-left text-sm px-3 py-2 rounded-xl cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                                          isActiveFont
                                            ? 'bg-[#E8F0FE] dark:bg-[#1967D2]/20 text-[#1967D2] dark:text-[#8AB4F8] font-medium'
                                            : 'text-[#1F1F1F] dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-white/5'
                                        }`}
                                        style={{ fontFamily: cssValue }}
                                      >
                                        <span className="truncate">{f.name}</span>
                                        <span className="text-[10px] font-sans uppercase opacity-50 shrink-0">{f.category}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            {/* Font Color */}
                            <div className="relative">
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => { setIsColorDropdownOpen(!isColorDropdownOpen); setIsFontDropdownOpen(false); }}
                                className="h-8 px-3 rounded-lg border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 text-xs font-sans text-[#1F1F1F] dark:text-zinc-200 flex items-center gap-2 cursor-pointer transition-colors"
                              >
                                <span className="h-3.5 w-3.5 rounded-full border border-gray-300 dark:border-white/20" style={{ backgroundColor: activeFormats.textColor }} />
                                <span>Color</span>
                              </button>

                              {isColorDropdownOpen && (
                                <div className="absolute top-9 right-0 sm:left-0 sm:right-auto z-[100] w-56 bg-white dark:bg-[#111217] border border-gray-200 dark:border-white/10 rounded-2xl p-3 shadow-xl space-y-2.5">
                                  <div className="grid grid-cols-6 gap-1.5">
                                    {[
                                      { name: 'Black', color: '#1F1F1F' },
                                      { name: 'Grey', color: '#5F6368' },
                                      { name: 'White', color: '#ffffff' },
                                      { name: 'Blue', color: '#1967D2' },
                                      { name: 'Sky', color: '#8AB4F8' },
                                      { name: 'Cyan', color: '#06b6d4' },
                                      { name: 'Green', color: '#10b981' },
                                      { name: 'Yellow', color: '#eab308' },
                                      { name: 'Orange', color: '#f97316' },
                                      { name: 'Red', color: '#ef4444' },
                                      { name: 'Pink', color: '#ec4899' },
                                      { name: 'Purple', color: '#8b5cf6' },
                                    ].map((p) => (
                                      <button
                                        key={p.name}
                                        type="button"
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => {
                                          setCustomColor(p.color);
                                          applyCustomStyle({ color: p.color });
                                          setActiveFormats((prev) => ({ ...prev, textColor: p.color }));
                                          setIsColorDropdownOpen(false);
                                        }}
                                        className="h-7 rounded-lg flex items-center justify-center border border-gray-200 dark:border-white/10 hover:scale-105 transition-transform cursor-pointer"
                                        title={p.name}
                                      >
                                        <span className="h-4 w-4 rounded-full border border-gray-300 dark:border-white/20" style={{ backgroundColor: p.color }} />
                                      </button>
                                    ))}
                                  </div>

                                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-200 dark:border-white/10">
                                    <input
                                      type="color"
                                      value={customColor}
                                      onChange={(e) => {
                                        setCustomColor(e.target.value);
                                        applyCustomStyle({ color: e.target.value });
                                        setActiveFormats((prev) => ({ ...prev, textColor: e.target.value }));
                                      }}
                                      className="w-7 h-7 bg-transparent border-0 rounded cursor-pointer"
                                    />
                                    <input
                                      type="text"
                                      value={customColor}
                                      onChange={(e) => {
                                        setCustomColor(e.target.value);
                                        applyCustomStyle({ color: e.target.value });
                                        setActiveFormats((prev) => ({ ...prev, textColor: e.target.value }));
                                      }}
                                      className="flex-1 h-7 rounded-lg bg-[#F4F6F9] dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 text-xs font-sans text-center text-[#1F1F1F] dark:text-white outline-none"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="h-5 w-px bg-gray-200 dark:bg-white/10" />

                            {/* Upload Image to Supabase Storage */}
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                saveVisualSelectionPosition();
                              }}
                              onClick={triggerInlineImagePicker}
                              disabled={isUploadingInlineImage}
                              title="Upload & insert 16:9 image into article"
                              className="h-8 px-3 rounded-lg border border-[#1967D2]/30 dark:border-[#8AB4F8]/30 bg-[#E8F0FE]/70 dark:bg-[#1967D2]/15 hover:bg-[#E8F0FE] dark:hover:bg-[#1967D2]/25 text-xs font-sans font-medium text-[#1967D2] dark:text-[#8AB4F8] flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-wait"
                            >
                              {isUploadingInlineImage ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ImagePlus className="h-3.5 w-3.5" />
                              )}
                              <span>{isUploadingInlineImage ? `${inlineImageProgress}%` : 'Upload Image'}</span>
                            </button>
                          </div>
                        </div>

                        {(isUploadingInlineImage || inlineImageError) && (
                          <div
                            className={`rounded-xl border px-3.5 py-2.5 text-xs font-sans transition-colors ${
                              inlineImageError
                                ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300'
                                : 'bg-[#E8F0FE]/60 dark:bg-[#1967D2]/10 border-[#1967D2]/25 dark:border-[#8AB4F8]/25 text-[#1F1F1F] dark:text-zinc-200'
                            }`}
                          >
                            {isUploadingInlineImage ? (
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate font-medium">
                                    Uploading {inlineImageName || 'image'} to Supabase Storage...
                                  </span>
                                  <span className="font-mono font-semibold text-[#1967D2] dark:text-[#8AB4F8] shrink-0">
                                    {inlineImageProgress}%
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#1967D2] dark:bg-[#8AB4F8] transition-all duration-150"
                                    style={{ width: `${inlineImageProgress}%` }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-1.5">
                                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                  <span>{inlineImageError}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setInlineImageError(null)}
                                  className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
                                  aria-label="Dismiss upload error"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        <div
                          ref={(node) => {
                            (editorRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
                            if (node && node.innerHTML === '' && formContent) {
                              node.innerHTML = formContent;
                            }
                          }}
                          contentEditable={true}
                          onInput={handleEditorChange}
                          onBlur={(e) => {
                            saveVisualSelectionPosition();
                            handleEditorBlur(e);
                          }}
                          onPaste={handlePaste}
                          onClick={() => {
                            saveVisualSelectionPosition();
                            updateActiveStates();
                          }}
                          onMouseUp={() => {
                            saveVisualSelectionPosition();
                            updateActiveStates();
                          }}
                          onKeyUp={() => {
                            saveVisualSelectionPosition();
                            updateActiveStates();
                          }}
                          className="w-full text-sm font-sans rounded-2xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] outline-none p-5 text-[#1F1F1F] dark:text-zinc-100 min-h-[300px] max-h-[500px] overflow-y-auto prose dark:prose-invert max-w-none leading-relaxed"
                          style={{
                            outline: 'none',
                            textAlign: textAlign,
                            fontSize: fontSize === 'sm' ? '0.875rem' : fontSize === 'lg' ? '1.1rem' : fontSize === 'xl' ? '1.2rem' : '0.95rem'
                          }}
                        />
                      </>
                    )}

                    {/* HTML5 SOURCE MODE */}
                    {editorMode === 'html' && (
                      <div className="rounded-2xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 overflow-hidden focus-within:border-[#1967D2] dark:focus-within:border-[#8AB4F8] transition-colors">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-gray-200/80 dark:border-white/10 bg-[#F8F9FA] dark:bg-[#111217]">
                          <div className="flex items-center gap-2 text-[11px] font-mono text-[#5F6368] dark:text-zinc-400">
                            <Code2 className="h-3.5 w-3.5 text-[#1967D2] dark:text-[#8AB4F8]" />
                            <span>HTML5 Source</span>
                            <span className="opacity-50">·</span>
                            <span>{formContent ? `${formContent.split('\n').length} lines` : '0 lines'}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                saveHtmlCursorPosition();
                              }}
                              onClick={triggerInlineImagePicker}
                              disabled={isUploadingInlineImage}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#1967D2]/30 dark:border-[#8AB4F8]/30 bg-[#E8F0FE]/70 dark:bg-[#1967D2]/15 hover:bg-[#E8F0FE] dark:hover:bg-[#1967D2]/25 text-[11px] font-sans font-medium text-[#1967D2] dark:text-[#8AB4F8] cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-wait"
                            >
                              {isUploadingInlineImage ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <ImagePlus className="h-3 w-3" />
                              )}
                              <span>{isUploadingInlineImage ? `Uploading ${inlineImageProgress}%` : 'Upload Image'}</span>
                            </button>
                            {formContent.trim().length > 0 && (
                              <button
                                type="button"
                                onClick={() => setFormContent('')}
                                className="text-[11px] font-sans text-[#5F6368] dark:text-zinc-400 hover:text-red-500 cursor-pointer transition-colors"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>

                        {(isUploadingInlineImage || inlineImageError) && (
                          <div
                            className={`border-b px-3.5 py-2 text-xs font-sans ${
                              inlineImageError
                                ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300'
                                : 'bg-[#E8F0FE]/60 dark:bg-[#1967D2]/10 border-[#1967D2]/20 dark:border-[#8AB4F8]/20 text-[#1F1F1F] dark:text-zinc-200'
                            }`}
                          >
                            {isUploadingInlineImage ? (
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate font-medium">
                                    Uploading {inlineImageName || 'image'} to Supabase Storage...
                                  </span>
                                  <span className="font-mono font-semibold text-[#1967D2] dark:text-[#8AB4F8] shrink-0">
                                    {inlineImageProgress}%
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#1967D2] dark:bg-[#8AB4F8] transition-all duration-150"
                                    style={{ width: `${inlineImageProgress}%` }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-1.5">
                                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                  <span>{inlineImageError}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setInlineImageError(null)}
                                  className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
                                  aria-label="Dismiss upload error"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        <textarea
                          ref={htmlTextareaRef}
                          value={formContent}
                          onChange={(e) => {
                            setFormContent(e.target.value);
                            htmlCursorRef.current = {
                              start: e.target.selectionStart ?? e.target.value.length,
                              end: e.target.selectionEnd ?? e.target.value.length,
                            };
                          }}
                          onSelect={saveHtmlCursorPosition}
                          onClick={saveHtmlCursorPosition}
                          onKeyUp={saveHtmlCursorPosition}
                          spellCheck={false}
                          placeholder="Paste HTML5, CSS3 (<style>), <script>, or React JSX here (supports Google Fonts @import, interactive buttons, grids, cards, tables, media queries)..."
                          className="w-full min-h-[340px] max-h-[540px] p-4 bg-transparent text-xs font-mono leading-relaxed text-[#1F1F1F] dark:text-zinc-100 outline-none resize-y"
                        />
                      </div>
                    )}

                    {/* CSS3 SOURCE MODE */}
                    {editorMode === 'css' && (
                      <div className="rounded-2xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 overflow-hidden focus-within:border-[#1967D2] dark:focus-within:border-[#8AB4F8] transition-colors">
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-gray-200/80 dark:border-white/10 bg-[#F8F9FA] dark:bg-[#111217]">
                          <div className="flex items-center gap-2 text-[11px] font-mono text-[#5F6368] dark:text-zinc-400">
                            <Palette className="h-3.5 w-3.5 text-[#1967D2] dark:text-[#8AB4F8]" />
                            <span>Isolated CSS3 Stylesheet</span>
                            <span className="opacity-50">·</span>
                            <span>{formCustomCss ? `${formCustomCss.split('\n').length} lines` : '0 lines'}</span>
                          </div>
                          {formCustomCss.trim().length > 0 && (
                            <button
                              type="button"
                              onClick={() => setFormCustomCss('')}
                              className="text-[11px] font-sans text-[#5F6368] dark:text-zinc-400 hover:text-red-500 cursor-pointer transition-colors"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <textarea
                          value={formCustomCss}
                          onChange={(e) => setFormCustomCss(e.target.value)}
                          spellCheck={false}
                          placeholder={"/* Scoped exclusively to this article */\n:root { --accent: #1967d2; }\n.spec-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }\n@media (max-width: 640px) { .spec-grid { grid-template-columns: 1fr; } }"}
                          className="w-full min-h-[340px] max-h-[540px] p-4 bg-transparent text-xs font-mono leading-relaxed text-[#1F1F1F] dark:text-zinc-100 outline-none resize-y"
                        />
                      </div>
                    )}

                    {/* JAVASCRIPT / JSX / REACT SOURCE MODE */}
                    {editorMode === 'js' && (
                      <div className="rounded-2xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 overflow-hidden focus-within:border-[#1967D2] dark:focus-within:border-[#8AB4F8] transition-colors">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-gray-200/80 dark:border-white/10 bg-[#F8F9FA] dark:bg-[#111217]">
                          <div className="flex items-center gap-2 text-[11px] font-mono text-[#5F6368] dark:text-zinc-400">
                            <Braces className="h-3.5 w-3.5 text-[#1967D2] dark:text-[#8AB4F8]" />
                            <span>
                              {isReactOrJsxCode(formCustomJs) ? 'React / JSX Module' : 'JavaScript / JSX / React'}
                            </span>
                            <span className="opacity-50">·</span>
                            <span>{formCustomJs ? `${formCustomJs.split('\n').length} lines` : '0 lines'}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                saveJsCursorPosition();
                              }}
                              onClick={triggerInlineImagePicker}
                              disabled={isUploadingInlineImage}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#1967D2]/30 dark:border-[#8AB4F8]/30 bg-[#E8F0FE]/70 dark:bg-[#1967D2]/15 hover:bg-[#E8F0FE] dark:hover:bg-[#1967D2]/25 text-[11px] font-sans font-medium text-[#1967D2] dark:text-[#8AB4F8] cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-wait"
                            >
                              {isUploadingInlineImage ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <ImagePlus className="h-3 w-3" />
                              )}
                              <span>{isUploadingInlineImage ? `Uploading ${inlineImageProgress}%` : 'Upload Image'}</span>
                            </button>
                            {formCustomJs.trim().length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  formCustomJsRef.current = '';
                                  setFormCustomJs('');
                                }}
                                className="text-[11px] font-sans text-[#5F6368] dark:text-zinc-400 hover:text-red-500 cursor-pointer transition-colors"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>

                        {(isUploadingInlineImage || inlineImageError) && (
                          <div
                            className={`border-b px-3.5 py-2 text-xs font-sans ${
                              inlineImageError
                                ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300'
                                : 'bg-[#E8F0FE]/60 dark:bg-[#1967D2]/10 border-[#1967D2]/20 dark:border-[#8AB4F8]/20 text-[#1F1F1F] dark:text-zinc-200'
                            }`}
                          >
                            {isUploadingInlineImage ? (
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate font-medium">
                                    Uploading {inlineImageName || 'image'} to Supabase Storage...
                                  </span>
                                  <span className="font-mono font-semibold text-[#1967D2] dark:text-[#8AB4F8] shrink-0">
                                    {inlineImageProgress}%
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#1967D2] dark:bg-[#8AB4F8] transition-all duration-150"
                                    style={{ width: `${inlineImageProgress}%` }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-1.5">
                                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                  <span>{inlineImageError}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setInlineImageError(null)}
                                  className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
                                  aria-label="Dismiss upload error"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        <textarea
                          ref={jsTextareaRef}
                          value={formCustomJs}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            formCustomJsRef.current = nextVal;
                            setFormCustomJs(nextVal);
                            jsCursorRef.current = {
                              start: e.target.selectionStart ?? nextVal.length,
                              end: e.target.selectionEnd ?? nextVal.length,
                            };
                          }}
                          onSelect={saveJsCursorPosition}
                          onClick={saveJsCursorPosition}
                          onKeyUp={saveJsCursorPosition}
                          spellCheck={false}
                          placeholder={
                            "// Paste JavaScript, JSX, or React components (hooks, buttons, lucide-react icons supported)\n// Tip: Add data-aidellex-section=\"Section Name\" to any <section> for section-wise + Add Image in Preview\n\nimport { useState } from 'react';\n\nexport default function Article() {\n  const [tab, setTab] = useState('specs');\n  return (\n    <section className=\"aidellex-section\" data-aidellex-section=\"Overview\">\n      <h2>Overview</h2>\n      <button onClick={() => setTab(tab === 'specs' ? 'camera' : 'specs')}>Toggle: {tab}</button>\n    </section>\n  );\n}"
                          }
                          className="w-full min-h-[340px] max-h-[540px] p-4 bg-transparent text-xs font-mono leading-relaxed text-[#1F1F1F] dark:text-zinc-100 outline-none resize-y"
                        />
                      </div>
                    )}
                      </motion.div>
                    </AnimatePresence>

                    {/* HTML5, CSS3 & JS/React Validation & Detected Google Fonts */}
                    {(formContent.trim().length > 0 || formCustomCss.trim().length > 0 || formCustomJs.trim().length > 0) && (
                      <div className="rounded-2xl bg-white dark:bg-[#0B0C10] border border-gray-200 dark:border-white/10 p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
                          <div className="flex items-center gap-2">
                            {validationResult.errors.length > 0 ? (
                              <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 font-medium">
                                <AlertCircle className="h-3.5 w-3.5" />
                                {validationResult.errors.length} {validationResult.errors.length === 1 ? 'Error' : 'Errors'}
                              </span>
                            ) : validationResult.warnings.length > 0 ? (
                              <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Valid with {validationResult.warnings.length} {validationResult.warnings.length === 1 ? 'notice' : 'notices'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {validationResult.hasCustomJs
                                  ? validationResult.isReactArticle
                                    ? 'Valid HTML5, CSS3 & React / JSX'
                                    : 'Valid HTML5, CSS3 & JavaScript'
                                  : 'Valid HTML5 & CSS3'}
                              </span>
                            )}
                          </div>

                          {validationResult.detectedFonts.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] text-[#5F6368] dark:text-zinc-400">Fonts:</span>
                              {validationResult.detectedFonts.slice(0, 5).map((font) => (
                                <span
                                  key={font}
                                  className="px-2 py-0.5 rounded-md bg-[#F4F6F9] dark:bg-white/5 text-[11px] text-[#3C4043] dark:text-zinc-300 border border-gray-200/80 dark:border-white/10"
                                >
                                  {font}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {(validationResult.errors.length > 0 || validationResult.warnings.length > 0) && (
                          <div className="space-y-1.5 pt-2 border-t border-gray-200/80 dark:border-white/10 max-h-36 overflow-y-auto">
                            {validationResult.errors.map((issue, idx) => (
                              <div
                                key={`err-${idx}`}
                                className="flex items-start gap-2 text-[11px] font-sans text-red-600 dark:text-red-400"
                              >
                                <span className="font-mono font-semibold uppercase shrink-0">
                                  [{issue.source}{issue.line ? `:${issue.line}` : ''}]
                                </span>
                                <span>{issue.message}</span>
                              </div>
                            ))}
                            {validationResult.warnings.map((issue, idx) => (
                              <div
                                key={`warn-${idx}`}
                                className="flex items-start gap-2 text-[11px] font-sans text-amber-600 dark:text-amber-400"
                              >
                                <span className="font-mono font-semibold uppercase shrink-0">
                                  [{issue.source}{issue.line ? `:${issue.line}` : ''}]
                                </span>
                                <span>{issue.message}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Display Toggles */}
                  <div className="flex flex-wrap items-center gap-6 px-1">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formTrending}
                        onChange={(e) => setFormTrending(e.target.checked)}
                        className="accent-[#1967D2] h-4 w-4 cursor-pointer"
                      />
                      <span className="text-sm font-sans text-[#1F1F1F] dark:text-zinc-200">Trending</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formLatest}
                        onChange={(e) => setFormLatest(e.target.checked)}
                        className="accent-[#1967D2] h-4 w-4 cursor-pointer"
                      />
                      <span className="text-sm font-sans text-[#1F1F1F] dark:text-zinc-200">Latest</span>
                    </label>
                  </div>
                </div>

                {/* Submit Actions */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSavingArticle || isLoadingArticleForEdit}
                    className="flex-1 py-3 rounded-full bg-[#1967D2] hover:bg-[#1557B0] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-sans font-medium transition-colors cursor-pointer"
                  >
                    {isLoadingArticleForEdit
                      ? 'Loading Article...'
                      : isSavingArticle
                        ? selectedArticleId
                          ? 'Updating...'
                          : 'Publishing...'
                        : selectedArticleId
                          ? 'Update Article'
                          : 'Publish Article'}
                  </button>
                  {selectedArticleId && (
                    <button
                      type="button"
                      disabled={isSavingArticle}
                      onClick={() => {
                        setSelectedArticleId(null);
                        handleCreateNewInit();
                      }}
                      className="px-5 py-3 rounded-full bg-white dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 disabled:opacity-50 text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {/* Live Preview */}
              {showLivePreview && (
                <div className="rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200/80 dark:border-white/10 p-6 space-y-5 lg:sticky lg:top-8 text-left">
                  <div className="flex items-center justify-between border-b border-gray-200/80 dark:border-white/10 pb-3.5">
                    <h3 className="font-display font-bold text-base text-[#1F1F1F] dark:text-white">
                      Preview
                    </h3>

                    <div className="flex items-center gap-1 bg-white dark:bg-[#0B0C10] p-1 rounded-full border border-gray-200 dark:border-white/10">
                      {(['desktop', 'tablet', 'mobile'] as const).map((dev) => {
                        const isDevActive = previewDevice === dev;
                        return (
                          <button
                            key={dev}
                            type="button"
                            onClick={() => setPreviewDevice(dev)}
                            className={`relative text-xs font-sans font-medium capitalize px-3 py-1 rounded-full transition-colors cursor-pointer ${
                              isDevActive
                                ? 'text-white'
                                : 'text-[#5F6368] dark:text-zinc-400 hover:text-[#1F1F1F] dark:hover:text-white'
                            }`}
                          >
                            {isDevActive && (
                              <motion.span
                                layoutId="admin-preview-device-pill"
                                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                                className="absolute inset-0 rounded-full bg-[#1967D2]"
                              />
                            )}
                            <span className="relative z-10">{dev}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className={`mx-auto transition-all duration-300 space-y-5 max-h-[72vh] overflow-y-auto pr-1 ${
                      previewDevice === 'mobile'
                        ? 'max-w-[375px]'
                        : previewDevice === 'tablet'
                          ? 'max-w-[680px]'
                          : 'max-w-full'
                    }`}
                  >
                    <div className="text-left space-y-1.5">
                      <motion.h1
                        key={formTypography.headingFont || 'default-heading-font'}
                        initial={{ opacity: 0.45, y: 2 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="text-xl sm:text-2xl font-display font-bold text-[#1F1F1F] dark:text-white leading-snug"
                        style={
                          formTypography.headingFont
                            ? { fontFamily: resolveGoogleFontCssValue(formTypography.headingFont) }
                            : undefined
                        }
                      >
                        {formTitle || 'Article Title'}
                      </motion.h1>
                      <p className="text-[11px] font-sans font-semibold uppercase tracking-[0.12em] text-[#5F6368]/75 dark:text-zinc-400/70">
                        {(() => {
                          const t = (formTitle || '').toLowerCase();
                          const brandLower = formSelectedSmartphoneBrand.toLowerCase();
                          let company = '';
                          if (brandLower.includes('google') || t.includes('google') || t.includes('pixel')) company = 'GOOGLE';
                          else if (brandLower.includes('apple') || t.includes('iphone') || t.includes('apple') || t.includes('airpods') || t.includes('macbook') || t.includes('ipad')) company = 'APPLE';
                          else if (brandLower.includes('samsung') || t.includes('samsung') || t.includes('galaxy')) company = 'SAMSUNG';
                          else if (brandLower.includes('oneplus') || t.includes('oneplus')) company = 'ONEPLUS';
                          else if (brandLower.includes('xiaomi') || t.includes('xiaomi') || t.includes('redmi') || t.includes('poco')) company = 'XIAOMI';
                          else if (brandLower.includes('vivo') || t.includes('vivo') || t.includes('iqoo')) company = 'VIVO';
                          else if (brandLower.includes('oppo') || t.includes('oppo')) company = 'OPPO';
                          else if (brandLower.includes('realme') || t.includes('realme')) company = 'REALME';
                          else if (brandLower) company = brandLower.replace(/-/g, ' ').toUpperCase();

                          let product = '';
                          if (t.includes('buds') || t.includes('earbud') || t.includes('airpods')) product = 'EARBUDS';
                          else if (t.includes('headphone') || t.includes('headset')) product = 'HEADPHONES';
                          else if (t.includes('watch')) product = 'WATCH';
                          else if (t.includes('ipad') || t.includes('tablet') || t.includes('tab ')) product = 'TABLET';
                          else if (t.includes('macbook') || t.includes('laptop')) product = 'LAPTOP';
                          else if (formCategory === 'smart-phones' || t.includes('phone') || t.includes('pixel') || t.includes('galaxy')) product = 'PHONE';
                          else product = 'ARTICLE';

                          const tags: string[] = [];
                          if (company) tags.push(company);
                          if (product && !tags.includes(product)) tags.push(product);
                          tags.push('TECH');
                          return tags.join(' · ');
                        })()}
                      </p>
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                      {formThumbnail ? (
                        <motion.div
                          key={`preview-thumb-${formThumbnail}`}
                          initial={{ opacity: 0.35 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0.35 }}
                          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                          className="w-full aspect-video rounded-2xl overflow-hidden bg-black/5 dark:bg-black/30"
                        >
                          <img
                            src={formThumbnail}
                            alt="Cover preview"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop';
                            }}
                          />
                        </motion.div>
                      ) : null}
                    </AnimatePresence>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 border-y border-gray-200/80 dark:border-white/10">
                      <div className="flex items-center gap-2.5">
                        <Logo size="sm" className="h-8 w-8 shrink-0" />
                        <div className="text-left min-w-0">
                          <div className="text-xs font-display font-bold text-[#1F1F1F] dark:text-white truncate">
                            {formAuthorName || 'Aidellex Research Team'}
                          </div>
                          <div className="text-[11px] font-sans text-[#5F6368] dark:text-zinc-400 truncate">
                            {formAuthorRole || 'Tech Specialist'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] font-sans text-[#5F6368] dark:text-zinc-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-[#1967D2] dark:text-[#8AB4F8]" />
                          {buildPublishDateFields(formPublishDate, formPublishTime).publishDate}
                        </span>
                        <span className="flex items-center gap-1 text-[#174EA6] dark:text-[#8AB4F8] font-medium">
                          <Clock className="h-3 w-3" />
                          {formReadTime || '5 min read'}
                        </span>
                      </div>
                    </div>

                    {previewRuntimeError && (
                      <div className="flex items-start justify-between gap-2.5 rounded-xl border border-red-200 dark:border-red-500/35 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs font-sans text-red-700 dark:text-red-300">
                        <span className="flex items-start gap-2 min-w-0">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          <span className="break-words">{previewRuntimeError}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewRuntimeError(null)}
                          className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
                          aria-label="Dismiss preview runtime error"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <IsolatedArticleRenderer
                      html={
                        debouncedPreviewHtml.trim() || debouncedPreviewJs.trim()
                          ? debouncedPreviewHtml
                          : '<p style="opacity:0.6">Start writing or paste HTML, CSS, JavaScript, or React JSX to see a live preview...</p>'
                      }
                      customCss={debouncedPreviewCss}
                      customJs={debouncedPreviewJs}
                      sectionImages={debouncedPreviewSectionImages}
                      typography={debouncedPreviewTypography}
                      title="Article Preview"
                      enableSectionImageButtons={true}
                      onSectionAddImage={handleSectionAddImageClick}
                      uploadingSectionIndex={uploadingSectionIndex}
                      uploadingSectionProgress={uploadingSectionProgress}
                      sectionUploadError={sectionUploadError}
                      onDismissSectionUploadError={dismissSectionUploadError}
                      onRuntimeError={setPreviewRuntimeError}
                      articleVariant={
                        isIPhone18ProArticle({ title: formTitle, slug: formSlug, seoKeywords })
                          ? 'iphone-18-pro'
                          : undefined
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          )}
            </motion.div>
          </AnimatePresence>

          {/* PUBLISH SUCCESS MODAL */}
          <AnimatePresence>
            {showSuccessOverlay && deployedArticle && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm font-sans"
              >
                <motion.div
                  initial={{ scale: 0.96, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.96, opacity: 0 }}
                  className="max-w-md w-full bg-white dark:bg-[#111217] border border-gray-200 dark:border-white/10 rounded-[24px] p-6 sm:p-8 text-center space-y-5 shadow-2xl"
                >
                  <h2 className="text-xl font-display font-bold text-[#1F1F1F] dark:text-white">
                    Article Published
                  </h2>

                  <div className="p-4 bg-[#F4F6F9] dark:bg-[#0B0C10] border border-gray-200/80 dark:border-white/10 rounded-2xl text-left space-y-1">
                    <div className="font-display font-semibold text-sm text-[#1F1F1F] dark:text-white line-clamp-2">
                      {deployedArticle.title}
                    </div>
                    <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-400">
                      {getCleanCategoryLabel(deployedArticle.category)}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowSuccessOverlay(false);
                        setActiveTab('manage');
                        setSelectedArticleId(null);
                      }}
                      className="flex-1 py-2.5 rounded-full bg-[#F4F6F9] dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200 cursor-pointer"
                    >
                      All Articles
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSuccessOverlay(false);
                        handleCreateNewInit();
                      }}
                      className="flex-1 py-2.5 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white text-sm font-sans font-medium cursor-pointer"
                    >
                      New Article
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ARTICLE DELETE MODAL */}
          {typeof document !== 'undefined' && createPortal(
            <AnimatePresence>
              {deleteId && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm font-sans"
                >
                  <motion.div
                    initial={{ scale: 0.96, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.96, opacity: 0 }}
                    className="max-w-sm w-full bg-white dark:bg-[#111217] border border-gray-200 dark:border-white/10 rounded-[24px] p-6 sm:p-7 space-y-5 text-center shadow-2xl"
                  >
                    <h2 className="text-lg font-display font-bold text-[#1F1F1F] dark:text-white">
                      Delete Article
                    </h2>

                    <div className="p-3.5 bg-[#F4F6F9] dark:bg-[#0B0C10] border border-gray-200/80 dark:border-white/10 rounded-2xl">
                      <p className="text-sm font-display font-medium text-[#1F1F1F] dark:text-zinc-200 line-clamp-2">
                        {deleteTitle}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteId(null);
                          setDeleteTitle('');
                        }}
                        className="py-2.5 rounded-full bg-[#F4F6F9] dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmDelete}
                        className="py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-sm font-sans font-medium cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )}

          {/* DEVICE DELETE MODAL */}
          {typeof document !== 'undefined' && createPortal(
            <AnimatePresence>
              {smartphoneDeleteId && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm font-sans"
                >
                  <motion.div
                    initial={{ scale: 0.96, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.96, opacity: 0 }}
                    className="max-w-sm w-full bg-white dark:bg-[#111217] border border-gray-200 dark:border-white/10 rounded-[24px] p-6 sm:p-7 space-y-5 text-center shadow-2xl"
                  >
                    <h2 className="text-lg font-display font-bold text-[#1F1F1F] dark:text-white">
                      Delete Device
                    </h2>

                    <div className="p-3.5 bg-[#F4F6F9] dark:bg-[#0B0C10] border border-gray-200/80 dark:border-white/10 rounded-2xl">
                      <p className="text-sm font-display font-medium text-[#1F1F1F] dark:text-zinc-200 line-clamp-2">
                        {smartphoneDeleteName}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSmartphoneDeleteId(null);
                          setSmartphoneDeleteName('');
                        }}
                        className="py-2.5 rounded-full bg-[#F4F6F9] dark:bg-white/[0.07] border border-gray-200 dark:border-white/10 text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmDeleteSmartphone}
                        className="py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-sm font-sans font-medium cursor-pointer"
                      >
                        Delete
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
