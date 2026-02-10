import { z } from '@hono/zod-openapi';

export const MarketOverviewSchema = z.object({
  marketId: z.string().openapi({ description: 'Unique market identifier', example: '0x...' }),
  ticker: z.string().openapi({ description: 'Market ticker symbol', example: 'INJ/USDT' }),
  marketType: z.enum(['spot', 'derivative']).openapi({ description: 'Market type' }),
  lastPrice: z.number().openapi({ description: 'Current price', example: 23.45 }),
  priceChange24h: z.number().openapi({ description: '24h price change percentage', example: 5.2 }),
  volume24h: z.number().openapi({ description: '24h trading volume in USD', example: 1500000 }),
  liquidityDepth: z.number().openapi({ description: 'Orderbook depth within 2% of mid price in USD', example: 500000 }),
  volatility24h: z.number().openapi({ description: '24h price volatility (std dev)', example: 0.03 }),
}).openapi('MarketOverview');

export const MarketsQuerySchema = z.object({
  type: z.enum(['spot', 'derivative', 'all']).default('all').openapi({ description: 'Filter by market type' }),
  sort: z.enum(['volume', 'change', 'volatility']).default('volume').openapi({ description: 'Sort field' }),
  limit: z.coerce.number().int().min(1).max(100).default(20).openapi({ description: 'Number of results', example: 20 }),
}).openapi('MarketsQuery');

export const MarketsResponseSchema = z.object({
  markets: z.array(MarketOverviewSchema),
  topMovers: z.array(MarketOverviewSchema).openapi({ description: 'Top 5 markets by absolute price change' }),
  meta: z.object({
    total: z.number(),
    timestamp: z.string(),
    cached: z.boolean(),
  }),
}).openapi('MarketsResponse');
