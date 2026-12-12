import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DUCTED_BANDS, ENERGYSAGE_DUCTLESS, type SizeBand } from '../src/config/heatPumpCosts';
import { estimateHeatPumpCost, type HeatPumpInputs } from '../src/engine/heatPump';

const base: HeatPumpInputs = {
  systemType: 'ducted',
  bandId: 't3',
  ductwork: 'reuse',
  panelUpgrade: 'no',
  backupHeat: 'no',
  coldClimate: false,
  quote: null,
};

describe('heat pump data', () => {
  it('every ducted band names a source with a URL and check date', () => {
    for (const b of DUCTED_BANDS) {
      expect(b.range.source.url).toMatch(/^https:\/\//);
      expect(b.range.source.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(b.range.low).toBeLessThanOrEqual(b.range.high);
    }
    expect(DUCTED_BANDS.map((b) => b.tons)).toEqual([2, 3, 4]);
  });
});

describe('estimateHeatPumpCost', () => {
  it('is incomplete for ducted without a size or duct answer, or with no type', () => {
    expect(estimateHeatPumpCost({ ...base, systemType: null }).status).toBe('incomplete');
    expect(estimateHeatPumpCost({ ...base, bandId: 't5' }).status).toBe('incomplete');
    expect(estimateHeatPumpCost({ ...base, ductwork: null }).status).toBe('incomplete');
  });

  it('prices a 3-ton ducted swap from the HVAC.com row', () => {
    const est = estimateHeatPumpCost(base);
    expect(est.status).toBe('range');
    if (est.status !== 'range') return;
    expect([est.low, est.high]).toEqual([10000, 14000]);
    expect(est.lines[0]?.sourceName).toContain('HVAC.com');
  });

  it('adds new ductwork at $2,000–$3,000 per ton', () => {
    const est = estimateHeatPumpCost({ ...base, ductwork: 'new' });
    if (est.status !== 'range') throw new Error('expected range');
    expect([est.low, est.high]).toEqual([16000, 23000]);
  });

  it('uses injected bands for the arithmetic', () => {
    const fixture: SizeBand[] = [{ ...DUCTED_BANDS[0]!, id: 'x', tons: 1, range: { ...DUCTED_BANDS[0]!.range, low: 10, high: 20 } }];
    const est = estimateHeatPumpCost({ ...base, bandId: 'x', ductwork: 'new' }, fixture);
    if (est.status !== 'range') throw new Error('expected range');
    expect([est.low, est.high]).toEqual([2010, 3020]);
  });

  it('positions a quote below, within, or above the range', () => {
    const at = (quote: number) => {
      const e = estimateHeatPumpCost({ ...base, quote });
      return e.status === 'range' ? e.quotePosition : null;
    };
    expect(at(9000)).toBe('below');
    expect(at(12000)).toBe('within');
    expect(at(15000)).toBe('above');
  });

  it('shows the EnergySage ductless average with its sample note, never a zone split', () => {
    const est = estimateHeatPumpCost({ ...base, systemType: 'ductless', bandId: null, ductwork: null, quote: 31148 });
    expect(est.status).toBe('reference');
    if (est.status !== 'reference') return;
    expect(est.average).toBe(ENERGYSAGE_DUCTLESS.avgBeforeIncentives);
    expect(est.sampleNote).toContain('Massachusetts');
    expect(est.quoteVsAveragePct).toBe(20);
    expect(est.quoteNote).toContain('20% above');
  });

  it('lists unpriced scope items as not included instead of placeholder prices', () => {
    const est = estimateHeatPumpCost({ ...base, panelUpgrade: 'unsure', backupHeat: 'yes', coldClimate: true });
    expect(est.notIncluded).toHaveLength(3);
    expect(JSON.stringify(est)).not.toMatch(/pending|to be verified|not yet verified/i);
  });

  it('caps installer questions at 4 and tailors them', () => {
    const est = estimateHeatPumpCost({ ...base, panelUpgrade: 'yes', coldClimate: true, backupHeat: 'yes' });
    expect(est.questions).toHaveLength(4);
    expect(est.questions.some((q) => q.includes('panel'))).toBe(true);
  });
});

describe('built /heat-pump-replacement-cost/ (merged page)', () => {
  const htmlPath = path.resolve(process.cwd(), 'dist/heat-pump-replacement-cost/index.html');

  it('has one H1, FAQ schema, the estimator form, and substantive copy', () => {
    const html = fs.readFileSync(htmlPath, 'utf-8');
    expect(html).not.toMatch(/pending source|not yet verified|to be verified/i);
    expect(html).not.toContain('$6,000 to $22,000');
    expect(html).not.toContain('whole-home');
    expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain('id="hp-form"');
    const desc = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)![1]!;
    expect(desc.length).toBeGreaterThanOrEqual(130);
    expect(desc.length).toBeLessThanOrEqual(165);
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)![1]!;
    const words = main.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean);
    expect(words.length).toBeGreaterThanOrEqual(900);
  });

  it('is indexable and in the sitemap; the old /guides/ URL is gone and 301-redirected', () => {
    const html = fs.readFileSync(htmlPath, 'utf-8');
    const sitemap = fs.readFileSync(path.resolve(process.cwd(), 'dist/sitemap.xml'), 'utf-8');
    const redirects = fs.readFileSync(path.resolve(process.cwd(), 'dist/_redirects'), 'utf-8');
    expect(html).not.toContain('content="noindex"');
    expect(sitemap).toContain('/heat-pump-replacement-cost/');
    expect(sitemap).not.toContain('/guides/heat-pump-replacement-cost/');
    expect(fs.existsSync(path.resolve(process.cwd(), 'dist/guides/heat-pump-replacement-cost/index.html'))).toBe(false);
    expect(redirects).toMatch(/^\/guides\/heat-pump-replacement-cost\/ \/heat-pump-replacement-cost\/ 301$/m);
    expect(redirects).toMatch(/^\/guides\/heat-pump-replacement-cost \/heat-pump-replacement-cost\/ 301$/m);
  });
});
