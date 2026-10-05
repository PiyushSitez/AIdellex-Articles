import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { getCachedLogoUrl, fetchCustomLogoUrl } from '../lib/supabaseLogo';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'splash';
  className?: string;
  hasRing?: boolean;
}

export function Logo({ size = 'md', className = '', hasRing = false }: LogoProps) {
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(getCachedLogoUrl() || '/logo.png');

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

  // Enlarged sizes for high visibility and prominence
  const sizeClasses = {
    sm: 'h-8 w-8 text-[10px]',
    md: 'h-10 w-10 sm:h-11 sm:w-11 text-xs', // Enhanced navbar presence
    lg: 'h-14 w-14 text-base',
    splash: 'h-24 w-24 sm:h-32 sm:w-32 text-3xl sm:text-4xl'
  };

  const ringPadding = {
    sm: 'sm:p-[1.5px]',
    md: 'sm:p-[2.5px]',
    lg: 'sm:p-[3px]',
    splash: 'sm:p-[4px]'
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
          <div className="hidden sm:block absolute -inset-[2.5px] rounded-full bg-gradient-to-tr from-purple-600 via-indigo-500 to-blue-500 opacity-65 blur-[4px] pointer-events-none" />

          {/* Purple-Blue Gradient Ring Border */}
          <div className={`absolute inset-0 rounded-full sm:bg-gradient-to-tr sm:from-purple-600 sm:via-indigo-500 sm:to-blue-500 max-sm:bg-transparent ${ringPadding[size]} pointer-events-none transition-all duration-300 shadow-[0_0_12px_rgba(168,85,247,0.4)] max-sm:shadow-none`}>
            {/* Dark spacer to give sharp ring line */}
            <div className="hidden sm:block w-full h-full rounded-full bg-[#050505]" />
          </div>
        </>
      )}

      {/* 
        CIRCULAR LOGO CORE CONTAINER:
        - Perfect circle (rounded-full)
        - Crisp black background
        - Zoomed & fitted content (removes extra empty black margins)
      */}
      <div className={`relative z-10 w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-black ${hasRing ? 'p-[1.5px] sm:p-[2px]' : 'border border-white/10'}`}>
        <img 
          src={customLogoUrl || '/logo.png'} 
          alt="Aidellex Logo" 
          className="w-full h-full object-cover rounded-full select-none pointer-events-none scale-[1.15] transition-transform duration-300"
          loading="eager"
          onError={() => setCustomLogoUrl('/logo.png')}
        />
      </div>
    </motion.div>
  );
}
export default Logo;
