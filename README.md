# Mohamed Mostafa — Biomedical Informatics Portfolio

[![CI](https://github.com/ECHOPI207/biomedical-informatics-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/ECHOPI207/biomedical-informatics-portfolio/actions/workflows/ci.yml)
Live site: https://echopi207.github.io/biomedical-informatics-portfolio/

A three-page dual-pathway portfolio:

- `index.html` — unified home: identity, both pathways, all 12 projects, research, skills, contact.
- `health-informatics.html` — Health Administration & Informatics profile (hospital systems, KPI analytics, clinical data pipelines).
- `bioinformatics.html` — Bioinformatics & Computational Biology profile (peer-reviewed TBI biomarker research, proteomics, structural bioinformatics).

Assets (case-study PDFs, CVs, images) live under `assets/`.

## Build

The site is generated from a single data source:

```bash
python3 build_site_v4.py
```

This emits the three HTML pages and copies assets into `portfolio-site-v4/`, which is published to GitHub Pages.
