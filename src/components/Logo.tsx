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
    fetchCustomLogoUrl().then((url) => {
      if (url) setCustomLogoUrl(url);
    });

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
    md: 'h-10 w-10 sm:h-11 sm:w-11 text-xs',
    lg: 'h-14 w-14 text-base',
    splash: 'h-24 w-24 sm:h-32 sm:w-32 text-3xl sm:text-4xl'
  };

  const ringPadding = {
    sm: 'sm:p-[1.5px]',
    md: 'sm:p-[2px]',
    lg: 'sm:p-[2.5px]',
    splash: 'sm:p-[3.5px]'
  };

  return (
    <motion.div 
      className={`group relative flex items-center justify-center shrink-0 select-none ${sizeClasses[size]} ${className}`}
      whileHover={{ scale: 1.03 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      aria-label="Aidellex Official Logo"
    >
      {/* 
        CRISP PURPLE-BLUE GRADIENT RING (NO GLOW EFFECT):
        - Strictly enabled only in Navbar when hasRing={true}
        - Clean original circular logo on mobile
      */}
      {hasRing && (
        <div className={`absolute inset-0 rounded-full sm:bg-gradient-to-tr sm:from-purple-600 sm:via-indigo-500 sm:to-blue-500 max-sm:bg-transparent ${ringPadding[size]} pointer-events-none transition-all duration-200`}>
          <div className="hidden sm:block w-full h-full rounded-full bg-[#050507]" />
        </div>
      )}

      {/* CIRCULAR LOGO CORE CONTAINER */}
      <div className={`relative z-10 w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-black ${hasRing ? 'p-[1.5px] sm:p-[2px]' : ''}`}>
        <img 
          src={customLogoUrl || '/logo.png'} 
          alt="Aidellex Logo" 
          width={size === 'splash' ? 128 : size === 'lg' ? 56 : size === 'md' ? 44 : 32}
          height={size === 'splash' ? 128 : size === 'lg' ? 56 : size === 'md' ? 44 : 32}
          decoding="async"
          className="w-full h-full object-cover rounded-full select-none pointer-events-none scale-[1.15] transition-transform duration-200"
          loading="eager"
          onError={() => setCustomLogoUrl('/logo.png')}
        />
      </div>
    </motion.div>
  );
}
export default Logo;
