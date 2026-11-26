# Measurements

Numbers from the current build, with the method beside each result. Synthetic input is
cleaner than real life, so treat every figure as a regression baseline, not a promise.

## Summary

| ID | Target | Measured | Status |
| --- | --- | --- | --- |
| SC-01 | ≥ 90% fields correct | 99.0% (189/191 fields, 10 receipts) | pass |
| SC-02 | Time-to-split < 45 s | ~4 s scripted (no human study) | pass, as a lower bound |
| SC-03 | Upload → rendered result ≤ 8 s at p95, mobile 4G | p50 3.5 s, p95 19.4 s | **fails at p95** |
| SC-05 | Σ participant totals = grand total | 100% (property test, 1,000 bills) | pass |
| SC-06 | Lighthouse mobile: Performance / Accessibility ≥ 90 / 100 | 96 / 100 | pass |

SC-01 numbers come from `docs/EVALS.md`. Everything below was measured on the production
build (`pnpm build` + `pnpm exec next start`), not the dev server.

Two findings from the prompt iteration recorded in `docs/EVALS.md`:

- Prompt `extract-v2` fixed the blank-image failure. Under `extract-v1` a near-empty
  photograph was read as a 10-item receipt; `v2` rejects all 10 non-receipt images.
- The only remaining miss is a line-level discount that `v2` reports as a receipt-level
  discount instead of folding it into the line total. The grand total is unchanged, but the
  ground truth prefers the folded form.

## Environment

- Local production server on `http://localhost:3100`
- Lighthouse 13.4.1, `--form-factor=mobile --throttling-method=simulate`, Chrome headless
- Chrome DevTools network `Fast 4G` with 4× CPU throttling for the upload runs
- Fixture: `tests/fixtures/receipts/a10-ten-item-groceries.png` (10 items, Rp 298.500)

## SC-06: Lighthouse mobile

Three runs after the Nota Carbon redesign, scores in order: 98, 96, 96 → median **96**.
Accessibility 100 in all three.

| Metric | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- |
| Performance | 98 | 96 | 96 |
| Accessibility | 100 | 100 | 100 |
| FCP | 0.8 s | 0.8 s | 0.8 s |
| LCP | 2.1 s | 2.7 s | 2.7 s |
| TBT | 110 ms | 110 ms | 100 ms |
| CLS | 0 | 0 | 0 |
| Speed Index | 0.8 s | 0.8 s | 0.8 s |

No failing accessibility audits. The redesign cost about one Performance point against the
previous 97 median; the cause is LCP on the largest paper panel, not a script or TBT change.

## SC-03: upload → rendered result

Nine runs on Fast 4G with 4× CPU throttling. The clock starts on the file-input `change`
event (after the client-side compress step begins) and stops two animation frames after the
item editor is painted. Compression, the `/api/extract` round trip, and render are all
inside the window.

| Run | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ms | 4438 | 3879 | 3186 | 19428 | 3478 | 3450 | 3190 | 7618 | 3192 |

- p50 **3,478 ms** (within target)
- p95 **19,428 ms** (above target)
- 8 of 9 runs were ≤ 8 s; the outlier was a provider retry after a slow first attempt

The 19.4 s run is the retry path: the first attempt exhausted the 16 s deadline, the retry
succeeded inside 10 s. The provider rejects a deadline under 10 s, so a slow provider forces
a total above 8 s no matter what the client does. SC-03 is therefore gated by provider tail
latency, not by app code. Options if this must hold: raise the model tier, request a quota
with a lower latency SLO, or relax the target. The app still degrades gracefully — a fully
failed extraction shows `ai_timeout` with *Coba lagi* and *Isi manual*.

## SC-02: time-to-split

Scripted proxy, not a usability study. Same 10-item receipt on the production build:

1. Upload → item editor painted: measured by SC-03 (3.2–4.4 s typical).
2. Add three participants, tap *Semua* on all 10 items, summary ready to copy: **546 ms**.

Total lower bound ≈ 4 s on a typical run, far under the 45 s target. The number excludes
human reading and decision time, which is the bulk of the real metric. A real usability
test is still the only way to confirm SC-02 for new users.

The scripted run also checks arithmetic: three participants came out at Rp 99.502,
Rp 99.500, and Rp 99.498, summing to Rp 298.500.

## Security headers

Verified with `curl -sI` against the production server:

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline';
  style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self';
  connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self';
  frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
X-Frame-Options: DENY
Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=()
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
```

`camera=(self)` is intentional: the photo capture input uses the camera. HSTS is emitted
only when `NODE_ENV === "production"`.