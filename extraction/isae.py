#!/usr/bin/env python3
"""
ISAE, Indice Satelital de Actividad Economica, for Bolivia and its nine departments.

Follows Hernani-Limarino and Eid (2026), Revista Latinoamericana de Desarrollo
Economico 24(46), 9-56, https://doi.org/10.35319/lajed.202646643.

Construction
  level(u, m)   population-weighted NO2 level of the urban areas of unit u
                (Montero enters Santa Cruz, Yacuiba enters Tarija)
  dev(u, m)     100 x (log level - mean of the logs of 2019)
  ISAE(u, m)    mean of dev over the twelve months ending in m
  growth(u, m)  beta x (ISAE(u, m) - ISAE(u, m - 12)), the estimate of GDP growth
                over those twelve months, with beta the elasticity of the paper

Annual estimate
  The estimate for calendar year Y is growth(u, December Y). It is published
  once MIN_MONTHS months of Y are observed. Months of Y not yet observed are
  projected with the airline model of the paper, SARIMA (0,1,1)(0,1,1)12 on the
  log level, and are replaced by real data as they arrive.

Interval
  95 percent, from draws of beta ~ N(b, se) times draws of the change in the
  index. The change carries the variance of the projected months (closed form
  from the fitted model) and the linking noise of the months after the paper's
  panel (measured where the panel and the daily files overlap).

Smoke adjustment
  As in the paper. In the fire months the level of each urban area is scaled by
  exp(-loading x gauge), where the gauge is the deviation of mean log NO2 in
  Trinidad and Cobija from the median of the same calendar month.

Reads   config.json, data/monthly/monthly_no2.csv, data/monthly/daily_circles_monthly.csv
Writes  data/isae/isae_monthly.csv, data/isae/isae_annual.csv
"""
import json
import os
import re
import unicodedata

import numpy as np
import pandas as pd

SEED = 12345
N_DRAWS = 20000
MIN_DAYS_LINK = 5


def slug(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", s.lower()).strip("_")


def aggregate(lv, w):
    """Weighted level of the columns of lv. A month with a missing city takes the change of the
    cities present in both years and applies it to the level a year earlier."""
    w = w / w.sum()
    out = pd.Series(np.nan, index=lv.index)
    for m in lv.index:
        row = lv.loc[m]
        if row.notna().all():
            out[m] = float((row * w).sum())
            continue
        base = m - pd.DateOffset(years=1)
        if base in lv.index and pd.notna(out.get(base, np.nan)):
            both = row.notna() & lv.loc[base].notna()
            if both.any():
                out[m] = out[base] * (row[both] * w[both]).sum() / (lv.loc[base][both] * w[both]).sum()
    return out


def psi_weights(theta, Theta, n):
    """MA(infinity) weights of (1-B)(1-B^12) y = (1 + theta B)(1 + Theta B^12) e."""
    ma = np.zeros(n)
    for j, v in ((0, 1.0), (1, theta), (12, Theta), (13, theta * Theta)):
        if j < n:
            ma[j] += v
    psi = np.zeros(n)
    for j in range(n):
        psi[j] = ma[j]
        if j >= 1:
            psi[j] += psi[j - 1]
        if j >= 12:
            psi[j] += psi[j - 12]
        if j >= 13:
            psi[j] -= psi[j - 13]
    return psi


def project(log_level, steps):
    """Airline-model projection of the next `steps` months and the variance of their sum."""
    from statsmodels.tsa.statespace.sarimax import SARIMAX
    y = log_level.dropna().asfreq("MS")
    fit = SARIMAX(y, order=(0, 1, 1), seasonal_order=(0, 1, 1, 12),
                  enforce_stationarity=False, enforce_invertibility=False).fit(disp=False)
    fc = np.asarray(fit.get_forecast(steps=steps).predicted_mean)
    p = dict(zip(fit.param_names, fit.params))
    psi = psi_weights(p["ma.L1"], p["ma.S.L12"], steps)
    cum = np.cumsum(psi)
    var_sum = float(p["sigma2"]) * float(sum(cum[steps - i] ** 2 for i in range(1, steps + 1)))
    idx = pd.date_range(y.index[-1] + pd.offsets.MonthBegin(), periods=steps, freq="MS")
    return pd.Series(fc, index=idx), var_sum


def unit_series(level, w, beta):
    lv = aggregate(level, w)
    log_lv = np.log(lv)
    ref = log_lv.loc["2019"].mean()
    dev = (log_lv - ref) * 100
    isae = dev.rolling(12, min_periods=12).mean()
    growth = beta * (isae - isae.shift(12))
    return lv, dev, isae, growth, ref


def annual_estimates(dev, log_lv, ref, linked, s_link, b, se, min_months, rng):
    """Calendar-year estimates. Returns the rows and the projected deviations of the current year."""
    rows, proj_dev = [], pd.Series(dtype=float)
    last = dev.last_valid_index()
    for year in range(2020, last.year + 1):
        cur = dev.loc[str(year)].dropna()
        prev = dev.loc[str(year - 1)].dropna()
        if len(prev) < 12 or len(cur) == 0:
            continue
        n_obs, n_proj, var_proj = len(cur), 12 - len(cur), 0.0
        if n_obs < 12:
            if year != last.year or n_obs < min_months:
                continue
            fc, var_log = project(log_lv, n_proj)
            proj_dev = (fc - ref) * 100
            var_proj = var_log * 1e4
            total = cur.sum() + proj_dev.sum()
        else:
            total = cur.sum()
        delta = total / 12 - prev.mean()
        k = int(linked.reindex(cur.index).fillna(False).sum())
        sd = np.sqrt(var_proj + s_link ** 2 * k) / 12
        draws = rng.normal(b, se, N_DRAWS) * (delta + rng.normal(0, sd, N_DRAWS))
        lo, hi = np.percentile(draws, [2.5, 97.5])
        rows.append({"year": year, "growth": b * delta, "lo": lo, "hi": hi, "delta": delta,
                     "months_observed": n_obs, "months_projected": n_proj, "months_linked": k,
                     "status": "final" if n_obs == 12 else "preliminary"})
    return rows, proj_dev


def main():
    with open("config.json") as f:
        cfg = json.load(f)
    el = cfg.get("elasticity", {"b": 0.545, "se": 0.103})
    b, se = float(el["b"]), float(el["se"])
    min_months = int(cfg.get("min_months_for_annual", 6))
    smoke = cfg.get("smoke", {})
    pop = pd.Series({r["id"]: float(r["pop"]) for r in cfg["rois"]})

    units = {"bolivia": {"name": "Bolivia", "cities": list(pop.index)}}
    for r in cfg["rois"]:
        units.setdefault(slug(r["dept"]), {"name": r["dept"], "cities": []})["cities"].append(r["id"])

    m = pd.read_csv("data/monthly/monthly_no2.csv", parse_dates=["date"])
    level = m.pivot(index="date", columns="roi", values="no2_mean")[pop.index].sort_index()
    linked_city = m.pivot(index="date", columns="roi", values="source")[pop.index].eq("linked")
    d = pd.read_csv("data/monthly/daily_circles_monthly.csv", parse_dates=["date"])
    d_mean = d.pivot(index="date", columns="roi", values="no2_daily_mean").reindex(columns=pop.index)
    d_days = d.pivot(index="date", columns="roi", values="n_days").reindex(columns=pop.index)
    d_mean = d_mean.where(d_days >= MIN_DAYS_LINK)
    panel_months = level.index[~linked_city.any(axis=1)]

    # smoke-adjusted city levels
    level_smoke = None
    if smoke.get("loadings"):
        gauge = np.log(level[smoke["gauge"]]).mean(axis=1)
        gdev = gauge - gauge.groupby(gauge.index.month).transform("median")
        fire = level.index.month.isin(smoke["fire_months"])
        level_smoke = level.copy()
        for city, lam in smoke["loadings"].items():
            level_smoke.loc[fire, city] = level.loc[fire, city] * np.exp(-lam * gdev[fire])

    monthly, annual = [], []
    for uid, u in units.items():
        cities, w = u["cities"], pop[u["cities"]]
        lv, dev, isae, growth, ref = unit_series(level[cities], w, b)
        linked = linked_city[cities].any(axis=1)

        # linking noise: year-on-year change of the daily files against the panel, where both exist
        dl = np.log((d_mean[cities] * (w / w.sum())).sum(axis=1, min_count=len(cities)))
        gap = ((dl - dl.shift(12)) - (np.log(lv) - np.log(lv).shift(12))).reindex(panel_months).dropna() * 100
        s_link = float(gap.std()) if len(gap) >= 24 else 0.0

        rng = np.random.default_rng(SEED)
        rows, proj_dev = annual_estimates(dev, np.log(lv), ref, linked, s_link, b, se, min_months, rng)

        rows_s = {}
        if level_smoke is not None and any(c in smoke["loadings"] for c in cities):
            lv_s, dev_s, _, _, ref_s = unit_series(level_smoke[cities], w, b)
            rs, _ = annual_estimates(dev_s, np.log(lv_s), ref_s, linked, s_link, b, se, min_months,
                                     np.random.default_rng(SEED))
            rows_s = {r["year"]: r for r in rs}
        for r in rows:
            s = rows_s.get(r["year"])
            annual.append({"unit": uid, **r,
                           "growth_smoke_adjusted": s["growth"] if s else np.nan,
                           "lo_smoke_adjusted": s["lo"] if s else np.nan,
                           "hi_smoke_adjusted": s["hi"] if s else np.nan,
                           "link_noise_sd": s_link})

        out = pd.DataFrame({"unit": uid, "no2_level": lv, "logdev_2019": dev, "isae": isae,
                            "growth_12m": growth,
                            "source": np.where(linked, "linked", "paper")}).dropna(subset=["no2_level"])
        if len(proj_dev):
            ext = pd.concat([dev.dropna(), proj_dev])
            isae_x = ext.rolling(12, min_periods=12).mean()
            growth_x = b * (isae_x - isae_x.shift(12))
            out = pd.concat([out, pd.DataFrame({
                "unit": uid, "no2_level": np.exp(proj_dev / 100 + ref), "logdev_2019": proj_dev,
                "isae": isae_x.reindex(proj_dev.index), "growth_12m": growth_x.reindex(proj_dev.index),
                "source": "projected"})])
        out.index.name = "date"
        monthly.append(out.reset_index())

    os.makedirs("data/isae", exist_ok=True)
    monthly = pd.concat(monthly, ignore_index=True)
    annual = pd.DataFrame(annual)
    monthly.to_csv("data/isae/isae_monthly.csv", index=False)
    annual.to_csv("data/isae/isae_annual.csv", index=False)

    nat = annual[annual.unit == "bolivia"].iloc[-1]
    print(f"ISAE: {len(units)} units, {monthly.date.nunique()} months, elasticity {b}")
    print(f"  Bolivia {int(nat.year)}: {nat.growth:+.1f} [{nat.lo:+.1f}, {nat.hi:+.1f}], "
          f"{int(nat.months_observed)} months observed, {int(nat.months_projected)} projected, {nat.status}")
    return monthly, annual


if __name__ == "__main__":
    main()
