import { createRoute, OpenAPIHono } from '@hono/zod-openapi';
import { AlertsQuerySchema, AlertsResponseSchema } from '../schemas/alerts.js';
import { scanForAnomalies } from '../services/market-aggregator.js';
import { analyzeAnomalies } from '../services/ai-analyzer.js';
import { TTLCache, ALERT_CACHE_TTL } from '../services/cache.js';
import type { AlertItem } from '../types/index.js';

const alertCache = new TTLCache<AlertItem[]>(ALERT_CACHE_TTL);
const ALERT_CACHE_KEY = 'alerts:scan';

const alertsScanRoute = createRoute({
  method: 'get',
  path: '/api/alerts/scan',
  tags: ['Alerts'],
  summary: 'Scan markets for anomalies with AI analysis',
  request: {
    query: AlertsQuerySchema,
  },
  responses: {
    200: {
      content: { 'application/json': { schema: AlertsResponseSchema } },
      description: 'AI-analyzed market alerts',
    },
  },
});

export const alertsApp = new OpenAPIHono();

alertsApp.openapi(alertsScanRoute, async (c) => {
  const { severity, type } = c.req.valid('query');

  try {
    // Check cache for unfiltered results
    let alerts = alertCache.get(ALERT_CACHE_KEY);

    if (!alerts) {
      // Step 1: Heuristic pre-filter
      const rawAnomalies = await scanForAnomalies();

      // Step 2: AI analysis (only if anomalies found)
      if (rawAnomalies.length > 0) {
        alerts = await analyzeAnomalies(rawAnomalies);
      } else {
        alerts = [];
      }

      alertCache.set(ALERT_CACHE_KEY, alerts);
    }

    // Apply filters
    let filtered = alerts;
    if (severity) {
      filtered = filtered.filter((a) => a.severity === severity);
    }
    if (type) {
      filtered = filtered.filter((a) => a.alertType === type);
    }

    return c.json({
      alerts: filtered,
      meta: {
        scannedMarkets: alerts.length,
        alertsFound: filtered.length,
        timestamp: new Date().toISOString(),
      },
    }, 200);
  } catch (error) {
    console.error('[alerts] scan failed:', error);
    return c.json({
      alerts: [],
      meta: {
        scannedMarkets: 0,
        alertsFound: 0,
        timestamp: new Date().toISOString(),
      },
    }, 200);
  }
});
