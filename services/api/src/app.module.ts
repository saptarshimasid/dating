import { Module } from '@nestjs/common';
import { StoreService } from './common/store.service';
import { RealtimeGateway } from './gateways/realtime.gateway';
import { AuthController } from './modules/auth/auth.controller';
import { SocialController } from './modules/social/social.controller';
import { RealtimeController } from './modules/realtime/realtime.controller';
import { ContentController } from './modules/content/content.controller';
import { EconomyController } from './modules/economy/economy.controller';
import { GovernanceController } from './modules/governance/governance.controller';
import { AiAndHealthController } from './modules/ai/ai.controller';

@Module({
  controllers: [
    AuthController,
    SocialController,
    RealtimeController,
    ContentController,
    EconomyController,
    GovernanceController,
    AiAndHealthController,
  ],
  providers: [StoreService, RealtimeGateway],
})
export class AppModule {}
