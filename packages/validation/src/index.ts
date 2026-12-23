import { z } from 'zod';

export function isAtLeast18(dobIso: string): boolean {
  const dob = new Date(dobIso);
  if (Number.isNaN(dob.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 18;
}

export const registerSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(8).max(20).optional().or(z.literal('')),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
  displayName: z.string().min(2, 'Display name must be at least 2 characters').max(40),
  dateOfBirth: z.string().refine(isAtLeast18, 'You must be at least 18 years old to join VYBEME'),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Terms and 18+ eligibility policy' }),
  }),
});

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const onboardingSchema = z.object({
  displayName: z.string().min(2).max(40),
  handle: z.string().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/),
  avatarUrl: z.string().min(1),
  dateOfBirth: z.string().refine(isAtLeast18, 'Must be 18 or older'),
  gender: z.enum(['Woman', 'Man', 'Non-binary', 'Prefer not to say']),
  lookingFor: z.array(z.string()).min(1),
  bio: z.string().min(10, 'Tell others a little about yourself').max(300),
  interests: z.array(z.string()).min(2, 'Choose at least 2 interests').max(8),
  languages: z.array(z.string()).min(1, 'Select at least 1 language').max(6),
  country: z.string().min(2),
  cityLabel: z.string().min(2),
  locationConsent: z.boolean(),
  verificationRequested: z.boolean().optional(),
});

export const sendGiftSchema = z.object({
  giftId: z.string().min(1),
  recipientId: z.string().min(1),
  contextType: z.enum(['CALL', 'STREAM', 'PARTY', 'CHAT']),
  contextId: z.string().min(1),
  idempotencyKey: z.string().min(8).max(128),
});

export const sendMessageSchema = z.object({
  content: z.string().min(1).max(2000),
  type: z.enum(['TEXT', 'IMAGE', 'STICKER', 'GIFT']).default('TEXT'),
  mediaUrl: z.string().optional(),
});

export const createPostSchema = z.object({
  caption: z.string().min(1, 'Write a caption').max(1200),
  mediaUrl: z.string().optional(),
  mediaType: z.enum(['IMAGE', 'VIDEO', 'TEXT']).default('IMAGE'),
  hashtags: z.array(z.string()).max(10).default([]),
});

export const createStreamSchema = z.object({
  title: z.string().min(4, 'Stream title is too short').max(100),
  category: z.string().min(2).max(40),
  coverUrl: z.string().optional(),
  tags: z.array(z.string()).max(6).default([]),
});

export const createPartyRoomSchema = z.object({
  title: z.string().min(3).max(80),
  description: z.string().max(240).default(''),
  category: z.string().min(2).max(40),
  isPrivate: z.boolean().default(false),
  capacity: z.number().int().min(4).max(100).default(24),
  coverUrl: z.string().optional(),
});

export const createReportSchema = z.object({
  targetUserId: z.string().optional(),
  targetContentType: z.enum(['USER', 'STREAM', 'POST', 'MESSAGE', 'PARTY_ROOM', 'CALL']).default('USER'),
  targetContentId: z.string().optional(),
  reason: z.enum([
    'Harassment or Bullying',
    'Scam or Financial Fraud',
    'Inappropriate / Adult Content',
    'Impersonation or Catfishing',
    'Underage Safety Concern',
    'Spam or Advertising',
    'Other',
  ]),
  details: z.string().min(5, 'Please include brief details').max(1000),
});

export const withdrawalRequestSchema = z.object({
  amountInr: z.number().min(500, 'Minimum withdrawal is ₹500').max(500000),
  method: z.enum(['UPI', 'BANK_TRANSFER']),
  accountLabel: z.string().min(4).max(120),
});

export const contactFormSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  topic: z.enum(['General', 'Safety & Trust', 'Creator Support', 'Agency Partnership', 'Billing']),
  message: z.string().min(10).max(2000),
});
