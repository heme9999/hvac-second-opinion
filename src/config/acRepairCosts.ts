/**
 * Central AC replacement and HVAC repair cost reference data — verified sources only.
 *
 * EDITORIAL RULE: every figure names its published source, the date the source
 * shows (published or updated), and the date we checked it. Nothing is invented,
 * interpolated, or averaged across sources. Sizes or items a source does not
 * cover are left out rather than estimated.
 *
 * Source review, 2026-12-12 (pages opened and quoted):
 *   - HVAC.com "The Cost of a New Central Air Conditioner (2025 Guide)",
 *     published March 1, 2025: "$5,750 for a 3-ton unit in a 2,000-square-foot
 *     home" (equipment + labor); "between $3,300 and $7,800". No tonnage table,
 *     no methodology. USED as a 2025 national reference.
 *   - This Old House AC cost-by-tonnage pages (Alexis Carthan, updated 2026):
 *     AC-only rows from a cost model (wholesale prices from AC Direct,
 *     HVACDirect.com, Buy Comfort Direct + estimated retail markup + labor).
 *     USED for 1.5 / 2 / 3 / 5 ton. NOT USED: 2.5-ton page repeats the 2-ton
 *     AC-only row; 3.5-ton page repeats the 3-ton row; the 4-ton URL serves the
 *     3-ton article. TOH SEER2 tables cover AC + gas furnace combos only and
 *     have swapped low/high columns on the 5-ton page — NOT USED.
 *   - This Old House "Air Conditioner Repair Cost (2026 Pricing)", updated
 *     03/16/2026: parts-and-labor replacement table; data "based on contractor
 *     estimates from Angi and project and material pricing from The Home Depot".
 *     USED for diagnostic fee, capacitor, leak repair, evaporator coil, compressor.
 *   - Fixr "How Much Does AC Repair Cost? [2026 Data]", updated January 29, 2026:
 *     hourly labor, emergency labor, blower motor, refrigerant recharge. Fixr
 *     does not state whether its replacement-part table includes labor; shown
 *     with that caveat. USED.
 *   - HomeGuide, Angi HVAC repair: HTTP 403 to automated checks — NOT USED.
 */

export interface PriceSource {
  readonly publisher: string;
  readonly title: string;
  readonly url: string;
  /** Date shown on the source page, as printed there. */
  readonly sourceDate: string;
  /** ISO date we last opened the page and matched the figures. */
  readonly checked: string;
}

export const HVAC_COM_AC_2025: PriceSource = {
  publisher: 'HVAC.com',
  title: 'The Cost of a New Central Air Conditioner (2025 Guide)',
  url: 'https://www.hvac.com/expert-advice/cost-of-a-new-central-air-conditioner/',
  sourceDate: 'published March 1, 2025',
  checked: '2026-12-12',
};

export const HVAC_COM_AC_FIGURES = {
  rangeLow: 3_300,
  rangeHigh: 7_800,
  average3Ton: 5_750,
  note: '3-ton unit in a 2,000 sq. ft. home, including equipment and labor.',
} as const;

const TOH_AC_METHOD =
  'This Old House cost model: wholesale prices from three online retailers plus an estimated retail markup plus estimated labor — not contractor invoices.';

export interface TohTonnageRow {
  readonly tons: string;
  readonly btu: string;
  readonly referenceHome: string;
  readonly average: number;
  readonly low: number;
  readonly high: number;
  readonly source: PriceSource;
}

const toh = (slug: string, title: string, sourceDate: string): PriceSource => ({
  publisher: 'This Old House',
  title,
  url: `https://www.thisoldhouse.com/heating-cooling/${slug}`,
  sourceDate,
  checked: '2026-12-12',
});

export const TOH_AC_ONLY_BY_TON: readonly TohTonnageRow[] = [
  {
    tons: '1.5 Ton',
    btu: '18,000 Btu/h',
    referenceHome: '1,000 sq. ft.',
    average: 7_571,
    low: 5_008,
    high: 13_070,
    source: toh('1-5-ton-air-conditioner-cost', 'How Much Does a 1.5-Ton Air Conditioner Cost?', 'updated 06/08/2026'),
  },
  {
    tons: '2 Ton',
    btu: '24,000 Btu/h',
    referenceHome: '1,200 sq. ft.',
    average: 7_674,
    low: 5_094,
    high: 13_268,
    source: toh('2-ton-air-conditioner-cost', 'Cost of a 2-Ton Air Conditioner', 'updated 06/05/2026'),
  },
  {
    tons: '3 Ton',
    btu: '36,000 Btu/h',
    referenceHome: '1,700 sq. ft.',
    average: 7_777,
    low: 5_181,
    high: 13_465,
    source: toh('3-ton-air-conditioner-cost', 'How Much Does a 3-Ton Air Conditioner Cost?', 'updated 09/01/2026'),
  },
  {
    tons: '5 Ton',
    btu: '60,000 Btu/h',
    referenceHome: '2,900 sq. ft.',
    average: 11_975,
    low: 6_047,
    high: 26_141,
    source: toh('5-ton-air-conditioner-cost', 'Cost of a 5-Ton Air Conditioner', 'updated 05/25/2026'),
  },
] as const;

export const TOH_AC_METHOD_NOTE = TOH_AC_METHOD;

/** Same This Old House 3-ton page, "AC and gas furnace" row (1,700 sq. ft. home). */
export const TOH_3TON_AC_GAS_FURNACE = { average: 8_500, low: 5_634, high: 14_686 } as const;

/** This Old House 3-ton page: "according to our 2026 HVAC survey" (sample size not disclosed). */
export const TOH_2026_SURVEY_AC_AVERAGE = 8_460;

export const TOH_AC_REPAIR_2026: PriceSource = {
  publisher: 'This Old House',
  title: 'Air Conditioner Repair Cost (2026 Pricing)',
  url: 'https://www.thisoldhouse.com/heating-cooling/ac-repair-cost',
  sourceDate: 'updated 03/16/2026',
  checked: '2026-12-12',
};

export const FIXR_AC_REPAIR_2026: PriceSource = {
  publisher: 'Fixr',
  title: 'How Much Does AC Repair Cost? [2026 Data]',
  url: 'https://www.fixr.com/costs/air-conditioner-repair',
  sourceDate: 'updated January 29, 2026',
  checked: '2026-12-12',
};

export interface RepairRow {
  readonly item: string;
  readonly range: string;
  readonly source: PriceSource;
  /** Exactly what the source's figure covers. */
  readonly scope: string;
  readonly signal: string;
}

export const REPAIR_ROWS: readonly RepairRow[] = [
  {
    item: 'Diagnostic / service call fee',
    range: '$75 – $150',
    source: TOH_AC_REPAIR_2026,
    scope: 'Flat diagnostic fee charged by many companies',
    signal: 'Ask in writing whether the fee is credited toward an approved repair.',
  },
  {
    item: 'Hourly labor (regular)',
    range: '$75 – $175 / hr',
    source: FIXR_AC_REPAIR_2026,
    scope: 'Fixr: "could climb up to $250" with multiple people on site',
    signal: 'Ask whether the quote is flat-rate or hourly before work starts.',
  },
  {
    item: 'Hourly labor (emergency)',
    range: '$150 – $300 / hr',
    source: FIXR_AC_REPAIR_2026,
    scope: 'Fixr describes this as 2 to 3 times the normal rate',
    signal: 'If it can safely wait, a weekday visit avoids the premium.',
  },
  {
    item: 'Capacitor replacement',
    range: '$150 – $400',
    source: TOH_AC_REPAIR_2026,
    scope: 'Parts and labor',
    signal: 'Routine wear part; ask for the measured µF reading vs. the rating.',
  },
  {
    item: 'Blower motor replacement',
    range: '$300 – $2,000',
    source: FIXR_AC_REPAIR_2026,
    scope: 'Fixr replacement-part table; page does not say whether labor is included',
    signal: 'Ask whether the quoted motor is a standard or variable-speed (ECM) unit.',
  },
  {
    item: 'Refrigerant recharge',
    range: '$100 – $600',
    source: FIXR_AC_REPAIR_2026,
    scope: 'Fixr repair-type table; refrigerant type not specified',
    signal: 'A recharge without a located leak is a temporary fix.',
  },
  {
    item: 'Refrigerant leak repair',
    range: '$200 – $1,500+',
    source: TOH_AC_REPAIR_2026,
    scope: 'Repair cost; leak detection not priced separately',
    signal: 'Ask where the leak was found and how it was confirmed.',
  },
  {
    item: 'Evaporator coil replacement',
    range: '$700 – $2,500+',
    source: TOH_AC_REPAIR_2026,
    scope: 'Parts and labor',
    signal: 'Large repair: run your quote through the calculator if the system is older.',
  },
  {
    item: 'Compressor replacement',
    range: '$1,000 – $3,000+',
    source: TOH_AC_REPAIR_2026,
    scope: 'Parts and labor',
    signal: 'Get a matching replacement bid before approving on an older system.',
  },
] as const;

/** This Old House AC repair page: overall range and where most homeowners land. */
export const TOH_REPAIR_OVERALL = { low: 100, high: 1_000, typicalLow: 150, typicalHigh: 650 } as const;

export const usd = (n: number): string => `$${n.toLocaleString('en-US')}`;
