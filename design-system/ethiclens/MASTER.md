# EthicLens — design system

The current system, applied in `web/`. Stack: Next.js 16, React 19, Tailwind v4
(`@theme`, hsl variable tokens), Radix, class-variance-authority, lucide-react,
next-themes. Template: Streamline (shadcnblocks), neutral palette only.

## Principles

- **Minimal and flat.** No gradients, no heavy edges, no decorative shadows.
  Hairline borders, generous space, one accent at a time.
- **Right-to-left first.** `<html lang="fa" dir="rtl">`; layout uses logical
  properties (`ps-`, `border-s-`, `text-start`).
- **Shabnam stays.** Self-hosted, four weights. Inter and the template's other
  fonts have no Persian coverage. Body line-height 1.7.
- **Dark mode** via `.dark` class (next-themes), system by default.

## Tokens

Light: background `0 0% 100%`, foreground `240 10% 4%`, primary = foreground,
muted/secondary/accent `0 0% 96%`, border `0 0% 0% / .09`,
muted-foreground `0 0% 40%` (4.5:1 on white — darker than the template's 49%).
Radii: `0.5rem` base, buttons and fields `rounded-lg`.

Status colors (flat: pale tint + hairline border + dark text)

| | Text | Fill | Border | Dark text / fill / border |
|---|---|---|---|---|
| Warning (gold) | `#854d0e` | `#fefce8` | `#fde68a` | `#fde68a` / `#1c1807` / `#4d3d0a` |
| OK (emerald) | `#166534` | `#f0fdf4` | `#bbf7d0` | `#86efac` / `#07190e` / `#14532d` |

`.bg-warn-soft` / `.bg-ok-soft` apply the border; there is no gradient or edge
shadow. Lens colors live in `app-theme.css` (`--color-school-*`) and are used
as small accents (chips, the quote rule), never as large fills or CTAs.

## Logo

White octagon (eight lenses), a white dot on every vertex, one solid gold
(`#fbbf24`) centre, on near-black `#09090b`. Source: `public/icons/mark.svg`
(and the square `mark-maskable.svg`); PNGs are generated with
`node scripts/build-icons.mjs` and copied to `web/public/icons`.
Manifest `theme_color` / `background_color`: `#09090b`.

## Motion

- Interactions 150–200 ms; transform and opacity only.
- **Quote stage** (waiting screen, `QuoteStage.jsx`): words rise in on a stagger
  (blur → sharp), a lens-colored rule draws, the author slides in, the old
  quote blurs out upward, and a thin bar counts the 9 s to the next quote.
- Everything honours `prefers-reduced-motion` (quotes simply swap).

## Components

`web/src/components/ui/*` (button, card, input, label, textarea, checkbox,
switch with RTL fix, tabs, accordion, alert, badge, separator),
`layout/navbar`, `layout/footer`, `theme-toggle`, `markdown`, `prose`.
Signed-in and admin screens are ported components in `web/src/legacy/` styled
through the same tokens; they are restyled, not re-laid-out.

## Anti-patterns

- Gradients, glow, colored shadows, inset edge bars on callouts
- Cream/gold paper palette (the previous system) and blue primary
- Emoji as navigation or lens icons (the guide's database text still contains some)
- Google Fonts or any CDN font
- Large text in lens colors; gold or green as body text
