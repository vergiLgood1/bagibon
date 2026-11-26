# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are friends and colleagues in Indonesia, typically 2–20 people, who have just
finished eating together. One person paid the bill and holds the receipt; they open bagibon
on a phone at the table and need to tell the group chat who owes what. Most participants
never open the app; they only read the pasted summary.

## Product Purpose

bagibon turns a photographed receipt into a fair, exact split in a few minutes, with no
account. Success means the person who paid can paste a summary into WhatsApp and stop
doing arithmetic or explaining tax.

## Positioning

The split is proportional and exact in whole rupiah: tax, service charge, and discount are
distributed across the items they apply to, and the participant totals plus any unassigned
items equal the receipt total to the rupiah. Extraction is only a starting point; the user
corrects every line, then assigns items. Nothing is stored server-side, and no login is
required.

## Operating Context

- Used in the browser on a phone, often immediately after paying, sometimes in poor light
  with a thermal receipt.
- The destination is a WhatsApp group: the copied text uses bold markers, names each
  participant, and lists shared items with per-person amounts.
- One operator does the work; the other participants are an audience, not co-editors.
- Sessions can be interrupted; the current state is mirrored to `localStorage` and
  restored on refresh. Receipt images are never persisted.

## Capabilities and Constraints

- Upload JPG/PNG/WebP up to 10 MB, compressed client-side before sending; Gemini reads the
  image server-side and the image is not stored.
- Editable receipt: merchant, line items (name, qty, unit price, total), tax, service
  charge, discount.
- 1–20 participants with trimmed, unique, case-insensitive names.
- Every item is assigned to one or more participants and split equally between them;
  whole-item assignment only. Unassigned items block sharing.
- Integer rupiah only. No floating-point currency arithmetic.
- UI copy is Indonesian. PRD.md is the requirements source of truth; docs/CLEAN_CODE.md
  holds coding rules.
- Technical stack: Next.js App Router, Tailwind CSS, `@google/genai`, Vercel, pnpm. API key
  is server-only.

## Brand Commitments

- Name: bagibon, set lowercase in the wordmark.
- Voice: casual Indonesian, friendly, slightly self-aware about the awkwardness of asking
  friends for money. The current headline "Bagi bon, bukan pertemanan." is the reference
  tone: warm, not corporate, not a bank.
- Never shame the user for a blurry photo or a manual edit.
- WhatsApp is the share channel and the summary must look native there.

## Evidence on Hand

- `PRD.md` is the product and requirements record.
- `public/samples/resto.svg` and `public/samples/minimarket.svg` are synthetic sample
  receipts, labelled as examples in the UI.
- `docs/EVALS.md` and `docs/METRICS.md` hold measured accuracy, latency, and Lighthouse
  results.
- There are no real customer testimonials, logos, press, or commercial claims. Future work
  must not invent them.

## Product Principles

1. **The payer is the operator.** Optimise for one person on a phone doing a chore quickly,
   not for collaborative editing.
2. **Show the arithmetic.** Every total is traceable to items, tax, service, and discount;
   the app never asks for trust it has not demonstrated.
3. **Correct first, share second.** AI output is a draft; the human confirms. Block sharing
   until the data is complete rather than exporting a wrong bill.
4. **The group chat is the real interface.** The copied summary is the product most people
   experience; it must read cleanly outside the app.
5. **Keep the awkwardness out.** Tone and flow reduce social friction, never add to it.

## Accessibility & Inclusion

- Keyboard-operable, visible focus, labelled controls, and live-region announcements for
  asynchronous states.
- `prefers-reduced-motion` is honoured.
- Targets WCAG AA contrast and readable type on a phone in daylight.