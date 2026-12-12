# OSINT — brand

One system across the surfaces: grid, a vertical accent rule, the mark, an
eyebrow, the wordmark, a two-line line and the host name. Every project keeps its
own palette and mark so a share card is recognisable without reading it.

## Palette

#050c1a (canvas), #e8f6ff (text), #7f97ab (muted), #00e5ff (cyan accent)

## Typography

Monospace for eyebrows; sans for prose

## Assets

| File | Use |
|---|---|
| `/og-cover.png` or `/og-image.png` | OpenGraph and Twitter card, 1200×630 |
| `/brand/avatar-400.png` | Profile image for X, LinkedIn, GitHub |
| `/brand/banner-1500x500.png` | Profile banner |
| `/icon-192.png`, `/icon-512.png`, `/icon-maskable-512.png` | PWA and app icons |
| `/favicon.svg`, `/favicon-32.png`, `/favicon-16.png`, `/apple-touch-icon.png` | Browser chrome |

## Rules

- The wordmark is text in this system; do not stretch, outline or recolour it.
- The accent rule runs the full height of the left edge. It is the constant across
  all six cards.
- Keep the host name on every share card: it is the only thing that tells a reader
  where the card came from.
- Regenerate the raster assets with `raven-documents/scripts/brand-assets.mjs`;
  never hand-edit a PNG.
- Canonical host: `osint.andrewaliela.com`.
