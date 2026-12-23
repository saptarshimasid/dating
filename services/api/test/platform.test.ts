import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as crypto from 'node:crypto';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@vybeme/config';
import { isAtLeast18, registerSchema, sendGiftSchema } from '@vybeme/validation';
import {
  generateLiveKitToken,
  hashPassword,
  signJwt,
  verifyJwt,
  verifyPassword,
  verifyWebhookHmac,
} from '../src/common/auth-crypto';
import { StoreService } from '../src/common/store.service';
import { EconomyController } from '../src/modules/economy/economy.controller';
import { RealtimeGateway } from '../src/gateways/realtime.gateway';

describe('VYBEME Core Security & Financial Invariants', () => {
  it('enforces strict 18+ age eligibility during registration', () => {
    assert.equal(isAtLeast18('2000-01-01'), true);
    assert.equal(isAtLeast18('2015-05-01'), false);
    const bad = registerSchema.safeParse({
      email: 'minor@example.com',
      password: 'Password123',
      displayName: 'Minor',
      dateOfBirth: '2014-01-01',
      acceptedTerms: true,
    });
    assert.equal(bad.success, false);
  });

  it('hashes passwords securely and detects JWT tampering', () => {
    const hash = hashPassword('Vybeme@2026');
    assert.equal(verifyPassword('Vybeme@2026', hash), true);
    assert.equal(verifyPassword('WrongPass1', hash), false);

    const token = signJwt({ sub: 'u-test', role: 'USER', type: 'access' }, 300, 'access');
    const decoded = verifyJwt(token, 'access');
    assert.equal(decoded?.sub, 'u-test');
    assert.equal(verifyJwt(token, 'refresh'), null);
    assert.equal(verifyJwt(`${token}x`, 'access'), null);
  });

  it('strictly separates Moderation and Finance RBAC permissions', () => {
    const modPerms = new Set(ROLE_PERMISSIONS.MODERATOR);
    const finPerms = new Set(ROLE_PERMISSIONS.FINANCE_ADMIN);

    assert.equal(modPerms.has(PERMISSIONS.MOD_REVIEW_REPORTS), true);
    assert.equal(modPerms.has(PERMISSIONS.FIN_APPROVE_WITHDRAWALS), false);
    assert.equal(modPerms.has(PERMISSIONS.FIN_MANAGE_WALLETS), false);

    assert.equal(finPerms.has(PERMISSIONS.FIN_APPROVE_WITHDRAWALS), true);
    assert.equal(finPerms.has(PERMISSIONS.MOD_REVIEW_REPORTS), false);
    assert.equal(finPerms.has(PERMISSIONS.MOD_SUSPEND_USER), false);
  });

  it('verifies webhook HMAC signatures accurately', () => {
    const secret = 'test_webhook_secret';
    const body = JSON.stringify({ order_id: 'ord_123', amount: 499 });
    const sig = crypto.createHmac('sha256', secret).update(body).digest('hex');
    assert.equal(verifyWebhookHmac(body, sig, secret), true);
    assert.equal(verifyWebhookHmac(body, 'deadbeef', secret), false);
  });

  it('returns labeled dev preview mode when LiveKit credentials are omitted', () => {
    delete process.env.LIVEKIT_API_KEY;
    delete process.env.LIVEKIT_API_SECRET;
    const res = generateLiveKitToken('room-1', 'u-1', 'Test');
    assert.equal(res.token, null);
    assert.equal(res.mediaMode, 'webrtc-dev-preview');

    process.env.LIVEKIT_API_KEY = 'devkey';
    process.env.LIVEKIT_API_SECRET = 'devsecret1234567890';
    const live = generateLiveKitToken('room-1', 'u-1', 'Test');
    assert.equal(live.mediaMode, 'livekit');
    assert.equal(typeof live.token, 'string');
    assert.equal(live.token!.split('.').length, 3);
    delete process.env.LIVEKIT_API_KEY;
    delete process.env.LIVEKIT_API_SECRET;
  });

  it('executes atomic idempotent gift transactions without double-debiting', () => {
    const store = new StoreService();
    store.init();
    const fakeGateway = {
      emitToRoom: () => {},
      emitToUser: () => {},
      emitAll: () => {},
    } as unknown as RealtimeGateway;

    const econ = new EconomyController(store, fakeGateway);
    const marcus = store.findUser('u-marcus')!;
    const beforeCoins = store.ensureWallet(marcus.id).coins;
    const idemp = `test-idemp-${crypto.randomUUID()}`;

    const valid = sendGiftSchema.safeParse({
      giftId: 'g-rose',
      recipientId: 'u-elena',
      contextType: 'CHAT',
      contextId: 'conv-marcus-elena',
      idempotencyKey: idemp,
    });
    assert.equal(valid.success, true);

    const first = econ.sendGift(marcus, valid.data);
    assert.equal(first.data.wallet.coins, beforeCoins - 20);

    // Retry with identical idempotency key must NOT debit again
    const replay = econ.sendGift(marcus, valid.data);
    assert.equal(replay.data.wallet.coins, beforeCoins - 20);
    assert.equal((replay.data as { idempotentReplay?: boolean }).idempotentReplay, true);
  });

  it('prevents calling or matching blocked users', () => {
    const store = new StoreService();
    store.init();
    store.state.blocks.push({ blockerId: 'u-marcus', blockedId: 'u-sora' });
    assert.equal(store.isBlocked('u-marcus', 'u-sora'), true);
    assert.equal(store.isBlocked('u-sora', 'u-marcus'), true);
    assert.equal(store.isBlocked('u-marcus', 'u-elena'), false);
  });
});
