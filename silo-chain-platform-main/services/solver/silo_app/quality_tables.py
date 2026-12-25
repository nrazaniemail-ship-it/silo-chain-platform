"""Per-type, per-climate-zone loss fraction and energy per tonne stored (model v3).

Sourced relations:
  * allowable storage time of wheat, Fraser & Muir (1981):
        log10(days) = 6.234 - 0.2118*M - 0.0527*T      (12 <= M < 19 % wb, 10 <= T <= 40 C)
  * sol-air temperature (ASHRAE): T_sa = T_air + alpha*I/h_o  (long-wave term is zero for vertical walls)
  * airflow resistance, Shedd form (ASABE D272, wheat): dP/L = a v^2 / ln(1 + b v)
  * cardinal temperature response (Rosso et al.)
ASSUMED (no measurement for Khuzestan yet): climate means, irradiance, absorptance, wall-to-bulk coupling,
thermal time constants, loading temperature, moisture, insect pressure, dry-matter loss at the safe-time limit,
specific airflow, packing factor, fan hours, handling energy.
"""
from __future__ import annotations

import math

from silo_quality import aeration, biology

CLIMATE = {  # annual-mean air temperature, amplitude (deg C) [assumed]
    "plain": (25.5, 12.5), "south": (27.0, 11.5), "mountain": (22.5, 11.0),
}
TYPE_ASSUMP = {  # alpha: solar absorptance, tau: thermal time constant of the bulk (days), M: % wb,
                 # insect multiplier, handling kWh/t, aeration hours per season, bed depth m
    "concrete": dict(alpha=0.65, tau=90.0, M=11.5, ins=0.7, handling=1.5, fan_h=400, depth=20.0),
    "metal": dict(alpha=0.50, tau=45.0, M=11.5, ins=1.0, handling=1.8, fan_h=800, depth=12.0),
    "semi": dict(alpha=0.60, tau=120.0, M=12.2, ins=2.2, handling=0.6, fan_h=0, depth=6.0),
    "conv": dict(alpha=0.60, tau=75.0, M=11.8, ins=1.2, handling=1.4, fan_h=300, depth=10.0),
}
FM_A, FM_B, FM_C = 6.234, 0.2118, 0.0527      # Fraser & Muir (1981)
T_LOAD = 35.0                                 # grain temperature at intake, April-May
I_MEAN, I_AMP = 220.0, 100.0                  # monthly mean solar irradiance, W/m2
H_O = 17.0                                    # outside surface heat transfer coefficient, W/m2K
COUPLING = 0.5                                # fraction of the sol-air rise felt by the bulk
DML_LIMIT = 0.005                             # dry-matter loss when the safe time is used up
INSECT_MONTH = 0.0012                         # loss fraction per month at insect optimum, multiplier 1
SHEDD_A, SHEDD_B = 2.7e4, 8.77
Q_SPEC = 0.1                                  # aeration airflow, m3 per minute per tonne
PACK, FAN_EFF, RHO = 1.3, 0.5, 0.78


def t_safe(T: float, M: float) -> float:
    T = min(max(T, 10.0), 40.0)
    return 10.0 ** (FM_A - FM_B * M - FM_C * T)


def season(month: int) -> float:
    return math.cos(2 * math.pi * (month - 6.5) / 12.0)   # peak mid-July (month index 0 = Jan)


def air_T(zone: str, month: int) -> float:
    Tm, A = CLIMATE[zone]
    return Tm + A * season(month)


def solair_T(zone: str, typ: str, month: int) -> float:
    irr = I_MEAN + I_AMP * season(month)
    return air_T(zone, month) + COUPLING * TYPE_ASSUMP[typ]["alpha"] * irr / H_O


def loss_and_energy(zone: str, typ: str, residence_weights, start_month: int) -> dict:
    a = TYPE_ASSUMP[typ]
    loss = 0.0
    detail = []
    T_start = T_LOAD
    for k, w in enumerate(residence_weights):
        m = (start_month + k) % 12
        Teq = solair_T(zone, typ, m)
        T = Teq + (T_start - Teq) * math.exp(-15.0 / a["tau"])       # mid-month bulk temperature
        T_start = Teq + (T_start - Teq) * math.exp(-30.0 / a["tau"])
        dml = DML_LIMIT * 30.0 / t_safe(T, a["M"])
        ins = INSECT_MONTH * a["ins"] * biology.cardinal(T, 15.0, 32.0, 40.0)
        detail.append({"month": m + 1, "T": round(T, 1), "dml": dml, "insect": ins, "w": w})
        loss += w * (dml + ins)
    e_fan = 0.0
    if a["fan_h"]:
        v = Q_SPEC / 60.0 * RHO * a["depth"]                          # superficial velocity, m/s
        area = 1.0 / (RHO * a["depth"])                               # floor area per tonne
        p_w = aeration.fan_power_w(v, area, a["depth"] * PACK, SHEDD_A, SHEDD_B, FAN_EFF)
        e_fan = aeration.aeration_energy_kwh(p_w, a["fan_h"])
    return {"loss_frac": loss, "kwh_per_t": e_fan + a["handling"], "fan_kwh_per_t": e_fan, "monthly": detail}


def build_tables(residence_weights, start_month: int) -> dict:
    return {z: {t: loss_and_energy(z, t, residence_weights, start_month) for t in TYPE_ASSUMP} for z in CLIMATE}
