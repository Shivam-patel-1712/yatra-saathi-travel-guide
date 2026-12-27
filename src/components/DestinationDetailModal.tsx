import React from 'react';
import {
  X,
  Star,
  Calendar,
  MapPin,
  Heart,
  Sparkles,
  Wallet,
  Utensils,
  ShieldAlert,
  Navigation,
  Gem,
  Share2,
  BookmarkPlus,
} from 'lucide-react';
import { CommunityTip, Destination } from '../types';
import { formatMoney } from '../utils/contri';
import { buildDestinationShareLink, copyText } from '../utils/share';

interface DestinationDetailModalProps {
  destination: Destination | null;
  isSaved: boolean;
  tips: CommunityTip[];
  currency: 'INR' | 'USD';
  usdRate: number;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onAskAi: (dest: Destination) => void;
  onAddToPlanner: (dest: Destination) => void;
  onCreateContri: (dest: Destination) => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

export const DestinationDetailModal: React.FC<DestinationDetailModalProps> = ({
  destination,
  isSaved,
  tips,
  currency,
  usdRate,
  onClose,
  onToggleSave,
  onAskAi,
  onAddToPlanner,
  onCreateContri,
  onNotify,
}) => {
  if (!destination) return null;

  const d = destination;
  const totalBreakdown =
    d.budgetBreakdown.stay +
    d.budgetBreakdown.food +
    d.budgetBreakdown.transport +
    d.budgetBreakdown.activities;

  const relatedTips = tips.filter(
    (t) => t.status === 'approved' && (t.destinationId === d.id || t.destinationName === d.name)
  );

  const handleShare = async () => {
    const ok = await copyText(buildDestinationShareLink(d.id));
    if (ok) onNotify(`Direct link for ${d.name} copied!`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tealbrand-900/60 p-3 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-fadeUp relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hero Image Header */}
        <div className="relative h-56 shrink-0 sm:h-72">
          <img src={d.image} alt={d.name} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

          <div className="absolute right-4 top-4 flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-900 backdrop-blur transition hover:bg-white"
              title="Copy destination share link"
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(d.id)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-900 backdrop-blur transition hover:bg-white"
              title={isSaved ? 'Remove bookmark' : 'Save destination'}
            >
              <Heart className={`h-4 w-4 ${isSaved ? 'fill-saffron-500 text-saffron-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-900 backdrop-blur transition hover:bg-white"
              aria-label="Close destination detail"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="absolute bottom-5 left-5 right-5 text-white">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-saffron-500 px-2.5 py-0.5 text-white">
                {d.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 backdrop-blur">
                <MapPin className="h-3 w-3" /> {d.region}, {d.country}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 backdrop-blur">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {d.rating} ({d.reviewsCount})
              </span>
            </div>
            <h2 className="font-display text-3xl font-bold sm:text-4xl">{d.name}</h2>
            <p className="mt-1 max-w-2xl text-sm text-white/90">{d.tagline}</p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 sm:p-6">
          {/* Quick stats + actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sand-50 p-4 ring-1 ring-sand-200">
            <div className="flex flex-wrap gap-5 text-sm">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                  Avg Daily Cost
                </div>
                <div className="tabular-nums font-bold text-ink-900">
                  {formatMoney(d.avgCostPerDay, currency, usdRate)} / day
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                  Ideal Duration
                </div>
                <div className="font-bold text-ink-900">{d.idealDays} Days</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                  Best Time
                </div>
                <div className="inline-flex items-center gap-1 font-bold text-ink-900">
                  <Calendar className="h-3.5 w-3.5 text-saffron-500" /> {d.bestMonths}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onAskAi(d)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-tealbrand-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-tealbrand-800"
              >
                <Sparkles className="h-3.5 w-3.5" /> Ask AI Guide
              </button>
              <button
                type="button"
                onClick={() => onAddToPlanner(d)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sand-300 bg-white px-3.5 py-2 text-xs font-semibold text-ink-900 transition hover:bg-sand-100"
              >
                <BookmarkPlus className="h-3.5 w-3.5" /> Save to Planner
              </button>
              <button
                type="button"
                onClick={() => onCreateContri(d)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-saffron-600"
              >
                <Wallet className="h-3.5 w-3.5" /> Start Contri
              </button>
            </div>
          </div>

          <p className="mt-5 text-[15px] leading-relaxed text-ink-600">{d.description}</p>

          {/* Daily Budget Bar */}
          <div className="mt-6 rounded-2xl border border-sand-200 p-4">
            <h3 className="text-sm font-bold text-ink-900">Estimated Daily Budget Breakdown</h3>
            <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-sand-100">
              <div
                style={{ width: `${(d.budgetBreakdown.stay / totalBreakdown) * 100}%` }}
                className="bg-tealbrand-700"
              />
              <div
                style={{ width: `${(d.budgetBreakdown.food / totalBreakdown) * 100}%` }}
                className="bg-saffron-500"
              />
              <div
                style={{ width: `${(d.budgetBreakdown.transport / totalBreakdown) * 100}%` }}
                className="bg-amber-500"
              />
              <div
                style={{ width: `${(d.budgetBreakdown.activities / totalBreakdown) * 100}%` }}
                className="bg-emerald-600"
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              {[
                { label: 'Stay', val: d.budgetBreakdown.stay, dot: 'bg-tealbrand-700' },
                { label: 'Food', val: d.budgetBreakdown.food, dot: 'bg-saffron-500' },
                { label: 'Transport', val: d.budgetBreakdown.transport, dot: 'bg-amber-500' },
                { label: 'Activities', val: d.budgetBreakdown.activities, dot: 'bg-emerald-600' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-xl bg-sand-50 px-3 py-2">
                  <span className="flex items-center gap-1.5 text-ink-600">
                    <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                    {item.label}
                  </span>
                  <span className="tabular-nums font-bold text-ink-900">
                    {formatMoney(item.val, currency, usdRate)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Highlights & Must-Try Food */}
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-sand-200 p-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-ink-900">
                <Sparkles className="h-4 w-4 text-tealbrand-700" /> Top Highlights
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ink-600">
                {d.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-tealbrand-700" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-sand-200 p-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-ink-900">
                <Utensils className="h-4 w-4 text-saffron-500" /> Must-Try Local Food
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ink-600">
                {d.foodMustTry.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron-500" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Hidden Gem / Getting There / Safety */}
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl bg-tealbrand-50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-tealbrand-800">
                <Gem className="h-3.5 w-3.5" /> Hidden Gem
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-600">{d.hiddenGem}</p>
            </div>
            <div className="rounded-2xl bg-sand-50 p-4 ring-1 ring-sand-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-ink-900">
                <Navigation className="h-3.5 w-3.5 text-tealbrand-700" /> Getting There
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-600">{d.gettingThere}</p>
            </div>
            <div className="rounded-2xl bg-saffron-50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-saffron-600">
                <ShieldAlert className="h-3.5 w-3.5" /> Local Safety Tip
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-600">{d.safetyTip}</p>
            </div>
          </div>

          {/* Sample Itinerary */}
          <div className="mt-6">
            <h3 className="text-sm font-bold text-ink-900">Sample {d.sampleItinerary.length}-Day Itinerary</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              {d.sampleItinerary.map((day) => (
                <div key={day.day} className="rounded-2xl border border-sand-200 bg-sand-50/60 p-4">
                  <span className="rounded-full bg-tealbrand-700 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Day {day.day}
                  </span>
                  <h4 className="mt-2 text-sm font-bold text-ink-900">{day.title}</h4>
                  <div className="mt-2 space-y-2 text-xs text-ink-600">
                    <p><strong className="text-ink-900">Morning:</strong> {day.morning}</p>
                    <p><strong className="text-ink-900">Afternoon:</strong> {day.afternoon}</p>
                    <p><strong className="text-ink-900">Evening:</strong> {day.evening}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {relatedTips.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-bold text-ink-900">Traveler Tips for {d.name}</h3>
              <div className="mt-2.5 space-y-2">
                {relatedTips.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-sand-200 bg-white p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-tealbrand-700">{t.category}</span>
                      <span className="text-ink-400">by {t.authorName}</span>
                    </div>
                    <h4 className="mt-1 text-sm font-bold text-ink-900">{t.title}</h4>
                    <p className="mt-0.5 text-xs text-ink-600">{t.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
