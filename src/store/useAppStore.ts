import { useCallback, useEffect, useRef, useState } from 'react';
import { SEED_STATE } from '../data/seed';
import {
  ActivityEvent,
  ActivityEventType,
  AppSettings,
  AppState,
  AutomationConfig,
  BotConfig,
  ChatLogEntry,
  ChatMessage,
  CommunityTip,
  ContriGroup,
  Destination,
  KnowledgeBaseEntry,
  TripPlan,
} from '../types';

const STORAGE_KEY = 'yatra_saathi_state_v3';
const SYNC_CHANNEL_NAME = 'yatra_saathi_live_sync';
const CLOUD_URL_KEY = 'yatra_saathi_cloud_sync_url';

export type SyncStatus = 'connecting' | 'server' | 'cloud' | 'local';

function nowIso() {
  return new Date().toISOString();
}

function makeEvent(
  type: ActivityEventType,
  actor: string,
  title: string,
  detail: string,
  severity: ActivityEvent['severity'] = 'info'
): ActivityEvent {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    actor: actor || 'Traveler',
    title,
    detail,
    timestamp: nowIso(),
    severity,
  };
}

function touchTraveler(
  profiles: AppState['travelerProfiles'],
  name: string,
  favoriteDestination?: string
): AppState['travelerProfiles'] {
  const clean = (name || 'Traveler').trim();
  const idx = profiles.findIndex((p) => p.name.toLowerCase() === clean.toLowerCase());
  if (idx >= 0) {
    const existing = profiles[idx];
    const updated = {
      ...existing,
      lastActive: nowIso(),
      actionsCount: existing.actionsCount + 1,
      favoriteDestination: favoriteDestination || existing.favoriteDestination,
    };
    const next = [...profiles];
    next[idx] = updated;
    return next.sort((a, b) => b.lastActive.localeCompare(a.lastActive));
  }
  return [
    {
      name: clean,
      lastActive: nowIso(),
      actionsCount: 1,
      favoriteDestination,
    },
    ...profiles,
  ].slice(0, 40);
}

function normalizeState(parsed: Partial<AppState> | null | undefined): AppState {
  if (!parsed) return SEED_STATE;
  return {
    ...SEED_STATE,
    ...parsed,
    botConfig: { ...SEED_STATE.botConfig, ...(parsed.botConfig || {}) },
    settings: { ...SEED_STATE.settings, ...(parsed.settings || {}) },
    automations: { ...SEED_STATE.automations, ...(parsed.automations || {}) },
    travelerProfiles: Array.isArray(parsed.travelerProfiles)
      ? parsed.travelerProfiles
      : SEED_STATE.travelerProfiles,
    activityFeed: Array.isArray(parsed.activityFeed)
      ? parsed.activityFeed
      : SEED_STATE.activityFeed,
    lastSyncedAt: parsed.lastSyncedAt || nowIso(),
  };
}

function loadLocalState(): AppState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('yatra_saathi_state_v2') ||
      localStorage.getItem('yatra_saathi_state_v1');
    if (!raw) return SEED_STATE;
    const normalized = normalizeState(JSON.parse(raw) as Partial<AppState>);
    const savedCloud = localStorage.getItem(CLOUD_URL_KEY) || '';
    if (savedCloud && !normalized.cloudSyncUrl) normalized.cloudSyncUrl = savedCloud;
    return normalized;
  } catch {
    return SEED_STATE;
  }
}

export function useAppStore() {
  const [state, setState] = useState<AppState>(loadLocalState);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [connectedClients, setConnectedClients] = useState<number>(1);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const skipBroadcastRef = useRef(false);
  const skipServerPushRef = useRef(false);
  const hasHydratedFromServerRef = useRef(false);
  const pushTimerRef = useRef<number | null>(null);
  const knownVersionRef = useRef<number>(state.syncVersion || 0);
  const stateRef = useRef<AppState>(state);
  stateRef.current = state;

  const getActiveEndpoint = useCallback((cloudUrl?: string) => {
    const url = (cloudUrl ?? stateRef.current.cloudSyncUrl ?? '').trim();
    if (url) return { mode: 'cloud' as const, url };
    return { mode: 'server' as const, url: '/api/sync' };
  }, []);

  const pullFromServer = useCallback(
    async (silent = true) => {
      const { mode, url } = getActiveEndpoint();
      try {
        const res = await fetch(url, { method: 'GET', cache: 'no-store' });
        if (!res.ok) throw new Error('sync unavailable');
        const payload = await res.json();
        const remoteState: Partial<AppState> | null =
          mode === 'cloud'
            ? (payload?.state || payload)
            : payload?.state || null;

        if (typeof payload?.clients === 'number') {
          setConnectedClients(Math.max(1, payload.clients));
        }

        if (remoteState && typeof remoteState === 'object' && Array.isArray(remoteState.destinations)) {
          const remoteVer = typeof remoteState.syncVersion === 'number' ? remoteState.syncVersion : 0;
          if (!hasHydratedFromServerRef.current || remoteVer > knownVersionRef.current) {
            knownVersionRef.current = remoteVer;
            skipBroadcastRef.current = true;
            skipServerPushRef.current = true;
            setState((prev) => ({
              ...normalizeState(remoteState),
              // Keep this device's own traveler name and open chat thread smoothly
              activeTravelerName: prev.activeTravelerName || remoteState.activeTravelerName || 'Traveler',
              cloudSyncUrl: prev.cloudSyncUrl || remoteState.cloudSyncUrl || '',
            }));
          }
        } else if (!hasHydratedFromServerRef.current && mode === 'server') {
          // Server DB is empty on first boot: seed it with current state!
          const seedRes = await fetch('/api/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ state: stateRef.current }),
          });
          if (seedRes.ok) {
            const seeded = await seedRes.json();
            if (typeof seeded?.syncVersion === 'number') {
              knownVersionRef.current = seeded.syncVersion;
            }
          }
        }

        hasHydratedFromServerRef.current = true;
        setSyncStatus(mode);
        return true;
      } catch {
        hasHydratedFromServerRef.current = true;
        if (!silent) setSyncStatus('local');
        else setSyncStatus((cur) => (cur === 'connecting' ? 'local' : cur));
        return false;
      }
    },
    [getActiveEndpoint]
  );

  const pushToServer = useCallback(
    async (snapshot: AppState) => {
      const { mode, url } = getActiveEndpoint(snapshot.cloudSyncUrl);
      try {
        const body =
          mode === 'cloud'
            ? JSON.stringify({ ...snapshot, lastSyncedAt: nowIso() })
            : JSON.stringify({ state: snapshot });
        const method = mode === 'cloud' ? 'PUT' : 'POST';
        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body,
        });
        if (!res.ok) throw new Error('push failed');
        const result = await res.json().catch(() => ({}));
        if (typeof result?.syncVersion === 'number') {
          knownVersionRef.current = result.syncVersion;
        }
        if (typeof result?.clients === 'number') {
          setConnectedClients(Math.max(1, result.clients));
        }
        setSyncStatus(mode);
      } catch {
        setSyncStatus('local');
      }
    },
    [getActiveEndpoint]
  );

  // Initial cross-device hydration + live SSE listener + lightweight fallback poll
  useEffect(() => {
    pullFromServer(true);

    let es: EventSource | null = null;
    if (typeof EventSource !== 'undefined' && !stateRef.current.cloudSyncUrl) {
      try {
        es = new EventSource('/api/sync/events');
        es.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data) as { type?: string; syncVersion?: number };
            if (msg.type === 'SYNC_UPDATE') {
              const ver = typeof msg.syncVersion === 'number' ? msg.syncVersion : 0;
              if (ver > knownVersionRef.current) {
                pullFromServer(true);
              }
            }
          } catch {
            // ignore ping
          }
        };
        es.onerror = () => {
          // Graceful fallback to polling below
        };
      } catch {
        // ignore
      }
    }

    // Reliable fallback poll every 3s so even mobile networks that buffer SSE stay live!
    const poll = window.setInterval(() => {
      pullFromServer(true);
    }, 3000);

    return () => {
      if (es) es.close();
      window.clearInterval(poll);
    };
  }, [pullFromServer]);

  // Same-browser tab-to-tab instant sync via BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channelRef.current = ch;
    ch.onmessage = (event) => {
      const incoming = event.data as { type?: string; state?: AppState };
      if (incoming?.type === 'STATE_SYNC' && incoming.state) {
        skipBroadcastRef.current = true;
        skipServerPushRef.current = true;
        setState(normalizeState(incoming.state));
      }
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, []);

  // Persist locally, broadcast to tabs, AND push to cross-device sync server!
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (state.cloudSyncUrl !== undefined) {
        localStorage.setItem(CLOUD_URL_KEY, state.cloudSyncUrl);
      }
    } catch {
      // ignore storage quota edge case
    }

    if (skipBroadcastRef.current) {
      skipBroadcastRef.current = false;
    } else if (state.automations.autoSyncTabs && channelRef.current) {
      try {
        channelRef.current.postMessage({ type: 'STATE_SYNC', state });
      } catch {
        // ignore
      }
    }

    if (skipServerPushRef.current) {
      skipServerPushRef.current = false;
      return;
    }

    if (!hasHydratedFromServerRef.current) return;

    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(() => {
      pushToServer(state);
    }, 180);
  }, [state, pushToServer]);

  // Fallback cross-tab storage event
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          skipBroadcastRef.current = true;
          skipServerPushRef.current = true;
          setState(normalizeState(JSON.parse(e.newValue) as AppState));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const setActiveTravelerName = useCallback((name: string) => {
    const clean = name.trim() || 'Traveler';
    setState((prev) => ({
      ...prev,
      activeTravelerName: clean,
      travelerProfiles: prev.automations.autoTrackTravelers
        ? touchTraveler(prev.travelerProfiles, clean)
        : prev.travelerProfiles,
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const setCloudSyncUrl = useCallback((url: string) => {
    const clean = url.trim();
    localStorage.setItem(CLOUD_URL_KEY, clean);
    setState((prev) => ({ ...prev, cloudSyncUrl: clean, lastSyncedAt: nowIso() }));
  }, []);

  const toggleSaveDestination = useCallback((id: string) => {
    setState((prev) => {
      const dest = prev.destinations.find((d) => d.id === id);
      const isAdding = !prev.savedDestinationIds.includes(id);
      const nextSaved = isAdding
        ? [...prev.savedDestinationIds, id]
        : prev.savedDestinationIds.filter((x) => x !== id);
      const nextFeed =
        prev.automations.autoLogBookmarks && dest
          ? [
              makeEvent(
                'bookmark',
                prev.activeTravelerName,
                isAdding ? `Saved ${dest.name}` : `Removed ${dest.name}`,
                `${dest.region} · ${dest.category}`,
                'info'
              ),
              ...prev.activityFeed,
            ].slice(0, 120)
          : prev.activityFeed;
      return {
        ...prev,
        savedDestinationIds: nextSaved,
        activityFeed: nextFeed,
        travelerProfiles: prev.automations.autoTrackTravelers
          ? touchTraveler(prev.travelerProfiles, prev.activeTravelerName, isAdding ? dest?.name : undefined)
          : prev.travelerProfiles,
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const upsertDestination = useCallback((dest: Destination) => {
    setState((prev) => {
      const exists = prev.destinations.some((d) => d.id === dest.id);
      return {
        ...prev,
        destinations: exists
          ? prev.destinations.map((d) => (d.id === dest.id ? dest : d))
          : [dest, ...prev.destinations],
        activityFeed: [
          makeEvent(
            'admin',
            'Admin',
            exists ? `Updated destination: ${dest.name}` : `Published destination: ${dest.name}`,
            `${dest.category} · ₹${dest.avgCostPerDay}/day`,
            'success'
          ),
          ...prev.activityFeed,
        ].slice(0, 120),
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const deleteDestination = useCallback((id: string) => {
    setState((prev) => {
      const dest = prev.destinations.find((d) => d.id === id);
      return {
        ...prev,
        destinations: prev.destinations.filter((d) => d.id !== id),
        savedDestinationIds: prev.savedDestinationIds.filter((x) => x !== id),
        activityFeed: [
          makeEvent('admin', 'Admin', `Removed destination: ${dest?.name || id}`, 'Synced across devices', 'warning'),
          ...prev.activityFeed,
        ].slice(0, 120),
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const toggleFeaturedDestination = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      destinations: prev.destinations.map((d) =>
        d.id === id ? { ...d, featured: !d.featured } : d
      ),
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const upsertTrip = useCallback((trip: TripPlan) => {
    setState((prev) => {
      const exists = prev.trips.some((t) => t.id === trip.id);
      const actor = trip.createdBy || prev.activeTravelerName;
      const enriched = { ...trip, createdBy: actor };
      return {
        ...prev,
        trips: exists
          ? prev.trips.map((t) => (t.id === trip.id ? enriched : t))
          : [enriched, ...prev.trips],
        activityFeed: [
          makeEvent(
            'trip',
            actor,
            exists ? `Updated itinerary: ${trip.title}` : `Created trip plan: ${trip.title}`,
            `${trip.destinationName} · ${trip.days} days · ${trip.travelers} travelers · ${trip.items.length} activities`,
            'success'
          ),
          ...prev.activityFeed,
        ].slice(0, 120),
        travelerProfiles: prev.automations.autoTrackTravelers
          ? touchTraveler(prev.travelerProfiles, actor, trip.destinationName)
          : prev.travelerProfiles,
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const deleteTrip = useCallback((id: string) => {
    setState((prev) => {
      const t = prev.trips.find((x) => x.id === id);
      return {
        ...prev,
        trips: prev.trips.filter((x) => x.id !== id),
        activityFeed: [
          makeEvent('trip', prev.activeTravelerName, `Deleted trip plan: ${t?.title || id}`, 'Synced across devices', 'warning'),
          ...prev.activityFeed,
        ].slice(0, 120),
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const upsertContriGroup = useCallback((group: ContriGroup) => {
    setState((prev) => {
      const oldGroup = prev.contriGroups.find((g) => g.id === group.id);
      const isNew = !oldGroup;
      const newEvents: ActivityEvent[] = [];

      if (isNew) {
        newEvents.push(
          makeEvent(
            'contri',
            prev.activeTravelerName,
            `New Contri group: ${group.emoji} ${group.name}`,
            `${group.members.length} members · Budget pool ₹${group.budgetPool.toLocaleString('en-IN')}`,
            'success'
          )
        );
      } else if (group.expenses.length > oldGroup.expenses.length) {
        const added = group.expenses[0];
        newEvents.push(
          makeEvent(
            'contri',
            prev.activeTravelerName,
            `Expense added in ${group.name}`,
            `${added.title} — ₹${added.amount.toLocaleString('en-IN')} (${added.category})`,
            'info'
          )
        );
        if (
          prev.automations.autoFlagHighExpense &&
          added.amount >= prev.automations.highExpenseThreshold
        ) {
          newEvents.unshift(
            makeEvent(
              'alert',
              'Automation',
              `High-spend expense flagged in ${group.name}`,
              `${added.title} (₹${added.amount.toLocaleString('en-IN')}) crossed threshold ₹${prev.automations.highExpenseThreshold.toLocaleString('en-IN')}`,
              'warning'
            )
          );
        }
      } else if (group.settlements.length > oldGroup.settlements.length) {
        const s = group.settlements[0];
        const from = group.members.find((m) => m.id === s.fromMemberId)?.name || 'Member';
        const to = group.members.find((m) => m.id === s.toMemberId)?.name || 'Member';
        newEvents.push(
          makeEvent(
            'contri',
            from,
            `Settlement completed in ${group.name}`,
            `${from} settled ₹${s.amount.toLocaleString('en-IN')} with ${to}`,
            'success'
          )
        );
      } else if (group.members.length > oldGroup.members.length) {
        const newest = group.members[group.members.length - 1];
        newEvents.push(
          makeEvent(
            'contri',
            prev.activeTravelerName,
            `Member joined ${group.name}`,
            `${newest.name} added to squad`,
            'info'
          )
        );
      }

      return {
        ...prev,
        contriGroups: !isNew
          ? prev.contriGroups.map((g) => (g.id === group.id ? group : g))
          : [group, ...prev.contriGroups],
        activityFeed: [...newEvents, ...prev.activityFeed].slice(0, 120),
        travelerProfiles: prev.automations.autoTrackTravelers
          ? touchTraveler(prev.travelerProfiles, prev.activeTravelerName, group.destinationName)
          : prev.travelerProfiles,
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const deleteContriGroup = useCallback((id: string) => {
    setState((prev) => {
      const g = prev.contriGroups.find((x) => x.id === id);
      return {
        ...prev,
        contriGroups: prev.contriGroups.filter((x) => x.id !== id),
        activityFeed: [
          makeEvent('contri', prev.activeTravelerName, `Deleted Contri group: ${g?.name || id}`, 'Synced across devices', 'warning'),
          ...prev.activityFeed,
        ].slice(0, 120),
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const addCommunityTip = useCallback((tip: CommunityTip) => {
    setState((prev) => {
      const auto = prev.settings.autoApproveTips || prev.automations.autoApproveVerifiedTips;
      const finalTip: CommunityTip = { ...tip, status: auto ? 'approved' : 'pending' };
      return {
        ...prev,
        communityTips: [finalTip, ...prev.communityTips],
        activityFeed: [
          makeEvent(
            'tip',
            tip.authorName,
            auto ? `Auto-published tip: ${tip.title}` : `New tip awaiting review: ${tip.title}`,
            `${tip.destinationName} · ${tip.category}`,
            auto ? 'success' : 'warning'
          ),
          ...prev.activityFeed,
        ].slice(0, 120),
        travelerProfiles: prev.automations.autoTrackTravelers
          ? touchTraveler(prev.travelerProfiles, tip.authorName, tip.destinationName)
          : prev.travelerProfiles,
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const updateTipStatus = useCallback((id: string, status: CommunityTip['status']) => {
    setState((prev) => {
      const tip = prev.communityTips.find((t) => t.id === id);
      return {
        ...prev,
        communityTips: prev.communityTips.map((t) => (t.id === id ? { ...t, status } : t)),
        activityFeed: [
          makeEvent(
            'admin',
            'Admin',
            `Tip ${status}: ${tip?.title || id}`,
            'Synced live across all devices',
            status === 'approved' ? 'success' : 'warning'
          ),
          ...prev.activityFeed,
        ].slice(0, 120),
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const toggleTipFeatured = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      communityTips: prev.communityTips.map((t) =>
        t.id === id ? { ...t, featured: !t.featured } : t
      ),
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const deleteCommunityTip = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      communityTips: prev.communityTips.filter((t) => t.id !== id),
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const toggleUpvoteTip = useCallback((id: string) => {
    setState((prev) => {
      const already = prev.upvotedTipIds.includes(id);
      return {
        ...prev,
        upvotedTipIds: already
          ? prev.upvotedTipIds.filter((x) => x !== id)
          : [...prev.upvotedTipIds, id],
        communityTips: prev.communityTips.map((t) =>
          t.id === id ? { ...t, upvotes: Math.max(0, t.upvotes + (already ? -1 : 1)) } : t
        ),
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const createChatThread = useCallback((title = 'New Travel Chat') => {
    const id = `thread-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      activeThreadId: id,
      chatThreads: [
        {
          id,
          title,
          createdAt: nowIso(),
          messages: [
            {
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: prev.botConfig.greeting,
              timestamp: nowIso(),
              suggestions: [
                'Plan a 4 day Goa trip for 4 friends',
                'Budget itinerary for Jaipur under ₹10,000',
                'Compare Manali vs Ladakh',
                'Suggest a romantic weekend getaway',
              ],
            },
          ],
        },
        ...prev.chatThreads,
      ],
      lastSyncedAt: nowIso(),
    }));
    return id;
  }, []);

  const setActiveThread = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeThreadId: id }));
  }, []);

  const deleteChatThread = useCallback((id: string) => {
    setState((prev) => {
      const remaining = prev.chatThreads.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const freshId = `thread-${Date.now()}`;
        return {
          ...prev,
          activeThreadId: freshId,
          chatThreads: [
            {
              id: freshId,
              title: 'New Travel Chat',
              createdAt: nowIso(),
              messages: [
                {
                  id: `msg-${Date.now()}`,
                  role: 'assistant',
                  content: prev.botConfig.greeting,
                  timestamp: nowIso(),
                  suggestions: [
                    'Plan a 4 day Goa trip for 4 friends',
                    'Best budget destination under ₹10,000',
                    'How does the Contri system work?',
                  ],
                },
              ],
            },
          ],
        };
      }
      return {
        ...prev,
        chatThreads: remaining,
        activeThreadId: prev.activeThreadId === id ? remaining[0].id : prev.activeThreadId,
      };
    });
  }, []);

  const appendChatMessage = useCallback((threadId: string, msg: ChatMessage, newTitle?: string) => {
    setState((prev) => ({
      ...prev,
      chatThreads: prev.chatThreads.map((t) =>
        t.id === threadId
          ? {
              ...t,
              title: newTitle || t.title,
              messages: [...t.messages, msg],
            }
          : t
      ),
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const setMessageFeedback = useCallback(
    (threadId: string, msgId: string, feedback: 'up' | 'down') => {
      setState((prev) => {
        let queryText = '';
        const updatedThreads = prev.chatThreads.map((t) => {
          if (t.id !== threadId) return t;
          const idx = t.messages.findIndex((m) => m.id === msgId);
          if (idx > 0 && t.messages[idx - 1].role === 'user') {
            queryText = t.messages[idx - 1].content;
          }
          return {
            ...t,
            messages: t.messages.map((m) => (m.id === msgId ? { ...m, feedback } : m)),
          };
        });
        const updatedLogs = queryText
          ? prev.chatLogs.map((l) => (l.query === queryText ? { ...l, feedback } : l))
          : prev.chatLogs;
        return {
          ...prev,
          chatThreads: updatedThreads,
          chatLogs: updatedLogs,
          activityFeed: [
            makeEvent(
              'feedback',
              prev.activeTravelerName,
              feedback === 'up' ? 'Positive AI rating 👍' : 'Negative AI rating 👎',
              queryText ? `Query: "${queryText.slice(0, 70)}"` : 'Rated an AI reply',
              feedback === 'up' ? 'success' : 'warning'
            ),
            ...prev.activityFeed,
          ].slice(0, 120),
          lastSyncedAt: nowIso(),
        };
      });
    },
    []
  );

  const updateBotConfig = useCallback((patch: Partial<BotConfig>) => {
    setState((prev) => ({
      ...prev,
      botConfig: { ...prev.botConfig, ...patch },
      activityFeed: [
        makeEvent('admin', 'Admin', 'AI Bot config updated', `Keys changed: ${Object.keys(patch).join(', ')}`, 'info'),
        ...prev.activityFeed,
      ].slice(0, 120),
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const upsertKbEntry = useCallback((entry: KnowledgeBaseEntry) => {
    setState((prev) => {
      const exists = prev.knowledgeBase.some((k) => k.id === entry.id);
      return {
        ...prev,
        knowledgeBase: exists
          ? prev.knowledgeBase.map((k) => (k.id === entry.id ? entry : k))
          : [entry, ...prev.knowledgeBase],
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const deleteKbEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      knowledgeBase: prev.knowledgeBase.filter((k) => k.id !== id),
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const incrementKbHit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      knowledgeBase: prev.knowledgeBase.map((k) =>
        k.id === id ? { ...k, hits: k.hits + 1 } : k
      ),
    }));
  }, []);

  const addChatLog = useCallback((log: ChatLogEntry) => {
    setState((prev) => {
      const actor =
        log.travelerName || (log.source === 'admin-sandbox' ? 'Admin Sandbox' : prev.activeTravelerName);
      const enrichedLog = { ...log, travelerName: actor };
      return {
        ...prev,
        chatLogs: [enrichedLog, ...prev.chatLogs].slice(0, 200),
        activityFeed: [
          makeEvent(
            log.flagged ? 'alert' : 'chat',
            actor,
            log.flagged ? 'Flagged AI prompt intercepted' : 'AI chat message synced',
            log.detectedDestination
              ? `"${log.query.slice(0, 60)}" · Detected: ${log.detectedDestination}`
              : `"${log.query.slice(0, 75)}"`,
            log.flagged ? 'warning' : 'info'
          ),
          ...prev.activityFeed,
        ].slice(0, 120),
        travelerProfiles:
          log.source === 'user' && prev.automations.autoTrackTravelers
            ? touchTraveler(prev.travelerProfiles, actor, log.detectedDestination)
            : prev.travelerProfiles,
        lastSyncedAt: nowIso(),
      };
    });
  }, []);

  const deleteChatLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      chatLogs: prev.chatLogs.filter((l) => l.id !== id),
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const clearActivityFeed = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activityFeed: [makeEvent('sync', 'Admin', 'Activity feed cleared', 'Sync stream reset cleanly', 'info')],
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const updateAutomations = useCallback((patch: Partial<AutomationConfig>) => {
    setState((prev) => ({
      ...prev,
      automations: { ...prev.automations, ...patch },
      activityFeed: [
        makeEvent('sync', 'Admin', 'Automation rules updated', `Updated: ${Object.keys(patch).join(', ')}`, 'success'),
        ...prev.activityFeed,
      ].slice(0, 120),
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const forceSyncNow = useCallback(async () => {
    await pullFromServer(false);
    await pushToServer(stateRef.current);
    setState((prev) => ({
      ...prev,
      lastSyncedAt: nowIso(),
      activityFeed: [
        makeEvent(
          'sync',
          'System',
          'Cross-device sync refreshed',
          `${prev.trips.length} trips, ${prev.contriGroups.length} Contri groups, ${prev.chatLogs.length} logs synced`,
          'success'
        ),
        ...prev.activityFeed,
      ].slice(0, 120),
    }));
  }, [pullFromServer, pushToServer]);

  const importFullState = useCallback((incoming: Partial<AppState>) => {
    setState((prev) => ({
      ...normalizeState({ ...prev, ...incoming }),
      activityFeed: [
        makeEvent('sync', 'Admin', 'State backup synced & imported', 'All devices refreshed', 'success'),
        ...(incoming.activityFeed || prev.activityFeed),
      ].slice(0, 120),
      lastSyncedAt: nowIso(),
    }));
  }, []);

  const resetDemoData = useCallback(async () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('yatra_saathi_state_v2');
    localStorage.removeItem('yatra_saathi_state_v1');
    try {
      await fetch('/api/sync', { method: 'DELETE' });
    } catch {
      // ignore if static host
    }
    setState({ ...SEED_STATE, lastSyncedAt: nowIso() });
  }, []);

  return {
    state,
    syncStatus,
    connectedClients,
    setActiveTravelerName,
    setCloudSyncUrl,
    toggleSaveDestination,
    upsertDestination,
    deleteDestination,
    toggleFeaturedDestination,
    upsertTrip,
    deleteTrip,
    upsertContriGroup,
    deleteContriGroup,
    addCommunityTip,
    updateTipStatus,
    toggleTipFeatured,
    deleteCommunityTip,
    toggleUpvoteTip,
    createChatThread,
    setActiveThread,
    deleteChatThread,
    appendChatMessage,
    setMessageFeedback,
    updateBotConfig,
    upsertKbEntry,
    deleteKbEntry,
    incrementKbHit,
    addChatLog,
    deleteChatLog,
    clearActivityFeed,
    updateAutomations,
    updateSettings,
    forceSyncNow,
    importFullState,
    resetDemoData,
  };
}
