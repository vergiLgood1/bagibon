# bagibon

Photograph a receipt, correct what the AI misread, and share a fair split on WhatsApp. No account required.

See [PRD.md](PRD.md) for the product spec, [docs/CLEAN_CODE.md](docs/CLEAN_CODE.md) for coding rules, [docs/EVALS.md](docs/EVALS.md) for the last extraction eval, and [docs/METRICS.md](docs/METRICS.md) for latency, Lighthouse, and security-header measurements.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Gemini Flash via `@google/genai`, structured JSON output
- Zod for input/output validation
- Vitest for unit and property tests, plus a separate live-model eval

`GEMINI_MODEL` selects the model (default `gemini-3.1-flash-lite`). Extraction runs at `thinkingBudget: 0` and retries once on a transient provider error, without switching providers.

Security headers (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, and HSTS in production) are set in `next.config.ts`, so the policy ships with the code rather than the host.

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
| `pnpm eval`      | Live-model SC-01 eval; writes `docs/EVALS.md` |
| `pnpm fixtures`  | Regenerate the synthetic fixture set |
| `pnpm typecheck` | `tsc --noEmit`                       |
| `pnpm lint`      | ESLint                               |

## Layout

```
src/
  app/
    api/extract/route.ts   POST /api/extract — validate image, call Gemini, return receipt JSON
    page.tsx               upload → compress → extract → edit → assign → summary
  components/
    receipt-uploader.tsx   camera / gallery / sample receipt entry points
    extraction-panel.tsx   processing, cancel, error, retry, manual fallback
    receipt-editor.tsx     item rows, tax/service/discount, live totals
    money-input.tsx        numeric field that keeps raw text while typing
    participants-panel.tsx add, rename, remove participants with item counts
    assignment-board.tsx   per-item participant chips and select-all
    split-summary.tsx      per-participant recap, copy to clipboard
  lib/
    types.ts               domain types (Receipt, Participant, SplitResult)
    id.ts                  client id generation
    money.ts               rupiah parsing and formatting
    receipt.ts             receipt helpers and item edit rules
    participants.ts        participant creation, name rules, initials
    assignments.ts         immutable item-to-participant assignment edits
    persistence.ts         versioned localStorage session, validated and TTL-checked
    session.ts             session reducer, view model, totals selectors
    split.ts               proportional split engine (integer rupiah, exact totals)
    summary.ts             recap model and WhatsApp text export
    extraction.ts          model prompt, JSON schema, output normalization
    gemini.ts              Gemini client, retry loop, error classification
    api-client.ts          typed /api/extract client
    compress-image.ts      client-side downscale and re-encode
    rate-limit.ts          per-IP and global extraction caps
    messages.ts            user-facing copy
tests/
  *.test.ts                unit and property tests
  eval/extraction.eval.ts  live-model SC-01 eval (pnpm eval)
  fixtures/receipts/       synthetic fixtures plus expected/*.json ground truth
tools/
  make-fixtures.mjs        regenerates the fixture set (pnpm fixtures)
docs/
  EVALS.md                 last eval run: scores, misses, latency, tokens
  METRICS.md               SC-02/03/06 measurements and security-header check
  CLEAN_CODE.md            coding rules
.github/workflows/ci.yml   typecheck, lint, tests, build, secret scan
```

## Split model

Money is integer rupiah everywhere; no floating-point currency math.

1. Each item is divided equally among its assignees. Leftover rupiah go to the earliest participants in list order.
2. Tax and service charge are allocated by each participant's share of the item subtotal using largest-remainder rounding.
3. The discount is allocated against pre-discount totals; a share that would exceed a participant's headroom is moved to participants who still have room, so the whole discount is always applied.
4. Unassigned items form their own bucket, so `Σ participant totals + unassigned total = grand total` exactly, in every case.

Property tests assert those invariants over 1,000 randomized bills. Sharing is blocked while any item is unassigned.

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
| 504    | `ai_timeout`      | Both provider attempts timed out |

Rate limits: 20 requests/hour/IP, plus `GLOBAL_DAILY_EXTRACTION_CAP` (default 500/day). Counters are in-memory per instance; move them to KV before relying on them as a hard cost guard.

## Privacy

- Receipt images are sent to the Gemini API and never stored or logged.
- Participant names stay in the browser; they are never sent to the server.
- The restored session holds the edited line items, participants, and assignments only. The receipt image is not part of it, so a restored tab shows no thumbnail.
- No accounts, no database, no cookies.

## Upload limits

A picked file is rejected before any decoding work starts: JPG, PNG, or WEBP only, up to 10 MB. Above that the app says so and offers manual entry instead.

Accepted files are downscaled to a 1600 px longest edge, re-encoded as JPEG (which also strips EXIF), and stepped down the quality ladder until the payload fits 1.5 MB. The API caps the upload at 2 MB after that.

## Accessibility

- Assignment chips are `aria-pressed` buttons, and each change is announced in a polite live region.
- The copy confirmation, extraction progress, and structurally blocked summary all announce via `aria-live`.
- Extraction warnings render as dismissible banners.
- `prefers-reduced-motion` disables the spinner, skeleton pulse, and transitions.

## Session restore

State is saved to `localStorage` under `bagibon.session.v1` while a receipt is being edited, and restored on the next visit.

- TTL is 24 hours; a payload stamped in the future within a minute is still accepted, because tab clocks disagree.
- The payload is schema-checked with Zod, then checked for dangling references. Anything malformed, expired, or inconsistent is dropped silently.
- Starting a new extraction or pressing *Unggah struk lain* clears the stored session, so a refresh mid-extraction never resurrects a receipt you already replaced.

## Evaluation

`pnpm eval` runs the live model against the fixture set in `tests/fixtures/receipts/` and writes `docs/EVALS.md`.

- The set has 9 receipts (clean, blurry, rotated, thermal low-contrast, English, item-level discount, handwritten), 10 non-receipt images that must be rejected, and 1 prompt-injection receipt that must still extract normally.
- Fields are scored per receipt: item names (fuzzy), quantities, line totals, and subtotal, tax, service charge, discount, and grand total. Exact numeric match or a normalized name match counts.
- Gates: ≥ 90% field accuracy, ≥ 90% non-receipt rejection, and injection ignored. A failing gate fails the command.
- Fixtures are synthetic printed receipts, not photographs. Drop real photos into `tests/fixtures/receipts/` with a matching `expected/<name>.json` and rerun to widen the set.

## CI

`.github/workflows/ci.yml` runs on every push to `main` and every pull request: install, a grep-based provider-secret scan over tracked files, typecheck, lint, unit tests, and a production build. The live eval is intentionally excluded, since CI has no API key.

## Status

Done: domain layer, split engine, extract API, upload and compression, extraction error handling with manual fallback, receipt editor with live totals, sample receipts, participants, item assignment, proportional split wired into the UI, WhatsApp summary with clipboard export and manual-copy fallback, session restore from `localStorage`, security headers, synthetic fixture set plus live eval, CI.

Next: receipt thumbnail zoom, share-sheet target, real-photo fixtures, SC-03 p95 close-out (provider tail latency, see `docs/METRICS.md`), Vercel deploy (env `GEMINI_API_KEY`).