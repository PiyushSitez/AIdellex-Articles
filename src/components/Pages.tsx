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
import { getArticleHeadingFontCss } from '../lib/articleEngine';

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
          Welcome to the data protection governance matrix of <span className="text-white font-semibold">AI Dellex</span> (<a href="https://aidellex.in" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400 transition-colors underline decoration-cyan-500/30">https://aidellex.in</a>). This Privacy Policy provides a comprehensive, fully transparent overview of how we gather, protect, use, and process your structural, user, and device parameters to ensure safe browsing.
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
              This Privacy Policy explains exactly how AI Dellex collects, uses, shares, and secures the data generated of your interactive sessions. By visiting or editing components of our portal at <a href="https://aidellex.in" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">https://aidellex.in</a>, you officially consent to the computational methodologies described in this unified policy. We strive to present these regulations in straightforward, natural English, keeping complex legalese to an absolute minimum while ensuring complete compliance.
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
          Welcome to the formal system covenants, software agreements, and media licenses of <span className="text-white font-semibold">AI Dellex</span> (<a href="https://aidellex.in" target="_blank" rel="noopener noreferrer" className="hover:text-purple-400 transition-colors underline decoration-purple-500/30">https://aidellex.in</a>). These Terms & Conditions outline the rules, restrictions, and compliance boundaries governing your interactive sessions on our consumer electronics reviews portal.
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

/* 3. PREMIUM EDITORIAL ABOUT VIEW */
export function AboutPage({ isEditMode = false, activeElementId = null, onSelectElement, customizations }: PageProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-5 pb-12 md:pt-8 md:pb-16 space-y-8 font-sans text-[#1F1F1F] dark:text-zinc-100 transition-colors duration-300">
      <style>{`
        @keyframes aidellex-gradient-flow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .aidellex-brand-gradient-text {
          background: linear-gradient(90deg, #FACC15 0%, #F97316 26%, #3B82F6 54%, #A855F7 78%, #FACC15 100%);
          background-size: 240% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: aidellex-gradient-flow 5s ease infinite;
        }
        .aidellex-story-gradient-text {
          background: linear-gradient(90deg, #EF4444 0%, #F97316 38%, #F59E0B 72%, #EF4444 100%);
          background-size: 220% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: aidellex-gradient-flow 4.5s ease infinite;
        }
        .aidellex-mission-gradient-text {
          background: linear-gradient(90deg, #F59E0B 0%, #FB7185 38%, #EA580C 72%, #F59E0B 100%);
          background-size: 220% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: aidellex-gradient-flow 4.8s ease infinite;
        }
      `}</style>
      
      {/* 1. CLEAN HEADER (Moved higher, no 'About Us' label, short mobile subtitle) */}
      <div className="space-y-2.5 text-left border-b border-gray-200 dark:border-white/10 pb-6">
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-[#1F1F1F] dark:text-white tracking-tight leading-tight">
          About <span className="aidellex-brand-gradient-text">Aidellex</span>
        </h1>
        <p className="sm:hidden text-[#5F6368] dark:text-zinc-400 text-xs leading-relaxed">
          Latest tech products, honest reviews &amp; innovation news.
        </p>
        <EditableNode
          id="about_intro"
          defaultText="Aidellex is a modern technology publication dedicated to clear, structured coverage of smartphones, consumer hardware, new product launches, and digital innovation."
          asComponent="p"
          isEditMode={isEditMode}
          activeElementId={activeElementId}
          onSelectElement={onSelectElement}
          customizations={customizations}
          defaultClass="hidden sm:block text-[#5F6368] dark:text-zinc-400 text-base max-w-3xl leading-relaxed"
        />
      </div>

      {/* 2. TWO BORDERLESS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* Box 1: 'Story' gradient title inside + 'Founded in 2026...' slightly larger text + 'Founder Piyush Sharma' at bottom */}
        <div className="bg-[#F4F6F9] dark:bg-[#111217] rounded-[26px] p-6 sm:p-8 flex flex-col justify-between space-y-6 transition-colors duration-300">
          <div className="space-y-3 text-left">
            <h2 className="font-display font-bold text-2xl sm:text-[28px] tracking-tight leading-tight">
              <span className="aidellex-story-gradient-text">Story</span>
            </h2>
            <EditableNode
              id="about_card_p1"
              defaultText="Founded in 2026 in Hinganghat, Maharashtra, India, Aidellex was built to deliver fast, distraction-free technology reviews and product intelligence that readers can trust."
              asComponent="p"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="text-base sm:text-[17px] text-[#1F1F1F] dark:text-zinc-200 leading-relaxed font-medium"
            />
          </div>

          <div className="pt-4 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-xs text-[#5F6368] dark:text-zinc-400">
            <span className="font-semibold text-[#1F1F1F] dark:text-white">Founder Piyush Sharma</span>
            <span>Hinganghat, MH, India</span>
          </div>
        </div>

        {/* Box 2: 'Mission' warm variation gradient title + intention statement + 'Managed by Revealex Team' at bottom */}
        <div className="bg-[#F4F6F9] dark:bg-[#111217] rounded-[26px] p-6 sm:p-8 flex flex-col justify-between space-y-6 transition-colors duration-300">
          <div className="space-y-3 text-left">
            <h2 className="font-display font-bold text-2xl sm:text-[28px] tracking-tight leading-tight">
              <span className="aidellex-mission-gradient-text">Mission</span>
            </h2>
            <EditableNode
              id="about_widget_p1"
              defaultText="Our goal is to make technology simple and transparent for everyone—bringing you accurate smartphone comparisons, real hardware insights, and timely tech updates without clutter."
              asComponent="p"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="text-base sm:text-[17px] text-[#1F1F1F] dark:text-zinc-200 leading-relaxed font-medium"
            />
          </div>

          <div className="pt-4 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-xs text-[#5F6368] dark:text-zinc-400">
            <span className="font-semibold text-[#1F1F1F] dark:text-white">Managed by Revealex Team</span>
            <span>Editorial &amp; Tech Desk</span>
          </div>
        </div>

      </div>

      {/* 3. WHAT WE COVER (Borderless short-text boxes: all 4 visible on mobile & PC) */}
      <section className="space-y-4 pt-1">
        <h2 className="font-display font-bold text-xl sm:text-2xl text-[#1F1F1F] dark:text-white tracking-tight text-left">
          What We Cover
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-[#F4F6F9] dark:bg-[#111217] rounded-[22px] py-5 px-4 flex items-center justify-center text-center transition-colors duration-300">
            <span className="font-display font-bold text-sm sm:text-base text-[#1F1F1F] dark:text-white">
              Tech Articles
            </span>
          </div>

          <div className="bg-[#F4F6F9] dark:bg-[#111217] rounded-[22px] py-5 px-4 flex items-center justify-center text-center transition-colors duration-300">
            <span className="font-display font-bold text-sm sm:text-base text-[#1F1F1F] dark:text-white">
              Tech News
            </span>
          </div>

          <div className="bg-[#F4F6F9] dark:bg-[#111217] rounded-[22px] py-5 px-4 flex items-center justify-center text-center transition-colors duration-300">
            <span className="font-display font-bold text-sm sm:text-base text-[#1F1F1F] dark:text-white">
              Tech Company
            </span>
          </div>

          <div className="bg-[#F4F6F9] dark:bg-[#111217] rounded-[22px] py-5 px-4 flex items-center justify-center text-center transition-colors duration-300">
            <span className="font-display font-bold text-sm sm:text-base text-[#1F1F1F] dark:text-white">
              Tech Blog
            </span>
          </div>
        </div>
      </section>

      {/* 4. MOBILE: Centered Large Blue Button with Grey Border ('Talk to Aidellex', no outer box) */}
      <div className="sm:hidden flex justify-center w-full pt-2">
        <Link
          href="/contact"
          className="w-full py-4 px-6 rounded-full bg-[#1967D2] hover:bg-[#1557B0] border border-gray-300 dark:border-zinc-500 text-white font-display font-bold text-base flex items-center justify-center gap-2 text-center transition-all cursor-pointer"
        >
          <span>Talk to Aidellex</span>
          <ArrowRight className="h-4.5 w-4.5 text-white shrink-0" />
        </Link>
      </div>

      {/* 4. TABLET & DESKTOP: Existing Contact Banner Unchanged */}
      <div className="hidden sm:flex flex-row items-center justify-between gap-5 bg-[#E8F0FE] dark:bg-[#111826] rounded-[26px] p-6 sm:p-7 text-left transition-colors duration-300">
        <div className="space-y-1">
          <h3 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
            Get in Touch with Aidellex
          </h3>
          <p className="text-xs sm:text-sm text-[#3C4043] dark:text-zinc-300">
            Managed by Revealex Team
          </p>
        </div>

        <Link
          href="/contact"
          className="group inline-flex items-center gap-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] px-6 py-3 text-sm font-medium text-white transition-all cursor-pointer shrink-0"
        >
          <span>Contact Us</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

    </div>
  );
}

/* 4. CLEAN PREMIUM CONTACT PAGE (MATCHING SITE TYPOGRAPHY & BORDERLESS THEME) */
export function ContactPage({ isEditMode = false, activeElementId = null, onSelectElement, customizations }: PageProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [subReceipt, setSubReceipt] = useState<string | null>(null);
  const [phoneTouched, setPhoneTouched] = useState(false);

  const [aiAssistantVisible, setAiAssistantVisible] = useState<boolean>(() => {
    const localVal = localStorage.getItem('aidellex_ai_assistant_visible');
    return localVal !== 'false';
  });

  useEffect(() => {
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

    if (formData.phone.length !== 10) {
      setPhoneTouched(true);
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');

    const YOUR_SERVICE_ID = "Aidellex_Team";
    const YOUR_TEMPLATE_ID = "template_ch7ye7u";
    const YOUR_PUBLIC_KEY = "gb92OovLQLdQDWah9";
    const YOUR_AUTO_REPLY_TEMPLATE_ID = "template_di74tif";

    const serviceId = ((YOUR_SERVICE_ID as string) !== "YOUR_SERVICE_ID" && YOUR_SERVICE_ID) || (import.meta as any).env.VITE_EMAILJS_SERVICE_ID;
    const templateId = ((YOUR_TEMPLATE_ID as string) !== "YOUR_TEMPLATE_ID" && YOUR_TEMPLATE_ID) || (import.meta as any).env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = ((YOUR_PUBLIC_KEY as string) !== "YOUR_PUBLIC_KEY" && YOUR_PUBLIC_KEY) || (import.meta as any).env.VITE_EMAILJS_PUBLIC_KEY;
    const autoReplyTemplateId = ((YOUR_AUTO_REPLY_TEMPLATE_ID as string) !== "YOUR_AUTO_REPLY_TEMPLATE_ID" && YOUR_AUTO_REPLY_TEMPLATE_ID);

    if (serviceId && templateId && publicKey && formRef.current) {
      try {
        emailjs.init(publicKey);
        await emailjs.sendForm(serviceId, templateId, formRef.current, publicKey);

        if (autoReplyTemplateId) {
          const autoReplyParams = {
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            message: formData.message,
          };
          await emailjs.send(serviceId, autoReplyTemplateId, autoReplyParams, publicKey);
        }

        setSubmitStatus('success');
        setSubReceipt(`AI-MSG-${Math.floor(Math.random() * 900000 + 100000)}`);
        setFormData({ name: '', email: '', phone: '', message: '' });
        setPhoneTouched(false);
      } catch (error) {
        console.error('[EMAILJS ERROR]:', error);
        setSubmitStatus('error');
      } finally {
        setIsSubmitting(false);
      }
    } else {
      setTimeout(() => {
        setIsSubmitting(false);
        setSubmitStatus('success');
        setSubReceipt(`AI-MSG-${Math.floor(Math.random() * 900000 + 100000)}`);
        setFormData({ name: '', email: '', phone: '', message: '' });
        setPhoneTouched(false);
      }, 1500);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-5 pb-12 md:pt-8 md:pb-16 space-y-8 font-sans text-[#1F1F1F] dark:text-zinc-100 transition-colors duration-300">
      
      {/* Clean Header */}
      <div className="space-y-2.5 text-left border-b border-gray-200 dark:border-white/10 pb-6">
        <EditableNode
          id="contact_title"
          defaultText="Contact Us"
          asComponent="h1"
          isEditMode={isEditMode}
          activeElementId={activeElementId}
          onSelectElement={onSelectElement}
          customizations={customizations}
          defaultClass="font-display font-bold text-3xl sm:text-5xl text-[#1F1F1F] dark:text-white tracking-tight leading-tight"
        />
        <EditableNode
          id="contact_sub"
          defaultText="Have a question, feedback, or media inquiry? Send a message directly to the Aidellex team."
          asComponent="p"
          isEditMode={isEditMode}
          activeElementId={activeElementId}
          onSelectElement={onSelectElement}
          customizations={customizations}
          defaultClass="text-xs sm:text-base text-[#5F6368] dark:text-zinc-400 leading-relaxed"
        />
      </div>

      {/* Borderless Surface Form Card */}
      <div className="bg-[#F4F6F9] dark:bg-[#111217] rounded-[28px] p-6 sm:p-8 transition-colors duration-300">
        <AnimatePresence mode="wait">
          {submitStatus !== 'success' ? (
            <motion.form
              key="contact-form"
              id="contact-form"
              ref={formRef}
              onSubmit={handleSubmit}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-5 text-left"
            >
              {submitStatus === 'error' && (
                <div className="p-4 rounded-2xl bg-[#FCE8E6] dark:bg-red-950/30 flex items-start gap-3 text-left">
                  <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-display font-bold text-[#1F1F1F] dark:text-white text-sm">Failed to send message</h4>
                    <p className="text-[#3C4043] dark:text-zinc-300 text-xs mt-0.5">Please check your details and try again.</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs sm:text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                    Your Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#181A22] py-3.5 px-4 text-sm font-sans text-[#1F1F1F] dark:text-white placeholder-[#5F6368] dark:placeholder-zinc-500 outline-none focus:ring-2 focus:ring-[#1967D2] focus:border-transparent transition-all"
                  />
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label className="block text-xs sm:text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="name@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#181A22] py-3.5 px-4 text-sm font-sans text-[#1F1F1F] dark:text-white placeholder-[#5F6368] dark:placeholder-zinc-500 outline-none focus:ring-2 focus:ring-[#1967D2] focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="block text-xs sm:text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                    Phone Number
                  </label>
                  <span className="text-xs font-sans text-[#5F6368] dark:text-zinc-400 select-none">
                    {formData.phone.length}/10 digits
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6368] dark:text-zinc-400 flex items-center">
                    <Phone className="h-4 w-4" />
                  </div>
                  <input
                    type="tel"
                    name="phone"
                    required
                    inputMode="numeric"
                    pattern="[0-9]{10}"
                    placeholder="Enter your 10-digit phone number"
                    onBlur={handlePhoneBlur}
                    value={formData.phone}
                    onChange={handlePhoneChange}
                    className={`w-full rounded-2xl border bg-white dark:bg-[#181A22] py-3.5 pl-11 pr-4 text-sm font-sans text-[#1F1F1F] dark:text-white placeholder-[#5F6368] dark:placeholder-zinc-500 outline-none transition-all ${
                      isPhoneInvalid
                        ? 'border-red-500 focus:ring-2 focus:ring-red-500/40'
                        : 'border-gray-200 dark:border-white/10 focus:ring-2 focus:ring-[#1967D2] focus:border-transparent'
                    }`}
                  />
                </div>
                {isPhoneInvalid && (
                  <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-sans pt-0.5">
                    <AlertCircle className="h-3.5 w-3.5 inline shrink-0" />
                    <span>Phone number must be 10 digits</span>
                  </p>
                )}
              </div>

              {/* Message */}
              <div className="space-y-1.5">
                <label className="block text-xs sm:text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                  Message
                </label>
                <textarea
                  name="message"
                  required
                  rows={5}
                  placeholder="Write your message here..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#181A22] py-3.5 px-4 text-sm font-sans text-[#1F1F1F] dark:text-white placeholder-[#5F6368] dark:placeholder-zinc-500 outline-none focus:ring-2 focus:ring-[#1967D2] focus:border-transparent transition-all"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] py-3.5 px-6 text-sm font-sans font-medium text-white cursor-pointer active:scale-[0.99] transition-all disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Sending Message...</span>
                  </span>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Send Message</span>
                  </>
                )}
              </button>
            </motion.form>
          ) : (
            <motion.div
              key="success-card"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="text-center py-8 space-y-4"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-xl text-[#1F1F1F] dark:text-white">
                  Message Sent Successfully
                </h3>
                <p className="font-sans text-sm text-[#5F6368] dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
                  Thank you for reaching out. Our team has received your message. Reference ID: <span className="font-semibold text-[#1F1F1F] dark:text-white">{subReceipt}</span>
                </p>
              </div>
              
              <div className="pt-3">
                <button
                  onClick={() => {
                    setSubmitStatus('idle');
                    setSubReceipt(null);
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#E8F0FE] hover:bg-[#D2E3FC] text-[#174EA6] dark:bg-[#111826] dark:text-[#93C5FD] text-xs font-sans font-medium transition-all cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Aidellex AI Assistant Card */}
      {aiAssistantVisible && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 bg-[#E8F0FE] dark:bg-[#111826] rounded-[26px] p-6 sm:p-7 text-left transition-colors duration-300">
          <div className="space-y-1 max-w-lg">
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
              Aidellex AI Assistant
            </h2>
            <p className="font-sans text-xs sm:text-sm text-[#3C4043] dark:text-zinc-300 leading-relaxed">
              Ask questions about smartphones, technology reviews, and Aidellex articles.
            </p>
          </div>

          <button
            onClick={() => {
              window.history.pushState(null, '', '/ai-assistant');
              window.dispatchEvent(new Event('popstate'));
            }}
            className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#1967D2] hover:bg-[#1557B0] text-white text-sm font-sans font-medium transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            <span>Ask Aidellex AI</span>
          </button>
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
  if (
    userThumbnail &&
    (userThumbnail.startsWith('http') ||
      userThumbnail.startsWith('data:image/') ||
      userThumbnail.startsWith('/'))
  ) {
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
  const [hasLoadedSmartphones, setHasLoadedSmartphones] = useState<boolean>(() => {
    try {
      const cached = localStorage.getItem('aidellex_smartphones_cache');
      return Boolean(cached && JSON.parse(cached).length > 0);
    } catch {
      return false;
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
      } finally {
        setHasLoadedSmartphones(true);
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

    const targetPath = prefix ? `${prefix}/company` : '/company';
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
  const activeBrand = React.useMemo(() => {
    if (!selectedBrand) return null;
    let sBrand = selectedBrand.toLowerCase().trim();
    if (sBrand === 'xiaomic' || sBrand === 'xiaomy' || sBrand === 'xiaomi_company') sBrand = 'xiaomi';
    if (sBrand === 'google' || sBrand === 'pixel') sBrand = 'google-pixel';
    if (sBrand === 'iphone') sBrand = 'apple';

    const matchKey = (bIdRaw: string) => {
      let bId = bIdRaw.toLowerCase().trim();
      if (bId === 'xiaomic' || bId === 'xiaomy' || bId === 'xiaomi_company') bId = 'xiaomi';
      if (bId === 'google' || bId === 'pixel') bId = 'google-pixel';
      if (bId === 'iphone') bId = 'apple';
      return bId === sBrand;
    };

    return LIVE_BRANDS.find(b => matchKey(b.id)) || SMARTPHONE_BRANDS.find(b => matchKey(b.id)) || null;
  }, [selectedBrand, LIVE_BRANDS]);

  if (selectedBrand && !activeBrand) {
    if (!hasLoadedSmartphones) {
      return <div className="min-h-[65vh]" />;
    }
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 sm:py-32 text-center flex flex-col items-center justify-center min-h-[65vh]">
        <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#5F6368] dark:text-zinc-500 mb-3">
          Error 404
        </span>
        <h1 className="font-display font-bold text-4xl sm:text-5xl text-[#1F1F1F] dark:text-white tracking-tight">
          Page Not Found
        </h1>
        <p className="mt-4 text-sm sm:text-base font-sans text-[#5F6368] dark:text-zinc-400 max-w-md leading-relaxed">
          The company page you are looking for doesn&apos;t exist on Aidellex.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              window.history.pushState(null, '', '/');
              window.dispatchEvent(new Event('popstate'));
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#1967D2] hover:bg-[#174EA6] text-white px-6 py-2.5 text-sm font-sans font-medium transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (onSelectBrand) {
                onSelectBrand(null);
              } else {
                window.history.pushState(null, '', '/company');
                window.dispatchEvent(new Event('popstate'));
              }
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#F1F3F4] hover:bg-[#E8EAED] text-[#1F1F1F] dark:bg-white/[0.08] dark:hover:bg-white/15 dark:text-zinc-200 px-6 py-2.5 text-sm font-sans font-medium transition-colors cursor-pointer"
          >
            <span>All Companies</span>
          </button>
        </div>
      </div>
    );
  }

  if (selectedBrand && activeBrand) {
    const filteredArticles = getBrandFilteredArticles();
    const activeBrandRawName = activeBrand.name;
    const activeBrandName = (activeBrandRawName.toLowerCase() === 'iphone' || activeBrand.id === 'apple' || activeBrand.id === 'iphone')
      ? 'Apple'
      : (activeBrandRawName.toLowerCase() === 'google pixel' || activeBrand.id === 'google-pixel')
        ? 'Google'
        : activeBrandRawName;
    const activeBrandUpper = activeBrandName.toUpperCase();
    
    const isArticleAdultDetected = checkAdultWords(articleSearchQuery);
    const searchFilteredArticles = isArticleAdultDetected 
      ? [] 
      : filterArticlesFuzzy(filteredArticles, articleSearchQuery);

    return (
      <div className="mx-auto max-w-7xl px-4 py-10 md:py-14 space-y-7">
        {/* Brand Header with Left Circular Borderless Back Icon Button & Wide Search Bar */}
        <div className="space-y-5 text-left">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              aria-label="Back to Home"
              onClick={() => {
                window.history.pushState(null, '', '/');
                window.dispatchEvent(new Event('popstate'));
              }}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center bg-[#E8F0FE] text-[#174EA6] hover:bg-[#D2E3FC] dark:bg-[#111826] dark:text-[#93C5FD] dark:hover:bg-[#162033] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-[#1F1F1F] dark:text-white tracking-tight uppercase leading-none">
              {activeBrandUpper}
            </h1>
          </div>

          <div className="w-full">
            <div className="relative group w-full">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                <Search className={`h-4.5 w-4.5 transition-colors duration-200 ${
                  isArticleAdultDetected ? "text-red-500" : "text-[#5F6368] dark:text-zinc-400"
                }`} />
              </span>
              <input
                type="text"
                value={articleSearchQuery}
                onChange={(e) => setArticleSearchQuery(e.target.value)}
                placeholder={`Search ${activeBrandUpper} articles...`}
                className={`w-full rounded-full bg-[#F1F3F4] dark:bg-[#111217] py-3.5 pl-11 pr-10 text-sm font-sans text-[#1F1F1F] dark:text-white outline-none placeholder-[#5F6368] dark:placeholder-zinc-500 transition-all duration-200 ${
                  isArticleAdultDetected 
                    ? "ring-2 ring-red-500/50" 
                    : "focus:ring-2 focus:ring-[#1967D2]"
                }`}
              />
              {articleSearchQuery && (
                <button
                  onClick={() => setArticleSearchQuery('')}
                  className="absolute inset-y-0 right-0 flex items-center pr-4 text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Brand Articles Grid */}
        <div>
          {isArticleAdultDetected ? (
            <div className="py-12 px-6 text-center space-y-4 bg-[#FCE8E6] dark:bg-red-950/20 rounded-[28px] max-w-2xl mx-auto">
              <div className="inline-flex items-center justify-center p-3 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 mb-1">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#1F1F1F] dark:text-white">
                Content Safety Standard Check
              </h3>
              <p className="font-sans text-sm text-[#3C4043] dark:text-zinc-300 leading-relaxed">
                Your search query contains restricted terms. Please clear your search and try another keyword.
              </p>
              <button 
                onClick={() => setArticleSearchQuery('')}
                className="mt-2 px-5 py-2.5 text-xs font-sans font-medium text-white bg-red-600 hover:bg-red-700 rounded-full transition-all cursor-pointer"
              >
                Clear Search
              </button>
            </div>
          ) : searchFilteredArticles.length === 0 ? (
            <div className="py-16 text-center max-w-md mx-auto">
              <div className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
                No {activeBrandUpper} Articles Yet
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                      window.history.pushState(null, '', `/company/${brandUrlSegment}/${art.slug}`);
                      window.dispatchEvent(new Event('popstate'));
                    }}
                    className="group relative cursor-pointer overflow-hidden bg-[#F4F6F9] hover:bg-[#E9EEF6] dark:bg-[#111217] dark:hover:bg-[#161822] rounded-[26px] p-2 transition-colors duration-300 flex flex-col h-full"
                  >
                    <div className="relative aspect-video overflow-hidden w-full rounded-[20px] bg-black/5 dark:bg-zinc-900">
                      <img
                        src={thumbnailSrc}
                        alt={art.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    <div className="flex flex-col flex-grow px-3 pt-4 pb-2.5 justify-between text-left">
                      <div className="space-y-2">
                        <h3
                          className="font-display font-bold text-lg md:text-xl text-[#1F1F1F] dark:text-white group-hover:text-[#1967D2] dark:group-hover:text-[#8AB4F8] transition-colors line-clamp-2 leading-snug"
                          style={getArticleHeadingFontCss(art) ? { fontFamily: getArticleHeadingFontCss(art) } : undefined}
                        >
                          {art.title}
                        </h3>
                        <p className="font-sans text-sm text-[#3C4043] dark:text-zinc-300 line-clamp-2 leading-relaxed">
                          {displayDesc}
                        </p>
                      </div>

                      <div className="pt-4 mt-auto flex items-center justify-between gap-2">
                        <span className="text-xs font-sans text-[#5F6368] dark:text-zinc-400">
                          {art.publishDate || 'Recent'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-sm font-medium text-[#1967D2] dark:text-[#8AB4F8] group-hover:underline">
                          <span>Read article</span>
                          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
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
          Company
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
