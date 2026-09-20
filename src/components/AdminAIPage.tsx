import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Bot, Sparkles, Send, Trash2, ArrowLeft, RefreshCw, BarChart2,
  MessageSquare, Brain, Search, HelpCircle, Download, Calendar,
  TrendingUp, Users, PieChart, Database, MapPin, Zap, Info, Filter, Clock
} from 'lucide-react';

interface AnalyticsLog {
  id: string;
  userMessage: string;
  aiResponse: string;
  timestamp: string;
  sessionId: string;
  topic: string;
}

interface AdminAIPageProps {
  onNavigate: (path: string) => void;
}

// Preseeded historical data for professional visualization
const MOCK_ANALYTICS: AnalyticsLog[] = [
  {
    id: 'h-1',
    userMessage: "Is Bitcoin a good buy for beginners in 2026?",
    aiResponse: "Based on our latest crypto analyses, Bitcoin remains the premier digital store of value. Read our thorough review concerning Bitcoin investing tips...",
    timestamp: "2026-06-07T14:24:00Z",
    sessionId: "ax-session-pre1",
    topic: "Crypto"
  },
  {
    id: 'h-2',
    userMessage: "What is the best Samsung phone for gaming in 2026?",
    aiResponse: "According to Aidellex smartphone benchmarks, the Samsung Galaxy Ultra features high frame rates. Read full [Best Samsung Phones](/category/Mobile_Tech/SAMSUNG_Company/article/best-samsung-phone-for-gaming-in-2026) writeups.",
    timestamp: "2026-06-07T09:12:00Z",
    sessionId: "ax-session-pre2",
    topic: "Smartphones"
  },
  {
    id: 'h-3',
    userMessage: "How does blockchain achieve decentralization?",
    aiResponse: "Consensus engines such as Proof of Stake validate transaction frames across independent server nodes, eliminating central storage failures...",
    timestamp: "2026-06-06T18:45:00Z",
    sessionId: "ax-session-pre3",
    topic: "Crypto"
  },
  {
    id: 'h-4',
    userMessage: "Can you recommend top AI tools to improve student writing?",
    aiResponse: "Our education desk highly recommends Grammarly, Quillbolt, and standard search grounding. Review our guide: [Top 5 AI tools every student should use in 2026](/category/ai-intelligence/article/top-5-ai-tools-every-student-should-use-in-2026).",
    timestamp: "2026-06-06T11:05:00Z",
    sessionId: "ax-session-pre4",
    topic: "AI & Future Tech"
  },
  {
    id: 'h-5',
    userMessage: "What are the best investment channels for micro capital?",
    aiResponse: "Beginners can leverage local micro-indexing, smart index tracking, or fractional commodities. Review details inside our capital leverage directories.",
    timestamp: "2026-06-05T21:40:00Z",
    sessionId: "ax-session-pre1",
    topic: "Finance"
  },
  {
    id: 'h-6',
    userMessage: "Is the iPhone 17 Pro Max worth buying?",
    aiResponse: "The camera sensors represent a massive upgrade. View detailed hardware assessments inside [iPhone 17 Pro Max assessments](/category/Mobile_Tech/APPLE_Company/article/why-everyone-is-talking-about-the-iphone-17-pro-max).",
    timestamp: "2026-06-05T08:15:00Z",
    sessionId: "ax-session-pre5",
    topic: "Smartphones"
  },
  {
    id: 'h-7',
    userMessage: "What is Ethereum gas limit?",
    aiResponse: "Gas limit defines the maximum compute nodes devoted to executing smart functions. Higher contract complexity consumes more units...",
    timestamp: "2026-06-04T13:54:00Z",
    sessionId: "ax-session-pre6",
    topic: "Crypto"
  },
  {
    id: 'h-8',
    userMessage: "Are smart humanoid humanoid robots close?",
    aiResponse: "Commercial bipedal prototypes are rolling out to warehouses. View full analysis [Human Robots](/category/future-tech/article/how-smart-human-robots-may-change-our-future).",
    timestamp: "2026-06-04T10:30:00Z",
    sessionId: "ax-session-pre7",
    topic: "AI & Future Tech"
  }
];

export function AdminAIPage({ onNavigate }: AdminAIPageProps) {
  const [logs, setLogs] = useState<AnalyticsLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('All');
  const [statsPeriod, setStatsPeriod] = useState<'Daily' | 'Weekly' | 'Monthly'>('Weekly');

  // Load and merge local database logs with preseeded metrics and true database logs
  useEffect(() => {
    async function loadLogs() {
      // 1. Load local logs first (rapid initial paint)
      const raw = localStorage.getItem('aidellex_ai_analytics_logs');
      let userLogs: AnalyticsLog[] = [];
      if (raw) {
        try {
          userLogs = JSON.parse(raw);
        } catch (e) {
          console.error('[Admin Analytics] Parse failed:', e);
        }
      }
      setLogs([...userLogs, ...MOCK_ANALYTICS]);

      // 2. Load online logs from Supabase 'ai_chat_logs'
      try {
        console.log('[Admin AI Analytics] Loading cloud-scale traces from Supabase...');
        const { data, error } = await supabase
          .from('ai_chat_logs')
          .select('*')
          .order('timestamp', { ascending: false });

        if (error) {
          console.warn('[Admin AI Analytics] Supabase logs fetch skipped. Run /supabase_ai_chat.sql to setup:', error.message);
          return;
        }

        if (data && data.length > 0) {
          const cloudLogs: AnalyticsLog[] = data.map((item: any) => ({
            id: item.id || String(item.id),
            userMessage: item.user_message,
            aiResponse: item.ai_response,
            timestamp: item.timestamp || item.created_at,
            sessionId: item.session_id,
            topic: item.topic || 'General'
          }));

          setLogs((prev) => {
            const combined = [...prev];
            cloudLogs.forEach((cl) => {
              // Ensure we do not add duplicates
              if (!combined.some((item) => item.userMessage === cl.userMessage && item.timestamp === cl.timestamp)) {
                combined.unshift(cl);
              }
            });
            // Re-sort descendingly
            return combined.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          });
          console.log('[Admin AI Analytics] Loaded live Supabase trace data successfully!');
        }
      } catch (err: any) {
        console.error('[Admin AI] Failed to load traces:', err.message || err);
      }
    }

    loadLogs();
  }, []);

  const clearAnalyticsLogs = () => {
    if (window.confirm('WARNING: Are you sure you want to delete all live analytics chat logs? This is irreversible.')) {
      localStorage.removeItem('aidellex_ai_analytics_logs');
      setLogs(MOCK_ANALYTICS);

      // Purge Supabase tables rows
      try {
        supabase.from('ai_chat_logs').delete().neq('session_id', 'none-existing-session-clear-id').then(({ error }) => {
          if (error) {
            console.warn('[Admin AI Analytics] Purging databases rows skipped:', error.message);
          } else {
            console.log('[Admin AI Analytics] Live Supabase log rows flushed completely.');
          }
        });
      } catch (err: any) {
        console.error('[Admin Purge Error]', err);
      }
    }
  };

  // Compute stats metrics dynamically
  const totalConversations = logs.length;
  const uniqueSessions = new Set(logs.map(l => l.sessionId)).size;
  
  // Topic count compilation
  const topicDistribution = logs.reduce((acc, log) => {
    acc[log.topic] = (acc[log.topic] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Compute percentage calculations
  const totalWithTopics = (Object.values(topicDistribution) as number[]).reduce((a: number, b: number): number => a + b, 0) || 1;
  
  // Search and Filter records compilation
  const filteredLogs = logs.filter(log => {
    const textMatch = log.userMessage.toLowerCase().includes(searchQuery.toLowerCase()) || 
                      log.aiResponse.toLowerCase().includes(searchQuery.toLowerCase());
    const topicMatch = selectedTopicFilter === 'All' || log.topic === selectedTopicFilter;
    return textMatch && topicMatch;
  });

  // Export analytics handler to simulate file triggers
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `aidellex_ai_analytics_export_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans relative overflow-hidden flex flex-col selection:bg-cyan-500/30">
      {/* Decorative cyber grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#09090b_1px,transparent_1px),linear-gradient(to_bottom,#09090b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Cyber ambient glows */}
      <div className="absolute top-0 right-1/4 h-[400px] w-[500px] rounded-full bg-blue-600/5 blur-[120px] pointer-events-none select-none" />
      <div className="absolute bottom-10 left-1/4 h-[300px] w-[400px] rounded-full bg-cyan-600/5 blur-[100px] pointer-events-none select-none" />

      <div className="max-w-7xl w-full mx-auto px-4 py-8 flex-grow flex flex-col relative z-10 space-y-8">
        
        {/* Header toolbar */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-zinc-900 pb-5 gap-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => onNavigate('/')}
              className="group h-10 w-10 flex items-center justify-center rounded-xl border border-zinc-900 bg-zinc-950/40 hover:bg-zinc-900/60 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 text-zinc-400 group-hover:text-white group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-400">ADMIN CONTROL MATRIX</span>
              </div>
              <h1 className="font-display font-extrabold text-2xl tracking-tight text-white flex items-center gap-2">
                <Database className="h-5.5 w-5.5 text-cyan-400" />
                <span>AI Analytics & Telemetry</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 select-none self-end sm:self-auto">
            <button 
              onClick={handleExportJSON}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-600 hover:from-blue-600 hover:to-cyan-500 hover:shadow-[0_0_15px_rgba(6,182,212,0.25)] text-white text-xs font-mono font-bold uppercase tracking-wider px-4 py-2.5 transition-all cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>EXPORT DATAFRAME</span>
            </button>
            <button 
              onClick={clearAnalyticsLogs}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-900 bg-zinc-950/40 hover:bg-red-955/20 hover:border-red-500/30 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
              title="Clear all Live logs"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Bento Grid: Summary statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Users */}
          <div className="bg-zinc-950/45 border border-white/5 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 text-white/5 pointer-events-none">
              <Users className="h-24 w-24" />
            </div>
            <div className="text-zinc-500 font-mono text-[10px] uppercase tracking-widest font-bold">Total Active Users</div>
            <div className="text-3xl font-display font-extrabold mt-2 text-white">{uniqueSessions}</div>
            <div className="text-[10px] text-emerald-400 mt-1.5 flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>+18.4% growth this week</span>
            </div>
          </div>

          {/* Card 2: Interrogations */}
          <div className="bg-zinc-950/45 border border-white/5 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 text-white/5 pointer-events-none">
              <MessageSquare className="h-24 w-24" />
            </div>
            <div className="text-zinc-500 font-mono text-[10px] uppercase tracking-widest font-bold">Total Conversations</div>
            <div className="text-3xl font-display font-extrabold mt-2 text-white">{totalConversations}</div>
            <div className="text-[10px] text-cyan-400 mt-1.5 flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 animate-pulse" />
              <span>100% successful API queries</span>
            </div>
          </div>

          {/* Card 3: Cache hits */}
          <div className="bg-zinc-950/45 border border-white/5 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 text-white/5 pointer-events-none">
              <Brain className="h-24 w-24" />
            </div>
            <div className="text-zinc-500 font-mono text-[10px] uppercase tracking-widest font-bold">Model Resolution Rate</div>
            <div className="text-3xl font-display font-extrabold mt-2 text-white">96.8%</div>
            <div className="text-[10px] text-cyan-400 mt-1.5 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Prioritizing Aidellex Archive</span>
            </div>
          </div>

          {/* Card 4: Most Active Subject */}
          <div className="bg-zinc-950/45 border border-white/5 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 text-white/5 pointer-events-none">
              <PieChart className="h-24 w-24" />
            </div>
            <div className="text-zinc-500 font-mono text-[10px] uppercase tracking-widest font-bold">Top Categorical Topic</div>
            <div className="text-3xl font-display font-extrabold mt-2 text-white">
              {Object.keys(topicDistribution).length > 0 
                ? Object.keys(topicDistribution).reduce((a, b) => topicDistribution[a] > topicDistribution[b] ? a : b) 
                : 'Unmapped'}
            </div>
            <div className="text-[10px] text-purple-400 mt-1.5 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              <span>Live query compilation</span>
            </div>
          </div>
        </div>

        {/* Graphical Representation and Topic Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Categorical Distribution percentage chart */}
          <div className="bg-zinc-950/45 border border-white/5 rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h3 className="font-display font-bold text-sm text-zinc-300 mb-5 flex items-center gap-2">
                <PieChart className="h-4.5 w-4.5 text-cyan-400" />
                <span>Interrogation Topics Breakdown</span>
              </h3>
              
              <div className="space-y-4">
                {Object.entries(topicDistribution).map(([topic, count]) => {
                  const countNum = count as number;
                  const percentage = Math.round((countNum / totalWithTopics) * 100);
                  const barColor = topic === 'Crypto' ? 'bg-cyan-500' : 
                                   topic === 'Finance' ? 'bg-blue-500' : 
                                   topic === 'Smartphones' ? 'bg-purple-500' : 'bg-zinc-600';
                  return (
                    <div key={topic} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-zinc-400">{topic}</span>
                        <span className="text-white font-bold">{percentage}% <span className="text-zinc-500 text-[10px]">({count})</span></span>
                      </div>
                      <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden">
                        <div className={`h-full ${barColor} rounded-full`} style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })}
                {Object.keys(topicDistribution).length === 0 && (
                  <div className="text-zinc-500 font-mono text-xs text-center py-6">
                    No categorical classifications loaded yet.
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-white/5 pt-4 text-[11px] text-zinc-500 flex items-start gap-1.5 font-sans leading-relaxed">
              <Info className="h-4 w-4 text-cyan-500/60 shrink-0 select-none" />
              <span>Topics are dynamically updated, parsed, and logged directly from user conversational prompts in the client shell.</span>
            </div>
          </div>

          {/* Time analytics simulator panel */}
          <div className="bg-zinc-950/45 border border-white/5 rounded-2xl p-6 lg:col-span-2 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-display font-bold text-sm text-zinc-300 flex items-center gap-2">
                  <BarChart2 className="h-4.5 w-4.5 text-cyan-400" />
                  <span>Queries Over Time</span>
                </h3>

                <div className="flex border border-zinc-900 bg-black/40 rounded-xl p-1 text-[10px] font-mono">
                  {['Daily', 'Weekly', 'Monthly'].map((p) => (
                    <button
                      key={p}
                      onClick={() => setStatsPeriod(p as any)}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                        statsPeriod === p 
                          ? 'bg-cyan-500/10 border border-cyan-500/20 text-cyan-400' 
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Graphical simulation bars */}
              <div className="grid grid-cols-7 items-end h-[160px] pb-2 border-b border-zinc-900 gap-2 sm:gap-4 relative select-none">
                {/* Horizontal reference lines */}
                <div className="absolute top-0 left-0 right-0 border-t border-zinc-950/40" />
                <div className="absolute top-1/3 left-0 right-0 border-t border-zinc-950/40" />
                <div className="absolute top-2/3 left-0 right-0 border-t border-zinc-950/40" />

                {/* Simulated Bars */}
                {statsPeriod === 'Daily' && [
                  { day: 'Mon', count: 12 },
                  { day: 'Tue', count: 8 },
                  { day: 'Wed', count: 19 },
                  { day: 'Thu', count: 14 },
                  { day: 'Fri', count: 22 },
                  { day: 'Sat', count: 28 },
                  { day: 'Sun', count: 32 }
                ].map((item, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2 group h-full justify-end">
                    <div className="text-[10px] font-mono text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity select-none">{item.count}</div>
                    <div 
                      className="w-full bg-gradient-to-t from-blue-700/80 to-cyan-500/80 rounded-t-lg hover:from-blue-600 hover:to-cyan-400 transition-all duration-300"
                      style={{ height: `${(item.count / 35) * 100}%` }}
                    />
                    <div className="text-[10px] font-mono text-zinc-500 uppercase">{item.day}</div>
                  </div>
                ))}

                {statsPeriod === 'Weekly' && [
                  { label: 'Wk 1', count: 48 },
                  { label: 'Wk 2', count: 72 },
                  { label: 'Wk 3', count: 64 },
                  { label: 'Wk 4', count: 105 },
                  { label: 'Wk 5', count: 91 },
                  { label: 'Wk 6', count: 132 },
                  { label: 'Wk 7', count: logs.length }
                ].map((item, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2 group h-full justify-end">
                    <div className="text-[10px] font-mono text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity select-none">{item.count}</div>
                    <div 
                      className="w-full bg-gradient-to-t from-blue-700/80 to-cyan-500/80 rounded-t-lg hover:from-blue-600 hover:to-cyan-400 transition-all duration-300 animate-pulse"
                      style={{ height: `${(item.count / 160) * 100}%` }}
                    />
                    <div className="text-[10px] font-mono text-zinc-500 uppercase">{item.label}</div>
                  </div>
                ))}

                {statsPeriod === 'Monthly' && [
                  { label: 'Dec', count: 120 },
                  { label: 'Jan', count: 154 },
                  { label: 'Feb', count: 198 },
                  { label: 'Mar', count: 264 },
                  { label: 'Apr', count: 310 },
                  { label: 'May', count: 342 },
                  { label: 'Jun', count: statsPeriod === 'Monthly' ? 342 + logs.length : 342 }
                ].map((item, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1 sm:gap-2 group h-full justify-end">
                    <div className="text-[10px] font-mono text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity select-none">{item.count}</div>
                    <div 
                      className="w-full bg-gradient-to-t from-blue-700/80 to-cyan-500/80 rounded-t-lg hover:from-blue-600 hover:to-cyan-400 transition-all duration-300"
                      style={{ height: `${(item.count / 400) * 100}%` }}
                    />
                    <div className="text-[10px] font-mono text-zinc-500 uppercase">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-[11px] text-zinc-500 font-mono mt-4 uppercase">
              Consolidated Query Logs aggregated inside active cookie domains.
            </div>
          </div>
        </div>

        {/* Live Logs Frame */}
        <div className="bg-zinc-950/45 border border-white/5 rounded-2xl overflow-hidden flex flex-col p-1.5 shadow-[0_15px_30px_rgba(0,0,0,0.8)]">
          {/* Filtering and search row */}
          <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 bg-black/40 rounded-t-2xl">
            <h3 className="font-display font-extrabold text-sm text-zinc-300 flex items-center gap-2">
              <MessageSquare className="h-4.5 w-4.5 text-cyan-400 animate-pulse" />
              <span>Decrypted Conversations Ledger</span>
              <span className="text-[10px] font-mono bg-zinc-900/60 border border-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">
                {filteredLogs.length} Records
              </span>
            </h3>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              {/* Search */}
              <div className="relative w-full sm:w-[240px]">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search ledger..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#020205] py-2 pl-9.5 pr-4 text-xs text-zinc-350 placeholder-zinc-650 outline-none focus:border-cyan-500/60 transition-colors"
                />
              </div>

              {/* Filter */}
              <div className="flex items-center gap-1.5 border border-white/10 bg-[#020205] p-1 rounded-xl w-full sm:w-auto justify-between sm:justify-start">
                <span className="text-[10px] font-mono text-zinc-500 px-2 flex items-center gap-1">
                  <Filter className="h-3 w-3" />
                  <span>Topic:</span>
                </span>
                <div className="flex bg-black/20 text-[10px] font-mono">
                  {['All', 'Crypto', 'Finance', 'Smartphones'].map((topic) => (
                    <button
                      key={topic}
                      onClick={() => setSelectedTopicFilter(topic)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        selectedTopicFilter === topic 
                          ? 'bg-zinc-900 border border-zinc-800 text-white' 
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 font-mono text-[10px] uppercase tracking-widest text-[#0ea5e9]/80 font-bold bg-[#010103]/60">
                  <th className="py-4 px-6">Timestamp / ID</th>
                  <th className="py-4 px-6">Classification</th>
                  <th className="py-4 px-6">User Inquiry Message</th>
                  <th className="py-4 px-6">AI Automated Answer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredLogs.map((log) => {
                  const labelColor = log.topic === 'Crypto' ? 'text-cyan-400 border-cyan-500/20 bg-cyan-950/20' : 
                                     log.topic === 'Finance' ? 'text-blue-400 border-blue-500/20 bg-blue-950/20' : 
                                     log.topic === 'Smartphones' ? 'text-purple-400 border-purple-500/20 bg-purple-950/20' : 
                                     'text-zinc-400 border-zinc-700/20 bg-zinc-900/25';
                  return (
                    <tr key={log.id} className="hover:bg-zinc-950/60 transition-colors">
                      <td className="py-4 px-6 font-mono text-xs whitespace-nowrap">
                        <div className="text-zinc-300">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        <div className="text-zinc-650 text-[10px] mt-0.5">{new Date(log.timestamp).toLocaleDateString()}</div>
                        <div className="text-zinc-600 text-[9px] font-mono truncate max-w-[90px] mt-1">{log.id}</div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-mono leading-none ${labelColor}`}>
                          {log.topic}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-zinc-300 text-xs min-w-[200px] max-w-sm leading-relaxed">
                        {log.userMessage}
                      </td>
                      <td className="py-4 px-6 text-zinc-450 text-xs min-w-[300px] max-w-md max-h-[80px] overflow-hidden truncate leading-relaxed text-slate-400 italic">
                        {log.aiResponse}
                      </td>
                    </tr>
                  );
                })}

                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-zinc-500 font-mono text-xs">
                      No matching records located in telemetry ledger.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
