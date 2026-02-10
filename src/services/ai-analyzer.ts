import type { MarketIntelligence, AlertItem, MarketOverview, RawAnomaly } from '../types/index.js';
import { MarketIntelligenceSchema } from '../schemas/intelligence.js';
import { AlertItemSchema } from '../schemas/alerts.js';
import { buildMarketIntelligencePrompt } from '../prompts/market-intelligence.js';
import { buildAnomalyDetectionPrompt } from '../prompts/anomaly-detection.js';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'google/gemini-2.5-flash';

interface OrderbookSummary {
  topBids: { price: number; quantity: number }[];
  topAsks: { price: number; quantity: number }[];
  spread: number;
}

export interface MarketAnalysisInput {
  market: MarketOverview;
  orderbook?: OrderbookSummary;
  recentTrades?: { price: number; quantity: number; side: 'buy' | 'sell' }[];
}

async function callLLM(system: string, user: string): Promise<Record<string, unknown>> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY environment variable is not set');
  }

  const response = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenRouter API error (${response.status}): ${body}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('LLM returned empty response');
  }

  try {
    return JSON.parse(content);
  } catch {
    throw new Error(`Failed to parse LLM response as JSON: ${content.slice(0, 200)}`);
  }
}

export async function analyzeMarket(marketData: MarketAnalysisInput): Promise<MarketIntelligence> {
  const { system, user } = buildMarketIntelligencePrompt(marketData);
  const raw = await callLLM(system, user);

  const enriched = {
    ...raw,
    marketId: marketData.market.marketId,
    ticker: marketData.market.ticker,
    analyzedAt: new Date().toISOString(),
  };

  const result = MarketIntelligenceSchema.safeParse(enriched);
  if (!result.success) {
    throw new Error(`AI response validation failed: ${result.error.message}`);
  }

  return result.data as MarketIntelligence;
}

export async function analyzeAnomalies(rawAnomalies: RawAnomaly[]): Promise<AlertItem[]> {
  if (rawAnomalies.length === 0) return [];

  const { system, user } = buildAnomalyDetectionPrompt(rawAnomalies);
  const raw = await callLLM(system, user);

  const items = Array.isArray(raw) ? raw : (raw as Record<string, unknown>).alerts ?? raw;
  if (!Array.isArray(items)) {
    throw new Error('AI response is not an array of alerts');
  }

  return items.map((item, i) => {
    const result = AlertItemSchema.safeParse(item);
    if (!result.success) {
      throw new Error(`Alert validation failed at index ${i}: ${result.error.message}`);
    }
    return result.data as AlertItem;
  });
}
