import type { RawAnomaly } from '../types/index.js';

export function buildAnomalyDetectionPrompt(anomalies: RawAnomaly[]): { system: string; user: string } {
  const system = `You are a crypto anomaly detection specialist. Analyze flagged market anomalies and provide detailed assessments.

Return ONLY valid JSON as an array of objects, one per anomaly, each with these exact fields:
- marketId: string (pass through from input)
- ticker: string (pass through from input)
- alertType: "volume_spike" | "whale_activity" | "funding_divergence" | "price_anomaly"
- severity: "low" | "medium" | "high" | "critical"
- description: string (2-3 sentence explanation of the anomaly and its implications)
- detectedAt: string (current ISO 8601 timestamp)
- metrics: object (pass through the original metrics from input)`;

  const anomalyList = anomalies
    .map((a, i) => `${i + 1}. Market: ${a.ticker} (${a.marketId})
   Type: ${a.anomalyType}
   Metrics: ${JSON.stringify(a.metrics)}`)
    .join('\n\n');

  const user = `Analyze these ${anomalies.length} flagged market anomalies:\n\n${anomalyList}`;

  return { system, user };
}
