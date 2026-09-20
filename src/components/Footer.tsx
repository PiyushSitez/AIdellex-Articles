import React from 'react';
import { Sparkles } from 'lucide-react';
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
    <footer className="border-t border-white/5 bg-black pt-16 pb-8 text-zinc-400 font-sans relative z-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          
          {/* Col 1: Logo and Pitch */}
          <div className="space-y-4 text-left">
            <Link href="/" className="flex items-center gap-1.5" onClick={() => onSelectCategory(null)}>
              <Logo size="sm" />
              <span className="font-display font-black tracking-tighter text-lg bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500">
                Aidellex
              </span>
            </Link>
            <EditableNode
              id="footer_tagline"
              defaultText="Sovereign media broadcasting high-frequency signals on machine intelligence, decentralization networks, next-generation liquidity loops, and commercial quantum systems."
              asComponent="p"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="text-xs text-zinc-500 leading-relaxed max-w-xs"
            />
            <div className="text-[10px] font-mono text-zinc-600">
              TRUST SCORE: <span className="text-emerald-400 font-bold">99.8%</span> | NET: SECURE
            </div>
          </div>

          {/* Col 2: Category Sectors */}
          <div className="space-y-4 text-left">
            <h4 className="font-display font-semibold text-xs text-white tracking-widest uppercase flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              <span>Sectors</span>
            </h4>
            <ul className="space-y-2 text-xs font-mono">
              <li>
                <Link href="/ai" className="hover:text-cyan-400 transition-colors" onClick={() => onSelectCategory('ai')}>
                  AI Intelligence
                </Link>
              </li>
              <li>
                <Link href="/earning" className="hover:text-cyan-400 transition-colors" onClick={() => onSelectCategory('earning')}>
                  Earning Loops
                </Link>
              </li>
              <li>
                <Link href="/tech" className="hover:text-cyan-400 transition-colors" onClick={() => onSelectCategory('tech')}>
                  Future Technologies
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Technical Resources */}
          <div className="space-y-4 text-left">
            <h4 className="font-display font-semibold text-xs text-white tracking-widest uppercase">
              Telemetry
            </h4>
            <ul className="space-y-2 text-xs font-mono">
              <li>
                <Link href="/trending" className="hover:text-cyan-400 transition-colors">
                  Trending Signals
                </Link>
              </li>
              <li>
                <Link href="/latest" className="hover:text-cyan-400 transition-colors">
                  Latest Briefings
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-cyan-400 transition-colors">
                  About Team
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-cyan-400 transition-colors">
                  Contact Gate
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Policy Guidelines */}
          <div className="space-y-4 text-left">
            <h4 className="font-display font-semibold text-xs text-white tracking-widest uppercase">
              Policies
            </h4>
            <ul className="space-y-2 text-xs font-mono">
              <li>
                <Link href="/privacy" className="hover:text-cyan-400 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-cyan-400 transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

        </div>

        {/* BOTTOM METADATA BAR */}
        <div className="border-t border-white/5 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-[10px] font-mono text-zinc-650 text-zinc-600">
            © 2026 Aidellex Media Network Core. All encryption rights enforced under SEC_V32 agreements.
          </p>
          
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[10px] font-mono text-zinc-600">CONNECTED TO CLOUD RUN INGRESS</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
