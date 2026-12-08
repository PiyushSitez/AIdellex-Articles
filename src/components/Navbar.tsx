import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, Menu, X, Sparkles, Home, Cpu, Coins, ShieldCheck, Mail, Info, LogOut, Sun, Moon } from 'lucide-react';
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
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
}

export function Navbar({ 
  currentPath, 
  onOpenSearch, 
  onSelectCategory,
  isAdminAuthorized,
  onToggleEditMode,
  onTerminateSession,
  isEditMode,
  onNavigate,
  customizations,
  activeElementId,
  onSelectElement,
  theme = 'dark',
  onToggleTheme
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

  const menuItems = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Latest', path: '/latest', icon: Sparkles },
    { label: 'About', path: '/about', icon: Info },
    { label: 'Contact', path: '/contact', icon: Mail },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-gray-200 dark:border-zinc-800 bg-white/95 dark:bg-[#050507]/95 backdrop-blur-md transition-colors duration-500">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          
          {/* LOGO (No glow, no dot) */}
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center gap-2" onClick={() => onSelectCategory(null)}>
              <Logo size="md" hasRing={true} />
              <EditableNode
                id="logo_text"
                defaultText="Aidellex"
                asComponent="span"
                isEditMode={isEditMode}
                activeElementId={activeElementId}
                onSelectElement={onSelectElement}
                customizations={customizations}
                defaultClass="font-display font-bold tracking-tight text-2xl text-[#1F1F1F] dark:text-white ml-1 transition-colors duration-500"
              />
            </Link>
          </div>

          {/* DESKTOP NAV + LIGHT/DARK OPTION NEXT TO CONTACT */}
          <nav className="hidden md:flex items-center gap-6">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => {
                    if (item.path === '/') onSelectCategory(null);
                  }}
                  className={`flex items-center gap-1.5 font-sans text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive(item.path)
                      ? 'text-[#1967D2] dark:text-white'
                      : 'text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Light / Dark Toggle right next to Contact */}
            <button
              id="theme-toggle-btn"
              onClick={onToggleTheme}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-sans text-xs font-medium bg-[#E8F0FE] text-[#174EA6] hover:bg-[#D2E3FC] dark:bg-white/[0.08] dark:text-zinc-200 dark:hover:bg-white/15 transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#174EA6]" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </nav>

          {/* RIGHT BUTTONS */}
          <div className="flex items-center gap-2.5">
            {isAdminAuthorized && (
              <div className="flex items-center gap-2">
                <div className="relative group/admin-menu">
                  <button 
                    id="admin-btn"
                    onClick={() => onNavigate && onNavigate('/admin-financerevealex/PiyushSharma-Dashboard')}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F1F3F4] hover:bg-[#E8EAED] text-[#1F1F1F] dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-200 rounded-full font-sans text-xs font-medium transition-all cursor-pointer"
                    title="Open Admin Tools"
                  >
                    ADMIN
                  </button>

                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#111217] rounded-2xl p-2 shadow-2xl opacity-0 scale-95 pointer-events-none group-hover/admin-menu:opacity-100 group-hover/admin-menu:scale-100 group-hover/admin-menu:pointer-events-auto transition-all duration-200 z-[99]">
                    <div className="px-2.5 py-1 text-[10px] font-sans font-semibold text-[#5F6368] dark:text-zinc-400 uppercase border-b border-black/5 dark:border-white/5 mb-1.5 tracking-wider leading-none">
                      Admin Settings
                    </div>
                    <button
                      onClick={() => onNavigate && onNavigate('/admin-financerevealex/PiyushSharma-Dashboard')}
                      className="w-full text-left px-2.5 py-2 rounded-xl text-xs font-sans font-medium flex items-center gap-2 cursor-pointer text-[#1F1F1F] dark:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-purple-500" />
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
                      className="w-full text-left px-2.5 py-2 text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-all border-t border-black/5 dark:border-white/5 mt-1.5 pt-2 rounded-xl text-xs font-sans font-medium flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5 text-red-500" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>

                <button 
                  id="edit-panel-btn"
                  onClick={onToggleEditMode}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-sans text-xs font-medium transition-all cursor-pointer ${
                    isEditMode
                      ? 'bg-[#D2E3FC] text-[#174EA6]'
                      : 'bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED] dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                  title="Toggle Visual Editor Toolbar"
                >
                  Edit Panel: {isEditMode ? "On" : "Off"}
                </button>
              </div>
            )}

            {/* Search Icon */}
            <button
              id="search-btn"
              onClick={onOpenSearch}
              className="group relative p-2 text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-300 dark:hover:text-white transition-colors cursor-pointer rounded-full hover:bg-black/5 dark:hover:bg-white/5"
              aria-label="Search"
            >
              <Search className="relative h-5 w-5 transition-transform group-hover:scale-105" />
            </button>

            {/* Mobile Theme Toggle Button */}
            <button
              onClick={onToggleTheme}
              className="md:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium bg-[#E8F0FE] text-[#174EA6] dark:bg-white/10 dark:text-zinc-200 transition-colors cursor-pointer"
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-[#174EA6]" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            {/* Mobile Menu Toggle */}
            <button
              id="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-300 dark:hover:text-white md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE NAV OVERLAY DROPDOWN BOX */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            {/* Invisible tap-outside backdrop so tapping anywhere on page smoothly closes the dropdown */}
            <div
              className="fixed inset-0 top-16 z-40 md:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              style={{ willChange: 'transform, opacity' }}
              className="md:hidden absolute top-full left-3 right-3 mt-2 rounded-2xl border border-gray-400/70 dark:border-zinc-600 bg-[#050507] px-3.5 py-3.5 space-y-1.5 shadow-[0_24px_55px_rgba(0,0,0,0.75)] z-50"
            >
              {menuItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    onClick={() => {
                      if (item.path === '/') onSelectCategory(null);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                      active
                        ? 'bg-[#1967D2] text-white shadow-sm'
                        : 'text-zinc-200 hover:bg-white/10 hover:text-white active:scale-[0.99]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-zinc-400'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {isAdminAuthorized && (
                <div className="border-t border-zinc-800 pt-3 mt-2.5 space-y-1.5">
                  <div className="px-3 py-1 text-[10px] font-sans font-semibold text-zinc-500 uppercase tracking-wider">
                    Owner Controls
                  </div>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate && onNavigate('/admin-financerevealex/PiyushSharma-Dashboard');
                    }}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 text-zinc-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4 text-purple-400" />
                    <span>Admin Panel</span>
                  </button>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onToggleEditMode && onToggleEditMode();
                    }}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer ${
                      isEditMode
                        ? 'bg-[#1967D2] text-white'
                        : 'text-zinc-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Edit Panel: {isEditMode ? 'On' : 'Off'}</span>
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
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 text-red-400 hover:bg-red-500/15 transition-all cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 text-red-400" />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
