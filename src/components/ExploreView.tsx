import React, { useMemo, useState } from 'react';
import {
  Search,
  Sparkles,
  Heart,
  Star,
  Calendar,
  MapPin,
  Wallet,
  ArrowRight,
  Compass,
  Share2,
  BookmarkCheck,
  Plane,
} from 'lucide-react';
import { Destination, DestinationCategory } from '../types';
import { formatMoney } from '../utils/contri';

interface ExploreViewProps {
  destinations: Destination[];
  savedIds: string[];
  currency: 'INR' | 'USD';
  usdRate: number;
  advisoryBanner?: string;
  onSelectDestination: (d: Destination) => void;
  onToggleSave: (id: string) => void;
  onAskAi: (prompt: string) => void;
  onOpenContri: () => void;
  onOpenShare: () => void;
}

const CATEGORIES: ('All' | 'Saved' | DestinationCategory)[] = [
  'All',
  'Beach',
  'Mountains',
  'Heritage',
  'Backwaters',
  'Adventure',
  'Spiritual',
  'Saved',
];

export const ExploreView: React.FC<ExploreViewProps> = ({
  destinations,
  savedIds,
  currency,
  usdRate,
  advisoryBanner,
  onSelectDestination,
  onToggleSave,
  onAskAi,
  onOpenContri,
  onOpenShare,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | 'Saved' | DestinationCategory>('All');
  const [maxDailyBudget, setMaxDailyBudget] = useState(5000);

  const filtered = useMemo(() => {
    return destinations.filter((d) => {
      if (category === 'Saved' && !savedIds.includes(d.id)) return false;
      if (category !== 'All' && category !== 'Saved' && d.category !== category) return false;
      if (d.avgCostPerDay > maxDailyBudget) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          d.name.toLowerCase().includes(q) ||
          d.region.toLowerCase().includes(q) ||
          d.tagline.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [destinations, category, maxDailyBudget, search, savedIds]);

  const handleHeroAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      onAskAi(`Plan a trip to ${search.trim()} with food, budget and hidden gems`);
    } else {
      onAskAi('Suggest the best 4-day trip for friends under ₹15,000');
    }
  };

  return (
    <div className="space-y-8">
      {advisoryBanner && advisoryBanner.trim() && (
        <div className="flex items-center gap-3 rounded-2xl border border-saffron-200 bg-saffron-50 px-4 py-3 text-sm text-ink-900 shadow-sm">
          <span className="rounded-full bg-saffron-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Travel Advisory
          </span>
          <span className="font-medium">{advisoryBanner}</span>
        </div>
      )}

      {/* Sunset Aurora Editorial Hero */}
      <section className="relative overflow-hidden rounded-[2.25rem] bg-tealbrand-900 shadow-elevated">
        <img
          src="/images/hero-india.jpg"
          alt="Golden hour lake palace sunset"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-tealbrand-900/92 via-tealbrand-700/65 to-saffron-600/35" />

        <div className="relative z-10 px-6 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
            <Compass className="h-3.5 w-3.5 text-amber-300" />
            AI Concierge · Smart Itineraries · Effortless Contri
          </div>

          <h1 className="mt-4 max-w-2xl font-display text-4xl font-bold leading-[1.08] text-white sm:text-5xl lg:text-[56px]">
            Where will your next story begin?
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
            Chat naturally with <strong>Saathi AI</strong> for rich itineraries, local food trails,
            and hidden sunrise spots — then split every trip expense cleanly with <strong>Contri</strong>.
          </p>

          <form
            onSubmit={handleHeroAsk}
            className="mt-7 flex max-w-2xl flex-col gap-2 rounded-2xl border border-white/40 bg-white/95 p-2 shadow-elevated backdrop-blur sm:flex-row"
          >
            <div className="flex flex-1 items-center gap-2.5 px-3 py-2">
              <Search className="h-4 w-4 shrink-0 text-tealbrand-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Try Goa, Jaipur, Ladakh, cafes, honeymoon..."
                className="w-full bg-transparent text-sm font-medium text-ink-900 placeholder:text-ink-400 outline-none"
              />
            </div>
            <button
              type="submit"
              className="btn-sunset inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 py-3 text-sm font-bold transition"
            >
              <Sparkles className="h-4 w-4" />
              Plan with AI
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-white/95">
            <span className="font-semibold text-white/75">Popular asks:</span>
            {[
              '4 day Goa trip for 4 friends',
              'Romantic weekend getaway',
              'Compare Manali vs Ladakh',
              'Jaipur under ₹10,000',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onAskAi(chip)}
                className="rounded-full border border-white/25 bg-white/15 px-3 py-1 font-medium backdrop-blur-sm transition hover:bg-white/30"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Vibrant Quick Launch Bento */}
      <section className="grid gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onAskAi('Plan a personalized trip for me')}
          className="group flex items-start gap-4 rounded-[24px] border border-sand-200 bg-white p-5 text-left shadow-card transition duration-300 hover:-translate-y-1 hover:border-tealbrand-200 hover:shadow-indigoGlow"
        >
          <div className="btn-indigo flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-105">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-ink-900">Conversational AI Guide</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-600">
              Natural chat, voice mic, read-aloud, memory follow-ups &amp; instant trip builder.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenContri}
          className="group flex items-start gap-4 rounded-[24px] border border-sand-200 bg-white p-5 text-left shadow-card transition duration-300 hover:-translate-y-1 hover:border-saffron-200 hover:shadow-glow"
        >
          <div className="btn-sunset flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-105">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-ink-900">Zero-Drama Contri Split</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-600">
              Equal, exact ₹, or % splits with minimum-transfer settlements &amp; WhatsApp reminders.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenShare}
          className="group flex items-start gap-4 rounded-[24px] border border-sand-200 bg-white p-5 text-left shadow-card transition duration-300 hover:-translate-y-1 hover:border-sky-200"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white shadow-sm transition group-hover:scale-105">
            <Share2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-ink-900">Share Anywhere via QR</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-600">
              Send your trip guide, AI link, or a live Contri snapshot to friends in one tap.
            </p>
          </div>
        </button>
      </section>

      {/* Filter Bar */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-tealbrand-500">
              <Plane className="h-3.5 w-3.5" /> Handpicked Escapes
            </div>
            <h2 className="gradient-text font-display text-3xl font-bold sm:text-4xl">
              Curated Destinations
            </h2>
            <p className="mt-1 text-sm text-ink-600">
              Honest daily budgets, insider hidden gems, local eats &amp; ready-to-save itineraries.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-sand-200 bg-white px-4 py-2.5 shadow-sm">
            <span className="whitespace-nowrap text-xs font-bold text-ink-600">
              Max / day:
            </span>
            <input
              type="range"
              min={2000}
              max={6000}
              step={200}
              value={maxDailyBudget}
              onChange={(e) => setMaxDailyBudget(Number(e.target.value))}
              className="w-28 accent-saffron-500"
            />
            <span className="tabular-nums min-w-[62px] text-right text-xs font-extrabold text-tealbrand-700">
              {formatMoney(maxDailyBudget, currency, usdRate)}
            </span>
          </div>
        </div>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                  active
                    ? 'btn-indigo'
                    : 'border border-sand-200 bg-white text-ink-600 hover:border-tealbrand-200 hover:text-tealbrand-700'
                }`}
              >
                {cat === 'Saved' && <BookmarkCheck className="h-3.5 w-3.5" />}
                {cat}
                {cat === 'Saved' && savedIds.length > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? 'bg-white/25 text-white' : 'bg-sand-100 text-ink-900'
                    }`}
                  >
                    {savedIds.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Cards Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-sand-300 bg-white p-12 text-center">
            <p className="font-bold text-ink-900">No destinations match your filters.</p>
            <p className="mt-1 text-sm text-ink-600">
              Try raising the daily budget slider or clearing your search.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setMaxDailyBudget(6000);
              }}
              className="btn-indigo mt-4 rounded-xl px-4 py-2 text-xs font-bold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((d) => {
              const saved = savedIds.includes(d.id);
              return (
                <article
                  key={d.id}
                  onClick={() => onSelectDestination(d)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-[26px] border border-sand-200 bg-white shadow-card transition duration-300 hover:-translate-y-1.5 hover:border-tealbrand-200 hover:shadow-elevated"
                >
                  <div className="relative h-56 overflow-hidden bg-sand-100">
                    <img
                      src={d.image}
                      alt={d.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-tealbrand-900/70 via-transparent to-transparent" />
                    <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5">
                      <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-ink-900 backdrop-blur">
                        {d.category}
                      </span>
                      {d.featured && (
                        <span className="rounded-full bg-gradient-to-r from-saffron-500 to-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                          Trending
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(d.id);
                      }}
                      className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-900 backdrop-blur transition hover:scale-110 hover:bg-white"
                      aria-label={saved ? 'Remove from saved' : 'Save destination'}
                    >
                      <Heart
                        className={`h-4 w-4 ${saved ? 'fill-saffron-500 text-saffron-500' : ''}`}
                      />
                    </button>
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <h3 className="font-display text-2xl font-bold leading-tight">{d.name}</h3>
                        <p className="flex items-center gap-1 text-xs text-white/90">
                          <MapPin className="h-3 w-3" /> {d.region}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-0.5 text-xs font-bold backdrop-blur">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {d.rating}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <p className="line-clamp-2 text-xs leading-relaxed text-ink-600">{d.tagline}</p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {d.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-lg bg-tealbrand-50 px-2 py-0.5 text-[10.5px] font-semibold text-tealbrand-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t border-sand-100 pt-3.5 text-xs">
                      <div>
                        <span className="tabular-nums text-sm font-extrabold text-tealbrand-700">
                          {formatMoney(d.avgCostPerDay, currency, usdRate)}
                        </span>
                        <span className="text-ink-400"> / day</span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-600">
                        <Calendar className="h-3 w-3 text-saffron-500" /> {d.bestMonths}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAskAi(`Plan a ${d.idealDays} day ${d.name} trip`);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-tealbrand-50 py-2 text-xs font-bold text-tealbrand-700 transition hover:bg-tealbrand-700 hover:text-white"
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Plan with AI
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDestination(d);
                        }}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-sand-200 px-3 py-2 text-xs font-bold text-ink-900 transition hover:bg-sand-50"
                      >
                        Guide <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
