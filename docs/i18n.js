// Language and theme. Loaded first on every page.
// Strings may contain markup written here. Values that come from the data are escaped by the callers.

const NO2 = 'NO<sub>2</sub>';

const STRINGS = {
  'skip':            { en: 'Skip to the figures', es: 'Ir a las cifras' },
  'nav-method':      { en: 'Method', es: 'Método' },
  'nav-data':        { en: 'Data', es: 'Datos' },
  'lang-other':      { en: 'Español', es: 'English' },
  'theme-to-dark':   { en: 'Dark', es: 'Oscuro' },
  'theme-to-light':  { en: 'Light', es: 'Claro' },
  'na':              { en: 'n/a', es: 's/d' },
  'load-error':      { en: 'The data file could not be loaded. Reload the page to try again.',
                       es: 'No se pudo cargar el archivo de datos. Recargue la página para intentarlo de nuevo.' },

  // Statement
  'lower':           { en: 'lower', es: 'menor' },
  'higher':          { en: 'higher', es: 'mayor' },
  'statement':       { en: `In the twelve months to {month}, ${NO2} over {place} was {value} {dir} than in the twelve months before.`,
                       es: `En los doce meses hasta {month}, el ${NO2} sobre {place} fue {value} {dir} que en los doce meses anteriores.` },
  'statement-flat':  { en: `In the twelve months to {month}, ${NO2} over {place} was the same as in the twelve months before.`,
                       es: `En los doce meses hasta {month}, el ${NO2} sobre {place} fue igual al de los doce meses anteriores.` },
  'place-national':  { en: 'eleven Bolivian urban areas', es: 'once áreas urbanas de Bolivia' },

  // Recent readings
  'r-month':         { en: '{month} against {prev}', es: '{month} frente a {prev}' },
  'r-month-low':     { en: '{n} of {total} cities had fewer than {days} valid days.',
                       es: '{n} de {total} ciudades tuvieron menos de {days} días válidos.' },
  'r-month-low-1':   { en: '1 of {total} cities had fewer than {days} valid days.',
                       es: '1 de {total} ciudades tuvo menos de {days} días válidos.' },
  'r-month-days':    { en: '{n} valid days.', es: '{n} días válidos.' },
  'r-month-days-low':{ en: '{n} valid days, fewer than the {days} the paper requires.',
                       es: '{n} días válidos, menos que los {days} que exige el artículo.' },
  'r-28':            { en: 'Last 28 days, to {date}, against the same days a year earlier',
                       es: 'Últimos 28 días, hasta el {date}, frente a los mismos días de un año antes' },
  'r-28-cities':     { en: '{n} of {total} cities had enough readings.',
                       es: '{n} de {total} ciudades tuvieron lecturas suficientes.' },
  'r-28-none':       { en: 'Too few readings in the last 28 days.', es: 'Lecturas insuficientes en los últimos 28 días.' },
  'r-caveat':        { en: 'Single months and 28-day windows vary widely with cloud cover and fire smoke. The twelve-month change is the reference figure.',
                       es: 'Los meses individuales y las ventanas de 28 días varían mucho con la nubosidad y el humo de incendios. La variación de doce meses es la cifra de referencia.' },

  // Figure
  'fig-title':       { en: 'Change against a year earlier, national and by city',
                       es: 'Variación frente a un año antes, nacional y por ciudad' },
  'mode-label':      { en: 'City bands show', es: 'Las bandas muestran' },
  'mode-12':         { en: '12 months', es: '12 meses' },
  'mode-3':          { en: '3 months', es: '3 meses' },
  'mode-1':          { en: '1 month', es: '1 mes' },
  'legend-less':     { en: `less ${NO2} than a year earlier`, es: `menos ${NO2} que un año antes` },
  'legend-more':     { en: 'more', es: 'más' },
  'key-bars':        { en: 'Bars, single months', es: 'Barras, meses individuales' },
  'key-line':        { en: 'Line, twelve months', es: 'Línea, doce meses' },
  'key-linked':      { en: 'Linked months', es: 'Meses enlazados' },
  'key-low':         { en: 'Fewer than {days} valid days', es: 'Menos de {days} días válidos' },
  'national-name':   { en: 'Bolivia', es: 'Bolivia' },
  'national-sub':    { en: 'eleven cities, weighted by population', es: 'once ciudades, ponderadas por población' },
  'head-12':         { en: '12 months to {month}', es: '12 meses a {month}' },
  'head-3':          { en: '3 months to {month}', es: '3 meses a {month}' },
  'head-1':          { en: '{month}', es: '{month}' },
  'linked-short':    { en: 'linked', es: 'enlazados' },
  'tt-month':        { en: 'month', es: 'mes' },
  'tt-12':           { en: '12 months', es: '12 meses' },
  'tt-3':            { en: '3 months', es: '3 meses' },
  'tt-days':         { en: '{n} valid days', es: '{n} días válidos' },
  'tt-linked':       { en: 'linked month', es: 'mes enlazado' },
  'tt-none':         { en: 'no reading', es: 'sin lectura' },
  'fig-note':        { en: 'Months through {month} come from the panel of the paper. Later months are linked. Each one takes the panel value of the same month a year earlier and applies the year-on-year change measured in the daily readings.',
                       es: 'Los meses hasta {month} provienen del panel del artículo. Los meses posteriores están enlazados. Cada uno toma el valor del panel del mismo mes del año anterior y le aplica la variación interanual medida en las lecturas diarias.' },
  'fig-aria':        { en: 'Chart of the national change in NO2 against a year earlier, by month, with one band of monthly cells for each of the eleven cities. The same figures are in the table below.',
                       es: 'Gráfico de la variación nacional del NO2 frente a un año antes, por mes, con una banda de celdas mensuales para cada una de las once ciudades. Las mismas cifras están en la tabla de abajo.' },
  'table-toggle':    { en: 'Show the latest figures as a table', es: 'Ver las últimas cifras en una tabla' },
  'th-city':         { en: 'City', es: 'Ciudad' },
  'th-weight':       { en: 'Weight', es: 'Peso' },
  'th-12':           { en: '12 months', es: '12 meses' },
  'th-3':            { en: '3 months', es: '3 meses' },
  'th-1':            { en: '1 month', es: '1 mes' },
  'th-28':           { en: '28 days', es: '28 días' },
  'th-days':         { en: 'Valid days, latest month', es: 'Días válidos, último mes' },
  'csv-all':         { en: 'Download all cities and months (CSV)', es: 'Descargar todas las ciudades y meses (CSV)' },

  // Method
  'method-title':    { en: 'How the figures are built', es: 'Cómo se construyen las cifras' },
  'step-1':          { en: `Each day the Sentinel-5P satellite passes over Bolivia at about 13:30 local time. Its TROPOMI instrument measures the ${NO2} in the column of air above each city.`,
                       es: `Cada día el satélite Sentinel-5P pasa sobre Bolivia cerca de las 13:30, hora local. Su instrumento TROPOMI mide el ${NO2} en la columna de aire sobre cada ciudad.` },
  'step-2':          { en: 'The daily readings over each urban area are averaged by month.',
                       es: 'Las lecturas diarias sobre cada área urbana se promedian por mes.' },
  'step-3':          { en: 'Months through {month} are the city-month panel of the paper. Later months are linked to that panel through the year-on-year change in the daily readings. This keeps two different measuring areas from being compared with each other.',
                       es: 'Los meses hasta {month} corresponden al panel por ciudad y mes del artículo. Los meses posteriores se enlazan a ese panel mediante la variación interanual de las lecturas diarias. Así se evita comparar entre sí dos áreas de medición distintas.' },
  'step-4':          { en: 'The national figure weights the eleven cities by population. {a} and {b} carry {share} of the weight.',
                       es: 'La cifra nacional pondera las once ciudades por población. {a} y {b} concentran el {share} del peso.' },
  'step-5':          { en: 'Changes are measured in logs, as in the paper, and shown here as percent changes. The twelve-month change compares the average of the last twelve months with the average of the twelve before. The charts use a ratio scale, on which a fall by half and a doubling are equally far from zero.',
                       es: 'Las variaciones se miden en logaritmos, como en el artículo, y se muestran aquí como variaciones porcentuales. La variación de doce meses compara el promedio de los últimos doce meses con el promedio de los doce anteriores. Los gráficos usan una escala de razones, en la que una caída a la mitad y una duplicación quedan a la misma distancia de cero.' },

  'limits-title':    { en: 'What to keep in mind', es: 'Qué tener en cuenta' },
  'limit-1':         { en: `${NO2} comes mostly from burning fuel in vehicles, industry and power plants, so it follows activity in cities. It also rises with smoke from fires, mainly in the lowlands between July and November.`,
                       es: `El ${NO2} proviene sobre todo de la quema de combustibles en vehículos, industria y generación eléctrica, por lo que sigue la actividad urbana. También aumenta con el humo de los incendios, sobre todo en las tierras bajas entre julio y noviembre.` },
  'limit-2':         { en: 'Clouds block the satellite reading. In the rainy season some cities have few valid days, and those months are marked.',
                       es: 'Las nubes impiden la lectura del satélite. En la época de lluvias algunas ciudades tienen pocos días válidos, y esos meses aparecen marcados.' },
  'limit-3':         { en: `The site reports ${NO2}. It does not convert the readings into GDP. The paper estimates that relation with annual data.`,
                       es: `El sitio informa sobre ${NO2}. No convierte las lecturas en PIB. El artículo estima esa relación con datos anuales.` },

  'sources-title':   { en: 'Sources and licence', es: 'Fuentes y licencia' },
  'sources-data':    { en: 'Contains modified Copernicus Sentinel data [2018–{year}], processed with Google Earth Engine (collection COPERNICUS/S5P/OFFL/L3_NO2). The site is updated every Sunday. Code under the MIT licence, data under CC BY 4.0.',
                       es: 'Contiene datos modificados de Copernicus Sentinel [2018–{year}], procesados con Google Earth Engine (colección COPERNICUS/S5P/OFFL/L3_NO2). El sitio se actualiza cada domingo. Código bajo licencia MIT, datos bajo CC BY 4.0.' },
  'sources-paper':   { en: 'Companion to Hernani-Limarino, W. and Eid, A. (2026).', es: 'Complemento de Hernani-Limarino, W. y Eid, A. (2026).' },
  'link-repo':       { en: 'Code and data on GitHub', es: 'Código y datos en GitHub' },
  'link-json':       { en: 'Data file of this site (JSON)', es: 'Archivo de datos de este sitio (JSON)' },
  'updated':         { en: 'Updated {date}. Satellite readings through {through}.',
                       es: 'Actualizado el {date}. Lecturas satelitales hasta el {through}.' },

  // City page
  'back':            { en: 'All cities', es: 'Todas las ciudades' },
  'f-dept':          { en: 'Department', es: 'Departamento' },
  'f-weight':        { en: 'Weight in the national figure', es: 'Peso en la cifra nacional' },
  'f-area':          { en: 'Area of the daily readings', es: 'Área de las lecturas diarias' },
  'f-area-val':      { en: 'circle of {r} km radius', es: 'círculo de {r} km de radio' },
  'c-change':        { en: 'Change against a year earlier', es: 'Variación frente a un año antes' },
  'c-level':         { en: `Monthly ${NO2}, micromoles per square metre`, es: `${NO2} mensual, micromoles por metro cuadrado` },
  'c-weekly':        { en: 'Last 28 days against a year earlier, week by week', es: 'Últimos 28 días frente a un año antes, semana a semana' },
  'c-change-aria':   { en: 'Bars show each month against the same month a year earlier. The line shows twelve months against the twelve before. The figures are in the table below.',
                       es: 'Las barras muestran cada mes frente al mismo mes de un año antes. La línea muestra doce meses frente a los doce anteriores. Las cifras están en la tabla de abajo.' },
  'c-level-aria':    { en: 'Line of the monthly NO2 level. The figures are in the table below.',
                       es: 'Línea del nivel mensual de NO2. Las cifras están en la tabla de abajo.' },
  'c-weekly-aria':   { en: 'Bars show the last 28 days against the same days a year earlier, for each week of the last two years.',
                       es: 'Las barras muestran los últimos 28 días frente a los mismos días de un año antes, para cada semana de los últimos dos años.' },
  'tt-28':           { en: '28 days to {date}', es: '28 días hasta el {date}' },
  'tb-title':        { en: 'Last 24 months', es: 'Últimos 24 meses' },
  'tb-month':        { en: 'Month', es: 'Mes' },
  'tb-no2':          { en: `${NO2}, µmol/m²`, es: `${NO2}, µmol/m²` },
  'tb-yoy':          { en: 'Against a year earlier', es: 'Frente a un año antes' },
  'tb-12':           { en: '12 months', es: '12 meses' },
  'tb-days':         { en: 'Valid days', es: 'Días válidos' },
  'tb-source':       { en: 'Source', es: 'Fuente' },
  'src-p':           { en: 'panel of the paper', es: 'panel del artículo' },
  'src-l':           { en: 'linked', es: 'enlazado' },
  'src-m':           { en: 'no reading', es: 'sin lectura' },
  'csv-city':        { en: 'Download all months (CSV)', es: 'Descargar todos los meses (CSV)' },
  'other-cities':    { en: 'Other cities', es: 'Otras ciudades' },
  'unknown-city':    { en: 'This city is not in the data file.', es: 'Esta ciudad no está en el archivo de datos.' },
};

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
};

let _lang = store.get('smog-lang');
if (_lang !== 'en' && _lang !== 'es') {
  _lang = (navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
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
