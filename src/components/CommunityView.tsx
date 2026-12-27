import React, { useMemo, useState } from 'react';
import {
  ThumbsUp,
  Plus,
  Sparkles,
  CheckCircle2,
  MapPin,
  Clock,
  Send,
} from 'lucide-react';
import { CommunityTip, Destination } from '../types';

interface CommunityViewProps {
  tips: CommunityTip[];
  destinations: Destination[];
  upvotedIds: string[];
  autoApprove: boolean;
  onAddTip: (tip: CommunityTip) => void;
  onToggleUpvote: (id: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

const TIP_CATS: ('All' | CommunityTip['category'])[] = [
  'All',
  'Hidden Gem',
  'Budget Hack',
  'Food Spot',
  'Safety Tip',
  'Route Tip',
];

export const CommunityView: React.FC<CommunityViewProps> = ({
  tips,
  destinations,
  upvotedIds,
  autoApprove,
  onAddTip,
  onToggleUpvote,
  onNotify,
}) => {
  const [cat, setCat] = useState<'All' | CommunityTip['category']>('All');
  const [showForm, setShowForm] = useState(false);

  const [authorName, setAuthorName] = useState('');
  const [destinationName, setDestinationName] = useState(destinations[0]?.name || 'Goa');
  const [category, setCategory] = useState<CommunityTip['category']>('Hidden Gem');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const approvedTips = useMemo(() => {
    return tips
      .filter((t) => t.status === 'approved')
      .filter((t) => cat === 'All' || t.category === cat)
      .sort((a, b) => Number(b.featured) - Number(a.featured) || b.upvotes - a.upvotes);
  }, [tips, cat]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const matched = destinations.find(
      (d) => d.name.toLowerCase() === destinationName.toLowerCase()
    );
    const tip: CommunityTip = {
      id: `tip-${Date.now()}`,
      authorName: authorName.trim() || 'Fellow Traveler',
      destinationId: matched?.id,
      destinationName,
      category,
      title: title.trim(),
      content: content.trim(),
      upvotes: 1,
      status: autoApprove ? 'approved' : 'pending',
      featured: false,
      createdAt: new Date().toISOString(),
    };
    onAddTip(tip);
    setTitle('');
    setContent('');
    setAuthorName('');
    setShowForm(false);
    onNotify(
      autoApprove
        ? 'Your travel tip is now live!'
        : 'Thanks! Submitted for quick review in Admin Moderation Queue.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900">Community Contri Tips</h1>
          <p className="mt-1 text-sm text-ink-600">
            Real hidden gems, budget hacks, and food spots contributed by fellow Yatra Saathi travelers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-saffron-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-saffron-600"
        >
          <Plus className="h-4 w-4" /> Contribute a Tip
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="animate-fadeUp space-y-3 rounded-3xl border border-saffron-200 bg-white p-5 shadow-card"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink-900">Share Your Local Discovery</h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-600">
              <Clock className="h-3 w-3 text-saffron-500" />
              {autoApprove ? 'Publishes immediately' : 'Reviewed by Admin before publishing'}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              placeholder="Your name"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm outline-none focus:border-tealbrand-600"
            />
            <select
              value={destinationName}
              onChange={(e) => setDestinationName(e.target.value)}
              className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm outline-none focus:border-tealbrand-600"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
              <option value="Anywhere in India">Anywhere in India</option>
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CommunityTip['category'])}
              className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm outline-none focus:border-tealbrand-600"
            >
              {TIP_CATS.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <input
            required
            placeholder="Catchy headline (e.g. Best sunrise chai overlooking Lake Pichola)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm outline-none focus:border-tealbrand-600"
          />
          <textarea
            required
            rows={3}
            placeholder="Share practical details, timing, exact lane/spot, and cost savings..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm outline-none focus:border-tealbrand-600"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-sand-200 px-4 py-2 text-xs font-semibold text-ink-600 hover:bg-sand-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-tealbrand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-tealbrand-800"
            >
              <Send className="h-3.5 w-3.5" /> Submit Tip
            </button>
          </div>
        </form>
      )}

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {TIP_CATS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
              cat === c
                ? 'bg-tealbrand-700 text-white'
                : 'border border-sand-200 bg-white text-ink-600 hover:border-sand-300'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {approvedTips.map((t) => {
          const upvoted = upvotedIds.includes(t.id);
          return (
            <article
              key={t.id}
              className="flex flex-col rounded-3xl border border-sand-200 bg-white p-5 shadow-card transition hover:border-sand-300"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-tealbrand-50 px-2.5 py-0.5 text-[11px] font-bold text-tealbrand-800">
                    {t.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-600">
                    <MapPin className="h-3 w-3 text-saffron-500" />
                    {t.destinationName}
                  </span>
                </div>
                {t.featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                    <Sparkles className="h-3 w-3" /> Editor&apos;s Pick
                  </span>
                )}
              </div>

              <h3 className="mt-3 text-base font-bold text-ink-900">{t.title}</h3>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-600">{t.content}</p>

              <div className="mt-4 flex items-center justify-between border-t border-sand-100 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-600">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  {t.authorName}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleUpvote(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    upvoted
                      ? 'bg-saffron-500 text-white'
                      : 'bg-sand-100 text-ink-900 hover:bg-saffron-50 hover:text-saffron-600'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {t.upvotes}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
