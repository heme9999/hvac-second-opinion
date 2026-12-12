import { formatDollars } from '../engine/calculate';
import type { CalculationResult, CheckResult } from '../engine/types';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface RenderTargets {
  worksheetEl: HTMLElement;
  mobileStickyVerdictEl: HTMLElement | null;
  mobileStickyMetaEl: HTMLElement | null;
  mobileDrawerBodyEl: HTMLElement | null;
}

function checkStatusHtml(check: CheckResult, compact = false): string {
  if (check.pending) return `<span class="check-status check-pending">${compact ? 'PENDING' : '… PENDING'}</span>`;
  if (check.fired) return `<span class="check-status check-fired">${compact ? 'FIRED' : '▲ FIRED'}</span>`;
  return `<span class="check-status check-clear">${compact ? 'CLEAR' : '○ NOT FIRED'}</span>`;
}

function totalsHtml(result: CalculationResult, compact: boolean): string {
  if (!result.hasReplacementQuote) {
    return `<p class="field-note"${compact ? ' style="margin-bottom: 0.75rem;"' : ''}><strong>Repair-side total over your stay:</strong> <span class="tabular">${formatDollars(result.repairTotal)}</span>. Add a written replacement quote to compare it against replacing.</p>`;
  }
  const labels = compact
    ? ['Repair Total', 'Replace Total', 'Net Difference']
    : [
        'Repair Holding Total',
        'Replace Net Total',
        result.cheaperOption === 'replace' ? 'Replace Saves' : result.cheaperOption === 'repair' ? 'Repair Saves' : 'Difference',
      ];
  return `<div class="totals-compare"${compact ? ' style="margin-bottom: 0.75rem;"' : ' aria-label="Holding cost comparison"'}>
      <div class="total-cell"><span class="total-label">${labels[0]}</span><strong class="total-figure tabular">${formatDollars(result.repairTotal)}</strong></div>
      <div class="total-cell"><span class="total-label">${labels[1]}</span><strong class="total-figure tabular">${formatDollars(result.replacementTotal)}</strong></div>
      <div class="total-cell"><span class="total-label">${labels[2]}</span><strong class="total-figure accent tabular">${formatDollars(result.differenceDollars)}</strong></div>
    </div>`;
}

function getVerdictBadgeClass(verdict: CalculationResult['verdict']): string {
  if (verdict === 'replace') return 'verdict-badge verdict-replace';
  if (verdict === 'repair') return 'verdict-badge verdict-repair';
  if (verdict === 'borderline') return 'verdict-badge verdict-borderline';
  if (verdict === 'safety') return 'verdict-badge verdict-replace';
  return 'verdict-badge verdict-pending';
}

function getVerdictTagText(verdict: CalculationResult['verdict']): string {
  if (verdict === 'replace') return 'REPLACE';
  if (verdict === 'repair') return 'REPAIR';
  if (verdict === 'borderline') return 'BORDERLINE';
  if (verdict === 'safety') return 'SAFETY';
  if (verdict === 'partial') return 'PARTIAL';
  return 'PENDING';
}

export function renderCalculationResult(
  result: CalculationResult,
  targets: RenderTargets,
): void {
  const {
    worksheetEl,
    mobileStickyVerdictEl,
    mobileStickyMetaEl,
    mobileDrawerBodyEl,
  } = targets;

  // Update mobile sticky bar & drawer
  if (mobileStickyVerdictEl && mobileStickyMetaEl && mobileDrawerBodyEl) {
    if (!result.ready) {
      mobileStickyVerdictEl.textContent = 'Awaiting Inputs';
      mobileStickyMetaEl.textContent = 'Enter a repair quote and system age to run the checks';
      mobileDrawerBodyEl.innerHTML = `
        <p class="field-note" style="margin-bottom: 0.75rem;">
          Enter your repair quote and system age (plus refrigerant for AC, heat pump, or dual-fuel systems) to see the checks here. A replacement quote is optional and unlocks Checks B and D.
        </p>
        <a href="#calc-worksheet" class="btn btn-secondary" style="width: 100%;">Go to Quote Sheet</a>
      `;
    } else {
      mobileStickyVerdictEl.textContent = result.verdictHeadline;
      mobileStickyMetaEl.textContent = !result.hasReplacementQuote
        ? 'Add a replacement quote to unlock Checks B & D · Tap for details'
        : result.cheaperOption === 'even'
          ? `Net ${formatDollars(result.repairTotal)} even`
          : `${result.cheaperOption === 'replace' ? 'Replace' : 'Repair'} saves ${formatDollars(result.differenceDollars)} · Tap for breakdown`;

      const mobileChecksHtml = result.checks
        .map(
          (check) => `
          <div class="mobile-check-row">
            ${checkStatusHtml(check, true)}
            <div>
              <strong>Check ${check.id}:</strong>
              <span class="tabular">${escapeHtml(check.arithmetic)}</span>
            </div>
          </div>`,
        )
        .join('');

      const ageNoteMobileHtml = result.ageWarningNote
        ? `<div class="stay-callout" role="note" style="margin-bottom: 0.75rem;">
             <strong>Age 0 Warranty &amp; Input Check:</strong> ${escapeHtml(result.ageWarningNote)}
           </div>`
        : '';

      const horizonNoteMobileHtml = result.horizonAgeNote
        ? `<div class="stay-callout" role="note" style="margin-bottom: 0.75rem;">
             <strong>End-of-Stay Age Horizon:</strong> ${escapeHtml(result.horizonAgeNote)}
           </div>`
        : '';

      const safetyMobileHtml = result.safetyNote
        ? `<div class="stay-callout" role="alert" style="margin-bottom: 0.75rem;"><strong>Safety:</strong> ${escapeHtml(result.safetyNote)}</div>`
        : '';

      mobileDrawerBodyEl.innerHTML = `
        ${safetyMobileHtml}
        ${totalsHtml(result, true)}
        ${ageNoteMobileHtml}
        ${horizonNoteMobileHtml}
        <p class="field-note" style="margin-bottom: 0.75rem;">${escapeHtml(result.firedChecksSummary)}</p>
        <div class="mobile-checks-list">${mobileChecksHtml}</div>
        <p class="field-note" style="margin-top: 0.75rem;">${escapeHtml(result.flipExplanation)}</p>
        <a href="#results-sheet" class="btn btn-primary" style="width: 100%; margin-top: 0.75rem;">Jump to Full Worksheet</a>
      `;
    }
  }

  // Placeholder state before user enters required values
  if (!result.ready) {
    worksheetEl.innerHTML = `
      <div class="sheet-header">
        <div>
          <span class="sheet-kicker">ESTIMATE WORKSHEET</span>
          <h2 class="sheet-title">Second Opinion Audit</h2>
        </div>
        <span class="${getVerdictBadgeClass('incomplete')}">${getVerdictTagText('incomplete')}</span>
      </div>

      <div class="placeholder-state">
        <p class="placeholder-lead">
          Pick your <strong>equipment type</strong>, then enter your <strong>repair quote</strong> and <strong>system age</strong> (plus <strong>refrigerant</strong> for AC, heat pump, or dual-fuel systems) to generate a line-by-line decision sheet. A <strong>replacement quote</strong> is optional and unlocks Checks B and D.
        </p>
        <p class="field-note">
          Or tap one of the sample cases above the form to see how the four checks behave.
        </p>
      </div>

      <div class="checks-preview" aria-label="Checks that will run">
        <h3>4 Checks That Will Run Automatically</h3>
        <table class="estimate-table">
          <thead>
            <tr>
              <th>Check</th>
              <th>Rule</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Check A</th>
              <td>$5,000 rule (age × repair quote)</td>
              <td class="tabular">— Waiting</td>
            </tr>
            <tr>
              <th scope="row">Check B</th>
              <td>50% rule (repair ÷ replacement quote)</td>
              <td class="tabular">— Waiting</td>
            </tr>
            <tr>
              <th scope="row">Check C</th>
              <td>Hard flag (R-22 over 12 years, or a furnace safety finding)</td>
              <td class="tabular">— Waiting</td>
            </tr>
            <tr>
              <th scope="row">Check D</th>
              <td>Holding-cost comparison over your stay horizon</td>
              <td class="tabular">— Waiting</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
    return;
  }

  const checksRowsHtml = result.checks
    .map(
      (check) => `
      <tr class="${check.fired ? 'row-fired' : ''}">
        <th scope="row">
          <div class="check-name">${escapeHtml(check.title)}</div>
          <div class="check-why">${escapeHtml(check.explanation)}</div>
        </th>
        <td data-label="Status">
          ${checkStatusHtml(check)}
        </td>
        <td data-label="Arithmetic" class="tabular arithmetic-cell">
          ${escapeHtml(check.arithmetic)}
        </td>
      </tr>`,
    )
    .join('');

  const questionsHtml = result.contractorQuestions
    .map((q) => `<li>${escapeHtml(q)}</li>`)
    .join('');

  const stayNoteHtml = result.stayHorizonNote
    ? `<div class="stay-callout" role="note">
         <strong>Short Stay Horizon:</strong> ${escapeHtml(result.stayHorizonNote)}
       </div>`
    : '';

  const ageNoteHtml = result.ageWarningNote
    ? `<div class="stay-callout" role="note">
         <strong>Age 0 Warranty &amp; Input Check:</strong> ${escapeHtml(result.ageWarningNote)}
       </div>`
    : '';

  const horizonNoteHtml = result.horizonAgeNote
    ? `<div class="stay-callout" role="note">
         <strong>End-of-Stay Age Horizon:</strong> ${escapeHtml(result.horizonAgeNote)}
       </div>`
    : '';

  const safetyNoteHtml = result.safetyNote
    ? `<div class="stay-callout" role="alert">
         <strong>Safety:</strong> ${escapeHtml(result.safetyNote)}
       </div>`
    : '';

  const refrigerantNoteHtml = result.refrigerantNote
    ? `<div class="stay-callout" role="note">
         <strong>Refrigerant Note:</strong> ${escapeHtml(result.refrigerantNote)}
       </div>`
    : '';

  const guidesHtml =
    result.relatedGuides.length > 0
      ? `<div class="questions-box">
           <h3>Read Next</h3>
           <ul>${result.relatedGuides
             .map((g) => `<li><a href="${escapeHtml(g.href)}">${escapeHtml(g.label)} →</a></li>`)
             .join('')}</ul>
         </div>`
      : '';

  const estimateDisclosureHtml = result.checkDEstimateNote
    ? `<div class="estimate-disclosure" role="note">
         <strong>Check D Estimate Disclosure:</strong> ${escapeHtml(result.checkDEstimateNote)}
       </div>`
    : '';

  worksheetEl.innerHTML = `
    <div class="sheet-header">
      <div>
        <span class="sheet-kicker">ESTIMATE WORKSHEET</span>
        <h2 class="sheet-title">${escapeHtml(result.verdictHeadline)}</h2>
      </div>
      <span class="${getVerdictBadgeClass(result.verdict)}">${getVerdictTagText(result.verdict)}</span>
    </div>

    <p class="verdict-detail">${escapeHtml(result.verdictDetail)}</p>
    <p class="fired-summary"><strong>Check Summary:</strong> ${escapeHtml(result.firedChecksSummary)}</p>

    ${safetyNoteHtml}
    ${ageNoteHtml}
    ${refrigerantNoteHtml}
    ${stayNoteHtml}
    ${horizonNoteHtml}
    ${estimateDisclosureHtml}

    ${totalsHtml(result, false)}

    <h3>Line-by-Line Audit (All 4 Checks)</h3>
    <div tabindex="0" role="region" aria-label="Four calculation checks" class="table-wrapper">
      <table class="estimate-table audit-table">
        <thead>
          <tr>
            <th>Check</th>
            <th>Outcome</th>
            <th>Exact Arithmetic</th>
          </tr>
        </thead>
        <tbody>
          ${checksRowsHtml}
        </tbody>
      </table>
    </div>

    <div class="flip-box">
      <h3>What Would Flip This Answer</h3>
      <p class="tabular" style="margin-bottom: 0;">${escapeHtml(result.flipExplanation)}</p>
    </div>

    <div class="questions-box">
      <h3>3 Questions to Ask Your Contractor</h3>
      <ol>${questionsHtml}</ol>
    </div>

    ${guidesHtml}
  `;
}
