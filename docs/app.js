// Home page. One figure on one month axis: the national chart on top, one band per city below.
// Depends on i18n.js and charts.js.

let DATA = null;
let MODE = '12';
let FIG = null;

const cityIds = () => Object.keys(DATA.metros).sort((a, b) => DATA.metros[b].weight - DATA.metros[a].weight);

// log changes for the selected window
function modeSeries(s, mode) {
  if (mode === '12') return s.trailing_yoy;
  if (mode === '3') return rollMean(s.yoy, 3);
  return s.yoy;
}
function lowFlags(s, mode) {
  const low = (s.n_days || []).map(n => n != null && n < DATA.low_coverage_days);
  if (mode === '1') return low;
  if (mode === '3') return low.map((_, i) => low[i] || low[i - 1] || low[i - 2] || false);
  return low.map(() => false);
}

function renderStatement() {
  const n = DATA.national;
  const p = toPct(n.trailing_yoy);
  const month = fmtMonth(n.trailing_yoy_date);
  const place = T('place-national');
  const rounded = Number(Math.abs(p).toFixed(1));
  document.getElementById('statement').innerHTML = rounded === 0
    ? T('statement-flat', { month, place })
    : T('statement', { month, place, value: fmtPctAbs(p), dir: T(p < 0 ? 'lower' : 'higher') });
}

function renderReadings() {
  const n = DATA.national, total = Object.keys(DATA.metros).length;
  const rows = [];
  let note = '';
  if (n.n_low_coverage === 1) note = T('r-month-low-1', { total, days: DATA.low_coverage_days });
  else if (n.n_low_coverage > 1) note = T('r-month-low', { n: n.n_low_coverage, total, days: DATA.low_coverage_days });
  rows.push([fmtPct(toPct(n.yoy)), capFirst(T('r-month', { month: fmtMonth(n.yoy_date), prev: fmtMonth(prevYear(n.yoy_date)) })), note]);
  if (n.yoy_28d != null) {
    rows.push([fmtPct(toPct(n.yoy_28d)), T('r-28', { date: fmtDay(n.yoy_28d_end) }), T('r-28-cities', { n: n.yoy_28d_cities, total })]);
  }
  document.getElementById('readings').innerHTML = rows.map(r =>
    `<div class="reading"><dd>${r[0]}</dd><dt>${r[1]}${r[2] ? ` <span class="reading-note">${r[2]}</span>` : ''}</dt></div>`).join('');
}

function renderLegend() {
  const cuts = CUTS[MODE];
  const sw = [];
  for (let k = -4; k <= 4; k++) {
    // the label under the right edge of each swatch is the limit between two classes
    const cut = k === 4 ? null : k < 0 ? -cuts[-k - 1] : cuts[k];
    const lab = cut == null ? '' : `<span>${(cut < 0 ? '\u2212' : '+') + fmtNum(cut, cut % 1 ? 1 : 0) + (k === 3 ? pctSign() : '')}</span>`;
    sw.push(`<i class="k${k}">${lab}</i>`);
  }
  const keys = [
    `<li><svg width="22" height="12" aria-hidden="true"><rect x="1" y="4" width="4" height="8" class="bar neg"/><rect x="7" y="1" width="4" height="11" class="bar neg"/><rect x="13" y="6" width="4" height="6" class="bar pos"/></svg>${T('key-bars')}</li>`,
    `<li><svg width="22" height="12" aria-hidden="true"><path d="M1,9 L8,4 L14,7 L21,3" class="line"/></svg>${T('key-line')}</li>`,
    `<li><svg width="22" height="12" aria-hidden="true"><path d="M2.5,10 V5.5 H19.5 V10" class="bracket"/></svg>${T('key-linked')}</li>`,
  ];
  if (MODE !== '12') {
    keys.push(`<li><svg width="22" height="12" aria-hidden="true"><rect width="22" height="12" class="cell k-2"/><rect width="22" height="12" class="cell-low"/></svg>${T('key-low', { days: DATA.low_coverage_days })}</li>`);
  }
  document.getElementById('legend').innerHTML =
    `<div class="scale"><span class="scale-cap">${T('legend-less')}</span>` +
    `<span class="scale-swatches" aria-hidden="true">${sw.join('')}</span>` +
    `<span class="scale-cap">${T('legend-more')}</span><span class="scale-unit">%</span></div>` +
    `<ul class="keys">${keys.join('')}</ul>`;
}

function renderFigure() {
  const body = document.getElementById('fig-rows');
  const nat = DATA.national.series;
  const i0 = nat.yoy.findIndex(v => v != null);
  const months = DATA.months.slice(i0);
  const ids = cityIds();
  const head = T('head-' + MODE, { month: fmtMonth(DATA.last_month, true) });

  const natMode = modeSeries(nat, MODE);
  let html =
    `<div class="fig-row is-axis"><div class="row-label"></div><div class="row-plot" id="plot-axis"></div>` +
    `<div class="row-value head">${head}</div></div>` +
    `<div class="fig-row is-national" data-id=""><div class="row-label"><strong>${T('national-name')}</strong>` +
    `<span>${T('national-sub')}</span></div><div class="row-plot" id="plot-national"></div>` +
    `<div class="row-value">${fmtPct(toPct(natMode[natMode.length - 1]))}</div></div>`;
  ids.forEach(id => {
    const m = DATA.metros[id], s = modeSeries(m.series, MODE);
    const li = lastValid(s);
    html += `<div class="fig-row is-city" data-id="${esc(id)}"><div class="row-label">` +
      `<a href="metros/${esc(id)}.html">${esc(m.name)}</a></div><div class="row-plot"></div>` +
      `<div class="row-value">${li === s.length - 1 ? fmtPct(toPct(s[li])) : T('na')}</div></div>`;
  });
  body.innerHTML = html;

  const axisHost = document.getElementById('plot-axis');
  const W = Math.floor(axisHost.getBoundingClientRect().width);
  if (W < 40) return;
  const cols = columns(months.length, W);
  const narrow = W < 520;
  const stacked = !window.matchMedia('(min-width: 46.01rem)').matches; // labels sit above the plots
  const source = nat.source.slice(i0);
  const firstLinked = source.indexOf('l');

  drawYearAxis(axisHost, { months, cols, linkedFrom: firstLinked >= 0 ? firstLinked : null });
  const gasMonth = (DATA.gasolinazo_date || '').slice(0, 7);
  drawChange(document.getElementById('plot-national'), {
    bars: nat.yoy.slice(i0),
    line: nat.trailing_yoy.slice(i0),
    source, cols, H: narrow ? 176 : 250, label: T('fig-aria'), outside: !stacked,
    marker: { index: months.indexOf(gasMonth), label: 'gasolinazo' },
  });
  body.querySelectorAll('.fig-row.is-city').forEach(row => {
    const s = DATA.metros[row.dataset.id].series;
    drawBand(row.querySelector('.row-plot'), {
      values: modeSeries(s, MODE).slice(i0).map(toPct),
      low: lowFlags(s, MODE).slice(i0),
      cuts: CUTS[MODE], cols, H: narrow ? 18 : 26,
    });
  });

  FIG = { cols, i0, months };
}

// The hover layer is attached once. It reads the current geometry from FIG.
function initHover() {
  const host = document.getElementById('fig-body');
  hoverLayer(host, {
    cols: () => FIG.cols,
    plotOf: ev => {
      const row = FIG && ev.target.closest && ev.target.closest('.fig-row');
      return row ? row.querySelector('.row-plot') : null;
    },
    guideSpan: () => {
      const hb = host.getBoundingClientRect();
      const top = document.getElementById('plot-national').getBoundingClientRect().top - hb.top;
      return { top, height: hb.height - top };
    },
    html: (i, ev) => tipHtml(i, ev.target.closest('.fig-row')),
  });
}

function tipHtml(i, row) {
  const gi = FIG.i0 + i, nat = DATA.national.series;
  const linked = nat.source[gi] === 'l';
  let out = `<div class="tip-h">${capFirst(fmtMonth(DATA.months[gi]))}${linked ? ` <span>${T('tt-linked')}</span>` : ''}</div>`;
  const line = (label, v) => `<div class="tip-r"><span>${label}</span><b>${v}</b></div>`;
  out += line(`${T('national-name')}, ${T('tt-month')}`, fmtPct(toPct(nat.yoy[gi])));
  out += line(`${T('national-name')}, ${T('tt-12')}`, fmtPct(toPct(nat.trailing_yoy[gi])));
  const id = row && row.dataset.id;
  if (id) {
    const m = DATA.metros[id], s = m.series;
    const v = modeSeries(s, MODE)[gi];
    const label = MODE === '12' ? T('tt-12') : MODE === '3' ? T('tt-3') : T('tt-month');
    out += `<div class="tip-sep"></div>`;
    out += line(`${esc(m.name)}, ${label}`, s.source[gi] === 'm' && MODE === '1' ? T('tt-none') : fmtPct(toPct(v)));
    if (s.n_days[gi] != null) out += `<div class="tip-f">${T('tt-days', { n: s.n_days[gi] })}</div>`;
  }
  return out;
}

function renderTable() {
  const ids = cityIds();
  const last = a => (a.length && a[a.length - 1] != null ? fmtPct(toPct(a[a.length - 1])) : T('na'));
  const nat = DATA.national;
  const rows = [[T('national-name'), '', last(nat.series.trailing_yoy), last(rollMean(nat.series.yoy, 3)), last(nat.series.yoy), fmtPct(toPct(nat.yoy_28d)), '']];
  ids.forEach(id => {
    const m = DATA.metros[id], s = m.series;
    const fresh28 = m.yoy_28d_end === nat.yoy_28d_end || m.yoy_28d_end === DATA.data_through;
    rows.push([
      `<a href="metros/${esc(id)}.html">${esc(m.name)}</a>`, fmtPctAbs(m.weight * 100, 0),
      last(s.trailing_yoy), last(rollMean(s.yoy, 3)), last(s.yoy),
      fresh28 ? fmtPct(toPct(m.yoy_28d)) : T('na'), m.n_days == null ? T('na') : m.n_days,
    ]);
  });
  const th = ['th-city', 'th-weight', 'th-12', 'th-3', 'th-1', 'th-28', 'th-days'].map(k => `<th scope="col">${T(k)}</th>`).join('');
  document.getElementById('table-host').innerHTML =
    `<table><caption>${T('head-12', { month: fmtMonth(DATA.last_month) })}</caption><thead><tr>${th}</tr></thead><tbody>` +
    rows.map(r => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('') +
    `</tbody></table>`;
}

function renderNotes() {
  const panelLast = fmtMonth(DATA.panel_last_month);
  document.getElementById('fig-note').innerHTML = T('fig-note', { month: panelLast });
  document.getElementById('step-3').innerHTML = T('step-3', { month: panelLast });
  const ids = cityIds();
  const a = DATA.metros[ids[0]], b = DATA.metros[ids[1]];
  document.getElementById('step-4').innerHTML = T('step-4', {
    a: esc(a.name), b: esc(b.name), share: fmtPctAbs((a.weight + b.weight) * 100, 0),
  });
  document.getElementById('sources-data').innerHTML = T('sources-data', { year: DATA.data_through.slice(0, 4) });
  document.getElementById('updated').innerHTML = T('updated', { date: fmtDay(DATA.last_updated), through: fmtDay(DATA.data_through) });
}

function downloadAll() {
  const rows = [['month', 'city', 'no2_mol_m2', 'yoy_log_x100', 'trailing_12m_yoy_log_x100', 'valid_days_daily', 'source']];
  cityIds().forEach(id => {
    const s = DATA.metros[id].series;
    DATA.months.forEach((mo, i) => rows.push([mo, id, s.no2[i], s.yoy[i], s.trailing_yoy[i], s.n_days[i],
      { p: 'paper_panel', l: 'linked', m: 'missing' }[s.source[i]]]));
  });
  downloadCSV('smog_tracker_city_months.csv', rows);
}

function renderAll() {
  if (!DATA) return;
  renderStatement();
  renderReadings();
  renderLegend();
  renderFigure();
  renderTable();
  renderNotes();
}

window.onLangChange = renderAll;

document.addEventListener('DOMContentLoaded', async () => {
  document.querySelectorAll('.modes button').forEach(btn => {
    btn.addEventListener('click', () => {
      MODE = btn.dataset.mode;
      document.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      renderLegend();
      renderFigure();
    });
  });
  document.getElementById('csv-all').addEventListener('click', downloadAll);
  try {
    DATA = await loadData('data/dashboard.json');
    renderAll();
    initHover();
    onResize(document.getElementById('fig-body'), renderFigure);
  } catch (e) {
    showLoadError(document.getElementById('statement'), e);
  }
});
