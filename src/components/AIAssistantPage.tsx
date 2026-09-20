import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, Sparkles, Send, Trash2, ArrowLeft, RefreshCw, 
  MessageSquare, Brain, Search, HelpCircle, Check, 
  Clock, ArrowUpRight, ChevronRight, Zap, Play, CornerDownLeft
} from 'lucide-react';
import { Article } from '../types';
import { supabase } from '../lib/supabase';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface AIAssistantPageProps {
  onNavigate: (path: string) => void;
  allArticles: Article[];
}

export function AIAssistantPage({ onNavigate, allArticles }: AIAssistantPageProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Suggested starter queries
  const suggestedQuestions = [
    "What is Bitcoin?",
    "What is Ethereum?",
    "Explain Blockchain.",
    "Show latest crypto articles.",
    "Best investment tips for beginners.",
    "Recommend Aidellex articles."
  ];

  // Initialize page & session
  useEffect(() => {
    // Generate or fetch session ID
    let sId = localStorage.getItem('aidellex_ai_session_id');
    if (!sId) {
      sId = 'ax-session-' + Math.random().toString(36).substring(2, 11);
      localStorage.setItem('aidellex_ai_session_id', sId);
    }
    setActiveSessionId(sId);

    // Initial message
    const savedMessages = localStorage.getItem('aidellex_ai_messages');
    if (savedMessages) {
      try {
        setMessages(JSON.parse(savedMessages));
      } catch (e) {
        loadDefaultIntro();
      }
    } else {
      loadDefaultIntro();
    }
  }, []);

  const loadDefaultIntro = () => {
    const welcomeMsg: Message = {
      id: 'welcome',
      role: 'assistant',
      content: "Hello! I am **Aidellex AI**, your premium intelligent assistant. 🌟\n\nAsk me anything about **Crypto**, **Finance**, **Investing**, **Technology**, **Smartphones**, or Aidellex publications. I have direct access to Aidellex news archives to provide you with verified articles, detailed summaries, and interactive links.\n\nHow can I elevate your intelligence matrix today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages([welcomeMsg]);
    localStorage.setItem('aidellex_ai_messages', JSON.stringify([welcomeMsg]));
  };

  // Scroll to bottom helper
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Log user activity into dashboard analytics local database and Supabase cloud log
  const logConversationToAnalytics = (userMsg: string, aiResp: string) => {
    // Detect potential category/topic category mappings based on keywords
    let topic = 'General';
    const lowercaseMsg = userMsg.toLowerCase();
    if (lowercaseMsg.includes('bitcoin') || lowercaseMsg.includes('ethereum') || lowercaseMsg.includes('crypto')) {
      topic = 'Crypto';
    } else if (lowercaseMsg.includes('invest') || lowercaseMsg.includes('finance') || lowercaseMsg.includes('earning') || lowercaseMsg.includes('money')) {
      topic = 'Finance';
    } else if (lowercaseMsg.includes('phone') || lowercaseMsg.includes('smartphone') || lowercaseMsg.includes('samsung') || lowercaseMsg.includes('iphone')) {
      topic = 'Smartphones';
    } else if (lowercaseMsg.includes('ai') || lowercaseMsg.includes('artificial') || lowercaseMsg.includes('robot')) {
      topic = 'AI & Future Tech';
    }

    // 1. Log to local storage for instant dashboard analytics load
    try {
      const stored = localStorage.getItem('aidellex_ai_analytics_logs');
      let logs = [];
      if (stored) {
        logs = JSON.parse(stored);
      }

      const newLog = {
        id: 'log-' + Math.random().toString(36).substring(2, 11),
        userMessage: userMsg,
        aiResponse: aiResp,
        timestamp: new Date().toISOString(),
        sessionId: activeSessionId,
        topic: topic
      };

      logs.unshift(newLog);
      localStorage.setItem('aidellex_ai_analytics_logs', JSON.stringify(logs));
    } catch (e) {
      console.warn('[Local Analytics Logger] Could not persist logs locally:', e);
    }

    // 2. Log to online Supabase database table `ai_chat_logs` for professional multi-user telemetry
    try {
      supabase.from('ai_chat_logs').insert([
        {
          user_message: userMsg,
          ai_response: aiResp,
          session_id: activeSessionId,
          topic: topic,
          timestamp: new Date().toISOString()
        }
      ]).then(({ error }) => {
        if (error) {
          console.warn('[Supabase Database Logger] Row insert skipped (Note: This is expected if you haven\'t run /supabase_ai_chat.sql in your Supabase SQL editor yet):', error.message);
        } else {
          console.log('[Supabase Database Logger] Successfully synced log record in Supabase database!');
        }
      });
    } catch (err: any) {
      console.error('[Supabase Logger Error] Pipeline crashed:', err.message || err);
    }
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    // Create user message
    const userMsg: Message = {
      id: Math.random().toString(),
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    localStorage.setItem('aidellex_ai_messages', JSON.stringify(updatedMessages));
    setInputValue('');
    setIsTyping(true);

    try {
      // Clean articles metadata to pack as a rich, compact context format
      const packagedArticles = allArticles.map(a => ({
        title: a.title,
        slug: a.slug,
        summary: a.summary,
        category: a.category
      }));

      // Pull conversational context history (last 8 messages)
      const chatHistory = messages.slice(-8).map(m => ({
        role: m.role,
        content: m.content
      }));

      let responseText = '';
      let fetchSucceeded = false;
      let diagnosticNotes = '';

      // PIEPELINE TRANSIT 1: Try invoking secure Supabase Edge Function (Best Practice)
      try {
        console.log('[Aidellex AI] Dispatching connection directly to secure Supabase Edge Function...');
        const { data, error } = await supabase.functions.invoke('ai-assistant', {
          body: {
            message: textToSend,
            history: chatHistory,
            articles: packagedArticles
          }
        });

        if (error) {
          throw error;
        }

        if (data && data.text) {
          responseText = data.text;
          fetchSucceeded = true;
          console.log('[Aidellex AI] Supabase Edge Function invocation succeed!');
        } else if (data && data.error) {
          throw new Error(data.error);
        }
      } catch (sfErr: any) {
        console.warn('[Aidellex AI] Supabase Edge Function connect failed:', sfErr.message || sfErr);
        diagnosticNotes += `[Edge Function: ${sfErr.message || 'connection failed'}] `;
      }

      // PIPELINE TRANSIT 2: Fall back to local Express proxy route at /api/ai-assistant
      if (!fetchSucceeded) {
        try {
          console.log('[Aidellex AI] Falling back to local Express server proxy...');
          const response = await fetch('/api/ai-assistant', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              message: textToSend,
              history: chatHistory,
              articles: packagedArticles
            })
          });

          if (response.ok) {
            const data = await response.json();
            if (data && data.text) {
              responseText = data.text;
              fetchSucceeded = true;
              console.log('[Aidellex AI] Express local proxy fallback success!');
            }
          } else {
            throw new Error(`Endpoint returned status code ${response.status}`);
          }
        } catch (expErr: any) {
          console.warn('[Aidellex AI] Express backend fallback also failed:', expErr.message || expErr);
          diagnosticNotes += `[Local Express route: ${expErr.message || 'connection failed'}] `;
        }
      }

      // RENDER RESPONSE
      if (fetchSucceeded && responseText) {
        const assistantMsg: Message = {
          id: Math.random().toString(),
          role: 'assistant',
          content: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        const finalMessages = [...updatedMessages, assistantMsg];
        setMessages(finalMessages);
        localStorage.setItem('aidellex_ai_messages', JSON.stringify(finalMessages));

        // Sync logs to localStorage & Supabase
        logConversationToAnalytics(textToSend, assistantMsg.content);
      } else {
        // Fall back to offline dynamic content matching engine with diagnostic helpful guide banner
        simulatePremiumFallback(textToSend, updatedMessages, diagnosticNotes);
      }

    } catch (e: any) {
      console.warn('[AI Assistant General Failure] Simulating high-intelligence offline fallback:', e);
      simulatePremiumFallback(textToSend, updatedMessages, e.message || '');
    } finally {
      setIsTyping(false);
    }
  };

  // Safe client-side intelligent matching to provide flawless response
  const simulatePremiumFallback = (userMsg: string, currentHistory: Message[], diagnostics: string = '') => {
    setTimeout(() => {
      let responseText = '';
      const query = userMsg.toLowerCase();

      // Find relevant articles
      const matchedArticles = allArticles.filter(art => {
        const titleMatch = art.title.toLowerCase().includes(query) || query.includes(art.title.toLowerCase());
        const summaryMatch = art.summary.toLowerCase().includes(query);
        const slugWords = art.slug.replace(/-/g, ' ').split(' ');
        const slugMatch = slugWords.some(w => w.length > 3 && query.includes(w));
        return titleMatch || summaryMatch || slugMatch;
      });

      if (matchedArticles.length > 0) {
        const first = matchedArticles[0];
        const categorySlug = first.category === 'smart-phones' || first.category === 'Mobile_Tech' ? 'Mobile_Tech' : first.category;
        const linkPath = `/category/${categorySlug}/article/${first.slug}`;
        
        responseText = `Based on your request, I identified a highly relevant write-up published on **Aidellex**:

### [${first.title}](${linkPath})

**Publication Summary:**
${first.summary}

We recommend review of the full article directly to get in-depth statistics, expert assessments, and premium analysis on this tech. Let me know if you would like me to unpack more sections of this topic!`;
      } else {
        // Direct expert matching
        if (query.includes('bitcoin') || query.includes('btc')) {
          responseText = `### Bitcoin (BTC) Overview
          
**Bitcoin** is the pioneer cryptocurrency launched in 2009 by an anonymous figure known as *Satoshi Nakamoto*. It operates on a decentralized peer-to-peer network utilizing a Proof-of-Work blockchain mechanism to validate transactions securely.

Key metrics:
* **Maximum Supply:** 21 million tokens.
* **Consensus Engine:** Proof-of-Work (PoW).
* **Primary Utility:** Digital gold, store of value, hedge against traditional monetary inflation.

I couldn't locate specific articles directly matching your exact query on Aidellex; however, we routinely update our **Digital Currency Hub** with crypto metrics. Feel free to explore other articles or ask more advanced questions!`;
        } else if (query.includes('ethereum') || query.includes('eth')) {
          responseText = `### Ethereum (ETH) Analysis
          
**Ethereum** is a global, decentralized software platform designed to compile and execute **Smart Contracts** and Decentralized Applications (dApps). Built by Vitalik Buterin and lancuhed in 2015, Ethereum is currently powered by a Proof-of-Stake validator system.

Vital assets:
* **Gas Token:** Ether (ETH) serves to purchase decentralized computation resources.
* **Ecosystem Standard:** ERC-20 (fungible assets) and ERC-721 (Non-fungible tokens).
* **Network Status:** Major layer-2 rollups like Arbitrum, Optimism, and Base are drastically lowering fee structures and raising speeds.

For a deeper dive into modern sub-silicon technology advancements, check back on our Future Tech channels!`;
        } else if (query.includes('blockchain')) {
          responseText = `### Understanding Blockchain Technology
          
A **Blockchain** is a highly secure, distributed ledger that maintains growing sequences of transaction records called *blocks*. Each block contains a cryptographic hash of the preceding block, timestamped indicators, and actual ledger parameters:

1. **Decentralization:** No central gatekeepers govern the validation of ledger states.
2. **Immutability:** Once committed, cryptographic hashes prevent historic blocks from being altered without rebuilding the consecutive chain.
3. **Consensus:** Nodes run automated proofs (such as Proof of Work or Proof of Stake) to agree simultaneously on unique ledger records.`;
        } else {
          responseText = `Thank you for consulting **Aidellex AI**. 

I scanned our central media library and found that you have brought up an exceptionally modern topic. While we do not have a dedicated article matching that exact query right now, our team is constantly publishing premium tech intelligence, sub-silicon breakthroughs, and financial guides.

Here are a few popular sections you can explore immediately:
* **AI & Machine Learning Insights:** Learn how custom LLMs and automated workflows are transforming education and business frameworks.
* **Investment & Cryptocurrency Guides:** Review our comprehensive beginners guides concerning digital coins and wealth preservation.
* **Smartphone & Hardware Labs:** Inspect expert benchmarks, specifications reviews, and camera shootouts.

Let me know how I can guide your learning path further!`;
        }
      }

      if (diagnostics) {
        responseText += `\n\n---\n*💡 **Developer Connection Helper:** Both AI pipelines (Supabase Edge Function & local Express server) are currently pending authentication or loading: \`${diagnostics.trim()}\`.\n\nTo activate live Gemini responses, make sure your \`GEMINI_API_KEY\` secret is saved on Supabase and the Edge Function is deployed. Check the copyable setup guide in our codebase!*`;
      }

      const assistantMsg: Message = {
        id: Math.random().toString(),
        role: 'assistant',
        content: responseText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      const finalMessages = [...currentHistory, assistantMsg];
      setMessages(finalMessages);
      localStorage.setItem('aidellex_ai_messages', JSON.stringify(finalMessages));

      // Logger
      logConversationToAnalytics(userMsg, assistantMsg.content);
    }, 1200);
  };

  const clearChatHistory = () => {
    if (window.confirm('Do you want to clear your current Aidellex AI chat history?')) {
      loadDefaultIntro();
    }
  };

  // Handle click captures for relative markdown links generated by Gemini
  const handleChatContainerClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const anchor = target.closest('a');
    if (anchor) {
      const href = anchor.getAttribute('href');
      if (href && href.startsWith('/')) {
        e.preventDefault();
        onNavigate(href);
      }
    }
  };

  // Render text blocks cleanly formatting markdown bold, headers, list items and links
  const renderMarkdownMessage = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let renderedLine = line;

      // Header H3
      if (line.startsWith('### ')) {
        return (
          <h3 key={idx} className="text-sm font-display font-extrabold text-[#38bdf8] mt-4 mb-2 first:mt-0 tracking-wide flex items-center gap-1.5 uppercase">
            <Zap className="h-3 w-3 text-cyan-400" />
            {line.substring(4)}
          </h3>
        );
      }

      // List bullet points
      const isBullet = line.trim().startsWith('* ') || line.trim().startsWith('- ');
      const content = isBullet ? line.trim().substring(2) : line;

      // Parse bold tags **text** -> strong
      // Parse links [title](url) -> a
      const parseFormatting = (inputStr: string) => {
        const boldRegex = /\*\*(.*?)\*\*/g;
        const linkRegex = /\[(.*?)\]\((.*?)\)/g;
        const italicRegex = /\*(.*?)\*/g;

        let lastIndex = 0;
        const result: React.ReactNode[] = [];
        let match;
        let tempText = inputStr;

        // Simple token parsing to maintain high performance
        let parts = [];
        let index = 0;

        // We can use helper to render inline
        // Standard parser
        return (
          <span key={idx}>
            {inputStr.split(/(\*\*.*?\*\*|\[.*?\]\(.*?\))/g).map((part, pIdx) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={pIdx} className="font-extrabold text-white text-xs">{part.slice(2, -2)}</strong>;
              }
              if (part.startsWith('[') && part.includes('](')) {
                const closeBracketIdx = part.indexOf(']');
                const label = part.slice(1, closeBracketIdx);
                const url = part.slice(closeBracketIdx + 2, -1);
                return (
                  <a 
                    key={pIdx} 
                    href={url}
                    className="inline-flex items-center gap-0.5 text-cyan-400 hover:text-cyan-300 font-bold underline decoration-cyan-400/30 transition-colors cursor-pointer group"
                  >
                    <span>{label}</span>
                    <ArrowUpRight className="h-2.5 w-2.5 shrink-0 inline group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </a>
                );
              }
              return part;
            })}
          </span>
        );
      };

      if (isBullet) {
        return (
          <li key={idx} className="list-none pl-4 relative text-zinc-300 text-xs leading-relaxed my-1 structure-bullet">
            <span className="absolute left-0 top-2 h-1.5 w-1.5 rounded-full bg-cyan-500/60" />
            {parseFormatting(content)}
          </li>
        );
      }

      return (
        <p key={idx} className="text-zinc-300 text-xs leading-relaxed my-2 first:mt-0 last:mb-0">
          {parseFormatting(renderedLine)}
        </p>
      );
    });
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-cyan-500/30 selection:text-white font-sans flex flex-col relative overflow-hidden">
      {/* Decorative cyber grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#09090b_1px,transparent_1px),linear-gradient(to_bottom,#09090b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Futuristic orb gradients */}
      <div className="absolute top-0 left-1/4 h-[400px] w-[500px] rounded-full bg-cyan-600/5 blur-[120px] pointer-events-none select-none" />
      <div className="absolute bottom-10 right-1/4 h-[300px] w-[400px] rounded-full bg-purple-600/5 blur-[100px] pointer-events-none select-none" />

      {/* Main Container */}
      <div className="max-w-5xl w-full mx-auto px-4 py-6 flex-grow flex flex-col relative z-10">
        
        {/* Navigation / Header Bar */}
        <header className="flex items-center justify-between border-b border-zinc-900 pb-4 mb-6">
          <button 
            onClick={() => onNavigate('/')}
            className="group inline-flex items-center gap-2 rounded-xl border border-zinc-900 bg-zinc-950/40 hover:bg-zinc-900/60 px-3.5 py-2 text-xs font-mono tracking-wider text-zinc-400 hover:text-white transition-all duration-300 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>EXIT TERMINAL</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline bg-zinc-950 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] px-2.5 py-1 rounded-full flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>CORE SYNC ACTIVE</span>
            </span>
            <button 
              onClick={clearChatHistory}
              title="Clear entire chat history"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-900 bg-zinc-950/40 hover:bg-red-955/10 hover:border-red-500/30 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Hero Banner Section with seamless entrance animation */}
        <section className="text-center py-6 mb-4 space-y-3">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-[#09152b] border border-cyan-400/40 shadow-[0_0_30px_rgba(6,182,212,0.15)] ring-1 ring-cyan-400/10 pointer-events-none">
            <Bot className="h-8 w-8 text-cyan-400 animate-pulse" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display font-extrabold text-3xl md:text-4xl text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-zinc-100 to-zinc-400">
              Welcome to Aidellex AI
            </h1>
            <p className="font-sans text-xs md:text-sm text-zinc-400 max-w-lg mx-auto leading-relaxed">
              Your intelligent assistant for Crypto, Finance, Technology and Aidellex content.
            </p>
          </div>
        </section>

        {/* Chat Canvas Box - modern premium glassmorphism card */}
        <div className="flex-grow flex flex-col min-h-[460px] bg-zinc-950/45 backdrop-blur-2xl border border-white/10 rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.9)]">
          
          {/* Top Panel */}
          <div className="bg-black/40 border-b border-white/5 py-3 px-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
              <span className="font-mono text-[11px] uppercase tracking-widest text-[#0ea5e9] font-extrabold flex items-center gap-1">
                <Brain className="h-3 w-3" />
                <span>Aidellex Core Intelligence Model</span>
              </span>
            </div>
            <div className="text-[10px] font-mono text-zinc-500 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>LOG: {new Date().toLocaleDateString()}</span>
            </div>
          </div>

          {/* Messages Scroll Containment Frame */}
          <div 
            onClick={handleChatContainerClick}
            className="flex-grow overflow-y-auto p-4 sm:p-6 space-y-6 relative max-h-[500px]"
          >
            {messages.map((m) => (
              <div 
                key={m.id}
                className={`flex gap-3 sm:gap-4 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {/* AI Avatar */}
                {m.role === 'assistant' && (
                  <div className="h-8 w-8 shrink-0 rounded-xl bg-zinc-900 border border-cyan-500/20 flex items-center justify-center text-cyan-400 select-none shadow-[0_0_10px_rgba(6,182,212,0.1)]">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                  </div>
                )}

                <div className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 transition-all duration-300 ${
                  m.role === 'user'
                    ? 'bg-gradient-to-br from-blue-700 to-cyan-600 border border-cyan-500/10 text-white rounded-tr-none text-xs font-sans shadow-md'
                    : 'bg-black/35 border border-white/5 text-zinc-300 rounded-tl-none font-sans shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]'
                }`}>
                  <div className="text-zinc-100 flex-grow font-sans space-y-1">
                    {m.role === 'assistant' ? renderMarkdownMessage(m.content) : <p className="text-xs leading-relaxed">{m.content}</p>}
                  </div>
                  <div className="flex items-center justify-end gap-1.5 mt-2.5 text-[9px] font-mono tracking-wider text-zinc-500 select-none">
                    <span>{m.timestamp}</span>
                    {m.role === 'user' && <Check className="h-3 w-3 text-cyan-400" />}
                  </div>
                </div>

                {/* User Avatar */}
                {m.role === 'user' && (
                  <div className="h-8 w-8 shrink-0 rounded-xl bg-cyan-950/55 border border-cyan-500/30 flex items-center justify-center text-cyan-400 select-none font-mono text-[10px] font-bold">
                    ME
                  </div>
                )}
              </div>
            ))}

            {/* Simulated typing indicator */}
            {isTyping && (
              <div className="flex gap-3 sm:gap-4 justify-start">
                <div className="h-8 w-8 shrink-0 rounded-xl bg-zinc-900 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.1)] select-none">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                </div>
                <div className="bg-black/35 border border-white/5 rounded-2xl rounded-tl-none p-4 w-[110px] flex items-center justify-center">
                  <div className="flex items-center gap-1.5 py-1">
                    <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick query recommendation chips panel */}
          {messages.length === 1 && (
            <div className="px-6 py-4 border-t border-white/5 bg-black/10">
              <div className="flex items-center gap-1.5 mb-3 select-none text-[10px] font-mono uppercase tracking-widest text-zinc-500 font-bold">
                <HelpCircle className="h-3 w-3" />
                <span>Suggested Intelligence Inquiries</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-3xl">
                {suggestedQuestions.map((q, qIdx) => (
                  <button
                    key={qIdx}
                    onClick={() => handleSendMessage(q)}
                    className="flex items-center justify-between rounded-xl border border-zinc-900 bg-zinc-950/50 hover:bg-[#071329]/65 hover:border-cyan-500/30 text-[11px] px-4 py-3 text-left p-1 select-none text-zinc-300 hover:text-white transition-all cursor-pointer group"
                  >
                    <span className="truncate pr-2">{q}</span>
                    <ChevronRight className="h-3 w-3 text-zinc-650 group-hover:translate-x-0.5 group-hover:text-cyan-400 transition-all shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Interface Action Form */}
          <div className="p-4 bg-black/60 border-t border-white/5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputValue);
              }}
              className="relative flex items-center"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask about Crypto, Future Tech, Smartphones, or search Aidellex dynamic articles..."
                className="w-full rounded-2xl border border-white/10 bg-[#020306]/95 py-3.5 pl-4 pr-14 text-xs text-zinc-300 placeholder-zinc-600 outline-none focus:border-cyan-500/80 focus:shadow-[0_0_15px_rgba(6,182,212,0.15)] focus:bg-[#050914] transition-all duration-300 max-h-[50px]"
              />
              <button
                type="submit"
                disabled={!inputValue.trim()}
                className={`absolute right-2 px-3.5 py-2 rounded-xl text-black font-semibold flex items-center justify-center max-h-[38px] transition-all duration-300 cursor-pointer ${
                  inputValue.trim()
                    ? 'bg-cyan-400 hover:bg-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.4)] text-black'
                    : 'bg-zinc-900/50 text-zinc-700 pointer-events-none'
                }`}
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
            <div className="text-center text-[10px] text-zinc-600 font-mono mt-2.5 uppercase tracking-wider select-none">
              Aidellex AI prioritizes official publishing records. Context index successfully mapped to active cache nodes.
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
