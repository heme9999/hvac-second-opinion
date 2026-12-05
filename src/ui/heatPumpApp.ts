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
  const systemType: HeatPumpSystemType | null =
    type === 'ducted' || type === 'ductless' || type === 'geothermal' ? type : null;
  const bandName = systemType === 'ductless' ? 'hpZones' : 'hpTons';
  const duct = checked(form, 'hpDuct');
  const ductwork: DuctworkChoice | null =
    duct === 'reuse' || duct === 'modify' || duct === 'new' ? duct : null;
  const yn = (name: string): YesNoUnsure => {
    const v = checked(form, name);
    return v === 'yes' || v === 'unsure' ? v : 'no';
  };
  const quoteEl = form.querySelector<HTMLInputElement>('#hp-quote');

  return {
    systemType,
    bandId: checked(form, bandName),
    ductwork,
    panelUpgrade: yn('hpPanel'),
    backupHeat: yn('hpBackup'),
    coldClimate: checked(form, 'hpCold') === 'yes',
    quote: quoteEl ? parseWholeDollarInput(quoteEl.value) : null,
  };
}

function money(n: number | null): string {
  return n === null ? 'Pending source' : formatDollars(n);
}

export function renderHeatPumpEstimate(est: HeatPumpEstimate): string {
  if (est.status === 'incomplete') {
    return `<div class="placeholder-state"><p class="placeholder-lead">Choose a system type, size, and duct situation to build your estimate sheet.</p></div>`;
  }

  const rows = est.lines
    .map(
      (l) => `<tr>
        <th scope="row">${escapeHtml(l.label)}${l.kind === 'possible' ? ' <span class="field-note">(possible — you answered “not sure”)</span>' : ''}</th>
        <td class="tabular">${money(l.low)} – ${money(l.high)}</td>
        <td>${l.verified ? escapeHtml(l.sourceName ?? '') : 'Not yet verified'}</td>
      </tr>`,
    )
    .join('');

  const header =
    est.status === 'ready'
      ? `<p class="sheet-kicker">Reference range</p>
         <p class="total-figure tabular">${money(est.low)} – ${money(est.high)}</p>`
      : `<p><span class="verdict-badge verdict-pending">Range pending source check</span></p>
         <p class="verdict-detail">We only show a dollar range once every line is traced to a named, dated source. Still pending: ${est.pendingLabels.map(escapeHtml).join('; ')}.</p>`;

  const quote = est.quoteNote ? `<p class="stay-callout">${escapeHtml(est.quoteNote)}</p>` : '';
  const questions = est.questions.map((q) => `<li>${escapeHtml(q)}</li>`).join('');

  return `${header}
    <div class="table-wrapper"><table class="estimate-table">
      <caption>Estimate lines</caption>
      <thead><tr><th scope="col">Line</th><th scope="col">Range</th><th scope="col">Source</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    ${quote}
    <div class="questions-box"><h3>Ask your installer</h3><ol>${questions}</ol></div>`;
}

export function initHeatPumpApp(): void {
  const form = document.querySelector<HTMLFormElement>('#hp-form');
  const out = document.querySelector<HTMLElement>('#hp-result');
  if (!form || !out) return;

  const tonsGroup = form.querySelector<HTMLElement>('#hp-tons-group');
  const zonesGroup = form.querySelector<HTMLElement>('#hp-zones-group');
  const ductGroup = form.querySelector<HTMLElement>('#hp-duct-group');

  const update = (): void => {
    const inputs = readHeatPumpInputs(form);
    const ductless = inputs.systemType === 'ductless';
    if (tonsGroup) tonsGroup.hidden = ductless;
    if (zonesGroup) zonesGroup.hidden = !ductless;
    if (ductGroup) ductGroup.hidden = ductless;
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
