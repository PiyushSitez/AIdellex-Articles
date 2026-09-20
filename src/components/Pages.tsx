import React, { useState, useEffect, useRef } from 'react';
import { Shield, FileText, Globe, Mail, Send, CheckCircle2, Cpu, ArrowUpRight, ArrowRight, ArrowLeft, Sparkles, Binary, Coins, DollarSign, TrendingUp, Users, MapPin, Award, Terminal, Zap, Brain, Bot, Compass, LineChart, MessageSquare, Layers, Code, Play, Check, Flame, RefreshCw, Smartphone, Camera, Battery, Phone, AlertCircle, GraduationCap, Search, Rocket, BookOpen, AlertTriangle, X, Settings } from 'lucide-react';
import { Link } from './Link';
import { motion, AnimatePresence } from 'motion/react';
import { EditableNode } from './EditableNode';
import { WebsiteCustomizations } from './VisualEditor';
import { getSmartphones } from '../lib/supabaseSmartphones';
import { supabase } from '../lib/supabase';
import { Smartphone as SmartphoneType } from '../types';
import emailjs from '@emailjs/browser';
import { getCategorySlug, formatBrandUrl, getArticleBrand } from '../categories';
import { checkAdultWords, playSafetyAlarmSound, getWordSimilarity, filterArticlesFuzzy } from '../lib/searchUtils';

interface PageProps {
  isEditMode?: boolean;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
  customizations?: WebsiteCustomizations;
  selectedBrand?: string | null;
  onSelectBrand?: (brandSlug: string | null) => void;
  articles?: any[];
}

/* 1. STATE-OF-THE-ART PRIVACY POLICY VIEW */
export function PrivacyPage({ isEditMode = false, activeElementId = null, onSelectElement, customizations }: PageProps) {
  const [activeSection, setActiveSection] = useState('introduction');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Define the table of contents sections
  const sections = [
    { id: 'introduction', label: '01. Introduction' },
    { id: 'info-collect', label: '02. Information We Collect' },
    { id: 'personal-info', label: '03. Personal Information' },
    { id: 'non-personal-info', label: '04. Non-Personal Information' },
    { id: 'device-info', label: '05. Device Information' },
    { id: 'browser-info', label: '06. Browser Information' },
    { id: 'cookies-policy', label: '07. Cookies Policy' },
    { id: 'analytics-tech', label: '08. Analytics & Tracking Technologies' },
    { id: 'google-analytics', label: '09. Google Analytics Usage' },
    { id: 'google-adsense', label: '10. Google AdSense Policy' },
    { id: 'third-party-adv', label: '11. Third-Party Advertising' },
    { id: 'personalized-ads', label: '12. Personalized Ads' },
    { id: 'advertising-cookies', label: '13. Advertising Cookies' },
    { id: 'affiliate-disclosure', label: '14. Affiliate Links Disclosure' },
    { id: 'crypto-disclaimer', label: '15. Cryptocurrency Content Disclaimer' },
    { id: 'product-review-disclaimer', label: '16. Product Review Disclaimer' },
    { id: 'how-we-use-info', label: '17. How We Use Collected Information' },
    { id: 'email-communication', label: '18. Email Communication' },
    { id: 'contact-forms', label: '19. Contact Forms' },
    { id: 'user-comments', label: '20. User Comments & Feedback' },
    { id: 'data-storage-security', label: '21. Data Storage & Security' },
    { id: 'data-protection', label: '22. Data Protection Measures' },
    { id: 'children-privacy', label: '23. Children\'s Privacy' },
    { id: 'international-users', label: '24. International Users' },
    { id: 'third-party-websites', label: '25. Third-Party Websites & External Links' },
    { id: 'embedded-content', label: '26. Embedded Content' },
    { id: 'social-integrations', label: '27. Social Media Integrations' },
    { id: 'user-rights', label: '28. User Rights' },
    { id: 'gdpr-compliance', label: '29. GDPR Compliance' },
    { id: 'ccpa-compliance', label: '30. CCPA Compliance' },
    { id: 'data-retention', label: '31. Data Retention Policy' },
    { id: 'security-limitations', label: '32. Security Limitations' },
    { id: 'consent-policy', label: '33. Consent Policy' },
    { id: 'changes-policy', label: '34. Changes To Privacy Policy' },
    { id: 'contact-info', label: '35. Contact Information' },
    { id: 'transparency-statement', label: '36. Final Transparency Statement' }
  ];

  const handleScrollToSection = (id: string) => {
    setActiveSection(id);
    setIsMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      const headerOffset = 185;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  // Auto detect active section based on scroll position
  useEffect(() => {
    const handleScroll = () => {
      let currentSection = sections[0].id;
      const scrollPosition = window.scrollY + 200; // buffer offset matched to scroll offset plus negative space buffer

      for (const sect of sections) {
        const element = document.getElementById(sect.id);
        if (element) {
          const top = element.offsetTop;
          if (scrollPosition >= top) {
            currentSection = sect.id;
          }
        }
      }
      setActiveSection(currentSection);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-16 text-zinc-300 font-sans">
      
      {/* 1. Header Section */}
      <div className="space-y-6 text-center max-w-4xl mx-auto mb-12 select-none">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-950/60 border border-cyan-500/30 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.15)] animate-pulse">
          <Shield className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display font-bold text-3xl sm:text-4xl md:text-6xl text-white tracking-tight">
            Privacy Policy
          </h1>
          <p className="font-mono text-xs text-cyan-400 uppercase tracking-widest">
            Last Updated & Verified: May 30, 2026
          </p>
        </div>
        <p className="text-zinc-400 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
          Welcome to the data protection governance matrix of <span className="text-white font-semibold">AI Dellex</span> (<a href="https://aidellex.netlify.app" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400 transition-colors underline decoration-cyan-500/30">https://aidellex.netlify.app</a>). This Privacy Policy provides a comprehensive, fully transparent overview of how we gather, protect, use, and process your structural, user, and device parameters to ensure safe browsing.
        </p>
      </div>

      {/* Mobile Sticky Section Menu */}
      <div className="lg:hidden sticky top-16 z-30 bg-zinc-950/95 border border-zinc-900 rounded-xl p-3 mb-6 shadow-xl backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-zinc-400 uppercase tracking-wide">
            Reading Module: <span className="text-cyan-400 font-semibold">{sections.find(s => s.id === activeSection)?.label}</span>
          </span>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="px-2.5 py-1 text-xs bg-cyan-950 border border-cyan-500/30 text-cyan-300 rounded hover:bg-cyan-900/40 transition-colors"
          >
            Show Sections
          </button>
        </div>
        
        {isMobileMenuOpen && (
          <div className="mt-3 max-h-60 overflow-y-auto divide-y divide-zinc-900/60 font-mono text-xs">
            {sections.map((sect) => (
              <button
                key={sect.id}
                onClick={() => handleScrollToSection(sect.id)}
                className={`w-full text-left py-2 px-1 focus:outline-none transition-colors ${
                  activeSection === sect.id ? 'text-cyan-400 bg-cyan-500/5 font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {sect.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Grid Layout containing Sticky Sidebar ToC + Section Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 md:gap-12 items-start">
        
        {/* Sticky Desktop Sidebar ToC */}
        <div className="hidden lg:block sticky top-24 max-h-[80vh] overflow-y-auto border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl p-5 space-y-4 shadow-[0_4px_30px_rgba(0,0,0,0.4)] custom-scrollbar">
          <h2 className="font-display font-semibold text-sm text-white tracking-wider uppercase border-b border-white/5 pb-2">
            Governance Indices
          </h2>
          <nav className="space-y-1.5 font-mono text-[11px] leading-relaxed">
            {sections.map((sect) => (
              <button
                key={sect.id}
                onClick={() => handleScrollToSection(sect.id)}
                className={`w-full text-left py-1.5 px-2 rounded-lg transition-all flex items-center gap-2 hover:bg-white/5 border ${
                  activeSection === sect.id 
                    ? 'text-cyan-400 bg-cyan-500/5 border-cyan-500/20 font-medium' 
                    : 'text-zinc-500 hover:text-zinc-300 border-transparent'
                }`}
              >
                <span className={`h-1 w-1 rounded-full ${activeSection === sect.id ? 'bg-cyan-400' : 'bg-transparent'}`} />
                {sect.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Portal */}
        <div className="lg:col-span-3 space-y-12 md:space-y-20">

          {/* Section 1: Introduction */}
          <section id="introduction" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Shield className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                01. Introduction
              </h2>
            </div>
            <p className="text-zinc-300 select-all leading-relaxed">
              At AI Dellex, we understand that safeguarding consumer and reader privacy is a core trust metric, especially in the rapidly moving digital sphere. Technology reviews, ecosystem comparisons, and tech news must be backed by transparent data principles.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Our website provides state-of-the-art tech articles, smartphone benchmark rankings, pricing guides, and specifications updated dynamically when published. Each tech review or cryptocurrency news log reflects verified physical properties, launch parameters, and testing metrics captured on that specific date.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              This Privacy Policy explains exactly how AI Dellex collects, uses, shares, and secures the data generated of your interactive sessions. By visiting or editing components of our portal at <a href="https://aidellex.netlify.app" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">https://aidellex.netlify.app</a>, you officially consent to the computational methodologies described in this unified policy. We strive to present these regulations in straightforward, natural English, keeping complex legalese to an absolute minimum while ensuring complete compliance.
            </p>
            <div className="bg-cyan-950/30 border border-cyan-500/20 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs text-cyan-400 font-bold uppercase">
                <AlertCircle className="h-4 w-4" />
                Critical Transparency Notice
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                This legal matrix specifically regulates how information travels between user client ports and AI Dellex’s endpoints. We restrict data logging to secure diagnostics to maximize your reading safety. We do not engage in unauthorized third-party behavior trading.
              </p>
            </div>
          </section>

          {/* Section 2: Information We Collect */}
          <section id="info-collect" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Layers className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                02. Information We Collect
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Our servers register data to deliver a polished browsing experience across varying form factors. This pipeline operates on double-layered capture modules to ensure seamless interface scaling.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              We collect user inputs and diagnostic payloads when readers interact with our detailed smartphone specs, laptop comparison sliders, and dynamic coin rating modules. These logs help verify that interactive elements render without memory leaks or UI freeze conditions.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              The data categories we retrieve belong strictly to functional performance telemetry. Whether you manually configure an alert or browse tech news items, our platform saves timestamps and configuration values to load pages exponentially faster on your subsequent visits.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-white/5 bg-zinc-900/20 rounded-xl p-4 space-y-3">
                <span className="text-white font-semibold text-sm block">1. Voluntarily Submitted Data</span>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Information you deliberately type, submit, or forward to our system via interactive forms, subscription prompts, search panels, and discussion hubs.
                </p>
              </div>
              <div className="border border-white/5 bg-zinc-900/20 rounded-xl p-4 space-y-3">
                <span className="text-white font-semibold text-sm block">2. Automatically Harvested Diagnostics</span>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Data recorded directly of your client hardware, networking configurations, local cache interactions, browser parameters, and structural reading patterns.
                </p>
              </div>
            </div>
          </section>

          {/* Section 3: Personal Information */}
          <section id="personal-info" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Users className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                03. Personal Information
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              We define "Personal Information" as coordinates that directly pinpoint your identity. We respect your sovereign data boundaries and capture this strictly on explicit, unforced opt-in behaviors.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              When readers register for our newsletters, comment on a newly published smartphone article, or request customizable dashboard preferences, we securely capture names and active mailbox routes. This ensures that response systems route directly to you.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              In addition to contact details, connection parameters like device IP records are processed to establish localized geo-targeting. All such personal details are stored inside high-grade database clusters protected by industry-standard security locks.
            </p>
            <ul className="list-disc list-inside space-y-2 pl-4 text-sm text-zinc-400 font-mono text-[11px]">
              <li>Your formal name, professional handle, or online pseudonym whenever you post opinions or fill contact pipelines.</li>
              <li>Your active digital mail address used to distribute newsletters, tech diagnostic reports, binary updates, and query answers.</li>
              <li>Network transmission parameters like IP addresses which locate generic geographic zones of connection.</li>
            </ul>
          </section>

          {/* Section 4: Non-Personal Information */}
          <section id="non-personal-info" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Layers className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                04. Non-Personal Information
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              We collect anonymous system variables that cannot lead back to any human identity. These logs let our editors know what device categories and consumer tech topics are trending in real-time.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              This data stream analyzes broad parameters such as average reading focus duration, page scroll depths, and article transition frequencies. For example, knowing that readers spend more time comparing display panels than charging metrics guides our research.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Non-personal information also includes generalized referral records that note which social hubs, search index lists, or third-party URLs brought you to AI Dellex. This anonymous feedback acts as our architectural tuning guide.
            </p>
            <ul className="list-disc list-inside space-y-2 pl-4 text-sm text-zinc-400 font-mono text-[11px]">
              <li>Category interactions: Measuring how often readers review Smartphones vs. Cryptocurrency nodes.</li>
              <li>Timing signatures: How long visitors remain focused on specific review specs, charts, and compare frames.</li>
              <li>Interface clicks: Measuring the performance of user interface elements, navigation rails, and tab toggles.</li>
            </ul>
          </section>

          {/* Section 5: Device Information */}
          <section id="device-info" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Smartphone className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                05. Device Information
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Since AI Dellex analyzes luxury hardware like laptops, smartphones, and tablets, optimized layout responsiveness is key. We capture device variables to fit our platform to your screen size instantly.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              When your browser queries our CDN edge, our servers analyze physical screen dimensions, pixel density multipliers, and graphics rendering chip details. This ensures the benchmark tables remain clear and easily readable on both standard mobile phones and wide desktop screens.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Furthermore, we log average connection latency and packet load times. If our system detects slow network routes, it automatically compresses tech graphics to ensure you receive specifications without frustrating latency.
            </p>
          </section>

          {/* Section 6: Browser Information */}
          <section id="browser-info" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Globe className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                06. Browser Information
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Our server and caching systems adapt content feeds to match browser capabilities and parse layout scripts smoothly without breaking.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              The platform gathers browser markers including user-agent strings, layout rendering engines, active extension features (like dark-mode overrides), and cookie acceptance protocols. This diagnostics process checks for cross-origin compliance, blocking injection attacks.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              This browser-level analysis also prevents rendering glitches. If automated scrapers or suspicious user-agents trigger rapid diagnostic alerts, our protection shields block access to safeguard resources for human readers.
            </p>
          </section>

          {/* Section 7: Cookies Policy */}
          <section id="cookies-policy" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Settings className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                07. Cookies Policy
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Cookies are small alphanumeric files transferred to your computer’s local drive that store preference data, letting you navigate pages efficiently.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Our cookies handle essential platform behaviors, including saving your selected smartphone brands, preserving filters, and keeping login configurations responsive. Without these temporary tokens, interactive comparison layouts would reset every time you reload.
            </p>
            <p className="text-zinc-455 leading-relaxed text-sm md:text-base">
              You can instruct your browser to systematically reject all cookies or notify you when a cookie is placed. However, disabling technical cookies may limit access to specific administrative sections or preference matrices on AI Dellex.
            </p>
            <div className="bg-zinc-900/30 border border-white/5 rounded-xl p-5 space-y-3">
              <span className="text-white font-mono text-xs font-bold uppercase block">Core Cookie Categories</span>
              <p className="text-xs text-zinc-400 leading-relaxed font-mono text-[10px]">
                - Essential Cookies: Used for admin panels and layout structural stability.<br />
                - Preference Cookies: Saves comparison criteria (e.g., iPhone vs. Samsung comparison metrics).<br />
                - Promo Cookies: Standard advertising session tokens deployed via secure partners.
              </p>
            </div>
          </section>

          {/* Section 8: Analytics & Tracking Technologies */}
          <section id="analytics-tech" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <LineChart className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                08. Analytics & Tracking Technologies
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              We track reader behavior anonymously using secure analytics platforms to discover what technical reviews, guides, or specifications are most helpful.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              These tracking loops employ clear graphics, secure cookie identifiers, and browser parameters. By evaluating global navigation pathways, our software spots broken redirect links and enhances total loading efficiency.
            </p>
            <p className="text-zinc-455 leading-relaxed text-sm md:text-base">
              Analytical tracking is strictly limited to behavior diagnostics. We never associate these statistics with physical identities, ensuring your reading sessions remain entirely private and secure.
            </p>
          </section>

          {/* Section 9: Google Analytics Usage */}
          <section id="google-analytics" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Compass className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                09. Google Analytics Usage
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex uses Google Analytics, an industrial-grade service developed by Google LLC, to calculate general reader telemetry and locate traffic sources.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Google collects cookies, client IDs, and IP signals to aggregate data in anonymous dashboards. In compliance with strict standards, Google Analytics on our site has IP anonymization active by default.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              If you wish to prevent Google Analytics from processing your browsing data, you can download and install the official <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">Google Analytics Opt-out Browser Add-on</a>.
            </p>
          </section>

          {/* Section 10: Google AdSense Policy */}
          <section id="google-adsense" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <DollarSign className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                10. Google AdSense Policy
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              To support our extensive research on consumer electronics, AI Dellex contains promotional placements served by Google AdSense. Google requires strict policies of its publishers to handle ad distribution of cookies.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Google uses cookies to serve ads based on your previous visits to AI Dellex and other sites. In particular, the use of advertising cookies enables Google and its partners to serve personalized promotions to our readers.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              You can easily opt out of personalized advertising by visiting Google's official <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">Ad Settings page</a>.
            </p>
          </section>

          {/* Section 11: Third-Party Advertising */}
          <section id="third-party-adv" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Users className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                11. Third-Party Advertising
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              We may partner with other third-party programmatic ad networks and bidding exchangers to display relevant advertisements across AI Dellex.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              These external ad networks use automated technology to send the browser ads and links that appear directly on our pages. They dynamically detect your current location parameters to keep promotions contextual.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Please note that AI Dellex has zero control over the cookie matrices deployed by these programmatic networks. We never transmit names or emails to these bidding partners under any circumstances.
            </p>
          </section>

          {/* Section 12: Personalized Ads */}
          <section id="personalized-ads" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <TrendingUp className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                12. Personalized Ads
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Personalized ads help connect you with tech products, spec spreadsheets, or mobile devices that actually match your practical interests, such as budget laptops or wearable tech.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              This personalization is governed entirely by behavioral identifiers monitored across safe external partner connections. For example, search histories on smartphone benchmarks may trigger smartphone deals in banner blocks.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              If you prefer non-personalized advertising, you can opt out of third-party vendors' use of cookies for personalized advertising by visiting the <a href="https://optout.aboutads.info" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">DAA Opt-Out Portal</a>.
            </p>
          </section>

          {/* Section 13: Advertising Cookies */}
          <section id="advertising-cookies" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Settings className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                13. Advertising Cookies
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Advertising cookies are placed in your browser when you view promotional banners. They prevent you from seeing the same advertisement repeatedly.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              These identifiers register metrics like total views, frequency caps, and click ratios, allowing networks to deliver balanced advertisements.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              You can easily clear advertising cookies from your local cache using standard cookie options in your web browser settings.
            </p>
          </section>

          {/* Section 14: Affiliate Links Disclosure */}
          <section id="affiliate-disclosure" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Layers className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                14. Affiliate Links Disclosure
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              We participate in reward, referral, and electronic affiliate marketing platforms to sustain our extensive lab and device purchase requirements for physical testing.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              If you click on certain purchasing links leading to trusted e-commerce stores (like Amazon), we may secure a small commission percentage at absolutely zero extra cost to you.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Our review transparency remains perfectly intact. We recommend products based on verified hardware scoring, benchmark records, and physical testing, completely unaffected by affiliate partnerships.
            </p>
          </section>

          {/* Section 15: Cryptocurrency Content Disclaimer */}
          <section id="crypto-disclaimer" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Coins className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                15. Cryptocurrency Content Disclaimer
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              De-centralized financial networks, coin reviews, digital assets, and cryptocurrency markets are extremely speculative and highly volatile.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              All cryptocurrency analysis, token reviews, blockchain evaluations, and financial news items shared across AI Dellex represent technical education rather than certified investment recommendation.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Digital asset conditions can shift drastically in seconds. We strongly advice readers to conduct careful double-research and speak with a licensed financial authority before executing any financial trades.
            </p>
          </section>

          {/* Section 16: Product Review Disclaimer */}
          <section id="product-review-disclaimer" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <CheckCircle2 className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                16. Product Review Disclaimer
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              We provide objective, high-fidelity comparisons of smartphones, notebooks, wearables, smartwatches, and earbuds. Our scores analyze physical parameters, benchmark metrics, and market consensus.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Each spec review represents the features verified on the date the article was officially published. Manufacturers frequently update firmware which can alter camera calibrations or operational speed profiles.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              While we make every effort to maintain correct pricing sheets and screen dimensions, retail models can differ. Double-verify raw specifications with specific sellers before buying hardware.
            </p>
          </section>

          {/* Section 17: How We Use Collected Information */}
          <section id="how-we-use-info" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Settings className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                17. How We Use Collected Information
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Any information we gather is processed transparently to support an optimized, extremely responsive technical news directory on AI Dellex.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Specifically, we utilize technical browser feedback to resolve mobile rendering errors and cache intensive data payloads. This keeps article transitions smooth.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              User emails are handled solely to dispatch newsletters or answer your feedback tickets. We enforce automatic filters to block server exploits and malicious scrapers from depleting data bandwidth.
            </p>
          </section>

          {/* Section 18: Email Communication */}
          <section id="email-communication" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Mail className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                18. Email Communication
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              When readers subscribe to the AI Dellex dispatch feed or download buying guides, they receive information on the latest smartphones, tech releases, and cryptocurrencies.
            </p>
            <p className="text-zinc-448 text-sm leading-relaxed">
              Our email distribution networks employ double opt-in verification structures, ensuring that mail boxes are never populated with unsolicited spam reports.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              You can instantly drop out of newsletter subscriptions at any moment. Simply trigger the unsubscribe links attached to our official digital letters.
            </p>
          </section>

          {/* Section 19: Contact Forms */}
          <section id="contact-forms" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Send className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                19. Contact Forms
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Our contact forms provide a direct, highly secure bridge for readers to forward tech corrections, feedback notes, and corporate advertising inquiries to the AI Dellex team.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Inputs provided through these sheets are parsed directly over secure SSL/TLS channels, keeping names and message structures shielded from interceptors.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Submissions are deleted as soon as your specific inquiry ticket reaches full resolution. We do not recycle message logs to train promotional engines.
            </p>
          </section>

          {/* Section 20: User Comments & Feedback */}
          <section id="user-comments" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <MessageSquare className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                20. User Comments & Feedback
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Discussions under review articles on smartphones, laptops, or crypto allow readers to share first-hand experiences, forming a reliable tech community.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              When you post opinions on benchmark outputs, our local database registers the comment strings, your visible handle, and the precise submission timestamp.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              To defend our community against malicious links, comments filter automatically through safety scripts. Never post private account access keys inside open public forums.
            </p>
          </section>

          {/* Section 21: Data Storage & Security */}
          <section id="data-storage-security" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Terminal className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                21. Data Storage & Security
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Your security is a baseline standard for AI Dellex. Any information we process is stored securely across high-performance, sandboxed cloud storage networks.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Our file assets and database nodes are distributed over remote, protected nodes. Only authenticated administrators can log into the editing consoles, shielding records from bad actors.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Our security systems are maintained proactively. Security loops test database endpoints every cycle to guard against vulnerabilities.
            </p>
          </section>

          {/* Section 22: Data Protection Measures */}
          <section id="data-protection" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Cpu className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                22. Data Protection Measures
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              We protect our database architectures by deploying strict firewalls, hashing techniques, and automated administrative checks.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              AI Dellex utilizes modern TLS 1.3 protocol encryption layers across all domains to prevent network interception of user queries. Additionally, we enforce regular software updates and secure admin portals to block brute-force directory indexing.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Our team runs monthly automated vulnerability checks across our server infrastructure. This allows us to intercept potential hardware security flaws before they can pose any genuine operational risk to our systems.
            </p>
          </section>

          {/* Section 23: Children's Privacy */}
          <section id="children-privacy" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <AlertCircle className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                23. Children's Privacy
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex addresses tech news, specifications, and device reviews for broad audiences. We do not design our interfaces for, or target, children under the age of 13.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              In absolute compliance with the United States Children’s Online Privacy Protection Act (COPPA), we never knowingly request or gather personal information from children under 13 years of age.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              If a parent or legal guardian discovers that their child has accidentally registered with our newsletter dispatcher, contact our support team immediately to execute a priority database wipe.
            </p>
          </section>

          {/* Section 24: International Users */}
          <section id="international-users" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Globe className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                24. International Users
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex operates on servers situated primarily in the United States and global edge CDNs. Readers visiting from outside are advised that data transfers are processed overseas.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              By continuing to use our smartphone specs, comparison tables, and cryptocurrency updates, you permit the global routing of anonymous browser parameters.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              We align our cross-border diagnostic flows with international protection schemas. This guarantees equivalent safety levels regardless of your physical region.
            </p>
          </section>

          {/* Section 25: Third-Party Websites & External Links */}
          <section id="third-party-websites" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <ArrowUpRight className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                25. Third-Party Websites & External Links
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Our tech articles and comparison sheets direct readers to retail shops, cryptocurrency platforms, and brand websites via external links.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              These external sites maintain independent tracking routines and cookie setups. AI Dellex does not verify or oversee their local parameters and takes no liability for external actions.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              We strongly advise readers to inspect the privacy guidelines of any third-party portal they choose to enter before supplying sensitive credentials.
            </p>
          </section>

          {/* Section 26: Embedded Content */}
          <section id="embedded-content" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Code className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                26. Embedded Content
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Some articles may feature embedded digital assets directly from external websites, such as tech review clips, benchmark charts, or tweet threads.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Embedded blocks operate exactly as if you were visiting the host service directly. These external entities may deploy tracking cookies and gather telemetry about your interaction with the iframe.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              We suggest readers log out of general social media networks if they wish to block embedded widgets from tracking page views on AI Dellex.
            </p>
          </section>

          {/* Section 27: Social Media Integrations */}
          <section id="social-integrations" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Users className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                27. Social Media Integrations
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex features social share buttons and pixel triggers that allow you to post our buying guides directly to your favorite networks.
            </p>
            <p className="text-zinc-448 text-sm leading-relaxed">
              Dynamic social modules from services like YouTube or Pinterest may check cookie records on your device to keep shares logged in.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Because these scripts run client-side, they route straight to social servers. We do not record your social credentials inside our local databases.
            </p>
          </section>

          {/* Section 28: User Rights */}
          <section id="user-rights" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Brain className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                28. User Rights
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex believes in personal sovereignty over data. Every user has structural rights regarding their data, regardless of location.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Under these rights, you are fully authorized to request copy folders showing all data we have gathered about your active session, update incorrect records, or object to general analytical monitoring.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              We are committed to processing data requests within standard legal time frames, completely free of charge, to keep your user sovereignty fully protected.
            </p>
            <div className="bg-cyan-950/20 border border-cyan-500/20 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs text-cyan-400 font-bold uppercase">
                <Check className="h-4 w-4" />
                Your User Rights Panel
              </div>
              <ul className="list-disc list-inside space-y-2 pl-2 text-xs text-zinc-400 font-mono text-[10px]">
                <li><strong>Right to Retrieve:</strong> Request a clear file report of variables we have cataloged.</li>
                <li><strong>Right to Amend:</strong> Easily petition to correct flawed info listings.</li>
                <li><strong>Right to Delete:</strong> Instruct our servers to clean your personal records immediately.</li>
              </ul>
            </div>
          </section>

          {/* Section 29: GDPR Compliance */}
          <section id="gdpr-compliance" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Shield className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                29. GDPR Compliance
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              If you visit our portal from within the European Economic Area (EEA), your interactions are regulated by the General Data Protection Regulation (GDPR).
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              We process EU client data strictly on legal grounds, such as when you volunteer explicit consent or when processing is vital to patch server exploits and block spam.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              You maintain the absolute right to restrict monitoring, request data portability files, or withdraw consent. To execute these data privileges, click the button below to reach our support desk easily.
            </p>
            <div className="bg-cyan-950/30 border border-cyan-500/20 rounded-xl p-5 space-y-3">
              <span className="text-white font-mono text-xs font-bold uppercase block">GDPR Officer Representative</span>
              <p className="text-xs text-zinc-450 leading-relaxed mb-1">
                EEA residents can request access, portability, or complete data erasure from our Data Protection Officer channels.
              </p>
              <Link href="/contact" className="inline-flex items-center gap-2 px-4 py-2 text-xs bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/30 text-cyan-400 font-semibold rounded-xl transition-all cursor-pointer">
                <Send className="h-3 w-3" /> Contact Our DPO Team
              </Link>
            </div>
          </section>

          {/* Section 30: CCPA Compliance */}
          <section id="ccpa-compliance" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Shield className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                30. CCPA Compliance
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              California residents have unique rights under the California Consumer Privacy Act (CCPA) regarding how their data is handled.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              California readers can demand clear disclosures listing collected data points, request database deletion, and instruct us to stop any data trading. AI Dellex does not sell your personal data.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              We guarantee you will not face discrimination or reduced site features for exercising your CCPA rights, preserving an equitable reading environment for everyone.
            </p>
          </section>

          {/* Section 31: Data Retention Policy */}
          <section id="data-retention" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Layers className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                31. Data Retention Policy
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              We retain personal data files strictly for the duration required to satisfy the diagnostic or communication purpose they were gathered for.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Standard server diagnostic caches are wiped automatically after 90 days, while newsletter paths remain active until you trigger an explicit opt-out.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Once retention windows close, variables are physically scrubbed or anonymized thoroughly to ensure they can never be resolved back into personal elements.
            </p>
            <table className="w-full border-collapse border border-white/5 text-[11px] font-mono rounded-lg overflow-hidden bg-zinc-950/30">
              <thead>
                <tr className="bg-white/5 text-white">
                  <th className="border border-white/5 p-2 text-left">Data Category</th>
                  <th className="border border-white/5 p-2 text-left">Retention Window</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-white/5 p-2">Server Diagnostics</td>
                  <td className="border border-white/5 p-2">90 Days</td>
                </tr>
                <tr>
                  <td className="border border-white/5 p-2">Contact Tickets</td>
                  <td className="border border-white/5 p-2">180 Days</td>
                </tr>
                <tr>
                  <td className="border border-white/5 p-2">Email Dispatches</td>
                  <td className="border border-white/5 p-2">Until Unsubscribe</td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Section 32: Security Limitations */}
          <section id="security-limitations" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <AlertTriangle className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                32. Security Limitations
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Although we take top security measures to defend our databases, no electronic transmission method is 100% impenetrable.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Therefore, we cannot promise absolute database security against targeted, state-level network intrusions. We continuously harden our firewalls to minimize risk.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              If an operational data breach should ever affect user parameters, we are committed to distributing warnings within 72 hours under priority notifications codes.
            </p>
          </section>

          {/* Section 33: Consent Policy */}
          <section id="consent-policy" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <CheckCircle2 className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                33. Consent Policy
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              By accessing pages or viewing smartphone comparison tools on AI Dellex, you formally indicate full, unforced consent to this Privacy Policy.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Our scripts scan device orientations to keep comparison layouts beautiful. Understanding this interaction model constitutes part of standard system consent parameters.
            </p>
            <p className="text-zinc-455 leading-relaxed text-sm md:text-base">
              If you do not agree with any of the data capture methods described in this document, please stop using AI Dellex. Continued usage constitutes absolute consent to our privacy practices.
            </p>
          </section>

          {/* Section 34: Changes To Privacy Policy */}
          <section id="changes-policy" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <RefreshCw className="h-5 w-5 text-cyan-400 animation-spin-slow" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                34. Changes To Privacy Policy
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex reserves the right to revise this Privacy Policy periodically as tracking rules, AdSense policies, or technology sectors evolve.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              When updates occur, we modify the date stamps on our headers to provide immediate visual notification of changed rules. We do not distribute separate letters for non-material revisions.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              We highly recommend visiting this page regularly to keep yourself informed on how we preserve your connection and smartphone comparison history parameters.
            </p>
          </section>

          {/* Section 35: Contact Information */}
          <section id="contact-info" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Mail className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                35. Contact Information
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              If you have any questions or requests regarding your data, please contact the AI Dellex team.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Our support operators monitor message logs to handle security requests efficiently. If you prefer typing an online sheet instead of direct mail, you can reach our interactive terminal.
            </p>
            <div className="bg-zinc-900/20 border border-white/5 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-mono text-[12px]">
                <div>
                  <span className="text-zinc-500 block mb-1">Official Legal Channel</span>
                  <a href="mailto:usearningofficial@gmail.com" className="text-cyan-400 hover:underline">usearningofficial@gmail.com</a>
                </div>
                <div>
                  <span className="text-zinc-500 block mb-1">Response SLA Window</span>
                  <span className="text-white">48 Standard Business Hours</span>
                </div>
              </div>
              <div className="border-t border-white/5 pt-4">
                <Link href="/contact" className="inline-flex items-center gap-2 px-4 py-2 text-xs bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/30 text-cyan-400 font-semibold rounded-xl transition-all cursor-pointer">
                  Go to Contact Form <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </section>

          {/* Section 36: Final Transparency Statement */}
          <section id="transparency-statement" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Sparkles className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                36. Final Transparency Statement
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Your trust is the absolute cornerstone of AI Dellex’s editorial integrity and operational code.
            </p>
            <p className="text-zinc-448 text-sm leading-relaxed">
              Our commitment is to deliver independent device testing results, launch timelines, specs indices, blockchain trends, and smartphone articles without compromises, backed by safe processing steps.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base mb-6">
              Our team believes technical tracking must respect consumer boundaries. Keeping your browsing data fully guarded represents a baseline principle of our network design code.
            </p>
            <div className="border border-cyan-500/30 bg-cyan-900/10 rounded-2xl p-6 text-center space-y-3">
              <p className="text-sm italic text-cyan-300 font-display">
                "Transparency is not a feature; it is our foundation."
              </p>
              <p className="text-xs font-mono text-zinc-500">
                — The Editorial Team at AI Dellex
              </p>
            </div>
          </section>

        </div>

      </div>
    </div>
  );
}

/* 2. TERMS OF AGREEMENT VIEW */
export function TermsPage({ isEditMode = false, activeElementId = null, onSelectElement, customizations }: PageProps) {
  const [activeSection, setActiveSection] = useState('acceptance');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Define the table of contents sections
  const sections = [
    { id: 'acceptance', label: '01. Terms Acceptance' },
    { id: 'intellectual-property', label: '02. Intellectual Property' },
    { id: 'acceptable-use', label: '03. Acceptable Use' },
    { id: 'benchmark-calibrations', label: '04. Benchmark Disclaimers' },
    { id: 'user-forums', label: '05. Comments & Conduct' },
    { id: 'administrative-security', label: '06. Security & SSL/TLS' },
    { id: 'google-adsense', label: '07. AdSense & Cookies' },
    { id: 'affiliate-disclosure', label: '08. Affiliate Programs' },
    { id: 'crypto-disclaimers', label: '09. Cryptocurrency Advisory' },
    { id: 'liability-limits', label: '10. Limitation of Liability' },
    { id: 'external-links', label: '11. Outbound Connections' },
    { id: 'personal-data-consent', label: '12. Data Privacy Integration' },
    { id: 'gdpr-intl-compliance', label: '13. GDPR & CCPA Covenants' },
    { id: 'governing-law', label: '14. Governing Law' },
    { id: 'term-terminations', label: '15. Term Terminations' },
    { id: 'indemnification-clause', label: '16. Indemnification' },
    { id: 'policy-modifications', label: '17. Policy Modifications' },
    { id: 'contact-support', label: '18. Contact & Business Support' },
    { id: 'transparency-integrity', label: '19. Editorial Guarantee' }
  ];

  const handleScrollToSection = (id: string) => {
    setActiveSection(id);
    setIsMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      const headerOffset = 185;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  // Auto detect active section based on scroll position
  useEffect(() => {
    const handleScroll = () => {
      let currentSection = sections[0].id;
      const scrollPosition = window.scrollY + 200; // buffer offset

      for (const sect of sections) {
        const element = document.getElementById(sect.id);
        if (element) {
          const top = element.offsetTop;
          if (scrollPosition >= top) {
            currentSection = sect.id;
          }
        }
      }
      setActiveSection(currentSection);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-16 text-zinc-300 font-sans">
      
      {/* 1. Header Section */}
      <div className="space-y-6 text-center max-w-4xl mx-auto mb-12 select-none">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-950/60 border border-purple-500/30 text-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.15)] animate-pulse">
          <FileText className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display font-bold text-3xl sm:text-4xl md:text-6xl text-white tracking-tight">
            Terms & Conditions
          </h1>
          <p className="font-mono text-xs text-purple-400 uppercase tracking-widest font-semibold">
            Last Updated & Verified: May 30, 2026
          </p>
        </div>
        <p className="text-zinc-400 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
          Welcome to the formal system covenants, software agreements, and media licenses of <span className="text-white font-semibold">AI Dellex</span> (<a href="https://aidellex.netlify.app" target="_blank" rel="noopener noreferrer" className="hover:text-purple-400 transition-colors underline decoration-purple-500/30">https://aidellex.netlify.app</a>). These Terms & Conditions outline the rules, restrictions, and compliance boundaries governing your interactive sessions on our consumer electronics reviews portal.
        </p>
      </div>

      {/* Mobile Sticky Section Menu */}
      <div className="lg:hidden sticky top-16 z-30 bg-zinc-950/95 border border-zinc-900 rounded-xl p-3 mb-6 shadow-xl backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-zinc-400 uppercase tracking-wide">
            Reading Module: <span className="text-purple-400 font-semibold">{sections.find(s => s.id === activeSection)?.label}</span>
          </span>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="px-2.5 py-1 text-xs bg-purple-950 border border-purple-500/30 text-purple-300 rounded hover:bg-purple-900/40 transition-colors"
          >
            Show Sections
          </button>
        </div>
        
        {isMobileMenuOpen && (
          <div className="mt-3 max-h-60 overflow-y-auto divide-y divide-zinc-900/60 font-mono text-xs">
            {sections.map((sect) => (
              <button
                key={sect.id}
                onClick={() => handleScrollToSection(sect.id)}
                className={`w-full text-left py-2 px-1 focus:outline-none transition-colors ${
                  activeSection === sect.id ? 'text-purple-400 bg-purple-500/5 font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {sect.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Grid Layout containing Sticky Sidebar ToC + Section Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 md:gap-12 items-start">
        
        {/* Sticky Desktop Sidebar ToC */}
        <div className="hidden lg:block sticky top-24 max-h-[80vh] overflow-y-auto border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl p-5 space-y-4 shadow-[0_4px_30px_rgba(0,0,0,0.4)] custom-scrollbar">
          <h2 className="font-display font-semibold text-sm text-white tracking-wider uppercase border-b border-white/5 pb-2">
            Agreement Indices
          </h2>
          <nav className="space-y-1.5 font-mono text-[11px] leading-relaxed">
            {sections.map((sect) => (
              <button
                key={sect.id}
                onClick={() => handleScrollToSection(sect.id)}
                className={`w-full text-left py-1.5 px-2 rounded-lg transition-all flex items-center gap-2 hover:bg-white/5 border ${
                  activeSection === sect.id 
                    ? 'text-purple-400 bg-purple-500/5 border-purple-500/20 font-medium' 
                    : 'text-zinc-500 hover:text-zinc-300 border-transparent'
                }`}
              >
                <span className={`h-1 w-1 rounded-full ${activeSection === sect.id ? 'bg-purple-400' : 'bg-transparent'}`} />
                {sect.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Portal */}
        <div className="lg:col-span-3 space-y-12 md:space-y-20">

          {/* Section 1: Introduction & Acceptance of Terms */}
          <section id="acceptance" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <FileText className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                01. Terms Acceptance & Binding Agreement
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              By accessing, browsing, reading, or interacting with the technical evaluation tables, smartphone specifications, and laptop comparisons hosted on AI Dellex, you formally acknowledge that you have read, understood, and agreed to be legally bound by these Terms & Conditions.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              These regulations form a complete binding covenant between you and the administration of AI Dellex. If you disagree with any portion of these digital rules, you must immediately terminate your active browsing session and disconnect from our CDN edge routes.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Whether you are an individual tech researcher, speculative cryptocurrency enthusiast, or general consumer exploring pricing spreadsheets, your continued presence constitutes irrevocable assent to these operational protocols.
            </p>
          </section>

          {/* Section 2: Intellectual Property Rights */}
          <section id="intellectual-property" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Award className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                02. Intellectual Property & Brand Covenant
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              All proprietary content displayed across this website—including smartphone benchmark graphics, custom laptop comparison sliders, proprietary text reviews, design layout templates, graphical buttons, cyber aesthetics, and compiled code files—is the exclusive property of AI Dellex and is protected by international copyright laws.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              You are strictly forbidden from copying, reproducing, republishing, scrapingly exporting, or distributing our testing data and spec sheets without securing prior, written authorization from our central management.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Non-commercial, standard reading and social sharing of our articles through official share buttons is welcomed, provided that clear attribute tags and direct hyperlinked tracks pointing back to AI Dellex are preserved.
            </p>
          </section>

          {/* Section 3: Acceptable Use Standard */}
          <section id="acceptable-use" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <CheckCircle2 className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                03. Acceptable Use Standard
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              To keep our platform secure, responsive, and available for thousands of regular humany readers, all users pledge to maintain a standard of respectful, logical interaction.
            </p>
            <p className="text-zinc-448 text-sm leading-relaxed font-mono text-[11px] bg-zinc-900/40 p-4 border border-zinc-800 rounded-xl space-y-1">
              <span className="text-white block font-bold mb-2">PROHIBITED TRANSIT OPERATIONS:</span>
              - Deploying automated scrapers, crawlers, or extraction spiders to drain our database assets.<br />
              - Initiating denial-of-service (DDoS) requests or stress-testing our Cloud Run routes.<br />
              - Planting malicious scripts, cross-site frame injections, or database exploit payloads.<br />
              - Re-transmitting or republishing our specialized hardware formulas on competitive commercial indexes.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Any activities that degrade the server capacity or interfere with the comfortable reading interfaces of other visitors will result in immediate firewall blocking.
            </p>
          </section>

          {/* Section 4: Device Benchmarks & Specification Calibration */}
          <section id="benchmark-calibrations" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Smartphone className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                04. Smartphone & Laptop Benchmarks calibration
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Our website provides state-of-the-art tech articles, smartphone benchmark rankings, pricing guides, and specifications updated dynamically when published. Each tech review or cryptocurrency news log reflects verified physical properties, launch parameters, and testing metrics captured on that specific date.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              However, consumer electronics are highly dynamic. Device manufacturers frequently release OTA updates, kernel upgrades, or camera firmware changes that can drastically alter phone performance, battery lifetimes, and benchmark scores compared to our physical laboratory findings.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Therefore, AI Dellex does not warrant that specifications, charging speeds, or panel brightness indexes are completely error-free or perfectly match active retail inventory. Always verify physical specs with vendors prior to executing transactions.
            </p>
          </section>

          {/* Section 5: User Comments, Feedback & Communities */}
          <section id="user-forums" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <MessageSquare className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                05. User Comments, Feedback & Communities
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex provides comment spaces beneath tech reviews and specifications to foster open, objective, and analytical tech conversations among smartphone enthusiasts.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              When you post opinions on benchmark outputs, you grant us an open-ended, royalty-free, worldwide license to display, index, moderate, and reference your inputs. We do not tolerate hate text, promo links, or adult vocabulary.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Comments pass through automated filters. If our scripts flag abusive strings, they are queued for instant erasure. We are not responsible or liable for any advice posted by third-party commenters.
            </p>
          </section>

          {/* Section 6: System Security & Administrative Intrusion Policies */}
          <section id="administrative-security" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Terminal className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                06. System Protection & SSL/TLS Standards
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Your network security is a primary consideration. To explain clearly in native English: <span className="text-white font-semibold">what is SSL and TLS?</span>
            </p>
            <div className="bg-purple-950/20 border border-purple-500/20 rounded-2xl p-6 space-y-4">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-purple-900/30 rounded-xl text-purple-400 border border-purple-500/20 shrink-0">
                  <Shield className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <span className="text-white font-mono text-xs font-bold uppercase block tracking-wider">UNDERSTANDING SECURE TRANSIT (SSL/TLS):</span>
                  <p className="text-xs text-purple-300 leading-relaxed">
                    <strong>SSL (Secure Sockets Layer)</strong> and its advanced successor, <strong>TLS (Transport Layer Security)</strong>, are standard cryptographic protocols that establish heavily encrypted, completely private tunnels directly between your browser and the AI Dellex servers.
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    By enforcing <strong>TLS 1.3 encryption</strong>, we ensure that whenever you write a comment, fill our contact ticket spreadsheets, or configure your device preferences, every data packet is transformed into secure, unreadable cipher text. This blocks any bad actors, internet service providers, or routers from intercepting, sniffing, or reading your personal inputs.
                  </p>
                </div>
              </div>
            </div>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Consequently, any hostile attempts to bypass our security layers, test vulnerability patterns, or access our admin panel subroutines (specifically `/ADMIN-financerevealex`) will immediately trigger localized firewall security locks.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Attempts to brute-force security controls or dump databases are actively scanned. AI Dellex refers malicious intrusion attempts directly to specialized network protection channels for permanent, cross-border IP blocking.
            </p>
          </section>

          {/* Section 7: Google AdSense & Publisher Regulations */}
          <section id="google-adsense" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <DollarSign className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                07. Google AdSense & Publisher Conduct Compliance
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              To fund our hardware research and maintain high-fidelity comparison databases free of cost to readers, AI Dellex participates in the programmatic Google AdSense advertising program.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Google uses specialized advertising cookies (such as double-click tokens) to display relevant, safe promotions based on your previous visits to AI Dellex and other websites. By utilizing our portal, you permit these programmatic frames.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              You can opt out of personalized programmatic ad structures anytime by updating of your configuration inside the official <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">Google Ad Settings Matrix</a> or blocking promo cookie files in browser parameters.
            </p>
          </section>

          {/* Section 8: Affiliate Programs & Product Referral Links */}
          <section id="affiliate-disclosure" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Zap className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                08. Affiliate Programs & Product Referral Standards
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              In complete alignment with modern publisher transparency, AI Dellex discloses that our buying guides and smartphone spec tables contain electronic outbound affiliate tracks (e.g., Amazon Associates or specialized retail stores).
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              If readers trigger these comparison redirects to complete a electronics purchase, AI Dellex secures a microscopic financial referral fee. This transaction places absolutely zero extra cost on your shopping ticket.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Our review transparency remains perfectly intact. We recommend products based on verified hardware scoring, benchmark records, and physical testing, completely unaffected by affiliate partnerships. We never write positive reviews solely to attract commissions.
            </p>
          </section>

          {/* Section 9: Cryptocurrency & Investment Asset Advisory */}
          <section id="crypto-disclaimers" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Coins className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                09. Cryptocurrency & Investment Asset Advisory
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              All cryptocurrency analysis, token reviews, blockchain evaluations, and financial news items shared across AI Dellex represent technical education rather than certified investment recommendation.
            </p>
            <p className="text-zinc-448 text-sm leading-relaxed">
              Our platform does not provide SEC-licensed investment advisory services or portfolio management recommendations in any form. Under no circumstances should token specs or price histories be treated as broker guidance.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Cryptocurrency markets represent highly speculative, extremely volatile financial zones. AI Dellex assumes absolutely zero responsibility for any changes in your financial assets or individual trading results.
            </p>
          </section>

          {/* Section 10: Liability Limits & Real-Time Specifications */}
          <section id="liability-limits" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <AlertTriangle className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                10. Limitation of Liability & Physical Device Testing
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              To the maximum extent permitted under applicable regional laws, the editorial team, authors, and operators of AI Dellex are not liable for any direct, indirect, incidental, speculative, or consequential damages resulting from your use of this platform.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              This includes, but is not limited to, physical device purchasing mistakes, display screen fractures, battery performance degradation, lost investments, software thermal throttles, or data errors resulting from software glitches.
            </p>
            <p className="text-zinc-455 leading-relaxed text-sm md:text-base">
              We provide the articles, spreadsheets, comparison graphics, and mobile stats on an "AS IS" and "AS AVAILABLE" basis, without warranties or guarantees of any kind, either express or implied.
            </p>
          </section>

          {/* Section 11: Third-Party Websites & External Hyperlinks */}
          <section id="external-links" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Globe className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                11. Third-Party Web Portals & Outer Connections
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex articles frequently contain outbound hyperlinks leading to external brand sites, retail marketplaces, spec sheets, YouTube unboxings, and crypto tracking tools.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              These external sites maintain independent tracking routines and cookie setups. AI Dellex does not verify or oversee their local parameters and takes no liability for external actions.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              If you visit any outer URL, please inspect their legal rules and data protection measures before providing passwords or details, as their compliance parameters are completely outside our network boundary.
            </p>
          </section>

          {/* Section 12: Data Privacy Integration & User Consents */}
          <section id="personal-data-consent" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Layers className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                12. Data Privacy Integration & User Consents
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Your interaction with digital specs on our portal is governed. We capture structural metadata—including display dimensions, operating system tags, and locale indices—to fit our comparisons to your display instantly.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Any personal markers you voluntarily provide on AI Dellex, including email addresses or feedback comments, pass straight into encrypted datastores protected by secure keys.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              To read the extensive processing parameters regarding how we safeguard your session metadata, please consult our unified <Link href="/privacy" className="text-purple-400 hover:underline underline-offset-2">Privacy Policy</Link>.
            </p>
          </section>

          {/* Section 13: GDPR, CCPA & Cross-Border Sovereign Safeguards */}
          <section id="gdpr-intl-compliance" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Shield className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                13. GDPR & CCPA Right Alignments
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex aligns standard services with strict European Union GDPR and Californian CCPA compliance guidelines to protect reader data sovereignty universally.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              No matter what region of the world you browse from, you are fully authorized to query our data channels, request erasure of commented handles, and object to tracking modules.
            </p>
            <div className="bg-purple-950/20 border border-purple-500/20 rounded-xl p-5 space-y-3">
              <span className="text-white font-mono text-xs font-bold uppercase block">Executing User Sovereignty rights</span>
              <p className="text-xs text-zinc-400 leading-relaxed mb-1">
                If you qualify as an EU citizen or California resident and wish to request a database purge, simply trigger our support channels.
              </p>
              <Link href="/contact" className="inline-flex items-center gap-2 px-4 py-2 text-xs bg-purple-950 hover:bg-purple-900 border border-purple-500/30 text-purple-300 font-semibold rounded-xl transition-all cursor-pointer">
                <Send className="h-3 w-3" /> Contact Support Team
              </Link>
            </div>
          </section>

          {/* Section 14: Governing Law */}
          <section id="governing-law" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Globe className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                14. Governing Law & Local Jurisdiction
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              These Terms & Conditions are constructed, configured, and governed in strict compliance with the local laws and regulations of India and applicable international cyber legal structures.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              By continued connection, you irrevocably consent that any legal contentions, disputes, or administrative claims arising out of AI Dellex's specifications or articles will be filed exclusively in the courts situated locally.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              If any individual clause in these terms is deemed invalid by a certified judicial entity, the validity of all other remaining provisions will be preserved without interruption.
            </p>
          </section>

          {/* Section 15: Term Terminations */}
          <section id="term-terminations" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <X className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                15. Service Terminations & Access Suspension
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex reserves the right, with sole administrative discretion and without prior warning, to block your access to this platform or disable your comment permissions at any point.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Reasons for access termination include, but are not limited to, violating code boundaries, conducting database scraping attacks, using abusive language inside comment blocks, or attempting unauthorized admin checks.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Suspended users who attempt to bypass hardware firewall blocks using VPN routing coordinates are subject to automatic security lockdowns of their connection paths.
            </p>
          </section>

          {/* Section 16: Indemnification Clause */}
          <section id="indemnification-clause" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Shield className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                16. Indemnification Covenant
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              You agree to defend, indemnify, and hold harmless AI Dellex, its operators, editors, authors, and laboratory technicians from any operational liabilities, financial claims, and legal costs arising from your violation of these Terms.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              This indemnification includes any issues caused by your feedback comments, database scraping routines, or malicious system scripts injected through contact form routes.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              We reserve the right to assume exclusive, secure defense of any claim subject to indemnification by you, and you agree to cooperate fully with our legal representative channels.
            </p>
          </section>

          {/* Section 17: Policy Modifications */}
          <section id="policy-modifications" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <RefreshCw className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                17. Document Modifications & Periodic Tracking
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              AI Dellex reserves the right to modify or replace these Terms & Conditions periodically as security guidelines, Google publisher rules, or tech sectors shift.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Whenever modifications occur, our editorial team updates the "Last Updated" metadata badge on our header, providing an instant visual warning of altered covenants.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base">
              Your continued presence after we publish altered terms constitutes complete, unforced agreement to the newly calibrated operational rules.
            </p>
          </section>

          {/* Section 18: Contact Information & Corporate Support SLA */}
          <section id="contact-support" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Mail className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                18. Contact Information & Corporate Support SLA
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              If you require clarification on these Terms & Conditions, request licensing permits for smartphone specs, or intend to file a corporate advertising order, please contact us.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Our support team processes all tickets over secure, encrypted channels. If you prefer to submit detailed request parameters, visit our support terminal.
            </p>
            <div className="bg-zinc-900/20 border border-white/5 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-mono text-[12px]">
                <div>
                  <span className="text-zinc-500 block mb-1">Official Business & Support Mail</span>
                  <a href="mailto:usearningofficial@gmail.com" className="text-purple-400 hover:underline">usearningofficial@gmail.com</a>
                </div>
                <div>
                  <span className="text-zinc-500 block mb-1">Standard Support SLA</span>
                  <span className="text-white">48 Business Hours</span>
                </div>
              </div>
              <div className="border-t border-white/5 pt-4">
                <Link href="/contact" className="inline-flex items-center gap-2 px-4 py-2 text-xs bg-purple-950 hover:bg-purple-900 border border-purple-500/30 text-purple-300 font-semibold rounded-xl transition-all cursor-pointer">
                  Go to Contact Form <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </section>

          {/* Section 19: Final Covenants & Compliance Integrity */}
          <section id="transparency-integrity" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/5 pb-2">
              <Sparkles className="h-5 w-5 text-purple-400" />
              <h2 className="font-display font-medium text-xl md:text-2xl text-white">
                19. Corporate Integrity & Platform Guarantee
              </h2>
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Our team believes technical tracking must respect consumer boundaries. Providing clear, straightforward terms of service is part of protecting this commitment.
            </p>
            <p className="text-zinc-448 text-sm leading-relaxed">
              Our commitment is to deliver independent device testing results, launch timelines, specs indices, blockchain trends, and smartphone articles without compromises, backed by safe processing steps.
            </p>
            <p className="text-zinc-450 leading-relaxed text-sm md:text-base mb-6">
              Thank you for trusting AI Dellex as your sovereign technical guide in the shifting digital landscape. By clicking the button below, you can access the operational dashboard.
            </p>
            <div className="border border-purple-500/30 bg-purple-900/10 rounded-2xl p-6 text-center space-y-3 pb-6">
              <p className="text-sm italic text-purple-300 font-display">
                "Honesty, technology, and absolute alignment with our readers form our true north."
              </p>
              <p className="text-xs font-mono text-zinc-500">
                — Editorial Oversight Team at AI Dellex
              </p>
            </div>
          </section>

        </div>

      </div>
    </div>
  );
}

/* 3. PREMIUM STORY-DRIVEN ABOUT VIEW */
export function AboutPage({ isEditMode = false, activeElementId = null, onSelectElement, customizations }: PageProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-16 space-y-12 font-sans text-zinc-300">
      
      {/* 1. HERO HEADER SECTION */}
      <div className="space-y-4 text-center max-w-3xl mx-auto">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-950/40 border border-cyan-500/20 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
          <Globe className="h-7 w-7" />
        </div>
        <EditableNode
          id="about_title"
          defaultText="The Story of Aidellex"
          asComponent="h1"
          isEditMode={isEditMode}
          activeElementId={activeElementId}
          onSelectElement={onSelectElement}
          customizations={customizations}
          defaultClass="font-display font-black text-4xl sm:text-5xl md:text-6xl text-white tracking-tight leading-none"
        />
        <EditableNode
          id="about_sub"
          defaultText="Sovereign Intelligence Architecture & Future-Proof Signals"
          asComponent="p"
          isEditMode={isEditMode}
          activeElementId={activeElementId}
          onSelectElement={onSelectElement}
          customizations={customizations}
          defaultClass="font-mono text-xs text-cyan-400 uppercase tracking-widest font-bold"
        />
        <EditableNode
          id="about_intro"
          defaultText="We don't publish filler media, speculative rumors, or promotional clutter. We build highly curated cognitive pipelines, giving our readers a direct strategic edge in artificial intelligence, engineering, and digital capital."
          asComponent="p"
          isEditMode={isEditMode}
          activeElementId={activeElementId}
          onSelectElement={onSelectElement}
          customizations={customizations}
          defaultClass="text-zinc-400 text-sm md:text-base leading-relaxed"
        />
      </div>

      {/* 2. THE FOUNDATION MAP & FOUNDER SPOTLIGHT CARD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pt-4">
        
        {/* Left Hand: Founder Narrative & Roots */}
        <div className="lg:col-span-7 bg-[#07070a] border border-white/5 rounded-3xl p-6 md:p-8 space-y-6 flex flex-col justify-between hover:border-purple-500/10 transition-colors">
          <div className="space-y-4 text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-950/10 px-3 py-1 text-[10px] font-bold tracking-widest text-purple-400 uppercase">
              <Users className="h-3 w-3" />
              <span>VISIONARY GENESIS</span>
            </div>
            
            <EditableNode
              id="about_card_title"
              defaultText="Pioneered by Piyush Sharma"
              asComponent="h2"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="font-display font-bold text-2xl md:text-3xl text-white tracking-tight leading-tight"
            />
            
            <EditableNode
              id="about_card_p1"
              defaultText="Launched into operational status in early 2026, Aidellex was envisioned and bootstrapped from the ground up by its founder, Piyush Sharma."
              asComponent="p"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="text-sm md:text-base text-zinc-400 leading-relaxed"
            />
            
            <EditableNode
              id="about_card_p2"
              defaultText="Operating right from the central, historically rich city of Hinganghat, Maharashtra, India (IND), Piyush recognized a severe structural flaw in the global information supply chain: modern tech journalism was succumbing rapidly to speed over substance, and clicks over clarity."
              asComponent="p"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="text-sm md:text-base text-zinc-400 leading-relaxed"
            />

            <EditableNode
              id="about_card_p3"
              defaultText="What began as a single analytical terminal in Maharashtra has matured into a sovereign global network nodes, stripping away the hype and offering pure, concept-dense, practical pipelines. Each bulletin published is curated using rigorous empirical frameworks to ensure you receive verified telemetry."
              asComponent="p"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="text-sm text-zinc-400 leading-relaxed"
            />
          </div>

          <div className="pt-6 border-t border-white/5 flex flex-wrap items-center gap-6 justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-purple-600 to-cyan-500 p-[1px]">
                <div className="h-full w-full rounded-full bg-black flex items-center justify-center">
                  <span className="font-mono text-xs font-bold text-white">PS</span>
                </div>
              </div>
              <div className="text-left">
                <EditableNode
                  id="about_founder_name"
                  defaultText="Piyush Sharma"
                  asComponent="div"
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={onSelectElement}
                  customizations={customizations}
                  defaultClass="text-xs font-bold text-white"
                />
                <EditableNode
                  id="about_founder_role"
                  defaultText="Founder & Chief Architect"
                  asComponent="span"
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={onSelectElement}
                  customizations={customizations}
                  defaultClass="text-[10px] font-mono text-zinc-500 block"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
              <MapPin className="h-4 w-4 text-emerald-400 animate-bounce" />
              <div className="text-left leading-none">
                <div className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">Base Operations</div>
                <EditableNode
                  id="about_founder_country"
                  defaultText="Hinganghat, MH, India"
                  asComponent="div"
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={onSelectElement}
                  customizations={customizations}
                  defaultClass="text-xs font-bold text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Hand: Aesthetic Server Image with telemetry watermark */}
        <div className="lg:col-span-5 relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-[#09090c] flex flex-col justify-between p-6">
          <div className="absolute inset-0 z-0 opacity-40 pointer-events-none">
            <EditableNode
              id="about_concept_bg"
              asComponent="img"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="w-full h-full object-cover rounded-3xl"
              src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=700&q=80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-[#09090c]/20" />
          </div>

          <div className="relative z-10 space-y-2 text-left">
            <div className="h-8 w-8 rounded-lg bg-black/80 border border-white/10 flex items-center justify-center text-cyan-400">
              <Terminal className="h-4 w-4" />
            </div>
            <div className="font-mono text-[9px] text-cyan-300 tracking-wider">SECURE TELEMETRY NODE Active</div>
          </div>

          <div className="relative z-10 space-y-3 text-left pt-20">
            <EditableNode
              id="about_widget_title"
              defaultText="Global Reach. Local Roots."
              asComponent="div"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="font-display font-black text-xl text-white"
            />
            <EditableNode
              id="about_widget_p1"
              defaultText="From Hinganghat to global digital dashboards, we route real-time premium briefs covering decentralized revenue loops, physical computing nodes, and automated reasoning assets directly to your device."
              asComponent="p"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="text-xs text-zinc-400 leading-relaxed font-sans"
            />
            <div className="inline-flex items-center gap-1 text-[9px] font-mono text-zinc-500 uppercase">
              <span>Verified Node ID:</span>
              <span className="text-purple-400">TX-MH-IND-2026</span>
            </div>
          </div>
        </div>

      </div>

      {/* 3. COGNITIVE TIMELINE & PLATFORM OVERVIEW (How We Build Our Core Articles) */}
      <section className="space-y-8 pt-8 border-t border-white/5 font-sans">
        <div className="space-y-2 text-center md:text-left max-w-2xl">
          <div className="inline-flex items-center gap-1.5 bg-cyan-950/20 border border-cyan-500/20 rounded-full px-3.5 py-1 font-mono text-[10px] tracking-widest text-cyan-400 font-bold uppercase">
            <Zap className="h-3 w-3" />
            <span>HOW WE OPERATE</span>
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-4xl text-white tracking-tight">
            How Aidellex Redefines Modern Knowledge Assets
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            The platform is engineered around absolute operational rigor. We follow a strict, multi-layer verification process designed by Piyush Sharma before any briefing drops onto the main dashboard.
          </p>
        </div>

        {/* 4 Pillars in Responsive Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          
          {/* Pillar 1: Pristine Layout Architecture */}
          <div className="group bg-[#09090c] border border-white/5 rounded-2xl p-6 space-y-4 hover:border-purple-500/20 transition-all duration-300">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-950/30 border border-purple-500/20 text-purple-400 group-hover:scale-105 transition-transform">
                <Award className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-white group-hover:text-purple-300 transition-colors text-left">
                Pristine Layout & Typography
              </h3>
            </div>
            <p className="text-xs md:text-sm text-zinc-400 leading-relaxed text-left">
              Reading should be an effortless experience. We strictly design with high-contrast, responsive interfaces utilizing generous negative space. By avoiding intrusive ad columns, system logs, and banner tickers, the core thesis remains the single focus.
            </p>
            <ul className="space-y-1.5 text-left text-xs font-mono text-zinc-500">
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-purple-400 rounded-full" /> No intrusive system logs or clutter
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-purple-400 rounded-full" /> Swiss-modern responsive font alignment
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-purple-400 rounded-full" /> Impeccable contrast index profiles
              </li>
            </ul>
          </div>

          {/* Pillar 2: Strict Empirical Accuracy */}
          <div className="group bg-[#09090c] border border-white/5 rounded-2xl p-6 space-y-4 hover:border-cyan-500/20 transition-all duration-300">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-cyan-400 group-hover:scale-105 transition-transform">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-white group-hover:text-cyan-300 transition-colors text-left">
                Real, Active & Verified Data
              </h3>
            </div>
            <p className="text-xs md:text-sm text-zinc-400 leading-relaxed text-left">
              Outdated news is a financial or operational liability. Piyush Sharma established a mandatory verification node that tests every statistical statement, model token cost, and network yield projection to guarantee correctness in the active 2026 landscape.
            </p>
            <ul className="space-y-1.5 text-left text-xs font-mono text-zinc-500">
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-cyan-400 rounded-full" /> Real world asset verification
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-cyan-400 rounded-full" /> Zero speculative AI-generated hallucination
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-cyan-400 rounded-full" /> 2026 calibrated market metrics
              </li>
            </ul>
          </div>

          {/* Pillar 3: Actionable Financial Blueprints */}
          <div className="group bg-[#09090c] border border-white/5 rounded-2xl p-6 space-y-4 hover:border-amber-500/20 transition-all duration-300">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/20 text-amber-500 group-hover:scale-105 transition-transform">
                <Binary className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-white group-hover:text-amber-300 transition-colors text-left">
                Technical Blueprinting Focus
              </h3>
            </div>
            <p className="text-xs md:text-sm text-zinc-400 leading-relaxed text-left">
              Information is only valuable if it is translatable. We guide and provide actual operational procedures. We expose exact API structures, compute leasing nodes, setup configurations, and algorithmic frameworks side-by-side with our high-level analysis.
            </p>
            <ul className="space-y-1.5 text-left text-xs font-mono text-zinc-500">
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-amber-400 rounded-full" /> Detailed step-by-step checklists
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-amber-400 rounded-full" /> Authentic, testable technical parameters
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-amber-400 rounded-full" /> Direct routes to practical passive yields
              </li>
            </ul>
          </div>

          {/* Pillar 4: Reader Sovereignty First */}
          <div className="group bg-[#09090c] border border-white/5 rounded-2xl p-6 space-y-4 hover:border-emerald-500/20 transition-all duration-300">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/20 text-emerald-450 group-hover:scale-105 transition-transform">
                <Shield className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-white group-hover:text-emerald-300 transition-colors text-left">
                Sovereign Data Storage
              </h3>
            </div>
            <p className="text-xs md:text-sm text-zinc-400 leading-relaxed text-left">
              We govern with deep mathematical boundaries. Any article bookmark, tag configuration, or analytics preference stays inside your private browser cache (LocalStorage node). We collect absolute zero user surveillance or background telemetry trackers.
            </p>
            <ul className="space-y-1.5 text-left text-xs font-mono text-zinc-500">
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-emerald-400 rounded-full" /> 100% private client-side bookmarking
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-emerald-400 rounded-full" /> No database record of your reading habits
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1 w-1 bg-emerald-400 rounded-full" /> Instant locally cleared privacy state
              </li>
            </ul>
          </div>

        </div>
      </section>

      {/* 5. AIDELLEX DEEP SYSTEM TELEMETRY (How we keep data pure) */}
      <section className="bg-[#050508] border border-white/5 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="border-b border-white/5 pb-4 flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-purple-400 animate-pulse" />
            <h3 className="font-display font-bold text-lg text-white">Aidellex Global Ingestion Pipeline</h3>
          </div>
          <span className="font-mono text-[9px] bg-[#111] px-3 py-1 rounded-full text-zinc-500 border border-white/10 uppercase tracking-wider">
            Verified Network Handshake: PASSING
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="space-y-2 text-left">
            <h4 className="font-mono text-xs text-white uppercase tracking-wider">Phase I: Raw Filtering</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              We monitor over 200 primary engineering indexes, academic papers, github releases, and decentralised liquidity nodes to notice sudden micro-changes. Piyush Sharma's core filter purges 98% of the surface-level redundant press hype.
            </p>
          </div>

          <div className="space-y-2 text-left">
            <h4 className="font-mono text-xs text-white uppercase tracking-wider font-semibold text-purple-400">Phase II: Structural Synthesis</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Our editorial node structures the verified highlights, expert reviews, checklists, and data tables. We refine the tone to maintain extreme clarity. This gives you a fast 5-minute read loaded with hours of empirical engineering value.
            </p>
          </div>

          <div className="space-y-2 text-left">
            <h4 className="font-mono text-xs text-white uppercase tracking-wider font-semibold text-cyan-400">Phase III: Calibrating the Signal</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              We test links, analyze coin contracts or API credentials if mentioned, and deploy responsive code blocks to verify that everything works correctly. Our nodes publish only after validation criteria are officially cleared.
            </p>
          </div>

        </div>

        {/* Detailed Bulleted Breakdown of Core Website Sections */}
        <div className="pt-6 border-t border-white/5 text-left space-y-4">
          <h4 className="font-display font-bold text-sm text-white uppercase tracking-wide">
            Detailed Platform Breakdown & What We Offer readers:
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-zinc-400 leading-relaxed">
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-purple-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Interactive Search Matrix:</strong> Clean overlay filtering index using React states to provide real-time updates as you search topics.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-purple-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Live Categories Dashboard:</strong> Dedicated streams for <strong>AI & Intelligence</strong>, <strong>Digital Earning</strong>, and <strong>Future Technology</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-purple-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Private dispatch telemetry:</strong> Submit direct encrypted correspondence to administrators via our reactive, socket-simulated contact gateway.
                </span>
              </li>
            </ul>

            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Actionable Deployment Checklists:</strong> Learn exactly how to secure resources, run neural modules, or establish capital pipelines offline.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Secure Administration Gate:</strong> Protected endpoint gateways built to secure the platform database schemas against malicious scripts.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Sovereignty & Local Persistency:</strong> No sign-ups required. Control bookmarks and local layout telemetry through standard cookies.
                </span>
              </li>
            </ul>
          </div>
        </div>

      </section>

      {/* 6. BOTTOM CORE DISPATCH CALL TO ACTION */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 bg-gradient-to-r from-purple-950/20 to-cyan-950/20 border border-white/5 rounded-3xl p-6 md:p-8 text-center sm:text-left relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[150px] bg-purple-500/10 rounded-full blur-[80px] pointer-events-none" />
        
        <div className="space-y-1 z-10">
          <h3 className="font-display font-medium text-lg md:text-xl text-white">Join the Sovereign Signal Matrix</h3>
          <p className="text-xs text-zinc-450">Get action-ready, curated analyses delivered weekly with zero clutter.</p>
        </div>

        <Link
          href="/contact"
          className="z-10 group flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-bold uppercase tracking-widest text-black hover:bg-zinc-200 transition-all shadow-md cursor-pointer shrink-0"
        >
          <span>Connect with piyush</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

    </div>
  );
}

/* 4. TELEMETRY COGNITIVE CONTACT FORM (SUBMITTABLE WITH MOCK RECEIPT KEY) */
export function ContactPage({ isEditMode = false, activeElementId = null, onSelectElement, customizations }: PageProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [subReceipt, setSubReceipt] = useState<string | null>(null);
  const [phoneTouched, setPhoneTouched] = useState(false);

  const [aiAssistantVisible, setAiAssistantVisible] = useState<boolean>(() => {
    const localVal = localStorage.getItem('aidellex_ai_assistant_visible');
    return localVal !== 'false'; // Defaults to true (visible)
  });

  useEffect(() => {
    // Fetch latest visibility parameter from Supabase database
    async function fetchAiVisibility() {
      try {
        const { data, error } = await supabase
          .from('platform_settings')
          .select('*')
          .eq('key', 'ai_assistant_visible')
          .single();

        if (!error && data && data.value !== undefined) {
          const visible = Boolean(data.value);
          setAiAssistantVisible(visible);
          localStorage.setItem('aidellex_ai_assistant_visible', String(visible));
        }
      } catch (err) {
        console.warn('[ContactPage] Failed to fetch AI visibility setting from Supabase:', err);
      }
    }

    fetchAiVisibility();

    // Event listener to synchronize instantly with Admin Sorter edits without page refreshes!
    const handleSettingsUpdate = () => {
      const localVal = localStorage.getItem('aidellex_ai_assistant_visible');
      if (localVal !== null) {
        setAiAssistantVisible(localVal === 'true');
      }
    };

    window.addEventListener('aidellex_settings_updated', handleSettingsUpdate);
    return () => {
      window.removeEventListener('aidellex_settings_updated', handleSettingsUpdate);
    };
  }, []);

  // Filter letters & symbols, accept only up to 10 digits
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const numericValue = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
    setFormData((prev) => ({ ...prev, phone: numericValue }));
  };

  const handlePhoneBlur = () => {
    setPhoneTouched(true);
  };

  const isPhoneInvalid = phoneTouched && formData.phone.length > 0 && formData.phone.length < 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Enforce phone validation
    if (formData.phone.length !== 10) {
      setPhoneTouched(true);
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');

    // =========================================================================
    // === [EMAILJS CONFIGURATION PLACEHOLDERS & INSTRUCTIONS] ===
    // =========================================================================
    // Copy/paste your EmailJS dashboard credentials in these lines to configure:

    // [SERVICE ID]: Paste your EmailJS Service ID here (e.g., "service_xxxxxx")
    const YOUR_SERVICE_ID = "Aidellex_Team";

    // [TEMPLATE ID (OWNER)]: Paste your primary message template ID here (e.g., "template_xxxxxx")
    const YOUR_TEMPLATE_ID = "template_ch7ye7u";

    // [PUBLIC KEY (USER ID)]: Paste your EmailJS Account Public Key here (e.g., "xxxxxx-xxxxxxx")
    const YOUR_PUBLIC_KEY = "gb92OovLQLdQDWah9";

    // [AUTO REPLY TEMPLATE ID]: Paste your auto-reply template ID here
    const YOUR_AUTO_REPLY_TEMPLATE_ID = "template_di74tif";

    // Fallback supporting both direct edit placeholders or environment variables
    const serviceId = ((YOUR_SERVICE_ID as string) !== "YOUR_SERVICE_ID" && YOUR_SERVICE_ID) || (import.meta as any).env.VITE_EMAILJS_SERVICE_ID;
    const templateId = ((YOUR_TEMPLATE_ID as string) !== "YOUR_TEMPLATE_ID" && YOUR_TEMPLATE_ID) || (import.meta as any).env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = ((YOUR_PUBLIC_KEY as string) !== "YOUR_PUBLIC_KEY" && YOUR_PUBLIC_KEY) || (import.meta as any).env.VITE_EMAILJS_PUBLIC_KEY;
    const autoReplyTemplateId = ((YOUR_AUTO_REPLY_TEMPLATE_ID as string) !== "YOUR_AUTO_REPLY_TEMPLATE_ID" && YOUR_AUTO_REPLY_TEMPLATE_ID);

    if (serviceId && templateId && publicKey && formRef.current) {
      try {
        console.log('[EMAILJS Client] Initializing connection with Public Key:', publicKey);
        // Explicitly initialize EmailJS client
        emailjs.init(publicKey);

        console.log('[EMAILJS Transmission] Dispatched telemetry package to administrator...');
        console.log(' - Service ID used:', serviceId);
        console.log(' - Admin Template ID used:', templateId);

        // 1. Send form content to owner
        const responsePrimary = await emailjs.sendForm(serviceId, templateId, formRef.current, publicKey);
        console.log('[EMAILJS Success] Telemetry received by administrator gateway:', responsePrimary);

        // 2. Send professional auto reply message to the customer
        if (autoReplyTemplateId) {
          const autoReplyParams = {
            name: formData.name,       // Recipient’s Name
            email: formData.email,     // Recipient’s email address where auto response will be delivered
            phone: formData.phone,     // Recipient’s input Phone 
            message: formData.message, // Recipient’s raw message 
          };

          console.log('[EMAILJS Transmission] Dispatching automatic professional reply response sequence...');
          console.log(' - Auto Reply Template ID used:', autoReplyTemplateId);
          console.log(' - Target Delivery Mail:', formData.email);

          const responseAuto = await emailjs.send(serviceId, autoReplyTemplateId, autoReplyParams, publicKey);
          console.log('[EMAILJS Success] Auto-reply dispatched successfully. Response status:', responseAuto);
        } else {
          console.warn('[EMAILJS Warning] Auto-reply template parameter undefined. Skipping auto-reply.');
        }

        setSubmitStatus('success');
        setSubReceipt(`AX-MSG-${Math.floor(Math.random() * 900000 + 100000)}`);
        setFormData({ name: '', email: '', phone: '', message: '' });
        setPhoneTouched(false);
      } catch (error) {
        console.error('[EMAILJS ERROR]: Failed to complete administrator transmission or customer auto-response dispatch:', error);
        setSubmitStatus('error');
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // Graceful fallback simulation
      console.warn('[EMAILJS] Service parameters not configured yet. Simulating connection...');
      setTimeout(() => {
        setIsSubmitting(false);
        setSubmitStatus('success');
        setSubReceipt(`AX-MSG-${Math.floor(Math.random() * 900000 + 100000)}`);
        setFormData({ name: '', email: '', phone: '', message: '' });
        setPhoneTouched(false);
      }, 1500);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:py-20 font-sans relative">
      {/* Absolute ambient glowing backgrounds behind the form */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-blue-600/10 blur-[130px] rounded-full pointer-events-none select-none" />
      <div className="absolute bottom-1/4 left-1/3 w-[250px] h-[250px] bg-cyan-500/5 blur-[100px] rounded-full pointer-events-none select-none" />

      <div className="space-y-4 text-center relative z-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#09152b] border border-cyan-500/30 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.15)]">
          <Mail className="h-5 w-5" />
        </div>
        <EditableNode
          id="contact_title"
          defaultText="Contact Terminal"
          asComponent="h1"
          isEditMode={isEditMode}
          activeElementId={activeElementId}
          onSelectElement={onSelectElement}
          customizations={customizations}
          defaultClass="font-display font-medium text-3xl md:text-5xl text-white tracking-tight"
        />
        <EditableNode
          id="contact_sub"
          defaultText="Dispatch secure messages to Aidellex administrators"
          asComponent="p"
          isEditMode={isEditMode}
          activeElementId={activeElementId}
          onSelectElement={onSelectElement}
          customizations={customizations}
          defaultClass="font-mono text-xs text-zinc-500 uppercase tracking-widest"
        />
      </div>

      <div className="mt-12 bg-black/45 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-8 shadow-[0_8px_40px_rgba(0,0,0,0.8)] relative overflow-hidden group hover:border-[#0c4a6e]/40 transition-colors duration-500">
        {/* Design highlight stroke */}
        <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
        
        <AnimatePresence mode="wait">
          {submitStatus !== 'success' ? (
            <motion.form
              key="contact-form"
              id="contact-form"
              ref={formRef}
              onSubmit={handleSubmit}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6 relative z-10"
            >
              {submitStatus === 'error' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-xl border border-red-500/20 bg-red-950/25 flex items-start gap-3 text-left"
                >
                  <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-white text-xs uppercase tracking-wide">Failed To Send Message</h4>
                    <p className="text-zinc-400 text-xs mt-1">Please verify your details and connect valid EmailJS parameters.</p>
                  </div>
                </motion.div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Name */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-mono uppercase tracking-widest text-[#0ea5e9]/80 font-bold">Identity Name</label>
                  <div className="relative">
                    <input
                      type="text"
                      name="name"
                      required
                      placeholder="Enter your name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#04060d]/90 py-3.5 px-4 text-xs text-zinc-300 outline-none focus:border-cyan-500/80 focus:shadow-[0_0_15px_rgba(6,182,212,0.15)] focus:bg-[#070d19]/80 hover:border-zinc-700/60 max-h-[46px] transition-all duration-300"
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-mono uppercase tracking-widest text-[#0ea5e9]/80 font-bold">Communications Mail</label>
                  <div className="relative">
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder="address@domain.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#04060d]/90 py-3.5 px-4 text-xs text-zinc-300 outline-none focus:border-cyan-500/80 focus:shadow-[0_0_15px_rgba(6,182,212,0.15)] focus:bg-[#070d19]/80 hover:border-zinc-700/60 max-h-[46px] transition-all duration-300"
                    />
                  </div>
                </div>
              </div>

              {/* Phone Container */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-[10px] font-mono uppercase tracking-widest text-[#0ea5e9]/80 font-bold">Phone Number</label>
                  <span className="text-[10px] font-mono text-zinc-500 select-none">
                    {formData.phone.length}/10 digits
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 flex items-center gap-1.5 focus-within:text-cyan-400">
                    <Phone className="h-3.5 w-3.5 animate-pulse" />
                  </div>
                  <input
                    type="tel"
                    name="phone"
                    required
                    inputMode="numeric"
                    pattern="[0-9]{10}"
                    placeholder="Enter your 10-digit number"
                    onBlur={handlePhoneBlur}
                    value={formData.phone}
                    onChange={handlePhoneChange}
                    className={`w-full rounded-xl border py-3.5 pl-11 pr-4 text-xs text-zinc-300 outline-none max-h-[46px] transition-all duration-300 ${
                      isPhoneInvalid
                        ? 'border-red-500/50 bg-red-950/10 focus:border-red-400 focus:shadow-[0_0_12px_rgba(239,68,68,0.2)]'
                        : 'border-white/10 bg-[#04060d]/90 focus:border-cyan-500/80 focus:shadow-[0_0_15px_rgba(6,182,212,0.15)] focus:bg-[#070d19]/80 hover:border-zinc-700/60'
                    }`}
                  />
                </div>
                {isPhoneInvalid && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="text-[11px] text-red-400 flex items-center gap-1 font-mono"
                  >
                    <AlertCircle className="h-3 w-3 inline shrink-0" />
                    <span>Phone number must be exactly 10 digits</span>
                  </motion.p>
                )}
              </div>

              {/* Problem Message Textarea */}
              <div className="space-y-2">
                <label className="block text-[10px] font-mono uppercase tracking-widest text-[#0ea5e9]/80 font-bold">Telemetry Message Core</label>
                <textarea
                  name="message"
                  required
                  rows={5}
                  placeholder="Insert transmission details here..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#04060d]/90 py-3.5 px-4 text-xs text-zinc-300 outline-none focus:border-cyan-500/80 focus:shadow-[0_0_15px_rgba(6,182,212,0.15)] focus:bg-[#070d19]/80 hover:border-zinc-700/60 transition-all duration-300"
                />
              </div>

              {/* Enhanced Submit Button with loading animation & cursor hover */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 via-cyan-500 to-blue-600 hover:from-blue-600 hover:to-cyan-400 hover:shadow-[0_0_20px_rgba(6,182,212,0.3)] py-3.5 text-xs font-mono uppercase tracking-widest text-white font-bold cursor-pointer active:scale-[0.99] transition-all disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2 animate-pulse">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>TRANSMITTING BUNDLE...</span>
                  </span>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Secure Mail</span>
                  </>
                )}
              </button>
            </motion.form>
          ) : (
            <motion.div
              key="success-card"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center py-10 space-y-5"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-950/40 border-2 border-emerald-400/40 text-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.2)]">
                <CheckCircle2 className="h-10 w-10 animate-pulse" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display font-bold text-xl text-emerald-400 tracking-wide">
                  Message Sent Successfully
                </h3>
                <p className="font-sans text-sm text-zinc-400 max-w-sm mx-auto leading-relaxed">
                  Your message has been safely encrypted and routed to our administrative queue. Here is your receipt token:
                </p>
              </div>
              <div className="inline-flex items-center gap-2 font-mono text-xs text-cyan-400 border border-cyan-500/20 bg-cyan-950/30 px-5 py-3 rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.15)]">
                <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
                <span>{subReceipt}</span>
              </div>
              
              <div className="pt-6">
                <button
                  onClick={() => {
                    setSubmitStatus('idle');
                    setSubReceipt(null);
                  }}
                  className="px-6 py-2.5 rounded-xl border border-white/10 bg-zinc-900 text-xs font-mono font-bold uppercase tracking-wider text-zinc-300 hover:text-white hover:border-cyan-500/30 hover:bg-black transition-all cursor-pointer"
                >
                  Submit Another Message
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Premium Aidellex AI Assistant Section */}
      {aiAssistantVisible && (
        <div className="mt-16 bg-gradient-to-br from-[#0c1a30]/55 via-[#030914]/80 to-[#1e1b4b]/20 backdrop-blur-3xl border border-cyan-500/15 rounded-3xl p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.9)] relative overflow-hidden group">
          {/* Glow ambient effects inside */}
          <div className="absolute top-0 right-0 w-[120px] h-[120px] bg-cyan-500/10 blur-[40px] rounded-full pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[150px] h-[150px] bg-purple-500/5 blur-[50px] rounded-full pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#06b6d4]/40 to-transparent" />

          <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10 text-left">
            <div className="space-y-3 max-w-lg">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#09152b] border border-cyan-400/20 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.1)]">
                <Bot className="h-5 w-5 animate-pulse" />
              </div>
              <h2 className="font-display font-black text-2xl md:text-3xl text-white tracking-tight">
                Aidellex AI Assistant
              </h2>
              <p className="font-sans text-xs md:text-sm text-zinc-400 leading-relaxed">
                Ask questions about Crypto, Finance, Investing, Technology, AI, and Aidellex articles.
              </p>
            </div>

            <div className="w-full md:w-auto shrink-0">
              <button
                onClick={() => {
                  window.history.pushState(null, '', '/ai-assistant');
                  window.dispatchEvent(new Event('popstate'));
                }}
                className="w-full md:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-blue-700 via-cyan-500 to-blue-600 hover:from-blue-600 hover:to-cyan-400 text-white text-xs font-mono font-bold uppercase tracking-widest hover:shadow-[0_0_30px_rgba(6,182,212,0.45)] active:scale-[0.98] transition-all duration-300 relative overflow-hidden group/btn flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(37,99,235,0.15)] animate-pulse"
              >
                <Sparkles className="h-4 w-4 text-cyan-200 group-hover/btn:rotate-12 transition-transform" />
                <span>Ask Aidellex AI</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* 5. FUTURE AI PORTAL NEWS / SYSTEM CAPABILITIES */
export function AIPage({ isEditMode = false, activeElementId = null, onSelectElement, customizations }: PageProps) {
  const handleRedirectToAllAIArticles = () => {
    let prefix = '';
    try {
      const sessionStr = localStorage.getItem('financerevealex_admin_session');
      if (sessionStr) {
        const session = JSON.parse(sessionStr);
        if (session && session.authenticated) {
          prefix = '/admin-financerevealex/piyushsharma';
        }
      }
    } catch(e) {}

    const targetPath = prefix ? `${prefix}/category/ai-intelligence` : '/category/ai-intelligence';
    const url = `${targetPath}#top-categories`;
    window.history.pushState(null, '', url);
    window.dispatchEvent(new Event('popstate'));
  };

  const boxes = [
    {
      title: "Humans vs AI Evolution",
      tagline: "NEURAL COGNITION",
      description: "Understanding the paradigm shift from algorithmic automation to autonomous neural networks. Modern artificial systems simulate biological networks, developing complex logic structures and contextual reasoning.",
      bullets: [
        "Advanced semantic nodes replacing rigid code scripts",
        "Cognitive synthesis models interpreting abstract conceptual grids",
        "Dynamic self-governing vectors resolving high-uncertainty operations"
      ],
      keywords: ["Neural Networks", "Cognitive Reasoning", "Evolutionary Leap"],
      icon: Brain,
      glow: "hover:shadow-[0_0_30px_rgba(168,85,247,0.18)] hover:border-purple-500/40",
      accent: "text-purple-400 bg-purple-950/30 border-purple-500/20",
    },
    {
      title: "Smartest Real-World AI Uses",
      tagline: "GLOBAL APPS & AGENTS",
      description: "Modern artificial intelligence has transitioned from a niche experiment into a robust utility interface. Machine reasoning models run continuously to compute and deliver maximum operational value.",
      bullets: [
        "Interactive programming engines compiling code in minutes",
        "Deep semantic synthesis summarizing vast multi-device document clusters",
        "Multi-modal generative frameworks delivering high-equity brand assets"
      ],
      keywords: ["Deep Research", "Code Synthesis", "Workflow Automation"],
      icon: Sparkles,
      glow: "hover:shadow-[0_0_30px_rgba(6,182,212,0.18)] hover:border-cyan-500/40",
      accent: "text-cyan-400 bg-cyan-950/30 border-cyan-500/20",
    },
    {
      title: "AI for Students & Creators",
      tagline: "SYNTHETIC TUTOR HUBS",
      description: "Harnessing the speed of cognitive artificial agents lets creators and students break through traditional learning or research bottlenecks, crafting products instantly.",
      bullets: [
        "1-on-1 personalized language models acting as custom tutors",
        "Deterministic logical assistance debugging system architectures",
        "Rich asset curation pipelines scaling intellectual production limits"
      ],
      keywords: ["Custom Tutors", "Adaptive Learning", "Instant Logic"],
      icon: Zap,
      glow: "hover:shadow-[0_0_30px_rgba(236,72,153,0.18)] hover:border-pink-500/40",
      accent: "text-pink-400 bg-pink-950/30 border-pink-500/20",
    },
    {
      title: "AI & The Future of Money",
      tagline: "AUTOMATED ASSET NETWORKS",
      description: "Financial paradigms are adjusting to instant algorithmic validation and autonomous systems, setting up decentralized wealth pipelines with perfect ledger precision.",
      bullets: [
        "Quantitative market predictors processing complex global metrics",
        "Autonomous analytical models finding micro digital real estate Arbitrage",
        "Seamless borderless liquidity networks running on secure smart gates"
      ],
      keywords: ["Market Arbitrage", "Sovereign Systems", "Smart Gates"],
      icon: Coins,
      glow: "hover:shadow-[0_0_30px_rgba(245,158,11,0.18)] hover:border-amber-500/40",
      accent: "text-amber-400 bg-amber-950/30 border-amber-500/20",
    }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:py-20 space-y-16 lg:space-y-20">
      
      {/* 1. Center Hero Title & Subtitle */}
      <div className="relative text-center max-w-4xl mx-auto space-y-6">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 md:w-[600px] h-32 md:h-72 bg-purple-500/10 rounded-full blur-[80px] md:blur-[140px] pointer-events-none -z-10" />
        
        <div className="inline-flex items-center gap-1.5 bg-purple-950/45 border border-purple-500/20 rounded-full px-4 py-1.5 font-mono text-[10px] sm:text-xs tracking-widest text-purple-400 font-bold uppercase">
          <span>COGNITIVE INTELLIGENCE MATRIX</span>
        </div>

        <h1 className="font-display font-black text-3xl sm:text-5xl md:text-6xl text-white tracking-tight leading-none">
          AI Intelligence Hub
        </h1>
        
        <p className="font-sans text-xs sm:text-sm md:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Exploring the Frontiers of Cognitive Reasoning and Machine Intelligence
        </p>
      </div>

      {/* 2. 4 Large Premium Content Boxes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        {boxes.map((box, idx) => {
          const Icon = box.icon;
          return (
            <div 
              key={idx}
              className={`group relative overflow-hidden bg-zinc-950/40 border border-zinc-900/80 rounded-[2rem] p-6 lg:p-8 backdrop-blur-sm transition-all duration-300 flex flex-col justify-between ${box.glow}`}
            >
              <div className="absolute top-0 right-0 w-32 h-32 rounded-full filter blur-2xl opacity-[0.03] transition-opacity pointer-events-none bg-purple-500/5" />
              
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-2xl border ${box.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-[9px] tracking-widest text-zinc-500 uppercase">
                    {box.tagline}
                  </span>
                </div>

                <div className="space-y-3 text-left">
                  <h3 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight leading-tight">
                    {box.title}
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-zinc-400 leading-relaxed font-normal">
                    {box.description}
                  </p>
                </div>

                <ul className="space-y-2.5 text-left border-t border-zinc-900/60 pt-4">
                  {box.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2.5 text-xs text-zinc-300">
                      <span className="text-purple-500 text-xs shrink-0 mt-0.5">✦</span>
                      <span className="font-sans leading-relaxed">{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-900/40 flex flex-wrap gap-2 text-left justify-start">
                {box.keywords.map((word, kIdx) => (
                  <span key={kIdx} className="px-2 py-1 rounded-md bg-white/[0.03] border border-white/5 font-mono text-[9px] text-zinc-400 uppercase tracking-wider">
                    #{word}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Bottom CTA Button */}
      <div className="pt-6 text-center">
        <button
          onClick={handleRedirectToAllAIArticles}
          className="group relative inline-flex items-center gap-3 bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 hover:from-purple-500 hover:via-indigo-500 hover:to-cyan-400 text-white font-bold text-xs sm:text-sm px-10 py-5 rounded-2xl transition-all duration-500 tracking-widest uppercase overflow-hidden hover:scale-105 active:scale-[0.97] shadow-[0_0_30px_rgba(168,85,247,0.3)] hover:shadow-[0_0_55px_rgba(34,211,238,0.5)] select-none cursor-pointer border border-white/10"
        >
          <span className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-700 ease-out" />
          <span className="relative z-10 flex items-center gap-2">
            <span>Go To More AI Articles</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </button>
      </div>

    </div>
  );
}

/* 6. EARNING PORTAL / INCOME & MONEY AUTOMATION SYSTEMS */
export function EarningPage({ isEditMode = false, activeElementId = null, onSelectElement, customizations }: PageProps) {
  const handleRedirectToAllEarningArticles = () => {
    let prefix = '';
    try {
      const sessionStr = localStorage.getItem('financerevealex_admin_session');
      if (sessionStr) {
        const session = JSON.parse(sessionStr);
        if (session && session.authenticated) {
          prefix = '/admin-financerevealex/piyushsharma';
        }
      }
    } catch(e) {}

    const targetPath = prefix ? `${prefix}/category/digital-earning` : '/category/digital-earning';
    const url = `${targetPath}#top-categories`;
    window.history.pushState(null, '', url);
    window.dispatchEvent(new Event('popstate'));
  };

  const boxes = [
    {
      title: "Smart Online Income",
      tagline: "GLOBAL CASHFLOW",
      description: "Digital systems have eliminated traditional territorial constraints. Independent digital workers and builders establish global cash registries, delivering remote value regardless of geographical boundaries.",
      bullets: [
        "Fractionless remote leverage and offshore contract acquisition",
        "Launch-once digital product structures that run with 90%+ margins",
        "Direct sovereign global transaction clearing on modern processing cores"
      ],
      keywords: ["Digital Leverage", "Global Remoteness", "Flipping Margins"],
      icon: Coins,
      glow: "hover:shadow-[0_0_30px_rgba(245,158,11,0.18)] hover:border-amber-500/40",
      accent: "text-amber-400 bg-amber-950/30 border-amber-500/20",
    },
    {
      title: "AI & Money Automation",
      tagline: "AUTONOMOUS OPERATIONS",
      description: "Integrating smart neural models handles time-consuming administrative routines, allowing single builders to keep outreach and conversion pipelines active around the clock.",
      bullets: [
        "Frictionless landing content produced and localized on-the-fly",
        "AI agents compiling and structuring targeted marketing sequences",
        "Persistent customer-support managers converting live visitors continuously"
      ],
      keywords: ["Autonomous funnels", "Leaded conversions", "No-human pipelines"],
      icon: Zap,
      glow: "hover:shadow-[0_0_30px_rgba(6,182,212,0.18)] hover:border-cyan-500/40",
      accent: "text-cyan-400 bg-cyan-950/30 border-cyan-500/20",
    },
    {
      title: "Creator Economy Growth",
      tagline: "TRUST SYSTEMS & SCALING",
      description: "Audience trust has emerged as a premium digital asset. Single creators establish highly scalable media brands, maximizing subscription cashflow pipelines on specialized platforms.",
      bullets: [
        "Faceless instructional channels powered by clear synthetic voiceovers",
        "Direct subscriber gating via specialized custom newsletter engines",
        "High-density community platforms generating recurring subscription metrics"
      ],
      keywords: ["Micro-Conglomerate", "Paid Subscriptions", "Audience Distribution"],
      icon: TrendingUp,
      glow: "hover:shadow-[0_0_30px_rgba(217,70,239,0.18)] hover:border-fuchsia-500/40",
      accent: "text-fuchsia-400 bg-fuchsia-950/30 border-fuchsia-500/20",
    },
    {
      title: "Skills That Make Money",
      tagline: "SPECIALIZED leverage",
      description: "Generalized knowledge is easily automated. Building future equity requires mastering highly specialized skills that combine human psychology and modern technology.",
      bullets: [
        "Custom API routing setups and secure state/database configuration",
        "High-performance landing copy engineered around customer dynamics",
        "Visual design orchestration aligned with complex web data analytics"
      ],
      keywords: ["Analytical Crafts", "Conversion Psychology", "System Integration"],
      icon: Brain,
      glow: "hover:shadow-[0_0_30px_rgba(16,185,129,0.18)] hover:border-emerald-500/40",
      accent: "text-emerald-400 bg-emerald-950/30 border-emerald-500/20",
    }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:py-20 space-y-16 lg:space-y-20">
      
      {/* 1. Center Hero Title & Subtitle */}
      <div className="relative text-center max-w-4xl mx-auto space-y-6">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 md:w-[600px] h-32 md:h-72 bg-amber-500/10 rounded-full blur-[80px] md:blur-[140px] pointer-events-none -z-10" />
        
        <div className="inline-flex items-center gap-1.5 bg-amber-950/45 border border-amber-500/20 rounded-full px-4 py-1.5 font-mono text-[10px] sm:text-xs tracking-widest text-amber-400 font-bold uppercase">
          <span>MONETIZATION ASSETS AND BLUEPRINTS</span>
        </div>

        <h1 className="font-display font-black text-3xl sm:text-5xl md:text-6xl text-white tracking-tight leading-none">
          Digital Earning Network
        </h1>
        
        <p className="font-sans text-xs sm:text-sm md:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Accessing High-Yield Monetization Blueprints and Autonomous Automated Assets
        </p>
      </div>

      {/* 2. 4 Large Premium Content Boxes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        {boxes.map((box, idx) => {
          const Icon = box.icon;
          return (
            <div 
              key={idx}
              className={`group relative overflow-hidden bg-zinc-950/40 border border-zinc-900/80 rounded-[2rem] p-6 lg:p-8 backdrop-blur-sm transition-all duration-300 flex flex-col justify-between ${box.glow}`}
            >
              <div className="absolute top-0 right-0 w-32 h-32 rounded-full filter blur-2xl opacity-[0.03] transition-opacity pointer-events-none bg-amber-500/5" />
              
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-2xl border ${box.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-[9px] tracking-widest text-zinc-500 uppercase">
                    {box.tagline}
                  </span>
                </div>

                <div className="space-y-3 text-left">
                  <h3 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight leading-tight">
                    {box.title}
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-zinc-400 leading-relaxed font-normal">
                    {box.description}
                  </p>
                </div>

                <ul className="space-y-2.5 text-left border-t border-zinc-900/60 pt-4">
                  {box.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2.5 text-xs text-zinc-300">
                      <span className="text-amber-500 text-xs shrink-0 mt-0.5">✦</span>
                      <span className="font-sans leading-relaxed">{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-900/40 flex flex-wrap gap-2 text-left justify-start">
                {box.keywords.map((word, kIdx) => (
                  <span key={kIdx} className="px-2 py-1 rounded-md bg-white/[0.03] border border-white/5 font-mono text-[9px] text-zinc-400 uppercase tracking-wider">
                    #{word}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Bottom CTA Button */}
      <div className="pt-6 text-center">
        <button
          onClick={handleRedirectToAllEarningArticles}
          className="group relative inline-flex items-center gap-3 bg-gradient-to-r from-amber-600 via-orange-600 to-yellow-500 hover:from-amber-500 hover:via-orange-500 hover:to-yellow-400 text-white font-bold text-xs sm:text-sm px-10 py-5 rounded-2xl transition-all duration-500 tracking-widest uppercase overflow-hidden hover:scale-105 active:scale-[0.97] shadow-[0_0_30px_rgba(245,158,11,0.3)] hover:shadow-[0_0_55px_rgba(234,179,8,0.5)] select-none cursor-pointer border border-white/10"
        >
          <span className="absolute inset-0 bg-gradient-to-r from-yellow-500 to-amber-600 opacity-0 group-hover:opacity-100 transition-opacity duration-700 ease-out" />
          <span className="relative z-10 flex items-center gap-2">
            <span>Explore More Earning Articles</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </button>
      </div>

    </div>
  );
}

/* 7. FUTURE TECHNOLOGY PORTAL / SCIENTIFIC & INTERNET SYSTEMS */
export function TechPage({ isEditMode = false, activeElementId = null, onSelectElement, customizations }: PageProps) {
  const handleRedirectToAllTechArticles = () => {
    let prefix = '';
    try {
      const sessionStr = localStorage.getItem('financerevealex_admin_session');
      if (sessionStr) {
        const session = JSON.parse(sessionStr);
        if (session && session.authenticated) {
          prefix = '/admin-financerevealex/piyushsharma';
        }
      }
    } catch(e) {}

    const targetPath = prefix ? `${prefix}/category/future-tech` : '/category/future-tech';
    const url = `${targetPath}#top-categories`;
    window.history.pushState(null, '', url);
    window.dispatchEvent(new Event('popstate'));
  };

  const boxes = [
    {
      title: "Future Technology Revolution",
      tagline: "NEXT-GEN CONSTRUMENTS",
      description: "Human engineering is accelerating at a non-linear rate. Cutting-edge quantum computing chips, room-temperature superconductors, and advanced fusion research modules are resolving physical energy boundaries.",
      bullets: [
        "Quantum computing systems parsing complex cryptographies instantly",
        "High-efficiency planetary arrays feeding scalable data cluster farms",
        "Pioneering clean tech architectures establishing decentralized smart power grids"
      ],
      keywords: ["Quantum Comps", "Fusion Energy", "Superconductive Networks"],
      icon: Cpu,
      glow: "hover:shadow-[0_0_30px_rgba(6,182,212,0.18)] hover:border-cyan-500/40",
      accent: "text-cyan-400 bg-cyan-950/30 border-cyan-500/20",
    },
    {
      title: "Smart Devices & Robotics",
      tagline: "REAL-WORLD ROBOTICS",
      description: "Robotic processors are gaining spatial depth awareness. Highly responsive humanoid machines navigate modern cities with self-balancing locomotion models and adaptive tactile actuators.",
      bullets: [
        "Humanoid mechanics guided by real-time neural system controllers",
        "Precision surroundings mapping through spatial imaging cameras",
        "Mechanical equipment performing specialized labor tasks autonomously"
      ],
      keywords: ["Locomotion Systems", "Spatial Mapping", "Autonomous Robotics"],
      icon: Bot,
      glow: "hover:shadow-[0_0_30px_rgba(139,92,246,0.18)] hover:border-violet-500/40",
      accent: "text-violet-400 bg-violet-950/30 border-violet-500/20",
    },
    {
      title: "The Internet of Tomorrow",
      tagline: "DISTRIBUTED COGNITION MESH",
      description: "The next-generation network bypasses centralized server databases. Peer mesh nodes process data locally, routing metrics with minimal delay and high cryptographic safety.",
      bullets: [
        "Edge computing grids delivering application views without latency",
        "Distributed peer networks safeguarding secure local communication",
        "Integrated urban sensors updating infrastructure parameters continuously"
      ],
      keywords: ["Zero Latency", "Peer Networks", "Distributed Meshes"],
      icon: Globe,
      glow: "hover:shadow-[0_0_30px_rgba(16,185,129,0.18)] hover:border-emerald-500/40",
      accent: "text-emerald-400 bg-emerald-950/30 border-emerald-500/20",
    },
    {
      title: "Innovation Changing Humanity",
      tagline: "BIOTECH & SOCIAL DYNAMICS",
      description: "Technological breakthroughs are resolving core human bottlenecks. Nanoscale molecular modeling, custom instructions, and smart diagnostic solutions work to streamline daily routines.",
      bullets: [
        "High-speed molecular simulation systems designing predictive healthcare",
        "Diagnostic models checking local health records to recommend therapies",
        "Tailored adaptive teaching architectures customized for student research"
      ],
      keywords: ["Longevity Science", "Diagnostic Models", "Personalized Education"],
      icon: Sparkles,
      glow: "hover:shadow-[0_0_30px_rgba(244,63,94,0.18)] hover:border-rose-500/40",
      accent: "text-rose-400 bg-rose-950/30 border-rose-500/20",
    }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:py-20 space-y-16 lg:space-y-20">
      
      {/* 1. Center Hero Title & Subtitle */}
      <div className="relative text-center max-w-4xl mx-auto space-y-6">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 md:w-[600px] h-32 md:h-72 bg-cyan-500/10 rounded-full blur-[80px] md:blur-[140px] pointer-events-none -z-10" />
        
        <div className="inline-flex items-center gap-1.5 bg-cyan-950/45 border border-cyan-500/20 rounded-full px-4 py-1.5 font-mono text-[10px] sm:text-xs tracking-widest text-cyan-400 font-bold uppercase">
          <span>BREAKTHROUGH SCIENTIFIC INFRASTRUCTURES</span>
        </div>

        <h1 className="font-display font-black text-3xl sm:text-5xl md:text-6xl text-white tracking-tight leading-none">
          Future Technology Hub
        </h1>
        
        <p className="font-sans text-xs sm:text-sm md:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Tracking Breakthrough Science and Tomorrow's Distributed Technical Infrastructure
        </p>
      </div>

      {/* 2. 4 Large Premium Content Boxes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        {boxes.map((box, idx) => {
          const Icon = box.icon;
          return (
            <div 
              key={idx}
              className={`group relative overflow-hidden bg-zinc-950/40 border border-zinc-900/80 rounded-[2rem] p-6 lg:p-8 backdrop-blur-sm transition-all duration-300 flex flex-col justify-between ${box.glow}`}
            >
              <div className="absolute top-0 right-0 w-32 h-32 rounded-full filter blur-2xl opacity-[0.03] transition-opacity pointer-events-none bg-cyan-500/5" />
              
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-2xl border ${box.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-[9px] tracking-widest text-zinc-500 uppercase">
                    {box.tagline}
                  </span>
                </div>

                <div className="space-y-3 text-left">
                  <h3 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight leading-tight">
                    {box.title}
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-zinc-400 leading-relaxed font-normal">
                    {box.description}
                  </p>
                </div>

                <ul className="space-y-2.5 text-left border-t border-zinc-900/60 pt-4">
                  {box.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2.5 text-xs text-zinc-300">
                      <span className="text-cyan-500 text-xs shrink-0 mt-0.5">✦</span>
                      <span className="font-sans leading-relaxed">{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-900/40 flex flex-wrap gap-2 text-left justify-start">
                {box.keywords.map((word, kIdx) => (
                  <span key={kIdx} className="px-2 py-1 rounded-md bg-white/[0.03] border border-white/5 font-mono text-[9px] text-zinc-400 uppercase tracking-wider">
                    #{word}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Bottom CTA Button */}
      <div className="pt-6 text-center">
        <button
          onClick={handleRedirectToAllTechArticles}
          className="group relative inline-flex items-center gap-3 bg-gradient-to-r from-cyan-600 via-teal-600 to-indigo-505 hover:from-cyan-500 hover:via-teal-500 hover:to-indigo-400 text-white font-bold text-xs sm:text-sm px-10 py-5 rounded-2xl transition-all duration-500 tracking-widest uppercase overflow-hidden hover:scale-105 active:scale-[0.97] shadow-[0_0_30px_rgba(6,182,212,0.3)] hover:shadow-[0_0_55px_rgba(6,182,212,0.5)] select-none cursor-pointer border border-white/10"
        >
          <span className="absolute inset-0 bg-gradient-to-r from-teal-500 to-cyan-600 opacity-0 group-hover:opacity-100 transition-opacity duration-700 ease-out" />
          <span className="relative z-10 flex items-center gap-2">
            <span>Discover More Tech Articles</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </button>
      </div>

    </div>
  );
}

/* Helper chevron component defined locally to avoid external dependency issues */
function ChevronRight({ className }: { className?: string }) {
  return (
    <svg 
      className={className} 
      xmlns="http://www.w3.org/2000/svg" 
      fill="none" 
      viewBox="0 0 24 24" 
      strokeWidth={2.5} 
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  );
}

const stripHtml = (htmlStr: string) => {
  if (!htmlStr) return '';
  return htmlStr
    .replace(/<\/?[^>]+(>|$)/g, "") // tag stripper
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .replace(/#+ [^\n]+/g, "") // strip markdown headings
    .trim();
};

const getBrandArticleThumbnail = (brandId: string | null | undefined, index: number, userThumbnail?: string) => {
  if (userThumbnail && userThumbnail.startsWith('http')) {
    return userThumbnail;
  }
  
  const appleImages = [
    "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1531554694128-c4c6d71050c1?auto=format&fit=crop&q=80&w=800"
  ];
  
  const samsungImages = [
    "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1504274066651-8d31a536b11a?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1580927752452-89d86da3fa0a?auto=format&fit=crop&q=80&w=800"
  ];

  const defaultTechImages = [
    "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800"
  ];

  const bId = (brandId || '').toLowerCase().trim();
  if (bId.includes('apple') || bId === 'iphone' || bId === 'apple') {
    return appleImages[index % appleImages.length];
  } else if (bId.includes('samsung')) {
    return samsungImages[index % samsungImages.length];
  } else {
    const specificBrandPool: Record<string, string[]> = {
      'google-pixel': [
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&q=80&w=800",
        "https://images.unsplash.com/photo-1614064641938-3bbee52942c7?auto=format&fit=crop&q=80&w=800"
      ],
      'oneplus': [
        "https://images.unsplash.com/photo-1585060544812-6b45742d762f?auto=format&fit=crop&q=80&w=800",
        "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=800"
      ],
      'xiaomi': [
        "https://images.unsplash.com/photo-1565630916779-e303be97b6f5?auto=format&fit=crop&q=80&w=800",
        "https://images.unsplash.com/photo-1512499617640-c74ae3a79d37?auto=format&fit=crop&q=80&w=800"
      ]
    };
    const pool = specificBrandPool[bId] || defaultTechImages;
    return pool[index % pool.length];
  }
};

/* 8. NEXT-GEN SMART PHONES PORTAL / MOBILE INTELLIGENCE SYSTEMS */
export function SmartPhonesPage({ 
  isEditMode = false, 
  activeElementId = null, 
  onSelectElement, 
  customizations,
  selectedBrand,
  onSelectBrand,
  articles = []
}: PageProps) {
  const [brandSearchQuery, setBrandSearchQuery] = useState('');
  const [articleSearchQuery, setArticleSearchQuery] = useState('');
  const [companyOrderList, setCompanyOrderList] = useState<string[]>([]);

  // Clear article search when brand selection changes
  useEffect(() => {
    setArticleSearchQuery('');
    setCompanyOrderList([]);

    if (!selectedBrand) return;
    let brandLower = selectedBrand.toLowerCase().trim();
    if (brandLower === 'xiaomic' || brandLower === 'xiaomy' || brandLower === 'xiaomi_company') {
      brandLower = 'xiaomi';
    }
    if (brandLower === 'google' || brandLower === 'pixel') {
      brandLower = 'google-pixel';
    }

    const fetchCompanyOrder = async () => {
      try {
        const { data } = await supabase
          .from('company_article_order')
          .select('article_id')
          .eq('company_slug', brandLower)
          .order('display_order', { ascending: true });
        if (data) {
          setCompanyOrderList(data.map(r => r.article_id));
        }
      } catch (err) {
        console.warn('Could not load company article order list:', err);
      }
    };
    fetchCompanyOrder();
  }, [selectedBrand]);

  // Alert sounds tracking for safety violations in brand search or article search
  const lastBrandWasAdult = useRef(false);
  const isBrandAdult = checkAdultWords(brandSearchQuery);
  const lastArticleWasAdult = useRef(false);
  const isArticleAdult = checkAdultWords(articleSearchQuery);

  useEffect(() => {
    if (isBrandAdult && !lastBrandWasAdult.current) {
      playSafetyAlarmSound();
    }
    lastBrandWasAdult.current = isBrandAdult;
  }, [isBrandAdult]);

  useEffect(() => {
    if (isArticleAdult && !lastArticleWasAdult.current) {
      playSafetyAlarmSound();
    }
    lastArticleWasAdult.current = isArticleAdult;
  }, [isArticleAdult]);

  const [brandImages, setBrandImages] = useState<Record<string, string>>(() => {
    const defaults = {
      apple: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80',
      iphone: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80',
      samsung: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&auto=format&fit=crop&q=80',
      vivo: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&auto=format&fit=crop&q=80',
      xiaomi: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=80',
      oneplus: 'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=400&auto=format&fit=crop&q=80',
      realme: 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80',
      oppo: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&auto=format&fit=crop&q=80',
      'google-pixel': 'https://images.unsplash.com/photo-1565630916779-e303be97b6f5?w=400&auto=format&fit=crop&q=80'
    };
    try {
      const found = localStorage.getItem('aidellex_brand_images');
      if (found) {
        return { ...defaults, ...JSON.parse(found) };
      }
    } catch (e) {}
    return defaults;
  });

  useEffect(() => {
    const handleUpdate = () => {
      try {
        const found = localStorage.getItem('aidellex_brand_images');
        if (found) {
          setBrandImages(prev => ({ ...prev, ...JSON.parse(found) }));
        }
      } catch (e) {}
    };
    window.addEventListener('aidellex_brand_images_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('aidellex_brand_images_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const [smartphones, setSmartphones] = useState<SmartphoneType[]>(() => {
    try {
      const cached = localStorage.getItem('aidellex_smartphones_cache');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    async function loadData() {
      try {
        const data = await getSmartphones();
        setSmartphones(data);
        try {
          localStorage.setItem('aidellex_smartphones_cache', JSON.stringify(data));
        } catch (storageErr) {
          console.warn('[LocalStorage] Could not write smartphones cache to disk:', storageErr);
        }
      } catch (e) {
        console.error("Failed to load smartphones on page mount:", e);
      }
    }
    loadData();
    window.addEventListener('aidellex_smartphones_updated', loadData);
    return () => {
      window.removeEventListener('aidellex_smartphones_updated', loadData);
    };
  }, []);

  const handleRedirectToAllArticles = () => {
    let prefix = '';
    try {
      const sessionStr = localStorage.getItem('financerevealex_admin_session');
      if (sessionStr) {
        const session = JSON.parse(sessionStr);
        if (session && session.authenticated) {
          prefix = '/admin-financerevealex/piyushsharma';
        }
      }
    } catch(e) {}

    const targetPath = prefix ? `${prefix}/category/Mobile_Tech` : '/category/Mobile_Tech';
    const url = `${targetPath}#top-categories`;
    window.history.pushState(null, '', url);
    window.dispatchEvent(new Event('popstate'));
  };

  const SMARTPHONE_BRANDS = [
    {
      id: 'apple',
      name: 'Apple',
      domain: 'Apple Hardware',
      subtitle: 'Premium Performance',
      icon: Smartphone,
      color: 'text-amber-400',
      border: 'border-amber-500/10 hover:border-amber-500/35',
      glow: 'hover:shadow-[0_0_20px_rgba(245,158,11,0.12)] bg-amber-500/5',
      iconBg: 'bg-amber-950/30 border-amber-500/20 text-amber-400',
      tagline: 'A18 Pro architectures, titanium chassis, and ProRAW computational cameras'
    },
    {
      id: 'samsung',
      name: 'Samsung',
      domain: 'Galaxy AI Eco',
      subtitle: 'AI Camera Systems',
      icon: Sparkles,
      color: 'text-blue-400',
      border: 'border-blue-500/10 hover:border-blue-500/35',
      glow: 'hover:shadow-[0_0_20px_rgba(59,130,246,0.12)] bg-blue-500/5',
      iconBg: 'bg-blue-950/30 border-blue-500/20 text-blue-400',
      tagline: 'Galaxy AI offline enclaves, 200MP ISOCELL optics, and Knox Vault enforcements'
    },
    {
      id: 'vivo',
      name: 'Vivo',
      domain: 'Pro Photography',
      subtitle: 'AI Camera Systems',
      icon: Cpu,
      color: 'text-cyan-400',
      border: 'border-cyan-500/10 hover:border-cyan-500/35',
      glow: 'hover:shadow-[0_0_20px_rgba(6,182,212,0.12)] bg-cyan-500/5',
      iconBg: 'bg-cyan-950/30 border-cyan-500/20 text-cyan-400',
      tagline: 'V3 Imaging micro-processors, ZEISS APO chromatics, and extreme sensor setups'
    },
    {
      id: 'xiaomi',
      name: 'Xiaomi',
      domain: 'HyperOS Integration',
      subtitle: 'Smart Ecosystem',
      icon: Layers,
      color: 'text-orange-400',
      border: 'border-orange-500/10 hover:border-orange-500/35',
      glow: 'hover:shadow-[0_0_20px_rgba(249,115,22,0.12)] bg-orange-500/5',
      iconBg: 'bg-orange-950/30 border-orange-500/20 text-orange-400',
      tagline: 'Leica Summilux optics larger arrays, dynamic HyperOS cross-device execution'
    },
    {
      id: 'oneplus',
      name: 'OnePlus',
      domain: 'High Frame Gaming',
      subtitle: 'Gaming Power',
      icon: Zap,
      color: 'text-red-400',
      border: 'border-red-500/10 hover:border-red-500/35',
      glow: 'hover:shadow-[0_0_20px_rgba(239,68,68,0.12)] bg-red-500/5',
      iconBg: 'bg-red-950/30 border-red-500/20 text-red-400',
      tagline: 'Trinity cooling chambers, 120Hz native frame interpolation multipliers'
    },
    {
      id: 'realme',
      name: 'Realme',
      domain: 'Speed Edition Flagships',
      subtitle: 'Premium Performance',
      icon: TrendingUp,
      color: 'text-yellow-400',
      border: 'border-yellow-500/10 hover:border-yellow-500/35',
      glow: 'hover:shadow-[0_0_20px_rgba(234,179,8,0.12)] bg-yellow-500/5',
      iconBg: 'bg-yellow-950/30 border-yellow-500/20 text-yellow-400',
      tagline: 'GT performance managers, extreme 320W rapid liquid charging nodes'
    },
    {
      id: 'oppo',
      name: 'Oppo',
      domain: 'Find Series Optics',
      subtitle: 'AI Camera Systems',
      icon: Brain,
      color: 'text-emerald-400',
      border: 'border-emerald-500/10 hover:border-emerald-500/35',
      glow: 'hover:shadow-[0_0_20px_rgba(16,185,129,0.12)] bg-emerald-500/5',
      iconBg: 'bg-emerald-950/30 border-emerald-500/20 text-emerald-400',
      tagline: 'Dual-periscope telephoto matrices, Hasselblad master calibrations'
    },
    {
      id: 'google-pixel',
      name: 'Google Pixel',
      domain: 'Tensor Core Processing',
      subtitle: 'Smart Ecosystem',
      icon: Bot,
      color: 'text-purple-400',
      border: 'border-purple-500/10 hover:border-purple-500/35',
      glow: 'hover:shadow-[0_0_20px_rgba(192,132,252,0.12)] bg-purple-500/5',
      iconBg: 'bg-purple-950/30 border-purple-500/20 text-purple-400',
      tagline: 'Tensor G4 silicon enclaves, Magic Editor visual models, real-time Gemini Nano'
    }
  ];

  const LIVE_BRANDS = React.useMemo(() => {
    if (smartphones && smartphones.length > 0) {
      return smartphones.map((phone) => {
        let phoneBrandNormalized = phone.brand === 'iphone' ? 'apple' : phone.brand;
        if (phoneBrandNormalized === 'xiaomic' || phoneBrandNormalized === 'xiaomy' || phoneBrandNormalized === 'xiaomi_company') {
          phoneBrandNormalized = 'xiaomi';
        }
        if (phoneBrandNormalized === 'google' || phoneBrandNormalized === 'pixel') {
          phoneBrandNormalized = 'google-pixel';
        }
        const matchedHardcoded = SMARTPHONE_BRANDS.find(
          (b) => b.id === phoneBrandNormalized || b.id === phone.id.replace('phone-', '')
        );

        const iconFallback = matchedHardcoded?.icon || Smartphone;
        const colorFallback = matchedHardcoded?.color || 'text-purple-400';
        const borderFallback = matchedHardcoded?.border || 'border-purple-500/10 hover:border-purple-500/35';
        const glowFallback = matchedHardcoded?.glow || 'hover:shadow-[0_0_20px_rgba(168,85,247,0.12)] bg-purple-500/5';
        const iconBgFallback = matchedHardcoded?.iconBg || 'bg-purple-950/30 border-purple-500/20 text-purple-400';
        const domainFallback = matchedHardcoded?.domain || 'Mobile Hardware';

        return {
          id: phoneBrandNormalized,
          name: phone.name,
          domain: domainFallback,
          subtitle: phone.highlight || 'AI Device Telemetry',
          icon: iconFallback,
          color: colorFallback,
          border: borderFallback,
          glow: glowFallback,
          iconBg: iconBgFallback,
          tagline: phone.specs || 'Specialized system diagnostics and technical reviews.',
          image: phone.image
        };
      });
    }
    return SMARTPHONE_BRANDS;
  }, [smartphones]);

  const getBrandFilteredArticles = () => {
    if (!articles || !selectedBrand) return [];
    let brandLower = selectedBrand.toLowerCase().trim();
    if (brandLower === 'xiaomic' || brandLower === 'xiaomy' || brandLower === 'xiaomi_company') {
      brandLower = 'xiaomi';
    }
    if (brandLower === 'google' || brandLower === 'pixel') {
      brandLower = 'google-pixel';
    }
    const unfiltered = articles.filter(art => {
      const artBrand = getArticleBrand(art);
      return artBrand === brandLower;
    });

    if (companyOrderList && companyOrderList.length > 0) {
      const orderMap = new Map<string, number>(companyOrderList.map((id, index) => [id, index]));
      return [...unfiltered].sort((a, b) => {
        const indexA = orderMap.has(a.id) ? (orderMap.get(a.id) ?? 0) : 9999 + articles.findIndex(x => x.id === a.id);
        const indexB = orderMap.has(b.id) ? (orderMap.get(b.id) ?? 0) : 9999 + articles.findIndex(x => x.id === b.id);
        return indexA - indexB;
      });
    }
    return unfiltered;
  };

  // Find current brand details if a brand is selected
  const activeBrand = LIVE_BRANDS.find(b => {
    let bId = b.id.toLowerCase().trim();
    let sBrand = selectedBrand ? selectedBrand.toLowerCase().trim() : '';
    if (bId === 'xiaomic' || bId === 'xiaomy' || bId === 'xiaomi_company') bId = 'xiaomi';
    if (sBrand === 'xiaomic' || sBrand === 'xiaomy' || sBrand === 'xiaomi_company') sBrand = 'xiaomi';
    if (bId === 'google' || bId === 'pixel') bId = 'google-pixel';
    if (sBrand === 'google' || sBrand === 'pixel') sBrand = 'google-pixel';
    return bId === sBrand;
  });

  if (selectedBrand && activeBrand) {
    const Icon = activeBrand.icon;
    const filteredArticles = getBrandFilteredArticles();
    const activeBrandRawName = activeBrand.name;
    const activeBrandName = (activeBrandRawName.toLowerCase() === 'iphone' || activeBrand.id === 'apple' || activeBrand.id === 'iphone') ? 'Apple' : activeBrandRawName;
    
    const isArticleAdultDetected = checkAdultWords(articleSearchQuery);
    const searchFilteredArticles = isArticleAdultDetected 
      ? [] 
      : filterArticlesFuzzy(filteredArticles, articleSearchQuery);

    return (
      <div className="mx-auto max-w-7xl px-4 py-8 md:py-16 space-y-12">
        {/* Back and Breadcrumb Controls */}
        <div className="flex items-center gap-2.5 font-mono text-[10px] sm:text-xs">
          <button
            onClick={() => onSelectBrand?.(null)}
            className="flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 transition-colors bg-cyan-950/20 px-3 py-1.5 rounded-lg border border-cyan-500/10 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>MOBILES || TECH Hub</span>
          </button>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-400 capitalize">{activeBrandName} Portal</span>
        </div>

        {/* Brand Banner Hero - Desktop Only */}
        <div className="hidden md:flex relative overflow-hidden bg-zinc-950/40 border border-zinc-900/85 rounded-[2rem] p-6 sm:p-8 md:p-12 backdrop-blur-sm text-left flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="absolute top-0 right-0 w-80 h-80 rounded-full filter blur-[100px] opacity-[0.06] transition-opacity pointer-events-none bg-cyan-500" />
          
          <div className="space-y-4 max-w-2xl">
            <div className={`p-3 rounded-2xl border w-fit ${activeBrand.iconBg}`}>
              <Icon className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <span className="font-mono text-xs text-cyan-400 font-semibold tracking-wider block uppercase">
                {activeBrandName.toUpperCase()} HARDWARE ACTIVE STREAM
              </span>
              <h1 className="font-display font-black text-3xl sm:text-4xl md:text-5xl text-white tracking-tight leading-none">
                {activeBrandName} Hub
              </h1>
            </div>
            <p className="font-sans text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-xl">
              {activeBrand.tagline}. Access system diagnostics, specialized core analytics, and all published tech briefs below.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 bg-zinc-900/40 p-4 sm:p-5 rounded-2xl border border-white/5 w-full md:w-auto md:min-w-[240px]">
            <span className="font-mono text-[9px] text-zinc-500 tracking-wider uppercase">Portal Diagnostic Status</span>
            <div className="flex items-center justify-between border-b border-zinc-900/60 pb-2">
              <span className="text-xs text-zinc-400 font-sans">Core Silicon</span>
              <span className="text-xs text-emerald-400 font-semibold font-mono">NOMINAL</span>
            </div>
            <div className="flex items-center justify-between border-b border-zinc-900/60 pb-2">
              <span className="text-xs text-zinc-400 font-sans">Telemetry Stream</span>
              <span className="text-xs text-cyan-400 font-semibold font-mono">LIVE FEED</span>
            </div>
            <div className="flex items-center justify-between pb-0.5">
              <span className="text-xs text-zinc-400 font-sans">Available Feed Units</span>
              <span className="text-xs text-cyan-455 font-semibold font-mono text-cyan-400">
                {searchFilteredArticles.length}
              </span>
            </div>
          </div>
        </div>

        {/* Brand Banner - Mobile Only (Compact & Clean) */}
        <div className="block md:hidden space-y-3 text-left p-5 bg-zinc-950/30 border border-white/5 rounded-2xl relative overflow-hidden backdrop-blur-sm">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full filter blur-3xl opacity-[0.05] pointer-events-none bg-cyan-500" />
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg border ${activeBrand.iconBg}`}>
              <Icon className="h-4 w-4" />
            </div>
            <span className="font-mono text-[10px] text-cyan-400 font-bold tracking-wider uppercase block">
              {activeBrandName.toUpperCase()} ARTICLE HUB
            </span>
          </div>
          <h2 className="font-display font-black text-2xl text-white tracking-tight">
            {activeBrandName} Hub
          </h2>
          <p className="font-sans text-xs text-zinc-400 leading-relaxed">
            Access published tech briefs, official updates, and hardware analyses below.
          </p>
        </div>

        {/* BRAND ARTICLES SEARCH BOX */}
        <div className="w-full max-w-2xl text-left bg-zinc-950/20 p-4 border border-white/5 rounded-2xl">
          <span className="block font-mono text-[9px] text-zinc-500 uppercase tracking-widest mb-2 font-black leading-none">FILTER SPECIFIC INTEL SIGNAL</span>
          <div className="relative group">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
              <Search className={`h-4.5 w-4.5 transition-colors duration-300 ${
                isArticleAdultDetected ? "text-red-500 animate-pulse" : "text-cyan-400 group-focus-within:text-cyan-300"
              }`} />
            </span>
            <input
              type="text"
              value={articleSearchQuery}
              onChange={(e) => setArticleSearchQuery(e.target.value)}
              placeholder={`Search within ${activeBrandName} briefings (e.g., 'silicon', 'camera')...`}
              className={`w-full rounded-xl border bg-[#050508]/85 py-3.5 pl-11 pr-10 text-xs sm:text-sm font-sans tracking-wide text-white outline-none placeholder-zinc-650 transition-all duration-300 ${
                isArticleAdultDetected 
                  ? "border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500/20" 
                  : "border-white/5 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 hover:border-white/10"
              }`}
            />
            {articleSearchQuery && (
              <button
                onClick={() => setArticleSearchQuery('')}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Brand Articles Grid */}
        <div className="space-y-6">
          <div className="text-left hidden md:block">
            <h2 className="font-display font-black text-xl sm:text-2xl text-white tracking-tight uppercase">
              Brand Briefings & Signal Feeds
            </h2>
            <p className="font-sans text-xs text-zinc-500 mt-1">
              Intel feeds and tech analyses specific to {activeBrandName} hardware architecture.
            </p>
          </div>

          {isArticleAdultDetected ? (
            <div className="py-12 px-6 text-center space-y-4 bg-red-950/10 border border-red-500/20 rounded-2xl max-w-2xl mx-auto backdrop-blur-sm">
              <div className="inline-flex items-center justify-center p-3 rounded-full bg-red-500/10 text-red-400 mb-1 animate-bounce">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-red-200">
                Content Safety Standard Check
              </h3>
              <p className="font-sans text-xs text-zinc-400 leading-relaxed">
                Your search query contains terms restricted by Aidellex content guidelines. Please clear your search and query general educational or technical items.
              </p>
              <button 
                onClick={() => setArticleSearchQuery('')}
                className="mt-3 px-5 py-2 text-xs font-mono font-bold text-white bg-red-500 hover:bg-red-600 rounded-lg transition-all"
              >
                Clear Safety Block
              </button>
            </div>
          ) : articleSearchQuery !== '' && searchFilteredArticles.length === 0 ? (
            <div className="py-20 text-center space-y-3 max-w-md mx-auto">
              <AlertTriangle className="h-8 w-8 text-amber-500/70 mx-auto" />
              <div className="font-display font-semibold text-lg text-zinc-300">Not Available</div>
              <p className="font-sans text-xs text-zinc-500 leading-relaxed">
                We found 0 articles matching "{articleSearchQuery}" in the {activeBrandName} database. Try spelling differently or search another keyword.
              </p>
              <button 
                onClick={() => setArticleSearchQuery('')}
                className="mt-2 px-4 py-1.5 text-xs font-mono font-bold text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg transition-all"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {/* 1. Database-filled articles */}
              {searchFilteredArticles.map((art, artIdx) => {
              const brand = selectedBrand || getArticleBrand(art);
              const brandUrlSegment = formatBrandUrl(brand);
              const cleanDesc = stripHtml(art.summary || art.content || '');
              const displayDesc = cleanDesc.length > 120 ? cleanDesc.substring(0, 120) + '...' : cleanDesc;
              const thumbnailSrc = getBrandArticleThumbnail(selectedBrand, artIdx, art.thumbnail);

              return (
                <div
                  key={art.id}
                  onClick={() => {
                    window.history.pushState(null, '', `/category/Mobile_Tech/${brandUrlSegment}/article/${art.slug}`);
                    window.dispatchEvent(new Event('popstate'));
                  }}
                  className="group relative cursor-pointer overflow-hidden bg-[#0a0a0d] border border-white/5 rounded-2xl transition-all duration-300 hover:border-cyan-500/35 hover:shadow-[0_0_20px_rgba(6,182,212,0.06)] flex flex-col h-full justify-between"
                >
                  <div>
                    {/* Thumbnail Image Container */}
                    <div className="relative aspect-square overflow-hidden w-full bg-[#111] border-b border-white/5">
                      <img
                        src={thumbnailSrc}
                        alt={art.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
                    </div>

                    {/* Content Section */}
                    <div className="p-5 md:p-6 space-y-4 text-left">
                      <div className="flex items-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase font-mono shadow-sm bg-cyan-500/10 text-cyan-300 border border-cyan-500/15">
                          {(() => {
                            if (art.productType) {
                              const clean = art.productType.toLowerCase().trim();
                              if (clean === 'smart-phone' || clean === 'smart - phone' || clean === 'smartphone' || clean === 'mobile') return 'MOBILE';
                              if (clean === 'laptop') return 'LAPTOP';
                              if (clean === 'tablet') return 'TABLET';
                              if (clean === 'led') return 'LED';
                              if (clean === 'tech') return 'TECH';
                              if (clean === 'ar') return 'AR';
                              return clean.toUpperCase();
                            }
                            return 'MOBILE';
                          })()}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-base md:text-lg text-white group-hover:text-cyan-400 transition-colors line-clamp-2 leading-relaxed">
                        {art.title}
                      </h3>
                      <p className="font-sans text-xs md:text-sm text-zinc-400 line-clamp-3 leading-relaxed">
                        {displayDesc}
                      </p>
                    </div>
                  </div>

                  {/* Read story footer */}
                  <div className="p-5 md:p-6 pt-0 mt-auto">
                    <div className="pt-4 border-t border-white/5 flex items-center justify-between text-left">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 group-hover:text-cyan-400 transition-colors group-hover:underline">
                        <span>Read Full Story</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500">
                        {art.publishDate || 'Recent'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      </div>
    );
  }

  const isBrandAdultDetected = checkAdultWords(brandSearchQuery);
  const filteredBrands = React.useMemo(() => {
    if (isBrandAdultDetected) return [];
    const trimmed = brandSearchQuery.toLowerCase().trim();
    if (!trimmed) {
      return LIVE_BRANDS;
    }

    const tokens = trimmed.split(/[\s,._/#-]+/).map(t => t.trim()).filter(t => t.length > 0);
    if (tokens.length === 0) {
      return LIVE_BRANDS;
    }

    type ScoredBrand = { brand: typeof LIVE_BRANDS[0]; score: number };
    const scored: ScoredBrand[] = [];

    LIVE_BRANDS.forEach(brand => {
      const nameLower = (brand.name || '').toLowerCase();
      const domainLower = (brand.domain || '').toLowerCase();
      const subtitleLower = (brand.subtitle || '').toLowerCase();
      const taglineLower = (brand.tagline || '').toLowerCase();

      let score = 0;
      let matchedAny = false;

      tokens.forEach(token => {
        let tokenMatch = false;
        if (nameLower.includes(token)) {
          score += 300;
          tokenMatch = true;
        }
        if (domainLower.includes(token)) {
          score += 100;
          tokenMatch = true;
        }
        if (subtitleLower.includes(token)) {
          score += 80;
          tokenMatch = true;
        }
        if (taglineLower.includes(token)) {
          score += 40;
          tokenMatch = true;
        }

        // Fuzzy edit similarity check
        const nameWords = nameLower.split(/[\s,._/#-]+/);
        let bestWordSim = 0;
        nameWords.forEach(w => {
          const sim = getWordSimilarity(token, w);
          if (sim > bestWordSim) bestWordSim = sim;
        });

        if (bestWordSim >= 0.70) {
          score += Math.floor(bestWordSim * 200);
          tokenMatch = true;
        }

        if (tokenMatch) {
          matchedAny = true;
        }
      });

      if (matchedAny) {
        scored.push({ brand, score });
      }
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .map(item => item.brand);
  }, [brandSearchQuery, LIVE_BRANDS, isBrandAdultDetected]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:py-20 space-y-16 lg:space-y-24">
      
      {/* 1. Center Hero Title & Subtitle */}
      <div className="relative text-center max-w-4xl mx-auto space-y-6">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 md:w-[600px] h-32 md:h-72 bg-cyan-500/10 rounded-full blur-[80px] md:blur-[140px] pointer-events-none -z-10" />
        
        <div className="inline-flex items-center gap-1.5 bg-cyan-950/45 border border-cyan-500/20 rounded-full px-4 py-1.5 font-mono text-[10px] sm:text-xs tracking-widest text-cyan-400 font-bold uppercase">
          <span>NEXT GENERATION MOBILE HARDWARE INTEL</span>
        </div>

        <h1 className="font-display font-black text-3xl sm:text-4xl md:text-6xl text-white tracking-tight leading-none bg-clip-text text-transparent bg-gradient-to-r from-white via-cyan-200 to-indigo-100">
          MOBILES || TECH
        </h1>
      </div>

      {/* 2. Brand Grid Section - Futuristic Dark Neon UI matching website theme */}
      <div className="space-y-6">
        <div className="text-left border-l-2 border-cyan-400 pl-4 py-1">
          <h2 className="font-display font-black text-lg sm:text-xl md:text-2xl text-white tracking-tight uppercase">
            Discover by Leading Brands
          </h2>
          <p className="font-sans text-xs text-zinc-400 mt-1">
            Analyze specialized brand telemetry, silicon features, and curated custom mobile diagnostic feeds.
          </p>
        </div>

        {/* BRANDS LIST SEARCH BAR */}
        <div className="w-full max-w-2xl text-left bg-zinc-950/25 p-4 border border-white/5 rounded-2xl">
          <span className="block font-mono text-[9px] text-cyan-500 uppercase tracking-widest mb-2 font-black leading-none">SEARCH BRAND SYSTEM</span>
          <div className="relative group">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
              <Search className={`h-4.5 w-4.5 transition-colors duration-300 ${
                isBrandAdultDetected ? "text-red-500 animate-pulse" : "text-cyan-400 group-focus-within:text-cyan-300"
              }`} />
            </span>
            <input
              type="text"
              value={brandSearchQuery}
              onChange={(e) => setBrandSearchQuery(e.target.value)}
              placeholder="Search for manufacturer names (e.g., 'Apple', 'Samsong', 'Xiaomy')..."
              className={`w-full rounded-xl border bg-[#050508]/85 py-3.5 pl-11 pr-10 text-xs sm:text-sm font-sans tracking-wide text-white outline-none placeholder-zinc-650 transition-all duration-300 ${
                isBrandAdultDetected 
                  ? "border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500/10" 
                  : "border-white/5 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/15 hover:border-white/10"
              }`}
            />
            {brandSearchQuery && (
              <button
                onClick={() => setBrandSearchQuery('')}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {isBrandAdultDetected ? (
          <div className="py-12 px-6 text-center space-y-4 bg-red-950/10 border border-red-500/20 rounded-2xl max-w-2xl mx-auto backdrop-blur-sm">
            <div className="inline-flex items-center justify-center p-3 rounded-full bg-red-500/10 text-red-400 mb-1 animate-pulse">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-red-200">
              Content Safety Standard Check
            </h3>
            <p className="font-sans text-xs text-zinc-400 leading-relaxed">
              Your search query contains terms restricted by Aidellex content guidelines. Please clear your search and query general educational or technical items.
            </p>
            <button 
              onClick={() => setBrandSearchQuery('')}
              className="mt-3 px-5 py-2 text-xs font-mono font-bold text-white bg-red-500 hover:bg-red-600 rounded-lg transition-all"
            >
              Clear Safety Block
            </button>
          </div>
        ) : brandSearchQuery !== '' && filteredBrands.length === 0 ? (
          <div className="py-16 text-center space-y-3 max-w-md mx-auto">
            <AlertTriangle className="h-8 w-8 text-amber-500/70 mx-auto" />
            <div className="font-display font-semibold text-lg text-zinc-300">Not Available</div>
            <p className="font-sans text-xs text-zinc-500 leading-relaxed">
              No matching brands found for "{brandSearchQuery}". Try general spelling combinations or search for a different smartphone brand.
            </p>
            <button 
              onClick={() => setBrandSearchQuery('')}
              className="mt-2 px-4 py-1.5 text-xs font-mono font-bold text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg transition-all"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
            {filteredBrands.map((brand) => {
            const Icon = brand.icon;
            const brandImgUrl = (brand as any).image || brandImages[brand.id] || {
              apple: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80',
              iphone: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80',
              samsung: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&auto=format&fit=crop&q=80',
              vivo: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&auto=format&fit=crop&q=80',
              xiaomi: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=80',
              oneplus: 'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=400&auto=format&fit=crop&q=80',
              realme: 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80',
              oppo: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&auto=format&fit=crop&q=80',
              'google-pixel': 'https://images.unsplash.com/photo-1565630916779-e303be97b6f5?w=400&auto=format&fit=crop&q=80'
            }[brand.id] || 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80';

            return (
              <div
                key={brand.id}
                onClick={() => onSelectBrand?.(brand.id)}
                className={`group cursor-pointer relative overflow-hidden bg-zinc-950/40 border ${brand.border} rounded-xl p-1.5 md:p-2.5 backdrop-blur-sm transition-all duration-300 flex items-center gap-2.5 md:gap-4 h-[110px] md:h-[136px] ${brand.glow}`}
              >
                {/* Brand specific subtle corner glow */}
                <div className={`absolute top-0 right-0 w-24 h-24 md:w-36 md:h-36 rounded-full filter blur-xl opacity-[0.03] transition-opacity duration-300 group-hover:opacity-[0.1] pointer-events-none ${brand.glow}`} />

                {/* Left Side: 1:1 image inside container */}
                <div className="w-[98px] h-[98px] md:w-[118px] md:h-[118px] shrink-0 rounded-lg overflow-hidden border border-zinc-900/80 bg-black/50 relative">
                  <img
                    src={brandImgUrl}
                    alt={`${brand.name} telemetry`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  {/* Floating microbrand logo icon for maximum design high-contrast */}
                  <div className={`absolute top-1 left-1 p-0.5 rounded border backdrop-blur-md shadow-lg transition-transform duration-300 group-hover:scale-110 ${brand.iconBg}`}>
                    <Icon className="h-2.5 w-2.5 md:h-3.5 md:w-3.5" />
                  </div>
                </div>

                {/* Right Side: Original brand details and arrow right aligned */}
                <div className="flex-1 min-w-0 flex flex-col justify-start gap-y-1 md:gap-y-1.5 h-full text-left py-0.5">
                  <div className="flex items-start justify-between gap-1">
                    <div className="space-y-0.5">
                      <h3 className="font-display font-bold text-[11px] sm:text-[12px] md:text-base text-white tracking-tight leading-none group-hover:text-cyan-400 transition-colors">
                        {brand.name}
                      </h3>
                      <span className={`block font-mono text-[7.5px] md:text-[9.5px] font-black tracking-wider leading-none uppercase ${brand.color || 'text-cyan-400'}`}>
                        {brand.subtitle}
                      </span>
                    </div>
                    <div className="p-0.5 rounded bg-white/[0.02] border border-white/5 opacity-40 group-hover:opacity-100 transition-opacity duration-300 shrink-0">
                      <ArrowUpRight className="h-2.5 w-2.5 md:h-3.5 md:w-3.5 text-zinc-400 group-hover:text-cyan-400 transition-colors" />
                    </div>
                  </div>

                  <div className="space-y-1 mt-0.5 md:mt-1">
                    <p className="font-sans text-[8.5px] sm:text-[9.2px] md:text-[11px] text-zinc-400 line-clamp-2 md:line-clamp-3 leading-tight group-hover:text-zinc-300 transition-colors duration-300">
                      {brand.tagline}
                    </p>
                    <div className="flex items-center gap-1 md:gap-1.5 mt-0.5">
                      <span className="inline-block w-1.2 h-1.2 md:w-1.5 md:h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                      <span className="font-mono text-[7px] md:text-[8.5px] text-zinc-500 uppercase tracking-widest font-black leading-none">
                        {brand.domain}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

    </div>
  );
}

/* 6. FUTURISTIC STUDENT ARENA COMING ZONE PAGE */
export function StudentArenaPage({ onNavigate }: { onNavigate: (href: string) => void }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 md:py-24 space-y-16 lg:space-y-24 relative overflow-hidden min-h-screen">
      
      {/* Local keyframe animations for premium rotating borders */}
      <style>{`
        @keyframes rotate-gradient {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.4; filter: blur(50px); }
          50% { opacity: 0.7; filter: blur(70px); }
        }
        .animate-rotate-gradient {
          animation: rotate-gradient 4s linear infinite;
        }
        .animate-pulse-glow {
          animation: pulse-glow 6s ease-in-out infinite;
        }
      `}</style>

      {/* Premium Ambient Light Backdrops & Grid */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-40">
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[700px] h-[550px] bg-purple-500/5 rounded-full blur-[150px] animate-pulse" />
        <div className="absolute bottom-20 left-1/4 -translate-x-1/2 w-[600px] h-[500px] bg-cyan-500/5 rounded-full blur-[140px]" />
        
        {/* Tech Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.012)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.012)_1px,transparent_1px)] bg-[size:40px_40px]" />
      </div>

      {/* Cyber display lines crossing the screen */}
      <div className="absolute left-0 right-0 top-12 h-[1px] bg-gradient-to-r from-transparent via-purple-500/20 to-transparent z-0" />
      <div className="absolute left-0 right-0 bottom-40 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent z-0" />

      {/* Hero Header Section */}
      <div className="relative z-10 text-center max-w-4xl mx-auto space-y-6">
        
        {/* Sparkling Badge */}
        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500/15 to-indigo-500/15 border border-purple-500/30 rounded-full px-5 py-2 font-mono text-xs tracking-widest text-purple-300 font-black uppercase shadow-[0_0_25px_rgba(168,85,247,0.25)] select-none animate-pulse">
          <GraduationCap className="h-4 w-4 text-purple-400" />
          <span>COMING ZONE</span>
        </div>

        {/* Large Cinematic Title */}
        <h1 className="font-display font-black text-4xl sm:text-6xl md:text-7xl text-white tracking-tighter leading-none bg-gradient-to-b from-white via-zinc-200 to-zinc-500 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] uppercase">
          🎓 STUDENT ARENA
        </h1>

        <p className="font-sans text-sm sm:text-base md:text-lg text-zinc-300 leading-relaxed max-w-2xl mx-auto font-medium">
          A futuristic learning platform for students with simple explanations and real-world understanding.
        </p>
      </div>

      {/* Benefits Heading Section */}
      <div className="relative z-10 text-center space-y-2">
        <h2 className="font-display font-black text-xl sm:text-2xl tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 uppercase">
          ✨ BENEFITS
        </h2>
        <div className="h-0.5 w-16 bg-gradient-to-r from-purple-500 to-cyan-500 mx-auto rounded-full" />
      </div>

      {/* Grid: Responsive: 1 box Mobile, 2 boxes Tablet, 2x2 grid Desktop */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 max-w-4xl mx-auto">
        
        {/* Box 1: SPECIAL Launch Timeline CARD (First & Premium Centered design) */}
        <div className="relative group/timeline p-[1.8px] overflow-hidden rounded-2xl transition-all duration-500 hover:scale-[1.015] md:col-span-2 min-h-[190px]">
          
          {/* Animated Gradient Border (Rotating Conic) */}
          <div className="absolute inset-0 z-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 aspect-square w-[220%] -translate-x-1/2 -translate-y-1/2 animate-rotate-gradient bg-[conic-gradient(from_0deg,transparent_25%,#a855f7_45%,#06b6d4_65%,#2dd4bf_80%,transparent_100%)] opacity-70 group-hover/timeline:opacity-100 transition-opacity duration-500" />
          </div>

          {/* Exterior Ambient Bloom Glow */}
          <div className="absolute -inset-4 bg-gradient-to-r from-purple-500/10 to-cyan-500/10 rounded-[2.5rem] blur-xl opacity-40 group-hover/timeline:opacity-80 transition-opacity duration-500 pointer-events-none" />

          {/* Inner Content Block */}
          <div className="relative z-10 w-full h-full bg-gradient-to-br from-[#0c051a] via-[#04040d] to-[#050d1a] rounded-[calc(1rem-1.8px)] p-6 sm:p-8 flex flex-col items-center justify-center text-center overflow-hidden">
            {/* Internal Ambient Glow */}
            <div className="absolute -inset-[10px] bg-gradient-to-r from-purple-500/10 via-indigo-500/5 to-cyan-500/10 rounded-2xl blur-xl pointer-events-none opacity-80" />
            
            <div className="relative z-10 space-y-4 flex flex-col items-center w-full">
              <div className="p-3 rounded-full bg-gradient-to-r from-purple-950/40 to-indigo-950/40 border border-purple-500/30 text-purple-400 group-hover/timeline:scale-110 transition-transform duration-300 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                <Rocket className="h-5 w-5" />
              </div>

              <div className="space-y-1">
                <span className="font-sans text-[10px] font-black tracking-widest text-[#d8b4fe]/90 uppercase">
                  🚀 Launch Timeline
                </span>
                
                {/* Highlight Date */}
                <h2 className="font-display font-black text-2xl sm:text-3xl text-transparent bg-clip-text bg-gradient-to-r from-[#d8b4fe] via-[#a78bfa] to-[#22d3ee] tracking-wider uppercase filter drop-shadow-[0_0_12px_rgba(168,85,247,0.4)] py-1 leading-none">
                  15 August 2026
                </h2>
                
                <p className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mt-1">
                  Expected Opening Date
                </p>
              </div>
            </div>
            
            {/* Edge line glows */}
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-purple-500/40 to-transparent pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent pointer-events-none" />
          </div>
        </div>

        {/* Box 2: 📚 Classes 8th • 9th • 10th */}
        <div className="group/card2 relative p-[1.8px] overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:scale-[1.01] min-h-[180px]">
          
          {/* Animated conic border */}
          <div className="absolute inset-0 z-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 aspect-square w-[250%] -translate-x-1/2 -translate-y-1/2 animate-rotate-gradient bg-[conic-gradient(from_0deg,transparent_30%,#a855f7_45%,#6366f1_65%,transparent_100%)] opacity-30 group-hover/card2:opacity-90 transition-opacity duration-300" />
          </div>

          <div className="relative z-10 w-full h-full bg-[#050510]/90 rounded-[calc(1rem-1.8px)] p-6 sm:p-8 flex flex-col justify-between items-start text-left overflow-hidden">
            <div className="space-y-4 w-full">
              <div className="p-3 rounded-lg bg-purple-950/20 border border-white/5 w-fit group-hover/card2:scale-110 transition-transform duration-300 shadow-md">
                <BookOpen className="h-5 w-5 text-purple-400" />
              </div>
              
              <h3 className="font-display font-black text-base sm:text-lg text-white group-hover/card2:text-purple-300 transition-colors uppercase tracking-wider">
                📚 Classes 8th • 9th • 10th
              </h3>

              <p className="font-sans text-xs sm:text-sm text-zinc-400 group-hover/card2:text-zinc-300 transition-colors leading-relaxed font-semibold">
                Simple learning support for school students with easy understanding.
              </p>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full filter blur-2xl opacity-[0.02] transition-opacity duration-300 group-hover/card2:opacity-[0.1] pointer-events-none bg-purple-950/20" />
          </div>
        </div>

        {/* Box 3: 🌍 Learn with Real Examples */}
        <div className="group/card3 relative p-[1.8px] overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:scale-[1.01] min-h-[180px]">
          
          {/* Animated conic border */}
          <div className="absolute inset-0 z-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 aspect-square w-[250%] -translate-x-1/2 -translate-y-1/2 animate-rotate-gradient bg-[conic-gradient(from_0deg,transparent_30%,#06b6d4_45%,#2dd4bf_65%,transparent_100%)] opacity-30 group-hover/card3:opacity-90 transition-opacity duration-300" />
          </div>

          <div className="relative z-10 w-full h-full bg-[#050510]/90 rounded-[calc(1rem-1.8px)] p-6 sm:p-8 flex flex-col justify-between items-start text-left overflow-hidden">
            <div className="space-y-4 w-full">
              <div className="p-3 rounded-lg bg-cyan-950/20 border border-white/5 w-fit group-hover/card3:scale-110 transition-transform duration-300 shadow-md">
                <Globe className="h-5 w-5 text-cyan-400" />
              </div>
              
              <h3 className="font-display font-black text-base sm:text-lg text-white group-hover/card3:text-cyan-300 transition-colors uppercase tracking-wider">
                🌍 Learn with Real Examples
              </h3>

              <p className="font-sans text-xs sm:text-sm text-zinc-400 group-hover/card3:text-zinc-300 transition-colors leading-relaxed font-semibold">
                Understand every topic using practical real-life examples from daily life.
              </p>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full filter blur-2xl opacity-[0.02] transition-opacity duration-300 group-hover/card3:opacity-[0.1] pointer-events-none bg-cyan-950/20" />
          </div>
        </div>

        {/* Box 4: 🔍 Smart Search System */}
        <div className="group/card4 relative p-[1.8px] overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:scale-[1.01] min-h-[180px]">
          
          {/* Animated conic border */}
          <div className="absolute inset-0 z-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 aspect-square w-[250%] -translate-x-1/2 -translate-y-1/2 animate-rotate-gradient bg-[conic-gradient(from_0deg,transparent_30%,#f59e0b_45%,#a855f7_65%,transparent_100%)] opacity-30 group-hover/card4:opacity-90 transition-opacity duration-300" />
          </div>

          <div className="relative z-10 w-full h-full bg-[#050510]/90 rounded-[calc(1rem-1.8px)] p-6 sm:p-8 flex flex-col justify-between items-start text-left overflow-hidden">
            <div className="space-y-4 w-full">
              <div className="p-3 rounded-lg bg-amber-950/20 border border-white/5 w-fit group-hover/card4:scale-110 transition-transform duration-300 shadow-md">
                <Search className="h-5 w-5 text-amber-400" />
              </div>
              
              <h3 className="font-display font-black text-base sm:text-lg text-white group-hover/card4:text-amber-300 transition-colors uppercase tracking-wider">
                🔍 Smart Search System
              </h3>

              <p className="font-sans text-xs sm:text-sm text-zinc-400 group-hover/card4:text-zinc-300 transition-colors leading-relaxed font-semibold">
                Search any topic and quickly find simple explanations with real examples.
              </p>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full filter blur-2xl opacity-[0.02] transition-opacity duration-300 group-hover/card4:opacity-[0.1] pointer-events-none bg-amber-950/20" />
          </div>
        </div>

      </div>

      {/* Centered Hinglish Quote Section with Glow */}
      <div className="relative z-10 max-w-2xl mx-auto text-center py-8 px-5 border border-purple-500/10 bg-purple-950/5 rounded-2xl backdrop-blur-sm shadow-[0_0_25px_rgba(168,85,247,0.03)] space-y-3">
        <p className="font-display font-bold text-base sm:text-lg md:text-xl text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-pink-300 to-cyan-300 leading-relaxed filter drop-shadow-[0_0_12px_rgba(168,85,247,0.3)]">
          ✨ “Wait karo bhai… Student Arena future me next-level learning experience lekar aa raha hai 🚀”
        </p>
        <p className="font-mono text-[10px] sm:text-xs text-zinc-500 uppercase tracking-widest font-bold">
          Simple learning • Real examples • Smart understanding
        </p>
      </div>

      {/* Bottom Navigation Link Back */}
      <div className="relative z-10 flex flex-col items-center gap-4 pt-4">
        <button
          onClick={() => onNavigate('/')}
          className="group/btn relative inline-flex items-center gap-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-purple-500/30 px-8 py-4 font-display text-xs font-black uppercase tracking-widest text-[#d8b4fe] hover:text-white transition-all duration-300 cursor-pointer select-none"
        >
          <ArrowLeft className="h-4.5 w-4.5 transition-transform group-hover/btn:-translate-x-1.5" />
          <span>Back To Hub</span>
        </button>
      </div>

    </div>
  );
}
