/* Hero visual: one animated canvas per specialty.
   <div id="helixwrap" data-viz="hi|bio|da|all"> … <canvas id="helix"> … <button id="dimbtn">
   hi  = simulated bedside monitor  ↔ HL7 v2 → FHIR R4 → OMOP data flow
   bio = DNA double helix           ↔ sequence (base-letter) view
   da  = illustrative KPI dashboard ↔ k-means customer segmentation
   bridge = home page: one line through molecule → patient → decision
   all = cycles hi → bio → da with clickable tabs (not used at present)
   All data drawn here is simulated / illustrative and is labelled as such. */
(() => {
  const wrap = document.getElementById('helixwrap');
  const cv = document.getElementById('helix');
  if (!wrap || !cv) return;
  const ctx = cv.getContext('2d');
  const cap = wrap.querySelector('.helixcap');
  const btn = document.getElementById('dimbtn');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = { vio: '#8b5cf6', vio0: '#5e17eb', teal: '#2dd4bf', gold: '#e8c15a', coral: '#ff5c39', ink: '#f2efff', mut: '#a49bc9' };
  const FONT = "'Space Grotesk', system-ui, sans-serif", MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

  let W = 0, H = 0, D = 1, mx = 0, mode = 0, visible = true, docVis = !document.hidden;
  const size = () => {
    D = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.width = Math.max(1, Math.round(cv.clientWidth * D));
    H = cv.height = Math.max(1, Math.round(cv.clientHeight * D));
    if (RM) frame(performance.now());
  };
  // usable drawing area: below the caption/tabs, above the button
  const area = () => {
    const wr = wrap.getBoundingClientRect();
    let top = 52, bot = H / D - 74;
    const tabs = wrap.querySelector('.vtabs');
    for (const el of [cap, tabs]) if (el && el.offsetParent) top = Math.max(top, el.getBoundingClientRect().bottom - wr.top + 12);
    if (btn) bot = btn.getBoundingClientRect().top - wr.top - 14;
    return { x0: 22 * D, x1: W - 22 * D, y0: top * D, y1: Math.max(top + 60, bot) * D };
  };
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gauss = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
  const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  /* ---------------- Bioinformatics: DNA helix ---------------- */
  const bio = {
    cap: ['DNA · live render', 'DNA · sequence view'],
    btn: ['🧬 Explore the data dimension →', '← See the human behind the data'],
    draw(t, m) {
      const A = area(), N = 110, bases = 'ACGT', cols = [C.vio, C.teal, C.gold, C.coral];
      const cx = (A.x0 + A.x1) / 2 + mx * W * .05, amp = Math.min(W * .17, (A.y1 - A.y0) * .32);
      const top = A.y0 + 6 * D, bot = A.y1, tt = t * .36, pts = [];
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1), y = top + u * (bot - top), ph = u * 9.5 + tt * 2.2;
        for (let s = 0; s < 2; s++) { const a = ph + s * Math.PI, z = Math.cos(a); pts.push({ x: cx + Math.sin(a) * amp * (1 + z * .12), y, z, s, i }); }
      }
      pts.sort((a, b) => a.z - b.z);
      for (let i = 0; i < N; i += 2) {
        const u = i / (N - 1), y = top + u * (bot - top), ph = u * 9.5 + tt * 2.2;
        const x1 = cx + Math.sin(ph) * amp * (1 + Math.cos(ph) * .12), x2 = cx + Math.sin(ph + Math.PI) * amp * (1 - Math.cos(ph) * .12);
        const g = ctx.createLinearGradient(x1, y, x2, y); g.addColorStop(0, 'rgba(139,92,246,.5)'); g.addColorStop(1, 'rgba(45,212,191,.5)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.1 * D; ctx.globalAlpha = .5; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
      }
      for (const p of pts) {
        const depth = (p.z + 1) / 2, r = (1.1 + depth * 3.4) * D, col = cols[(p.i + p.s) % 4];
        ctx.globalAlpha = .25 + depth * .75;
        if (m) {
          ctx.font = `600 ${(8 + depth * 7) * D}px ${MONO}`; ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = depth * 10 * D;
          ctx.fillText(bases[(p.i + p.s) % 4], p.x - r, p.y + r);
        } else {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.2); g.addColorStop(0, col); g.addColorStop(.35, col); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.2, 0, 7); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.globalAlpha = .35 + depth * .6; ctx.beginPath(); ctx.arc(p.x, p.y, r * .55, 0, 7); ctx.fill();
        }
      }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  };

  /* ---------------- Health Informatics: monitor ↔ data flow ---------------- */
  const HR = 72, T = 60 / HR;
  const ecg = s => { const f = ((s / T) % 1 + 1) % 1; return .12 * gauss(f, .12, .025) - .14 * gauss(f, .225, .008) + gauss(f, .25, .009) - .26 * gauss(f, .28, .01) + .3 * gauss(f, .5, .045); };
  const pleth = s => { const f = (((s - .18) / T) % 1 + 1) % 1; return gauss(f, .22, .085) + .32 * gauss(f, .47, .07); };
  const resp = s => .5 + .45 * Math.sin(2 * Math.PI * s / 3.8);
  const flowNodes = [
    { id: 'mon', r: 0, c: 0, n: 3, t: 'Bedside monitor', s: 'vitals', col: C.teal },
    { id: 'lis', r: 0, c: 1, n: 3, t: 'Lab system', s: 'results', col: C.teal },
    { id: 'adt', r: 0, c: 2, n: 3, t: 'EHR · ADT', s: 'admissions', col: C.teal },
    { id: 'hl7', r: 1, c: 0, n: 1, t: 'HL7 v2 interface', s: 'ADT · ORU messages', col: C.vio },
    { id: 'fhir', r: 2, c: 0, n: 1, t: 'FHIR R4', s: 'Patient · Observation · Encounter', col: C.vio },
    { id: 'omop', r: 3, c: 0, n: 2, t: 'OMOP CDM', s: 'research tables', col: C.gold },
    { id: 'kpi', r: 3, c: 1, n: 2, t: 'KPI dashboard', s: 'ALOS · readmission', col: C.gold }
  ];
  const flowEdges = [['mon', 'hl7', 'ORU'], ['lis', 'hl7', 'ORU'], ['adt', 'hl7', 'ADT'], ['hl7', 'fhir', 'Bundle'], ['fhir', 'omop', 'measurement'], ['fhir', 'kpi', 'Encounter']];
  const hi = {
    cap: ['Vital signs · simulated monitor', 'HL7 v2 → FHIR R4 → OMOP · data flow'],
    btn: ['🩺 Follow the data flow →', '← Back to the bedside monitor'],
    draw(t, m) { m ? this.flow(t) : this.monitor(t); },
    monitor(t) {
      const A = area(), narrow = (A.x1 - A.x0) < 330 * D;
      const numW = (narrow ? 92 : 128) * D, gx0 = A.x0, gx1 = A.x1 - numW - 12 * D;
      const rows = [
        { f: ecg, col: '#34e3a4', lab: 'II', val: () => HR + Math.round(2 * Math.sin(t * .45)), unit: 'bpm', name: 'HR', lo: -.3, hi: 1.05 },
        { f: pleth, col: C.teal, lab: 'Pleth', val: () => 97 + (Math.sin(t * .3) > .4 ? 1 : 0), unit: '%', name: 'SpO₂', lo: -.05, hi: 1.1 },
        { f: resp, col: C.gold, lab: 'Resp', val: () => 16, unit: 'rpm', name: 'RESP', lo: -.05, hi: 1.05 }
      ];
      const rh = (A.y1 - A.y0) / rows.length, speed = (gx1 - gx0) / 4.2, span = gx1 - gx0, head = (t * speed) % span, gap = 16 * D;
      // grid
      ctx.strokeStyle = 'rgba(139,92,246,.09)'; ctx.lineWidth = 1 * D;
      for (let x = gx0; x <= gx1; x += 22 * D) { ctx.beginPath(); ctx.moveTo(x, A.y0); ctx.lineTo(x, A.y1); ctx.stroke(); }
      for (let y = A.y0; y <= A.y1; y += 22 * D) { ctx.beginPath(); ctx.moveTo(gx0, y); ctx.lineTo(gx1, y); ctx.stroke(); }
      rows.forEach((row, k) => {
        const y0 = A.y0 + k * rh, pad = rh * .16, Y = v => y0 + rh - pad - (v - row.lo) / (row.hi - row.lo) * (rh - 2 * pad);
        ctx.font = `600 ${10 * D}px ${MONO}`; ctx.fillStyle = rgba(row.col, .8); ctx.fillText(row.lab, gx0 + 4 * D, y0 + 14 * D);
        ctx.strokeStyle = row.col; ctx.lineWidth = 2 * D; ctx.shadowColor = row.col; ctx.shadowBlur = 8 * D; ctx.lineJoin = 'round';
        // current sweep (left of head) and previous sweep (right of head + gap)
        for (const [a, b, off] of [[0, head, 0], [head + gap, span, span]]) {
          if (b <= a) continue; ctx.beginPath();
          for (let x = a; x <= b; x += 1.5 * D) { const s = t - (head - x + off) / speed, px = gx0 + x, py = Y(row.f(s)); x === a ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
          ctx.globalAlpha = off ? .45 : 1; ctx.stroke();
        }
        ctx.globalAlpha = 1; ctx.shadowBlur = 14 * D; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(gx0 + head, Y(row.f(t)), 2.6 * D, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
        // numeric column
        const nx = A.x1 - numW;
        rr(nx, y0 + 6 * D, numW, rh - 12 * D, 12 * D); ctx.fillStyle = 'rgba(7,5,16,.55)'; ctx.fill(); ctx.strokeStyle = rgba(row.col, .35); ctx.lineWidth = 1 * D; ctx.stroke();
        ctx.fillStyle = rgba(row.col, .85); ctx.font = `600 ${10 * D}px ${MONO}`; ctx.fillText(row.name, nx + 12 * D, y0 + 24 * D);
        ctx.fillStyle = row.col; ctx.font = `700 ${(narrow ? 26 : 34) * D}px ${FONT}`; ctx.fillText(String(row.val()), nx + 12 * D, y0 + rh * .5 + 14 * D);
        ctx.fillStyle = C.mut; ctx.font = `500 ${10 * D}px ${MONO}`; ctx.fillText(row.unit, nx + 12 * D, y0 + rh - 16 * D);
        if (k === 0) { // heartbeat flash on each R wave
          const f = ((t / T) % 1 + 1) % 1, glow = gauss(f, .26, .05);
          ctx.fillStyle = rgba('#34e3a4', .25 + .75 * glow); ctx.beginPath(); ctx.arc(A.x1 - 16 * D, y0 + 22 * D, (3 + 3 * glow) * D, 0, 7); ctx.fill();
        }
      });
      ctx.fillStyle = rgba(C.mut, .8); ctx.font = `500 ${10 * D}px ${MONO}`; ctx.fillText('NIBP 118/76 mmHg', gx0 + 4 * D, A.y1 - 4 * D);
    },
    flow(t) {
      const A = area(), w = A.x1 - A.x0, h = A.y1 - A.y0, rows = 4, pos = {};
      const bw = n => Math.min(w / n - 10 * D, (n === 1 ? 250 : 170) * D), bh = Math.min(h / rows - 18 * D, 58 * D);
      flowNodes.forEach(nd => {
        const cw = w / nd.n, x = A.x0 + cw * nd.c + (cw - bw(nd.n)) / 2, y = A.y0 + (h / rows) * nd.r + (h / rows - bh) / 2;
        pos[nd.id] = { x, y, w: bw(nd.n), h: bh, nd };
      });
      const pt = (a, b, u) => { // cubic curve between bottom-centre of a and top-centre of b
        const x0 = a.x + a.w / 2, y0 = a.y + a.h, x3 = b.x + b.w / 2, y3 = b.y, ym = (y0 + y3) / 2, v = 1 - u;
        return [v * v * v * x0 + 3 * v * v * u * x0 + 3 * v * u * u * x3 + u * u * u * x3, v * v * v * y0 + 3 * v * v * u * ym + 3 * v * u * u * ym + u * u * u * y3];
      };
      flowEdges.forEach(([a, b], k) => {
        const P = pos[a], Q = pos[b]; ctx.setLineDash([4 * D, 5 * D]); ctx.lineDashOffset = -t * 18 * D;
        ctx.strokeStyle = rgba(Q.nd.col, .35); ctx.lineWidth = 1.4 * D; ctx.beginPath();
        for (let u = 0; u <= 1.001; u += .05) { const [x, y] = pt(P, Q, u); u ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke(); ctx.setLineDash([]);
      });
      // packets
      flowEdges.forEach(([a, b, lab], k) => {
        const P = pos[a], Q = pos[b];
        for (let j = 0; j < 2; j++) {
          const u = ((t * .32 + k * .17 + j * .5) % 1), [x, y] = pt(P, Q, ease(u)), col = Q.nd.col;
          ctx.shadowColor = col; ctx.shadowBlur = 12 * D; ctx.fillStyle = col; ctx.globalAlpha = Math.sin(u * Math.PI);
          ctx.beginPath(); ctx.arc(x, y, 3.2 * D, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
          if (j === 0 && w > 300 * D) { ctx.font = `500 ${9 * D}px ${MONO}`; ctx.fillStyle = rgba(C.ink, .8); ctx.fillText(lab, x + 7 * D, y + 3 * D); }
          ctx.globalAlpha = 1;
        }
      });
      Object.values(pos).forEach(({ x, y, w: bw_, h: bh_, nd }, k) => {
        const pulse = .55 + .45 * Math.sin(t * 2 + k);
        rr(x, y, bw_, bh_, 12 * D); ctx.fillStyle = 'rgba(12,9,30,.88)'; ctx.fill();
        ctx.strokeStyle = rgba(nd.col, .35 + .4 * pulse); ctx.lineWidth = 1.3 * D; ctx.stroke();
        const small = bw_ < 120 * D;
        ctx.fillStyle = C.ink; ctx.font = `700 ${(small ? 11 : 13) * D}px ${FONT}`; ctx.textAlign = 'center';
        ctx.fillText(nd.t, x + bw_ / 2, y + bh_ / 2 - (small ? 1 : 2) * D);
        ctx.fillStyle = rgba(nd.col, .9); ctx.font = `500 ${(small ? 8.5 : 9.5) * D}px ${MONO}`;
        ctx.fillText(nd.s, x + bw_ / 2, y + bh_ / 2 + 13 * D); ctx.textAlign = 'left';
      });
    }
  };

  /* ---------------- Data Analyst: dashboard ↔ k-means ---------------- */
  const series = c => { const r = rng(1000 + c); return { line: Array.from({ length: 12 }, (_, i) => .35 + .35 * i / 11 + (r() - .5) * .22), bars: Array.from({ length: 6 }, () => .3 + r() * .65), donut: [.45 + r() * .15, .2 + r() * .1], kpi: [1.1 + r() * .4, 4 + r() * 3, 4.1 + r() * .6] }; };
  const lerp = (a, b, u) => a + (b - a) * u;
  const da = {
    cap: ['KPI dashboard · illustrative data', 'k-means segmentation · illustrative data'],
    btn: ['📊 Run customer segmentation →', '← Back to the dashboard'],
    draw(t, m) { m ? this.kmeans(t) : this.dash(t); },
    dash(t) {
      const A = area(), w = A.x1 - A.x0, h = A.y1 - A.y0, cyc = 7, c = Math.floor(t / cyc), u = ease(clamp((t % cyc) / 1.4, 0, 1));
      const s0 = series(c - 1), s1 = series(c), g = 12 * D;
      const card = (x, y, cw, ch) => { rr(x, y, cw, ch, 12 * D); ctx.fillStyle = 'rgba(12,9,30,.78)'; ctx.fill(); ctx.strokeStyle = 'rgba(139,92,246,.25)'; ctx.lineWidth = 1 * D; ctx.stroke(); };
      // KPI tiles
      const kh = Math.min(74 * D, h * .2), kw = (w - 2 * g) / 3, labels = ['Revenue', 'Churn rate', 'Avg. rating'], cols = [C.teal, C.coral, C.gold];
      const fmt = [v => '$' + v.toFixed(2) + 'M', v => v.toFixed(1) + '%', v => v.toFixed(1) + ' / 5'];
      labels.forEach((lab, i) => {
        const x = A.x0 + i * (kw + g); card(x, A.y0, kw, kh); const v = lerp(s0.kpi[i], s1.kpi[i], u), small = kw < 110 * D;
        ctx.fillStyle = C.mut; ctx.font = `500 ${(small ? 8.5 : 10) * D}px ${MONO}`; ctx.fillText(lab.toUpperCase(), x + 10 * D, A.y0 + 18 * D);
        ctx.fillStyle = cols[i]; ctx.font = `700 ${(small ? 15 : 21) * D}px ${FONT}`; ctx.fillText(fmt[i](v), x + 10 * D, A.y0 + kh - 14 * D);
      });
      // line chart
      const ly = A.y0 + kh + g, lh = (h - kh - 2 * g) * .52; card(A.x0, ly, w, lh);
      const px0 = A.x0 + 14 * D, px1 = A.x1 - 14 * D, py0 = ly + 26 * D, py1 = ly + lh - 14 * D;
      ctx.fillStyle = C.mut; ctx.font = `500 ${10 * D}px ${MONO}`; ctx.fillText('MONTHLY TREND', px0, ly + 17 * D);
      const L = s1.line.map((v, i) => lerp(s0.line[i], v, u)), prog = clamp((t % cyc) / 2.2, 0, 1), n = L.length - 1;
      const X = i => px0 + (px1 - px0) * i / n, Y = v => py1 - v * (py1 - py0), end = prog * n;
      ctx.beginPath(); ctx.moveTo(X(0), Y(L[0]));
      for (let i = 1; i <= Math.ceil(end); i++) { const k = Math.min(1, end - (i - 1)); ctx.lineTo(lerp(X(i - 1), X(i), k), lerp(Y(L[i - 1]), Y(L[i]), k)); }
      const hx = lerp(X(Math.floor(end)), X(Math.min(n, Math.floor(end) + 1)), end % 1), hy = lerp(Y(L[Math.floor(end)]), Y(L[Math.min(n, Math.floor(end) + 1)]), end % 1);
      ctx.strokeStyle = C.vio; ctx.lineWidth = 2.2 * D; ctx.shadowColor = C.vio; ctx.shadowBlur = 10 * D; ctx.stroke(); ctx.shadowBlur = 0;
      ctx.lineTo(hx, py1); ctx.lineTo(X(0), py1); ctx.closePath();
      const gr = ctx.createLinearGradient(0, py0, 0, py1); gr.addColorStop(0, 'rgba(139,92,246,.35)'); gr.addColorStop(1, 'rgba(139,92,246,0)'); ctx.fillStyle = gr; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, 3.2 * D, 0, 7); ctx.fill();
      // bars + donut
      const by = ly + lh + g, bh = A.y1 - by, bw = (w - g) * .58; card(A.x0, by, bw, bh); card(A.x0 + bw + g, by, w - bw - g, bh);
      ctx.fillStyle = C.mut; ctx.font = `500 ${10 * D}px ${MONO}`; ctx.fillText('BY REGION', A.x0 + 14 * D, by + 17 * D); ctx.fillText('MIX', A.x0 + bw + g + 14 * D, by + 17 * D);
      const B = s1.bars.map((v, i) => lerp(s0.bars[i], v, u)), slot = (bw - 28 * D) / B.length, base = by + bh - 12 * D, top = by + 28 * D;
      B.forEach((v, i) => {
        const bx = A.x0 + 14 * D + i * slot + slot * .18, bwid = slot * .64, bt = base - v * (base - top);
        const g2 = ctx.createLinearGradient(0, bt, 0, base); g2.addColorStop(0, i % 2 ? C.teal : C.vio); g2.addColorStop(1, 'rgba(94,23,235,.15)');
        rr(bx, bt, bwid, base - bt, 4 * D); ctx.fillStyle = g2; ctx.fill();
      });
      const dcx = A.x0 + bw + g + (w - bw - g) / 2, dcy = by + bh / 2 + 8 * D, dr = Math.min((w - bw - g) / 2 - 16 * D, bh / 2 - 22 * D);
      if (dr > 8 * D) {
        const p = [lerp(s0.donut[0], s1.donut[0], u), lerp(s0.donut[1], s1.donut[1], u)]; p.push(1 - p[0] - p[1]);
        let a = -Math.PI / 2 + t * .15; [C.vio, C.teal, C.gold].forEach((col, i) => {
          ctx.strokeStyle = col; ctx.lineWidth = dr * .38; ctx.beginPath(); ctx.arc(dcx, dcy, dr * .78, a, a + p[i] * 2 * Math.PI - .04); ctx.stroke(); a += p[i] * 2 * Math.PI;
        });
        ctx.fillStyle = C.ink; ctx.font = `700 ${Math.max(10, dr * .32 / D) * D}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(Math.round(p[0] * 100) + '%', dcx, dcy + dr * .11); ctx.textAlign = 'left';
      }
    },
    kmeans(t) {
      const A = area(), cyc = 9, c = Math.floor(t / cyc), lt = t % cyc, r = rng(77 + c), K = 3, cols = [C.vio, C.teal, C.gold];
      const pts = [], base = [[.25, .3], [.72, .38], [.48, .76]], off = Math.floor(r() * 3);
      const centres = base.map((_, k) => { const b = base[(k + off) % 3]; return [b[0] + (r() - .5) * .14, b[1] + (r() - .5) * .14]; });
      for (let k = 0; k < K; k++) for (let i = 0; i < 45; i++) { const a = r() * 6.283, d = Math.sqrt(-2 * Math.log(r() + 1e-9)) * .075; pts.push([clamp(centres[k][0] + Math.cos(a) * d, .03, .97), clamp(centres[k][1] + Math.sin(a) * d, .03, .97)]); }
      // run Lloyd iterations up front, keep history of centroids
      const pick = new Set(); while (pick.size < K) pick.add(Math.floor(r() * pts.length));
      let cen = [...pick].map(i => pts[i].slice()); const hist = [cen.map(p => p.slice())]; let lab = [];
      for (let it = 0; it < 7; it++) {
        lab = pts.map(p => { let b = 0, bd = 9; cen.forEach((q, k) => { const dd = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (dd < bd) { bd = dd; b = k; } }); return b; });
        cen = cen.map((q, k) => { const m = pts.filter((_, i) => lab[i] === k); return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length] : q; });
        hist.push(cen.map(p => p.slice()));
      }
      const step = clamp((lt - .6) / .9, 0, hist.length - 1), si = Math.floor(step), su = ease(step - si);
      const curC = hist[si].map((p, k) => { const q = hist[Math.min(si + 1, hist.length - 1)][k]; return [lerp(p[0], q[0], su), lerp(p[1], q[1], su)]; });
      const X = v => A.x0 + 18 * D + v * (A.x1 - A.x0 - 36 * D), Y = v => A.y1 - 18 * D - v * (A.y1 - A.y0 - 36 * D);
      ctx.strokeStyle = 'rgba(139,92,246,.22)'; ctx.lineWidth = 1 * D; ctx.beginPath(); ctx.moveTo(X(0), Y(1)); ctx.lineTo(X(0), Y(0)); ctx.lineTo(X(1), Y(0)); ctx.stroke();
      ctx.fillStyle = C.mut; ctx.font = `500 ${9.5 * D}px ${MONO}`; ctx.fillText('SPEND →', X(1) - 52 * D, Y(0) + 14 * D);
      ctx.save(); ctx.translate(X(0) - 6 * D, Y(1) + 64 * D); ctx.rotate(-Math.PI / 2); ctx.fillText('FREQUENCY →', 0, 0); ctx.restore();
      const showLab = lt > .6;
      pts.forEach((p, i) => {
        let b = 0, bd = 9; curC.forEach((q, k) => { const dd = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (dd < bd) { bd = dd; b = k; } });
        ctx.fillStyle = showLab ? cols[b] : C.mut; ctx.globalAlpha = .85; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 3 * D, 0, 7); ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (showLab) curC.forEach((q, k) => {
        ctx.shadowColor = cols[k]; ctx.shadowBlur = 16 * D; ctx.strokeStyle = cols[k]; ctx.lineWidth = 2.4 * D; const x = X(q[0]), y = Y(q[1]), s = 7 * D;
        ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.stroke(); ctx.shadowBlur = 0;
      });
      ctx.fillStyle = rgba(C.ink, .8); ctx.font = `600 ${10 * D}px ${MONO}`;
      ctx.fillText(lt < .6 ? 'k = 3 · initialising' : step >= hist.length - 1 ? 'converged · 3 segments' : 'iteration ' + (si + 1), A.x0 + 26 * D, A.y0 + 10 * D);
    }
  };

  /* ---------------- Home: one line from molecule → patient → decision ---------------- */
  const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, u) => { const A_ = hex2rgb(a), B_ = hex2rgb(b); return `rgb(${A_.map((v, i) => Math.round(v + (B_[i] - v) * u)).join(',')})`; };
  const STREAM = ['ACGTTGCAGGATCCAT', 'OBX|8867-4|HR|72|bpm|PID|ADT^A01|', '12.4%·0.669·38%·+150·99.2%·'];
  const bridge = {
    cap: ['Molecule → patient → decision', 'Data dimension · sequence → message → metric'],
    btn: ['🧬 Explore the data dimension →', '← See the human behind the data'],
    path(A, t, flat) { // sampled snake path through three bands; each point tagged with band & colour
      const bh = (A.y1 - A.y0) / 3, R = bh / 2, y0 = A.y0 + bh * .5, y1 = y0 + 2 * R, y2 = y1 + 2 * R;
      const rx = Math.min(R * .55, 30 * D), xa = A.x0 + rx + 4 * D, xb = A.x1 - rx - 4 * D, st = 3 * D, P = [];
      const push = (x, y, band, col) => P.push({ x, y, band, col });
      for (let x = xa; x <= xb; x += st) push(x, y0, 0, C.vio);
      for (let a = 0; a <= Math.PI; a += .08) push(xb + rx * Math.sin(a), y0 + R * (1 - Math.cos(a)), -1, mix(C.vio, C.teal, a / Math.PI));
      const per = Math.max(70 * D, (xb - xa) / 3.2);
      for (let x = xb; x >= xa; x -= st) push(x, y1 - (flat ? 0 : R * .72) * ecg(((xb - x) / per) * T - t * .9), 1, C.teal);
      for (let a = 0; a <= Math.PI; a += .08) push(xa - rx * Math.sin(a), y1 + R * (1 - Math.cos(a)), -2, mix(C.teal, C.gold, a / Math.PI));
      for (let x = xa; x <= xb; x += st) { const u = (x - xa) / (xb - xa); push(x, y2 - u * R * .72 + R * .14 * Math.sin(u * 11 + t * .8) * Math.min(1, u * 4), 2, C.gold); }
      let L = 0; P.forEach((p, i) => { if (i) L += Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y); p.s = L; });
      return { P, L, ys: [y0, y1, y2], R, xa, xb };
    },
    at(G, s) { // point at arc length s
      const P = G.P; let lo = 0, hi_ = P.length - 1;
      while (hi_ - lo > 1) { const m = (lo + hi_) >> 1; P[m].s < s ? lo = m : hi_ = m; }
      return P[lo];
    },
    draw(t, m) {
      const A = area(), G = this.path(A, t, m === 1), { P, L, ys, R, xa, xb } = G;
      // band labels
      const labs = [['01 · MOLECULE', 'Bioinformatics', C.vio], ['02 · PATIENT', 'Health Informatics', C.teal], ['03 · DECISION', 'Data Analysis', C.gold]];
      labs.forEach(([a, b, col], k) => {
        const y = ys[k] - R * .86 + 4 * D; ctx.font = `600 ${10 * D}px ${MONO}`; ctx.fillStyle = col; ctx.fillText(a, xa + 4 * D, y);
        const wA = ctx.measureText(a).width; ctx.fillStyle = C.mut; ctx.font = `500 ${10 * D}px ${MONO}`; ctx.fillText('  ' + b, xa + 4 * D + wA, y);
      });
      // faint guide of the whole path
      ctx.strokeStyle = 'rgba(242,239,255,.08)'; ctx.lineWidth = 1.2 * D; ctx.setLineDash([3 * D, 5 * D]);
      ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); ctx.setLineDash([]);
      const head = (t * .11 % 1) * L;
      if (!m) {
        // band 1: double helix around the path
        const k = 2 * Math.PI / Math.max(60 * D, (xb - xa) / 4.5), amp = R * .4;
        for (let x = xa; x <= xb; x += 9 * D) {
          const a = x * k + t * 1.8, ya = ys[0] + Math.sin(a) * amp, yb = ys[0] - Math.sin(a) * amp, z = Math.cos(a);
          ctx.strokeStyle = 'rgba(139,92,246,.28)'; ctx.lineWidth = 1 * D; ctx.beginPath(); ctx.moveTo(x, ya); ctx.lineTo(x, yb); ctx.stroke();
          for (const [y, col, zz] of [[ya, C.vio, z], [yb, C.teal, -z]]) {
            ctx.globalAlpha = .35 + .65 * (zz + 1) / 2; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, (1.6 + 1.6 * (zz + 1) / 2) * D, 0, 7); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        // band 3: bars under the trend line
        const nb = 9, bw = (xb - xa) / nb;
        for (let i = 0; i < nb; i++) {
          const cx = xa + bw * (i + .5), top = G.P.find(p => p.band === 2 && p.x >= cx) || P[P.length - 1], base = ys[2] + R * .8;
          const near = Math.max(0, 1 - Math.abs(head - top.s) / (60 * D));
          const g = ctx.createLinearGradient(0, top.y, 0, base); g.addColorStop(0, rgba(C.gold, .3 + .5 * near)); g.addColorStop(1, rgba(C.gold, .03));
          rr(cx - bw * .3, top.y + 8 * D, bw * .6, Math.max(0, base - top.y - 8 * D), 4 * D); ctx.fillStyle = g; ctx.fill();
        }
        // bands 2 & 3: the signal itself
        for (const [band, col] of [[1, '#34e3a4'], [2, C.gold]]) {
          ctx.strokeStyle = col; ctx.lineWidth = 2 * D; ctx.shadowColor = col; ctx.shadowBlur = 8 * D; ctx.lineJoin = 'round'; ctx.beginPath(); let first = true;
          P.forEach(p => { if (p.band === band) { first ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); first = false; } }); ctx.stroke(); ctx.shadowBlur = 0;
        }
        // travelling pulse with a fading trail
        const trail = Math.min(L * .16, 220 * D);
        for (let d = trail; d >= 0; d -= 4 * D) {
          const s = head - d; if (s < 0) continue; const p = this.at(G, s), u = 1 - d / trail;
          ctx.globalAlpha = u * .9; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, (1 + 2.6 * u) * D, 0, 7); ctx.fill();
        }
        const p = this.at(G, head); ctx.globalAlpha = 1; ctx.shadowColor = p.col; ctx.shadowBlur = 22 * D; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(p.x, p.y, 4.4 * D, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      } else {
        // data dimension: characters stream along the same path
        const gapc = 13 * D, n = Math.floor(L / gapc), off = (t * 38 * D) % gapc;
        ctx.font = `600 ${11 * D}px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let i = 0; i < n; i++) {
          const s = i * gapc + off, p = this.at(G, s), band = p.band < 0 ? null : p.band;
          const str = band === null ? '·' : STREAM[band], ch = band === null ? '·' : str[(i + Math.floor(t * 2.5)) % str.length];
          const near = Math.max(0, 1 - Math.abs(((head - s) % L + L) % L) / (90 * D));
          ctx.globalAlpha = .45 + .55 * near; ctx.fillStyle = p.col; ctx.shadowColor = p.col; ctx.shadowBlur = near * 12 * D; ctx.fillText(ch, p.x, p.y);
        }
        ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      }
    }
  };

  /* ---------------- controller ---------------- */
  const VIZ = { hi, bio, da, bridge }, ORDER = ['hi', 'bio', 'da'], NAMES = { hi: 'Health Informatics', bio: 'Bioinformatics', da: 'Data Analysis' };
  const kind = wrap.dataset.viz || 'bio', cycle = kind === 'all';
  let cur = cycle ? 'hi' : (VIZ[kind] ? kind : 'bio'), userPicked = false, lastSwitch = performance.now();
  let tabs = null;
  const label = () => {
    const v = VIZ[cur]; if (cap) cap.textContent = v.cap[mode]; if (btn) btn.innerHTML = v.btn[mode];
    wrap.dataset.cur = cur;
    if (tabs) tabs.querySelectorAll('button').forEach(b => { const on = b.dataset.k === cur; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  };
  const show = (k, byUser) => {
    if (k === cur) return; if (byUser) userPicked = true; lastSwitch = performance.now();
    cv.style.opacity = 0;
    setTimeout(() => { cur = k; mode = 0; label(); cv.style.opacity = 1; if (RM) frame(performance.now()); }, RM ? 0 : 260);
  };
  if (cycle) {
    tabs = document.createElement('div'); tabs.className = 'vtabs'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Specialty animation');
    ORDER.forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.k = k; b.textContent = NAMES[k]; b.onclick = () => show(k, true); tabs.appendChild(b); });
    tabs.addEventListener('keydown', e => { const i = ORDER.indexOf(cur), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { show(ORDER[(i + d + 3) % 3], true); setTimeout(() => tabs.querySelector('[aria-selected="true"]').focus(), 280); } });
    wrap.insertBefore(tabs, wrap.firstChild);
  }
  if (btn) btn.onclick = () => { mode = 1 - mode; userPicked = userPicked || cycle; label(); if (RM) frame(performance.now()); };
  cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; });
  let hover = false; wrap.addEventListener('mouseenter', () => hover = true); wrap.addEventListener('mouseleave', () => hover = false);
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; syncLoop(); }), { threshold: .05 }).observe(wrap);
  document.addEventListener('visibilitychange', () => { docVis = !document.hidden; syncLoop(); });
  if (window.ResizeObserver) new ResizeObserver(size).observe(cv); else addEventListener('resize', size);

  const t0 = performance.now();
  function frame(now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    VIZ[cur].draw(RM ? 3.3 : (now - t0) / 1000, mode);
  }
  let rafId = null;
  function loop(now) {
    rafId = null;
    if (!visible || !docVis) return; /* truly stopped: syncLoop restarts */
    rafId = requestAnimationFrame(loop);
    if (cycle && !userPicked && !hover && mode === 0 && now - lastSwitch > 8000) show(ORDER[(ORDER.indexOf(cur) + 1) % 3]);
    frame(now);
  }
  function syncLoop() {
    if (RM) return;
    if (visible && docVis) { if (rafId === null) rafId = requestAnimationFrame(loop); }
    else if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  }
  label(); size();
  if (RM) { frame(performance.now()); if (document.fonts) document.fonts.ready.then(() => frame(performance.now())); }
  else syncLoop();
})();
