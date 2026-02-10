import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import { MarketsQuerySchema, MarketsResponseSchema } from '../schemas/market.js';
import { aggregateMarkets, getTopMovers } from '../services/market-aggregator.js';

const marketsRoute = createRoute({
  method: 'get',
  path: '/api/markets',
  tags: ['Markets'],
  summary: 'List Injective markets',
  description: 'Returns aggregated market data for Injective spot and derivative markets, including top movers.',
  request: {
    query: MarketsQuerySchema,
  },
  responses: {
    200: {
      description: 'Market data with top movers',
      content: { 'application/json': { schema: MarketsResponseSchema } },
    },
    500: {
      description: 'Internal server error',
    },
  },
});

const app = new OpenAPIHono();

app.openapi(marketsRoute, async (c) => {
  const { type, sort, limit } = c.req.valid('query');

  const [markets, topMovers] = await Promise.all([
    aggregateMarkets({ type, sort, limit }),
    getTopMovers(5),
  ]);

  return c.json({
    markets,
    topMovers,
    meta: {
      total: markets.length,
      timestamp: new Date().toISOString(),
      cached: false,
    },
  }, 200);
});

export { app as marketsApp };
