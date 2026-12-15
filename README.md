# 🏭 Smog Tracker — Bolivia Economic Activity Monitor

Weekly tropospheric NO₂ over 11 Bolivian metropolitan areas, updated
automatically every Sunday from ESA Sentinel-5P TROPOMI. Operational
companion to:

> Hernani-Limarino, W. & Eid, A. (2026). *Smog, Not Lights. Tracking
> Bolivia's 2024–2026 Recession from Space.* SSRN.

## Dashboard

**[wernerhl.github.io/smog-tracker](https://wernerhl.github.io/smog-tracker)**

The home page states the national change of the last twelve months against
the twelve before, and shows one figure on a single month axis. The national
chart sits on top and each city runs below it as a band of monthly cells.
Blue means less NO₂ than a year earlier and brown means more. Each city has
its own page with charts, a table and a CSV download. The site is available
in Spanish and English, in light and dark themes, and loads no third-party
resources.

## What this measures

Tropospheric NO₂ from satellite is a near-direct proxy for fossil-fuel
combustion. When transport halts, factories close, or fuel becomes
unavailable, NO₂ drops within days. Changes against a year earlier isolate
changes in metropolitan activity from the seasonal cycle.

## Data

| | |
|---|---|
| Source | Copernicus Sentinel-5P TROPOMI OFFL L3 NO₂ (`COPERNICUS/S5P/OFFL/L3_NO2`) |
| Coverage | 11 Bolivian metropolitan areas, listed in `config.json` |
| Paper panel | City-month means over rectangles, July 2018 to June 2026 (`data/paper/`) |
| Daily files | Daily means over circles of radius `buffer_km`, pulled every week (`data/raw/`) |
| Lag | A few days (TROPOMI publication delay) |
| Update | Every Sunday 06:00 UTC via GitHub Actions |

## Repository layout

```
smog-tracker/
├── config.json                       11 ROIs, thresholds, collection IDs
├── extraction/
│   ├── extract_tropomi.py            incremental pull of the last 14 days
│   ├── backfill.py                   one-shot pull from 2018-07
│   ├── compute_indicators.py         monthly linking, national and city indicators, 28-day series
│   ├── generate_dashboard_json.py    docs/data/dashboard.json and the city pages
│   ├── city_page.html                template of the city pages
│   └── requirements.txt
├── data/
│   ├── paper/s5p_no2_monthly.csv     the paper's city-month panel
│   ├── raw/tropomi_daily_YYYY.csv    daily readings by ROI, one file per year
│   ├── monthly/monthly_no2.csv       city-month levels with source and valid days
│   ├── monthly/centered_12m.csv      city indicators
│   ├── national/national_monthly.csv national indicators
│   ├── weekly/weekly_28d.csv         city 28-day change against a year earlier
│   └── national/national_weekly.csv  national 28-day change against a year earlier
├── docs/                             GitHub Pages
│   ├── index.html, style.css         home page and styles
│   ├── i18n.js, charts.js            language, theme and shared chart code
│   ├── app.js, metro.js              home page and city page
│   ├── fonts/                        Archivo, SIL Open Font License
│   ├── data/dashboard.json           data file read by the site
│   └── metros/<id>.html              city pages, generated
└── .github/workflows/weekly_update.yml
```

`data/weekly/weekly_no2.csv`, `data/anomalies/` and
`data/national/national_aggregate.csv` come from an earlier version and are
no longer written.

## Methodology (summary)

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
   valid days are flagged in the data and hatched on the site. A city-month
   that cannot be linked is recorded as missing and is never imputed. The
   national change of that month is then measured on the cities present in
   both years.

5. **National aggregate.** Population-weighted mean of the city levels, then
   logs, as in the paper.

6. **Indicators.** `yoy` is the log change of a month against the same month a
   year earlier. `trailing_yoy` is the mean of the last twelve months of logs
   against the mean of the twelve before, and is the headline figure.
   `centered_yoy` is the same on a centred window. All are multiplied by 100.
   The site converts them to percent changes for display.

7. **28-day supplement.** The mean of the last 28 calendar days (10 valid
   days or more) against the window ending 364 days earlier, computed within
   the daily files. The national value uses the cities present in both
   windows and needs 75 % of the population weight.

8. **Status field.** `dashboard.json` keeps the `status` field of the first
   version, green above +5, red below −5 and yellow in between, applied to
   `trailing_yoy`. The site no longer shows it.

Check on the linking, using the 84 months where both extractions exist. The
national year-on-year change from the daily files has a correlation of 0.955
with the same change from the panel, a mean difference of 0.4 log points and
a mean absolute difference of 4.5.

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
- Wet season (Nov–Mar) in the highlands has few valid days in some months.
  Those months are flagged.
- Fire smoke raises NO₂ in the lowlands between July and November. The site
  shows raw readings, without the paper's smoke correction.
- The 12-month trailing change is the headline indicator. Single months and
  28-day windows have high noise.
- **We do not back out PIB-implied values.** The dashboard shows combustion
  activity proxy only — applying the paper's annual β=0.53 to weekly
  readings would be misleading.

## License

Data CC-BY 4.0 · Code MIT.

## Citation

> Hernani-Limarino, W. & Eid, A. (2026). *Smog, Not Lights. Tracking
> Bolivia's 2024–2026 Recession from Space.* SSRN.
