import * as crypto from 'node:crypto';
import { Pool } from 'pg';
import type { UserRole } from '@vybeme/config';
import type {
  AccountStatus,
  CallStatus,
  ChatMessage,
  FeedComment,
  GiftItem,
  LedgerEntry,
  PaymentProvider,
  PaymentStatus,
  PkBattleStatus,
  ReportStatus,
  SafeUserProfile,
  StreamStatus,
  VerificationStatus,
  WalletSummary,
  WithdrawalStatus,
} from '@vybeme/types';
import { hashPassword } from './auth-crypto';

export interface StoredUser {
  id: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: UserRole;
  accountStatus: AccountStatus;
  dateOfBirth: string;
  acceptedTermsAt: string;
  onboardingCompleted: boolean;
  isOnline: boolean;
  lastActiveAt: string;
  agencyId: string | null;
  displayName: string;
  handle: string;
  avatarUrl: string;
  coverUrl?: string;
  bio: string;
  gender: string;
  lookingFor: string[];
  country: string;
  cityLabel: string;
  locationConsent: boolean;
  languages: string[];
  interests: string[];
  isVerified: boolean;
  verificationStatus: VerificationStatus;
  isCreator: boolean;
  creatorLevel: number;
  creatorRatePerMin: number;
  profileCompleteness: number;
  autoTranslate: boolean;
  showOnlineStatus: boolean;
  createdAt: string;
}

export interface StoredWallet extends WalletSummary {
  id: string;
  userId: string;
}

export interface DatabaseState {
  users: StoredUser[];
  sessions: { id: string; userId: string; refreshTokenHash: string; userAgent: string; ipAddress: string; revoked: boolean; expiresAt: string; createdAt: string }[];
  wallets: StoredWallet[];
  ledgerEntries: LedgerEntry[];
  gifts: GiftItem[];
  giftTransactions: { id: string; giftId: string; senderId: string; recipientId: string; contextType: 'CALL' | 'STREAM' | 'PARTY' | 'CHAT'; contextId: string; coinsSpent: number; diamondsEarned: number; idempotencyKey: string; createdAt: string }[];
  payments: { id: string; userId: string; packageId: string; provider: PaymentProvider; providerOrderId: string; providerPaymentId?: string; amountInr: number; coins: number; status: PaymentStatus; webhookVerified: boolean; createdAt: string }[];
  withdrawals: { id: string; userId: string; amountInr: number; method: 'UPI' | 'BANK_TRANSFER'; accountLabel: string; status: WithdrawalStatus; reviewedBy?: string; reviewedAt?: string; createdAt: string }[];
  calls: { id: string; roomName: string; callerId: string; calleeId: string; status: CallStatus; ratePerMinuteCoins: number; billedMinutes: number; totalCoinsCharged: number; startedAt?: string; endedAt?: string; rating?: number; feedback?: string; createdAt: string }[];
  streams: { id: string; hostId: string; title: string; category: string; coverUrl: string; tags: string[]; status: StreamStatus; viewerCount: number; likesCount: number; giftsCoinsTotal: number; startedAt: string; endedAt?: string; activePkBattleId: string | null; comments: { id: string; userId: string; userName: string; text: string; createdAt: string }[]; moderators: string[] }[];
  pkBattles: { id: string; streamAId: string; streamBId: string; hostAId: string; hostBId: string; scoreA: number; scoreB: number; status: PkBattleStatus; durationSeconds: number; endsAt: string; winnerId: string | null }[];
  partyRooms: { id: string; hostId: string; title: string; description: string; coverUrl: string; isPrivate: boolean; category: string; capacity: number; participantIds: string[]; seats: { seatNumber: number; userId: string | null; isMuted: boolean; isSpeaking: boolean; isLocked: boolean }[]; pendingMicRequests: string[]; activeGame: string | null; messages: { id: string; userId: string; userName: string; text: string; createdAt: string }[]; createdAt: string }[];
  conversations: { id: string; userAId: string; userBId: string; updatedAt: string; messages: ChatMessage[] }[];
  posts: { id: string; authorId: string; caption: string; mediaUrl?: string; mediaType: 'IMAGE' | 'VIDEO' | 'TEXT'; hashtags: string[]; likeUserIds: string[]; sharesCount: number; comments: FeedComment[]; deleted: boolean; createdAt: string }[];
  follows: { followerId: string; followingId: string }[];
  blocks: { blockerId: string; blockedId: string }[];
  matchQueue: string[];
  agencies: { id: string; name: string; slug: string; ownerId: string; description: string; verified: boolean; commissionRate: number; hostRecords: { hostUserId: string; status: 'PENDING' | 'APPROVED' | 'REJECTED'; joinedAt: string }[]; managerIds: string[]; commissions: { id: string; hostUserId: string; sourceId: string; amountInr: number; createdAt: string }[]; createdAt: string }[];
  reports: { id: string; reporterId: string; targetUserId?: string; targetContentType: string; targetContentId?: string; reason: string; details: string; status: ReportStatus; appealNote?: string; createdAt: string; actions: { moderatorId: string; actionType: string; notes: string; createdAt: string }[] }[];
  notifications: { id: string; userId: string; category: string; title: string; body: string; isRead: boolean; createdAt: string }[];
  tickets: { id: string; name: string; email: string; topic: string; message: string; status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED'; createdAt: string }[];
  auditLogs: { id: string; actorId: string; domain: 'AUTH' | 'MODERATION' | 'FINANCE' | 'CONFIG' | 'AGENCY'; action: string; targetId?: string; metadata?: Record<string, unknown>; createdAt: string }[];
  otps: { identifier: string; code: string; expiresAt: number }[];
  platformConfig: { maintenanceMode: boolean; defaultCallCoinsPerMinute: number; platformCommissionRate: number; minWithdrawalInr: number; aiModerationEnabled: boolean; registrationOpen: boolean };
  cmsPages: { slug: string; title: string; updatedAt: string; summary: string }[];
}

export function calcAge(dobIso: string): number {
  const d = new Date(dobIso);
  if (Number.isNaN(d.getTime())) return 24;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

function buildSeedState(): DatabaseState {
  const now = Date.now();
  const iso = (offsetMin = 0) => new Date(now + offsetMin * 60_000).toISOString();
  const demoPass = hashPassword('Vybeme@2026');
  const agencyId = 'ag-velvet-001';
  const agency2Id = 'ag-lumina-002';

  const users: StoredUser[] = [
    {
      id: 'u-elena',
      email: 'elena@vybeme.app',
      passwordHash: demoPass,
      role: 'CREATOR',
      accountStatus: 'ACTIVE',
      dateOfBirth: '1999-05-14',
      acceptedTermsAt: iso(-10000),
      onboardingCompleted: true,
      isOnline: true,
      lastActiveAt: iso(-1),
      agencyId,
      displayName: 'Elena Vance',
      handle: 'elenavance',
      avatarUrl: '/images/portrait-elena.jpg',
      coverUrl: '/images/feed-nightlife.jpg',
      bio: 'Creative director, vinyl collector & late-night rooftop dreamer. Always up for honest conversations.',
      gender: 'Woman',
      lookingFor: ['Men', 'Women'],
      country: 'Italy',
      cityLabel: 'Milan, IT',
      locationConsent: true,
      languages: ['English', 'Italian', 'French'],
      interests: ['Music & Vinyl', 'Late-Night Cinema', 'Art & Galleries', 'Travel & Cities', 'Specialty Coffee'],
      isVerified: true,
      verificationStatus: 'VERIFIED',
      isCreator: true,
      creatorLevel: 4,
      creatorRatePerMin: 60,
      profileCompleteness: 98,
      autoTranslate: true,
      showOnlineStatus: true,
      createdAt: iso(-40000),
    },
    {
      id: 'u-marcus',
      email: 'marcus@vybeme.app',
      passwordHash: demoPass,
      role: 'USER',
      accountStatus: 'ACTIVE',
      dateOfBirth: '1996-11-02',
      acceptedTermsAt: iso(-9000),
      onboardingCompleted: true,
      isOnline: true,
      lastActiveAt: iso(-2),
      agencyId: null,
      displayName: 'Marcus Sterling',
      handle: 'marcus_s',
      avatarUrl: '/images/portrait-marcus.jpg',
      coverUrl: '/images/hero-bg.jpg',
      bio: 'Architect by day, jazz lounge explorer by night. Seeking someone who loves spontaneous city walks.',
      gender: 'Man',
      lookingFor: ['Women'],
      country: 'United Kingdom',
      cityLabel: 'London, UK',
      locationConsent: true,
      languages: ['English', 'Spanish'],
      interests: ['Architecture', 'Travel & Cities', 'Specialty Coffee', 'Photography', 'Late-Night Cinema'],
      isVerified: true,
      verificationStatus: 'VERIFIED',
      isCreator: false,
      creatorLevel: 1,
      creatorRatePerMin: 40,
      profileCompleteness: 94,
      autoTranslate: true,
      showOnlineStatus: true,
      createdAt: iso(-30000),
    },
    {
      id: 'u-julian',
      email: 'julian@vybeme.app',
      passwordHash: demoPass,
      role: 'CREATOR',
      accountStatus: 'ACTIVE',
      dateOfBirth: '1997-03-22',
      acceptedTermsAt: iso(-8000),
      onboardingCompleted: true,
      isOnline: true,
      lastActiveAt: iso(0),
      agencyId,
      displayName: 'Julian Moreau',
      handle: 'julianlive',
      avatarUrl: '/images/portrait-julian.jpg',
      coverUrl: '/images/live-acoustic.jpg',
      bio: 'Acoustic songwriter hosting midnight live requests and cozy group jam sessions every night.',
      gender: 'Man',
      lookingFor: ['Women', 'Non-binary'],
      country: 'France',
      cityLabel: 'Paris, FR',
      locationConsent: true,
      languages: ['English', 'French', 'Spanish'],
      interests: ['Live Acoustic', 'Music & Vinyl', 'Books & Poetry', 'Culinary Arts'],
      isVerified: true,
      verificationStatus: 'VERIFIED',
      isCreator: true,
      creatorLevel: 5,
      creatorRatePerMin: 75,
      profileCompleteness: 96,
      autoTranslate: true,
      showOnlineStatus: true,
      createdAt: iso(-38000),
    },
    {
      id: 'u-aria',
      email: 'aria@vybeme.app',
      passwordHash: demoPass,
      role: 'CREATOR',
      accountStatus: 'ACTIVE',
      dateOfBirth: '2000-08-19',
      acceptedTermsAt: iso(-7000),
      onboardingCompleted: true,
      isOnline: true,
      lastActiveAt: iso(-3),
      agencyId: agency2Id,
      displayName: 'Aria Kapoor',
      handle: 'ariakapoor',
      avatarUrl: '/images/portrait-aria.jpg',
      coverUrl: '/images/party-rooftop.jpg',
      bio: 'Fashion stylist & rooftop party host. Fluent in English and Hindi — come vibe with our crew!',
      gender: 'Woman',
      lookingFor: ['Men'],
      country: 'India',
      cityLabel: 'Mumbai, IN',
      locationConsent: true,
      languages: ['English', 'Hindi'],
      interests: ['Fashion & Style', 'Dance & Movement', 'Travel & Cities', 'Culinary Arts', 'Photography'],
      isVerified: true,
      verificationStatus: 'VERIFIED',
      isCreator: true,
      creatorLevel: 3,
      creatorRatePerMin: 50,
      profileCompleteness: 92,
      autoTranslate: true,
      showOnlineStatus: true,
      createdAt: iso(-25000),
    },
    {
      id: 'u-sora',
      email: 'sora@vybeme.app',
      passwordHash: demoPass,
      role: 'USER',
      accountStatus: 'ACTIVE',
      dateOfBirth: '1998-12-08',
      acceptedTermsAt: iso(-6000),
      onboardingCompleted: true,
      isOnline: true,
      lastActiveAt: iso(-5),
      agencyId: null,
      displayName: 'Sora Takahashi',
      handle: 'sora_tokyo',
      avatarUrl: '/images/portrait-sora.jpg',
      coverUrl: '/images/hero-bg.jpg',
      bio: 'Film photographer wandering twilight neon streets. Love ramen spots, indie movies & deep talks.',
      gender: 'Woman',
      lookingFor: ['Men', 'Women'],
      country: 'Japan',
      cityLabel: 'Tokyo, JP',
      locationConsent: false,
      languages: ['Japanese', 'English'],
      interests: ['Photography', 'Late-Night Cinema', 'Art & Galleries', 'Mindfulness'],
      isVerified: true,
      verificationStatus: 'VERIFIED',
      isCreator: false,
      creatorLevel: 1,
      creatorRatePerMin: 40,
      profileCompleteness: 90,
      autoTranslate: true,
      showOnlineStatus: true,
      createdAt: iso(-20000),
    },
    {
      id: 'u-agency',
      email: 'agency@vybeme.app',
      passwordHash: demoPass,
      role: 'AGENCY_OWNER',
      accountStatus: 'ACTIVE',
      dateOfBirth: '1990-01-10',
      acceptedTermsAt: iso(-50000),
      onboardingCompleted: true,
      isOnline: true,
      lastActiveAt: iso(-1),
      agencyId,
      displayName: 'Velvet Talent Agency',
      handle: 'velvetagency',
      avatarUrl: '/images/portrait-elena.jpg',
      bio: 'Premier boutique creator & host management collective across Europe and Asia.',
      gender: 'Prefer not to say',
      lookingFor: ['Creators'],
      country: 'United Kingdom',
      cityLabel: 'London, UK',
      locationConsent: false,
      languages: ['English', 'French', 'Italian'],
      interests: ['Music & Vinyl', 'Fashion & Style'],
      isVerified: true,
      verificationStatus: 'VERIFIED',
      isCreator: false,
      creatorLevel: 1,
      creatorRatePerMin: 0,
      profileCompleteness: 100,
      autoTranslate: true,
      showOnlineStatus: true,
      createdAt: iso(-50000),
    },
    {
      id: 'u-mod',
      email: 'mod@vybeme.app',
      passwordHash: demoPass,
      role: 'MODERATOR',
      accountStatus: 'ACTIVE',
      dateOfBirth: '1993-04-04',
      acceptedTermsAt: iso(-60000),
      onboardingCompleted: true,
      isOnline: true,
      lastActiveAt: iso(0),
      agencyId: null,
      displayName: 'Nadia Trust & Safety',
      handle: 'vybeme_mod',
      avatarUrl: '/images/portrait-julian.jpg',
      bio: 'Safety & community moderation specialist.',
      gender: 'Woman',
      lookingFor: [],
      country: 'India',
      cityLabel: 'Bengaluru, IN',
      locationConsent: false,
      languages: ['English', 'Hindi'],
      interests: ['Mindfulness'],
      isVerified: true,
      verificationStatus: 'VERIFIED',
      isCreator: false,
      creatorLevel: 1,
      creatorRatePerMin: 0,
      profileCompleteness: 100,
      autoTranslate: true,
      showOnlineStatus: false,
      createdAt: iso(-60000),
    },
    {
      id: 'u-finance',
      email: 'finance@vybeme.app',
      passwordHash: demoPass,
      role: 'FINANCE_ADMIN',
      accountStatus: 'ACTIVE',
      dateOfBirth: '1989-07-18',
      acceptedTermsAt: iso(-60000),
      onboardingCompleted: true,
      isOnline: true,
      lastActiveAt: iso(0),
      agencyId: null,
      displayName: 'Rohan Finance Ops',
      handle: 'vybeme_finance',
      avatarUrl: '/images/portrait-marcus.jpg',
      bio: 'Financial ledger, reconciliation & creator payouts administrator.',
      gender: 'Man',
      lookingFor: [],
      country: 'India',
      cityLabel: 'Mumbai, IN',
      locationConsent: false,
      languages: ['English', 'Hindi'],
      interests: ['Tech & Startups'],
      isVerified: true,
      verificationStatus: 'VERIFIED',
      isCreator: false,
      creatorLevel: 1,
      creatorRatePerMin: 0,
      profileCompleteness: 100,
      autoTranslate: false,
      showOnlineStatus: false,
      createdAt: iso(-60000),
    },
    {
      id: 'u-admin',
      email: 'admin@vybeme.app',
      passwordHash: demoPass,
      role: 'SUPER_ADMIN',
      accountStatus: 'ACTIVE',
      dateOfBirth: '1988-09-25',
      acceptedTermsAt: iso(-90000),
      onboardingCompleted: true,
      isOnline: true,
      lastActiveAt: iso(0),
      agencyId: null,
      displayName: 'VYBEME Admin',
      handle: 'vybeme_admin',
      avatarUrl: '/images/portrait-julian.jpg',
      bio: 'Platform operations & executive governance.',
      gender: 'Prefer not to say',
      lookingFor: [],
      country: 'United States',
      cityLabel: 'New York, US',
      locationConsent: false,
      languages: ['English'],
      interests: ['Tech & Startups', 'Architecture'],
      isVerified: true,
      verificationStatus: 'VERIFIED',
      isCreator: false,
      creatorLevel: 1,
      creatorRatePerMin: 0,
      profileCompleteness: 100,
      autoTranslate: true,
      showOnlineStatus: false,
      createdAt: iso(-90000),
    },
  ];

  const wallets: StoredWallet[] = users.map((u) => ({
    id: `w-${u.id}`,
    userId: u.id,
    coins: u.id === 'u-marcus' ? 2450 : u.id === 'u-admin' ? 50000 : u.isCreator ? 1200 : 850,
    diamonds: u.isCreator ? 24800 : 0,
    creatorEarningsInr: u.isCreator ? 34820 : 0,
    promotionalCredits: u.id === 'u-marcus' ? 150 : 50,
    pendingRewardsInr: u.isCreator ? 4250 : 0,
    withdrawableBalanceInr: u.isCreator ? 18600 : 0,
    updatedAt: iso(-10),
  }));

  const gifts: GiftItem[] = [
    { id: 'g-rose', name: 'Velvet Rose', category: 'Popular', icon: '🌹', animationType: 'rose_rain', priceCoins: 20, rewardDiamonds: 14, isAnimated: true, isActive: true, rarity: 'common' },
    { id: 'g-spark', name: 'Neon Spark', category: 'Popular', icon: '✨', animationType: 'sparkle', priceCoins: 50, rewardDiamonds: 35, isAnimated: true, isActive: true, rarity: 'common' },
    { id: 'g-heart', name: 'Midnight Heart', category: 'Romantic', icon: '💜', animationType: 'heart_burst', priceCoins: 100, rewardDiamonds: 70, isAnimated: true, isActive: true, rarity: 'rare' },
    { id: 'g-champagne', name: 'Crystal Toast', category: 'Romantic', icon: '🥂', animationType: 'sparkle', priceCoins: 250, rewardDiamonds: 175, isAnimated: true, isActive: true, rarity: 'rare' },
    { id: 'g-comet', name: 'Violet Comet', category: 'Animated', icon: '☄️', animationType: 'comet', priceCoins: 500, rewardDiamonds: 350, isAnimated: true, isActive: true, rarity: 'epic' },
    { id: 'g-crown', name: 'Luminary Crown', category: 'Premium', icon: '👑', animationType: 'crown_glow', priceCoins: 1200, rewardDiamonds: 840, isAnimated: true, isActive: true, rarity: 'epic' },
    { id: 'g-aurora', name: 'Aurora Fireworks', category: 'Exclusive', icon: '🎆', animationType: 'fireworks', priceCoins: 2500, rewardDiamonds: 1750, isAnimated: true, isActive: true, rarity: 'legendary' },
    { id: 'g-petal', name: 'Winter Blossom', category: 'Seasonal', icon: '🌸', animationType: 'rose_rain', priceCoins: 150, rewardDiamonds: 105, isAnimated: true, isActive: true, rarity: 'rare' },
  ];

  return {
    users,
    sessions: [],
    wallets,
    ledgerEntries: [
      { id: 'led-1', walletId: 'w-u-marcus', userId: 'u-marcus', type: 'RECHARGE', currency: 'COINS', amount: 1800, balanceAfter: 2550, referenceId: 'pay-seed-001', idempotencyKey: 'seed-recharge-marcus-1', description: 'Midnight Glow recharge bundle', createdAt: iso(-1800) },
      { id: 'led-2', walletId: 'w-u-marcus', userId: 'u-marcus', type: 'GIFT_SENT', currency: 'COINS', amount: -100, balanceAfter: 2450, referenceId: 'gtx-seed-001', idempotencyKey: 'seed-gift-marcus-1', description: 'Sent Midnight Heart to Elena Vance', createdAt: iso(-420) },
      { id: 'led-3', walletId: 'w-u-elena', userId: 'u-elena', type: 'GIFT_RECEIVED', currency: 'DIAMONDS', amount: 70, balanceAfter: 24800, referenceId: 'gtx-seed-001', idempotencyKey: 'seed-gift-elena-1', description: 'Received Midnight Heart from Marcus Sterling', createdAt: iso(-420) },
    ],
    gifts,
    giftTransactions: [],
    payments: [{ id: 'pay-seed-001', userId: 'u-marcus', packageId: 'pkg-evening', provider: 'DEV_SANDBOX', providerOrderId: 'order_dev_seed_001', providerPaymentId: 'pay_dev_seed_001', amountInr: 1199, coins: 1800, status: 'VERIFIED', webhookVerified: true, createdAt: iso(-1800) }],
    withdrawals: [
      { id: 'wd-seed-1', userId: 'u-elena', amountInr: 6500, method: 'BANK_TRANSFER', accountLabel: 'IBAN •••• 4921', status: 'PENDING', createdAt: iso(-160) },
      { id: 'wd-seed-2', userId: 'u-aria', amountInr: 4200, method: 'UPI', accountLabel: 'aria•••@okaxis', status: 'PAID', reviewedBy: 'u-finance', reviewedAt: iso(-800), createdAt: iso(-1800) },
    ],
    calls: [{ id: 'call-hist-1', roomName: 'vybeme-hist-1', callerId: 'u-marcus', calleeId: 'u-elena', status: 'ENDED', ratePerMinuteCoins: 60, billedMinutes: 4, totalCoinsCharged: 240, startedAt: iso(-2400), endedAt: iso(-2396), rating: 5, feedback: 'Warmest conversation ever!', createdAt: iso(-2400) }],
    streams: [
      { id: 'str-acoustic-1', hostId: 'u-julian', title: 'Midnight Acoustic Requests & Rooftop Vibes 🎸', category: 'Music', coverUrl: '/images/live-acoustic.jpg', tags: ['Acoustic', 'LiveMusic'], status: 'LIVE', viewerCount: 1284, likesCount: 9420, giftsCoinsTotal: 14600, startedAt: iso(-62), activePkBattleId: 'pk-seed-001', comments: [{ id: 'c1', userId: 'u-marcus', userName: 'Marcus Sterling', text: 'This lighting and tone is unreal tonight ✨', createdAt: iso(-8) }, { id: 'c2', userId: 'u-sora', userName: 'Sora Takahashi', text: 'Can you play something dreamy from Paris?', createdAt: iso(-4) }], moderators: ['u-mod'] },
      { id: 'str-elena-2', hostId: 'u-elena', title: 'Late-Night Milan Espresso & Vinyl Session', category: 'Lifestyle', coverUrl: '/images/portrait-elena.jpg', tags: ['Vinyl', 'Milan'], status: 'LIVE', viewerCount: 892, likesCount: 6310, giftsCoinsTotal: 9850, startedAt: iso(-38), activePkBattleId: 'pk-seed-001', comments: [{ id: 'c3', userId: 'u-aria', userName: 'Aria Kapoor', text: 'Rooting for you in the PK battle!! 💜', createdAt: iso(-2) }], moderators: ['u-mod'] },
      { id: 'str-aria-3', hostId: 'u-aria', title: 'Mumbai After-Hours Styling & Music Talk', category: 'Fashion', coverUrl: '/images/party-rooftop.jpg', tags: ['Fashion', 'Mumbai'], status: 'LIVE', viewerCount: 643, likesCount: 4120, giftsCoinsTotal: 5400, startedAt: iso(-21), activePkBattleId: null, comments: [], moderators: [] },
    ],
    pkBattles: [{ id: 'pk-seed-001', streamAId: 'str-acoustic-1', streamBId: 'str-elena-2', hostAId: 'u-julian', hostBId: 'u-elena', scoreA: 4250, scoreB: 3890, status: 'ACTIVE', durationSeconds: 300, endsAt: iso(4), winnerId: null }],
    partyRooms: [
      { id: 'pr-rooftop-1', hostId: 'u-aria', title: 'Velvet Rooftop Lounge — Open Mic & Games', description: 'Pull up a velvet seat, talk music, play Would You Rather & meet travelers worldwide.', coverUrl: '/images/party-rooftop.jpg', isPrivate: false, category: 'Social Lounge', capacity: 30, participantIds: ['u-aria', 'u-elena', 'u-marcus', 'u-sora'], seats: [{ seatNumber: 1, userId: 'u-aria', isMuted: false, isSpeaking: true, isLocked: false }, { seatNumber: 2, userId: 'u-elena', isMuted: false, isSpeaking: false, isLocked: false }, { seatNumber: 3, userId: 'u-marcus', isMuted: true, isSpeaking: false, isLocked: false }, { seatNumber: 4, userId: 'u-sora', isMuted: true, isSpeaking: false, isLocked: false }, { seatNumber: 5, userId: null, isMuted: true, isSpeaking: false, isLocked: false }, { seatNumber: 6, userId: null, isMuted: true, isSpeaking: false, isLocked: false }, { seatNumber: 7, userId: null, isMuted: true, isSpeaking: false, isLocked: false }, { seatNumber: 8, userId: null, isMuted: true, isSpeaking: false, isLocked: false }], pendingMicRequests: [], activeGame: 'Would You Rather — Midnight Edition', messages: [{ id: 'pm1', userId: 'u-aria', userName: 'Aria Kapoor', text: 'Welcome everyone! Tap any open seat to request the mic.', createdAt: iso(-12) }], createdAt: iso(-90) },
      { id: 'pr-music-2', hostId: 'u-julian', title: 'Midnight Songwriters Circle', description: 'Share melodies, favorite lyrics & quiet late-night harmonies.', coverUrl: '/images/live-acoustic.jpg', isPrivate: false, category: 'Music', capacity: 24, participantIds: ['u-julian', 'u-sora'], seats: Array.from({ length: 8 }, (_, idx) => ({ seatNumber: idx + 1, userId: idx === 0 ? 'u-julian' : idx === 1 ? 'u-sora' : null, isMuted: idx !== 0, isSpeaking: idx === 0, isLocked: false })), pendingMicRequests: [], activeGame: null, messages: [{ id: 'pm3', userId: 'u-julian', userName: 'Julian Moreau', text: 'Drop your favorite midnight song title in chat.', createdAt: iso(-20) }], createdAt: iso(-180) },
    ],
    conversations: [
      { id: 'conv-marcus-elena', userAId: 'u-marcus', userBId: 'u-elena', updatedAt: iso(-6), messages: [{ id: 'msg-1', conversationId: 'conv-marcus-elena', senderId: 'u-elena', senderName: 'Elena Vance', senderAvatar: '/images/portrait-elena.jpg', type: 'TEXT', content: 'Ciao Marcus! Loved your rooftop architecture photo from London.', status: 'READ', createdAt: iso(-45) }, { id: 'msg-2', conversationId: 'conv-marcus-elena', senderId: 'u-marcus', senderName: 'Marcus Sterling', senderAvatar: '/images/portrait-marcus.jpg', type: 'TEXT', content: 'Thank you Elena! Next time you are in town I know the best hidden espresso bar.', status: 'READ', createdAt: iso(-24) }, { id: 'msg-3', conversationId: 'conv-marcus-elena', senderId: 'u-elena', senderName: 'Elena Vance', senderAvatar: '/images/portrait-elena.jpg', type: 'TEXT', content: 'Deal! Free for a quick video catch-up after my live stream tonight?', status: 'DELIVERED', createdAt: iso(-6) }] },
    ],
    posts: [
      { id: 'post-1', authorId: 'u-elena', caption: 'Two crystal glasses, twilight reflections over Milan, and zero rush to check the clock. Where are you tuning in from tonight?', mediaUrl: '/images/feed-nightlife.jpg', mediaType: 'IMAGE', hashtags: ['MidnightVibes', 'MilanNights', 'VYBEME'], likeUserIds: ['u-marcus', 'u-julian', 'u-aria', 'u-sora'], sharesCount: 19, deleted: false, comments: [{ id: 'fc-1', postId: 'post-1', authorId: 'u-marcus', authorName: 'Marcus Sterling', authorAvatar: '/images/portrait-marcus.jpg', content: 'London checking in — that terrace glow is pure cinema.', createdAt: iso(-30), replies: [] }], createdAt: iso(-180) },
      { id: 'post-2', authorId: 'u-julian', caption: 'Soundcheck complete. Going live with acoustic ballads & listener requests in ten minutes.', mediaUrl: '/images/live-acoustic.jpg', mediaType: 'IMAGE', hashtags: ['AcousticLive', 'Paris', 'LateNightMusic'], likeUserIds: ['u-elena', 'u-sora'], sharesCount: 8, deleted: false, comments: [], createdAt: iso(-320) },
      { id: 'post-3', authorId: 'u-aria', caption: 'Hosting our Velvet Rooftop Lounge tonight at 11 PM IST. Open mics, global travelers, and good energy only.', mediaUrl: '/images/party-rooftop.jpg', mediaType: 'IMAGE', hashtags: ['PartyRoom', 'Mumbai', 'Rooftop'], likeUserIds: ['u-elena', 'u-marcus', 'u-julian'], sharesCount: 14, deleted: false, comments: [], createdAt: iso(-540) },
    ],
    follows: [{ followerId: 'u-marcus', followingId: 'u-elena' }, { followerId: 'u-marcus', followingId: 'u-julian' }, { followerId: 'u-elena', followingId: 'u-julian' }, { followerId: 'u-sora', followingId: 'u-elena' }, { followerId: 'u-aria', followingId: 'u-elena' }],
    blocks: [],
    matchQueue: [],
    agencies: [
      { id: agencyId, name: 'Velvet Talent Collective', slug: 'velvet-talent', ownerId: 'u-agency', description: 'Boutique live-streaming & creator agency empowering hosts across Europe & APAC.', verified: true, commissionRate: 0.15, hostRecords: [{ hostUserId: 'u-elena', status: 'APPROVED', joinedAt: iso(-20000) }, { hostUserId: 'u-julian', status: 'APPROVED', joinedAt: iso(-18000) }, { hostUserId: 'u-sora', status: 'PENDING', joinedAt: iso(-200) }], managerIds: ['u-agency'], commissions: [{ id: 'cm-1', hostUserId: 'u-elena', sourceId: 'gtx-seed-001', amountInr: 1480, createdAt: iso(-1440) }, { id: 'cm-2', hostUserId: 'u-julian', sourceId: 'call-seed-002', amountInr: 2340, createdAt: iso(-720) }], createdAt: iso(-45000) },
      { id: agency2Id, name: 'Lumina Creators India', slug: 'lumina-creators', ownerId: 'u-admin', description: 'Regional host collective focused on Mumbai, Delhi & Bengaluru creators.', verified: true, commissionRate: 0.12, hostRecords: [{ hostUserId: 'u-aria', status: 'APPROVED', joinedAt: iso(-15000) }], managerIds: [], commissions: [{ id: 'cm-3', hostUserId: 'u-aria', sourceId: 'str-seed-003', amountInr: 920, createdAt: iso(-400) }], createdAt: iso(-30000) },
    ],
    reports: [{ id: 'rep-seed-1', reporterId: 'u-sora', targetUserId: 'u-marcus', targetContentType: 'MESSAGE', targetContentId: 'msg-example-spam', reason: 'Spam or Advertising', details: 'Sample report for moderator review queue demonstration.', status: 'OPEN', createdAt: iso(-95), actions: [] }],
    notifications: [
      { id: 'notif-1', userId: 'u-marcus', category: 'MATCH', title: 'Elena Vance sent you a message', body: 'Deal! Free for a quick video catch-up after my live stream tonight?', isRead: false, createdAt: iso(-6) },
      { id: 'notif-2', userId: 'u-marcus', category: 'LIVE', title: 'Julian Moreau is LIVE now', body: 'Midnight Acoustic Requests & Rooftop Vibes started.', isRead: false, createdAt: iso(-60) },
    ],
    tickets: [{ id: 'tkt-1', name: 'Devon Lane', email: 'devon@example.com', topic: 'Creator Support', message: 'Interested in verifying my host account and connecting with an agency.', status: 'OPEN', createdAt: iso(-300) }],
    auditLogs: [{ id: 'aud-1', actorId: 'u-admin', domain: 'CONFIG', action: 'PLATFORM_BOOTSTRAPPED', metadata: { runtime: 'vercel-serverless' }, createdAt: iso(-10000) }],
    otps: [],
    platformConfig: { maintenanceMode: false, defaultCallCoinsPerMinute: 40, platformCommissionRate: 0.3, minWithdrawalInr: 500, aiModerationEnabled: true, registrationOpen: true },
    cmsPages: [
      { slug: 'about', title: 'About VYBEME', updatedAt: iso(-5000), summary: 'Our mission for meaningful adult video connections.' },
      { slug: 'safety', title: 'Safety Center', updatedAt: iso(-4000), summary: '18+ enforcement, AI moderation, and live call protection.' },
      { slug: 'guidelines', title: 'Community Guidelines', updatedAt: iso(-3000), summary: 'Respect, consent, authenticity, and zero tolerance for abuse.' },
      { slug: 'privacy', title: 'Privacy Policy', updatedAt: iso(-3000), summary: 'Coarse location consent, encrypted sessions, and data deletion.' },
      { slug: 'terms', title: 'Terms and Conditions', updatedAt: iso(-3000), summary: 'Eligibility, virtual currency rules, and creator agreements.' },
    ],
  };
}

let pool: Pool | null = null;
function getPool(): Pool | null {
  const url = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
  if (!url) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: url,
      max: 5,
      ssl: url.includes('localhost') ? undefined : { rejectUnauthorized: false },
    });
  }
  return pool;
}

// Warm-instance cache + optional PostgreSQL JSONB durable state table
const g = globalThis as unknown as { __vybemeState?: DatabaseState; __vybemeInitDone?: boolean };

export function getStorageMode(): 'postgres' | 'serverless-memory-demo' {
  return process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL ? 'postgres' : 'serverless-memory-demo';
}

export async function loadState(): Promise<DatabaseState> {
  const pg = getPool();
  if (pg) {
    if (!g.__vybemeInitDone) {
      await pg.query(`
        CREATE TABLE IF NOT EXISTS vybeme_app_state (
          id TEXT PRIMARY KEY,
          state JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      g.__vybemeInitDone = true;
    }
    const res = await pg.query(`SELECT state FROM vybeme_app_state WHERE id = 'primary'`);
    if (res.rows[0]?.state) {
      g.__vybemeState = res.rows[0].state as DatabaseState;
      return g.__vybemeState;
    }
    const seeded = buildSeedState();
    await pg.query(
      `INSERT INTO vybeme_app_state (id, state) VALUES ('primary', $1::jsonb) ON CONFLICT (id) DO NOTHING`,
      [JSON.stringify(seeded)],
    );
    const check = await pg.query(`SELECT state FROM vybeme_app_state WHERE id = 'primary'`);
    g.__vybemeState = (check.rows[0]?.state as DatabaseState) || seeded;
    return g.__vybemeState;
  }

  if (!g.__vybemeState) {
    g.__vybemeState = buildSeedState();
  }
  return g.__vybemeState;
}

export async function saveState(state: DatabaseState): Promise<void> {
  g.__vybemeState = state;
  const pg = getPool();
  if (pg) {
    await pg.query(
      `INSERT INTO vybeme_app_state (id, state, updated_at) VALUES ('primary', $1::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET state = $1::jsonb, updated_at = NOW()`,
      [JSON.stringify(state)],
    );
  }
}

export function toSafeUser(state: DatabaseState, user: StoredUser): SafeUserProfile {
  return {
    id: user.id,
    displayName: user.displayName,
    handle: user.handle,
    avatarUrl: user.avatarUrl,
    coverUrl: user.coverUrl,
    bio: user.bio,
    age: calcAge(user.dateOfBirth),
    gender: user.gender,
    country: user.country,
    cityLabel: user.cityLabel,
    languages: user.languages,
    interests: user.interests,
    role: user.role,
    isVerified: user.isVerified,
    verificationStatus: user.verificationStatus,
    isOnline: user.isOnline,
    lastActiveAt: user.lastActiveAt,
    isCreator: user.isCreator,
    creatorLevel: user.creatorLevel,
    creatorRatePerMin: user.creatorRatePerMin,
    followersCount: state.follows.filter((f) => f.followingId === user.id).length,
    followingCount: state.follows.filter((f) => f.followerId === user.id).length,
    profileCompleteness: user.profileCompleteness,
    accountStatus: user.accountStatus,
    onboardingCompleted: user.onboardingCompleted,
    agencyId: user.agencyId,
  };
}

export function ensureWallet(state: DatabaseState, userId: string): StoredWallet {
  let w = state.wallets.find((x) => x.userId === userId);
  if (!w) {
    w = {
      id: crypto.randomUUID(),
      userId,
      coins: 0,
      diamonds: 0,
      creatorEarningsInr: 0,
      promotionalCredits: 0,
      pendingRewardsInr: 0,
      withdrawableBalanceInr: 0,
      updatedAt: new Date().toISOString(),
    };
    state.wallets.push(w);
  }
  return w;
}

export function walletSummary(state: DatabaseState, userId: string): WalletSummary {
  const w = ensureWallet(state, userId);
  return {
    coins: w.coins,
    diamonds: w.diamonds,
    creatorEarningsInr: Number(w.creatorEarningsInr.toFixed(2)),
    promotionalCredits: w.promotionalCredits,
    pendingRewardsInr: Number(w.pendingRewardsInr.toFixed(2)),
    withdrawableBalanceInr: Number(w.withdrawableBalanceInr.toFixed(2)),
    updatedAt: w.updatedAt,
  };
}

export function isBlocked(state: DatabaseState, a: string, b: string): boolean {
  return state.blocks.some((x) => (x.blockerId === a && x.blockedId === b) || (x.blockerId === b && x.blockedId === a));
}

export function appendLedger(state: DatabaseState, entry: Omit<LedgerEntry, 'id' | 'createdAt'>): LedgerEntry {
  const existing = state.ledgerEntries.find((l) => l.idempotencyKey === entry.idempotencyKey);
  if (existing) return existing;
  const rec: LedgerEntry = { ...entry, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  state.ledgerEntries.unshift(rec);
  return rec;
}

export function addAudit(
  state: DatabaseState,
  actorId: string,
  domain: 'AUTH' | 'MODERATION' | 'FINANCE' | 'CONFIG' | 'AGENCY',
  action: string,
  targetId?: string,
  metadata?: Record<string, unknown>,
) {
  state.auditLogs.unshift({
    id: crypto.randomUUID(),
    actorId,
    domain,
    action,
    targetId,
    metadata,
    createdAt: new Date().toISOString(),
  });
  if (state.auditLogs.length > 500) state.auditLogs.length = 500;
}

export function addNotification(state: DatabaseState, userId: string, category: string, title: string, body: string) {
  const n = { id: crypto.randomUUID(), userId, category, title, body, isRead: false, createdAt: new Date().toISOString() };
  state.notifications.unshift(n);
  return n;
}
