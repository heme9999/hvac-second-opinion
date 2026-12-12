import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPAIR_ROWS, TOH_AC_ONLY_BY_TON } from '../src/config/acRepairCosts';

const distDir = path.resolve(process.cwd(), 'dist');
const read = (slug: string) => fs.readFileSync(path.join(distDir, slug, 'index.html'), 'utf-8');
const meta = (html: string) =>
  html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)![1]!.replace(/&#39;/g, "'");

describe('/ac-replacement-cost/ uses only sourced prices', () => {
  const html = read('ac-replacement-cost');

  it('drops unsourced figures, tables and wording from the audit', () => {
    for (const s of [
      '$3,500 to $14,000',
      '$5,000 and $8,000',
      '$8,000–$17,000',
      '$8,000 – $17,000',
      '$2,000 – $5,000',
      '$3,100 – $7,000',
      '$5,800 – $9,500',
      '$4,800 – $8,200',
      '$5,400 – $9,200',
      '+$1,200 – $2,200',
      '+$3,000 – $5,000',
      '40%–60%',
      '$2,000 apart',
      'Benchmarks synthesized',
      'banned since',
      '2.5 Ton',
      '3.5 Ton',
      '4.0 Ton',
    ]) {
      expect(html, s).not.toContain(s);
    }
  });

  it('shows every tonnage row with its source link and date', () => {
    for (const row of TOH_AC_ONLY_BY_TON) {
      expect(html).toContain(row.source.url);
      expect(html).toContain(row.source.sourceDate);
      expect(html).toContain(`$${row.average.toLocaleString('en-US')}`);
    }
    expect(html).toContain('https://www.hvac.com/expert-advice/cost-of-a-new-central-air-conditioner/');
    expect(html).toContain('published March 1, 2025');
  });

  it('meta, intro and FAQ cite the same verified figures', () => {
    const d = meta(html);
    expect(d).toContain('$7,777');
    expect(d).toContain('$3,300–$7,800');
    expect(d.length).toBeGreaterThanOrEqual(130);
    expect(d.length).toBeLessThanOrEqual(165);
    expect(html).toContain('$8,460');
    expect(html).toContain('$8,500');
  });

  it('explains the AC-only vs AC + furnace gap and gives homeowner advice for omitted sizes', () => {
    expect(html).toContain('is not the price of adding a furnace');
    expect(html).toContain('ask two or three local contractors for itemized quotes');
    expect(html).not.toContain('currently shows the 3-ton article');
  });

  it('states DOE and EPA rules as the primary texts do', () => {
    expect(html).toContain('which sets minimums, not prices');
    expect(html).toContain('11.7 EER2');
    expect(html).toContain('9.8 EER2');
    expect(html).toContain('ended the production and import of new');
    expect(html).toContain('EPA does not require homeowners to replace them');
    expect(html).toContain('improvements made through December 31, 2025');
  });
});

describe('/hvac-repair-cost/ uses only sourced prices', () => {
  const html = read('hvac-repair-cost');

  it('lists every repair row with its source', () => {
    for (const r of REPAIR_ROWS) {
      expect(html).toContain(r.item);
      expect(html).toContain(r.range);
    }
    expect(html).toContain('https://www.thisoldhouse.com/heating-cooling/ac-repair-cost');
    expect(html).toContain('https://www.fixr.com/costs/air-conditioner-repair');
  });

  it('drops unsourced figures and mismatched wording', () => {
    for (const s of [
      'National U.S. residential service benchmarks',
      '$160–$250',
      '$1,500–$3,000',
      '$650 – $2,700',
      '$1,300 avg',
      '$400–$700 avg',
      '10-year registered',
      'mini-split heat pump swap ranges',
    ]) {
      expect(html, s).not.toContain(s);
    }
  });

  it('meta matches the table figures', () => {
    const d = meta(html);
    for (const s of ['$150–$650', '$150–$400', '$700–$2,500+', '$1,000–$3,000+']) {
      expect(d).toContain(s);
    }
    expect(d.length).toBeGreaterThanOrEqual(130);
    expect(d.length).toBeLessThanOrEqual(165);
  });
});

describe('R-22 wording matches the EPA homeowner FAQ site-wide', () => {
  it('no page claims scarcity pricing or calls R-22 itself banned', () => {
    const pages = ['index.html', 'guides/index.html', 'guides/r22-refrigerant/index.html', 'guides/5000-rule/index.html', 'guides/signs-your-hvac-is-dying/index.html'];
    for (const rel of pages) {
      const html = fs.readFileSync(path.join(distDir, rel), 'utf-8');
      expect(html, rel).not.toMatch(/scarc/i);
      expect(html, rel).not.toContain('Banned Jan 1, 2020');
      expect(html, rel).not.toContain('virgin R-22');
    }
    const home = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
    expect(home).toContain('Production and import of new R-22 ended Jan 1, 2020');
  });
});
