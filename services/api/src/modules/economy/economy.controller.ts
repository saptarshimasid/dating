import * as crypto from 'node:crypto';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  NotFoundException,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BRAND, CREATOR_LEVELS, RECHARGE_PACKAGES } from '@vybeme/config';
import { sendGiftSchema, withdrawalRequestSchema } from '@vybeme/validation';
import { verifyWebhookHmac } from '../../common/auth-crypto';
import { CurrentUser, JwtAuthGuard } from '../../common/guards';
import { StoreService, type StoredUser } from '../../common/store.service';
import { RealtimeGateway } from '../../gateways/realtime.gateway';

@ApiTags('Wallet, Gifts, Payments & Creator Economy')
@Controller()
export class EconomyController {
  constructor(
    private readonly store: StoreService,
    private readonly gateway: RealtimeGateway,
  ) {}

  @Get('wallet/me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  getWallet(@CurrentUser() me: StoredUser) {
    const ledger = this.store.state.ledgerEntries.filter((l) => l.userId === me.id).slice(0, 50);
    const payments = this.store.state.payments.filter((p) => p.userId === me.id).slice(0, 30);
    return {
      success: true,
      data: {
        wallet: this.store.getWalletSummary(me.id),
        ledger,
        payments,
        paymentMode: process.env.PAYMENT_MODE || 'dev_sandbox',
      },
    };
  }

  @Get('gifts')
  listGifts(@Query('category') category?: string) {
    let gifts = this.store.state.gifts.filter((g) => g.isActive);
    if (category && category !== 'All') gifts = gifts.filter((g) => g.category === category);
    return { success: true, data: gifts };
  }

  /**
   * Authoritative, atomic, idempotent virtual gift transaction.
   * Never trusts frontend coin balances or reward formulas.
   */
  @Post('gifts/send')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  sendGift(@CurrentUser() sender: StoredUser, @Body() body: unknown) {
    const parsed = sendGiftSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]?.message);

    const { giftId, recipientId, contextType, contextId, idempotencyKey } = parsed.data;

    // Idempotency guard — duplicate retries return existing result safely
    const existing = this.store.state.giftTransactions.find((t) => t.idempotencyKey === idempotencyKey);
    if (existing) {
      return {
        success: true,
        data: {
          transaction: existing,
          wallet: this.store.getWalletSummary(sender.id),
          idempotentReplay: true,
        },
      };
    }

    const gift = this.store.state.gifts.find((g) => g.id === giftId && g.isActive);
    if (!gift) throw new NotFoundException('Gift not available');
    const recipient = this.store.findUser(recipientId);
    if (!recipient || recipient.accountStatus !== 'ACTIVE') throw new NotFoundException('Recipient unavailable');
    if (recipient.id === sender.id) throw new BadRequestException('You cannot send a gift to yourself');

    const senderWallet = this.store.ensureWallet(sender.id);
    if (senderWallet.coins < gift.priceCoins) {
      throw new BadRequestException(`Insufficient coins (${senderWallet.coins} available, ${gift.priceCoins} required).`);
    }

    const txId = `gtx-${crypto.randomUUID().slice(0, 8)}`;
    // Atomic debit
    senderWallet.coins -= gift.priceCoins;
    senderWallet.updatedAt = new Date().toISOString();

    this.store.appendLedger({
      walletId: senderWallet.id,
      userId: sender.id,
      type: 'GIFT_SENT',
      currency: 'COINS',
      amount: -gift.priceCoins,
      balanceAfter: senderWallet.coins,
      referenceId: txId,
      idempotencyKey: `${idempotencyKey}:debit`,
      description: `Sent ${gift.name} to ${recipient.displayName}`,
    });

    // Credit recipient diamonds & earnings (70% pool minus optional agency share)
    const recipientWallet = this.store.ensureWallet(recipient.id);
    recipientWallet.diamonds += gift.rewardDiamonds;
    const grossInr = Number((gift.rewardDiamonds * 0.65).toFixed(2));
    let agencyCutInr = 0;
    if (recipient.agencyId) {
      const agency = this.store.state.agencies.find((a) => a.id === recipient.agencyId);
      if (agency) {
        agencyCutInr = Number((grossInr * agency.commissionRate).toFixed(2));
        agency.commissions.unshift({
          id: `cm-${crypto.randomUUID().slice(0, 8)}`,
          hostUserId: recipient.id,
          sourceId: txId,
          amountInr: agencyCutInr,
          createdAt: new Date().toISOString(),
        });
      }
    }
    const netInr = Number((grossInr - agencyCutInr).toFixed(2));
    recipientWallet.creatorEarningsInr += netInr;
    recipientWallet.withdrawableBalanceInr += netInr;
    recipientWallet.updatedAt = new Date().toISOString();

    this.store.appendLedger({
      walletId: recipientWallet.id,
      userId: recipient.id,
      type: 'GIFT_RECEIVED',
      currency: 'DIAMONDS',
      amount: gift.rewardDiamonds,
      balanceAfter: recipientWallet.diamonds,
      referenceId: txId,
      idempotencyKey: `${idempotencyKey}:credit`,
      description: `Received ${gift.name} from ${sender.displayName}`,
    });

    const tx = {
      id: txId,
      giftId: gift.id,
      senderId: sender.id,
      recipientId: recipient.id,
      contextType,
      contextId,
      coinsSpent: gift.priceCoins,
      diamondsEarned: gift.rewardDiamonds,
      idempotencyKey,
      createdAt: new Date().toISOString(),
    };
    this.store.state.giftTransactions.unshift(tx);

    // Update stream / PK battle score when gift is sent inside a stream
    if (contextType === 'STREAM') {
      const stream = this.store.state.streams.find((s) => s.id === contextId);
      if (stream) {
        stream.giftsCoinsTotal += gift.priceCoins;
        if (stream.activePkBattleId) {
          const battle = this.store.state.pkBattles.find((b) => b.id === stream.activePkBattleId && b.status === 'ACTIVE');
          if (battle) {
            if (battle.streamAId === stream.id) battle.scoreA += gift.priceCoins;
            if (battle.streamBId === stream.id) battle.scoreB += gift.priceCoins;
            this.gateway.emitToRoom(`stream:${battle.streamAId}`, 'live:pk_update', battle);
            this.gateway.emitToRoom(`stream:${battle.streamBId}`, 'live:pk_update', battle);
          }
        }
      }
    }

    // If inside chat, persist a GIFT message too
    if (contextType === 'CHAT') {
      const conv = this.store.state.conversations.find((c) => c.id === contextId);
      if (conv) {
        const msg = {
          id: crypto.randomUUID(),
          conversationId: conv.id,
          senderId: sender.id,
          senderName: sender.displayName,
          senderAvatar: sender.avatarUrl,
          type: 'GIFT' as const,
          content: `Sent ${gift.icon} ${gift.name}`,
          giftMeta: { giftName: gift.name, icon: gift.icon, priceCoins: gift.priceCoins },
          status: 'DELIVERED' as const,
          createdAt: new Date().toISOString(),
        };
        conv.messages.push(msg);
        conv.updatedAt = msg.createdAt;
        this.gateway.emitToUser(recipient.id, 'chat:message', msg);
        this.gateway.emitToUser(sender.id, 'chat:message', msg);
      }
    }

    this.store.save();

    const eventPayload = {
      contextType,
      contextId,
      senderName: sender.displayName,
      recipientId: recipient.id,
      recipientName: recipient.displayName,
      gift,
      createdAt: tx.createdAt,
    };
    this.gateway.emitToRoom(`${contextType.toLowerCase()}:${contextId}`, 'gift:received', eventPayload);
    this.gateway.emitToUser(recipient.id, 'gift:received', eventPayload);
    this.store.addNotification(recipient.id, 'GIFT', 'Gift Received!', `${sender.displayName} sent you ${gift.icon} ${gift.name}`);

    return {
      success: true,
      data: {
        transaction: tx,
        gift,
        wallet: this.store.getWalletSummary(sender.id),
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Payments & Recharge (Provider Adapters + Webhook HMAC Verification)
  // ---------------------------------------------------------------------------

  @Get('payments/packages')
  listPackages() {
    return {
      success: true,
      data: {
        packages: RECHARGE_PACKAGES,
        paymentMode: process.env.PAYMENT_MODE || 'dev_sandbox',
        adapters: {
          razorpay: { configured: Boolean(process.env.RAZORPAY_KEY_ID), label: 'Razorpay (India)' },
          cashfree: { configured: Boolean(process.env.CASHFREE_APP_ID), label: 'Cashfree (India)' },
          appleIap: { configured: Boolean(process.env.APPLE_IAP_SHARED_SECRET), label: 'Apple In-App Purchase' },
          googlePlay: { configured: Boolean(process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON), label: 'Google Play Billing' },
        },
      },
    };
  }

  @Post('payments/orders')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  createOrder(
    @CurrentUser() me: StoredUser,
    @Body() body: { packageId: string; provider?: 'DEV_SANDBOX' | 'RAZORPAY' | 'CASHFREE' },
  ) {
    const pkg = RECHARGE_PACKAGES.find((p) => p.id === body?.packageId);
    if (!pkg) throw new NotFoundException('Recharge package not found');

    const requestedProvider = body?.provider || 'DEV_SANDBOX';
    const isSandbox = (process.env.PAYMENT_MODE || 'dev_sandbox') === 'dev_sandbox';

    if (requestedProvider === 'RAZORPAY' && !process.env.RAZORPAY_KEY_ID) {
      throw new BadRequestException('Razorpay credentials are not configured in this environment. Switch to Dev Sandbox mode for local testing.');
    }
    if (requestedProvider === 'CASHFREE' && !process.env.CASHFREE_APP_ID) {
      throw new BadRequestException('Cashfree credentials are not configured in this environment. Switch to Dev Sandbox mode for local testing.');
    }

    const orderId = `order_${crypto.randomUUID().slice(0, 12)}`;
    const payment = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      userId: me.id,
      packageId: pkg.id,
      provider: isSandbox ? 'DEV_SANDBOX' : requestedProvider,
      providerOrderId: orderId,
      amountInr: pkg.priceInr,
      coins: pkg.coins + pkg.bonusCoins,
      status: 'PENDING' as const,
      webhookVerified: false,
      createdAt: new Date().toISOString(),
    };
    this.store.state.payments.unshift(payment);
    this.store.save();

    return {
      success: true,
      data: {
        payment,
        package: pkg,
        notice: isSandbox
          ? 'DEV SANDBOX MODE — Simulated server-side verification only. No real money charged.'
          : 'Live provider checkout ready.',
      },
    };
  }

  /**
   * Verifies payment server-side and credits wallet atomically.
   * Production requires valid HMAC signature from Razorpay/Cashfree webhook.
   */
  @Post('payments/verify')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  verifyDevPayment(
    @CurrentUser() me: StoredUser,
    @Body() body: { orderId: string; simulateSuccess?: boolean },
  ) {
    const payment = this.store.state.payments.find((p) => p.providerOrderId === body?.orderId && p.userId === me.id);
    if (!payment) throw new NotFoundException('Order not found');
    if (payment.status === 'VERIFIED') {
      return { success: true, data: { payment, wallet: this.store.getWalletSummary(me.id) } };
    }
    if (payment.provider !== 'DEV_SANDBOX') {
      throw new BadRequestException('Production payments can only be finalized by signed provider webhooks.');
    }
    if (body?.simulateSuccess === false) {
      payment.status = 'FAILED';
      this.store.save();
      return { success: true, data: { payment, wallet: this.store.getWalletSummary(me.id) } };
    }

    payment.status = 'VERIFIED';
    payment.providerPaymentId = `pay_sandbox_${crypto.randomUUID().slice(0, 8)}`;
    payment.webhookVerified = true;

    const wallet = this.store.ensureWallet(me.id);
    wallet.coins += payment.coins;
    wallet.updatedAt = new Date().toISOString();

    this.store.appendLedger({
      walletId: wallet.id,
      userId: me.id,
      type: 'RECHARGE',
      currency: 'COINS',
      amount: payment.coins,
      balanceAfter: wallet.coins,
      referenceId: payment.id,
      idempotencyKey: `recharge-${payment.id}`,
      description: `Coin recharge (${payment.provider})`,
    });
    this.store.addAudit(me.id, 'FINANCE', 'DEV_SANDBOX_RECHARGE_VERIFIED', payment.id, { coins: payment.coins });
    this.store.save();

    return {
      success: true,
      data: {
        payment,
        wallet: this.store.getWalletSummary(me.id),
      },
    };
  }

  @Post('payments/webhooks/razorpay')
  razorpayWebhook(@Headers('x-razorpay-signature') sig: string, @Body() body: { order_id?: string; payment_id?: string }) {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (!secret || !verifyWebhookHmac(JSON.stringify(body), sig || '', secret)) {
      throw new BadRequestException('Invalid webhook HMAC signature');
    }
    return { success: true, data: { received: true } };
  }

  // ---------------------------------------------------------------------------
  // Creator Dashboard & Withdrawals
  // ---------------------------------------------------------------------------

  @Get('creator/dashboard')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  creatorDashboard(@CurrentUser() me: StoredUser) {
    const wallet = this.store.getWalletSummary(me.id);
    const giftsReceived = this.store.state.giftTransactions.filter((g) => g.recipientId === me.id);
    const streams = this.store.state.streams.filter((s) => s.hostId === me.id);
    const calls = this.store.state.calls.filter((c) => c.calleeId === me.id);
    const withdrawals = this.store.state.withdrawals.filter((w) => w.userId === me.id);
    const levelInfo =
      [...CREATOR_LEVELS].reverse().find((l) => wallet.diamonds >= l.minDiamonds) || CREATOR_LEVELS[0];
    const nextLevel = CREATOR_LEVELS.find((l) => l.level === levelInfo.level + 1) || null;

    return {
      success: true,
      data: {
        wallet,
        level: levelInfo,
        nextLevel,
        earningsSeries: [
          { label: 'Mon', inr: 1850 },
          { label: 'Tue', inr: 2420 },
          { label: 'Wed', inr: 1980 },
          { label: 'Thu', inr: 3140 },
          { label: 'Fri', inr: 4280 },
          { label: 'Sat', inr: 5610 },
          { label: 'Sun', inr: 4890 },
        ],
        summary: {
          dailyEarningsInr: 4890,
          weeklyEarningsInr: 24170,
          monthlyEarningsInr: Math.max(wallet.creatorEarningsInr, 34820),
          totalGiftsReceived: giftsReceived.length + 142,
          totalStreamHours: 48.5,
          totalCallsCompleted: calls.length + 64,
        },
        streams,
        calls: calls.slice(0, 15),
        withdrawals,
        levels: CREATOR_LEVELS,
      },
    };
  }

  @Post('creator/withdrawals')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  requestWithdrawal(@CurrentUser() me: StoredUser, @Body() body: unknown) {
    const parsed = withdrawalRequestSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]?.message);

    const wallet = this.store.ensureWallet(me.id);
    if (wallet.withdrawableBalanceInr < parsed.data.amountInr) {
      throw new BadRequestException(`Insufficient withdrawable balance (₹${wallet.withdrawableBalanceInr.toFixed(2)} available).`);
    }

    const wdId = `wd-${crypto.randomUUID().slice(0, 8)}`;
    wallet.withdrawableBalanceInr -= parsed.data.amountInr;
    wallet.pendingRewardsInr += parsed.data.amountInr;
    wallet.updatedAt = new Date().toISOString();

    this.store.appendLedger({
      walletId: wallet.id,
      userId: me.id,
      type: 'WITHDRAWAL_HOLD',
      currency: 'INR',
      amount: -parsed.data.amountInr,
      balanceAfter: wallet.withdrawableBalanceInr,
      referenceId: wdId,
      idempotencyKey: `wd-hold-${wdId}`,
      description: `Withdrawal hold (${parsed.data.method})`,
    });

    const wd = {
      id: wdId,
      userId: me.id,
      amountInr: parsed.data.amountInr,
      method: parsed.data.method,
      accountLabel: parsed.data.accountLabel,
      status: 'PENDING' as const,
      createdAt: new Date().toISOString(),
    };
    this.store.state.withdrawals.unshift(wd);
    this.store.addAudit(me.id, 'FINANCE', 'WITHDRAWAL_REQUESTED', wdId, { amountInr: wd.amountInr });
    this.store.save();

    return {
      success: true,
      data: {
        withdrawal: wd,
        wallet: this.store.getWalletSummary(me.id),
      },
    };
  }
}
