import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, CheckCircle2, Clock, Delete, KeyRound, Loader2, Mail, ShieldAlert } from 'lucide-react';
import {
  AUTHORIZED_ADMIN_EMAIL,
  isAuthorizedAdminUser,
  setVerifiedAdminSession,
  supabase,
  waitForAdminAuthReady,
} from '../lib/supabase';
import { Logo } from './Logo';

interface AdminGuardProps {
  onAccessGranted: () => void;
}

// Security storage limits
const ATTEMPTS_LIMIT = 5;
const LOCKOUT_SHORT_MS = 5 * 60 * 1000; // 5 minutes
const LOCKOUT_LONG_MS = 60 * 60 * 1000; // 1 hour
const CYCLES_LIMIT = 3;

// SHA-256 digests for the existing 6-digit PIN UI gate (never authorizes Storage without Supabase Auth)
const PIN_DIGESTS = [
  'c63a57a88ccd6b668803e9c853996e74d71276cc15f36dc1ed00d9a04d475da0',
  'dc091e2936acae646078be694deac4d22a533e19cdd67be2efa6d812fcc41184',
  '4cc3e12daae8b68d83dfe17c16c3c533c5d56fd9974b123cf589f019eeceffd3',
  '0db607b275f1bd36f77a3a974082e850765df9014671bbc0801f7bcb83e09a40',
];

async function verifyPinDigest(pin: string): Promise<boolean> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return false;
  }
  const encoded = new TextEncoder().encode(pin);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
  const hex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return PIN_DIGESTS.includes(hex);
}

// Smooth 60fps Motion Graphics Background Canvas
const AdminMotionBackdrop = React.memo(function AdminMotionBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    if (!ctx) return;

    let animId: number;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isDark = document.documentElement.classList.contains('dark');

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains('dark');
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const handleResize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    // Floating geometric light particles
    const nodes = Array.from({ length: 24 }, (_, i) => ({
      x: (i * 0.6180339887) % 1,
      y: ((i * 0.3819660113) + 0.13) % 1,
      vx: ((i % 2 === 0 ? 1 : -1) * (0.00008 + (i % 5) * 0.000025)),
      vy: ((i % 3 === 0 ? 1 : -1) * (0.00006 + (i % 4) * 0.00002)),
      r: 1.4 + (i % 3) * 0.8,
    }));

    const cols = 42;
    const rows = 14;
    const gridX = new Float32Array((rows + 1) * (cols + 1));
    const gridY = new Float32Array((rows + 1) * (cols + 1));
    const sinA = new Float32Array(cols + 1);
    const cosB = new Float32Array(cols + 1);
    const sinC = new Float32Array(cols + 1);

    let lastTime = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      elapsed += dt;

      // Clean theme background
      ctx.fillStyle = isDark ? '#050507' : '#F8FAFC';
      ctx.fillRect(0, 0, width, height);

      // Soft ambient motion orbs
      const orb1X = width * (0.28 + Math.sin(elapsed * 0.25) * 0.14);
      const orb1Y = height * (0.3 + Math.cos(elapsed * 0.2) * 0.12);
      const grad1 = ctx.createRadialGradient(orb1X, orb1Y, 0, orb1X, orb1Y, Math.max(width, height) * 0.45);
      grad1.addColorStop(0, isDark ? 'rgba(25, 103, 210, 0.18)' : 'rgba(25, 103, 210, 0.10)');
      grad1.addColorStop(1, 'rgba(25, 103, 210, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      const orb2X = width * (0.74 + Math.cos(elapsed * 0.22) * 0.12);
      const orb2Y = height * (0.7 + Math.sin(elapsed * 0.26) * 0.12);
      const grad2 = ctx.createRadialGradient(orb2X, orb2Y, 0, orb2X, orb2Y, Math.max(width, height) * 0.42);
      grad2.addColorStop(0, isDark ? 'rgba(99, 102, 241, 0.15)' : 'rgba(99, 102, 241, 0.09)');
      grad2.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);

      // Flowing silk wave ribbon across screen
      const t = elapsed * 0.55;
      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        sinA[i] = Math.sin(u * 4.5 + t);
        cosB[i] = Math.cos(u * 3.1 - t * 0.75);
        sinC[i] = Math.sin(u * 6.2 + t * 1.15);
      }

      const startX = -width * 0.1;
      const spanX = width * 1.2;
      const centerY = height * 0.52;
      const ampY = Math.min(height * 0.18, 120);
      const ribbonSpread = Math.min(height * 0.28, 190);

      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        const vOff = (v - 0.5) * ribbonSpread;
        const rowShift = j * (cols + 1);
        for (let i = 0; i <= cols; i++) {
          const u = i / cols;
          const wave =
            sinA[i] * ampY * (0.55 + v * 0.45) +
            cosB[i] * (ampY * 0.42) +
            sinC[i] * (ampY * 0.18 * (v - 0.5));
          gridX[rowShift + i] = startX + u * spanX;
          gridY[rowShift + i] = centerY + vOff + wave;
        }
      }

      ctx.lineWidth = 1;
      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        const alpha = (1 - Math.abs(v - 0.5) * 1.65) * (isDark ? 0.24 : 0.16);
        if (alpha <= 0.01) continue;
        ctx.strokeStyle = isDark
          ? `rgba(138, 180, 248, ${alpha.toFixed(3)})`
          : `rgba(25, 103, 210, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        const rowShift = j * (cols + 1);
        ctx.moveTo(gridX[rowShift], gridY[rowShift]);
        for (let i = 1; i <= cols; i++) {
          ctx.lineTo(gridX[rowShift + i], gridY[rowShift + i]);
        }
        ctx.stroke();
      }

      // Subtle floating light nodes
      ctx.fillStyle = isDark ? 'rgba(147, 197, 253, 0.35)' : 'rgba(25, 103, 210, 0.25)';
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x = (n.x + n.vx * (dt * 60) + 1) % 1;
        n.y = (n.y + n.vy * (dt * 60) + 1) % 1;
        ctx.beginPath();
        ctx.arc(n.x * width, n.y * height, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      themeObserver.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none" />;
});

export function AdminGuard({ onAccessGranted }: AdminGuardProps) {
  const [pinValues, setPinValues] = useState<string[]>(['', '', '', '', '', '']);
  const [status, setStatus] = useState<'idle' | 'invalid' | 'granted'>('idle');
  const [authStage, setAuthStage] = useState<'pin' | 'supabase'>('pin');
  const [authMethod, setAuthMethod] = useState<'password' | 'otp'>('password');
  const [adminEmail, setAdminEmail] = useState<string>(AUTHORIZED_ADMIN_EMAIL);
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [otpCode, setOtpCode] = useState<string>('');
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [masterLockedUntil, setMasterLockedUntil] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<string>('');

  // Subtle tactile audio feedback
  const playBeep = (freq: number, dur: number, type: 'sine' | 'sawtooth' | 'triangle' = 'sine') => {
    if (typeof window === 'undefined') return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.008, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {
      // Ignored if browser blocks audio
    }
  };

  const playSuccessSound = () => {
    playBeep(587.33, 0.14, 'sine');
    setTimeout(() => playBeep(880.0, 0.18, 'sine'), 90);
    setTimeout(() => playBeep(1174.66, 0.26, 'sine'), 200);
  };

  const playErrorSound = () => {
    playBeep(160, 0.25, 'triangle');
  };

  const triggerVibrate = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([60, 40, 60]);
    }
  };

  // Synchronize persistent security counters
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

  // Countdown timer for lockouts
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();

      if (masterLockedUntil && masterLockedUntil > now) {
        const diff = masterLockedUntil - now;
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setCountdown(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
        return;
      } else if (masterLockedUntil) {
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

      if (lockedUntil && lockedUntil > now) {
        const diff = lockedUntil - now;
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setCountdown(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
      } else if (lockedUntil) {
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

  // Auto focus first box on desktop only (avoid popping up system keyboard over mobile PIN pad)
  useEffect(() => {
    if (!lockedUntil && !masterLockedUntil && status !== 'granted' && window.innerWidth >= 768) {
      const firstInput = document.getElementById('pin-input-0');
      if (firstInput) firstInput.focus();
    }
  }, [lockedUntil, masterLockedUntil, status]);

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
    nextValues[index] = cleaned[cleaned.length - 1];
    setPinValues(nextValues);
    playBeep(523.25, 0.035, 'sine');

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
        if (index > 0) {
          playBeep(329.63, 0.04, 'sine');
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
        playBeep(329.63, 0.04, 'sine');
        const nextValues = [...pinValues];
        nextValues[index] = '';
        setPinValues(nextValues);
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      const prevInput = document.getElementById(`pin-input-${index - 1}`) as HTMLInputElement | null;
      if (prevInput) {
        prevInput.focus();
        prevInput.select();
      }
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < 5) {
      const nextInput = document.getElementById(`pin-input-${index + 1}`) as HTMLInputElement | null;
      if (nextInput) {
        nextInput.focus();
        nextInput.select();
      }
      e.preventDefault();
    }
  };

  const handleInputPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (lockedUntil || masterLockedUntil || status === 'granted') return;
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim().replace(/[^0-9]/g, '').slice(0, 6);
    if (pastedData) {
      const nextValues = ['', '', '', '', '', ''];
      for (let i = 0; i < pastedData.length; i++) {
        nextValues[i] = pastedData[i];
      }
      setPinValues(nextValues);
      const targetIndex = Math.min(pastedData.length, 5);
      const targetInput = document.getElementById(`pin-input-${targetIndex}`) as HTMLInputElement | null;
      if (targetInput && window.innerWidth >= 768) targetInput.focus();
    }
  };

  // On-screen PIN pad handlers for smooth mobile input
  const handlePadDigit = (digit: string) => {
    if (lockedUntil || masterLockedUntil || status === 'granted') return;
    setStatus('idle');
    const emptyIdx = pinValues.findIndex((v) => v === '');
    if (emptyIdx === -1) return;
    const nextValues = [...pinValues];
    nextValues[emptyIdx] = digit;
    setPinValues(nextValues);
    playBeep(523.25, 0.035, 'sine');
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(15);
    }
  };

  const handlePadBackspace = () => {
    if (lockedUntil || masterLockedUntil || status === 'granted') return;
    setStatus('idle');
    let lastFilled = -1;
    for (let i = 5; i >= 0; i--) {
      if (pinValues[i] !== '') {
        lastFilled = i;
        break;
      }
    }
    if (lastFilled === -1) return;
    const nextValues = [...pinValues];
    nextValues[lastFilled] = '';
    setPinValues(nextValues);
    playBeep(329.63, 0.04, 'sine');
  };

  const handlePadClear = () => {
    if (lockedUntil || masterLockedUntil || status === 'granted') return;
    setStatus('idle');
    setPinValues(['', '', '', '', '', '']);
    playBeep(329.63, 0.04, 'sine');
  };

  // Validate 6-digit PIN automatically when filled, then ensure real Supabase Auth admin session
  useEffect(() => {
    const joined = pinValues.join('');
    if (joined.length !== 6 || authStage !== 'pin') return;

    let cancelled = false;
    (async () => {
      const pinSuccess = await verifyPinDigest(joined);
      if (cancelled) return;

      if (pinSuccess) {
        setAttempts(0);
        setCycles(0);
        localStorage.setItem('aidellex_guard_attempts', '0');
        localStorage.setItem('aidellex_guard_cycles', '0');
        localStorage.setItem('textain_guard_attempts', '0');
        localStorage.setItem('textain_guard_cycles', '0');

        const existingAuth = await waitForAdminAuthReady();
        if (cancelled) return;

        if (existingAuth.authenticated) {
          setStatus('granted');
          playSuccessSound();
          triggerVibrate();
          setTimeout(() => {
            onAccessGranted();
          }, 950);
        } else {
          playBeep(660, 0.1, 'sine');
          setAuthError(null);
          setAuthStage('supabase');
        }
      } else {
        setStatus('invalid');
        playErrorSound();
        triggerVibrate();

        setTimeout(() => {
          setPinValues(['', '', '', '', '', '']);
          if (window.innerWidth >= 768) {
            const firstInput = document.getElementById('pin-input-0') as HTMLInputElement | null;
            if (firstInput) firstInput.focus();
          }
        }, 420);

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
    })();

    return () => {
      cancelled = true;
    };
  }, [pinValues, authStage]);

  const completeSupabaseAdminGrant = (session: any, user: any) => {
    if (!session?.access_token || !isAuthorizedAdminUser(user)) {
      void supabase.auth.signOut();
      setAuthError('Access denied: this account does not have authorized admin privileges.');
      playErrorSound();
      return;
    }

    const ok = setVerifiedAdminSession(session, user);
    if (!ok) {
      void supabase.auth.signOut();
      setAuthError('Could not establish a verified admin session.');
      playErrorSound();
      return;
    }

    setAuthError(null);
    setStatus('granted');
    playSuccessSound();
    triggerVibrate();
    setTimeout(() => {
      onAccessGranted();
    }, 950);
  };

  const handleSupabasePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    const cleanEmail = adminEmail.trim().toLowerCase();
    if (!cleanEmail || !adminPassword) {
      setAuthError('Enter your Supabase admin email and password.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: adminPassword,
      });
      if (error) {
        setAuthError(error.message || 'Invalid Supabase admin credentials.');
        playErrorSound();
        return;
      }
      completeSupabaseAdminGrant(data.session, data.user);
    } catch (err: any) {
      setAuthError(err?.message || 'Authentication failed.');
      playErrorSound();
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSendAdminOtp = async () => {
    if (authSubmitting) return;
    const cleanEmail = adminEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setAuthError('Enter your authorized admin email address.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: false,
        },
      });
      if (error) {
        setAuthError(error.message || 'Unable to send verification code.');
        playErrorSound();
        return;
      }
      setOtpSent(true);
      playBeep(660, 0.08, 'sine');
    } catch (err: any) {
      setAuthError(err?.message || 'Unable to send verification code.');
      playErrorSound();
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleVerifyAdminOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    const cleanEmail = adminEmail.trim().toLowerCase();
    const cleanToken = otpCode.trim();
    if (!cleanEmail || cleanToken.length < 6) {
      setAuthError('Enter the 6-digit verification code sent to your email.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'email',
      });
      if (error) {
        setAuthError(error.message || 'Invalid or expired verification code.');
        playErrorSound();
        return;
      }
      completeSupabaseAdminGrant(data.session, data.user);
    } catch (err: any) {
      setAuthError(err?.message || 'Code verification failed.');
      playErrorSound();
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Master lockout screen
  if (masterLockedUntil) {
    return (
      <div className="fixed inset-0 bg-[#F8FAFC] dark:bg-[#050507] z-[9999] flex flex-col items-center justify-center p-4 sm:p-6 text-center select-none overflow-hidden font-sans">
        <AdminMotionBackdrop />

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 max-w-md w-full space-y-6 bg-white/85 dark:bg-[#0D0F16]/85 backdrop-blur-2xl border border-gray-200 dark:border-white/10 rounded-[28px] p-7 sm:p-9 shadow-2xl"
        >
          <div className="mx-auto h-14 w-14 flex items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
            <ShieldAlert className="h-7 w-7" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display font-bold text-2xl text-[#1F1F1F] dark:text-white tracking-tight">
              Access Locked
            </h1>
            <p className="font-sans text-sm text-[#5F6368] dark:text-zinc-400">
              Too many failed attempts. Try again later.
            </p>
          </div>

          <div className="p-5 bg-[#F4F6F9] dark:bg-white/[0.04] rounded-2xl space-y-1">
            <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-400">Try again in</div>
            <div className="text-3xl font-display font-bold text-[#1F1F1F] dark:text-white tracking-wider">
              {countdown || '59:59'}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#050507] text-[#1F1F1F] dark:text-zinc-100 flex items-center justify-center py-8 px-4 select-none font-sans relative overflow-hidden transition-colors duration-500">
      {/* Smooth 60fps Motion Graphics Background */}
      <AdminMotionBackdrop />

      <AnimatePresence mode="wait">
        <motion.div
          layout
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            x: status === 'invalid' ? [0, -8, 8, -6, 6, 0] : 0,
          }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className={`relative z-10 mx-auto max-w-[420px] w-full bg-white/85 dark:bg-[#0D0F16]/85 backdrop-blur-2xl border ${
            status === 'invalid'
              ? 'border-red-500/70 shadow-[0_24px_60px_rgba(239,68,68,0.16)]'
              : status === 'granted'
              ? 'border-emerald-500/70 shadow-[0_24px_60px_rgba(16,185,129,0.18)]'
              : 'border-gray-200/90 dark:border-white/10 shadow-[0_24px_64px_rgba(0,0,0,0.22)]'
          } rounded-[28px] p-6 sm:p-8 transition-colors duration-300`}
        >
          {lockedUntil ? (
            <div className="space-y-6 text-center py-4">
              <div className="mx-auto h-14 w-14 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center">
                <Clock className="h-7 w-7" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-xl text-[#1F1F1F] dark:text-white tracking-tight">
                  Temporarily Locked
                </h3>
                <p className="text-sm font-sans text-[#5F6368] dark:text-zinc-400">
                  Please wait before trying again.
                </p>
              </div>

              <div className="p-5 bg-[#F4F6F9] dark:bg-white/[0.04] rounded-2xl">
                <div className="text-3xl font-display font-bold text-[#1F1F1F] dark:text-white tracking-wider">
                  {countdown || '05:00'}
                </div>
              </div>
            </div>
          ) : status === 'granted' ? (
            <div className="text-center py-8 space-y-5">
              <div className="mx-auto h-16 w-16 bg-emerald-500/15 text-emerald-500 rounded-full flex items-center justify-center">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <div className="space-y-1">
                <h2 className="font-display font-bold text-2xl text-[#1F1F1F] dark:text-white tracking-tight">
                  Access Granted
                </h2>
                <p className="text-sm font-sans text-[#5F6368] dark:text-zinc-400">
                  Opening dashboard...
                </p>
              </div>

              <div className="h-1.5 w-32 bg-gray-200 dark:bg-white/10 mx-auto rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 1.0, ease: 'easeInOut' }}
                  className="h-full bg-emerald-500 rounded-full"
                />
              </div>
            </div>
          ) : authStage === 'supabase' ? (
            <div className="space-y-5 select-text">
              <div className="flex flex-col items-center text-center space-y-3">
                <Logo size="md" hasRing={true} />
                <div className="space-y-1">
                  <h2 className="font-display font-bold text-2xl text-[#1F1F1F] dark:text-white tracking-tight">
                    Admin Authentication
                  </h2>
                  <p className="font-sans text-xs sm:text-sm text-[#5F6368] dark:text-zinc-400">
                    Sign in to create your authenticated Supabase session
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F4F6F9] dark:bg-white/[0.05] p-1 border border-gray-200/80 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('password');
                    setAuthError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-sans font-semibold transition-all cursor-pointer ${
                    authMethod === 'password'
                      ? 'bg-white dark:bg-[#1967D2] text-[#1F1F1F] dark:text-white shadow-sm'
                      : 'text-[#5F6368] dark:text-zinc-400 hover:text-[#1F1F1F] dark:hover:text-white'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Password</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('otp');
                    setAuthError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-sans font-semibold transition-all cursor-pointer ${
                    authMethod === 'otp'
                      ? 'bg-white dark:bg-[#1967D2] text-[#1F1F1F] dark:text-white shadow-sm'
                      : 'text-[#5F6368] dark:text-zinc-400 hover:text-[#1F1F1F] dark:hover:text-white'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Email Code</span>
                </button>
              </div>

              {authMethod === 'password' ? (
                <form onSubmit={handleSupabasePasswordSignIn} className="space-y-3.5 text-left">
                  <div className="space-y-1">
                    <label htmlFor="admin-auth-email" className="block text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                      Admin Email
                    </label>
                    <input
                      id="admin-auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@aidellex.in"
                      className="w-full h-11 rounded-xl bg-[#F4F6F9] dark:bg-white/[0.06] border border-gray-300/80 dark:border-white/15 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] px-3.5 text-sm font-sans text-[#1F1F1F] dark:text-white outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="admin-auth-password" className="block text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                      Supabase Password
                    </label>
                    <input
                      id="admin-auth-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Enter your Supabase Auth password"
                      className="w-full h-11 rounded-xl bg-[#F4F6F9] dark:bg-white/[0.06] border border-gray-300/80 dark:border-white/15 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] px-3.5 text-sm font-sans text-[#1F1F1F] dark:text-white outline-none transition-colors"
                    />
                  </div>

                  {authError && (
                    <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-sans font-medium text-red-600 dark:text-red-400">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full h-11 rounded-xl bg-[#1967D2] hover:bg-[#1557B0] disabled:opacity-60 text-white text-sm font-sans font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {authSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    <span>{authSubmitting ? 'Verifying Session...' : 'Sign In & Unlock'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyAdminOtp} className="space-y-3.5 text-left">
                  <div className="space-y-1">
                    <label htmlFor="admin-otp-email" className="block text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                      Admin Email
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="admin-otp-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        className="flex-1 h-11 rounded-xl bg-[#F4F6F9] dark:bg-white/[0.06] border border-gray-300/80 dark:border-white/15 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] px-3.5 text-sm font-sans text-[#1F1F1F] dark:text-white outline-none transition-colors"
                      />
                      <button
                        type="button"
                        disabled={authSubmitting}
                        onClick={handleSendAdminOtp}
                        className="shrink-0 h-11 px-3.5 rounded-xl border border-[#1967D2]/30 dark:border-[#8AB4F8]/30 bg-[#E8F0FE] dark:bg-[#1967D2]/20 text-xs font-sans font-semibold text-[#1967D2] dark:text-[#8AB4F8] hover:opacity-90 disabled:opacity-55 transition-opacity cursor-pointer"
                      >
                        {otpSent ? 'Resend' : 'Send Code'}
                      </button>
                    </div>
                  </div>

                  {otpSent && (
                    <div className="space-y-1">
                      <label htmlFor="admin-otp-code" className="block text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400">
                        6-Digit Email Code
                      </label>
                      <input
                        id="admin-otp-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="123456"
                        className="w-full h-11 rounded-xl bg-[#F4F6F9] dark:bg-white/[0.06] border border-gray-300/80 dark:border-white/15 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] px-3.5 text-center text-lg font-mono tracking-widest text-[#1F1F1F] dark:text-white outline-none transition-colors"
                      />
                    </div>
                  )}

                  {authError && (
                    <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-sans font-medium text-red-600 dark:text-red-400">
                      {authError}
                    </p>
                  )}

                  {otpSent && (
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full h-11 rounded-xl bg-[#1967D2] hover:bg-[#1557B0] disabled:opacity-60 text-white text-sm font-sans font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {authSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      <span>{authSubmitting ? 'Verifying Code...' : 'Verify Code & Unlock'}</span>
                    </button>
                  )}
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setAuthStage('pin');
                  setPinValues(['', '', '', '', '', '']);
                  setAuthError(null);
                }}
                className="mx-auto inline-flex items-center gap-1.5 text-xs font-sans font-medium text-[#5F6368] dark:text-zinc-400 hover:text-[#1F1F1F] dark:hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to PIN pad</span>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Minimal Clean Header */}
              <div className="flex flex-col items-center text-center space-y-3">
                <Logo size="md" hasRing={true} />
                <div className="space-y-1">
                  <h2 className="font-display font-bold text-2xl sm:text-[26px] text-[#1F1F1F] dark:text-white tracking-tight">
                    Restricted Area
                  </h2>
                  <p className="font-sans text-xs sm:text-sm text-[#5F6368] dark:text-zinc-400">
                    Enter 6-digit PIN
                  </p>
                </div>
              </div>

              {/* 6-Box PIN Display / Input Grid (Fits every mobile width cleanly) */}
              <div className="space-y-3">
                <div className="grid grid-cols-6 gap-2 sm:gap-2.5 w-full">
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
                      aria-label={`PIN digit ${idx + 1}`}
                      className={`w-full h-12 sm:h-14 text-center text-2xl sm:text-3xl font-display font-bold rounded-2xl bg-[#F4F6F9] dark:bg-white/[0.06] border transition-all duration-200 outline-none ${
                        status === 'invalid'
                          ? 'border-red-500 text-red-500'
                          : char
                          ? 'border-[#1967D2] dark:border-[#8AB4F8] text-[#1F1F1F] dark:text-white'
                          : 'border-gray-300/80 dark:border-white/15 focus:border-[#1967D2] dark:focus:border-[#8AB4F8] text-[#1F1F1F] dark:text-white'
                      }`}
                      autoComplete="off"
                    />
                  ))}
                </div>

                {/* Minimal Error Indicator Only When Invalid */}
                <div className="h-5 flex items-center justify-center">
                  <AnimatePresence mode="wait">
                    {status === 'invalid' && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="text-xs font-sans font-medium text-red-500"
                      >
                        Incorrect PIN ({attempts}/{ATTEMPTS_LIMIT})
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Clean Mobile / Touch Numeric PIN Pad */}
              <div className="grid grid-cols-3 gap-2.5 pt-1 md:hidden">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handlePadDigit(digit)}
                    className="h-13 rounded-2xl bg-[#F4F6F9] hover:bg-[#E8F0FE] active:scale-95 dark:bg-white/[0.06] dark:hover:bg-white/12 border border-gray-200/80 dark:border-white/10 font-display font-bold text-xl text-[#1F1F1F] dark:text-white transition-all duration-150 cursor-pointer flex items-center justify-center"
                  >
                    {digit}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={handlePadClear}
                  className="h-13 rounded-2xl bg-transparent hover:bg-black/5 active:scale-95 dark:hover:bg-white/10 font-sans font-semibold text-xs uppercase tracking-wider text-[#5F6368] dark:text-zinc-400 transition-all duration-150 cursor-pointer flex items-center justify-center"
                >
                  Clear
                </button>

                <button
                  type="button"
                  onClick={() => handlePadDigit('0')}
                  className="h-13 rounded-2xl bg-[#F4F6F9] hover:bg-[#E8F0FE] active:scale-95 dark:bg-white/[0.06] dark:hover:bg-white/12 border border-gray-200/80 dark:border-white/10 font-display font-bold text-xl text-[#1F1F1F] dark:text-white transition-all duration-150 cursor-pointer flex items-center justify-center"
                >
                  0
                </button>

                <button
                  type="button"
                  onClick={handlePadBackspace}
                  aria-label="Backspace"
                  className="h-13 rounded-2xl bg-transparent hover:bg-black/5 active:scale-95 dark:hover:bg-white/10 text-[#5F6368] dark:text-zinc-300 transition-all duration-150 cursor-pointer flex items-center justify-center"
                >
                  <Delete className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
