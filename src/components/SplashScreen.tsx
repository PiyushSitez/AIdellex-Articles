import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Logo } from './Logo';

export function SplashScreen() {
  const fullText = "AIdellex";
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    // Gentle pause while the logo smoothly scales in before typing starts
    const startDelay = setTimeout(() => {
      let currentIndex = 0;
      const interval = setInterval(() => {
        currentIndex++;
        setDisplayedText(fullText.slice(0, currentIndex));
        if (currentIndex >= fullText.length) {
          clearInterval(interval);
        }
      }, 65);

      return () => clearInterval(interval);
    }, 180);

    return () => clearTimeout(startDelay);
  }, []);

  return (
    <motion.div
      id="aidellex-splash-screen"
      key="aidellex-splash-screen"
      initial={{ opacity: 1 }}
      exit={{ 
        opacity: 0,
        scale: 1.02,
        filter: "blur(4px)",
        transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } 
      }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black select-none pointer-events-none overflow-hidden px-4"
      role="status"
      aria-label="Loading Aidellex"
    >
      {/* Subtle ambient space glow for depth */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-25">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] sm:w-[440px] h-[280px] sm:h-[440px] bg-gradient-to-tr from-purple-600/30 via-indigo-600/20 to-cyan-500/30 rounded-full blur-[100px]" />
      </div>

      {/* Perfectly Centered Responsive Content */}
      <div id="aidellex-splash-content" className="relative z-10 flex flex-col items-center justify-center text-center pointer-events-auto">
        {/* Smooth Logo Entrance */}
        <motion.div
          id="aidellex-splash-logo-container"
          initial={{ scale: 0.85, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-center"
        >
          <Logo size="splash" />
        </motion.div>

        {/* Clean Typing Effect Brand Name (No side line/cursor) */}
        <motion.div
          id="aidellex-splash-brand-container"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="mt-5 sm:mt-6 flex items-center justify-center min-h-[44px] sm:min-h-[52px]"
        >
          <span 
            id="aidellex-splash-brand-text" 
            className="font-display font-black tracking-tight text-3xl sm:text-4xl md:text-5xl text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-200 to-purple-400 drop-shadow-[0_0_25px_rgba(6,182,212,0.3)] select-none"
          >
            {displayedText}
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}
