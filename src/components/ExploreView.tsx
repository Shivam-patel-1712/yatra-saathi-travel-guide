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
  TrendingUp,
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

  const spotlight = destinations[0];

  return (
    <div className="space-y-9">
      {advisoryBanner && advisoryBanner.trim() && (
        <div className="hover-glow-amber flex items-center gap-3 rounded-2xl border border-saffron-200 bg-saffron-50 px-4 py-3 text-sm text-ink-900">
          <span className="rounded-full bg-saffron-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-sand-50">
            Advisory
          </span>
          <span className="font-medium">{advisoryBanner}</span>
        </div>
      )}

      {/* Brand-New Split Asymmetric Dark Luxury Hero */}
      <section className="relative overflow-hidden rounded-[2.25rem] border border-sand-200 bg-[#0D141D] shadow-elevated">
        <img
          src="/images/hero-india.jpg"
          alt="Golden hour lake palace sunset"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090D12]/96 via-[#0B121B]/82 to-[#090D12]/65" />
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-tealbrand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-10 h-72 w-72 rounded-full bg-saffron-500/20 blur-3xl" />

        <div className="relative z-10 grid items-center gap-8 px-6 py-10 sm:px-10 sm:py-14 lg:grid-cols-[1.25fr_0.75fr] lg:px-14">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-tealbrand-500/40 bg-tealbrand-50/90 px-3.5 py-1.5 text-xs font-bold text-tealbrand-500">
              <Compass className="h-3.5 w-3.5" />
              Next-Gen AI Travel Guide · Real-Time Contri
            </div>

            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] text-ink-900 sm:text-5xl lg:text-[58px]">
              Discover India with{' '}
              <span className="gradient-text">smarter journeys.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-600 sm:text-base">
              Chat with <strong>Saathi AI</strong> for rich custom itineraries, hidden sunrise spots,
              and local food trails — then split every villa, cab, and dinner seamlessly with{' '}
              <strong className="text-saffron-400">Contri</strong>.
            </p>

            <form
              onSubmit={handleHeroAsk}
              className="mt-7 flex max-w-2xl flex-col gap-2 rounded-2xl border border-sand-200 bg-[#121B26]/95 p-2 shadow-elevated backdrop-blur transition focus-within:border-tealbrand-500/70 sm:flex-row"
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
                className="btn-sunset inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-6 py-3 text-sm"
              >
                <Sparkles className="h-4 w-4" />
                Plan with AI
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-ink-400">Trending asks:</span>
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
                  className="rounded-full border border-sand-200 bg-sand-100/80 px-3.5 py-1.5 font-semibold text-ink-900 backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-tealbrand-500/60 hover:bg-tealbrand-50 hover:text-tealbrand-500"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Floating Interactive Spotlight Card */}
          {spotlight && (
            <div
              onClick={() => onSelectDestination(spotlight)}
              className="hover-lift group hidden cursor-pointer overflow-hidden rounded-[28px] border border-sand-200 bg-[#111822]/90 shadow-elevated backdrop-blur-xl lg:block"
            >
              <div className="relative h-56 overflow-hidden">
                <img
                  src={spotlight.image}
                  alt={spotlight.name}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111822] via-transparent to-transparent" />
                <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-saffron-500 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-sand-50 shadow-glow">
                  <TrendingUp className="h-3 w-3" /> Top Escape
                </span>
              </div>
              <div className="space-y-3 p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-ink-900">{spotlight.name}</h3>
                    <p className="flex items-center gap-1 text-xs text-ink-600">
                      <MapPin className="h-3 w-3 text-saffron-400" /> {spotlight.region} · {spotlight.bestMonths}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sand-100 px-2.5 py-1 text-xs font-bold text-amber-400 ring-1 ring-sand-200">
                    <Star className="h-3 w-3 fill-amber-400" /> {spotlight.rating}
                  </span>
                </div>
                <p className="line-clamp-2 text-xs leading-relaxed text-ink-600">
                  {spotlight.tagline}
                </p>
                <div className="flex items-center justify-between border-t border-sand-200 pt-3">
                  <span className="tabular-nums text-sm font-extrabold text-tealbrand-500">
                    {formatMoney(spotlight.avgCostPerDay, currency, usdRate)}
                    <span className="text-xs font-medium text-ink-400"> / day</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-900 transition group-hover:translate-x-1 group-hover:text-saffron-400">
                    Explore guide <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* High-Contrast Bento Feature Strip */}
      <section className="grid gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onAskAi('Plan a personalized trip for me')}
          className="hover-lift group flex items-start gap-4 rounded-[24px] border border-sand-200 bg-[#111822] p-5 text-left shadow-card"
        >
          <div className="btn-indigo flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition group-hover:rotate-6">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-ink-900 group-hover:text-tealbrand-500 transition">
              Conversational AI Guide
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-600">
              Voice mic, read-aloud, memory follow-ups &amp; one-tap Quick Trip Builder.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenContri}
          className="hover-glow-amber group flex items-start gap-4 rounded-[24px] border border-sand-200 bg-[#111822] p-5 text-left shadow-card"
        >
          <div className="btn-sunset flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition group-hover:rotate-6">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-ink-900 group-hover:text-saffron-400 transition">
              Smart Contri Split
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-600">
              Equal, exact ₹, or % splits with minimum-transfer settlements &amp; WhatsApp reminders.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenShare}
          className="hover-lift group flex items-start gap-4 rounded-[24px] border border-sand-200 bg-[#111822] p-5 text-left shadow-card"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-tealbrand-500 text-sand-50 shadow-sm transition group-hover:rotate-6">
            <Share2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-ink-900 group-hover:text-sky-400 transition">
              Instant QR &amp; Cross-Device
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-600">
              Share trip plans or open live Contri snapshots seamlessly on phone &amp; desktop.
            </p>
          </div>
        </button>
      </section>

      {/* Filter & Curated Grid */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-tealbrand-500">
              <Plane className="h-3.5 w-3.5" /> Curated Collection
            </div>
            <h2 className="gradient-text font-display text-3xl font-bold sm:text-4xl">
              Explore Destinations
            </h2>
            <p className="mt-1 text-sm text-ink-600">
              Handpicked escapes with real daily budgets, hidden gems &amp; ready-to-save plans.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-sand-200 bg-[#111822] px-4 py-2.5 shadow-card">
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
            <span className="tabular-nums min-w-[62px] text-right text-xs font-extrabold text-saffron-400">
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
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all duration-200 ${
                  active
                    ? 'btn-indigo'
                    : 'border border-sand-200 bg-[#111822] text-ink-600 hover:-translate-y-0.5 hover:border-tealbrand-500/50 hover:text-ink-900'
                }`}
              >
                {cat === 'Saved' && <BookmarkCheck className="h-3.5 w-3.5" />}
                {cat}
                {cat === 'Saved' && savedIds.length > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? 'bg-black/25 text-sand-50' : 'bg-sand-100 text-tealbrand-500'
                    }`}
                  >
                    {savedIds.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-sand-300 bg-[#111822] p-12 text-center">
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
              className="btn-indigo mt-4 rounded-xl px-4 py-2 text-xs"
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
                  className="hover-lift group flex cursor-pointer flex-col overflow-hidden rounded-[26px] border border-sand-200 bg-[#111822] shadow-card"
                >
                  <div className="relative h-56 overflow-hidden bg-sand-100">
                    <img
                      src={d.image}
                      alt={d.name}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111822] via-black/15 to-transparent" />
                    <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5">
                      <span className="rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                        {d.category}
                      </span>
                      {d.featured && (
                        <span className="rounded-full bg-gradient-to-r from-saffron-500 to-amber-400 px-2.5 py-1 text-[11px] font-extrabold text-sand-50 shadow-glow">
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
                      className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition hover:scale-110 hover:bg-black/80"
                      aria-label={saved ? 'Remove from saved' : 'Save destination'}
                    >
                      <Heart
                        className={`h-4 w-4 transition ${
                          saved ? 'fill-saffron-500 text-saffron-500 scale-110' : ''
                        }`}
                      />
                    </button>
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <h3 className="font-display text-2xl font-bold leading-tight">{d.name}</h3>
                        <p className="flex items-center gap-1 text-xs text-ink-600">
                          <MapPin className="h-3 w-3 text-saffron-400" /> {d.region}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-xs font-bold text-amber-400 backdrop-blur">
                        <Star className="h-3 w-3 fill-amber-400" />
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
                          className="rounded-lg border border-tealbrand-500/25 bg-tealbrand-50 px-2 py-0.5 text-[10.5px] font-semibold text-tealbrand-500"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t border-sand-200 pt-3.5 text-xs">
                      <div>
                        <span className="tabular-nums text-sm font-extrabold text-saffron-400">
                          {formatMoney(d.avgCostPerDay, currency, usdRate)}
                        </span>
                        <span className="text-ink-400"> / day</span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-600">
                        <Calendar className="h-3 w-3 text-tealbrand-500" /> {d.bestMonths}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAskAi(`Plan a ${d.idealDays} day ${d.name} trip`);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-tealbrand-500/35 bg-tealbrand-50 py-2 text-xs font-bold text-tealbrand-500 transition-all duration-200 hover:bg-tealbrand-500 hover:text-sand-50 hover:shadow-emeraldGlow"
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Plan with AI
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDestination(d);
                        }}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-sand-200 bg-sand-100 px-3.5 py-2 text-xs font-bold text-ink-900 transition-all duration-200 hover:border-saffron-500/60 hover:bg-saffron-50 hover:text-saffron-400"
                      >
                        Guide <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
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
