import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Sparkles,
  Plus,
  Trash2,
  ThumbsUp,
  ThumbsDown,
  Copy,
  Check,
  BookmarkPlus,
  Wallet,
  MapPin,
  MessageSquare,
  Menu,
  X,
  ArrowUpRight,
  Mic,
  MicOff,
  Volume2,
  RefreshCw,
  SlidersHorizontal,
  UserCircle2,
} from 'lucide-react';
import {
  BotConfig,
  ChatCardAction,
  ChatMessage,
  ChatThread,
  Destination,
  KnowledgeBaseEntry,
} from '../types';
import { MarkdownText } from './MarkdownText';
import { formatMoney } from '../utils/contri';
import { copyText } from '../utils/share';

interface ChatViewProps {
  threads: ChatThread[];
  activeThreadId: string;
  destinations: Destination[];
  botConfig: BotConfig;
  knowledgeBase: KnowledgeBaseEntry[];
  travelerName: string;
  onChangeTravelerName: (name: string) => void;
  onSelectThread: (id: string) => void;
  onNewThread: () => void;
  onDeleteThread: (id: string) => void;
  onSendMessage: (query: string, threadId?: string, variant?: number) => Promise<void>;
  isTyping: boolean;
  onFeedback: (threadId: string, msgId: string, fb: 'up' | 'down') => void;
  onOpenDestination: (d: Destination) => void;
  onSaveItineraryCard: (card: ChatCardAction) => void;
  onStartContriCard: (card: ChatCardAction) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const STARTER_PROMPTS = [
  'Plan a 4 day Goa trip for 4 friends',
  'Suggest a romantic weekend getaway',
  'Compare Manali vs Ladakh',
  'Must-try veg food in Jaipur',
  'Packing list for Kerala backwaters',
  'Best budget trip under ₹10,000',
];

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const ChatView: React.FC<ChatViewProps> = ({
  threads,
  activeThreadId,
  destinations,
  botConfig,
  travelerName,
  onChangeTravelerName,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onSendMessage,
  isTyping,
  onFeedback,
  onOpenDestination,
  onSaveItineraryCard,
  onStartContriCard,
  onNotify,
}) => {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [listening, setListening] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(travelerName);
  const [regenCount, setRegenCount] = useState(1);

  // Quick interactive Trip Builder state
  const [qbDest, setQbDest] = useState(destinations[0]?.name || 'Goa');
  const [qbDays, setQbDays] = useState(4);
  const [qbTravelers, setQbTravelers] = useState(4);
  const [qbVibe, setQbVibe] = useState<'budget' | 'balanced' | 'luxury'>('balanced');

  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, isTyping]);

  useEffect(() => {
    setNameDraft(travelerName);
  }, [travelerName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isTyping) return;
    setInput('');
    await onSendMessage(trimmed, activeThread?.id);
  };

  const handleVoiceToggle = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      onNotify('Voice input is not supported in this browser — try Chrome or Edge.', 'info');
      return;
    }
    const rec = new SR();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => {
      setListening(false);
      onNotify('Could not capture audio. Check microphone permission.', 'error');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleReadAloud = (msg: ChatMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('Read-aloud is not available on this device.', 'info');
      return;
    }
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = msg.content.replace(/[*`>#]/g, '').replace(/\n+/g, '. ');
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.rate = 1.02;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utter);
  };

  const handleCopy = async (msg: ChatMessage) => {
    const ok = await copyText(msg.content);
    if (ok) {
      setCopiedId(msg.id);
      onNotify('Reply copied!');
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  const handleCraftPlan = async () => {
    const vibeLabel =
      qbVibe === 'budget' ? 'budget-friendly ' : qbVibe === 'luxury' ? 'luxury ' : '';
    const prompt = `Plan a ${vibeLabel}${qbDays} day ${qbDest} trip for ${qbTravelers} travelers with food and hidden gems`;
    setShowBuilder(false);
    await onSendMessage(prompt, activeThread?.id);
  };

  const handleRegenerateLast = async () => {
    if (!activeThread || isTyping) return;
    const lastUser = [...activeThread.messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    setRegenCount((c) => c + 1);
    await onSendMessage(lastUser.content, activeThread.id, regenCount);
  };

  const renderCard = (card: ChatCardAction, idx: number) => {
    const dest = card.destinationId
      ? destinations.find((d) => d.id === card.destinationId)
      : undefined;

    if (card.type === 'destination' && dest) {
      return (
        <div
          key={idx}
          onClick={() => onOpenDestination(dest)}
          className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-sand-200 bg-white p-2.5 shadow-sm transition hover:border-tealbrand-500/40 hover:shadow-card"
        >
          <img
            src={dest.image}
            alt={dest.name}
            className="h-16 w-20 shrink-0 rounded-xl object-cover transition duration-300 group-hover:scale-105"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h4 className="truncate text-sm font-bold text-ink-900">{dest.name}</h4>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-400 transition group-hover:text-saffron-500" />
            </div>
            <p className="flex items-center gap-1 text-[11px] text-ink-600">
              <MapPin className="h-3 w-3 text-saffron-500" /> {dest.region} · {dest.idealDays} days
            </p>
            <p className="tabular-nums mt-0.5 text-xs font-extrabold text-tealbrand-500">
              {formatMoney(dest.avgCostPerDay, botConfig.currency, botConfig.usdRate)} / day
            </p>
          </div>
        </div>
      );
    }

    if (card.type === 'itinerary') {
      return (
        <div
          key={idx}
          className="rounded-2xl border border-tealbrand-500/35 bg-gradient-to-br from-tealbrand-50 via-[#111822] to-[#111822] p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-tealbrand-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Tailored Itinerary
              </span>
              <h4 className="mt-1.5 text-sm font-bold text-ink-900">
                {card.title} · {card.travelers} Traveler{(card.travelers || 1) > 1 ? 's' : ''}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => onSaveItineraryCard(card)}
              className="btn-indigo inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition"
            >
              <BookmarkPlus className="h-3.5 w-3.5" /> Save to Planner
            </button>
          </div>
          {card.itineraryItems && card.itineraryItems.length > 0 && (
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {card.itineraryItems.slice(0, 3).map((d) => (
                <div key={d.day} className="rounded-xl bg-white p-2.5 text-[11px] shadow-sm ring-1 ring-sand-200">
                  <div className="font-bold text-tealbrand-700">Day {d.day}: {d.title}</div>
                  <p className="mt-1 line-clamp-2 text-ink-600">{d.morning}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (card.type === 'budget' && card.budgetSplit) {
      const split = card.budgetSplit;
      return (
        <div
          key={idx}
          className="rounded-2xl border border-saffron-500/35 bg-gradient-to-br from-saffron-50 via-[#111822] to-[#111822] p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-saffron-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Group Budget Estimate
              </span>
              <h4 className="tabular-nums mt-1.5 text-sm font-bold text-ink-900">
                {formatMoney(card.estimatedTotal || 0, botConfig.currency, botConfig.usdRate)} total
                <span className="ml-1.5 text-xs font-medium text-ink-600">
                  ({card.days} days · {card.travelers} pax)
                </span>
              </h4>
            </div>
            <button
              type="button"
              onClick={() => onStartContriCard(card)}
              className="btn-sunset inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition"
            >
              <Wallet className="h-3.5 w-3.5" /> Start Contri Group
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
            {[
              { label: 'Stay', v: split.stay },
              { label: 'Food', v: split.food },
              { label: 'Transport', v: split.transport },
              { label: 'Activities', v: split.activities },
            ].map((b) => (
              <div key={b.label} className="rounded-xl bg-white px-2.5 py-2 ring-1 ring-sand-200">
                <div className="text-ink-400">{b.label}</div>
                <div className="tabular-nums font-bold text-ink-900">
                  {formatMoney(b.v, botConfig.currency, botConfig.usdRate)}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="relative flex h-[calc(100vh-146px)] min-h-[580px] overflow-hidden rounded-[28px] border border-sand-200/90 bg-white shadow-card">
      {/* Thread Sidebar */}
      <aside
        className={`absolute inset-y-0 left-0 z-20 flex w-64 shrink-0 flex-col border-r border-sand-200 bg-sand-50/95 backdrop-blur transition-transform md:static md:translate-x-0 ${
          showSidebar ? 'translate-x-0 shadow-elevated' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-sand-200 p-4">
          <button
            type="button"
            onClick={() => {
              onNewThread();
              setShowSidebar(false);
            }}
            className="btn-indigo flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition"
          >
            <Plus className="h-4 w-4" /> New Trip Chat
          </button>
          <button
            type="button"
            onClick={() => setShowSidebar(false)}
            className="ml-2 rounded-lg p-1.5 text-ink-600 md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Traveler Profile Badge (syncs to Admin!) */}
        <div className="border-b border-sand-200/70 p-3">
          {editingName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onChangeTravelerName(nameDraft);
                setEditingName(false);
                onNotify('Traveler name updated & synced!');
              }}
              className="flex gap-1.5"
            >
              <input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                autoFocus
                placeholder="Your name"
                className="min-w-0 flex-1 rounded-lg border border-sand-300 bg-white px-2.5 py-1 text-xs outline-none focus:border-tealbrand-500"
              />
              <button
                type="submit"
                className="rounded-lg bg-tealbrand-700 px-2.5 py-1 text-[10px] font-bold text-white"
              >
                Save
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setEditingName(true)}
              className="flex w-full items-center gap-2 rounded-xl bg-white px-3 py-2 text-left text-xs ring-1 ring-sand-200 transition hover:ring-tealbrand-200"
            >
              <UserCircle2 className="h-4 w-4 shrink-0 text-tealbrand-500" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold text-ink-900">{travelerName}</div>
                <div className="text-[10px] text-ink-400">Tap to personalize</div>
              </div>
            </button>
          )}
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-3">
          <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-ink-400">
            Your Conversations
          </div>
          {threads.map((t) => {
            const active = t.id === activeThread?.id;
            return (
              <div
                key={t.id}
                onClick={() => {
                  onSelectThread(t.id);
                  setShowSidebar(false);
                }}
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-tealbrand-700 shadow-sm ring-1 ring-tealbrand-200'
                    : 'text-ink-600 hover:bg-sand-100 hover:text-ink-900'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  <span className="truncate">{t.title}</span>
                </span>
                {threads.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteThread(t.id);
                    }}
                    className="rounded p-1 text-ink-400 opacity-0 transition hover:text-red-600 group-hover:opacity-100"
                    title="Delete chat"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="border-t border-sand-200 p-3">
          <div className="rounded-2xl border border-tealbrand-500/30 bg-gradient-to-br from-[#0B2B25] to-[#0D141D] p-3.5 text-white">
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              <Sparkles className="h-3.5 w-3.5 text-saffron-400" />
              Style: <span className="capitalize">{botConfig.tone}</span>
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-white/75">
              I remember the place we&apos;re discussing — try follow-ups like <em>&ldquo;what about food?&rdquo;</em> or <em>&ldquo;pack list?&rdquo;</em>!
            </p>
          </div>
        </div>
      </aside>

      {/* Main Chat Pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand-200 bg-[#0D141D]/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowSidebar(true)}
              className="rounded-xl border border-sand-200 p-2 text-ink-600 md:hidden"
              aria-label="Open chat history"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-tealbrand-500 via-tealbrand-700 to-saffron-500 text-white shadow-indigoGlow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-ink-900">{botConfig.name}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {botConfig.maintenanceMode ? 'Paused' : 'Ready to chat'}
                </span>
              </div>
              <p className="text-xs text-ink-600">{botConfig.tagline}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              showBuilder
                ? 'bg-saffron-500 text-white shadow-glow'
                : 'border border-sand-200 bg-sand-50 text-tealbrand-700 hover:bg-tealbrand-50'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Quick Trip Builder</span>
            <span className="sm:hidden">Builder</span>
          </button>
        </div>

        {/* Collapsible Interactive Quick Trip Builder */}
        {showBuilder && (
          <div className="animate-fadeUp border-b border-tealbrand-500/30 bg-gradient-to-r from-[#0B2B25] via-[#111822] to-[#2A180E] px-4 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-ink-600">
                  Destination
                </label>
                <select
                  value={qbDest}
                  onChange={(e) => setQbDest(e.target.value)}
                  className="rounded-xl border border-sand-200 bg-white px-3 py-2 text-xs font-bold text-ink-900 outline-none focus:border-tealbrand-500"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-ink-600">
                  Days
                </label>
                <div className="flex items-center rounded-xl border border-sand-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setQbDays((d) => Math.max(1, d - 1))}
                    className="px-2.5 py-1.5 text-xs font-bold hover:text-saffron-500"
                  >
                    −
                  </button>
                  <span className="tabular-nums w-6 text-center text-xs font-bold">{qbDays}</span>
                  <button
                    type="button"
                    onClick={() => setQbDays((d) => Math.min(14, d + 1))}
                    className="px-2.5 py-1.5 text-xs font-bold hover:text-saffron-500"
                  >
                    +
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-ink-600">
                  Travelers
                </label>
                <div className="flex items-center rounded-xl border border-sand-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setQbTravelers((t) => Math.max(1, t - 1))}
                    className="px-2.5 py-1.5 text-xs font-bold hover:text-saffron-500"
                  >
                    −
                  </button>
                  <span className="tabular-nums w-6 text-center text-xs font-bold">{qbTravelers}</span>
                  <button
                    type="button"
                    onClick={() => setQbTravelers((t) => Math.min(16, t + 1))}
                    className="px-2.5 py-1.5 text-xs font-bold hover:text-saffron-500"
                  >
                    +
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-ink-600">
                  Travel Vibe
                </label>
                <div className="flex rounded-xl border border-sand-200 bg-white p-0.5">
                  {(['budget', 'balanced', 'luxury'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setQbVibe(v)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                        qbVibe === v ? 'bg-tealbrand-700 text-white' : 'text-ink-600'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCraftPlan}
                disabled={isTyping}
                className="btn-sunset ml-auto inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" /> Craft My Plan
              </button>
            </div>
          </div>
        )}

        {/* Messages Stream */}
        <div className="flex-1 space-y-5 overflow-y-auto bg-sand-50/55 px-4 py-5 sm:px-6">
          {activeThread?.messages.map((m, idx) => {
            const isUser = m.role === 'user';
            const isLastAssistant = !isUser && idx === activeThread.messages.length - 1;
            return (
              <div
                key={m.id}
                className={`animate-fadeUp flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[92%] sm:max-w-[82%] ${isUser ? 'space-y-1 text-right' : 'space-y-2.5'}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm ${
                      isUser
                        ? 'rounded-tr-sm border border-emerald-400/35 bg-gradient-to-br from-[#059669] to-[#047857] text-left font-medium text-white shadow-emeraldGlow'
                        : 'rounded-tl-sm border border-sand-200 bg-[#141E2B] text-left text-[#F5F8FC] shadow-card'
                    }`}
                  >
                    {isUser ? (
                      <p className="leading-relaxed text-white">{m.content}</p>
                    ) : (
                      <MarkdownText content={m.content} />
                    )}
                  </div>

                  <div className={`text-[10px] font-medium text-ink-400 ${isUser ? 'pr-1' : 'pl-1 hidden'}`}>
                    {formatShortTime(m.timestamp)}
                  </div>

                  {/* Interactive Action Cards */}
                  {!isUser && m.cards && m.cards.length > 0 && (
                    <div className="grid gap-2.5">
                      {m.cards.map((c, cIdx) => renderCard(c, cIdx))}
                    </div>
                  )}

                  {/* Rich Action Controls */}
                  {!isUser && (
                    <div className="flex flex-wrap items-center gap-1.5 pl-1">
                      <span className="mr-1 text-[10px] font-medium text-ink-400">
                        {formatShortTime(m.timestamp)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(m)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-ink-400 transition hover:bg-sand-100 hover:text-ink-900"
                      >
                        {copiedId === m.id ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedId === m.id ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReadAloud(m)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                          speakingId === m.id
                            ? 'bg-tealbrand-50 text-tealbrand-700'
                            : 'text-ink-400 hover:bg-sand-100 hover:text-ink-900'
                        }`}
                        title="Read reply aloud"
                      >
                        <Volume2 className="h-3 w-3" />
                        {speakingId === m.id ? 'Stop' : 'Listen'}
                      </button>
                      {isLastAssistant && activeThread.messages.some((x) => x.role === 'user') && (
                        <button
                          type="button"
                          onClick={handleRegenerateLast}
                          disabled={isTyping}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-ink-400 transition hover:bg-sand-100 hover:text-ink-900"
                          title="Rephrase answer"
                        >
                          <RefreshCw className="h-3 w-3" /> Rephrase
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onFeedback(activeThread.id, m.id, 'up')}
                        className={`rounded-lg p-1 transition ${
                          m.feedback === 'up'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'text-ink-400 hover:bg-sand-100 hover:text-emerald-700'
                        }`}
                        title="Helpful"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onFeedback(activeThread.id, m.id, 'down')}
                        className={`rounded-lg p-1 transition ${
                          m.feedback === 'down'
                            ? 'bg-red-50 text-red-600'
                            : 'text-ink-400 hover:bg-sand-100 hover:text-red-600'
                        }`}
                        title="Could be better"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>
                      {m.matchedRule && (
                        <span className="rounded-md bg-tealbrand-50 px-2 py-0.5 text-[10px] font-bold text-tealbrand-700">
                          {m.matchedRule}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Follow-up chips */}
                  {!isUser && m.suggestions && m.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pl-1">
                      {m.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => onSendMessage(s, activeThread.id)}
                          disabled={isTyping}
                          className="rounded-full border border-tealbrand-200/80 bg-white px-3 py-1.5 text-[11px] font-semibold text-tealbrand-700 shadow-sm transition hover:-translate-y-0.5 hover:border-saffron-400 hover:bg-saffron-50 hover:text-saffron-600 disabled:opacity-50"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-sand-200 bg-white px-4 py-3 text-xs font-medium text-ink-600 shadow-card">
                <span className="flex items-center gap-1">
                  <span className="typing-dot h-2 w-2 rounded-full bg-tealbrand-500" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-saffron-500" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-amber-400" />
                </span>
                <span>{botConfig.name} is thinking…</span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Starter Prompts Strip */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-sand-100 bg-white px-4 pt-2.5 pb-1 sm:px-6">
          {STARTER_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onSendMessage(p, activeThread?.id)}
              disabled={isTyping}
              className="shrink-0 rounded-full bg-sand-100 px-3 py-1 text-[11px] font-semibold text-ink-600 transition hover:bg-saffron-50 hover:text-saffron-600 disabled:opacity-50"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Composer with Voice Mic */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2 bg-white px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={handleVoiceToggle}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition ${
              listening
                ? 'animate-pulse border-saffron-400 bg-saffron-500 text-white shadow-glow'
                : 'border-sand-200 bg-sand-50 text-ink-600 hover:border-tealbrand-300 hover:text-tealbrand-700'
            }`}
            title={listening ? 'Stop listening' : 'Speak your question'}
            aria-label="Voice input"
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              listening
                ? 'Listening… speak your travel question'
                : 'Ask naturally — e.g. "4 day Goa trip with friends", "veg food there?", "pack list?"'
            }
            className="flex-1 rounded-2xl border border-sand-300 bg-[#141E2B] px-4 py-3 text-sm font-medium text-white caret-emerald-400 placeholder:text-[#94A3B8] outline-none transition focus:border-emerald-400 focus:bg-[#192638] focus:ring-4 focus:ring-emerald-500/20"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="btn-sunset flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition disabled:opacity-45"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
