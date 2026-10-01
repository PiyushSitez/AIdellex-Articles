import React from 'react';
import { motion } from 'motion/react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'splash';
  className?: string;
}

export function Logo({ size = 'md', className = '' }: LogoProps) {
  const sizeClasses = {
    sm: 'h-8 w-8 text-[10px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-base',
    splash: 'h-24 w-24 sm:h-28 sm:w-28 text-3xl sm:text-4xl'
  };

  const coreInsets = {
    sm: 'inset-[1.5px]',
    md: 'inset-[2px]',
    lg: 'inset-[2.5px]',
    splash: 'inset-[4px]'
  };

  const microRingInsets = {
    sm: 'inset-[3px]',
    md: 'inset-[4px]',
    lg: 'inset-[5px]',
    splash: 'inset-[8px]'
  };

  return (
    <motion.div 
      className={`group relative flex items-center justify-center rounded-full shrink-0 select-none ${sizeClasses[size]} ${className}`}
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      aria-label="Aidellex Official Logo"
    >
      {/* 1. SOFT PULSING NEON GLOW */}
      <motion.div
        className="absolute inset-[-4px] rounded-full bg-gradient-to-tr from-purple-600/40 via-blue-500/30 to-cyan-400/40 opacity-45 blur-md pointer-events-none"
        animate={{
          opacity: [0.35, 0.65, 0.35],
        }}
        transition={{
          duration: 3.5,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      {/* 2. CONTINUOUSLY ROTATING CIRCULAR GRADIENT RING */}
      <div className="absolute inset-0 rounded-full overflow-hidden pointer-events-none">
        <motion.div
          style={{ 
            background: 'conic-gradient(from 0deg, #a855f7, #6366f1, #06b6d4, #2dd4bf, #a855f7)',
            width: '200%',
            height: '200%',
            position: 'absolute',
            top: '-50%',
            left: '-50%',
          }}
          animate={{ rotate: 360 }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      </div>

      {/* 3. SOLID BLACK INNER CORE (Creates crisp circular ring border) */}
      <div className={`absolute ${coreInsets[size]} rounded-full bg-black z-10 pointer-events-none`} />

      {/* 4. DELICATE INNER MICRO-RING (Cyber depth effect) */}
      <div className={`absolute ${microRingInsets[size]} rounded-full border border-cyan-400/25 z-10 pointer-events-none`} />

      {/* 5. OFFICIAL WHITE "AI" BRAND GLYPH (Centered with precision) */}
      <div className="relative z-20 text-white font-sans font-black tracking-wider leading-none select-none drop-shadow-[0_0_10px_rgba(255,255,255,0.4)]">
        AI
      </div>
      
      {/* 6. HOVER EFFECT: AMBIENT NEON FLARE */}
      <div className="absolute inset-[-6px] rounded-full bg-cyan-400/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
    </motion.div>
  );
}
