import React, { useMemo, useState } from 'react';
import {
  Plus,
  Users,
  Wallet,
  ArrowRight,
  CheckCircle2,
  Trash2,
  Share2,
  Download,
  UserPlus,
  ExternalLink,
  Receipt,
  Check,
  PieChart as PieChartIcon,
  History,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import {
  ContriExpense,
  ContriGroup,
  ExpenseCategory,
  ExpenseSplit,
  SplitType,
} from '../types';
import { MEMBER_COLORS } from '../data/seed';
import {
  CATEGORY_COLORS,
  buildWhatsAppContriText,
  calculateGroupBalances,
  exportContriCsv,
  formatMoney,
} from '../utils/contri';
import { buildContriShareLink, copyText } from '../utils/share';

interface ContriViewProps {
  groups: ContriGroup[];
  activeGroupId: string;
  currency: 'INR' | 'USD';
  usdRate: number;
  sharedPreviewGroup: ContriGroup | null;
  onSelectGroup: (id: string) => void;
  onUpsertGroup: (g: ContriGroup) => void;
  onDeleteGroup: (id: string) => void;
  onDismissSharedPreview: () => void;
  onImportSharedPreview: (g: ContriGroup) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Stay',
  'Transport',
  'Food & Drinks',
  'Activities',
  'Shopping',
  'Misc',
];

const GROUP_EMOJIS = ['🏖️', '🏰', '🏔️', '🌴', '🚗', '✈️', 'Camp', '🎉'];

export const ContriView: React.FC<ContriViewProps> = ({
  groups,
  activeGroupId,
  currency,
  usdRate,
  sharedPreviewGroup,
  onSelectGroup,
  onUpsertGroup,
  onDeleteGroup,
  onDismissSharedPreview,
  onImportSharedPreview,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'expenses' | 'settle' | 'analytics'>('expenses');
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // New group state
  const [gName, setGName] = useState('');
  const [gDest, setGDest] = useState('');
  const [gEmoji, setGEmoji] = useState('🏖️');
  const [gBudget, setGBudget] = useState(25000);
  const [gMembersText, setGMembersText] = useState('You, Aarav, Ananya, Rohan');

  // New member state
  const [mName, setMName] = useState('');
  const [mUpi, setMUpi] = useState('');

  // New expense state
  const [eTitle, setETitle] = useState('');
  const [eAmount, setEAmount] = useState('');
  const [ePaidBy, setEPaidBy] = useState('');
  const [eCategory, setECategory] = useState<ExpenseCategory>('Food & Drinks');
  const [eDate, setEDate] = useState(new Date().toISOString().slice(0, 10));
  const [eNotes, setENotes] = useState('');
  const [eSplitType, setESplitType] = useState<SplitType>('equal');
  const [eSelectedMembers, setESelectedMembers] = useState<string[]>([]);
  const [eExactMap, setEExactMap] = useState<Record<string, string>>({});
  const [ePctMap, setEPctMap] = useState<Record<string, string>>({});

  const activeGroup = groups.find((g) => g.id === activeGroupId) || groups[0];

  const stats = useMemo(
    () => (activeGroup ? calculateGroupBalances(activeGroup) : null),
    [activeGroup]
  );

  const openExpenseModal = () => {
    if (!activeGroup) return;
    setEPaidBy(activeGroup.members[0]?.id || '');
    setESelectedMembers(activeGroup.members.map((m) => m.id));
    setEExactMap({});
    setEPctMap({});
    setESplitType('equal');
    setShowAddExpense(true);
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim()) return;
    const names = gMembersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const members = (names.length > 0 ? names : ['You']).map((name, i) => ({
      id: `m-${Date.now()}-${i}`,
      name,
      color: MEMBER_COLORS[i % MEMBER_COLORS.length],
    }));
    const newGroup: ContriGroup = {
      id: `contri-${Date.now()}`,
      name: gName.trim(),
      destinationName: gDest.trim() || 'India',
      emoji: gEmoji === 'Camp' ? '🏕️' : gEmoji,
      budgetPool: Math.max(1000, Number(gBudget) || 20000),
      createdAt: new Date().toISOString(),
      members,
      expenses: [],
      settlements: [],
    };
    onUpsertGroup(newGroup);
    onSelectGroup(newGroup.id);
    setShowNewGroup(false);
    setGName('');
    setGDest('');
    onNotify(`Contri group "${newGroup.name}" created!`);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !mName.trim()) return;
    const member = {
      id: `m-${Date.now()}`,
      name: mName.trim(),
      color: MEMBER_COLORS[activeGroup.members.length % MEMBER_COLORS.length],
      upiId: mUpi.trim() || undefined,
    };
    onUpsertGroup({ ...activeGroup, members: [...activeGroup.members, member] });
    setMName('');
    setMUpi('');
    setShowAddMember(false);
    onNotify(`${member.name} joined ${activeGroup.name}!`);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const amount = Number(eAmount);
    if (!eTitle.trim() || !amount || amount <= 0) {
      onNotify('Enter a valid expense title and amount.', 'error');
      return;
    }

    let splits: ExpenseSplit[] = [];
    if (eSplitType === 'equal') {
      const participants = eSelectedMembers.filter((id) =>
        activeGroup.members.some((m) => m.id === id)
      );
      if (participants.length === 0) {
        onNotify('Select at least one member for the split.', 'error');
        return;
      }
      const each = Math.round((amount / participants.length) * 100) / 100;
      splits = participants.map((memberId, idx) => ({
        memberId,
        amount:
          idx === participants.length - 1
            ? Math.round((amount - each * (participants.length - 1)) * 100) / 100
            : each,
      }));
    } else if (eSplitType === 'exact') {
      splits = activeGroup.members
        .map((m) => ({ memberId: m.id, amount: Number(eExactMap[m.id] || 0) }))
        .filter((s) => s.amount > 0);
      const sum = splits.reduce((a, b) => a + b.amount, 0);
      if (Math.abs(sum - amount) > 1) {
        onNotify(`Exact split sum (${sum}) must match total (${amount}).`, 'error');
        return;
      }
    } else {
      const rawPcts = activeGroup.members
        .map((m) => ({ memberId: m.id, pct: Number(ePctMap[m.id] || 0) }))
        .filter((s) => s.pct > 0);
      const sumPct = rawPcts.reduce((a, b) => a + b.pct, 0);
      if (Math.abs(sumPct - 100) > 0.5) {
        onNotify(`Percentages must add up to 100% (currently ${sumPct}%).`, 'error');
        return;
      }
      splits = rawPcts.map((s) => ({
        memberId: s.memberId,
        percentage: s.pct,
        amount: Math.round(((amount * s.pct) / 100) * 100) / 100,
      }));
    }

    const exp: ContriExpense = {
      id: `exp-${Date.now()}`,
      title: eTitle.trim(),
      amount: Math.round(amount * 100) / 100,
      paidBy: ePaidBy || activeGroup.members[0].id,
      category: eCategory,
      date: eDate,
      splitType: eSplitType,
      splits,
      notes: eNotes.trim() || undefined,
    };

    onUpsertGroup({ ...activeGroup, expenses: [exp, ...activeGroup.expenses] });
    setETitle('');
    setEAmount('');
    setENotes('');
    setShowAddExpense(false);
    onNotify(`Added "${exp.title}" — balances updated!`);
  };

  const handleDeleteExpense = (expId: string) => {
    if (!activeGroup) return;
    onUpsertGroup({
      ...activeGroup,
      expenses: activeGroup.expenses.filter((x) => x.id !== expId),
    });
    onNotify('Expense removed.', 'info');
  };

  const handleMarkSettled = (fromMemberId: string, toMemberId: string, amount: number) => {
    if (!activeGroup) return;
    const record = {
      id: `set-${Date.now()}`,
      fromMemberId,
      toMemberId,
      amount,
      date: new Date().toISOString().slice(0, 10),
      note: 'Marked settled via Contri',
    };
    onUpsertGroup({ ...activeGroup, settlements: [record, ...activeGroup.settlements] });
    const fromName = activeGroup.members.find((m) => m.id === fromMemberId)?.name || '';
    const toName = activeGroup.members.find((m) => m.id === toMemberId)?.name || '';
    onNotify(`Recorded settlement: ${fromName} paid ${toName}!`);
  };

  const handleShareLink = async () => {
    if (!activeGroup) return;
    const url = buildContriShareLink(activeGroup);
    const ok = await copyText(url);
    if (ok) {
      setCopiedLink(true);
      onNotify(`Live Contri link for "${activeGroup.name}" copied!`);
      setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const handleWhatsAppReminder = () => {
    if (!activeGroup) return;
    const url = buildContriShareLink(activeGroup);
    const msg = buildWhatsAppContriText(activeGroup, url, currency, usdRate);
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };

  const memberById = (id: string) => activeGroup?.members.find((m) => m.id === id);

  const exactSum = activeGroup
    ? activeGroup.members.reduce((s, m) => s + (Number(eExactMap[m.id]) || 0), 0)
    : 0;
  const pctSum = activeGroup
    ? activeGroup.members.reduce((s, m) => s + (Number(ePctMap[m.id]) || 0), 0)
    : 0;

  return (
    <div className="space-y-6">
      {/* Shared Contri Link Import Banner */}
      {sharedPreviewGroup && (
        <div className="animate-fadeUp flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-saffron-300 bg-saffron-50 p-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-saffron-600">
              Shared Contri Link Detected
            </div>
            <p className="text-sm font-semibold text-ink-900">
              {sharedPreviewGroup.emoji} <strong>{sharedPreviewGroup.name}</strong> (
              {sharedPreviewGroup.members.length} travelers · {sharedPreviewGroup.expenses.length}{' '}
              expenses)
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onImportSharedPreview(sharedPreviewGroup)}
              className="rounded-xl bg-saffron-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-saffron-600"
            >
              Save to My Groups
            </button>
            <button
              type="button"
              onClick={onDismissSharedPreview}
              className="rounded-xl border border-sand-300 bg-white px-3 py-2 text-xs font-semibold text-ink-600"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-saffron-50 px-3 py-1 text-[11px] font-bold text-saffron-600">
            <Wallet className="h-3.5 w-3.5" /> Group Expense &amp; Settlement Engine
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink-900">Contri Split System</h1>
          <p className="mt-1 text-sm text-ink-600">
            Track shared villas, cabs, and dinners — automatically simplify who owes whom in the
            fewest transfers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowNewGroup((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sand-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-ink-900 transition hover:bg-sand-50"
          >
            <Plus className="h-4 w-4" /> New Group
          </button>
          {activeGroup && (
            <button
              type="button"
              onClick={openExpenseModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-saffron-600"
            >
              <Receipt className="h-4 w-4" /> Add Expense
            </button>
          )}
        </div>
      </div>

      {/* Create Group Form */}
      {showNewGroup && (
        <form
          onSubmit={handleCreateGroup}
          className="animate-fadeUp space-y-3 rounded-3xl border border-tealbrand-200 bg-white p-5 shadow-card"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink-900">Create New Contri Group</h3>
            <button type="button" onClick={() => setShowNewGroup(false)} className="text-ink-400">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              required
              placeholder="Group name (e.g. Manali Squad)"
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-sm outline-none focus:border-tealbrand-600 sm:col-span-2"
            />
            <input
              placeholder="Destination"
              value={gDest}
              onChange={(e) => setGDest(e.target.value)}
              className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-sm outline-none focus:border-tealbrand-600"
            />
            <input
              type="number"
              min={1000}
              step={1000}
              value={gBudget}
              onChange={(e) => setGBudget(Number(e.target.value))}
              placeholder="Target pool ₹"
              className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-sm outline-none focus:border-tealbrand-600"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <input
              placeholder="Members (comma separated)"
              value={gMembersText}
              onChange={(e) => setGMembersText(e.target.value)}
              className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-sm outline-none focus:border-tealbrand-600"
            />
            <div className="flex items-center gap-1 rounded-xl border border-sand-200 bg-sand-50 px-2 py-1">
              {GROUP_EMOJIS.slice(0, 6).map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setGEmoji(em)}
                  className={`rounded-lg px-2 py-1 text-sm ${
                    gEmoji === em ? 'bg-white shadow-sm ring-1 ring-tealbrand-600' : ''
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="rounded-xl bg-tealbrand-700 px-5 py-2 text-xs font-bold text-white hover:bg-tealbrand-800"
            >
              Create Group
            </button>
          </div>
        </form>
      )}

      {/* Group Selector Pills */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {groups.map((g) => {
          const active = g.id === activeGroup?.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelectGroup(g.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${
                active
                  ? 'bg-tealbrand-700 text-white shadow-sm'
                  : 'border border-sand-200 bg-white text-ink-600 hover:border-sand-300 hover:text-ink-900'
              }`}
            >
              <span className="text-base">{g.emoji}</span>
              <span>{g.name}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-sand-100 text-ink-600'
                }`}
              >
                {g.members.length}
              </span>
            </button>
          );
        })}
      </div>

      {activeGroup && stats && (
        <>
          {/* KPI Summary Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="hover-lift rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                Total Group Spend
              </div>
              <div className="tabular-nums mt-1.5 font-display text-2xl font-bold text-ink-900">
                {formatMoney(stats.totalSpent, currency, usdRate)}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand-100">
                <div
                  style={{
                    width: `${Math.min(100, Math.round((stats.totalSpent / Math.max(1, activeGroup.budgetPool)) * 100))}%`,
                  }}
                  className={`h-full rounded-full ${
                    stats.totalSpent > activeGroup.budgetPool ? 'bg-red-500' : 'bg-tealbrand-700'
                  }`}
                />
              </div>
              <div className="mt-1 text-[11px] text-ink-600">
                of {formatMoney(activeGroup.budgetPool, currency, usdRate)} pool budget
              </div>
            </div>

            <div className="hover-lift rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                Avg Per Traveler
              </div>
              <div className="tabular-nums mt-1.5 font-display text-2xl font-bold text-tealbrand-800">
                {formatMoney(
                  stats.totalSpent / Math.max(1, activeGroup.members.length),
                  currency,
                  usdRate
                )}
              </div>
              <div className="mt-1.5 text-xs text-ink-600">
                {activeGroup.expenses.length} expenses across {activeGroup.members.length} friends
              </div>
            </div>

            <div className="hover-lift rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                Pending Transfers
              </div>
              <div className="tabular-nums mt-1.5 font-display text-2xl font-bold text-saffron-600">
                {stats.transfers.length === 0 ? 'All Clear!' : `${stats.transfers.length} Left`}
              </div>
              <div className="mt-1.5 text-xs text-ink-600">
                {stats.transfers.length === 0
                  ? 'Everyone is settled up'
                  : 'Minimum transfers to clear debt'}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-sand-200 bg-tealbrand-900 p-5 text-white shadow-card">
              <div className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                Quick Share
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleShareLink}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                  {copiedLink ? 'Copied' : 'Copy Link'}
                </button>
                <button
                  type="button"
                  onClick={handleWhatsAppReminder}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-600"
                  title="Send WhatsApp Contri Reminder"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> WA
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-white/70">
                <button
                  type="button"
                  onClick={() => exportContriCsv(activeGroup)}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  <Download className="h-3 w-3" /> Export CSV
                </button>
                {groups.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteGroup(activeGroup.id);
                      onNotify('Group deleted.', 'info');
                    }}
                    className="hover:text-red-300"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Members Strip */}
          <div className="flex flex-wrap items-center gap-2 rounded-3xl border border-sand-200 bg-white p-4 shadow-card">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-bold text-ink-600">
              <Users className="h-3.5 w-3.5 text-tealbrand-700" /> Squad:
            </span>
            {stats.balances.map((b) => (
              <div
                key={b.memberId}
                className="flex items-center gap-2 rounded-2xl bg-sand-50 py-1.5 pl-1.5 pr-3 ring-1 ring-sand-200"
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: b.color }}
                >
                  {b.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="leading-tight">
                  <div className="text-xs font-bold text-ink-900">{b.name}</div>
                  <div
                    className={`tabular-nums text-[10px] font-bold ${
                      b.netBalance > 1
                        ? 'text-emerald-700'
                        : b.netBalance < -1
                          ? 'text-red-600'
                          : 'text-ink-400'
                    }`}
                  >
                    {b.netBalance > 1
                      ? `+${formatMoney(b.netBalance, currency, usdRate)}`
                      : b.netBalance < -1
                        ? `${formatMoney(b.netBalance, currency, usdRate)}`
                        : 'Settled'}
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setShowAddMember((v) => !v)}
              className="inline-flex items-center gap-1 rounded-2xl border border-dashed border-sand-300 px-3 py-2 text-xs font-semibold text-tealbrand-800 transition hover:border-tealbrand-500 hover:bg-tealbrand-50"
            >
              <UserPlus className="h-3.5 w-3.5" /> Add Member
            </button>
          </div>

          {showAddMember && (
            <form
              onSubmit={handleAddMember}
              className="animate-fadeUp flex flex-wrap items-center gap-2 rounded-2xl border border-tealbrand-200 bg-white p-3.5 shadow-sm"
            >
              <input
                required
                placeholder="Friend's name"
                value={mName}
                onChange={(e) => setMName(e.target.value)}
                className="flex-1 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-tealbrand-600"
              />
              <input
                placeholder="UPI ID (optional, e.g. name@upi)"
                value={mUpi}
                onChange={(e) => setMUpi(e.target.value)}
                className="flex-1 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-tealbrand-600"
              />
              <button
                type="submit"
                className="rounded-xl bg-tealbrand-700 px-4 py-2 text-xs font-bold text-white hover:bg-tealbrand-800"
              >
                Add
              </button>
            </form>
          )}

          {/* Sub Tabs */}
          <div className="flex gap-2 rounded-2xl bg-sand-100 p-1 sm:w-fit">
            {[
              { id: 'expenses', label: 'Expenses Log', icon: Receipt },
              { id: 'settle', label: `Settle Up (${stats.transfers.length})`, icon: CheckCircle2 },
              { id: 'analytics', label: 'Charts & Breakdown', icon: PieChartIcon },
            ].map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id as 'expenses' | 'settle' | 'analytics')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    active ? 'bg-white text-tealbrand-800 shadow-sm' : 'text-ink-600 hover:text-ink-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {t.label}
                </button>
              );
            })}
          </div>

          {/* Sub-Tab Content */}
          {subTab === 'expenses' && (
            <div className="space-y-2.5">
              {activeGroup.expenses.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-sand-300 bg-white p-10 text-center">
                  <p className="text-sm font-semibold text-ink-900">No expenses logged yet</p>
                  <p className="mt-1 text-xs text-ink-600">
                    Click <strong>Add Expense</strong> to split your first hotel, cab, or meal.
                  </p>
                </div>
              ) : (
                activeGroup.expenses.map((exp) => {
                  const payer = memberById(exp.paidBy);
                  const catColor = CATEGORY_COLORS[exp.category] || '#6E7F8A';
                  return (
                    <div
                      key={exp.id}
                      className="hover-glow-row flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xs font-extrabold text-white"
                          style={{ backgroundColor: catColor }}
                        >
                          {exp.category.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="truncate text-sm font-bold text-ink-900">{exp.title}</h4>
                            <span className="rounded-md bg-sand-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-ink-600">
                              {exp.splitType}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-ink-600">
                            Paid by <strong className="text-ink-900">{payer?.name || 'Member'}</strong> ·{' '}
                            {exp.date} · Split among {exp.splits.length}
                          </p>
                          {exp.notes && <p className="mt-0.5 text-[11px] italic text-ink-400">{exp.notes}</p>}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="tabular-nums text-base font-extrabold text-ink-900">
                            {formatMoney(exp.amount, currency, usdRate)}
                          </div>
                          <div className="text-[10.5px] font-medium text-ink-400">
                            {exp.category}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="rounded-lg p-1.5 text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                          title="Delete expense"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {subTab === 'settle' && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="text-sm font-bold text-ink-900">Smart Settlement Plan</h3>
                <p className="mt-0.5 text-xs text-ink-600">
                  Simplified to the absolute minimum number of transfers.
                </p>

                <div className="mt-4 space-y-2.5">
                  {stats.transfers.length === 0 ? (
                    <div className="rounded-2xl bg-emerald-50 p-6 text-center">
                      <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
                      <p className="mt-2 text-sm font-bold text-emerald-900">
                        Everyone is completely settled!
                      </p>
                    </div>
                  ) : (
                    stats.transfers.map((t, i) => (
                      <div
                        key={i}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-200 bg-sand-50 p-3.5"
                      >
                        <div className="flex items-center gap-2 text-sm font-bold text-ink-900">
                          <span className="text-red-600">{t.fromName}</span>
                          <ArrowRight className="h-4 w-4 text-ink-400" />
                          <span className="text-emerald-700">{t.toName}</span>
                          {t.toUpiId && (
                            <span className="hidden rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-ink-600 ring-1 ring-sand-200 sm:inline">
                              {t.toUpiId}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="tabular-nums text-sm font-extrabold text-ink-900">
                            {formatMoney(t.amount, currency, usdRate)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleMarkSettled(t.fromMemberId, t.toMemberId, t.amount)
                            }
                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                          >
                            Mark Settled
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
                  <History className="h-4 w-4 text-tealbrand-700" /> Settlement History
                </h3>
                <div className="mt-4 space-y-2">
                  {activeGroup.settlements.length === 0 ? (
                    <p className="text-xs italic text-ink-400">
                      No payments recorded yet. Click &ldquo;Mark Settled&rdquo; when someone pays back!
                    </p>
                  ) : (
                    activeGroup.settlements.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-2xl bg-emerald-50/60 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-bold text-ink-900">
                            {memberById(s.fromMemberId)?.name || 'Member'}
                          </span>{' '}
                          paid{' '}
                          <span className="font-bold text-ink-900">
                            {memberById(s.toMemberId)?.name || 'Member'}
                          </span>
                          <div className="text-[10.5px] text-ink-400">
                            {s.date} {s.note ? `· ${s.note}` : ''}
                          </div>
                        </div>
                        <span className="tabular-nums font-extrabold text-emerald-700">
                          {formatMoney(s.amount, currency, usdRate)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {subTab === 'analytics' && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="text-sm font-bold text-ink-900">Spending by Category</h3>
                <div className="mt-3 h-64">
                  {stats.categoryTotals.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-xs text-ink-400">
                      Add expenses to see category chart
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.categoryTotals}
                          dataKey="total"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={88}
                          paddingAngle={3}
                        >
                          {stats.categoryTotals.map((c) => (
                            <Cell key={c.category} fill={c.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: '#111822', borderColor: '#243242', borderRadius: 12, color: '#F5F8FC' }}
                          formatter={(val: number) => formatMoney(val, currency, usdRate)}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  {stats.categoryTotals.map((c) => (
                    <div key={c.category} className="flex items-center justify-between rounded-xl bg-sand-50 px-3 py-1.5">
                      <span className="flex items-center gap-1.5 text-ink-600">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                        {c.category}
                      </span>
                      <span className="tabular-nums font-bold text-ink-900">
                        {formatMoney(c.total, currency, usdRate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="text-sm font-bold text-ink-900">Paid vs Fair Share (per Person)</h3>
                <div className="mt-3 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stats.balances.map((b) => ({
                        name: b.name,
                        Paid: Math.round(b.totalPaid),
                        Share: Math.round(b.fairShare),
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#243242" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9EB0C6' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#9EB0C6' }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#111822', borderColor: '#243242', borderRadius: 12, color: '#F5F8FC' }}
                        formatter={(val: number) => formatMoney(val, currency, usdRate)}
                      />
                      <Bar dataKey="Paid" fill="#10B981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Share" fill="#FF6B2C" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add Expense Modal */}
      {showAddExpense && activeGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-tealbrand-900/55 p-4 backdrop-blur-sm"
          onClick={() => setShowAddExpense(false)}
        >
          <form
            onSubmit={handleAddExpense}
            onClick={(e) => e.stopPropagation()}
            className="animate-fadeUp max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl bg-white p-6 shadow-elevated"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink-900">Add Shared Expense</h2>
              <button
                type="button"
                onClick={() => setShowAddExpense(false)}
                className="rounded-full p-1.5 text-ink-400 hover:bg-sand-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-ink-600">Title</label>
                <input
                  required
                  placeholder="e.g. Cliffside Cafe Dinner"
                  value={eTitle}
                  onChange={(e) => setETitle(e.target.value)}
                  className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm outline-none focus:border-tealbrand-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-600">Amount (₹)</label>
                <input
                  required
                  type="number"
                  min={1}
                  step="any"
                  placeholder="2400"
                  value={eAmount}
                  onChange={(e) => setEAmount(e.target.value)}
                  className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-tealbrand-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-600">Paid By</label>
                <select
                  value={ePaidBy}
                  onChange={(e) => setEPaidBy(e.target.value)}
                  className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2.5 text-sm outline-none focus:border-tealbrand-600"
                >
                  {activeGroup.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-600">Category</label>
                <select
                  value={eCategory}
                  onChange={(e) => setECategory(e.target.value as ExpenseCategory)}
                  className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2.5 text-sm outline-none focus:border-tealbrand-600"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-600">Date</label>
                <input
                  type="date"
                  value={eDate}
                  onChange={(e) => setEDate(e.target.value)}
                  className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2.5 text-sm outline-none focus:border-tealbrand-600"
                />
              </div>
            </div>

            {/* Split Mode */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink-600">Split Mode</label>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-sand-100 p-1">
                {(['equal', 'exact', 'percentage'] as SplitType[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setESplitType(mode)}
                    className={`rounded-lg py-1.5 text-xs font-bold capitalize transition ${
                      eSplitType === mode ? 'bg-white text-tealbrand-800 shadow-sm' : 'text-ink-600'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-sand-200 bg-sand-50 p-3">
              {eSplitType === 'equal' &&
                activeGroup.members.map((m) => {
                  const checked = eSelectedMembers.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className="flex cursor-pointer items-center justify-between rounded-xl bg-white px-3 py-2 text-xs font-semibold ring-1 ring-sand-200"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setESelectedMembers((prev) =>
                              prev.includes(m.id)
                                ? prev.filter((id) => id !== m.id)
                                : [...prev, m.id]
                            )
                          }
                          className="accent-tealbrand-700"
                        />
                        {m.name}
                      </span>
                      <span className="tabular-nums text-ink-600">
                        {checked && Number(eAmount) > 0 && eSelectedMembers.length > 0
                          ? formatMoney(Number(eAmount) / eSelectedMembers.length, currency, usdRate)
                          : '—'}
                      </span>
                    </label>
                  );
                })}

              {eSplitType === 'exact' && (
                <>
                  {activeGroup.members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-3 text-xs font-semibold">
                      <span>{m.name}</span>
                      <input
                        type="number"
                        min={0}
                        placeholder="₹0"
                        value={eExactMap[m.id] || ''}
                        onChange={(e) => setEExactMap({ ...eExactMap, [m.id]: e.target.value })}
                        className="w-28 rounded-lg border border-sand-200 bg-white px-2.5 py-1.5 text-right tabular-nums outline-none"
                      />
                    </div>
                  ))}
                  <div className="border-t border-sand-200 pt-2 text-right text-[11px] font-bold">
                    Remaining:{' '}
                    <span
                      className={
                        Math.abs((Number(eAmount) || 0) - exactSum) < 1
                          ? 'text-emerald-700'
                          : 'text-red-600'
                      }
                    >
                      ₹{Math.round((Number(eAmount) || 0) - exactSum)}
                    </span>
                  </div>
                </>
              )}

              {eSplitType === 'percentage' && (
                <>
                  {activeGroup.members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-3 text-xs font-semibold">
                      <span>{m.name}</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        placeholder="0%"
                        value={ePctMap[m.id] || ''}
                        onChange={(e) => setEPctMap({ ...ePctMap, [m.id]: e.target.value })}
                        className="w-24 rounded-lg border border-sand-200 bg-white px-2.5 py-1.5 text-right tabular-nums outline-none"
                      />
                    </div>
                  ))}
                  <div className="border-t border-sand-200 pt-2 text-right text-[11px] font-bold">
                    Total:{' '}
                    <span
                      className={
                        Math.abs(100 - pctSum) < 0.5 ? 'text-emerald-700' : 'text-red-600'
                      }
                    >
                      {pctSum}% / 100%
                    </span>
                  </div>
                </>
              )}
            </div>

            <input
              placeholder="Optional note (e.g. booked via UPI)"
              value={eNotes}
              onChange={(e) => setENotes(e.target.value)}
              className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-xs outline-none focus:border-tealbrand-600"
            />

            <button
              type="submit"
              className="w-full rounded-xl bg-saffron-500 py-2.5 text-sm font-bold text-white transition hover:bg-saffron-600"
            >
              Save Expense &amp; Recalculate
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
