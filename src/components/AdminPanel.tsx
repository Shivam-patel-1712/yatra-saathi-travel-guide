import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Bot,
  MessageSquareText,
  MapPinned,
  Wallet,
  Settings,
  ArrowLeft,
  Share2,
  Plus,
  Trash2,
  Check,
  X,
  Star,
  Send,
  Sparkles,
  Copy,
  RefreshCcw,
  Download,
  ShieldCheck,
  Menu,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import {
  AdminTab,
  AppSettings,
  AppState,
  BotConfig,
  BotTone,
  CommunityTip,
  Destination,
  DestinationCategory,
  KnowledgeBaseEntry,
} from '../types';
import { calculateGroupBalances, formatMoney } from '../utils/contri';
import { generateBotReply } from '../utils/aiEngine';
import { MarkdownText } from './MarkdownText';
import { buildAdminAccessLink, buildUserShareLink, copyText } from '../utils/share';

interface AdminPanelProps {
  state: AppState;
  onExitToUser: () => void;
  onOpenShareHub: () => void;
  onUpdateBotConfig: (patch: Partial<BotConfig>) => void;
  onUpsertKb: (entry: KnowledgeBaseEntry) => void;
  onDeleteKb: (id: string) => void;
  onIncrementKbHit: (id: string) => void;
  onAddChatLog: (log: AppState['chatLogs'][number]) => void;
  onDeleteChatLog: (id: string) => void;
  onUpsertDestination: (d: Destination) => void;
  onDeleteDestination: (id: string) => void;
  onToggleFeaturedDest: (id: string) => void;
  onUpdateTipStatus: (id: string, status: CommunityTip['status']) => void;
  onToggleTipFeatured: (id: string) => void;
  onDeleteTip: (id: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetDemo: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const IMAGE_PRESETS = [
  { label: 'Goa Coast', path: '/images/goa.jpg' },
  { label: 'Jaipur Palace', path: '/images/jaipur.jpg' },
  { label: 'Manali Peaks', path: '/images/manali.jpg' },
  { label: 'Kerala Backwaters', path: '/images/kerala.svg' },
  { label: 'Ladakh Lake', path: '/images/ladakh.jpg' },
  { label: 'Varanasi Ghats', path: '/images/varanasi.jpg' },
  { label: 'Udaipur Sunset', path: '/images/hero-india.jpg' },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  state,
  onExitToUser,
  onOpenShareHub,
  onUpdateBotConfig,
  onUpsertKb,
  onDeleteKb,
  onIncrementKbHit,
  onAddChatLog,
  onDeleteChatLog,
  onUpsertDestination,
  onDeleteDestination,
  onToggleFeaturedDest,
  onUpdateTipStatus,
  onToggleTipFeatured,
  onDeleteTip,
  onUpdateSettings,
  onResetDemo,
  onNotify,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileMenu, setMobileMenu] = useState(false);

  // Bot Sandbox state
  const [sandboxInput, setSandboxInput] = useState('');
  const [sandboxMsgs, setSandboxMsgs] = useState<
    { role: 'user' | 'assistant'; content: string; rule?: string }[]
  >([
    {
      role: 'assistant',
      content: 'Admin Test Sandbox ready! Edit bot tone, greeting, or Knowledge Base on the left and test any question live here.',
    },
  ]);
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const [blockedInput, setBlockedInput] = useState(state.botConfig.blockedKeywords.join(', '));

  // KB Form state
  const [kbKeywords, setKbKeywords] = useState('');
  const [kbQuestion, setKbQuestion] = useState('');
  const [kbAnswer, setKbAnswer] = useState('');

  // Logs filter
  const [logFilter, setLogFilter] = useState<'all' | 'flagged' | 'up' | 'down'>('all');
  const [logSearch, setLogSearch] = useState('');

  // Destination modal/form
  const [showDestForm, setShowDestForm] = useState(false);
  const [dName, setDName] = useState('');
  const [dRegion, setDRegion] = useState('');
  const [dCategory, setDCategory] = useState<DestinationCategory>('Heritage');
  const [dCost, setDCost] = useState(2800);
  const [dDays, setDDays] = useState(3);
  const [dMonths, setDMonths] = useState('Oct – Mar');
  const [dImage, setDImage] = useState('/images/jaipur.jpg');
  const [dTagline, setDTagline] = useState('');
  const [dGem, setDGem] = useState('');

  const money = (v: number) => formatMoney(v, state.botConfig.currency, state.botConfig.usdRate);

  const totalContriVolume = useMemo(
    () => state.contriGroups.reduce((sum, g) => sum + calculateGroupBalances(g).totalSpent, 0),
    [state.contriGroups]
  );

  const pendingTipsCount = state.communityTips.filter((t) => t.status === 'pending').length;

  const satisfactionPct = useMemo(() => {
    const rated = state.chatLogs.filter((l) => l.feedback === 'up' || l.feedback === 'down');
    if (rated.length === 0) return 96;
    const ups = rated.filter((l) => l.feedback === 'up').length;
    return Math.round((ups / rated.length) * 100);
  }, [state.chatLogs]);

  const chatVolumeSeries = [
    { day: 'Mon', queries: 18 },
    { day: 'Tue', queries: 26 },
    { day: 'Wed', queries: 23 },
    { day: 'Thu', queries: 34 },
    { day: 'Fri', queries: 42 },
    { day: 'Sat', queries: 51 },
    { day: 'Sun', queries: 38 + state.chatLogs.length },
  ];

  const handleSandboxSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = sandboxInput.trim();
    if (!q || sandboxBusy) return;
    setSandboxInput('');
    setSandboxMsgs((prev) => [...prev, { role: 'user', content: q }]);
    setSandboxBusy(true);

    const res = await generateBotReply({
      query: q,
      destinations: state.destinations,
      botConfig: state.botConfig,
      knowledgeBase: state.knowledgeBase,
      source: 'admin-sandbox',
    });

    if (res.matchedKbId) onIncrementKbHit(res.matchedKbId);
    onAddChatLog({
      id: `log-${Date.now()}`,
      query: q,
      responsePreview: res.message.content.slice(0, 120),
      detectedDestination: res.detectedDestination,
      timestamp: new Date().toISOString(),
      feedback: null,
      flagged: Boolean(res.message.flagged),
      source: 'admin-sandbox',
      matchedKb: res.matchedKbQuestion,
    });

    setSandboxMsgs((prev) => [
      ...prev,
      { role: 'assistant', content: res.message.content, rule: res.message.matchedRule },
    ]);
    setSandboxBusy(false);
  };

  const handleAddKb = (e: React.FormEvent) => {
    e.preventDefault();
    const keywords = kbKeywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (keywords.length === 0 || !kbAnswer.trim()) return;
    onUpsertKb({
      id: `kb-${Date.now()}`,
      keywords,
      question: kbQuestion.trim() || keywords[0],
      answer: kbAnswer.trim(),
      active: true,
      hits: 0,
    });
    setKbKeywords('');
    setKbQuestion('');
    setKbAnswer('');
    onNotify('Knowledge Base rule saved — live in User Chatbot now!');
  };

  const handleCreateDestination = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dName.trim()) return;
    const slug = `${dName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-3)}`;
    const cost = Math.max(800, Number(dCost) || 2500);
    const dest: Destination = {
      id: slug,
      name: dName.trim(),
      region: dRegion.trim() || 'India',
      country: 'India',
      tagline: dTagline.trim() || 'A curated escape added from the Yatra Saathi Admin Panel.',
      description:
        dTagline.trim() ||
        `${dName.trim()} offers rich local flavor, scenic vistas, and easy weekend planning via Yatra Saathi.`,
      category: dCategory,
      tags: [dCategory, 'Curated', 'New'],
      rating: 4.8,
      reviewsCount: 1,
      avgCostPerDay: cost,
      idealDays: Math.max(1, Number(dDays) || 3),
      bestMonths: dMonths.trim() || 'Oct – Mar',
      image: dImage,
      featured: true,
      highlights: [`Explore iconic viewpoints in ${dName.trim()}`, 'Local market & cafe trail', 'Golden hour photography walk'],
      foodMustTry: ['Signature regional thali', 'Local street snacks & chai'],
      gettingThere: `Reach ${dName.trim()} via nearest airport or express rail station.`,
      safetyTip: 'Confirm local taxi rates upfront and carry drinking water.',
      hiddenGem: dGem.trim() || `Quiet early-morning overlook outside central ${dName.trim()}.`,
      budgetBreakdown: {
        stay: Math.round(cost * 0.44),
        food: Math.round(cost * 0.24),
        transport: Math.round(cost * 0.17),
        activities: Math.round(cost * 0.15),
      },
      sampleItinerary: [
        {
          day: 1,
          title: `Arrive & Explore ${dName.trim()}`,
          morning: 'Check in and enjoy local breakfast.',
          afternoon: 'Visit key landmarks and markets.',
          evening: 'Sunset stroll & signature regional dinner.',
        },
        {
          day: 2,
          title: 'Hidden Gems & Local Culture',
          morning: 'Explore offbeat corners before crowds arrive.',
          afternoon: 'Regional cuisine trail & artisan shops.',
          evening: 'Relax at a scenic viewpoint.',
        },
      ],
    };
    onUpsertDestination(dest);
    setShowDestForm(false);
    setDName('');
    setDRegion('');
    setDTagline('');
    setDGem('');
    onNotify(`${dest.name} published to User Travel Guide & AI Bot!`);
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yatra-saathi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Full JSON backup exported!');
  };

  const filteredLogs = state.chatLogs.filter((l) => {
    if (logFilter === 'flagged' && !l.flagged) return false;
    if (logFilter === 'up' && l.feedback !== 'up') return false;
    if (logFilter === 'down' && l.feedback !== 'down') return false;
    if (logSearch.trim()) {
      const q = logSearch.toLowerCase();
      return (
        l.query.toLowerCase().includes(q) ||
        l.responsePreview.toLowerCase().includes(q) ||
        (l.detectedDestination || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const navItems: { id: AdminTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'bot', label: 'AI Bot Studio', icon: Bot },
    { id: 'logs', label: 'Chat Logs', icon: MessageSquareText, badge: state.chatLogs.filter((l) => l.flagged).length || undefined },
    { id: 'destinations', label: 'Destinations', icon: MapPinned },
    { id: 'contri', label: 'Contri & Tips', icon: Wallet, badge: pendingTipsCount || undefined },
    { id: 'settings', label: 'Access & Share', icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-sand-50">
      {/* Dark Midnight Teal Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-tealbrand-900 text-white transition-transform lg:static lg:translate-x-0 ${
          mobileMenu ? 'translate-x-0 shadow-elevated' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-saffron-500 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-bold leading-tight">Yatra Saathi</div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-saffron-400">
                Admin Console
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenu(false)}
            className="rounded-lg p-1 text-white/60 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setMobileMenu(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-white/15 text-white shadow-sm'
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${active ? 'text-saffron-400' : ''}`} />
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="rounded-full bg-saffron-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={onOpenShareHub}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-saffron-500 py-2.5 text-xs font-bold text-white transition hover:bg-saffron-600"
          >
            <Share2 className="h-3.5 w-3.5" /> Share App Links
          </button>
          <button
            type="button"
            onClick={onExitToUser}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Switch to User App
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-sand-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="rounded-xl border border-sand-200 p-2 text-ink-900 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-base font-bold capitalize text-ink-900">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
              <p className="text-[11px] text-ink-600">
                Changes sync live with the User Travel Guide &amp; Saathi AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const ok = await copyText(buildUserShareLink('explore'));
                if (ok) onNotify('User Travel Guide share link copied!');
              }}
              className="hidden items-center gap-1.5 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold text-ink-900 transition hover:bg-sand-100 sm:inline-flex"
            >
              <Copy className="h-3.5 w-3.5 text-tealbrand-700" /> Copy User Link
            </button>
            <button
              type="button"
              onClick={onExitToUser}
              className="inline-flex items-center gap-1.5 rounded-xl bg-tealbrand-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-tealbrand-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> User View
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7">
          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Destinations Live',
                    val: state.destinations.length,
                    sub: `${state.destinations.filter((d) => d.featured).length} featured`,
                    accent: 'text-tealbrand-800',
                  },
                  {
                    label: 'AI Satisfaction',
                    val: `${satisfactionPct}%`,
                    sub: `${state.chatLogs.length} logged queries`,
                    accent: 'text-emerald-700',
                  },
                  {
                    label: 'Contri Volume Tracked',
                    val: money(totalContriVolume),
                    sub: `${state.contriGroups.length} active trip pools`,
                    accent: 'text-saffron-600',
                  },
                  {
                    label: 'Pending Tips Review',
                    val: pendingTipsCount,
                    sub: `${state.communityTips.filter((t) => t.status === 'approved').length} published`,
                    accent: 'text-ink-900',
                  },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                      {k.label}
                    </div>
                    <div className={`tabular-nums mt-1.5 font-display text-3xl font-bold ${k.accent}`}>
                      {k.val}
                    </div>
                    <div className="mt-1 text-xs text-ink-600">{k.sub}</div>
                  </div>
                ))}
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                  <h3 className="text-sm font-bold text-ink-900">AI Travel Assistant Volume</h3>
                  <p className="text-xs text-ink-600">Questions handled across the past week</p>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chatVolumeSeries}>
                        <defs>
                          <linearGradient id="chatGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#0F4C5C" stopOpacity={0.3} />
                            <stop offset="100%" stopColor="#0F4C5C" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E6E0D6" />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#5C6770' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#5C6770' }} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="queries"
                          stroke="#0F4C5C"
                          strokeWidth={2.5}
                          fill="url(#chatGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                  <h3 className="text-sm font-bold text-ink-900">Contri Pool Spend by Trip</h3>
                  <p className="text-xs text-ink-600">Active group expenses currently tracked</p>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={state.contriGroups.map((g) => ({
                          name: g.name.split(' ').slice(0, 2).join(' '),
                          Spent: calculateGroupBalances(g).totalSpent,
                          Budget: g.budgetPool,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E6E0D6" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5C6770' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#5C6770' }} />
                        <Tooltip formatter={(val: number) => money(val)} />
                        <Bar dataKey="Spent" fill="#E06D3B" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="Budget" fill="#D7EBEE" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Quick Share Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-tealbrand-200 bg-tealbrand-50/70 p-5">
                <div>
                  <h3 className="text-sm font-bold text-tealbrand-900">
                    Quick Access &amp; Shareable Links
                  </h3>
                  <p className="text-xs text-ink-600">
                    Send the User Guide link to travelers or bookmark the direct Admin Console URL.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await copyText(buildUserShareLink('explore'));
                      onNotify('User Guide link copied!');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-tealbrand-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-tealbrand-800"
                  >
                    <Copy className="h-3.5 w-3.5" /> User Link
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await copyText(buildAdminAccessLink());
                      onNotify('Admin Console link copied!');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-50"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> Admin Link
                  </button>
                  <button
                    type="button"
                    onClick={onOpenShareHub}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-saffron-600"
                  >
                    <Share2 className="h-3.5 w-3.5" /> QR Share Hub
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* AI BOT STUDIO TAB */}
          {tab === 'bot' && (
            <div className="grid gap-6 xl:grid-cols-[1.2fr_0.9fr]">
              <div className="space-y-5">
                <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-ink-900">Bot Persona &amp; Behavior</h3>
                      <p className="text-xs text-ink-600">
                        Updates apply immediately to the User Chatbot &amp; Live Sandbox.
                      </p>
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 rounded-full bg-sand-100 px-3 py-1.5 text-xs font-bold">
                      <input
                        type="checkbox"
                        checked={state.botConfig.maintenanceMode}
                        onChange={(e) => onUpdateBotConfig({ maintenanceMode: e.target.checked })}
                        className="accent-saffron-500"
                      />
                      Maintenance Mode
                    </label>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">Bot Name</label>
                      <input
                        value={state.botConfig.name}
                        onChange={(e) => onUpdateBotConfig({ name: e.target.value })}
                        className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-sm font-semibold outline-none focus:border-tealbrand-600"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">Response Tone</label>
                      <select
                        value={state.botConfig.tone}
                        onChange={(e) => onUpdateBotConfig({ tone: e.target.value as BotTone })}
                        className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-sm font-semibold outline-none focus:border-tealbrand-600"
                      >
                        <option value="friendly">Friendly &amp; Local Guide</option>
                        <option value="luxury">Luxury Concierge (higher budgets)</option>
                        <option value="backpacker">Budget Backpacker (saver hacks)</option>
                        <option value="concise">Crisp &amp; Concise</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">Default Currency</label>
                      <select
                        value={state.botConfig.currency}
                        onChange={(e) =>
                          onUpdateBotConfig({ currency: e.target.value as 'INR' | 'USD' })
                        }
                        className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-sm font-semibold outline-none focus:border-tealbrand-600"
                      >
                        <option value="INR">Indian Rupee (₹ INR)</option>
                        <option value="USD">US Dollar ($ USD)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">Reply Detail</label>
                      <select
                        value={state.botConfig.detailLevel}
                        onChange={(e) =>
                          onUpdateBotConfig({
                            detailLevel: e.target.value as BotConfig['detailLevel'],
                          })
                        }
                        className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-sm font-semibold outline-none focus:border-tealbrand-600"
                      >
                        <option value="short">Short</option>
                        <option value="balanced">Balanced</option>
                        <option value="detailed">Detailed</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-600">
                      Greeting Message
                    </label>
                    <textarea
                      rows={2}
                      value={state.botConfig.greeting}
                      onChange={(e) => onUpdateBotConfig({ greeting: e.target.value })}
                      className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-xs outline-none focus:border-tealbrand-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-600">
                      Global Travel Advisory Banner (shown in Explore &amp; AI Replies)
                    </label>
                    <input
                      placeholder="e.g. Heavy fog expected in Manali mornings this week — start early!"
                      value={state.botConfig.advisoryBanner}
                      onChange={(e) => onUpdateBotConfig({ advisoryBanner: e.target.value })}
                      className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-xs outline-none focus:border-tealbrand-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-600">
                      Blocked / Flagged Keywords (comma separated)
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={blockedInput}
                        onChange={(e) => setBlockedInput(e.target.value)}
                        className="flex-1 rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-xs outline-none focus:border-tealbrand-600"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateBotConfig({
                            blockedKeywords: blockedInput
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          });
                          onNotify('Safety filter rules updated!');
                        }}
                        className="rounded-xl bg-tealbrand-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-tealbrand-800"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>

                {/* Custom Knowledge Base */}
                <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                  <h3 className="text-sm font-bold text-ink-900">
                    Custom Knowledge Base (Bot FAQ Rules)
                  </h3>
                  <p className="text-xs text-ink-600">
                    Add keywords and exact answers — your AI bot prioritizes these immediately.
                  </p>

                  <form onSubmit={handleAddKb} className="mt-4 space-y-2.5 rounded-2xl bg-sand-50 p-3.5">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        required
                        placeholder="Trigger keywords (comma sep, e.g. visa, passport)"
                        value={kbKeywords}
                        onChange={(e) => setKbKeywords(e.target.value)}
                        className="rounded-xl border border-sand-200 bg-white px-3 py-2 text-xs outline-none"
                      />
                      <input
                        placeholder="Rule label / question"
                        value={kbQuestion}
                        onChange={(e) => setKbQuestion(e.target.value)}
                        className="rounded-xl border border-sand-200 bg-white px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <textarea
                      required
                      rows={2}
                      placeholder="Authoritative bot reply..."
                      value={kbAnswer}
                      onChange={(e) => setKbAnswer(e.target.value)}
                      className="w-full rounded-xl border border-sand-200 bg-white px-3 py-2 text-xs outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-4 py-2 text-xs font-bold text-white hover:bg-saffron-600"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Knowledge Rule
                    </button>
                  </form>

                  <div className="mt-4 space-y-2">
                    {state.knowledgeBase.map((kb) => (
                      <div
                        key={kb.id}
                        className="flex items-start justify-between gap-3 rounded-2xl border border-sand-200 p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-ink-900">{kb.question}</span>
                            <span className="rounded-full bg-tealbrand-50 px-2 py-0.5 text-[10px] font-bold text-tealbrand-700">
                              {kb.hits} hits
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {kb.keywords.map((kw) => (
                              <span key={kw} className="rounded bg-sand-100 px-1.5 py-0.5 text-[10px] font-medium text-ink-600">
                                {kw}
                              </span>
                            ))}
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] text-ink-600">{kb.answer}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteKb(kb.id)}
                          className="rounded p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Embedded Live Admin Bot Test Sandbox */}
              <div className="flex h-[680px] flex-col overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-card xl:sticky xl:top-20">
                <div className="flex items-center justify-between bg-tealbrand-900 px-5 py-4 text-white">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="h-5 w-5 text-saffron-400" />
                    <div>
                      <h3 className="text-sm font-bold">Live Bot Test Sandbox</h3>
                      <p className="text-[11px] text-white/70">
                        Testing <strong>{state.botConfig.name}</strong> ({state.botConfig.tone})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSandboxMsgs([
                        {
                          role: 'assistant',
                          content: 'Sandbox cleared! Ask anything to test your latest bot config.',
                        },
                      ])
                    }
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-semibold hover:bg-white/20"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-sand-50/50 p-4">
                  {sandboxMsgs.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs ${
                          m.role === 'user'
                            ? 'bg-tealbrand-700 text-white'
                            : 'border border-sand-200 bg-white text-ink-900 shadow-sm'
                        }`}
                      >
                        {m.role === 'user' ? m.content : <MarkdownText content={m.content} className="text-xs" />}
                        {m.rule && (
                          <div className="mt-1.5 inline-block rounded bg-tealbrand-50 px-1.5 py-0.5 text-[10px] font-semibold text-tealbrand-700">
                            Matched: {m.rule}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 border-t border-sand-100 bg-white px-3 pt-2">
                  {['How does Contri work?', 'Plan a 3 day Goa trip', 'Test scam keyword'].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setSandboxInput(q)}
                      className="rounded-full bg-sand-100 px-2.5 py-1 text-[10px] font-semibold text-ink-600 hover:bg-tealbrand-50 hover:text-tealbrand-800"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSandboxSend} className="flex gap-2 p-3">
                  <input
                    value={sandboxInput}
                    onChange={(e) => setSandboxInput(e.target.value)}
                    placeholder="Test a traveler message..."
                    className="flex-1 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-tealbrand-600"
                  />
                  <button
                    type="submit"
                    disabled={!sandboxInput.trim() || sandboxBusy}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-saffron-500 text-white hover:bg-saffron-600 disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* CHAT LOGS TAB */}
          {tab === 'logs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  placeholder="Search user queries or destinations..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  className="w-full max-w-sm rounded-xl border border-sand-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-tealbrand-600"
                />
                <div className="flex gap-1.5">
                  {(['all', 'flagged', 'up', 'down'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setLogFilter(f)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition ${
                        logFilter === f
                          ? 'bg-tealbrand-700 text-white'
                          : 'border border-sand-200 bg-white text-ink-600'
                      }`}
                    >
                      {f === 'up' ? 'Liked' : f === 'down' ? 'Disliked' : f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredLogs.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-sand-300 bg-white p-10 text-center text-sm text-ink-400">
                    No chat logs match this filter.
                  </div>
                ) : (
                  filteredLogs.map((l) => (
                    <div
                      key={l.id}
                      className={`flex items-start justify-between gap-4 rounded-2xl border bg-white p-4 shadow-sm ${
                        l.flagged ? 'border-red-200 bg-red-50/40' : 'border-sand-200'
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-ink-900">{l.query}</span>
                          {l.flagged && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                              <AlertTriangle className="h-3 w-3" /> Flagged
                            </span>
                          )}
                          {l.detectedDestination && (
                            <span className="rounded-full bg-tealbrand-50 px-2 py-0.5 text-[10px] font-bold text-tealbrand-700">
                              {l.detectedDestination}
                            </span>
                          )}
                          <span className="rounded-full bg-sand-100 px-2 py-0.5 text-[10px] font-semibold text-ink-600">
                            {l.source}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-xs text-ink-600">{l.responsePreview}</p>
                        <div className="flex items-center gap-3 text-[10.5px] text-ink-400">
                          <span>{new Date(l.timestamp).toLocaleString()}</span>
                          {l.matchedKb && <span className="text-tealbrand-700">KB: {l.matchedKb}</span>}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {l.feedback === 'up' && <ThumbsUp className="h-4 w-4 text-emerald-600" />}
                        {l.feedback === 'down' && <ThumbsDown className="h-4 w-4 text-red-600" />}
                        <button
                          type="button"
                          onClick={() => onDeleteChatLog(l.id)}
                          className="rounded-lg p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* DESTINATIONS TAB */}
          {tab === 'destinations' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-ink-900">Manage Travel Destinations</h2>
                  <p className="text-xs text-ink-600">
                    Add or feature places — reflected immediately in Explore and Saathi AI replies.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDestForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-tealbrand-700 px-4 py-2 text-xs font-bold text-white hover:bg-tealbrand-800"
                >
                  <Plus className="h-4 w-4" /> Add Destination
                </button>
              </div>

              {showDestForm && (
                <form
                  onSubmit={handleCreateDestination}
                  className="animate-fadeUp grid gap-3 rounded-3xl border border-tealbrand-200 bg-white p-5 shadow-card sm:grid-cols-3"
                >
                  <input
                    required
                    placeholder="Destination name (e.g. Rishikesh)"
                    value={dName}
                    onChange={(e) => setDName(e.target.value)}
                    className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none"
                  />
                  <input
                    placeholder="Region / State"
                    value={dRegion}
                    onChange={(e) => setDRegion(e.target.value)}
                    className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none"
                  />
                  <select
                    value={dCategory}
                    onChange={(e) => setDCategory(e.target.value as DestinationCategory)}
                    className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none"
                  >
                    {['Beach', 'Mountains', 'Heritage', 'Backwaters', 'Adventure', 'Spiritual'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={800}
                    value={dCost}
                    onChange={(e) => setDCost(Number(e.target.value))}
                    placeholder="Avg cost/day ₹"
                    className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none"
                  />
                  <input
                    placeholder="Best months (e.g. Oct – Mar)"
                    value={dMonths}
                    onChange={(e) => setDMonths(e.target.value)}
                    className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none"
                  />
                  <select
                    value={dImage}
                    onChange={(e) => setDImage(e.target.value)}
                    className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none"
                  >
                    {IMAGE_PRESETS.map((p) => (
                      <option key={p.path} value={p.path}>
                        Photo: {p.label}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Short tagline"
                    value={dTagline}
                    onChange={(e) => setDTagline(e.target.value)}
                    className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none sm:col-span-2"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-saffron-500 py-2 text-xs font-bold text-white hover:bg-saffron-600"
                  >
                    Publish Live
                  </button>
                </form>
              )}

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {state.destinations.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center gap-3 rounded-2xl border border-sand-200 bg-white p-3 shadow-sm"
                  >
                    <img
                      src={d.image}
                      alt={d.name}
                      className="h-16 w-20 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-bold text-ink-900">{d.name}</h4>
                      <p className="text-[11px] text-ink-600">
                        {d.category} · {money(d.avgCostPerDay)}/day
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleFeaturedDest(d.id)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                            d.featured
                              ? 'bg-saffron-50 text-saffron-600'
                              : 'bg-sand-100 text-ink-600'
                          }`}
                        >
                          <Star className={`h-3 w-3 ${d.featured ? 'fill-saffron-500' : ''}`} />
                          {d.featured ? 'Popular' : 'Standard'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteDestination(d.id);
                            onNotify(`${d.name} removed.`, 'info');
                          }}
                          className="rounded-lg p-1 text-ink-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CONTRI & COMMUNITY MODERATION TAB */}
          {tab === 'contri' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="text-sm font-bold text-ink-900">Active Contri Groups</h3>
                <div className="mt-4 space-y-3">
                  {state.contriGroups.map((g) => {
                    const stats = calculateGroupBalances(g);
                    return (
                      <div key={g.id} className="rounded-2xl border border-sand-200 bg-sand-50 p-4">
                        <div className="flex items-center justify-between">
                          <div className="font-bold text-ink-900">
                            {g.emoji} {g.name}
                          </div>
                          <span className="tabular-nums text-sm font-extrabold text-tealbrand-800">
                            {money(stats.totalSpent)}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-ink-600">
                          {g.members.length} members · {g.expenses.length} expenses ·{' '}
                          {stats.transfers.length === 0
                            ? 'All settled'
                            : `${stats.transfers.length} pending transfers`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="text-sm font-bold text-ink-900">Community Tips Moderation Queue</h3>
                <div className="mt-4 space-y-3">
                  {state.communityTips.map((t) => (
                    <div
                      key={t.id}
                      className={`rounded-2xl border p-4 ${
                        t.status === 'pending'
                          ? 'border-saffron-200 bg-saffron-50/50'
                          : 'border-sand-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-tealbrand-700">
                          {t.destinationName} · {t.category}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-bold capitalize ${
                            t.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : t.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <h4 className="mt-1 text-sm font-bold text-ink-900">{t.title}</h4>
                      <p className="mt-0.5 text-xs text-ink-600">{t.content}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {t.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTipStatus(t.id, 'approved');
                              onNotify('Tip approved & published!');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                          >
                            <Check className="h-3 w-3" /> Approve
                          </button>
                        )}
                        {t.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => onUpdateTipStatus(t.id, 'rejected')}
                            className="rounded-lg border border-sand-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-600"
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleTipFeatured(t.id)}
                          className="rounded-lg border border-sand-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-700"
                        >
                          {t.featured ? 'Unfeature' : 'Feature'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTip(t.id)}
                          className="ml-auto rounded-lg p-1 text-ink-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS & ACCESS TAB */}
          {tab === 'settings' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4 rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="text-sm font-bold text-ink-900">Admin Access &amp; Moderation</h3>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-600">
                    Admin Demo PIN
                  </label>
                  <input
                    value={state.settings.adminPin}
                    onChange={(e) => onUpdateSettings({ adminPin: e.target.value || '1234' })}
                    className="w-40 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-sm font-bold tracking-widest outline-none focus:border-tealbrand-600"
                  />
                </div>
                <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-sand-50 px-4 py-3 text-xs font-semibold">
                  <span>Require PIN when switching to Admin Panel</span>
                  <input
                    type="checkbox"
                    checked={state.settings.requirePin}
                    onChange={(e) => onUpdateSettings({ requirePin: e.target.checked })}
                    className="accent-tealbrand-700"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-sand-50 px-4 py-3 text-xs font-semibold">
                  <span>Auto-approve new Community Tips</span>
                  <input
                    type="checkbox"
                    checked={state.settings.autoApproveTips}
                    onChange={(e) => onUpdateSettings({ autoApproveTips: e.target.checked })}
                    className="accent-tealbrand-700"
                  />
                </label>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-600">
                    Default WhatsApp Share Message
                  </label>
                  <input
                    value={state.settings.defaultShareNote}
                    onChange={(e) => onUpdateSettings({ defaultShareNote: e.target.value })}
                    className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-tealbrand-600"
                  />
                </div>
              </div>

              <div className="space-y-4 rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="text-sm font-bold text-ink-900">Direct Links &amp; Data Tools</h3>
                <div className="space-y-2.5 text-xs">
                  <div className="rounded-2xl bg-sand-50 p-3">
                    <div className="font-bold text-ink-900">User Travel Guide URL</div>
                    <div className="mt-1 flex items-center gap-2">
                      <code className="flex-1 truncate rounded bg-white px-2 py-1 text-tealbrand-800 ring-1 ring-sand-200">
                        {buildUserShareLink('explore')}
                      </code>
                      <button
                        type="button"
                        onClick={async () => {
                          await copyText(buildUserShareLink('explore'));
                          onNotify('User link copied!');
                        }}
                        className="rounded-lg bg-tealbrand-700 px-3 py-1.5 font-bold text-white"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-sand-50 p-3">
                    <div className="font-bold text-ink-900">Admin Console URL</div>
                    <div className="mt-1 flex items-center gap-2">
                      <code className="flex-1 truncate rounded bg-white px-2 py-1 text-tealbrand-800 ring-1 ring-sand-200">
                        {buildAdminAccessLink()}
                      </code>
                      <button
                        type="button"
                        onClick={async () => {
                          await copyText(buildAdminAccessLink());
                          onNotify('Admin URL copied!');
                        }}
                        className="rounded-lg bg-tealbrand-900 px-3 py-1.5 font-bold text-white"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sand-300 bg-white px-3.5 py-2 text-xs font-bold text-ink-900 hover:bg-sand-50"
                  >
                    <Download className="h-3.5 w-3.5" /> Export Backup JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      onNotify('Demo data restored to defaults!');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <RefreshCcw className="h-3.5 w-3.5" /> Reset Demo Data
                  </button>
                </div>

                <div className="rounded-2xl border border-saffron-100 bg-saffron-50/70 p-3.5 text-[11px] leading-relaxed text-ink-600">
                  <strong className="text-saffron-600">Optional Live LLM API:</strong> The app ships
                  with a fast built-in travel AI engine (no key required). You can optionally plug in
                  your own Gemini API key in browser storage below:
                  <label className="mt-2 flex items-center gap-2 font-semibold text-ink-900">
                    <input
                      type="checkbox"
                      checked={state.botConfig.enableExternalApi}
                      onChange={(e) => onUpdateBotConfig({ enableExternalApi: e.target.checked })}
                      className="accent-saffron-500"
                    />
                    Enable Live Gemini API Key
                  </label>
                  {state.botConfig.enableExternalApi && (
                    <input
                      type="password"
                      placeholder="Paste Gemini API key (stored locally in this browser)"
                      value={state.botConfig.externalApiKey}
                      onChange={(e) => onUpdateBotConfig({ externalApiKey: e.target.value })}
                      className="mt-2 w-full rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-xs outline-none"
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
