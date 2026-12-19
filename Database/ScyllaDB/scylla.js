/* ==========================================================
   ScyllaDB — các mô phỏng của bài
   Mọi hình là SVG vẽ bằng biến màu CSS của theme, nên tự đổi màu theo
   giao diện Sáng / Tối. Hoạt hình chỉ chạy khi khung đang hiện
   trên màn hình (IntersectionObserver).
   ========================================================== */
(() => {
  "use strict";
  const { NS, REDUCE, E, A, Pool, loop, approach, ease, cubD, cubP, fmt, rnd, pick, PAL, Flyers, ctl, evlog } = Kit;
  /* ======================================================
     Murmur3 x64_128 như Murmur3Partitioner của Cassandra/ScyllaDB
     (byte ở phần đuôi được mở rộng dấu, giống mã Java gốc; với khoá ASCII
      kết quả trùng MurmurHash3 chuẩn)
     ====================================================== */
  const ENC = new TextEncoder();
  const M64 = (1n << 64n) - 1n;
  const rotl = (x, r) => ((x << BigInt(r)) | (x >> BigInt(64 - r))) & M64;
  const mul = (a, b) => (a * b) & M64;
  function fmix(k) { k ^= k >> 33n; k = mul(k, 0xff51afd7ed558ccdn); k ^= k >> 33n; k = mul(k, 0xc4ceb9fe1a85ec53n); k ^= k >> 33n; return k; }
  function murmur3(d, seed = 0n) {
    const len = d.length, nb = len >> 4, C1 = 0x87c37b91114253d5n, C2 = 0x4cf5ad432745937fn;
    let h1 = seed, h2 = seed;
    const g = o => { let v = 0n; for (let i = 7; i >= 0; i--) v = (v << 8n) | BigInt(d[o + i]); return v; };
    for (let i = 0; i < nb; i++) {
      let k1 = g(i * 16), k2 = g(i * 16 + 8);
      k1 = mul(rotl(mul(k1, C1), 31), C2); h1 ^= k1; h1 = rotl(h1, 27); h1 = (h1 + h2) & M64; h1 = (mul(h1, 5n) + 0x52dce729n) & M64;
      k2 = mul(rotl(mul(k2, C2), 33), C1); h2 ^= k2; h2 = rotl(h2, 31); h2 = (h2 + h1) & M64; h2 = (mul(h2, 5n) + 0x38495ab5n) & M64;
    }
    const t = nb * 16, r = len & 15;
    const b = i => BigInt.asUintN(64, BigInt((d[t + i] << 24) >> 24)); // mở rộng dấu như (long) byte trong Java
    let k1 = 0n, k2 = 0n;
    for (let i = r - 1; i >= 8; i--) k2 ^= (b(i) << BigInt(8 * (i - 8))) & M64;
    if (r > 8) { k2 = mul(rotl(mul(k2, C2), 33), C1); h2 ^= k2; }
    for (let i = Math.min(r, 8) - 1; i >= 0; i--) k1 ^= (b(i) << BigInt(8 * i)) & M64;
    if (r > 0) { k1 = mul(rotl(mul(k1, C1), 31), C2); h1 ^= k1; }
    h1 ^= BigInt(len); h2 ^= BigInt(len);
    h1 = (h1 + h2) & M64; h2 = (h2 + h1) & M64;
    h1 = fmix(h1); h2 = fmix(h2);
    h1 = (h1 + h2) & M64; h2 = (h2 + h1) & M64;
    return [h1, h2];
  }
  const MINT = -(1n << 63n), MAXT = (1n << 63n) - 1n;
  function tokenOf(str) { let t = BigInt.asIntN(64, murmur3(ENC.encode(str))[0]); if (t === MINT) t = MAXT; return t; }
  const fracOf = t => Number(t - MINT) / 18446744073709551616;
  const fmtTok = t => { const s = t.toString(); return s.replace(/\B(?=(\d{3})+(?!\d))/g, " "); };

  /* vòng token: mỗi node có vn token, sinh từ Murmur3 của tên (cố định giữa các lần tải) */
  function makeRing(nNodes, vn) {
    const T = [];
    for (let i = 0; i < nNodes; i++) for (let j = 0; j < vn; j++) { const t = tokenOf(`node-${i + 1}/vnode-${j}`); T.push({ t, f: fracOf(t), node: i }); }
    T.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
    return T;
  }
  function ringIdx(T, t) { let lo = 0, hi = T.length; while (lo < hi) { const m = (lo + hi) >> 1; if (T[m].t < t) lo = m + 1; else hi = m; } return lo % T.length; }
  function walkReplicas(T, start, rf) {
    const out = [], seen = new Set();
    for (let s = 0; s < T.length && out.length < rf; s++) { const e = T[(start + s) % T.length]; if (!seen.has(e.node)) { seen.add(e.node); out.push({ node: e.node, idx: (start + s) % T.length }); } }
    return out;
  }
  // các đoạn vòng: đoạn i là (T[i-1], T[i]] thuộc node của T[i]
  function ranges(T) { return T.map((e, i) => ({ f0: i ? T[i - 1].f : T[T.length - 1].f - 1, f1: e.f, i })); }
  function arcD(cx, cy, r, f0, f1) {
    if (f1 - f0 >= 0.9999) return arcD(cx, cy, r, f0, f0 + 0.5) + " " + arcD(cx, cy, r, f0 + 0.5, f1);
    const a0 = f0 * 2 * Math.PI - Math.PI / 2, a1 = f1 * 2 * Math.PI - Math.PI / 2;
    const p = a => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    return `M${p(a0)} A${r},${r} 0 ${f1 - f0 > 0.5 ? 1 : 0} 1 ${p(a1)}`;
  }
  const onCircle = (cx, cy, r, f) => { const a = f * 2 * Math.PI - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const NODEC = ["var(--c4)", "var(--c1)", "var(--c5)", "var(--gold)", "var(--c3)", "var(--c2)", "var(--red)", "var(--muted)"];

  /* ======================================================
     COVER: token ring + một node có 4 shard
     ====================================================== */
  function cover() {
    const svg = document.getElementById("cover"); if (!svg) return;
    const CX = 205, CY = 115, R = 82, NF = [0.04, 0.2, 0.36, 0.53, 0.7, 0.86];
    E("circle", { cx: CX, cy: CY, r: R, class: "wire", style: "stroke-width:2.4;stroke:var(--line)" }, svg);
    E("text", { x: CX, y: CY - 6, class: "mid mut", text: "token ring" }, svg);
    E("text", { x: CX, y: CY + 12, class: "mid xs mut mono", text: "−2⁶³ … 2⁶³−1" }, svg);
    const nodesP = NF.map(f => onCircle(CX, CY, R, f));
    const arcG = E("g", {}, svg);
    nodesP.forEach(([x, y], i) => {
      E("circle", { cx: x, cy: y, r: 13, class: "f4" }, svg);
      E("text", { x, y, class: "inv mid b xs", text: "N" + (i + 1) }, svg);
    });
    E("rect", { x: 14, y: 96, width: 54, height: 38, rx: 9, class: "box" }, svg);
    E("rect", { x: 14, y: 96, width: 5, height: 38, rx: 2, class: "f1" }, svg);
    E("text", { x: 43, y: 115, class: "mid sm b", text: "client" }, svg);
    // node phóng to
    const BX = 420, BY = 20, BW = 340, BH = 190;
    E("path", { d: cubD([nodesP[1][0] + 14, nodesP[1][1], BX, BY + 40]), class: "wire dim", style: "stroke:var(--c4)" }, svg);
    E("rect", { x: BX, y: BY, width: BW, height: BH, rx: 14, class: "box2" }, svg);
    E("text", { x: BX + 14, y: BY + 20, class: "b sm", text: "node N2: mỗi lõi CPU là một shard" }, svg);
    const CORES = [0, 1, 2, 3].map(i => ({ y: BY + 48 + i * 36, q: [], busy: 0, prog: 0 }));
    CORES.forEach((c, i) => {
      E("rect", { x: BX + 200, y: c.y - 13, width: 120, height: 26, rx: 7, class: "f4" }, svg);
      E("text", { x: BX + 260, y: c.y, class: "inv mid xs b", text: `shard ${i} · lõi ${i}` }, svg);
      E("rect", { x: BX + 40, y: c.y - 10, width: 140, height: 20, rx: 5, class: "box" }, svg);
    });
    E("text", { x: BX + 110, y: BY + BH - 8, class: "mid xs mut", text: "hàng đợi riêng, không khoá" }, svg);
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let t = 0, t2 = 0, flash = [];
    function frame(dt) {
      t -= dt; t2 -= dt;
      if (t <= 0) {
        t = rnd(0.7, 1.2);
        const f = Math.random(), [kx, ky] = onCircle(CX, CY, R, f);
        fly.add([68, 115, kx, ky], 0.6, "var(--c2)", () => {
          const s = NF.findIndex(nf => nf >= f), first = s < 0 ? 0 : s;
          for (let j = 0; j < 3; j++) {
            const ni = (first + j) % 6, [nx, ny] = nodesP[ni];
            fly.add([kx, ky, nx, ny], 0.45 + j * 0.15, "var(--c3)", () => flash.push({ i: ni, t: 0.5 }), 4);
          }
          arcG.innerHTML = "";
          const f1 = f + ((NF[(first + 2) % 6] - f + 1) % 1);
          E("path", { d: arcD(CX, CY, R, f, f1), style: "fill:none;stroke:var(--c2);stroke-width:5;stroke-opacity:.5;stroke-linecap:round" }, arcG);
        }, 5);
      }
      if (t2 <= 0) {
        t2 = rnd(0.12, 0.3);
        const ci = Math.floor(Math.random() * 4), c = CORES[ci];
        if (c.q.length < 9) fly.add([BX + 6, BY + 40 + Math.random() * 120, BX + 44 + c.q.length * 15, c.y], 0.5, "var(--c2)", () => c.q.push(1), 3.5);
      }
      CORES.forEach((c, i) => {
        if (c.q.length) { c.prog += dt * 2.6; if (c.prog >= 1) { c.prog = 0; c.q.shift(); } }
        for (let k = 0; k < 9; k++) A(ui.get(`q${i}-${k}`, "rect", { width: 11, height: 12, rx: 2 }), { x: BX + 44 + k * 15, y: c.y - 6, class: k < c.q.length ? "f2" : "hidden" });
        A(ui.get(`p${i}`, "rect", { height: 4, rx: 2, class: "f3" }), { x: BX + 204, y: c.y + 8, width: (112 * c.prog).toFixed(1) });
      });
      flash = flash.filter(f => (f.t -= dt) > 0);
      nodesP.forEach(([x, y], i) => {
        const on = flash.some(f => f.i === i);
        A(ui.get("ring" + i, "circle", { r: 17, fill: "none", "stroke-width": 2.5 }), { cx: x, cy: y, style: `stroke:var(--c3);opacity:${on ? 1 : 0}` });
      });
      ui.sweep(); fly.step(dt);
    }
    loop(svg, frame);
  }

  /* ======================================================
     Dòng thời gian
     ====================================================== */
  function history() {
    const root = document.getElementById("w-history"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CAT = { paper: ["var(--c1)", 56, "bài báo nền móng"], cass: ["var(--c3)", 88, "Cassandra"], scylla: ["var(--c4)", 120, "ScyllaDB"] };
    const IT = [
      ["2006", "paper", "Bigtable (Google)", "Bài báo ở OSDI mô tả kho bảng thưa sắp theo khoá với memtable, SSTable bất biến và compaction. Đây là nửa “lưu trữ” mà Cassandra và ScyllaDB kế thừa."],
      ["2007", "paper", "Dynamo (Amazon)", "Bài báo ở SOSP mô tả kho key-value luôn sẵn sàng cho giỏ hàng: băm nhất quán trên vòng token, không có máy chủ chính, N bản sao, chọn số bản phải trả lời khi đọc và ghi, hinted handoff và cây Merkle. Đây là nửa “phân tán”."],
      ["2008", "cass", "Facebook mở mã Cassandra", "Avinash Lakshman (đồng tác giả Dynamo) và Prashant Malik viết Cassandra cho tính năng tìm kiếm hộp thư, ghép phân tán kiểu Dynamo với lưu trữ kiểu Bigtable, rồi mở mã nguồn."],
      ["2010", "cass", "Dự án cấp cao của Apache", "Cassandra vào Apache Incubator năm 2009 và thành dự án cấp cao năm 2010. Nhiều công ty lớn dùng nó cho dữ liệu ghi nhiều, cần chạy nhiều datacenter."],
      ["2013", "cass", "Cassandra 1.2: vnodes, CQL 3", "Mỗi node nhận nhiều token (virtual nodes) để chia dữ liệu đều hơn. CQL 3 đưa vào mô hình bảng với partition key và clustering key như ngày nay."],
      ["2013", "scylla", "Cloudius Systems và OSv", "Avi Kivity và Dor Laor, hai người tạo ra KVM, lập công ty làm OSv: hệ điều hành gọn nhẹ chạy một ứng dụng trong máy ảo."],
      ["2015", "scylla", "Mở mã Seastar", "Framework C++ cho ứng dụng máy chủ: mỗi lõi một luồng, không chia sẻ, future/promise, I/O bất đồng bộ. Nền móng của ScyllaDB."],
      ["2015", "scylla", "Công bố ScyllaDB", "Tháng 9/2015: một Cassandra viết lại bằng C++ trên Seastar, tương thích CQL và định dạng SSTable, mã nguồn mở theo AGPL."],
      ["2016", "scylla", "ScyllaDB 1.0", "Bản sẵn sàng cho production đầu tiên. Công ty đổi tên thành ScyllaDB."],
      ["2019", "scylla", "Row-level repair", "Bản 3.1 thay repair dựa trên cây Merkle bằng repair theo từng hàng: chỉ gửi đúng những hàng khác nhau giữa các replica."],
      ["2020", "scylla", "Alternator", "Bản 4.0 đưa API tương thích DynamoDB (Alternator) vào bản chính thức: ứng dụng DynamoDB có thể chạy trên ScyllaDB."],
      ["2021", "cass", "Cassandra 4.0", "Bản lớn tập trung vào độ ổn định, mặc định 16 vnode mỗi node với thuật toán cấp token chia đều."],
      ["2023", "scylla", "Raft cho schema", "Dòng 5.x đưa thuật toán đồng thuận Raft vào quản lý schema: các thay đổi DDL đồng thời không còn làm cluster mâu thuẫn."],
      ["2024", "cass", "Cassandra 5.0", "Thêm chỉ mục SAI, memtable và SSTable dạng trie, Unified Compaction Strategy và tìm kiếm vector."],
      ["2024", "scylla", "ScyllaDB 6.0: tablets", "Topology quản lý bằng Raft, cho phép thêm nhiều node đồng thời. Tablets chia mỗi bảng thành các mảnh có thể di chuyển và cân bằng tải tự động."],
      ["2025", "scylla", "Gộp bản, đổi giấy phép", "Bản 6.2 là bản mã nguồn mở cuối cùng. Từ dòng 2025.1, một bản duy nhất được phát hành theo giấy phép source-available, gộp cả các tính năng trước đây của bản Enterprise."],
    ];
    const X0 = 36, X1 = 724, AX = 160, xs = IT.map((_, i) => X0 + (X1 - X0) * i / (IT.length - 1));
    Object.entries(CAT).forEach(([k, [col, , name]], i) => {
      E("circle", { cx: 40 + i * 170, cy: 14, r: 5, style: `fill:${col}` }, svg);
      E("text", { x: 50 + i * 170, y: 14, class: "sm", "dominant-baseline": "central", text: name }, svg);
    });
    E("line", { x1: X0 - 10, y1: AX, x2: X1 + 10, y2: AX, class: "wire" }, svg);
    const prog = E("line", { x1: X0 - 10, y1: AX, x2: X0, y2: AX, style: "stroke:var(--c4);stroke-width:3" }, svg);
    const ui = new Pool(E("g", {}, svg));
    IT.forEach(([yr, cat], i) => {
      const [col, y] = CAT[cat], x = xs[i];
      E("line", { x1: x, y1: y, x2: x, y2: AX, class: "wire dim" }, svg);
      E("text", { x, y: AX + 18, class: "mid xs mut", text: yr, transform: `rotate(-30 ${x} ${AX + 18})` }, svg);
      const dot = E("circle", { cx: x, cy: y, r: 7, style: `fill:${col};cursor:pointer` }, svg);
      dot.addEventListener("click", () => { stop(); sel(i); });
    });
    let cur = 7, px = xs[7], playing = false, t = 0, pulse = 0;
    function sel(i) {
      cur = (i + IT.length) % IT.length; pulse = 0;
      const [yr, cat, title, desc] = IT[cur];
      out.innerHTML = `<b style="color:${CAT[cat][0]}">${yr}</b> · <b>${title}</b><br><span class="small">${desc}</span>`;
    }
    const playBtn = c.q('[data-a="play"]');
    function stop() { playing = false; playBtn.textContent = "▶ Tự chạy"; }
    c.btn("play", () => { playing = !playing; playBtn.textContent = playing ? "⏸ Dừng" : "▶ Tự chạy"; if (playing && cur === IT.length - 1) sel(0); t = 0; });
    c.btn("prev", () => { stop(); sel(cur - 1); }); c.btn("next", () => { stop(); sel(cur + 1); });
    sel(cur);
    loop(svg, dt => {
      if (playing) { t += dt; if (t > 3.4) { t = 0; if (cur === IT.length - 1) stop(); else sel(cur + 1); } }
      pulse = (pulse + dt * 1.2) % 1;
      px = approach(px, xs[cur], dt, 6);
      A(prog, { x2: px.toFixed(1) });
      const [col, y] = CAT[IT[cur][1]];
      A(ui.get("ring", "circle", { fill: "none", "stroke-width": 2 }), { cx: xs[cur], cy: y, r: (9 + pulse * 10).toFixed(1), style: `stroke:${col};opacity:${(1 - pulse).toFixed(2)}` });
      A(ui.get("big", "circle", { r: 10, "pointer-events": "none" }), { cx: xs[cur], cy: y, style: `fill:${col};stroke:var(--ink);stroke-width:1.5` });
      const tx = Math.min(X1 - 60, Math.max(X0 + 60, xs[cur]));
      A(ui.get("lbl", "text", { class: "mid b sm" }), { x: tx, y: 196, text: IT[cur][2] });
      ui.sweep();
    });
  }

  /* ======================================================
     Thread pool có khoá và shard-per-core (mô hình minh hoạ)
     Thời gian mô phỏng tính bằng "ms mô hình"; 1 giây thật = 60 ms mô hình.
     ====================================================== */
  function shardSim() {
    const root = document.getElementById("w-shard"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), msgEl = root.querySelector(".msg");
    const NC = 4, SVC = 0.5, H = 0.02, SPEED = 60, CAP = NC / SVC; // 8 request / ms
    const CY = i => 50 + i * 54, CX = 250, CW = 110;
    const PX = 430, PW = 310, PY0 = 30, PY1 = 250; // vùng đồ thị
    const LMIN = Math.log10(0.1), LMAX = Math.log10(300);
    const yOf = ms => PY1 - (Math.log10(Math.max(0.1, Math.min(300, ms))) - LMIN) / (LMAX - LMIN) * (PY1 - PY0);
    // khung tĩnh
    E("circle", { cx: 34, cy: 150, r: 20, class: "f1" }, svg);
    E("text", { x: 34, y: 150, class: "inv mid xs b", text: "client" }, svg);
    const staticG = E("g", {}, svg);
    for (let i = 0; i < NC; i++) {
      E("rect", { x: CX, y: CY(i) - 18, width: CW, height: 36, rx: 8, class: "f4" }, svg);
      E("text", { x: CX + CW / 2, y: CY(i) - 4, class: "inv mid xs b", text: `lõi ${i}` }, svg);
    }
    E("rect", { x: PX, y: PY0, width: PW, height: PY1 - PY0, rx: 6, class: "box2" }, svg);
    [0.1, 1, 10, 100].forEach(v => {
      E("line", { x1: PX, x2: PX + PW, y1: yOf(v), y2: yOf(v), class: "wire dim" }, svg);
      E("text", { x: PX - 4, y: yOf(v), class: "end xs mut", "dominant-baseline": "central", text: v + " ms" }, svg);
    });
    E("text", { x: PX + PW / 2, y: PY1 + 16, class: "mid xs mut", text: "độ trễ từng request theo thời gian (thang log) · ms mô hình" }, svg);
    const ptsG = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    const pts = new Pool(ptsG);
    let mode, load, now = 0, nextArr = 0, nextGC = 200, gcLeft = 0, lock = -1, nDone = 0, seq = 0;
    let gq = [], cores = [], lat = [], scatter = [], tStat = 0, doneWin = [];
    function reset() {
      now = 0; nextArr = 0; nextGC = 150 + Math.random() * 150; gcLeft = 0; lock = -1; gq = []; lat = []; scatter = []; doneWin = [];
      cores = Array.from({ length: NC }, () => ({ q: [], job: null }));
      staticG.innerHTML = ""; pts.sweep(); fly.clear();
      if (mode === "pool") {
        E("rect", { x: 92, y: 120, width: 120, height: 60, rx: 8, class: "box" }, staticG);
        E("text", { x: 152, y: 112, class: "mid xs mut", text: "hàng đợi chung" }, staticG);
        for (let i = 0; i < NC; i++) E("path", { d: cubD([212, 150, CX, CY(i)]), class: "wire dim" }, staticG);
        E("path", { d: cubD([54, 150, 92, 150]), class: "wire" }, staticG);
      } else {
        for (let i = 0; i < NC; i++) {
          E("rect", { x: 120, y: CY(i) - 12, width: 120, height: 24, rx: 6, class: "box" }, staticG);
          E("path", { d: cubD([54, 150, 120, CY(i)]), class: "wire dim" }, staticG);
        }
        E("text", { x: 180, y: 22, class: "mid xs mut", text: "hàng đợi riêng của từng shard" }, staticG);
      }
    }
    const svcTime = () => SVC * (0.6 + 0.8 * Math.random());
    function arrive(aware, hot) {
      const owner = hot && Math.random() < 0.4 ? 0 : Math.floor(Math.random() * NC);
      const r = { t0: now, id: ++seq, owner };
      if (mode === "pool") { r.work = svcTime() * 1.1; r.crit = r.work * 0.15; gq.push(r); }
      else {
        r.work = svcTime();
        const at = aware ? owner : Math.floor(Math.random() * NC);
        if (at !== owner) cores[at].q.push({ fwd: true, work: 0.03, r });
        else cores[owner].q.push(r);
      }
      if (r.id % 6 === 0) fly.add([54, 150, mode === "pool" ? 92 : 120, mode === "pool" ? 150 : CY(owner)], 0.35, "var(--c2)", null, 3);
    }
    function finish(r) {
      const L = now - r.t0; lat.push(L); if (lat.length > 1500) lat.shift();
      doneWin.push(now); nDone++;
      if (r.id % 3 === 0) { scatter.push({ t: now, L, id: r.id }); if (scatter.length > 360) scatter.shift(); }
    }
    function step(aware, hot, gcOn) {
      now += H;
      nextArr -= H;
      const lam = load / 100 * CAP;
      while (nextArr <= 0) { arrive(aware, hot); nextArr += -Math.log(1 - Math.random()) / lam; }
      if (mode === "pool") {
        if (gcOn) { nextGC -= H; if (nextGC <= 0 && gcLeft <= 0) { gcLeft = 15 + Math.random() * 20; nextGC = 200 + Math.random() * 200; } }
        if (gcLeft > 0) { gcLeft -= H; return; }
        cores.forEach((co, i) => {
          if (!co.job && gq.length) co.job = gq.shift();
          const j = co.job; if (!j) return;
          if (j.work <= j.crit) { // đoạn găng: cần khoá chung
            if (lock !== -1 && lock !== i) return;
            lock = i;
          }
          j.work -= H;
          if (j.work <= 0) { if (lock === i) lock = -1; co.job = null; finish(j); }
        });
      } else {
        cores.forEach((co, i) => {
          if (!co.job && co.q.length) co.job = co.q.shift();
          const j = co.job; if (!j) return;
          j.work -= H;
          if (j.work <= 0) {
            co.job = null;
            if (j.fwd) cores[j.r.owner].q.push(j.r); else finish(j);
          }
        });
      }
    }
    const pct = (arr, p) => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
    mode = c.seg("mode", v => { mode = v; reset(); })();
    load = c.range("load", v => v + "%", v => { load = v; })();
    const gc = c.check("gc", () => { lat = []; }), aware = c.check("aware", () => { lat = []; }), hot = c.check("hot", () => { lat = []; });
    reset();
    loop(svg, dt => {
      const n = Math.round(dt * SPEED / H);
      for (let k = 0; k < n; k++) step(aware(), hot(), gc());
      // hàng đợi
      const qlen = i => mode === "pool" ? 0 : cores[i].q.length + (cores[i].job ? 1 : 0);
      if (mode === "pool") {
        const L = gq.length;
        for (let k = 0; k < 24; k++) A(ui.get("g" + k, "rect", { width: 8, height: 12, rx: 2 }), { x: 98 + (k % 12) * 9.3, y: k < 12 ? 134 : 152, class: k < L ? "f2" : "hidden" });
        A(ui.get("gl", "text", { class: "mid xs mut" }), { x: 152, y: 192, text: L > 24 ? `${L} đang chờ` : "" });
        A(ui.get("lock", "text", { class: "mid sm" }), { x: CX + CW + 18, y: lock >= 0 ? CY(lock) : -20, text: "🔒" });
        A(ui.get("gc", "rect", { rx: 10, style: "fill:var(--red);opacity:.88" }), { x: gcLeft > 0 ? CX - 10 : -999, y: 20, width: CW + 20, height: 200 });
        A(ui.get("gct", "text", { class: "inv mid sm b" }), { x: CX + CW / 2, y: gcLeft > 0 ? 120 : -50, text: "GC: dừng thế giới" });
      } else {
        for (let i = 0; i < NC; i++) {
          const L = qlen(i);
          for (let k = 0; k < 12; k++) A(ui.get(`s${i}-${k}`, "rect", { width: 7, height: 12, rx: 2 }), { x: 124 + k * 9.3, y: CY(i) - 6, class: k < L ? "f2" : "hidden" });
          A(ui.get("sl" + i, "text", { class: "xs mut" }), { x: 124, y: CY(i) + 22, text: L > 12 ? `${L} đang chờ` : "" });
        }
      }
      for (let i = 0; i < NC; i++) {
        const busy = !!cores[i].job && !(mode === "pool" && gcLeft > 0);
        const waiting = mode === "pool" && cores[i].job && cores[i].job.work <= cores[i].job.crit && lock !== i;
        A(ui.get("b" + i, "rect", { height: 5, rx: 2 }), { x: CX + 8, y: CY(i) + 8, width: busy ? CW - 16 : 0, class: waiting ? "fr" : "f3" });
      }
      // đồ thị độ trễ
      const tMax = now, span = scatter.length ? Math.max(5, now - scatter[0].t) : 30;
      scatter.forEach(p => {
        const x = PX + PW - (tMax - p.t) / span * PW;
        if (x < PX) return;
        A(pts.get(p.id, "circle", { r: 2.2 }), { cx: x.toFixed(1), cy: yOf(p.L).toFixed(1), class: p.L > 5 ? "fr" : "f1" });
      });
      pts.sweep();
      const p50 = pct(lat, 0.5), p99 = pct(lat, 0.99), p999 = pct(lat, 0.999);
      [["p50", p50, "var(--c3)"], ["p99", p99, "var(--c2)"]].forEach(([nm, v, col]) => {
        A(ui.get("l" + nm, "line", { "stroke-width": 1.5, "stroke-dasharray": "5 3" }), { x1: PX, x2: PX + PW, y1: yOf(v), y2: yOf(v), style: `stroke:${col}` });
        A(ui.get("t" + nm, "text", { class: "xs b" }), { x: PX + PW + 4, y: yOf(v), "dominant-baseline": "central", text: nm, style: `fill:${col}` });
      });
      ui.sweep(); fly.step(dt);
      tStat -= dt;
      if (tStat <= 0 && lat.length > 50) {
        tStat = 0.4;
        doneWin = doneWin.filter(x => x > now - 200);
        const thr = doneWin.length / Math.min(200, now);
        const maxQ = mode === "pool" ? gq.length : Math.max(...cores.map((_, i) => qlen(i)));
        const f = v => v < 10 ? v.toFixed(2) : v.toFixed(0);
        stats.innerHTML = `<span>thông lượng <b>${thr.toFixed(1)}</b> req/ms</span><span>p50 <b class="c3">${f(p50)}</b> ms</span><span>p99 <b class="c2">${f(p99)}</b> ms</span><span>p999 <b class="r">${f(p999)}</b> ms</span><span>hàng đợi dài nhất <b>${maxQ}</b></span>`;
        let m;
        if (mode === "pool") m = gc() ? "Mỗi lần GC dừng thế giới, mọi lõi đứng yên, request dồn lại thành các cột chấm đỏ: p50 vẫn đẹp nhưng p99 và p999 vọt lên. Tắt GC đi thì còn lại tranh chấp khoá (lõi tô đỏ là đang chờ khoá) và chi phí chuyển ngữ cảnh, tăng mạnh khi tải cao." : "Không có GC thì một hàng đợi chung xếp hàng còn hiệu quả hơn bốn hàng đợi riêng. Cái giá nằm ở chỗ khác: mỗi request tốn thêm CPU cho chuyển ngữ cảnh, và các luồng tranh nhau một khoá chung (vạch đỏ dưới lõi là đang chờ khoá). Máy càng nhiều lõi, tranh chấp càng nặng; kéo tải lên trên 85% để thấy hàng đợi chung phình ra.";
        else if (hot()) m = "Partition nóng: 40% request thuộc về shard 0. Ba lõi kia rảnh nhưng không giúp được, vì shard 0 sở hữu dữ liệu đó. Đây là lý do partition nóng nguy hiểm với ScyllaDB hơn với một hệ thread pool. Cách chữa nằm ở mô hình dữ liệu (mục 4).";
        else if (!aware()) m = "Driver không biết shard: 3/4 request rơi vào lõi sai, phải tốn một bước chuyển tin nhắn sang lõi đúng. Vẫn không có khoá, nhưng mỗi request tốn thêm CPU và thêm chút độ trễ.";
        else m = "Mỗi lõi xử lý phần dữ liệu của mình, không khoá, không GC. Độ trễ chỉ phụ thuộc vào hàng đợi của chính lõi đó, nên p99 nằm sát p50 cho tới khi tải gần 100%.";
        msgEl.textContent = m;
      }
    });
  }

  /* ======================================================
     Chọn partition key: partition lớn và partition nóng
     ====================================================== */
  function modelWidget() {
    const root = document.getElementById("w-model"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const NCH = 40, PERDAY = 300000, REG = ["asia", "europe", "america", "africa", "oceania"], SALT = 8, THR = 100000;
    const wRaw = Array.from({ length: NCH }, (_, i) => 1 / Math.pow(i + 1, 1.1)), WS = wRaw.reduce((a, b) => a + b, 0);
    const W = wRaw.map(w => w / WS);
    const RING = makeRing(6, 16);
    const nodeOf = key => walkReplicas(RING, ringIdx(RING, tokenOf(key)), 3).map(r => r.node);
    const cache = new Map();
    const nodesFor = key => { let v = cache.get(key); if (!v) { v = nodeOf(key); cache.set(key, v); } return v; };
    const BX = 30, BW = 330, NX = 430, NW = 300;
    E("text", { x: BX, y: 20, class: "b sm", text: "12 partition lớn nhất (số hàng)" }, svg);
    E("text", { x: NX, y: 20, class: "b sm", text: "Tải ghi hôm nay trên 6 node (RF = 3)" }, svg);
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let pk, days, load = [0, 0, 0, 0, 0, 0], tf = 0;
    const fmtK = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + " tr" : n >= 1e3 ? Math.round(n / 1e3) + " k" : Math.round(n) + "";
    function compute() {
      const parts = []; // {name, rows, rate(today), key}
      if (pk === "region") {
        REG.forEach((r, ri) => {
          let w = 0; for (let i = ri; i < NCH; i += REG.length) w += W[i];
          parts.push({ name: `(${r})`, rows: w * PERDAY * days, rate: w * PERDAY, key: "r:" + r });
        });
      } else if (pk === "chan") {
        W.forEach((w, i) => parts.push({ name: `(kênh ${i + 1})`, rows: w * PERDAY * days, rate: w * PERDAY, key: "c:" + i }));
      } else if (pk === "day") {
        W.forEach((w, i) => parts.push({ name: `(kênh ${i + 1}, hôm nay)`, rows: w * PERDAY, rate: w * PERDAY, key: `c:${i}:d:${days}` }));
      } else {
        W.forEach((w, i) => { for (let b = 0; b < SALT; b++) parts.push({ name: `(kênh ${i + 1}, hôm nay, ${b})`, rows: w * PERDAY / SALT, rate: w * PERDAY / SALT, key: `c:${i}:d:${days}:b:${b}` }); });
      }
      const nParts = pk === "region" ? REG.length : pk === "chan" ? NCH : pk === "day" ? NCH * days : NCH * days * SALT;
      load = [0, 0, 0, 0, 0, 0];
      parts.forEach(p => nodesFor(p.key).forEach(n => { load[n] += p.rate; }));
      parts.sort((a, b) => b.rows - a.rows);
      return { parts, nParts };
    }
    function draw() {
      const { parts, nParts } = compute();
      const top = parts.slice(0, 12), maxR = Math.max(THR * 1.3, top[0].rows);
      const sx = v => BW * Math.log10(1 + v) / Math.log10(1 + maxR);
      for (let i = 0; i < 12; i++) {
        const p = top[i], y = 34 + i * 20;
        A(ui.get("pb" + i, "rect", { height: 14, rx: 3 }), { x: BX, y, width: p ? Math.max(2, sx(p.rows)).toFixed(1) : 0, class: p && p.rows > THR ? "fr" : "f2" });
        A(ui.get("pt" + i, "text", { class: "xs" }), { x: BX + 4, y: y + 11, text: p ? `${p.name} · ${fmtK(p.rows)}` : "", class: p && sx(p.rows) > 160 ? "xs inv" : "xs" });
        if (p && sx(p.rows) <= 160) A(ui.get("pt" + i, "text"), { x: BX + sx(p.rows) + 4 });
      }
      const tx = BX + sx(THR);
      A(ui.get("thr", "line", { "stroke-dasharray": "4 3", "stroke-width": 1.5, style: "stroke:var(--red)" }), { x1: tx, x2: tx, y1: 28, y2: 276 });
      A(ui.get("thrt", "text", { class: "xs", style: "fill:var(--red)" }), { x: tx + 4, y: 288, text: "ngưỡng minh hoạ 100 k hàng (thang log)" });
      const avg = load.reduce((a, b) => a + b, 0) / 6, mx = Math.max(...load);
      for (let n = 0; n < 6; n++) {
        const y = 40 + n * 38, w = NW * load[n] / Math.max(mx, 1);
        A(ui.get("nr" + n, "rect", { x: NX + 34, height: 22, rx: 4 }), { y, width: Math.max(2, w).toFixed(1), class: load[n] > 1.5 * avg ? "fr" : "f4" });
        A(ui.get("nt" + n, "text", { class: "sm b", x: NX }), { y: y + 15, text: "N" + (n + 1) });
        A(ui.get("nv" + n, "text", { class: "xs mut" }), { x: NX + 40 + Math.max(2, w), y: y + 15, text: `${Math.round(load[n] / avg * 100)}%`, class: w > NW - 50 ? "xs inv" : "xs mut" });
        if (w > NW - 50) A(ui.get("nv" + n, "text"), { x: NX + 34 + w - 40 });
      }
      A(ui.get("avgl", "line", { "stroke-dasharray": "3 3", class: "wire" }), { x1: NX + 34 + NW * avg / mx, x2: NX + 34 + NW * avg / mx, y1: 34, y2: 266 });
      A(ui.get("avgt", "text", { class: "xs mut mid" }), { x: NX + 34 + NW * avg / mx, y: 280, text: "trung bình" });
      ui.sweep();
      const hotShare = parts.reduce((m, p) => Math.max(m, p.rate), 0) / PERDAY * 100;
      const fan = pk === "salt" ? SALT : 1;
      const desc = {
        region: "Chỉ có 5 partition cho cả hệ thống. Phần lớn tin nhắn dồn vào vài partition khổng lồ nằm trên đúng 3 node, các node khác gần như rảnh. Muốn đọc tin của một kênh lại phải lọc cả vùng (ALLOW FILTERING). Đây là lỗi “khoá ít giá trị”.",
        chan: "Phân bố tốt hơn, đọc một kênh chỉ cần một partition. Nhưng partition của kênh lớn không có giới hạn: kéo số ngày lên và xem nó vượt ngưỡng ra sao. Kênh lớn nhất cũng là partition nóng.",
        day: "Bucket theo ngày giữ mỗi partition có kích thước giới hạn, bất kể đã chạy bao lâu. Nhưng hôm nay kênh lớn nhất vẫn là một partition, nên tải ghi của nó vẫn dồn vào 3 node.",
        salt: `Thêm bucket 0…${SALT - 1} (chọn ngẫu nhiên hoặc theo băm khi ghi) chia partition nóng thành ${SALT} mảnh nằm trên các node khác nhau. Cái giá: đọc “tin mới nhất của kênh” phải hỏi ${SALT} partition rồi gộp lại. Chỉ nên làm thế cho những kênh thật sự lớn.`,
      }[pk];
      out.innerHTML = `<div class="stats"><span>số partition <b>${fmt(nParts)}</b></span><span>partition lớn nhất <b class="${top[0].rows > THR ? "r" : "c3"}">${fmt(top[0].rows)}</b> hàng</span><span>partition nóng nhất nhận <b>${hotShare.toFixed(1)}%</b> lượt ghi</span><span>node tải cao nhất <b class="${mx > 1.5 * avg ? "r" : "c3"}">${(mx / avg).toFixed(2)}×</b> trung bình</span><span>đọc 50 tin mới nhất của một kênh: <b>${pk === "region" ? "quét cả vùng" : fan + " partition"}</b></span></div><div class="small" style="margin-top:6px">${desc}</div>`;
    }
    pk = c.seg("pk", v => { pk = v; draw(); })();
    days = c.range("days", v => v + " ngày", v => { days = v; draw(); })();
    draw();
    loop(svg, dt => {
      tf -= dt;
      if (tf <= 0) {
        tf = 0.07;
        const tot = load.reduce((a, b) => a + b, 0);
        let r = Math.random() * tot, n = 0; while (n < 5 && r > load[n]) { r -= load[n]; n++; }
        fly.add([NX - 50, 160, NX + 30, 51 + n * 38], 0.5, "var(--c2)", null, 3);
      }
      fly.step(dt);
    });
  }

  /* ======================================================
     Token ring: Murmur3 → token → replica; vnodes và tablets
     ====================================================== */
  function ringWidget() {
    const root = document.getElementById("w-ring"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CX = 170, CY = 168, R = 120, TAB = 16, PX = 380;
    const arcsG = E("g", {}, svg), tickG = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), kp = new Pool(E("g", {}, svg));
    E("text", { x: CX, y: CY - 8, class: "mid mut sm", text: "vòng token" }, svg);
    E("text", { x: CX, y: CY + 10, class: "mid mut xs mono", text: "−2⁶³ ↻ 2⁶³−1" }, svg);
    const head = E("text", { x: PX, y: 22, class: "b sm" }, svg);
    let N = 5, vn, rf, mode, key = "user-42", ring, tablets, note = "", flashKey = 0;
    function initTablets() {
      tablets = Array.from({ length: TAB }, () => []);
      const cnt = new Array(N).fill(0);
      for (let i = 0; i < TAB; i++) for (let j = 0; j < rf; j++) {
        let best = -1;
        for (let k = 0; k < N; k++) { const n = (i + j + k) % N; if (tablets[i].includes(n)) continue; if (best < 0 || cnt[n] < cnt[best]) best = n; }
        tablets[i].push(best); cnt[best]++;
      }
    }
    const tabCount = () => { const cnt = new Array(N).fill(0); tablets.forEach(t => t.forEach(n => cnt[n]++)); return cnt; };
    function share() { // tỉ lệ vòng mà mỗi node là replica chính
      const s = new Array(N).fill(0);
      ranges(ring).forEach(r => { s[ring[r.i].node] += r.f1 - r.f0; });
      return s;
    }
    function build() {
      arcsG.innerHTML = ""; tickG.innerHTML = "";
      if (mode === "vnode") {
        const rs = ranges(ring);
        rs.forEach(r => {
          const reps = walkReplicas(ring, r.i, rf);
          reps.forEach((rep, j) => {
            const rr = R - j * 11;
            const d = r.f0 < 0 ? arcD(CX, CY, rr, r.f0 + 1, 1) + " " + arcD(CX, CY, rr, 0, r.f1) : arcD(CX, CY, rr, r.f0, r.f1);
            E("path", { d, style: `fill:none;stroke:${NODEC[rep.node]};stroke-width:9;opacity:${j ? 0.55 : 0.95}` }, arcsG);
          });
        });
        ring.forEach(e => {
          const [x, y] = onCircle(CX, CY, R + 9, e.f), [x2, y2] = onCircle(CX, CY, R - (rf - 1) * 11 - 6, e.f);
          E("line", { x1: x, y1: y, x2, y2, style: "stroke:var(--paper);stroke-width:1.6" }, tickG);
          E("circle", { cx: x, cy: y, r: vn === 1 ? 10 : 3.2, style: `fill:${NODEC[e.node]}` }, tickG);
          if (vn === 1) E("text", { x, y, class: "inv mid xs b", text: "N" + (e.node + 1) }, tickG);
        });
      } else {
        tablets.forEach((reps, i) => {
          reps.forEach((n, j) => E("path", { d: arcD(CX, CY, R - j * 11, i / TAB + 0.002, (i + 1) / TAB - 0.002), style: `fill:none;stroke:${NODEC[n]};stroke-width:9;opacity:${j ? 0.55 : 0.95}` }, arcsG));
          const [x, y] = onCircle(CX, CY, R + 14, (i + 0.5) / TAB);
          E("text", { x, y, class: "mid xs mut", text: "t" + i }, tickG);
        });
      }
      // bảng phải
      A(head, { text: mode === "vnode" ? `Tỉ lệ vòng mỗi node là replica chính (${N} node × ${vn} token)` : `Số replica tablet mỗi node giữ (${TAB} tablet × RF ${rf})` });
      const vals = mode === "vnode" ? share().map(v => v * 100) : tabCount();
      const mx = Math.max(...vals);
      for (let n = 0; n < 9; n++) {
        const y = 36 + n * 22, on = n < N;
        A(ui.get("nc" + n, "circle", { r: 7 }), { cx: PX + 8, cy: y + 7, style: on ? `fill:${NODEC[n]}` : "display:none" });
        A(ui.get("nn" + n, "text", { class: "xs b" }), { x: PX + 20, y: y + 11, text: on ? "N" + (n + 1) : "" });
        A(ui.get("nb" + n, "rect", { height: 13, rx: 3 }), { x: PX + 46, y: y + 1, width: on ? Math.max(2, 230 * vals[n] / mx).toFixed(1) : 0, style: on ? `fill:${NODEC[n]};opacity:.8` : "" });
        A(ui.get("nv" + n, "text", { class: "xs mono" }), { x: PX + 52 + (on ? 230 * vals[n] / mx : 0), y: y + 11, text: on ? (mode === "vnode" ? vals[n].toFixed(1) + "%" : vals[n] + " tablet") : "" });
      }
      ui.sweep();
      hashKey();
    }
    function hashKey() {
      const t = tokenOf(key), f = fracOf(t);
      let reps, where;
      if (mode === "vnode") {
        const i = ringIdx(ring, t);
        reps = walkReplicas(ring, i, rf).map(r => r.node);
        where = `token đầu tiên ≥ token của khoá thuộc <b>N${ring[i].node + 1}</b>, đi tiếp theo chiều kim đồng hồ để lấy ${rf} node khác nhau`;
        const f1 = f + ((ring[i].f - f + 1) % 1);
        A(kp.get("karc", "path", {}), { d: arcD(CX, CY, R + 20, f, Math.max(f + 0.002, f1)), style: "fill:none;stroke:var(--c2);stroke-width:4;stroke-linecap:round" });
      } else {
        const ti = Math.min(TAB - 1, Math.floor(f * TAB));
        reps = tablets[ti];
        where = `token rơi vào <b>tablet t${ti}</b> (đoạn thứ ${ti + 1}/${TAB} của vòng); replica lấy thẳng từ bảng metadata của tablet`;
        A(kp.get("karc", "path", {}), { d: arcD(CX, CY, R + 20, ti / TAB, (ti + 1) / TAB), style: "fill:none;stroke:var(--c2);stroke-width:4;stroke-linecap:round" });
      }
      const [kx, ky] = onCircle(CX, CY, R + 20, f);
      A(kp.get("kl", "line", { class: "wire", style: "stroke:var(--c2)" }), { x1: CX, y1: CY, x2: kx, y2: ky });
      A(kp.get("kdot", "circle", { r: 7, class: "f2" }), { cx: kx.toFixed(1), cy: ky.toFixed(1) });
      flashKey = 1;
      out.innerHTML = `<div class="mono">Murmur3("${key.replace(/</g, "&lt;")}") → token = <b class="c2">${fmtTok(t)}</b> (vị trí ${(f * 100).toFixed(2)}% vòng)</div>
        <div class="small">${where}: replica ${reps.map(n => `<b style="color:${NODEC[n]}">N${n + 1}</b>`).join(", ")}.</div>
        ${note ? `<div class="small" style="margin-top:4px">${note}</div>` : ""}`;
    }
    function addNode(delta) {
      const N2 = N + delta; if (N2 < 3 || N2 > 8) return;
      if (mode === "vnode") {
        const old = ring, newRing = makeRing(N2, vn);
        if (delta > 0) {
          const from = new Array(N2).fill(0), nn = N2 - 1; let tot = 0;
          newRing.forEach((e, i) => {
            if (e.node !== nn) return;
            const prev = newRing[(i - 1 + newRing.length) % newRing.length], len = (e.f - prev.f + 1) % 1 || 1;
            let j = i; do { j = (j + 1) % newRing.length; } while (newRing[j].node === nn && j !== i);
            from[newRing[j].node] += len; tot += len;
          });
          const src = from.map((v, n) => [v, n]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]);
          note = `➕ N${N2} nhận <b>${(tot * 100).toFixed(1)}%</b> vòng, lấy từ <b>${src.length}</b> node: ${src.map(([v, n]) => `N${n + 1} (${(v * 100).toFixed(1)}%)`).join(", ")}. ${vn === 1 ? "Chỉ một node hàng xóm phải gánh việc streaming." : "Việc streaming được chia cho nhiều node."}`;
        } else {
          const gone = N2; const to = new Array(N).fill(0);
          old.forEach((e, i) => {
            if (e.node !== gone) return;
            const prev = old[(i - 1 + old.length) % old.length], len = (e.f - prev.f + 1) % 1 || 1;
            let j = i; do { j = (j + 1) % old.length; } while (old[j].node === gone && j !== i);
            to[old[j].node] += len;
          });
          const dst = to.map((v, n) => [v, n]).filter(x => x[0] > 0);
          note = `➖ N${N} rời cluster, phần vòng của nó chuyển cho ${dst.map(([v, n]) => `N${n + 1} (${(v * 100).toFixed(1)}%)`).join(", ")}.`;
        }
        N = N2; ring = newRing;
      } else {
        let moves = 0;
        if (delta > 0) {
          const nn = N2 - 1; N = N2;
          const target = Math.floor(TAB * rf / N);
          let cnt = tabCount();
          while (cnt[nn] < target) {
            let src = -1; cnt.forEach((v, n) => { if (n !== nn && (src < 0 || v > cnt[src])) src = n; });
            const ti = tablets.findIndex(t => t.includes(src) && !t.includes(nn));
            if (ti < 0) break;
            tablets[ti][tablets[ti].indexOf(src)] = nn; moves++; cnt = tabCount();
          }
          note = `➕ Bộ cân bằng tải chuyển <b>${moves}</b> replica tablet sang N${N}, mỗi lần một tablet trọn vẹn, nhiều tablet có thể di chuyển song song. Số tablet mỗi node bây giờ gần như bằng nhau.`;
        } else {
          const gone = N - 1;
          tablets.forEach(t => {
            const k = t.indexOf(gone); if (k < 0) return;
            const cnt = tabCount(); let best = -1;
            for (let n = 0; n < gone; n++) if (!t.includes(n) && (best < 0 || cnt[n] < cnt[best])) best = n;
            t[k] = best; moves++;
          });
          N = N2;
          note = `➖ ${moves} replica tablet của N${gone + 1} được chuyển cho các node đang ít tablet nhất.`;
        }
      }
      build();
    }
    const keyIn = c.q('input[data-k="key"]');
    c.btn("hash", () => { key = keyIn.value; note = ""; hashKey(); });
    keyIn.addEventListener("keydown", e => { if (e.key === "Enter") { key = keyIn.value; note = ""; hashKey(); } });
    rf = c.range("rf", null, v => { rf = v; if (mode === "tablet") initTablets(); note = ""; build(); })();
    vn = +c.seg("vn", v => { vn = +v; ring = makeRing(N, vn); note = ""; build(); })();
    mode = c.seg("mode", v => { mode = v; if (mode === "tablet") initTablets(); note = ""; build(); })();
    c.btn("add", () => addNode(1)); c.btn("rm", () => addNode(-1));
    ring = makeRing(N, vn);
    build();
    loop(svg, dt => {
      flashKey = Math.max(0, flashKey - dt * 0.8);
      const kd = kp.get("kdot", "circle");
      A(kp.get("kring", "circle", { fill: "none", "stroke-width": 2, style: "stroke:var(--c2)" }), { cx: kd.getAttribute("cx"), cy: kd.getAttribute("cy"), r: (7 + (1 - flashKey) * 14).toFixed(1), opacity: flashKey.toFixed(2) });
    });
  }

  /* ======================================================
     Tunable consistency
     ====================================================== */
  function consistency() {
    const root = document.getElementById("w-cl"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), log = evlog(root.querySelector(".evlog"));
    const NM = "ABCDE", CO = [230, 150], CL = [44, 150], RX = 540;
    const need = (lv, rf) => lv === "one" ? 1 : lv === "all" ? rf : Math.floor(rf / 2) + 1;
    E("circle", { cx: CL[0], cy: CL[1], r: 22, class: "f1" }, svg);
    E("text", { x: CL[0], y: CL[1], class: "inv mid xs b", text: "client" }, svg);
    E("path", { d: cubD([CL[0] + 22, CL[1], CO[0] - 60, CO[1]]), class: "wire" }, svg);
    E("rect", { x: CO[0] - 60, y: CO[1] - 26, width: 120, height: 52, rx: 10, class: "box" }, svg);
    E("rect", { x: CO[0] - 60, y: CO[1] - 26, width: 6, height: 52, rx: 3, class: "f4" }, svg);
    E("text", { x: CO[0], y: CO[1] - 8, class: "mid b sm", text: "coordinator" }, svg);
    const hintT = E("text", { x: CO[0], y: CO[1] + 12, class: "mid xs mut" }, svg);
    const wireG = E("g", {}, svg), repG = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let rf, W, R, hints, reps, latest, ver, hq, cnt;
    const yOf = i => CO[1] + (i - (rf - 1) / 2) * 52;
    function reset() {
      reps = Array.from({ length: rf }, (_, i) => ({ name: NM[i], up: true, v: 0, flash: 0 }));
      latest = 0; ver = 0; hq = {}; cnt = { w: 0, wf: 0, r: 0, rf: 0, stale: 0 };
      wireG.innerHTML = ""; repG.innerHTML = ""; fly.clear();
      reps.forEach((r, i) => {
        E("path", { d: cubD([CO[0] + 60, CO[1], RX - 70, yOf(i)]), class: "wire dim" }, wireG);
        const g = E("g", { style: "cursor:pointer" }, repG);
        g.addEventListener("click", () => toggle(i));
        r.g = g;
      });
      root.querySelector(".evlog").innerHTML = "";
      log(`RF = ${rf}. Bấm vào replica để làm sập hoặc bật lại.`, "info");
    }
    const live = () => reps.filter(r => r.up);
    function toggle(i) {
      const r = reps[i]; r.up = !r.up;
      if (!r.up) { log(`💥 Replica ${r.name} sập.`, "bad"); return; }
      const pend = hq[r.name] || [];
      if (pend.length) {
        const mx = Math.max(...pend); delete hq[r.name];
        fly.add([CO[0] + 60, CO[1], RX - 70, yOf(i)], 0.7, "var(--gold)", () => { r.v = Math.max(r.v, mx); r.flash = 1; });
        log(`↻ ${r.name} sống lại, coordinator phát ${pend.length} hint → ${r.name} lên v${mx}.`, "good");
      } else log(`↻ ${r.name} sống lại, đang giữ v${r.v}${r.v < latest ? ` (cũ, mới nhất là v${latest})` : ""}.`, r.v < latest ? "bad" : "good");
    }
    function write() {
      const L = live();
      fly.add([CL[0] + 22, CL[1], CO[0] - 60, CO[1]], 0.35, "var(--c1)");
      if (L.length < W) { cnt.wf++; log(`✎ Ghi CL=${W === 1 ? "ONE" : W === rf ? "ALL" : "QUORUM"}: cần ${W} replica sống, chỉ có ${L.length} → Unavailable, không ghi gì.`, "bad"); return; }
      ver++; latest = ver; cnt.w++;
      const v = ver;
      reps.forEach((r, i) => {
        if (r.up) { fly.add([CO[0] + 60, CO[1], RX - 70, yOf(i)], 0.6, "var(--c2)", () => { r.v = Math.max(r.v, v); r.flash = 1; }); }
        else {
          fly.add([CO[0] + 60, CO[1], RX - 70, yOf(i)], 0.6, "var(--red)", null, 4);
          if (hints) (hq[r.name] = hq[r.name] || []).push(v);
        }
      });
      const missed = reps.filter(r => !r.up).map(r => r.name);
      log(`✎ Ghi v${v}: ${L.length} replica nhận, chờ ${W} ack → thành công.${missed.length ? ` ${missed.join(", ")} bỏ lỡ${hints ? " (coordinator giữ hint)" : ""}.` : ""}`, "good");
    }
    function read() {
      const L = live();
      fly.add([CL[0] + 22, CL[1], CO[0] - 60, CO[1]], 0.35, "var(--c1)");
      if (L.length < R) { cnt.rf++; log(`👁 Đọc: cần ${R} replica sống, chỉ có ${L.length} → Unavailable.`, "bad"); return; }
      const pickd = [...L].sort(() => Math.random() - 0.5).slice(0, R);
      const mx = Math.max(...pickd.map(r => r.v)), mismatch = pickd.some(r => r.v !== mx);
      cnt.r++;
      pickd.forEach(r => { const i = reps.indexOf(r); fly.add([CO[0] + 60, CO[1], RX - 70, yOf(i)], 0.5, "var(--c1)", null, 4); });
      let msg = `👁 Đọc từ ${pickd.map(r => r.name + "=v" + r.v).join(", ")} → trả về v${mx}`;
      if (mx < latest) { cnt.stale++; msg += ` ⚠ CŨ (mới nhất đã ghi thành công: v${latest})`; }
      if (mismatch) { pickd.forEach(r => { if (r.v < mx) { r.v = mx; r.flash = 1; } }); msg += ". Lệch nhau → read repair."; }
      log(msg, mx < latest ? "bad" : "good");
    }
    function stress() {
      // hint chỉ được giữ tối đa 30 thao tác (thu nhỏ của max_hint_window) và tới nơi sau 3 thao tác
      const rs = reps.map(() => ({ up: true, v: 0, since: 0 })), hq2 = rs.map(() => 0), due = rs.map(() => null);
      let lat = 0, v = 0, wOk = 0, wUn = 0, rOk = 0, rUn = 0, st = 0;
      for (let k = 0; k < 1000; k++) {
        due.forEach((d, i) => { if (d && d.at <= k) { if (rs[i].up) rs[i].v = Math.max(rs[i].v, d.v); due[i] = null; } });
        const x = Math.random();
        if (x < 0.15) {
          const i = Math.floor(Math.random() * rf); rs[i].up = !rs[i].up;
          if (!rs[i].up) rs[i].since = k;
          else { if (hq2[i] && k - rs[i].since <= 30) due[i] = { at: k + 3, v: hq2[i] }; hq2[i] = 0; }
        } else if (x < 0.575) {
          const L = rs.filter(r => r.up); if (L.length < W) { wUn++; continue; }
          v++; lat = v; wOk++;
          rs.forEach((r, i) => { if (r.up) r.v = v; else if (hints) hq2[i] = v; });
        } else {
          const L = rs.filter(r => r.up); if (L.length < R) { rUn++; continue; }
          const p = [...L].sort(() => Math.random() - 0.5).slice(0, R), mx = Math.max(...p.map(r => r.v));
          rOk++; if (mx < lat) st++;
          p.forEach(r => { r.v = mx; });
        }
      }
      log(`🎲 1000 thao tác (15% là sập/bật replica${hints ? ", hint giữ tối đa 30 thao tác, tới nơi sau 3" : ""}): ghi lỗi ${wUn}/${wOk + wUn}, đọc lỗi ${rUn}/${rOk + rUn}, đọc CŨ ${st}/${rOk} (${rOk ? (st / rOk * 100).toFixed(1) : 0}%).`, st ? "bad" : "good");
    }
    function upd() {
      W = need(wl(), rf); R = need(rl(), rf);
      const ok = R + W > rf;
      stats.innerHTML = `<span>W = <b>${W}</b></span><span>R = <b>${R}</b></span><span>R + W = <b class="${ok ? "c3" : "r"}">${R + W} ${ok ? ">" : "≤"} RF = ${rf}</b></span><span>chịu được khi ghi: <b>${rf - W}</b> replica chết</span><span>khi đọc: <b>${rf - R}</b></span><span>đọc cũ <b class="${cnt.stale ? "r" : ""}">${cnt.stale}</b>/${cnt.r}</span>`;
    }
    const wl = c.seg("w", upd), rl = c.seg("r", upd);
    rf = c.range("rf", null, v => { rf = v; reset(); upd(); })();
    hints = c.check("hints", v => { hints = v; })();
    c.btn("write", () => { write(); upd(); }); c.btn("read", () => { read(); upd(); });
    c.btn("stress", stress); c.btn("reset", () => { reset(); upd(); });
    reset(); upd();
    loop(svg, dt => {
      reps.forEach((r, i) => {
        r.flash = Math.max(0, r.flash - dt * 1.5);
        const g = r.g, y = yOf(i);
        if (!g.firstChild) {
          E("rect", { width: 150, height: 40, rx: 9 }, g);
          E("text", { x: 14, y: 20, class: "b", "dominant-baseline": "central" }, g);
          E("text", { x: 34, y: 20, class: "xs", "dominant-baseline": "central" }, g);
          E("rect", { x: 104, y: 8, width: 38, height: 24, rx: 6 }, g);
          E("text", { x: 123, y: 20, class: "mid sm b mono" }, g);
        }
        const [box, nm, st, chip, vt] = g.children;
        A(g, { transform: `translate(${RX - 70},${y - 20})` });
        A(box, { class: r.up ? "box" : "box2", style: r.up ? `stroke:var(--c4);stroke-width:${1.2 + r.flash * 2}` : "stroke:var(--red);stroke-dasharray:4 3" });
        A(nm, { text: r.name, style: r.up ? "fill:var(--c4)" : "fill:var(--red)" });
        A(st, { text: r.up ? "sống" : "✕ sập", style: r.up ? "fill:var(--muted)" : "fill:var(--red)" });
        A(chip, { class: r.v < latest ? "fr" : "f3", style: `opacity:${r.up ? 1 : 0.45}` });
        A(vt, { text: "v" + r.v, class: "mid sm b mono inv" });
      });
      const hs = Object.entries(hq).map(([n, a]) => `${n}×${a.length}`);
      A(hintT, { text: hs.length ? "hint: " + hs.join(" ") : (hints ? "không có hint" : "hint: tắt") });
      fly.step(dt);
    });
  }

  /* ======================================================
     Write path: commitlog → memtable → SSTable
     ====================================================== */
  function writePath() {
    const root = document.getElementById("w-write"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), log = evlog(root.querySelector(".evlog"));
    const CAP = 8, MX = 130, MY = 40, MW = 270, MH = 104, SX = 440, CLX = 130, CLY = 186, CLW = 14;
    E("circle", { cx: 40, cy: 92, r: 22, class: "f1" }, svg);
    E("text", { x: 40, y: 92, class: "inv mid xs b", text: "client" }, svg);
    E("path", { d: cubD([62, 92, MX, MY + MH / 2]), class: "wire" }, svg);
    E("path", { d: cubD([62, 92, CLX, CLY + 12]), class: "wire" }, svg);
    E("rect", { x: MX, y: MY, width: MW, height: MH, rx: 10, class: "box" }, svg);
    E("text", { x: MX, y: MY - 10, class: "b sm", text: "memtable · RAM, đã sắp xếp theo khoá" }, svg);
    E("text", { x: SX, y: MY - 10, class: "b sm", text: "SSTable · đĩa, bất biến" }, svg);
    E("text", { x: CLX, y: CLY - 10, class: "b sm", text: "commitlog · đĩa, chỉ ghi thêm" }, svg);
    E("line", { x1: 120, y1: 166, x2: 750, y2: 166, class: "wire dim" }, svg);
    E("text", { x: 750, y: 160, class: "end xs mut", text: "RAM ↑ · đĩa ↓" }, svg);
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let mem, clog, ssts, down, nextId, vers, acked, lostAck, flushes, syncT, pend, writes;
    const SYNC_P = 4.0, SYNC_B = 0.35; // giây thật; periodic tượng trưng cho 10 s
    function reset() {
      mem = new Map(); clog = []; ssts = []; down = false; nextId = 0; vers = {}; acked = 0; lostAck = 0; flushes = 0; syncT = SYNC_P; pend = []; writes = 0;
      root.querySelector(".evlog").innerHTML = ""; fly.clear();
      log("Shard sẵn sàng. commitlog_sync = " + sync() + ".", "info");
    }
    function write() {
      if (down) { log("Node đang sập: client nhận lỗi, driver sẽ gửi sang replica khác.", "bad"); return; }
      const k = "k" + String(1 + Math.floor(Math.random() * 40)).padStart(2, "0");
      const v = (vers[k] = (vers[k] || 0) + 1);
      const e = { id: ++nextId, k, v, synced: false, acked: false };
      clog.push(e); writes++;
      fly.add([62, 92, CLX + Math.min(clog.length, 43) * CLW - 6, CLY + 12], 0.35, "var(--c2)", null, 4);
      fly.add([62, 92, MX + 20, MY + MH / 2], 0.35, "var(--c2)", () => {}, 4);
      mem.set(k, v);
      if (sync() === "periodic") { e.acked = true; acked++; log(`✎ ${k}=v${v}: vào commitlog + memtable → ack ngay (chưa fsync).`); }
      else { pend.push(e); log(`✎ ${k}=v${v}: chờ lần fsync kế tiếp (batch) rồi mới ack.`); }
      if (mem.size >= CAP) flush("memtable đầy");
    }
    function flush(why) {
      if (down || !mem.size) return;
      const keys = [...mem.keys()].sort();
      ssts.push({ id: ++flushes, min: keys[0], max: keys[keys.length - 1], n: keys.length, born: 1 });
      fly.add([MX + MW / 2, MY + MH / 2, SX + Math.min(ssts.length - 1, 4) * 62 + 28, MY + 50], 0.6, "var(--c5)", null, 8);
      const freed = clog.length;
      mem.clear(); clog = []; pend.forEach(e => { e.synced = true; e.acked = true; acked++; }); pend = [];
      log(`⤓ Flush (${why}): ${keys.length} khoá → SSTable #${flushes}. Giải phóng ${freed} mục commitlog.`, "good");
    }
    function fsync() {
      const n = clog.filter(e => !e.synced).length;
      clog.forEach(e => { e.synced = true; });
      if (pend.length) { pend.forEach(e => { e.acked = true; acked++; }); log(`fsync: ack ${pend.length} lượt ghi đang chờ.`, "good"); pend = []; }
      else if (n && sync() === "periodic") log(`fsync định kỳ: ${n} mục commitlog đã nằm chắc trên đĩa.`, "info");
    }
    function crash() {
      if (down) return;
      down = true;
      const lost = clog.filter(e => !e.synced), la = lost.filter(e => e.acked).length;
      lostAck += la;
      clog = clog.filter(e => e.synced);
      const memN = mem.size; mem.clear();
      pend.forEach(e => { e.failed = true; }); const pf = pend.length; pend = [];
      log(`💥 Mất điện: memtable (${memN} khoá) mất theo RAM. ${lost.length} mục commitlog chưa fsync cũng mất${la ? `, trong đó ${la} lượt đã ack cho client!` : "."}${pf ? ` ${pf} lượt đang chờ fsync báo lỗi cho client.` : ""}`, "bad");
    }
    function boot() {
      if (!down) return;
      down = false;
      clog.forEach(e => { if (!mem.has(e.k) || mem.get(e.k) < e.v) mem.set(e.k, e.v); });
      log(`↻ Khởi động: đọc lại ${clog.length} mục commitlog → memtable có lại ${mem.size} khoá. SSTable còn nguyên.`, "good");
    }
    const sync = c.seg("sync", v => log(`commitlog_sync = ${v}${v === "batch" ? ": ack sau khi fsync" : ": ack ngay, fsync định kỳ"}.`, "info"));
    const auto = c.check("auto");
    c.btn("write", write); c.btn("flush", () => flush("bấm tay")); c.btn("crash", crash); c.btn("boot", boot); c.btn("reset", reset);
    reset();
    let ta = 0;
    loop(svg, dt => {
      if (auto() && !down) { ta -= dt; if (ta <= 0) { ta = 0.5; write(); } }
      if (!down) {
        syncT -= dt;
        const per = sync() === "periodic" ? SYNC_P : SYNC_B;
        if (syncT > per) syncT = per;
        if (syncT <= 0) { syncT = per; fsync(); }
      }
      // memtable
      const keys = [...mem.keys()].sort();
      for (let i = 0; i < CAP; i++) {
        const k = keys[i], x = MX + 10 + (i % 4) * 64, y = MY + 14 + Math.floor(i / 4) * 44;
        A(ui.get("m" + i, "rect", { width: 58, height: 34, rx: 6 }), { x, y, class: k ? "f2" : "box2", style: k ? "" : "opacity:.5" });
        A(ui.get("mt" + i, "text", { class: "inv mid xs b mono" }), { x: x + 29, y: y + 17, text: k ? `${k} v${mem.get(k)}` : "" });
      }
      A(ui.get("down", "rect", { rx: 10, style: "fill:var(--red);opacity:.85" }), { x: down ? MX : -9999, y: MY, width: MW, height: MH });
      A(ui.get("downt", "text", { class: "inv mid b" }), { x: MX + MW / 2, y: down ? MY + MH / 2 : -99, text: "RAM trống: node đã sập" });
      A(ui.get("mfill", "text", { class: "xs mut end" }), { x: MX + MW, y: MY + MH + 14, text: `${mem.size}/${CAP} khoá · tới ${CAP} là flush` });
      // SSTable
      const vis = ssts.slice(-5);
      for (let i = 0; i < 5; i++) {
        const s = vis[i], x = SX + i * 62;
        if (s) s.born = Math.max(0, s.born - dt * 1.5);
        A(ui.get("s" + i, "rect", { width: 56, height: 96, rx: 7 }), { x, y: MY + 4, class: s ? "f5" : "hidden", style: s ? `stroke:var(--ink);stroke-width:${(s.born * 3).toFixed(2)}` : "" });
        A(ui.get("sa" + i, "text", { class: "inv mid xs b" }), { x: x + 28, y: MY + 22, text: s ? "#" + s.id : "" });
        A(ui.get("sb" + i, "text", { class: "inv mid xs mono" }), { x: x + 28, y: MY + 46, text: s ? s.min : "" });
        A(ui.get("sc" + i, "text", { class: "inv mid xs" }), { x: x + 28, y: MY + 60, text: s ? "…" : "" });
        A(ui.get("sd" + i, "text", { class: "inv mid xs mono" }), { x: x + 28, y: MY + 74, text: s ? s.max : "" });
        A(ui.get("se" + i, "text", { class: "inv mid xs" }), { x: x + 28, y: MY + 90, text: s ? s.n + " khoá" : "" });
      }
      A(ui.get("smore", "text", { class: "xs mut" }), { x: SX, y: MY + 116, text: ssts.length > 5 ? `+ ${ssts.length - 5} SSTable cũ hơn (compaction sẽ gộp, mục 9)` : "" });
      // commitlog
      for (let i = 0; i < 43; i++) {
        const e = clog[i];
        A(ui.get("c" + i, "rect", { width: CLW - 2, height: 24, rx: 2 }), { x: CLX + i * CLW, y: CLY, class: e ? (e.synced ? "f2" : "f2 soft") : "hidden", style: e && !e.synced ? "stroke:var(--c2);stroke-dasharray:2 2" : "" });
      }
      const per = sync() === "periodic" ? SYNC_P : SYNC_B;
      A(ui.get("sy", "rect", { height: 5, rx: 2, class: "f3" }), { x: CLX, y: CLY + 32, width: down ? 0 : (200 * (1 - syncT / per)).toFixed(1) });
      A(ui.get("syt", "text", { class: "xs mut" }), { x: CLX + 208, y: CLY + 37, "dominant-baseline": "central", text: down ? "node đang sập" : `fsync kế tiếp · ô đặc = đã fsync, ô nhạt viền đứt = mới trong bộ đệm` });
      ui.sweep(); fly.step(dt);
      stats.innerHTML = `<span>đã ghi <b>${writes}</b></span><span>đã ack <b class="c3">${acked}</b></span><span>SSTable <b>${ssts.length}</b></span><span>commitlog <b>${clog.length}</b> mục</span><span>ack rồi vẫn mất trên node này <b class="${lostAck ? "r" : ""}">${lostAck}</b></span>`;
    });
  }

  /* ======================================================
     Read path với bloom filter thật
     ====================================================== */
  function readPath() {
    const root = document.getElementById("w-read"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const NS_ = 6, PER = 40, SX = 178, SW = 92, GX = 8, GY = 8, CELLS = GX * GY;
    // dữ liệu cố định: khoá của 6 SSTable và memtable (sinh bằng Murmur3 nên lần nào tải trang cũng như nhau)
    const keyName = n => "user:" + n;
    const hashC = new Map();
    const hpair = k => { let h = hashC.get(k); if (!h) { h = murmur3(ENC.encode(k)); if (hashC.size > 30000) hashC.clear(); hashC.set(k, h); } return h; };
    const SST = Array.from({ length: NS_ }, (_, i) => {
      const ks = [], seen = new Set();
      for (let j = 0; ks.length < PER; j++) { const n = Number(hpair(`seed-${i}-${j}`)[0] % 300n); if (!seen.has(n)) { seen.add(n); ks.push(keyName(n)); } }
      return { keys: new Set(ks), bits: null, m: 0 };
    });
    const MEM = new Set(); for (let j = 0; MEM.size < 8; j++) MEM.add(keyName(Number(hpair(`mem-${j}`)[0] % 300n)));
    const ALL = [...new Set([...MEM, ...SST.flatMap(s => [...s.keys])])];
    let bpk, k, cache = new Map(), recent = [], steps = [], si = 0, st = 0, res = null, qkey = "", measured = null;
    const probes = (key, m) => { const [h1, h2] = hpair(key), a = Number(h1 % BigInt(m)), b = Number(h2 % BigInt(m)); return Array.from({ length: k }, (_, i) => (a + i * b) % m); };
    function buildBloom() {
      const m = bpk * PER;
      SST.forEach(s => { s.m = m; s.bits = new Uint8Array(m); s.keys.forEach(key => probes(key, m).forEach(p => { s.bits[p] = 1; })); });
      measured = null; cache.clear();
    }
    const maybe = (s, key) => probes(key, s.m).every(p => s.bits[p]);
    // khung tĩnh
    [["Khoá cần đọc", 28], ["Memtable", 98], ["Row cache", 168]].forEach(([t, y]) => {
      E("rect", { x: 14, y, width: 140, height: 46, rx: 9, class: "box" }, svg);
      E("text", { x: 22, y: y - 6, class: "xs mut", text: t }, svg);
    });
    for (let i = 0; i < NS_; i++) {
      const x = SX + i * SW;
      E("text", { x: x + 42, y: 14, class: "mid xs b", text: `SSTable ${i + 1}` }, svg);
      E("rect", { x, y: 22, width: 84, height: 74, rx: 6, class: "box2" }, svg);
      E("rect", { x, y: 128, width: 84, height: 30, rx: 6, class: "box" }, svg);
      E("text", { x: x + 42, y: 143, class: "mid xs", text: "chỉ mục" }, svg);
      E("rect", { x, y: 168, width: 84, height: 30, rx: 6, class: "box" }, svg);
      E("text", { x: x + 42, y: 183, class: "mid xs", text: "Data.db" }, svg);
    }
    E("text", { x: SX, y: 220, class: "xs mut", text: "lưới 8×8 = mảng bit của bloom filter (ô càng đậm càng nhiều bit 1) · viền là các bit khoá đang hỏi" }, svg);
    const ui = new Pool(E("g", {}, svg));
    function query(key, exists) {
      qkey = key; res = { cache: false, mem: MEM.has(key), st: Array(NS_).fill(null), disk: 0, fp: 0, exists };
      steps = [];
      if (useCache() && cache.has(key)) { res.cache = true; steps = [{ t: "mem" }, { t: "cache" }]; }
      else {
        steps.push({ t: "mem" }, { t: "cache" });
        for (let i = 0; i < NS_; i++) {
          steps.push({ t: "bloom", i });
          if (maybe(SST[i], key)) { steps.push({ t: "index", i }, { t: "data", i }); }
        }
      }
      si = 0; st = 0;
      if (useCache() && (exists || res.mem) && !res.cache) { cache.set(key, 1); if (cache.size > 40) cache.delete(cache.keys().next().value); }
      recent.push(key); if (recent.length > 6) recent.shift();
    }
    function measure() {
      const N = 20000; let fp = 0;
      for (let j = 0; j < N; j++) { const key = "miss:" + j; SST.forEach(s => { if (maybe(s, key)) fp++; }); }
      const m = bpk * PER, theo = Math.pow(1 - Math.exp(-k * PER / m), k);
      const fill = SST.reduce((a, s) => a + s.bits.reduce((x, y) => x + y, 0) / s.m, 0) / NS_;
      measured = { rate: fp / (N * NS_), theo, fillk: Math.pow(fill, k) };
    }
    function stepDone(s) {
      if (s.t === "bloom") res.st[s.i] = maybe(SST[s.i], qkey) ? "maybe" : "no";
      if (s.t === "data") { const hit = SST[s.i].keys.has(qkey); res.st[s.i] = hit ? "hit" : "fp"; res.disk++; if (!hit) res.fp++; }
    }
    const useCache = c.check("cache", () => cache.clear());
    bpk = c.range("bpk", null, v => { bpk = v; buildBloom(); render(); })();
    k = c.range("k", null, v => { k = v; buildBloom(); render(); })();
    buildBloom();
    c.btn("hit", () => { const pool = useCache() && recent.length && Math.random() < 0.4 ? recent.filter(r => ALL.includes(r)) : ALL; query(pick(pool.length ? pool : ALL), true); });
    c.btn("miss", () => query("user:" + (1000 + Math.floor(Math.random() * 9000)), false));
    c.btn("measure", () => { measure(); render(); });
    function render() {
      const m = bpk * PER, theo = Math.pow(1 - Math.exp(-k * PER / m), k), kopt = bpk * Math.LN2;
      let html = "";
      if (res) {
        const done = si >= steps.length;
        if (res.cache) html += `<div>🎯 <b class="c3">Trúng row cache</b>: gộp memtable với cache, cả hai đều trong RAM; không cần bloom filter hay đĩa.</div>`;
        else if (done) {
          const found = res.mem || res.st.some(x => x === "hit");
          const srcs = (res.mem ? 1 : 0) + res.st.filter(x => x === "hit").length;
          html += `<div>${found ? `✅ Tìm thấy <b>${qkey}</b>, gộp từ <b>${srcs}</b> nguồn (memtable + SSTable) theo timestamp.` : `∅ <b>${qkey}</b> không tồn tại.`} Đọc đĩa <b>${res.disk}</b> lần, trong đó <b class="${res.fp ? "r" : ""}">${res.fp}</b> lần vô ích do bloom filter báo nhầm; <b>${NS_ - res.st.filter(x => x !== "no").length}</b> SSTable được bỏ qua nhờ bloom filter.</div>`;
        } else html += `<div>Đang đọc <b>${qkey}</b>…</div>`;
      } else html += `<div>Bấm một nút đọc để bắt đầu.</div>`;
      html += `<div class="small" style="margin-top:6px">m/n = ${bpk} bit/khoá, k = ${k} (k tối ưu ≈ ${kopt.toFixed(1)}) → công thức: p ≈ <b>${(theo * 100).toFixed(2)}%</b>${measured ? ` · đo trên 20 000 khoá × 6 SSTable: <b class="c2">${(measured.rate * 100).toFixed(2)}%</b> (theo tỉ lệ bit 1 thực tế, (tỉ lệ)<sup>k</sup> = ${(measured.fillk * 100).toFixed(2)}%)` : ""}. Mặc định 0,01 cần ≈ 9,6 bit/khoá.${measured && k >= 5 ? " Mỗi bộ lọc ở đây chỉ có 40 khoá nên băm kép cho tỉ lệ nhỉnh hơn công thức khi k lớn; với hàng nghìn khoá thì khớp." : ""}</div>`;
      out.innerHTML = html;
    }
    render();
    loop(svg, dt => {
      const m = bpk * PER;
      if (si < steps.length) { st += dt; if (st > 0.32) { st = 0; stepDone(steps[si]); si++; render(); } }
      const cur = si < steps.length ? steps[si] : null;
      const hl = (t, i) => cur && cur.t === t && (i === undefined || cur.i === i);
      A(ui.get("qk", "text", { class: "mid sm b mono" }), { x: 84, y: 51, text: qkey || "—" });
      [["mem", 98], ["cache", 168]].forEach(([t, y]) => {
        A(ui.get("hl" + t, "rect", { x: 14, width: 140, height: 46, rx: 9, fill: "none", "stroke-width": 3 }), { y, style: `stroke:var(--c1);opacity:${hl(t) ? 1 : 0}` });
      });
      A(ui.get("ct", "text", { class: "mid xs" }), { x: 84, y: 191, text: !useCache() ? "tắt" : res && si > 1 ? (res.cache ? "✓ trúng" : "trượt") + ` · ${cache.size} mục` : `${cache.size} mục` });
      A(ui.get("mt", "text", { class: "mid xs" }), { x: 84, y: 121, text: res && si > 0 ? (res.mem ? "✓ có khoá" : "không có") + ` · ${MEM.size} khoá` : `${MEM.size} khoá` });
      const pr = qkey ? probes(qkey, m) : [];
      for (let i = 0; i < NS_; i++) {
        const s = SST[i], x = SX + i * SW;
        for (let cI = 0; cI < CELLS; cI++) {
          const a = Math.floor(cI * m / CELLS), b = Math.floor((cI + 1) * m / CELLS);
          let on = 0; for (let p = a; p < b; p++) on += s.bits[p];
          const fr = b > a ? on / (b - a) : 0;
          const probed = res && !res.cache && (si > 0) && (res.st[i] !== null || hl("bloom", i)) ? pr.filter(p => p >= a && p < b) : [];
          const zero = probed.some(p => !s.bits[p]);
          A(ui.get(`b${i}-${cI}`, "rect", { width: 9, height: 7, rx: 1 }), {
            x: x + 2 + (cI % GX) * 10, y: 26 + Math.floor(cI / GX) * 8.6,
            style: b > a ? `fill:var(--c5);opacity:${(0.12 + 0.88 * fr).toFixed(2)}${probed.length ? `;stroke:${zero ? "var(--ink)" : "var(--gold)"};stroke-width:2` : ""}` : "fill:none",
          });
        }
        const r = res && !res.cache ? res.st[i] : null;
        const lab = { no: ["chắc chắn không", "var(--muted)"], maybe: ["có thể có…", "var(--gold)"], hit: ["✓ có thật", "var(--c3)"], fp: ["✕ báo nhầm", "var(--red)"] }[r] || ["", "var(--muted)"];
        A(ui.get("bl" + i, "text", { class: "mid xs b" }), { x: x + 42, y: 112, text: lab[0], style: `fill:${lab[1]}` });
        A(ui.get("hb" + i, "rect", { width: 84, height: 74, rx: 6, fill: "none", "stroke-width": 3 }), { x, y: 22, style: `stroke:var(--c1);opacity:${hl("bloom", i) ? 1 : 0}` });
        A(ui.get("hi" + i, "rect", { width: 84, height: 30, rx: 6, "stroke-width": 2 }), { x, y: 128, style: `fill:${hl("index", i) ? "var(--c1)" : "none"};fill-opacity:.25;stroke:var(--c1);opacity:${hl("index", i) || (r === "hit" || r === "fp") ? 1 : 0}` });
        A(ui.get("hd" + i, "rect", { width: 84, height: 30, rx: 6, "stroke-width": 2 }), { x, y: 168, style: `fill:${r === "fp" ? "var(--red)" : r === "hit" ? "var(--c3)" : "var(--c1)"};fill-opacity:.3;stroke:${r === "fp" ? "var(--red)" : "var(--c1)"};opacity:${hl("data", i) || r === "hit" || r === "fp" ? 1 : 0}` });
      }
      ui.sweep();
    });
  }

  /* ======================================================
     Compaction: STCS, LCS, TWCS, ICS (mô hình thu nhỏ)
     Mỗi SSTable là một Map khoá → thời điểm ghi. "Thời gian" = số lượt ghi.
     ====================================================== */
  function makeCompactionSim(cs, wl) {
    const KEYS = 1500, MEMCAP = 60, TBL = 60, FRAG = 60, TTL = 3000, WIN = 300, MINT_ = 4;
    let t = 0, mem = new Map(), tables = [], nid = 0, ingested = 0, written = 0, peak = 0, peakNow = 0, raEMA = null, seen = new Set(), cursor = {}, flashIds = new Set(), runId = 0;
    const live = () => wl === "upd" ? seen.size : Math.min(t, TTL);
    const expired = ts => wl === "ts" && t - ts > TTL;
    const disk = () => tables.reduce((a, s) => a + s.size, 0);
    function mk(map, extra) {
      const ks = [...map.keys()].sort((a, b) => a - b);
      let maxTs = 0; map.forEach(v => { if (v > maxTs) maxTs = v; });
      const s = Object.assign({ id: ++nid, keys: map, size: map.size, min: ks[0], max: ks[ks.length - 1], maxTs, born: t }, extra);
      flashIds.add(s.id); return s;
    }
    function merge(list) {
      const m = new Map();
      list.forEach(s => s.keys.forEach((ts, k) => { if (!(m.get(k) >= ts)) m.set(k, ts); }));
      for (const [k, ts] of m) if (expired(ts)) m.delete(k);
      return m;
    }
    function split(m, size) { // chia một Map đã gộp thành nhiều bảng theo khoá
      const ks = [...m.keys()].sort((a, b) => a - b), out = [];
      for (let i = 0; i < ks.length; i += size) { const p = new Map(); ks.slice(i, i + size).forEach(k => p.set(k, m.get(k))); out.push(p); }
      return out;
    }
    function compactSet(inputs, outMaps, extraFn, transient) {
      const before = disk();
      peakNow = Math.max(peakNow, before + transient);
      const ids = new Set(inputs.map(s => s.id));
      tables = tables.filter(s => !ids.has(s.id));
      outMaps.forEach((m, i) => { if (m.size) { tables.push(mk(m, extraFn(i))); written += m.size; } });
    }
    // STCS / ICS: gom theo "run" (STCS: mỗi bảng là một run)
    function runsOf(list) {
      const by = new Map(); list.forEach(s => { const r = s.run; if (!by.has(r)) by.set(r, []); by.get(r).push(s); });
      return [...by.values()].map(fr => ({ fr, size: fr.reduce((a, s) => a + s.size, 0) }));
    }
    function tiered(list, isIcs) {
      for (let guard = 0; guard < 20; guard++) {
        const runs = runsOf(list).sort((a, b) => a.size - b.size), buckets = [];
        runs.forEach(r => {
          const b = buckets.find(b => (r.size <= 2 * TBL && b.avg <= 2 * TBL) || (r.size >= 0.5 * b.avg && r.size <= 1.5 * b.avg));
          if (b) { b.runs.push(r); b.avg = b.runs.reduce((a, x) => a + x.size, 0) / b.runs.length; } else buckets.push({ runs: [r], avg: r.size });
        });
        const b = buckets.find(b => b.runs.length >= MINT_);
        if (!b) return;
        const inputs = b.runs.slice(0, 32).flatMap(r => r.fr), m = merge(inputs), rid = ++runId, win = inputs[0].win;
        if (isIcs) compactSet(inputs, split(m, FRAG), () => ({ run: rid, win }), FRAG);
        else compactSet(inputs, [m], () => ({ run: rid, win }), m.size);
        list = cs === "twcs" ? tables.filter(s => s.win === win) : tables;
      }
    }
    function leveled() {
      const L = lv => tables.filter(s => s.lvl === lv);
      if (L(0).length >= MINT_) {
        const l0 = L(0), lo = Math.min(...l0.map(s => s.min)), hi = Math.max(...l0.map(s => s.max));
        const ov = L(1).filter(s => s.max >= lo && s.min <= hi), inp = [...l0, ...ov], m = merge(inp);
        compactSet(inp, split(m, TBL), () => ({ lvl: 1 }), m.size);
      }
      for (let lv = 1; lv < 4; lv++) {
        const cap = Math.pow(10, lv);
        for (let guard = 0; guard < 30 && L(lv).length > cap; guard++) {
          const cur = L(lv).sort((a, b) => a.min - b.min), c0 = cursor[lv] ?? -Infinity;
          const pickT = cur.find(s => s.min > c0) || cur[0];
          cursor[lv] = pickT.min;
          const ov = L(lv + 1).filter(s => s.max >= pickT.min && s.min <= pickT.max), inp = [pickT, ...ov], m = merge(inp);
          compactSet(inp, split(m, TBL), () => ({ lvl: lv + 1 }), m.size);
        }
      }
    }
    function twcs() {
      const curW = Math.floor(t / WIN);
      tiered(tables.filter(s => s.win === curW), false);
      const wins = [...new Set(tables.map(s => s.win))].filter(w => w < curW);
      wins.forEach(w => { const ins = tables.filter(s => s.win === w); if (ins.length > 1) { const m = merge(ins), rid = ++runId; compactSet(ins, [m], () => ({ win: w, run: rid }), m.size); } });
    }
    function dropExpired() {
      if (wl !== "ts") return;
      tables = tables.filter(s => !expired(s.maxTs));
    }
    function flush() {
      const m = new Map(mem); mem.clear();
      const s = mk(m, { lvl: 0, win: Math.floor(t / WIN), run: ++runId });
      tables.push(s); written += s.size;
      peakNow = disk();
      dropExpired();
      if (cs === "stcs") tiered(tables, false);
      else if (cs === "ics") tiered(tables, true);
      else if (cs === "lcs") leveled();
      else twcs();
      dropExpired();
      if (t > (wl === "ts" ? TTL + 1500 : 2500)) peak = Math.max(peak, peakNow / Math.max(1, live()));
      // RA: số SSTable (ICS: số run; LCS: số bảng chồng lên khoá) chứa một khoá sống ngẫu nhiên
      let sum = 0; const S = 40, seenArr = wl === "upd" ? [...seen] : null;
      for (let j = 0; j < S; j++) {
        const key = wl === "upd" ? seenArr[Math.floor(Math.random() * seenArr.length)] : t - 1 - Math.floor(Math.random() * Math.min(t, TTL));
        const has = tables.filter(s => s.keys.has(key));
        sum += cs === "ics" ? new Set(has.map(s => s.run)).size : has.length;
      }
      const ra = sum / S; raEMA = raEMA == null ? ra : raEMA * 0.8 + ra * 0.2;
    }
    function write() {
      const key = wl === "upd" ? Math.floor(Math.random() * KEYS) : t;
      mem.set(key, t); t++; ingested++;
      if (wl === "upd") seen.add(key);
      if (mem.size >= MEMCAP) flush();
    }
    return {
      write, get tables() { return tables; }, flashIds, get t() { return t; },
      metrics() { return { wa: ingested ? written / ingested : 0, ra: raEMA || 0, sa: disk() / Math.max(1, live()), peak, n: tables.length, live: live(), disk: disk() }; },
      KEYS, TTL, WIN,
    };
  }
  function compaction() {
    const root = document.getElementById("w-compact"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), msgEl = root.querySelector(".msg");
    const X0 = 70, X1 = 744, Y0 = 18, Y1 = 236;
    const ui = new Pool(E("g", {}, svg)), lab = new Pool(E("g", {}, svg));
    let cs, wl, sim, acc = 0, flash = new Map(), tStat = 0;
    function reset() { sim = makeCompactionSim(cs, wl); acc = 0; flash.clear(); }
    cs = c.seg("cs", v => { cs = v; reset(); })();
    wl = c.seg("wl", v => { wl = v; reset(); })();
    const speed = c.range("speed", v => "×" + v);
    c.btn("reset", reset);
    reset();
    function layout() {
      const T = sim.tables, out = [], labels = [];
      if (cs === "lcs") {
        const lo = wl === "upd" ? 0 : Math.max(0, sim.t - sim.TTL - 200), hi = wl === "upd" ? sim.KEYS : Math.max(lo + 1, sim.t);
        const kx = k => X0 + (X1 - X0) * (k - lo) / (hi - lo);
        const rows = [0, 1, 2, 3].map(l => T.filter(s => s.lvl === l));
        let y = Y0 + 4;
        rows.forEach((r, l) => {
          if (l > 2 && !r.length) return;
          labels.push([`L${l}`, y + 14, l ? `tối đa ${Math.pow(10, l)} bảng · không chồng khoá` : "mới flush · chồng khoá"]);
          if (l === 0) r.forEach((s, i) => out.push({ s, x: X0 + i * 72, y: y + (i % 2) * 2, w: 66, h: 26 }));
          else r.forEach(s => out.push({ s, x: kx(s.min), y, w: Math.max(3, kx(s.max) - kx(s.min)), h: 26 }));
          y += 48;
        });
        labels.push([wl === "upd" ? "khoá 0 … 1 500 →" : "khoá (thời gian) →", Y1 + 4, ""]);
      } else if (cs === "twcs") {
        const wins = [...new Set(T.map(s => s.win))].sort((a, b) => a - b), cw = Math.min(110, (X1 - X0) / Math.max(1, wins.length));
        const sc = 0.18;
        wins.forEach((w, j) => {
          let y = Y1 - 4;
          T.filter(s => s.win === w).forEach(s => { const h = Math.max(4, s.size * sc); y -= h + 3; out.push({ s, x: X0 + j * cw + 3, y, w: cw - 8, h }); });
          labels.push([`cửa sổ ${w}`, Y1 + 12, "", X0 + j * cw + cw / 2]);
        });
        if (wins.length > 1 || T.length) labels.push(["mỗi cột là một cửa sổ thời gian (300 lượt ghi)", Y0 + 2, "", X0]);
      } else {
        const runs = new Map(); T.forEach(s => { if (!runs.has(s.run)) runs.set(s.run, []); runs.get(s.run).push(s); });
        const rs = [...runs.values()].map(fr => ({ fr: fr.sort((a, b) => a.min - b.min), size: fr.reduce((a, s) => a + s.size, 0) }));
        const tier = sz => Math.max(0, Math.min(3, Math.floor(Math.log(sz / 60) / Math.log(4) + 0.25)));
        const rowsz = [0, 1, 2, 3].map(ti => rs.filter(r => tier(r.size) === ti).sort((a, b) => b.size - a.size));
        const maxRow = Math.max(1, ...rowsz.map(r => r.reduce((a, x) => a + x.size, 0) + r.length * 6 / 0.5));
        const sc = Math.min(0.5, (X1 - X0 - 20) / maxRow);
        rowsz.forEach((r, ti) => {
          const y = Y0 + 8 + (3 - ti) * 52;
          labels.push([`~${60 * Math.pow(4, ti)}`, y + 14, ""]);
          let x = X0;
          r.forEach(run => { run.fr.forEach(s => { const w = Math.max(3, s.size * sc); out.push({ s, x, y, w: w - (cs === "ics" ? 1 : 0), h: 28, ics: cs === "ics" }); x += w; }); x += 6; });
        });
        labels.push(["mỗi hàng là một tầng kích thước (số mục)", Y1 + 6, "", X0]);
      }
      return { out, labels };
    }
    loop(svg, dt => {
      acc += dt * speed() * 150;
      while (acc >= 1) { sim.write(); acc--; }
      sim.flashIds.forEach(id => flash.set(id, 1)); sim.flashIds.clear();
      const { out, labels } = layout();
      out.forEach(({ s, x, y, w, h }) => {
        const f = flash.get(s.id) || 0;
        if (f) { const nf = f - dt * 1.2; if (nf <= 0) flash.delete(s.id); else flash.set(s.id, nf); }
        const exp = wl === "ts" && sim.t - s.maxTs > sim.TTL * 0.85;
        A(ui.get(s.id, "rect", { rx: 3 }), { x: x.toFixed(1), y: y.toFixed(1), width: Math.max(2, w).toFixed(1), height: h.toFixed(1), class: s.lvl === 0 && cs === "lcs" ? "f2" : "f5", style: `stroke:var(--ink);stroke-width:${(f * 2.5).toFixed(2)};opacity:${exp ? 0.45 : 0.9}` });
      });
      ui.sweep();
      labels.forEach(([txt, y, sub, x], i) => {
        A(lab.get("l" + i, "text", { class: "xs b" }), { x: x ?? X0 - 8, y, text: txt, class: x !== undefined ? "xs mut mid" : "xs b end" });
        if (sub) A(lab.get("s" + i, "text", { class: "xs mut" }), { x: X1, y: y - 16, text: sub, class: "xs mut end" });
      });
      lab.sweep();
      tStat -= dt;
      if (tStat <= 0) {
        tStat = 0.3;
        const m = sim.metrics();
        stats.innerHTML = `<span>WA <b class="${m.wa > 6 ? "r" : "c3"}">${m.wa.toFixed(1)}</b></span><span>RA <b class="${m.ra > 3 ? "r" : "c3"}">${m.ra.toFixed(1)}</b> SSTable/lượt đọc</span><span>SA <b>${m.sa.toFixed(2)}</b></span><span>SA đỉnh <b class="${m.peak > 2 ? "r" : ""}">${m.peak ? m.peak.toFixed(2) : "…"}</b></span><span>SSTable <b>${m.n}</b></span><span>lượt ghi <b>${fmt(sim.t)}</b></span>`;
        const tx = {
          stcs: wl === "upd" ? "STCS ghi lại mỗi mục ít lần (WA thấp), nhưng một khoá hay được cập nhật nằm rải ở nhiều tầng, nên RA cao. Khi bốn tệp lớn gộp lại, đĩa phải chứa cả đầu vào lẫn đầu ra cùng lúc: SA đỉnh vọt lên." : "Với chuỗi thời gian, dữ liệu hết hạn TTL bị trộn lẫn với dữ liệu mới trong các tệp lớn, nên không xoá được nguyên tệp, SA cao.",
          lcs: wl === "upd" ? "LCS giữ mỗi tầng không chồng khoá, nên một lượt đọc chỉ chạm vài bảng: RA thấp nhất. Cái giá là WA: mỗi lần đẩy một bảng xuống tầng dưới phải viết lại cả các bảng chồng lên nó." : "Khoá tăng dần nên các bảng ít chồng nhau, nhưng LCS vẫn phải viết lại dữ liệu khi đẩy xuống tầng, tốn công cho dữ liệu sắp hết hạn.",
          twcs: wl === "upd" ? "Sai chỗ: khoá cũ được cập nhật lại nằm ở cửa sổ mới, còn bản cũ kẹt mãi ở cửa sổ đã đóng. Số SSTable phải đọc (RA) và dung lượng rác (SA) cứ tăng theo số cửa sổ." : "Đúng sở trường: mỗi cửa sổ đóng lại thành một tệp, và khi cả tệp hết hạn TTL thì bị xoá nguyên tệp, gần như không tốn compaction. WA, RA đều thấp.",
          ics: "ICS gộp giống STCS (WA, RA như STCS) nhưng mỗi tệp lớn là một run gồm nhiều mảnh nhỏ; mảnh đầu vào nào đã gộp xong thì xoá ngay. Phần chỗ trống tạm thời khi gộp chỉ cỡ một mảnh thay vì cả tệp đầu ra, nên SA đỉnh thấp hơn STCS. Các bản sao cũ của khoá nằm ở nhiều tầng thì vẫn còn, như STCS.",
        }[cs];
        msgEl.textContent = tx;
      }
    });
  }

  /* ======================================================
     Tombstone, gc_grace và repair
     ====================================================== */
  function simTomb(down, gc, rep, mode) {
    const DAYS = 30, DEL = 2, back = 1 + down;
    const S = { A: "x", B: "x", C: "x" }, hist = [], ev = [];
    let lastFullRepair = -1, purged = { A: false, B: false, C: false };
    const up = (n, d) => n !== "C" || d < 1 || d >= back;
    ev.push([0, "Ngày 0: ghi x vào A, B, C.", "info"]);
    ev.push([1, "Ngày 1: C sập.", "bad"]);
    for (let d = 0; d <= DAYS; d++) {
      if (d === DEL) { S.A = "tomb"; S.B = "tomb"; ev.push([d, "Ngày 2: DELETE x ở QUORUM → A, B ghi tombstone. Hint cho C hết hạn sau 3 giờ.", "info"]); }
      if (d === back && d > 1) ev.push([d, `Ngày ${d}: C sống lại, vẫn giữ x cũ (đã chết ${down} ngày${down > gc ? `, lâu hơn gc_grace: lẽ ra phải replace node` : ""}).`, down > gc ? "bad" : "info"]);
      // repair
      if (rep > 0 && d > 0 && d % rep === 0) {
        if (!up("C", d)) ev.push([d, `Ngày ${d}: repair chạy nhưng C đang sập → không hoàn tất.`, "bad"]);
        else {
          const vals = ["A", "B", "C"].map(n => S[n]);
          if (vals.includes("tomb")) { const ch = ["A", "B", "C"].filter(n => S[n] !== "tomb"); ["A", "B", "C"].forEach(n => { S[n] = "tomb"; }); if (ch.length) ev.push([d, `Ngày ${d}: repair chép tombstone sang ${ch.join(", ")}.`, "good"]); else ev.push([d, `Ngày ${d}: repair hoàn tất, các replica khớp nhau.`, "good"]); }
          else if (vals.includes("x") && vals.includes("none")) { const ch = ["A", "B", "C"].filter(n => S[n] === "none"); ["A", "B", "C"].forEach(n => { S[n] = "x"; }); ev.push([d, `Ngày ${d}: repair thấy C có x mà ${ch.join(", ")} không có → chép x sang. 🧟 x SỐNG LẠI!`, "bad"]); }
          else ev.push([d, `Ngày ${d}: repair hoàn tất.`, "good"]);
          if (d >= DEL) lastFullRepair = d;
        }
      }
      // compaction dọn tombstone
      const can = mode === "timeout" ? d - DEL >= gc : lastFullRepair >= DEL && d > lastFullRepair;
      ["A", "B", "C"].forEach(n => {
        if (S[n] === "tomb" && up(n, d) && can && !purged[n]) {
          S[n] = "none"; purged[n] = true;
          ev.push([d, `Ngày ${d}: compaction trên ${n} dọn tombstone cùng x cũ (${mode === "timeout" ? "đã quá gc_grace" : "đã có repair hoàn tất sau lệnh xoá"}).`, "info"]);
        }
      });
      hist.push({ A: S.A, B: S.B, C: S.C, cUp: up("C", d) });
    }
    const anyT = ["A", "B", "C"].some(n => S[n] === "tomb"), anyX = ["A", "B", "C"].some(n => S[n] === "x");
    const outcome = anyX && !anyT ? "zombie" : anyX ? "pending" : "ok";
    return { hist, ev, outcome, back, DEL };
  }
  function tombstone() {
    const root = document.getElementById("w-tomb"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const msgEl = root.querySelector(".msg"), logEl = root.querySelector(".evlog"), log = evlog(logEl);
    const X0 = 70, DX = 22, LY = { A: 66, B: 112, C: 158 }, H = 30;
    Object.entries(LY).forEach(([n, y]) => E("text", { x: X0 - 14, y: y + H / 2, class: "end b", "dominant-baseline": "central", text: n }, svg));
    for (let d = 0; d <= 30; d += 5) E("text", { x: X0 + d * DX + DX / 2, y: 206, class: "mid xs mut", text: d }, svg);
    E("text", { x: X0 + 15 * DX, y: 224, class: "mid xs mut", text: "ngày" }, svg);
    [["f2", "x"], ["fr", "tombstone"], ["box2", "trống"]].forEach(([cl, t], i) => {
      E("rect", { x: 420 + i * 110, y: 236, width: 12, height: 10, rx: 2, class: cl }, svg);
      E("text", { x: 436 + i * 110, y: 241, class: "xs", "dominant-baseline": "central", text: t }, svg);
    });
    const ui = new Pool(E("g", {}, svg));
    let S, cur = -1, t = 0, playing = false, shown = 0;
    const down = c.range("down", v => v + " ngày", () => recompute());
    const gc = c.range("gc", v => v + " ngày", () => recompute());
    const rep = c.range("rep", v => v ? v + " ngày" : "tắt", () => recompute());
    const mode = c.seg("mode", () => recompute());
    function recompute() { S = simTomb(down(), gc(), rep(), mode()); cur = 30; playing = false; logEl.innerHTML = ""; shown = 0; S.ev.forEach(e => log(e[1], e[2])); shown = S.ev.length; result(); }
    function result() {
      const done = cur >= 30;
      const txt = !done ? `Ngày ${Math.max(0, cur)}…` :
        S.outcome === "zombie" ? "🧟 Kết quả: hàng x đã bị xoá nhưng SỐNG LẠI. Tombstone bị dọn trên A, B trước khi C kịp nhận nó, nên dữ liệu cũ của C trở thành “bản đúng”." :
        S.outcome === "pending" ? "⚠ Sau 30 ngày C vẫn giữ x, nhưng tombstone còn trên A hoặc B nên đọc QUORUM vẫn thấy x đã bị xoá. Chưa sống lại, nhưng chỉ còn chờ tombstone bị dọn là có chuyện." :
        "✅ Kết quả: x đã bị xoá trên mọi replica. Tombstone kịp tới C (qua repair) trước khi bị dọn, hoặc chưa bị dọn.";
      msgEl.textContent = txt;
      msgEl.style.color = done && S.outcome === "zombie" ? "var(--red)" : "";
    }
    const playBtn = c.q('[data-a="play"]');
    c.btn("play", () => { cur = -1; t = 0; playing = true; logEl.innerHTML = ""; shown = 0; });
    recompute();
    loop(svg, dt => {
      if (playing) {
        t += dt; if (t > 0.18) { t = 0; cur++; if (cur >= 30) { cur = 30; playing = false; } }
        while (shown < S.ev.length && S.ev[shown][0] <= cur) { log(S.ev[shown][1], S.ev[shown][2]); shown++; }
        result();
      }
      playBtn.textContent = playing ? "⏸ Đang chạy…" : "▶ Chạy 30 ngày";
      for (let d = 0; d <= 30; d++) {
        const h = S.hist[d], vis = d <= cur;
        ["A", "B", "C"].forEach(n => {
          const st = h[n], downC = n === "C" && !h.cUp;
          A(ui.get(`${n}${d}`, "rect", { width: DX - 2, height: H, rx: 3 }), { x: X0 + d * DX, y: LY[n], class: st === "x" ? "f2" : st === "tomb" ? "fr" : "box2", style: `opacity:${vis ? (downC ? 0.3 : 0.92) : 0.08}${downC && vis ? ";stroke:var(--muted);stroke-dasharray:3 2" : ""}` });
        });
      }
      const xl = d => X0 + d * DX + DX / 2;
      A(ui.get("del", "line", { y1: 46, y2: 192, "stroke-width": 2, style: "stroke:var(--red)" }), { x1: xl(S.DEL) - DX / 2, x2: xl(S.DEL) - DX / 2 });
      A(ui.get("delt", "text", { y: 40, class: "xs b mid", style: "fill:var(--red)" }), { x: xl(S.DEL) - DX / 2, text: "DELETE" });
      const g = S.DEL + gc();
      A(ui.get("gcl", "line", { y1: 46, y2: 192, "stroke-width": 2, "stroke-dasharray": "5 3", style: "stroke:var(--gold)" }), { x1: Math.min(xl(30) + DX / 2, xl(g) - DX / 2), x2: Math.min(xl(30) + DX / 2, xl(g) - DX / 2), opacity: mode() === "timeout" && g <= 31 ? 1 : 0 });
      A(ui.get("gct", "text", { y: 28, class: "xs b mid", style: "fill:var(--gold)" }), { x: Math.min(xl(30), xl(g) - DX / 2), text: mode() === "timeout" && g <= 31 ? "hết gc_grace" : "" });
      for (let d = 1; d <= 30; d++) {
        const on = rep() > 0 && d % rep() === 0;
        A(ui.get("rp" + d, "text", { class: "mid sm" }), { x: xl(d), y: 58, text: on ? "🔧" : "" });
      }
      A(ui.get("cur", "line", { y1: 46, y2: 196, "stroke-width": 1.5, class: "wire" }), { x1: xl(Math.max(0, cur)) + DX / 2, x2: xl(Math.max(0, cur)) + DX / 2, opacity: playing ? 1 : 0 });
      ui.sweep();
    });
  }

  function init() {
    if (typeof MML !== "undefined") MML.init();
    [cover, history, shardSim, modelWidget, ringWidget, consistency, writePath, readPath, compaction, tombstone]
      .forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
