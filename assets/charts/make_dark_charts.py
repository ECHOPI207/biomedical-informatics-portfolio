"""Regenerate dark portfolio chart images (P1-P11) from executed project sources.

Every plotted value is read from a source file under the portfolio root
(two levels above this site worktree). No numbers are hard-coded except
axis/layout choices and the seeded P8 simulation constants, which are
imported by value from the source project's config/alarm module values
(seed 42, same windows/thresholds as repos/fhir-r4-data-pipeline).

P12 is already a dark image (hero_triptych.png from the TBI structural
reanalysis repo, resized) and is intentionally not regenerated here.

Usage: python3 assets/charts/make_dark_charts.py [P1 P3 ...]  (default: all)
Output: assets/img/P{n}.webp (opaque #0D1017 background, quality 90).
"""
import gzip
import io
import json
import sys
from collections import Counter
from io import StringIO
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.colors import ListedColormap
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch
from PIL import Image

HERE = Path(__file__).resolve().parent          # assets/charts
SITE = HERE.parents[1]                          # site worktree
ROOT = SITE.parent                              # biomedical-informatics-portfolio
IMG = SITE / "assets" / "img"
plt.style.use(str(HERE / "dark_bio.mplstyle"))

BG, PANEL, INK, MUTED = "#0D1017", "#141A29", "#E2E8F0", "#94A3B8"
TEAL, INDIGO, AMBER = "#14B8A6", "#818CF8", "#F59E0B"
GREY, RED = "#64748B", "#F87171"


def save(fig, name):
    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=200, facecolor=BG,
                bbox_inches="tight", pad_inches=0.12)
    plt.close(fig)
    buf.seek(0)
    Image.open(buf).convert("RGB").save(IMG / name, "WEBP", quality=90)
    print("wrote", name)


def despine(ax):
    ax.spines[["top", "right"]].set_visible(False)
    ax.set_axisbelow(True)


# P1: p1-clinical-genomics-fhir/data/annotated_variants.json
def p1():
    j = json.loads((ROOT / "p1-clinical-genomics-fhir/data/annotated_variants.json").read_text())
    cons = Counter(v["most_severe_consequence"] for v in j["variants"])
    order = ["3_prime_UTR_variant", "frameshift_variant", "stop_gained",
             "missense_variant", "protein_altering_variant"]  # bottom-to-top, as original
    items = [(k, cons[k]) for k in order if k in cons]
    labels = [k.replace("_", " ") for k, _ in items]
    vals = [v for _, v in items]
    fig, ax = plt.subplots(figsize=(7.4, 3.4))
    ax.barh(labels, vals, color=TEAL, height=0.62)
    for i, v in enumerate(vals):
        ax.text(v + 0.25, i, str(v), va="center", fontsize=10.5)
    ax.set_xlim(0, max(vals) * 1.15)
    ax.set_xlabel("variants")
    ax.set_title(f"Panel variants by VEP most-severe consequence (n={sum(vals)})", loc="left")
    ax.grid(axis="x")
    despine(ax)
    save(fig, "P1.webp")


# P2: p2-readmission-prediction/test_predictions.csv
def p2():
    df = pd.read_csv(ROOT / "p2-readmission-prediction/test_predictions.csv")
    y = df["readmit30"].to_numpy()
    models = [("p_logistic_regression", "Logistic regression", INDIGO),
              ("p_xgboost", "Gradient boosting (XGBoost)", TEAL)]

    def roc(p):
        order = np.argsort(-p)
        ys = y[order]
        tp = np.cumsum(ys); fp = np.cumsum(1 - ys)
        return fp / fp[-1], tp / tp[-1]

    def pr(p):
        order = np.argsort(-p)
        ys = y[order]
        tp = np.cumsum(ys); fp = np.cumsum(1 - ys)
        return tp / tp[-1], tp / np.maximum(tp + fp, 1)

    fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.6, 3.4))
    for col, label, color in models:
        p = df[col].to_numpy()
        fpr, tpr = roc(p); a1.plot(fpr, tpr, color=color, label=label)
        rec, prec = pr(p); a2.plot(rec, prec, color=color, label=label)
    a1.plot([0, 1], [0, 1], color=GREY, ls="--", lw=1.2, label="Chance")
    prev = y.mean()
    a2.axhline(prev, color=GREY, ls="--", lw=1.2,
               label=f"Chance (prevalence {prev:.1%})")
    a1.set_xlabel("False positive rate"); a1.set_ylabel("True positive rate")
    a1.set_title("ROC curve (test patients)", loc="left")
    a2.set_xlabel("Recall"); a2.set_ylabel("Precision")
    a2.set_title("Precision-recall curve (test patients)", loc="left")
    for ax in (a1, a2):
        ax.set_xlim(0, 1); ax.set_ylim(0, 1.02); ax.grid(); despine(ax)
        ax.legend(loc="lower right" if ax is a1 else "upper right", fontsize=8.5)
    fig.text(0.01, -0.02, "Source: UCI Diabetes 130-US Hospitals 1999-2008 (CC BY 4.0). "
                          "Educational analysis - not for clinical use.",
             fontsize=8, color=MUTED)
    fig.tight_layout()
    save(fig, "P2.webp")


# P3: p3-hl7-fhir-omop-engine/summary.json
def p3():
    s = json.loads((ROOT / "p3-hl7-fhir-omop-engine/summary.json").read_text())
    r, st = s["reconciliation"], s["engine_stats"]
    fig, ax = plt.subplots(figsize=(7.6, 3.2))
    ax.set_xlim(0, 10); ax.set_ylim(0, 3); ax.axis("off")
    boxes = [(0.2, f"HL7 v2 feed\n{r['hl7_messages_in_feed']} messages\nA01/A03 · ORU"),
             (2.7, f"Canonical\n{r['canonical_patients']} patients\n{r['canonical_labs']} labs"),
             (5.2, f"FHIR R4\n{r['fhir_resources']['Patient']} Pat · {r['fhir_resources']['Observation']} Obs\n"
                   f"{r['fhir_resources']['Encounter']} Enc · {r['fhir_resources']['Condition']} Cond"),
             (7.7, f"OMOP CDM\n{r['omop_rows']['person']} person\n{r['omop_rows']['measurement']} meas.")]
    for x, text in boxes:
        ax.add_patch(FancyBboxPatch((x, 0.9), 2.1, 1.4, boxstyle="round,pad=0.08",
                                    facecolor=PANEL, edgecolor=TEAL, lw=1.5))
        ax.text(x + 1.05, 1.6, text, ha="center", va="center", fontsize=10)
    for x in (2.3, 4.8, 7.3):
        ax.add_patch(FancyArrowPatch((x, 1.6), (x + 0.4, 1.6), arrowstyle="->",
                                     mutation_scale=16, color=INDIGO, lw=1.8))
    ax.text(5, 2.78, "HL7 v2 → FHIR R4 → OMOP CDM: executed flow with reconciled counts",
            ha="center", fontweight="bold", fontsize=12.5)
    ax.text(5, 0.42, f"Edge cases handled & logged: {st['duplicates_skipped']} duplicates skipped · "
                     f"{st['rejected']} rejected · {st['repairs']} date repairs · "
                     f"{st['stub_patients']} stub patients · {st['unknown_lab_codes']} unknown lab codes",
            ha="center", fontsize=9.5, color=MUTED)
    save(fig, "P3.webp")


# P4: p4-rnaseq-nextflow-pipeline/results/de/de_results.csv
def p4():
    r = pd.read_csv(ROOT / "p4-rnaseq-nextflow-pipeline/results/de/de_results.csv")
    r = r.dropna(subset=["padj"]).copy()
    r["sig"] = (r["padj"] < 0.05) & (r["log2FoldChange"].abs() > 1)
    r["y"] = -np.log10(r["padj"].clip(lower=1e-300))
    fig, ax = plt.subplots(figsize=(7.4, 4.4))
    ax.scatter(r.loc[~r.sig, "log2FoldChange"], r.loc[~r.sig, "y"],
               s=10, color=GREY, alpha=0.55, label="not significant")
    ax.scatter(r.loc[r.sig, "log2FoldChange"], r.loc[r.sig, "y"],
               s=42, color=AMBER, alpha=0.95, edgecolor=BG, linewidth=0.6,
               label=f"significant (n={int(r.sig.sum())})")
    offsets = {"VTC3": (6, 4), "VTC4": (-34, 4), "TNA1": (7, 2), "VTC1": (-36, 3),
               "BNA1": (7, -3), "PHO84": (7, 5), "PHO12": (-42, -6), "PHO81": (-40, 3)}
    for _, g in r[r.sig & r.symbol.notna()].iterrows():
        dx, dy = offsets.get(g.symbol, (6, 4))
        ax.annotate(g.symbol, (g.log2FoldChange, g.y), textcoords="offset points",
                    xytext=(dx, dy), fontsize=9.5, fontweight="bold")
    ax.axhline(-np.log10(0.05), ls="--", color=GREY, lw=1)
    ax.axvline(1, ls="--", color=GREY, lw=1); ax.axvline(-1, ls="--", color=GREY, lw=1)
    ax.set_xlabel("log2 fold change (LowPi vs SC)"); ax.set_ylabel("-log10 padj")
    ax.set_title("Volcano — low phosphate vs standard (PHO regulon induced)", loc="left")
    ax.grid(); despine(ax)
    from matplotlib.lines import Line2D
    ax.legend(handles=[Line2D([], [], marker="o", ls="", color=GREY, ms=7, label="not significant"),
                       Line2D([], [], marker="o", ls="", color=AMBER, ms=8,
                              label=f"significant (n={int(r.sig.sum())})")], loc="upper left")
    save(fig, "P4.webp")


# P5: p5-tcga-brca-multiomics MAFs + clinical_cohort.csv (logic mirrors analysis.py)
def p5():
    base = ROOT / "p5-tcga-brca-multiomics"
    manifest = pd.read_csv(base / "data/raw/maf_manifest_selected.csv")
    clinical = pd.read_csv(base / "data/raw/clinical_cohort.csv")
    nonsyn = {"Missense_Mutation", "Nonsense_Mutation", "Frame_Shift_Del",
              "Frame_Shift_Ins", "In_Frame_Del", "In_Frame_Ins", "Splice_Site",
              "Translation_Start_Site", "Nonstop_Mutation"}
    frames = []
    for row in manifest.itertuples():
        path = base / "data/raw/maf" / row.file_name
        opener = gzip.open if str(path).endswith(".gz") else open
        with opener(path, "rt") as fh:
            lines = [ln for ln in fh if not ln.startswith("#")]
        m = pd.read_csv(StringIO("".join(lines)), sep="\t", low_memory=False)
        m["case_id"] = row.case_id
        frames.append(m[["case_id", "Hugo_Symbol", "Variant_Classification"]])
    mut = pd.concat(frames, ignore_index=True)
    mut = mut[mut["Variant_Classification"].isin(nonsyn)]
    n_cases = manifest["case_id"].nunique()
    freq = (mut.drop_duplicates(["case_id", "Hugo_Symbol"])
            .groupby("Hugo_Symbol")["case_id"].nunique()
            .rename("mutated_cases").reset_index())
    freq["pct"] = (100 * freq["mutated_cases"] / n_cases).round(1)
    freq = freq.sort_values("pct", ascending=False)
    top_genes = freq.head(15)["Hugo_Symbol"].tolist()
    subtypes = ["LumA", "LumB", "Basal", "Her2", "Normal"]
    sub_colors = {"LumA": TEAL, "LumB": "#60A5FA", "Basal": RED,
                  "Her2": "#C084FC", "Normal": "#A3E635"}
    clin = clinical.set_index("case_id")
    cases = [c for c in manifest["case_id"].unique() if c in clin.index]
    cases = sorted(cases, key=lambda c: (subtypes.index(clin.loc[c, "pam50"])
                                         if clin.loc[c, "pam50"] in subtypes else 9, c))

    def vclass(v):
        if v == "Missense_Mutation":
            return 1
        if v in {"Nonsense_Mutation", "Frame_Shift_Del", "Frame_Shift_Ins",
                 "Splice_Site", "Nonstop_Mutation"}:
            return 2
        return 3

    lookup = {(r.case_id, r.Hugo_Symbol): vclass(r.Variant_Classification)
              for r in mut.itertuples()}
    mat = np.zeros((len(top_genes), len(cases)))
    for i, g in enumerate(top_genes):
        for j, c in enumerate(cases):
            mat[i, j] = lookup.get((c, g), 0)
    cmap = ListedColormap(["#161C2B", TEAL, RED, AMBER])
    fig, (ax1, ax) = plt.subplots(2, 1, figsize=(9.5, 4.8),
                                  gridspec_kw={"height_ratios": [1, 12], "hspace": 0.08})
    for j, c in enumerate(cases):
        ax1.axvspan(j, j + 1, color=sub_colors.get(clin.loc[c, "pam50"], GREY))
    ax1.set_xlim(0, len(cases)); ax1.set_yticks([]); ax1.set_xticks([])
    ax1.set_ylabel("PAM50", fontsize=9.5)
    ax.imshow(mat, aspect="auto", cmap=cmap, vmin=0, vmax=3)
    ax.set_yticks(range(len(top_genes)))
    fidx = freq.set_index("Hugo_Symbol")
    ax.set_yticklabels([f"{g} ({fidx.loc[g, 'pct']}%)" for g in top_genes], fontsize=9.5)
    ax.set_xticks([])
    ax.set_xlabel(f"{len(cases)} tumors ordered by PAM50 subtype")
    fig.suptitle("Oncoplot-style mutation matrix (teal missense, red truncating, amber other)",
                 fontweight="bold", fontsize=13, x=0.01, ha="left", y=0.99)
    handles = [plt.Rectangle((0, 0), 1, 1, color=sub_colors[s]) for s in subtypes]
    fig.legend(handles, subtypes, ncol=5, frameon=False, fontsize=10,
               loc="upper center", bbox_to_anchor=(0.5, 0.955))
    fig.subplots_adjust(top=0.86)
    save(fig, "P5.webp")


# P6: p6-operations-quality-intelligence/tables/oe_readmission.csv
def p6():
    d = pd.read_csv(ROOT / "p6-operations-quality-intelligence/tables/oe_readmission.csv")
    phi = float(d["overdispersion_phi"].iloc[0])
    # funnel_limits() in p6_common.py uses phi=max(phi,1.0) for the table;
    # the published figure curves use the same convention.
    phi_eff = max(phi, 1.0)
    x = np.linspace(500, 880, 200)
    fig, ax = plt.subplots(figsize=(7.4, 4.2))
    for z, ls, color, label in [(1.96, "-", INDIGO, "95% limits"),
                                (3.09, "--", RED, "99.8% limits")]:
        half = z * np.sqrt(phi_eff / x)
        ax.plot(x, 1 + half, color=color, ls=ls, lw=1.4, label=label)
        ax.plot(x, 1 - half, color=color, ls=ls, lw=1.4)
    ax.axhline(1.0, color=GREY, lw=1)
    inside = d[d["inside_95"] == True]   # noqa: E712
    outside = d[d["inside_95"] != True]  # noqa: E712
    ax.scatter(inside["expected"], inside["oe_ratio"], s=55, color=TEAL,
               edgecolor=BG, label="Inside 95%")
    ax.scatter(outside["expected"], outside["oe_ratio"], s=75, color=AMBER,
               edgecolor=BG, label="Outside 95% (alert)")
    nudges = {"Cardiology": (6, 6), "Oncology": (6, 5), "Pediatrics": (8, 2),
              "Orthopedics": (-74, 0), "Emergency": (-60, 8), "Neurology": (-56, -16),
              "ICU": (8, -6), "Gynecology": (-64, -7), "Dermatology": (7, -7),
              "General Surgery": (7, -12)}
    for _, r in d.iterrows():
        dx, dy = nudges.get(r["Department"], (6, 4))
        ax.annotate(r["Department"], (r["expected"], r["oe_ratio"]),
                    textcoords="offset points", xytext=(dx, dy), fontsize=9)
    ax.set_xlabel("expected events (risk-adjusted)")
    ax.set_ylabel("O/E ratio")
    ax.set_title("Funnel plot — risk-adjusted readmission O/E by department", loc="left")
    ax.grid(); despine(ax); ax.legend(loc="lower left", fontsize=9)
    save(fig, "P6.webp")


# P7: repos/clinical-database-sql/reports/figures/schema_erd.svg (generated
# from sql/01_schema.sql by src/make_erd.py), dark-converted and rasterized
# with cairosvg when available; otherwise the sibling PNG is recolored.
def p7():
    import re
    svg_path = ROOT / "repos/clinical-database-sql/reports/figures/schema_erd.svg"
    try:
        import cairosvg
    except ImportError:
        cairosvg = None
    if cairosvg is not None and svg_path.exists():
        svg = svg_path.read_text()
        cmap = {"#1b1340": INK, "#6b6390": MUTED, "#9a93b8": "#7C8DA6",
                "#c98a12": AMBER, "#0f9d8a": TEAL, "#6d5bd0": "#7C6BD9",
                "#5e17eb": "#8B5CF6", "#7a7a8c": GREY}
        svg = re.sub(r"#[0-9a-fA-F]{6}",
                     lambda m: cmap.get(m.group(0).lower(), m.group(0)), svg)
        # white polygons: first is the page background, the rest table bodies;
        # white header text stays white.
        seen = [0]
        def poly(m):
            seen[0] += 1
            return '<polygon fill="%s"' % (BG if seen[0] == 1 else PANEL)
        svg = re.sub(r'<polygon fill="white"', poly, svg)
        png = cairosvg.svg2png(bytestring=svg.encode(), output_width=1600,
                               background_color=BG)
        Image.open(io.BytesIO(png)).convert("RGB").save(IMG / "P7.webp", "WEBP", quality=90)
        print("wrote P7.webp (svg)")
        return
    src = ROOT / "repos/clinical-database-sql/reports/figures/schema_erd.png"
    im = Image.open(src).convert("RGB")
    a = np.asarray(im).astype(np.float32) / 255.0
    mx, mn = a.max(axis=2), a.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    lum = a.mean(axis=2)
    panel = np.array([0x14, 0x1A, 0x29]) / 255.0
    bgc = np.array([0x0D, 0x10, 0x17]) / 255.0
    ink = np.array([0xE2, 0xE8, 0xF0]) / 255.0
    tt = np.clip((1.0 - lum), 0, 1) ** 0.65
    neutral = bgc[None, None, :] + (ink - bgc)[None, None, :] * tt[:, :, None]
    body = (lum > 0.93) & (sat < 0.08)
    neutral[body] = panel
    lift = np.clip(0.45 / np.maximum(mx, 1e-6), 1.0, 1.9)
    saturated = np.clip(a * lift[:, :, None], 0, 1)
    w = np.clip((sat - 0.12) / 0.25, 0, 1)[:, :, None]
    out = neutral * (1 - w) + saturated * w
    img = Image.fromarray((out * 255).astype(np.uint8))
    img = img.resize((1400, round(1400 * img.height / img.width)), Image.LANCZOS)
    img.save(IMG / "P7.webp", "WEBP", quality=90)
    print("wrote P7.webp (png fallback)")


# P8: repos/fhir-r4-data-pipeline seeded simulation (config SIM_SEED=42,
# alarm_bundle.py constants and detect_alarms rule, run_all.py plot).
def p8():
    rng = np.random.default_rng(42)
    hr = 82.0 + rng.normal(0, 3.0, 60)
    hr[12:16] = 126.0 + rng.normal(0, 1.5, 4)
    ramp = np.concatenate([np.linspace(110, 150.0, 3), np.full(10 - 3, 150.0)])
    hr[25:35] = ramp + rng.normal(0, 2.0, 10)
    hr[48] = 128.0
    hr = np.round(hr, 0)

    def longest_run(mask):
        best = cur = 0
        for v in mask:
            cur = cur + 1 if v else 0
            best = max(best, cur)
        return best

    alarms, i = [], 0
    while i < len(hr):
        if hr[i] < 120:
            i += 1
            continue
        j = i
        while j < len(hr) and hr[j] >= 120:
            j += 1
        episode = hr[i:j]
        if longest_run(episode >= 140) >= 2:
            k = i + int(np.argmax(episode >= 140))
            alarms.append((k, "high", hr[k]))
        elif len(episode) >= 2:
            alarms.append((i, "moderate", hr[i]))
        else:
            alarms.append((i, "low", hr[i]))
        i = j
    colors = {"high": RED, "moderate": AMBER, "low": INDIGO}
    fig, ax = plt.subplots(figsize=(7.6, 3.2))
    ax.plot(range(len(hr)), hr, color=INK, linewidth=1.6, label="Heart rate (simulated)")
    ax.axhline(140, color=RED, linestyle="--", linewidth=1.1)
    ax.axhline(120, color=AMBER, linestyle="--", linewidth=1.1)
    for minute, priority, bpm in alarms:
        ax.scatter(minute, bpm, s=95, color=colors[priority], zorder=3,
                   edgecolor=BG, linewidth=1.4, label=f"{priority} priority alarm")
        ax.annotate(priority.upper(), (minute, bpm), textcoords="offset points",
                    xytext=(0, 10), ha="center", fontsize=9.5,
                    color=colors[priority], fontweight="bold")
    ax.set_title("SIMULATED monitoring: 3 heart-rate alarms exported as FHIR DetectedIssue",
                 loc="left", fontsize=11.5)
    ax.set_xlabel("Minute"); ax.set_ylabel("Heart rate (/min)")
    ax.grid(axis="y"); despine(ax); ax.legend(loc="lower right", fontsize=9, frameon=True, facecolor=PANEL, edgecolor="none")
    fig.text(0.01, -0.02, "Simulated data (seed 42), illustrative rule; not for clinical use.",
             fontsize=8.5, color=MUTED)
    fig.tight_layout()
    save(fig, "P8.webp")


# P9: p9-diabetes-readmission-dashboard/data/clean/encounters_clean.csv.gz
# (eligible first encounters, banded by prior inpatient visits; 95% CI bars)
def p9():
    df = pd.read_csv(ROOT / "p9-diabetes-readmission-dashboard/data/clean/encounters_clean.csv.gz",
                     low_memory=False)
    d = df[(df["eligible"] == 1) & (df["first_encounter"] == 1)].copy()
    d["band"] = d["number_inpatient"].clip(upper=4)
    g = d.groupby("band").agg(n=("readmit30", "size"), rate=("readmit30", "mean"))
    rate = g["rate"].to_numpy() * 100
    n = g["n"].to_numpy()
    se = np.sqrt(g["rate"] * (1 - g["rate"]) / g["n"]).to_numpy() * 100
    overall = d["readmit30"].mean() * 100
    fig, ax = plt.subplots(figsize=(7.4, 4.2))
    ax.bar(range(len(g)), rate, color=TEAL, width=0.62,
           yerr=1.96 * se, error_kw={"ecolor": INK, "capsize": 4, "lw": 1.2})
    for i, v in enumerate(rate):
        ax.text(i, v + 1.96 * se[i] + 0.7, f"{v:.1f}%", ha="center", fontsize=10.5)
    ax.axhline(overall, color=GREY, ls="--", lw=1.2)
    ax.text(-0.45, overall + 2.4, f"all patients {overall:.1f}%", ha="left",
            fontsize=9.5, color=INK)
    ax.set_xticks(range(len(g)))
    ax.set_xticklabels([f"{'4+' if b == 4 else int(b)}\nn={nn:,}"
                        for b, nn in zip(g.index, n)])
    ax.set_xlabel("Inpatient visits in the year before admission")
    ax.set_ylabel("30-day readmission rate (%)")
    ax.set_ylim(0, max(rate) * 1.22)
    ax.set_title("Prior inpatient visits are the clearest risk signal", loc="left")
    ax.grid(axis="y"); despine(ax)
    fig.text(0.01, -0.02, "Source: UCI Diabetes 130-US Hospitals 1999-2008 (CC BY 4.0). "
                          "Educational analysis - not for clinical use.",
             fontsize=8, color=MUTED)
    fig.tight_layout()
    save(fig, "P9.webp")


# P10: repos/hospital-kpi-dashboard/reports/kpi_results.json +
# reports/tables/02_encounters_by_class_month.csv (dashboard overview rebuilt
# as a dark figure with the same KPI cards and encounters-by-class chart).
def p10():
    base = ROOT / "repos/hospital-kpi-dashboard/reports"
    k = json.loads((base / "kpi_results.json").read_text())
    m = pd.read_csv(base / "tables/02_encounters_by_class_month.csv")
    m["year"] = m["year_month"].str[:4].astype(int)
    yearly = m.groupby(["year", "encounter_class"])["encounters"].sum().unstack()
    cards = [("Encounters", f"{k['encounters']:,}"),
             ("Active patients", f"{k['patients']:,}"),
             ("ALOS (days)", f"{k['alos_days']:.2f}"),
             ("30-day readmission",
              f"{k['readmissions_30d'] / k['index_stays']:.1%}"),
             ("ED visits / 1,000 pt-yrs", f"{k['ed_per_1000_patient_years']:.1f}"),
             ("Coverage rate", f"{k['coverage_rate']:.1%}")]
    fig = plt.figure(figsize=(7.6, 4.9))
    gs = fig.add_gridspec(3, 3, height_ratios=[0.55, 0.55, 1.6],
                          hspace=0.55, wspace=0.25,
                          left=0.07, right=0.97, top=0.82, bottom=0.10)
    fig.text(0.07, 0.94, "Hospital Operations KPI Dashboard", fontsize=15,
             fontweight="bold", color=INK)
    fig.text(0.07, 0.885, "SYNTHETIC DATA: Synthea - no real patients. Regional view across "
                          "simulated Massachusetts organizations, 2010-2019.",
             fontsize=8.5, color=MUTED)
    fig.text(0.07, 0.845, "1 · Executive overview", fontsize=11.5,
             fontweight="bold", color=INK)
    for idx, (label, value) in enumerate(cards):
        ax = fig.add_subplot(gs[idx // 3, idx % 3])
        ax.axis("off")
        ax.add_patch(FancyBboxPatch((0, 0), 1, 1, boxstyle="round,pad=0.02",
                                    facecolor=PANEL, edgecolor="#232A3B",
                                    transform=ax.transAxes))
        ax.text(0.07, 0.68, label, fontsize=8.5, color=MUTED, transform=ax.transAxes)
        ax.text(0.07, 0.22, value, fontsize=16, fontweight="bold", color=INK,
                transform=ax.transAxes)
    ax = fig.add_subplot(gs[2, :])
    class_colors = {"ambulatory": TEAL, "wellness": INDIGO, "outpatient": "#60A5FA",
                    "urgentcare": AMBER, "emergency": "#F472B6", "inpatient": RED}
    for cls in yearly.columns:
        ax.plot(yearly.index, yearly[cls], marker="o", ms=3.5,
                color=class_colors.get(cls, GREY), label=cls)
    ax.set_title("Ambulatory care drives volume; encounters per year by class",
                 loc="left", fontsize=11)
    ax.set_ylabel("Encounters")
    ax.grid(); despine(ax)
    ax.legend(ncol=3, loc="upper center", bbox_to_anchor=(0.5, -0.16), fontsize=9)
    save(fig, "P10.webp")


# P11: p11-clinical-nlp/tables/deid_scores.csv
def p11():
    d = pd.read_csv(ROOT / "p11-clinical-nlp/tables/deid_scores.csv")
    d = d[d["category"] != "OVERALL"].copy()
    order = ["PHONE", "EMAIL", "ID", "AGE90", "DATE", "LOCATION", "NAME"]
    d = d.set_index("category").loc[order].iloc[::-1]  # NAME at bottom
    y = np.arange(len(d))
    h = 0.36
    fig, ax = plt.subplots(figsize=(7.4, 3.9))
    ax.barh(y + h / 2, d["precision"], height=h, color=GREY, label="Precision")
    ax.barh(y - h / 2, d["recall"], height=h, color=TEAL, label="Recall")
    for i, (_, r) in enumerate(d.iterrows()):
        ax.text(1.015, i, f"F1 {r['f1']:.3f}".rstrip("0").rstrip(".")
                if r["f1"] < 1 else "F1 1.0", va="center", fontsize=10)
    ax.set_yticks(y); ax.set_yticklabels(d.index)
    ax.set_xlim(0, 1.18); ax.set_xticks([0, 0.2, 0.4, 0.6, 0.8, 1.0])
    ax.set_xlabel("score")
    ax.set_title("De-identification precision / recall by PHI category", loc="left")
    ax.grid(axis="x"); despine(ax)
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.14), ncol=2)
    save(fig, "P11.webp")


ALL = {"P1": p1, "P2": p2, "P3": p3, "P4": p4, "P5": p5, "P6": p6,
       "P7": p7, "P8": p8, "P9": p9, "P10": p10, "P11": p11}

if __name__ == "__main__":
    names = [a.upper() for a in sys.argv[1:]] or list(ALL)
    for name in names:
        ALL[name]()
