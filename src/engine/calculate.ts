import type {
  CalculationResult,
  CalculatorInputs,
  CheckOutcome,
  CheckResult,
  EquipmentType,
  FurnaceSafetyFinding,
  GuideSuggestion,
  RefrigerantType,
  ScenarioEstimates,
  VerdictCode,
} from './types';

/**
 * Computes age-based annual repair and SEER2 kWh utility-savings scenario estimates.
 * Marked explicitly as editable planning scenarios (never factual guarantees).
 */
export function getScenarioEstimates(age: number): ScenarioEstimates {
  const cleanAge = Math.max(0, Math.round(age));

  let futureAnnualRepairCost = 550;
  let repairBasis = 'Age 14+ scenario: $550/yr (illustrative elevated risk of major repairs)';
  if (cleanAge <= 5) {
    futureAnnualRepairCost = 0;
    repairBasis = 'Age 0–5 scenario: $0/yr (typical factory parts warranty period)';
  } else if (cleanAge <= 9) {
    futureAnnualRepairCost = 150;
    repairBasis = 'Age 6–9 scenario: $150/yr (illustrative routine wear parts)';
  } else if (cleanAge <= 13) {
    futureAnnualRepairCost = 350;
    repairBasis = 'Age 10–13 scenario: $350/yr (illustrative blower, board, or sensor repairs)';
  }

  let annualEnergySavings = 0;
  let energyBasis = 'Age 0–9 SEER2 kWh scenario: $0/yr (already near modern DOE SEER2 minimums)';
  if (cleanAge >= 15) {
    annualEnergySavings = 170;
    energyBasis = 'Age 15+ SEER2 kWh scenario: $170/yr (3-ton, 1,000 hrs, $0.16/kWh: ~10 to 14.3 SEER2)';
  } else if (cleanAge >= 10) {
    annualEnergySavings = 80;
    energyBasis = 'Age 10–14 SEER2 kWh scenario: $80/yr (3-ton, 1,000 hrs, $0.16/kWh: ~12 to 14.3 SEER2)';
  }

  return {
    futureAnnualRepairCost,
    annualEnergySavings,
    repairBasis,
    energyBasis,
  };
}

export function formatDollars(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString('en-US');
  return rounded < 0 ? `-$${absFormatted}` : `$${absFormatted}`;
}

const REFRIGERANT_LABELS: Record<RefrigerantType, string> = {
  r22: 'R-22',
  r410a: 'R-410A',
  r454b: 'R-454B',
  r32: 'R-32',
  unsure: 'Not sure',
};

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  'central-ac': 'Central AC',
  'gas-furnace': 'Gas Furnace',
  'heat-pump': 'Heat Pump',
  'dual-fuel': 'Dual Fuel / AC + Furnace',
};

const GUIDE_LINKS = {
  r22: { href: '/guides/r22-refrigerant/', label: 'R-22 Phase-Out & Refrigerant Transitions' },
  dying: { href: '/guides/signs-your-hvac-is-dying/', label: 'Signs Your HVAC Is Dying vs. Worth One More Repair' },
  rules: { href: '/guides/5000-rule/', label: 'The $5,000 Rule & 50% Rule Explained' },
  quote: { href: '/guides/how-to-read-hvac-quote/', label: 'How to Read an HVAC Quote' },
  vet: { href: '/guides/how-to-vet-hvac-contractor/', label: 'How to Vet an HVAC Contractor' },
  seer2: { href: '/guides/seer2-explained/', label: 'SEER2 Explained: Real Bill Savings' },
  heatPump: { href: '/heat-pump-replacement-cost/', label: 'Heat Pump Replacement Cost' },
} as const satisfies Record<string, GuideSuggestion>;

export function usesRefrigerant(equipment: EquipmentType): boolean {
  return equipment !== 'gas-furnace';
}

export function hasGasFurnace(equipment: EquipmentType): boolean {
  return equipment === 'gas-furnace' || equipment === 'dual-fuel';
}

function refrigerantNoteFor(refrigerant: RefrigerantType | null, equipment: EquipmentType): string | null {
  if (!usesRefrigerant(equipment)) return null;
  if (refrigerant === 'r410a') {
    return 'R-410A is being phased down under the EPA AIM Act, and new equipment is moving to R-454B and R-32. R-410A itself is not banned for servicing, but before paying for a major sealed-system repair (compressor or coil), ask about refrigerant and replacement-part availability for this unit.';
  }
  if (refrigerant === 'r454b' || refrigerant === 'r32') {
    return `${REFRIGERANT_LABELS[refrigerant]} is one of the newer low-GWP A2L refrigerants used in current equipment, so this system is likely fairly new. Before paying a large repair bill, check whether the manufacturer parts warranty (and any installer labor warranty) still covers this repair.`;
  }
  return null;
}

function buildQuestions(
  inputs: CalculatorInputs,
  equipment: EquipmentType,
  verdict: VerdictCode,
  repairQuote: number,
  replacementQuote: number | null,
  cleanYears: number,
  cleanAge: number,
): string[] {
  const questions: string[] = [
    'Is this quote itemized, and what is included — permits, disposal, thermostat, line set?',
  ];

  const safety = hasGasFurnace(equipment) ? (inputs.furnaceSafety ?? 'none') : 'none';
  const isR22 = usesRefrigerant(equipment) && inputs.refrigerant === 'r22';
  const nearHalf = replacementQuote !== null && replacementQuote > 0 && repairQuote / replacementQuote >= 0.35;
  const isShortStay = cleanYears <= 2;
  const isReplacingOrBorderline = verdict === 'replace' || verdict === 'borderline';

  if (safety === 'cracked-hx') {
    questions.push(
      'Can you show me the crack — with a borescope photo or video — and the combustion analysis readings you took?',
    );
  }

  if (replacementQuote === null) {
    questions.push('Can you give me a written, itemized replacement quote so I can compare it against this repair?');
  }

  if (isShortStay) {
    questions.push(
      cleanYears === 1
        ? 'Is there a cheaper repair that gets me through 1 year safely?'
        : 'Is there a cheaper repair that gets me through 2 years safely?',
    );
  }

  if (cleanAge === 0) {
    questions.push(
      'Since this system is under 1 year old (age 0), is this repair covered by the manufacturer parts warranty and installer labor warranty?',
    );
  }

  if (isR22) {
    questions.push('Does the replacement quote include a new line set and R-410A/R-32 refrigerant?');
  }

  if (nearHalf) {
    questions.push(
      'What warranty comes with this repair, and for how long — if it breaks again in 6 months, what do I pay?',
    );
  }

  if (isReplacingOrBorderline) {
    questions.push('Did you do a Manual J load calculation for sizing, or is the quoted size a rule of thumb?');
  }

  const fallbacks = [
    'What warranty comes with this repair, and for how long — if it breaks again in 6 months, what do I pay?',
    'Did you do a Manual J load calculation for sizing, or is the quoted size a rule of thumb?',
  ];

  for (const fallback of fallbacks) {
    if (questions.length >= 3) break;
    if (!questions.includes(fallback)) questions.push(fallback);
  }

  return questions.slice(0, 3);
}

function pickGuides(
  equipment: EquipmentType,
  refrigerant: RefrigerantType | null,
  safety: FurnaceSafetyFinding,
  checks: { a: CheckResult; b: CheckResult; c: CheckResult },
  verdict: VerdictCode,
  hasReplacement: boolean,
): GuideSuggestion[] {
  const ordered: GuideSuggestion[] = [];
  if (safety !== 'none') ordered.push(GUIDE_LINKS.dying);
  if (checks.c.fired && refrigerant === 'r22') ordered.push(GUIDE_LINKS.r22);
  if (usesRefrigerant(equipment) && (refrigerant === 'r410a' || refrigerant === 'r454b' || refrigerant === 'r32')) {
    ordered.push(GUIDE_LINKS.r22);
  }
  if (equipment === 'heat-pump' && (verdict === 'replace' || verdict === 'borderline')) ordered.push(GUIDE_LINKS.heatPump);
  if (!hasReplacement) ordered.push(GUIDE_LINKS.quote);
  if (checks.a.fired || checks.b.fired) ordered.push(GUIDE_LINKS.rules);
  if (verdict === 'replace') ordered.push(GUIDE_LINKS.vet);
  if (verdict === 'repair') ordered.push(GUIDE_LINKS.dying);
  ordered.push(GUIDE_LINKS.rules, GUIDE_LINKS.seer2);

  const seen = new Set<string>();
  return ordered.filter((g) => (seen.has(g.href) ? false : (seen.add(g.href), true))).slice(0, 2);
}

const SAFETY_LABELS: Record<Exclude<FurnaceSafetyFinding, 'none'>, string> = {
  'cracked-hx': 'cracked heat exchanger',
  'co-alarm': 'carbon monoxide (CO) alarm',
  'gas-leak': 'gas smell or suspected gas leak',
};

const INCOMPLETE_QUESTIONS = [
  'Is this quote itemized, and what is included — permits, disposal, thermostat, line set?',
  'What warranty comes with this repair, and for how long — if it breaks again in 6 months, what do I pay?',
  'Did you do a Manual J load calculation for sizing, or is the quoted size a rule of thumb?',
];

export function calculateSecondOpinion(inputs: CalculatorInputs): CalculationResult {
  const equipment: EquipmentType = inputs.equipmentType ?? 'central-ac';
  const { repairQuote, systemAge, stayYears, futureAnnualRepairCost, annualEnergySavings } = inputs;
  const refrigerant = usesRefrigerant(equipment) ? inputs.refrigerant : null;
  const safety: FurnaceSafetyFinding = hasGasFurnace(equipment) ? (inputs.furnaceSafety ?? 'none') : 'none';
  const replacementQuote =
    inputs.replacementQuote !== null && Number.isFinite(inputs.replacementQuote) && inputs.replacementQuote > 0
      ? inputs.replacementQuote
      : null;
  const hasReplacement = replacementQuote !== null;

  const isValidRequired =
    repairQuote !== null &&
    Number.isFinite(repairQuote) &&
    repairQuote >= 0 &&
    systemAge !== null &&
    Number.isFinite(systemAge) &&
    systemAge >= 0 &&
    (!usesRefrigerant(equipment) || refrigerant !== null) &&
    Number.isFinite(stayYears) &&
    stayYears >= 1 &&
    stayYears <= 20;

  if (!isValidRequired) {
    return {
      ready: false,
      verdict: 'incomplete',
      verdictHeadline: usesRefrigerant(equipment)
        ? 'Enter your repair quote, system age, and refrigerant to run the checks'
        : 'Enter your repair quote and furnace age to run the checks',
      verdictDetail:
        'Nothing is sent to a server. A replacement quote is optional: add it to unlock the 50% rule and holding-cost math.',
      hasReplacementQuote: hasReplacement,
      repairTotal: 0,
      replacementTotal: 0,
      differenceDollars: 0,
      cheaperOption: 'even',
      flipPerYearDollars: null,
      flipExplanation:
        'Enter your repair quote, replacement quote, and stay horizon to see the exact yearly break-even threshold.',
      stayHorizonNote: null,
      horizonAgeNote: null,
      checkDEstimateNote: null,
      ageWarningNote: null,
      refrigerantNote: null,
      safetyNote: null,
      isShortStay: false,
      checks: [],
      firedChecksSummary: 'Waiting for required inputs.',
      contractorQuestions: INCOMPLETE_QUESTIONS,
      relatedGuides: [GUIDE_LINKS.rules, GUIDE_LINKS.quote],
    };
  }

  const cleanRepair = Math.round(repairQuote);
  const cleanReplace = replacementQuote !== null ? Math.round(replacementQuote) : null;
  const cleanAge = Math.round(systemAge);
  const cleanYears = Math.min(20, Math.max(1, Math.round(stayYears)));
  const cleanAnnualRepair = Math.max(0, Math.round(futureAnnualRepairCost || 0));
  const cleanEnergySavings = Math.max(0, Math.round(annualEnergySavings || 0));
  const isAgeZero = cleanAge === 0;
  const pendingText = 'Waiting for a written replacement quote';

  // Check A: $5,000 rule (reference only)
  const productA = cleanAge * cleanRepair;
  const firedA = productA > 5000;
  const checkA: CheckResult = {
    id: 'A',
    shortName: 'Check A ($5,000 Rule)',
    title: 'Check A — $5,000 Rule (reference check)',
    fired: firedA,
    favors: firedA ? 'replace' : 'repair',
    arithmetic: isAgeZero
      ? `0 years × ${formatDollars(cleanRepair)} = $0 — age 0 zeroes out Check A (verify warranty or actual nameplate age), leans repair`
      : `${cleanAge} years × ${formatDollars(cleanRepair)} = ${formatDollars(productA)} — ${
          firedA ? 'over the $5,000 line, leans replace' : 'at or under the $5,000 line, leans repair'
        }`,
    explanation: isAgeZero
      ? 'Because system age is entered as 0 years, age × repair equals $0. Confirm whether the unit is genuinely under 1 year old (and under warranty) rather than an unknown age.'
      : firedA
        ? 'Age multiplied by repair quote exceeds $5,000, which signals rising risk of another major part failing soon.'
        : 'Age multiplied by repair quote stays at or below $5,000, so this screening check does not push toward replacement.',
  };

  // Check B: 50% rule (reference only) — needs a replacement quote
  let checkB: CheckResult;
  if (cleanReplace === null) {
    checkB = {
      id: 'B',
      shortName: 'Check B (50% Rule)',
      title: 'Check B — 50% Rule (reference check)',
      fired: false,
      pending: true,
      favors: 'tie',
      arithmetic: `${pendingText} — repair ÷ replacement cannot be computed yet`,
      explanation: 'Enter your local written replacement quote to unlock the 50% rule.',
    };
  } else {
    const halfThreshold = cleanReplace * 0.5;
    const pctOfReplace = (cleanRepair / cleanReplace) * 100;
    const firedB = cleanRepair > halfThreshold;
    checkB = {
      id: 'B',
      shortName: 'Check B (50% Rule)',
      title: 'Check B — 50% Rule (reference check)',
      fired: firedB,
      favors: firedB ? 'replace' : 'repair',
      arithmetic: `${formatDollars(cleanRepair)} ÷ ${formatDollars(cleanReplace)} = ${pctOfReplace.toFixed(1)}% (50% threshold is ${formatDollars(halfThreshold)}) — ${
        firedB ? 'over 50% of replacement cost, leans replace' : 'at or under 50% of replacement cost, leans repair'
      }`,
      explanation: firedB
        ? 'Paying more than half the cost of a new installed system for a single fix rarely makes sense unless your stay is very short.'
        : 'Repair cost stays at or below half the replacement quote, leaving room to repair if the rest of the system is healthy.',
    };
  }

  // Check C: hard flag — R-22 + age for refrigerant systems, safety findings for gas furnaces
  const r22Fired = usesRefrigerant(equipment) && cleanAge > 12 && refrigerant === 'r22';
  const safetyFired = safety !== 'none';
  let checkC: CheckResult;
  if (equipment === 'gas-furnace') {
    checkC = {
      id: 'C',
      shortName: 'Check C (Furnace Safety Flag)',
      title: 'Check C — Furnace Safety Hard Flag',
      fired: safetyFired,
      favors: safetyFired ? 'replace' : 'repair',
      arithmetic: safetyFired
        ? `Technician finding: ${SAFETY_LABELS[safety as Exclude<FurnaceSafetyFinding, 'none'>]} — hard flag FIRED`
        : 'No cracked heat exchanger, CO alarm, or gas leak reported — hard flag not fired',
      explanation: safetyFired
        ? 'Combustion-safety failures come before cost math. Do not run the furnace until a licensed technician has confirmed it is safe.'
        : 'No combustion-safety finding was reported. If a CO alarm sounds or you smell gas, that overrides every cost check.',
    };
  } else {
    const refLabel = REFRIGERANT_LABELS[refrigerant ?? 'unsure'];
    const fired = r22Fired || safetyFired;
    const parts: string[] = [
      `Age ${cleanAge} years (${cleanAge > 12 ? 'over 12' : '12 or under'}) + Refrigerant ${refLabel}`,
    ];
    if (equipment === 'dual-fuel') {
      parts.push(
        safetyFired
          ? `Furnace finding: ${SAFETY_LABELS[safety as Exclude<FurnaceSafetyFinding, 'none'>]}`
          : 'Furnace: no safety finding reported',
      );
    }
    checkC = {
      id: 'C',
      shortName: equipment === 'dual-fuel' ? 'Check C (R-22 / Furnace Safety Flag)' : 'Check C (R-22 Flag)',
      title:
        equipment === 'dual-fuel'
          ? 'Check C — R-22 Age Flag & Furnace Safety Flag'
          : 'Check C — R-22 Refrigerant & Age Hard Flag',
      fired,
      favors: fired ? 'replace' : 'repair',
      arithmetic: `${parts.join(' · ')} — ${fired ? 'hard flag FIRED: strong lean replace' : 'hard flag not fired'}`,
      explanation: safetyFired
        ? 'Combustion-safety failures on the furnace side come before cost math. Do not run the furnace until a licensed technician has confirmed it is safe.'
        : r22Fired
          ? 'EPA ended production and import of new R-22 on January 1, 2020. Systems over 12 years old using R-22 can only be recharged with recovered, reclaimed, or pre-2020 R-22, so repeated leak repairs are costly and risky.'
          : refrigerant === 'r22'
            ? 'System uses R-22 (phased out under EPA rules), though age is 12 or under; avoid sinking major money into refrigerant leaks.'
            : 'No R-22 hard flag triggered.',
    };
  }

  // Check D: holding-cost comparison — needs a replacement quote
  const repairTotal = cleanRepair + cleanYears * cleanAnnualRepair;
  let replacementTotal = 0;
  let differenceDollars = 0;
  let cheaperOption: 'repair' | 'replace' | 'even' = 'even';
  let checkD: CheckResult;
  if (cleanReplace === null) {
    checkD = {
      id: 'D',
      shortName: `Check D (${cleanYears}-Yr Holding Cost)`,
      title: `Check D — ${cleanYears}-Year Holding-Cost Comparison`,
      fired: false,
      pending: true,
      favors: 'tie',
      arithmetic: `Repair side: ${formatDollars(cleanRepair)} + (${cleanYears} yr × ${formatDollars(cleanAnnualRepair)}/yr) = ${formatDollars(repairTotal)} vs. replace side: ${pendingText.toLowerCase()}`,
      explanation: 'Enter your local written replacement quote to compare total cost over your stay.',
    };
  } else {
    replacementTotal = cleanReplace - cleanYears * cleanEnergySavings;
    differenceDollars = Math.abs(replacementTotal - repairTotal);
    let favorsD: CheckOutcome = 'tie';
    if (replacementTotal < repairTotal) {
      favorsD = 'replace';
      cheaperOption = 'replace';
    } else if (repairTotal < replacementTotal) {
      favorsD = 'repair';
      cheaperOption = 'repair';
    }
    checkD = {
      id: 'D',
      shortName: `Check D (${cleanYears}-Yr Holding Cost)`,
      title: `Check D — ${cleanYears}-Year Holding-Cost Comparison`,
      fired: favorsD === 'replace',
      favors: favorsD,
      arithmetic: `Repair total: ${formatDollars(cleanRepair)} + (${cleanYears} yr × ${formatDollars(cleanAnnualRepair)}/yr) = ${formatDollars(repairTotal)} vs. Replace total: ${formatDollars(cleanReplace)} − (${cleanYears} yr × ${formatDollars(cleanEnergySavings)}/yr) = ${formatDollars(replacementTotal)} — ${
        cheaperOption === 'replace'
          ? `replacing is ${formatDollars(differenceDollars)} cheaper over ${cleanYears} yr`
          : cheaperOption === 'repair'
            ? `repairing is ${formatDollars(differenceDollars)} cheaper over ${cleanYears} yr`
            : `both totals match at ${formatDollars(repairTotal)}`
      }`,
      explanation:
        cheaperOption === 'replace'
          ? 'Over your stay horizon, expected ongoing repairs and energy savings make replacement less expensive overall.'
          : cheaperOption === 'repair'
            ? 'Over your stay horizon, repairing keeps more cash in your pocket given your current repair and energy inputs.'
            : 'Both options produce the same net cost over your planned stay.',
    };
  }

  // Flip condition
  let flipPerYearDollars: number | null = null;
  let flipExplanation: string;
  if (cleanReplace === null) {
    flipExplanation =
      'Add a written replacement quote to see the exact yearly amount of extra repairs plus extra utility cost that would make replacing cheaper over your stay.';
  } else {
    const upfrontGap = cleanReplace - cleanRepair;
    if (upfrontGap > 0) {
      flipPerYearDollars = Math.round(upfrontGap / cleanYears);
      flipExplanation = `Replacement becomes cheaper over ${cleanYears} year${cleanYears === 1 ? '' : 's'} if your combined yearly extra repairs + extra utility cost on the old system exceeds (${formatDollars(cleanReplace)} − ${formatDollars(cleanRepair)}) ÷ ${cleanYears} = ${formatDollars(upfrontGap / cleanYears)}/year.`;
    } else {
      flipExplanation = `The repair quote (${formatDollars(cleanRepair)}) is already at or above the replacement quote (${formatDollars(cleanReplace)}), so replacement starts ahead before counting any future repairs or energy savings.`;
    }
  }

  const ageWarningNote = isAgeZero
    ? 'Age 0 Sanity Check: You entered 0 years (under 1 year old). A newly installed system should still be under manufacturer parts and installer labor warranty—verify coverage before paying out of pocket. If you entered 0 because you do not know the age, look up the manufacture date on the equipment nameplate, as age 0 sets Check A to $0 and skips the Check C age threshold.'
    : null;

  const isShortStay = cleanYears <= 2;
  const stayHorizonNote = isShortStay
    ? `Short stay notice (${cleanYears} year${cleanYears === 1 ? '' : 's'}): A new HVAC system will not pay for itself in ${
        cleanYears === 1 ? '1 year (or a 1–2 year window)' : '1–2 years'
      } through utility savings or avoided breakdowns, so repair tolerance is higher unless there is a safety failure or severe R-22 leak.`
    : null;

  const endOfStayAge = cleanAge + cleanYears;
  const horizonAgeNote =
    cleanAge >= 10 && endOfStayAge >= 16
      ? `End-of-stay age check: Keeping a ${cleanAge}-year-old unit for ${cleanYears} more year${
          cleanYears === 1 ? '' : 's'
        } carries it to age ${endOfStayAge}, when replacement often becomes unavoidable anyway.`
      : null;

  const checkDEstimateNote =
    hasReplacement && (inputs.usingEstimatedFutureRepair || inputs.usingEstimatedEnergySavings)
      ? 'Scenario estimates active: Optional yearly repair and/or SEER2 energy figures are editable planning scenarios—not guaranteed facts. Replace them with your own utility/service numbers or click “Use $0 Conservative” to run zero-assumption math.'
      : null;

  const safetyNote =
    safety === 'co-alarm' || safety === 'gas-leak'
      ? 'Safety first: If a CO alarm is sounding or you smell gas, leave the home now and call 911 or your gas utility from outside. Do not run the furnace again until a licensed technician has inspected it. A repair-or-replace decision comes after the home is safe.'
      : safety === 'cracked-hx'
        ? 'A cracked heat exchanger can leak carbon monoxide into your home. Keep the furnace off until it is resolved, keep working CO alarms on every level, and ask for photo or video proof of the crack before you sign anything.'
        : null;

  const allChecks: CheckResult[] = [checkA, checkB, checkC, checkD];
  const firedShortNames = allChecks.filter((c) => c.fired).map((c) => c.shortName);
  const clearedShortNames = allChecks.filter((c) => !c.fired && !c.pending).map((c) => c.shortName);
  const pendingShortNames = allChecks.filter((c) => c.pending).map((c) => c.shortName);

  const abdChecks = [checkA, checkB, checkD];
  const replaceFavoredCount = abdChecks.filter((c) => c.favors === 'replace').length;
  const repairFavoredCount = abdChecks.filter((c) => c.favors === 'repair').length;

  let verdict: VerdictCode;
  let verdictHeadline: string;
  let verdictDetail: string;

  if (safety === 'co-alarm' || safety === 'gas-leak') {
    verdict = 'safety';
    verdictHeadline = 'Safety First — Stop and Call a Licensed Technician';
    verdictDetail = `A ${SAFETY_LABELS[safety]} was reported. That is an emergency, not a cost question: get the home safe and the furnace inspected before comparing any quotes.`;
  } else if (!hasReplacement) {
    if (checkC.fired) {
      verdict = 'replace';
      verdictHeadline = `Lean Replace — ${checkC.shortName} Triggered`;
      verdictDetail = safetyFired
        ? 'A cracked heat exchanger was reported. Once a licensed technician confirms it, replacing the furnace (or the heat exchanger under warranty) usually beats patching it. Add a replacement quote to run Checks B and D.'
        : 'The R-22 hard flag fired (over 12 years old with phased-out R-22 refrigerant). Add a written replacement quote to run Checks B and D before you decide.';
    } else {
      verdict = 'partial';
      verdictHeadline = `Partial Audit — Check A ${firedA ? 'Leans Replace' : 'Leans Repair'}; Checks B & D Pending`;
      verdictDetail =
        'The repair-side checks ran. Add your local written replacement quote to unlock the 50% rule (Check B) and the holding-cost comparison (Check D) for a full verdict.';
    }
  } else if (
    isShortStay &&
    !safetyFired &&
    cheaperOption === 'repair' &&
    !checkB.fired &&
    (checkC.fired || replaceFavoredCount >= 2)
  ) {
    verdict = 'borderline';
    verdictHeadline = checkC.fired
      ? `Borderline — Check C (R-22 Flag) vs. ${cleanYears}-Yr Short Stay`
      : `Borderline — ${firedShortNames.join(' & ')} vs. ${cleanYears}-Yr Short Stay`;
    verdictDetail = checkC.fired
      ? `Your ${cleanAge}-year-old R-22 system triggered the Check C phase-out flag, which normally leans replace—but because you only plan to stay ${cleanYears} year${
          cleanYears === 1 ? '' : 's'
        }, repairing is ${formatDollars(differenceDollars)} cheaper over your stay (Check D) and replacement requires ${formatDollars(
          flipPerYearDollars ?? 0,
        )}/year in savings to break even. If the issue is a non-refrigerant electrical or mechanical part, a targeted repair is defensible to bridge your ${cleanYears}-year stay; replace only if the unit has a major R-22 coil/compressor failure or safety issue.`
      : `Check A and ${
          replaceFavoredCount >= 2 ? 'other screening rules' : 'age'
        } lean replace for long-term owners, but over a ${cleanYears}-year stay repairing saves ${formatDollars(
          differenceDollars,
        )} (Check D). Either a targeted repair to bridge your move or replacement is defensible depending on repair warranty terms.`;
  } else if (checkC.fired || replaceFavoredCount >= 2) {
    verdict = 'replace';
    verdictHeadline = `Lean Replace — ${firedShortNames.join(' & ')} Triggered`;
    verdictDetail = safetyFired
      ? 'A cracked heat exchanger was reported. Once a licensed technician confirms it, replacing usually beats patching a furnace with a combustion-safety failure.'
      : checkC.fired
        ? 'The R-22 hard flag fired (over 12 years old with phased-out R-22 refrigerant). Sinking large repairs into an R-22 system carries high supply and leak risk.'
        : `${replaceFavoredCount} of the 3 financial checks (A, B, D) favor replacement over your ${cleanYears}-year stay.`;
  } else if (repairFavoredCount >= 3) {
    verdict = 'repair';
    verdictHeadline = 'Lean Repair — All 4 Checks Clear';
    verdictDetail = `All 3 reference and holding-cost checks (A, B, D) favor repairing, and the Check C hard flag did not fire.${
      isAgeZero
        ? ' Note: Age 0 sets Check A to $0—confirm whether this unit is covered by first-year installer or manufacturer warranty, or enter the actual nameplate age if unknown.'
        : ''
    }`;
  } else {
    verdict = 'borderline';
    verdictHeadline =
      firedShortNames.length > 0
        ? `Borderline — ${firedShortNames.join(' & ')} Triggered`
        : 'Borderline — Close Call Across Checks';
    verdictDetail =
      'Either is defensible; here is what would change the answer: check whether your contractor guarantees parts and labor on the repair, and look at the yearly flip number below.';
  }

  const summaryParts: string[] = [];
  if (firedShortNames.length > 0) summaryParts.push(`Triggered for replace: ${firedShortNames.join(', ')}.`);
  if (clearedShortNames.length > 0) summaryParts.push(`Cleared: ${clearedShortNames.join(', ')}.`);
  if (pendingShortNames.length > 0) summaryParts.push(`Pending a replacement quote: ${pendingShortNames.join(', ')}.`);
  const firedChecksSummary =
    firedShortNames.length === 0 && pendingShortNames.length === 0
      ? 'All 4 checks cleared (Checks A, B, C, and D stayed below replacement triggers or favored repair).'
      : summaryParts.join(' ');

  return {
    ready: true,
    verdict,
    verdictHeadline,
    verdictDetail,
    hasReplacementQuote: hasReplacement,
    repairTotal,
    replacementTotal,
    differenceDollars,
    cheaperOption,
    flipPerYearDollars,
    flipExplanation,
    stayHorizonNote,
    horizonAgeNote,
    checkDEstimateNote,
    ageWarningNote,
    refrigerantNote: refrigerantNoteFor(refrigerant, equipment),
    safetyNote,
    isShortStay,
    checks: allChecks,
    firedChecksSummary,
    contractorQuestions: buildQuestions(inputs, equipment, verdict, cleanRepair, cleanReplace, cleanYears, cleanAge),
    relatedGuides: pickGuides(equipment, refrigerant, safety, { a: checkA, b: checkB, c: checkC }, verdict, hasReplacement),
  };
}
