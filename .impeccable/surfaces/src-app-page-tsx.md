---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx#"
related_targets: []
---

# Surface brief — `/`

Primary target: `/`
Visitor mode: operate.

## Audience and job

Friends and colleagues in Indonesia who have just paid a shared restaurant bill. One payer holds
the receipt and must tell the group chat who owes what. Job: turn a photo into a correct split and
a pasteable summary. The other participants only read the pasted text.

## Action / task

Upload a receipt → correct the extracted lines → add 1–20 participants → assign every item →
copy the WhatsApp summary. Unassigned items block sharing.

## Proof / content

Real extracted receipt lines with tax, service charge and discount; per-person totals that sum
exactly to the receipt total. Figures are computed from state, never stored, and never invented.

## Constraints

Zero login, stateless, no image persistence, integer rupiah, Indonesian UI copy. Existing copy
strings, flow and domain logic stay unchanged. Stack: Next.js App Router, Tailwind v4, pnpm.
Accessibility: keyboard operable, visible focus, live regions, `prefers-reduced-motion` honoured,
WCAG AA contrast.

## Chosen direction and memorable moment

Nota Carbon (Indonesian nota / kwitansi carbon-copy pads). Memorable moment: each participant's
share arrives as a carbon copy of the bill, their total struck in carbon purple on a perforated
slip, with one state stamp over the summary. `LUNAS` / `BELUM` from the sketch are reinterpreted
as assignment completeness (`LENGKAP` / `TERTUNDA`): the product has no payment state, so it never
claims money was settled.

## Direction contract

THESIS: the split is a carbon-copy nota — one original bill the payer edits, one carbon slip per
person — refusing the neutral-grey card stack every expense app ships.

OWN-WORLD: warm nota-stock ground (`#F5F0E6`) under near-white sheets (`#FFFDF6`); deep nota green
(`#1E4D3B`) owns the shell, nota red (`#CE3B2C`) is the primary action and the blocked state,
carbon purple (`#4A3A6B`) is every computed figure and every filled assignment cell, ink
(`#232323`) for rules and body; hairline `#B9AE97` for field borders. Grotesk caps for labels and
heads, monospace ruled numerals. Standard web controls throughout; the one signature move is the
perforated carbon slip with its stamped state.

STORY: the visitor sees the original bill on one side and their people's copies on the other,
believes the arithmetic because every figure is struck in the same carbon, and acts by copying the
summary.

FIRST VIEWPORT: a green nota strip carrying the wordmark, a serial and the running total; beneath
it two columns — the original nota on the left (merchant, ruled item lines, charges, and a
carbon-purple grand total) and, on the right, the carbon slips per participant each with its
struck total, the summary's state stamp, and the primary action `Salin ringkasan` at the foot.

FORM: the chosen form is the IMPECCABLE'S PICK card, position 1 of my ordered list, chosen over the
rolled Buku Tabungan. seed:3e290d6b6383d75e

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the
verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Unresolved decisions

- Whether the receipt preview thumbnail stays beside the original nota or moves into the shell.
- Real-photo fixtures still owed (separate from this visual work).
