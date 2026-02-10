import type { MarketOverview } from '../types/index.js';

interface OrderbookSummary {
  topBids: { price: number; quantity: number }[];
  topAsks: { price: number; quantity: number }[];
  spread: number;
}

interface MarketAnalysisData {
  market: MarketOverview;
  orderbook?: OrderbookSummary;
  recentTrades?: { price: number; quantity: number; side: 'buy' | 'sell' }[];
}

export function buildMarketIntelligencePrompt(data: MarketAnalysisData): { system: string; user: string } {
  const { market, orderbook, recentTrades } = data;

  const system = `You are a crypto market analyst specializing in Injective Protocol markets. Analyze the provided market data and return a JSON object with your assessment.

Return ONLY valid JSON with these exact fields:
- sentiment: "bullish" | "bearish" | "neutral"
- trendDirection: "up" | "down" | "sideways"
- trendStrength: number 1-10
- riskLevel: "low" | "medium" | "high"
- supportLevels: number[] (2-4 key price levels)
- resistanceLevels: number[] (2-4 key price levels)
- keyInsight: string (1-2 sentence market insight)
- tradingRecommendation: string (1-2 sentence actionable recommendation)`;

  const orderbookSection = orderbook
    ? `\nOrderbook:\n  Top Bids: ${JSON.stringify(orderbook.topBids)}\n  Top Asks: ${JSON.stringify(orderbook.topAsks)}\n  Spread: ${orderbook.spread}`
    : '';

  const tradesSection = recentTrades?.length
    ? `\nRecent Trades (last ${recentTrades.length}): ${JSON.stringify(recentTrades)}`
    : '';

  const user = `Analyze this Injective market:

Ticker: ${market.ticker}
Last Price: ${market.lastPrice}
24h Price Change: ${market.priceChange24h}%
24h Volume: ${market.volume24h}
Liquidity Depth: ${market.liquidityDepth}
24h Volatility: ${market.volatility24h}%${orderbookSection}${tradesSection}`;

  return { system, user };
}
