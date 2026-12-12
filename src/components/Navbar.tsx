import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, Menu, X, ShieldCheck, LogOut } from 'lucide-react';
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
  const cleanLogicalPath = logicalPath.replace(/\/+$/, '') || '/';
  const isActive = (path: string) => cleanLogicalPath === path;

  const prevPathRef = useRef(cleanLogicalPath);
  const hasSwitchedRoute = prevPathRef.current !== cleanLogicalPath;

  useEffect(() => {
    prevPathRef.current = cleanLogicalPath;
  }, [cleanLogicalPath]);

  const menuItems = [
    { label: 'Home', path: '/' },
    { label: 'Latest', path: '/latest' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-gray-200 dark:border-zinc-800/80 bg-white/95 dark:bg-[#000000]/95 backdrop-blur-sm transition-colors duration-300">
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
                defaultClass="font-display font-bold tracking-tight text-2xl text-[#1F1F1F] dark:text-white ml-1 transition-colors duration-300"
              />
            </Link>
          </div>

          {/* DESKTOP NAV + LIGHT/DARK OPTION NEXT TO CONTACT */}
          <nav className="hidden md:flex items-center gap-6">
            {menuItems.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => {
                    if (item.path === '/') onSelectCategory(null);
                  }}
                  className={`relative flex items-center py-1.5 font-sans text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#1967D2] dark:text-white'
                      : 'text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {/* Center-origin collapse (left & right inward) -> Center-out expand (center to left & right) */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] flex items-center justify-center"
                  >
                    <AnimatePresence initial={false}>
                      {active && (
                        <motion.span
                          key={`nav-line-${item.path}`}
                          initial={{ scaleX: 0, opacity: 0.6 }}
                          animate={{
                            scaleX: 1,
                            opacity: 1,
                            transition: {
                              duration: 0.26,
                              delay: hasSwitchedRoute ? 0.13 : 0,
                              ease: [0.22, 1, 0.36, 1],
                            },
                          }}
                          exit={{
                            scaleX: 0,
                            opacity: 0.4,
                            transition: {
                              duration: 0.18,
                              ease: [0.4, 0, 1, 1],
                            },
                          }}
                          className="block w-full h-[2px] rounded-full origin-center bg-[#1967D2] dark:bg-white will-change-transform"
                        />
                      )}
                    </AnimatePresence>
                  </span>
                </Link>
              );
            })}

            {/* Light / Dark Toggle right next to Contact (clean text only, no icon) */}
            <button
              id="theme-toggle-btn"
              onClick={onToggleTheme}
              className="flex items-center justify-center px-3.5 py-1.5 rounded-full font-sans text-xs font-medium bg-[#E8F0FE] text-[#174EA6] hover:bg-[#D2E3FC] dark:bg-white/[0.08] dark:text-zinc-200 dark:hover:bg-white/15 transition-colors duration-300 cursor-pointer whitespace-nowrap shrink-0"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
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

            {/* Mobile Theme Toggle Button (clean text only, no icon) */}
            <button
              onClick={onToggleTheme}
              className="md:hidden flex items-center justify-center px-3 py-1.5 rounded-full text-xs font-medium bg-[#E8F0FE] text-[#174EA6] dark:bg-white/10 dark:text-zinc-200 transition-colors cursor-pointer"
              aria-label="Toggle Theme"
            >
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
              className="md:hidden absolute top-full left-3 right-3 mt-2 rounded-2xl border border-gray-400/70 dark:border-zinc-700 bg-[#000000] px-3.5 py-3.5 space-y-1.5 shadow-[0_24px_55px_rgba(0,0,0,0.85)] z-50"
            >
              {menuItems.map((item) => {
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    onClick={() => {
                      if (item.path === '/') onSelectCategory(null);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                      active
                        ? 'bg-white/10 text-white'
                        : 'text-zinc-300 hover:bg-white/10 hover:text-white active:scale-[0.99]'
                    }`}
                  >
                    <span className="relative inline-block pb-1">
                      {item.label}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-0 right-0 bottom-0 h-[2px] flex items-center justify-center"
                      >
                        <AnimatePresence initial={false}>
                          {active && (
                            <motion.span
                              key={`mobile-nav-line-${item.path}`}
                              initial={{ scaleX: 0, opacity: 0.6 }}
                              animate={{
                                scaleX: 1,
                                opacity: 1,
                                transition: {
                                  duration: 0.26,
                                  delay: hasSwitchedRoute ? 0.13 : 0,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }}
                              exit={{
                                scaleX: 0,
                                opacity: 0.4,
                                transition: {
                                  duration: 0.18,
                                  ease: [0.4, 0, 1, 1],
                                },
                              }}
                              className="block w-full h-[2px] rounded-full origin-center bg-white will-change-transform"
                            />
                          )}
                        </AnimatePresence>
                      </span>
                    </span>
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
