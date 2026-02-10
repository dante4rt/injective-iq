import { z } from '@hono/zod-openapi';

export const AlertTypeEnum = z.enum(['volume_spike', 'whale_activity', 'funding_divergence', 'price_anomaly']);
export const SeverityEnum = z.enum(['low', 'medium', 'high', 'critical']);

export const AlertItemSchema = z.object({
  marketId: z.string(),
  ticker: z.string(),
  alertType: AlertTypeEnum.openapi({ description: 'Type of detected anomaly' }),
  severity: SeverityEnum.openapi({ description: 'Alert severity level' }),
  description: z.string().openapi({ description: 'AI-generated description of the anomaly' }),
  detectedAt: z.string().openapi({ description: 'Detection timestamp (ISO 8601)' }),
  metrics: z.record(z.string(), z.number()).openapi({ description: 'Quantitative metrics for the anomaly' }),
}).openapi('AlertItem');

export const AlertsQuerySchema = z.object({
  severity: SeverityEnum.optional().openapi({ description: 'Filter by severity level' }),
  type: AlertTypeEnum.optional().openapi({ description: 'Filter by alert type' }),
}).openapi('AlertsQuery');

export const AlertsResponseSchema = z.object({
  alerts: z.array(AlertItemSchema),
  meta: z.object({
    scannedMarkets: z.number(),
    alertsFound: z.number(),
    timestamp: z.string(),
  }),
}).openapi('AlertsResponse');
