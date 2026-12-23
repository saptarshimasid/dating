import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import type { Server, Socket } from 'socket.io';
import { verifyJwt } from '../common/auth-crypto';
import { StoreService } from '../common/store.service';

@WebSocketGateway({
  cors: {
    origin: true,
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);
  private readonly userSockets = new Map<string, Set<string>>();

  constructor(private readonly store: StoreService) {}

  handleConnection(client: Socket) {
    const token =
      (client.handshake.auth?.token as string | undefined) ||
      (client.handshake.headers?.authorization as string | undefined)?.replace(/^Bearer\s+/i, '');
    if (!token) {
      client.data.userId = null;
      return;
    }
    const payload = verifyJwt(token, 'access');
    if (!payload) {
      client.disconnect(true);
      return;
    }
    const user = this.store.findUser(payload.sub);
    if (!user || user.accountStatus === 'SUSPENDED') {
      client.disconnect(true);
      return;
    }
    client.data.userId = user.id;
    client.join(`user:${user.id}`);

    const set = this.userSockets.get(user.id) || new Set<string>();
    set.add(client.id);
    this.userSockets.set(user.id, set);

    user.isOnline = true;
    user.lastActiveAt = new Date().toISOString();
    this.store.save();

    this.server.emit('presence:update', {
      userId: user.id,
      isOnline: true,
      lastActiveAt: user.lastActiveAt,
    });
    this.logger.log(`WS connected: ${user.displayName} (${client.id})`);
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.userId as string | null;
    if (!userId) return;
    const set = this.userSockets.get(userId);
    if (set) {
      set.delete(client.id);
      if (set.size === 0) {
        this.userSockets.delete(userId);
        const user = this.store.findUser(userId);
        if (user) {
          user.isOnline = false;
          user.lastActiveAt = new Date().toISOString();
          this.store.save();
          this.server.emit('presence:update', {
            userId,
            isOnline: false,
            lastActiveAt: user.lastActiveAt,
          });
        }
      }
    }
  }

  public emitToUser(userId: string, event: string, payload: unknown) {
    this.server?.to(`user:${userId}`).emit(event, payload);
  }

  public emitToRoom(room: string, event: string, payload: unknown) {
    this.server?.to(room).emit(event, payload);
  }

  public emitAll(event: string, payload: unknown) {
    this.server?.emit(event, payload);
  }

  @SubscribeMessage('room:join')
  handleJoinRoom(@ConnectedSocket() client: Socket, @MessageBody() data: { room: string }) {
    if (data?.room && typeof data.room === 'string' && data.room.length < 120) {
      client.join(data.room);
      return { ok: true, room: data.room };
    }
    return { ok: false };
  }

  @SubscribeMessage('room:leave')
  handleLeaveRoom(@ConnectedSocket() client: Socket, @MessageBody() data: { room: string }) {
    if (data?.room) client.leave(data.room);
    return { ok: true };
  }

  @SubscribeMessage('chat:typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; peerId: string; isTyping: boolean },
  ) {
    const userId = client.data.userId as string | null;
    if (!userId || !data?.peerId) return;
    this.emitToUser(data.peerId, 'chat:typing', {
      conversationId: data.conversationId,
      userId,
      isTyping: Boolean(data.isTyping),
    });
  }

  @SubscribeMessage('call:signal')
  handleCallSignal(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { callId: string; targetUserId: string; signalType: string; payload: unknown },
  ) {
    const userId = client.data.userId as string | null;
    if (!userId || !data?.targetUserId) return;
    this.emitToUser(data.targetUserId, 'call:signal', {
      callId: data.callId,
      fromUserId: userId,
      signalType: data.signalType,
      payload: data.payload,
    });
  }
}
