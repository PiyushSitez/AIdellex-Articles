import React, { useState, useEffect, useCallback } from 'react';
import { 
  ArrowLeft, HelpCircle, Plus, Trash2, Edit3, Save, RefreshCw, 
  GripVertical, Check, Eye, EyeOff, Sparkles, Sliders, ChevronUp, ChevronDown 
} from 'lucide-react';
import { supabase } from '../lib/supabase';

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  display_order: number;
  is_active: boolean;
  created_at?: string;
}

// Section 3: Static default fallback FAQs 
const DEFAULT_FAQS: FAQItem[] = [
  {
    id: '8a3e75e9-4e4b-4c40-baa4-d19e917d057a',
    question: 'What is Aidellex?',
    answer: 'Aidellex is a tech platform publishing clear reviews, launches, and buying guides on smartphones, wearables, and modern gadgets.',
    display_order: 1,
    is_active: true
  },
  {
    id: '3c1bf3f2-1ff2-441d-b82b-6fb94bca02fe',
    question: 'Is Aidellex free?',
    answer: 'Yes. All articles, reviews, and guides on Aidellex are completely free to read.',
    display_order: 2,
    is_active: true
  },
  {
    id: '1cb8eae1-5ed2-40f4-90ef-87a2bdc1ef4a',
    question: 'How often is content updated?',
    answer: 'New product reviews, launches, and tech updates are published regularly.',
    display_order: 3,
    is_active: true
  },
  {
    id: '9b2f6ef1-0ad2-43bb-bb83-de04dcc0b3ea',
    question: 'Can students use Aidellex?',
    answer: 'Yes. We publish budget smartphone guides, laptop picks, and simple tech explanations made for students and everyday buyers.',
    display_order: 4,
    is_active: true
  },
  {
    id: 'bc9f2e30-6db2-48a0-ba02-df9ea67e6b72',
    question: 'Are Aidellex reviews unbiased?',
    answer: 'Yes. Every review and buying guide is written independently based on real specifications, value, and everyday use.',
    display_order: 5,
    is_active: true
  },
  {
    id: '6dfc3ef4-8cc2-4df2-a392-ae3ca6081be2',
    question: 'Which tech brands can I explore on Aidellex?',
    answer: 'You can explore Apple, Samsung, Google Pixel, Xiaomi, OnePlus, Vivo, OPPO, Realme, and other leading tech companies.',
    display_order: 6,
    is_active: true
  },
  {
    id: '0cfd3fe1-3cb2-4bc2-8f12-ef4caf89ab40',
    question: 'How can I contact Aidellex?',
    answer: 'You can reach our team directly anytime through the Contact page.',
    display_order: 7,
    is_active: true
  },
  {
    id: '3ef2a6d1-4db3-43ef-ba02-ae3c40fd3fa1',
    question: 'Are articles researched?',
    answer: 'Yes. Every article is verified and cleanly structured before publication.',
    display_order: 8,
    is_active: true
  },
  {
    id: '9efcbd32-8dc0-45db-b9cd-ae3bf0eaefbd',
    question: 'Can I access Aidellex on mobile?',
    answer: 'Yes. The platform works across phones, tablets, and desktops.',
    display_order: 9,
    is_active: true
  },
  {
    id: '5fe2bfd3-cd30-4be1-9ae0-cb9e8fca9bfa',
    question: 'Why should I trust Aidellex?',
    answer: 'Aidellex focuses on clear, structured, and easy-to-understand content.',
    display_order: 10,
    is_active: true
  }
];

interface AdminFAQPageProps {
  onNavigate: (path: string) => void;
}

export function AdminFAQPage({ onNavigate }: AdminFAQPageProps) {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Form Fields
  const [inputQuestion, setInputQuestion] = useState<string>('');
  const [inputAnswer, setInputAnswer] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Drag indices tracking states
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  // Trigger brief alert notifications
  const triggerNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  // 1. Initial State Sync Engine (Loads database, fallbacks elegantly to localStorage default content)
  const loadFaqs = useCallback(async () => {
    setIsLoading(true);
    try {
      console.log('[FAQ Manager] Pulling fresh FAQ records from Supabase...');
      const { data, error } = await supabase
        .from('faqs')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) {
        throw error;
      }

      if (data && data.length > 0) {
        setFaqs(data as FAQItem[]);
        localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(data));
      } else {
        // Seeding database via client-side upsert on fresh run if tables are ready but empty
        const initialWithIds = DEFAULT_FAQS.map((itm, i) => ({
          ...itm,
          display_order: i + 1
        }));
        
        console.warn('[FAQ Manager] Backend FAQ table reports 0 records. Auto-seeding...');
        const { error: seedError } = await supabase
          .from('faqs')
          .upsert(initialWithIds);

        if (!seedError) {
          setFaqs(initialWithIds);
          localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(initialWithIds));
        } else {
          console.warn('[FAQ Manager] Could not seed online database directly. Storing inside offline local storage fallback:', seedError.message);
          setFaqs(initialWithIds);
          localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(initialWithIds));
        }
      }
    } catch (err: any) {
      console.error('[FAQ Manager] Network query failed. Triggering offline storage cache module:', err);
      const offline = localStorage.getItem('aidellex_faqs_fallback_v2');
      if (offline) {
        setFaqs(JSON.parse(offline));
      } else {
        setFaqs(DEFAULT_FAQS);
        localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(DEFAULT_FAQS));
      }
      triggerNotification('Offline mode: Saved locally in browser system cache.', 'info');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFaqs();
  }, [loadFaqs]);

  // 2. Add or Edit Form submission
  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQuestion = inputQuestion.trim();
    const cleanAnswer = inputAnswer.trim();

    if (!cleanQuestion || !cleanAnswer) {
      triggerNotification('Please provide a valid question and answer text.', 'error');
      return;
    }

    try {
      setIsSaving(true);

      if (editingId) {
        // Mode: UPDATE
        const updatedList = faqs.map(item => {
          if (item.id === editingId) {
            return { ...item, question: cleanQuestion, answer: cleanAnswer };
          }
          return item;
        });

        // Push to database online
        const target = faqs.find(f => f.id === editingId);
        const { error } = await supabase
          .from('faqs')
          .update({
            question: cleanQuestion,
            answer: cleanAnswer,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingId);

        if (error) throw error;

        setFaqs(updatedList);
        localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(updatedList));
        triggerNotification('FAQ Question updated successfully!');
        setEditingId(null);
      } else {
        // Mode: ADD NEW
        const order = faqs.length > 0 ? Math.max(...faqs.map(f => f.display_order)) + 1 : 1;
        const tempId = crypto.randomUUID();
        const newRecord: FAQItem = {
          id: tempId,
          question: cleanQuestion,
          answer: cleanAnswer,
          display_order: order,
          is_active: true
        };

        const { data, error } = await supabase
          .from('faqs')
          .insert(newRecord)
          .select('*');

        if (error) throw error;

        const insertedRecord = (data && data[0]) ? data[0] : newRecord;
        const updatedList = [...faqs, insertedRecord];
        setFaqs(updatedList);
        localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(updatedList));
        triggerNotification('New FAQ added successfully!');
      }

      // Reset Fields
      setInputQuestion('');
      setInputAnswer('');
    } catch (err: any) {
      console.error('[FAQ Manager] Operation failed:', err);
      // Hard fallback updates locally in browser memory so user stays responsive
      if (editingId) {
        const fallbackList = faqs.map(item => item.id === editingId ? { ...item, question: cleanQuestion, answer: cleanAnswer } : item);
        setFaqs(fallbackList);
        localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(fallbackList));
        triggerNotification('Saved to client-side offline cache only.', 'info');
        setEditingId(null);
      } else {
        const tempId = crypto.randomUUID();
        const newRecord: FAQItem = {
          id: tempId,
          question: cleanQuestion,
          answer: cleanAnswer,
          display_order: faqs.length + 1,
          is_active: true
        };
        const fallbackList = [...faqs, newRecord];
        setFaqs(fallbackList);
        localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(fallbackList));
        triggerNotification('Saved to client-side offline cache only.', 'info');
      }
      setInputQuestion('');
      setInputAnswer('');
    } finally {
      setIsSaving(false);
    }
  };

  // 3. Delete selected FAQ
  const handleDeleteFaq = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to permanently delete: "${name}"?`)) {
      return;
    }

    try {
      setIsSaving(true);
      const { error } = await supabase
        .from('faqs')
        .delete()
        .eq('id', id);

      if (error) throw error;

      const remaining = faqs.filter(f => f.id !== id);
      setFaqs(remaining);
      localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(remaining));
      triggerNotification('FAQ removed permanently from database!');
      
      if (editingId === id) {
        setEditingId(null);
        setInputQuestion('');
        setInputAnswer('');
      }
    } catch (err: any) {
      console.error('[FAQ Manager] Delete call failed:', err);
      const remaining = faqs.filter(f => f.id !== id);
      setFaqs(remaining);
      localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(remaining));
      triggerNotification('Removed from local cache (offline).', 'info');
    } finally {
      setIsSaving(false);
    }
  };

  // 4. Toggle Active vs Inactive State
  const handleToggleActive = async (id: string, currentVal: boolean) => {
    const nextVal = !currentVal;
    try {
      const { error } = await supabase
        .from('faqs')
        .update({ is_active: nextVal })
        .eq('id', id);

      if (error) throw error;

      const updated = faqs.map(item => item.id === id ? { ...item, is_active: nextVal } : item);
      setFaqs(updated);
      localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(updated));
      triggerNotification(`FAQ state updated to: ${nextVal ? 'VISIBLE (ON)' : 'HIDDEN (OFF)'}`);
    } catch (err: any) {
      console.error('[FAQ Manager] Toggle state failed:', err);
      const updated = faqs.map(item => item.id === id ? { ...item, is_active: nextVal } : item);
      setFaqs(updated);
      localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(updated));
      triggerNotification('Saved toggled status to local cache.', 'info');
    }
  };

  // 5. Setup Edit Fields Context
  const handleEditClick = (item: FAQItem) => {
    setEditingId(item.id);
    setInputQuestion(item.question);
    setInputAnswer(item.answer);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 6. Bulk Save display order positions
  const handleSaveDisplayOrder = async (updatedOrderList: FAQItem[]) => {
    setIsSaving(true);
    try {
      console.log('[FAQ Manager] Launching batch display_order upsert to Supabase...');
      const cleanUpserts = updatedOrderList.map((item, idx) => ({
        id: item.id,
        question: item.question,
        answer: item.answer,
        display_order: idx + 1,
        is_active: item.is_active,
        updated_at: new Date().toISOString()
      }));

      const { error } = await supabase
        .from('faqs')
        .upsert(cleanUpserts);

      if (error) throw error;

      setFaqs(updatedOrderList);
      localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(updatedOrderList));
      triggerNotification('FAQ ordering configuration saved permanently to database!', 'success');
    } catch (err: any) {
      console.error('[FAQ Manager] Bulk reordering upload failed:', err);
      setFaqs(updatedOrderList);
      localStorage.setItem('aidellex_faqs_fallback_v2', JSON.stringify(updatedOrderList));
      triggerNotification('Reorder indices saved locally in browser memory.', 'info');
    } finally {
      setIsSaving(false);
    }
  };

  // 7. Manual Arrow Reorders
  const moveItem = (index: number, direction: 'up' | 'down') => {
    const nextIndex = direction === 'up' ? index - 1 : index + 1;
    if (nextIndex < 0 || nextIndex >= faqs.length) return;

    const copy = [...faqs];
    const temp = copy[index];
    copy[index] = copy[nextIndex];
    copy[nextIndex] = temp;

    // Apply immediate display_order sequence numbers
    const repositioned = copy.map((itm, i) => ({
      ...itm,
      display_order: i + 1
    }));

    handleSaveDisplayOrder(repositioned);
  };

  // 8. Custom Elegant HTML5 Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = 'move';
    // Small design trick to support light text styling inside drag preview if needed
    e.currentTarget.classList.add('opacity-40');
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === index) return;

    const copy = [...faqs];
    const draggedItem = copy[draggedIdx];
    
    // Splice item to its new floating coordinate index
    copy.splice(draggedIdx, 1);
    copy.splice(index, 0, draggedItem);

    setDraggedIdx(index);
    setFaqs(copy);
  };

  const handleDragEnd = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('opacity-40');
    setDraggedIdx(null);
    // Persist final sequence positions on drag end
    const finalized = faqs.map((itm, i) => ({
      ...itm,
      display_order: i + 1
    }));
    handleSaveDisplayOrder(finalized);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setInputQuestion('');
    setInputAnswer('');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 animate-fade-in text-left">
      {/* Upper Navigation Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
        <div className="space-y-1">
          <button 
            type="button"
            onClick={() => onNavigate('/')}
            className="group flex items-center gap-1.5 text-[10px] font-mono tracking-widest text-zinc-550 hover:text-white uppercase font-bold"
          >
            <ArrowLeft className="h-3 w-3 group-hover:-translate-x-0.5 transition-transform" />
            <span>Return To Platform</span>
          </button>
          
          <h1 className="font-display font-black text-2.5xl text-white tracking-tight leading-none uppercase mt-2 flex items-center gap-2">
            <HelpCircle className="h-7 w-7 text-cyan-400" />
            <span>FAQ Management</span>
          </h1>
          <p className="text-xs text-zinc-500 leading-normal font-sans">
            Add, update, select status, and permanently drag-to-sort website FAQs visible globally across landing views.
          </p>
        </div>

        {/* Unified Sync Button */}
        <button
          type="button"
          onClick={loadFaqs}
          disabled={isLoading || isSaving}
          className="self-start sm:self-center px-4 py-2.5 rounded-xl border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 text-zinc-350 hover:text-white transition-colors flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest cursor-pointer disabled:opacity-45"
        >
          <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Syncing...' : 'Sync Database'}</span>
        </button>
      </div>

      {/* Floating dynamic notification layer */}
      {notification && (
        <div className={`p-4 border rounded-2xl flex items-center gap-3 text-xs leading-relaxed font-mono ${
          notification.type === 'success' 
            ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400' 
            : notification.type === 'error'
              ? 'bg-rose-950/40 border-rose-500/20 text-rose-450'
              : 'bg-indigo-950/40 border-indigo-500/20 text-indigo-400'
        }`}>
          <div className="h-2 w-2 rounded-full bg-current animate-pulse shrink-0" />
          <p>{notification.message}</p>
        </div>
      )}

      {/* FORM: ADD OR EDIT FAQ CARD SECURE WRAPPER */}
      <div className="p-6 md:p-8 bg-gradient-to-br from-zinc-950 via-[#0a0f1d] to-zinc-950 border border-cyan-500/10 rounded-3xl relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-cyan-500/5 blur-[50px] pointer-events-none rounded-full" />
        <div className="absolute bottom-0 left-0 w-[150px] h-[150px] bg-purple-500/5 blur-[50px] pointer-events-none rounded-full" />
        <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

        <div className="flex items-center gap-2 mb-6 border-b border-zinc-900/50 pb-3">
          <Sparkles className="h-4.5 w-4.5 text-cyan-400 animate-pulse" />
          <h3 className="font-mono font-bold text-xs uppercase tracking-widest text-zinc-200">
            {editingId ? 'Edit Selected FAQ Terminal' : 'Write New FAQ Node'}
          </h3>
        </div>

        <form onSubmit={handleSaveFaq} className="space-y-5">
          <div className="space-y-2">
            <label className="block text-[10px] font-mono uppercase tracking-widest text-[#0ea5e9]/80 font-bold">Question text</label>
            <input
              type="text"
              required
              value={inputQuestion}
              onChange={(e) => setInputQuestion(e.target.value)}
              placeholder="e.g., Does Aidellex provide standard premium customer support?"
              className="w-full text-xs font-sans rounded-xl bg-black border border-zinc-850 focus:border-cyan-500/35 hover:border-zinc-800 outline-none p-3.5 text-zinc-200 transition-all placeholder-zinc-650"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[10px] font-mono uppercase tracking-widest text-[#a855f7]/80 font-bold">Answer explanation</label>
            <textarea
              required
              rows={4}
              value={inputAnswer}
              onChange={(e) => setInputAnswer(e.target.value)}
              placeholder="Provide a clear, simple, and detailed help answer explaining this question..."
              className="w-full text-xs font-sans rounded-xl bg-black border border-zinc-850 focus:border-purple-500/35 hover:border-zinc-800 outline-none p-3.5 text-zinc-200 transition-all placeholder-zinc-650 resize-y leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-600 via-blue-600 to-cyan-500 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-mono font-bold uppercase tracking-widest transition-all duration-350 cursor-pointer flex items-center justify-center gap-2 border border-cyan-500/20 hover:shadow-[0_0_25px_rgba(6,182,212,0.25)] active:scale-98 disabled:opacity-50 min-w-[130px]"
            >
              {isSaving ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>{editingId ? 'Modify FAQ' : 'Save FAQ'}</span>
            </button>

            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-5 py-3.5 rounded-xl border border-zinc-850 bg-zinc-950 hover:bg-zinc-900 text-zinc-455 text-xs font-mono font-bold uppercase tracking-widest transition-colors cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* RENDER CURRENT FAQs STREAM */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-purple-400" />
            <h4 className="font-display font-black text-xs text-zinc-350 uppercase tracking-wider">
              Available Public FAQs Channels ({faqs.length})
            </h4>
          </div>
          <span className="text-[9px] font-mono text-zinc-600 hidden sm:inline">
            💡 TIP: PRESS AND HOLD GRIP HANDLE & DRAG UP/DOWN TO SPEED SORT
          </span>
        </div>

        {isLoading ? (
          <div className="py-20 text-center space-y-3">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto text-cyan-400" />
            <div className="text-xs font-mono text-zinc-500 animate-pulse uppercase tracking-wider">Syncing Dynamic FAQ streams...</div>
          </div>
        ) : faqs.length === 0 ? (
          <div className="py-16 text-center border border-dashed border-zinc-850 rounded-3xl space-y-2">
            <HelpCircle className="h-8 w-8 text-zinc-700 mx-auto" />
            <div className="font-display font-medium text-zinc-400 text-sm">No FAQs Available</div>
            <p className="text-zinc-650 text-xs max-w-sm mx-auto p-1 leading-relaxed">
              Use the builder form above to create FAQ modules or sync with default presets instantly.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {faqs.map((item, idx) => (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => handleDragStart(e, idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDragEnd={handleDragEnd}
                className={`group relative flex items-start gap-4 p-4 rounded-2xl border transition-all duration-300 bg-zinc-950/70 select-none ${
                  draggedIdx === idx 
                    ? 'border-cyan-500 bg-cyan-950/20 scale-[0.99] shadow-inner' 
                    : 'border-zinc-900 hover:border-zinc-800 hover:bg-[#08080c]/55'
                }`}
              >
                {/* Left side: Drag Handle & Sorters */}
                <div className="flex flex-col items-center justify-center gap-1.5 pt-1.5 shrink-0">
                  {/* Grip Icon handles HTML5 Dragging events */}
                  <div 
                    title="Press and drag to sort this FAQ item"
                    className="p-1 text-zinc-600 hover:text-cyan-400 cursor-grab active:cursor-grabbing hover:bg-zinc-900 rounded transition-colors"
                  >
                    <GripVertical className="h-4 w-4 shrink-0" />
                  </div>

                  {/* Manual Arrow Sorting Keys */}
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-1 mt-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 'up')}
                      disabled={idx === 0}
                      className="p-0.5 hover:bg-zinc-900 hover:text-white rounded disabled:opacity-20 text-zinc-600 disabled:hover:bg-transparent"
                      title="Move FAQ Up"
                    >
                      <ChevronUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 'down')}
                      disabled={idx === faqs.length - 1}
                      className="p-0.5 hover:bg-zinc-900 hover:text-white rounded disabled:opacity-20 text-zinc-600 disabled:hover:bg-transparent"
                      title="Move FAQ Down"
                    >
                      <ChevronDown className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* FAQ Content Stream Details */}
                <div className="flex-1 space-y-1 min-w-0 pr-1.5 text-left">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[9px] text-zinc-500 bg-zinc-900/80 px-2 py-0.5 rounded border border-white/5 font-extrabold uppercase shrink-0">
                      ORDER #{idx + 1}
                    </span>

                    <span className={`px-2 py-0.5 rounded text-[8px] font-mono uppercase font-bold tracking-widest leading-none ${
                      item.is_active 
                        ? 'bg-emerald-950/50 border border-emerald-500/20 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.06)]' 
                        : 'bg-zinc-900 border border-zinc-850 text-zinc-600'
                    }`}>
                      {item.is_active ? 'ENABLED (LIVE)' : 'DISABLED (HIDDEN)'}
                    </span>
                  </div>

                  <h5 className="font-display font-bold text-sm text-white tracking-tight mt-1.5 leading-relaxed">
                    {item.question}
                  </h5>

                  <p className="font-sans text-xs text-zinc-400 leading-relaxed max-w-3xl mt-0.5 line-clamp-3">
                    {item.answer}
                  </p>
                </div>

                {/* Action Buttons Right hand side */}
                <div className="flex items-center gap-1.5 shrink-0 pt-0.5 self-center sm:self-start">
                  {/* Visibility eye toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item.id, item.is_active)}
                    title={item.is_active ? 'Disable FAQ (Hide globally)' : 'Enable FAQ (Show globally)'}
                    className={`p-2 rounded-xl border transition-all ${
                      item.is_active 
                        ? 'bg-indigo-950/20 border-indigo-500/15 text-indigo-400 hover:bg-indigo-900/30' 
                        : 'bg-zinc-900 border-zinc-850 text-zinc-550 hover:bg-zinc-800 hover:text-white'
                    }`}
                  >
                    {item.is_active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>

                  {/* Edit key */}
                  <button
                    type="button"
                    onClick={() => handleEditClick(item)}
                    title="Edit FAQ content"
                    className="p-2 rounded-xl border border-zinc-850 bg-zinc-900/80 hover:bg-zinc-850 text-zinc-350 hover:text-white transition-all"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>

                  {/* Delete Trash Key */}
                  <button
                    type="button"
                    onClick={() => handleDeleteFaq(item.id, item.question)}
                    title="Permanently Delete FAQ"
                    className="p-2 rounded-xl border border-red-500/10 bg-red-950/10 hover:bg-red-900/30 text-rose-450 hover:text-rose-100 transition-all"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
