/* ============================================================
   TEARLINE — owner configuration
   Brand, contact, WhatsApp numbers, limits, listing packages and
   storage keys. Every page reads window.CONFIG; edit values here only.
   ============================================================ */
window.CONFIG = {
  brandName: 'Tearline',
  tagline: 'Tear here. Save there.',
  refPrefix: 'DC',

  /* WhatsApp: international format, digits only (no +, spaces or dashes) */
  whatsappNumber: '8801712000015',      /* shoppers: voucher claims, code problems, alerts */
  salesWhatsapp: '8801712000015',       /* merchants: listing requests */
  whatsappHello: 'Assalamu alaikum, I have a question about a deal on Tearline.',

  phone: '01712-000015',
  phoneHref: '+8801712000015',
  email: 'hello@tearline-deals.example',
  salesEmail: 'merchants@tearline-deals.example',
  address: 'Level 3, Kolpona Arcade, Road 27, Dhanmondi, Dhaka 1209',
  hours: 'Sat–Thu · 10:00–20:00 (replies on WhatsApp)',

  social: { facebook: '#', instagram: '#', youtube: '#' },

  currency: '৳',
  numberLocale: 'en-IN',

  limits: {
    endingSoonDays: 3,      /* "Ending soon" badge and rail */
    newDays: 7,             /* "New" badge when added within this many days */
    claimWindowDays: 14,    /* visit date: today … today + 14 */
    maxClaimDeals: 6,       /* deals in one voucher claim */
    listingLeadDays: 2,     /* earliest listing start: today + 2 */
    maxWeeks: 8,
    headlineMax: 60,
    noteMax: 240,
    recentMax: 6,
    claimsKept: 10
  },

  /* Merchant placement packages (sample rates, taka per week, excluding VAT) */
  packages: [
    { id: 'listing', name: 'Listing', perWeek: 1500, blurb: 'Your deal in its category and in search.',
      includes: ['Category and search placement', 'Merchant page with all your deals', 'Code-problem reports sent to you'] },
    { id: 'featured', name: 'Featured', perWeek: 4500, blurb: 'Top of your category with a Featured stamp.',
      includes: ['Everything in Listing', 'Pinned first in its category tab', 'Shown in "Ending soon" in its last 3 days', 'One mid-week refresh of the offer text'] },
    { id: 'hero', name: 'Homepage hero', perWeek: 9000, blurb: 'One of the four stubs in the home hero.',
      includes: ['Everything in Featured', 'A stub in the home page hero fan', 'Named in the weekly WhatsApp deal alert'] }
  ],

  addons: [
    { id: 'alert', name: 'WhatsApp alert blast', perWeek: 1200, note: 'per week' },
    { id: 'social', name: 'Social post design', once: 2000, note: 'one-off' },
    { id: 'extra-cat', name: 'Extra category slot', perWeek: 800, note: 'per week' }
  ],

  multiWeekDiscount: { fromWeeks: 4, rate: 0.10 },
  vatRate: 0.15,

  storageKeys: {
    theme: 'dc.theme.v1',
    wallet: 'dc.wallet.v1',
    recent: 'dc.recent.v1',
    filters: 'dc.filters.v1',
    claims: 'dc.claims.v1',
    claimDraft: 'dc.claimdraft.v1',
    listing: 'dc.listing.v1',
    alerts: 'dc.alerts.v1'
  }
};
