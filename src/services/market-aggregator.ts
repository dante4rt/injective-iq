import { injectiveClient } from './injective-client.js';
import type { SpotMarket, DerivativeMarket } from './injective-client.js';
import { TTLCache, MARKET_CACHE_TTL } from './cache.js';
import type { MarketOverview, RawAnomaly } from '../types/index.js';

const marketCache = new TTLCache<MarketOverview[]>(MARKET_CACHE_TTL);

interface AggregateOptions {
  type?: 'spot' | 'derivative' | 'all';
  sort?: 'volume' | 'change' | 'volatility';
  limit?: number;
}

function computeLiquidityDepth(
  buys: Array<{ price: string; quantity: string }>,
  sells: Array<{ price: string; quantity: string }>,
  midPrice: number,
): number {
  if (midPrice <= 0) return 0;
  const threshold = midPrice * 0.02;
  const lower = midPrice - threshold;
  const upper = midPrice + threshold;

  let depth = 0;
  for (const level of buys) {
    const p = parseFloat(level.price);
    if (p >= lower) depth += p * parseFloat(level.quantity);
  }
  for (const level of sells) {
    const p = parseFloat(level.price);
    if (p <= upper) depth += p * parseFloat(level.quantity);
  }
  return depth;
}

function computeVolatility(prices: number[]): number {
  if (prices.length < 2) return 0;
  const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
  if (mean === 0) return 0;
  const variance = prices.reduce((sum, p) => sum + (p - mean) ** 2, 0) / prices.length;
  return Math.sqrt(variance) / mean;
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

async function buildSpotOverview(market: SpotMarket): Promise<MarketOverview> {
  let lastPrice = 0;
  let volume24h = 0;
  let priceChange24h = 0;
  let liquidityDepth = 0;
  let volatility24h = 0;

  try {
    const [trades, orderbook] = await Promise.all([
      injectiveClient.getSpotTrades(market.marketId),
      injectiveClient.getSpotOrderbook(market.marketId),
    ]);

    if (trades.length > 0) {
      const prices = trades.map((t) => parseFloat(t.price));
      lastPrice = prices[0];
      const oldest = prices[prices.length - 1];
      priceChange24h = oldest > 0 ? ((lastPrice - oldest) / oldest) * 100 : 0;
      volume24h = trades.reduce((sum, t) => sum + parseFloat(t.price) * parseFloat(t.quantity), 0);
      volatility24h = computeVolatility(prices);
    }

    liquidityDepth = computeLiquidityDepth(orderbook.buys, orderbook.sells, lastPrice);
  } catch {
    // Best-effort
  }

  return {
    marketId: market.marketId,
    ticker: market.ticker,
    marketType: 'spot',
    lastPrice,
    priceChange24h,
    volume24h,
    liquidityDepth,
    volatility24h,
  };
}

async function buildDerivativeOverview(market: DerivativeMarket): Promise<MarketOverview> {
  let lastPrice = 0;
  let volume24h = 0;
  let priceChange24h = 0;
  let liquidityDepth = 0;
  let volatility24h = 0;

  try {
    const [trades, orderbook] = await Promise.all([
      injectiveClient.getDerivativeTrades(market.marketId),
      injectiveClient.getDerivativeOrderbook(market.marketId),
    ]);

    if (trades.length > 0) {
      const prices = trades.map((t) => parseFloat(t.executionPrice));
      lastPrice = prices[0];
      const oldest = prices[prices.length - 1];
      priceChange24h = oldest > 0 ? ((lastPrice - oldest) / oldest) * 100 : 0;
      volume24h = trades.reduce((sum, t) => sum + parseFloat(t.executionPrice) * parseFloat(t.executionQuantity), 0);
      volatility24h = computeVolatility(prices);
    }

    liquidityDepth = computeLiquidityDepth(orderbook.buys, orderbook.sells, lastPrice);
  } catch {
    // Best-effort
  }

  return {
    marketId: market.marketId,
    ticker: market.ticker,
    marketType: 'derivative',
    lastPrice,
    priceChange24h,
    volume24h,
    liquidityDepth,
    volatility24h,
  };
}

async function fetchAllOverviews(type: 'spot' | 'derivative' | 'all'): Promise<MarketOverview[]> {
  const cacheKey = `markets:${type}`;
  const cached = marketCache.get(cacheKey);
  if (cached) return cached;

  const results: MarketOverview[] = [];

  if (type === 'spot' || type === 'all') {
    const spotMarkets = await injectiveClient.getSpotMarkets();
    // Limit to top markets to avoid excessive API calls
    const limited = spotMarkets.slice(0, 50);
    const spotOverviews = await Promise.all(limited.map(buildSpotOverview));
    results.push(...spotOverviews);
  }

  if (type === 'derivative' || type === 'all') {
    const derivMarkets = await injectiveClient.getDerivativeMarkets();
    const limited = derivMarkets.slice(0, 50);
    const derivOverviews = await Promise.all(limited.map(buildDerivativeOverview));
    results.push(...derivOverviews);
  }

  marketCache.set(cacheKey, results);
  return results;
}

const SORT_FNS: Record<string, (a: MarketOverview, b: MarketOverview) => number> = {
  volume: (a, b) => b.volume24h - a.volume24h,
  change: (a, b) => Math.abs(b.priceChange24h) - Math.abs(a.priceChange24h),
  volatility: (a, b) => b.volatility24h - a.volatility24h,
};

export async function aggregateMarkets(options: AggregateOptions = {}): Promise<MarketOverview[]> {
  const { type = 'all', sort = 'volume', limit = 20 } = options;

  try {
    const overviews = await fetchAllOverviews(type);
    const sortFn = SORT_FNS[sort] ?? SORT_FNS.volume;
    const sorted = [...overviews].sort(sortFn);
    return sorted.slice(0, limit);
  } catch (error) {
    console.error('[market-aggregator] aggregateMarkets failed:', error);
    throw error;
  }
}

export async function getTopMovers(limit = 5): Promise<MarketOverview[]> {
  try {
    const overviews = await fetchAllOverviews('all');
    const sorted = [...overviews].sort(
      (a, b) => Math.abs(b.priceChange24h) - Math.abs(a.priceChange24h),
    );
    return sorted.slice(0, limit);
  } catch (error) {
    console.error('[market-aggregator] getTopMovers failed:', error);
    throw error;
  }
}

export async function scanForAnomalies(): Promise<RawAnomaly[]> {
  try {
    const overviews = await fetchAllOverviews('all');
    const anomalies: RawAnomaly[] = [];

    if (overviews.length === 0) return anomalies;

    const volumes = overviews.map((m) => m.volume24h);
    const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    const changes = overviews.map((m) => m.priceChange24h);
    const changeMean = changes.reduce((a, b) => a + b, 0) / changes.length;
    const changeStd = stdDev(changes);

    for (const market of overviews) {
      if (avgVolume > 0 && market.volume24h > 3 * avgVolume) {
        anomalies.push({
          marketId: market.marketId,
          ticker: market.ticker,
          anomalyType: 'volume_spike',
          metrics: { volume24h: market.volume24h, avgVolume, ratio: market.volume24h / avgVolume },
        });
      }

      if (changeStd > 0 && Math.abs(market.priceChange24h - changeMean) > 2 * changeStd) {
        anomalies.push({
          marketId: market.marketId,
          ticker: market.ticker,
          anomalyType: 'price_anomaly',
          metrics: { priceChange24h: market.priceChange24h, changeMean, changeStd },
        });
      }
    }

    // Funding divergence for derivatives
    const derivMarkets = overviews.filter((m) => m.marketType === 'derivative');
    const fundingChecks = derivMarkets.map(async (market) => {
      try {
        const rates = await injectiveClient.getDerivativeFundingRates(market.marketId);
        if (rates.length > 0) {
          const latestRate = parseFloat(rates[0].rate);
          if (Math.abs(latestRate) > 0.001) {
            anomalies.push({
              marketId: market.marketId,
              ticker: market.ticker,
              anomalyType: 'funding_divergence',
              metrics: { fundingRate: latestRate, threshold: 0.001 },
            });
          }
        }
      } catch {
        // Best-effort
      }
    });

    await Promise.all(fundingChecks);

    return anomalies;
  } catch (error) {
    console.error('[market-aggregator] scanForAnomalies failed:', error);
    throw error;
  }
}
