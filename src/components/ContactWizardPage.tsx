import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, CheckCircle2, AlertCircle, RefreshCw, Send } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { WebsiteCustomizations } from './VisualEditor';

interface ContactPageProps {
  isEditMode?: boolean;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
  customizations?: WebsiteCustomizations;
}

type StepIndex = 0 | 1 | 2 | 3 | 4;

const STEP_META: Array<{ key: 'name' | 'email' | 'phone' | 'message' | 'review'; label: string }> = [
  { key: 'name', label: 'Your Name' },
  { key: 'email', label: 'Email Address' },
  { key: 'phone', label: 'Phone Number' },
  { key: 'message', label: 'Your Message' },
  { key: 'review', label: 'Review & Submit' },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const stepVariants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? 40 : -40,
    scale: 0.985,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      duration: 0.34,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? -40 : 40,
    scale: 0.985,
    transition: {
      duration: 0.22,
      ease: [0.4, 0, 1, 1] as const,
    },
  }),
};

export function ContactPage(_props: ContactPageProps) {
  const [step, setStep] = useState<StepIndex>(0);
  const [direction, setDirection] = useState<number>(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [subReceipt, setSubReceipt] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Smoothly focus active input after step transition
  useEffect(() => {
    if (submitStatus === 'success') return;
    const timer = window.setTimeout(() => {
      if (step === 3) {
        textareaRef.current?.focus();
      } else if (step < 3) {
        inputRef.current?.focus();
      }
    }, 260);
    return () => window.clearTimeout(timer);
  }, [step, submitStatus]);

  const validateStep = (targetStep: StepIndex): string | null => {
    if (targetStep === 0) {
      if (formData.name.trim().length < 2) return 'Please enter your name.';
    } else if (targetStep === 1) {
      if (!EMAIL_REGEX.test(formData.email.trim())) return 'Please enter a valid email address.';
    } else if (targetStep === 2) {
      if (formData.phone.length !== 10) return 'Please enter a valid 10-digit phone number.';
    } else if (targetStep === 3) {
      if (formData.message.trim().length < 4) return 'Please write your message.';
    }
    return null;
  };

  const goNext = () => {
    const err = validateStep(step);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    if (step < 4) {
      setDirection(1);
      setStep((prev) => (prev + 1) as StepIndex);
    }
  };

  const goBack = () => {
    setErrorMsg(null);
    if (step > 0) {
      setDirection(-1);
      setStep((prev) => (prev - 1) as StepIndex);
    }
  };

  const jumpToStep = (target: StepIndex) => {
    setErrorMsg(null);
    setDirection(target >= step ? 1 : -1);
    setStep(target);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (step === 3) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        goNext();
      }
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      goNext();
    }
  };

  const handleSubmit = async () => {
    for (let i = 0; i <= 3; i++) {
      const err = validateStep(i as StepIndex);
      if (err) {
        jumpToStep(i as StepIndex);
        setErrorMsg(err);
        return;
      }
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');
    setErrorMsg(null);

    const YOUR_SERVICE_ID = 'Aidellex_Team';
    const YOUR_TEMPLATE_ID = 'template_ch7ye7u';
    const YOUR_PUBLIC_KEY = 'gb92OovLQLdQDWah9';
    const YOUR_AUTO_REPLY_TEMPLATE_ID = 'template_di74tif';

    const serviceId =
      YOUR_SERVICE_ID || (import.meta as any).env?.VITE_EMAILJS_SERVICE_ID;
    const templateId =
      YOUR_TEMPLATE_ID || (import.meta as any).env?.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey =
      YOUR_PUBLIC_KEY || (import.meta as any).env?.VITE_EMAILJS_PUBLIC_KEY;
    const autoReplyTemplateId = YOUR_AUTO_REPLY_TEMPLATE_ID;

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      message: formData.message.trim(),
    };

    if (serviceId && templateId && publicKey) {
      try {
        emailjs.init(publicKey);
        await emailjs.send(serviceId, templateId, payload, publicKey);

        if (autoReplyTemplateId) {
          await emailjs.send(serviceId, autoReplyTemplateId, payload, publicKey);
        }

        setSubmitStatus('success');
        setSubReceipt(`AI-MSG-${Math.floor(Math.random() * 900000 + 100000)}`);
        setFormData({ name: '', email: '', phone: '', message: '' });
      } catch (err) {
        console.error('[EMAILJS ERROR]:', err);
        setSubmitStatus('error');
        setErrorMsg('Failed to send message. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
    } else {
      window.setTimeout(() => {
        setIsSubmitting(false);
        setSubmitStatus('success');
        setSubReceipt(`AI-MSG-${Math.floor(Math.random() * 900000 + 100000)}`);
        setFormData({ name: '', email: '', phone: '', message: '' });
      }, 900);
    }
  };

  const progressPercent = submitStatus === 'success' ? 100 : ((step + 1) / STEP_META.length) * 100;

  return (
    <div className="min-h-[calc(100svh-64px)] w-full bg-white dark:bg-[#000000] text-[#111827] dark:text-white flex flex-col justify-center px-4 sm:px-6 lg:px-8 py-10 sm:py-16 transition-colors duration-300">
      <div className="mx-auto w-full max-w-3xl">
        {/* Minimal Top Header + Smooth Progress Line (No Extra Subtitle) */}
        <div className="mb-8 sm:mb-12 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="font-display font-bold text-xl sm:text-2xl tracking-tight text-[#111827] dark:text-white">
              Contact Us
            </h1>
            {submitStatus !== 'success' && (
              <span className="font-sans text-xs sm:text-sm font-medium text-[#6E6E73] dark:text-zinc-400 tabular-nums">
                {step + 1} / {STEP_META.length}
              </span>
            )}
          </div>

          <div className="h-[3px] w-full rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-[#1967D2] dark:bg-white"
              initial={false}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>

        {/* Step-by-Step Animated Stage */}
        <div className="relative min-h-[300px] sm:min-h-[340px]">
          <AnimatePresence mode="wait" custom={direction}>
            {submitStatus === 'success' ? (
              <motion.div
                key="contact-success"
                initial={{ opacity: 0, scale: 0.96, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-[28px] border border-black/10 dark:border-white/12 bg-[#F7F8FA] dark:bg-[#0B0C10] p-8 sm:p-12 text-center space-y-5"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#111827] dark:text-white">
                    Message Sent
                  </h2>
                  <p className="font-sans text-xs sm:text-sm text-[#6E6E73] dark:text-zinc-400">
                    Reference ID:{' '}
                    <span className="font-semibold text-[#111827] dark:text-white">{subReceipt}</span>
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitStatus('idle');
                      setSubReceipt(null);
                      setDirection(-1);
                      setStep(0);
                    }}
                    className="inline-flex items-center justify-center rounded-full bg-[#1967D2] hover:bg-[#1557B0] dark:bg-white dark:hover:bg-zinc-200 px-7 py-3 text-sm font-medium text-white dark:text-black transition-colors cursor-pointer"
                  >
                    Send Another
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`step-${step}`}
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-6 sm:space-y-7"
              >
                {/* Step Question Title */}
                <h2 className="font-display font-bold text-2xl sm:text-4xl md:text-[42px] tracking-tight text-[#111827] dark:text-white leading-tight">
                  {STEP_META[step].label}
                </h2>

                {/* Step 1: Name */}
                {step === 0 && (
                  <div className="rounded-[24px] sm:rounded-[28px] border border-black/10 dark:border-white/15 bg-[#F6F7F9] dark:bg-[#0B0C10] focus-within:border-[#1967D2] dark:focus-within:border-white/45 transition-colors px-5 sm:px-7 py-5 sm:py-7">
                    <input
                      ref={inputRef}
                      type="text"
                      name="name"
                      autoComplete="name"
                      placeholder="Type your name..."
                      value={formData.name}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, name: e.target.value }));
                        if (errorMsg) setErrorMsg(null);
                      }}
                      onKeyDown={handleKeyDown}
                      className="w-full bg-transparent outline-none font-display font-semibold tracking-tight text-xl sm:text-3xl md:text-4xl text-[#111827] dark:text-white placeholder:text-black/25 dark:placeholder:text-white/25"
                    />
                  </div>
                )}

                {/* Step 2: Email */}
                {step === 1 && (
                  <div className="rounded-[24px] sm:rounded-[28px] border border-black/10 dark:border-white/15 bg-[#F6F7F9] dark:bg-[#0B0C10] focus-within:border-[#1967D2] dark:focus-within:border-white/45 transition-colors px-5 sm:px-7 py-5 sm:py-7">
                    <input
                      ref={inputRef}
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="name@example.com"
                      value={formData.email}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, email: e.target.value }));
                        if (errorMsg) setErrorMsg(null);
                      }}
                      onKeyDown={handleKeyDown}
                      className="w-full bg-transparent outline-none font-display font-semibold tracking-tight text-lg sm:text-3xl md:text-4xl text-[#111827] dark:text-white placeholder:text-black/25 dark:placeholder:text-white/25"
                    />
                  </div>
                )}

                {/* Step 3: Phone */}
                {step === 2 && (
                  <div className="relative rounded-[24px] sm:rounded-[28px] border border-black/10 dark:border-white/15 bg-[#F6F7F9] dark:bg-[#0B0C10] focus-within:border-[#1967D2] dark:focus-within:border-white/45 transition-colors px-5 sm:px-7 py-5 sm:py-7">
                    <input
                      ref={inputRef}
                      type="tel"
                      name="phone"
                      inputMode="numeric"
                      autoComplete="tel"
                      placeholder="10-digit phone number"
                      value={formData.phone}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
                        setFormData((prev) => ({ ...prev, phone: digits }));
                        if (errorMsg) setErrorMsg(null);
                      }}
                      onKeyDown={handleKeyDown}
                      className="w-full pr-14 bg-transparent outline-none font-display font-semibold tracking-tight text-xl sm:text-3xl md:text-4xl text-[#111827] dark:text-white placeholder:text-black/25 dark:placeholder:text-white/25 tabular-nums"
                    />
                    <span className="pointer-events-none absolute right-5 sm:right-7 top-1/2 -translate-y-1/2 font-sans text-xs sm:text-sm font-medium text-[#6E6E73] dark:text-zinc-500 tabular-nums">
                      {formData.phone.length}/10
                    </span>
                  </div>
                )}

                {/* Step 4: Message */}
                {step === 3 && (
                  <div className="rounded-[24px] sm:rounded-[28px] border border-black/10 dark:border-white/15 bg-[#F6F7F9] dark:bg-[#0B0C10] focus-within:border-[#1967D2] dark:focus-within:border-white/45 transition-colors px-5 sm:px-7 py-5 sm:py-6">
                    <textarea
                      ref={textareaRef}
                      name="message"
                      rows={4}
                      placeholder="Write your message..."
                      value={formData.message}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, message: e.target.value }));
                        if (errorMsg) setErrorMsg(null);
                      }}
                      onKeyDown={handleKeyDown}
                      className="w-full resize-none bg-transparent outline-none font-sans font-medium leading-relaxed text-lg sm:text-2xl md:text-[26px] text-[#111827] dark:text-white placeholder:text-black/25 dark:placeholder:text-white/25"
                    />
                  </div>
                )}

                {/* Step 5: Review & Submit */}
                {step === 4 && (
                  <div className="rounded-[24px] sm:rounded-[28px] border border-black/10 dark:border-white/15 bg-[#F6F7F9] dark:bg-[#0B0C10] divide-y divide-black/8 dark:divide-white/10 overflow-hidden">
                    {[
                      { label: 'Name', value: formData.name, target: 0 as StepIndex },
                      { label: 'Email', value: formData.email, target: 1 as StepIndex },
                      { label: 'Phone', value: formData.phone, target: 2 as StepIndex },
                      { label: 'Message', value: formData.message, target: 3 as StepIndex },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-start justify-between gap-4 px-5 sm:px-7 py-4 sm:py-5"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-sans text-xs font-medium text-[#6E6E73] dark:text-zinc-500">
                            {row.label}
                          </div>
                          <div className="font-sans text-base sm:text-lg font-medium text-[#111827] dark:text-white break-words whitespace-pre-wrap">
                            {row.value}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => jumpToStep(row.target)}
                          className="shrink-0 font-sans text-xs sm:text-sm font-medium text-[#1967D2] dark:text-zinc-300 hover:underline underline-offset-2 cursor-pointer pt-0.5"
                        >
                          Edit
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Validation / Submission Error */}
                <AnimatePresence>
                  {errorMsg && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="flex items-center gap-2 text-xs sm:text-sm font-sans text-red-600 dark:text-red-400"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Navigation Controls */}
                <div className="flex items-center justify-between pt-2 gap-3">
                  {step > 0 ? (
                    <button
                      type="button"
                      onClick={goBack}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 rounded-full border border-black/12 dark:border-white/15 px-5 sm:px-6 py-3 text-sm font-sans font-medium text-[#111827] dark:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  {step < 4 ? (
                    <button
                      type="button"
                      onClick={goNext}
                      className="inline-flex items-center gap-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] dark:bg-white dark:hover:bg-zinc-200 px-7 sm:px-8 py-3.5 text-sm sm:text-base font-sans font-semibold text-white dark:text-black transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <span>{step === 3 ? 'Review' : 'Next'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] dark:bg-white dark:hover:bg-zinc-200 px-7 sm:px-9 py-3.5 text-sm sm:text-base font-sans font-semibold text-white dark:text-black transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>Submit</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
