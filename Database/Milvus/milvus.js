/* ==========================================================
   Milvus — các mô phỏng của bài
   Mọi hình là SVG vẽ bằng biến màu CSS của theme, nên tự đổi màu theo
   giao diện Sáng / Tối. Hoạt hình chỉ chạy khi khung đang hiện
   trên màn hình (IntersectionObserver). Mọi dữ liệu ngẫu nhiên đều sinh
   từ PRNG có seed nên lần nào mở trang cũng giống nhau.
   ========================================================== */
(() => {
  "use strict";
  const { NS, REDUCE, E, A, Pool, loop, approach, ease, cubD, cubP, fmt, PAL, Flyers, ctl, evlog, svgPt } = Kit;
  const fx = (n, d = 2) => n.toFixed(d).replace(".", ",");
  const pct = n => (n * 100).toFixed(0) + "%";

  /* ======================================================
     THUẬT TOÁN DÙNG CHUNG (được kiểm tra riêng bằng node)
     ====================================================== */
  /* ALGO-START */
  function rng(seed) {             // mulberry32
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
  function d2(a, b) { let s = 0; for (let i = 0; i < a.length; i++) { const t = a[i] - b[i]; s += t * t; } return s; }
  function dot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
  // kNN chính xác (brute force, FLAT)
  function knn(X, q, k) {
    const a = X.map((x, i) => [d2(x, q), i]); a.sort((u, v) => u[0] - v[0]);
    return a.slice(0, k).map(z => z[1]);
  }
  function recall(found, truth) { const s = new Set(truth); let h = 0; for (const f of found) if (s.has(f)) h++; return h / truth.length; }
  // chèn vào mảng đã sắp xếp tăng theo phần tử [0]
  function ins(arr, it) { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m][0] < it[0]) lo = m + 1; else hi = m; } arr.splice(lo, 0, it); }
  // k-means (khởi tạo k-means++, lặp Lloyd); keep = lưu lịch sử để vẽ hoạt hình
  function kmeans(X, k, r, iters = 25, keep = false) {
    const n = X.length, dim = X[0].length;
    k = Math.min(k, n);
    const C = [Array.from(X[Math.floor(r() * n)])];
    const D = X.map(x => d2(x, C[0]));
    while (C.length < k) {
      let sum = 0; for (const v of D) sum += v;
      let t = r() * sum, i = 0;
      for (; i < n - 1; i++) { t -= D[i]; if (t <= 0) break; }
      const c = Array.from(X[i]); C.push(c);
      for (let j = 0; j < n; j++) { const v = d2(X[j], c); if (v < D[j]) D[j] = v; }
    }
    const assign = new Int32Array(n).fill(-1);
    const assignAll = () => {
      let changed = 0;
      for (let i = 0; i < n; i++) {
        let best = 0, bd = Infinity;
        for (let j = 0; j < k; j++) { const v = d2(X[i], C[j]); if (v < bd) { bd = v; best = j; } }
        if (assign[i] !== best) { assign[i] = best; changed++; }
      }
      return changed;
    };
    const hist = keep ? [C.map(c => c.slice())] : null, ahist = keep ? [] : null;
    let it = 0, sse = [];
    for (; it < iters; it++) {
      const changed = assignAll();
      if (keep) ahist.push(Int32Array.from(assign));
      let e = 0; for (let i = 0; i < n; i++) e += d2(X[i], C[assign[i]]); sse.push(e);
      if (!changed) break;
      const S = Array.from({ length: k }, () => new Float64Array(dim)), cnt = new Int32Array(k);
      for (let i = 0; i < n; i++) { const a = assign[i]; cnt[a]++; const x = X[i], s = S[a]; for (let d = 0; d < dim; d++) s[d] += x[d]; }
      for (let j = 0; j < k; j++) if (cnt[j]) for (let d = 0; d < dim; d++) C[j][d] = S[j][d] / cnt[j];
      if (keep) hist.push(C.map(c => c.slice()));
    }
    if (it === iters) { assignAll(); if (keep) ahist.push(Int32Array.from(assign)); }
    return { C, assign, hist, ahist, iters: it, sse };
  }
  // IVF: danh sách đảo ngược theo cụm
  function ivfLists(assign, k) { const L = Array.from({ length: k }, () => []); assign.forEach((a, i) => L[a].push(i)); return L; }
  function ivfSearch(C, L, X, q, k, nprobe) {
    const cd = C.map((c, j) => [d2(c, q), j]).sort((a, b) => a[0] - b[0]);
    const probes = cd.slice(0, nprobe).map(z => z[1]);
    const cand = [];
    for (const j of probes) for (const i of L[j]) cand.push([d2(X[i], q), i]);
    cand.sort((a, b) => a[0] - b[0]);
    return { ids: cand.slice(0, k).map(z => z[1]), probes, scanned: cand.length, ndist: C.length + cand.length };
  }
  // Product quantization
  function pqTrain(X, m, K, r, iters = 15) {
    const dim = X[0].length, ds = dim / m, books = [];
    for (let s = 0; s < m; s++) {
      const sub = X.map(x => Array.prototype.slice.call(x, s * ds, (s + 1) * ds));
      books.push(kmeans(sub, K, r, iters).C);
    }
    return { m, ds, K, books };
  }
  function pqEncode(pq, x) {
    const codes = new Uint16Array(pq.m);
    for (let s = 0; s < pq.m; s++) {
      const B = pq.books[s]; let best = 0, bd = Infinity;
      for (let j = 0; j < B.length; j++) {
        let v = 0; for (let d = 0; d < pq.ds; d++) { const t = x[s * pq.ds + d] - B[j][d]; v += t * t; }
        if (v < bd) { bd = v; best = j; }
      }
      codes[s] = best;
    }
    return codes;
  }
  function pqDecode(pq, codes) {
    const out = new Float64Array(pq.m * pq.ds);
    for (let s = 0; s < pq.m; s++) for (let d = 0; d < pq.ds; d++) out[s * pq.ds + d] = pq.books[s][codes[s]][d];
    return out;
  }
  // bảng khoảng cách cho ADC: T[s][j] = ‖q_s − c_{s,j}‖²
  function pqTable(pq, q) {
    return pq.books.map((B, s) => B.map(c => { let v = 0; for (let d = 0; d < pq.ds; d++) { const t = q[s * pq.ds + d] - c[d]; v += t * t; } return v; }));
  }
  function adc(T, codes) { let v = 0; for (let s = 0; s < codes.length; s++) v += T[s][codes[s]]; return v; }
  // HNSW (Malkov & Yashunin): chọn láng giềng bằng heuristic, M liên kết ở tầng trên, 2M ở tầng 0
  class HNSW {
    constructor(X, M, efC, seed) {
      this.X = X; this.M = M; this.M0 = 2 * M; this.efC = efC; this.mL = 1 / Math.log(Math.max(2, M));
      this.lv = []; this.nb = []; this.ep = -1; this.top = -1; this.nd = 0;
      const r = rng(seed);
      for (let i = 0; i < X.length; i++) this.insert(i, r);
    }
    insert(i, r) {
      const X = this.X, q = X[i];
      const l = Math.floor(-Math.log(1 - r()) * this.mL);
      this.lv[i] = l; this.nb[i] = Array.from({ length: l + 1 }, () => []);
      if (this.ep < 0) { this.ep = i; this.top = l; return; }
      let W = [[d2(X[this.ep], q), this.ep]];
      for (let lc = this.top; lc > l; lc--) W = this.layer(q, W, 1, lc).slice(0, 1);
      for (let lc = Math.min(l, this.top); lc >= 0; lc--) {
        W = this.layer(q, W, this.efC, lc);
        const mx = lc ? this.M : this.M0;
        const sel = this.select(W, this.M);
        this.nb[i][lc] = sel.slice();
        for (const e of sel) {
          const L = this.nb[e][lc]; L.push(i);
          if (L.length > mx) this.nb[e][lc] = this.select(L.map(j => [d2(X[e], X[j]), j]), mx);
        }
      }
      if (l > this.top) { this.top = l; this.ep = i; }
    }
    select(cand, M) {
      const s = cand.slice().sort((a, b) => a[0] - b[0]), R = [];
      for (const [d, e] of s) {
        if (R.length >= M) break;
        let ok = true;
        for (const r of R) if (d2(this.X[e], this.X[r]) < d) { ok = false; break; }
        if (ok) R.push(e);
      }
      return R;
    }
    layer(q, W0, ef, lc, tr) {
      const X = this.X, seen = new Set(W0.map(w => w[1]));
      const C = W0.slice().sort((a, b) => a[0] - b[0]), W = C.slice();
      while (C.length) {
        const [cd, c] = C.shift();
        if (cd > W[W.length - 1][0]) break;
        for (const e of this.nb[c][lc]) {
          if (seen.has(e)) continue; seen.add(e);
          const d = d2(X[e], q); this.nd++;
          const ok = W.length < ef || d < W[W.length - 1][0];
          if (tr) tr.push({ l: lc, c, e, ok });
          if (ok) { ins(C, [d, e]); ins(W, [d, e]); if (W.length > ef) W.pop(); }
        }
      }
      return W;
    }
    search(q, k, ef, tr) {
      this.nd = 1;
      let W = [[d2(this.X[this.ep], q), this.ep]];
      if (tr) tr.push({ l: this.top, c: -1, e: this.ep, ok: true });
      for (let lc = this.top; lc > 0; lc--) { W = this.layer(q, W, 1, lc, tr).slice(0, 1); if (tr) tr.push({ l: lc - 1, c: -1, e: W[0][1], ok: true }); }
      W = this.layer(q, W, Math.max(ef, k), 0, tr);
      return W.slice(0, k).map(w => w[1]);
    }
  }
  // Reciprocal Rank Fusion: score(d) = Σ 1/(k + rank)
  function rrf(lists, k) {
    const s = new Map();
    for (const L of lists) L.forEach((id, i) => s.set(id, (s.get(id) || 0) + 1 / (k + i + 1)));
    return [...s].sort((a, b) => b[1] - a[1]);
  }
  // đa giác Voronoi: cắt hình chữ nhật bằng các nửa mặt phẳng
  function clipHalf(poly, a, b, c) {           // giữ phần a·x + b·y ≤ c
    const out = [], n = poly.length;
    for (let k = 0; k < n; k++) {
      const P = poly[k], Q = poly[(k + 1) % n];
      const fp = a * P[0] + b * P[1] - c, fq = a * Q[0] + b * Q[1] - c;
      if (fp <= 0) out.push(P);
      if ((fp <= 0) !== (fq <= 0)) { const t = fp / (fp - fq); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); }
    }
    return out;
  }
  function voronoi(C, box) {
    return C.map((ci, i) => {
      let poly = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]];
      for (let j = 0; j < C.length && poly.length; j++) {
        if (j === i) continue;
        const cj = C[j];
        poly = clipHalf(poly, 2 * (cj[0] - ci[0]), 2 * (cj[1] - ci[1]), cj[0] * cj[0] + cj[1] * cj[1] - ci[0] * ci[0] - ci[1] * ci[1]);
      }
      return poly;
    });
  }
  /* ALGO-END */

  // tập điểm 2D có cụm, nằm trong hộp [x0,y0,x1,y1]
  function blobs2D(seed, n, nc, box, spread = 0.09, uni = 0.08) {
    const r = rng(seed), W = box[2] - box[0], H = box[3] - box[1];
    const cs = Array.from({ length: nc }, () => [box[0] + W * (0.1 + 0.8 * r()), box[1] + H * (0.1 + 0.8 * r()), 0.5 + r()]);
    const X = [];
    for (let i = 0; i < n; i++) {
      let x, y;
      if (r() < uni) { x = box[0] + W * r(); y = box[1] + H * r(); }
      else { const c = cs[Math.floor(r() * nc)]; x = c[0] + gauss(r) * W * spread * c[2]; y = c[1] + gauss(r) * H * spread * 1.3 * c[2]; }
      X.push([Math.max(box[0] + 4, Math.min(box[2] - 4, x)), Math.max(box[1] + 4, Math.min(box[3] - 4, y))]);
    }
    return X;
  }
  const polyD = P => P.length ? "M" + P.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L") + "Z" : "";

  /* ======================================================
     COVER: một truy vấn trôi trong không gian vector, luôn nối tới 5 láng giềng gần nhất
     ====================================================== */
  function cover() {
    const svg = document.getElementById("cover"); if (!svg) return;
    const X = blobs2D(3, 150, 6, [30, 18, 750, 212], 0.07, 0.12);
    // tô màu theo 5 cụm k-means cho dễ nhìn
    const km = kmeans(X, 5, rng(9), 20);
    const COL = ["var(--c1)", "var(--c5)", "var(--c4)", "var(--c3)", "var(--c2)"];
    const lineG = E("g", {}, svg), ptG = E("g", {}, svg), topG = E("g", {}, svg);
    const ring = E("circle", { class: "dash", style: "stroke:var(--gold);fill:none;stroke-opacity:.7" }, topG);
    const lines = new Pool(lineG);
    const pts = X.map((p, i) => E("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 3, style: `fill:${COL[km.assign[i]]};opacity:.55` }, ptG));
    const rad = X.map(() => 3);
    const qd = E("circle", { r: 7, style: "fill:var(--gold);stroke:var(--paper);stroke-width:2" }, topG);
    const qt = E("text", { class: "b sm", text: "q" }, topG);
    E("text", { x: 34, y: 14, class: "mut xs", text: "5 láng giềng gần nhất của q (khoảng cách L2)" }, topG);
    let t = 0;
    loop(svg, dt => {
      t += dt;
      const q = [390 + 300 * Math.sin(0.21 * t), 115 + 78 * Math.sin(0.34 * t + 1)];
      const top = knn(X, q, 5), set = new Set(top);
      top.forEach((i, k) => A(lines.get("l" + k, "line", { class: "wire", style: "stroke:var(--gold);stroke-width:1.6" }),
        { x1: q[0].toFixed(1), y1: q[1].toFixed(1), x2: X[i][0].toFixed(1), y2: X[i][1].toFixed(1) }));
      lines.sweep();
      X.forEach((p, i) => {
        rad[i] = approach(rad[i], set.has(i) ? 6 : 3, dt, 8);
        A(pts[i], { r: rad[i].toFixed(2), style: `fill:${COL[km.assign[i]]};opacity:${set.has(i) ? 1 : .5}` });
      });
      const R = Math.sqrt(d2(X[top[4]], q));
      A(ring, { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: R.toFixed(1) });
      A(qd, { cx: q[0].toFixed(1), cy: q[1].toFixed(1) });
      A(qt, { x: (q[0] + 10).toFixed(1), y: (q[1] - 9).toFixed(1) });
    });
  }

  /* ======================================================
     W1: không gian embedding đồ chơi: L2, cosine, IP
     ====================================================== */
  function embed() {
    const root = document.getElementById("w-embed"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const O = [250, 172], S = 138;
    const TC = ["var(--c2)", "var(--c3)", "var(--c4)", "var(--gold)"];
    const TN = ["động vật", "trái cây", "xe cộ", "lập trình"];
    const RAW = [["mèo", 35, .55, 0], ["chó", 44, .72, 0], ["hổ", 27, .95, 0], ["sư tử", 20, 1.05, 0], ["mèo con", 38, .3, 0],
      ["táo", 112, .62, 1], ["chuối", 126, .88, 1], ["xoài", 104, 1.0, 1], ["quả", 118, .28, 1],
      ["ô tô", 198, .78, 2], ["xe máy", 212, .98, 2], ["xe buýt", 190, 1.08, 2], ["xe", 204, .3, 2],
      ["Python", 308, .92, 3], ["Kafka", 292, 1.06, 3], ["Milvus", 298, .8, 3], ["mã", 302, .27, 3]];
    const Wd = RAW.map(([name, ang, mag, t]) => {
      const a = ang * Math.PI / 180, v = [mag * Math.cos(a), mag * Math.sin(a)];
      return { name, t, v, u: [Math.cos(a), Math.sin(a)], p: v.slice() };
    });
    const toS = v => [O[0] + v[0] * S, O[1] - v[1] * S];
    // khung tĩnh
    E("line", { x1: 40, y1: O[1], x2: 462, y2: O[1], class: "wire dim" }, svg);
    E("line", { x1: O[0], y1: 12, x2: O[0], y2: 334, class: "wire dim" }, svg);
    E("circle", { cx: O[0], cy: O[1], r: S, class: "dash", style: "stroke:var(--muted);stroke-opacity:.45" }, svg);
    E("text", { x: O[0] + S * .72, y: O[1] + S * .72 + 12, class: "mut xs", text: "‖v‖ = 1" }, svg);
    E("text", { x: O[0] - 6, y: O[1] + 14, class: "mut xs end", text: "0" }, svg);
    const guideG = E("g", {}, svg), rayG = E("g", {}, svg), linkG = E("g", {}, svg), ptG = E("g", {}, svg), panG = E("g", {}, svg);
    const guide = new Pool(guideG), rays = new Pool(rayG), links = new Pool(linkG), pts = new Pool(ptG), pan = new Pool(panG);
    // bảng bên phải
    E("rect", { x: 472, y: 14, width: 280, height: 200, rx: 10, class: "box2" }, svg);
    E("text", { x: 612, y: 32, class: "mid b sm", text: "Top-4 theo từng độ đo" }, svg);
    svg.appendChild(panG); // chữ của bảng phải nằm trên khung nền
    const COLS = [["l2", "L2", 520], ["cos", "COSINE", 612], ["ip", "IP", 704]];
    COLS.forEach(([, n, x]) => E("text", { x, y: 56, class: "mid b sm mono", text: n }, svg));
    TN.forEach((n, i) => { E("circle", { cx: 488 + (i % 2) * 130, cy: 236 + Math.floor(i / 2) * 20, r: 5, style: `fill:${TC[i]}` }, svg); E("text", { x: 498 + (i % 2) * 130, y: 240 + Math.floor(i / 2) * 20, class: "sm", text: n }, svg); });
    E("circle", { cx: 488, cy: 286, r: 6, style: "fill:none;stroke:var(--c1);stroke-width:3" }, svg);
    E("text", { x: 498, y: 290, class: "sm", text: "truy vấn q" }, svg);
    E("line", { x1: 610, y1: 286, x2: 636, y2: 286, style: "stroke:var(--c3);stroke-width:2.5" }, svg);
    E("text", { x: 642, y: 290, class: "sm", text: "top-3 theo độ đo đang chọn" }, svg);
    let metric, norm, qi = 4, qfree = null;
    const vec = w => norm ? w.u : w.v;
    const qv = () => qfree ? (norm ? unit(qfree) : qfree) : vec(Wd[qi]);
    const unit = v => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
    function rank(m) {
      const q = qv(), res = [];
      Wd.forEach((w, i) => {
        if (!qfree && i === qi) return;
        const v = vec(w);
        const s = m === "l2" ? Math.sqrt(d2(q, v)) : m === "ip" ? dot(q, v) : dot(q, v) / (Math.hypot(...q) * Math.hypot(...v) || 1);
        res.push({ i, s });
      });
      res.sort((a, b) => m === "l2" ? a.s - b.s : b.s - a.s);
      return res;
    }
    function upd() {
      const R = rank(metric), qn = qfree ? "điểm bạn chọn" : `"${Wd[qi].name}"`;
      const qt = qfree ? -1 : Wd[qi].t;
      const lbl = { l2: "khoảng cách L2 (nhỏ là gần)", cos: "cosine (lớn là gần)", ip: "tích vô hướng IP (lớn là gần)" }[metric];
      const lst = R.slice(0, 5).map((z, k) => `<b style="color:${TC[Wd[z.i].t]}">${k + 1}. ${Wd[z.i].name}</b> <span class="mono">${fx(z.s, 3)}</span>`).join(" &nbsp; ");
      const off = qt >= 0 ? R.slice(0, 3).filter(z => Wd[z.i].t !== qt).length : 0;
      let note;
      if (norm) note = "Mọi vector đã được chuẩn hoá về độ dài 1. Lúc này cả ba độ đo cho <b>cùng một thứ tự</b>: ‖a − b‖² = 2 − 2·cos, còn IP chính là cosine.";
      else if (metric === "l2") note = off ? `<b class="r">${off} trong top-3 lạc chủ đề</b>: các vector ngắn đều nằm sát gốc toạ độ, nên L2 thấy chúng "gần" nhau dù hướng (ý nghĩa) khác hẳn.` : "L2 đo khoảng cách giữa hai đầu mút: vừa so hướng, vừa so độ dài.";
      else if (metric === "cos") note = "Cosine chỉ nhìn góc giữa hai vector, bỏ qua độ dài: các từ cùng chủ đề nằm trong cùng một \"hình nón\" quanh hướng của q.";
      else note = "IP = ‖q‖·‖v‖·cos θ: cùng góc thì vector dài thắng. Đường nét đứt là tập điểm có cùng IP với kết quả thứ 3; mọi thứ phía ngoài đường đó đều có IP lớn hơn.";
      out.innerHTML = `<div class="small">Truy vấn ${qn} · ${lbl}:</div><div class="small">${lst}</div><div class="small muted" style="margin-top:4px">${note}</div>`;
      // bảng 3 cột
      COLS.forEach(([m, , x]) => {
        const RR = rank(m).slice(0, 4);
        RR.forEach((z, k) => A(pan.get(m + k, "text", { class: "mid sm" }), { x, y: 80 + k * 22, text: Wd[z.i].name, style: `fill:${TC[Wd[z.i].t]};font-weight:${m === metric ? 700 : 400}` }));
      });
      A(pan.get("hl", "rect", { y: 42, width: 86, height: 160, rx: 8, style: "fill:var(--c1);fill-opacity:.09;stroke:var(--c1);stroke-opacity:.5" }), { x: COLS.find(z => z[0] === metric)[2] - 43 });
      pan.sweep();
    }
    metric = c.seg("metric", v => { metric = v; upd(); })();
    norm = c.check("norm", v => { norm = v; upd(); })();
    c.btn("reset", () => { qfree = null; qi = 4; upd(); });
    svg.addEventListener("click", ev => {
      const p = svgPt(svg, ev); if (!p || p[0] > 465) return;
      let best = -1, bd = 16 * 16;
      Wd.forEach((w, i) => { const s = toS(w.p), dd = (s[0] - p[0]) ** 2 + (s[1] - p[1]) ** 2; if (dd < bd) { bd = dd; best = i; } });
      if (best >= 0) { qi = best; qfree = null; }
      else { const v = [(p[0] - O[0]) / S, (O[1] - p[1]) / S]; if (Math.hypot(v[0], v[1]) < 0.06) return; qfree = v; }   // gốc toạ độ: cosine không xác định
      upd();
    });
    upd();
    let qp = null;
    loop(svg, dt => {
      Wd.forEach((w, i) => {
        const tgt = vec(w);
        w.p[0] = approach(w.p[0], tgt[0], dt, 6); w.p[1] = approach(w.p[1], tgt[1], dt, 6);
        const [x, y] = toS(w.p);
        A(pts.get("r" + i, "line", { class: "wire", style: "stroke-opacity:.25" }), { x1: O[0], y1: O[1], x2: x.toFixed(1), y2: y.toFixed(1) });
        A(pts.get("c" + i, "circle", { r: 5.5 }), { cx: x.toFixed(1), cy: y.toFixed(1), style: `fill:${TC[w.t]}` });
        const lx = x + (w.p[0] >= 0 ? 8 : -8);
        A(pts.get("t" + i, "text", { class: "sm" }), { x: lx.toFixed(1), y: (y - 7).toFixed(1), text: w.name, style: `text-anchor:${w.p[0] >= 0 ? "start" : "end"}` });
      });
      const qt = qfree ? qv() : Wd[qi].p;
      qp = qp ? [approach(qp[0], qt[0], dt, 10), approach(qp[1], qt[1], dt, 10)] : qt.slice();
      const [qx, qy] = toS(qp);
      A(pts.get("q", "circle", { r: 9, style: "fill:none;stroke:var(--c1);stroke-width:3" }), { cx: qx.toFixed(1), cy: qy.toFixed(1) });
      A(pts.get("qt", "text", { class: "b sm", style: "fill:var(--c1)" }), { x: (qx + 10).toFixed(1), y: (qy + 16).toFixed(1), text: qfree ? "q" : "" });
      A(pts.get("qr", "line", { class: "wire", style: "stroke:var(--c1);stroke-width:2;stroke-opacity:.6" }), { x1: O[0], y1: O[1], x2: qx.toFixed(1), y2: qy.toFixed(1) });
      pts.sweep();
      // nối tới top-3 + đường hướng dẫn của độ đo
      const R = rank(metric).slice(0, 3);
      R.forEach((z, k) => { const [x, y] = toS(Wd[z.i].p); A(links.get("k" + k, "line", { style: "stroke:var(--c3);stroke-width:2.5" }), { x1: qx.toFixed(1), y1: qy.toFixed(1), x2: x.toFixed(1), y2: y.toFixed(1) }); });
      links.sweep();
      const third = R[2];
      if (metric === "l2") {
        A(guide.get("l2", "circle", { class: "dash", style: "stroke:var(--c3);fill:var(--c3);fill-opacity:.06" }), { cx: qx.toFixed(1), cy: qy.toFixed(1), r: (third.s * S).toFixed(1) });
      } else if (metric === "cos") {
        const qa = Math.atan2(qp[1], qp[0]), v = Wd[third.i].p, da = Math.abs(Math.atan2(Math.sin(Math.atan2(v[1], v[0]) - qa), Math.cos(Math.atan2(v[1], v[0]) - qa)));
        const L = 1.25 * S;
        const pA = [O[0] + L * Math.cos(qa + da), O[1] - L * Math.sin(qa + da)], pB = [O[0] + L * Math.cos(qa - da), O[1] - L * Math.sin(qa - da)];
        A(guide.get("cos", "path", { class: "dash", style: "stroke:var(--c3);fill:var(--c3);fill-opacity:.07" }), { d: `M${O[0]},${O[1]} L${pA[0].toFixed(1)},${pA[1].toFixed(1)} A${L},${L} 0 0 1 ${pB[0].toFixed(1)},${pB[1].toFixed(1)} Z` });
      } else {
        const qn = Math.hypot(qp[0], qp[1]) || 1, u = [qp[0] / qn, qp[1] / qn], s = third.s / qn;   // v·u = s
        const base = [u[0] * s, u[1] * s], perp = [-u[1], u[0]], L = 1.6;
        const a = toS([base[0] + perp[0] * L, base[1] + perp[1] * L]), b = toS([base[0] - perp[0] * L, base[1] - perp[1] * L]);
        A(guide.get("ip", "line", { class: "dash", style: "stroke:var(--c3)" }), { x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1) });
      }
      guide.sweep(); rays.sweep();
    });
  }

  /* ======================================================
     W2: lời nguyền số chiều — khoảng cách co cụm lại
     ====================================================== */
  function curse() {
    const root = document.getElementById("w-curse"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const DIMS = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000];
    const X0 = 50, X1 = 740, Y0 = 18, Y1 = 180, NB = 46, MAXR = 2.3, N = 500;
    const ax = E("g", {}, svg), barsG = E("g", {}, svg), uiG = E("g", {}, svg);
    ["0", "0,5", "1", "1,5", "2"].forEach((t, k) => { const x = X0 + (X1 - X0) * (k * 0.5) / MAXR; E("line", { x1: x, y1: Y1, x2: x, y2: Y1 + 4, class: "wire" }, ax); E("text", { x, y: Y1 + 17, class: "mid xs mut", text: t + "×" }, ax); });
    E("line", { x1: X0, y1: Y1, x2: X1, y2: Y1, class: "wire" }, ax);
    E("text", { x: X1, y: Y1 + 34, class: "end xs mut", text: "khoảng cách tới q, chia cho khoảng cách trung bình" }, ax);
    const bars = new Pool(barsG), ui = new Pool(uiG);
    let di, seed = 1, H = new Array(NB).fill(0), Ht = new Array(NB).fill(0), st = null;
    const sx = v => X0 + (X1 - X0) * Math.min(v, MAXR) / MAXR;
    function draw() {
      const d = DIMS[di], r = rng(seed * 7919 + d);
      const q = Array.from({ length: d }, r), ds = [];
      for (let i = 0; i < N; i++) { let s = 0; for (let j = 0; j < d; j++) { const t = r() - q[j]; s += t * t; } ds.push(Math.sqrt(s)); }
      const mean = ds.reduce((a, b) => a + b, 0) / N, mn = Math.min(...ds), mx = Math.max(...ds);
      const cnt = new Array(NB).fill(0);
      ds.forEach(v => { const b = Math.min(NB - 1, Math.floor(v / mean / MAXR * NB)); cnt[b]++; });
      const top = Math.max(...cnt);
      Ht = cnt.map(v => v / top);
      st = { d, mean, mn, mx, rc: (mx - mn) / mn };
      out.innerHTML = `<div class="stats"><span>số chiều <b>${d}</b></span><span>gần nhất <b class="c3">${fx(mn / mean)}×</b> trung bình</span><span>xa nhất <b class="r">${fx(mx / mean)}×</b> trung bình</span><span>(xa − gần) / gần <b>${st.rc > 99 ? fmt(st.rc) : fx(st.rc)}</b></span></div>
        <div class="small muted">${d <= 3 ? "Ít chiều: điểm gần nhất gần hơn hẳn điểm xa nhất, nên \"láng giềng gần nhất\" có nghĩa rất rõ." : d < 100 ? "Biểu đồ đang co lại quanh 1×: mọi điểm bắt đầu cách q xấp xỉ như nhau." : "Nhiều chiều: gần như mọi điểm đều cách q khoảng bằng nhau. Với dữ liệu ngẫu nhiên đều, ranh giới giữa \"gần\" và \"xa\" gần như biến mất."}</div>`;
    }
    di = c.range("d", v => DIMS[v], v => { di = v; draw(); })();
    c.btn("again", () => { seed++; draw(); });
    draw();
    loop(svg, dt => {
      const bw = (X1 - X0) / NB;
      for (let b = 0; b < NB; b++) {
        H[b] = approach(H[b], Ht[b], dt, 7);
        const h = H[b] * (Y1 - Y0 - 10);
        A(bars.get("b" + b, "rect", { class: "f2", rx: 1.5 }), { x: (X0 + b * bw + 1).toFixed(1), y: (Y1 - h).toFixed(1), width: (bw - 2).toFixed(1), height: Math.max(0, h).toFixed(1) });
      }
      bars.sweep();
      if (st) {
        const xm = sx(st.mn / st.mean), xM = sx(st.mx / st.mean), x1 = sx(1);
        A(ui.get("mn", "line", { y1: Y0, y2: Y1, class: "dash s3" }), { x1: xm.toFixed(1), x2: xm.toFixed(1) });
        A(ui.get("mx", "line", { y1: Y0, y2: Y1, class: "dash sr" }), { x1: xM.toFixed(1), x2: xM.toFixed(1) });
        A(ui.get("m1", "line", { y1: Y0, y2: Y1, class: "wire dim" }), { x1: x1.toFixed(1), x2: x1.toFixed(1) });
        A(ui.get("tmn", "text", { y: Y0 + 4, class: "xs b end", style: "fill:var(--c3)" }), { x: (xm - 4).toFixed(1), text: "gần nhất" });
        A(ui.get("tmx", "text", { y: Y0 + 4, class: "xs b", style: "fill:var(--red)" }), { x: (xM + 4).toFixed(1), text: "xa nhất" });
      }
      ui.sweep();
    });
  }

  /* ======================================================
     W3: IVF_FLAT — k-means thật, nprobe, recall@k
     ====================================================== */
  function ivf() {
    const root = document.getElementById("w-ivf"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const BX = [12, 12, 548, 318], K = 10;
    const X = blobs2D(17, 640, 9, BX, 0.075, 0.1);
    // truy vấn thử: lấy ngẫu nhiên một điểm dữ liệu rồi xê dịch một chút (cùng phân phối với dữ liệu)
    const QS = [], rq = rng(99); for (let i = 0; i < 150; i++) { const p = X[Math.floor(rq() * X.length)]; QS.push([p[0] + gauss(rq) * 12, p[1] + gauss(rq) * 12]); }
    const TRUTH = QS.map(q => knn(X, q, K));
    E("rect", { x: BX[0], y: BX[1], width: BX[2] - BX[0], height: BX[3] - BX[1], rx: 8, class: "box" }, svg);
    const cellG = E("g", {}, svg), ptG = E("g", {}, svg), ringG = E("g", {}, svg), cenG = E("g", {}, svg), listG = E("g", {}, svg), topG = E("g", {}, svg);
    const cells = new Pool(cellG), rings = new Pool(ringG), cens = new Pool(cenG), lists = new Pool(listG), top = new Pool(topG);
    const pts = X.map(p => E("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 2.6 }, ptG));
    E("text", { x: 562, y: 24, class: "b sm", text: "Inverted lists" }, svg);
    E("text", { x: 562, y: 40, class: "mut xs", text: "mỗi cụm = 1 danh sách vector" }, svg);
    let nlist, nprobe, km, L, q = [292, 150], phase = "train", at = 0, res = null, vor = null, vorKey = "";
    const nprobeIn = c.range("nprobe", null, v => { nprobe = v; search(); });
    function build() {
      km = kmeans(X, nlist, rng(11 + nlist), 40, true);
      L = ivfLists(km.assign, nlist);
      phase = "train"; at = 0;
      if (nprobe > nlist) nprobe = nlist;
      nprobeIn.set(nprobe, nlist);
      search();
    }
    function search() {
      const s = ivfSearch(km.C, L, X, q, K, nprobe), truth = knn(X, q, K);
      let ar = 0, ad = 0;
      QS.forEach((qq, i) => { const z = ivfSearch(km.C, L, X, qq, K, nprobe); ar += recall(z.ids, TRUTH[i]); ad += z.ndist; });
      res = { ...s, truth, rec: recall(s.ids, truth), probeSet: new Set(s.probes), scanSet: new Set(s.probes.flatMap(j => L[j])), found: new Set(s.ids) };
      const miss = truth.filter(i => !res.found.has(i)).length;
      out.innerHTML = `<div class="stats"><span>Tính khoảng cách <b class="c2">${fmt(s.ndist)}</b> lần (${nlist} tâm + ${fmt(s.scanned)} vector) thay vì <b>${fmt(X.length)}</b></span>
        <span>recall@${K} <b class="${res.rec === 1 ? "c3" : "r"}">${fx(res.rec, 1)}</b></span></div>
        <div class="small">Trung bình trên ${QS.length} truy vấn ngẫu nhiên: recall@${K} = <b>${fx(ar / QS.length, 3)}</b>, quét <b>${pct(ad / QS.length / X.length)}</b> số phép tính của brute force.
        ${miss ? ` <span class="r">Truy vấn này bỏ sót ${miss} láng giềng thật</span> (vòng đỏ): chúng nằm trong cụm không được dò.` : ""}</div>`;
    }
    nlist = c.range("nlist", null, v => { nlist = v; build(); })();
    nprobe = nprobeIn();
    c.btn("retrain", () => build());
    svg.addEventListener("click", ev => {
      const p = svgPt(svg, ev); if (!p || p[0] < BX[0] || p[0] > BX[2] || p[1] < BX[1] || p[1] > BX[3]) return;
      q = p; search();
    });
    build();
    loop(svg, dt => {
      let C, asg;
      const H = km.hist;
      if (phase === "train") {
        at += dt * 3.2;
        const it = Math.floor(at);
        if (it >= H.length - 1) { phase = "search"; C = km.C; asg = km.assign; }
        else { const f = ease(at - it); C = H[it].map((p, j) => [p[0] + (H[it + 1][j][0] - p[0]) * f, p[1] + (H[it + 1][j][1] - p[1]) * f]); asg = km.ahist[Math.min(it, km.ahist.length - 1)]; }
      } else { C = km.C; asg = km.assign; }
      const key = phase === "search" ? "s" + nlist : "";
      if (!key || key !== vorKey) { vor = voronoi(C, BX); vorKey = key; }
      const tr = phase === "train";
      vor.forEach((P, j) => A(cells.get("v" + j, "path", { style: "stroke:var(--line);stroke-width:1" }), { d: polyD(P), style: `stroke:var(--line);stroke-width:1;fill:var(--c1);fill-opacity:${!tr && res.probeSet.has(j) ? .13 : 0}` }));
      cells.sweep();
      X.forEach((p, i) => {
        let st;
        if (tr) st = `fill:${PAL[asg[i] % PAL.length]};opacity:.75`;
        else st = res.scanSet.has(i) ? "fill:var(--c2);opacity:.95" : "fill:var(--muted);opacity:.35";
        A(pts[i], { style: st });
      });
      if (!tr) {
        res.ids.forEach(i => A(rings.get("f" + i, "circle", { r: 5.5, style: "fill:none;stroke:var(--c3);stroke-width:2" }), { cx: X[i][0].toFixed(1), cy: X[i][1].toFixed(1) }));
        res.truth.forEach(i => { if (!res.found.has(i)) A(rings.get("m" + i, "circle", { r: 6.5, style: "fill:none;stroke:var(--red);stroke-width:2" }), { cx: X[i][0].toFixed(1), cy: X[i][1].toFixed(1) }); });
      }
      rings.sweep();
      C.forEach((p, j) => {
        const pr = !tr && res.probeSet.has(j);
        A(cens.get("c" + j, "path", { style: "stroke:var(--paper);stroke-width:1" }), { d: `M${p[0].toFixed(1)},${(p[1] - 6).toFixed(1)} l6,6 l-6,6 l-6,-6z`, class: pr ? "fg" : "f4" });
        if (!tr && pr) A(cens.get("w" + j, "line", { class: "dash", style: "stroke:var(--c1);stroke-opacity:.7" }), { x1: q[0].toFixed(1), y1: q[1].toFixed(1), x2: p[0].toFixed(1), y2: p[1].toFixed(1) });
      });
      cens.sweep();
      A(top.get("q", "circle", { r: 7, style: "fill:var(--c1);stroke:var(--paper);stroke-width:2" }), { cx: q[0].toFixed(1), cy: q[1].toFixed(1) });
      A(top.get("qt", "text", { class: "b sm", style: "fill:var(--c1)" }), { x: (q[0] + 9).toFixed(1), y: (q[1] - 8).toFixed(1), text: "q" });
      A(top.get("ph", "text", { x: BX[0] + 10, y: BX[3] - 10, class: "sm b" }), { text: tr ? `k-means đang chạy: vòng ${Math.min(Math.floor(at) + 1, H.length)} / ${H.length}` : "" });
      top.sweep();
      // cột inverted lists
      const n = nlist, rowH = Math.min(16, 262 / n), mx = Math.max(...L.map(l => l.length));
      for (let j = 0; j < n; j++) {
        const y = 52 + j * rowH, w = (L[j].length / mx) * 120, pr = !tr && res.probeSet.has(j);
        A(lists.get("b" + j, "rect", { x: 596, rx: 2 }), { y: y.toFixed(1), width: w.toFixed(1), height: Math.max(2, rowH - 3).toFixed(1), style: pr ? "fill:var(--c2)" : "fill:var(--faint)" });
        A(lists.get("t" + j, "text", { x: 590, class: "end xs mono" }), { y: (y + rowH / 2 + 3).toFixed(1), text: rowH >= 8 ? "#" + j : "", style: pr ? "fill:var(--ink);font-weight:700" : "fill:var(--muted)" });
        A(lists.get("n" + j, "text", { class: "xs mono mut" }), { x: (600 + w).toFixed(1), y: (y + rowH / 2 + 3).toFixed(1), text: rowH >= 10 ? L[j].length : "" });
      }
      lists.sweep();
    });
  }

  /* ======================================================
     W4: Product quantization — chia nhỏ, codebook, sai số, bộ nhớ
     ====================================================== */
  function pqW() {
    const root = document.getElementById("w-pq"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const D = 8, M = 4, r = rng(21);
    const cen = Array.from({ length: 12 }, () => Array.from({ length: D }, () => gauss(r) * 1.4));
    const X = Array.from({ length: 1400 }, () => { const cc = cen[Math.floor(r() * cen.length)]; return cc.map(v => v + gauss(r) * 0.5); });
    const mean = new Array(D).fill(0); X.forEach(x => x.forEach((v, d) => mean[d] += v / X.length));
    let tot = 0; X.forEach(x => tot += d2(x, mean));
    const cache = {};
    // khung trái: biểu đồ cột
    const ZY = 140, SC = 30, BX0 = 46, BW = 40;
    E("line", { x1: 30, y1: ZY, x2: 372, y2: ZY, class: "wire" }, svg);
    E("text", { x: 30, y: 18, class: "b sm", text: "vector x (8 chiều) và bản dựng lại x̂" }, svg);
    E("rect", { x: 236, y: 28, width: 10, height: 10, class: "f1" }, svg); E("text", { x: 250, y: 37, class: "xs", text: "x gốc" }, svg);
    E("rect", { x: 296, y: 28, width: 10, height: 10, class: "f2" }, svg); E("text", { x: 310, y: 37, class: "xs", text: "x̂ từ mã" }, svg);
    const subBg = E("g", {}, svg), barG = E("g", {}, svg), codeG = E("g", {}, svg);
    // khung phải: không gian con
    const RX = [410, 30, 745, 290];
    E("rect", { x: RX[0], y: RX[1], width: RX[2] - RX[0], height: RX[3] - RX[1], rx: 8, class: "box" }, svg);
    const subT = E("text", { x: RX[0], y: 18, class: "b sm" }, svg);
    const tpG = E("g", {}, svg), cbG = E("g", {}, svg), curG = E("g", {}, svg);
    const bars = new Pool(barG), codes = new Pool(codeG), bgs = new Pool(subBg), cbs = new Pool(cbG), cur = new Pool(curG);
    const tpts = X.map(() => E("circle", { r: 1.6, style: "fill:var(--muted);opacity:.35" }, tpG));
    let nbits, sub, xi = 0, pq, err, Ni, mm;
    const NS_ = [1e6, 1e7, 1e8, 1e9], NL = ["1 triệu", "10 triệu", "100 triệu", "1 tỷ"];
    const human = b => b >= 1e12 ? fx(b / 1e12, 1) + " TB" : b >= 1e9 ? fx(b / 1e9, 1) + " GB" : b >= 1e6 ? fx(b / 1e6, 1) + " MB" : fx(b / 1e3, 1) + " KB";
    function train() {
      const K = 2 ** nbits;
      if (!cache[K]) {
        const p = pqTrain(X, M, K, rng(5 + K), 14);
        let e = 0; X.forEach(x => e += d2(x, pqDecode(p, pqEncode(p, x))));
        cache[K] = { p, err: e / tot };
      }
      pq = cache[K].p; err = cache[K].err;
    }
    function bounds(s) {
      let a = [Infinity, Infinity], b = [-Infinity, -Infinity];
      X.forEach(x => { for (let d = 0; d < 2; d++) { a[d] = Math.min(a[d], x[2 * s + d]); b[d] = Math.max(b[d], x[2 * s + d]); } });
      return { a, b };
    }
    let B, map;
    function setSub() {
      B = bounds(sub);
      const W = RX[2] - RX[0] - 20, H = RX[3] - RX[1] - 20;
      map = v => [RX[0] + 10 + W * (v[0] - B.a[0]) / (B.b[0] - B.a[0]), RX[3] - 10 - H * (v[1] - B.a[1]) / (B.b[1] - B.a[1])];
      X.forEach((x, i) => { const [px, py] = map([x[2 * sub], x[2 * sub + 1]]); A(tpts[i], { cx: px.toFixed(1), cy: py.toFixed(1) }); });
      A(subT, { text: `không gian con ${sub + 1}: chiều ${2 * sub + 1}–${2 * sub + 2} của ${fmt(X.length)} vector huấn luyện` });
    }
    function draw() {
      const x = X[xi], code = pqEncode(pq, x), xh = pqDecode(pq, code), K = 2 ** nbits;
      for (let d = 0; d < D; d++) {
        const bx = BX0 + d * BW, h1 = Math.max(-4, Math.min(4, x[d])) * SC, h2 = Math.max(-4, Math.min(4, xh[d])) * SC;
        A(bars.get("a" + d, "rect", { width: 14, class: "f1" }), { x: bx, y: (h1 > 0 ? ZY - h1 : ZY).toFixed(1), height: Math.abs(h1).toFixed(1) });
        A(bars.get("b" + d, "rect", { width: 14, class: "f2" }), { x: bx + 15, y: (h2 > 0 ? ZY - h2 : ZY).toFixed(1), height: Math.abs(h2).toFixed(1) });
      }
      bars.sweep();
      for (let s = 0; s < M; s++) {
        const x0 = BX0 - 6 + 2 * s * BW, w = 2 * BW - 6;
        A(bgs.get("g" + s, "rect", { y: 30 + 14, height: 216, rx: 6 }), { x: x0, width: w, style: s === sub ? "fill:var(--gold);fill-opacity:.12;stroke:var(--gold);stroke-opacity:.6" : "fill:none" });
        A(codes.get("l" + s, "path", { class: "wire" }), { d: `M${x0 + 4},258 v6 h${w - 8} v-6` });
        A(codes.get("c" + s, "text", { y: 282, class: "mid sm mono b" }), { x: x0 + w / 2, text: `mã ${code[s]}` });
      }
      bgs.sweep(); codes.sweep();
      // codebook của không gian con
      pq.books[sub].forEach((cv, j) => { const [px, py] = map(cv); A(cbs.get("k" + j, "circle", { r: K > 64 ? 2.6 : 4, class: "f4" }), { cx: px.toFixed(1), cy: py.toFixed(1) }); });
      cbs.sweep();
      const pv = map([x[2 * sub], x[2 * sub + 1]]), ph = map(pq.books[sub][code[sub]]);
      A(cur.get("ln", "line", { style: "stroke:var(--c2);stroke-width:2.5" }), { x1: pv[0].toFixed(1), y1: pv[1].toFixed(1), x2: ph[0].toFixed(1), y2: ph[1].toFixed(1) });
      A(cur.get("h", "circle", { r: 6, style: "fill:none;stroke:var(--c2);stroke-width:2.5" }), { cx: ph[0].toFixed(1), cy: ph[1].toFixed(1) });
      A(cur.get("p", "circle", { r: 5.5, class: "f1" }), { cx: pv[0].toFixed(1), cy: pv[1].toFixed(1) });
      cur.sweep();
      // số liệu
      const toyB = nbits * M / 8, N = NS_[Ni], d = 768, raw = N * d * 4, pqb = N * mm * nbits / 8, cbB = mm * K * (d / mm) * 4;
      out.innerHTML = `<div class="stats"><span>codebook mỗi không gian con <b>${K}</b> tâm</span><span>mã của x <b class="mono">[${[...code].join(", ")}]</b></span>
        <span>1 vector: <b>32 byte</b> → <b class="c2">${fx(toyB, toyB % 1 ? 1 : 0)} byte</b> (nén ${fx(32 / toyB, 0)}×)</span><span>sai số dựng lại <b class="${err > .2 ? "r" : "c3"}">${pct(err)}</b> phương sai</span></div>
        <div class="small">Quy mô thật: ${NL[Ni]} vector 768 chiều. float32: <b>${human(raw)}</b>. PQ với m = ${mm}, nbits = ${nbits}: <b class="c2">${human(pqb)}</b> mã + ${human(cbB)} codebook, tức nén khoảng <b>${fmt(raw / (pqb + cbB))}×</b>.</div>`;
    }
    nbits = c.range("nbits", v => `${v} (K=${2 ** v})`, v => { nbits = v; train(); draw(); })();
    sub = +c.seg("sub", v => { sub = +v; setSub(); draw(); })();
    Ni = c.range("n", v => NL[v], v => { Ni = v; draw(); })();
    mm = +c.seg("m", v => { mm = +v; draw(); })();
    c.btn("next", () => { xi = (xi + 137) % X.length; draw(); });
    train(); setSub(); draw();
  }

  /* ======================================================
     W5: HNSW — dựng đồ thị thật, xem tìm kiếm tham lam đi xuống từng tầng
     ====================================================== */
  function hnswW() {
    const root = document.getElementById("w-hnsw"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const BX = [12, 12, 548, 318], K = 5, EFC = 32;
    const X = blobs2D(31, 170, 7, BX, 0.08, 0.15);
    const rq = rng(77), QS = Array.from({ length: 200 }, () => [BX[0] + 10 + rq() * (BX[2] - BX[0] - 20), BX[1] + 10 + rq() * (BX[3] - BX[1] - 20)]);
    const TRUTH = QS.map(q => knn(X, q, K));
    E("rect", { x: BX[0], y: BX[1], width: BX[2] - BX[0], height: BX[3] - BX[1], rx: 8, class: "box" }, svg);
    const edgeG = E("g", {}, svg), pathG = E("g", {}, svg), ptG = E("g", {}, svg), ringG = E("g", {}, svg), topG = E("g", {}, svg), stackG = E("g", {}, svg);
    const edges = new Pool(edgeG), paths = new Pool(pathG), rings = new Pool(ringG), top = new Pool(topG), stack = new Pool(stackG);
    const pts = X.map(p => E("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1) }, ptG));
    let M, ef, G, q = [430, 230], tr = [], at = 0, playing = false, res = null, truth = null, nd = 0, curL = 0;
    function build() {
      G = new HNSW(X, M, EFC, 5);
      X.forEach((p, i) => A(pts[i], { r: (2.6 + 1.7 * G.lv[i]).toFixed(1) }));
      run();
    }
    function run() {
      tr = []; res = G.search(q, K, ef, tr); nd = G.nd; truth = knn(X, q, K);
      at = 0; playing = true;
      let ar = 0, an = 0;
      QS.forEach((qq, i) => { ar += recall(G.search(qq, K, ef), TRUTH[i]); an += G.nd; });
      const e0 = X.reduce((s, _, i) => s + G.nb[i][0].length, 0) / X.length;
      const rec = recall(res, truth);
      out.innerHTML = `<div class="stats"><span>Tính khoảng cách <b class="c2">${nd}</b> lần / ${X.length} điểm</span><span>recall@${K} <b class="${rec === 1 ? "c3" : "r"}">${fx(rec, 1)}</b></span>
        <span>TB ${QS.length} truy vấn: recall <b>${fx(ar / QS.length, 3)}</b>, <b>${fx(an / QS.length, 0)}</b> phép tính</span></div>
        <div class="small muted">Đồ thị: ${G.top + 1} tầng, điểm vào ở tầng ${G.top}, trung bình ${fx(e0, 1)} cạnh mỗi nút ở tầng 0 (tối đa 2M = ${2 * M}). efConstruction = ${EFC}.</div>`;
    }
    M = c.range("m", null, v => { M = v; build(); })();
    ef = c.range("ef", null, v => { ef = v; run(); })();
    c.btn("go", () => run());
    svg.addEventListener("click", ev => {
      const p = svgPt(svg, ev); if (!p || p[0] < BX[0] || p[0] > BX[2] || p[1] < BX[1] || p[1] > BX[3]) return;
      q = p; run();
    });
    build();
    loop(svg, dt => {
      const rate = Math.max(10, tr.length / 6);
      if (playing) { at += dt * rate; if (at >= tr.length + 0.5) { at = tr.length; playing = false; } }
      const n = Math.min(tr.length, Math.floor(at));
      const done = !playing;
      curL = n > 0 ? tr[n - 1].l : G.top;
      if (done) curL = -1;
      // cạnh: tầng đang tìm được tô đậm
      let k = 0;
      for (let i = 0; i < X.length; i++) for (let l = 0; l < G.nb[i].length; l++) for (const j of G.nb[i][l]) {
        if (j < i && G.nb[j][l] && G.nb[j][l].includes(i)) continue;   // vẽ cạnh hai chiều một lần
        const hot = curL === l, show = curL === -1 ? true : l >= curL || l === 0;
        if (!show) continue;
        const st = hot ? `stroke:var(--c4);stroke-width:${l ? 2 : 1.3};stroke-opacity:.75` : l ? "stroke:var(--c4);stroke-width:1.6;stroke-opacity:.3" : "stroke:var(--line);stroke-width:.8;stroke-opacity:.6";
        A(edges.get(`${i}-${j}-${l}`, "line", {}), { x1: X[i][0].toFixed(1), y1: X[i][1].toFixed(1), x2: X[j][0].toFixed(1), y2: X[j][1].toFixed(1), style: st });
        k++;
      }
      edges.sweep();
      // đường đi đã thăm
      const vis = new Set(); let curN = -1;
      for (let s = 0; s < n; s++) {
        const e = tr[s]; vis.add(e.e);
        if (e.c >= 0) {
          A(paths.get("p" + s, "line", {}), { x1: X[e.c][0].toFixed(1), y1: X[e.c][1].toFixed(1), x2: X[e.e][0].toFixed(1), y2: X[e.e][1].toFixed(1),
            style: e.ok ? `stroke:var(--gold);stroke-width:${e.l ? 3 : 2};stroke-opacity:${e.l ? .95 : .75}` : "stroke:var(--red);stroke-width:1;stroke-opacity:.45;stroke-dasharray:3 3" });
          curN = e.c;
        } else curN = e.e;
      }
      paths.sweep();
      X.forEach((p, i) => {
        const up = G.lv[i] > 0;
        A(pts[i], { style: vis.has(i) ? "fill:var(--c2)" : up ? "fill:var(--c4);opacity:.85" : "fill:var(--muted);opacity:.55" });
      });
      if (done) {
        const f = new Set(res);
        res.forEach(i => A(rings.get("f" + i, "circle", { r: 8, style: "fill:none;stroke:var(--c3);stroke-width:2.5" }), { cx: X[i][0].toFixed(1), cy: X[i][1].toFixed(1) }));
        truth.forEach(i => { if (!f.has(i)) A(rings.get("m" + i, "circle", { r: 9, style: "fill:none;stroke:var(--red);stroke-width:2.5" }), { cx: X[i][0].toFixed(1), cy: X[i][1].toFixed(1) }); });
      } else if (curN >= 0) A(rings.get("cur", "circle", { r: 10, style: "fill:none;stroke:var(--gold);stroke-width:3" }), { cx: X[curN][0].toFixed(1), cy: X[curN][1].toFixed(1) });
      rings.sweep();
      A(top.get("q", "circle", { r: 7, style: "fill:var(--c1);stroke:var(--paper);stroke-width:2" }), { cx: q[0].toFixed(1), cy: q[1].toFixed(1) });
      A(top.get("qt", "text", { class: "b sm", style: "fill:var(--c1)" }), { x: (q[0] + 9).toFixed(1), y: (q[1] - 8).toFixed(1), text: "q" });
      A(top.get("st", "text", { x: BX[0] + 10, y: BX[3] - 10, class: "sm b" }), { text: done ? `xong · ${nd} phép tính khoảng cách` : `đang tìm ở tầng ${curL} · đã tính ${Math.min(n, tr.length)} khoảng cách` });
      top.sweep();
      // chồng tầng bên phải
      const cnt = []; for (let l = 0; l <= G.top; l++) cnt.push(G.lv.filter(v => v >= l).length);
      const hh = Math.min(52, 250 / (G.top + 1));
      for (let l = G.top; l >= 0; l--) {
        const y = 40 + (G.top - l) * hh, w = 40 + 140 * cnt[l] / X.length, on = curL === l;
        A(stack.get("r" + l, "rect", { rx: 6 }), { x: (655 - w / 2).toFixed(1), y: y.toFixed(1), width: w.toFixed(1), height: (hh - 8).toFixed(1), style: on ? "fill:var(--gold);fill-opacity:.25;stroke:var(--gold);stroke-width:2" : `fill:var(--c4);fill-opacity:${l ? .25 : .1};stroke:var(--line)` });
        A(stack.get("t" + l, "text", { x: 655, class: "mid sm" }), { y: (y + (hh - 8) / 2).toFixed(1), text: `tầng ${l} · ${cnt[l]} nút`, style: on ? "font-weight:700" : "" });
      }
      A(stack.get("h", "text", { x: 655, y: 24, class: "mid b sm" }), { text: "Các tầng của đồ thị" });
      A(stack.get("h2", "text", { x: 655, y: 40 + (G.top + 1) * hh + 8, class: "mid xs mut" }), { text: "tầng trên thưa: nhảy xa; tầng 0 đủ mọi điểm" });
      stack.sweep();
      void k;
    });
  }

  /* ======================================================
     W6: recall và chi phí — FLAT, IVF_FLAT, IVF_PQ, HNSW trên cùng dữ liệu
     ====================================================== */
  function tradeoff() {
    const root = document.getElementById("w-tradeoff"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const X0 = 70, X1 = 560, Y0 = 18, Y1 = 250, LX = [1.4, 3.8];
    const sx = v => X0 + (X1 - X0) * (Math.log10(Math.max(v, 10 ** LX[0])) - LX[0]) / (LX[1] - LX[0]);
    const sy = v => Y1 - (Y1 - Y0) * v;
    const ax = E("g", {}, svg), plotG = E("g", {}, svg), uiG = E("g", {}, svg);
    [30, 100, 300, 1000, 3000].forEach(v => { const x = sx(v); E("line", { x1: x, y1: Y0, x2: x, y2: Y1, class: "wire", style: "stroke-opacity:.25" }, ax); E("text", { x, y: Y1 + 16, class: "mid xs mut", text: fmt(v) }, ax); });
    [0, .25, .5, .75, 1].forEach(v => { const y = sy(v); E("line", { x1: X0, y1: y, x2: X1, y2: y, class: "wire", style: "stroke-opacity:.25" }, ax); E("text", { x: X0 - 8, y: y + 4, class: "end xs mut", text: fx(v, 2) }, ax); });
    E("text", { x: X1, y: Y1 + 34, class: "end xs mut", text: "số phép tính khoảng cách mỗi truy vấn (thang log)" }, ax);
    E("text", { x: X0 - 8, y: Y0 - 6, class: "end xs mut", text: "recall@10" }, ax);
    const wait = E("text", { x: (X0 + X1) / 2, y: (Y0 + Y1) / 2, class: "mid mut", text: "Đang dựng chỉ mục trên 4.000 vector 16 chiều…" }, svg);
    const ui = new Pool(uiG);
    const CUR = { ivf: ["IVF_FLAT", "var(--c1)", "nprobe"], pq: ["IVF_PQ", "var(--c2)", "nprobe"], hnsw: ["HNSW", "var(--c4)", "ef"] };
    let data = null, which, pos;
    const posIn = c.range("pos", null, v => { pos = v; draw(); });
    function compute() {
      const N = 4000, d = 16, K = 10, r = rng(2024);
      const cen = Array.from({ length: 60 }, () => Array.from({ length: d }, () => gauss(r)));
      const gen = () => { const cc = cen[Math.floor(r() * cen.length)]; return cc.map(v => v + gauss(r)); };
      const X = Array.from({ length: N }, gen), Q = Array.from({ length: 60 }, gen);
      const T = Q.map(q => knn(X, q, K));
      // IVF
      const nlist = 64, km = kmeans(X, nlist, rng(3), 20), L = ivfLists(km.assign, nlist);
      const NP = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 64];
      const ivfC = NP.map(np => { let rc = 0, nd = 0; Q.forEach((q, i) => { const s = ivfSearch(km.C, L, X, q, K, np); rc += recall(s.ids, T[i]); nd += s.ndist; }); return { p: np, rec: rc / Q.length, nd: nd / Q.length }; });
      // IVF_PQ: mã hoá phần dư x − tâm, m = 8, nbits = 8, ADC
      const R = X.map((x, i) => x.map((v, j) => v - km.C[km.assign[i]][j]));
      const sub = []; for (let i = 0; i < R.length; i += 2) sub.push(R[i]);
      const pq = pqTrain(sub, 8, 256, rng(8), 10), codes = R.map(x => pqEncode(pq, x));
      const pqC = NP.map(np => {
        let rc = 0, nd = 0;
        Q.forEach((q, qi) => {
          const cd = km.C.map((cc, j) => [d2(cc, q), j]).sort((a, b) => a[0] - b[0]).slice(0, np), cand = [];
          for (const [, j] of cd) { const T2 = pqTable(pq, q.map((v, t) => v - km.C[j][t])); for (const i of L[j]) cand.push([adc(T2, codes[i]), i]); }
          cand.sort((a, b) => a[0] - b[0]);
          rc += recall(cand.slice(0, K).map(z => z[1]), T[qi]); nd += nlist + cand.length;
        });
        return { p: np, rec: rc / Q.length, nd: nd / Q.length };
      });
      // HNSW
      const G = new HNSW(X, 8, 40, 1);
      const EF = [10, 12, 16, 20, 24, 32, 48, 64, 96, 128, 200];
      const hC = EF.map(ef => { let rc = 0, nd = 0; Q.forEach((q, i) => { rc += recall(G.search(q, K, ef), T[i]); nd += G.nd; }); return { p: ef, rec: rc / Q.length, nd: nd / Q.length }; });
      data = { ivf: ivfC, pq: pqC, hnsw: hC, N };
    }
    function draw() {
      if (!data) return;
      A(wait, { text: "" });
      ["ivf", "pq", "hnsw"].forEach(kk => {
        const C = data[kk], col = CUR[kk][1], on = kk === which;
        A(ui.get("l" + kk, "path", { class: "wire" }), { d: C.map((z, i) => `${i ? "L" : "M"}${sx(z.nd).toFixed(1)},${sy(z.rec).toFixed(1)}`).join(" "), style: `stroke:${col};stroke-width:${on ? 3 : 1.8};stroke-opacity:${on ? 1 : .55}` });
        C.forEach((z, i) => A(ui.get(`d${kk}${i}`, "circle", {}), { cx: sx(z.nd).toFixed(1), cy: sy(z.rec).toFixed(1), r: on ? 3.5 : 2.5, style: `fill:${col}` }));
      });
      A(ui.get("flat", "circle", {}), { cx: sx(data.N).toFixed(1), cy: sy(1).toFixed(1), r: 6, style: "fill:var(--c3)" });
      A(ui.get("flatT", "text", { class: "xs b end" }), { x: (sx(data.N) - 9).toFixed(1), y: (sy(1) + 14).toFixed(1), text: "FLAT (brute force)" });
      const z = data[which][pos];
      A(ui.get("sel", "circle", {}), { cx: sx(z.nd).toFixed(1), cy: sy(z.rec).toFixed(1), r: 9, style: "fill:none;stroke:var(--gold);stroke-width:3" });
      // chú giải
      Object.keys(CUR).forEach((kk, i) => {
        A(ui.get("lg" + kk, "rect", { x: 590, width: 22, height: 6, rx: 3 }), { y: 40 + i * 26, style: `fill:${CUR[kk][1]}` });
        A(ui.get("lt" + kk, "text", { x: 620, class: "sm" }), { y: 46 + i * 26, text: CUR[kk][0], style: kk === which ? "font-weight:700" : "" });
      });
      A(ui.get("lgf", "circle", { cx: 601, r: 5 }), { cy: 121, style: "fill:var(--c3)" });
      A(ui.get("ltf", "text", { x: 620, class: "sm" }), { y: 125, text: "FLAT" });
      A(ui.get("box", "text", { x: 590, class: "xs mut" }), { y: 160, text: "Mỗi chấm: một giá trị" });
      A(ui.get("box2", "text", { x: 590, class: "xs mut" }), { y: 174, text: "nprobe (IVF) hoặc ef (HNSW)," });
      A(ui.get("box3", "text", { x: 590, class: "xs mut" }), { y: 188, text: "trung bình trên 60 truy vấn." });
      ui.sweep();
      const name = CUR[which][0];
      out.innerHTML = `<div class="stats"><span>${name}, ${CUR[which][2]} = <b>${z.p}</b></span><span>recall@10 <b class="${z.rec > .95 ? "c3" : z.rec < .8 ? "r" : ""}">${fx(z.rec, 3)}</b></span><span>chi phí <b>${fmt(z.nd)}</b> phép tính = <b>${pct(z.nd / data.N)}</b> của FLAT</span></div>
        <div class="small muted">${which === "pq" ? "IVF_PQ chỉ so khoảng cách gần đúng (từ mã PQ), nên dù dò hết mọi cụm, recall vẫn chạm trần dưới 1. Mỗi phép tính ở đây là m = 8 lần tra bảng, rẻ hơn nhiều so với tính trên vector gốc. Milvus bù lại bằng cách lấy nhiều ứng viên hơn rồi xếp hạng lại bằng vector gốc (refine)." : which === "hnsw" ? "HNSW đạt recall cao với rất ít phép tính, nhưng phải giữ cả đồ thị lẫn vector gốc trong RAM." : "IVF_FLAT tính khoảng cách chính xác trong các cụm được dò: tăng nprobe thì recall tiến về 1, chi phí tăng gần tuyến tính."}</div>`;
    }
    which = c.seg("idx", v => { which = v; const n = data ? data[v].length - 1 : 10; pos = Math.min(pos, n); posIn.set(pos, n); draw(); })();
    pos = posIn();
    let started = false;
    new IntersectionObserver(es => {
      if (started || !es[es.length - 1].isIntersecting) return;
      started = true;
      setTimeout(() => { try { compute(); posIn.set(pos, data[which].length - 1); draw(); } catch (e) { console.error(e); A(wait, { text: "Không dựng được chỉ mục." }); } }, 30);
    }, { rootMargin: "400px" }).observe(svg);
  }

  /* ======================================================
     W7: hybrid search — dense + BM25, hợp nhất bằng RRF hoặc trọng số
     ====================================================== */
  function rrfW() {
    const root = document.getElementById("w-rrf"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const DOCS = {
      d1: "Client không kết nối được broker: kiểm tra advertised.listeners",
      d2: "Vì sao producer báo timeout khi gửi tới cluster",
      d3: "Lỗi 'Connection refused' khi chạy Kafka trong Docker",
      d4: "Mạng giữa các container: bridge, host và DNS",
      d5: "Tăng request.timeout.ms có giải quyết được không?",
      d6: "Hướng dẫn kết nối Kafka bằng Python",
      d7: "Bảng mã lỗi Kafka: LEADER_NOT_AVAILABLE và các lỗi khác",
      d8: "Sửa lỗi kết nối MySQL từ ứng dụng Java",
    };
    const DENSE = [["d1", .84], ["d2", .81], ["d3", .79], ["d4", .74], ["d5", .71], ["d6", .69]];
    const SPARSE = [["d1", 12.1], ["d6", 10.3], ["d3", 9.4], ["d7", 8.8], ["d8", 7.6], ["d5", 4.2]];
    const CX = [20, 270, 520], CW = 222, RH = 34, Y0 = 50;
    E("text", { x: CX[0], y: 22, class: "b sm", text: "Dense (embedding, COSINE)" }, svg);
    E("text", { x: CX[1], y: 22, class: "b sm", text: "Sparse (BM25, từ khoá)" }, svg);
    E("text", { x: CX[2], y: 22, class: "b sm", text: "Sau khi hợp nhất" }, svg);
    const fT = E("text", { x: CX[2], y: 38, class: "mut xs mono" }, svg);
    E("text", { x: CX[0], y: 38, class: "mut xs", text: "điểm = cosine" }, svg);
    E("text", { x: CX[1], y: 38, class: "mut xs", text: "điểm = BM25" }, svg);
    const wireG = E("g", {}, svg), boxG = E("g", {}, svg);
    const wires = new Pool(wireG), boxes = new Pool(boxG);
    const short = s => s.length > 30 ? s.slice(0, 29) + "…" : s;
    const pos = {};   // y hiện tại của từng thẻ ở cột kết quả
    let mode, k, w, useD, useS, fused = [];
    function compute() {
      const lists = [];
      if (useD) lists.push(DENSE.map(z => z[0]));
      if (useS) lists.push(SPARSE.map(z => z[0]));
      if (mode === "rrf") fused = rrf(lists, k);
      else {
        const s = new Map();
        if (useD) DENSE.forEach(([id, v]) => s.set(id, (s.get(id) || 0) + w * (v + 1) / 2));
        if (useS) SPARSE.forEach(([id, v]) => s.set(id, (s.get(id) || 0) + (1 - w) * (0.5 + Math.atan(v) / Math.PI)));
        fused = [...s].sort((a, b) => b[1] - a[1]);
      }
      fused = fused.slice(0, 7);
      A(fT, { text: mode === "rrf" ? `điểm = Σ 1/(${k} + hạng)` : `điểm = ${fx(w, 2)}·dense + ${fx(1 - w, 2)}·bm25 (đã chuẩn hoá)` });
      const rk = id => { const a = DENSE.findIndex(z => z[0] === id), b = SPARSE.findIndex(z => z[0] === id); return [a, b]; };
      const rows = fused.slice(0, 4).map(([id, s], i) => {
        const [a, b] = rk(id);
        const parts = mode === "rrf" ? [useD && a >= 0 ? `1/(${k}+${a + 1})` : null, useS && b >= 0 ? `1/(${k}+${b + 1})` : null].filter(Boolean).join(" + ") : "";
        return `<div class="small"><b>${i + 1}.</b> ${DOCS[id]} <span class="mono muted">${parts ? parts + " = " : ""}${s.toFixed(4).replace(".", ",")}</span></div>`;
      }).join("");
      const tip = mode === "rrf" ? (k <= 5 ? "k nhỏ: hạng 1 được thưởng rất đậm, kết quả gần như do hạng đầu của từng danh sách quyết định." : k >= 120 ? "k lớn: chênh lệch giữa các hạng bị san phẳng, tài liệu có mặt trong cả hai danh sách được lợi nhất." : "k = 60 là giá trị mặc định trong bài báo gốc và trong RRFRanker của Milvus.")
        : "Ở đây điểm cosine được đưa về [0, 1] bằng (s + 1)/2, BM25 bằng 0,5 + arctan(s)/π. Chú ý BM25 sau chuẩn hoá đều xấp xỉ 0,95–0,97: arctan nén mạnh các điểm lớn, nên trọng số và cách chuẩn hoá quan trọng hơn bạn tưởng.";
      out.innerHTML = rows + `<div class="small muted" style="margin-top:4px">${tip}</div>`;
    }
    mode = c.seg("mode", v => { mode = v; compute(); })();
    k = c.range("k", null, v => { k = v; compute(); })();
    w = c.range("w", v => fx(v / 100, 2), v => { w = v / 100; compute(); })() / 100;
    useD = c.check("dense", v => { useD = v; compute(); })();
    useS = c.check("sparse", v => { useS = v; compute(); })();
    compute();
    loop(svg, dt => {
      const card = (key, x, y, id, score, on, hl) => {
        A(boxes.get(key + "r", "rect", { width: CW, height: RH - 6, rx: 7 }), { x, y: y.toFixed(1), class: "box", style: on ? (hl ? "stroke:var(--c3);stroke-width:2" : "") : "opacity:.35" });
        A(boxes.get(key + "t", "text", { class: "xs" }), { x: x + 8, y: (y + 12).toFixed(1), text: `${id.toUpperCase()} · ${short(DOCS[id])}`, style: on ? "" : "opacity:.4" });
        A(boxes.get(key + "s", "text", { class: "xs mono mut" }), { x: x + 8, y: (y + 24).toFixed(1), text: score, style: on ? "" : "opacity:.4" });
      };
      const fset = new Map(fused.map(([id], i) => [id, i]));
      DENSE.forEach(([id, v], i) => card("D" + id, CX[0], Y0 + i * RH, id, `#${i + 1} · ${fx(v, 2)}`, useD, fset.has(id) && fset.get(id) < 3));
      SPARSE.forEach(([id, v], i) => card("S" + id, CX[1], Y0 + i * RH, id, `#${i + 1} · ${fx(v, 1)}`, useS, fset.has(id) && fset.get(id) < 3));
      fused.forEach(([id, s], i) => {
        const ty = Y0 + i * RH; pos[id] = pos[id] == null ? ty : approach(pos[id], ty, dt, 8);
        card("F" + id, CX[2], pos[id], id, `#${i + 1} · ${s.toFixed(4).replace(".", ",")}`, true, i < 3);
        const a = DENSE.findIndex(z => z[0] === id), b = SPARSE.findIndex(z => z[0] === id);
        if (useD && a >= 0) A(wires.get("wd" + id, "path", { class: "wire" }), { d: cubD([CX[0] + CW, Y0 + a * RH + 14, CX[2], pos[id] + 10]), style: `stroke:var(--c1);stroke-opacity:${i < 3 ? .7 : .25}` });
        if (useS && b >= 0) A(wires.get("ws" + id, "path", { class: "wire" }), { d: cubD([CX[1] + CW, Y0 + b * RH + 14, CX[2], pos[id] + 18]), style: `stroke:var(--c2);stroke-opacity:${i < 3 ? .7 : .25}` });
      });
      Object.keys(pos).forEach(id => { if (!fset.has(id)) delete pos[id]; });
      wires.sweep(); boxes.sweep();
    });
  }

  /* ======================================================
     W8: kiến trúc Milvus 2.6 — bấm vào từng thành phần
     ====================================================== */
  function arch() {
    const root = document.getElementById("w-arch"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const B = {
      sdk: { x: 14, y: 150, w: 110, h: 56, t: "Client / SDK", s: ["pymilvus, Go,", "Java, REST…"], cls: "f1", info: "Ứng dụng gọi Milvus qua gRPC hoặc RESTful bằng SDK (pymilvus, Java, Go, Node.js…). Client không cần biết dữ liệu nằm ở nút nào." },
      proxy: { x: 168, y: 140, w: 120, h: 76, t: "Proxy", s: ["access layer"], cls: "f1", info: "Lớp truy cập (access layer): kiểm tra request, lấy timestamp, chia insert theo shard (vchannel) rồi ghi vào WAL; với search thì gửi tới các nút đang giữ segment liên quan rồi gộp (reduce) top-k từ nhiều nơi. Proxy không giữ trạng thái nên chạy nhiều bản sau load balancer." },
      coord: { x: 340, y: 14, w: 400, h: 56, t: "Coordinator (MixCoord)", s: ["schema · phân phối segment · lịch compaction, index · TSO"], cls: "f4", info: "Bộ não điều phối. Trước 2.6 là các coordinator riêng (root, data, query; các bản cũ hơn còn có index coordinator); từ 2.6 gộp lại thành MixCoord. Nó quản lý DDL và schema, cấp timestamp toàn cục (TSO), quyết định segment nào nạp lên query node nào, khi nào flush, compaction và build index. Metadata lưu trong etcd." },
      stream: { x: 340, y: 120, w: 128, h: 92, t: "Streaming Node", s: ["ghi WAL,", "growing segment"], cls: "f2", info: "Mới từ 2.6. Mỗi shard (vchannel) có một streaming node phụ trách: ghi dữ liệu vào WAL, giữ growing segment trong bộ nhớ và trả lời truy vấn trên dữ liệu mới, rồi flush segment đã đầy xuống object storage. Trước 2.6, việc này chia giữa data node và query node." },
      query: { x: 484, y: 120, w: 128, h: 92, t: "Query Node", s: ["sealed segment", "+ index"], cls: "f3", info: "Nạp các sealed segment cùng index của chúng từ object storage vào bộ nhớ (hoặc mmap, hoặc theo kiểu tiered storage), thực hiện search và query trên phần dữ liệu lịch sử. Thêm query node là tăng sức đọc. Có thể bật replica để nhiều query node cùng giữ một segment." },
      data: { x: 628, y: 120, w: 112, h: 92, t: "Data Node", s: ["compaction,", "build index"], cls: "f5", info: "Làm các việc nặng chạy nền: compaction (gộp segment nhỏ, dọn bản ghi đã xoá) và build index cho sealed segment. Từ 2.6, index node cũ được gộp vào data node." },
      etcd: { x: 340, y: 270, w: 120, h: 64, t: "etcd", s: ["metadata"], cls: "f4", info: "Lưu metadata: schema của collection, danh sách segment và trạng thái của chúng, checkpoint của WAL. Mất etcd là mất bản đồ dữ liệu, nên cần chạy etcd theo cụm 3 nút trong production." },
      wal: { x: 476, y: 270, w: 120, h: 64, t: "WAL", s: ["Woodpecker /", "Kafka / Pulsar"], cls: "f2", info: "Write-ahead log: mọi insert và delete được ghi vào đây trước, theo từng vchannel, kèm timestamp. Milvus 2.x dùng Pulsar hoặc Kafka; từ 2.6 có thêm Woodpecker, WAL do chính Milvus viết, ghi thẳng lên object storage nên không cần vận hành một message queue riêng." },
      obj: { x: 612, y: 270, w: 128, h: 64, t: "Object storage", s: ["S3 / MinIO / GCS"], cls: "f5", info: "Kho dữ liệu bền: binlog (dữ liệu của segment, lưu theo cột), deltalog (bản ghi xoá), statslog và file index. Query node tải segment từ đây. Nhờ đẩy dữ liệu bền ra object storage, các nút tính toán của Milvus có thể chết đi sống lại mà không mất gì." },
    };
    const C = k => [B[k].x + B[k].w / 2, B[k].y + B[k].h / 2];
    const R = (a, b) => [B[a].x + B[a].w, C(a)[1], B[b].x, C(b)[1]];
    const wireG = E("g", {}, svg), boxG = E("g", {}, svg), flyG = E("g", {}, svg);
    // proxy → query node đi vòng qua hành lang y = 98 để không cắt ngang streaming node
    const PQ = [[288, 152, 330, 98], [330, 98, 548, 98], [548, 98, 548, 120]];
    const rev = segs => segs.slice().reverse().map(([a, b, c2, d]) => [c2, d, a, b]);
    const WIRES = [cubD(R("sdk", "proxy")), "M228,140 L228,42 L340,42", cubD([288, 166, 340, 166]), cubD(PQ[0]) + " L548,98 L548,120",
      cubD([404, 212, 536, 270]), cubD([404, 212, 676, 270]), cubD([676, 270, 548, 212]), "M684,212 L684,270", "M696,212 L696,270",
      "M340,42 L326,42 L326,302 L340,302", "M404,70 L404,120", "M572,70 L572,120", "M684,70 L684,120"];
    WIRES.forEach(d => E("path", { d, class: "wire dim" }, wireG));
    let sel = null;
    const els = {};
    Object.entries(B).forEach(([k, b]) => {
      const g = E("g", { style: "cursor:pointer" }, boxG);
      els[k] = E("rect", { x: b.x, y: b.y, width: b.w, height: b.h, rx: 10, class: "box" }, g);
      E("rect", { x: b.x, y: b.y, width: 6, height: b.h, rx: 3, class: b.cls }, g);
      const y0 = b.y + b.h / 2 - 6 * b.s.length;
      E("text", { x: b.x + b.w / 2 + 3, y: y0 - 2, class: "mid b sm", text: b.t }, g);
      b.s.forEach((s, i) => E("text", { x: b.x + b.w / 2 + 3, y: y0 + 16 + i * 13, class: "mid xs mut", text: s }, g));
      g.addEventListener("click", () => { sel = k; show(); });
    });
    E("rect", { x: 490, y: 126, width: 128, height: 92, rx: 10, class: "box", style: "opacity:.6" }, wireG);   // gợi ý: có nhiều query node
    E("text", { x: 318, y: 306, class: "mut xs end", text: "lưu trữ dùng chung →" }, svg);
    E("text", { x: 14, y: 110, class: "mut xs", text: "Bấm vào từng hộp để đọc vai trò." }, svg);
    const fly = new Flyers(flyG);
    const chain = (segs, dur, col, done) => { const [h, ...rest] = segs; fly.add(h, dur, col, rest.length ? () => chain(rest, dur, col, done) : done); };
    let mode, t = 0, t2 = 0;
    function show() {
      Object.entries(els).forEach(([k, e]) => A(e, { style: k === sel ? "stroke:var(--gold);stroke-width:2.5" : "" }));
      out.innerHTML = sel ? `<b>${B[sel].t}.</b> ${B[sel].info}` : (mode === "w" ? "Đường ghi: client → proxy → streaming node ghi vào WAL rồi trả lời ngay. Segment đầy thì được flush xuống object storage; data node lấy về để build index và compaction." : mode === "r" ? "Đường đọc: proxy gửi truy vấn song song tới streaming node (dữ liệu mới, growing) và các query node (dữ liệu cũ, sealed + index), rồi gộp các top-k lại thành một kết quả." : "Ghi và đọc đi theo hai đường tách biệt, gặp nhau ở WAL và object storage. Đó là ý tưởng \"tách lưu trữ khỏi tính toán\" của Milvus 2.x.");
    }
    mode = c.seg("mode", v => { mode = v; show(); })();
    show();
    loop(svg, dt => {
      t -= dt; t2 -= dt;
      if (t <= 0) {
        t = 0.9;
        if (mode !== "r") fly.add(R("sdk", "proxy"), 0.5, "var(--c2)", () => fly.add([288, 170, 340, 166], 0.45, "var(--c2)", () => fly.add([404, 212, 536, 270], 0.5, "var(--c2)")));
        if (mode !== "w") fly.add([124, 186, 168, 186], 0.4, "var(--c1)", () => {
          chain(PQ, 0.3, "var(--c1)", () => chain(rev(PQ), 0.3, "var(--c3)", () => fly.add([168, 196, 124, 196], 0.4, "var(--c3)")));
          fly.add([288, 176, 340, 176], 0.45, "var(--c1)", () => fly.add([340, 182, 288, 182], 0.45, "var(--c3)"));
        });
      }
      if (t2 <= 0) {
        t2 = 2.6;
        if (mode !== "r") { fly.add([404, 212, 676, 270], 0.9, "var(--c5)", () => fly.add([684, 270, 684, 212], 0.6, "var(--c5)", () => fly.add([696, 212, 696, 270], 0.6, "var(--c4)"))); }
        if (mode !== "w") fly.add([676, 270, 548, 212], 0.9, "var(--c4)");
      }
      fly.step(dt);
    });
  }

  /* ======================================================
     W9: vòng đời segment — growing → sealed → flushed → indexed → compacted
     ====================================================== */
  function segment() {
    const root = document.getElementById("w-segment"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CAP = 10, SW = 128, SH = 60, YF = 250;
    const log = evlog(root.querySelector(".evlog"), 30);
    E("rect", { x: 12, y: 36, width: 96, height: 44, rx: 10, class: "box" }, svg);
    E("rect", { x: 12, y: 36, width: 6, height: 44, rx: 3, class: "f1" }, svg);
    E("text", { x: 62, y: 52, class: "mid b sm", text: "insert" }, svg);
    E("text", { x: 62, y: 68, class: "mid xs mut", text: "qua WAL" }, svg);
    E("text", { x: 130, y: 22, class: "b sm", text: "Growing (bộ nhớ)" }, svg);
    E("text", { x: 300, y: 22, class: "b sm", text: "Sealed segment" }, svg);
    E("line", { x1: 12, y1: YF - 12, x2: 748, y2: YF - 12, class: "wire dim" }, svg);
    E("text", { x: 12, y: YF + 8, class: "b sm", text: "Object storage" }, svg);
    E("text", { x: 12, y: YF + 24, class: "xs mut", text: "binlog · deltalog · index" }, svg);
    [["f2", "binlog"], ["fr", "deltalog"], ["f4", "index"]].forEach(([k, t], i) => { E("rect", { x: 130 + i * 62, y: 106, width: 10, height: 12, rx: 2, class: k }, svg); E("text", { x: 144 + i * 62, y: 116, class: "xs", text: t }, svg); });
    const segG = E("g", {}, svg), fileG = E("g", {}, svg), flyG = E("g", {}, svg);
    const segs = new Pool(segG), files = new Pool(fileG), fly = new Flyers(flyG);
    let S, nid, rid, auto, flash = 0;
    function reset() {
      S = []; nid = 1; rid = 0; fly.clear();
      S.push(newSeg("growing"));
      for (let i = 0; i < 24; i++) write(true);
      log("Bắt đầu lại.", "info");
    }
    function newSeg(st) { return { id: nid++, rows: [], st, t: 0, x: null, y: null, prog: 0 }; }
    const growing = () => S.find(s => s.st === "growing");
    const sealedList = () => S.filter(s => s.st !== "growing");
    function seal(g, why) {
      g.st = "sealed"; g.t = 0;
      S.push(newSeg("growing"));
      log(`Segment #${g.id} được seal (${why}), ${g.rows.length} bản ghi.`, "info");
      if (sealedList().length > 8) compact(true);
    }
    function write(quiet) {
      const g = growing(); g.rows.push({ id: rid++, del: false });
      if (!quiet) fly.add([108, 58, 150, 60], 0.35, "var(--c2)", null, 4);
      if (g.rows.length >= CAP) seal(g, "đầy");
      upd();
    }
    function del() {
      const live = []; S.forEach(s => s.rows.forEach(r => { if (!r.del) live.push([s, r]); }));
      if (!live.length) return;
      const r0 = rng(rid * 31 + nid);
      for (let k = 0; k < 2 && live.length; k++) { const i = Math.floor(r0() * live.length), [s, r] = live.splice(i, 1)[0]; r.del = true; log(`delete id=${r.id} → ghi vào WAL; segment #${s.id} chỉ đánh dấu (bitset), chưa xoá thật.`, "bad"); }
      upd();
    }
    function flushNow() { const g = growing(); if (g.rows.length) seal(g, "gọi flush()"); else log("Growing segment đang rỗng, không có gì để flush."); upd(); }
    function compact(autoRun) {
      const cand = S.filter(s => s.st === "indexed" && (s.rows.length - s.rows.filter(r => !r.del).length > 0 || s.rows.length < CAP * 0.8));
      if (cand.length < (autoRun ? 2 : 1)) { if (!autoRun) log("Chưa có segment nào cần compaction (cần segment đã index, nhỏ hoặc có bản ghi đã xoá)."); return; }
      const rows = cand.flatMap(s => s.rows.filter(r => !r.del));
      const dropped = cand.reduce((a, s) => a + s.rows.filter(r => r.del).length, 0);
      S = S.filter(s => !cand.includes(s));
      const out2 = [];
      for (let i = 0; i < rows.length; i += CAP) { const ns = newSeg("sealed"); ns.rows = rows.slice(i, i + CAP); ns.t = 0.6; out2.push(ns); }
      const gi = S.findIndex(s => s.st === "growing");
      S.splice(gi, 0, ...out2);
      log(`Compaction: gộp ${cand.length} segment (#${cand.map(s => s.id).join(", #")}) thành ${out2.length}, dọn hẳn ${dropped} bản ghi đã xoá.`, "good");
      upd();
    }
    function upd() {
      const all = S.reduce((a, s) => a + s.rows.length, 0), dl = S.reduce((a, s) => a + s.rows.filter(r => r.del).length, 0);
      const st = k => S.filter(s => s.st === k).length;
      out.querySelector(".stats").innerHTML = `<span>bản ghi đang thấy <b class="c3">${all - dl}</b></span><span>đã xoá, chờ compaction <b class="r">${dl}</b></span><span>sealed <b>${st("sealed") + st("flushed") + st("indexing")}</b></span><span>đã có index <b class="c4">${st("indexed")}</b></span>`;
    }
    c.btn("write", () => { for (let i = 0; i < 3; i++) write(); });
    c.btn("del", del); c.btn("flush", flushNow); c.btn("compact", () => compact(false));
    c.btn("search", () => { flash = 2.2; log("search: growing quét tuần tự; sealed đã index dùng HNSW; sealed chưa có index quét brute force. Bản ghi đã xoá bị loại nhờ bitset.", "info"); });
    c.btn("reset", reset);
    auto = c.check("auto");
    reset();
    let ta = 0;
    loop(svg, dt => {
      if (auto()) { ta -= dt; if (ta <= 0) { ta = 0.45; write(); } }
      flash = Math.max(0, flash - dt);
      // máy trạng thái
      S.forEach(s => {
        s.t += dt;
        if (s.st === "sealed" && s.t > 1.0) { s.st = "flushed"; s.t = 0; log(`Segment #${s.id} flush xong: binlog lên object storage.`); }
        else if (s.st === "flushed" && s.t > 0.6) { s.st = "indexing"; s.t = 0; }
        else if (s.st === "indexing") { s.prog = Math.min(1, s.t / 1.8); if (s.prog >= 1) { s.st = "indexed"; s.t = 0; log(`Segment #${s.id}: build index HNSW xong, query node nạp index.`, "good"); upd(); if (sealedList().length > 6) compact(true); } }
      });
      // bố cục
      let si = 0;
      S.forEach(s => {
        let tx, ty;
        if (s.st === "growing") { tx = 130; ty = 32; }
        else { const col = si % 3, row = Math.floor(si / 3); tx = 300 + col * (SW + 22); ty = 32 + row * (SH + 8); si++; }
        s.x = s.x == null ? tx : approach(s.x, tx, dt, 8); s.y = s.y == null ? ty : approach(s.y, ty, dt, 8);
        const k = "s" + s.id;
        const stroke = s.st === "growing" ? "var(--c2)" : s.st === "indexed" ? "var(--c4)" : "var(--line)";
        A(segs.get(k + "b", "rect", { width: SW, height: SH, rx: 9, class: "box" }), { x: s.x.toFixed(1), y: s.y.toFixed(1), style: `stroke:${stroke};stroke-width:${s.st === "growing" || s.st === "indexed" ? 2 : 1.2}${s.st === "growing" ? ";stroke-dasharray:5 3" : ""}` });
        const lbl = { growing: "growing", sealed: "sealed · đang flush", flushed: "flushed · chờ index", indexing: "đang build index", indexed: "indexed · HNSW" }[s.st];
        const how = s.st === "growing" ? "quét tuần tự" : s.st === "indexed" ? "dùng index" : "brute force";
        A(segs.get(k + "t", "text", { class: "xs b" }), { x: (s.x + 8).toFixed(1), y: (s.y + 13).toFixed(1), text: flash > 0 ? `#${s.id} · 🔎 ${how}` : `#${s.id} · ${lbl}`, style: flash > 0 ? `fill:${s.st === "indexed" ? "var(--c3)" : "var(--c2)"}` : "" });
        s.rows.forEach((r, i) => {
          const cx = s.x + 8 + (i % 5) * 23, cy = s.y + 19 + Math.floor(i / 5) * 18;
          A(segs.get(k + "r" + r.id, "rect", { width: 19, height: 15, rx: 3, class: "cell" }), { x: cx.toFixed(1), y: cy.toFixed(1), style: r.del ? "fill:var(--red);fill-opacity:.25" : "fill:var(--c2)" });
          if (r.del) A(segs.get(k + "x" + r.id, "path", { style: "stroke:var(--red);stroke-width:1.6" }), { d: `M${(cx + 4).toFixed(1)},${(cy + 2).toFixed(1)} l11,11 m0,-11 l-11,11` });
        });
        if (s.st === "indexing") A(segs.get(k + "p", "rect", { height: 3, rx: 1.5, class: "f4" }), { x: (s.x + 8).toFixed(1), y: (s.y + SH - 5).toFixed(1), width: ((SW - 16) * s.prog).toFixed(1) });
      });
      segs.sweep();
      // object storage: mỗi segment đã flush có binlog, có thể có deltalog và index
      let fxp = 160;
      S.forEach(s => {
        if (s.st === "growing" || s.st === "sealed") return;
        const k = "f" + s.id, hasDel = s.rows.some(r => r.del);
        A(files.get(k + "b", "rect", { y: YF - 2, width: 22, height: 28, rx: 3, class: "f2" }), { x: fxp });
        A(files.get(k + "bt", "text", { y: YF + 40, class: "xs mid mono" }), { x: fxp + 11, text: "#" + s.id });
        let x2 = fxp + 25;
        if (hasDel) { A(files.get(k + "d", "rect", { y: YF + 4, width: 14, height: 22, rx: 3, class: "fr" }), { x: x2 }); x2 += 17; }
        if (s.st === "indexed") { A(files.get(k + "i", "rect", { y: YF - 2, width: 18, height: 28, rx: 3, class: "f4" }), { x: x2 }); x2 += 21; }
        fxp = x2 + 12;
      });
      files.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     W10: mức nhất quán — guarantee timestamp và service time
     ====================================================== */
  function consistency() {
    const root = document.getElementById("w-consistency"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const NOWX = 600, PX = 46, YW = 70, YS = 150, YQ = 225, TICK = 0.2;
    const xOf = (t, now) => NOWX - (now - t) * PX;
    E("text", { x: 12, y: YW - 24, class: "b sm", text: "WAL: thứ tự ghi theo timestamp (TSO)" }, svg);
    E("text", { x: 12, y: YS - 24, class: "b sm", text: "Query node đã áp dụng dữ liệu tới (service time)" }, svg);
    E("text", { x: 12, y: YQ - 24, class: "b sm", text: "Các lần search của client A" }, svg);
    [YW, YS, YQ].forEach(y => E("line", { x1: 12, y1: y, x2: NOWX, y2: y, class: "wire dim" }, svg));
    E("line", { x1: NOWX, y1: 30, x2: NOWX, y2: 262, class: "wire", style: "stroke:var(--ink);stroke-opacity:.5" }, svg);
    E("text", { x: NOWX, y: 276, class: "mid xs mut", text: "bây giờ" }, svg);
    E("circle", { cx: 640, cy: 40, r: 5, class: "f1" }, svg); E("text", { x: 650, y: 44, class: "xs", text: "A ghi" }, svg);
    E("circle", { cx: 640, cy: 60, r: 5, class: "f4" }, svg); E("text", { x: 650, y: 64, class: "xs", text: "B ghi" }, svg);
    E("path", { d: "M634,80 l6,-6 l6,6 l-6,6z", class: "fg" }, svg); E("text", { x: 650, y: 84, class: "xs", text: "guarantee ts" }, svg);
    const uiG = E("g", {}, svg), ui = new Pool(uiG);
    const svcBar = E("rect", { y: YS - 9, height: 18, rx: 4, class: "f3", style: "fill-opacity:.25" }, uiG.parentNode);
    const svcHead = E("rect", { y: YS - 13, width: 4, height: 26, class: "f3" }, uiG.parentNode);
    let now = 0, lvl, lag, grace, autoB, writes = [], searches = [], lastA = 0, nidw = 0, nids = 0, tb = 0, last = null;
    const serviceTs = () => Math.max(0, Math.floor((now - lag) / TICK) * TICK);
    function write(who) { writes.push({ id: ++nidw, who, ts: now }); if (who === "A") lastA = now; }
    function search() {
      const g = lvl === "strong" ? now : lvl === "bounded" ? now - grace : lvl === "session" ? lastA : 0;
      const s = { id: ++nids, ti: now, g, lvl, te: null, seenA: 0, totA: writes.filter(w => w.who === "A" && w.ts <= now).length, own: lastA, ownSeen: null };
      searches.push(s);
    }
    function exec(s) {
      s.te = now; const sv = serviceTs();
      const visA = writes.filter(w => w.who === "A" && w.ts <= sv && w.ts <= s.ti);
      s.seenA = visA.length; s.sv = sv; s.ownSeen = s.own === 0 || s.own <= sv;
      last = s; report();
    }
    function report() {
      const s = last; if (!s) { out.innerHTML = `<div class="small">Bấm <b>A ghi rồi tìm ngay</b> để thử bài toán kinh điển: vừa ghi xong, tìm có thấy bản ghi của chính mình không?</div>`; return; }
      const name = { strong: "Strong", bounded: "Bounded", session: "Session", eventually: "Eventually" }[s.lvl];
      const gtxt = s.lvl === "strong" ? "= thời điểm gửi" : s.lvl === "bounded" ? `= thời điểm gửi − ${fx(grace, 1)} s` : s.lvl === "session" ? "= timestamp lần ghi cuối của A" : "= 1 (không chờ gì)";
      out.innerHTML = `<div class="stats"><span>${name}: guarantee ts ${gtxt}</span><span>phải chờ <b class="${s.te - s.ti > 0.05 ? "c2" : "c3"}">${fmt((s.te - s.ti) * 1000)} ms</b></span>
        <span>thấy <b>${s.seenA}/${s.totA}</b> bản ghi của A</span><span>bản ghi mới nhất của A: <b class="${s.ownSeen ? "c3" : "r"}">${s.ownSeen ? "thấy" : "KHÔNG thấy"}</b></span></div>`;
    }
    lvl = c.seg("lvl", v => { lvl = v; })();
    lag = c.range("lag", v => fx(v / 10, 1) + " s", v => { lag = v / 10; })() / 10;
    grace = c.range("grace", v => fx(v / 10, 1) + " s", v => { grace = v / 10; })() / 10;
    autoB = c.check("autob");
    c.btn("write", () => write("A"));
    c.btn("ws", () => { write("A"); search(); });
    c.btn("search", () => search());
    report();
    loop(svg, dt => {
      now += dt;
      if (autoB()) { tb -= dt; if (tb <= 0) { tb = 0.7 + 0.5 * Math.abs(Math.sin(now * 3.1)); write("B"); } }
      const sv = serviceTs();
      searches.forEach(s => { if (s.te == null && sv >= s.g - 1e-9) exec(s); });
      const tmin = now - (NOWX - 12) / PX;
      writes = writes.filter(w => w.ts > tmin - 1);
      searches = searches.filter(s => (s.te == null ? now : s.te) > tmin - 1);
      const xs = Math.max(12, xOf(sv, now));
      A(svcBar, { x: 12, width: Math.max(0, xs - 12).toFixed(1) });
      A(svcHead, { x: (xs - 2).toFixed(1) });
      A(ui.get("lagT", "text", { y: YS + 26, class: "xs mid", style: "fill:var(--c3)" }), { x: Math.max(40, xs).toFixed(1), text: `service time = bây giờ − ${fx(lag, 1)} s` });
      writes.forEach(w => {
        const x = xOf(w.ts, now); if (x < 12) return;
        const applied = w.ts <= sv;
        A(ui.get("w" + w.id, "circle", { r: 6 }), { cx: x.toFixed(1), cy: YW, class: w.who === "A" ? "f1" : "f4", style: applied ? "" : "fill-opacity:.35" });
        A(ui.get("wl" + w.id, "line", { class: "wire dim" }), { x1: x.toFixed(1), y1: YW + 6, x2: x.toFixed(1), y2: YS - 9, style: applied ? "stroke-opacity:.5" : "stroke-opacity:.12" });
      });
      searches.forEach(s => {
        const x1 = xOf(s.ti, now), x2 = xOf(s.te == null ? now : s.te, now), xg = xOf(Math.max(s.g, tmin), now);
        if (x2 < 12) return;
        const ok = s.te != null && s.ownSeen !== false;
        A(ui.get("sb" + s.id, "rect", { y: YQ - 8, height: 16, rx: 4 }), { x: Math.max(12, x1).toFixed(1), width: Math.max(4, x2 - Math.max(12, x1)).toFixed(1), style: s.te == null ? "fill:var(--gold);fill-opacity:.5" : ok ? "fill:var(--c3);fill-opacity:.6" : "fill:var(--red);fill-opacity:.6" });
        A(ui.get("st" + s.id, "text", { y: YQ + 22, class: "xs mid" }), { x: Math.max(30, x1).toFixed(1), text: s.te == null ? "đang chờ…" : ({ strong: "Strong", bounded: "Bounded", session: "Session", eventually: "Eventually" }[s.lvl]) + (s.ownSeen ? " ✓" : " ✕") });
        if (s.g > 0 && xg >= 12) {
          A(ui.get("sg" + s.id, "path", { class: "fg" }), { d: `M${xg.toFixed(1)},${YW - 16} l6,6 l-6,6 l-6,-6z` });
          A(ui.get("sl" + s.id, "line", { class: "dash", style: "stroke:var(--gold);stroke-opacity:.6" }), { x1: xg.toFixed(1), y1: YW - 4, x2: xg.toFixed(1), y2: YQ - 8 });
        }
      });
      ui.sweep();
    });
  }

  function init() {
    if (typeof MML !== "undefined") MML.init();
    [cover, embed, curse, ivf, pqW, hnswW, tradeoff, rrfW, arch, segment, consistency]
      .forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
