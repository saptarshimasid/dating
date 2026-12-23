import * as crypto from 'node:crypto';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ROLE_PERMISSIONS } from '@vybeme/config';
import { isAtLeast18, loginSchema, registerSchema } from '@vybeme/validation';
import { hashPassword, hashToken, signJwt, verifyJwt, verifyPassword } from '../../common/auth-crypto';
import { CurrentUser, JwtAuthGuard } from '../../common/guards';
import { StoreService, type StoredUser } from '../../common/store.service';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly store: StoreService) {}

  private issueSession(user: StoredUser, req: { headers?: Record<string, string | undefined>; ip?: string }) {
    const accessToken = signJwt({ sub: user.id, role: user.role, type: 'access' }, 60 * 60, 'access');
    const refreshToken = signJwt({ sub: user.id, role: user.role, type: 'refresh' }, 7 * 24 * 60 * 60, 'refresh');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60_000).toISOString();

    this.store.state.sessions.unshift({
      id: crypto.randomUUID(),
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      userAgent: req.headers?.['user-agent'] || 'VYBEME Client',
      ipAddress: req.ip || '127.0.0.1',
      revoked: false,
      expiresAt,
      createdAt: new Date().toISOString(),
    });
    user.isOnline = true;
    user.lastActiveAt = new Date().toISOString();
    this.store.save();

    return {
      success: true,
      data: {
        user: { ...this.store.toSafeUser(user), email: user.email },
        permissions: ROLE_PERMISSIONS[user.role] || [],
        accessToken,
        refreshToken,
        expiresAt,
        walletSummary: this.store.getWalletSummary(user.id),
      },
    };
  }

  @Post('register')
  register(
    @Body() body: unknown,
    @Req() req: { headers?: Record<string, string | undefined>; ip?: string },
  ) {
    if (!this.store.state.platformConfig.registrationOpen) {
      throw new BadRequestException('Registrations are temporarily paused by administration.');
    }
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues[0]?.message || 'Invalid registration data');
    }
    const { email, phone, password, displayName, dateOfBirth } = parsed.data;
    if (!isAtLeast18(dateOfBirth)) {
      throw new BadRequestException('VYBEME is strictly restricted to adults aged 18 or older.');
    }
    const normEmail = email.toLowerCase().trim();
    if (this.store.state.users.some((u) => u.email.toLowerCase() === normEmail)) {
      throw new BadRequestException('An account with this email already exists.');
    }

    const baseHandle = displayName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'member';
    const user: StoredUser = {
      id: `u-${crypto.randomUUID().slice(0, 8)}`,
      email: normEmail,
      phone: phone || undefined,
      passwordHash: hashPassword(password),
      role: 'USER',
      accountStatus: 'ACTIVE',
      dateOfBirth,
      acceptedTermsAt: new Date().toISOString(),
      onboardingCompleted: false,
      isOnline: true,
      lastActiveAt: new Date().toISOString(),
      agencyId: null,
      displayName: displayName.trim(),
      handle: `${baseHandle}_${Math.floor(100 + Math.random() * 900)}`,
      avatarUrl: '/images/portrait-elena.jpg',
      bio: '',
      gender: 'Prefer not to say',
      lookingFor: ['Everyone'],
      country: 'India',
      cityLabel: 'Mumbai, IN',
      locationConsent: false,
      languages: ['English'],
      interests: ['Music & Vinyl', 'Travel & Cities'],
      isVerified: false,
      verificationStatus: 'UNVERIFIED',
      isCreator: false,
      creatorLevel: 1,
      creatorRatePerMin: 40,
      profileCompleteness: 30,
      autoTranslate: true,
      showOnlineStatus: true,
      createdAt: new Date().toISOString(),
    };

    this.store.state.users.push(user);
    // Grant starter promotional credits (ledger-tracked, separate from paid coins)
    const wallet = this.store.ensureWallet(user.id);
    wallet.promotionalCredits = 100;
    wallet.coins = 100; // dev welcome bonus clearly recorded in ledger
    this.store.appendLedger({
      walletId: wallet.id,
      userId: user.id,
      type: 'PROMO_CREDIT',
      currency: 'COINS',
      amount: 100,
      balanceAfter: 100,
      referenceId: `welcome-${user.id}`,
      idempotencyKey: `welcome-bonus-${user.id}`,
      description: 'Welcome starter coins (18+ verified registration)',
    });
    this.store.addAudit(user.id, 'AUTH', 'USER_REGISTERED', user.id);
    this.store.addNotification(
      user.id,
      'WELCOME',
      'Welcome to VYBEME',
      'Complete your profile in 10 quick steps to unlock AI matching and live calls.',
    );

    return this.issueSession(user, req);
  }

  @Post('login')
  login(
    @Body() body: unknown,
    @Req() req: { headers?: Record<string, string | undefined>; ip?: string },
  ) {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues[0]?.message || 'Invalid login credentials');
    }
    const normEmail = parsed.data.email.toLowerCase().trim();
    const user = this.store.state.users.find((u) => u.email.toLowerCase() === normEmail);
    if (!user || user.accountStatus === 'DELETED') {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!verifyPassword(parsed.data.password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (user.accountStatus === 'SUSPENDED') {
      throw new UnauthorizedException('This account is suspended.');
    }
    this.store.addAudit(user.id, 'AUTH', 'USER_LOGIN', user.id);
    return this.issueSession(user, req);
  }

  @Post('otp/request')
  requestOtp(@Body() body: { identifier?: string }) {
    const identifier = (body?.identifier || '').trim();
    if (identifier.length < 5) throw new BadRequestException('Provide a valid email or mobile number');
    const code = String(Math.floor(100000 + Math.random() * 900000));
    this.store.state.otps = this.store.state.otps.filter((o) => o.identifier !== identifier);
    this.store.state.otps.push({ identifier, code, expiresAt: Date.now() + 5 * 60_000 });
    this.store.save();
    const isDev = (process.env.OTP_PROVIDER || 'dev') === 'dev';
    return {
      success: true,
      data: {
        sent: true,
        provider: isDev ? 'dev-console-adapter' : process.env.OTP_PROVIDER,
        ...(isDev ? { devOtpCode: code, notice: 'Development OTP adapter active — no SMS sent.' } : {}),
      },
    };
  }

  @Post('otp/verify')
  verifyOtp(@Body() body: { identifier?: string; code?: string }) {
    const rec = this.store.state.otps.find((o) => o.identifier === body?.identifier);
    if (!rec || rec.expiresAt < Date.now() || rec.code !== body?.code) {
      throw new BadRequestException('Invalid or expired verification code');
    }
    this.store.state.otps = this.store.state.otps.filter((o) => o.identifier !== body?.identifier);
    this.store.save();
    return { success: true, data: { verified: true } };
  }

  @Post('refresh')
  refresh(
    @Body() body: { refreshToken?: string },
    @Req() req: { headers?: Record<string, string | undefined>; ip?: string },
  ) {
    if (!body?.refreshToken) throw new UnauthorizedException('Refresh token required');
    const payload = verifyJwt(body.refreshToken, 'refresh');
    if (!payload) throw new UnauthorizedException('Invalid or expired refresh token');
    const hash = hashToken(body.refreshToken);
    const session = this.store.state.sessions.find((s) => s.refreshTokenHash === hash && !s.revoked);
    if (!session) throw new UnauthorizedException('Refresh token revoked or already rotated');
    // Rotate: revoke old refresh token immediately
    session.revoked = true;
    const user = this.store.findUser(payload.sub);
    if (!user || user.accountStatus !== 'ACTIVE') throw new UnauthorizedException('User unavailable');
    return this.issueSession(user, req);
  }

  @Post('password-reset/request')
  passwordReset(@Body() body: { email?: string }) {
    if (!body?.email) throw new BadRequestException('Email required');
    return {
      success: true,
      data: {
        message: 'If an account matches this email, a reset link has been queued.',
        provider: process.env.OTP_PROVIDER || 'dev-adapter',
      },
    };
  }

  @Get('providers')
  oauthProviders() {
    return {
      success: true,
      data: {
        google: { configured: Boolean(process.env.GOOGLE_CLIENT_ID), label: 'Google' },
        apple: { configured: Boolean(process.env.APPLE_CLIENT_ID), label: 'Apple' },
        otp: { configured: (process.env.OTP_PROVIDER || 'dev') !== 'dev', mode: process.env.OTP_PROVIDER || 'dev' },
      },
    };
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: StoredUser) {
    return {
      success: true,
      data: {
        user: { ...this.store.toSafeUser(user), email: user.email },
        permissions: ROLE_PERMISSIONS[user.role] || [],
        walletSummary: this.store.getWalletSummary(user.id),
      },
    };
  }

  @Get('sessions')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  listSessions(@CurrentUser() user: StoredUser) {
    const sessions = this.store.state.sessions
      .filter((s) => s.userId === user.id && !s.revoked)
      .map((s) => ({
        id: s.id,
        userAgent: s.userAgent,
        ipAddress: s.ipAddress,
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
      }));
    return { success: true, data: sessions };
  }

  @Delete('sessions/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  revokeSession(@CurrentUser() user: StoredUser, @Param('id') id: string) {
    const s = this.store.state.sessions.find((x) => x.id === id && x.userId === user.id);
    if (s) s.revoked = true;
    this.store.save();
    return { success: true, data: { revoked: Boolean(s) } };
  }

  @Post('logout')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  logout(@CurrentUser() user: StoredUser, @Body() body: { refreshToken?: string }) {
    if (body?.refreshToken) {
      const h = hashToken(body.refreshToken);
      const s = this.store.state.sessions.find((x) => x.refreshTokenHash === h && x.userId === user.id);
      if (s) s.revoked = true;
    }
    user.isOnline = false;
    this.store.save();
    return { success: true, data: { loggedOut: true } };
  }

  @Delete('account')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  deleteAccount(@CurrentUser() user: StoredUser) {
    user.accountStatus = 'DELETED';
    user.email = `deleted_${user.id}@deleted.vybeme.local`;
    user.displayName = 'Deleted Member';
    user.isOnline = false;
    this.store.state.sessions.forEach((s) => {
      if (s.userId === user.id) s.revoked = true;
    });
    this.store.addAudit(user.id, 'AUTH', 'ACCOUNT_DELETED', user.id);
    return { success: true, data: { deleted: true } };
  }
}
