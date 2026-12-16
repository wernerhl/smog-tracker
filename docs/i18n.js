// Language and theme. Loaded first on every page.
// Strings may contain markup written here. Values that come from the data are escaped by the callers.

const NO2 = 'NO<sub>2</sub>';
const PAPER_DOI = 'https://doi.org/10.35319/lajed.202646643';

const STRINGS = {
  'skip':            { en: 'Skip to the estimates', es: 'Ir a las estimaciones' },
  'brand-full':      { en: 'Índice Satelital de Actividad Económica', es: 'Índice Satelital de Actividad Económica' },
  'nav-what':        { en: 'What it is', es: 'Qué es' },
  'nav-depts':       { en: 'Departments', es: 'Departamentos' },
  'nav-method':      { en: 'Method', es: 'Método' },
  'lang-other':      { en: 'Español', es: 'English' },
  'theme-to-dark':   { en: 'Dark', es: 'Oscuro' },
  'theme-to-light':  { en: 'Light', es: 'Claro' },
  'na':              { en: 'n/a', es: 's/d' },
  'load-error':      { en: 'The data file could not be loaded. Reload the page to try again.',
                       es: 'No se pudo cargar el archivo de datos. Recargue la página para intentarlo de nuevo.' },

  // Statement
  'place-bolivia':   { en: 'of Bolivia', es: 'de Bolivia' },
  'place-dept':      { en: 'of the department of {name}', es: 'del departamento de {name}' },
  'statement-fall':  { en: 'The ISAE estimates that the GDP {place} falls {value} in {year}.',
                       es: 'El ISAE estima que el PIB {place} cae {value} en {year}.' },
  'statement-rise':  { en: 'The ISAE estimates that the GDP {place} grows {value} in {year}.',
                       es: 'El ISAE estima que el PIB {place} crece {value} en {year}.' },
  'statement-flat':  { en: 'The ISAE estimates that the GDP {place} does not change in {year}.',
                       es: 'El ISAE estima que el PIB {place} no varía en {year}.' },
  'basis-one':       { en: 'The estimate uses real data from {from} to {to} and a projection for {proj}.',
                       es: 'La estimación usa datos reales de {from} a {to} y una proyección para {proj}.' },
  'basis-many':      { en: 'The estimate uses real data from {from} to {to} and projections from {pfrom} to {pto}.',
                       es: 'La estimación usa datos reales de {from} a {to} y proyecciones de {pfrom} a {pto}.' },
  'basis-final':     { en: 'The estimate uses real data for the twelve months of {year}.',
                       es: 'La estimación usa datos reales de los doce meses de {year}.' },
  'basis-interval':  { en: 'The 95% interval runs from {lo} to {hi}.',
                       es: 'El intervalo de 95 % va de {lo} a {hi}.' },

  // Readings
  'r-12':            { en: 'Last twelve months, {from} to {to}, with real data in every month',
                       es: 'Últimos doce meses, de {from} a {to}, con datos reales en todos los meses' },
  'r-smoke':         { en: 'Estimate for {year} with the adjustment for fire smoke described in the paper',
                       es: 'Estimación de {year} con el ajuste por humo de incendios descrito en el artículo' },
  'r-prev':          { en: 'Estimate for {year}, with its twelve months observed',
                       es: 'Estimación de {year}, con sus doce meses observados' },
  'updated':         { en: 'Updated {date}, with satellite readings through {through}. The last complete month is {month}. The site is updated every Sunday.',
                       es: 'Actualizado el {date}, con lecturas satelitales hasta el {through}. El último mes completo es {month}. El sitio se actualiza cada domingo.' },

  // What the ISAE is
  'what-title':      { en: 'What the ISAE is', es: 'Qué es el ISAE' },
  'what-1':          { en: `The Índice Satelital de Actividad Económica (ISAE) follows economic activity in Bolivia with the daily measurements of nitrogen dioxide (${NO2}) that the Sentinel-5P satellite takes over the eleven main urban areas of the country. ${NO2} is emitted when fuel is burned in transport, industry and power generation, and it stays in the air for a few hours, so its concentration over a city reflects the activity of those same days.`,
                       es: `El Índice Satelital de Actividad Económica (ISAE) sigue la actividad económica de Bolivia con las mediciones diarias de dióxido de nitrógeno (${NO2}) que el satélite Sentinel-5P toma sobre las once principales áreas urbanas del país. El ${NO2} se emite al quemar combustibles en el transporte, la industria y la generación eléctrica, y permanece pocas horas en el aire, de modo que su concentración sobre una ciudad refleja la actividad de esos mismos días.` },
  'what-2':          { en: 'The index is the twelve-month mean of that series, measured as a deviation from 2019. Its change over twelve months, multiplied by the elasticity of {beta} that the paper estimates with the departmental accounts of 2019 to 2024, gives the estimate of GDP growth. The index requires no official release and applies no price deflator.',
                       es: 'El índice es el promedio de doce meses de esa serie, medido como desviación respecto de 2019. Su variación en doce meses, multiplicada por la elasticidad de {beta} que el artículo estima con las cuentas departamentales de 2019 a 2024, da la estimación de crecimiento del PIB. El índice no requiere publicaciones oficiales ni aplica deflactores de precios.' },
  'what-3':          { en: 'The estimate for a calendar year is published once {n} months of that year are observed. The remaining months are projected with the model of the paper and are replaced by real data as they arrive.',
                       es: 'La estimación de un año calendario se publica cuando hay {n} meses observados de ese año. Los meses restantes se proyectan con el modelo del artículo y se reemplazan por datos reales a medida que llegan.' },
  'what-4':          { en: `The method and its validation against the official accounts are published in the <cite>Revista Latinoamericana de Desarrollo Económico</cite> (<a href="${PAPER_DOI}">Hernani-Limarino and Eid, 2026</a>).`,
                       es: `El método y su validación frente a las cuentas oficiales están publicados en la <cite>Revista Latinoamericana de Desarrollo Económico</cite> (<a href="${PAPER_DOI}">Hernani-Limarino y Eid, 2026</a>).` },
  'index-title':     { en: 'ISAE for Bolivia', es: 'ISAE de Bolivia' },
  'index-title-dept':{ en: 'ISAE', es: 'ISAE' },
  'index-note':      { en: `Twelve-month mean of the log deviation of ${NO2} from 2019, times 100. The dashed part uses projected months.`,
                       es: `Promedio de doce meses de la desviación logarítmica del ${NO2} respecto de 2019, por cien. El tramo punteado usa meses proyectados.` },
  'index-aria':      { en: 'Line of the ISAE by month, as a deviation from 2019. The figures can be downloaded as a CSV file.',
                       es: 'Línea del ISAE por mes, como desviación respecto de 2019. Las cifras se pueden descargar en un archivo CSV.' },

  // Figure
  'fig-title':       { en: 'Growth estimated by the ISAE, Bolivia and departments',
                       es: 'Crecimiento estimado por el ISAE, Bolivia y departamentos' },
  'legend-fall':     { en: 'contraction', es: 'contracción' },
  'legend-rise':     { en: 'growth', es: 'crecimiento' },
  'key-line':        { en: 'Line, estimated growth over the last twelve months', es: 'Línea, crecimiento estimado de los últimos doce meses' },
  'key-mark':        { en: 'Dot, estimate for the calendar year', es: 'Punto, estimación del año calendario' },
  'key-proj':        { en: 'Projected months', es: 'Meses proyectados' },
  'key-linked':      { en: 'Linked months', es: 'Meses enlazados' },
  'national-sub':    { en: 'eleven urban areas, weighted by population', es: 'once áreas urbanas, ponderadas por población' },
  'head-year':       { en: 'Estimate {year}', es: 'Estimación {year}' },
  'linked-short':    { en: 'linked', es: 'enlazados' },
  'tt-12':           { en: 'Twelve months to {month}', es: 'Doce meses hasta {month}' },
  'tt-proj':         { en: 'projection', es: 'proyección' },
  'tt-linked':       { en: 'linked month', es: 'mes enlazado' },
  'tt-days':         { en: 'minimum of {n} valid days', es: 'mínimo de {n} días válidos' },
  'tt-isae':         { en: 'ISAE', es: 'ISAE' },
  'tt-growth':       { en: 'Estimated growth', es: 'Crecimiento estimado' },
  'fig-note':        { en: 'Each cell shows the estimated growth of the twelve months that end in that month, so the December cell is the estimate for the calendar year. Months through {month} come from the panel of the paper. Later months are linked to that panel through the year-on-year change in the daily readings.',
                       es: 'Cada celda muestra el crecimiento estimado de los doce meses que terminan en ese mes, de modo que la celda de diciembre es la estimación del año calendario. Los meses hasta {month} provienen del panel del artículo. Los meses posteriores están enlazados a ese panel mediante la variación interanual de las lecturas diarias.' },
  'fig-aria':        { en: 'Chart of the growth estimated by the ISAE for Bolivia over the last twelve months, by month, with the calendar-year estimates marked at each December, and one band of monthly cells for each of the nine departments. The annual figures are in the table below.',
                       es: 'Gráfico del crecimiento estimado por el ISAE para Bolivia en los últimos doce meses, por mes, con las estimaciones de cada año calendario marcadas en diciembre, y una banda de celdas mensuales para cada uno de los nueve departamentos. Las cifras anuales están en la tabla de abajo.' },
  'table-toggle':    { en: 'Show the annual estimates as a table', es: 'Ver las estimaciones anuales en una tabla' },
  'table-caption':   { en: 'GDP growth estimated by the ISAE, in percent.', es: 'Crecimiento del PIB estimado por el ISAE, en porcentaje.' },
  'table-prelim':    { en: '{year} is preliminary, with {n} months observed.', es: '{year} es preliminar, con {n} meses observados.' },
  'th-unit':         { en: 'Department', es: 'Departamento' },
  'th-interval':     { en: '95% interval, {year}', es: 'Intervalo de 95 %, {year}' },
  'csv-all':         { en: 'Download all series (CSV)', es: 'Descargar todas las series (CSV)' },

  // Method
  'method-title':    { en: 'How it is built', es: 'Cómo se construye' },
  'step-1':          { en: `Each day the Sentinel-5P satellite passes over Bolivia at about 13:30 local time, and its TROPOMI instrument measures the ${NO2} in the column of air above each urban area.`,
                       es: `Cada día el satélite Sentinel-5P pasa sobre Bolivia cerca de las 13:30, hora local, y su instrumento TROPOMI mide el ${NO2} en la columna de aire sobre cada área urbana.` },
  'step-2':          { en: 'The daily readings are averaged by month. The level of each department weights its urban areas by population, with Montero in Santa Cruz and Yacuiba in Tarija. The national level weights the eleven areas.',
                       es: 'Las lecturas diarias se promedian por mes. El nivel de cada departamento pondera sus áreas urbanas por población, con Montero en Santa Cruz y Yacuiba en Tarija. El nivel nacional pondera las once áreas.' },
  'step-3':          { en: 'The ISAE is the twelve-month mean of the log deviation of that level from 2019.',
                       es: 'El ISAE es el promedio de doce meses de la desviación logarítmica de ese nivel respecto de 2019.' },
  'step-4':          { en: 'Estimated growth is {beta} times the change in the ISAE over twelve months. The estimate for a calendar year is the December value.',
                       es: 'El crecimiento estimado es {beta} veces la variación del ISAE en doce meses. La estimación de un año calendario es el valor de diciembre.' },
  'step-5':          { en: 'When a year has at least {n} observed months, the remaining months are projected with a SARIMA (0,1,1)(0,1,1)<sub>12</sub> model. The interval reflects the uncertainty of the elasticity, of the projection and of the linking.',
                       es: 'Cuando un año tiene al menos {n} meses observados, los meses restantes se proyectan con un modelo SARIMA (0,1,1)(0,1,1)<sub>12</sub>. El intervalo refleja la incertidumbre de la elasticidad, de la proyección y del enlace.' },
  'step-6':          { en: 'Months through {month} are the city-month panel of the paper. Later months are linked to that panel through the year-on-year change in the daily readings, because the two extractions cover different measuring areas.',
                       es: 'Los meses hasta {month} corresponden al panel por ciudad y mes del artículo. Los meses posteriores se enlazan a ese panel mediante la variación interanual de las lecturas diarias, porque las dos extracciones cubren áreas de medición distintas.' },

  'limits-title':    { en: 'What to keep in mind', es: 'Qué tener en cuenta' },
  'limit-1':         { en: 'The departmental estimates rest on one or two urban areas each and are less precise than the national estimate.',
                       es: 'Las estimaciones departamentales se apoyan en una o dos áreas urbanas cada una y son menos precisas que la nacional.' },
  'limit-2':         { en: `Fire smoke raises ${NO2} in the lowlands between July and November. In Beni and Pando the readings of those months reflect mostly smoke. The paper describes an adjustment, and the adjusted national estimate appears next to the main one.`,
                       es: `El humo de los incendios eleva el ${NO2} en las tierras bajas entre julio y noviembre. En Beni y Pando las lecturas de esos meses reflejan sobre todo el humo. El artículo describe un ajuste, y la estimación nacional ajustada aparece junto a la principal.` },
  'limit-3':         { en: 'Clouds block the satellite reading. In the rainy season some urban areas have few valid days in a month.',
                       es: 'Las nubes impiden la lectura del satélite. En la época de lluvias algunas áreas urbanas tienen pocos días válidos en el mes.' },

  'sources-title':   { en: 'Paper, sources and licence', es: 'Artículo, fuentes y licencia' },
  'paper-cite':      { en: `Hernani-Limarino, W. and Eid, A. (2026). Smog, Not Lights. Tracking Bolivia’s 2024-2026 Recession from Space. <cite>Revista Latinoamericana de Desarrollo Económico</cite>, 24(46), 9–56. <a href="${PAPER_DOI}">${PAPER_DOI}</a>`,
                       es: `Hernani-Limarino, W. y Eid, A. (2026). Smog, no luces. Seguimiento de la recesión boliviana de 2024-2026 desde el espacio. <cite>Revista Latinoamericana de Desarrollo Económico</cite>, 24(46), 9–56. <a href="${PAPER_DOI}">${PAPER_DOI}</a>` },
  'sources-data':    { en: 'Contains modified Copernicus Sentinel data [2018–{year}], processed with Google Earth Engine (collection COPERNICUS/S5P/OFFL/L3_NO2). Code under the MIT licence, data under CC BY 4.0.',
                       es: 'Contiene datos modificados de Copernicus Sentinel [2018–{year}], procesados con Google Earth Engine (colección COPERNICUS/S5P/OFFL/L3_NO2). Código bajo licencia MIT, datos bajo CC BY 4.0.' },
  'link-repo':       { en: 'Code and data on GitHub', es: 'Código y datos en GitHub' },
  'link-json':       { en: 'Data file of this site (JSON)', es: 'Archivo de datos de este sitio (JSON)' },

  // Department page
  'back':            { en: 'Bolivia and all departments', es: 'Bolivia y todos los departamentos' },
  'f-cities':        { en: 'Urban areas measured', es: 'Áreas urbanas medidas' },
  'f-weight':        { en: 'Weight in the national index', es: 'Peso en el índice nacional' },
  'smoke-note':      { en: 'In this department the readings between July and November reflect mostly fire smoke.',
                       es: 'En este departamento las lecturas de julio a noviembre reflejan sobre todo el humo de los incendios.' },
  'c-growth':        { en: 'Estimated growth', es: 'Crecimiento estimado' },
  'c-growth-aria':   { en: 'Line of the growth estimated by the ISAE over the last twelve months, by month, with the calendar-year estimates marked at each December. The figures are in the tables below.',
                       es: 'Línea del crecimiento estimado por el ISAE en los últimos doce meses, por mes, con las estimaciones de cada año calendario marcadas en diciembre. Las cifras están en las tablas de abajo.' },
  'ta-title':        { en: 'Annual estimates', es: 'Estimaciones anuales' },
  'ta-year':         { en: 'Year', es: 'Año' },
  'ta-growth':       { en: 'Estimated growth', es: 'Crecimiento estimado' },
  'ta-interval':     { en: '95% interval', es: 'Intervalo de 95 %' },
  'ta-smoke':        { en: 'With smoke adjustment', es: 'Con ajuste por humo' },
  'ta-months':       { en: 'Months observed', es: 'Meses observados' },
  'ta-status':       { en: 'Status', es: 'Estado' },
  'st-final':        { en: 'final', es: 'final' },
  'st-preliminary':  { en: 'preliminary', es: 'preliminar' },
  'tb-title':        { en: 'Last 24 months', es: 'Últimos 24 meses' },
  'tb-month':        { en: 'Month', es: 'Mes' },
  'tb-isae':         { en: 'ISAE', es: 'ISAE' },
  'tb-growth':       { en: 'Growth, twelve months', es: 'Crecimiento, doce meses' },
  'tb-days':         { en: 'Valid days, minimum', es: 'Días válidos, mínimo' },
  'tb-source':       { en: 'Source', es: 'Fuente' },
  'src-p':           { en: 'panel of the paper', es: 'panel del artículo' },
  'src-l':           { en: 'linked', es: 'enlazado' },
  'src-j':           { en: 'projection', es: 'proyección' },
  'csv-unit':        { en: 'Download all months (CSV)', es: 'Descargar todos los meses (CSV)' },
  'others':          { en: 'Other departments', es: 'Otros departamentos' },
  'unknown-unit':    { en: 'This department is not in the data file.', es: 'Este departamento no está en el archivo de datos.' },
};

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
};

// Spanish unless the reader chose English or the browser is set to English.
let _lang = store.get('smog-lang');
if (_lang !== 'en' && _lang !== 'es') {
  _lang = (navigator.language || 'es').toLowerCase().startsWith('en') ? 'en' : 'es';
}
document.documentElement.setAttribute('lang', _lang);

function getLang() { return _lang; }

function T(key, params) {
  const s = STRINGS[key];
  if (!s) return key;
  let out = s[_lang] || s.en;
  if (params) for (const k in params) out = out.split('{' + k + '}').join(params[k]);
  return out;
}

function applyLang() {
  document.querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = T(el.getAttribute('data-i18n')); });
  const lb = document.getElementById('lang-toggle');
  if (lb) { lb.textContent = T('lang-other'); lb.setAttribute('lang', _lang === 'en' ? 'es' : 'en'); }
  applyThemeLabel();
}

function setLang(lang) {
  _lang = lang;
  store.set('smog-lang', lang);
  document.documentElement.setAttribute('lang', lang);
  applyLang();
  if (typeof window.onLangChange === 'function') window.onLangChange();
}

// Theme. The system setting applies until the reader chooses.
function currentTheme() {
  const set = document.documentElement.getAttribute('data-theme');
  if (set === 'dark' || set === 'light') return set;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function applyThemeLabel() {
  const tb = document.getElementById('theme-toggle');
  if (tb) tb.textContent = T(currentTheme() === 'dark' ? 'theme-to-light' : 'theme-to-dark');
}
(function initTheme() {
  const saved = store.get('smog-theme');
  if (saved === 'dark' || saved === 'light') document.documentElement.setAttribute('data-theme', saved);
})();

document.addEventListener('DOMContentLoaded', () => {
  applyLang();
  const lb = document.getElementById('lang-toggle');
  if (lb) lb.addEventListener('click', () => setLang(_lang === 'en' ? 'es' : 'en'));
  const tb = document.getElementById('theme-toggle');
  if (tb) tb.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    store.set('smog-theme', next);
    applyThemeLabel();
  });
});
