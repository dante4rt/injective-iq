import {
  IndexerGrpcSpotApi,
  IndexerGrpcDerivativesApi,
} from '@injectivelabs/sdk-ts';
import { getNetworkEndpoints, Network } from '@injectivelabs/networks';

import type {
  SpotMarket,
  DerivativeMarket,
  OrderbookWithSequence,
  SpotTrade,
  DerivativeTrade,
  FundingRate,
} from '@injectivelabs/sdk-ts';

const endpoints = getNetworkEndpoints(Network.Mainnet);

const spotApi = new IndexerGrpcSpotApi(endpoints.indexer);
const derivativesApi = new IndexerGrpcDerivativesApi(endpoints.indexer);

export const injectiveClient = {
  async getSpotMarkets(): Promise<SpotMarket[]> {
    try {
      return await spotApi.fetchMarkets({ marketStatus: 'active' });
    } catch (error) {
      console.error('[injective-client] getSpotMarkets failed:', error);
      throw error;
    }
  },

  async getDerivativeMarkets(): Promise<DerivativeMarket[]> {
    try {
      return await derivativesApi.fetchMarkets({ marketStatus: 'active' });
    } catch (error) {
      console.error('[injective-client] getDerivativeMarkets failed:', error);
      throw error;
    }
  },

  async getSpotOrderbook(marketId: string): Promise<OrderbookWithSequence> {
    try {
      return await spotApi.fetchOrderbookV2(marketId);
    } catch (error) {
      console.error(`[injective-client] getSpotOrderbook(${marketId}) failed:`, error);
      throw error;
    }
  },

  async getDerivativeOrderbook(marketId: string): Promise<OrderbookWithSequence> {
    try {
      return await derivativesApi.fetchOrderbookV2(marketId);
    } catch (error) {
      console.error(`[injective-client] getDerivativeOrderbook(${marketId}) failed:`, error);
      throw error;
    }
  },

  async getSpotTrades(marketId: string): Promise<SpotTrade[]> {
    try {
      const { trades } = await spotApi.fetchTrades({ marketId });
      return trades;
    } catch (error) {
      console.error(`[injective-client] getSpotTrades(${marketId}) failed:`, error);
      throw error;
    }
  },

  async getDerivativeTrades(marketId: string): Promise<DerivativeTrade[]> {
    try {
      const { trades } = await derivativesApi.fetchTrades({ marketId });
      return trades;
    } catch (error) {
      console.error(`[injective-client] getDerivativeTrades(${marketId}) failed:`, error);
      throw error;
    }
  },

  async getDerivativeFundingRates(marketId: string): Promise<FundingRate[]> {
    try {
      const { fundingRates } = await derivativesApi.fetchFundingRates({ marketId });
      return fundingRates;
    } catch (error) {
      console.error(`[injective-client] getDerivativeFundingRates(${marketId}) failed:`, error);
      throw error;
    }
  },
};

export type {
  SpotMarket,
  DerivativeMarket,
  OrderbookWithSequence,
  SpotTrade,
  DerivativeTrade,
  FundingRate,
};
