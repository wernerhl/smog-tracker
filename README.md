# ISAE Bolivia

The ISAE, Índice Satelital de Actividad Económica, follows economic activity
in Bolivia with daily satellite measurements of tropospheric NO₂ over eleven
urban areas. This repository computes the index every week, for Bolivia and
for its nine departments, and publishes the estimate of annual GDP growth.

The method is published in:

> Hernani-Limarino, W. and Eid, A. (2026). Smog, Not Lights. Tracking
> Bolivia's 2024-2026 Recession from Space. *Revista Latinoamericana de
> Desarrollo Económico*, 24(46), 9–56.
> https://doi.org/10.35319/lajed.202646643

## Site

**[wernerhl.github.io/smog-tracker](https://wernerhl.github.io/smog-tracker)**

The home page states the latest estimate of annual growth, the months it
rests on and the date of the last update. It explains what the index is, and
shows the estimate for Bolivia and for each department on a single month
axis. Each department has its own page with charts, tables and a CSV
download. The site is available in Spanish and English, in light and dark
themes, and loads no third-party resources.

## The index

1. **Level.** The NO₂ level of a department is the population-weighted mean of
   its urban areas. Montero enters Santa Cruz and Yacuiba enters Tarija. The
   national level weights the eleven areas.

2. **ISAE.** The index is the mean over twelve months of 100 times the log
   deviation of that level from 2019.

3. **Estimated growth.** Growth over twelve months is the elasticity of the
   paper, 0.545 (standard error 0.103), times the change in the index over
   those twelve months.

4. **Annual estimate.** The estimate for a calendar year is the December
   value. It is published once six months of the year are observed. The
   remaining months are projected with the airline model of the paper, SARIMA
   (0,1,1)(0,1,1)12 on the log level, and are replaced by real data as they
   arrive. A year with twelve observed months is final.

5. **Interval.** The 95 percent interval of a preliminary year combines the
   uncertainty of the elasticity, of the projected months and of the linking
   described below.

6. **Smoke adjustment.** As in the paper, the level of an urban area in the
   fire months, July to November, can be scaled by its loading on a smoke gauge
   built from Trinidad and Cobija. The adjusted estimate is reported next to
   the main one for Bolivia, La Paz, Santa Cruz and Tarija.

The elasticity, the minimum number of months and the smoke loadings are in
`config.json`.

## Data

| | |
|---|---|
| Source | Copernicus Sentinel-5P TROPOMI OFFL L3 NO₂ (`COPERNICUS/S5P/OFFL/L3_NO2`) |
| Coverage | 11 Bolivian urban areas in 9 departments, listed in `config.json` |
| Paper panel | City-month means over rectangles, July 2018 to June 2026 (`data/paper/`) |
| Daily files | Daily means over circles of radius `buffer_km`, pulled every week (`data/raw/`) |
| Lag | A few days (TROPOMI publication delay) |
| Update | Every Sunday 06:00 UTC via GitHub Actions |

## Linking the months after the paper

1. **Paper panel.** Months through June 2026 are the city-month panel of the
   paper, computed over rectangles centred on each city. These values are
   never recomputed.

2. **Daily readings.** The weekly job pulls the spatial mean of
   `tropospheric_NO2_column_number_density` over a circle around each city.
   Several orbits on one day are averaged into one daily value.

3. **Linking.** A circle and a rectangle give different NO₂ levels for the
   same city and month, so a level from the daily files is never placed next
   to a level from the panel. For a city `c` and a month `M` after the panel,
   `value(c, M) = value(c, M−12) × daily(c, M) / daily(c, M−12)`. The linked
   month keeps the level of the panel and carries the year-on-year change
   measured in the daily files. A month enters once the daily files reach
   past its last day.

4. **Coverage.** A city-month is linked when the month and its base month
   each have at least 5 valid days. Months under the paper's threshold of 15
   valid days are flagged in the data. A city-month that cannot be linked is
   recorded as missing and is never imputed. The change of that month is then
   measured on the cities present in both years.

Check on the linking, using the 84 months where both extractions exist. The
national year-on-year change from the daily files has a correlation of 0.955
with the same change from the panel, a mean difference of 0.4 log points and
a mean absolute difference of 4.5.

## Repository layout

```
smog-tracker/
├── config.json                       urban areas, elasticity, smoke loadings, collection IDs
├── extraction/
│   ├── extract_tropomi.py            incremental pull of the last 14 days
│   ├── backfill.py                   one-shot pull from 2018-07
│   ├── compute_indicators.py         monthly linking and NO2 indicators by urban area, then isae.py
│   ├── isae.py                       ISAE and annual growth estimates, Bolivia and departments
│   ├── generate_dashboard_json.py    docs/data/dashboard.json and the department pages
│   ├── department_page.html          template of the department pages
│   └── requirements.txt
├── data/
│   ├── paper/s5p_no2_monthly.csv     the paper's city-month panel
│   ├── raw/tropomi_daily_YYYY.csv    daily readings by urban area, one file per year
│   ├── isae/isae_monthly.csv         index and twelve-month growth, by unit and month
│   ├── isae/isae_annual.csv          annual estimates with intervals, by unit and year
│   ├── monthly/monthly_no2.csv       city-month levels with source and valid days
│   ├── monthly/daily_circles_monthly.csv  monthly means of the daily readings
│   ├── monthly/centered_12m.csv      NO2 indicators by urban area
│   ├── national/national_monthly.csv national NO2 indicators
│   ├── weekly/weekly_28d.csv         28-day NO2 change against a year earlier, by urban area
│   └── national/national_weekly.csv  the same for the eleven areas together
├── docs/                             GitHub Pages
│   ├── index.html, style.css         home page and styles
│   ├── i18n.js, charts.js            language, theme and shared chart code
│   ├── app.js, dept.js               home page and department page
│   ├── fonts/                        Archivo, SIL Open Font License
│   ├── data/dashboard.json           data file read by the site
│   ├── departamentos/<id>.html       department pages, generated
│   └── metros/<id>.html              redirects from the earlier city pages
└── .github/workflows/weekly_update.yml
```

`data/weekly/weekly_no2.csv`, `data/anomalies/` and
`data/national/national_aggregate.csv` come from an earlier version and are
no longer written.

## Local setup

```bash
git clone https://github.com/wernerhl/smog-tracker.git
cd smog-tracker
python -m venv .venv && source .venv/bin/activate
pip install -r extraction/requirements.txt

# Authenticate Earth Engine (service-account JSON for production)
export GEE_SERVICE_ACCOUNT_EMAIL="…@…iam.gserviceaccount.com"
export GEE_SERVICE_ACCOUNT_KEY="$(cat /path/to/key.json)"

# One-time backfill
python extraction/backfill.py

# Incremental (what GH Actions runs weekly)
python extraction/extract_tropomi.py
python extraction/compute_indicators.py
python extraction/generate_dashboard_json.py
```

## GitHub Secrets (production)

| Secret | Value |
|---|---|
| `GEE_SERVICE_ACCOUNT_EMAIL` | `…@…iam.gserviceaccount.com` |
| `GEE_SERVICE_ACCOUNT_KEY` | Full contents of the service-account JSON file |
| `GCP_PROJECT_ID` | The GCP project the service account belongs to |

## Limitations

- TROPOMI overpass ~13:30 local → measures daytime activity (commute peak).
- The departmental estimates rest on one or two urban areas each and are
  less precise than the national estimate.
- Fire smoke raises NO₂ in the lowlands between July and November. In Beni and
  Pando the readings of those months reflect mostly smoke.
- Wet season (Nov–Mar) in the highlands has few valid days in some months.
- The interval of a preliminary year covers the elasticity, the projection
  and the linking. It does not cover the error of the GDP relation in a
  particular department and year.

## License

Data CC-BY 4.0 · Code MIT.

## Citation

> Hernani-Limarino, W. and Eid, A. (2026). Smog, Not Lights. Tracking
> Bolivia's 2024-2026 Recession from Space. *Revista Latinoamericana de
> Desarrollo Económico*, 24(46), 9–56.
> https://doi.org/10.35319/lajed.202646643
