import { z } from '@hono/zod-openapi';

export const IntelligenceParamsSchema = z.object({
  marketId: z.string().min(1).openapi({ description: 'Market ID to analyze', example: '0x...' }),
}).openapi('IntelligenceParams');

export const MarketIntelligenceSchema = z.object({
  marketId: z.string(),
  ticker: z.string(),
  sentiment: z.enum(['bullish', 'bearish', 'neutral']).openapi({ description: 'AI-assessed market sentiment' }),
  trendDirection: z.enum(['up', 'down', 'sideways']).openapi({ description: 'Current trend direction' }),
  trendStrength: z.number().min(1).max(10).openapi({ description: 'Trend strength 1-10', example: 7 }),
  riskLevel: z.enum(['low', 'medium', 'high']).openapi({ description: 'Risk assessment' }),
  supportLevels: z.array(z.number()).openapi({ description: 'Key support price levels' }),
  resistanceLevels: z.array(z.number()).openapi({ description: 'Key resistance price levels' }),
  keyInsight: z.string().openapi({ description: 'AI-generated key market insight' }),
  tradingRecommendation: z.string().openapi({ description: 'AI trading recommendation' }),
  analyzedAt: z.string().openapi({ description: 'Analysis timestamp (ISO 8601)' }),
}).openapi('MarketIntelligence');

export const IntelligenceResponseSchema = z.object({
  intelligence: MarketIntelligenceSchema,
  meta: z.object({
    analyzedAt: z.string(),
    model: z.string().openapi({ example: 'gpt-4o-mini' }),
    cached: z.boolean(),
  }),
}).openapi('IntelligenceResponse');
