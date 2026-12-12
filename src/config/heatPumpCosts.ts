/**
 * Heat pump replacement cost reference data — verified sources only.
 *
 * EDITORIAL RULE: every figure here names its published source, URL, and the
 * date it was checked. Nothing is invented or converted (no splitting merged
 * bands, no per-zone guesses). Options with no verified source are left out of
 * the estimator entirely rather than shown as placeholders.
 *
 * Source review, 2026-12-05 (pages opened and quoted):
 *   - HVAC.com "The Cost of a Heat Pump (2025 Guide)", May 31, 2025: 2/3/4-ton
 *     prices for a heat pump/air handler combo, min 14.3 SEER2, "depending on
 *     the brand"; no stated methodology; new ductwork $2,000–$3,000 per ton.
 *     USED for the ducted 2/3/4-ton ranges and the per-ton new-duct add-on.
 *   - EnergySage cost guide, updated Mar 19, 2026: marketplace quote averages
 *     by system type and per ton ("Most of our quotes come from Massachusetts");
 *     no size or zone bands. USED as the ductless reference point and as a
 *     cross-check table.
 *   - PickHVAC "Heat Pump Cost by Ton" (May 22, 2026): REJECTED — lead-gen
 *     page, Midwest-only assumptions, internally inconsistent per-ton figures.
 *   - Angi Phoenix: REJECTED — central AC (not heat pump), single metro, lead-gen.
 */

export type HeatPumpSystemType = 'ducted' | 'ductless';

export interface CostSource {
  readonly name: string;
  readonly url: string;
  /** ISO date the figure was last checked against the source. */
  readonly checked: string;
}

export interface CostRange {
  readonly low: number;
  readonly high: number;
  readonly source: CostSource;
  /** Scope caveats shown next to the figure. */
  readonly note: string;
}

export interface SizeBand {
  readonly id: string;
  readonly label: string;
  readonly tons: number;
  readonly range: CostRange;
}

export const HVAC_COM_2025: CostSource = {
  name: 'HVAC.com, The Cost of a Heat Pump (2025 Guide), May 31, 2025',
  url: 'https://www.hvac.com/expert-advice/cost-of-a-heat-pump/',
  checked: '2026-12-05',
};

export const ENERGYSAGE_2026: CostSource = {
  name: 'EnergySage, How much does a heat pump cost in 2026? (updated Mar 19, 2026)',
  url: 'https://www.energysage.com/clean-heating-cooling/air-source-heat-pumps/costs-and-benefits-air-source-heat-pumps/',
  checked: '2026-12-05',
};

const HVAC_COM_NOTE =
  'National average for a heat pump + air handler, min. 14.3 SEER2, varies by brand; excludes ductwork; source states no methodology.';

const hvacCom = (low: number, high: number): CostRange => ({ low, high, source: HVAC_COM_2025, note: HVAC_COM_NOTE });

export const SYSTEM_TYPE_LABELS: Readonly<Record<HeatPumpSystemType, string>> = {
  ducted: 'Ducted air-source (central)',
  ductless: 'Ductless mini-split',
};

/** Ducted base system by capacity (HVAC.com publishes 2, 3 and 4 tons only). */
export const DUCTED_BANDS: readonly SizeBand[] = [
  { id: 't2', label: '2 tons', tons: 2, range: hvacCom(8000, 12000) },
  { id: 't3', label: '3 tons', tons: 3, range: hvacCom(10000, 14000) },
  { id: 't4', label: '4 tons', tons: 4, range: hvacCom(11000, 15000) },
];

/** New ductwork, per ton of capacity. */
export const NEW_DUCTWORK_PER_TON: CostRange = {
  low: 2000,
  high: 3000,
  source: HVAC_COM_2025,
  note: 'Per ton of capacity, replacing and installing new ductwork.',
};

/** Point averages by system type — EnergySage marketplace quotes, before incentives. */
export interface SystemTypeReference {
  readonly label: string;
  readonly avgBeforeIncentives: number;
  readonly avgPerTonBeforeIncentives: number;
}

export const ENERGYSAGE_DUCTED: SystemTypeReference = {
  label: 'Ducted heat pump',
  avgBeforeIncentives: 14529,
  avgPerTonBeforeIncentives: 3790,
};

export const ENERGYSAGE_DUCTLESS: SystemTypeReference = {
  label: 'Ductless heat pump',
  avgBeforeIncentives: 25957,
  avgPerTonBeforeIncentives: 9163,
};

export const ENERGYSAGE_SYSTEM_TYPE_REFERENCE: readonly SystemTypeReference[] = [ENERGYSAGE_DUCTED, ENERGYSAGE_DUCTLESS];

export const ENERGYSAGE_SAMPLE_NOTE =
  'Average of real quotes on the EnergySage marketplace before incentives; most quotes come from Massachusetts, and figures are not broken out by size or number of zones.';
