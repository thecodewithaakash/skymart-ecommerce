# SkyMart API

Express and MongoDB API for the SkyMart storefront.

## Configure and run

1. Copy `.env.example` to `.env` and set the MongoDB URI, auth secrets, ImageKit key, and `NVIDIA_API_KEY`.
2. `NVIDIA_MODEL` defaults to `nvidia/nemotron-3.5-bolt-e4b`; override it with a model available to your NVIDIA API account.
3. Run `npm run db:indexes` once per database before enabling AI product search. The command creates the product text index used for retrieval.
4. Run `npm run dev`.

For production, set `NODE_ENV=production`, `PORT`, `CORS_ORIGIN`, and strong
JWT secrets. The server refuses to start when required configuration or JWT
secrets are missing or too short.

Run `npm start` in production. MongoDB should use a managed deployment with
transactions enabled (a replica set or hosted equivalent) for order stock
reservation. Keep provider keys server-side only.

## Production structure

- `src/dao`: database access boundaries (models stay out of controllers)
- `src/controllers`: HTTP request orchestration
- `src/services`: third-party integrations
- `src/validators`: request validation
- `src/middlewares`: authentication, uploads, and global error handling
- `src/routes`: route composition
- `src/config`: environment and database configuration

Never commit `.env` or send provider keys to the browser. AI calls are made by the server, have request timeouts, and are rate-limited.

## AI endpoints

- `POST /api/ai/assistant` retrieves active in-stock catalog products and grounds an assistant answer in those product records.
- `POST /api/ai/recommendations` ranks retrieved catalog products for supplied shopper preferences and an optional rupee budget.
- `POST /api/ai/admin/analytics` requires a seller access token and returns inventory metrics with an AI summary. This single-seller app has no separate admin role and no order/sales dataset, so insights do not claim sales metrics.

AI endpoints respond with `503` when provider credentials are not configured and with explicit errors when the provider is unavailable. Shopper AI endpoints are limited to 12 requests per minute per client IP.
