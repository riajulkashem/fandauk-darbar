# ADR 0003 — shurjoPay direct API integration

- Status: Accepted
- Date: 2026-12-15
- Source: https://shurjopay.com.bd/frontend-developers/direct-integration-with-api

## Context

Donations must be paid through shurjoPay (mobile banking/cards),
initiated and verified **server-side only** (PRD). Merchant
credentials are not available yet; production will supply them via
env. The integration must be complete and testable today so go-live
is configuration-only.

## Decision

Implement the direct REST integration in `apps/donations/shurjopay.py`
(stdlib urllib transport, no new dependency):

1. `POST {SHURJOPAY_BASE_URL}/get_token` `{username, password}` →
   Bearer token (cached conservatively 10 min; doc says 15 min) + `store_id`.
2. `POST {SHURJOPAY_BASE_URL}/secret-pay` (multipart: prefix, token,
   return/cancel URLs, store_id, amount, merchant `order_id` =
   donation transaction ref, currency BDT, customer fields,
   value1=purpose) → `checkout_url` + `sp_order_id`. Stored on a
   `PaymentTransaction(provider=shurjopay)`.
3. Browser **return URL** and **IPN** (`/api/v1/donations/callback/`,
   `/api/v1/donations/ipn/`) never trust payload status: both call
   `POST /verification {order_id: sp_order_id}` and apply the result
   through `verify_donation` — `sp_code 1000` success (amount must
   match the order), `1002` cancelled, otherwise failed.
   Callback then 302-redirects to the frontend result page, which
   re-reads status by transaction ref.
4. Endpoints: `POST /donations/donations/{id}/initiate/` returns the
   checkout URL (frontend redirects the browser there in API mode).
   With no merchant configured but `SHURJOPAY_MOCK_ENABLED`, initiate
   returns the dev mock-gateway page instead; with neither, `503
   payment_not_configured`. Production must disable the mock flag.
5. Sandbox: base `https://sandbox.shurjopayment.com/api`, user
   `sp_sandbox`, prefix `NOK` (per shurjoPay docs). Production base
   `https://engine.shurjopayment.com/api` with real
   `SHURJOPAY_USERNAME/PASSWORD/PREFIX` from env — configuration only,
   no code change.

SMS/WhatsApp: models, consented contacts, campaign dispatch task and
mock provider are implemented; provider keys stay blank until the
Darbar chooses providers (later phase, per instruction).

## Consequences

- Go-live = set env credentials + base URL + disable mock flag.
- Verification is idempotent and amount-checked; callback/IPN
  replays cannot double-post the ledger (tested with faked transport).
- Token cache is process-local; multi-worker deployments may fetch
  tokens per worker — acceptable (token fetch is cheap/idempotent).
