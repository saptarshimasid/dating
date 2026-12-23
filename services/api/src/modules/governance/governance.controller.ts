import * as crypto from 'node:crypto';
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS, ROLE_PERMISSIONS, type UserRole } from '@vybeme/config';
import { contactFormSchema, createReportSchema } from '@vybeme/validation';
import { CurrentUser, JwtAuthGuard, PermissionsGuard, RequirePermissions, RequireRoles } from '../../common/guards';
import { StoreService, type StoredUser } from '../../common/store.service';

@ApiTags('Agency, Safety, Moderation, Finance & Admin')
@Controller()
export class GovernanceController {
  constructor(private readonly store: StoreService) {}

  // ---------------------------------------------------------------------------
  // Public Contact Tickets & CMS
  // ---------------------------------------------------------------------------

  @Post('public/contact')
  submitContact(@Body() body: unknown) {
    const parsed = contactFormSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]?.message);
    const ticket = {
      id: `tkt-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      status: 'OPEN' as const,
      createdAt: new Date().toISOString(),
    };
    this.store.state.tickets.unshift(ticket);
    this.store.save();
    return { success: true, data: ticket };
  }

  @Get('public/cms')
  publicCms() {
    return { success: true, data: this.store.state.cmsPages };
  }

  // ---------------------------------------------------------------------------
  // Notifications
  // ---------------------------------------------------------------------------

  @Get('notifications')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  myNotifications(@CurrentUser() me: StoredUser) {
    const list = this.store.state.notifications.filter((n) => n.userId === me.id).slice(0, 40);
    return { success: true, data: list };
  }

  @Post('notifications/read-all')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  markAllRead(@CurrentUser() me: StoredUser) {
    this.store.state.notifications.forEach((n) => {
      if (n.userId === me.id) n.isRead = true;
    });
    this.store.save();
    return { success: true, data: { updated: true } };
  }

  // ---------------------------------------------------------------------------
  // Safety & Reporting (All authenticated users)
  // ---------------------------------------------------------------------------

  @Post('reports')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  createReport(@CurrentUser() me: StoredUser, @Body() body: unknown) {
    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]?.message);
    const report = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      reporterId: me.id,
      ...parsed.data,
      status: 'OPEN' as const,
      createdAt: new Date().toISOString(),
      actions: [],
    };
    this.store.state.reports.unshift(report);
    this.store.addAudit(me.id, 'MODERATION', 'REPORT_CREATED', report.id, { reason: report.reason });
    this.store.save();
    return { success: true, data: report };
  }

  // ---------------------------------------------------------------------------
  // Agency Management Portal (Strict Agency Data Isolation!)
  // ---------------------------------------------------------------------------

  @Get('agency/dashboard')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.AGENCY_VIEW_EARNINGS)
  agencyDashboard(@CurrentUser() me: StoredUser) {
    const agency =
      this.store.state.agencies.find((a) => a.id === me.agencyId || a.ownerId === me.id) ||
      (me.role === 'SUPER_ADMIN' ? this.store.state.agencies[0] : null);
    if (!agency) throw new NotFoundException('No agency associated with this account');

    // Enforce strict isolation: non-super-admins can ONLY see their own agency
    if (me.role !== 'SUPER_ADMIN' && agency.ownerId !== me.id && !agency.managerIds.includes(me.id)) {
      throw new ForbiddenException('Access denied — strict agency data isolation enforced');
    }

    const hosts = agency.hostRecords
      .map((rec) => {
        const u = this.store.findUser(rec.hostUserId);
        if (!u) return null;
        const w = this.store.ensureWallet(u.id);
        return {
          ...rec,
          host: this.store.toSafeUser(u),
          totalDiamonds: w.diamonds,
          earningsInr: w.creatorEarningsInr,
        };
      })
      .filter(Boolean);

    const totalCommissionInr = agency.commissions.reduce((acc, c) => acc + c.amountInr, 0);
    return {
      success: true,
      data: {
        agency: {
          id: agency.id,
          name: agency.name,
          slug: agency.slug,
          description: agency.description,
          verified: agency.verified,
          commissionRate: agency.commissionRate,
        },
        hosts,
        commissions: agency.commissions,
        stats: {
          approvedHosts: agency.hostRecords.filter((h) => h.status === 'APPROVED').length,
          pendingHosts: agency.hostRecords.filter((h) => h.status === 'PENDING').length,
          totalCommissionInr: Number(totalCommissionInr.toFixed(2)),
          commissionRatePercent: Math.round(agency.commissionRate * 100),
        },
      },
    };
  }

  @Post('agency/hosts/:hostUserId/decision')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.AGENCY_MANAGE_HOSTS)
  decideHost(
    @CurrentUser() me: StoredUser,
    @Param('hostUserId') hostUserId: string,
    @Body() body: { status: 'APPROVED' | 'REJECTED' },
  ) {
    const agency = this.store.state.agencies.find((a) => a.id === me.agencyId || a.ownerId === me.id);
    if (!agency) throw new ForbiddenException('Agency access required');
    const rec = agency.hostRecords.find((h) => h.hostUserId === hostUserId);
    if (!rec) throw new NotFoundException('Host application not found in your agency');
    rec.status = body.status;
    if (body.status === 'APPROVED') {
      const host = this.store.findUser(hostUserId);
      if (host) {
        host.agencyId = agency.id;
        host.isCreator = true;
      }
    }
    this.store.addAudit(me.id, 'AGENCY', `HOST_${body.status}`, hostUserId, { agencyId: agency.id });
    this.store.save();
    return { success: true, data: rec };
  }

  // ---------------------------------------------------------------------------
  // Admin Dashboard Overview & Separated RBAC Modules
  // ---------------------------------------------------------------------------

  @Get('admin/overview')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequireRoles('MODERATOR', 'FINANCE_ADMIN', 'SUPER_ADMIN')
  adminOverview(@CurrentUser() me: StoredUser) {
    const perms = ROLE_PERMISSIONS[me.role] || [];
    const canMod = perms.includes(PERMISSIONS.MOD_REVIEW_REPORTS);
    const canFin = perms.includes(PERMISSIONS.FIN_VIEW_REVENUE);

    const activeUsers = this.store.state.users.filter((u) => u.accountStatus !== 'DELETED');
    const totalRevenueInr = canFin
      ? this.store.state.payments.filter((p) => p.status === 'VERIFIED').reduce((acc, p) => acc + p.amountInr, 0)
      : null;

    return {
      success: true,
      data: {
        role: me.role,
        capabilities: { canModerate: canMod, canFinance: canFin, isSuperAdmin: me.role === 'SUPER_ADMIN' },
        kpis: {
          totalUsers: activeUsers.length,
          onlineUsers: activeUsers.filter((u) => u.isOnline).length,
          verifiedUsers: activeUsers.filter((u) => u.isVerified).length,
          activeCalls: this.store.state.calls.filter((c) => c.status === 'CONNECTED' || c.status === 'RINGING').length,
          activeStreams: this.store.state.streams.filter((s) => s.status === 'LIVE').length,
          activePartyRooms: this.store.state.partyRooms.length,
          openReports: canMod ? this.store.state.reports.filter((r) => r.status === 'OPEN').length : null,
          pendingVerifications: canMod
            ? activeUsers.filter((u) => u.verificationStatus === 'PENDING').length
            : null,
          rechargeRevenueInr: totalRevenueInr,
          giftTransactions: canFin ? this.store.state.giftTransactions.length + 142 : null,
          pendingWithdrawals: canFin
            ? this.store.state.withdrawals.filter((w) => w.status === 'PENDING').length
            : null,
        },
        users: activeUsers.map((u) => ({
          ...this.store.toSafeUser(u),
          email: u.email,
        })),
        streams: this.store.state.streams.map((s) => ({
          id: s.id,
          title: s.title,
          category: s.category,
          status: s.status,
          viewerCount: s.viewerCount,
          hostName: this.store.findUser(s.hostId)?.displayName || 'Unknown',
        })),
        partyRooms: this.store.state.partyRooms.map((r) => ({
          id: r.id,
          title: r.title,
          participantCount: r.participantIds.length,
          capacity: r.capacity,
          isPrivate: r.isPrivate,
        })),
        agencies: this.store.state.agencies.map((a) => ({
          id: a.id,
          name: a.name,
          verified: a.verified,
          commissionRate: a.commissionRate,
          hostCount: a.hostRecords.length,
        })),
        reports: canMod ? this.store.state.reports : [],
        withdrawals: canFin
          ? this.store.state.withdrawals.map((w) => ({
              ...w,
              userName: this.store.findUser(w.userId)?.displayName || 'Unknown',
            }))
          : [],
        payments: canFin ? this.store.state.payments : [],
        gifts: canFin ? this.store.state.gifts : [],
        tickets: this.store.state.tickets,
        cmsPages: this.store.state.cmsPages,
        platformConfig: this.store.state.platformConfig,
        auditLogs: this.store.state.auditLogs.filter((l) => {
          if (me.role === 'SUPER_ADMIN') return true;
          if (me.role === 'MODERATOR') return l.domain === 'MODERATION';
          if (me.role === 'FINANCE_ADMIN') return l.domain === 'FINANCE';
          return false;
        }),
      },
    };
  }

  // Strictly MODERATION permission only (FINANCE_ADMIN gets 403)
  @Post('admin/moderation/reports/:id/action')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.MOD_REVIEW_REPORTS)
  actionReport(
    @CurrentUser() me: StoredUser,
    @Param('id') id: string,
    @Body() body: { actionType: 'DISMISS' | 'WARN' | 'SUSPEND'; notes: string },
  ) {
    const rep = this.store.state.reports.find((r) => r.id === id);
    if (!rep) throw new NotFoundException('Report not found');
    rep.status = body.actionType === 'DISMISS' ? 'DISMISSED' : 'ACTIONED';
    rep.actions.push({
      moderatorId: me.id,
      actionType: body.actionType,
      notes: body.notes || '',
      createdAt: new Date().toISOString(),
    });
    if (body.actionType === 'SUSPEND' && rep.targetUserId) {
      const target = this.store.findUser(rep.targetUserId);
      if (target && target.role !== 'SUPER_ADMIN') {
        target.accountStatus = 'SUSPENDED';
        target.isOnline = false;
      }
    }
    this.store.addAudit(me.id, 'MODERATION', `REPORT_${body.actionType}`, id, { notes: body.notes });
    this.store.save();
    return { success: true, data: rep };
  }

  @Post('admin/moderation/users/:id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.MOD_SUSPEND_USER)
  updateUserStatus(
    @CurrentUser() me: StoredUser,
    @Param('id') id: string,
    @Body() body: { status: 'ACTIVE' | 'RESTRICTED' | 'SUSPENDED' },
  ) {
    const u = this.store.findUser(id);
    if (!u) throw new NotFoundException('User not found');
    if (u.role === 'SUPER_ADMIN') throw new ForbiddenException('Cannot suspend a Super Admin');
    u.accountStatus = body.status;
    this.store.addAudit(me.id, 'MODERATION', `USER_STATUS_${body.status}`, id);
    this.store.save();
    return { success: true, data: { id: u.id, status: u.accountStatus } };
  }

  @Post('admin/moderation/verifications/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.MOD_REVIEW_VERIFICATIONS)
  reviewVerification(
    @CurrentUser() me: StoredUser,
    @Param('id') id: string,
    @Body() body: { decision: 'VERIFIED' | 'REJECTED' },
  ) {
    const u = this.store.findUser(id);
    if (!u) throw new NotFoundException('User not found');
    u.verificationStatus = body.decision;
    u.isVerified = body.decision === 'VERIFIED';
    this.store.addAudit(me.id, 'MODERATION', `VERIFICATION_${body.decision}`, id);
    this.store.save();
    return { success: true, data: { id: u.id, verificationStatus: u.verificationStatus, isVerified: u.isVerified } };
  }

  // Strictly FINANCE permission only (MODERATOR gets 403)
  @Post('admin/finance/withdrawals/:id/decision')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.FIN_APPROVE_WITHDRAWALS)
  decideWithdrawal(
    @CurrentUser() me: StoredUser,
    @Param('id') id: string,
    @Body() body: { decision: 'PAID' | 'REJECTED' },
  ) {
    const wd = this.store.state.withdrawals.find((w) => w.id === id);
    if (!wd) throw new NotFoundException('Withdrawal request not found');
    if (wd.status !== 'PENDING' && wd.status !== 'APPROVED') {
      throw new BadRequestException('Withdrawal has already been finalized');
    }
    const wallet = this.store.ensureWallet(wd.userId);
    wd.status = body.decision;
    wd.reviewedBy = me.id;
    wd.reviewedAt = new Date().toISOString();

    if (body.decision === 'REJECTED') {
      wallet.pendingRewardsInr = Math.max(0, wallet.pendingRewardsInr - wd.amountInr);
      wallet.withdrawableBalanceInr += wd.amountInr;
      this.store.appendLedger({
        walletId: wallet.id,
        userId: wd.userId,
        type: 'WITHDRAWAL_REFUND',
        currency: 'INR',
        amount: wd.amountInr,
        balanceAfter: wallet.withdrawableBalanceInr,
        referenceId: wd.id,
        idempotencyKey: `wd-refund-${wd.id}`,
        description: 'Rejected withdrawal returned to withdrawable balance',
      });
    } else {
      wallet.pendingRewardsInr = Math.max(0, wallet.pendingRewardsInr - wd.amountInr);
      this.store.appendLedger({
        walletId: wallet.id,
        userId: wd.userId,
        type: 'WITHDRAWAL_PAID',
        currency: 'INR',
        amount: -wd.amountInr,
        balanceAfter: wallet.withdrawableBalanceInr,
        referenceId: wd.id,
        idempotencyKey: `wd-paid-${wd.id}`,
        description: `Payout disbursed (${wd.method})`,
      });
    }
    this.store.addAudit(me.id, 'FINANCE', `WITHDRAWAL_${body.decision}`, wd.id, { amountInr: wd.amountInr });
    this.store.save();
    return { success: true, data: wd };
  }

  @Patch('admin/config')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ADMIN_MANAGE_CONFIG)
  updateConfig(@CurrentUser() me: StoredUser, @Body() body: Partial<typeof this.store.state.platformConfig>) {
    this.store.state.platformConfig = { ...this.store.state.platformConfig, ...body };
    this.store.addAudit(me.id, 'CONFIG', 'PLATFORM_CONFIG_UPDATED', undefined, body as Record<string, unknown>);
    this.store.save();
    return { success: true, data: this.store.state.platformConfig };
  }

  @Patch('admin/users/:id/role')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ADMIN_MANAGE_ROLES)
  updateUserRole(@CurrentUser() me: StoredUser, @Param('id') id: string, @Body() body: { role: UserRole }) {
    const u = this.store.findUser(id);
    if (!u) throw new NotFoundException('User not found');
    u.role = body.role;
    this.store.addAudit(me.id, 'CONFIG', 'USER_ROLE_CHANGED', id, { role: body.role });
    this.store.save();
    return { success: true, data: { id: u.id, role: u.role } };
  }
}
