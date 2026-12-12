import type { HeatPumpSystemType } from '../config/heatPumpCosts';
import { formatDollars } from '../engine/calculate';
import {
  estimateHeatPumpCost,
  type DuctworkChoice,
  type HeatPumpEstimate,
  type HeatPumpInputs,
  type YesNoUnsure,
} from '../engine/heatPump';
import { parseWholeDollarInput } from './validate';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function checked(form: HTMLFormElement, name: string): string | null {
  return form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? null;
}

export function readHeatPumpInputs(form: HTMLFormElement): HeatPumpInputs {
  const type = checked(form, 'hpType');
  const systemType: HeatPumpSystemType | null = type === 'ducted' || type === 'ductless' ? type : null;
  const duct = checked(form, 'hpDuct');
  const ductwork: DuctworkChoice | null = duct === 'reuse' || duct === 'new' ? duct : null;
  const yn = (name: string): YesNoUnsure => {
    const v = checked(form, name);
    return v === 'yes' || v === 'unsure' ? v : 'no';
  };
  const quoteEl = form.querySelector<HTMLInputElement>('#hp-quote');

  return {
    systemType,
    bandId: checked(form, 'hpTons'),
    ductwork,
    panelUpgrade: yn('hpPanel'),
    backupHeat: yn('hpBackup'),
    coldClimate: checked(form, 'hpCold') === 'yes',
    quote: quoteEl ? parseWholeDollarInput(quoteEl.value) : null,
  };
}

function range(low: number, high: number): string {
  return `${formatDollars(low)} – ${formatDollars(high)}`;
}

export function renderHeatPumpEstimate(est: HeatPumpEstimate): string {
  if (est.status === 'incomplete') {
    return `<div class="placeholder-state"><p class="placeholder-lead">Choose a system type. For a ducted system, also pick its size and whether the ducts will be reused or replaced.</p></div>`;
  }

  let header: string;
  let body: string;
  if (est.status === 'range') {
    header = `<p class="sheet-kicker">Reference range</p>
      <p class="total-figure tabular">${range(est.low, est.high)}</p>`;
    const rows = est.lines
      .map(
        (l) => `<tr>
          <th scope="row">${escapeHtml(l.label)}</th>
          <td class="tabular">${range(l.low, l.high)}</td>
          <td>${escapeHtml(l.sourceName)}</td>
        </tr>`,
      )
      .join('');
    body = `<div class="table-wrapper"><table class="estimate-table">
        <caption>Estimate lines</caption>
        <thead><tr><th scope="col">Line</th><th scope="col">Range</th><th scope="col">Source</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>`;
  } else {
    header = `<p class="sheet-kicker">Average ductless quote</p>
      <p class="total-figure tabular">${formatDollars(est.average)}</p>`;
    body = `<p class="field-note">${escapeHtml(est.sampleNote)} Source: <a href="${escapeHtml(est.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(est.sourceName)}</a>.</p>`;
  }

  const notIncluded =
    est.notIncluded.length > 0
      ? `<div class="stay-callout"><strong>Not included in this figure:</strong> ${est.notIncluded.map(escapeHtml).join('; ')}. Ask for each to be priced as its own line on the quote.</div>`
      : '';
  const quote = est.quoteNote ? `<p class="stay-callout">${escapeHtml(est.quoteNote)}</p>` : '';
  const questions = est.questions.map((q) => `<li>${escapeHtml(q)}</li>`).join('');

  return `${header}
    ${body}
    ${notIncluded}
    ${quote}
    <div class="questions-box"><h3>Ask your installer</h3><ol>${questions}</ol></div>`;
}

export function initHeatPumpApp(): void {
  const form = document.querySelector<HTMLFormElement>('#hp-form');
  const out = document.querySelector<HTMLElement>('#hp-result');
  if (!form || !out) return;

  const ductedGroups = Array.from(form.querySelectorAll<HTMLElement>('[data-ducted-only]'));

  const update = (): void => {
    const inputs = readHeatPumpInputs(form);
    const ductless = inputs.systemType === 'ductless';
    for (const g of ductedGroups) g.hidden = ductless;
    out.innerHTML = renderHeatPumpEstimate(estimateHeatPumpCost(inputs));
  };

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    update();
  });
  update();
}
