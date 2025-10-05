# Skillion Hackathon — HelpDesk Mini (Frontend)

This is the frontend-only implementation for the HelpDesk Mini. It targets the following API contract.

## API Summary

- POST `/api/tickets` (Idempotency-Key supported)
- GET `/api/tickets?q=&limit=&offset=` → `{ items: Ticket[], next_offset: number|null }`
- GET `/api/tickets/:id`
- PATCH `/api/tickets/:id` (optimistic: send `If-Match: <version>` header)
- POST `/api/tickets/:id/comments`

Errors follow:

```json
{ "error": { "code": "FIELD_REQUIRED", "field": "email", "message": "Email is required" } }
```

Rate limit: max 60 req/min/user → `429 { "error": { "code":"RATE_LIMIT" } }`.

CORS must be open on the backend during judging.

## Frontend

- Pages: `/tickets`, `/tickets/new`, `/tickets/:id`
- Features: search across title/description/latest comment, pagination (`limit`/`offset`), SLA countdowns, optimistic PATCH with 409 handling, idempotent create with `Idempotency-Key`.

## Running locally

1. Install Node LTS.
2. Install deps:
```bash
npm i
```
3. Start dev server:
```bash
npm run dev
```

Set `VITE_API_BASE` if your API is on a different origin.

## Auth

Provide/register/login endpoints on the backend, or use your existing method. The frontend relies on cookies (withCredentials) if present.

## Test users & Seed data

Document users and any seed data in the backend README or manifest. The frontend will render whatever the API returns.

## Notes

- Pagination uses `{ items, next_offset }` per spec.
- Create POSTs include `Idempotency-Key` header automatically.
- PATCH uses `If-Match: <version>` for optimistic locking; 409 shows a conflict message.

