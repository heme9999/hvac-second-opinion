import { describe, expect, it } from 'vitest';
import { calculateSecondOpinion } from '../src/engine/calculate';
import type { CalculatorInputs } from '../src/engine/types';
import { decodeShareFragment, encodeShareFragment } from '../src/ui/shareLink';

const base: CalculatorInputs = {
  equipmentType: 'central-ac',
  repairQuote: 900,
  replacementQuote: 9000,
  systemAge: 8,
  refrigerant: 'r410a',
  furnaceSafety: 'none',
  stayYears: 5,
  futureAnnualRepairCost: 0,
  annualEnergySavings: 0,
};

describe('optional replacement quote', () => {
  it('runs Checks A and C, leaves B and D pending, and returns a partial verdict', () => {
    const res = calculateSecondOpinion({ ...base, replacementQuote: null });
    expect(res.ready).toBe(true);
    expect(res.verdict).toBe('partial');
    expect(res.hasReplacementQuote).toBe(false);
    const byId = Object.fromEntries(res.checks.map((c) => [c.id, c]));
    expect(byId.A?.pending).toBeFalsy();
    expect(byId.C?.pending).toBeFalsy();
    expect(byId.B?.pending).toBe(true);
    expect(byId.D?.pending).toBe(true);
    expect(res.flipPerYearDollars).toBeNull();
    expect(res.contractorQuestions.some((q) => q.includes('written, itemized replacement quote'))).toBe(true);
  });

  it('still leans replace on the R-22 hard flag without a replacement quote', () => {
    const res = calculateSecondOpinion({ ...base, replacementQuote: null, refrigerant: 'r22', systemAge: 15 });
    expect(res.verdict).toBe('replace');
    expect(res.relatedGuides[0]?.href).toBe('/guides/r22-refrigerant/');
  });
});

describe('equipment type', () => {
  const furnace: CalculatorInputs = { ...base, equipmentType: 'gas-furnace', refrigerant: null, systemAge: 16 };

  it('does not require refrigerant for a gas furnace and never fires the R-22 flag', () => {
    const res = calculateSecondOpinion(furnace);
    expect(res.ready).toBe(true);
    const c = res.checks.find((x) => x.id === 'C')!;
    expect(c.shortName).toContain('Furnace Safety');
    expect(c.fired).toBe(false);
    expect(res.refrigerantNote).toBeNull();
  });

  it('fires Check C and leans replace on a cracked heat exchanger', () => {
    const res = calculateSecondOpinion({ ...furnace, furnaceSafety: 'cracked-hx' });
    expect(res.checks.find((x) => x.id === 'C')?.fired).toBe(true);
    expect(res.verdict).toBe('replace');
    expect(res.safetyNote).toContain('carbon monoxide');
  });

  it('returns a safety verdict for a CO alarm or gas leak, even on a short stay', () => {
    for (const finding of ['co-alarm', 'gas-leak'] as const) {
      const res = calculateSecondOpinion({ ...furnace, furnaceSafety: finding, stayYears: 1 });
      expect(res.verdict).toBe('safety');
      expect(res.safetyNote).toContain('leave the home');
    }
  });

  it('ignores furnace safety input for central AC and heat pumps', () => {
    const res = calculateSecondOpinion({ ...base, equipmentType: 'heat-pump', furnaceSafety: 'gas-leak' });
    expect(res.verdict).not.toBe('safety');
    expect(res.safetyNote).toBeNull();
  });

  it('checks both R-22 and furnace safety for dual fuel', () => {
    const res = calculateSecondOpinion({ ...base, equipmentType: 'dual-fuel', furnaceSafety: 'cracked-hx' });
    expect(res.checks.find((x) => x.id === 'C')?.fired).toBe(true);
  });

  it('defaults to central AC when equipment type is omitted', () => {
    const { equipmentType: _omit, ...legacy } = base;
    expect(calculateSecondOpinion(legacy).checks.find((x) => x.id === 'C')?.shortName).toBe('Check C (R-22 Flag)');
  });
});

describe('refrigerant notes and guide links', () => {
  it('adds a factual note for R-410A and for the newer A2L refrigerants, not for R-22', () => {
    expect(calculateSecondOpinion(base).refrigerantNote).toContain('AIM Act');
    expect(calculateSecondOpinion({ ...base, refrigerant: 'r454b' }).refrigerantNote).toContain('R-454B');
    expect(calculateSecondOpinion({ ...base, refrigerant: 'r32' }).refrigerantNote).toContain('warranty');
    expect(calculateSecondOpinion({ ...base, refrigerant: 'r22' }).refrigerantNote).toBeNull();
  });

  it('suggests at most 2 existing guides, without duplicates', () => {
    const res = calculateSecondOpinion({ ...base, refrigerant: 'r22', systemAge: 15, repairQuote: 6000 });
    expect(res.relatedGuides.length).toBeLessThanOrEqual(2);
    expect(new Set(res.relatedGuides.map((g) => g.href)).size).toBe(res.relatedGuides.length);
  });
});

describe('share fragment', () => {
  it('round-trips equipment type, furnace safety, and R-454B', () => {
    const frag = encodeShareFragment({ ...base, equipmentType: 'dual-fuel', furnaceSafety: 'cracked-hx', refrigerant: 'r454b' });
    const decoded = decodeShareFragment(frag)!;
    expect(decoded.equipmentType).toBe('dual-fuel');
    expect(decoded.furnaceSafety).toBe('cracked-hx');
    expect(decoded.refrigerant).toBe('r454b');
  });

  it('omits refrigerant for gas furnaces and keeps old links working', () => {
    const frag = encodeShareFragment({ ...base, equipmentType: 'gas-furnace', refrigerant: 'r410a' });
    expect(frag).toContain('eq=furnace');
    expect(frag).not.toContain('ref=');
    expect(decodeShareFragment('#rep=2800&repl=10800&age=15&ref=r22&stay=8')?.equipmentType).toBeUndefined();
  });
});
