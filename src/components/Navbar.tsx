import React, { useState } from 'react';
import { Search, Menu, X, Sparkles, TrendingUp, Cpu, Coins, ShieldCheck, Mail, Info, LogOut } from 'lucide-react';
import { Link } from './Link';
import { Logo } from './Logo';
import { terminateAdminSession } from '../data';
import { EditableNode } from './EditableNode';
import { WebsiteCustomizations } from './VisualEditor';

interface NavbarProps {
  currentPath: string;
  onOpenSearch: () => void;
  activeCategory: string | null;
  onSelectCategory: (category: string | null) => void;
  isAdminAuthorized?: boolean;
  onToggleEditMode?: () => void;
  onTerminateSession?: () => void;
  isEditMode?: boolean;
  onNavigate?: (path: string) => void;
  customizations?: WebsiteCustomizations;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
}

export function Navbar({ 
  currentPath, 
  onOpenSearch, 
  activeCategory, 
  onSelectCategory,
  isAdminAuthorized,
  onToggleEditMode,
  onTerminateSession,
  isEditMode,
  onNavigate,
  customizations,
  activeElementId,
  onSelectElement
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getLogicalPath = (path: string): string => {
    const lowPath = path.toLowerCase();
    const prefix = '/admin-financerevealex/piyushsharma';
    if (lowPath.startsWith(prefix)) {
      let sub = path.substring(prefix.length);
      const lowSub = sub.toLowerCase();
      if (lowSub === '-dashboard' || lowSub === '-dashboard/') {
        return '/admin-financerevealex/piyushsharma-dashboard';
      }
      if (!sub.startsWith('/')) {
        sub = '/' + sub;
      }
      if (sub.startsWith('//')) {
        sub = sub.substring(1);
      }
      return sub;
    }
    return path;
  };

  const logicalPath = getLogicalPath(currentPath);
  const isActive = (path: string) => logicalPath === path;

  const handleCategoryClick = (cat: 'ai' | 'earning' | 'tech') => {
    // If we're on a subpage, let's navigate to home / or category page
    onSelectCategory(cat);
    // Trigger history change for category
    window.history.pushState(null, '', `/${cat}`);
    window.dispatchEvent(new Event('popstate'));
  };

  const menuItems = [
    { label: 'Trending', path: '/trending', icon: TrendingUp },
    { label: 'Latest', path: '/latest', icon: Sparkles },
    { label: 'About', path: '/about', icon: Info },
    { label: 'Contact', path: '/contact', icon: Mail },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#050505]/95 backdrop-blur-md shadow-lg shadow-black/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          
          {/* LOGO */}
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center gap-1.5" onClick={() => onSelectCategory(null)}>
              <Logo size="md" hasRing={true} />
              <EditableNode
                id="logo_text"
                defaultText="Aidellex"
                asComponent="span"
                isEditMode={isEditMode}
                activeElementId={activeElementId}
                onSelectElement={onSelectElement}
                customizations={customizations}
                defaultClass="font-display font-black tracking-tighter text-2xl bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500 ml-2"
              />
              <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse self-center" />
            </Link>
          </div>

          {/* DESKTOP NAV */}
          <nav className="hidden md:flex items-center gap-6">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-1.5 font-sans text-sm font-medium transition-colors hover:text-white ${
                    isActive(item.path) ? 'text-cyan-400' : 'text-zinc-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* RIGHT BUTTONS */}
          <div className="flex items-center gap-3">
            {/* ADMIN CONTROLS - TWO SEPARATE BUTTONS FOR OWNER MODE */}
            {isAdminAuthorized && (
              <div className="flex items-center gap-2">
                {/* ADMIN BUTTON */}
                <div className="relative group/admin-menu">
                  <button 
                    id="admin-btn"
                    onClick={() => onNavigate && onNavigate('/admin-financerevealex/PiyushSharma-Dashboard')}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-950/80 hover:bg-zinc-900 border border-zinc-850 hover:border-zinc-700 rounded-xl font-mono text-[10px] font-bold uppercase text-zinc-300 tracking-wider transition-all cursor-pointer shadow-md"
                    title="Open Admin Tools"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
                    ADMIN
                  </button>

                  {/* QUICK DROPDOWN LIST */}
                  <div className="absolute right-0 mt-2 w-48 bg-[#08080c]/95 border border-white/10 rounded-xl p-1.5 shadow-[0_15px_40px_rgba(0,0,0,0.8)] backdrop-blur-xl opacity-0 scale-95 pointer-events-none group-hover/admin-menu:opacity-100 group-hover/admin-menu:scale-100 group-hover/admin-menu:pointer-events-auto transition-all duration-200 z-[99]">
                    <div className="px-2.5 py-1 text-[8px] font-mono font-black text-zinc-500 uppercase border-b border-white/5 mb-1.5 tracking-widest leading-none">
                      Admin Settings
                    </div>
                    <button
                      onClick={() => onNavigate && onNavigate('/admin-financerevealex/PiyushSharma-Dashboard')}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-2 cursor-pointer text-zinc-300 hover:text-white hover:bg-white/5 transition-colors border border-transparent"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-purple-400" />
                      <span>Overview</span>
                    </button>
                    <button
                      onClick={() => {
                        if (onTerminateSession) {
                          onTerminateSession();
                        } else {
                          terminateAdminSession();
                          if (onNavigate) onNavigate('/');
                        }
                      }}
                      className="w-full text-left px-2.5 py-1.5 text-red-400 hover:text-white hover:bg-red-950/20 transition-all border-t border-white/5 mt-1.5 pt-2 rounded-lg text-xs font-mono font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5 text-red-500 animate-pulse" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>

                {/* EDIT PANEL BUTTON */}
                <button 
                  id="edit-panel-btn"
                  onClick={onToggleEditMode}
                  className={`flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-cyan-500/15 via-purple-500/10 to-cyan-500/10 hover:brightness-110 border ${isEditMode ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.3)]' : 'border-cyan-500/40 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.1)]'} rounded-xl font-mono text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer`}
                  title="Toggle Visual Editor Toolbar"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${isEditMode ? 'bg-cyan-400 animate-ping' : 'bg-cyan-455'}`} />
                  EDIT PANEL {isEditMode ? "ON" : "OFF"}
                </button>
              </div>
            )}

            {/* Search Icon */}
            <button
              id="search-btn"
              onClick={onOpenSearch}
              className="group relative p-2 text-zinc-400 transition-colors hover:text-white cursor-pointer"
              aria-label="Search"
            >
              <div className="absolute -inset-1 rounded-full bg-cyan-400/0 opacity-0 group-hover:bg-cyan-400/10 group-hover:opacity-100 transition-all duration-300" />
              <Search className="relative h-5 w-5 transition-transform group-hover:scale-105" />
            </button>

            {/* Mobile Menu Toggle */}
            <button
              id="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-zinc-400 hover:text-white md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* THREE PREMIUM TABS (AI, EARNING, TECH) */}
      <div className="border-t border-white/5 bg-[#07070a]/40 py-2.5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 font-display">
            <div className="flex items-center gap-3">
              {[
                { id: 'ai', path: '/navbar-ai', label: 'AI', icon: Cpu, color: 'text-purple-400' },
                { id: 'earning', path: '/navbar-earning', label: 'Earning', icon: Coins, color: 'text-amber-400' },
                { id: 'tech', path: '/navbar-tech', label: 'Tech', icon: ShieldCheck, color: 'text-cyan-400' }
              ].map((tab) => {
                const TabIcon = tab.icon;
                const isTabActive = 
                  (tab.id === 'ai' && (logicalPath === '/navbar-ai' || logicalPath === '/ai')) ||
                  (tab.id === 'earning' && (logicalPath === '/navbar-earning' || logicalPath === '/earning')) ||
                  (tab.id === 'tech' && (logicalPath === '/navbar-tech' || logicalPath === '/tech'));
                return (
                  <Link
                    id={`tab-${tab.id}`}
                    key={tab.id}
                    href={tab.path}
                    className={`flex items-center gap-2 rounded-full border px-6 py-1.5 text-xs font-bold uppercase tracking-widest transition-all duration-300 cursor-pointer ${
                      isTabActive 
                        ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border-cyan-500/30 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.15)]' 
                        : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <TabIcon className={`h-3.5 w-3.5 ${tab.color}`} />
                    <span>{tab.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[10px] text-gray-500 uppercase tracking-widest font-mono">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-ping" />
              <span>Live Updates</span>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE NAV DRAWER */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-900 bg-black px-4 py-4 space-y-3">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive(item.path) ? 'bg-zinc-900 text-white' : 'text-zinc-400 hover:bg-zinc-900/40 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 text-cyan-400" />
                {item.label}
              </Link>
            );
          })}

          {isAdminAuthorized && (
            <div className="border-t border-zinc-900 pt-3 mt-3 space-y-2">
              <div className="px-3 py-1 text-[9px] font-mono text-zinc-500 uppercase tracking-widest">
                Owner Controls
              </div>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate && onNavigate('/admin-financerevealex/PiyushSharma-Dashboard');
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-mono font-bold flex items-center gap-3 text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer border border-transparent"
              >
                <ShieldCheck className="h-4 w-4 text-purple-400" />
                <span>ADMIN PANEL</span>
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onToggleEditMode && onToggleEditMode();
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-mono font-bold flex items-center gap-3 transition-colors cursor-pointer ${
                  isEditMode ? 'bg-[#082229]/65 text-cyan-300 border border-cyan-800/20' : 'text-zinc-300 hover:text-white hover:bg-zinc-900 border border-transparent'
                }`}
              >
                <Sparkles className="h-4 w-4 text-cyan-400" />
                <span>EDIT PANEL: {isEditMode ? 'ON' : 'OFF'}</span>
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onTerminateSession) {
                    onTerminateSession();
                  } else {
                    terminateAdminSession();
                    if (onNavigate) onNavigate('/');
                  }
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-mono font-bold flex items-center gap-3 text-red-500 hover:text-white hover:bg-red-950/20 transition-all cursor-pointer border border-transparent"
              >
                <LogOut className="h-4 w-4 text-red-500" />
                <span>LOG OUT</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
