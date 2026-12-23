import type { UserRole, Permission } from '@vybeme/config';

export type VerificationStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
export type AccountStatus = 'ACTIVE' | 'RESTRICTED' | 'SUSPENDED' | 'DELETED';
export type CallStatus = 'INITIATED' | 'RINGING' | 'CONNECTED' | 'RECONNECTING' | 'ENDED' | 'REJECTED' | 'MISSED' | 'INSUFFICIENT_BALANCE';
export type StreamStatus = 'SCHEDULED' | 'LIVE' | 'ENDED' | 'TERMINATED';
export type PkBattleStatus = 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'DECLINED';
export type WithdrawalStatus = 'PENDING' | 'APPROVED' | 'PROCESSING' | 'PAID' | 'REJECTED';
export type ReportStatus = 'OPEN' | 'IN_REVIEW' | 'ACTIONED' | 'DISMISSED' | 'APPEALED';
export type PaymentStatus = 'PENDING' | 'VERIFIED' | 'FAILED' | 'REFUNDED';
export type PaymentProvider = 'DEV_SANDBOX' | 'RAZORPAY' | 'CASHFREE' | 'APPLE_IAP' | 'GOOGLE_PLAY';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    mode?: string;
    requestId?: string;
  };
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface SafeUserProfile {
  id: string;
  email?: string;
  displayName: string;
  handle: string;
  avatarUrl: string;
  coverUrl?: string;
  bio: string;
  age: number;
  gender: string;
  country: string;
  cityLabel: string; // Coarse city/region only — never exact GPS coordinates
  languages: string[];
  interests: string[];
  role: UserRole;
  isVerified: boolean;
  verificationStatus: VerificationStatus;
  isOnline: boolean;
  lastActiveAt: string;
  isCreator: boolean;
  creatorLevel?: number;
  creatorRatePerMin?: number;
  followersCount: number;
  followingCount: number;
  profileCompleteness: number;
  accountStatus: AccountStatus;
  onboardingCompleted: boolean;
  agencyId?: string | null;
}

export interface AuthSession {
  user: SafeUserProfile;
  permissions: Permission[];
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  walletSummary: WalletSummary;
}

export interface WalletSummary {
  coins: number;
  diamonds: number;
  creatorEarningsInr: number;
  promotionalCredits: number;
  pendingRewardsInr: number;
  withdrawableBalanceInr: number;
  updatedAt: string;
}

export interface LedgerEntry {
  id: string;
  walletId: string;
  userId: string;
  type:
    | 'RECHARGE'
    | 'GIFT_SENT'
    | 'GIFT_RECEIVED'
    | 'CALL_DEBIT'
    | 'CALL_EARNING'
    | 'AGENCY_COMMISSION'
    | 'WITHDRAWAL_HOLD'
    | 'WITHDRAWAL_PAID'
    | 'WITHDRAWAL_REFUND'
    | 'PROMO_CREDIT'
    | 'REFUND';
  currency: 'COINS' | 'DIAMONDS' | 'INR';
  amount: number; // positive credit, negative debit
  balanceAfter: number;
  referenceId: string;
  idempotencyKey: string;
  description: string;
  createdAt: string;
}

export interface GiftItem {
  id: string;
  name: string;
  category: string;
  icon: string;
  animationType: 'sparkle' | 'heart_burst' | 'rose_rain' | 'comet' | 'crown_glow' | 'fireworks';
  priceCoins: number;
  rewardDiamonds: number;
  isAnimated: boolean;
  isActive: boolean;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface MatchCandidate {
  user: SafeUserProfile;
  compatibilityScore: number;
  sharedInterests: string[];
  sharedLanguages: string[];
  matchReason: string;
}

export interface VideoCallSession {
  id: string;
  callerId: string;
  calleeId: string;
  caller: SafeUserProfile;
  callee: SafeUserProfile;
  roomName: string;
  status: CallStatus;
  ratePerMinuteCoins: number;
  billedMinutes: number;
  totalCoinsCharged: number;
  startedAt?: string;
  endedAt?: string;
  durationSeconds: number;
  livekitUrl?: string;
  mediaMode: 'livekit' | 'webrtc-dev-preview';
}

export interface LiveStream {
  id: string;
  hostId: string;
  host: SafeUserProfile;
  title: string;
  category: string;
  coverUrl: string;
  status: StreamStatus;
  viewerCount: number;
  likesCount: number;
  giftsCoinsTotal: number;
  tags: string[];
  startedAt: string;
  activePkBattleId?: string | null;
}

export interface PkBattle {
  id: string;
  streamAId: string;
  streamBId: string;
  hostA: SafeUserProfile;
  hostB: SafeUserProfile;
  scoreA: number;
  scoreB: number;
  status: PkBattleStatus;
  durationSeconds: number;
  endsAt: string;
  winnerId?: string | null;
}

export interface PartyRoomSeat {
  seatNumber: number;
  userId: string | null;
  user?: SafeUserProfile | null;
  isMuted: boolean;
  isSpeaking: boolean;
  isLocked: boolean;
}

export interface PartyRoom {
  id: string;
  hostId: string;
  host: SafeUserProfile;
  title: string;
  description: string;
  coverUrl: string;
  isPrivate: boolean;
  category: string;
  capacity: number;
  participantCount: number;
  seats: PartyRoomSeat[];
  pendingMicRequests: { userId: string; displayName: string; avatarUrl: string }[];
  activeGame?: string | null;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  type: 'TEXT' | 'IMAGE' | 'STICKER' | 'GIFT' | 'SYSTEM';
  content: string;
  mediaUrl?: string;
  giftMeta?: { giftName: string; icon: string; priceCoins: number };
  status: 'SENT' | 'DELIVERED' | 'READ';
  translatedText?: string;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  peer: SafeUserProfile;
  lastMessage?: ChatMessage;
  unreadCount: number;
  updatedAt: string;
}

export interface FeedComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  createdAt: string;
  replies: {
    id: string;
    authorName: string;
    authorAvatar: string;
    content: string;
    createdAt: string;
  }[];
}

export interface FeedPost {
  id: string;
  authorId: string;
  author: SafeUserProfile;
  caption: string;
  mediaUrl?: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'TEXT';
  hashtags: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  likedByMe: boolean;
  createdAt: string;
  comments?: FeedComment[];
}

export interface WS_EVENTS_MAP {
  'presence:update': { userId: string; isOnline: boolean; lastActiveAt: string };
  'match:found': { matchId: string; candidate: MatchCandidate };
  'match:cancelled': { matchId: string };
  'call:incoming': VideoCallSession;
  'call:state': { callId: string; status: CallStatus; billedMinutes: number; totalCoinsCharged: number };
  'call:signal': { callId: string; fromUserId: string; signalType: string; payload: unknown };
  'call:message': { callId: string; message: ChatMessage };
  'chat:message': ChatMessage;
  'chat:typing': { conversationId: string; userId: string; isTyping: boolean };
  'chat:read': { conversationId: string; userId: string };
  'live:comment': { streamId: string; id: string; userId: string; userName: string; text: string; createdAt: string };
  'live:like': { streamId: string; likesCount: number };
  'live:viewers': { streamId: string; viewerCount: number };
  'live:pk_update': PkBattle;
  'gift:received': {
    contextType: 'CALL' | 'STREAM' | 'PARTY' | 'CHAT';
    contextId: string;
    senderName: string;
    recipientId: string;
    recipientName: string;
    gift: GiftItem;
    createdAt: string;
  };
  'party:update': PartyRoom;
  'party:chat': { roomId: string; id: string; userName: string; text: string; createdAt: string };
  'notification:new': { id: string; title: string; body: string; category: string; createdAt: string };
}
