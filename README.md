# bagibon

Photograph a receipt, correct what the AI misread, and share a fair split on WhatsApp. No account required.

See [PRD.md](PRD.md) for the product spec and [docs/CLEAN_CODE.md](docs/CLEAN_CODE.md) for coding rules.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Gemini Flash via `@google/genai`, structured JSON output
- Zod for input/output validation
- Vitest for unit and property tests

## Setup

```bash
pnpm install
cp .env.example .env.local
# add GEMINI_API_KEY to .env.local
pnpm dev
```

Open http://localhost:3000.

`GEMINI_API_KEY` is read only in server code. Never rename it to a `NEXT_PUBLIC_*` variable.

## Scripts

| Command          | Purpose                              |
| ---------------- | ------------------------------------ |
| `pnpm dev`       | Dev server                           |
| `pnpm build`     | Production build                     |
| `pnpm test`      | Unit + property tests                |
| `pnpm typecheck` | `tsc --noEmit`                       |
| `pnpm lint`      | ESLint                               |

## Layout

```
src/
  app/
    api/extract/route.ts   POST /api/extract — validate image, call Gemini, return receipt JSON
    page.tsx               landing shell
  lib/
    types.ts               domain types (ReceiptItem, Participant, SplitResult)
    money.ts               rupiah parsing and formatting
    split.ts               proportional split engine (integer rupiah, exact totals)
    extraction.ts          model prompt, JSON schema, output normalization
    rate-limit.ts          per-IP and global extraction caps
    *.test.ts              unit and property tests
```

## Split model

Money is integer rupiah everywhere; no floating-point currency math.

1. Each item is divided equally among its assignees. Leftover rupiah go to the earliest participants in list order.
2. Tax and service charge are allocated by each participant's share of the item subtotal using largest-remainder rounding.
3. The discount is allocated against pre-discount totals and capped so no total goes negative.
4. Unassigned items form their own bucket, so `Σ participant totals + unassigned total = grand total` exactly, in every case.

Property tests assert those invariants over 500 randomized bills.

## API

`POST /api/extract` with `multipart/form-data`, field `image` (JPEG/PNG/WebP, max 2 MB after client compression).

| Status | Code              | Meaning                        |
| ------ | ----------------- | ------------------------------ |
| 200    | —                 | Validated receipt JSON         |
| 400    | `invalid_image`   | Missing or unsupported image   |
| 413    | `image_too_large` | Over the 2 MB cap              |
| 422    | `not_a_receipt`   | No readable receipt found      |
| 429    | `rate_limited`    | Per-IP or global cap reached   |
| 502    | `ai_unavailable`  | Provider failure or bad output |
| 504    | `ai_timeout`      | Provider exceeded 20 s         |

Rate limits: 20 requests/hour/IP, plus `GLOBAL_DAILY_EXTRACTION_CAP` (default 500/day). Counters are in-memory per instance; move them to KV before relying on them as a hard cost guard.

## Privacy

- Receipt images are sent to the Gemini API and never stored or logged.
- Participant names stay in the browser; they are never sent to the server.
- No accounts, no database, no cookies.

## Status

Scaffold complete: domain layer, API route, tests, build. Remaining: upload/compress UI, editor, assignment screen, summary and clipboard export, sample receipts.