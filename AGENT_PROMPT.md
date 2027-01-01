# AGENT PROMPT: Deal & Coupon Hub with Voucher Wallet and Merchant Listing Requests

## Step 0: Work inside this folder
This `AGENT_PROMPT.md` is already inside the project folder `deal-coupon-hub/`. Write every file **inside this same folder**. Do not create another project folder.

```
deal-coupon-hub/
├── AGENT_PROMPT.md     # this file (leave it)
├── README.md           # how to customise this theme (brand, colours, deals, merchants, WhatsApp)
├── index.html          # landing (ticket-stub hero + search, category tabs, featured, ending soon, how it works, alerts, FAQ)
├── deals.html          # all deals: category tabs, filters, sort, search, merchant view (?store=…)
├── deal.html           # one deal (reads ?id=...): code reveal + tear-to-copy, terms, savings calculator
├── wallet.html         # saved coupons + in-store voucher claim → WhatsApp
├── advertise.html      # merchant "list your deal" builder with package pricing → WhatsApp
├── policy.html         # privacy, terms of use, deal accuracy disclaimer, listing terms (hash-linkable)
└── assets/
    ├── CREDITS.md      # source + licence of every online image used
    ├── css/style.css   # design tokens (CSS variables), stub shapes, perforations, motion
    ├── img/            # logo (light/dark), favicon, fallback, merchant monogram fallback (SVG)
    └── js/
        ├── config.js   # brand, WhatsApp number, packages, limits, storage keys (EDIT HERE ONLY)
        ├── data.js     # categories, areas, merchants, deals, FAQs
        ├── hub.js      # shared module: helpers, theme, chrome, overlays, wallet store, stub renderer, tear-copy
        ├── app.js      # landing page
        ├── deals.js    # listing: tabs, filters, sort, search, merchant band
        ├── deal.js     # detail: code reveal, calculator, report dialog, similar deals
        ├── wallet.js   # saved list, mark used, claim form, WhatsApp message
        ├── advertise.js# listing builder, live quote, WhatsApp message
        └── policy.js   # table of contents scroll-sync
```

## Goal
A bright, playful but trustworthy **deal and coupon hub** for shoppers in Bangladesh. Visitors search and browse sample deals from fictional local merchants (restaurants, fashion, gadgets, groceries, salons, stays, gyms, home goods) in Dhaka, Chattogram and online. They reveal and copy online promo codes, save coupons to a local **wallet**, check what a deal would save on their bill, and send a **voucher claim request** for in-store deals on WhatsApp. Merchants build a **listing request** (offer, dates, placement package) with a live quote and send it to the hub's sales team on WhatsApp.
This is a theme: the hub does not sell anything, take payments, guarantee a discount or track usage. Every action ends in a copied code, a saved item on the device, or a WhatsApp request a person answers.

## Quality bar: this is a premium, sellable theme
This site is sold as a **commercial website theme**, so it must look and feel like a top template on a premium marketplace, not a quick demo.
- **Own visual identity.** Follow the "Ticket Stub" direction below exactly. Not a generic Tailwind starter: no default blue, no grey card grids, no everything-centred page. Use tilted stubs, overlapping paper layers, dashed tear lines, notched edges and bold type moments.
- **Design tokens in one place.** Colours, fonts, radius, shadows in `tailwind.config` **and** as CSS variables in `style.css`, so a buyer rebrands by changing a few values.
- **Typography.** Three families exactly (heading, body, mono for codes/receipts). Fluid sizes with `clamp()`, tight tracking on big headings, line-height 1.6–1.7 for body, ~70 characters per line.
- **Spacing and depth.** 8px rhythm, consistent radius (stubs keep sharp-ish 10px corners with round notches), layered paper shadows, subtle borders, sections at 96–128px desktop padding.
- **States.** Hover, `focus-visible`, active and disabled for every control. Designed empty (no deals match, empty wallet), error (invalid id, form errors), expired (greyed with a stamp) and success (copied, saved, request sent) states.
- **Micro-interactions.** Tear-to-copy (below), a hole-punch pop when a coupon is saved, stubs that straighten and lift on hover, a sliding "punch" marker under the active category tab, staggered card reveals, a number tick when a quote or savings figure changes, animated toasts. Animate only `transform` and `opacity`, 150–600ms, easing `cubic-bezier(.22,1,.36,1)`.
- **Mobile first.** Full-screen mobile menu with staggered links, sticky bottom bar on deal (Copy / Save) and on wallet/advertise (count or total + send), 44px tap targets, no horizontal scroll at 360px; the category tabs scroll horizontally with scroll-snap and edge fades.
- **Real content.** No lorem ipsum. Bangladesh context: Dhaka areas (Gulshan, Banani, Dhanmondi, Mirpur, Uttara, Bashundhara, Mohammadpur), Chattogram, online-only; taka prices with Bangladeshi grouping (`৳1,25,000`); Eid, Pohela Boishakh and winter-sale style campaigns.
- **Consistency.** Header, footer, mobile menu, WhatsApp bubble, toasts and the stub component look and behave identically on every page.
- **SEO and sharing.** Unique `<title>`/description per page, Open Graph, SVG favicon, JSON-LD: `WebSite` + `SearchAction` on home, `ItemList` on deals, `Offer` on the deal page (sample, no real seller), `Service` on advertise.
- **Accessibility.** WCAG AA contrast in both themes, landmarks, `alt` text, `aria-label` on icon buttons, real `tablist`/`tab` semantics with arrow keys for category tabs, keyboard-navigable search suggestions (`combobox` + `listbox`), focus trap in menu/dialogs, `Esc` closes overlays, `aria-live="polite"` on result counts, quote total and copy status, `prefers-reduced-motion` respected (tear becomes a fade).
- **Performance.** No heavy libraries. Lazy images with width/height, CDN size parameters, stubs are pure CSS (no images).

## Dual theme: light and dark (required)
Light is the lead mood (butter paper); dark is an equally polished "night market" counterpart, not an inversion.
- Tailwind `darkMode: 'class'`; all colours from CSS variables (`--bg --surface --surface-2 --text --muted --border --primary --accent --leaf --shadow …`) for `:root` and `.dark`, mapped into `tailwind.config`.
- Theme toggle (sun/moon morph) in header and mobile menu; first visit follows `prefers-color-scheme`; saved in `dc.theme.v1`; no-flash head script; ~250ms colour cross-fade (none with reduced motion).
- Check both themes for: stub paper and notch cut-outs (notches show the page colour behind), dashed perforations, expired stamps, code boxes, form fields, focus rings, toasts, dialogs, WhatsApp bubble, footer and logo variants.

## Tech rules (strict)
- Pure HTML, CSS, vanilla JavaScript. No frameworks, no build tools.
- Tailwind via CDN `https://cdn.tailwindcss.com` with `tailwind.config`. Container layout: `theme.container = { center: true, padding: { DEFAULT: '1rem', sm: '1.5rem', lg: '2rem' }, screens: { sm: '640px', md: '768px', lg: '1024px', xl: '1280px', '2xl': '1320px' } }`; every section's content sits in `<div class="container">`, full-bleed backgrounds stay on the section.
- Lucide icons via CDN, pinned `https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js`; `lucide.createIcons()` after every render.
- Google Fonts, one stylesheet URL: **Rubik** (headings), **Work Sans** (body), **Courier Prime** (codes, terms, receipts, perforation labels).
- No `fetch` of local JSON; data lives in JS files. Root-relative paths without `.html`.
- Fully responsive (360px, 768px, 1024px, 1440px).

## Proven patterns to reuse
- **One shared module** `window.Hub` in `hub.js`: `esc`, `money`, `ref`, `waUrl`, storage helpers, theme, toasts, overlays (one scrim, body lock, focus return, Esc closes top), header/menu/footer/bubble rendering, deal lookups (`deal(id)`, `merchant(id)`, `status(deal)`), the stub renderer `stub(deal, opts)` used on every page, tear-to-copy, and the wallet store `Hub.wallet = { has, toggle, add, remove, list, setUsed, count, clear, onChange }`.
- **Event delegation** with data attributes (`data-save`, `data-copy-code`, `data-tab`, `data-filter`, `data-open`, `data-close`) on `document`.
- **Safe storage:** versioned keys, every `localStorage` call in `try/catch`, parsed data validated, unknown deal ids dropped.
- **Escape** every string put into `innerHTML` through `esc()`.
- **Forms:** 16px inputs on mobile, right `type`/`inputmode`/`autocomplete`, inline errors plus one error summary that scrolls into view and focuses.

## Images (important)
- Free Unsplash photos only (`images.unsplash.com/photo-…`, never premium), loaded from the CDN with `?w=…&q=80&auto=format&fit=crop`, each listed in `assets/CREDITS.md`.
- Photos show the **category**, never a brand: plated rice and kebab, folded sarees and shirts on a rail, headphones and a phone on a desk, a basket of vegetables, a salon chair, a beach resort pool, a gym floor, cushions and lamps. No shop signs, logos, packaging with readable brands, or celebrity faces.
- **Merchants have no photo logos.** Each merchant gets a generated monogram badge (initials in its own colour on a punched round tag), drawn in CSS/JS.
- Every `<img>`: `alt`, width/height, `loading="lazy"` (except above the fold), `onerror` fallback to `assets/img/fallback.svg`.

## Design direction: "Ticket Stub"
- **Mood:** a market-day ticket booth: cheerful, tactile, honest. Paper, ink and stamps, not neon discount screaming.
- **Palette (light, lead):** butter `#FFF4D6` (page), paper `#FFFDF6` (stub surface), deep butter `#FBE7AE` (surface-2, tabs, code boxes), ink `#1D1A16` (text), tomato `#E4402B` (brand: stamps, notches, big numerals, decorative fills), CTA tomato `#D93A24` (button fill, white text passes AA), tomato text `#CF3720`, leaf `#2E8B57` (active/valid/"in store" marks; text shade `#26794B`), muted ink `#6B6155`, hairline `#E8D9AE`.
- **Palette (dark):** roasted night `#16130F` (page), stub `#211D17`, surface-2 `#2B261E`, text `#FFF4D6`-tinted cream `#F6EBD2`, muted `#B8AC98`, tomato `#FF6A4D` (ink text on tomato buttons), leaf `#4CC285`, butter accent `#FFE6A3` for codes, hairline `#3A3328`. Stubs gain a faint warm inner border so they don't float as grey boxes.
- **Type:** Rubik 700–800 for headlines and big discount numerals (tight tracking, slight negative letter-spacing), Rubik 500 for UI labels; Work Sans 400–600 body; Courier Prime for promo codes (letter-spaced, uppercase), terms, "valid till" lines, references and the perforation label `✂ TEAR HERE`.
- **Stub component (signature):** a horizontal ticket with a big value panel (e.g. `25% OFF`, `৳300 OFF`, `1+1`) on the left, a body (merchant monogram, title, area, valid-till) and a right stub holding the code or "Show at counter". Between body and stub: a **dashed tear line** with **round notches** cut out top and bottom (radial-gradient masks so the page colour shows through). On mobile the stub turns vertical: value band on top, tear line horizontal, code stub at the bottom.
- **Expired deals:** desaturated, with a rotated Courier "EXPIRED" rubber stamp; never copyable.
- **Hero signature:** a full-width headline ("Tear here. Save there.") over a **fanned stack of 4 tilted coupon stubs** (real featured deals from data, rotated −8° to +7°, overlapping, gently bobbing), with a **big search bar shaped like a ticket** (notches on both ends) spanning the width beneath them, plus quick chips for popular searches. Not a left-text/right-photo split: the stubs fan across the full width behind/under the headline on desktop and become a horizontally scrolling tilted strip on mobile.
- **Category tabs:** a ticket-roll row of tabs; the active tab gets a punched-hole marker that slides between tabs.
- **Tear-to-copy:** pressing *Copy code* splits the stub along its tear line: the right piece rotates ~10° and drops 12px with a paper-shadow, revealing the code in Courier; the code is copied to the clipboard, a toast says "Code copied", and the piece settles back after ~1.2s with the code still visible. Reduced motion: no tear, a plain fade.
- **Motifs:** perforated edges (CSS radial dots), rubber stamps, a scissors glyph, receipt-style dotted leaders in the quote and wallet totals, a faint halftone dot texture on butter sections.

## Pages and functionality
### `index.html`
1. Header: Deals, Categories, Ending soon, Wallet (with saved-count badge), For merchants, theme toggle, "List your deal" CTA.
2. Hero with fanned stubs, ticket search with instant suggestions (merchants, categories, deals; arrow keys + Enter; "See all results for …" → `/deals?q=`), popular-search chips, and a small honesty line ("Sample deals from fictional shops. Always check terms at the counter.").
3. Facts strip (counts from data: live sample deals, merchants, areas, online codes).
4. **Category tabs** (All + 8 categories) driving a featured grid of 6 stubs with "See all in …" link.
5. **Ending soon** rail: deals ending within 3 days with a countdown chip ("Ends in 2 days") computed from today.
6. **Merchant strip:** monogram tags of all merchants linking to `/deals?store=<id>`.
7. How it works: 4 steps (find → tear & copy or save → show at counter / paste at checkout → tell us if a code fails).
8. **Deal alerts:** pick categories and area chips → "Get alerts on WhatsApp" opens a prefilled subscribe message (only on click); saved choice in `dc.alerts.v1`.
9. Merchant band ("Run a deal with us", packages from ৳…), FAQ accordion, big footer.

### `deals.html`
- Category tabs (synced to `?cat=`), search box (synced to `?q=`), filters: type (online code / in-store voucher / no code needed), area, discount style (percent / flat taka / buy-one-get-one / freebie), "ending this week", hide expired (on by default); sort: ending soonest, biggest saving, newest, A–Z.
- `?store=<id>` shows a merchant band (monogram, about, areas, hours, "online / in store") above that merchant's deals; unknown store id → friendly note and all deals.
- Removable active-filter chips, `aria-live` result count, reset, designed empty state with suggestions; filters remembered in `dc.filters.v1`.
- Grid of stubs with Save toggle and Copy (online codes) or "Get voucher" (in-store → deal page).

### `deal.html?id=...`
- Unknown or missing id → designed not-found state with links back.
- Large stub hero: value, title, merchant, areas, valid from/till, status (active / starts soon / expired), code with tear-to-copy, Save to wallet.
- Tabs or sections: How to redeem (steps by type), Terms (min spend, cap, days, exclusions), **savings calculator** (enter bill amount → shows saving and amount to pay, respecting min spend and cap; bogo/freebie explain the value instead), About the merchant.
- "Report a problem" dialog (code didn't work / expired at counter / terms differ / other + optional note) → opens a WhatsApp message; no report is stored.
- Similar deals (same category, then same merchant), recently viewed (local, `dc.recent.v1`).
- Clear sample disclaimer: deal details are samples; the merchant's own terms apply.
- Sticky mobile bar: Copy code / Save.

### `wallet.html`
- Saved coupons from `dc.wallet.v1`, grouped: Active, Ending in 3 days, Used (marked by the visitor), Expired. Each row: stub (compact), Copy, Mark used/unused, Remove. Empty state with links to deals.
- "Estimated savings" receipt with dotted leaders (sum of flat values and caps, labelled estimate).
- **Voucher claim request** for saved in-store deals: choose deals (checkboxes), name, mobile (BD format `01XXXXXXXXX`), area, planned visit date (today to +14 days, not after the deal ends), party size (food only, optional), note, consent. Validation with inline errors + summary. Submit → reference `DC-YYMMDD-XXXX`, opens WhatsApp, success screen with the message, "Open WhatsApp again", "Copy message", and a clear note: *a request, not a confirmed voucher; the merchant confirms*.
- Last 10 claim references kept in `dc.claims.v1`; "Clear wallet" with confirm.

### `advertise.html`
- For merchants: why list, placement packages (Listing, Featured, Homepage hero) with what each includes, sample-price label.
- **Listing builder:** business name, contact person, mobile, email (optional), category, area(s), offer headline (max 60 chars with counter), deal type, value, min spend (optional), start date (≥ today + 2 days), weeks (1–8), package, add-ons (WhatsApp alert blast, social post design, extra category slot), consent.
- **Live quote** (receipt style): package × weeks, add-ons (per week or one-off), multi-week discount (4+ weeks), subtotal, VAT 15% line, total; "sample rates" label. Draft saved in `dc.listing.v1`.
- Submit → validation → reference → WhatsApp to sales → success screen (no payment, no listing goes live until the team approves).

### `policy.html` and `README.md`
- `policy.html`: Privacy (`#privacy`), Terms of use (`#terms`), Deal accuracy & disclaimer (`#disclaimer`), Merchant listing terms (`#listing`), table of contents synced to scroll.
- `README.md`: brand/colours/fonts, adding merchants and deals (relative `endsInDays` vs fixed `ends` dates), packages and rates, WhatsApp, images and credits, deploy.

## Data and config
Sample sizes: **8 categories**, **9 areas** (7 Dhaka areas, Chattogram, Online), **14 fictional merchants**, **36 deals** (13 online codes, 15 in-store vouchers, 8 no-code deals; 3 already expired, 2 starting soon, 6 ending within 3 days), **8 FAQs**, **3 packages**, **3 add-ons**.
```js
// data.js
categories: [{ id, name, icon, blurb }]
areas: [{ id, name, city }]
merchants: [{ id, name, initials, color, category, areas: [], online, about, hours, since }]
deals: [{ id, merchant, category, title, type: 'code'|'instore'|'nocode', code,
          style: 'percent'|'flat'|'bogo'|'freebie', value, cap, minSpend, worth,
          areas: [], startsInDays, endsInDays, ends /* optional ISO date overrides endsInDays */,
          days /* e.g. 'Sun–Thu' */, terms: [], featured, addedDaysAgo, image, blurb }]
faqs: [{ q, a }]
```
```js
// config.js — the owner edits only this
window.CONFIG = {
  brandName: 'Tearline', tagline: 'Tear here. Save there.',
  refPrefix: 'DC', whatsappNumber: '8801712000015', salesWhatsapp: '8801712000015',
  currency: '৳', numberLocale: 'en-IN',
  limits: { endingSoonDays: 3, claimWindowDays: 14, maxClaimDeals: 6, listingLeadDays: 2, maxWeeks: 8 },
  packages: [{ id: 'listing', name: 'Listing', perWeek: 1500 }, { id: 'featured', perWeek: 4500 }, { id: 'hero', perWeek: 9000 }],
  addons: [{ id: 'alert', perWeek: 1200 }, { id: 'social', once: 2000 }, { id: 'extra-cat', perWeek: 800 }],
  multiWeekDiscount: { fromWeeks: 4, rate: 0.10 }, vatRate: 0.15,
  storageKeys: { theme: 'dc.theme.v1', wallet: 'dc.wallet.v1', recent: 'dc.recent.v1', filters: 'dc.filters.v1',
                 claims: 'dc.claims.v1', listing: 'dc.listing.v1', alerts: 'dc.alerts.v1', claimDraft: 'dc.claimdraft.v1' }
};
```
Never hardcode these elsewhere; read them through `CONFIG`. Dates in sample data are **relative to today** (`startsInDays`, `endsInDays`) so the demo never goes stale; an owner sets a fixed `ends: 'YYYY-MM-DD'` for real deals.

## WhatsApp message shapes
Voucher claim (wallet):
```text
🎟️ VOUCHER CLAIM REQUEST — Ref: DC-...
👤 Name: ... · 📞 ...
📍 Area: ... · 🗓️ Visit: ... · 👥 Party: ...
🧾 Deals:
1. Lalbagh Ember Grill — 20% off dinner platters (code EMBER20, till ...)
2. ...
📝 Note: ...
Please confirm these vouchers with the merchants.
```
Merchant listing (advertise):
```text
📣 DEAL LISTING REQUEST — Ref: DC-...
🏪 Business: ... · Category: ... · Areas: ...
👤 Contact: ... · 📞 ... · ✉️ ...
🏷️ Offer: ... · Type: ... · Value: ... · Min spend: ৳...
🗓️ Starts: ... · Weeks: ...
📦 Package: ... · ➕ Add-ons: ...
💰 Quote (sample rates): ৳... + VAT ৳... = ৳...
📝 Note: ...
```
Code problem (deal page): `⚠️ CODE PROBLEM — <deal title> (<id>, code ...) · Issue: ... · Note: ...`. Deal alerts (home): `🔔 Please add me to deal alerts — Categories: ... · Area: ...`.
Only open `wa.me` after the visitor chooses to; skip blank optional lines; keep the encoded text under ~1,800 characters (shorten notes). A floating WhatsApp bubble on every page never overlaps the sticky bars or toasts.

## Honesty rules
- The brand and all 14 merchants are **fictional**; no real shops, chains, banks, mobile wallets, card networks, telecom operators or their logos. Promo codes are made-up samples.
- Every deal is labelled sample data; prices, discounts and package rates are samples. No fake usage counts ("1.2k used"), success rates, star ratings, reviews or "verified" badges.
- Nothing is bought, paid, reserved or guaranteed on this site: copying a code, saving to the wallet and sending a WhatsApp request are the only actions. Success screens say so plainly.
- Expired deals cannot be copied or claimed.

## Quality checklist
- [ ] Works with no console errors; all pages share header, footer, bubble and stub component.
- [ ] Tabs, filters, search and sort give correct counts; empty state and reset work; URL params restore state.
- [ ] Deal status (active / starts soon / ending soon / expired) is correct from relative dates; expired never copyable or claimable.
- [ ] Savings calculator respects min spend and cap; quote arithmetic (weeks, add-ons, discount, VAT) is exact.
- [ ] Wallet persists across pages, drops unknown ids, groups correctly; claim validation and message shape correct.
- [ ] Tear-to-copy works by mouse, touch and keyboard, falls back when clipboard is blocked, respects reduced motion.
- [ ] Both themes polished (stubs, notches, stamps); toggle saved; no flash.
- [ ] Images show categories only, no brands; fallbacks and credits complete; monograms instead of logos.
- [ ] Meta, Open Graph, JSON-LD, favicon, README and policy complete; layout checked at 360/768/1024/1440px.

## Output
Build in this order: `index.html` → `deals.html` → `deal.html` → `wallet.html` → `advertise.html` → `policy.html` → `README.md`. Write files in full (no TODO placeholders). Finish with a short guide to editing merchants, deals and dates, categories, areas, packages and rates, and the WhatsApp numbers.
