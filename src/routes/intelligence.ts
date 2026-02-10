import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi';
import { IntelligenceParamsSchema, IntelligenceResponseSchema, MarketIntelligenceSchema } from '../schemas/intelligence.js';
import { aggregateMarkets } from '../services/market-aggregator.js';
import { injectiveClient } from '../services/injective-client.js';
import { analyzeMarket } from '../services/ai-analyzer.js';
import { TTLCache, AI_CACHE_TTL } from '../services/cache.js';
import type { MarketIntelligence } from '../types/index.js';

const aiCache = new TTLCache<MarketIntelligence>(AI_CACHE_TTL);

const intelligenceRoute = createRoute({
  method: 'get',
  path: '/api/markets/{marketId}/intelligence',
  tags: ['Intelligence'],
  summary: 'Get AI-powered market intelligence',
  request: {
    params: IntelligenceParamsSchema,
  },
  responses: {
    200: {
      content: { 'application/json': { schema: IntelligenceResponseSchema } },
      description: 'AI market intelligence analysis',
    },
    404: {
      content: { 'application/json': { schema: z.object({ error: z.string(), message: z.string() }) } },
      description: 'Market not found',
    },
    503: {
      content: { 'application/json': { schema: z.object({ error: z.string(), message: z.string() }) } },
      description: 'AI service unavailable',
    },
  },
});

export const intelligenceApp = new OpenAPIHono();

intelligenceApp.openapi(intelligenceRoute, async (c) => {
  const { marketId } = c.req.valid('param');

  // Check cache
  const cached = aiCache.get(marketId);
  if (cached) {
    return c.json({
      intelligence: cached,
      meta: { analyzedAt: cached.analyzedAt, model: 'gemini-2.5-flash', cached: true },
    }, 200);
  }

  // Find market in aggregated data
  const allMarkets = await aggregateMarkets({ type: 'all', limit: 500 });
  const market = allMarkets.find((m) => m.marketId === marketId);

  if (!market) {
    return c.json({ error: 'NotFoundError', message: `Market ${marketId} not found` }, 404);
  }

  // Fetch orderbook + recent trades for richer analysis
  let orderbook;
  let recentTrades;

  try {
    if (market.marketType === 'spot') {
      const [ob, trades] = await Promise.all([
        injectiveClient.getSpotOrderbook(marketId),
        injectiveClient.getSpotTrades(marketId),
      ]);
      orderbook = {
        topBids: ob.buys.slice(0, 5).map((b) => ({ price: parseFloat(b.price), quantity: parseFloat(b.quantity) })),
        topAsks: ob.sells.slice(0, 5).map((a) => ({ price: parseFloat(a.price), quantity: parseFloat(a.quantity) })),
        spread: ob.sells.length > 0 && ob.buys.length > 0
          ? parseFloat(ob.sells[0].price) - parseFloat(ob.buys[0].price)
          : 0,
      };
      recentTrades = trades.slice(0, 10).map((t) => ({
        price: parseFloat(t.price),
        quantity: parseFloat(t.quantity),
        side: parseFloat(t.quantity) > 0 ? 'buy' as const : 'sell' as const,
      }));
    } else {
      const [ob, trades] = await Promise.all([
        injectiveClient.getDerivativeOrderbook(marketId),
        injectiveClient.getDerivativeTrades(marketId),
      ]);
      orderbook = {
        topBids: ob.buys.slice(0, 5).map((b) => ({ price: parseFloat(b.price), quantity: parseFloat(b.quantity) })),
        topAsks: ob.sells.slice(0, 5).map((a) => ({ price: parseFloat(a.price), quantity: parseFloat(a.quantity) })),
        spread: ob.sells.length > 0 && ob.buys.length > 0
          ? parseFloat(ob.sells[0].price) - parseFloat(ob.buys[0].price)
          : 0,
      };
      recentTrades = trades.slice(0, 10).map((t) => ({
        price: parseFloat(t.executionPrice),
        quantity: parseFloat(t.executionQuantity),
        side: t.tradeDirection === 'buy' ? 'buy' as const : 'sell' as const,
      }));
    }
  } catch {
    // Best-effort: analyze with market overview only
  }

  try {
    const intelligence = await analyzeMarket({ market, orderbook, recentTrades });
    aiCache.set(marketId, intelligence);

    return c.json({
      intelligence,
      meta: { analyzedAt: intelligence.analyzedAt, model: 'gemini-2.5-flash', cached: false },
    }, 200);
  } catch (error) {
    return c.json({
      error: 'ServiceUnavailable',
      message: 'AI analysis service is temporarily unavailable',
    }, 503);
  }
});
