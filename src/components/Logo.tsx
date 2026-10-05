import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { getCachedLogoUrl, fetchCustomLogoUrl } from '../lib/supabaseLogo';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'splash';
  className?: string;
  hasRing?: boolean;
}

export function Logo({ size = 'md', className = '', hasRing = false }: LogoProps) {
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(getCachedLogoUrl());

  useEffect(() => {
    // 1. Fetch Supabase logo if configured
    fetchCustomLogoUrl().then((url) => {
      if (url) setCustomLogoUrl(url);
    });

    // 2. Listen to real-time local updates
    const handleUpdate = (e: any) => {
      if (e.detail) {
        setCustomLogoUrl(e.detail);
      }
    };
    window.addEventListener('aidellex_logo_updated', handleUpdate);
    return () => window.removeEventListener('aidellex_logo_updated', handleUpdate);
  }, []);

  const sizeClasses = {
    sm: 'h-8 w-8 text-[10px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-base',
    splash: 'h-24 w-24 sm:h-28 sm:w-28 text-3xl sm:text-4xl'
  };

  const ringPadding = {
    sm: 'sm:p-[1.5px]',
    md: 'sm:p-[2px]',
    lg: 'sm:p-[2.5px]',
    splash: 'sm:p-[3px]'
  };

  return (
    <motion.div 
      className={`group relative flex items-center justify-center shrink-0 select-none ${sizeClasses[size]} ${className}`}
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      aria-label="Aidellex Official Logo"
    >
      {/* 
        PURPLE-BLUE GRADIENT RING:
        - Only enabled when hasRing={true} (strictly in Navbar)
        - On mobile (max-sm), displays clean original circular logo as requested 
      */}
      {hasRing && (
        <>
          {/* Subtle Ambient Glow behind the ring (Desktop Navbar only) */}
          <div className="hidden sm:block absolute -inset-[2px] rounded-full bg-gradient-to-tr from-purple-600 via-indigo-500 to-blue-500 opacity-60 blur-[3px] pointer-events-none" />

          {/* Purple-Blue Gradient Ring Border */}
          <div className={`absolute inset-0 rounded-full sm:bg-gradient-to-tr sm:from-purple-600 sm:via-indigo-500 sm:to-blue-500 max-sm:bg-transparent ${ringPadding[size]} pointer-events-none transition-all duration-300 shadow-[0_0_10px_rgba(168,85,247,0.35)] max-sm:shadow-none`}>
            {/* Dark spacer to give sharp ring line */}
            <div className="hidden sm:block w-full h-full rounded-full bg-[#050505]" />
          </div>
        </>
      )}

      {/* 
        CIRCULAR LOGO CORE CONTAINER:
        - Perfect circle (rounded-full)
        - Crisp black background
        - Perfectly fitted content
      */}
      <div className={`relative z-10 w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-black ${hasRing ? 'p-[1.5px] sm:p-[2.5px]' : 'border border-white/10'}`}>
        {customLogoUrl ? (
          /* Custom Supabase or uploaded image */
          <img 
            src={customLogoUrl} 
            alt="Aidellex Logo" 
            className="w-full h-full object-cover rounded-full select-none pointer-events-none"
            loading="eager"
            onError={() => setCustomLogoUrl(null)}
          />
        ) : (
          /* Official Circular Cyber SVG Logo (Crisp, perfectly fitted vector) */
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 512 512" 
            className="w-full h-full rounded-full select-none"
          >
            <defs>
              <linearGradient id={`innerGrad-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#a855f7" />
                <stop offset="40%" stopColor="#6366f1" />
                <stop offset="80%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#2dd4bf" />
              </linearGradient>
            </defs>

            {/* Solid circular black background */}
            <circle cx="256" cy="256" r="256" fill="#000000" />

            {/* Inner neon border */}
            <circle 
              cx="256" 
              cy="256" 
              r="228" 
              fill="none" 
              stroke={`url(#innerGrad-${size})`} 
              strokeWidth="28" 
            />

            {/* Inner micro-depth accent */}
            <circle 
              cx="256" 
              cy="256" 
              r="198" 
              fill="none" 
              stroke="#06b6d4" 
              strokeWidth="4" 
              opacity="0.5" 
            />

            {/* Centered White "AI" Brand Typography */}
            <text 
              x="256" 
              y="272" 
              fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Montserrat, Inter, sans-serif" 
              fontWeight="900" 
              fontSize="188" 
              fill="#ffffff" 
              textAnchor="middle" 
              dominantBaseline="central" 
              letterSpacing="3"
            >
              AI
            </text>
          </svg>
        )}
      </div>
    </motion.div>
  );
}
export default Logo;
