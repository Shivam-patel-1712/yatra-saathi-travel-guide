import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Sparkles,
  CalendarDays,
  Wallet,
  MessageCircleHeart,
  Share2,
} from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import {
  AppMode,
  AppState,
  ChatCardAction,
  ContriGroup,
  Destination,
  TripPlan,
  UserTab,
} from './types';
import { MEMBER_COLORS } from './data/seed';
import { generateBotReply } from './utils/aiEngine';
import { decodePayload } from './utils/share';
import { ExploreView } from './components/ExploreView';
import { ChatView } from './components/ChatView';
import { PlannerView } from './components/PlannerView';
import { ContriView } from './components/ContriView';
import { CommunityView } from './components/CommunityView';
import { DestinationDetailModal } from './components/DestinationDetailModal';
import { ShareHubModal } from './components/ShareHubModal';
import { AdminPinModal } from './components/AdminPinModal';
import { AdminPanel } from './components/AdminPanel';
import { ToastItem, ToastStack } from './components/Toast';

const ADMIN_SESSION_KEY = 'yatra_saathi_admin_session_v1';

function loadAdminSession(): { unlocked: boolean; mode: AppMode } {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return { unlocked: false, mode: 'user' };
    const parsed = JSON.parse(raw) as { unlocked?: boolean; mode?: AppMode };
    return {
      unlocked: Boolean(parsed.unlocked),
      mode: parsed.unlocked && parsed.mode === 'admin' ? 'admin' : 'user',
    };
  } catch {
    return { unlocked: false, mode: 'user' };
  }
}

export default function App() {
  const store = useAppStore();
  const { state } = store;

  const initialAdmin = loadAdminSession();
  const [mode, setMode] = useState<AppMode>(initialAdmin.mode);
  const [userTab, setUserTab] = useState<UserTab>('explore');
  const [adminUnlocked, setAdminUnlocked] = useState(initialAdmin.unlocked);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedDest, setSelectedDest] = useState<Destination | null>(null);
  const [activeContriId, setActiveContriId] = useState<string>(
    state.contriGroups[0]?.id || ''
  );
  const [sharedPreviewGroup, setSharedPreviewGroup] = useState<ContriGroup | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Secret multi-tap logo counter (5 rapid taps -> opens Admin Access!)
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Persist Admin login session across page reloads!
  useEffect(() => {
    try {
      if (adminUnlocked) {
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ unlocked: true, mode }));
      } else {
        localStorage.removeItem(ADMIN_SESSION_KEY);
      }
    } catch {
      // ignore
    }
  }, [adminUnlocked, mode]);

  const openAdminGate = useCallback(() => {
    if (adminUnlocked || !state.settings.requirePin) {
      setAdminUnlocked(true);
      setMode('admin');
    } else {
      setShowPinModal(true);
    }
  }, [adminUnlocked, state.settings.requirePin]);

  // Secret keyboard shortcut: Ctrl+Shift+A (or Cmd+Shift+A)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        openAdminGate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openAdminGate]);

  // Handle discreet URL routes & share/sync payloads on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlMode = params.get('mode');
    const urlView = params.get('view') as UserTab | null;
    const urlDest = params.get('dest');
    const hash = window.location.hash;

    if (
      urlMode === 'admin' ||
      hash === '#admin' ||
      window.location.pathname.endsWith('/admin')
    ) {
      if (adminUnlocked || !state.settings.requirePin) {
        setAdminUnlocked(true);
        setMode('admin');
      } else {
        setShowPinModal(true);
      }
    }

    if (urlView && ['explore', 'chat', 'planner', 'contri', 'community'].includes(urlView)) {
      setUserTab(urlView);
    }

    if (urlDest) {
      const found = state.destinations.find((d) => d.id === urlDest);
      if (found) setSelectedDest(found);
    }

    if (hash.startsWith('#shared-contri=')) {
      const decoded = decodePayload<ContriGroup>(hash.slice('#shared-contri='.length));
      if (decoded && decoded.name && Array.isArray(decoded.members)) {
        setSharedPreviewGroup(decoded);
        setUserTab('contri');
        notify(`Loaded shared Contri snapshot: ${decoded.name}`, 'info');
      }
    } else if (hash.startsWith('#shared-trip=')) {
      const decoded = decodePayload<TripPlan>(hash.slice('#shared-trip='.length));
      if (decoded && decoded.title && Array.isArray(decoded.items)) {
        store.upsertTrip({ ...decoded, id: decoded.id || `trip-${Date.now()}` });
        setUserTab('planner');
        notify(`Imported shared trip: ${decoded.title}!`);
      }
    } else if (hash.startsWith('#sync-state=')) {
      const decoded = decodePayload<Partial<AppState>>(hash.slice('#sync-state='.length));
      if (decoded) {
        store.importFullState(decoded);
        window.history.replaceState(null, '', `${window.location.pathname}?mode=admin`);
        notify('Synced data from link successfully!', 'success');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogoClick = () => {
    setUserTab('explore');
    tapCountRef.current += 1;
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      openAdminGate();
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 2400);
  };

  const handleSendChat = async (query: string, explicitThreadId?: string, variant?: number) => {
    const threadId = explicitThreadId || state.activeThreadId || store.createChatThread();
    const currentThread = state.chatThreads.find((t) => t.id === threadId);
    const recentHistory = currentThread ? currentThread.messages.slice(-6) : [];
    const shouldRename =
      currentThread && currentThread.messages.filter((m) => m.role === 'user').length === 0;

    if (!variant) {
      store.appendChatMessage(
        threadId,
        {
          id: `msg-${Date.now()}-u`,
          role: 'user',
          content: query,
          timestamp: new Date().toISOString(),
          source: 'user',
        },
        shouldRename ? query.slice(0, 32) : undefined
      );
    }

    setIsTyping(true);
    await new Promise((resolve) => setTimeout(resolve, 440));

    const res = await generateBotReply({
      query,
      destinations: state.destinations,
      botConfig: state.botConfig,
      knowledgeBase: state.knowledgeBase,
      source: 'user',
      recentHistory,
      variant,
    });

    if (res.matchedKbId) store.incrementKbHit(res.matchedKbId);
    store.appendChatMessage(threadId, res.message);
    store.addChatLog({
      id: `log-${Date.now()}`,
      query,
      responsePreview: res.message.content.slice(0, 140),
      detectedDestination: res.detectedDestination,
      travelerName: state.activeTravelerName,
      timestamp: new Date().toISOString(),
      feedback: null,
      flagged: Boolean(res.message.flagged),
      source: 'user',
      matchedKb: res.matchedKbQuestion,
    });
    setIsTyping(false);
  };

  const jumpToChatWithPrompt = async (prompt: string) => {
    setMode('user');
    setUserTab('chat');
    setSelectedDest(null);
    await handleSendChat(prompt, state.activeThreadId);
  };

  const handleSaveItineraryCard = (card: ChatCardAction) => {
    const dest = state.destinations.find((d) => d.id === card.destinationId);
    const trip: TripPlan = {
      id: `trip-${Date.now()}`,
      title: card.title || `${dest?.name || 'Custom'} Trip`,
      destinationId: dest?.id,
      destinationName: dest?.name || 'India',
      days: card.days || 3,
      travelers: card.travelers || 2,
      startDate: new Date().toISOString().slice(0, 10),
      budgetTarget: card.estimatedTotal || 20000,
      createdBy: state.activeTravelerName,
      createdAt: new Date().toISOString(),
      items: (card.itineraryItems || []).flatMap((day) => [
        {
          id: `it-${Date.now()}-${day.day}-m`,
          day: day.day,
          slot: 'Morning' as const,
          title: day.morning,
          notes: '',
          estimatedCost: Math.round((dest?.avgCostPerDay || 2500) * 0.35 * (card.travelers || 2)),
        },
        {
          id: `it-${Date.now()}-${day.day}-a`,
          day: day.day,
          slot: 'Afternoon' as const,
          title: day.afternoon,
          notes: '',
          estimatedCost: Math.round((dest?.avgCostPerDay || 2500) * 0.3 * (card.travelers || 2)),
        },
        {
          id: `it-${Date.now()}-${day.day}-e`,
          day: day.day,
          slot: 'Evening' as const,
          title: day.evening,
          notes: '',
          estimatedCost: Math.round((dest?.avgCostPerDay || 2500) * 0.35 * (card.travelers || 2)),
        },
      ]),
    };
    store.upsertTrip(trip);
    setUserTab('planner');
    notify(`Saved "${trip.title}" to Trip Planner!`);
  };

  const handleStartContriFromCard = (card: ChatCardAction) => {
    const dest = state.destinations.find((d) => d.id === card.destinationId);
    const count = Math.min(8, Math.max(2, card.travelers || 3));
    const names = [state.activeTravelerName || 'You', 'Aarav', 'Ananya', 'Rohan', 'Meera', 'Kabir', 'Diya', 'Ishaan'].slice(
      0,
      count
    );
    const group: ContriGroup = {
      id: `contri-${Date.now()}`,
      name: card.title || `${dest?.name || 'Trip'} Squad`,
      destinationName: dest?.name || 'India',
      emoji: dest?.category === 'Beach' ? '🏖️' : dest?.category === 'Mountains' ? '🏔️' : '✈️',
      budgetPool: card.estimatedTotal || 25000,
      createdAt: new Date().toISOString(),
      members: names.map((name, i) => ({
        id: `m-${Date.now()}-${i}`,
        name,
        color: MEMBER_COLORS[i % MEMBER_COLORS.length],
      })),
      expenses: [],
      settlements: [],
    };
    store.upsertContriGroup(group);
    setActiveContriId(group.id);
    setUserTab('contri');
    notify(`Created Contri group "${group.name}"!`);
  };

  const handleAddDestToPlanner = (d: Destination) => {
    handleSaveItineraryCard({
      type: 'itinerary',
      destinationId: d.id,
      title: `${d.name} Escape`,
      days: d.idealDays,
      travelers: 2,
      estimatedTotal: d.avgCostPerDay * d.idealDays * 2,
      itineraryItems: d.sampleItinerary,
    });
    setSelectedDest(null);
  };

  const handleCreateContriFromDest = (d: Destination) => {
    handleStartContriFromCard({
      type: 'budget',
      destinationId: d.id,
      title: `${d.name} Squad`,
      days: d.idealDays,
      travelers: 4,
      estimatedTotal: d.avgCostPerDay * d.idealDays * 4,
    });
    setSelectedDest(null);
  };

  const handleImportSharedContri = (g: ContriGroup) => {
    const imported = { ...g, id: `contri-${Date.now()}` };
    store.upsertContriGroup(imported);
    setActiveContriId(imported.id);
    setSharedPreviewGroup(null);
    window.history.replaceState(null, '', `${window.location.pathname}?view=contri`);
    notify(`Saved "${imported.name}" to your Contri groups!`);
  };

  // RENDER ADMIN CONTROL PANEL (only reachable via secret URL, Ctrl+Shift+A, or 5x logo tap)
  if (mode === 'admin') {
    return (
      <>
        <AdminPanel
          state={state}
          syncStatus={store.syncStatus}
          connectedClients={store.connectedClients}
          onSetCloudSyncUrl={store.setCloudSyncUrl}
          onExitToUser={() => setMode('user')}
          onLockAndExit={() => {
            setAdminUnlocked(false);
            setMode('user');
            localStorage.removeItem(ADMIN_SESSION_KEY);
            window.history.replaceState(null, '', window.location.pathname);
            notify('Admin Console locked.', 'info');
          }}
          onOpenShareHub={() => setShowShareModal(true)}
          onUpdateBotConfig={store.updateBotConfig}
          onUpsertKb={store.upsertKbEntry}
          onDeleteKb={store.deleteKbEntry}
          onIncrementKbHit={store.incrementKbHit}
          onAddChatLog={store.addChatLog}
          onDeleteChatLog={store.deleteChatLog}
          onClearActivityFeed={store.clearActivityFeed}
          onUpdateAutomations={store.updateAutomations}
          onForceSyncNow={store.forceSyncNow}
          onImportState={store.importFullState}
          onUpsertDestination={store.upsertDestination}
          onDeleteDestination={store.deleteDestination}
          onToggleFeaturedDest={store.toggleFeaturedDestination}
          onUpdateTipStatus={store.updateTipStatus}
          onToggleTipFeatured={store.toggleTipFeatured}
          onDeleteTip={store.deleteCommunityTip}
          onUpdateSettings={store.updateSettings}
          onResetDemo={store.resetDemoData}
          onNotify={notify}
        />
        <ShareHubModal
          open={showShareModal}
          onClose={() => setShowShareModal(false)}
          contriGroups={state.contriGroups}
          activeContriId={activeContriId}
          currency={state.botConfig.currency}
          usdRate={state.botConfig.usdRate}
          shareNote={state.settings.defaultShareNote}
          onNotify={notify}
        />
        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const navTabs: { id: UserTab; label: string; icon: React.ElementType }[] = [
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'chat', label: 'AI Guide', icon: Sparkles },
    { id: 'planner', label: 'Planner', icon: CalendarDays },
    { id: 'contri', label: 'Contri Split', icon: Wallet },
    { id: 'community', label: 'Tips', icon: MessageCircleHeart },
  ];

  // RENDER CLEAN PUBLIC USER APP (NO ADMIN BUTTONS ANYWHERE!)
  return (
    <div className="flex min-h-screen flex-col">
      {/* Sleek Glass Header */}
      <header className="sticky top-0 z-30 border-b border-sand-200/80 bg-[#0B1017]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Logo (5 rapid taps opens private Admin access) */}
          <button
            type="button"
            onClick={handleLogoClick}
            className="group flex select-none items-center gap-2.5 text-left transition hover:scale-[1.02]"
          >
            <div className="btn-indigo flex h-10 w-10 items-center justify-center rounded-2xl transition group-hover:rotate-6">
              <Compass className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="font-display text-lg font-bold tracking-tight text-ink-900">
                Yatra Saathi
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-tealbrand-500">
                AI Travel &amp; Contri
              </div>
            </div>
          </button>

          {/* Desktop Floating Nav Dock */}
          <nav className="hidden items-center gap-1 rounded-2xl border border-sand-200 bg-sand-100/90 p-1 shadow-card md:flex">
            {navTabs.map((t) => {
              const Icon = t.icon;
              const active = userTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setUserTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all duration-200 ${
                    active
                      ? 'btn-indigo'
                      : 'text-ink-600 hover:-translate-y-0.5 hover:bg-sand-200/70 hover:text-ink-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </nav>

          {/* Right Quick Actions (Only Share — Admin is hidden!) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="btn-sunset inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-12">
        {userTab === 'explore' && (
          <ExploreView
            destinations={state.destinations}
            savedIds={state.savedDestinationIds}
            currency={state.botConfig.currency}
            usdRate={state.botConfig.usdRate}
            advisoryBanner={state.botConfig.advisoryBanner}
            onSelectDestination={setSelectedDest}
            onToggleSave={store.toggleSaveDestination}
            onAskAi={jumpToChatWithPrompt}
            onOpenContri={() => setUserTab('contri')}
            onOpenShare={() => setShowShareModal(true)}
          />
        )}

        {userTab === 'chat' && (
          <ChatView
            threads={state.chatThreads}
            activeThreadId={state.activeThreadId}
            destinations={state.destinations}
            botConfig={state.botConfig}
            knowledgeBase={state.knowledgeBase}
            travelerName={state.activeTravelerName}
            onChangeTravelerName={store.setActiveTravelerName}
            onSelectThread={store.setActiveThread}
            onNewThread={() => store.createChatThread()}
            onDeleteThread={store.deleteChatThread}
            onSendMessage={handleSendChat}
            isTyping={isTyping}
            onFeedback={store.setMessageFeedback}
            onOpenDestination={setSelectedDest}
            onSaveItineraryCard={handleSaveItineraryCard}
            onStartContriCard={handleStartContriFromCard}
            onNotify={notify}
          />
        )}

        {userTab === 'planner' && (
          <PlannerView
            trips={state.trips}
            currency={state.botConfig.currency}
            usdRate={state.botConfig.usdRate}
            onUpsertTrip={store.upsertTrip}
            onDeleteTrip={store.deleteTrip}
            onOpenContriForTrip={(trip) => {
              if (trip.linkedContriId && state.contriGroups.some((g) => g.id === trip.linkedContriId)) {
                setActiveContriId(trip.linkedContriId);
              } else {
                handleStartContriFromCard({
                  type: 'budget',
                  destinationId: trip.destinationId,
                  title: `${trip.title} Contri`,
                  days: trip.days,
                  travelers: trip.travelers,
                  estimatedTotal: trip.budgetTarget,
                });
              }
              setUserTab('contri');
            }}
            onAskAiForTrip={(trip) =>
              jumpToChatWithPrompt(
                `Improve my ${trip.days} day ${trip.destinationName} itinerary for ${trip.travelers} travelers with food & hidden gems`
              )
            }
            onNotify={notify}
          />
        )}

        {userTab === 'contri' && (
          <ContriView
            groups={state.contriGroups}
            activeGroupId={activeContriId}
            currency={state.botConfig.currency}
            usdRate={state.botConfig.usdRate}
            sharedPreviewGroup={sharedPreviewGroup}
            onSelectGroup={setActiveContriId}
            onUpsertGroup={store.upsertContriGroup}
            onDeleteGroup={store.deleteContriGroup}
            onDismissSharedPreview={() => {
              setSharedPreviewGroup(null);
              window.history.replaceState(null, '', `${window.location.pathname}?view=contri`);
            }}
            onImportSharedPreview={handleImportSharedContri}
            onNotify={notify}
          />
        )}

        {userTab === 'community' && (
          <CommunityView
            tips={state.communityTips}
            destinations={state.destinations}
            upvotedIds={state.upvotedTipIds}
            autoApprove={state.settings.autoApproveTips || state.automations.autoApproveVerifiedTips}
            onAddTip={store.addCommunityTip}
            onToggleUpvote={store.toggleUpvoteTip}
            onNotify={notify}
          />
        )}
      </main>

      {/* Clean Public Footer (no admin link!) */}
      <footer className="hidden border-t border-sand-200/80 bg-white/70 py-6 backdrop-blur md:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-ink-600">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-bold text-ink-900">Yatra Saathi</span>
            <span>· Your AI Travel Guide, Trip Planner &amp; Group Contri Companion</span>
          </div>
          <div className="flex items-center gap-5 font-semibold">
            <button type="button" onClick={() => setUserTab('explore')} className="hover:text-tealbrand-700">
              Explore
            </button>
            <button type="button" onClick={() => setUserTab('chat')} className="hover:text-tealbrand-700">
              AI Guide
            </button>
            <button type="button" onClick={() => setUserTab('contri')} className="hover:text-tealbrand-700">
              Contri Split
            </button>
            <button type="button" onClick={() => setShowShareModal(true)} className="text-saffron-500 hover:underline">
              Share App
            </button>
          </div>
        </div>
      </footer>

      {/* Floating AI Chat Launcher */}
      {userTab !== 'chat' && (
        <button
          type="button"
          onClick={() => setUserTab('chat')}
          className="btn-sunset animate-floatSlow fixed bottom-20 right-4 z-30 inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-bold transition md:bottom-6 md:right-6"
        >
          <Sparkles className="h-4 w-4" />
          Ask {state.botConfig.name}
        </button>
      )}

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-sand-200 bg-white/95 px-2 py-2 backdrop-blur-lg md:hidden">
        {navTabs.map((t) => {
          const Icon = t.icon;
          const active = userTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setUserTab(t.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-bold transition ${
                active ? 'text-tealbrand-700' : 'text-ink-400'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-saffron-500' : ''}`} />
              {t.label.replace(' Split', '')}
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <DestinationDetailModal
        destination={selectedDest}
        isSaved={selectedDest ? state.savedDestinationIds.includes(selectedDest.id) : false}
        tips={state.communityTips}
        currency={state.botConfig.currency}
        usdRate={state.botConfig.usdRate}
        onClose={() => setSelectedDest(null)}
        onToggleSave={store.toggleSaveDestination}
        onAskAi={(d) => jumpToChatWithPrompt(`Plan a ${d.idealDays} day ${d.name} trip with food & hidden gems`)}
        onAddToPlanner={handleAddDestToPlanner}
        onCreateContri={handleCreateContriFromDest}
        onNotify={notify}
      />

      <ShareHubModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        contriGroups={state.contriGroups}
        activeContriId={activeContriId}
        currency={state.botConfig.currency}
        usdRate={state.botConfig.usdRate}
        shareNote={state.settings.defaultShareNote}
        onNotify={notify}
      />

      <AdminPinModal
        open={showPinModal}
        expectedPin={state.settings.adminPin}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => {
          setShowPinModal(false);
          setAdminUnlocked(true);
          setMode('admin');
          notify('Welcome to Yatra Saathi Private Admin Console!');
        }}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
