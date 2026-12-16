#!/usr/bin/env python3
"""
Compute the monthly indicator of the paper and the weekly supplement.

Two extractions of the same product (Sentinel-5P TROPOMI OFFL L3 NO2) are used.

  data/paper/s5p_no2_monthly.csv   The paper's city-month panel. Rectangles
                                   centred on each city. Authoritative for
                                   every month it covers.
  data/raw/tropomi_daily_*.csv     Daily readings pulled every week. Circles
                                   of radius buffer_km around the same centres.

The two footprints give different NO2 levels for the same city and month, so
a level from the daily files cannot be placed next to a level from the panel.
Months after the panel are therefore LINKED. For a city c and a month M after
the panel,

    value(c, M) = value(c, M - 12) * daily(c, M) / daily(c, M - 12)

where value(c, M - 12) is the panel value, or an earlier linked value once the
panel is more than a year old, and daily(c, .) is the monthly mean of the daily
readings. A linked month carries the year-on-year change measured within the
daily files, on one footprint, and keeps the level of the panel.

Rules
  * A month enters when the daily files reach past its last day.
  * A city-month is linked when it has at least MIN_DAYS_LINK valid days in the
    month and in the base month. Months under LOW_COVERAGE_DAYS are flagged.
  * A city-month that cannot be linked is recorded missing and is never
    imputed. The national change for that month is then measured on the cities
    present in both years.
  * Several orbits can cover a city on one day. They are averaged into one
    daily value before any monthly or 28-day mean.

Reads
  config.json
  data/paper/s5p_no2_monthly.csv
  data/raw/tropomi_daily_*.csv

Writes
  data/monthly/monthly_no2.csv        city-month levels, with source and coverage
  data/monthly/centered_12m.csv       city indicators
  data/national/national_monthly.csv  national indicators
  data/weekly/weekly_28d.csv          city 28-day change against a year earlier
  data/national/national_weekly.csv   national 28-day change against a year earlier
  data/monthly/daily_circles_monthly.csv  monthly means of the daily readings
  data/isae/isae_monthly.csv, data/isae/isae_annual.csv  written by isae.py
"""
import glob
import json
import os

import numpy as np
import pandas as pd

# ── Config ──────────────────────────────────────────────────────────
with open("config.json") as f:
    cfg = json.load(f)

POP = {r["id"]: r["pop"] for r in cfg["rois"]}
ROI_IDS = list(POP.keys())
W = pd.Series(POP, dtype=float)
W = W / W.sum()

MIN_DAYS_LINK = 5         # valid days needed in the month and in its base month
LOW_COVERAGE_DAYS = 15    # the paper's threshold; months below it are flagged
MAX_LINK_YEARS = 3        # how far back a base month is looked for
MIN_DAYS_28D = 10         # valid days needed in a 28-day window
MIN_WEIGHT_28D = 0.75     # population share needed for a national 28-day value
REF_YEAR = str(cfg.get("reference_year", 2019))

for d in ["data/monthly", "data/weekly", "data/national"]:
    os.makedirs(d, exist_ok=True)


# ── 1. The paper's monthly panel (authoritative) ────────────────────
paper = pd.read_csv("data/paper/s5p_no2_monthly.csv", parse_dates=["date"])
paper = paper[paper.roi.isin(ROI_IDS)].rename(columns={"no2_tropos_col_mol_m2": "no2_mean"})
assert not paper.duplicated(["roi", "date"]).any(), "duplicate city-months in the paper panel"
panel = paper.pivot(index="date", columns="roi", values="no2_mean")[ROI_IDS].sort_index()
panel_last = panel.index.max()
print(f"Paper panel: {panel.notna().sum().sum()} city-months, "
      f"{panel.index.min():%Y-%m} to {panel_last:%Y-%m}")


# ── 2. Daily readings: one value per city and day ───────────────────
frames = [pd.read_csv(p, parse_dates=["date"]) for p in sorted(glob.glob("data/raw/tropomi_daily_*.csv"))]
have_daily = len(frames) > 0
if have_daily:
    raw = pd.concat(frames, ignore_index=True)
    raw = raw[raw.roi.isin(ROI_IDS)]
    last_day = raw.date.max()                      # last day the extraction reached
    valid = raw.dropna(subset=["no2_mol_m2"])
    # several orbits on one day -> one daily value
    daily = (valid.groupby(["date", "roi"]).no2_mol_m2.mean()
             .unstack("roi").reindex(columns=ROI_IDS))
    daily = daily.reindex(pd.date_range(daily.index.min(), last_day, freq="D"))
    daily.index.name = "date"
    print(f"Daily readings: {int(daily.notna().sum().sum())} city-days, "
          f"{daily.index.min():%Y-%m-%d} to {last_day:%Y-%m-%d}")

    month_of = daily.index.to_period("M").to_timestamp()
    d_mean = daily.groupby(month_of).mean()        # monthly mean of daily values
    d_days = daily.notna().groupby(month_of).sum() # valid days in the month
    # a month is closed when the extraction has reached past its last day
    closed = [m for m in d_mean.index if (m + pd.offsets.MonthEnd(0)) < last_day]
    d_mean, d_days = d_mean.loc[closed], d_days.loc[closed]
else:
    print("No daily files found. Only the paper panel is used.")
    d_mean = pd.DataFrame(columns=ROI_IDS, dtype=float)
    d_days = pd.DataFrame(columns=ROI_IDS, dtype=float)


# ── 3. Link the months after the panel ──────────────────────────────
level = panel.copy()
source = pd.DataFrame(np.where(panel.notna(), "paper", "missing"), index=panel.index, columns=panel.columns)
new_months = [m for m in d_mean.index if m > panel_last]
for m in new_months:
    level.loc[m] = np.nan
    source.loc[m] = "missing"
    for roi in ROI_IDS:
        if not (d_days.at[m, roi] >= MIN_DAYS_LINK and d_mean.at[m, roi] > 0):
            continue
        for k in range(1, MAX_LINK_YEARS + 1):
            base = m - pd.DateOffset(years=k)
            if base not in level.index or base not in d_mean.index:
                continue
            if (pd.notna(level.at[base, roi]) and d_days.at[base, roi] >= MIN_DAYS_LINK
                    and d_mean.at[base, roi] > 0):
                level.at[m, roi] = level.at[base, roi] * d_mean.at[m, roi] / d_mean.at[base, roi]
                source.at[m, roi] = "linked"
                break
level, source = level.sort_index(), source.sort_index()
assert level.index.is_unique
assert np.allclose(level.loc[panel.index].values, panel.values, equal_nan=True), "panel months changed"
if new_months:
    n_linked = int((source.loc[new_months] == "linked").sum().sum())
    print(f"Linked months: {new_months[0]:%Y-%m} to {new_months[-1]:%Y-%m}, "
          f"{n_linked} of {len(new_months) * len(ROI_IDS)} city-months")

# valid days in the daily files, for every month they cover
n_days = d_days.reindex(level.index)

# monthly means of the daily circle readings, kept for the linking check of the ISAE
circles = pd.DataFrame({"no2_daily_mean": d_mean.stack(future_stack=True),
                        "n_days": d_days.stack(future_stack=True)}).reset_index()
circles.columns = ["date", "roi", "no2_daily_mean", "n_days"]
circles.sort_values(["roi", "date"]).to_csv("data/monthly/daily_circles_monthly.csv", index=False)

long = level.stack(future_stack=True).rename("no2_mean").reset_index()
long["month"] = long.date.dt.strftime("%Y-%m")
long["source"] = source.stack(future_stack=True).values
long["n_days_daily"] = n_days.stack(future_stack=True).values
long["low_coverage"] = ((long.source == "linked") & (long.n_days_daily < LOW_COVERAGE_DAYS)).astype(int)
long = long.sort_values(["roi", "date"]).reset_index(drop=True)
long.to_csv("data/monthly/monthly_no2.csv", index=False)
print(f"Monthly levels: {int(long.no2_mean.notna().sum())} city-months")


# ── 4. National monthly series ──────────────────────────────────────
def national_level(lv):
    """Population-weighted level. A month with a missing city takes the change
    of the cities present in both years and applies it to the level a year earlier."""
    out = pd.Series(np.nan, index=lv.index)
    n_present = lv.notna().sum(axis=1)
    for m in lv.index:
        row = lv.loc[m]
        if row.notna().all():
            out[m] = float((row * W).sum())
            continue
        base = m - pd.DateOffset(years=1)
        if base in lv.index and pd.notna(out.get(base, np.nan)):
            both = row.notna() & lv.loc[base].notna()
            if both.any():
                out[m] = out[base] * (row[both] * W[both]).sum() / (lv.loc[base][both] * W[both]).sum()
    return out, n_present


nat = pd.DataFrame(index=level.index)
nat.index.name = "date"
nat["no2"], nat["n_rois"] = national_level(level)
nat["log_no2"] = np.log(nat.no2)

# the reference is the mean of the logs of 2019, as in the paper
ref_log = nat.loc[REF_YEAR, "log_no2"].mean()
nat["centered_12m"] = nat.log_no2.rolling(12, center=True, min_periods=12).mean()
nat["log_dev_2019"] = (nat.centered_12m - ref_log) * 100
nat["centered_yoy"] = (nat.centered_12m - nat.centered_12m.shift(12)) * 100
nat["trailing_12m"] = nat.log_no2.rolling(12, min_periods=12).mean()
nat["trailing_12m_dev"] = (nat.trailing_12m - ref_log) * 100
nat["trailing_yoy"] = (nat.trailing_12m - nat.trailing_12m.shift(12)) * 100
nat["yoy"] = (nat.log_no2 - nat.log_no2.shift(12)) * 100
nat["source"] = ["paper" if m <= panel_last else "linked" for m in nat.index]
linked_days = n_days.where(source == "linked")
nat["min_days_daily"] = linked_days.min(axis=1)
nat["n_low_coverage"] = (linked_days < LOW_COVERAGE_DAYS).sum(axis=1)
nat.to_csv("data/national/national_monthly.csv")

t = nat.trailing_yoy.dropna()
print(f"National monthly: {len(nat)} months, last {nat.index[-1]:%Y-%m}")
print(f"  Twelve-month change to {t.index[-1]:%Y-%m}: {t.iloc[-1]:+.1f}")
print(f"  Month against a year earlier, {nat.index[-1]:%Y-%m}: {nat.yoy.iloc[-1]:+.1f}")


# ── 5. City indicators ──────────────────────────────────────────────
rows = []
for roi in ROI_IDS:
    lv = level[roi]
    log_s = np.log(lv)
    ref_roi = log_s.loc[REF_YEAR].mean()
    c12 = log_s.rolling(12, center=True, min_periods=12).mean()
    yoy = (log_s - log_s.shift(12)) * 100
    # the change of the twelve-month mean equals the mean of the twelve monthly
    # changes; with a missing month it is taken over the months present (10 or more)
    t_yoy = yoy.rolling(12, min_periods=10).mean()
    first = yoy.first_valid_index()
    if first is not None:
        t_yoy[t_yoy.index < first + pd.DateOffset(months=11)] = np.nan
    rows.append(pd.DataFrame({
        "date": level.index, "roi": roi,
        "log_dev_2019": ((c12 - ref_roi) * 100).values,
        "centered_yoy": ((c12 - c12.shift(12)) * 100).values,
        "trailing_yoy": t_yoy.values,
        "no2_monthly": lv.values,
        "yoy": yoy.values,
        "source": source[roi].values,
        "n_days_daily": n_days[roi].values,
    }))
city = pd.concat(rows, ignore_index=True)
city.to_csv("data/monthly/centered_12m.csv", index=False)
print(f"City indicators: {len(city)} city-months")


# ── 6. Weekly supplement: the last 28 days against a year earlier ───
# Computed entirely within the daily files, so one footprint is compared
# with itself. Windows are 28 calendar days. The comparison window ends
# 364 days earlier, which keeps the same weekdays.
if have_daily:
    roll = daily.rolling(28, min_periods=MIN_DAYS_28D).mean()
    roll = roll.where(roll > 0)
    prev = roll.shift(364)
    yoy28 = np.log(roll / prev) * 100

    both = roll.notna() & prev.notna()
    num = (roll.where(both) * W).sum(axis=1)
    den = (prev.where(both) * W).sum(axis=1)
    share = (both * W).sum(axis=1)
    natw = pd.DataFrame({
        "roll_28d": num.where(share > 0),
        "roll_28d_year_earlier": den.where(share > 0),
        "n_rois": both.sum(axis=1),
        "weight_share": share,
    })
    natw["yoy_28d"] = (np.log(natw.roll_28d / natw.roll_28d_year_earlier) * 100).where(share >= MIN_WEIGHT_28D)
    natw.index.name = "date"

    # one row per Sunday, plus the last day reached
    keep = natw.index[(natw.index.dayofweek == 6) | (natw.index == last_day)]
    natw_out = natw.loc[keep].dropna(subset=["yoy_28d"])
    natw_out.to_csv("data/national/national_weekly.csv")

    wk = pd.DataFrame({
        "no2_28d": roll.loc[keep].stack(future_stack=True),
        "yoy_28d": yoy28.loc[keep].stack(future_stack=True),
    }).reset_index().rename(columns={"level_1": "roi"})
    wk = wk.dropna(subset=["no2_28d"])[["date", "roi", "no2_28d", "yoy_28d"]]
    wk = wk.sort_values(["roi", "date"]).reset_index(drop=True)
    wk.to_csv("data/weekly/weekly_28d.csv", index=False)
    if len(natw_out):
        print(f"Weekly 28-day: {len(natw_out)} national rows, last {natw_out.index[-1]:%Y-%m-%d} "
              f"{natw_out.yoy_28d.iloc[-1]:+.1f} on {int(natw_out.n_rois.iloc[-1])} cities")
else:
    print("No daily data. Weekly supplement skipped.")

# ── 7. ISAE by department and for Bolivia ───────────────────────────
import isae  # noqa: E402  (extraction/isae.py)
isae.main()

print("\nDone.")
