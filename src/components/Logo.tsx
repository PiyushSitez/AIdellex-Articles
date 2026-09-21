import React from 'react';
import { motion } from 'motion/react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'splash';
  className?: string;
}

export function Logo({ size = 'md', className = '' }: LogoProps) {
  const sizeClasses = {
    sm: 'h-8 w-8 text-[10px]',
    md: 'h-9 w-9 text-base',
    lg: 'h-12 w-12 text-xl',
    splash: 'h-24 w-24 sm:h-28 sm:w-28 text-4xl sm:text-5xl'
  };

  const roundedClass = size === 'splash' ? 'rounded-2xl' : 'rounded-lg';
  const coreInset = size === 'splash' ? 'inset-[2.5px]' : 'inset-[1px]';

  return (
    <motion.div 
      className={`group relative flex items-center justify-center ${sizeClasses[size]} ${className}`}
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      {/* 1. SOFT PULSING NEON GLOW (Soft pulsing every few seconds) */}
      <motion.div
        className={`absolute inset-[-4px] ${roundedClass} bg-gradient-to-tr from-purple-600/40 via-blue-500/30 to-cyan-400/40 opacity-40 blur-md pointer-events-none`}
        animate={{
          opacity: [0.35, 0.6, 0.35],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      {/* 2. CONTINUOUSLY ROTATING GRADIENT RING (Smooth 360 loop) */}
      <div className={`absolute inset-0 ${roundedClass} overflow-hidden pointer-events-none`}>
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

      {/* 3. STABLE BLACK CENTER core (Keeps AX text stable and masks rotating energy) */}
      <div className={`absolute ${coreInset} ${roundedClass} bg-black z-10`} />

      {/* 4. STATIC WHITE AX TEXT (Stable, No rotation) */}
      <div className="relative z-20 text-white font-mono font-black tracking-tighter leading-none select-none">
        AX
      </div>
      
      {/* 5. HOVER EFFECT: STRONG GLOW (Ring glow becomes stronger) */}
      <div className={`absolute inset-[-6px] ${roundedClass} bg-cyan-400/10 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none`} />
    </motion.div>
  );
}
