import React, { useState, useEffect } from 'react';
import { 
  X, Check, Sparkles, Save, RotateCcw, Monitor, Tablet, Smartphone, 
  ArrowUp, ArrowDown, Eye, EyeOff, Layout, Type, Image as ImageIcon, 
  AlignLeft, AlignCenter, AlignRight, Sliders, Play, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Article } from '../types';

export interface ElementStyle {
  text?: string;
  fontSize?: string;      // tailwind class e.g. text-sm, text-4xl
  fontWeight?: string;    // tailwind class e.g. font-normal, font-black
  fontFamily?: string;    // tailwind class e.g. font-sans, font-display, font-mono
  textColor?: string;     // tailwind class etc.
  lineHeight?: string;    // tailwind class
  tracking?: string;      // tracking-tight, tracking-wide etc.
  textAlign?: 'left' | 'center' | 'right';
  borderRadius?: string;  // rounded-none, rounded-xl etc.
  imgUrl?: string;
  imgScale?: number;
  imgPositionX?: number;
  imgPositionY?: number;
  imgFit?: string;
  imgAspectRatio?: string;
  textGlow?: boolean;
  textGradient?: string;
  textHighlight?: string;
  imgGlow?: boolean;
  paddingTop?: string;
  paddingBottom?: string;
  marginTop?: string;
  marginBottom?: string;
}

export interface WebsiteCustomizations {
  elements: Record<string, ElementStyle>;
  visibleSections: Record<string, boolean>;
  sectionOrder: string[];
}

export const DEFAULT_CUSTOMIZATIONS: WebsiteCustomizations = {
  elements: {
    logo_text: { text: "Aidellex" },
    hero_tagline: { 
      text: "INTELLIGENCE RADAR LIVE", 
      fontSize: "text-[10px]", 
      fontWeight: "font-bold", 
      fontFamily: "font-sans", 
      textColor: "text-emerald-400", 
      textAlign: "center" 
    },
    hero_heading: { 
      text: "Discover The Future of AI, Tech & Money", 
      fontSize: "text-3xl sm:text-4xl md:text-5xl lg:text-6xl", 
      fontWeight: "font-black", 
      fontFamily: "font-display", 
      textColor: "text-white", 
      textAlign: "left" 
    },
    hero_desc: { 
      text: "Real-time premium digital pipelines tracking deep network reasoning frameworks, physical quantum computing layouts, and automated liquidity nodes.", 
      fontSize: "text-sm md:text-base", 
      fontWeight: "font-normal", 
      fontFamily: "font-sans", 
      textColor: "text-zinc-400", 
      textAlign: "left" 
    },
    hero_btn_left: { 
      text: "Explore Articles", 
      borderRadius: "rounded-xl" 
    },
    hero_btn_right: { 
      text: "View Trending", 
      borderRadius: "rounded-xl" 
    },
    trending_label: { 
      text: "🔥 TRENDING NOW", 
      fontSize: "text-[9px]", 
      fontWeight: "font-black", 
      textColor: "text-amber-400" 
    },
    footer_tagline: {
      text: "High-frequency cyber journalism documenting the expansion of physical neural nets, machine liquidities, and decentralized consensus fabrics."
    }
  },
  visibleSections: {
    hero: true,
    trendingBar: true,
    categoriesGrid: true,
    aiBriefs: true,
    latestArticles: true,
    footer: true
  },
  sectionOrder: ['hero', 'trendingBar', 'categoriesGrid', 'aiBriefs', 'latestArticles', 'footer']
};

interface VisualEditorProps {
  customizations: WebsiteCustomizations;
  onChangeCustomizations: (cust: WebsiteCustomizations) => void;
  onSave: () => void;
  onReset: () => void;
  activeElementId: string | null;
  onSelectElement: (id: string | null) => void;
  previewDevice: 'desktop' | 'tablet' | 'mobile';
  onChangePreviewDevice: (device: 'desktop' | 'tablet' | 'mobile') => void;
  onClose: () => void;
  articles: Article[];
  onUpdateArticleDirectly: (art: Article) => void;
  onUndo?: () => void;
  canUndo?: boolean;
  onRestoreBackup?: () => void;
}

export function VisualEditor({
  customizations,
  onChangeCustomizations,
  onSave,
  onReset,
  activeElementId,
  onSelectElement,
  previewDevice,
  onChangePreviewDevice,
  onClose,
  articles,
  onUpdateArticleDirectly,
  onUndo,
  canUndo = false,
  onRestoreBackup
}: VisualEditorProps) {
  const [activeTab, setActiveTab] = useState<'selected' | 'sections' | 'global'>('selected');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [isAutosaving, setIsAutosaving] = useState<boolean>(false);


  // Sound confirmation
  const playPing = (freq = 600, dur = 0.1) => {
    if (typeof window === 'undefined') return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {}
  };

  // Mark status whenever customizations update
  useEffect(() => {
    setHasUnsavedChanges(true);
    // Silent autosave simulator loop
    const timer = setTimeout(() => {
      setIsAutosaving(true);
      setTimeout(() => {
        setIsAutosaving(false);
      }, 800);
    }, 2000);

    return () => clearTimeout(timer);
  }, [customizations]);

  const handleManualSave = () => {
    onSave();
    setHasUnsavedChanges(false);
    playPing(880, 0.15);
    setTimeout(() => playPing(1200, 0.25), 100);
  };

  // Edit fields for selected target
  const getSelectedElementDetails = () => {
    if (!activeElementId) return null;

    // Check if selecting an article item (e.g. "article-title-art-1", "article-summary-art-1", "article-content-art-1")
    if (activeElementId.startsWith('article-')) {
      const match = activeElementId.match(/^article-(title|summary|thumbnail|content|publishDate|readTime|profileLayout|author-name|author-role|author-avatar|author-bio|author-trustScore|author-credentials|author-verifiedLabel)-([a-zA-Z0-9-]+)$/);
      if (match) {
        const [_, field, artId] = match;
        const targetArticle = articles.find(a => a.id === artId);
        let value = '';
        if (targetArticle) {
          if (field === 'author-name') value = targetArticle.author?.name || '';
          else if (field === 'author-role') value = targetArticle.author?.role || '';
          else if (field === 'author-avatar') value = targetArticle.author?.avatar || '';
          else if (field === 'author-bio') value = targetArticle.author?.bio || '';
          else if (field === 'author-trustScore') value = targetArticle.author?.trustScore || '';
          else if (field === 'author-credentials') value = targetArticle.author?.credentials || '';
          else if (field === 'author-verifiedLabel') value = targetArticle.author?.verifiedLabel || '';
          else if (field === 'profileLayout') value = targetArticle.author?.profileLayout || 'standard';
          else value = (targetArticle[field as keyof Article] as string) || '';
        }
        const element = customizations.elements[activeElementId] || {};
        return {
          type: 'article',
          field,
          articleId: artId,
          title: targetArticle?.title || '',
          value,
          item: targetArticle,
          style: element
        };
      }
    }

    // Normal elements
    const element = customizations.elements[activeElementId] || {};
    return {
      type: 'static',
      elementId: activeElementId,
      style: element,
      value: element.text || ''
    };
  };

  const activeDetails = getSelectedElementDetails();

  // Helper update
  const updateElementStyle = (field: keyof ElementStyle, value: any) => {
    if (!activeElementId) return;

    const nextElements = { ...customizations.elements };
    const targetStyle = nextElements[activeElementId] || {};
    nextElements[activeElementId] = {
      ...targetStyle,
      [field]: value
    };

    onChangeCustomizations({
      ...customizations,
      elements: nextElements
    });
  };

  // Update article elements directly
  const handleUpdateArticleField = (value: string) => {
    if (activeDetails?.type === 'article' && activeDetails.item) {
      const field = activeDetails.field;
      let updatedArticle = { ...activeDetails.item };

      if (field.startsWith('author-') || field === 'profileLayout') {
        const authorField = field.startsWith('author-') ? field.replace('author-', '') : 'profileLayout';
        updatedArticle.author = {
          ...updatedArticle.author,
          [authorField]: value
        };
      } else {
        updatedArticle = {
          ...updatedArticle,
          [field]: value
        };
      }
      onUpdateArticleDirectly(updatedArticle);
    }
  };

  // Toggle sections
  const toggleSectionVisibility = (sec: string) => {
    playPing(500, 0.05);
    const nextSections = { ...customizations.visibleSections };
    nextSections[sec] = !nextSections[sec];
    onChangeCustomizations({
      ...customizations,
      visibleSections: nextSections
    });
  };

  // Section Ordering
  const moveSection = (index: number, direction: 'up' | 'down') => {
    playPing(520, 0.05);
    const nextOrder = [...customizations.sectionOrder];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex >= 0 && targetIndex < nextOrder.length) {
      const temp = nextOrder[index];
      nextOrder[index] = nextOrder[targetIndex];
      nextOrder[targetIndex] = temp;

      onChangeCustomizations({
        ...customizations,
        sectionOrder: nextOrder
      });
    }
  };

  // Presets styling categories
  const fonts = [
    { name: 'Default Lineage', value: 'font-sans' },
    { name: 'Space Display', value: 'font-display' },
    { name: 'System Mono', value: 'font-mono' }
  ];

  const fontSizes = [
    { label: 'Tiny Block', value: 'text-[11px]' },
    { label: 'Small', value: 'text-xs' },
    { label: 'Base Info', value: 'text-sm' },
    { label: 'Medium Lead', value: 'text-base' },
    { label: 'Subtitle Node', value: 'text-lg sm:text-xl' },
    { label: 'Header Mini', value: 'text-xl md:text-2xl' },
    { label: 'Breakpoint Title', value: 'text-3xl md:text-4xl' },
    { label: 'Primary Core Display', value: 'text-4xl sm:text-5xl md:text-6xl' },
    { label: 'Gigantic Cyber Headline', value: 'text-5xl sm:text-6xl md:text-7xl lg:text-8xl' }
  ];

  const fontWeights = [
    { label: 'Light', value: 'font-light' },
    { label: 'Regular Weight', value: 'font-normal' },
    { label: 'Medium', value: 'font-medium' },
    { label: 'Bold Accent', value: 'font-bold' },
    { label: 'Black Ultra-Weighted', value: 'font-black' }
  ];

  const borderRadii = [
    { label: 'Sharp Corner (0px)', value: 'rounded-none' },
    { label: 'Small curves', value: 'rounded-lg' },
    { label: 'Premium Curve (12px)', value: 'rounded-xl' },
    { label: 'Symmetric Pill', value: 'rounded-3xl' },
    { label: 'Circular Radial Node', value: 'rounded-full' }
  ];

  const colors = [
    { name: 'Atmosphere White', value: 'text-white' },
    { name: 'Cyber Cyan', value: 'text-cyan-400' },
    { name: 'Neural Amber', value: 'text-amber-400' },
    { name: 'Liquid Purple', value: 'text-purple-400' },
    { name: 'Signal Pink', value: 'text-pink-500' },
    { name: 'Eco Emerald', value: 'text-emerald-400' },
    { name: 'Inactive Zinc', value: 'text-zinc-400 font-normal' },
    { name: 'Faded Muted', value: 'text-zinc-600' }
  ];

  const lineHeights = [
    { label: 'Compact / None', value: 'leading-none' },
    { label: 'Snug Bullet', value: 'leading-snug' },
    { label: 'Balanced Normal', value: 'leading-normal' },
    { label: 'Spacious Paragraphs', value: 'leading-relaxed' }
  ];

  const letterSpacings = [
    { label: 'Compressed / Tight', value: 'tracking-tighter' },
    { label: 'Regular', value: 'tracking-normal' },
    { label: 'Decoupled Wide', value: 'tracking-wide' },
    { label: 'Sci-Fi Telemetry Expanded', value: 'tracking-widest' }
  ];

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-0 right-0 h-screen w-full sm:w-[340px] md:w-[390px] lg:w-[420px] bg-[#07070a]/96 backdrop-blur-xl border-l border-white/10 flex flex-col z-[100] text-xs shadow-[-10px_0_40px_rgba(0,0,0,0.85)] font-sans select-none overflow-hidden"
    >
      
      {/* GLOW OVERLAY */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* HEADER SECTION */}
      <div className="p-4 border-b border-white/5 space-y-3 shrink-0 relative bg-black/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="font-mono text-[10px] font-black uppercase tracking-widest text-cyan-300">
              Aidellex Website Builder
            </span>
          </div>
          <button 
            onClick={() => { playPing(400, 0.05); onClose(); }}
            className="p-1 px-2.5 rounded-lg text-zinc-550 hover:text-white hover:bg-white/5 transition-all text-[10px] uppercase font-mono cursor-pointer border border-transparent hover:border-white/5"
          >
            Close Panel
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <h3 className="font-display font-medium text-white tracking-tight">Live Edit Mode</h3>
            <span className="text-[10px] text-zinc-500 font-mono mt-0.5">Click any text on the page to change it</span>
          </div>
          <button 
            onClick={handleManualSave}
            className={`px-3 py-2 bg-gradient-to-r from-cyan-500 to-purple-600 hover:brightness-110 active:scale-95 text-white font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-cyan-500/10 text-[10px] uppercase tracking-wider`}
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </button>
        </div>

        {/* STATUS BAR */}
        <div className="flex items-center justify-between text-[10px] pt-1 border-t border-white/5 font-mono">
          <span className="text-zinc-500 flex items-center gap-1">
            {hasUnsavedChanges ? (
              <>
                <AlertCircle className="h-3 w-3 text-amber-500 animate-pulse" />
                <span className="text-amber-500 font-bold">Unsaved changes</span>
              </>
            ) : (
              <>
                <Check className="h-3 w-3 text-cyan-400" />
                <span className="text-cyan-400 font-bold">All changes saved</span>
              </>
            )}
          </span>
          <span className="text-zinc-600 flex items-center gap-1.5 font-bold">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-500 animate-ping" />
            <span>{isAutosaving ? 'Auto-saving...' : 'Connected'}</span>
          </span>
        </div>
      </div>

      {/* SYSTEM CHANGER TABS */}
      <div className="grid grid-cols-3 border-b border-white/5 bg-black/20 p-1 divide-x divide-white/5 text-[10px] shrink-0 font-mono">
        <button 
          onClick={() => { playPing(); setActiveTab('selected'); }}
          className={`py-2 text-center transition-colors uppercase tracking-wider flex items-center justify-center gap-1 font-bold ${activeTab === 'selected' ? 'text-cyan-400 bg-white/5' : 'text-zinc-500 hover:text-white'}`}
        >
          <Type className="h-3.5 w-3.5" />
          Edit Text
        </button>
        <button 
          onClick={() => { playPing(); setActiveTab('sections'); }}
          className={`py-2 text-center transition-colors uppercase tracking-wider flex items-center justify-center gap-1 font-bold ${activeTab === 'sections' ? 'text-cyan-400 bg-white/5' : 'text-zinc-500 hover:text-white'}`}
        >
          <Layout className="h-3.5 w-3.5" />
          Move Section
        </button>
        <button 
          onClick={() => { playPing(); setActiveTab('global'); }}
          className={`py-2 text-center transition-colors uppercase tracking-wider flex items-center justify-center gap-1 font-bold ${activeTab === 'global' ? 'text-cyan-400 bg-white/5' : 'text-zinc-500 hover:text-white'}`}
        >
          <Sliders className="h-3.5 w-3.5" />
          Help Guide
        </button>
      </div>

      {/* CORE CONFIG PANEL */}
      <div className="flex-grow overflow-y-auto p-4 space-y-5 custom-scroll select-text">
        
        {/* GLOBAL CONTROLS & MANUAL */}
        {activeTab === 'global' && (
          <div className="space-y-4 animate-fade-in text-left">
            <div className="bg-white/5 border border-white/5 rounded-xl p-3.5 space-y-3 relative overflow-hidden">
              <h4 className="font-semibold text-zinc-300 font-display flex items-center gap-1.5">
                <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                Editor Help Guide
              </h4>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                Welcome to your visual editor toolbar. The page is in fully live visual edit mode. You can edit content directly by interacting with elements on the website behind this panel.
              </p>

              <div className="p-3 bg-black/45 border border-white/5 rounded-xl space-y-2 mt-2">
                <div className="flex items-center gap-2 font-mono text-[9px] font-bold text-zinc-350 uppercase">
                  <div className="h-1.5 w-1.5 rounded-full bg-cyan-450" />
                  <span>Interactive Elements</span>
                </div>
                <p className="text-zinc-500 text-[10px] leading-relaxed">
                  Hover over any item with a purple or cyan dashed outline on the homepage, and click on it. The properties of that exact component will load right inside the Properties tab above.
                </p>
              </div>

              <div className="p-3 bg-black/45 border border-white/5 rounded-xl space-y-2">
                <div className="flex items-center gap-2 font-mono text-[9px] font-bold text-zinc-350 uppercase">
                  <div className="h-1.5 w-1.5 rounded-full bg-cyan-450" />
                  <span>Seamless Responsive Design</span>
                </div>
                <p className="text-zinc-500 text-[10px] leading-relaxed">
                  The website is render-perfect at its native scale. Resize your browser window to test responsiveness at any dimension. The side panel stays conveniently docked on the right.
                </p>
              </div>

              <div className="p-3 bg-black/45 border border-white/5 rounded-xl space-y-2">
                <div className="flex items-center gap-2 font-mono text-[9px] font-bold text-zinc-350 uppercase">
                  <div className="h-1.5 w-1.5 rounded-full bg-purple-450" />
                  <span>Direct Article Injections</span>
                </div>
                <p className="text-zinc-500 text-[10px] leading-relaxed">
                  You can click on any article card title, summary, or background image. This lets you revise copy on the fly, with automated layout adjustments instantly calculated.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* COMPONENT SECTIONS CONTROLS */}
        {activeTab === 'sections' && (
          <div className="space-y-4 animate-fade-in text-left">
            <div className="bg-white/5 border border-white/5 rounded-xl p-3.5 space-y-3">
              <h4 className="font-semibold text-zinc-300 font-display">Manage Page Sections</h4>
              <p className="text-zinc-500 text-[10px] leading-relaxed">
                Drag, hide, or reorder sections on the homepage. Changes show instantly.
              </p>

              <div className="space-y-2 pt-2">
                {customizations.sectionOrder.map((sectionId, idx) => {
                  const isVisible = customizations.visibleSections[sectionId] !== false;
                  // Nice label mappings
                  const labelMap: Record<string, string> = {
                    hero: 'Hero Banner',
                    trendingBar: 'Trending Bar',
                    categoriesGrid: 'Categories Grid',
                    aiBriefs: 'AI Highlights',
                    latestArticles: 'Latest Articles',
                    footer: 'Footer'
                  };

                  return (
                    <div 
                      key={sectionId}
                      className="flex items-center justify-between p-2.5 bg-black/45 border border-white/5 rounded-lg text-[11px] hover:border-white/10 transition-all font-mono"
                    >
                      <div className="flex items-center gap-1.5 overflow-hidden">
                        <button 
                          onClick={() => toggleSectionVisibility(sectionId)}
                          className={`p-1.5 rounded-md cursor-pointer transition-all ${
                            isVisible ? 'bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20' : 'bg-white/5 text-zinc-600 hover:bg-white/10'
                          }`}
                          title={isVisible ? 'Visible' : 'Hidden'}
                        >
                          {isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </button>
                        <span className={`font-bold tracking-tight truncate ${isVisible ? 'text-zinc-200' : 'text-zinc-600 line-through'}`}>
                          {labelMap[sectionId] || sectionId}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button 
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, 'up')}
                          className="p-1 rounded bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white disabled:opacity-20 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button 
                          disabled={idx === customizations.sectionOrder.length - 1}
                          onClick={() => moveSection(idx, 'down')}
                          className="p-1 rounded bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white disabled:opacity-20 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SELECTED PROPERTY EDIT CONTROLS */}
        {activeTab === 'selected' && (
          <div className="space-y-4 animate-fade-in text-left">
            {!activeElementId ? (
              <div className="py-8 text-center bg-white/5 border border-white/5 rounded-2xl p-4 space-y-2">
                <Layout className="h-8 w-8 text-cyan-500/60 mx-auto animate-pulse" />
                <h4 className="font-display font-medium text-zinc-300">No Element Selected</h4>
                <p className="text-zinc-500 text-[10px] leading-relaxed max-w-xs mx-auto">
                  Click any text or image on the site to edit its details and styles.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                
                {/* SELECTOR BANNER */}
                <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-xl p-3 flex justify-between items-center relative overflow-hidden">
                  <div className="space-y-0.5">
                    <span className="font-mono text-[8px] uppercase font-black tracking-widest text-cyan-400">
                      Editing Element
                    </span>
                    <h4 className="font-display font-bold text-white capitalize leading-tight">
                      {activeElementId.replace(/_/g, ' ')}
                    </h4>
                  </div>
                  <button 
                    onClick={() => onSelectElement(null)}
                    className="p-1 px-2 rounded bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer font-mono text-[9px] uppercase font-bold"
                  >
                    Deselect
                  </button>
                </div>

                {/* TEXT EDITING */}
                {activeDetails && activeDetails.type === 'static' && (
                  <div className="bg-white/5 border border-white/5 rounded-xl p-3.5 space-y-3">
                    <label className="block text-[10px] uppercase font-mono font-black text-cyan-400 tracking-wider">
                      Edit Text
                    </label>
                    <textarea
                      rows={3}
                      value={activeDetails.value}
                      onChange={(e) => updateElementStyle('text', e.target.value)}
                      className="w-full bg-black/60 border border-white/10 rounded-lg p-2 text-zinc-200 outline-none focus:border-cyan-500/50 transition-colors text-xs resize-y font-normal"
                    />
                  </div>
                )}

                {/* ARTICLE PROPERTIES DYNAMIC EDITING */}
                {activeDetails && activeDetails.type === 'article' && (
                  <div className="bg-white/5 border border-white/5 rounded-xl p-3.5 space-y-3">
                    <label className="block text-[10px] uppercase font-mono font-black text-purple-400 tracking-wider">
                      Edit Article {activeDetails.field.replace(/-/g, ' ')}
                    </label>
                    
                    {activeDetails.field === 'profileLayout' ? (
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono text-zinc-400 block uppercase font-bold">Profile Card Layout Preset</label>
                        <select
                          value={activeDetails.value || 'standard'}
                          onChange={(e) => handleUpdateArticleField(e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-cyan-500/50 outline-none text-[11px]"
                        >
                          <option value="standard">Standard Row Layout (Default)</option>
                          <option value="bento">Bento Tech-Grid Matrix Layout</option>
                          <option value="minimal">Minimal Cyber Accent Layout</option>
                          <option value="centered">Centered Portrait Editorial Layout</option>
                        </select>
                      </div>
                    ) : (activeDetails.field === 'thumbnail' || activeDetails.field === 'author-avatar') ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={activeDetails.value}
                          onChange={(e) => handleUpdateArticleField(e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-lg p-2 text-zinc-200 outline-none focus:border-purple-500/50 transition-colors text-xs resize-none font-mono"
                          placeholder="Change Image (URL)"
                        />
                        {activeDetails.value && (
                          <div className="h-20 rounded-lg overflow-hidden relative border border-white/10">
                            <img 
                              src={activeDetails.value} 
                              alt="Article visual scaling ratio" 
                              className="w-full h-full object-cover" 
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                              <span className="text-[8px] font-mono text-zinc-200 uppercase font-black">Image Loaded</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <textarea
                        rows={4}
                        value={activeDetails.value}
                        onChange={(e) => handleUpdateArticleField(e.target.value)}
                        className="w-full bg-black/60 border border-white/10 rounded-lg p-2 text-zinc-200 outline-none focus:border-purple-500/50 transition-colors text-xs font-normal text-zinc-200"
                      />
                    )}
                    <span className="block text-[8px] font-mono text-zinc-500 leading-normal uppercase">
                      Changes are updated on the live website immediately.
                    </span>
                  </div>
                )}                {/* STYLING CONTROLS FOR BOTH STATIC AND ARTICLE ELEMENTS */}
                {activeDetails && (activeDetails.type === 'static' || activeDetails.type === 'article') && (
                  <div className="bg-white/5 border border-white/5 rounded-xl p-3.5 space-y-4">
                    <div className="border-b border-white/5 pb-2 flex items-center justify-between">
                      <h5 className="font-semibold text-zinc-300 flex items-center gap-1">
                        <Type className="h-3.5 w-3.5 text-cyan-400" />
                        Aesthetic Text Style
                      </h5>
                      <span className="text-[8px] font-mono font-bold bg-[#111] border border-white/5 text-zinc-550 px-1.5 py-0.5 rounded uppercase tracking-wider">
                        Live CSS overrides
                      </span>
                    </div>

                    {/* Font Family */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-zinc-400 uppercase font-black">Font Family</label>
                      <select 
                        value={activeDetails.style.fontFamily || 'font-sans'}
                        onChange={(e) => updateElementStyle('fontFamily', e.target.value)}
                        className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-cyan-500/50 outline-none text-[11px]"
                      >
                        {fonts.map(f => (
                          <option key={f.value} value={f.value}>{f.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Font Size */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-zinc-400 uppercase font-black">Font Size</label>
                      <select 
                        value={activeDetails.style.fontSize || ''}
                        onChange={(e) => updateElementStyle('fontSize', e.target.value)}
                        className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-cyan-500/50 outline-none text-[11px]"
                      >
                        <option value="">Integrate Theme Native Defaults</option>
                        {fontSizes.map(f => (
                          <option key={f.value} value={f.value}>{f.label} ({f.value})</option>
                        ))}
                      </select>
                    </div>

                    {/* Font Weight */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-zinc-400 uppercase font-black">Font Weight</label>
                      <select 
                        value={activeDetails.style.fontWeight || ''}
                        onChange={(e) => updateElementStyle('fontWeight', e.target.value)}
                        className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-cyan-500/50 outline-none text-[11px]"
                      >
                        <option value="">System Default</option>
                        {fontWeights.map(f => (
                          <option key={f.value} value={f.value}>{f.label}</option>
                        ))}
                      </select>
                    </div>

                    {/* Text Alignment */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-zinc-400 block uppercase font-black">Align Text</label>
                      <div className="grid grid-cols-3 gap-1 bg-black/50 p-0.5 border border-white/15 rounded-lg text-center font-mono">
                        {[
                          { id: 'left', icon: AlignLeft },
                          { id: 'center', icon: AlignCenter },
                          { id: 'right', icon: AlignRight }
                        ].map((align) => {
                          const AlignIcon = align.icon;
                          const isSel = activeDetails.style.textAlign === align.id || (!activeDetails.style.textAlign && align.id === 'left');
                          return (
                            <button
                              key={align.id}
                              onClick={() => updateElementStyle('textAlign', align.id)}
                              className={`py-1.5 rounded flex items-center justify-center gap-1 hover:text-white transition-all cursor-pointer uppercase ${
                                isSel ? 'bg-cyan-500/10 text-cyan-300 font-bold' : 'text-zinc-500'
                              }`}
                            >
                              <AlignIcon className="h-3.5 w-3.5" />
                              <span className="text-[8px] font-bold">{align.id}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Text Gradient */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-zinc-400 uppercase font-black">Text Gradient effects</label>
                      <select 
                        value={activeDetails.style.textGradient || 'none'}
                        onChange={(e) => updateElementStyle('textGradient', e.target.value)}
                        className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-cyan-500/50 outline-none text-[11px]"
                      >
                        <option value="none">No Gradient (Use Solid Color)</option>
                        <option value="cyan-to-purple">Futuristic Cyan &rarr; Purple</option>
                        <option value="amber-to-orange">Neon Gold &rarr; Intense Orange</option>
                        <option value="emerald-to-cyan">Liquid Emerald &rarr; Digital Aquamarine</option>
                        <option value="pink-to-rose">Atmospheric Pink &rarr; Cyber Rose</option>
                      </select>
                    </div>

                    {/* Core Solid Colors */}
                    {(!activeDetails.style.textGradient || activeDetails.style.textGradient === 'none') && (
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono text-zinc-400 uppercase font-black">Standard Solid Color</label>
                        <div className="grid grid-cols-2 gap-1 font-mono text-[9px]">
                          {colors.map(col => {
                            const isSel = activeDetails.style.textColor === col.value;
                            return (
                              <button
                                key={col.value}
                                onClick={() => { playPing(440, 0.05); updateElementStyle('textColor', col.value); }}
                                className={`p-2 rounded-lg border text-left flex items-center gap-1.5 cursor-pointer transition-all ${
                                  isSel ? 'bg-white/5 border-cyan-500/50 text-white font-bold' : 'bg-black/35 border-transparent text-zinc-400 hover:text-white hover:bg-neutral-950'
                                }`}
                              >
                                <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${col.value.replace('text-', 'bg-').split(' ')[0]}`} />
                                <span className="truncate">{col.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Text Glow Effect and Highlights */}
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono text-zinc-400 block uppercase font-bold">Glow Text Effect</label>
                        <button
                          onClick={() => updateElementStyle('textGlow', !activeDetails.style.textGlow)}
                          className={`w-full py-2 rounded-lg border font-mono text-[10px] uppercase font-bold transition-all ${
                            activeDetails.style.textGlow 
                              ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.2)]' 
                              : 'bg-black/40 border-white/5 text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          {activeDetails.style.textGlow ? '✨ GLOW ACTIVE' : 'NO GLOW'}
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono text-zinc-400 block uppercase font-bold">Highlight Marker</label>
                        <select
                          value={activeDetails.style.textHighlight || 'none'}
                          onChange={(e) => updateElementStyle('textHighlight', e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-cyan-500/50 outline-none text-[11px]"
                        >
                          <option value="none">None</option>
                          <option value="yellow">Yellow Highlight</option>
                          <option value="cyan">Cyber Cyan Highlight</option>
                          <option value="purple">Warm Purple Highlight</option>
                        </select>
                      </div>
                    </div>

                    {/* Line & Letter Spacings */}
                    <div className="space-y-3 pt-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono text-zinc-400 uppercase font-bold">Line Height</label>
                        <select 
                          value={activeDetails.style.lineHeight || ''}
                          onChange={(e) => updateElementStyle('lineHeight', e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-cyan-500/50 outline-none text-[11px]"
                        >
                          <option value="">Normal</option>
                          {lineHeights.map(h => (
                            <option key={h.value} value={h.value}>{h.label}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono text-zinc-400 uppercase font-bold">Letter Spacing</label>
                        <select 
                          value={activeDetails.style.tracking || ''}
                          onChange={(e) => updateElementStyle('tracking', e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-cyan-500/50 outline-none text-[11px]"
                        >
                          <option value="">Standard</option>
                          {letterSpacings.map(s => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Page Element Spacing Spreader */}
                    <div className="space-y-1 pt-2 border-t border-white/5">
                      <label className="text-[10px] font-mono text-zinc-400 uppercase font-black">Bottom Paragraph Spacing (Margin)</label>
                      <select 
                        value={activeDetails.style.marginBottom || ''}
                        onChange={(e) => updateElementStyle('marginBottom', e.target.value)}
                        className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-cyan-500/50 outline-none text-[11px]"
                      >
                        <option value="">Automatic Default</option>
                        <option value="mb-1">Compact (4px)</option>
                        <option value="mb-2">Tight (8px)</option>
                        <option value="mb-4">Standard (16px)</option>
                        <option value="mb-6">Comfortable (24px)</option>
                        <option value="mb-8">Generous spacing (32px)</option>
                        <option value="mb-12">Huge section divider (48px)</option>
                      </select>
                    </div>

                    {/* Button rounding controls */}
                    {(activeElementId && (activeElementId.includes('btn') || activeElementId.includes('logo') || activeElementId.includes('link'))) && (
                      <div className="space-y-1 pt-2 border-t border-white/5">
                        <label className="text-[10px] font-mono text-zinc-400 uppercase font-black">Element Rounded Corners</label>
                        <select 
                          value={activeDetails.style.borderRadius || 'rounded-xl'}
                          onChange={(e) => updateElementStyle('borderRadius', e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-cyan-500/50 outline-none text-[11px]"
                        >
                          {borderRadii.map(r => (
                            <option key={r.value} value={r.value}>{r.label}</option>
                          ))}
                        </select>
                      </div>
                    )}

                  </div>
                )}

                {/* ADVANCED GRAPHICS & IMAGE MANIPULATIONS */}
                {(activeElementId && (activeElementId.includes('bg') || activeElementId.includes('img') || activeElementId.includes('thumbnail') || activeElementId.includes('image') || activeElementId.includes('avatar'))) && (
                  <div className="bg-white/5 border border-white/5 rounded-xl p-3.5 space-y-4 text-left">
                    <div className="border-b border-white/5 pb-2 flex items-center justify-between">
                      <h5 className="font-semibold text-zinc-300 flex items-center gap-1.5">
                        <ImageIcon className="h-3.5 w-3.5 text-purple-400" />
                        Reposition &amp; Resize Graphic
                      </h5>
                      <span className="text-[8px] font-mono font-bold bg-[#111] border border-white/5 text-purple-400 px-1.5 py-0.5 rounded uppercase tracking-wider">
                        Fluid Canvas CSS
                      </span>
                    </div>

                    {/* Image URL Replacement */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-zinc-400 block uppercase font-bold">Local or Remote Web URL</label>
                      <textarea
                        rows={2}
                        value={customizations.elements[activeElementId]?.imgUrl || ''}
                        placeholder="https://images.unsplash.com/... or paste relative path"
                        onChange={(e) => {
                          const nextElements = { ...customizations.elements };
                          nextElements[activeElementId] = {
                            ...nextElements[activeElementId],
                            imgUrl: e.target.value
                          };
                          onChangeCustomizations({ ...customizations, elements: nextElements });
                        }}
                        className="w-full bg-black/60 border border-white/10 rounded-lg p-2 text-zinc-200 outline-none focus:border-purple-500/50 transition-colors font-mono text-[11px]"
                      />
                    </div>

                    {/* Aspect Ratios Selector */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-zinc-400 uppercase font-black">Aspect Ratio Dimension</label>
                      <select 
                        value={customizations.elements[activeElementId]?.imgAspectRatio || 'none'}
                        onChange={(e) => {
                          const nextElements = { ...customizations.elements };
                          nextElements[activeElementId] = {
                            ...nextElements[activeElementId],
                            imgAspectRatio: e.target.value
                          };
                          onChangeCustomizations({ ...customizations, elements: nextElements });
                        }}
                        className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-purple-500/50 outline-none text-[11px]"
                      >
                        <option value="none">Preserve Original / Auto</option>
                        <option value="aspect-video">Landscape Video (16:9)</option>
                        <option value="aspect-square">Square Box (1:1)</option>
                        <option value="aspect-[16/10]">Ultra-Wide Slate (16:10)</option>
                        <option value="aspect-[4/3]">Classic Studio (4:3)</option>
                        <option value="aspect-[21/9]">Cinematic Ribbon (21:9)</option>
                      </select>
                    </div>

                    {/* Crop Scaling Slider (Zoom) */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex justify-between font-mono text-[10px] text-zinc-400 uppercase font-bold">
                        <span>Digital Zoom / Scale</span>
                        <span className="text-purple-400">{(customizations.elements[activeElementId]?.imgScale || 1).toFixed(1)}x</span>
                      </div>
                      <input 
                        type="range"
                        min="1"
                        max="3"
                        step="0.1"
                        value={customizations.elements[activeElementId]?.imgScale ?? 1}
                        onChange={(e) => {
                          const nextElements = { ...customizations.elements };
                          nextElements[activeElementId] = {
                            ...nextElements[activeElementId],
                            imgScale: parseFloat(e.target.value)
                          };
                          onChangeCustomizations({ ...customizations, elements: nextElements });
                        }}
                        className="w-full accent-purple-500 h-1 bg-white/5 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>

                    {/* Position coordinates sliders */}
                    <div className="grid grid-cols-2 gap-4 pt-1">
                      <div className="space-y-1.5">
                        <div className="flex justify-between font-mono text-[9px] text-zinc-550 uppercase">
                          <span>Horizontal (X)</span>
                          <span>{customizations.elements[activeElementId]?.imgPositionX ?? 50}%</span>
                        </div>
                        <input 
                          type="range"
                          min="0"
                          max="100"
                          value={customizations.elements[activeElementId]?.imgPositionX ?? 50}
                          onChange={(e) => {
                            const nextElements = { ...customizations.elements };
                            nextElements[activeElementId] = {
                              ...nextElements[activeElementId],
                              imgPositionX: parseInt(e.target.value)
                            };
                            onChangeCustomizations({ ...customizations, elements: nextElements });
                          }}
                          className="w-full accent-purple-400 h-1 bg-white/5 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between font-mono text-[9px] text-zinc-550 uppercase">
                          <span>Vertical (Y)</span>
                          <span>{customizations.elements[activeElementId]?.imgPositionY ?? 50}%</span>
                        </div>
                        <input 
                          type="range"
                          min="0"
                          max="100"
                          value={customizations.elements[activeElementId]?.imgPositionY ?? 50}
                          onChange={(e) => {
                            const nextElements = { ...customizations.elements };
                            nextElements[activeElementId] = {
                              ...nextElements[activeElementId],
                              imgPositionY: parseInt(e.target.value)
                            };
                            onChangeCustomizations({ ...customizations, elements: nextElements });
                          }}
                          className="w-full accent-purple-400 h-1 bg-white/5 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Object Fit mode */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-zinc-400 uppercase font-black">Crop Alignment Logic (Fit)</label>
                      <select 
                        value={customizations.elements[activeElementId]?.imgFit || 'cover'}
                        onChange={(e) => {
                          const nextElements = { ...customizations.elements };
                          nextElements[activeElementId] = {
                            ...nextElements[activeElementId],
                            imgFit: e.target.value
                          };
                          onChangeCustomizations({ ...customizations, elements: nextElements });
                        }}
                        className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-purple-500/50 outline-none text-[11px]"
                      >
                        <option value="cover">Default Fill Aspect (Cover)</option>
                        <option value="contain">Show Entire Original (Contain)</option>
                        <option value="fill">Force Fill / Distort (Fill)</option>
                      </select>
                    </div>

                    {/* Corner rounding selector */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-zinc-400 uppercase font-black">Corner Radius</label>
                      <select 
                        value={customizations.elements[activeElementId]?.borderRadius || 'rounded-none'}
                        onChange={(e) => {
                          const nextElements = { ...customizations.elements };
                          nextElements[activeElementId] = {
                            ...nextElements[activeElementId],
                            borderRadius: e.target.value
                          };
                          onChangeCustomizations({ ...customizations, elements: nextElements });
                        }}
                        className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 focus:border-purple-500/50 outline-none text-[11px]"
                      >
                        {borderRadii.map(r => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    </div>

                    {/* Image Glow Effect Toggle */}
                    <div className="space-y-1 pt-1">
                      <label className="text-[10px] font-mono text-zinc-400 block uppercase font-bold">Image Glow Effect</label>
                      <button
                        onClick={() => {
                          const nextElements = { ...customizations.elements };
                          const currentVal = nextElements[activeElementId]?.imgGlow || false;
                          nextElements[activeElementId] = {
                            ...nextElements[activeElementId],
                            imgGlow: !currentVal
                          };
                          onChangeCustomizations({ ...customizations, elements: nextElements });
                        }}
                        className={`w-full py-2 rounded-lg border font-mono text-[10px] uppercase font-bold transition-all ${
                          customizations.elements[activeElementId]?.imgGlow 
                            ? 'bg-purple-500/10 border-purple-500/40 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.3)]' 
                            : 'bg-black/40 border-white/5 text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {customizations.elements[activeElementId]?.imgGlow ? '✨ GLOW ACTIVE' : 'NO GLOW'}
                      </button>
                    </div>

                    {/* Preset gallery for easy testing */}
                    <div className="space-y-2 pt-2 border-t border-white/5">
                      <label className="text-[10px] font-mono text-zinc-500 block uppercase font-bold">High Contrast Stock Options</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { name: 'Cosmic Nodes', url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&auto=format&fit=crop' },
                          { name: 'Neural Comp', url: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1200&auto=format&fit=crop' },
                          { name: 'Quantum Core', url: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=1200&auto=format&fit=crop' }
                        ].map((bgItem, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              playPing(620, 0.1);
                              const nextElements = { ...customizations.elements };
                              nextElements[activeElementId] = {
                                ...nextElements[activeElementId],
                                imgUrl: bgItem.url
                              };
                              onChangeCustomizations({ ...customizations, elements: nextElements });
                            }}
                            className="bg-black/60 rounded overflow-hidden h-14 relative border border-white/5 hover:border-purple-400/50 transition-colors text-center cursor-pointer select-none"
                          >
                            <img src={bgItem.url} alt="preset preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            <div className="absolute inset-x-0 bottom-0 bg-black/70 py-0.5 text-[8px] font-mono text-zinc-300 truncate px-1">
                              {bgItem.name}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                
              </div>
            )}
          </div>
        )}

      </div>

      {/* CORE ADMINISTRATIVE UTILITY BOTTOM BUTTONS WITH HISTORICAL BACKUP & UNDO */}
      <div className="p-4 bg-black/60 border-t border-white/5 space-y-2 shrink-0">
        <div className="grid grid-cols-2 gap-2">
          {/* Undo Action */}
          <button 
            disabled={!canUndo || !onUndo}
            onClick={() => {
              if (onUndo) {
                onUndo();
                playPing(450, 0.15);
              }
            }}
            className="w-full py-2 bg-transparent text-zinc-400 hover:text-cyan-300 border border-white/5 hover:border-cyan-500/20 hover:bg-cyan-950/10 rounded-lg font-mono text-[9px] uppercase font-bold tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1 disabled:opacity-30 disabled:pointer-events-none"
          >
            ↩️ Undo Change
          </button>

          {/* Restore Backup Version */}
          <button 
            disabled={!onRestoreBackup}
            onClick={() => {
              if (onRestoreBackup) {
                if (confirm("Restore the previous initial version backup? All edits in current session will revert.")) {
                  onRestoreBackup();
                  playPing(380, 0.25);
                }
              }
            }}
            className="w-full py-2 bg-transparent text-zinc-400 hover:text-purple-300 border border-white/5 hover:border-purple-500/20 hover:bg-purple-950/10 rounded-lg font-mono text-[9px] uppercase font-bold tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1"
          >
            💾 Restore Backup
          </button>
        </div>

        <button 
          onClick={() => {
            if (confirm("Reset all design settings to original defaults? This cannot be undone.")) {
              onReset();
              onSelectElement(null);
              onChangePreviewDevice('desktop');
              playPing(300, 0.4);
            }
          }}
          className="w-full py-2.5 bg-transparent text-zinc-550 hover:text-red-400 border border-white/5 hover:border-red-500/20 hover:bg-red-950/15 rounded-lg font-mono text-[9px] uppercase font-bold tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="h-3 w-3" />
          Reset to Defaults
        </button>

        <div className="text-[8px] font-mono text-zinc-500 text-center uppercase tracking-wider">
          Aidellex Visual Editor &bull; Safe &amp; Connected
        </div>
      </div>
    </motion.div>
  );
}

