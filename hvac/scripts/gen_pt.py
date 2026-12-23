"""Generates src/data/pt.json: saturation pressure (psig) for each refrigerant, 1 °F steps.
Uses CoolProp (pip install CoolProp). Blends store bubble (liquid) and dew (vapor) pressures."""
import json, os
import CoolProp.CoolProp as CP

def r454b():
    # R-454B: 68.9 % R-32 / 31.1 % R-1234yf by mass
    m32, myf = 52.024, 114.042
    a, b = 0.689 / m32, 0.311 / myf
    return f"HEOS::R32[{a/(a+b):.6f}]&R1234yf[{b/(a+b):.6f}]"

FLUIDS = [
    ("R-410A", "R410A", -40, 150), ("R-454B", r454b(), -40, 150), ("R-32", "R32", -40, 150),
    ("R-22", "R22", -40, 150), ("R-134a", "R134a", -20, 160), ("R-404A", "R404A", -50, 140),
    ("R-407C", "R407C", -40, 150), ("R-290", "R290", -40, 150),
]
NEAR_AZEOTROPE = {"R-410A"}
out = {}
for name, fluid, lo, hi in FLUIDS:
    bub, dew = [], []
    for f in range(lo, hi + 1):
        T = (f - 32) / 1.8 + 273.15
        try:
            pair = [CP.PropsSI("P", "T", T, "Q", q, fluid) / 6894.757 - 14.696 for q in (0, 1)]
        except ValueError:
            hi = f - 1  # mixture model stops converging near the critical point
            break
        bub.append(pair[0]); dew.append(pair[1])
    if name in NEAR_AZEOTROPE:  # glide under 0.3 °F: field charts show one pressure
        bub = dew = [(a + b) / 2 for a, b in zip(bub, dew)]
    bub = [round(x, 1) for x in bub]; dew = [round(x, 1) for x in dew]
    glide = bub != dew
    out[name] = {"min": lo, "max": hi, "bubble": bub, **({"dew": dew} if glide else {})}
    i = 40 - lo
    print(name, "40F:", bub[i], dew[i], "glide" if glide else "")
path = os.path.join(os.path.dirname(__file__), "..", "src", "data", "pt.json")
json.dump(out, open(path, "w"), separators=(",", ":"))
