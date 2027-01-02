import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Upload,
  ShieldCheck,
  Menu,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  Activity,
  Lock,
  Users,
  Zap,
  CalendarDays,
  Heart,
  Link2,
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
  ActivityEventType,
  AdminTab,
  AppSettings,
  AppState,
  AutomationConfig,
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
import {
  buildAdminAccessLink,
  buildSyncUrl,
  buildUserShareLink,
  copyText,
} from '../utils/share';

interface AdminPanelProps {
  state: AppState;
  syncStatus: 'connecting' | 'server' | 'cloud' | 'local';
  connectedClients: number;
  onSetCloudSyncUrl: (url: string) => void;
  onExitToUser: () => void;
  onLockAndExit: () => void;
  onOpenShareHub: () => void;
  onUpdateBotConfig: (patch: Partial<BotConfig>) => void;
  onUpsertKb: (entry: KnowledgeBaseEntry) => void;
  onDeleteKb: (id: string) => void;
  onIncrementKbHit: (id: string) => void;
  onAddChatLog: (log: AppState['chatLogs'][number]) => void;
  onDeleteChatLog: (id: string) => void;
  onClearActivityFeed: () => void;
  onUpdateAutomations: (patch: Partial<AutomationConfig>) => void;
  onForceSyncNow: () => void;
  onImportState: (incoming: Partial<AppState>) => void;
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
  syncStatus,
  connectedClients,
  onSetCloudSyncUrl,
  onExitToUser,
  onLockAndExit,
  onOpenShareHub,
  onUpdateBotConfig,
  onUpsertKb,
  onDeleteKb,
  onIncrementKbHit,
  onAddChatLog,
  onDeleteChatLog,
  onClearActivityFeed,
  onUpdateAutomations,
  onForceSyncNow,
  onImportState,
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
  const [tab, setTab] = useState<AdminTab>(() => {
    try {
      const saved = localStorage.getItem('yatra_saathi_admin_tab_v1') as AdminTab | null;
      if (saved && ['overview', 'activity', 'bot', 'logs', 'destinations', 'contri', 'settings'].includes(saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'overview';
  });
  const [cloudDraft, setCloudDraft] = useState(state.cloudSyncUrl || '');
  const [mobileMenu, setMobileMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('yatra_saathi_admin_tab_v1', tab);
    } catch {
      // ignore
    }
  }, [tab]);

  // Activity stream filter
  const [actFilter, setActFilter] = useState<'all' | ActivityEventType>('all');

  // Expanded Contri group in Admin
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(
    state.contriGroups[0]?.id || null
  );

  // Bot Sandbox state
  const [sandboxInput, setSandboxInput] = useState('');
  const [sandboxMsgs, setSandboxMsgs] = useState<
    { role: 'user' | 'assistant'; content: string; rule?: string }[]
  >([
    {
      role: 'assistant',
      content:
        'Admin Test Sandbox ready! Edit bot tone, greeting, or Knowledge Base on the left and test any question live here.',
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
  const alertEventsCount = state.activityFeed.filter((e) => e.type === 'alert').length;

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
      travelerName: 'Admin Sandbox',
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
      tagline: dTagline.trim() || 'A curated escape added from the Yatra Saathi Admin Console.',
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
      highlights: [
        `Explore iconic viewpoints in ${dName.trim()}`,
        'Local market & cafe trail',
        'Golden hour photography walk',
      ],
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
    onNotify(`${dest.name} published & synced to User Guide!`);
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yatra-saathi-sync-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Full JSON backup exported!');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppState>;
        onImportState(parsed);
        onNotify('Backup imported & synchronized across all tabs!');
      } catch {
        onNotify('Invalid JSON backup file.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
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
        (l.detectedDestination || '').toLowerCase().includes(q) ||
        (l.travelerName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredActivity = state.activityFeed.filter(
    (ev) => actFilter === 'all' || ev.type === actFilter
  );

  const navItems: { id: AdminTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'activity', label: 'Live Sync & Trips', icon: Activity, badge: alertEventsCount || undefined },
    { id: 'bot', label: 'AI Bot Studio', icon: Bot },
    {
      id: 'logs',
      label: 'Chat Logs',
      icon: MessageSquareText,
      badge: state.chatLogs.filter((l) => l.flagged).length || undefined,
    },
    { id: 'destinations', label: 'Destinations', icon: MapPinned },
    { id: 'contri', label: 'Contri & Tips', icon: Wallet, badge: pendingTipsCount || undefined },
    { id: 'settings', label: 'Access & Share', icon: Settings },
  ];

  const eventToneClass = (type: ActivityEventType) => {
    switch (type) {
      case 'alert':
        return 'bg-red-50 text-red-700 ring-red-200';
      case 'contri':
        return 'bg-saffron-50 text-saffron-600 ring-saffron-200';
      case 'trip':
        return 'bg-tealbrand-50 text-tealbrand-700 ring-tealbrand-200';
      case 'tip':
        return 'bg-amber-50 text-amber-700 ring-amber-200';
      case 'feedback':
        return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
      case 'bookmark':
        return 'bg-pink-50 text-pink-700 ring-pink-200';
      case 'sync':
        return 'bg-sky-50 text-sky-700 ring-sky-200';
      default:
        return 'bg-sand-100 text-ink-600 ring-sand-200';
    }
  };

  return (
    <div className="flex min-h-screen bg-sand-50">
      {/* Obsidian Velvet Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-tealbrand-900 text-white transition-transform lg:static lg:translate-x-0 ${
          mobileMenu ? 'translate-x-0 shadow-elevated' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="btn-sunset flex h-9 w-9 items-center justify-center rounded-xl text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-bold leading-tight">Yatra Saathi</div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-saffron-400">
                Private Admin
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

        <div
          className={`mx-3 mt-3 rounded-2xl border px-3 py-2.5 text-[11px] transition ${
            syncStatus === 'server'
              ? 'border-emerald-400/30 bg-emerald-500/12'
              : syncStatus === 'cloud'
                ? 'border-sky-400/30 bg-sky-500/12'
                : 'border-amber-400/30 bg-amber-500/12'
          }`}
        >
          <div
            className={`flex items-center gap-1.5 font-bold ${
              syncStatus === 'server'
                ? 'text-emerald-300'
                : syncStatus === 'cloud'
                  ? 'text-sky-300'
                  : 'text-amber-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                syncStatus === 'server'
                  ? 'animate-pulse bg-emerald-400'
                  : syncStatus === 'cloud'
                    ? 'animate-pulse bg-sky-400'
                    : 'bg-amber-400'
              }`}
            />
            {syncStatus === 'server'
              ? `Cross-Device Live (${connectedClients})`
              : syncStatus === 'cloud'
                ? 'Cloud Endpoint Synced'
                : 'Local Browser Mode'}
          </div>
          <div className="mt-0.5 text-[10px] text-white/65">
            {syncStatus === 'server'
              ? 'Mobile & PC share /api/sync live'
              : syncStatus === 'cloud'
                ? 'Connected to external sync URL'
                : 'Run npm run dev or add Cloud URL'}
          </div>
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
                    ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/10'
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
            className="btn-sunset flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition"
          >
            <Share2 className="h-3.5 w-3.5" /> Share User App
          </button>
          <button
            type="button"
            onClick={onExitToUser}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Switch to User App
          </button>
          <button
            type="button"
            onClick={onLockAndExit}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-semibold text-white/60 transition hover:text-saffron-400"
          >
            <Lock className="h-3 w-3" /> Lock &amp; Hide Console
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-sand-200 bg-white/90 px-4 py-3 backdrop-blur-lg sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="rounded-xl border border-sand-200 p-2 text-ink-900 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-base font-extrabold text-ink-900">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
              <p className="text-[11px] text-ink-600">
                All user actions sync automatically via BroadcastChannel &amp; live state store
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onForceSyncNow();
                onNotify('All user & admin data synchronized!');
              }}
              className="hidden items-center gap-1.5 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-bold text-tealbrand-700 transition hover:bg-tealbrand-50 sm:inline-flex"
            >
              <RefreshCcw className="h-3.5 w-3.5" /> Sync Now
            </button>
            <button
              type="button"
              onClick={onLockAndExit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-tealbrand-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-tealbrand-800"
            >
              <Lock className="h-3.5 w-3.5 text-saffron-400" />
              <span className="hidden sm:inline">Lock &amp; Exit</span>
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
                    sub: `${state.savedDestinationIds.length} bookmarked by users`,
                    accent: 'text-tealbrand-700',
                  },
                  {
                    label: 'AI Satisfaction',
                    val: `${satisfactionPct}%`,
                    sub: `${state.chatLogs.length} synced chat logs`,
                    accent: 'text-emerald-600',
                  },
                  {
                    label: 'Contri Volume Tracked',
                    val: money(totalContriVolume),
                    sub: `${state.contriGroups.length} pools · ${state.trips.length} saved trips`,
                    accent: 'text-saffron-500',
                  },
                  {
                    label: 'Active Travelers',
                    val: state.travelerProfiles.length,
                    sub: `${pendingTipsCount} tips awaiting review`,
                    accent: 'text-ink-900',
                  },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="hover-lift rounded-3xl border border-sand-200 bg-white p-5 shadow-card"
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
                  <p className="text-xs text-ink-600">Synced questions handled across the past week</p>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chatVolumeSeries}>
                        <defs>
                          <linearGradient id="chatGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
                            <stop offset="100%" stopColor="#FF6B2C" stopOpacity={0.04} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#243242" />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9EB0C6' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#9EB0C6' }} />
                        <Tooltip contentStyle={{ backgroundColor: '#111822', borderColor: '#243242', borderRadius: 12, color: '#F5F8FC' }} />
                        <Area
                          type="monotone"
                          dataKey="queries"
                          stroke="#10B981"
                          strokeWidth={2.5}
                          fill="url(#chatGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                  <h3 className="text-sm font-bold text-ink-900">Contri Pool Spend by Trip</h3>
                  <p className="text-xs text-ink-600">Live group expenses synced from user side</p>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={state.contriGroups.map((g) => ({
                          name: g.name.split(' ').slice(0, 2).join(' '),
                          Spent: calculateGroupBalances(g).totalSpent,
                          Budget: g.budgetPool,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#243242" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9EB0C6' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#9EB0C6' }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#111822', borderColor: '#243242', borderRadius: 12, color: '#F5F8FC' }}
                          formatter={(val: number) => money(val)}
                        />
                        <Bar dataKey="Spent" fill="#FF6B2C" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="Budget" fill="#126352" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Latest Synced Events Preview */}
              <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-ink-900">Latest Synced User Activity</h3>
                    <p className="text-xs text-ink-600">
                      Real-time feed of chats, trips, expenses, bookmarks &amp; tips
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('activity')}
                    className="rounded-xl bg-tealbrand-50 px-3 py-1.5 text-xs font-bold text-tealbrand-700 hover:bg-tealbrand-100"
                  >
                    Open Live Sync →
                  </button>
                </div>
                <div className="mt-4 space-y-2">
                  {state.activityFeed.slice(0, 5).map((ev) => (
                    <div
                      key={ev.id}
                      className="hover-glow-row flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-transparent bg-sand-50 px-4 py-2.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className={`rounded-lg px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ${eventToneClass(ev.type)}`}>
                          {ev.type}
                        </span>
                        <span className="truncate font-bold text-ink-900">{ev.title}</span>
                        <span className="hidden truncate text-ink-600 sm:inline">— {ev.detail}</span>
                      </div>
                      <span className="text-[10.5px] font-medium text-ink-400">
                        {ev.actor} · {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* LIVE SYNC, AUTOMATIONS & USER TRIPS TAB */}
          {tab === 'activity' && (
            <div className="space-y-6">
              {/* Automation Controls */}
              <div className="rounded-3xl border border-tealbrand-200 bg-gradient-to-br from-white via-tealbrand-50/40 to-saffron-50/30 p-5 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink-900">
                      <Zap className="h-4 w-4 text-saffron-500" />
                      Sync Automations Engine
                    </h3>
                    <p className="text-xs text-ink-600">
                      Automatically capture, sync, and flag every user submission inside Admin.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyText(buildSyncUrl(state));
                        if (ok) onNotify('Cross-device Sync Link copied! Open it on another device to import.');
                      }}
                      className="btn-indigo inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                    >
                      <Link2 className="h-3.5 w-3.5" /> Copy Sync Link
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onForceSyncNow();
                        onNotify('Forced full sync across all open tabs!');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sand-300 bg-white px-3.5 py-2 text-xs font-bold text-ink-900 hover:bg-sand-50"
                    >
                      <RefreshCcw className="h-3.5 w-3.5 text-tealbrand-700" /> Sync Now
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-white p-3.5 text-xs font-semibold shadow-sm ring-1 ring-sand-200">
                    <span>Real-time Tab Auto-Sync</span>
                    <input
                      type="checkbox"
                      checked={state.automations.autoSyncTabs}
                      onChange={(e) => onUpdateAutomations({ autoSyncTabs: e.target.checked })}
                      className="accent-tealbrand-500"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-white p-3.5 text-xs font-semibold shadow-sm ring-1 ring-sand-200">
                    <span>Auto-Log Bookmarks</span>
                    <input
                      type="checkbox"
                      checked={state.automations.autoLogBookmarks}
                      onChange={(e) => onUpdateAutomations({ autoLogBookmarks: e.target.checked })}
                      className="accent-tealbrand-500"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-white p-3.5 text-xs font-semibold shadow-sm ring-1 ring-sand-200">
                    <span>Auto-Track Travelers</span>
                    <input
                      type="checkbox"
                      checked={state.automations.autoTrackTravelers}
                      onChange={(e) => onUpdateAutomations({ autoTrackTravelers: e.target.checked })}
                      className="accent-tealbrand-500"
                    />
                  </label>
                  <div className="flex items-center justify-between gap-2 rounded-2xl bg-white p-3.5 text-xs font-semibold shadow-sm ring-1 ring-sand-200">
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={state.automations.autoFlagHighExpense}
                        onChange={(e) =>
                          onUpdateAutomations({ autoFlagHighExpense: e.target.checked })
                        }
                        className="accent-saffron-500"
                      />
                      <span>Flag ≥</span>
                    </label>
                    <input
                      type="number"
                      min={1000}
                      step={1000}
                      value={state.automations.highExpenseThreshold}
                      onChange={(e) =>
                        onUpdateAutomations({
                          highExpenseThreshold: Math.max(1000, Number(e.target.value) || 15000),
                        })
                      }
                      className="tabular-nums w-24 rounded-lg border border-sand-200 bg-sand-50 px-2 py-1 text-right text-xs font-bold outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Activity Stream + Travelers */}
              <div className="grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
                <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-ink-900">
                      Live Activity Stream ({filteredActivity.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        onClearActivityFeed();
                        onNotify('Activity feed cleared.', 'info');
                      }}
                      className="text-[11px] font-semibold text-ink-400 hover:text-red-600"
                    >
                      Clear Feed
                    </button>
                  </div>

                  <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
                    {(['all', 'chat', 'contri', 'trip', 'tip', 'bookmark', 'alert', 'feedback'] as const).map(
                      (f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setActFilter(f)}
                          className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold capitalize transition ${
                            actFilter === f
                              ? 'bg-tealbrand-700 text-white'
                              : 'bg-sand-100 text-ink-600 hover:text-ink-900'
                          }`}
                        >
                          {f}
                        </button>
                      )
                    )}
                  </div>

                  <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto pr-1">
                    {filteredActivity.length === 0 ? (
                      <p className="py-8 text-center text-xs text-ink-400">
                        No events captured for this filter yet.
                      </p>
                    ) : (
                      filteredActivity.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-2xl border border-sand-200 bg-sand-50/70 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ${eventToneClass(ev.type)}`}>
                                {ev.type}
                              </span>
                              <span className="text-xs font-bold text-ink-900">{ev.title}</span>
                            </div>
                            <span className="shrink-0 text-[10px] text-ink-400">
                              {new Date(ev.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-ink-600">
                            <strong className="text-tealbrand-700">{ev.actor}:</strong> {ev.detail}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Synced Traveler Profiles + Bookmarks */}
                <div className="space-y-5">
                  <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
                      <Users className="h-4 w-4 text-tealbrand-500" />
                      Synced Travelers ({state.travelerProfiles.length})
                    </h3>
                    <div className="mt-3 space-y-2">
                      {state.travelerProfiles.map((p) => (
                        <div
                          key={p.name}
                          className="flex items-center justify-between rounded-2xl bg-sand-50 px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <div className="font-bold text-ink-900">{p.name}</div>
                            <div className="text-[10.5px] text-ink-400">
                              {p.favoriteDestination ? `Likes ${p.favoriteDestination} · ` : ''}
                              {new Date(p.lastActive).toLocaleDateString()}
                            </div>
                          </div>
                          <span className="rounded-full bg-tealbrand-50 px-2.5 py-0.5 text-[10.5px] font-bold text-tealbrand-700">
                            {p.actionsCount} actions
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
                      <Heart className="h-4 w-4 text-saffron-500" />
                      Bookmarked Destinations
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {state.savedDestinationIds.length === 0 ? (
                        <span className="text-xs text-ink-400">None bookmarked yet.</span>
                      ) : (
                        state.savedDestinationIds.map((id) => {
                          const d = state.destinations.find((x) => x.id === id);
                          return (
                            <span
                              key={id}
                              className="rounded-full bg-saffron-50 px-3 py-1 text-xs font-bold text-saffron-600 ring-1 ring-saffron-200"
                            >
                              {d?.name || id}
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Synced User Trip Plans */}
              <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
                  <CalendarDays className="h-4 w-4 text-tealbrand-500" />
                  Synced User Trip Plans ({state.trips.length})
                </h3>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {state.trips.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-sand-200 bg-sand-50 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-ink-900">{t.title}</h4>
                          <p className="text-xs text-ink-600">
                            {t.destinationName} · {t.days} days · {t.travelers} pax · by{' '}
                            <strong>{t.createdBy || 'Traveler'}</strong>
                          </p>
                        </div>
                        <span className="tabular-nums rounded-xl bg-white px-2.5 py-1 text-xs font-extrabold text-tealbrand-700 ring-1 ring-sand-200">
                          {money(t.budgetTarget)}
                        </span>
                      </div>
                      <div className="mt-2.5 text-[11px] text-ink-600">
                        {t.items.length} scheduled activities · Start: {t.startDate}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* AI BOT STUDIO TAB */}
          {tab === 'bot' && (
            <div className="grid gap-6 xl:grid-cols-[1.2fr_0.9fr]">
              <div className="space-y-5">
                <div className="space-y-4 rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-ink-900">Bot Persona &amp; Behavior</h3>
                      <p className="text-xs text-ink-600">
                        Updates sync immediately to User Chatbot &amp; Live Sandbox.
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
                        className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-sm font-semibold outline-none focus:border-tealbrand-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">Response Tone</label>
                      <select
                        value={state.botConfig.tone}
                        onChange={(e) => onUpdateBotConfig({ tone: e.target.value as BotTone })}
                        className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-sm font-semibold outline-none focus:border-tealbrand-500"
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
                        className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-sm font-semibold outline-none focus:border-tealbrand-500"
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
                        className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-sm font-semibold outline-none focus:border-tealbrand-500"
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
                      className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-xs outline-none focus:border-tealbrand-500"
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
                      className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-xs outline-none focus:border-tealbrand-500"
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
                        className="flex-1 rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2 text-xs outline-none focus:border-tealbrand-500"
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
                        className="btn-indigo rounded-xl px-4 py-2 text-xs font-bold"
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
                      className="btn-sunset inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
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
                <div className="flex items-center justify-between bg-gradient-to-r from-[#060A0F] to-[#0B2B25] px-5 py-4 text-white">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="h-5 w-5 text-saffron-400" />
                    <div>
                      <h3 className="text-sm font-bold">Live Bot Test Sandbox</h3>
                      <p className="text-[11px] text-white/75">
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

                <div className="flex-1 space-y-3 overflow-y-auto bg-sand-50/60 p-4">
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
                      className="rounded-full bg-sand-100 px-2.5 py-1 text-[10px] font-semibold text-ink-600 hover:bg-tealbrand-50 hover:text-tealbrand-700"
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
                    className="flex-1 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-tealbrand-500"
                  />
                  <button
                    type="submit"
                    disabled={!sandboxInput.trim() || sandboxBusy}
                    className="btn-sunset flex h-9 w-9 items-center justify-center rounded-xl disabled:opacity-40"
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
                  placeholder="Search user queries, traveler names or destinations..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  className="w-full max-w-sm rounded-xl border border-sand-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-tealbrand-500"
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
                            {l.travelerName || l.source}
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
                  className="btn-indigo inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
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
                    className="btn-sunset rounded-xl py-2 text-xs font-bold"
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
                          {d.featured ? 'Trending' : 'Standard'}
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

          {/* CONTRI & COMMUNITY MODERATION TAB (with Expense Drill-Down!) */}
          {tab === 'contri' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="text-sm font-bold text-ink-900">
                  Synced Contri Groups ({state.contriGroups.length})
                </h3>
                <div className="mt-4 space-y-3">
                  {state.contriGroups.map((g) => {
                    const stats = calculateGroupBalances(g);
                    const expanded = expandedGroupId === g.id;
                    return (
                      <div key={g.id} className="overflow-hidden rounded-2xl border border-sand-200 bg-sand-50">
                        <button
                          type="button"
                          onClick={() => setExpandedGroupId(expanded ? null : g.id)}
                          className="flex w-full items-center justify-between p-4 text-left transition hover:bg-sand-100/60"
                        >
                          <div>
                            <div className="font-bold text-ink-900">
                              {g.emoji} {g.name}
                            </div>
                            <div className="mt-0.5 text-xs text-ink-600">
                              {g.members.length} members · {g.expenses.length} expenses ·{' '}
                              {stats.transfers.length === 0
                                ? 'All settled'
                                : `${stats.transfers.length} pending transfers`}
                            </div>
                          </div>
                          <span className="tabular-nums text-sm font-extrabold text-tealbrand-700">
                            {money(stats.totalSpent)}
                          </span>
                        </button>
                        {expanded && g.expenses.length > 0 && (
                          <div className="space-y-1.5 border-t border-sand-200 bg-white p-3">
                            {g.expenses.map((exp) => {
                              const flagged =
                                state.automations.autoFlagHighExpense &&
                                exp.amount >= state.automations.highExpenseThreshold;
                              return (
                                <div
                                  key={exp.id}
                                  className="flex items-center justify-between rounded-xl bg-sand-50 px-3 py-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <span className="font-semibold text-ink-900">{exp.title}</span>
                                    {flagged && (
                                      <span className="ml-1.5 rounded bg-red-100 px-1.5 py-0.5 text-[9.5px] font-bold text-red-700">
                                        High Spend
                                      </span>
                                    )}
                                    <div className="text-[10px] text-ink-400">
                                      {exp.category} · {exp.date} · {exp.splitType}
                                    </div>
                                  </div>
                                  <span className="tabular-nums font-bold text-ink-900">
                                    {money(exp.amount)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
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
                              onNotify('Tip approved & synced live!');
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

          {/* SETTINGS & PRIVATE ACCESS TAB */}
          {tab === 'settings' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4 rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="text-sm font-bold text-ink-900">Private Admin Access &amp; Rules</h3>
                <div className="rounded-2xl border border-tealbrand-200 bg-tealbrand-50 p-4 text-xs leading-relaxed text-ink-600">
                  <div className="font-bold text-tealbrand-700">
                    Admin Console is hidden from regular users. Access it anytime via:
                  </div>
                  <ul className="mt-2 space-y-1.5 list-disc pl-4">
                    <li>
                      <strong>Direct URL:</strong>{' '}
                      <code className="rounded bg-white px-1.5 py-0.5 font-bold text-ink-900">/?mode=admin</code> or{' '}
                      <code className="rounded bg-white px-1.5 py-0.5 font-bold text-ink-900">#admin</code>
                    </li>
                    <li>
                      <strong>Keyboard shortcut:</strong>{' '}
                      <code className="rounded bg-white px-1.5 py-0.5 font-bold text-ink-900">Ctrl + Shift + A</code>{' '}
                      (Mac: <code className="rounded bg-white px-1.5 py-0.5 font-bold text-ink-900">Cmd + Shift + A</code>)
                    </li>
                    <li>
                      <strong>Mobile gesture:</strong> Tap the <strong>Yatra Saathi</strong> logo{' '}
                      <strong>5 times quickly</strong>
                    </li>
                  </ul>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-600">
                    Admin Passcode PIN
                  </label>
                  <input
                    value={state.settings.adminPin}
                    onChange={(e) => onUpdateSettings({ adminPin: e.target.value || '1234' })}
                    className="w-40 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-sm font-bold tracking-widest outline-none focus:border-tealbrand-500"
                  />
                </div>
                <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-sand-50 px-4 py-3 text-xs font-semibold">
                  <span>Require PIN when unlocking Admin Console</span>
                  <input
                    type="checkbox"
                    checked={state.settings.requirePin}
                    onChange={(e) => onUpdateSettings({ requirePin: e.target.checked })}
                    className="accent-tealbrand-500"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-sand-50 px-4 py-3 text-xs font-semibold">
                  <span>Auto-approve new Community Tips</span>
                  <input
                    type="checkbox"
                    checked={state.settings.autoApproveTips}
                    onChange={(e) => {
                      onUpdateSettings({ autoApproveTips: e.target.checked });
                      onUpdateAutomations({ autoApproveVerifiedTips: e.target.checked });
                    }}
                    className="accent-tealbrand-500"
                  />
                </label>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-600">
                    Default WhatsApp Share Message
                  </label>
                  <input
                    value={state.settings.defaultShareNote}
                    onChange={(e) => onUpdateSettings({ defaultShareNote: e.target.value })}
                    className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-tealbrand-500"
                  />
                </div>
              </div>

              <div className="space-y-4 rounded-3xl border border-sand-200 bg-white p-5 shadow-card">
                <h3 className="text-sm font-bold text-ink-900">Private Links &amp; Backup Sync</h3>
                <div className="space-y-2.5 text-xs">
                  <div className="rounded-2xl bg-sand-50 p-3">
                    <div className="font-bold text-ink-900">Public User Travel Guide URL</div>
                    <div className="mt-1 flex items-center gap-2">
                      <code className="flex-1 truncate rounded bg-white px-2 py-1 text-tealbrand-700 ring-1 ring-sand-200">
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
                    <div className="font-bold text-ink-900">Private Admin Console URL</div>
                    <div className="mt-1 flex items-center gap-2">
                      <code className="flex-1 truncate rounded bg-white px-2 py-1 text-saffron-600 ring-1 ring-sand-200">
                        {buildAdminAccessLink()}
                      </code>
                      <button
                        type="button"
                        onClick={async () => {
                          await copyText(buildAdminAccessLink());
                          onNotify('Private Admin URL copied!');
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
                    <Download className="h-3.5 w-3.5" /> Export Backup
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-tealbrand-200 bg-tealbrand-50 px-3.5 py-2 text-xs font-bold text-tealbrand-700 hover:bg-tealbrand-100"
                  >
                    <Upload className="h-3.5 w-3.5" /> Import Backup
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      onNotify('Demo data restored to defaults!');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <RefreshCcw className="h-3.5 w-3.5" /> Reset Demo
                  </button>
                </div>

                <div className="rounded-2xl border border-tealbrand-200 bg-tealbrand-50/70 p-3.5 text-[11px] leading-relaxed text-ink-600">
                  <strong className="text-tealbrand-500">Cross-Device Cloud Sync URL (Optional):</strong>{' '}
                  On your local Wi-Fi server (`npm run dev`), mobile &amp; PC sync automatically via{' '}
                  <code>/api/sync</code>. If you deploy publicly on Vercel/Netlify, paste a REST JSON
                  endpoint (e.g. Firebase Realtime DB <code>.json</code> URL) here to sync globally:
                  <div className="mt-2 flex gap-2">
                    <input
                      placeholder="https://your-project-default-rtdb.firebaseio.com/yatra.json"
                      value={cloudDraft}
                      onChange={(e) => setCloudDraft(e.target.value)}
                      className="min-w-0 flex-1 rounded-xl border border-sand-200 bg-sand-50 px-3 py-1.5 text-xs outline-none focus:border-tealbrand-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onSetCloudSyncUrl(cloudDraft);
                        onNotify(cloudDraft.trim() ? 'Cloud Sync URL saved!' : 'Switched back to built-in /api/sync.');
                      }}
                      className="btn-indigo rounded-xl px-3 py-1.5 text-xs font-bold"
                    >
                      Save
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-saffron-100 bg-saffron-50/70 p-3.5 text-[11px] leading-relaxed text-ink-600">
                  <strong className="text-saffron-600">Optional Live LLM API:</strong> The app ships
                  with an enhanced built-in travel AI engine (zero key required). Optionally plug in
                  your own Gemini API key locally in this browser:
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
