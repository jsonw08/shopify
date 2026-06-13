# PatchRoll — Shopify Theme (Online Store 2.0 / Liquid)

A production-oriented Liquid theme that recreates the PatchRoll DTC landing
page as a fully merchant-editable Shopify theme. Every section is an OS 2.0
section with a `{% schema %}`, presets, and blocks, so the whole page can be
reordered and edited from the **theme editor** — and you ship it with the
**Shopify CLI** (`shopify theme push`).

> This is a real theme, not a static mock. It renders inside Shopify (it needs
> a store + the Liquid runtime to preview). The visual design is the PatchRoll
> design system (`/tokens`, `/ui_kits/landing`); the CSS here is generated from
> those sources.

---

## Quick start

```bash
# 1. Install the Shopify CLI (once)
npm install -g @shopify/cli@latest

# 2. From this folder, connect to your store and start a live-reload session
shopify theme dev --store gyx8dd-62.myshopify.com

# 3. When you're happy, push it as a new unpublished theme
shopify theme push --unpublished --theme "PatchRoll"
#    …or push to an existing theme by id
shopify theme push --theme 123456789
```

`shopify theme dev` uploads to a development theme and hot-reloads as you edit
these files locally. `shopify theme push` writes the files to a theme on the
store; publish it from **Online Store → Themes** (or `--allow-live` to push to
the live theme — use with care).

### Store setup it expects
1. **A product for PatchRoll.** Create your product in Shopify, then either:
   - set it on each section (Hero, Product showcase, Final CTA, Sticky cart have
     a product picker), or
   - set a store-wide default in **Theme settings → Brand → Default featured
     product** and leave the section pickers empty.
2. That's it. Prices, add-to-cart, variants, and checkout all read from the real
   product — there is no hard-coded price anywhere.

---

## How it's wired

### Templates (`templates/*.json`)
- `index.json` — the landing page. Composes the 13 landing sections in order;
  reorder/remove/duplicate them in the theme editor.
- `product.json` → `sections/main-product.liquid` — minimal PDP (cart line items
  and SEO link here).
- `cart.json` → `sections/main-cart.liquid` — full-page cart fallback.
- `404.json`.

### Sections (`sections/*.liquid`) — the 14 page regions
`announcement-bar`, `header`, `pr-hero`, `pr-social-proof`,
`pr-problem-solution`, `pr-before-after`, `pr-how-it-works`,
`pr-benefits-grid`, `pr-product-showcase`, `pr-comparison`, `pr-reviews`,
`pr-faq`, `pr-guarantee`, `pr-final-cta`, `pr-sticky-cart`, `footer`.
Each has merchant-editable settings + blocks (benefits, stats, steps, reviews,
FAQ Q&As, comparison rows, …) and a preset so it can be added from scratch.

### Snippets (`snippets/*.liquid`)
- `pr-buy-button` — native `{% form 'product' %}` add-to-cart (AJAX-enhanced).
- `pr-cart-drawer` + `pr-cart-items` — slide-in cart.
- `pr-star-rating` — server-rendered fractional stars.
- `pr-compare-cell` — comparison table cell.
- `pr-exit-modal` — exit-intent discount.

### Assets (`assets/`)
- `pr-tokens.css` — the design-system tokens (colors, type, spacing, effects,
  fonts), concatenated from `/tokens/*.css`. **Regenerate this if the tokens
  change** — Shopify's `assets/` is a flat folder and can't use the relative
  `@import` chain that `styles.css` uses.
- `pr-landing.css` — the landing layout (copied verbatim from
  `ui_kits/landing/landing.css`).
- `pr-theme.js` — AJAX cart (add/change/remove + drawer), FAQ accordion,
  before/after slider, scroll reveal, sticky mobile cart, exit-intent, showcase
  thumbnails.
- `mark.svg` — the PatchRoll logo mark.

### Cart behaviour (native Shopify)
- Add-to-cart forms post to `routes.cart_add_url`; `pr-theme.js` intercepts and
  uses the **AJAX Cart API** (`/cart/add.js`, `/cart/change.js`, `/cart.js`).
- The cart drawer re-renders from `/cart.js`; checkout posts to `/cart` →
  Shopify checkout. No custom backend.

---

## Icons
Icons use [Lucide](https://lucide.dev) via CDN (`<i data-lucide="…">` +
`lucide.createIcons()`), matching the design system. Section settings take a
Lucide icon **name** (e.g. `truck`, `scissors`, `droplets`). To self-host
instead, drop the Lucide sprite into `assets/` and swap the CDN `<script>` in
`layout/theme.liquid`.

## Fonts
Bricolage Grotesque (display) + Hanken Grotesk (body) load from Google Fonts via
`@import` at the top of `pr-tokens.css`. These are stand-ins for a future custom
type system — swap the `@font-face`/`@import` if brand fonts arrive.

## Regenerating the token CSS
The token source of truth is `/tokens/*.css` in the design-system root. After
editing those, re-concatenate them into `assets/pr-tokens.css` (fonts → colors →
typography → spacing → effects → base, in that order).
