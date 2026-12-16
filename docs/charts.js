// Shared helpers for both pages: number and date formats, column geometry, SVG marks, hover layer.
// Depends on i18n.js. Charts take their colours from CSS variables, so a theme change needs no redraw.

const SVGNS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(SVGNS, tag);
  if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
function lastValid(series) {
  for (let i = series.length - 1; i >= 0; i--) if (series[i] != null) return i;
  return -1;
}

// ── Formats ─────────────────────────────────────────────────────────
const MONTH_NAMES = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
};
const MONTH_SHORT = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
};
function fmtNum(v, nd) {
  const s = Math.abs(v).toFixed(nd == null ? 1 : nd);
  return getLang() === 'es' ? s.replace('.', ',') : s;
}
const pctSign = () => (getLang() === 'es' ? ' %' : '%');
function signOf(v, nd) {
  const zero = Number(Math.abs(v).toFixed(nd == null ? 1 : nd)) === 0;
  return zero ? '' : v < 0 ? '−' : '+';
}
// signed number with a real minus sign, with or without the percent sign
function fmtSigned(v, nd) {
  if (v == null || isNaN(v)) return T('na');
  return signOf(v, nd) + fmtNum(v, nd);
}
function fmtPct(v, nd) {
  if (v == null || isNaN(v)) return T('na');
  return fmtSigned(v, nd) + pctSign();
}
const fmtPctAbs = (v, nd) => fmtNum(v, nd) + pctSign();
const monthName = ym => MONTH_NAMES[getLang()][Number(ym.slice(5, 7)) - 1];
function fmtMonth(ym, short) {
  const [y, m] = ym.split('-').map(Number);
  const L = getLang();
  if (short) return MONTH_SHORT[L][m - 1] + ' ' + y;
  return L === 'es' ? MONTH_NAMES.es[m - 1] + ' de ' + y : MONTH_NAMES.en[m - 1] + ' ' + y;
}
function fmtDay(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return getLang() === 'es' ? d + ' de ' + MONTH_NAMES.es[m - 1] + ' de ' + y : d + ' ' + MONTH_NAMES.en[m - 1] + ' ' + y;
}
const capFirst = s => s.charAt(0).toUpperCase() + s.slice(1);
const NUM_WORDS = {
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  es: ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'],
};
const numWord = n => (NUM_WORDS[getLang()][n] != null ? NUM_WORDS[getLang()][n] : String(n));
function addMonths(ym, k) {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + k;
  return Math.floor(t / 12) + '-' + String((t % 12) + 1).padStart(2, '0');
}

// ── Colour classes of the diverging scale ───────────────────────────
// Estimated growth over twelve months, in percent. Class 0 is the neutral band around zero.
const CUTS = [1, 3, 6, 10];
function classOf(p) {
  const a = Math.abs(p);
  let k = 0;
  while (k < CUTS.length && a >= CUTS[k]) k++;
  return p < 0 ? -k : k; // -4 .. 4
}

// ── Column geometry ─────────────────────────────────────────────────
// n equal columns across W pixels, snapped to whole pixels so every row lines up.
function columns(n, W) {
  const xs = [];
  for (let i = 0; i <= n; i++) xs.push(Math.round(i * W / n));
  const gap = W / n >= 6 ? 1 : 0;
  return {
    n, W, gap,
    x: i => xs[i],
    w: i => Math.max(1, xs[i + 1] - xs[i] - gap),
    mid: i => (xs[i] + xs[i + 1] - gap) / 2,
    at: px => Math.max(0, Math.min(n - 1, Math.floor(px * n / W))),
  };
}

function niceTicks(lo, hi, target) {
  const span = hi - lo || 1;
  const raw = span / (target || 5);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || 10 * mag;
  const ticks = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return ticks;
}

function makeSvg(host, W, H, label) {
  host.textContent = '';
  return svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label || '' }, host);
}

function linePath(values, cols, y, from, to) {
  let d = '', pen = false;
  for (let i = from; i <= to; i++) {
    if (values[i] == null) { pen = false; continue; }
    d += (pen ? 'L' : 'M') + cols.mid(i).toFixed(1) + ',' + y(values[i]).toFixed(1);
    pen = true;
  }
  return d;
}

function drawTickLabels(svg, ticks, y, outside, text) {
  ticks.forEach(t => {
    const py = Math.round(y(t));
    const lab = outside
      ? svgEl('text', { x: -7, y: py + 4, 'text-anchor': 'end', class: 'axis-label' }, svg)
      : svgEl('text', { x: 3, y: py - 4, class: 'axis-label tick-label' }, svg);
    lab.textContent = text(t);
  });
}

// ── Marks ───────────────────────────────────────────────────────────

// One band of monthly cells. values are growth estimates or null. Projected months are hatched.
function drawBand(host, o) {
  const { values, source, cols, H } = o;
  const svg = makeSvg(host, cols.W, H, '');
  svg.setAttribute('aria-hidden', 'true');
  let run = -1;
  const endRun = i => {
    if (run < 0) return;
    svgEl('line', { x1: cols.x(run), x2: cols.x(i - 1) + cols.w(i - 1), y1: Math.round(H / 2) + 0.5, y2: Math.round(H / 2) + 0.5, class: 'cell-none' }, svg);
    run = -1;
  };
  for (let i = 0; i < cols.n; i++) {
    const v = values[i];
    if (v == null) { if (run < 0) run = i; continue; }
    endRun(i);
    svgEl('rect', { x: cols.x(i), y: 0, width: cols.w(i), height: H, class: 'cell k' + classOf(v) }, svg);
    if (source && source[i] === 'j') svgEl('rect', { x: cols.x(i), y: 0, width: cols.w(i), height: H, class: 'cell-proj' }, svg);
  }
  endRun(cols.n);
  return svg;
}

// Year labels on the shared month axis, with a bracket over the linked months.
function drawYearAxis(host, o) {
  const { months, cols, source } = o;
  const H = 40;
  const svg = makeSvg(host, cols.W, H, '');
  svg.setAttribute('aria-hidden', 'true');
  const every = cols.W / (months.length / 12) < 38 ? 2 : 1;
  months.forEach((ym, i) => {
    if (!ym.endsWith('-01')) return;
    const year = Number(ym.slice(0, 4));
    svgEl('line', { x1: cols.x(i) + 0.5, x2: cols.x(i) + 0.5, y1: H - 6, y2: H, class: 'axis-tick' }, svg);
    if (year % every === 0) {
      const t = svgEl('text', { x: cols.x(i) + 4, y: H - 7, class: 'axis-label' }, svg);
      t.textContent = year;
    }
  });
  const first = source ? source.indexOf('l') : -1, last = source ? source.lastIndexOf('l') : -1;
  if (first >= 0) {
    const x1 = cols.x(first) + 0.5, x2 = cols.x(last) + cols.w(last) - 0.5;
    svgEl('path', { d: `M${x1},19 V15.5 H${x2} V19`, class: 'bracket' }, svg);
    const t = svgEl('text', { x: x2, y: 11, 'text-anchor': 'end', class: 'axis-label' }, svg);
    t.textContent = T('linked-short');
  }
  return svg;
}

// Estimated growth over the last twelve months, by month, with the calendar-year estimates marked at
// each December. Projected months are dashed. A preliminary year carries its interval.
function drawGrowth(host, o) {
  const { values, source, months, cols, H, marks } = o;
  const padT = 20, padB = 18;
  const svg = makeSvg(host, cols.W, H, o.label);
  const all = values.filter(v => v != null);
  (marks || []).forEach(m => { if (m.lo != null) all.push(m.lo, m.hi); });
  let lo = Math.min(0, ...all), hi = Math.max(0, ...all);
  const pad = (hi - lo) * 0.08 || 1;
  lo -= pad; hi += pad;
  const y = v => padT + (hi - v) / (hi - lo) * (H - padT - padB);
  const ticks = niceTicks(lo, hi, H < 200 ? 4 : 5);

  ticks.forEach(t => {
    if (t !== 0) svgEl('line', { x1: 0, x2: cols.W, y1: Math.round(y(t)) + 0.5, y2: Math.round(y(t)) + 0.5, class: 'grid' }, svg);
  });
  // a faint line at each January, so every December mark sits at the right edge of its year
  months.forEach((ym, i) => {
    if (i > 0 && ym.endsWith('-01')) svgEl('line', { x1: cols.x(i) + 0.5, x2: cols.x(i) + 0.5, y1: 0, y2: H, class: 'year-line' }, svg);
  });
  svgEl('line', { x1: 0, x2: cols.W, y1: Math.round(y(0)) + 0.5, y2: Math.round(y(0)) + 0.5, class: 'zero' }, svg);

  const n = values.length;
  const firstProj = source ? source.indexOf('j') : -1;
  const cut = firstProj >= 0 ? firstProj : n;
  const solid = linePath(values, cols, y, 0, cut - 1);
  const dashed = cut < n ? linePath(values, cols, y, Math.max(cut - 1, 0), n - 1) : '';
  if (solid) svgEl('path', { d: solid, class: 'line-ring' }, svg);
  if (solid) svgEl('path', { d: solid, class: 'line' }, svg);
  if (dashed) svgEl('path', { d: dashed, class: 'line is-proj' }, svg);

  (marks || []).forEach(m => {
    const x = cols.mid(m.i), yy = y(m.value);
    if (m.lo != null) svgEl('line', { x1: x, x2: x, y1: y(m.hi), y2: y(m.lo), class: 'whisker' }, svg);
    svgEl('circle', { cx: x, cy: yy, r: m.final ? 3.5 : 4.5, class: m.final ? 'mark' : 'mark is-open' }, svg);
    if (m.text) {
      // the label goes on the side the line does not come from
      let k = m.i - 1;
      while (k > 0 && k > m.i - 4 && values[k] == null) k--;
      const before = values[Math.max(0, m.i - 3)] != null ? values[Math.max(0, m.i - 3)] : values[k];
      const above = before == null ? m.value >= 0 : m.value >= before;
      const t = svgEl('text', {
        x: x - 6, y: above ? yy - 9 : yy + 17,
        'text-anchor': 'end', class: 'mark-label' + (m.final ? '' : ' is-now'),
      }, svg);
      t.textContent = m.text;
    }
  });

  drawTickLabels(svg, ticks, y, o.outside, t => (t === 0 ? '0' : fmtPct(t, 0)));
  return { svg, y };
}

// The index itself, twelve-month mean of the deviation from 2019.
function drawIndex(host, o) {
  const { values, source, months, cols, H } = o;
  const padT = 14, padB = 8;
  const svg = makeSvg(host, cols.W, H, o.label);
  const all = values.filter(v => v != null);
  let lo = Math.min(0, ...all), hi = Math.max(0, ...all);
  const pad = (hi - lo) * 0.08 || 1;
  lo -= pad; hi += pad;
  const y = v => padT + (hi - v) / (hi - lo) * (H - padT - padB);
  const ticks = niceTicks(lo, hi, 4);
  ticks.forEach(t => {
    if (t !== 0) svgEl('line', { x1: 0, x2: cols.W, y1: Math.round(y(t)) + 0.5, y2: Math.round(y(t)) + 0.5, class: 'grid' }, svg);
  });
  months.forEach((ym, i) => {
    if (i > 0 && ym.endsWith('-01')) svgEl('line', { x1: cols.x(i) + 0.5, x2: cols.x(i) + 0.5, y1: 0, y2: H, class: 'year-line' }, svg);
  });
  svgEl('line', { x1: 0, x2: cols.W, y1: Math.round(y(0)) + 0.5, y2: Math.round(y(0)) + 0.5, class: 'zero' }, svg);
  const n = values.length;
  const firstProj = source ? source.indexOf('j') : -1;
  const cut = firstProj >= 0 ? firstProj : n;
  const solid = linePath(values, cols, y, 0, cut - 1);
  const dashed = cut < n ? linePath(values, cols, y, Math.max(cut - 1, 0), n - 1) : '';
  if (solid) svgEl('path', { d: solid, class: 'line' }, svg);
  if (dashed) svgEl('path', { d: dashed, class: 'line is-proj' }, svg);
  const li = Math.min(lastValid(values), cut - 1);
  if (li >= 0) svgEl('circle', { cx: cols.mid(li), cy: y(values[li]), r: 3.5, class: 'mark' }, svg);
  drawTickLabels(svg, ticks, y, o.outside, t => (t === 0 ? '2019' : fmtSigned(t, 0)));
  return { svg, y };
}

// ── Hover layer ─────────────────────────────────────────────────────
// A vertical guide and a tooltip inside `host`. `plotOf(event)` returns the plot element under the
// pointer (or null), and `html(index, event)` returns the tooltip content for a column.
function hoverLayer(host, o) {
  const guide = document.createElement('div');
  guide.className = 'guide';
  guide.hidden = true;
  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.hidden = true;
  host.appendChild(guide);
  host.appendChild(tip);

  function hide() { guide.hidden = true; tip.hidden = true; }
  function move(ev) {
    const plot = o.plotOf(ev);
    if (!plot) { hide(); return; }
    const hb = host.getBoundingClientRect(), pb = plot.getBoundingClientRect();
    const cols = o.cols();
    const px = ev.clientX - pb.left;
    if (px < 0 || px > pb.width) { hide(); return; }
    const i = cols.at(px);
    const content = o.html(i, ev);
    if (!content) { hide(); return; }
    const gx = pb.left - hb.left + cols.mid(i);
    guide.style.left = gx + 'px';
    const span = o.guideSpan ? o.guideSpan() : null;
    guide.style.top = (span ? span.top : 0) + 'px';
    guide.style.height = (span ? span.height : hb.height) + 'px';
    guide.hidden = false;
    tip.innerHTML = content;
    tip.hidden = false;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let tx = gx + 12;
    if (tx + tw > hb.width) tx = gx - 12 - tw;
    if (tx < 0) tx = Math.max(0, Math.min(hb.width - tw, gx - tw / 2));
    let ty = ev.clientY - hb.top - th - 14;
    if (ty < 0) ty = ev.clientY - hb.top + 18;
    tip.style.left = tx + 'px';
    tip.style.top = ty + 'px';
  }
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerdown', move);
  // a finger lifts off after every tap, so only a mouse leaving hides the tip
  host.addEventListener('pointerleave', ev => { if (ev.pointerType !== 'touch') hide(); });
  document.addEventListener('pointerdown', ev => { if (!host.contains(ev.target)) hide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  return { hide };
}

function downloadCSV(name, rows) {
  const q = v => (v == null ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
  const blob = new Blob([rows.map(r => r.map(q).join(',')).join('\n') + '\n'], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Redraw when the width of an element changes.
function onResize(elm, fn) {
  let last = 0, timer = null;
  const ro = new ResizeObserver(entries => {
    const w = Math.round(entries[0].contentRect.width);
    if (w === last) return;
    last = w;
    clearTimeout(timer);
    timer = setTimeout(fn, 60);
  });
  ro.observe(elm);
}

async function loadData(path) {
  const r = await fetch(path + '?v=' + Date.now());
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

function showLoadError(target, err) {
  console.error('[isae]', err);
  target.innerHTML = '<span class="load-error">' + T('load-error') + '</span>';
}

// ── Pieces shared by the home page and the department pages ─────────

// The latest annual estimate of a unit, and the words that describe what it rests on.
function latestAnnual(unit) { return unit.annual[unit.annual.length - 1]; }

function statementHtml(unit, place) {
  const a = latestAnnual(unit);
  const key = Number(Math.abs(a.growth).toFixed(1)) === 0 ? 'statement-flat' : a.growth < 0 ? 'statement-fall' : 'statement-rise';
  return T(key, { place, value: fmtPctAbs(a.growth), year: a.year });
}

function basisHtml(unit, isae) {
  const a = latestAnnual(unit);
  const y = String(a.year);
  let out;
  if (a.projected === 0) out = T('basis-final', { year: y });
  else {
    const lastObs = y + '-' + String(a.observed).padStart(2, '0');
    const firstProj = addMonths(lastObs, 1);
    out = a.projected === 1
      ? T('basis-one', { from: MONTH_NAMES[getLang()][0], to: monthName(lastObs), proj: monthName(firstProj) })
      : T('basis-many', { from: MONTH_NAMES[getLang()][0], to: monthName(lastObs), pfrom: monthName(firstProj), pto: MONTH_NAMES[getLang()][11] });
  }
  if (a.status !== 'final') out += ' ' + T('basis-interval', { lo: fmtPct(a.lo), hi: fmtPct(a.hi) });
  return out;
}

// December marks for the growth chart, over the months shown.
function decemberMarks(unit, months, showText) {
  const marks = [];
  unit.annual.forEach(a => {
    const i = months.indexOf(a.year + '-12');
    if (i < 0) return;
    const final = a.status === 'final';
    marks.push({ i, value: a.growth, final, lo: final ? null : a.lo, hi: final ? null : a.hi, text: showText || !final ? fmtSigned(a.growth) : '' });
  });
  return marks;
}

function legendKeys(withMarks) {
  const k = [];
  if (withMarks) {
    k.push(`<li><svg width="22" height="12" aria-hidden="true"><path d="M1,9 L8,4 L14,7 L21,3" class="line"/></svg>${T('key-line')}</li>`);
    k.push(`<li><svg width="22" height="12" aria-hidden="true"><circle cx="11" cy="6" r="3.5" class="mark"/></svg>${T('key-mark')}</li>`);
  }
  k.push(`<li><svg width="22" height="12" aria-hidden="true"><rect width="22" height="12" class="cell k-2"/><rect width="22" height="12" class="cell-proj"/></svg>${T('key-proj')}</li>`);
  k.push(`<li><svg width="22" height="12" aria-hidden="true"><path d="M2.5,10 V5.5 H19.5 V10" class="bracket"/></svg>${T('key-linked')}</li>`);
  return k.join('');
}
