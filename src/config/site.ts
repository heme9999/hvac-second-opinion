export const SITE = {
  name: 'HVAC Second Opinion',
  shortName: 'HVAC Second Opinion',
  url: 'https://hvac-second-opinion.pages.dev',
  ogImage: '/images/og-hvac-second-opinion.png',
  email: 'mayday0064@gmail.com',
  author: 'Peter',
  lastUpdated: '2026-12-07',
  googleSiteVerification: 'wMz2VDeMwD8R6yiCgJIqFD_wM2wSzrSEauzvCtzKHyw',
  disclaimer:
    'Estimates only, not a professional diagnosis. Gas, electrical and carbon-monoxide safety decisions need a licensed pro. Prices vary by region and install complexity.',
} as const;

export const OFFICIAL_SOURCES = {
  doeSeer2:
    'https://www.ecfr.gov/current/title-10/chapter-II/subchapter-D/part-430/subpart-C/section-430.32',
  epaR22: 'https://www.epa.gov/ods-phaseout/phaseout-class-ii-ozone-depleting-substances',
  epaR22Homeowners: 'https://www.epa.gov/ods-phaseout/homeowners-and-consumers-frequently-asked-questions',
  epaAim:'https://www.epa.gov/climate-hfcs-reduction',
  energyStar:
    'https://www.energystar.gov/products/heating_cooling/heat_pumps_air_source/key_product_criteria',
  dsire: 'https://www.dsireusa.org/',
  irs25c: 'https://www.irs.gov/credits-deductions/energy-efficient-home-improvement-credit',
  accaManualJ: 'https://www.acca.org/standards/technical-manuals/manual-j',
} as const;

export interface GuideLink {
  readonly href: string;
  readonly slug: string;
  readonly title: string;
  readonly shortTitle: string;
  readonly summary: string;
  readonly badge: string;
}

export const GUIDES: readonly GuideLink[] = [
  {
    href: '/guides/how-to-read-hvac-quote/',
    slug: 'how-to-read-hvac-quote',
    title: 'How to Read an HVAC Quote: Line Items, Missing Scope, and Red Flags',
    shortTitle: 'How to Read an HVAC Quote',
    summary:
      'Audit permits, EPA 608 refrigerant recovery, line-set sizing, thermostat wiring, and plenum transitions before you sign.',
    badge: 'GUIDE 01',
  },
  {
    href: '/guides/5000-rule/',
    slug: '5000-rule',
    title: 'The $5,000 Rule and 50% Rule Explained: Where Rules of Thumb Break',
    shortTitle: 'The $5,000 Rule & 50% Rule',
    summary:
      'Why age × repair and the 50% replacement ratio work only as quick screening checks—and when holding-cost math overrides both.',
    badge: 'GUIDE 02',
  },
  {
    href: '/guides/r22-refrigerant/',
    slug: 'r22-refrigerant',
    title: 'R-22 Refrigerant Phase-Out: What It Means for Older AC Systems',
    shortTitle: 'R-22 Phase-Out & Refrigerants',
    summary:
      'EPA banned R-22 production and import on Jan 1, 2020. Learn how reclaimed supply, AIM Act R-410A phasedowns, and R-454B / R-32 change repair math.',
    badge: 'GUIDE 03',
  },
  {
    href: '/guides/seer2-explained/',
    slug: 'seer2-explained',
    title: 'SEER2 Explained: DOE Minimums, Real Bill Savings, and 2026 Rebates',
    shortTitle: 'SEER2 Efficiency & Savings',
    summary:
      'Official DOE 10 CFR 430.32 regional minimums, ENERGY STAR heat pump thresholds, SEER vs. SEER2 math, and why expired 25C credits push focus to DSIRE.',
    badge: 'GUIDE 04',
  },
  {
    href: '/guides/how-to-vet-hvac-contractor/',
    slug: 'how-to-vet-hvac-contractor',
    title: 'How to Vet an HVAC Contractor: Licenses, Manual J, and Written Bids',
    shortTitle: 'How to Vet a Contractor',
    summary:
      'Verify state licensing, demand an ACCA Manual J load calculation instead of square-foot guesswork, and compare parts vs. labor warranties.',
    badge: 'GUIDE 05',
  },
  {
    href: '/guides/signs-your-hvac-is-dying/',
    slug: 'signs-your-hvac-is-dying',
    title: 'Signs Your HVAC System Is Dying vs. Worth One More Repair',
    shortTitle: 'Signs Your HVAC Is Dying',
    summary:
      'Separate immediate safety shutdowns and failed compressors from inexpensive wear items like capacitors, contactors, and condensate switches.',
    badge: 'GUIDE 06',
  },
] as const;

export interface CostPageLink {
  readonly href: string;
  readonly badge: string;
  readonly shortTitle: string;
  /** Only for figures with a verified, named source. */
  readonly rangeLabel?: string;
  readonly summary: string;
}

export const COST_PAGES: readonly CostPageLink[] = [
  {
    href: '/ac-replacement-cost/',
    badge: 'COST GUIDE 01 · CENTRAL AC',
    shortTitle: 'AC Replacement Cost (2026)',
    summary:
      'Sourced central AC replacement figures for 1.5 to 5 tons, AC-only vs. AC + furnace scope, DOE SEER2 minimums, and missing-scope traps.',
  },
  {
    href: '/heat-pump-replacement-cost/',
    badge: 'COST GUIDE 02 · HEAT PUMPS',
    shortTitle: 'Heat Pump Replacement Cost (2026)',
    rangeLabel: '$8,000 – $15,000 ducted, 2–4 ton (HVAC.com)',
    summary:
      'Ducted air-source tonnage pricing, EnergySage system averages, ductwork and panel add-ons, and 2026 DSIRE rebate rules.',
  },
  {
    href: '/hvac-repair-cost/',
    badge: 'COST GUIDE 03 · REPAIRS',
    shortTitle: 'HVAC Repair Cost Guide (2026)',
    summary:
      'Service call fees, hourly labor rates, and typical prices for capacitors, blower motors, coils, compressors, and leak repairs.',
  },
] as const;

export const NAV_LINKS = [
  { href: '/', label: 'Calculator' },
  { href: '/ac-replacement-cost/', label: 'AC Cost' },
  { href: '/heat-pump-replacement-cost/', label: 'Heat Pump Cost' },
  { href: '/hvac-repair-cost/', label: 'Repair Cost' },
  { href: '/guides/', label: 'Field Guides' },
  { href: '/about/', label: 'About' },
] as const;
