import {
  HEAT_PUMP_COST_DATA,
  isRangeUsable,
  type AddOnId,
  type CostRange,
  type HeatPumpCostData,
  type HeatPumpSystemType,
} from '../config/heatPumpCosts';

export type DuctworkChoice = 'reuse' | 'modify' | 'new';
export type YesNoUnsure = 'no' | 'yes' | 'unsure';

export interface HeatPumpInputs {
  systemType: HeatPumpSystemType | null;
  bandId: string | null;
  /** Ignored for ductless systems. */
  ductwork: DuctworkChoice | null;
  panelUpgrade: YesNoUnsure;
  backupHeat: YesNoUnsure;
  coldClimate: boolean;
  quote: number | null;
}

export interface EstimateLine {
  label: string;
  /** 'possible' lines (answered "unsure") add to the high end only. */
  kind: 'included' | 'possible';
  low: number | null;
  high: number | null;
  verified: boolean;
  sourceName: string | null;
}

export type QuotePosition = 'below' | 'within' | 'above';

export interface HeatPumpEstimate {
  /** 'incomplete': required inputs missing. 'pending': a needed range has no verified source yet. */
  status: 'incomplete' | 'pending' | 'ready';
  lines: EstimateLine[];
  pendingLabels: string[];
  low: number | null;
  high: number | null;
  quotePosition: QuotePosition | null;
  quoteNote: string | null;
  questions: string[];
}

const MAX_QUESTIONS = 4;

function toLine(
  label: string,
  range: CostRange,
  kind: EstimateLine['kind'],
  multiplier: number | null = 1,
): EstimateLine {
  const verified = isRangeUsable(range) && multiplier !== null;
  const m = multiplier ?? 1;
  return {
    label,
    kind,
    low: verified ? range.low! * m : null,
    high: verified ? range.high! * m : null,
    verified,
    sourceName: verified ? (range.source?.name ?? null) : null,
  };
}

export function buildScopeQuestions(inputs: HeatPumpInputs): string[] {
  const q: string[] = [
    'Is the quote itemized — equipment model numbers, AHRI certificate number, line set, permit, refrigerant recovery, and disposal?',
  ];

  if (inputs.systemType !== 'ductless') {
    q.push('Did you size this from a room-by-room ACCA Manual J load calculation, and can I see it?');
  }
  if (inputs.systemType === 'ductless') {
    q.push('Which rooms does each indoor head serve, and how will line sets and condensate lines be routed?');
  }
  if (inputs.systemType === 'geothermal') {
    q.push('What loop type (vertical, horizontal, or open) is quoted, who drills it, and are drilling permits included?');
  }
  if (inputs.panelUpgrade !== 'no') {
    q.push('Have you done a load calculation on my electrical panel, and is any service or panel upgrade priced in this quote?');
  }
  if (inputs.coldClimate) {
    q.push('What are this model’s rated heating capacity and efficiency at 5°F on its AHRI or NEEP listing?');
  }
  if (inputs.backupHeat !== 'no') {
    q.push('What size backup heat strip (kW) is included, and does the quote cover the new breaker and wiring?');
  }
  if (inputs.systemType !== 'ductless' && inputs.ductwork === 'reuse') {
    q.push('Will you measure total external static pressure on my existing ducts before reusing them?');
  }

  return q.slice(0, MAX_QUESTIONS);
}

export function estimateHeatPumpCost(
  inputs: HeatPumpInputs,
  data: HeatPumpCostData = HEAT_PUMP_COST_DATA,
): HeatPumpEstimate {
  const band =
    inputs.systemType !== null
      ? data.baseCosts[inputs.systemType].find((b) => b.id === inputs.bandId)
      : undefined;
  const needsDuctAnswer = inputs.systemType !== null && inputs.systemType !== 'ductless';

  if (!inputs.systemType || !band || (needsDuctAnswer && inputs.ductwork === null)) {
    return {
      status: 'incomplete',
      lines: [],
      pendingLabels: [],
      low: null,
      high: null,
      quotePosition: null,
      quoteNote: null,
      questions: [],
    };
  }

  const lines: EstimateLine[] = [toLine(`Installed system, ${band.label}`, band.range, 'included')];
  const addOn = (id: AddOnId, kind: EstimateLine['kind']): void => {
    const item = data.addOns[id];
    if (item.perTon) {
      const label = band.tons !== null ? `${item.label} (${band.tons} tons × per-ton rate)` : item.label;
      lines.push(toLine(label, item.range, kind, band.tons));
    } else {
      lines.push(toLine(item.label, item.range, kind));
    }
  };

  if (needsDuctAnswer && inputs.ductwork === 'modify') addOn('ductModify', 'included');
  if (needsDuctAnswer && inputs.ductwork === 'new') addOn('ductNew', 'included');
  if (inputs.panelUpgrade === 'yes') addOn('panelUpgrade', 'included');
  if (inputs.panelUpgrade === 'unsure') addOn('panelUpgrade', 'possible');
  if (inputs.backupHeat === 'yes') addOn('backupHeat', 'included');
  if (inputs.backupHeat === 'unsure') addOn('backupHeat', 'possible');
  if (inputs.coldClimate) addOn('coldClimatePremium', 'included');

  const questions = buildScopeQuestions(inputs);
  const pendingLabels = lines.filter((l) => !l.verified).map((l) => l.label);

  if (pendingLabels.length > 0) {
    return {
      status: 'pending',
      lines,
      pendingLabels,
      low: null,
      high: null,
      quotePosition: null,
      quoteNote: null,
      questions,
    };
  }

  let low = 0;
  let high = 0;
  for (const line of lines) {
    if (line.kind === 'included') low += line.low ?? 0;
    high += line.high ?? 0;
  }

  let quotePosition: QuotePosition | null = null;
  let quoteNote: string | null = null;
  if (inputs.quote !== null && inputs.quote > 0) {
    if (inputs.quote < low) {
      quotePosition = 'below';
      quoteNote =
        'Your quote is below the reference range. That can be a fair price — or a sign that scope items (permit, line set, electrical, duct work) are missing. Get the exclusions in writing.';
    } else if (inputs.quote > high) {
      quotePosition = 'above';
      quoteNote =
        'Your quote is above the reference range. Ask for an itemized breakdown and check whether equipment is oversized or upgraded beyond what a Manual J load calculation supports.';
    } else {
      quotePosition = 'within';
      quoteNote =
        'Your quote falls inside the reference range. Still confirm every scope item is listed so the price cannot grow after work starts.';
    }
  }

  return { status: 'ready', lines, pendingLabels: [], low, high, quotePosition, quoteNote, questions };
}
