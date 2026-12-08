# Stitch Loop (`stitch.google.com/loop/`) — design tokens

Reference captured with Playwright @ 1440×900 and 390×844 (see sibling PNGs).  
Web fonts on the reference: **Google Sans**, **Google Sans Text**, **Google Sans Code**, **Google Symbols** (not embedded in our app; see below).

## Local font stack (no CDN)

- UI: `"Segoe UI Variable", "Segoe UI", Roboto, Helvetica, Arial, sans-serif`
- Mono / labels: `"Cascadia Mono", "Consolas", "Liberation Mono", monospace`

## Color (from computed CSS variables + hero)

| Role | Light | Dark (`light-dark` pair) |
|------|-------|---------------------------|
| Page / main | `#ffffff` / hero wash `#e6e6e6` | `#0a0a0a` |
| Surface | `#fbfbfe` | `#1b1a1f` |
| Surface alt | `#f2f0fc` | `#26252b` |
| Text primary | `#141316` | `#fbfbfe` |
| Text secondary | `#676573` | `#a6a4b1` |
| Text dim | `#a6a4b1` | `#676573` |
| Primary CTA fill | `#715cd7` | `#715cd7` |
| CTA / link accent | `#553dcc` | `#ab94ff` |
| Logo / brand purple | `#715cd7` | same |
| Border | `rgba(126,108,217,0.15)` | `rgba(255,255,255,0.075)` |
| Highlight wash | `rgba(115,92,229,0.05–0.1)` | `rgba(163,152,217,0.05–0.1)` |
| Cyan glow | `#52c3fc` | (hero blobs) |
| Lilac | `#a98eff` | accents |
| Pink accent | `#ff68f7` | accents |

## Typography

- Base body: ~13px / 17.55px line-height, weight 400 (app uses slightly larger for RTL Hebrew readability).
- UI controls: 14px, weight **500** (`Google Sans Text` on site).
- Hero headline: very large (~72px+), weight ~500–600, tight tracking, **black** on gray.
- Eyebrow / micro labels: small caps feel, **wide letter-spacing** (~0.12–0.16em), secondary gray — **Latin only**; Hebrew UI must use `letter-spacing: normal`.
- Buttons: 14px / 18px line-height, weight 500.

## Radii & shape

- Pills: **`100px`** (`border-radius: 100px`) on primary actions and chips.
- Cards / panels: modest rounding (~12–16px on app surfaces; site is mostly flat gray + type).

## Borders & shadows

- Borders: thin, purple-tinted, low contrast.
- Shadow token: `rgba(57,40,86,0.075)` light / `rgba(0,0,0,0.2)` dark — soft, not harsh.

## Effects

- Hero **radial glows**: soft cyan (left) + lavender/purple (right), on neutral gray; optional pink hint.
- CTA “Join the waitlist”: **glassy pill** — light gradient fill, soft outer glow, dark text (we mirror on welcome primary button).
- Header bar: ~48px (`--ogb-height`), minimal; pill “Experiment” badge with hairline border.

## Motion

- Subtle hover on pills; no heavy lift. Site is mostly static marketing hero.

## App mapping

We applied: gray luminous page background, purple system (`#715cd7`), pill controls, uppercase tracked chrome label, glass welcome CTA, purple-tinted borders/shadows, dark theme from Stitch neutrals (`#141316`, `#1b1a1f`, `#0a0a0a`). Export table HTML is unchanged.