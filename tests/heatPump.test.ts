import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  HEAT_PUMP_COST_DATA,
  type CostRange,
  type HeatPumpCostData,
} from '../src/config/heatPumpCosts';
import { estimateHeatPumpCost, type HeatPumpInputs } from '../src/engine/heatPump';

const src = { name: 'Test Source', url: 'https://example.org', checked: '2026-12-05' };
const r = (low: number, high: number): CostRange => ({ low, high, status: 'verified', source: src });

// Fixture numbers exist only to exercise the arithmetic; they are not published data.
const FIXTURE: HeatPumpCostData = {
  baseCosts: {
    ducted: [{ id: 't3', label: '3 tons', tons: 3, range: r(10, 20) }],
    ductless: [{ id: 'z1', label: '1 zone', tons: null, range: r(5, 8) }],
    geothermal: [{ id: 't3', label: '3 tons', tons: 3, range: r(30, 50) }],
  },
  addOns: {
    ductModify: { id: 'ductModify', label: 'Duct mods', range: r(1, 2) },
    ductNew: { id: 'ductNew', label: 'New ducts', perTon: true, range: r(4, 6) },
    panelUpgrade: { id: 'panelUpgrade', label: 'Panel', range: r(2, 3) },
    backupHeat: { id: 'backupHeat', label: 'Strips', range: r(1, 1) },
    coldClimatePremium: { id: 'coldClimatePremium', label: 'Cold', range: r(2, 4) },
  },
};

const base: HeatPumpInputs = {
  systemType: 'ducted',
  bandId: 't3',
  ductwork: 'reuse',
  panelUpgrade: 'no',
  backupHeat: 'no',
  coldClimate: false,
  quote: null,
};

describe('estimateHeatPumpCost', () => {
  it('is incomplete without type, band, or (for ducted) a duct answer', () => {
    expect(estimateHeatPumpCost({ ...base, systemType: null }, FIXTURE).status).toBe('incomplete');
    expect(estimateHeatPumpCost({ ...base, bandId: 'nope' }, FIXTURE).status).toBe('incomplete');
    expect(estimateHeatPumpCost({ ...base, ductwork: null }, FIXTURE).status).toBe('incomplete');
  });

  it('does not require a duct answer for ductless', () => {
    const est = estimateHeatPumpCost({ ...base, systemType: 'ductless', bandId: 'z1', ductwork: null }, FIXTURE);
    expect(est.status).toBe('ready');
    expect([est.low, est.high]).toEqual([5, 8]);
  });

  it('sums included add-ons into both ends and "unsure" add-ons into the high end only', () => {
    const est = estimateHeatPumpCost(
      { ...base, ductwork: 'modify', panelUpgrade: 'unsure', backupHeat: 'yes', coldClimate: true },
      FIXTURE,
    );
    expect(est.status).toBe('ready');
    // low: 10 + 1 + 1 + 2 = 14; high: 20 + 2 + 3 + 1 + 4 = 30
    expect([est.low, est.high]).toEqual([14, 30]);
  });

  it('multiplies per-ton add-ons by the band tonnage', () => {
    const est = estimateHeatPumpCost({ ...base, ductwork: 'new' }, FIXTURE);
    // base 10–20 + new ducts 3 tons × 4–6
    expect([est.low, est.high]).toEqual([22, 38]);
  });

  it('prices a 3-ton ducted swap from the verified HVAC.com row in the live data', () => {
    const est = estimateHeatPumpCost(base, HEAT_PUMP_COST_DATA);
    expect(est.status).toBe('ready');
    expect([est.low, est.high]).toEqual([10000, 14000]);
    const withDucts = estimateHeatPumpCost({ ...base, ductwork: 'new' }, HEAT_PUMP_COST_DATA);
    expect([withDucts.low, withDucts.high]).toEqual([16000, 23000]);
  });

  it('positions a quote below, within, or above the range', () => {
    const at = (quote: number) => estimateHeatPumpCost({ ...base, quote }, FIXTURE).quotePosition;
    expect(at(5)).toBe('below');
    expect(at(15)).toBe('within');
    expect(at(25)).toBe('above');
  });

  it('never shows a total while any needed range is unverified', () => {
    const est = estimateHeatPumpCost({ ...base, bandId: 't5', quote: 15000 }, HEAT_PUMP_COST_DATA);
    expect(est.status).toBe('pending');
    expect(est.low).toBeNull();
    expect(est.quotePosition).toBeNull();
    expect(est.pendingLabels.length).toBeGreaterThan(0);
    expect(est.questions.length).toBeGreaterThan(0);
  });

  it('caps installer questions at 4 and tailors them to the inputs', () => {
    const est = estimateHeatPumpCost(
      { ...base, systemType: 'geothermal', panelUpgrade: 'yes', coldClimate: true, backupHeat: 'yes' },
      FIXTURE,
    );
    expect(est.questions).toHaveLength(4);
    expect(est.questions.some((q) => q.includes('loop type'))).toBe(true);
  });
});

describe('built /heat-pump-replacement-cost/ (merged page)', () => {
  const htmlPath = path.resolve(process.cwd(), 'dist/heat-pump-replacement-cost/index.html');

  it('has one H1, FAQ schema, the estimator form, and substantive copy', () => {
    const html = fs.readFileSync(htmlPath, 'utf-8');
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
