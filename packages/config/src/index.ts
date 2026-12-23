export const BRAND = {
  name: 'VYBEME',
  tagline: 'Meet Beyond the Moment.',
  heroHeadline: 'Your Next Connection Starts Here.',
  heroSubtext:
    'Discover meaningful connections, meet incredible people and experience conversations beyond boundaries.',
  colors: {
    background: '#090812',
    surface: '#141321',
    secondarySurface: '#1D1A2C',
    primary: '#A855F7',
    secondary: '#EC4899',
    accent: '#FB7185',
    text: '#FFFFFF',
    mutedText: '#A5A1B5',
    success: '#34D399',
    warning: '#FBBF24',
  },
  minAge: 18,
  defaultCallCoinsPerMinute: 40,
  platformGiftCommissionRate: 0.30, // 30% platform, 70% creator/agency pool
  agencyHostCommissionDefault: 0.15,
} as const;

export const USER_ROLES = [
  'USER',
  'CREATOR',
  'AGENCY_OWNER',
  'AGENCY_MANAGER',
  'MODERATOR',
  'FINANCE_ADMIN',
  'SUPER_ADMIN',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

/**
 * Separated RBAC permissions — financial and moderation permissions are strictly isolated.
 */
export const PERMISSIONS = {
  // User / General
  USER_PROFILE_EDIT: 'user:profile:edit',
  USER_REPORT_CREATE: 'user:report:create',
  // Creator
  CREATOR_STREAM: 'creator:stream',
  CREATOR_WITHDRAW: 'creator:withdraw',
  CREATOR_ANALYTICS: 'creator:analytics',
  // Agency (strictly scoped to own agencyId)
  AGENCY_MANAGE_HOSTS: 'agency:hosts:manage',
  AGENCY_VIEW_EARNINGS: 'agency:earnings:view',
  AGENCY_MANAGE_MANAGERS: 'agency:managers:manage',
  // Moderation (NO financial access)
  MOD_REVIEW_REPORTS: 'mod:reports:review',
  MOD_SUSPEND_USER: 'mod:users:suspend',
  MOD_REVIEW_VERIFICATIONS: 'mod:verifications:review',
  MOD_MODERATE_CONTENT: 'mod:content:moderate',
  MOD_MANAGE_STREAMS: 'mod:streams:manage',
  MOD_VIEW_AUDIT_MOD: 'mod:audit:view',
  // Finance (NO moderation access)
  FIN_MANAGE_WALLETS: 'fin:wallets:manage',
  FIN_APPROVE_WITHDRAWALS: 'fin:withdrawals:approve',
  FIN_MANAGE_PAYMENTS: 'fin:payments:manage',
  FIN_MANAGE_GIFTS: 'fin:gifts:manage',
  FIN_VIEW_REVENUE: 'fin:revenue:view',
  FIN_VIEW_AUDIT_FIN: 'fin:audit:view',
  // Super Admin
  ADMIN_MANAGE_ROLES: 'admin:roles:manage',
  ADMIN_MANAGE_CONFIG: 'admin:config:manage',
  ADMIN_MANAGE_CMS: 'admin:cms:manage',
  ADMIN_MANAGE_TICKETS: 'admin:tickets:manage',
  ADMIN_MANAGE_AGENCIES: 'admin:agencies:manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  USER: [PERMISSIONS.USER_PROFILE_EDIT, PERMISSIONS.USER_REPORT_CREATE],
  CREATOR: [
    PERMISSIONS.USER_PROFILE_EDIT,
    PERMISSIONS.USER_REPORT_CREATE,
    PERMISSIONS.CREATOR_STREAM,
    PERMISSIONS.CREATOR_WITHDRAW,
    PERMISSIONS.CREATOR_ANALYTICS,
  ],
  AGENCY_MANAGER: [
    PERMISSIONS.USER_PROFILE_EDIT,
    PERMISSIONS.AGENCY_MANAGE_HOSTS,
    PERMISSIONS.AGENCY_VIEW_EARNINGS,
  ],
  AGENCY_OWNER: [
    PERMISSIONS.USER_PROFILE_EDIT,
    PERMISSIONS.AGENCY_MANAGE_HOSTS,
    PERMISSIONS.AGENCY_VIEW_EARNINGS,
    PERMISSIONS.AGENCY_MANAGE_MANAGERS,
  ],
  MODERATOR: [
    PERMISSIONS.MOD_REVIEW_REPORTS,
    PERMISSIONS.MOD_SUSPEND_USER,
    PERMISSIONS.MOD_REVIEW_VERIFICATIONS,
    PERMISSIONS.MOD_MODERATE_CONTENT,
    PERMISSIONS.MOD_MANAGE_STREAMS,
    PERMISSIONS.MOD_VIEW_AUDIT_MOD,
    PERMISSIONS.ADMIN_MANAGE_TICKETS,
  ],
  FINANCE_ADMIN: [
    PERMISSIONS.FIN_MANAGE_WALLETS,
    PERMISSIONS.FIN_APPROVE_WITHDRAWALS,
    PERMISSIONS.FIN_MANAGE_PAYMENTS,
    PERMISSIONS.FIN_MANAGE_GIFTS,
    PERMISSIONS.FIN_VIEW_REVENUE,
    PERMISSIONS.FIN_VIEW_AUDIT_FIN,
  ],
  SUPER_ADMIN: Object.values(PERMISSIONS),
};

export const INTERESTS_CATALOG = [
  'Music & Vinyl',
  'Late-Night Cinema',
  'Travel & Cities',
  'Photography',
  'Specialty Coffee',
  'Culinary Arts',
  'Fashion & Style',
  'Fitness & Pilates',
  'Gaming & Esports',
  'Live Acoustic',
  'Art & Galleries',
  'Tech & Startups',
  'Books & Poetry',
  'Dance & Movement',
  'Mindfulness',
  'Astrology',
  'Stand-Up Comedy',
  'Architecture',
] as const;

export const LANGUAGES_CATALOG = [
  'English',
  'Hindi',
  'Spanish',
  'French',
  'Japanese',
  'Korean',
  'Italian',
  'Portuguese',
  'German',
  'Arabic',
  'Mandarin',
  'Turkish',
] as const;

export const GIFT_CATEGORIES = [
  'Popular',
  'Romantic',
  'Animated',
  'Premium',
  'Seasonal',
  'Exclusive',
] as const;

export const CREATOR_LEVELS = [
  { level: 1, name: 'Rising Spark', minDiamonds: 0, callRateBonus: 0, badgeColor: '#A5A1B5' },
  { level: 2, name: 'Velvet Host', minDiamonds: 1000, callRateBonus: 5, badgeColor: '#34D399' },
  { level: 3, name: 'Violet Muse', minDiamonds: 5000, callRateBonus: 15, badgeColor: '#A855F7' },
  { level: 4, name: 'Crimson Icon', minDiamonds: 20000, callRateBonus: 30, badgeColor: '#EC4899' },
  { level: 5, name: 'Midnight Luminary', minDiamonds: 75000, callRateBonus: 50, badgeColor: '#FB7185' },
  { level: 6, name: 'Celestial Star', minDiamonds: 250000, callRateBonus: 80, badgeColor: '#FBBF24' },
] as const;

export const RECHARGE_PACKAGES = [
  { id: 'pkg-starter', name: 'Starter Spark', coins: 200, bonusCoins: 20, priceInr: 199, priceUsd: 2.49, badge: null },
  { id: 'pkg-social', name: 'Velvet Pack', coins: 600, bonusCoins: 90, priceInr: 499, priceUsd: 5.99, badge: 'Popular' },
  { id: 'pkg-evening', name: 'Midnight Glow', coins: 1500, bonusCoins: 300, priceInr: 1199, priceUsd: 13.99, badge: 'Best Value' },
  { id: 'pkg-spotlight', name: 'Spotlight Bundle', coins: 4000, bonusCoins: 1000, priceInr: 2999, priceUsd: 34.99, badge: 'Creator Favorite' },
  { id: 'pkg-luminary', name: 'Luminary Chest', coins: 10000, bonusCoins: 3200, priceInr: 6999, priceUsd: 79.99, badge: 'VIP' },
] as const;
