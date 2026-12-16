#!/usr/bin/env python3
"""
Generate docs/data/dashboard.json and the department pages from the computed indicators.

The site reads the `isae` block. Growth figures in it are estimates of GDP growth
in percent, the elasticity of the paper times the change in the index.

The `national` and `metros` blocks keep the NO2 series by urban area of the
earlier versions of the file. Changes in those blocks are log changes times 100.
"""
import json
import os

import numpy as np
import pandas as pd

with open("config.json") as f:
    cfg = json.load(f)
ROI_META = {r["id"]: r for r in cfg["rois"]}
POP_TOTAL = sum(r["pop"] for r in cfg["rois"])
LOW_COVERAGE_DAYS = 15
WEEKS_KEPT = 105

os.makedirs("docs/data", exist_ok=True)

natl_m = pd.read_csv("data/national/national_monthly.csv", index_col=0, parse_dates=True)
natl_w = pd.read_csv("data/national/national_weekly.csv", index_col=0, parse_dates=True)
metro_c12 = pd.read_csv("data/monthly/centered_12m.csv", parse_dates=["date"])
metro_wk = pd.read_csv("data/weekly/weekly_28d.csv", parse_dates=["date"])


def status(val):
    if pd.isna(val):
        return "nodata"
    if val > 5:
        return "green"
    if val < -5:
        return "red"
    return "yellow"


def safe(v, nd=2):
    if v is None or pd.isna(v):
        return None
    return round(float(v), nd)


def col(series, nd=2):
    return [safe(v, nd) for v in series]


def sig(v, digits=4):
    if v is None or pd.isna(v):
        return None
    return float(f"{float(v):.{digits}g}")


SRC = {"paper": "p", "linked": "l", "missing": "m"}
months = [d.strftime("%Y-%m") for d in natl_m.index]
week_index = natl_w.index[-WEEKS_KEPT:]
weeks = [d.strftime("%Y-%m-%d") for d in week_index]
panel_last = natl_m.index[natl_m.source == "paper"].max()

# ── National ────────────────────────────────────────────────────────
last_c12 = natl_m.centered_yoy.dropna()
last_trail = natl_m.trailing_yoy.dropna()
last_yoy = natl_m.yoy.dropna()
last_w = natl_w.yoy_28d.dropna()

national = {
    "centered_yoy": safe(last_c12.iloc[-1]),
    "centered_yoy_date": last_c12.index[-1].strftime("%Y-%m"),
    "trailing_yoy": safe(last_trail.iloc[-1]),
    "trailing_yoy_date": last_trail.index[-1].strftime("%Y-%m"),
    "status": status(float(last_trail.iloc[-1])),
    "yoy": safe(last_yoy.iloc[-1]),
    "yoy_date": last_yoy.index[-1].strftime("%Y-%m"),
    "n_rois": int(natl_m.n_rois.loc[last_yoy.index[-1]]),
    "n_low_coverage": int(natl_m.n_low_coverage.loc[last_yoy.index[-1]]),
    "yoy_28d": safe(last_w.iloc[-1]) if len(last_w) else None,
    "yoy_28d_end": last_w.index[-1].strftime("%Y-%m-%d") if len(last_w) else None,
    "yoy_28d_cities": int(natl_w.n_rois.loc[last_w.index[-1]]) if len(last_w) else None,
    "monthly_series": [
        {"month": d.strftime("%Y-%m"), "centered_yoy": safe(r.centered_yoy, 1), "trailing_yoy": safe(r.trailing_yoy, 1)}
        for d, r in natl_m.tail(48).iterrows()
    ],
    "series": {
        "yoy": col(natl_m.yoy),
        "trailing_yoy": col(natl_m.trailing_yoy),
        "centered_yoy": col(natl_m.centered_yoy),
        "dev_2019": col(natl_m.log_dev_2019),
        "source": "".join(SRC[s] for s in natl_m.source),
        "n_rois": [int(v) for v in natl_m.n_rois],
        "n_low_coverage": [int(v) for v in natl_m.n_low_coverage],
    },
    "weekly": {
        "yoy_28d": col(natl_w.yoy_28d.reindex(week_index)),
        "n_rois": [int(v) for v in natl_w.n_rois.reindex(week_index)],
    },
}

# ── Cities ──────────────────────────────────────────────────────────
metros = {}
for roi_id, meta in ROI_META.items():
    mc = metro_c12[metro_c12.roi == roi_id].set_index("date").sort_index().reindex(natl_m.index)
    mw = metro_wk[metro_wk.roi == roi_id].set_index("date").sort_index()

    v_c12 = mc.centered_yoy.dropna()
    v_trail = mc.trailing_yoy.dropna()
    v_yoy = mc.yoy.dropna()
    v_w = mw.yoy_28d.dropna()
    linked = mc.source == "linked"
    last_days = mc.n_days_daily.loc[v_yoy.index[-1]] if len(v_yoy) else np.nan
    last_linked = bool(linked.loc[v_yoy.index[-1]]) if len(v_yoy) else False

    metros[roi_id] = {
        "name": meta["name"],
        "dept": meta["dept"],
        "altitude": meta["altitude"],
        "lat": meta["lat"],
        "lon": meta["lon"],
        "buffer_km": meta["buffer_km"],
        "pop": meta["pop"],
        "weight": round(meta["pop"] / POP_TOTAL, 4),
        "centered_yoy": safe(v_c12.iloc[-1]) if len(v_c12) else None,
        "centered_yoy_date": v_c12.index[-1].strftime("%Y-%m") if len(v_c12) else None,
        "trailing_yoy": safe(v_trail.iloc[-1]) if len(v_trail) else None,
        "trailing_yoy_date": v_trail.index[-1].strftime("%Y-%m") if len(v_trail) else None,
        "status": status(float(v_trail.iloc[-1])) if len(v_trail) else "nodata",
        "yoy": safe(v_yoy.iloc[-1]) if len(v_yoy) else None,
        "yoy_date": v_yoy.index[-1].strftime("%Y-%m") if len(v_yoy) else None,
        "n_days": int(last_days) if last_linked and pd.notna(last_days) else None,
        "low_coverage": bool(last_linked and pd.notna(last_days) and last_days < LOW_COVERAGE_DAYS),
        "yoy_28d": safe(v_w.iloc[-1]) if len(v_w) else None,
        "yoy_28d_end": v_w.index[-1].strftime("%Y-%m-%d") if len(v_w) else None,
        "sparkline_28d": col(mw.yoy_28d.tail(52), 1),
        "monthly_series": [
            {"month": d.strftime("%Y-%m"), "centered_yoy": safe(r.centered_yoy, 1),
             "trailing_yoy": safe(r.trailing_yoy, 1), "no2": sig(r.no2_monthly, 6)}
            for d, r in mc.tail(48).iterrows()
        ],
        "series": {
            "no2": [sig(v) for v in mc.no2_monthly],
            "yoy": col(mc.yoy),
            "trailing_yoy": col(mc.trailing_yoy),
            # valid days in the daily files, reported for linked months only
            "n_days": [int(v) if (l and pd.notna(v)) else None for v, l in zip(mc.n_days_daily, linked)],
            "source": "".join(SRC.get(s, "m") for s in mc.source.fillna("missing")),
        },
        "weekly": {"yoy_28d": col(mw.yoy_28d.reindex(week_index))},
    }

# ── ISAE by department and for Bolivia ──────────────────────────────
isae_m = pd.read_csv("data/isae/isae_monthly.csv", parse_dates=["date"])
isae_a = pd.read_csv("data/isae/isae_annual.csv")
monthly_src = pd.read_csv("data/monthly/monthly_no2.csv", parse_dates=["date"])
days = monthly_src[monthly_src.source == "linked"].pivot(index="date", columns="roi", values="n_days_daily")

isae_index = pd.DatetimeIndex(sorted(isae_m.date.unique()))
isae_months = [d.strftime("%Y-%m") for d in isae_index]
CODE = {"paper": "p", "linked": "l", "projected": "j"}
ROI_NAME = {r["id"]: r["name"] for r in cfg["rois"]}


def slug(name):
    import re
    import unicodedata
    t = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", t.lower()).strip("_")


unit_cities = {"bolivia": [r["id"] for r in cfg["rois"]]}
unit_name = {"bolivia": "Bolivia"}
for r in cfg["rois"]:
    unit_cities.setdefault(slug(r["dept"]), []).append(r["id"])
    unit_name[slug(r["dept"])] = r["dept"]

units = {}
for uid, cities in unit_cities.items():
    um = isae_m[isae_m.unit == uid].set_index("date").reindex(isae_index)
    ua = isae_a[isae_a.unit == uid].sort_values("year")
    pop_u = sum(ROI_META[c]["pop"] for c in cities)
    min_days = days.reindex(columns=cities).min(axis=1).reindex(isae_index)
    units[uid] = {
        "name": unit_name[uid],
        "weight": round(pop_u / POP_TOTAL, 4),
        "cities": [{"id": c, "name": ROI_NAME[c], "share": round(ROI_META[c]["pop"] / pop_u, 3)} for c in cities],
        "isae": col(um.isae),
        "growth_12m": col(um.growth_12m),
        "source": "".join(CODE.get(v, "-") for v in um.source.fillna("-")),
        "min_days": [int(v) if pd.notna(v) else None for v in min_days],
        "annual": [
            {"year": int(r.year), "growth": safe(r.growth), "lo": safe(r.lo), "hi": safe(r.hi),
             "observed": int(r.months_observed), "projected": int(r.months_projected), "status": r.status,
             "growth_smoke": safe(r.growth_smoke_adjusted), "lo_smoke": safe(r.lo_smoke_adjusted),
             "hi_smoke": safe(r.hi_smoke_adjusted)}
            for r in ua.itertuples()
        ],
    }

nat_a = isae_a[isae_a.unit == "bolivia"].sort_values("year").iloc[-1]
observed = isae_m[(isae_m.unit == "bolivia") & (isae_m.source != "projected")].date.max()
dept_order = sorted((u for u in units if u != "bolivia"), key=lambda u: -units[u]["weight"])
isae = {
    "elasticity": cfg.get("elasticity", {"b": 0.545, "se": 0.103}),
    "min_months": int(cfg.get("min_months_for_annual", 6)),
    "year": int(nat_a.year),
    "status": nat_a.status,
    "months_observed": int(nat_a.months_observed),
    "months_projected": int(nat_a.months_projected),
    "last_observed_month": observed.strftime("%Y-%m"),
    "months": isae_months,
    "order": dept_order,
    "units": units,
}

# ── Write ───────────────────────────────────────────────────────────
out = {
    "schema": 2,
    "last_updated": pd.Timestamp.now().strftime("%Y-%m-%d"),
    "data_through": max(natl_w.index.max(), metro_wk.date.max()).strftime("%Y-%m-%d"),
    "last_month": months[-1],
    "panel_last_month": panel_last.strftime("%Y-%m"),
    "gasolinazo_date": cfg.get("gasolinazo_date", "2025-12-17"),
    "reference_year": cfg.get("reference_year", 2019),
    "low_coverage_days": LOW_COVERAGE_DAYS,
    "paper": {
        "authors": "Hernani-Limarino, W. and Eid, A.",
        "year": 2026,
        "title": "Smog, Not Lights. Tracking Bolivia's 2024-2026 Recession from Space",
        "journal": "Revista Latinoamericana de Desarrollo Económico",
        "volume": 24, "issue": 46, "pages": "9-56",
        "doi": "10.35319/lajed.202646643",
    },
    "note": "isae: growth figures are estimates of GDP growth in percent, the elasticity times the change "
            "in the index over twelve months; isae is the twelve-month mean of 100 x the log deviation of "
            "NO2 from 2019; source p = the paper's panel, l = linked through the daily files, j = projected. "
            "national and metros: NO2 by urban area, all changes are log changes times 100. yoy = month against the same month a year earlier. "
            "trailing_yoy = mean of the last twelve months against the mean of the twelve before. "
            "centered_yoy = the same on a centred window. yoy_28d = last 28 days against the 28 days "
            "ending 364 days earlier. source: p = the paper's panel, l = linked through the daily files, "
            "m = missing. Linked months keep the level of the panel and carry the year-on-year change "
            "measured in the daily files.",
    "isae": isae,
    "months": months,
    "weeks": weeks,
    "national": national,
    "metros": metros,
}


def dump(obj, level=0):
    """JSON with one key per line and flat lists on one line, so weekly diffs stay readable."""
    pad = " " * (level + 1)
    if isinstance(obj, dict):
        if not obj:
            return "{}"
        items = [f"{pad}{json.dumps(k)}: {dump(v, level + 1)}" for k, v in obj.items()]
        return "{\n" + ",\n".join(items) + "\n" + " " * level + "}"
    if isinstance(obj, list) and obj and all(isinstance(v, dict) for v in obj):
        return "[\n" + ",\n".join(pad + json.dumps(v, ensure_ascii=False) for v in obj) + "\n" + " " * level + "]"
    return json.dumps(obj, ensure_ascii=False)


with open("docs/data/dashboard.json", "w", encoding="utf-8") as f:
    f.write(dump(out) + "\n")
json.load(open("docs/data/dashboard.json", encoding="utf-8"))  # must parse
print(f"Wrote docs/data/dashboard.json ({len(metros)} cities, {len(months)} months, {len(weeks)} weeks)")

# ── Department pages, and redirects from the earlier city pages ─────
with open(os.path.join("extraction", "department_page.html"), encoding="utf-8") as f:
    template = f.read()

dept_dir = os.path.join("docs", "departamentos")
os.makedirs(dept_dir, exist_ok=True)
for uid in dept_order:
    html = template.replace("__UNIT_ID__", uid).replace("__UNIT_NAME__", unit_name[uid])
    with open(os.path.join(dept_dir, f"{uid}.html"), "w", encoding="utf-8") as f:
        f.write(html)

REDIRECT = """<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__CITY__, ISAE Bolivia</title>
<meta http-equiv="refresh" content="0; url=../departamentos/__UNIT_ID__.html">
<link rel="canonical" href="../departamentos/__UNIT_ID__.html">
</head>
<body>
<p><a href="../departamentos/__UNIT_ID__.html">ISAE, __UNIT_NAME__</a></p>
</body>
</html>
"""
metros_dir = os.path.join("docs", "metros")
os.makedirs(metros_dir, exist_ok=True)
for roi in cfg["rois"]:
    uid = slug(roi["dept"])
    html = (REDIRECT.replace("__CITY__", roi["name"]).replace("__UNIT_ID__", uid)
            .replace("__UNIT_NAME__", unit_name[uid]))
    with open(os.path.join(metros_dir, f"{roi['id']}.html"), "w", encoding="utf-8") as f:
        f.write(html)
print(f"Wrote {len(dept_order)} department pages and {len(cfg['rois'])} redirects")
