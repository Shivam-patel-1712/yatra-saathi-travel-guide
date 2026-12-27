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
  onSelectThread: (id: string) => void;
  onNewThread: () => void;
  onDeleteThread: (id: string) => void;
  onSendMessage: (query: string, threadId?: string) => Promise<void>;
  isTyping: boolean;
  onFeedback: (threadId: string, msgId: string, fb: 'up' | 'down') => void;
  onOpenDestination: (d: Destination) => void;
  onSaveItineraryCard: (card: ChatCardAction) => void;
  onStartContriCard: (card: ChatCardAction) => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

const STARTER_PROMPTS = [
  'Plan a 4 day Goa trip for 4 friends',
  'Budget itinerary for Jaipur in ₹10,000',
  'Compare Manali vs Ladakh',
  'Best food in Varanasi',
  'Packing list for Kerala backwaters',
  'How does the Contri system work?',
];

export const ChatView: React.FC<ChatViewProps> = ({
  threads,
  activeThreadId,
  destinations,
  botConfig,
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
  const [showSidebar, setShowSidebar] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, isTyping]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isTyping) return;
    setInput('');
    await onSendMessage(trimmed, activeThread?.id);
  };

  const handleCopy = async (msg: ChatMessage) => {
    const ok = await copyText(msg.content);
    if (ok) {
      setCopiedId(msg.id);
      onNotify('Reply copied!');
      setTimeout(() => setCopiedId(null), 1500);
    }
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
          className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-sand-200 bg-white p-2.5 shadow-sm transition hover:border-tealbrand-300"
        >
          <img
            src={dest.image}
            alt={dest.name}
            className="h-16 w-20 shrink-0 rounded-xl object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h4 className="truncate text-sm font-bold text-ink-900">{dest.name}</h4>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-400 transition group-hover:text-tealbrand-700" />
            </div>
            <p className="flex items-center gap-1 text-[11px] text-ink-600">
              <MapPin className="h-3 w-3 text-saffron-500" /> {dest.region} · {dest.idealDays} days
            </p>
            <p className="tabular-nums mt-0.5 text-xs font-bold text-tealbrand-800">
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
          className="rounded-2xl border border-tealbrand-200 bg-tealbrand-50/55 p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-tealbrand-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Itinerary Ready
              </span>
              <h4 className="mt-1 text-sm font-bold text-ink-900">
                {card.title} · {card.travelers} Traveler{(card.travelers || 1) > 1 ? 's' : ''}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => onSaveItineraryCard(card)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-tealbrand-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-tealbrand-800"
            >
              <BookmarkPlus className="h-3.5 w-3.5" /> Save to Planner
            </button>
          </div>
          {card.itineraryItems && card.itineraryItems.length > 0 && (
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {card.itineraryItems.slice(0, 3).map((d) => (
                <div key={d.day} className="rounded-xl bg-white p-2.5 text-[11px] ring-1 ring-sand-200">
                  <div className="font-bold text-tealbrand-800">Day {d.day}: {d.title}</div>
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
          className="rounded-2xl border border-saffron-200 bg-saffron-50/60 p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-saffron-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Group Budget Estimate
              </span>
              <h4 className="tabular-nums mt-1 text-sm font-bold text-ink-900">
                {formatMoney(card.estimatedTotal || 0, botConfig.currency, botConfig.usdRate)} total
                <span className="ml-1.5 text-xs font-medium text-ink-600">
                  ({card.days} days · {card.travelers} pax)
                </span>
              </h4>
            </div>
            <button
              type="button"
              onClick={() => onStartContriCard(card)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-saffron-600"
            >
              <Wallet className="h-3.5 w-3.5" /> Start Contri Group
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
            {[
              { label: 'Stay', v: split.stay },
              { label: 'Food', v: split.food },
              { label: 'Transport', v: split.transport },
              { label: 'Activities', v: split.activities },
            ].map((b) => (
              <div key={b.label} className="rounded-xl bg-white px-2.5 py-1.5 ring-1 ring-sand-200">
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
    <div className="relative flex h-[calc(100vh-140px)] min-h-[560px] overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-card">
      {/* Thread Sidebar */}
      <aside
        className={`absolute inset-y-0 left-0 z-20 flex w-64 shrink-0 flex-col border-r border-sand-200 bg-sand-50 transition-transform md:static md:translate-x-0 ${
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
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-tealbrand-700 py-2.5 text-xs font-semibold text-white transition hover:bg-tealbrand-800"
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

        <div className="flex-1 space-y-1 overflow-y-auto p-3">
          <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-ink-400">
            Recent Chats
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
                    ? 'bg-white text-tealbrand-800 shadow-sm ring-1 ring-sand-200'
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
          <div className="rounded-2xl bg-white p-3 ring-1 ring-sand-200">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-tealbrand-800">
              <Sparkles className="h-3.5 w-3.5 text-saffron-500" />
              Bot Mode: <span className="capitalize">{botConfig.tone}</span>
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-ink-600">
              Configured live from the Admin Bot Studio. Changes update here immediately!
            </p>
          </div>
        </div>
      </aside>

      {/* Chat Pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowSidebar(true)}
              className="rounded-xl border border-sand-200 p-2 text-ink-600 md:hidden"
              aria-label="Open chat history"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-tealbrand-700 to-tealbrand-900 text-white shadow-sm">
              <Sparkles className="h-5 w-5 text-saffron-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-ink-900">{botConfig.name}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {botConfig.maintenanceMode ? 'Maintenance' : 'Online'}
                </span>
              </div>
              <p className="text-xs text-ink-600">{botConfig.tagline}</p>
            </div>
          </div>

          <span className="hidden rounded-full bg-sand-100 px-3 py-1 text-[11px] font-semibold text-ink-600 sm:inline-block">
            {botConfig.enableExternalApi && botConfig.externalApiKey
              ? 'Live LLM Connected'
              : 'Smart Built-in AI'}
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-5 overflow-y-auto bg-sand-50/40 px-4 py-5 sm:px-6">
          {activeThread?.messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <div
                key={m.id}
                className={`animate-fadeUp flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[92%] sm:max-w-[82%] ${isUser ? '' : 'space-y-2.5'}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm ${
                      isUser
                        ? 'rounded-tr-sm bg-tealbrand-700 text-white shadow-sm'
                        : 'rounded-tl-sm border border-sand-200 bg-white text-ink-900 shadow-card'
                    }`}
                  >
                    {isUser ? (
                      <p className="leading-relaxed">{m.content}</p>
                    ) : (
                      <MarkdownText content={m.content} />
                    )}
                  </div>

                  {/* Rich Interactive Cards */}
                  {!isUser && m.cards && m.cards.length > 0 && (
                    <div className="grid gap-2.5">
                      {m.cards.map((c, idx) => renderCard(c, idx))}
                    </div>
                  )}

                  {/* Feedback & Copy */}
                  {!isUser && (
                    <div className="flex flex-wrap items-center gap-2 pl-1">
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
                        title="Not helpful"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>
                      {m.matchedRule && (
                        <span className="rounded-md bg-tealbrand-50 px-2 py-0.5 text-[10px] font-semibold text-tealbrand-700">
                          {m.matchedRule}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Suggested Follow-up Chips */}
                  {!isUser && m.suggestions && m.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pl-1">
                      {m.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => onSendMessage(s, activeThread.id)}
                          disabled={isTyping}
                          className="rounded-full border border-sand-200 bg-white px-3 py-1 text-[11px] font-semibold text-tealbrand-800 transition hover:border-tealbrand-400 hover:bg-tealbrand-50 disabled:opacity-50"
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
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-sand-200 bg-white px-4 py-3.5 shadow-card">
                <span className="typing-dot h-2 w-2 rounded-full bg-tealbrand-600" />
                <span className="typing-dot h-2 w-2 rounded-full bg-tealbrand-600" />
                <span className="typing-dot h-2 w-2 rounded-full bg-tealbrand-600" />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Prompt Suggestions Strip */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-sand-100 bg-white px-4 pt-2.5 pb-1 sm:px-6">
          {STARTER_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onSendMessage(p, activeThread?.id)}
              disabled={isTyping}
              className="shrink-0 rounded-full bg-sand-100 px-3 py-1 text-[11px] font-medium text-ink-600 transition hover:bg-saffron-50 hover:text-saffron-600 disabled:opacity-50"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 bg-white px-4 py-3 sm:px-6"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for itineraries, food spots, packing lists, budgets, or Contri help..."
            className="flex-1 rounded-2xl border border-sand-200 bg-sand-50 px-4 py-3 text-sm text-ink-900 placeholder:text-ink-400 outline-none transition focus:border-tealbrand-600 focus:bg-white"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-saffron-500 text-white shadow-sm transition hover:bg-saffron-600 disabled:opacity-45"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
