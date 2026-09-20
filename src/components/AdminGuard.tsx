import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, ShieldAlert, KeyRound, Clock } from 'lucide-react';
import { createAdminSession } from '../data';

interface AdminGuardProps {
  onAccessGranted: () => void;
}

// Security storage limits
const ATTEMPTS_LIMIT = 5;
const LOCKOUT_SHORT_MS = 5 * 60 * 1000; // 5 minutes
const CYCLES_LIMIT = 3;
const LOCKOUT_LONG_MS = 60 * 60 * 1000; // 1 hour

// Core Passcodes - Adding '937032' as request priority
const VALID_PINS = ['937032', '202605', '882026', '202626'];

export function AdminGuard({ onAccessGranted }: AdminGuardProps) {
  const [pinValues, setPinValues] = useState<string[]>(['', '', '', '', '', '']);
  const [status, setStatus] = useState<'idle' | 'invalid' | 'granted'>('idle');
  const [attempts, setAttempts] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [masterLockedUntil, setMasterLockedUntil] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<string>('');

  // Audio synths for high-end terminal experience
  const playBeep = (freq: number, dur: number, type: 'sine' | 'sawtooth' | 'triangle' = 'sine') => {
    if (typeof window === 'undefined') return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (e) {
      // Ignored if browser blocks audio
    }
  };

  const playSuccessSound = () => {
    playBeep(587.33, 0.15, 'sine'); // D5
    setTimeout(() => playBeep(880.00, 0.2, 'sine'), 100); // A5
    setTimeout(() => playBeep(1174.66, 0.3, 'sine'), 220); // D6
  };

  const playErrorSound = () => {
    playBeep(130, 0.35, 'sawtooth'); // low dry buzz
  };

  // Trigger mobile vibration
  const triggerVibrate = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([120, 80, 120]);
    }
  };

  // Synchronize dynamic persistent security indexes
  useEffect(() => {
    const savedAttempts = localStorage.getItem('aidellex_guard_attempts') || localStorage.getItem('textain_guard_attempts');
    const savedCycles = localStorage.getItem('aidellex_guard_cycles') || localStorage.getItem('textain_guard_cycles');
    const savedLocked = localStorage.getItem('aidellex_guard_locked_until') || localStorage.getItem('textain_guard_locked_until');
    const savedMaster = localStorage.getItem('aidellex_guard_master_locked_until') || localStorage.getItem('textain_guard_master_locked_until');

    if (savedAttempts) setAttempts(parseInt(savedAttempts, 10));
    if (savedCycles) setCycles(parseInt(savedCycles, 10));
    if (savedLocked) {
      const lockVal = parseInt(savedLocked, 10);
      if (lockVal > Date.now()) setLockedUntil(lockVal);
    }
    if (savedMaster) {
      const masterVal = parseInt(savedMaster, 10);
      if (masterVal > Date.now()) setMasterLockedUntil(masterVal);
    }
  }, []);

  // Live countdown monitor for temporary lockouts
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();

      // Check Master lock first
      if (masterLockedUntil && masterLockedUntil > now) {
        const diff = masterLockedUntil - now;
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setCountdown(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
        return;
      } else if (masterLockedUntil) {
        // Unlock master lock
        setMasterLockedUntil(null);
        setAttempts(0);
        setCycles(0);
        localStorage.removeItem('aidellex_guard_master_locked_until');
        localStorage.setItem('aidellex_guard_attempts', '0');
        localStorage.setItem('aidellex_guard_cycles', '0');
        localStorage.removeItem('textain_guard_master_locked_until');
        localStorage.setItem('textain_guard_attempts', '0');
        localStorage.setItem('textain_guard_cycles', '0');
      }

      // Check Temporary lock
      if (lockedUntil && lockedUntil > now) {
        const diff = lockedUntil - now;
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setCountdown(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
      } else if (lockedUntil) {
        // Unlock temporary lock
        setLockedUntil(null);
        setAttempts(0);
        localStorage.removeItem('aidellex_guard_locked_until');
        localStorage.setItem('aidellex_guard_attempts', '0');
        localStorage.removeItem('textain_guard_locked_until');
        localStorage.setItem('textain_guard_attempts', '0');
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [lockedUntil, masterLockedUntil]);

  // Focus managers for smooth terminal styling
  useEffect(() => {
    if (!lockedUntil && !masterLockedUntil && status !== 'granted') {
      const firstInput = document.getElementById('pin-input-0');
      if (firstInput) {
        firstInput.focus();
      }
    }
  }, [lockedUntil, masterLockedUntil, status]);

  // Handle direct keyboard input modifications on separate boxes
  const handleInputChange = (index: number, val: string) => {
    if (lockedUntil || masterLockedUntil || status === 'granted') return;
    setStatus('idle');

    const cleaned = val.replace(/[^0-9]/g, '');
    if (!cleaned) {
      const nextValues = [...pinValues];
      nextValues[index] = '';
      setPinValues(nextValues);
      return;
    }

    const nextValues = [...pinValues];
    // Keep only the last typed numeric character
    nextValues[index] = cleaned[cleaned.length - 1];
    setPinValues(nextValues);

    playBeep(523.25, 0.04, 'triangle'); // Key tone C5

    // Auto navigate focus into next container element
    if (index < 5) {
      const nextInput = document.getElementById(`pin-input-${index + 1}`) as HTMLInputElement | null;
      if (nextInput) {
        nextInput.focus();
        nextInput.select();
      }
    }
  };

  const handleInputKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (lockedUntil || masterLockedUntil || status === 'granted') return;

    if (e.key === 'Backspace') {
      setStatus('idle');
      if (pinValues[index] === '') {
        // If current value is already empty, focus backward and wipe existing
        if (index > 0) {
          playBeep(329.63, 0.05, 'sine'); // Back tone E4
          const nextValues = [...pinValues];
          nextValues[index - 1] = '';
          setPinValues(nextValues);
          
          const prevInput = document.getElementById(`pin-input-${index - 1}`) as HTMLInputElement | null;
          if (prevInput) {
            prevInput.focus();
            prevInput.select();
          }
        }
      } else {
        // Just clear active element
        playBeep(329.63, 0.05, 'sine');
        const nextValues = [...pinValues];
        nextValues[index] = '';
        setPinValues(nextValues);
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft') {
      if (index > 0) {
        const prevInput = document.getElementById(`pin-input-${index - 1}`) as HTMLInputElement | null;
        if (prevInput) {
          prevInput.focus();
          prevInput.select();
        }
      }
      e.preventDefault();
    } else if (e.key === 'ArrowRight') {
      if (index < 5) {
        const nextInput = document.getElementById(`pin-input-${index + 1}`) as HTMLInputElement | null;
        if (nextInput) {
          nextInput.focus();
          nextInput.select();
        }
      }
      e.preventDefault();
    }
  };

  const handleInputPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (lockedUntil || masterLockedUntil || status === 'granted') return;
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim().replace(/[^0-9]/g, '').slice(0, 6);
    if (pastedData) {
      const nextValues = [...pinValues];
      for (let i = 0; i < 6; i++) {
        nextValues[i] = pastedData[i] || '';
      }
      setPinValues(nextValues);
      
      const targetIndex = Math.min(pastedData.length, 5);
      const targetInput = document.getElementById(`pin-input-${targetIndex}`) as HTMLInputElement | null;
      if (targetInput) {
        targetInput.focus();
      }
    }
  };

  // Run passcode validation once entire array sets
  useEffect(() => {
    const joined = pinValues.join('');
    if (joined.length === 6) {
      const pinSuccess = VALID_PINS.includes(joined);

      if (pinSuccess) {
        setStatus('granted');
        playSuccessSound();
        triggerVibrate();

        // Security indexes dynamic resets
        setAttempts(0);
        setCycles(0);
        localStorage.setItem('aidellex_guard_attempts', '0');
        localStorage.setItem('aidellex_guard_cycles', '0');
        localStorage.setItem('textain_guard_attempts', '0');
        localStorage.setItem('textain_guard_cycles', '0');

        createAdminSession();

        setTimeout(() => {
          onAccessGranted();
        }, 1500);
      } else {
        setStatus('invalid');
        playErrorSound();
        triggerVibrate();
        
        // Wipe local values after short error delay
        setTimeout(() => {
          setPinValues(['', '', '', '', '', '']);
          const firstInput = document.getElementById('pin-input-0') as HTMLInputElement | null;
          if (firstInput) {
            firstInput.focus();
          }
        }, 400);

        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        localStorage.setItem('aidellex_guard_attempts', nextAttempts.toString());
        localStorage.setItem('textain_guard_attempts', nextAttempts.toString());

        if (nextAttempts >= ATTEMPTS_LIMIT) {
          const nextCycles = cycles + 1;
          setCycles(nextCycles);
          localStorage.setItem('aidellex_guard_cycles', nextCycles.toString());
          localStorage.setItem('textain_guard_cycles', nextCycles.toString());

          if (nextCycles >= CYCLES_LIMIT) {
            const unlockTime = Date.now() + LOCKOUT_LONG_MS;
            setMasterLockedUntil(unlockTime);
            localStorage.setItem('aidellex_guard_master_locked_until', unlockTime.toString());
            localStorage.setItem('textain_guard_master_locked_until', unlockTime.toString());
          } else {
            const unlockTime = Date.now() + LOCKOUT_SHORT_MS;
            setLockedUntil(unlockTime);
            localStorage.setItem('aidellex_guard_locked_until', unlockTime.toString());
            localStorage.setItem('textain_guard_locked_until', unlockTime.toString());
          }
        }
      }
    }
  }, [pinValues]);

  // Render Master intrusion level terminal ban
  if (masterLockedUntil) {
    return (
      <div className="fixed inset-0 bg-[#020000] z-[9999] flex flex-col items-center justify-center p-6 text-center select-none overflow-hidden font-mono">
        {/* Animated laser scan backdrop */}
        <div className="absolute inset-0 bg-[radial-gradient(#6e0000_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-25" />
        <div className="absolute left-0 right-0 h-[2.5px] bg-red-600/40 animate-bounce top-1/3 pointer-events-none shadow-[0_0_15px_rgba(220,38,38,0.7)]" />

        <div className="max-w-lg space-y-8 bg-black/95 border border-red-600/50 rounded-3xl p-10 shadow-[0_0_60px_rgba(220,38,38,0.25)] relative">
          <div className="relative mx-auto h-20 w-20 flex items-center justify-center rounded-2xl bg-red-950/50 border border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
            <ShieldAlert className="h-10 w-10 text-red-500 animate-pulse" />
          </div>

          <div className="space-y-3">
            <h1 className="text-red-500 text-2xl md:text-3xl font-black tracking-widest uppercase">
              SUSPICIOUS ACTIVITY DETECTED
            </h1>
            <p className="text-zinc-400 text-xs tracking-wide leading-relaxed">
              This system terminal has been permanently locked down due to multiple unauthorized security perimeter breaches. Gateway telemetry flagged immediately.
            </p>
          </div>

          <div className="p-6 bg-red-950/20 border border-red-500/20 rounded-2xl space-y-1">
            <div className="text-[10px] text-red-500 tracking-widest font-black uppercase">LOCKDOWN COOLDOWN TIMER</div>
            <div className="text-3xl font-bold font-mono text-white tracking-widest">{countdown || "59:59"}</div>
            <div className="text-[10px] text-zinc-500 uppercase">Gateway lock status configured.</div>
          </div>

          <div className="text-left font-mono text-[9px] text-red-600/50 border-t border-red-950/80 pt-4 space-y-0.5">
            <div>GATEWAY_IP: 192.168.1.108 [ROUTING TERMINATED]</div>
            <div>PERIMETER: PIYUSH_ शर्मा_SECURE [FLAGGED]</div>
            <div>STATUS: UNRESTRICTED COUNTER EXHAUSTED</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020000] text-zinc-100 flex items-center justify-center py-12 px-4 select-none font-mono relative overflow-hidden">
      {/* Immersive futuristic visual grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0c0000_1px,transparent_1px),linear-gradient(to_bottom,#0c0000_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-70 pointer-events-none" />
      
      {/* Deep Red Radial Glow Accents */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-900/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-red-700/20 shadow-[0_0_15px_rgba(220,38,38,0.2)]" />

      <AnimatePresence mode="wait">
        <motion.div
          layout
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          className={`mx-auto max-w-lg w-full bg-black/80 backdrop-blur-xl border ${
            status === 'invalid' 
              ? 'border-red-600 shadow-[0_0_40px_rgba(220,38,38,0.4)] animate-shake' 
              : status === 'granted'
              ? 'border-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.4)]'
              : 'border-red-950/80 shadow-[0_0_30px_rgba(220,38,38,0.08)]'
          } rounded-3xl p-8 md:p-10 relative overflow-hidden transition-all duration-300`}
        >
          {/* Neon crimson corner brackets */}
          <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-red-500/20 rounded-tl-xl" />
          <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-red-500/20 rounded-tr-xl" />
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-red-500/20 rounded-bl-xl" />
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-red-500/20 rounded-br-xl" />

          {/* Locked out temporary lock display */}
          {lockedUntil ? (
            <div className="space-y-6 text-center py-6">
              <div className="mx-auto h-16 w-16 bg-red-950/40 border border-red-500/40 rounded-2xl flex items-center justify-center animate-pulse">
                <Clock className="h-8 w-8 text-red-500" />
              </div>

              <div className="space-y-2">
                <h3 className="text-red-500 text-lg font-black uppercase tracking-widest">ACCESS TEMPORARILY LOCKED</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">Security threshold failed. Intrusions will lock the device hardware core.</p>
              </div>

              <div className="p-5 bg-red-950/25 border border-red-500/20 rounded-2xl shadow-inner">
                <div className="text-3xl font-bold font-mono text-white tracking-widest">{countdown || "05:00"}</div>
                <div className="text-[9px] text-zinc-500 uppercase mt-1 tracking-wider">COOL DOWN ACTIVE</div>
              </div>

              <p className="text-[10px] text-zinc-650 pt-2 border-t border-red-950/50">
                Attempt limits: Block {cycles}/{CYCLES_LIMIT}.
              </p>
            </div>
          ) : status === 'granted' ? (
            <div className="text-center py-8 space-y-6">
              <div className="mx-auto h-20 w-20 bg-emerald-950/40 border border-emerald-500 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.45)] animate-pulse">
                <Shield className="h-10 w-10 text-emerald-400 animate-pulse" />
              </div>

              <div className="space-y-2">
                <h2 className="text-emerald-400 text-2xl font-black tracking-widest uppercase">ACCESS GRANTED</h2>
                <p className="text-xs text-zinc-400">Loading authorized administrative control panels...</p>
              </div>

              <div className="h-1 w-32 bg-zinc-950 mx-auto rounded-full overflow-hidden border border-zinc-900">
                <motion.div 
                  initial={{ width: 0 }} 
                  animate={{ width: "100%" }} 
                  transition={{ duration: 1.2, ease: "easeInOut" }} 
                  className="h-full bg-emerald-500" 
                />
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Header Title with Restricted cyber look */}
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-950/20 border border-red-800/30 rounded-full text-[9px] text-red-500 tracking-wider uppercase mb-1">
                  <span className="h-1.5 w-1.5 bg-red-500 rounded-full animate-ping" />
                  <span>Secure Cryptonode Core</span>
                </div>
                
                <h2 className="text-red-500 text-2xl font-black tracking-widest uppercase">
                  RESTRICTED AREA
                </h2>
                
                <p className="text-zinc-500 text-xs tracking-wide">
                  Authorized access only.
                </p>
              </div>

              {/* Minimal horizontal boxes system with typing action */}
              <div className="space-y-6">
                <div className="flex justify-center gap-3 sm:gap-4">
                  {pinValues.map((char, idx) => (
                    <input
                      key={idx}
                      id={`pin-input-${idx}`}
                      type="password"
                      pattern="[0-9]*"
                      inputMode="numeric"
                      maxLength={1}
                      value={char}
                      disabled={!!lockedUntil || !!masterLockedUntil || status === 'granted'}
                      onChange={(e) => handleInputChange(idx, e.target.value)}
                      onKeyDown={(e) => handleInputKeyDown(idx, e)}
                      onPaste={idx === 0 ? handleInputPaste : undefined}
                      onFocus={(e) => e.target.select()}
                      className={`w-12 h-14 sm:w-14 sm:h-16 text-center text-3xl font-mono rounded-2xl bg-[#030000] border transition-all duration-300 ${
                        status === 'invalid'
                          ? 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.4)] text-red-500'
                          : status === 'granted'
                          ? 'border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.4)] text-emerald-400'
                          : 'border-red-950/80 hover:border-red-800/40 focus:border-red-600 focus:shadow-[0_0_15px_rgba(239,68,68,0.5)] text-red-500'
                      } outline-none cursor-text font-bold`}
                      autoComplete="off"
                    />
                  ))}
                </div>

                {/* Display Warnings / Errors */}
                <div className="h-6 flex items-center justify-center">
                  <AnimatePresence mode="wait">
                    {status === 'invalid' ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="text-center text-red-500 text-xs font-black tracking-widest uppercase bg-red-950/30 border border-red-500/30 py-1 px-4 rounded-lg animate-pulse"
                      >
                        INVALID PIN • ATTEMPT {attempts}/{ATTEMPTS_LIMIT}
                      </motion.div>
                    ) : (
                      <div className="text-[10px] text-zinc-650 tracking-wide uppercase font-mono">
                        Direct keyboard input active
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Cryptokey signature hint */}
              <div className="pt-6 text-center border-t border-red-950/30 text-[9px] text-zinc-700 leading-normal uppercase">
                SECURE ENDPOINT AUTHORIZATION SUBROUTINE ACTIVE
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
