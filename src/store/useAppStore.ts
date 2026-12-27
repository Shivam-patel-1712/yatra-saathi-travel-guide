import { useCallback, useEffect, useState } from 'react';
import { SEED_STATE } from '../data/seed';
import {
  AppSettings,
  AppState,
  BotConfig,
  ChatLogEntry,
  ChatMessage,
  CommunityTip,
  ContriGroup,
  Destination,
  KnowledgeBaseEntry,
  TripPlan,
} from '../types';

const STORAGE_KEY = 'yatra_saathi_state_v1';

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...SEED_STATE,
      ...parsed,
      botConfig: { ...SEED_STATE.botConfig, ...(parsed.botConfig || {}) },
      settings: { ...SEED_STATE.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return SEED_STATE;
  }
}

export function useAppStore() {
  const [state, setState] = useState<AppState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota edge case
    }
  }, [state]);

  // Cross-tab sync when someone opens User + Admin in two tabs!
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const next = JSON.parse(e.newValue) as AppState;
          setState(next);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const toggleSaveDestination = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedDestinationIds: prev.savedDestinationIds.includes(id)
        ? prev.savedDestinationIds.filter((x) => x !== id)
        : [...prev.savedDestinationIds, id],
    }));
  }, []);

  const upsertDestination = useCallback((dest: Destination) => {
    setState((prev) => {
      const exists = prev.destinations.some((d) => d.id === dest.id);
      return {
        ...prev,
        destinations: exists
          ? prev.destinations.map((d) => (d.id === dest.id ? dest : d))
          : [dest, ...prev.destinations],
      };
    });
  }, []);

  const deleteDestination = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      destinations: prev.destinations.filter((d) => d.id !== id),
      savedDestinationIds: prev.savedDestinationIds.filter((x) => x !== id),
    }));
  }, []);

  const toggleFeaturedDestination = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      destinations: prev.destinations.map((d) =>
        d.id === id ? { ...d, featured: !d.featured } : d
      ),
    }));
  }, []);

  // Trip Planner
  const upsertTrip = useCallback((trip: TripPlan) => {
    setState((prev) => {
      const exists = prev.trips.some((t) => t.id === trip.id);
      return {
        ...prev,
        trips: exists ? prev.trips.map((t) => (t.id === trip.id ? trip : t)) : [trip, ...prev.trips],
      };
    });
  }, []);

  const deleteTrip = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.filter((t) => t.id !== id),
    }));
  }, []);

  // Contri Groups
  const upsertContriGroup = useCallback((group: ContriGroup) => {
    setState((prev) => {
      const exists = prev.contriGroups.some((g) => g.id === group.id);
      return {
        ...prev,
        contriGroups: exists
          ? prev.contriGroups.map((g) => (g.id === group.id ? group : g))
          : [group, ...prev.contriGroups],
      };
    });
  }, []);

  const deleteContriGroup = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      contriGroups: prev.contriGroups.filter((g) => g.id !== id),
    }));
  }, []);

  // Community Tips
  const addCommunityTip = useCallback((tip: CommunityTip) => {
    setState((prev) => ({
      ...prev,
      communityTips: [tip, ...prev.communityTips],
    }));
  }, []);

  const updateTipStatus = useCallback((id: string, status: CommunityTip['status']) => {
    setState((prev) => ({
      ...prev,
      communityTips: prev.communityTips.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
  }, []);

  const toggleTipFeatured = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      communityTips: prev.communityTips.map((t) =>
        t.id === id ? { ...t, featured: !t.featured } : t
      ),
    }));
  }, []);

  const deleteCommunityTip = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      communityTips: prev.communityTips.filter((t) => t.id !== id),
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
      };
    });
  }, []);

  // Chat Threads & Messages
  const createChatThread = useCallback((title = 'New Travel Chat') => {
    const id = `thread-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      activeThreadId: id,
      chatThreads: [
        {
          id,
          title,
          createdAt: new Date().toISOString(),
          messages: [
            {
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: prev.botConfig.greeting,
              timestamp: new Date().toISOString(),
              suggestions: [
                'Plan a 4 day Goa trip for 4 friends',
                'Budget itinerary for Jaipur in ₹10,000',
                'Compare Manali vs Ladakh',
                'How does the Contri system work?',
              ],
            },
          ],
        },
        ...prev.chatThreads,
      ],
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
              createdAt: new Date().toISOString(),
              messages: [
                {
                  id: `msg-${Date.now()}`,
                  role: 'assistant',
                  content: prev.botConfig.greeting,
                  timestamp: new Date().toISOString(),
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
        return { ...prev, chatThreads: updatedThreads, chatLogs: updatedLogs };
      });
    },
    []
  );

  // Bot Config & KB & Logs
  const updateBotConfig = useCallback((patch: Partial<BotConfig>) => {
    setState((prev) => ({
      ...prev,
      botConfig: { ...prev.botConfig, ...patch },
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
      };
    });
  }, []);

  const deleteKbEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      knowledgeBase: prev.knowledgeBase.filter((k) => k.id !== id),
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
    setState((prev) => ({
      ...prev,
      chatLogs: [log, ...prev.chatLogs].slice(0, 150),
    }));
  }, []);

  const deleteChatLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      chatLogs: prev.chatLogs.filter((l) => l.id !== id),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const importFullState = useCallback((incoming: AppState) => {
    setState({
      ...SEED_STATE,
      ...incoming,
      botConfig: { ...SEED_STATE.botConfig, ...(incoming.botConfig || {}) },
      settings: { ...SEED_STATE.settings, ...(incoming.settings || {}) },
    });
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(SEED_STATE);
  }, []);

  return {
    state,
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
    updateSettings,
    importFullState,
    resetDemoData,
  };
}
