#!/usr/bin/env bash
# InjectiveIQ API - curl examples
# Start the server first: npm run dev

BASE_URL="http://localhost:3000"

echo "=== Health Check ==="
curl -s "$BASE_URL/health" | jq .

echo -e "\n=== Root ==="
curl -s "$BASE_URL/" | jq .

echo -e "\n=== GET /api/markets (all markets, sorted by volume) ==="
curl -s "$BASE_URL/api/markets" | jq .

echo -e "\n=== GET /api/markets (spot only, top 5 by volatility) ==="
curl -s "$BASE_URL/api/markets?type=spot&sort=volatility&limit=5" | jq .

echo -e "\n=== GET /api/markets (derivatives, sorted by 24h change) ==="
curl -s "$BASE_URL/api/markets?type=derivative&sort=change&limit=10" | jq .

echo -e "\n=== GET /api/markets/:marketId/intelligence ==="
echo "First, grab a market ID from the markets endpoint:"
MARKET_ID=$(curl -s "$BASE_URL/api/markets?limit=1" | jq -r '.markets[0].marketId')
echo "Using market: $MARKET_ID"
curl -s "$BASE_URL/api/markets/$MARKET_ID/intelligence" | jq .

echo -e "\n=== GET /api/alerts/scan (all anomalies) ==="
curl -s "$BASE_URL/api/alerts/scan" | jq .

echo -e "\n=== GET /api/alerts/scan (high severity only) ==="
curl -s "$BASE_URL/api/alerts/scan?severity=high" | jq .

echo -e "\n=== GET /api/alerts/scan (volume spikes only) ==="
curl -s "$BASE_URL/api/alerts/scan?type=volume_spike" | jq .

echo -e "\n=== OpenAPI Spec ==="
curl -s "$BASE_URL/doc" | jq .

echo -e "\n=== Swagger UI ==="
echo "Open in browser: $BASE_URL/reference"
