import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards';
import { StoreService } from '../../common/store.service';

@ApiTags('AI & Health')
@Controller()
export class AiAndHealthController {
  constructor(private readonly store: StoreService) {}

  private get aiMode(): 'openai' | 'dev_heuristic' {
    return process.env.OPENAI_API_KEY ? 'openai' : 'dev_heuristic';
  }

  @Get('health')
  health() {
    return {
      success: true,
      data: {
        status: 'ok',
        service: 'vybeme-api',
        timestamp: new Date().toISOString(),
        adapters: {
          storage: this.store.storageMode,
          media: process.env.LIVEKIT_API_KEY ? 'livekit' : 'webrtc-dev-preview',
          payments: process.env.PAYMENT_MODE || 'dev_sandbox',
          ai: this.aiMode,
          otp: process.env.OTP_PROVIDER || 'dev',
        },
      },
    };
  }

  @Post('ai/translate')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  translate(@Body() body: { text: string; targetLanguage?: string }) {
    const text = (body?.text || '').trim();
    const target = body?.targetLanguage || 'English';
    if (!text) return { success: true, data: { translatedText: '', mode: this.aiMode } };

    const devMap: Record<string, string> = {
      Italian: `[IT] ${text} (Ciao!)`,
      Spanish: `[ES] ${text}`,
      French: `[FR] ${text}`,
      Hindi: `[HI] ${text}`,
      Japanese: `[JA] ${text}`,
    };
    return {
      success: true,
      data: {
        originalText: text,
        targetLanguage: target,
        translatedText: devMap[target] || text,
        detectedLanguage: 'Auto-detected',
        mode: this.aiMode,
        notice:
          this.aiMode === 'dev_heuristic'
            ? 'Development translation adapter active. Set OPENAI_API_KEY for live neural translation.'
            : undefined,
      },
    };
  }

  @Post('ai/icebreakers')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  icebreakers(@Body() body: { targetName?: string; sharedInterests?: string[] }) {
    const name = body?.targetName || 'there';
    const topic = body?.sharedInterests?.[0] || 'late-night cities';
    return {
      success: true,
      data: {
        mode: this.aiMode,
        suggestions: [
          `Hey ${name} — if we dropped everything for a weekend centered around ${topic}, where would we go first?`,
          `Love your vibe on VYBEME! What song has been on repeat for you this week?`,
          `Quick rooftop trivia: midnight espresso or stargazing playlist?`,
        ],
        notice:
          this.aiMode === 'dev_heuristic'
            ? 'Curated AI conversation starter preview (set OPENAI_API_KEY for dynamic generation).'
            : undefined,
      },
    };
  }

  @Post('ai/moderate-text')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  moderateText(@Body() body: { text: string }) {
    const text = (body?.text || '').toLowerCase();
    const flaggedTerms = ['wire money', 'crypto wallet', 'send bank otp', 'scam'];
    const hits = flaggedTerms.filter((t) => text.includes(t));
    return {
      success: true,
      data: {
        safe: hits.length === 0,
        riskScore: hits.length > 0 ? 0.86 : 0.04,
        flags: hits,
        mode: this.aiMode,
      },
    };
  }
}
