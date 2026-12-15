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

// ── Units ───────────────────────────────────────────────────────────
// The data file holds log changes times 100. The site shows percent changes.
const toPct = x => (x == null ? null : 100 * (Math.exp(x / 100) - 1));
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;

// mean of the last k log changes, null unless all k are present
function rollMean(series, k) {
  return series.map((_, i) => {
    if (i < k - 1) return null;
    const w = series.slice(i - k + 1, i + 1);
    return w.every(v => v != null) ? mean(w) : null;
  });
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
// signed percent, with a real minus sign
function fmtPct(v, nd) {
  if (v == null || isNaN(v)) return T('na');
  const body = fmtNum(v, nd);
  const zero = Number(Math.abs(v).toFixed(nd == null ? 1 : nd)) === 0;
  return (zero ? '' : v < 0 ? '−' : '+') + body + pctSign();
}
const fmtPctAbs = (v, nd) => fmtNum(v, nd) + pctSign();
function fmtMonth(ym, short) {
  const [y, m] = ym.split('-').map(Number);
  const L = getLang();
  if (short) return MONTH_SHORT[L][m - 1] + ' ' + y;
  return L === 'es' ? MONTH_NAMES.es[m - 1] + ' de ' + y : MONTH_NAMES.en[m - 1] + ' ' + y;
}
function fmtDay(ymd, short) {
  const [y, m, d] = ymd.split('-').map(Number);
  const L = getLang();
  if (short) return d + ' ' + MONTH_SHORT[L][m - 1] + ' ' + y;
  return L === 'es' ? d + ' de ' + MONTH_NAMES.es[m - 1] + ' de ' + y : d + ' ' + MONTH_NAMES.en[m - 1] + ' ' + y;
}
const capFirst = s => s.charAt(0).toUpperCase() + s.slice(1);
function prevYear(ym) { const [y, m] = ym.split('-'); return (Number(y) - 1) + '-' + m; }

// ── Colour classes of the diverging scale ───────────────────────────
// Percent change against a year earlier. Class 0 is the neutral band around zero.
// Shorter windows swing more, so each window has its own class limits.
const CUTS = { '12': [2.5, 7.5, 15, 25], '3': [5, 10, 20, 35], '1': [5, 15, 30, 50] };
function classOf(p, cuts) {
  const a = Math.abs(p);
  let k = 0;
  while (k < cuts.length && a >= cuts[k]) k++;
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
  const svg = svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label || '' }, host);
  return svg;
}

// ── Marks ───────────────────────────────────────────────────────────

// One band of monthly cells. values are percent changes or null. low marks low coverage.
function drawBand(host, o) {
  const { values, low, cols, H } = o;
  const cuts = o.cuts || CUTS['12'];
  const svg = makeSvg(host, cols.W, H, o.label);
  svg.setAttribute('aria-hidden', 'true');
  let run = -1;
  const endRun = i => {
    if (run < 0) return;
    svgEl('line', { x1: cols.x(run), x2: cols.x(i - 1) + cols.w(i - 1), y1: Math.round(H / 2) + 0.5, y2: Math.round(H / 2) + 0.5, class: 'cell-none' }, svg);
    run = -1;
  };
  for (let i = 0; i < cols.n; i++) {
    const v = values[i];
    if (v == null) {
      if (run < 0) run = i;
      continue;
    }
    endRun(i);
    svgEl('rect', { x: cols.x(i), y: 0, width: cols.w(i), height: H, class: 'cell k' + classOf(v, cuts) }, svg);
    if (low && low[i]) svgEl('rect', { x: cols.x(i), y: 0, width: cols.w(i), height: H, class: 'cell-low' }, svg);
  }
  endRun(cols.n);
  return svg;
}

// Year labels on the shared month axis, with a bracket over the linked months.
function drawYearAxis(host, o) {
  const { months, cols, linkedFrom } = o;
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
  if (linkedFrom != null && linkedFrom < months.length) {
    const x1 = cols.x(linkedFrom) + 0.5, x2 = cols.x(months.length - 1) + cols.w(months.length - 1) - 0.5;
    svgEl('path', { d: `M${x1},19 V15.5 H${x2} V19`, class: 'bracket' }, svg);
    const t = svgEl('text', { x: x2, y: 11, 'text-anchor': 'end', class: 'axis-label' }, svg);
    t.textContent = T('linked-short');
  }
  return svg;
}

// A percent axis drawn on a ratio scale. Values are log changes times 100, so a fall of one half and
// a doubling sit at the same distance from zero. Tick labels are exact percent changes.
function pctAxis(values, H, padT, padB) {
  const present = values.filter(v => v != null);
  let lo = Math.min(0, ...present), hi = Math.max(0, ...present);
  const span = Math.max(Math.abs(lo), Math.abs(hi));
  const set = span < 28 ? [-30, -20, -10, 0, 10, 20, 30, 40]
    : span < 75 ? [-50, -20, 0, 25, 100]
    : [-90, -75, -50, 0, 100, 300, 900];
  const cand = set.map(p => ({ p, v: 100 * Math.log(1 + p / 100) }));
  const pad = (hi - lo) * 0.05 || 1;
  // take in the next tick outside the data when it is close
  cand.forEach(t => {
    if (t.v < lo && lo - t.v < (hi - lo) * 0.14) lo = t.v;
    if (t.v > hi && t.v - hi < (hi - lo) * 0.14) hi = t.v;
  });
  lo -= pad; hi += pad;
  const y = v => padT + (hi - v) / (hi - lo) * (H - padT - padB);
  return { y, ticks: cand.filter(t => t.v >= lo && t.v <= hi) };
}

function drawTickLabels(svg, ticks, y, outside, text) {
  let lastY = Infinity;
  ticks.slice().reverse().forEach(t => {
    const py = Math.round(y(t.v));
    if (Math.abs(lastY - py) < 14) return;
    lastY = py;
    const lab = outside
      ? svgEl('text', { x: -7, y: py + 4, 'text-anchor': 'end', class: 'axis-label' }, svg)
      : svgEl('text', { x: 3, y: py - 4, class: 'axis-label tick-label' }, svg);
    lab.textContent = text(t);
  });
}

// Bars for single months and a line for twelve months, on one percent axis.
function drawChange(host, o) {
  const { bars, line, source, cols, H } = o;
  const padT = 16, padB = 6;
  const svg = makeSvg(host, cols.W, H, o.label);
  const { y, ticks } = pctAxis(bars.concat(line), H, padT, padB);
  ticks.forEach(t => {
    if (t.p !== 0) svgEl('line', { x1: 0, x2: cols.W, y1: Math.round(y(t.v)) + 0.5, y2: Math.round(y(t.v)) + 0.5, class: 'grid' }, svg);
  });

  // linked span and event marker sit behind the data
  const firstLinked = source ? source.indexOf('l') : -1;
  if (firstLinked >= 0) {
    svgEl('rect', { x: cols.x(firstLinked), y: 0, width: cols.W - cols.x(firstLinked), height: H, class: 'linked-span' }, svg);
  }

  // bars, rounded at the data end
  const y0 = y(0);
  bars.forEach((v, i) => {
    if (v == null) return;
    const x = cols.x(i), w = cols.w(i), yv = y(v), r = Math.min(2, w / 2, Math.abs(yv - y0));
    const d = v >= 0
      ? `M${x},${y0} V${yv + r} Q${x},${yv} ${x + r},${yv} H${x + w - r} Q${x + w},${yv} ${x + w},${yv + r} V${y0} Z`
      : `M${x},${y0} V${yv - r} Q${x},${yv} ${x + r},${yv} H${x + w - r} Q${x + w},${yv} ${x + w},${yv - r} V${y0} Z`;
    const linked = source && source[i] === 'l';
    svgEl('path', { d, class: 'bar ' + (v >= 0 ? 'pos' : 'neg') + (linked ? ' is-linked' : '') }, svg);
  });

  svgEl('line', { x1: 0, x2: cols.W, y1: Math.round(y0) + 0.5, y2: Math.round(y0) + 0.5, class: 'zero' }, svg);

  // the twelve-month line, dashed over linked months, with a ring of surface colour under it
  const seg = (from, to) => {
    let d = '', pen = false;
    for (let i = from; i <= to; i++) {
      if (line[i] == null) { pen = false; continue; }
      d += (pen ? 'L' : 'M') + cols.mid(i).toFixed(1) + ',' + y(line[i]).toFixed(1);
      pen = true;
    }
    return d;
  };
  const n = line.length;
  const cut = firstLinked >= 0 ? firstLinked : n;
  const solid = seg(0, Math.min(cut, n - 1)), dashed = cut < n ? seg(Math.max(cut, 0), n - 1) : '';
  if (solid) { svgEl('path', { d: solid, class: 'line-ring' }, svg); }
  if (dashed) { svgEl('path', { d: dashed, class: 'line-ring' }, svg); }
  if (solid) svgEl('path', { d: solid, class: 'line' }, svg);
  if (dashed) svgEl('path', { d: dashed, class: 'line is-linked' }, svg);
  const li = lastValid(line);
  if (li >= 0) svgEl('circle', { cx: cols.mid(li), cy: y(line[li]), r: 3.5, class: 'line-end' }, svg);

  // event marker
  if (o.marker && o.marker.index >= 0 && o.marker.index < cols.n) {
    const mx = cols.x(o.marker.index) + 0.5;
    svgEl('line', { x1: mx, x2: mx, y1: 0, y2: H, class: 'marker' }, svg);
    const t = svgEl('text', { x: mx - 5, y: 11, 'text-anchor': 'end', class: 'axis-label marker-label' }, svg);
    t.textContent = o.marker.label;
  }

  // tick labels last. Inside the plot they carry a halo so they stay readable over the bars.
  drawTickLabels(svg, ticks, y, o.outside, t => (t.p === 0 ? '0' : fmtPct(t.p, 0)));
  return { svg, y };
}

// Monthly level, with the linked months dashed and marked.
function drawLevel(host, o) {
  const { values, source, cols, H } = o;
  const padT = 14, padB = 6;
  const svg = makeSvg(host, cols.W, H, o.label);
  const present = values.filter(v => v != null);
  const hi = Math.max(...present) * 1.06, lo = Math.min(0, ...present);
  const y = v => padT + (hi - v) / (hi - lo) * (H - padT - padB);
  const ticks = niceTicks(lo, hi, 4);
  ticks.forEach(t => svgEl('line', { x1: 0, x2: cols.W, y1: Math.round(y(t)) + 0.5, y2: Math.round(y(t)) + 0.5, class: t === 0 ? 'zero' : 'grid' }, svg));
  const firstLinked = source ? source.indexOf('l') : -1;
  if (firstLinked >= 0) svgEl('rect', { x: cols.x(firstLinked), y: 0, width: cols.W - cols.x(firstLinked), height: H, class: 'linked-span' }, svg);
  const seg = (from, to) => {
    let d = '', pen = false;
    for (let i = from; i <= to; i++) {
      if (values[i] == null) { pen = false; continue; }
      d += (pen ? 'L' : 'M') + cols.mid(i).toFixed(1) + ',' + y(values[i]).toFixed(1);
      pen = true;
    }
    return d;
  };
  const n = values.length, cut = firstLinked >= 0 ? firstLinked : n;
  const solid = seg(0, Math.min(cut - 1, n - 1)), dashed = cut < n ? seg(Math.max(cut - 1, 0), n - 1) : '';
  if (solid) svgEl('path', { d: solid, class: 'line thin' }, svg);
  if (dashed) svgEl('path', { d: dashed, class: 'line thin is-linked' }, svg);
  if (cols.W / cols.n >= 6) {
    for (let i = Math.max(cut, 0); i < n; i++) {
      if (values[i] != null) svgEl('circle', { cx: cols.mid(i), cy: y(values[i]), r: 2.5, class: 'dot-linked' }, svg);
    }
  }
  drawTickLabels(svg, ticks.map(v => ({ v })), y, o.outside, t => fmtNum(t.v, t.v % 1 ? 1 : 0));
  return { svg, y };
}

// Weekly bars of the 28-day change.
function drawWeekly(host, o) {
  const { values, cols, H } = o;
  const padT = 14, padB = 6;
  const svg = makeSvg(host, cols.W, H, o.label);
  const { y, ticks } = pctAxis(values, H, padT, padB);
  ticks.forEach(t => { if (t.p !== 0) svgEl('line', { x1: 0, x2: cols.W, y1: Math.round(y(t.v)) + 0.5, y2: Math.round(y(t.v)) + 0.5, class: 'grid' }, svg); });
  const y0 = y(0);
  values.forEach((v, i) => {
    if (v == null) return;
    const yv = y(v);
    svgEl('rect', { x: cols.x(i), y: Math.min(y0, yv), width: cols.w(i), height: Math.max(1, Math.abs(yv - y0)), class: 'bar ' + (v >= 0 ? 'pos' : 'neg') }, svg);
  });
  svgEl('line', { x1: 0, x2: cols.W, y1: Math.round(y0) + 0.5, y2: Math.round(y0) + 0.5, class: 'zero' }, svg);
  drawTickLabels(svg, ticks, y, o.outside, t => (t.p === 0 ? '0' : fmtPct(t.p, 0)));
  return { svg, y };
}

// Month labels under a weekly chart, one per quarter.
function drawWeekAxis(host, o) {
  const { weeks, cols } = o;
  const H = 20;
  const svg = makeSvg(host, cols.W, H, '');
  svg.setAttribute('aria-hidden', 'true');
  // a label every quarter when there is room, otherwise every half year
  const everyQuarter = cols.W / (weeks.length / 13) >= 66;
  let lastKey = '';
  weeks.forEach((d, i) => {
    const [y, m] = d.split('-').map(Number);
    const starts = everyQuarter ? (m - 1) % 3 === 0 : (m - 1) % 6 === 0;
    const key = y + '-' + m;
    if (!starts || key === lastKey) return;
    lastKey = key;
    const x = cols.x(i);
    if (i === 0 || x > cols.W - 44) return;
    svgEl('line', { x1: x + 0.5, x2: x + 0.5, y1: 0, y2: 5, class: 'axis-tick' }, svg);
    const t = svgEl('text', { x: x + 4, y: 14, class: 'axis-label' }, svg);
    t.textContent = MONTH_SHORT[getLang()][m - 1] + ' ' + y;
  });
  return svg;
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
  console.error('[smog-tracker]', err);
  target.innerHTML = '<p class="load-error">' + T('load-error') + '</p>';
}
