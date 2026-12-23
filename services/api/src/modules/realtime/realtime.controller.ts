import * as crypto from 'node:crypto';
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createPartyRoomSchema, createStreamSchema } from '@vybeme/validation';
import { BRAND } from '@vybeme/config';
import { generateLiveKitToken } from '../../common/auth-crypto';
import { CurrentUser, JwtAuthGuard } from '../../common/guards';
import { StoreService, type StoredCall, type StoredPartyRoom, type StoredStream, type StoredUser } from '../../common/store.service';
import { RealtimeGateway } from '../../gateways/realtime.gateway';

@ApiTags('Video Calls, Live Streams & Party Rooms')
@Controller()
export class RealtimeController {
  constructor(
    private readonly store: StoreService,
    private readonly gateway: RealtimeGateway,
  ) {}

  private serializeCall(call: StoredCall) {
    const caller = this.store.findUser(call.callerId)!;
    const callee = this.store.findUser(call.calleeId)!;
    const durationSeconds =
      call.startedAt && call.endedAt
        ? Math.max(0, Math.round((new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime()) / 1000))
        : call.startedAt
          ? Math.max(0, Math.round((Date.now() - new Date(call.startedAt).getTime()) / 1000))
          : 0;
    return {
      ...call,
      caller: this.store.toSafeUser(caller),
      callee: this.store.toSafeUser(callee),
      durationSeconds,
    };
  }

  private serializeStream(s: StoredStream) {
    const host = this.store.findUser(s.hostId)!;
    const battle = s.activePkBattleId ? this.store.state.pkBattles.find((b) => b.id === s.activePkBattleId) : null;
    return {
      ...s,
      host: this.store.toSafeUser(host),
      activePkBattle: battle
        ? {
            ...battle,
            hostA: this.store.toSafeUser(this.store.findUser(battle.hostAId)!),
            hostB: this.store.toSafeUser(this.store.findUser(battle.hostBId)!),
          }
        : null,
    };
  }

  private serializeRoom(room: StoredPartyRoom) {
    const host = this.store.findUser(room.hostId)!;
    return {
      ...room,
      host: this.store.toSafeUser(host),
      participantCount: room.participantIds.length,
      seats: room.seats.map((seat) => ({
        ...seat,
        user: seat.userId && this.store.findUser(seat.userId) ? this.store.toSafeUser(this.store.findUser(seat.userId)!) : null,
      })),
      pendingMicRequests: room.pendingMicRequests
        .map((id) => this.store.findUser(id))
        .filter(Boolean)
        .map((u) => ({ userId: u!.id, displayName: u!.displayName, avatarUrl: u!.avatarUrl })),
    };
  }

  // ---------------------------------------------------------------------------
  // 1-to-1 Video Calling (LiveKit token + authoritative billing)
  // ---------------------------------------------------------------------------

  @Get('calls')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  myCalls(@CurrentUser() me: StoredUser) {
    const calls = this.store.state.calls
      .filter((c) => c.callerId === me.id || c.calleeId === me.id)
      .slice(0, 30)
      .map((c) => this.serializeCall(c));
    return { success: true, data: calls };
  }

  @Post('calls/initiate')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  initiateCall(@CurrentUser() me: StoredUser, @Body() body: { calleeId: string }) {
    const callee = this.store.findUser(body?.calleeId);
    if (!callee || callee.accountStatus !== 'ACTIVE') throw new NotFoundException('Recipient unavailable');
    if (callee.id === me.id) throw new BadRequestException('Cannot call yourself');
    if (this.store.isBlocked(me.id, callee.id)) throw new ForbiddenException('Calling blocked user is not permitted');

    const rate = callee.isCreator ? callee.creatorRatePerMin : this.store.state.platformConfig.defaultCallCoinsPerMinute;
    const callerWallet = this.store.ensureWallet(me.id);
    if (callerWallet.coins < rate) {
      throw new BadRequestException(`Insufficient balance. You need at least ${rate} coins to start this call.`);
    }

    const callId = `call-${crypto.randomUUID().slice(0, 8)}`;
    const roomName = `vybeme-call-${callId}`;
    const call: StoredCall = {
      id: callId,
      roomName,
      callerId: me.id,
      calleeId: callee.id,
      status: 'RINGING',
      ratePerMinuteCoins: rate,
      billedMinutes: 0,
      totalCoinsCharged: 0,
      createdAt: new Date().toISOString(),
    };
    this.store.state.calls.unshift(call);
    this.store.save();

    const lk = generateLiveKitToken(roomName, me.id, me.displayName);
    const serialized = this.serializeCall(call);
    this.gateway.emitToUser(callee.id, 'call:incoming', serialized);

    return {
      success: true,
      data: {
        call: serialized,
        livekitToken: lk.token,
        livekitUrl: lk.url,
        mediaMode: lk.mediaMode,
      },
    };
  }

  @Get('calls/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  getCall(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const call = this.store.state.calls.find((c) => c.id === id);
    if (!call) throw new NotFoundException('Call session not found');
    if (call.callerId !== me.id && call.calleeId !== me.id && me.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Not authorized for this call');
    }
    const lk = generateLiveKitToken(call.roomName, me.id, me.displayName);
    return {
      success: true,
      data: {
        call: this.serializeCall(call),
        livekitToken: lk.token,
        livekitUrl: lk.url,
        mediaMode: lk.mediaMode,
      },
    };
  }

  @Post('calls/:id/accept')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  acceptCall(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const call = this.store.state.calls.find((c) => c.id === id);
    if (!call) throw new NotFoundException('Call not found');
    if (call.callerId !== me.id && call.calleeId !== me.id) throw new ForbiddenException('Unauthorized');
    if (call.status === 'ENDED') throw new BadRequestException('Call already ended');

    call.status = 'CONNECTED';
    if (!call.startedAt) call.startedAt = new Date().toISOString();
    // Charge first minute authoritatively upon connect
    this.chargeCallMinute(call, 1);
    this.store.save();

    const payload = {
      callId: call.id,
      status: call.status,
      billedMinutes: call.billedMinutes,
      totalCoinsCharged: call.totalCoinsCharged,
    };
    this.gateway.emitToUser(call.callerId, 'call:state', payload);
    this.gateway.emitToUser(call.calleeId, 'call:state', payload);
    return { success: true, data: this.serializeCall(call) };
  }

  @Post('calls/:id/tick')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  billTick(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const call = this.store.state.calls.find((c) => c.id === id);
    if (!call) throw new NotFoundException('Call not found');
    if (call.callerId !== me.id && call.calleeId !== me.id) throw new ForbiddenException('Unauthorized');
    if (call.status !== 'CONNECTED' || !call.startedAt) {
      return { success: true, data: this.serializeCall(call) };
    }
    const elapsedMinutes = Math.max(1, Math.floor((Date.now() - new Date(call.startedAt).getTime()) / 60_000) + 1);
    if (elapsedMinutes > call.billedMinutes) {
      const ok = this.chargeCallMinute(call, elapsedMinutes);
      if (!ok) {
        call.status = 'INSUFFICIENT_BALANCE';
        call.endedAt = new Date().toISOString();
      }
      this.store.save();
    }
    return {
      success: true,
      data: {
        call: this.serializeCall(call),
        callerCoins: this.store.ensureWallet(call.callerId).coins,
      },
    };
  }

  private chargeCallMinute(call: StoredCall, minuteIndex: number): boolean {
    const key = `call-bill-${call.id}-m${minuteIndex}`;
    if (this.store.state.ledgerEntries.some((l) => l.idempotencyKey === key)) return true;

    const callerWallet = this.store.ensureWallet(call.callerId);
    if (callerWallet.coins < call.ratePerMinuteCoins) return false;

    callerWallet.coins -= call.ratePerMinuteCoins;
    callerWallet.updatedAt = new Date().toISOString();
    call.billedMinutes = minuteIndex;
    call.totalCoinsCharged += call.ratePerMinuteCoins;

    this.store.appendLedger({
      walletId: callerWallet.id,
      userId: call.callerId,
      type: 'CALL_DEBIT',
      currency: 'COINS',
      amount: -call.ratePerMinuteCoins,
      balanceAfter: callerWallet.coins,
      referenceId: call.id,
      idempotencyKey: key,
      description: `Video call minute #${minuteIndex}`,
    });

    const callee = this.store.findUser(call.calleeId);
    if (callee && callee.isCreator) {
      const calleeWallet = this.store.ensureWallet(callee.id);
      const earnedDiamonds = Math.round(call.ratePerMinuteCoins * (1 - BRAND.platformGiftCommissionRate));
      const earnedInr = Number((earnedDiamonds * 0.65).toFixed(2));
      calleeWallet.diamonds += earnedDiamonds;
      calleeWallet.creatorEarningsInr += earnedInr;
      calleeWallet.withdrawableBalanceInr += earnedInr;
      calleeWallet.updatedAt = new Date().toISOString();

      this.store.appendLedger({
        walletId: calleeWallet.id,
        userId: callee.id,
        type: 'CALL_EARNING',
        currency: 'INR',
        amount: earnedInr,
        balanceAfter: calleeWallet.withdrawableBalanceInr,
        referenceId: call.id,
        idempotencyKey: `call-earn-${call.id}-m${minuteIndex}`,
        description: `Video call earning minute #${minuteIndex}`,
      });
    }
    return true;
  }

  @Post('calls/:id/end')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  endCall(@CurrentUser() me: StoredUser, @Param('id') id: string, @Body() body: { rating?: number; feedback?: string }) {
    const call = this.store.state.calls.find((c) => c.id === id);
    if (!call) throw new NotFoundException('Call not found');
    if (call.callerId !== me.id && call.calleeId !== me.id) throw new ForbiddenException('Unauthorized');
    call.status = 'ENDED';
    call.endedAt = call.endedAt || new Date().toISOString();
    if (typeof body?.rating === 'number') call.rating = Math.min(5, Math.max(1, body.rating));
    if (typeof body?.feedback === 'string') call.feedback = body.feedback.slice(0, 400);
    this.store.save();

    const payload = { callId: call.id, status: 'ENDED', billedMinutes: call.billedMinutes, totalCoinsCharged: call.totalCoinsCharged };
    this.gateway.emitToUser(call.callerId, 'call:state', payload);
    this.gateway.emitToUser(call.calleeId, 'call:state', payload);
    return { success: true, data: this.serializeCall(call) };
  }

  // ---------------------------------------------------------------------------
  // Live Streaming & PK Battles
  // ---------------------------------------------------------------------------

  @Get('streams')
  listStreams() {
    const list = this.store.state.streams
      .filter((s) => s.status === 'LIVE')
      .map((s) => this.serializeStream(s));
    return { success: true, data: list };
  }

  @Get('streams/:id')
  getStream(@Param('id') id: string) {
    const s = this.store.state.streams.find((x) => x.id === id);
    if (!s) throw new NotFoundException('Live stream not found');
    return { success: true, data: this.serializeStream(s) };
  }

  @Post('streams')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  startStream(@CurrentUser() me: StoredUser, @Body() body: unknown) {
    const parsed = createStreamSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]?.message);
    const stream: StoredStream = {
      id: `str-${crypto.randomUUID().slice(0, 8)}`,
      hostId: me.id,
      title: parsed.data.title,
      category: parsed.data.category,
      coverUrl: parsed.data.coverUrl || '/images/live-acoustic.jpg',
      tags: parsed.data.tags,
      status: 'LIVE',
      viewerCount: 1,
      likesCount: 0,
      giftsCoinsTotal: 0,
      startedAt: new Date().toISOString(),
      activePkBattleId: null,
      comments: [],
      moderators: [],
    };
    this.store.state.streams.unshift(stream);
    this.store.save();
    return { success: true, data: this.serializeStream(stream) };
  }

  @Post('streams/:id/end')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  endStream(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const s = this.store.state.streams.find((x) => x.id === id);
    if (!s) throw new NotFoundException('Stream not found');
    if (s.hostId !== me.id && me.role !== 'MODERATOR' && me.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only host or moderator can end this stream');
    }
    s.status = 'ENDED';
    s.endedAt = new Date().toISOString();
    this.store.save();
    return { success: true, data: { ended: true } };
  }

  @Post('streams/:id/like')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  likeStream(@Param('id') id: string) {
    const s = this.store.state.streams.find((x) => x.id === id);
    if (!s) throw new NotFoundException('Stream not found');
    s.likesCount += 1;
    this.store.save();
    this.gateway.emitToRoom(`stream:${id}`, 'live:like', { streamId: id, likesCount: s.likesCount });
    return { success: true, data: { likesCount: s.likesCount } };
  }

  @Post('streams/:id/comment')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  commentStream(@CurrentUser() me: StoredUser, @Param('id') id: string, @Body() body: { text: string }) {
    const s = this.store.state.streams.find((x) => x.id === id);
    if (!s) throw new NotFoundException('Stream not found');
    const text = (body?.text || '').trim().slice(0, 300);
    if (!text) throw new BadRequestException('Comment cannot be empty');
    const c = { id: crypto.randomUUID(), userId: me.id, userName: me.displayName, text, createdAt: new Date().toISOString() };
    s.comments.push(c);
    if (s.comments.length > 80) s.comments.shift();
    this.store.save();
    this.gateway.emitToRoom(`stream:${id}`, 'live:comment', { streamId: id, ...c });
    return { success: true, data: c };
  }

  @Post('streams/:id/pk/invite')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  invitePk(@CurrentUser() me: StoredUser, @Param('id') streamAId: string, @Body() body: { targetStreamId: string }) {
    const streamA = this.store.state.streams.find((x) => x.id === streamAId);
    const streamB = this.store.state.streams.find((x) => x.id === body?.targetStreamId);
    if (!streamA || !streamB) throw new NotFoundException('Both live streams must exist');
    if (streamA.id === streamB.id) throw new BadRequestException('Choose a different creator stream');
    const battle = {
      id: `pk-${crypto.randomUUID().slice(0, 8)}`,
      streamAId: streamA.id,
      streamBId: streamB.id,
      hostAId: streamA.hostId,
      hostBId: streamB.hostId,
      scoreA: 0,
      scoreB: 0,
      status: 'ACTIVE' as const,
      durationSeconds: 300,
      endsAt: new Date(Date.now() + 5 * 60_000).toISOString(),
      winnerId: null,
    };
    this.store.state.pkBattles.unshift(battle);
    streamA.activePkBattleId = battle.id;
    streamB.activePkBattleId = battle.id;
    this.store.save();
    this.gateway.emitToRoom(`stream:${streamA.id}`, 'live:pk_update', battle);
    this.gateway.emitToRoom(`stream:${streamB.id}`, 'live:pk_update', battle);
    return { success: true, data: battle };
  }

  @Get('pk-battles')
  listPkBattles() {
    return {
      success: true,
      data: this.store.state.pkBattles.map((b) => ({
        ...b,
        hostA: this.store.toSafeUser(this.store.findUser(b.hostAId)!),
        hostB: this.store.toSafeUser(this.store.findUser(b.hostBId)!),
      })),
    };
  }

  // ---------------------------------------------------------------------------
  // Party Rooms
  // ---------------------------------------------------------------------------

  @Get('party-rooms')
  listPartyRooms() {
    return { success: true, data: this.store.state.partyRooms.map((r) => this.serializeRoom(r)) };
  }

  @Get('party-rooms/:id')
  getPartyRoom(@Param('id') id: string) {
    const r = this.store.state.partyRooms.find((x) => x.id === id);
    if (!r) throw new NotFoundException('Party Room not found');
    return { success: true, data: this.serializeRoom(r) };
  }

  @Post('party-rooms')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  createPartyRoom(@CurrentUser() me: StoredUser, @Body() body: unknown) {
    const parsed = createPartyRoomSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]?.message);
    const room: StoredPartyRoom = {
      id: `pr-${crypto.randomUUID().slice(0, 8)}`,
      hostId: me.id,
      title: parsed.data.title,
      description: parsed.data.description,
      coverUrl: parsed.data.coverUrl || '/images/party-rooftop.jpg',
      isPrivate: parsed.data.isPrivate,
      category: parsed.data.category,
      capacity: parsed.data.capacity,
      participantIds: [me.id],
      seats: Array.from({ length: 8 }, (_, idx) => ({
        seatNumber: idx + 1,
        userId: idx === 0 ? me.id : null,
        isMuted: idx !== 0,
        isSpeaking: false,
        isLocked: false,
      })),
      pendingMicRequests: [],
      activeGame: null,
      messages: [
        { id: crypto.randomUUID(), userId: me.id, userName: me.displayName, text: 'Welcome to the room! Request a mic seat to join the voice stage.', createdAt: new Date().toISOString() },
      ],
      createdAt: new Date().toISOString(),
    };
    this.store.state.partyRooms.unshift(room);
    this.store.save();
    return { success: true, data: this.serializeRoom(room) };
  }

  @Post('party-rooms/:id/join')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  joinRoom(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const r = this.store.state.partyRooms.find((x) => x.id === id);
    if (!r) throw new NotFoundException('Party Room not found');
    if (!r.participantIds.includes(me.id)) {
      if (r.participantIds.length >= r.capacity) throw new BadRequestException('Room is at full capacity');
      r.participantIds.push(me.id);
    }
    this.store.save();
    const data = this.serializeRoom(r);
    this.gateway.emitToRoom(`party:${id}`, 'party:update', data);
    return { success: true, data };
  }

  @Post('party-rooms/:id/mic-request')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  requestMic(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const r = this.store.state.partyRooms.find((x) => x.id === id);
    if (!r) throw new NotFoundException('Room not found');
    const emptySeat = r.seats.find((s) => !s.userId && !s.isLocked);
    if (!emptySeat) throw new BadRequestException('All mic seats are currently occupied');
    if (r.hostId === me.id || r.seats.every((s) => s.userId !== me.id)) {
      // Auto-seat in open dev room or queue request
      if (!r.isPrivate) {
        emptySeat.userId = me.id;
        emptySeat.isMuted = false;
      } else if (!r.pendingMicRequests.includes(me.id)) {
        r.pendingMicRequests.push(me.id);
      }
    }
    this.store.save();
    const data = this.serializeRoom(r);
    this.gateway.emitToRoom(`party:${id}`, 'party:update', data);
    return { success: true, data };
  }

  @Post('party-rooms/:id/mic-toggle')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  toggleMic(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const r = this.store.state.partyRooms.find((x) => x.id === id);
    if (!r) throw new NotFoundException('Room not found');
    const seat = r.seats.find((s) => s.userId === me.id);
    if (seat) {
      seat.isMuted = !seat.isMuted;
      seat.isSpeaking = !seat.isMuted;
    }
    this.store.save();
    const data = this.serializeRoom(r);
    this.gateway.emitToRoom(`party:${id}`, 'party:update', data);
    return { success: true, data };
  }

  @Post('party-rooms/:id/chat')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  chatRoom(@CurrentUser() me: StoredUser, @Param('id') id: string, @Body() body: { text: string }) {
    const r = this.store.state.partyRooms.find((x) => x.id === id);
    if (!r) throw new NotFoundException('Room not found');
    const text = (body?.text || '').trim().slice(0, 300);
    if (!text) throw new BadRequestException('Message empty');
    const msg = { id: crypto.randomUUID(), userId: me.id, userName: me.displayName, text, createdAt: new Date().toISOString() };
    r.messages.push(msg);
    if (r.messages.length > 100) r.messages.shift();
    this.store.save();
    this.gateway.emitToRoom(`party:${id}`, 'party:chat', { roomId: id, ...msg });
    return { success: true, data: msg };
  }
}
