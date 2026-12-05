/**
 * Heat pump replacement cost reference data.
 *
 * EDITORIAL RULE: a range is shown on the page and used by the estimator only
 * when its status is 'verified' AND it carries a named source, URL, and check
 * date. Nothing here is invented or derived by conversion. While any entry is
 * pending, the guide renders with <meta name="robots" content="noindex"> and
 * is kept out of the sitemap.
 *
 * Source review, 2026-12-05 (pages opened and quoted):
 *   - HVAC.com "The Cost of a Heat Pump (2025 Guide)", May 31, 2025: 2/3/4-ton
 *     prices for a heat pump/air handler combo, min 14.3 SEER2, "depending on
 *     the brand"; no stated methodology; ductwork $2,000–$3,000 per ton extra.
 *     USED for ducted 2/3/4-ton rows and the per-ton new-duct add-on.
 *   - EnergySage cost guide, updated Mar 19, 2026: marketplace quote averages
 *     by system type and per ton (mostly Massachusetts); no size bands.
 *     USED only in the separate system-type reference table.
 *   - PickHVAC "Heat Pump Cost by Ton" (May 22, 2026): REJECTED — lead-gen
 *     page, Midwest-only assumptions, internally inconsistent per-ton figures.
 *   - Angi Phoenix: REJECTED — central AC (not heat pump), single metro, lead-gen.
 */

export type HeatPumpSystemType = 'ducted' | 'ductless' | 'geothermal';

export interface CostSource {
  readonly name: string;
  readonly url: string;
  /** ISO date the figure was last checked against the source. */
  readonly checked: string;
}

export interface CostRange {
  readonly low: number | null;
  readonly high: number | null;
  readonly status: 'verified' | 'pending';
  readonly source: CostSource | null;
  /** Scope caveats shown next to the figure. */
  readonly note?: string;
}

export interface SizeBand {
  readonly id: string;
  readonly label: string;
  /** Nominal capacity, used for per-ton add-ons. Null for zone-based bands. */
  readonly tons: number | null;
  readonly range: CostRange;
}

export type AddOnId =
  | 'ductModify'
  | 'ductNew'
  | 'panelUpgrade'
  | 'backupHeat'
  | 'coldClimatePremium';

export interface AddOn {
  readonly id: AddOnId;
  readonly label: string;
  /** When true, low/high are per ton and are multiplied by the band's tons. */
  readonly perTon?: boolean;
  readonly range: CostRange;
}

export interface HeatPumpCostData {
  readonly baseCosts: Readonly<Record<HeatPumpSystemType, readonly SizeBand[]>>;
  readonly addOns: Readonly<Record<AddOnId, AddOn>>;
}

const PENDING: CostRange = { low: null, high: null, status: 'pending', source: null };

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

const hvacCom = (low: number, high: number): CostRange => ({
  low,
  high,
  status: 'verified',
  source: HVAC_COM_2025,
  note: HVAC_COM_NOTE,
});

export const SYSTEM_TYPE_LABELS: Readonly<Record<HeatPumpSystemType, string>> = {
  ducted: 'Ducted air-source (central)',
  ductless: 'Ductless mini-split',
  geothermal: 'Geothermal (ground-source, incl. loop)',
};

export const HEAT_PUMP_COST_DATA: HeatPumpCostData = {
  baseCosts: {
    ducted: [
      { id: 't2', label: '2 tons', tons: 2, range: hvacCom(8000, 12000) },
      { id: 't3', label: '3 tons', tons: 3, range: hvacCom(10000, 14000) },
      { id: 't4', label: '4 tons', tons: 4, range: hvacCom(11000, 15000) },
      { id: 't5', label: '5 tons', tons: 5, range: PENDING },
    ],
    ductless: [
      { id: 'z1', label: '1 zone (single head)', tons: null, range: PENDING },
      { id: 'z2', label: '2 zones', tons: null, range: PENDING },
      { id: 'z3', label: '3 zones', tons: null, range: PENDING },
      { id: 'z4', label: '4+ zones', tons: null, range: PENDING },
    ],
    geothermal: [
      { id: 't2', label: '2 tons', tons: 2, range: PENDING },
      { id: 't3', label: '3 tons', tons: 3, range: PENDING },
      { id: 't4', label: '4 tons', tons: 4, range: PENDING },
      { id: 't5', label: '5 tons', tons: 5, range: PENDING },
    ],
  },
  addOns: {
    ductModify: { id: 'ductModify', label: 'Duct modifications (transitions, returns, sealing)', range: PENDING },
    ductNew: {
      id: 'ductNew',
      label: 'New ductwork',
      perTon: true,
      range: {
        low: 2000,
        high: 3000,
        status: 'verified',
        source: HVAC_COM_2025,
        note: 'Per ton of capacity, replacing and installing new ductwork.',
      },
    },
    panelUpgrade: { id: 'panelUpgrade', label: 'Electrical panel / service upgrade', range: PENDING },
    backupHeat: { id: 'backupHeat', label: 'Electric backup heat strips + circuit', range: PENDING },
    coldClimatePremium: { id: 'coldClimatePremium', label: 'Cold-climate model premium', range: PENDING },
  },
};

/** Point averages by system type — a cross-check only, never fed to the estimator. */
export interface SystemTypeReference {
  readonly label: string;
  readonly avgBeforeIncentives: number;
  readonly avgPerTonBeforeIncentives: number;
}

export const ENERGYSAGE_SYSTEM_TYPE_REFERENCE: readonly SystemTypeReference[] = [
  { label: 'Ducted heat pump', avgBeforeIncentives: 14529, avgPerTonBeforeIncentives: 3790 },
  { label: 'Ductless heat pump', avgBeforeIncentives: 25957, avgPerTonBeforeIncentives: 9163 },
];

export function isRangeUsable(range: CostRange): boolean {
  return (
    range.status === 'verified' &&
    range.source !== null &&
    range.low !== null &&
    range.high !== null &&
    range.low <= range.high
  );
}

export function allCostDataVerified(data: HeatPumpCostData = HEAT_PUMP_COST_DATA): boolean {
  const bands = Object.values(data.baseCosts).flat();
  const addOns = Object.values(data.addOns);
  return [...bands.map((b) => b.range), ...addOns.map((a) => a.range)].every(isRangeUsable);
}
