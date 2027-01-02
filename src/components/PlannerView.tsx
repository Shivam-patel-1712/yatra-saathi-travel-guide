import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Share2,
  Calendar,
  Users,
  Wallet,
  Sparkles,
  Check,
  MapPin,
} from 'lucide-react';
import { ItineraryItem, TripPlan } from '../types';
import { formatMoney } from '../utils/contri';
import { buildTripShareLink, copyText } from '../utils/share';

interface PlannerViewProps {
  trips: TripPlan[];
  currency: 'INR' | 'USD';
  usdRate: number;
  onUpsertTrip: (trip: TripPlan) => void;
  onDeleteTrip: (id: string) => void;
  onOpenContriForTrip: (trip: TripPlan) => void;
  onAskAiForTrip: (trip: TripPlan) => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

const SLOTS: ItineraryItem['slot'][] = ['Morning', 'Afternoon', 'Evening', 'Stay'];

export const PlannerView: React.FC<PlannerViewProps> = ({
  trips,
  currency,
  usdRate,
  onUpsertTrip,
  onDeleteTrip,
  onOpenContriForTrip,
  onAskAiForTrip,
  onNotify,
}) => {
  const [activeTripId, setActiveTripId] = useState(trips[0]?.id || '');
  const [showNewTrip, setShowNewTrip] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newDest, setNewDest] = useState('');
  const [newDays, setNewDays] = useState(3);
  const [newTravelers, setNewTravelers] = useState(4);
  const [newBudget, setNewBudget] = useState(25000);

  // Add item form
  const [itemDay, setItemDay] = useState(1);
  const [itemSlot, setItemSlot] = useState<ItineraryItem['slot']>('Morning');
  const [itemTitle, setItemTitle] = useState('');
  const [itemNotes, setItemNotes] = useState('');
  const [itemCost, setItemCost] = useState('');

  const activeTrip = trips.find((t) => t.id === activeTripId) || trips[0];

  const handleCreateTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDest.trim()) return;
    const trip: TripPlan = {
      id: `trip-${Date.now()}`,
      title: newTitle.trim(),
      destinationName: newDest.trim(),
      days: Math.max(1, newDays),
      travelers: Math.max(1, newTravelers),
      startDate: new Date().toISOString().slice(0, 10),
      budgetTarget: Math.max(1000, newBudget),
      items: [],
      createdAt: new Date().toISOString(),
    };
    onUpsertTrip(trip);
    setActiveTripId(trip.id);
    setShowNewTrip(false);
    setNewTitle('');
    setNewDest('');
    onNotify(`Created trip "${trip.title}"!`);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || !itemTitle.trim()) return;
    const item: ItineraryItem = {
      id: `it-${Date.now()}`,
      day: itemDay,
      slot: itemSlot,
      title: itemTitle.trim(),
      notes: itemNotes.trim(),
      estimatedCost: Math.max(0, Number(itemCost) || 0),
    };
    onUpsertTrip({ ...activeTrip, items: [...activeTrip.items, item] });
    setItemTitle('');
    setItemNotes('');
    setItemCost('');
    onNotify('Activity added to itinerary!');
  };

  const handleDeleteItem = (itemId: string) => {
    if (!activeTrip) return;
    onUpsertTrip({ ...activeTrip, items: activeTrip.items.filter((i) => i.id !== itemId) });
  };

  const handleShareTrip = async (trip: TripPlan) => {
    const ok = await copyText(buildTripShareLink(trip));
    if (ok) {
      setCopiedId(trip.id);
      onNotify(`Shareable link for "${trip.title}" copied!`);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const plannedTotal = activeTrip
    ? activeTrip.items.reduce((sum, i) => sum + i.estimatedCost, 0)
    : 0;
  const pctUsed =
    activeTrip && activeTrip.budgetTarget > 0
      ? Math.min(100, Math.round((plannedTotal / activeTrip.budgetTarget) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900">Trip Planner</h1>
          <p className="mt-1 text-sm text-ink-600">
            Organize day-by-day plans, track planned budgets, and jump straight into Contri splitting.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewTrip((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-tealbrand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-tealbrand-800"
        >
          <Plus className="h-4 w-4" /> New Trip Plan
        </button>
      </div>

      {showNewTrip && (
        <form
          onSubmit={handleCreateTrip}
          className="animate-fadeUp grid gap-3 rounded-3xl border border-tealbrand-200 bg-white p-5 shadow-card sm:grid-cols-2 lg:grid-cols-6"
        >
          <input
            required
            placeholder="Trip title (e.g. Manali Winter Break)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm outline-none focus:border-tealbrand-600 lg:col-span-2"
          />
          <input
            required
            placeholder="Destination"
            value={newDest}
            onChange={(e) => setNewDest(e.target.value)}
            className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm outline-none focus:border-tealbrand-600"
          />
          <input
            type="number"
            min={1}
            max={21}
            value={newDays}
            onChange={(e) => setNewDays(Number(e.target.value))}
            placeholder="Days"
            className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm outline-none focus:border-tealbrand-600"
          />
          <input
            type="number"
            min={1000}
            step={500}
            value={newBudget}
            onChange={(e) => setNewBudget(Number(e.target.value))}
            placeholder="Budget ₹"
            className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm outline-none focus:border-tealbrand-600"
          />
          <button
            type="submit"
            className="rounded-xl bg-saffron-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-saffron-600"
          >
            Create
          </button>
        </form>
      )}

      {trips.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-sand-300 bg-white p-12 text-center">
          <p className="font-semibold text-ink-900">No trips planned yet</p>
          <p className="mt-1 text-sm text-ink-600">
            Create a trip above or ask <strong>Saathi AI</strong> to generate a day-by-day plan for you!
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
          {/* Trip selector */}
          <div className="space-y-2.5">
            {trips.map((t) => {
              const active = t.id === activeTrip?.id;
              return (
                <div
                  key={t.id}
                  onClick={() => setActiveTripId(t.id)}
                  className={`cursor-pointer rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 ${
                    active
                      ? 'border-tealbrand-700 bg-tealbrand-700 text-white shadow-card'
                      : 'border-sand-200 bg-white text-ink-900 hover:border-sand-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold leading-snug">{t.title}</h3>
                    {trips.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteTrip(t.id);
                        }}
                        className={`rounded p-1 transition ${
                          active ? 'text-white/70 hover:text-white' : 'text-ink-400 hover:text-red-600'
                        }`}
                        title="Delete trip"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div
                    className={`mt-2 flex flex-wrap items-center gap-3 text-[11px] font-medium ${
                      active ? 'text-white/85' : 'text-ink-600'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {t.destinationName}
                    </span>
                    <span>{t.days}d · {t.travelers} pax</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active trip detail */}
          {activeTrip && (
            <div className="space-y-5">
              <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-ink-900">
                      {activeTrip.title}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs font-semibold text-ink-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-saffron-500" />
                        {activeTrip.destinationName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-tealbrand-700" />
                        {activeTrip.days} Days
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-tealbrand-700" />
                        {activeTrip.travelers} Travelers
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onAskAiForTrip(activeTrip)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-tealbrand-50 px-3 py-2 text-xs font-semibold text-tealbrand-800 transition hover:bg-tealbrand-700 hover:text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Ask AI
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenContriForTrip(activeTrip)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-saffron-600"
                    >
                      <Wallet className="h-3.5 w-3.5" /> Open Contri
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShareTrip(activeTrip)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-2 text-xs font-semibold text-ink-900 transition hover:bg-sand-50"
                    >
                      {copiedId === activeTrip.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Share2 className="h-3.5 w-3.5" />
                      )}
                      {copiedId === activeTrip.id ? 'Copied!' : 'Share Plan'}
                    </button>
                  </div>
                </div>

                {/* Budget progress */}
                <div className="mt-5 rounded-2xl bg-sand-50 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-ink-600">Planned Costs vs Target Budget</span>
                    <span className="tabular-nums text-ink-900">
                      {formatMoney(plannedTotal, currency, usdRate)} /{' '}
                      {formatMoney(activeTrip.budgetTarget, currency, usdRate)} ({pctUsed}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-sand-200">
                    <div
                      style={{ width: `${pctUsed}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${
                        plannedTotal > activeTrip.budgetTarget ? 'bg-red-500' : 'bg-tealbrand-700'
                      }`}
                    />
                  </div>
                </div>

                {/* Add activity form */}
                <form
                  onSubmit={handleAddItem}
                  className="mt-5 grid gap-2.5 rounded-2xl border border-sand-200 bg-sand-50/60 p-3.5 sm:grid-cols-[75px_125px_1fr_110px_auto]"
                >
                  <select
                    value={itemDay}
                    onChange={(e) => setItemDay(Number(e.target.value))}
                    className="rounded-xl border border-sand-200 bg-white px-2.5 py-2 text-xs font-semibold outline-none"
                  >
                    {Array.from({ length: activeTrip.days }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        Day {d}
                      </option>
                    ))}
                  </select>
                  <select
                    value={itemSlot}
                    onChange={(e) => setItemSlot(e.target.value as ItineraryItem['slot'])}
                    className="rounded-xl border border-sand-200 bg-white px-2.5 py-2 text-xs font-semibold outline-none"
                  >
                    {SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Activity (e.g. Sunset boat ride)"
                    value={itemTitle}
                    onChange={(e) => setItemTitle(e.target.value)}
                    className="rounded-xl border border-sand-200 bg-white px-3 py-2 text-xs outline-none focus:border-tealbrand-600"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Est. ₹"
                    value={itemCost}
                    onChange={(e) => setItemCost(e.target.value)}
                    className="rounded-xl border border-sand-200 bg-white px-3 py-2 text-xs outline-none focus:border-tealbrand-600"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-tealbrand-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-tealbrand-800"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </form>

                {/* Day by Day List */}
                <div className="mt-5 space-y-4">
                  {Array.from({ length: activeTrip.days }, (_, i) => i + 1).map((day) => {
                    const dayItems = activeTrip.items.filter((it) => it.day === day);
                    return (
                      <div key={day} className="rounded-2xl border border-sand-200 p-4">
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="rounded-full bg-tealbrand-700 px-3 py-0.5 text-xs font-bold text-white">
                            Day {day}
                          </span>
                          <span className="tabular-nums text-xs font-semibold text-ink-600">
                            {formatMoney(
                              dayItems.reduce((s, x) => s + x.estimatedCost, 0),
                              currency,
                              usdRate
                            )}
                          </span>
                        </div>
                        {dayItems.length === 0 ? (
                          <p className="text-xs italic text-ink-400">
                            No activities scheduled for Day {day} yet.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {dayItems.map((it) => (
                              <div
                                key={it.id}
                                className="flex items-start justify-between gap-3 rounded-xl bg-sand-50 px-3.5 py-2.5"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-saffron-600 ring-1 ring-sand-200">
                                      {it.slot}
                                    </span>
                                    <span className="text-sm font-semibold text-ink-900">
                                      {it.title}
                                    </span>
                                  </div>
                                  {it.notes && (
                                    <p className="mt-1 text-xs text-ink-600">{it.notes}</p>
                                  )}
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                  {it.estimatedCost > 0 && (
                                    <span className="tabular-nums text-xs font-bold text-tealbrand-800">
                                      {formatMoney(it.estimatedCost, currency, usdRate)}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteItem(it.id)}
                                    className="rounded p-1 text-ink-400 transition hover:text-red-600"
                                    title="Remove item"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
