import React from 'react';
import { Link } from './Link';
import { Logo } from './Logo';
import { EditableNode } from './EditableNode';
import { WebsiteCustomizations } from './VisualEditor';

interface FooterProps {
  onSelectCategory: (category: string | null) => void;
  isEditMode?: boolean;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
  customizations?: WebsiteCustomizations;
}

export function Footer({ 
  onSelectCategory,
  isEditMode = false,
  activeElementId = null,
  onSelectElement,
  customizations
}: FooterProps) {
  return (
    <footer className="border-t border-black/5 dark:border-white/5 bg-[#F8F9FA] dark:bg-[#050507] pt-14 pb-10 text-[#5F6368] dark:text-zinc-400 font-sans relative z-10 transition-colors duration-500">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          
          {/* Col 1: Logo and Pitch */}
          <div className="space-y-3.5 text-left">
            <Link href="/" className="flex items-center gap-2" onClick={() => onSelectCategory(null)}>
              <Logo size="sm" />
              <span className="font-display font-bold tracking-tight text-lg text-[#1F1F1F] dark:text-white">
                Aidellex
              </span>
            </Link>
            <EditableNode
              id="footer_tagline"
              defaultText="Your trusted source for smartphones, next-generation gadgets, hardware launches, and modern tech reviews."
              asComponent="p"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="text-sm text-[#5F6368] dark:text-zinc-400 leading-relaxed max-w-xs"
            />
          </div>

          {/* Col 2: Tech Brands */}
          <div className="space-y-3 text-left">
            <h4 className="font-display font-bold text-sm text-[#1F1F1F] dark:text-white">
              Tech Articles
            </h4>
            <ul className="space-y-2 text-sm font-sans">
              <li>
                <Link href="/category/Mobile_Tech/APPLE_Company" className="hover:text-[#1967D2] dark:hover:text-white transition-colors">
                  Apple
                </Link>
              </li>
              <li>
                <Link href="/category/Mobile_Tech/SAMSUNG_Company" className="hover:text-[#1967D2] dark:hover:text-white transition-colors">
                  Samsung
                </Link>
              </li>
              <li>
                <Link href="/category/Mobile_Tech/XIAOMI_Company" className="hover:text-[#1967D2] dark:hover:text-white transition-colors">
                  Xiaomi
                </Link>
              </li>
              <li>
                <Link href="/category/Mobile_Tech/GOOGLE-PIXEL_Company" className="hover:text-[#1967D2] dark:hover:text-white transition-colors">
                  Google Pixel
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Navigation */}
          <div className="space-y-3 text-left">
            <h4 className="font-display font-bold text-sm text-[#1F1F1F] dark:text-white">
              Navigation
            </h4>
            <ul className="space-y-2 text-sm font-sans">
              <li>
                <Link href="/trending" className="hover:text-[#1967D2] dark:hover:text-white transition-colors">
                  Trending Briefings
                </Link>
              </li>
              <li>
                <Link href="/latest" className="hover:text-[#1967D2] dark:hover:text-white transition-colors">
                  Latest Updates
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#1967D2] dark:hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#1967D2] dark:hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Legal */}
          <div className="space-y-3 text-left">
            <h4 className="font-display font-bold text-sm text-[#1F1F1F] dark:text-white">
              Policies
            </h4>
            <ul className="space-y-2 text-sm font-sans">
              <li>
                <Link href="/privacy" className="hover:text-[#1967D2] dark:hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#1967D2] dark:hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

        </div>

        {/* BOTTOM BAR */}
        <div className="border-t border-black/5 dark:border-white/5 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs font-sans text-[#5F6368] dark:text-zinc-500">
            © 2026 Aidellex. All rights reserved.
          </p>
          <p className="text-xs font-sans text-[#5F6368] dark:text-zinc-500">
            Managed by Revealex Team
          </p>
        </div>
      </div>
    </footer>
  );
}
