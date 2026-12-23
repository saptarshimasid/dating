import * as crypto from 'node:crypto';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { onboardingSchema } from '@vybeme/validation';
import { CurrentUser, JwtAuthGuard } from '../../common/guards';
import { StoreService, calcAge, type StoredUser } from '../../common/store.service';
import { RealtimeGateway } from '../../gateways/realtime.gateway';

@ApiTags('Users, Discovery & Matching')
@Controller()
export class SocialController {
  constructor(
    private readonly store: StoreService,
    private readonly gateway: RealtimeGateway,
  ) {}

  private computeCompatibility(me: StoredUser, target: StoredUser) {
    const sharedInterests = target.interests.filter((i) => me.interests.includes(i));
    const sharedLanguages = target.languages.filter((l) => me.languages.includes(l));
    let score = 52;
    score += Math.min(28, sharedInterests.length * 8);
    score += Math.min(12, sharedLanguages.length * 6);
    if (target.isOnline) score += 4;
    if (target.isVerified) score += 3;
    if (target.profileCompleteness >= 85) score += 1;
    score = Math.min(99, score);

    const reason =
      sharedInterests.length > 0
        ? `Shared passion for ${sharedInterests.slice(0, 2).join(' & ')}${sharedLanguages.length ? ` · Speaks ${sharedLanguages[0]}` : ''}`
        : sharedLanguages.length > 0
          ? `Speaks ${sharedLanguages[0]} · Active right now`
          : 'High community engagement & verified profile';
    return { score, sharedInterests, sharedLanguages, reason };
  }

  @Get('public/featured')
  publicFeatured() {
    const active = this.store.state.users.filter(
      (u) => u.accountStatus === 'ACTIVE' && ['USER', 'CREATOR'].includes(u.role),
    );
    return {
      success: true,
      data: {
        profiles: active.slice(0, 8).map((u) => this.store.toSafeUser(u)),
        streams: this.store.state.streams
          .filter((s) => s.status === 'LIVE')
          .map((s) => ({
            ...s,
            host: this.store.toSafeUser(this.store.findUser(s.hostId)!),
          })),
        stats: {
          onlineMembers: 14820 + active.filter((u) => u.isOnline).length,
          liveStreams: this.store.state.streams.filter((s) => s.status === 'LIVE').length,
          partyRooms: this.store.state.partyRooms.length,
          countries: 142,
        },
      },
    };
  }

  @Get('discovery/profiles')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  discover(
    @CurrentUser() me: StoredUser,
    @Query('search') search?: string,
    @Query('filter') filter?: string,
    @Query('country') country?: string,
    @Query('language') language?: string,
    @Query('gender') gender?: string,
    @Query('interest') interest?: string,
    @Query('minAge') minAge?: string,
    @Query('maxAge') maxAge?: string,
  ) {
    let list = this.store.state.users.filter(
      (u) =>
        u.id !== me.id &&
        u.accountStatus === 'ACTIVE' &&
        ['USER', 'CREATOR'].includes(u.role) &&
        !this.store.isBlocked(me.id, u.id),
    );

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (u) =>
          u.displayName.toLowerCase().includes(q) ||
          u.handle.toLowerCase().includes(q) ||
          u.bio.toLowerCase().includes(q) ||
          u.interests.some((i) => i.toLowerCase().includes(q)),
      );
    }
    if (country && country !== 'All') list = list.filter((u) => u.country.toLowerCase() === country.toLowerCase());
    if (language && language !== 'All') list = list.filter((u) => u.languages.includes(language));
    if (gender && gender !== 'All') list = list.filter((u) => u.gender === gender);
    if (interest && interest !== 'All') list = list.filter((u) => u.interests.includes(interest));
    if (minAge) list = list.filter((u) => calcAge(u.dateOfBirth) >= Number(minAge));
    if (maxAge) list = list.filter((u) => calcAge(u.dateOfBirth) <= Number(maxAge));

    if (filter === 'online') list = list.filter((u) => u.isOnline);
    if (filter === 'verified') list = list.filter((u) => u.isVerified);
    if (filter === 'creators') list = list.filter((u) => u.isCreator);
    if (filter === 'new') list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const enriched = list.map((u) => {
      const compat = this.computeCompatibility(me, u);
      const isFollowing = this.store.state.follows.some((f) => f.followerId === me.id && f.followingId === u.id);
      return {
        ...this.store.toSafeUser(u),
        compatibilityScore: compat.score,
        sharedInterests: compat.sharedInterests,
        matchReason: compat.reason,
        isFollowing,
      };
    });

    if (filter === 'recommended' || !filter) {
      enriched.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
    } else if (filter === 'popular') {
      enriched.sort((a, b) => b.followersCount - a.followersCount);
    }

    return { success: true, data: enriched, meta: { total: enriched.length } };
  }

  @Get('users/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  getProfile(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const user = this.store.findUser(id);
    if (!user || user.accountStatus === 'DELETED') throw new NotFoundException('User not found');
    const compat = this.computeCompatibility(me, user);
    return {
      success: true,
      data: {
        ...this.store.toSafeUser(user),
        isFollowing: this.store.state.follows.some((f) => f.followerId === me.id && f.followingId === user.id),
        isBlocked: this.store.isBlocked(me.id, user.id),
        compatibilityScore: compat.score,
        sharedInterests: compat.sharedInterests,
      },
    };
  }

  @Patch('profile/onboarding')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  completeOnboarding(@CurrentUser() me: StoredUser, @Body() body: unknown) {
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues[0]?.message || 'Incomplete onboarding data');
    }
    const d = parsed.data;
    me.displayName = d.displayName;
    me.handle = d.handle.toLowerCase();
    me.avatarUrl = d.avatarUrl;
    me.dateOfBirth = d.dateOfBirth;
    me.gender = d.gender;
    me.lookingFor = d.lookingFor;
    me.bio = d.bio;
    me.interests = d.interests;
    me.languages = d.languages;
    me.country = d.country;
    me.cityLabel = d.cityLabel;
    me.locationConsent = d.locationConsent;
    me.onboardingCompleted = true;
    me.profileCompleteness = Math.min(100, 65 + d.interests.length * 4 + (d.verificationRequested ? 10 : 0));
    if (d.verificationRequested && !me.isVerified) {
      me.verificationStatus = 'PENDING';
    }
    this.store.save();
    return { success: true, data: { ...this.store.toSafeUser(me), email: me.email } };
  }

  @Patch('profile/me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  updateMyProfile(@CurrentUser() me: StoredUser, @Body() body: Partial<StoredUser>) {
    if (body.displayName && body.displayName.length >= 2) me.displayName = body.displayName.slice(0, 40);
    if (typeof body.bio === 'string') me.bio = body.bio.slice(0, 300);
    if (typeof body.cityLabel === 'string') me.cityLabel = body.cityLabel.slice(0, 60);
    if (typeof body.country === 'string') me.country = body.country.slice(0, 60);
    if (Array.isArray(body.interests)) me.interests = body.interests.slice(0, 10);
    if (Array.isArray(body.languages)) me.languages = body.languages.slice(0, 6);
    if (typeof body.locationConsent === 'boolean') me.locationConsent = body.locationConsent;
    if (typeof body.autoTranslate === 'boolean') me.autoTranslate = body.autoTranslate;
    if (typeof body.showOnlineStatus === 'boolean') me.showOnlineStatus = body.showOnlineStatus;
    if (typeof body.avatarUrl === 'string' && body.avatarUrl.length < 400_000) me.avatarUrl = body.avatarUrl;
    this.store.save();
    return { success: true, data: { ...this.store.toSafeUser(me), email: me.email } };
  }

  @Post('profile/verification-request')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  requestVerification(@CurrentUser() me: StoredUser) {
    if (me.isVerified) return { success: true, data: { status: 'VERIFIED' } };
    me.verificationStatus = 'PENDING';
    this.store.addAudit(me.id, 'MODERATION', 'VERIFICATION_REQUESTED', me.id);
    return { success: true, data: { status: 'PENDING' } };
  }

  @Post('users/:id/follow')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  toggleFollow(@CurrentUser() me: StoredUser, @Param('id') targetId: string) {
    if (me.id === targetId) throw new BadRequestException('Cannot follow yourself');
    const idx = this.store.state.follows.findIndex((f) => f.followerId === me.id && f.followingId === targetId);
    let following = false;
    if (idx >= 0) {
      this.store.state.follows.splice(idx, 1);
    } else {
      this.store.state.follows.push({ followerId: me.id, followingId: targetId });
      following = true;
      const n = this.store.addNotification(targetId, 'SOCIAL', 'New Follower', `${me.displayName} started following you.`);
      this.gateway.emitToUser(targetId, 'notification:new', n);
    }
    this.store.save();
    return { success: true, data: { following } };
  }

  @Post('users/:id/block')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  blockUser(@CurrentUser() me: StoredUser, @Param('id') targetId: string) {
    if (me.id === targetId) throw new BadRequestException('Cannot block yourself');
    if (!this.store.state.blocks.some((b) => b.blockerId === me.id && b.blockedId === targetId)) {
      this.store.state.blocks.push({ blockerId: me.id, blockedId: targetId });
      this.store.state.follows = this.store.state.follows.filter(
        (f) => !(f.followerId === me.id && f.followingId === targetId) && !(f.followerId === targetId && f.followingId === me.id),
      );
      this.store.save();
    }
    return { success: true, data: { blocked: true } };
  }

  @Delete('users/:id/block')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  unblockUser(@CurrentUser() me: StoredUser, @Param('id') targetId: string) {
    this.store.state.blocks = this.store.state.blocks.filter(
      (b) => !(b.blockerId === me.id && b.blockedId === targetId),
    );
    this.store.save();
    return { success: true, data: { blocked: false } };
  }

  @Get('blocks/me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  myBlocks(@CurrentUser() me: StoredUser) {
    const blockedIds = this.store.state.blocks.filter((b) => b.blockerId === me.id).map((b) => b.blockedId);
    const list = blockedIds.map((id) => this.store.findUser(id)).filter(Boolean).map((u) => this.store.toSafeUser(u!));
    return { success: true, data: list };
  }

  // ---------------------------------------------------------------------------
  // Matching Engine
  // ---------------------------------------------------------------------------

  @Post('matching/start')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  startMatching(@CurrentUser() me: StoredUser, @Body() body: { excludeIds?: string[] }) {
    if (!this.store.state.matchQueue.includes(me.id)) {
      this.store.state.matchQueue.push(me.id);
    }
    const exclude = new Set([me.id, ...(body?.excludeIds || [])]);
    const candidates = this.store.state.users
      .filter(
        (u) =>
          !exclude.has(u.id) &&
          u.accountStatus === 'ACTIVE' &&
          ['USER', 'CREATOR'].includes(u.role) &&
          !this.store.isBlocked(me.id, u.id),
      )
      .map((u) => {
        const compat = this.computeCompatibility(me, u);
        return {
          user: this.store.toSafeUser(u),
          compatibilityScore: compat.score,
          sharedInterests: compat.sharedInterests,
          sharedLanguages: compat.sharedLanguages,
          matchReason: compat.reason,
        };
      })
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore);

    const best = candidates[0] || null;
    if (!best) {
      return { success: true, data: { status: 'WAITING', candidate: null } };
    }
    const matchId = `mt-${crypto.randomUUID().slice(0, 8)}`;
    this.gateway.emitToUser(me.id, 'match:found', { matchId, candidate: best });
    return {
      success: true,
      data: {
        status: 'MATCH_FOUND',
        matchId,
        candidate: best,
      },
    };
  }

  @Post('matching/cancel')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  cancelMatching(@CurrentUser() me: StoredUser) {
    this.store.state.matchQueue = this.store.state.matchQueue.filter((id) => id !== me.id);
    this.store.save();
    return { success: true, data: { status: 'CANCELLED' } };
  }

  @Get('matching/history')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  matchHistory(@CurrentUser() me: StoredUser) {
    const calls = this.store.state.calls
      .filter((c) => c.callerId === me.id || c.calleeId === me.id)
      .slice(0, 20)
      .map((c) => {
        const peerId = c.callerId === me.id ? c.calleeId : c.callerId;
        const peer = this.store.findUser(peerId);
        return {
          id: c.id,
          peer: peer ? this.store.toSafeUser(peer) : null,
          status: c.status,
          billedMinutes: c.billedMinutes,
          totalCoinsCharged: c.totalCoinsCharged,
          rating: c.rating,
          createdAt: c.createdAt,
        };
      });
    return { success: true, data: calls };
  }
}
