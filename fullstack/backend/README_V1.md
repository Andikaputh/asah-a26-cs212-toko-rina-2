# Manual-order backend v1 (synthetic local slice)

This is separate from Fajral's preserved legacy backend (`npm start` / `server.js`). Frontend legacy work belongs to Azriel. The v1 slice and tests here were executed by Andika with agent assistance on 20 November 2026; this is not completion credit for an absent teammate.

Canonical specification: `../../contracts/v1/` and `../../docs/coordination/KEPUTUSAN_IMPLEMENTASI_V1.md`. No contracts or legacy source were rewritten. Node 24.19.0 and npm 11.17.0 were used locally. Express + Joi + Knex + actual file-backed SQLite; no in-memory DB substitution.

## Explicit fixture setup (Git Bash, from this directory)

```bash
npm ci
export V1_DB_PATH="$PWD/database/v1-synthetic-local.sqlite"
# On this Windows/MSYS host use the native D:/... path instead of /d/...:
export V1_DB_PATH="$(pwd -W)/database/v1-synthetic-local.sqlite"
export V1_SYNTHETIC_PASSWORD='SYNTHETIC-ONLY-local-2026!'
npm run setup:v1 -- --synthetic
unset V1_SYNTHETIC_PASSWORD
npm run start:v1
```

The quoted password is **only an explicit invented local fixture password**, not a real user/provider credential. Replace it for your isolated run. Synthetic usernames are `synthetic-petugas`, `synthetic-kasir`, `synthetic-admin`, and `synthetic-other` (the last also has role `petugas`). All use the password supplied at setup. All products, names and prices are explicitly invented and labelled SYNTHETIC ONLY, not Toko Rina selling prices. No user or catalog is created at startup or by migrations. Setup requires an empty identity/catalog and refuses production mode; it never replaces existing credentials. DB filename must explicitly contain `synthetic` or `test` and end in `.sqlite`; the legacy POS DB is not a permitted target. Keep the ignored SQLite file out of Git and do not publish it: it contains order addresses and session/password hashes.

For an existing v1 synthetic DB, run `npm run migrate:v1`, **not setup again**. Startup refuses a nonexistent/unmigrated DB. DB parent directory must be writable. No cloud/production setup is implemented or claimed.

Defaults: `V1_HOST=127.0.0.1`, `V1_PORT=8080`. `V1_DB_PATH` is mandatory; no implicit database. `V1_PORT=0` gives an OS-selected ephemeral test port. Startup writes one JSON `listening` event with the actual port, never a credential or DB path. HTTP health is only liveness, not AI/provider/DB readiness certification.

`V1_ALLOWED_ORIGINS` is a comma-separated exact allowlist. Defaults allow localhost/127.0.0.1 Vite ports 5173 and 4173. Set an exact different frontend origin when needed; no wildcard credentialed CORS. Binding to a LAN interface requires an explicit `V1_HOST` override and separate firewall/security/consent review; LAN physical-device testing is not completed here. Bearer sessions over HTTP are for the isolated local synthetic environment, not internet deployment.

## Wire flow

- `GET /api/v1/health` → `data: {status:"ok",service:"fs",version:"1.0.0"}`.
- `POST /api/v1/auth/sessions` with `{username,password}` → 201, `data.access_token`, `token_type:"Bearer"`, `expires_in:28800`, `user:{user_id,role}`. Client role fields rejected. Use `Authorization: Bearer <token>` after login. 256-bit random tokens are stored only as SHA-256 hashes; salted scrypt passwords and expiry live in SQLite. Login is limited to 60 attempts/10 minutes per direct peer IP, bounded in-process; forwarded headers are not trusted. Distributed/proxy production rate limiting is not implemented.
- `DELETE /api/v1/auth/sessions/current` revokes the active session; repeating the revoked token returns 401. Additive convenience `GET /api/v1/auth/sessions/current` returns the canonical User envelope (`user_id`, `role`); this GET extension is not a change to the frozen contract.
- `GET /api/v1/products?limit=20&cursor=...` → `data:{products,next_cursor}`. Seed contains `synthetic-semen/sak` at **1001 invented IDR**, and `synthetic-pasir/m3` at **2000 invented IDR**. No stock fields/inferred availability.
- `POST /api/v1/orders`, e.g. the body below → 201 new / 200 replay. All three frozen roles may create orders (as specified by OpenAPI `x-server-roles`). No client price/total/creator/role accepted. Optional `Idempotency-Key` must exactly match the body UUID. Reuse the same UUID on uncertain retries; changed payload with that key returns 409.

```json
{
  "client_request_id": "00000000-0000-4000-8000-000000000020",
  "customer_alias": "SYNTHETIC ONLY buyer",
  "delivery_required": false,
  "items": [{"product_id":"synthetic-semen","quantity":1.235,"unit":"sak"}]
}
```

The supplied fixture gives `quantity_milli:1235`, `unit_price:1001`, `line_total:1236`, `total:1236`, `address:null`, `status:"submitted"`. Response also includes generated `order_id`, `creator_user_id`, `created_at`, original key and full catalog provenance snapshots. Delivery=true requires a nonblank address. Quantities are positive, <=1,000,000 and at most three decimal places. Duplicate product+unit pairs are rejected rather than silently combined. Intermediate money arithmetic uses BigInt and half-up rounding; line/sum above 9007199254740991 rejected. All writes including the durable creator-scoped fingerprint/key are in one transaction. Property/item ordering does not change semantic identity. SQLite lock contention retries only rolled-back transactions, with finite bounds.

- `GET /api/v1/orders?limit=20&cursor=...` → `data:{orders,next_cursor}`, sorted created_at/order_id descending. Petugas sees only own rows; kasir/admin see operational rows. `GET /api/v1/orders/{order_id}` returns the same persisted order. Missing/inaccessible to petugas both return 404.
- `POST /api/v1/orders/{order_id}/receipt` with **no body**, kasir/admin only → 200, `data:{receipt_id,order_id,issued_at,order}`. It atomically sets `processed` and creates a single durable receipt. Concurrent/repeated issuance preserves receipt ID/time and stored prices, not today's catalog. No payment or stock mutation. There is no generic status-edit API.
- Unconfigured `POST /api/v1/assistant/intent`, `/assistant/draft` → 503 for valid synthetic text; `GET /api/v1/analytics/process` → admin-only 503. No fake AI, DS measurement or provider success. This slice deliberately does not invoke provider/inference services.

Envelopes use `{data,request_id}` or `{error:{code,message},request_id}`. JSON body limit 32 KiB; validation rejects coercion/unknown fields. Internal database errors return safe 503 envelopes, not SQL/stack/paths.

## Actual verification

```bash
npm run test:v1
node --test --test-reporter=tap tests/v1.test.cjs
```

Tests launch real loopback HTTP listeners on ephemeral ports against uniquely named temporary SQLite files under the configured Hermes scratch directory; tests stop all listeners/processes and remove their own databases. They include independent server-process restarts, independent SQLite connections, role/session expiry/revocation, strict validation, exact money limits, concurrency, injected actual SQLite trigger failures and full rollback, idempotent receipt and creator-scoped orders, plus canonical OpenAPI 3.1 JSON-Schema response validation. JSON-Schema multipleOf validation uses representation tolerance only for binary JSON floats such as 1.001; production quantity parsing remains exact decimal-to-milli.

Actual results and gaps are in `docs/DAILY_2026-11-20_V1.md` and `docs/TEST_RESULTS_2026-11-20_V1.json`. A passing backend test suite is not browser UAT, UMKM acceptance, physical LAN/device proof, provider proof or deployment evidence.

## Known dependency gate

The initial sqlite3@5.1.7 tree reported 7 audit findings, including a critical transitive tar finding. During parent integration on 20 November, the dependency was explicitly upgraded and pinned to sqlite3@6.0.1 after inspecting its registry engine/dependency/install metadata. Node >=20.17.0 is required. A clean npm ci, all 14 v1 tests with 171 canonical HTTP checks, and npm audit were repeated: zero reported backend vulnerabilities. The original 26 legacy business-source files remain unchanged, but this is not a claim that every inactive legacy POS feature has been regression-tested. Historical initial audit evidence is retained; use the AFTER_FIX audit and parent daily report for current results. No npm audit fix --force was used. Audit absence is not a guarantee of vulnerability-free software.
