// City page. Depends on i18n.js and charts.js. The page sets window.ROI_ID.

let DATA = null;
let CITY = null;
const GEO = {};

function cityId() {
  if (typeof window.ROI_ID === 'string' && window.ROI_ID) return window.ROI_ID;
  return new URL(window.location.href).searchParams.get('id') || '';
}

function renderStatement() {
  const p = toPct(CITY.trailing_yoy);
  const h1 = document.getElementById('statement');
  if (p == null) { h1.textContent = CITY.name; return; }
  const month = fmtMonth(CITY.trailing_yoy_date), place = esc(CITY.name);
  const rounded = Number(Math.abs(p).toFixed(1));
  h1.innerHTML = rounded === 0
    ? T('statement-flat', { month, place })
    : T('statement', { month, place, value: fmtPctAbs(p), dir: T(p < 0 ? 'lower' : 'higher') });
  document.title = CITY.name + ', Smog Tracker Bolivia';
}

function renderReadings() {
  const rows = [];
  if (CITY.yoy != null) {
    let note = '';
    if (CITY.n_days != null) {
      note = T(CITY.low_coverage ? 'r-month-days-low' : 'r-month-days', { n: CITY.n_days, days: DATA.low_coverage_days });
    }
    rows.push([fmtPct(toPct(CITY.yoy)), capFirst(T('r-month', { month: fmtMonth(CITY.yoy_date), prev: fmtMonth(prevYear(CITY.yoy_date)) })), note]);
  }
  const fresh = CITY.yoy_28d != null && CITY.yoy_28d_end === DATA.data_through;
  rows.push(fresh
    ? [fmtPct(toPct(CITY.yoy_28d)), T('r-28', { date: fmtDay(CITY.yoy_28d_end) }), '']
    : [T('na'), T('r-28', { date: fmtDay(DATA.data_through) }), T('r-28-none')]);
  document.getElementById('readings').innerHTML = rows.map(r =>
    `<div class="reading"><dd>${r[0]}</dd><dt>${r[1]}${r[2] ? ` <span class="reading-note">${r[2]}</span>` : ''}</dt></div>`).join('');

  document.getElementById('facts').innerHTML = [
    [T('f-dept'), esc(CITY.dept)],
    [T('f-weight'), fmtPctAbs(CITY.weight * 100, 0)],
    [T('f-area'), T('f-area-val', { r: CITY.buffer_km })],
  ].map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('');
}

function renderKeys() {
  document.getElementById('keys-change').innerHTML =
    `<li><svg width="22" height="12" aria-hidden="true"><rect x="1" y="4" width="4" height="8" class="bar neg"/><rect x="7" y="1" width="4" height="11" class="bar neg"/><rect x="13" y="6" width="4" height="6" class="bar pos"/></svg>${T('key-bars')}</li>` +
    `<li><svg width="22" height="12" aria-hidden="true"><path d="M1,9 L8,4 L14,7 L21,3" class="line"/></svg>${T('key-line')}</li>` +
    `<li><svg width="22" height="12" aria-hidden="true"><path d="M2.5,10 V5.5 H19.5 V10" class="bracket"/></svg>${T('key-linked')}</li>`;
}

function renderCharts() {
  const s = CITY.series;
  const gasMonth = (DATA.gasolinazo_date || '').slice(0, 7);
  const outside = window.matchMedia('(min-width: 46.01rem)').matches; // a left gutter holds the tick labels
  const width = host => Math.floor(host.querySelector('.plot').getBoundingClientRect().width);

  // change against a year earlier
  const hostC = document.getElementById('chart-change');
  const Wc = width(hostC);
  if (Wc < 40) return;
  const i0 = s.yoy.findIndex(v => v != null);
  const monthsC = DATA.months.slice(i0);
  const colsC = columns(monthsC.length, Wc);
  const srcC = s.source.slice(i0);
  drawYearAxis(hostC.querySelector('.plot-axis'), { months: monthsC, cols: colsC, linkedFrom: srcC.indexOf('l') >= 0 ? srcC.indexOf('l') : null });
  drawChange(hostC.querySelector('.plot'), {
    bars: s.yoy.slice(i0), line: s.trailing_yoy.slice(i0),
    source: srcC, cols: colsC, H: Wc < 520 ? 200 : 280, label: T('c-change-aria'), outside,
    marker: { index: monthsC.indexOf(gasMonth), label: 'gasolinazo' },
  });
  GEO.change = { cols: colsC, i0 };

  // monthly level, micromoles per square metre
  const hostL = document.getElementById('chart-level');
  const colsL = columns(DATA.months.length, width(hostL));
  drawYearAxis(hostL.querySelector('.plot-axis'), { months: DATA.months, cols: colsL, linkedFrom: s.source.indexOf('l') >= 0 ? s.source.indexOf('l') : null });
  drawLevel(hostL.querySelector('.plot'), {
    values: s.no2.map(v => (v == null ? null : v * 1e6)), source: s.source, cols: colsL, H: 210, label: T('c-level-aria'), outside,
  });
  GEO.level = { cols: colsL };

  // 28 days against a year earlier, by week
  const hostW = document.getElementById('chart-weekly');
  const colsW = columns(DATA.weeks.length, width(hostW));
  drawWeekly(hostW.querySelector('.plot'), { values: CITY.weekly.yoy_28d, cols: colsW, H: 250, label: T('c-weekly-aria'), outside });
  drawWeekAxis(hostW.querySelector('.plot-axis'), { weeks: DATA.weeks, cols: colsW });
  GEO.weekly = { cols: colsW };
}

function initHover() {
  const s = () => CITY.series;
  const line = (label, v) => `<div class="tip-r"><span>${label}</span><b>${v}</b></div>`;
  const plotOf = host => () => host.querySelector('.plot');
  const monthHead = gi => `<div class="tip-h">${capFirst(fmtMonth(DATA.months[gi]))}` +
    (s().source[gi] === 'l' ? ` <span>${T('tt-linked')}</span>` : '') + `</div>`;
  const days = gi => (s().n_days[gi] != null ? `<div class="tip-f">${T('tt-days', { n: s().n_days[gi] })}</div>` : '');

  const hc = document.getElementById('chart-change');
  hoverLayer(hc, {
    cols: () => GEO.change.cols, plotOf: plotOf(hc),
    html: i => {
      const gi = GEO.change.i0 + i;
      return monthHead(gi) + line(capFirst(T('tt-month')), fmtPct(toPct(s().yoy[gi]))) +
        line(T('tt-12'), fmtPct(toPct(s().trailing_yoy[gi]))) + days(gi);
    },
  });
  const hl = document.getElementById('chart-level');
  hoverLayer(hl, {
    cols: () => GEO.level.cols, plotOf: plotOf(hl),
    html: i => {
      const v = s().no2[i];
      return monthHead(i) + line('µmol/m²', v == null ? T('tt-none') : fmtNum(v * 1e6, 1)) + days(i);
    },
  });
  const hw = document.getElementById('chart-weekly');
  hoverLayer(hw, {
    cols: () => GEO.weekly.cols, plotOf: plotOf(hw),
    html: i => `<div class="tip-h">${capFirst(T('tt-28', { date: fmtDay(DATA.weeks[i], true) }))}</div>` +
      line(T('tb-yoy'), fmtPct(toPct(CITY.weekly.yoy_28d[i]))),
  });
}

function renderTable() {
  const s = CITY.series, n = DATA.months.length;
  const head = ['tb-month', 'tb-no2', 'tb-yoy', 'tb-12', 'tb-days', 'tb-source'].map(k => `<th scope="col">${T(k)}</th>`).join('');
  let body = '';
  for (let i = n - 1; i >= Math.max(0, n - 24); i--) {
    body += `<tr><th scope="row">${capFirst(fmtMonth(DATA.months[i]))}</th>` +
      `<td>${s.no2[i] == null ? T('na') : fmtNum(s.no2[i] * 1e6, 1)}</td>` +
      `<td>${fmtPct(toPct(s.yoy[i]))}</td><td>${fmtPct(toPct(s.trailing_yoy[i]))}</td>` +
      `<td>${s.n_days[i] == null ? '' : s.n_days[i]}</td><td>${T('src-' + s.source[i])}</td></tr>`;
  }
  document.getElementById('table-host').innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function renderOthers() {
  const ids = Object.keys(DATA.metros).filter(id => DATA.metros[id] !== CITY)
    .sort((a, b) => DATA.metros[b].weight - DATA.metros[a].weight);
  document.getElementById('others').innerHTML = ids.map(id => {
    const m = DATA.metros[id];
    return `<li><a href="${esc(id)}.html">${esc(m.name)}</a> <span>${fmtPct(toPct(m.trailing_yoy))}</span></li>`;
  }).join('');
  document.getElementById('updated').innerHTML = T('updated', { date: fmtDay(DATA.last_updated), through: fmtDay(DATA.data_through) });
}

function downloadCity() {
  const s = CITY.series;
  const rows = [['month', 'no2_mol_m2', 'yoy_log_x100', 'trailing_12m_yoy_log_x100', 'valid_days_daily', 'source']];
  DATA.months.forEach((mo, i) => rows.push([mo, s.no2[i], s.yoy[i], s.trailing_yoy[i], s.n_days[i],
    { p: 'paper_panel', l: 'linked', m: 'missing' }[s.source[i]]]));
  downloadCSV(cityId() + '_monthly.csv', rows);
}

function renderAll() {
  if (!CITY) return;
  renderStatement();
  renderReadings();
  renderKeys();
  renderCharts();
  renderTable();
  renderOthers();
}

window.onLangChange = renderAll;

document.addEventListener('DOMContentLoaded', async () => {
  const h1 = document.getElementById('statement');
  try {
    DATA = await loadData('../data/dashboard.json');
    CITY = DATA.metros[cityId()];
    if (!CITY) { h1.textContent = T('unknown-city'); return; }
    renderAll();
    initHover();
    document.getElementById('csv-dl').addEventListener('click', downloadCity);
    onResize(document.getElementById('chart-change'), renderCharts);
  } catch (e) {
    showLoadError(h1, e);
  }
});
