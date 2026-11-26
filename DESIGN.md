---
name: bagibon
description: Carbon-copy nota splitter — warm receipt paper, green shell, carbon-purple figures.
colors:
  stock: "#f5f0e6"
  paper: "#fffdf6"
  ink: "#232323"
  ink-muted: "#6b6152"
  nota: "#1e4d3b"
  nota-deep: "#143528"
  nota-mist: "#9dc4ac"
  nota-on: "#eef5f0"
  carbon: "#4a3a6b"
  strike: "#ce3b2c"
  strike-soft: "#fbe9e7"
  strike-deep: "#7a1e14"
  pending: "#8a6b00"
  pending-soft: "#f6eccd"
  rule: "#b9ae97"
  rule-strong: "rgba(35, 35, 35, 0.28)"
typography:
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 4vw, 2.25rem)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: "0.12em"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.5rem"
    letterSpacing: "normal"
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.625rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.16em"
  mono-meta:
    fontFamily: "Spline Sans Mono, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.04em"
  figure:
    fontFamily: "Spline Sans Mono, ui-monospace, monospace"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.1
    fontFeature: "tabular-nums"
rounded:
  none: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.nota}"
    textColor: "{colors.nota-on}"
    rounded: "{rounded.none}"
    padding: "0.7rem 1.1rem"
  button-primary-hover:
    backgroundColor: "{colors.nota-deep}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.nota}"
    rounded: "{rounded.none}"
    padding: "0.62rem 1rem"
  button-ghost-hover:
    backgroundColor: "rgba(30, 77, 59, 0.08)"
  field:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.55rem 0.7rem"
  chip-selected:
    backgroundColor: "{colors.carbon}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "0.375rem 0.75rem"
  chip-unselected:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.375rem 0.75rem"
  nota-sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "1rem"
  carbon-slip:
    backgroundColor: "#fbf6ec"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.75rem 0.75rem 0.75rem 1.5rem"
---

# Design System: bagibon

## Overview

**Creative North Star: "Nota Carbon"**

bagibon is an Indonesian nota/kwitansi carbon-copy pad rendered as software: one original
bill the payer edits, one carbon slip per participant. The whole surface is receipt stock —
a warm off-white paper ground, near-white sheets, ink rules, and a deep green shell that
reads like the merchant's own letterhead. It refuses the neutral-grey card stack every
expense app ships; there are no rounded corners, no floating cards, and no soft UI.

The palette is small and functional. Nota green owns the shell and the primary action;
carbon purple is reserved for anything the machine computes — totals, figures, and filled
assignment cells — so the arithmetic is always visibly struck in one color. Strike red
carries one meaning only: blocked or broken. Pending gold carries caution. Nothing else is
colored.

Density is compact and operational. The payer is one person on a phone doing a chore
quickly, so the ready state is a single two-column sheet — the original nota on the left,
the participants and their carbon copies on the right — with the primary action at the
foot. Copy is Indonesian and casual; the system never claims a payment state, only
assignment completeness (`Lengkap` / `Tertunda`). *Divergence from the direction contract:
the receipt is implemented as a live editable nota, not a static rendered bill, and the
primary action is nota green, not the red the OWN-WORLD block reserved for it — the build
wins.*

**Key Characteristics:**
- Warm stock ground under near-white sheets, edge-defined by hairlines rather than shadow.
- Nota green shell and action; carbon purple for computed figures; strike red for blocked.
- Archivo grotesk for labels and heads; Spline Sans Mono for every ruled numeral.
- Square corners, dashed and ruled separators, no border radius anywhere.
- One signature move: a perforated carbon slip with a −4° rubber stamp.

## Colors

A tight receipt-pad palette: green paper-ink, carbon-purple arithmetic, red and gold for
state, and warm neutrals that hold it together in daylight.

### Primary
- **Nota Green** (#1e4d3b): the shell ground of the masthead, section heads, the primary
  button, item labels, and the "Lengkap" stamp. Deepened to **Nota Deep** (#143528) for the
  primary button's hover state.
- **Carbon Purple** (#4a3a6b): every computed figure, every total, the filled assignment
  chip, and the text selection and caret. It is the color of arithmetic you can trust.

### Secondary
- **Strike Red** (#ce3b2c): blocked and error state only — the masthead's bottom rule, the
  blocked-share banner border, the unassigned warning, the "Tertunda" stamp. Blocked fields
  sit on **Strike Soft** (#fbe9e7) with **Strike Deep** (#7a1e14) as the heading ink.
- **Pending Gold** (#8a6b00): extraction-warning border and icon on a **Pending Soft**
  (#f6eccd) field — caution about the AI draft, never about money.

### Neutral
- **Nota Stock** (#f5f0e6): the page ground, warmed with a faint green dot grid and used
  as the perforation color on the carbon slip.
- **Sheet White** (#fffdf6): the nota sheet. Sits one step lighter than stock so the sheet
  reads as paper laid on the desk.
- **Carbon Slip Stock** (#fbf6ec): the slightly deeper, warmer ground of the carbon copy.
- **Ink** (#232323): body text, ruling, and the 2px rule under every nota head.
- **Muted Ink** (#6b6152): secondary meta text and field placeholders, darkened until it
  clears AA on stock.
- **Hairline** (#b9ae97): 1px sheet edges, dashed separators, scrollbar thumbs.
- **Strong Rule** (rgba(35, 35, 35, 0.28)): the ruled edge of a form field.
- **Shell Tints**: **Nota Mist** (#9dc4ac) for masthead secondary text and **Nota On**
  (#eef5f0) for text on the green shell.

### Named Rules
**The Carbon Rule.** Every figure the app computes is struck in carbon purple (#4a3a6b)
and every active assignment cell is filled with it. Nothing else computes in another color.

**The Three-Signal Rule.** Nota green means shell and action, strike red means blocked,
pending gold means caution. A fourth functional hue does not exist.

**The AA-By-Stock Rule.** Text over stock or paper must clear WCAG AA. Muted ink and the
state tints are darkened until they do; a legible-but-dimmer value is not acceptable.

## Typography

**Display Font:** Archivo (with ui-sans-serif, system-ui, sans-serif)
**Body Font:** Archivo (with ui-sans-serif, system-ui, sans-serif)
**Label/Mono Font:** Spline Sans Mono (with ui-monospace, monospace)

**Character:** One grotesk carries the whole sheet — labels, heads, body and buttons — set
in heavy caps for structure. A single mono carries the receipt. The split is the point: the
prose is human, the money is ruled.

### Hierarchy
- **Headline** (800, clamp 1.875–2.25rem, 1.1, tight tracking): the page title, both on
  the landing hero and above the ready split.
- **Title** (800, 1rem, 1.3, 0.12em, uppercase): every nota-section heading ("Item struk",
  "Peserta", "Ringkasan").
- **Body** (400, 0.875rem, 1.5rem): helper copy and field prose, held to a readable
  measure on the landing.
- **Label** (700, 0.625rem, 0.16em, uppercase): the small green caption above every field.
- **Mono Meta** (400, 0.6875rem, 0.04em): receipt meta lines, serial tags, counts and the
  masthead summary — always in the mono face.
- **Figure** (600, 1.5rem, tabular): the grand total and each participant's struck share.

### Named Rules
**The Ruled-Numeral Rule.** Receipt money never uses the grotesk. Every price, total,
count, quantity and running figure is a Spline Sans Mono numeral with tabular spacing.

**The Struck-Total Rule.** The top total on any nota is 1.5rem, semibold, carbon purple.
Nothing on the sheet out-sizes it, and no total is set in ink.

## Layout

A single centered column capped at 64rem (1024px) with 16px gutters, widening to 24px from
640px up. Vertical rhythm is 16px between sheets, with 12px inside tight groups and 20px of
padding on the upload and loading sheets.

The landing is one column: headline, supporting copy, uploader, preview, extraction status.
The ready state becomes two columns from 1024px: the original nota column is the wider
share (roughly 1.1fr against 1fr), carrying the receipt preview and the editable item and
charge sheets; the carbon-copy column stacks participants, the assignment board, and the
summary. Below 1024px the two columns collapse to a single stack in the same order.

Density is compact and operational; there is very little whitespace by design. Capture
runtime uses the same rules but drops to a single centered column.

## Elevation & Depth

The system is flat. There is no lifted-card vocabulary; depth is tonal, not stacked. A
sheet earns its edge from a 1px hairline and the one-step shift from stock to paper, not
from a shadow. Two nearly-invisible shadows (`0 1px 2px rgba(35,35,35,0.05)` on a nota
sheet, `0 1px 2px rgba(35,35,35,0.06)` on a carbon slip) read as the paper's own edge, not
as lift. Focus is the only place the system raises anything: a 2px carbon-purple outline
offset 2px on every interactive control, and a 2px green halo on a focused field.

### Shadow Vocabulary
- **Sheet edge** (`box-shadow: 0 1px 2px rgba(35,35,35,0.05)`): the near-invisible cast of
  a nota sheet on the stock ground.
- **Slip edge** (`box-shadow: 0 1px 2px rgba(35,35,35,0.06)`): the same cast on a carbon
  slip, a touch heavier so the slip reads above the summary.
- **Field focus** (`box-shadow: 0 0 0 2px rgba(30,77,59,0.16)`): the green halo on a
  focused input, paired with a nota-green border.

### Named Rules
**The Paper-Not-Card Rule.** Sheets do not float. A surface earns its edge from a hairline
and the stock-to-paper tonal shift, never from a lifted or offset shadow.

## Shapes

Square corners, everywhere — the token scale carries no radius and none is applied. Form
language comes from printed ruling: 1px hairlines for sheet edges, a 2px ink rule under
every nota head, dashed item separators, and a 1px dashed frame inset 7px inside the
uploader and loading sheets like the printed border on a kwitansi. The two signature
silhouettes are the carbon slip's 14px perforated tear strip down its left edge (a radial
dot gradient that shows the stock through) and the rubber stamp's −4° rotation.

## Components

Operate-mode controls: standard, square, hairline-bordered. Nothing here is decorative.

### Buttons
- **Shape:** square, no radius (0).
- **Primary:** nota green fill, near-white text, 0.7rem × 1.1rem padding; uppercase 0.78rem
  bold with 0.08em tracking. Hovers to nota deep.
- **Ghost:** transparent ground, 2px nota-green border, nota-green text, 0.62rem × 1rem
  padding. Hovers to an 8%-opacity green wash.
- **Hover / Focus:** background transition at 150ms on the standard ease; a 2px
  carbon-purple focus outline offset 2px.
- **Disabled:** 50% opacity, not-allowed cursor.

### Chips
- **Style:** square participant-assignment toggles. Unselected: transparent ground, ink
  text, 1px hairline border. Selected: carbon-purple fill, sheet-white text, carbon border.
- **State:** pressed state is the carbon fill (`aria-pressed`), hover is a warm
  paper-tone wash; names truncate past 9rem.

### Cards / Containers
- **Corner Style:** square (0).
- **Background:** sheet white on stock; the carbon slip uses its deeper slip stock.
- **Shadow Strategy:** tonal edge only — see Elevation & Depth.
- **Border:** 1px hairline; the carbon slip a 1px carbon-tinted border.
- **Internal Padding:** 12–20px depending on the sheet (12px preview, 16px editors and
  summary, 20px uploader and loading sheet).

### Inputs / Fields
- **Style:** white ground, 1px strong-rule border, square, 0.55rem × 0.7rem padding, 1rem
  ink text. Money fields switch to the mono face with right-aligned tabular numerals.
- **Focus:** border turns nota green with a 2px green halo.
- **Error / Disabled:** an invalid field is flagged by an adjacent strike-red message, not
  a red border; disabled fields grey the whole row.

### Navigation
There is no navigation chrome. A single nota-green masthead carries the wordmark, the
`nota bersama` tag, and a live summary of participant count and running total; its bottom
rule is 4px strike red. The landing state shows the tagline instead.

### Signature Components
- **Carbon Slip:** one per participant. A deeper-toned sheet with a perforated left tear strip, a
  mono `Salinan NN` tag at the top, the participant's name in uppercase, and their share
  struck at 1.5rem carbon purple. Line items below sit on a dashed carbon-tinted rule.
- **State Stamp:** the world's state vocabulary — a 2px-bordered uppercase stamp rotated
  −4°, colored nota green for `Lengkap` and strike red for `Tertunda`. It reports assignment
  completeness, never a payment.

## Do's and Don'ts

### Do:
- **Do** set every money value, count and running total in Spline Sans Mono with tabular
  numerals; the grotesk never sets a figure.
- **Do** strike every computed total in carbon purple (#4a3a6b) and fill every active
  assignment chip with the same carbon.
- **Do** keep surfaces flat: a hairline border plus the stock-to-paper shift is the only
  edge a nota needs.
- **Do** keep corners square (0 radius) and build structure from 1px hairlines, 2px rules
  under nota heads, and dashed separators.
- **Do** mark a blocked share with strike red (#ce3b2c) on a strike-soft (#fbe9e7) field
  and the rotated stamp; keep the primary action nota green.
- **Do** honor reduced-motion by dropping the spinner, pulse and transitions.

### Don't:
- **Don't** introduce a border radius; the world is square-cornered.
- **Don't** render the primary action in strike red; red belongs to the blocked and error
  state only.
- **Don't** lift a sheet with a hard or offset shadow; depth is tonal, not stacked.
- **Don't** compute a figure in any color other than carbon purple.
- **Don't** replace the mono ruled numerals with the grotesk.
- **Don't** add a fourth functional hue beyond green (shell/action), red (blocked) and
  gold (caution).
