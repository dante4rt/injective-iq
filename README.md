# InjectiveIQ

AI-powered market intelligence API for Injective Protocol. Real-time mainnet data + Gemini 2.5 Flash analysis through 3 REST endpoints with auto-generated Swagger docs.

## Quick Start

```bash
git clone https://github.com/dante4rt/injective-iq.git
cd injective-iq
npm install
cp .env.example .env   # add your OpenRouter API key
npm run dev             # http://localhost:3000
```

> [!TIP]
> Swagger UI is at `/reference` -- explore all endpoints interactively.

## Endpoints

| Method | Path                                  | Description                                                               |
| ------ | ------------------------------------- | ------------------------------------------------------------------------- |
| `GET`  | `/api/markets`                        | Aggregated market overview with top movers                                |
| `GET`  | `/api/markets/:marketId/intelligence` | AI deep analysis (sentiment, trend, risk, key levels)                     |
| `GET`  | `/api/alerts/scan`                    | AI anomaly detection (volume spikes, whale activity, funding divergences) |

### `GET /api/markets`

| Param   | Type                                 | Default  | Description           |
| ------- | ------------------------------------ | -------- | --------------------- |
| `type`  | `spot` \| `derivative` \| `all`      | `all`    | Filter by market type |
| `sort`  | `volume` \| `change` \| `volatility` | `volume` | Sort field            |
| `limit` | `1-100`                              | `20`     | Max results           |

```bash
curl "http://localhost:3000/api/markets?type=spot&sort=volatility&limit=5"
```

### `GET /api/markets/:marketId/intelligence`

| Param      | Type     | Description                   |
| ---------- | -------- | ----------------------------- |
| `marketId` | `string` | Market ID from `/api/markets` |

```bash
# Grab a market ID, then analyze it
curl "http://localhost:3000/api/markets/0x.../intelligence"
```

Returns AI-generated sentiment, trend direction/strength, risk level, support/resistance levels, key insight, and trading recommendation.

### `GET /api/alerts/scan`

Two-phase approach: heuristic pre-filter (free) then AI analysis (only flagged markets).

| Param      | Type                                                                          | Description          |
| ---------- | ----------------------------------------------------------------------------- | -------------------- |
| `severity` | `low` \| `medium` \| `high` \| `critical`                                     | Filter by severity   |
| `type`     | `volume_spike` \| `whale_activity` \| `funding_divergence` \| `price_anomaly` | Filter by alert type |

```bash
curl "http://localhost:3000/api/alerts/scan?severity=high"
```

## Architecture

```tree
src/
  index.ts                 # Hono server + Swagger UI
  routes/                  # 3 endpoint handlers
  services/
    injective-client.ts    # SDK wrapper (mainnet gRPC)
    market-aggregator.ts   # Computed metrics + heuristic anomaly detection
    ai-analyzer.ts         # Gemini via OpenRouter (direct fetch)
    cache.ts               # In-memory TTL cache
  schemas/                 # Zod = validation + types + OpenAPI docs
  prompts/                 # AI prompt templates
```

## Tech Stack

|                |                                              |
| -------------- | -------------------------------------------- |
| **Runtime**    | Node.js + TypeScript + tsx                   |
| **Framework**  | Hono + @hono/zod-openapi + @hono/swagger-ui  |
| **Data**       | @injectivelabs/sdk-ts (mainnet)              |
| **AI**         | Gemini 2.5 Flash via OpenRouter              |
| **Validation** | Zod (triple duty: runtime + types + OpenAPI) |

## Design Decisions

- **Mainnet, not testnet** -- real volume, real orderbooks
- **Two-phase anomaly detection** -- heuristic pre-filter (free) then AI (only flagged)
- **Cache TTLs** -- Markets 30s, AI 5min, Alerts 2min
- **No LLM SDK** -- direct `fetch()` to OpenRouter, zero extra deps

## Environment Variables

| Variable             | Required | Default |
| -------------------- | -------- | ------- |
| `OPENROUTER_API_KEY` | Yes      | --      |
| `PORT`               | No       | `3000`  |

> [!IMPORTANT]
> Get your OpenRouter API key at [openrouter.ai/keys](https://openrouter.ai/keys). Free tier available.

## License

MIT
