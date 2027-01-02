export type AppMode = 'user' | 'admin';
export type UserTab = 'explore' | 'chat' | 'planner' | 'contri' | 'community';
export type AdminTab = 'overview' | 'bot' | 'logs' | 'activity' | 'destinations' | 'contri' | 'settings';

export type DestinationCategory =
  | 'Beach'
  | 'Mountains'
  | 'Heritage'
  | 'Backwaters'
  | 'Adventure'
  | 'Spiritual';

export interface SampleDay {
  day: number;
  title: string;
  morning: string;
  afternoon: string;
  evening: string;
}

export interface Destination {
  id: string;
  name: string;
  region: string;
  country: string;
  tagline: string;
  description: string;
  category: DestinationCategory;
  tags: string[];
  rating: number;
  reviewsCount: number;
  avgCostPerDay: number; // INR
  idealDays: number;
  bestMonths: string;
  image: string;
  featured: boolean;
  highlights: string[];
  foodMustTry: string[];
  gettingThere: string;
  safetyTip: string;
  hiddenGem: string;
  budgetBreakdown: {
    stay: number;
    food: number;
    transport: number;
    activities: number;
  };
  sampleItinerary: SampleDay[];
}

export interface ItineraryItem {
  id: string;
  day: number;
  slot: 'Morning' | 'Afternoon' | 'Evening' | 'Stay';
  title: string;
  notes: string;
  estimatedCost: number;
}

export interface TripPlan {
  id: string;
  title: string;
  destinationId?: string;
  destinationName: string;
  days: number;
  travelers: number;
  startDate: string;
  budgetTarget: number;
  items: ItineraryItem[];
  linkedContriId?: string;
  createdBy?: string;
  createdAt: string;
}

export type ExpenseCategory =
  | 'Transport'
  | 'Stay'
  | 'Food & Drinks'
  | 'Activities'
  | 'Shopping'
  | 'Misc';

export type SplitType = 'equal' | 'exact' | 'percentage';

export interface ContriMember {
  id: string;
  name: string;
  color: string;
  upiId?: string;
}

export interface ExpenseSplit {
  memberId: string;
  amount: number; // INR resolved share
  percentage?: number;
}

export interface ContriExpense {
  id: string;
  title: string;
  amount: number;
  paidBy: string; // memberId
  category: ExpenseCategory;
  date: string;
  splitType: SplitType;
  splits: ExpenseSplit[];
  notes?: string;
}

export interface ContriSettlementRecord {
  id: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  date: string;
  note?: string;
}

export interface ContriGroup {
  id: string;
  name: string;
  destinationName: string;
  emoji: string;
  budgetPool: number;
  createdAt: string;
  members: ContriMember[];
  expenses: ContriExpense[];
  settlements: ContriSettlementRecord[];
}

export interface CommunityTip {
  id: string;
  authorName: string;
  destinationId?: string;
  destinationName: string;
  category: 'Hidden Gem' | 'Budget Hack' | 'Food Spot' | 'Safety Tip' | 'Route Tip';
  title: string;
  content: string;
  upvotes: number;
  status: 'approved' | 'pending' | 'rejected';
  featured: boolean;
  createdAt: string;
}

export interface ChatCardAction {
  type: 'destination' | 'itinerary' | 'budget';
  destinationId?: string;
  title?: string;
  days?: number;
  estimatedTotal?: number;
  travelers?: number;
  itineraryItems?: SampleDay[];
  budgetSplit?: {
    stay: number;
    food: number;
    transport: number;
    activities: number;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  cards?: ChatCardAction[];
  suggestions?: string[];
  feedback?: 'up' | 'down' | null;
  source?: 'user' | 'admin-sandbox';
  flagged?: boolean;
  matchedRule?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  createdAt: string;
  messages: ChatMessage[];
}

export interface KnowledgeBaseEntry {
  id: string;
  keywords: string[];
  question: string;
  answer: string;
  active: boolean;
  hits: number;
}

export type BotTone = 'friendly' | 'luxury' | 'backpacker' | 'concise';

export interface BotConfig {
  name: string;
  tagline: string;
  greeting: string;
  tone: BotTone;
  currency: 'INR' | 'USD';
  usdRate: number;
  detailLevel: 'short' | 'balanced' | 'detailed';
  advisoryBanner: string;
  systemPrompt: string;
  blockedKeywords: string[];
  maintenanceMode: boolean;
  enableExternalApi: boolean;
  externalApiKey: string;
  externalApiEndpoint: string;
}

export interface ChatLogEntry {
  id: string;
  query: string;
  responsePreview: string;
  detectedDestination?: string;
  travelerName?: string;
  timestamp: string;
  feedback?: 'up' | 'down' | null;
  flagged: boolean;
  source: 'user' | 'admin-sandbox';
  matchedKb?: string;
}

export type ActivityEventType =
  | 'chat'
  | 'trip'
  | 'contri'
  | 'tip'
  | 'bookmark'
  | 'feedback'
  | 'alert'
  | 'admin'
  | 'sync';

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  actor: string;
  title: string;
  detail: string;
  timestamp: string;
  severity?: 'info' | 'success' | 'warning';
}

export interface TravelerProfile {
  name: string;
  lastActive: string;
  actionsCount: number;
  favoriteDestination?: string;
}

export interface AutomationConfig {
  autoSyncTabs: boolean;
  autoFlagHighExpense: boolean;
  highExpenseThreshold: number;
  autoLogBookmarks: boolean;
  autoApproveVerifiedTips: boolean;
  autoTrackTravelers: boolean;
}

export interface AppSettings {
  adminPin: string;
  requirePin: boolean;
  autoApproveTips: boolean;
  defaultShareNote: string;
}

export interface AppState {
  destinations: Destination[];
  trips: TripPlan[];
  contriGroups: ContriGroup[];
  communityTips: CommunityTip[];
  chatThreads: ChatThread[];
  activeThreadId: string;
  botConfig: BotConfig;
  knowledgeBase: KnowledgeBaseEntry[];
  chatLogs: ChatLogEntry[];
  savedDestinationIds: string[];
  upvotedTipIds: string[];
  activeTravelerName: string;
  travelerProfiles: TravelerProfile[];
  activityFeed: ActivityEvent[];
  automations: AutomationConfig;
  lastSyncedAt: string;
  syncVersion?: number;
  cloudSyncUrl?: string;
  settings: AppSettings;
}
