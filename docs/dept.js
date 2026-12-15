// Department page. Depends on i18n.js and charts.js. The page sets window.UNIT_ID.

let DATA = null;
let UNIT = null;
const GEO = {};

const I = () => DATA.isae;

function unitId() {
  if (typeof window.UNIT_ID === 'string' && window.UNIT_ID) return window.UNIT_ID;
  return new URL(window.location.href).searchParams.get('id') || '';
}

function renderLead() {
  const a = latestAnnual(UNIT);
  document.title = UNIT.name + ', ISAE Bolivia';
  document.getElementById('statement').innerHTML = statementHtml(UNIT, T('place-dept', { name: esc(UNIT.name) }));
  document.getElementById('basis').innerHTML = basisHtml(UNIT, I());

  const rows = [];
  const months = I().months, lastObs = I().last_observed_month;
  const g12 = UNIT.growth_12m[months.indexOf(lastObs)];
  if (a.projected > 0 && g12 != null) {
    rows.push([fmtPct(g12), T('r-12', { from: fmtMonth(addMonths(lastObs, -11)), to: fmtMonth(lastObs) })]);
  }
  if (a.growth_smoke != null) rows.push([fmtPct(a.growth_smoke), T('r-smoke', { year: a.year })]);
  const prev = UNIT.annual.length > 1 ? UNIT.annual[UNIT.annual.length - 2] : null;
  if (prev && prev.status === 'final') rows.push([fmtPct(prev.growth), T('r-prev', { year: prev.year })]);
  document.getElementById('readings').innerHTML = rows.map(r =>
    `<div class="reading"><dd>${r[0]}</dd><dt>${r[1]}</dt></div>`).join('');

  const cities = UNIT.cities.map(c => esc(c.name) + (UNIT.cities.length > 1 ? ' ' + fmtPctAbs(c.share * 100, 0) : '')).join(', ');
  document.getElementById('facts').innerHTML = [
    [T('f-cities'), cities],
    [T('f-weight'), fmtPctAbs(UNIT.weight * 100, 0)],
  ].map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('');

  // the two departments whose urban areas serve as the smoke gauge of the paper
  const note = document.getElementById('smoke-note');
  const gauge = ['beni', 'pando'].includes(unitId());
  note.hidden = !gauge;
  if (gauge) note.innerHTML = T('smoke-note');

  document.getElementById('updated').innerHTML = T('updated', {
    date: fmtDay(DATA.last_updated), through: fmtDay(DATA.data_through), month: fmtMonth(lastObs),
  });
  document.getElementById('keys-growth').innerHTML = legendKeys(true);
}

function renderCharts() {
  const outside = window.matchMedia('(min-width: 46.01rem)').matches; // a left gutter holds the tick labels
  const width = host => Math.floor(host.querySelector('.plot').getBoundingClientRect().width);

  const hostG = document.getElementById('chart-growth');
  const Wg = width(hostG);
  if (Wg < 40) return;
  const i0 = UNIT.growth_12m.findIndex(v => v != null);
  const monthsG = I().months.slice(i0);
  const colsG = columns(monthsG.length, Wg);
  drawYearAxis(hostG.querySelector('.plot-axis'), { months: monthsG, cols: colsG, source: UNIT.source.slice(i0) });
  drawGrowth(hostG.querySelector('.plot'), {
    values: UNIT.growth_12m.slice(i0), source: UNIT.source.slice(i0), months: monthsG, cols: colsG,
    H: Wg < 520 ? 210 : 290, marks: decemberMarks(UNIT, monthsG, true), label: T('c-growth-aria'), outside,
  });
  GEO.growth = { cols: colsG, i0 };

  const hostI = document.getElementById('chart-index');
  const j0 = UNIT.isae.findIndex(v => v != null);
  const monthsI = I().months.slice(j0);
  const colsI = columns(monthsI.length, width(hostI));
  drawYearAxis(hostI.querySelector('.plot-axis'), { months: monthsI, cols: colsI, source: UNIT.source.slice(j0) });
  drawIndex(hostI.querySelector('.plot'), {
    values: UNIT.isae.slice(j0), source: UNIT.source.slice(j0), months: monthsI, cols: colsI, H: 220, label: T('index-aria'), outside,
  });
  GEO.index = { cols: colsI, i0: j0 };
}

function initHover() {
  const line = (label, v) => `<div class="tip-r"><span>${label}</span><b>${v}</b></div>`;
  const head = gi => {
    const flag = { j: T('tt-proj'), l: T('tt-linked') }[UNIT.source[gi]];
    return `<div class="tip-h">${T('tt-12', { month: fmtMonth(I().months[gi]) })}${flag ? ` <span>${flag}</span>` : ''}</div>`;
  };
  const days = gi => (UNIT.min_days[gi] != null ? `<div class="tip-f">${T('tt-days', { n: UNIT.min_days[gi] })}</div>` : '');
  const hg = document.getElementById('chart-growth');
  hoverLayer(hg, {
    cols: () => GEO.growth.cols, plotOf: () => hg.querySelector('.plot'),
    html: i => { const gi = GEO.growth.i0 + i; return head(gi) + line(T('tt-growth'), fmtPct(UNIT.growth_12m[gi])) + days(gi); },
  });
  const hi = document.getElementById('chart-index');
  hoverLayer(hi, {
    cols: () => GEO.index.cols, plotOf: () => hi.querySelector('.plot'),
    html: i => { const gi = GEO.index.i0 + i; return head(gi) + line(T('tt-isae'), fmtSigned(UNIT.isae[gi])) + days(gi); },
  });
}

function renderTables() {
  const hasSmoke = UNIT.annual.some(a => a.growth_smoke != null);
  const range = (lo, hi) => `${fmtSigned(lo)} ${getLang() === 'es' ? 'a' : 'to'} ${fmtSigned(hi)}`;
  let head = ['ta-year', 'ta-growth', 'ta-interval'].concat(hasSmoke ? ['ta-smoke'] : [], ['ta-months', 'ta-status'])
    .map(k => `<th scope="col">${T(k)}</th>`).join('');
  let body = '';
  UNIT.annual.slice().reverse().forEach(a => {
    const prelim = a.status !== 'final';
    body += `<tr><th scope="row">${a.year}</th><td>${fmtPct(a.growth)}</td>` +
      `<td>${prelim ? range(a.lo, a.hi) : ''}</td>` +
      (hasSmoke ? `<td>${a.growth_smoke == null ? '' : fmtPct(a.growth_smoke)}</td>` : '') +
      `<td>${a.observed}</td><td>${T('st-' + a.status)}</td></tr>`;
  });
  document.getElementById('annual-host').innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;

  const months = I().months, n = months.length;
  head = ['tb-month', 'tb-isae', 'tb-growth', 'tb-days', 'tb-source'].map(k => `<th scope="col">${T(k)}</th>`).join('');
  body = '';
  for (let i = n - 1; i >= Math.max(0, n - 24); i--) {
    if (UNIT.isae[i] == null) continue;
    body += `<tr><th scope="row">${capFirst(fmtMonth(months[i]))}</th><td>${fmtSigned(UNIT.isae[i])}</td>` +
      `<td>${fmtPct(UNIT.growth_12m[i])}</td><td>${UNIT.min_days[i] == null ? '' : UNIT.min_days[i]}</td>` +
      `<td>${T('src-' + UNIT.source[i])}</td></tr>`;
  }
  document.getElementById('monthly-host').innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function renderOthers() {
  const year = I().year;
  document.getElementById('others').innerHTML = I().order.filter(id => I().units[id] !== UNIT).map(id => {
    const u = I().units[id];
    return `<li><a href="${esc(id)}.html">${esc(u.name)}</a> <span>${fmtPct(latestAnnual(u).growth)}</span></li>`;
  }).join('');
  document.getElementById('others-title').innerHTML = T('others') + ', ' + T('head-year', { year }).toLowerCase();
}

function downloadUnit() {
  const rows = [['month', 'isae', 'growth_12m_percent', 'min_valid_days', 'source']];
  I().months.forEach((mo, i) => {
    if (UNIT.isae[i] == null && UNIT.growth_12m[i] == null) return;
    rows.push([mo, UNIT.isae[i], UNIT.growth_12m[i], UNIT.min_days[i], { p: 'paper_panel', l: 'linked', j: 'projected' }[UNIT.source[i]] || '']);
  });
  downloadCSV('isae_' + unitId() + '.csv', rows);
}

function renderAll() {
  if (!UNIT) return;
  renderLead();
  renderCharts();
  renderTables();
  renderOthers();
}

window.onLangChange = renderAll;

document.addEventListener('DOMContentLoaded', async () => {
  const h1 = document.getElementById('statement');
  try {
    DATA = await loadData('../data/dashboard.json');
    UNIT = I().units[unitId()];
    if (!UNIT || unitId() === 'bolivia') { UNIT = null; h1.textContent = T('unknown-unit'); return; }
    renderAll();
    initHover();
    document.getElementById('csv-dl').addEventListener('click', downloadUnit);
    onResize(document.getElementById('chart-growth'), renderCharts);
  } catch (e) {
    showLoadError(h1, e);
  }
});
