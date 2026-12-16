// Home page. One figure on one month axis: the national chart on top, one band per department below.
// Depends on i18n.js and charts.js.

let DATA = null;
let FIG = null;

const I = () => DATA.isae;
const nat = () => I().units.bolivia;

function renderLead() {
  const a = latestAnnual(nat());
  document.getElementById('statement').innerHTML = statementHtml(nat(), T('place-bolivia'));
  document.getElementById('basis').innerHTML = basisHtml(nat(), I());

  const rows = [];
  const months = I().months, lastObs = I().last_observed_month;
  const g12 = nat().growth_12m[months.indexOf(lastObs)];
  if (a.projected > 0 && g12 != null) {
    rows.push([fmtPct(g12), T('r-12', { from: fmtMonth(addMonths(lastObs, -11)), to: fmtMonth(lastObs) })]);
  }
  if (a.growth_smoke != null) rows.push([fmtPct(a.growth_smoke), T('r-smoke', { year: a.year })]);
  const prev = nat().annual.length > 1 ? nat().annual[nat().annual.length - 2] : null;
  if (prev && prev.status === 'final') rows.push([fmtPct(prev.growth), T('r-prev', { year: prev.year })]);
  document.getElementById('readings').innerHTML = rows.map(r =>
    `<div class="reading"><dd>${r[0]}</dd><dt>${r[1]}</dt></div>`).join('');

  document.getElementById('updated').innerHTML = T('updated', {
    date: fmtDay(DATA.last_updated), through: fmtDay(DATA.data_through), month: fmtMonth(lastObs),
  });
}

function renderWhat() {
  const beta = fmtNum(I().elasticity.b, 3);
  document.getElementById('what-2').innerHTML = T('what-2', { beta });
  document.getElementById('what-3').innerHTML = T('what-3', { n: numWord(I().min_months) });
  document.getElementById('step-4').innerHTML = T('step-4', { beta });
  document.getElementById('step-5').innerHTML = T('step-5', { n: numWord(I().min_months) });
  document.getElementById('step-6').innerHTML = T('step-6', { month: fmtMonth(DATA.panel_last_month) });
  document.getElementById('fig-note').innerHTML = T('fig-note', { month: fmtMonth(DATA.panel_last_month) });
  document.getElementById('sources-data').innerHTML = T('sources-data', { year: DATA.data_through.slice(0, 4) });
}

function renderIndexChart() {
  const host = document.getElementById('chart-index');
  const plot = host.querySelector('.plot');
  const W = Math.floor(plot.getBoundingClientRect().width);
  if (W < 40) return;
  const u = nat();
  const i0 = u.isae.findIndex(v => v != null);
  const months = I().months.slice(i0);
  const cols = columns(months.length, W);
  const outside = window.matchMedia('(min-width: 46.01rem)').matches;
  drawYearAxis(host.querySelector('.plot-axis'), { months, cols, source: u.source.slice(i0) });
  drawIndex(plot, { values: u.isae.slice(i0), source: u.source.slice(i0), months, cols, H: 200, label: T('index-aria'), outside });
  FIG = Object.assign(FIG || {}, { index: { cols, i0 } });
}

function renderLegend() {
  const sw = [];
  for (let k = -4; k <= 4; k++) {
    const cut = k === 4 ? null : k < 0 ? -CUTS[-k - 1] : CUTS[k];
    const lab = cut == null ? '' : `<span>${fmtSigned(cut, 0) + (k === 3 ? pctSign() : '')}</span>`;
    sw.push(`<i class="k${k}">${lab}</i>`);
  }
  document.getElementById('legend').innerHTML =
    `<div class="scale"><span class="scale-cap">${T('legend-fall')}</span>` +
    `<span class="scale-swatches" aria-hidden="true">${sw.join('')}</span>` +
    `<span class="scale-cap">${T('legend-rise')}</span></div>` +
    `<ul class="keys">${legendKeys(true)}</ul>`;
}

function renderFigure() {
  const body = document.getElementById('fig-rows');
  const u = nat();
  const i0 = u.growth_12m.findIndex(v => v != null);
  const months = I().months.slice(i0);
  const year = I().year;

  let html =
    `<div class="fig-row is-axis"><div class="row-label"></div><div class="row-plot" id="plot-axis"></div>` +
    `<div class="row-value head">${T('head-year', { year })}</div></div>` +
    `<div class="fig-row is-national" data-id="bolivia"><div class="row-label"><strong>Bolivia</strong>` +
    `<span>${T('national-sub')}</span></div><div class="row-plot" id="plot-national"></div>` +
    `<div class="row-value">${fmtPct(latestAnnual(u).growth)}</div></div>`;
  I().order.forEach(id => {
    const d = I().units[id];
    html += `<div class="fig-row is-unit" data-id="${esc(id)}"><div class="row-label">` +
      `<a href="departamentos/${esc(id)}.html">${esc(d.name)}</a></div><div class="row-plot"></div>` +
      `<div class="row-value">${fmtPct(latestAnnual(d).growth)}</div></div>`;
  });
  body.innerHTML = html;

  const axisHost = document.getElementById('plot-axis');
  const W = Math.floor(axisHost.getBoundingClientRect().width);
  if (W < 40) return;
  const cols = columns(months.length, W);
  const narrow = W < 520;
  const stacked = !window.matchMedia('(min-width: 46.01rem)').matches; // labels sit above the plots
  const source = u.source.slice(i0);

  drawYearAxis(axisHost, { months, cols, source });
  drawGrowth(document.getElementById('plot-national'), {
    values: u.growth_12m.slice(i0), source, months, cols, H: narrow ? 190 : 260,
    marks: decemberMarks(u, months, true), label: T('fig-aria'), outside: !stacked,
  });
  body.querySelectorAll('.fig-row.is-unit').forEach(row => {
    const d = I().units[row.dataset.id];
    drawBand(row.querySelector('.row-plot'), {
      values: d.growth_12m.slice(i0), source: d.source.slice(i0), cols, H: narrow ? 18 : 26,
    });
  });
  FIG = Object.assign(FIG || {}, { cols, i0 });
}

// The hover layers are attached once. They read the current geometry from FIG.
function initHover() {
  const host = document.getElementById('fig-body');
  hoverLayer(host, {
    cols: () => FIG.cols,
    plotOf: ev => {
      const row = FIG && FIG.cols && ev.target.closest && ev.target.closest('.fig-row');
      return row ? row.querySelector('.row-plot') : null;
    },
    guideSpan: () => {
      const hb = host.getBoundingClientRect();
      const top = document.getElementById('plot-national').getBoundingClientRect().top - hb.top;
      return { top, height: hb.height - top };
    },
    html: (i, ev) => tipHtml(FIG.i0 + i, ev.target.closest('.fig-row')),
  });
  const hi = document.getElementById('chart-index');
  hoverLayer(hi, {
    cols: () => FIG.index.cols,
    plotOf: () => hi.querySelector('.plot'),
    html: i => {
      const gi = FIG.index.i0 + i;
      return tipHead(gi, nat()) + tipLine(T('tt-isae'), fmtSigned(nat().isae[gi]));
    },
  });
}

const tipLine = (label, v) => `<div class="tip-r"><span>${label}</span><b>${v}</b></div>`;
function tipHead(gi, unit) {
  const flag = { j: T('tt-proj'), l: T('tt-linked') }[unit.source[gi]];
  return `<div class="tip-h">${T('tt-12', { month: fmtMonth(I().months[gi]) })}${flag ? ` <span>${flag}</span>` : ''}</div>`;
}
function tipHtml(gi, row) {
  let out = tipHead(gi, nat()) + tipLine('Bolivia', fmtPct(nat().growth_12m[gi]));
  const id = row && row.dataset.id;
  if (id && id !== 'bolivia') {
    const d = I().units[id];
    out += tipLine(esc(d.name), fmtPct(d.growth_12m[gi]));
    if (d.min_days[gi] != null) out += `<div class="tip-f">${T('tt-days', { n: d.min_days[gi] })}</div>`;
  }
  return out;
}

function renderTable() {
  const years = nat().annual.map(a => a.year);
  const last = latestAnnual(nat());
  const head = `<th scope="col">${T('th-unit')}</th>` + years.map(y => `<th scope="col">${y}</th>`).join('') +
    (last.status === 'final' ? '' : `<th scope="col">${T('th-interval', { year: last.year })}</th>`);
  const row = (id, link) => {
    const u = I().units[id];
    const by = {};
    u.annual.forEach(a => { by[a.year] = a; });
    const name = link ? `<a href="departamentos/${esc(id)}.html">${esc(u.name)}</a>` : esc(u.name);
    const la = latestAnnual(u);
    return `<tr><th scope="row">${name}</th>` + years.map(y => `<td>${by[y] ? fmtSigned(by[y].growth) : T('na')}</td>`).join('') +
      (last.status === 'final' ? '' : `<td>${fmtSigned(la.lo)} ${getLang() === 'es' ? 'a' : 'to'} ${fmtSigned(la.hi)}</td>`) + `</tr>`;
  };
  const caption = T('table-caption') + (last.status === 'final' ? '' : ' ' + T('table-prelim', { year: last.year, n: numWord(last.observed) }));
  document.getElementById('table-host').innerHTML =
    `<table><caption>${caption}</caption><thead><tr>${head}</tr></thead><tbody>` +
    row('bolivia', false) + I().order.map(id => row(id, true)).join('') + `</tbody></table>`;
}

function downloadAll() {
  const rows = [['month', 'unit', 'isae', 'growth_12m_percent', 'source']];
  ['bolivia'].concat(I().order).forEach(id => {
    const u = I().units[id];
    I().months.forEach((mo, i) => {
      if (u.isae[i] == null && u.growth_12m[i] == null) return;
      rows.push([mo, id, u.isae[i], u.growth_12m[i], { p: 'paper_panel', l: 'linked', j: 'projected' }[u.source[i]] || '']);
    });
  });
  downloadCSV('isae_bolivia.csv', rows);
}

function renderAll() {
  if (!DATA) return;
  renderLead();
  renderWhat();
  renderIndexChart();
  renderLegend();
  renderFigure();
  renderTable();
}

window.onLangChange = renderAll;

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('csv-all').addEventListener('click', downloadAll);
  try {
    DATA = await loadData('data/dashboard.json');
    renderAll();
    initHover();
    onResize(document.getElementById('fig-body'), () => { renderFigure(); renderIndexChart(); });
  } catch (e) {
    showLoadError(document.getElementById('statement'), e);
  }
});
