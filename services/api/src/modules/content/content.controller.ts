import * as crypto from 'node:crypto';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createPostSchema, sendMessageSchema } from '@vybeme/validation';
import { CurrentUser, JwtAuthGuard } from '../../common/guards';
import { StoreService, type StoredConversation, type StoredPost, type StoredUser } from '../../common/store.service';
import { RealtimeGateway } from '../../gateways/realtime.gateway';

@ApiTags('Messaging & Social Feed')
@Controller()
export class ContentController {
  constructor(
    private readonly store: StoreService,
    private readonly gateway: RealtimeGateway,
  ) {}

  // ---------------------------------------------------------------------------
  // Real-time Messaging
  // ---------------------------------------------------------------------------

  private findOrCreateConversation(userAId: string, userBId: string): StoredConversation {
    let conv = this.store.state.conversations.find(
      (c) => (c.userAId === userAId && c.userBId === userBId) || (c.userAId === userBId && c.userBId === userAId),
    );
    if (!conv) {
      conv = {
        id: `conv-${crypto.randomUUID().slice(0, 8)}`,
        userAId,
        userBId,
        updatedAt: new Date().toISOString(),
        messages: [],
      };
      this.store.state.conversations.unshift(conv);
      this.store.save();
    }
    return conv;
  }

  @Get('conversations')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  listConversations(@CurrentUser() me: StoredUser, @Query('search') search?: string) {
    let list = this.store.state.conversations
      .filter((c) => c.userAId === me.id || c.userBId === me.id)
      .map((c) => {
        const peerId = c.userAId === me.id ? c.userBId : c.userAId;
        const peer = this.store.findUser(peerId);
        if (!peer) return null;
        const lastMessage = c.messages[c.messages.length - 1];
        const unreadCount = c.messages.filter((m) => m.senderId !== me.id && m.status !== 'READ').length;
        return {
          id: c.id,
          peer: this.store.toSafeUser(peer),
          lastMessage,
          unreadCount,
          updatedAt: c.updatedAt,
        };
      })
      .filter(Boolean) as {
      id: string;
      peer: ReturnType<StoreService['toSafeUser']>;
      lastMessage: unknown;
      unreadCount: number;
      updatedAt: string;
    }[];

    if (search) {
      const q = search.toLowerCase();
      list = list.filter((c) => c.peer.displayName.toLowerCase().includes(q));
    }
    list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { success: true, data: list };
  }

  @Post('conversations/with/:peerId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  openConversation(@CurrentUser() me: StoredUser, @Param('peerId') peerId: string) {
    const peer = this.store.findUser(peerId);
    if (!peer) throw new NotFoundException('User not found');
    if (this.store.isBlocked(me.id, peerId)) throw new ForbiddenException('Cannot message a blocked user');
    const conv = this.findOrCreateConversation(me.id, peerId);
    return {
      success: true,
      data: {
        id: conv.id,
        peer: this.store.toSafeUser(peer),
        messages: conv.messages,
        updatedAt: conv.updatedAt,
      },
    };
  }

  @Get('conversations/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  getConversation(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const conv = this.store.state.conversations.find((c) => c.id === id);
    if (!conv) throw new NotFoundException('Conversation not found');
    if (conv.userAId !== me.id && conv.userBId !== me.id) {
      throw new ForbiddenException('You are not a participant in this conversation');
    }
    // Mark peer messages as READ
    let changed = false;
    conv.messages.forEach((m) => {
      if (m.senderId !== me.id && m.status !== 'READ') {
        m.status = 'READ';
        changed = true;
      }
    });
    const peerId = conv.userAId === me.id ? conv.userBId : conv.userAId;
    if (changed) {
      this.store.save();
      this.gateway.emitToUser(peerId, 'chat:read', { conversationId: conv.id, userId: me.id });
    }
    const peer = this.store.findUser(peerId)!;
    return {
      success: true,
      data: {
        id: conv.id,
        peer: this.store.toSafeUser(peer),
        messages: conv.messages,
        updatedAt: conv.updatedAt,
      },
    };
  }

  @Post('conversations/:id/messages')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  sendMessage(@CurrentUser() me: StoredUser, @Param('id') id: string, @Body() body: unknown) {
    const conv = this.store.state.conversations.find((c) => c.id === id);
    if (!conv) throw new NotFoundException('Conversation not found');
    if (conv.userAId !== me.id && conv.userBId !== me.id) {
      throw new ForbiddenException('You are not a participant in this conversation');
    }
    const peerId = conv.userAId === me.id ? conv.userBId : conv.userAId;
    if (this.store.isBlocked(me.id, peerId)) {
      throw new ForbiddenException('Messaging blocked user is not allowed');
    }
    const parsed = sendMessageSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]?.message);

    const msg = {
      id: crypto.randomUUID(),
      conversationId: conv.id,
      senderId: me.id,
      senderName: me.displayName,
      senderAvatar: me.avatarUrl,
      type: parsed.data.type,
      content: parsed.data.content,
      mediaUrl: parsed.data.mediaUrl,
      status: 'DELIVERED' as const,
      createdAt: new Date().toISOString(),
    };
    conv.messages.push(msg);
    conv.updatedAt = msg.createdAt;
    this.store.save();

    this.gateway.emitToUser(peerId, 'chat:message', msg);
    this.gateway.emitToUser(me.id, 'chat:message', msg);
    this.store.addNotification(peerId, 'MESSAGE', me.displayName, msg.content.slice(0, 80));
    return { success: true, data: msg };
  }

  @Delete('conversations/:id/messages/:msgId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  deleteMessage(@CurrentUser() me: StoredUser, @Param('id') id: string, @Param('msgId') msgId: string) {
    const conv = this.store.state.conversations.find((c) => c.id === id);
    if (!conv) throw new NotFoundException('Conversation not found');
    const idx = conv.messages.findIndex((m) => m.id === msgId && m.senderId === me.id);
    if (idx < 0) throw new ForbiddenException('Can only delete your own messages');
    conv.messages.splice(idx, 1);
    this.store.save();
    return { success: true, data: { deleted: true } };
  }

  // ---------------------------------------------------------------------------
  // Social Feed & Moments
  // ---------------------------------------------------------------------------

  private serializePost(post: StoredPost, viewerId?: string) {
    const author = this.store.findUser(post.authorId)!;
    return {
      id: post.id,
      authorId: post.authorId,
      author: this.store.toSafeUser(author),
      caption: post.caption,
      mediaUrl: post.mediaUrl,
      mediaType: post.mediaType,
      hashtags: post.hashtags,
      likesCount: post.likeUserIds.length,
      commentsCount: post.comments.length,
      sharesCount: post.sharesCount,
      likedByMe: viewerId ? post.likeUserIds.includes(viewerId) : false,
      comments: post.comments,
      createdAt: post.createdAt,
    };
  }

  @Get('feed')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  listFeed(@CurrentUser() me: StoredUser, @Query('tab') tab = 'for_you') {
    let posts = this.store.state.posts.filter((p) => !p.deleted && !this.store.isBlocked(me.id, p.authorId));
    if (tab === 'following') {
      const followingSet = new Set(
        this.store.state.follows.filter((f) => f.followerId === me.id).map((f) => f.followingId),
      );
      followingSet.add(me.id);
      posts = posts.filter((p) => followingSet.has(p.authorId));
    } else if (tab === 'trending') {
      posts = [...posts].sort((a, b) => b.likeUserIds.length + b.sharesCount - (a.likeUserIds.length + a.sharesCount));
    } else {
      posts = [...posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return { success: true, data: posts.map((p) => this.serializePost(p, me.id)) };
  }

  @Post('feed')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  createPost(@CurrentUser() me: StoredUser, @Body() body: unknown) {
    const parsed = createPostSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]?.message);
    const post: StoredPost = {
      id: `post-${crypto.randomUUID().slice(0, 8)}`,
      authorId: me.id,
      caption: parsed.data.caption,
      mediaUrl: parsed.data.mediaUrl || '/images/feed-nightlife.jpg',
      mediaType: parsed.data.mediaType,
      hashtags: parsed.data.hashtags,
      likeUserIds: [],
      sharesCount: 0,
      comments: [],
      deleted: false,
      createdAt: new Date().toISOString(),
    };
    this.store.state.posts.unshift(post);
    this.store.save();
    return { success: true, data: this.serializePost(post, me.id) };
  }

  @Post('feed/:id/like')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  toggleLike(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const post = this.store.state.posts.find((p) => p.id === id && !p.deleted);
    if (!post) throw new NotFoundException('Post not found');
    const idx = post.likeUserIds.indexOf(me.id);
    let liked = false;
    if (idx >= 0) {
      post.likeUserIds.splice(idx, 1);
    } else {
      post.likeUserIds.push(me.id);
      liked = true;
    }
    this.store.save();
    return { success: true, data: { liked, likesCount: post.likeUserIds.length } };
  }

  @Post('feed/:id/comment')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  addComment(@CurrentUser() me: StoredUser, @Param('id') id: string, @Body() body: { content: string }) {
    const post = this.store.state.posts.find((p) => p.id === id && !p.deleted);
    if (!post) throw new NotFoundException('Post not found');
    const content = (body?.content || '').trim().slice(0, 500);
    if (!content) throw new BadRequestException('Comment cannot be empty');
    const comment = {
      id: crypto.randomUUID(),
      postId: post.id,
      authorId: me.id,
      authorName: me.displayName,
      authorAvatar: me.avatarUrl,
      content,
      createdAt: new Date().toISOString(),
      replies: [],
    };
    post.comments.push(comment);
    this.store.save();
    return { success: true, data: comment };
  }

  @Post('feed/:id/share')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  sharePost(@Param('id') id: string) {
    const post = this.store.state.posts.find((p) => p.id === id && !p.deleted);
    if (!post) throw new NotFoundException('Post not found');
    post.sharesCount += 1;
    this.store.save();
    return { success: true, data: { sharesCount: post.sharesCount } };
  }

  @Delete('feed/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  deletePost(@CurrentUser() me: StoredUser, @Param('id') id: string) {
    const post = this.store.state.posts.find((p) => p.id === id);
    if (!post) throw new NotFoundException('Post not found');
    if (post.authorId !== me.id && me.role !== 'MODERATOR' && me.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('You can only delete your own posts');
    }
    post.deleted = true;
    this.store.save();
    return { success: true, data: { deleted: true } };
  }
}
