export type RefrigerantType = 'r22' | 'r410a' | 'r454b' | 'r32' | 'unsure';

export type EquipmentType = 'central-ac' | 'gas-furnace' | 'heat-pump' | 'dual-fuel';

/** What a technician reported about the gas furnace (gas-furnace and dual-fuel only). */
export type FurnaceSafetyFinding = 'none' | 'cracked-hx' | 'co-alarm' | 'gas-leak';

export interface CalculatorInputs {
  /** Defaults to 'central-ac' when omitted. */
  equipmentType?: EquipmentType;
  repairQuote: number | null;
  /** Optional: when null, Checks B and D stay pending. */
  replacementQuote: number | null;
  systemAge: number | null;
  /** Required unless equipmentType is 'gas-furnace'. */
  refrigerant: RefrigerantType | null;
  /** Used for 'gas-furnace' and 'dual-fuel'. Defaults to 'none'. */
  furnaceSafety?: FurnaceSafetyFinding;
  stayYears: number;
  futureAnnualRepairCost: number;
  annualEnergySavings: number;
  usingEstimatedFutureRepair?: boolean;
  usingEstimatedEnergySavings?: boolean;
}

export interface ScenarioEstimates {
  futureAnnualRepairCost: number;
  annualEnergySavings: number;
  repairBasis: string;
  energyBasis: string;
}

export type CheckOutcome = 'replace' | 'repair' | 'tie';

export interface CheckResult {
  id: 'A' | 'B' | 'C' | 'D';
  shortName: string;
  title: string;
  fired: boolean;
  /** True when the check cannot run yet (no replacement quote). */
  pending?: boolean;
  favors: CheckOutcome;
  arithmetic: string;
  explanation: string;
}

/**
 * 'partial': repair-side checks ran but no replacement quote was entered.
 * 'safety': a CO alarm or gas leak was reported — stop and call a licensed pro.
 */
export type VerdictCode = 'incomplete' | 'replace' | 'repair' | 'borderline' | 'partial' | 'safety';

export interface GuideSuggestion {
  href: string;
  label: string;
}

export interface CalculationResult {
  ready: boolean;
  verdict: VerdictCode;
  verdictHeadline: string;
  verdictDetail: string;
  /** False when no replacement quote was entered (totals are not comparable). */
  hasReplacementQuote: boolean;
  repairTotal: number;
  replacementTotal: number;
  differenceDollars: number;
  cheaperOption: 'repair' | 'replace' | 'even';
  flipPerYearDollars: number | null;
  flipExplanation: string;
  stayHorizonNote: string | null;
  horizonAgeNote: string | null;
  checkDEstimateNote: string | null;
  ageWarningNote: string | null;
  refrigerantNote: string | null;
  safetyNote: string | null;
  isShortStay: boolean;
  checks: readonly CheckResult[];
  firedChecksSummary: string;
  contractorQuestions: readonly string[];
  relatedGuides: readonly GuideSuggestion[];
}
