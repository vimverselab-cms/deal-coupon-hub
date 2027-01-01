# Tearline

A deal and coupon hub theme for Bangladesh in a tactile "Ticket Stub" look: notched coupon stubs with dashed tear lines and a tear-to-copy animation, a fanned hero with a ticket-shaped search, category tabs with a sliding punch marker, filters and sort, a deal page with a savings calculator and code-problem reports, a local voucher wallet with in-store claims on WhatsApp, and a merchant listing builder with a live stub preview and quote. Every shop, code and price is a fictional sample; nothing is sold or paid on the site.

**Live preview:** https://vimverselab-cms.github.io/deal-coupon-hub/

An [Astro](https://astro.build) theme for the Vimverse Lab CMS. Pages: `/`, `/advertise`, `/deal`, `/deals`, `/policy`, `/wallet`.

## Tearline — deal & coupon hub theme

A bright, tactile theme for a local deal and coupon board in Bangladesh. The look is "Ticket Stub": butter paper, tomato stamps and ink, with every deal drawn as a notched coupon stub that has a dashed tear line. It is built for shops in Dhaka, Chattogram and online. Nothing is sold, paid or reserved on the site. Every action ends in a copied code, a coupon saved on the visitor's device, or a WhatsApp request that a person answers.

All 14 merchants, 36 deals, codes and prices in the sample data are fictional. Replace them before going live.

## Pages

| Route | What it does |
|---|---|
| `/` | Fanned hero of four tilted featured stubs, ticket-shaped search with keyboard suggestions (shops, categories, deals), popular-search chips, facts strip, category tabs with a sliding punch marker, category cards, an ending-soon rail with countdowns, a merchant strip, how it works, WhatsApp deal alerts, the merchant band and FAQ |
| `/deals` | Category tabs (`?cat=`), search (`?q=`), type, area, discount style, ending this week, show expired, sort, removable filter chips, a live result count, a designed empty state, a merchant band for `?store=<id>`, and filters remembered on the device |
| `/deal?id=ember-platter-20` | Large stub with tear-to-copy, status (active, starts soon, ending soon, expired), how to redeem, terms, a savings calculator that respects minimum spend and cap, the merchant, a "Report a problem" dialog (WhatsApp), similar and recently viewed deals, and a sticky mobile bar |
| `/wallet` | Saved coupons grouped as Active, Ending in 3 days, Used and Expired, with copy, mark used, remove and clear. Also an estimated-savings slip and a voucher claim form for saved in-store deals (WhatsApp, reference `DC-YYMMDD-XXXX`) |
| `/advertise` | Placement packages and add-ons from config, and a listing builder with a live stub preview and a receipt-style quote (package × weeks, add-ons, 4+ week discount, VAT). The draft is saved on the device and the request goes to the sales WhatsApp |
| `/policy#disclaimer` | Privacy, terms of use, deal accuracy and merchant listing terms, with a table of contents synced to scroll |

## Customise

- **Page text** (headlines, section copy, how-it-works, policy wording) is edited in the CMS. Each page is `src/pages/<page>.astro` with its texts in `content/data/<page>.json` and its SEO fields in `content/seo/<page>.json`.
- **Owner settings**: `public/assets/js/config.js`. It holds the brand name, tagline, reference prefix (`DC`), the shopper WhatsApp number (`whatsappNumber`), the sales WhatsApp number (`salesWhatsapp`), contact details, social links and limits. The limits cover the ending-soon window, the claim window, the number of vouchers per claim, the listing lead time, the maximum weeks and the note length. This file also holds packages, add-ons, the multi-week discount, VAT and storage keys. Read everything through `CONFIG`; nothing is hardcoded in page scripts.
- **Business data**: `public/assets/js/data.js`.
  - `categories`: `{ id, name, short, icon (Lucide name), blurb, image }`.
  - `areas`: `{ id, name, city }`. Keep one area with the id `online` for web-only offers.
  - `merchants`: `{ id, name, initials, color, category, areas, online, about, hours, since }`. Each gets a monogram tag in its own colour instead of a logo.
  - `deals`: `{ id, merchant, category, title, blurb, type: 'code'|'instore'|'nocode', code, style: 'percent'|'flat'|'bogo'|'freebie', value, cap, minSpend, worth, badge, areas, startsInDays, endsInDays, starts, ends, days, terms, featured, hero, addedDaysAgo, tags, image }`.
  - `faqs`: `{ q, a }`.
- **Dates**: the demo uses relative dates (`startsInDays`, `endsInDays` from today), so it never looks stale. For real offers, set fixed `starts: 'YYYY-MM-DD'` and `ends: 'YYYY-MM-DD'`, which override the relative values. A deal is expired the day after its `ends` date.
- **Hero stubs**: deals with `hero: true` fill the home fan (four at most). Featured deals fill any gap.
- **Colours and fonts**: the CSS variables at the top of `public/assets/css/style.css` (`:root` for light, `.dark` for the night-market theme) and `public/assets/js/tailwind.config.js`. The CMS theme colours are the light values. Fonts are Rubik (headings), Work Sans (body) and Courier Prime (codes, receipts and labels).
- **Images**: category and deal photos are Unsplash photo ids in `data.js` (`Hub.photo()` builds the URL). Use photos that show the category only, with no brands, packaging, shop signs or famous faces. List every photo in `CREDITS.md`.

## How the hand-offs work

Nothing is sent until the visitor presses a button, and then WhatsApp opens with a prefilled message that they send themselves:

- **Voucher claim** (wallet, to `whatsappNumber`): reference, name and mobile, area, visit day, party size (food deals only), the chosen vouchers with codes and end dates, and a note. The visit day must fall between today and 14 days ahead, and no later than the first chosen voucher's end date.
- **Code problem** (deal page): the deal, id, code, shop, issue and note.
- **Deal alerts** (home): the categories and area chosen.
- **Listing request** (advertise, to `salesWhatsapp`): business, category, areas, contact, offer, type, value, minimum spend, code, start date, weeks, package, add-ons and the quote.

Blank optional lines are left out, and long notes are shortened so the encoded message stays under about 1,800 characters. Success screens say plainly that this is a request: the shop or the sales team confirms.

## Prices and estimates

- The savings calculator uses the deal's percent or flat value, its minimum spend and its cap. Buy-one-get-one and free-extra deals show the listed worth instead.
- The wallet slip adds up the most each unused, unexpired coupon can save (flat value, cap, or worth). It is labelled as an estimate.
- Listing quote: package rate × weeks, plus weekly add-ons × weeks and one-off add-ons. From 4 weeks, the package part gets a discount (10% in the sample). VAT (15%) is added to the subtotal. Amounts are rounded to whole taka.

## Sell this theme: checklist

- Replace the brand, logos (`public/assets/img/logo-light.svg`, `logo-dark.svg`, `favicon.svg`), contact details and both WhatsApp numbers.
- Replace every sample merchant, deal and code, and switch to fixed `starts`/`ends` dates.
- Set your own package rates, add-ons, discount and VAT in `config.js`, and check the rate table wording in the policy page.
- Rewrite the policy page with your own privacy, terms and listing terms.
- Keep the honesty rules: no usage counters, ratings or "verified" badges you cannot back up, and expired deals stay stamped and uncopyable.
- Check both themes, the 360px layout and the WhatsApp messages on a real phone before launch.

## 1. Fork

Open https://github.com/vimverselab-cms/deal-coupon-hub and press **Fork**, choosing your own account or organization.
A fork of a public repository is also public.

## 2. Install in the CMS with the GitHub App

1. Sign in to your CMS admin as the site admin.
2. Open **Setup** and press **Connect GitHub**.
3. Install the CMS GitHub App on the account that holds your fork, and give it access to that repository.
4. Choose **Choose existing**, pick the fork and finish the wizard. The CMS detects the theme by
   `cms.config.json` and `src/cms/`, so it installs nothing over your files.
5. At the deploy step choose **hosting platform deploys it**.
   Leave **Run the CMS checks on GitHub Actions** off. This theme uses pnpm, and the workflows the CMS writes
   (CI, SSH, FTP) use npm. For your own server, use the files in `workflows/` of this repository instead.

One CMS admin manages one site, and one repository can belong to only one site.

## 3. Deploy

### GitHub Pages (already set up)

The workflow `.github/workflows/pages.yml` publishes the site on every push to `main`. In your fork open
**Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**, then run the workflow once from the
**Actions** tab. The address is `https://<your-account>.github.io/<repository>/`. If you add a custom domain under
**Settings → Pages**, the next run builds for the domain automatically.

### Vercel

1. At https://vercel.com/new import your fork. Vercel detects Astro (install `pnpm install`, build `pnpm build`, output `dist`).
2. Set the Node.js version to 22.
3. Add these environment variables, then deploy (no base path is needed):

| Variable | Value |
|---|---|
| `PUBLIC_SITE_URL` | your address, for example `https://www.example.com` |
| `PUBLIC_CMS_ADMIN_ORIGINS` | optional. The CMS admin addresses allowed to edit visually. Not set, `https://8000.syedamirali.me` and `https://cms.vimverselab.com` are allowed. Set your own list to replace them, or `none` to allow no admin |

## 4. Custom domain

1. In the Vercel project open **Settings → Domains** and add your domain.
2. At your DNS provider create the records Vercel shows (usually an `A` record for the root domain and a
   `CNAME` for `www`). Vercel issues the HTTPS certificate when they resolve.
3. In the CMS open **Settings → Live address** and enter the same address. Redeploy if you changed
   `PUBLIC_SITE_URL`.

### Which CMS admins may edit the site

The visual editor only answers a CMS admin whose address is on a list. By default that list is
`https://8000.syedamirali.me` and `https://cms.vimverselab.com`. Change it with the variable
`PUBLIC_CMS_ADMIN_ORIGINS` (comma-separated, replaces the defaults) or switch it off with `none`:

- GitHub Pages: repository **Settings → Secrets and variables → Actions → Variables**, name `CMS_ADMIN_ORIGINS`.
- Vercel: **Settings → Environment Variables**, name `PUBLIC_CMS_ADMIN_ORIGINS`.
- Locally: `.env`, see `.env.example`.

## Edit the content

| What | Where |
|---|---|
| Page texts, links, images | visual editor, stored in `content/data/` |
| Page titles and descriptions | `content/seo/` |
| Colours | `content/globals/theme.json` |
| Categories, areas, merchants, deals (relative or fixed dates), FAQs, listing packages, add-ons, VAT and discount rates, and the WhatsApp numbers | `public/assets/js/config.js` and `public/assets/js/data.js` (not editable in the CMS) |

All businesses, people and organisations shown are fictional samples. Before going live, replace the sample names,
phone and WhatsApp numbers, addresses, prices and photos.
The photos load from free stock libraries; each one is listed in [CREDITS.md](CREDITS.md).

## Licence

The theme is released under the [MIT licence](LICENSE). Third-party images, fonts, icons and libraries are not
covered by it and keep their own licences.

## Develop

Needs Node.js 22.12 or newer and [pnpm](https://pnpm.io) 10.

```bash
pnpm install
pnpm dev
pnpm cms:check && pnpm build
```

Rules for developers and coding agents are in [AGENTS.md](AGENTS.md), and how the site works with the CMS in [CMS.md](CMS.md).
