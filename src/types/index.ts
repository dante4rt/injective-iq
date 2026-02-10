export interface MarketOverview {
  marketId: string;
  ticker: string;
  marketType: 'spot' | 'derivative';
  lastPrice: number;
  priceChange24h: number;
  volume24h: number;
  liquidityDepth: number;
  volatility24h: number;
}

export interface MarketIntelligence {
  marketId: string;
  ticker: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  trendDirection: 'up' | 'down' | 'sideways';
  trendStrength: number; // 1-10
  riskLevel: 'low' | 'medium' | 'high';
  supportLevels: number[];
  resistanceLevels: number[];
  keyInsight: string;
  tradingRecommendation: string;
  analyzedAt: string; // ISO timestamp
}

export interface AlertItem {
  marketId: string;
  ticker: string;
  alertType: 'volume_spike' | 'whale_activity' | 'funding_divergence' | 'price_anomaly';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  detectedAt: string;
  metrics: Record<string, number>;
}

export interface MarketsResponse {
  markets: MarketOverview[];
  topMovers: MarketOverview[];
  meta: {
    total: number;
    timestamp: string;
    cached: boolean;
  };
}

export interface IntelligenceResponse {
  intelligence: MarketIntelligence;
  meta: {
    analyzedAt: string;
    model: string;
    cached: boolean;
  };
}

export interface AlertsResponse {
  alerts: AlertItem[];
  meta: {
    scannedMarkets: number;
    alertsFound: number;
    timestamp: string;
  };
}

export interface RawAnomaly {
  marketId: string;
  ticker: string;
  anomalyType: 'volume_spike' | 'whale_activity' | 'funding_divergence' | 'price_anomaly';
  metrics: Record<string, number>;
}
