import {
  DUCTED_BANDS,
  ENERGYSAGE_2026,
  ENERGYSAGE_DUCTLESS,
  ENERGYSAGE_SAMPLE_NOTE,
  NEW_DUCTWORK_PER_TON,
  type HeatPumpSystemType,
  type SizeBand,
} from '../config/heatPumpCosts';

export type DuctworkChoice = 'reuse' | 'new';
export type YesNoUnsure = 'no' | 'yes' | 'unsure';

export interface HeatPumpInputs {
  systemType: HeatPumpSystemType | null;
  /** Ducted only. */
  bandId: string | null;
  /** Ducted only. */
  ductwork: DuctworkChoice | null;
  panelUpgrade: YesNoUnsure;
  backupHeat: YesNoUnsure;
  coldClimate: boolean;
  quote: number | null;
}

export interface EstimateLine {
  label: string;
  low: number;
  high: number;
  sourceName: string;
}

export type QuotePosition = 'below' | 'within' | 'above';

interface EstimateBase {
  /** Scope items the user flagged that no figure here includes. */
  notIncluded: string[];
  quoteNote: string | null;
  questions: string[];
}

export type HeatPumpEstimate =
  | ({ status: 'incomplete' } & EstimateBase)
  | ({
      status: 'range';
      lines: EstimateLine[];
      low: number;
      high: number;
      quotePosition: QuotePosition | null;
    } & EstimateBase)
  | ({
      status: 'reference';
      average: number;
      sourceName: string;
      sourceUrl: string;
      sampleNote: string;
      quoteVsAveragePct: number | null;
    } & EstimateBase);

const MAX_QUESTIONS = 4;

export function buildScopeQuestions(inputs: HeatPumpInputs): string[] {
  const q: string[] = [
    'Is the quote itemized — equipment model numbers, AHRI certificate number, line set, permit, refrigerant recovery, and disposal?',
  ];

  if (inputs.systemType === 'ductless') {
    q.push('Which rooms does each indoor head serve, and how will line sets and condensate lines be routed?');
  } else {
    q.push('Did you size this from a room-by-room ACCA Manual J load calculation, and can I see it?');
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
  if (inputs.systemType === 'ducted' && inputs.ductwork === 'reuse') {
    q.push('Will you measure total external static pressure on my existing ducts before reusing them?');
  }

  return q.slice(0, MAX_QUESTIONS);
}

function notIncludedItems(inputs: HeatPumpInputs): string[] {
  const items: string[] = [];
  if (inputs.panelUpgrade !== 'no') items.push('Electrical panel or service upgrade');
  if (inputs.backupHeat !== 'no') items.push('Electric backup heat strips and their circuit');
  if (inputs.coldClimate) items.push('Price difference for a cold-climate model');
  return items;
}

export function estimateHeatPumpCost(inputs: HeatPumpInputs, bands: readonly SizeBand[] = DUCTED_BANDS): HeatPumpEstimate {
  const empty = { notIncluded: [], quoteNote: null, questions: [] };
  const quote = inputs.quote !== null && inputs.quote > 0 ? inputs.quote : null;

  if (inputs.systemType === 'ductless') {
    const average = ENERGYSAGE_DUCTLESS.avgBeforeIncentives;
    const pct = quote !== null ? Math.round(((quote - average) / average) * 100) : null;
    return {
      status: 'reference',
      average,
      sourceName: ENERGYSAGE_2026.name,
      sourceUrl: ENERGYSAGE_2026.url,
      sampleNote: ENERGYSAGE_SAMPLE_NOTE,
      quoteVsAveragePct: pct,
      notIncluded: notIncludedItems(inputs),
      quoteNote:
        pct === null
          ? null
          : `Your quote is ${pct === 0 ? 'right at' : `${Math.abs(pct)}% ${pct > 0 ? 'above' : 'below'}`} EnergySage’s ductless average. That average mixes single-zone and multi-zone jobs, so compare your number of indoor heads and what each quote includes rather than the total alone.`,
      questions: buildScopeQuestions(inputs),
    };
  }

  const band = inputs.systemType === 'ducted' ? bands.find((b) => b.id === inputs.bandId) : undefined;
  if (!band || inputs.ductwork === null) return { status: 'incomplete', ...empty };

  const lines: EstimateLine[] = [
    { label: `Installed system, ${band.label}`, low: band.range.low, high: band.range.high, sourceName: band.range.source.name },
  ];
  if (inputs.ductwork === 'new') {
    lines.push({
      label: `New ductwork (${band.tons} tons × $2,000–$3,000 per ton)`,
      low: NEW_DUCTWORK_PER_TON.low * band.tons,
      high: NEW_DUCTWORK_PER_TON.high * band.tons,
      sourceName: NEW_DUCTWORK_PER_TON.source.name,
    });
  }

  const low = lines.reduce((s, l) => s + l.low, 0);
  const high = lines.reduce((s, l) => s + l.high, 0);

  let quotePosition: QuotePosition | null = null;
  let quoteNote: string | null = null;
  if (quote !== null) {
    if (quote < low) {
      quotePosition = 'below';
      quoteNote =
        'Your quote is below the reference range. That can be a fair price — or a sign that scope items (permit, line set, electrical, duct work) are missing. Get the exclusions in writing.';
    } else if (quote > high) {
      quotePosition = 'above';
      quoteNote =
        'Your quote is above the reference range. Ask for an itemized breakdown and check whether equipment is oversized or upgraded beyond what a Manual J load calculation supports.';
    } else {
      quotePosition = 'within';
      quoteNote =
        'Your quote falls inside the reference range. Still confirm every scope item is listed so the price cannot grow after work starts.';
    }
  }

  return {
    status: 'range',
    lines,
    low,
    high,
    quotePosition,
    notIncluded: notIncludedItems(inputs),
    quoteNote,
    questions: buildScopeQuestions(inputs),
  };
}
