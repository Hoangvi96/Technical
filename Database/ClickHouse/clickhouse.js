/* ==========================================================
   ClickHouse — các mô phỏng của bài
   Mọi hình là SVG vẽ bằng biến màu CSS của theme, nên tự đổi màu theo
   giao diện Sáng / Tối. Hoạt hình chỉ chạy khi khung đang hiện
   trên màn hình (IntersectionObserver).
   ========================================================== */
(() => {
  "use strict";
  const { NS, REDUCE, E, A, Pool, loop, approach, ease, cubD, cubP, fmt, rnd, pick, PAL, Flyers, ctl, evlog } = Kit;
  // số ngẫu nhiên có hạt giống: dữ liệu mẫu giống nhau mỗi lần tải trang
  function mulberry32(a) {
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const fmtB = b => b >= 1e12 ? (b / 1e12).toFixed(1).replace(".", ",") + " TB" : b >= 1e9 ? (b / 1e9).toFixed(1).replace(".", ",") + " GB" : b >= 1e6 ? (b / 1e6).toFixed(1).replace(".", ",") + " MB" : b >= 1e3 ? (b / 1e3).toFixed(1).replace(".", ",") + " KB" : Math.round(b) + " B";
  const fmtN = n => n >= 1e9 ? (n / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + " tỷ" : n >= 1e6 ? (n / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + " triệu" : fmt(n);
  const pct = (a, b) => (b ? 100 * a / b : 0).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "%";

  /* ======================================================
     COVER: dòng đi vào, tách thành cột, truy vấn quét 2 cột
     ====================================================== */
  function cover() {
    const svg = document.getElementById("cover"); if (!svg) return;
    const COLS = ["ts", "user", "url", "dur", "region"], CC = ["var(--c1)", "var(--c5)", "var(--c4)", "var(--c2)", "var(--gold)"];
    const CX = [268, 343, 418, 493, 568], CW = 58, BOT = 206, CH = 9, MAX = 15, SCAN = [1, 3];
    E("text", { x: 70, y: 24, class: "mut mid", text: "INSERT theo dòng" }, svg);
    E("text", { x: 418, y: 24, class: "mut mid", text: "lưu theo cột" }, svg);
    COLS.forEach((n, i) => {
      E("rect", { x: CX[i] - CW / 2 - 3, y: 40, width: CW + 6, height: BOT - 36, rx: 6, class: "box2" }, svg);
      E("text", { x: CX[i], y: BOT + 16, class: "mid sm mono", text: n }, svg);
    });
    const beamG = E("g", {}, svg), cellG = E("g", {}, svg), flyG = E("g", {}, svg), txtG = E("g", {}, svg);
    const beams = SCAN.map(i => E("rect", { x: CX[i] - CW / 2 - 3, width: CW + 6, height: 26, rx: 5, style: "fill:var(--c1);opacity:.28" }, beamG));
    E("text", { x: 624, y: 60, class: "sm b", text: "SELECT avg(dur)" }, txtG);
    E("text", { x: 624, y: 78, class: "sm b", text: "WHERE user = …" }, txtG);
    const res = E("text", { x: 624, y: 110, class: "mono sm", style: "fill:var(--c3)" }, txtG);
    E("text", { x: 624, y: 140, class: "mut xs", text: "chỉ đọc 2/5 cột" }, txtG);
    const cells = new Pool(cellG), fl = new Pool(flyG);
    const stacks = COLS.map(() => []);
    let n = 0, tSpawn = 0, beamY = 40, rows = [], val = 512;
    for (let k = 0; k < 9; k++) COLS.forEach((_, i) => stacks[i].push({ id: ++n, y: null }));
    function frame(dt) {
      tSpawn -= dt;
      if (tSpawn <= 0) { tSpawn = 0.9; rows.push({ id: ++n, x: -150, y: rnd(60, 180), t: 0, split: false, parts: null }); }
      for (const r of rows) {
        if (!r.split) {
          r.x += dt * 260;
          const g = fl.get("r" + r.id, "g");
          if (!g.firstChild) COLS.forEach((_, i) => E("rect", { x: i * 24, y: 0, width: 22, height: 12, rx: 2, class: "cell", style: `fill:${CC[i]}` }, g));
          A(g, { transform: `translate(${r.x.toFixed(1)},${r.y.toFixed(1)})` });
          if (r.x >= 90) { r.split = true; r.parts = COLS.map((_, i) => ({ i, path: [r.x + i * 24 + 11, r.y + 6, CX[i], 48], t: 0 })); }
        } else {
          for (const p of r.parts) {
            if (p.t >= 1) continue;
            p.t = Math.min(1, p.t + dt / 0.8);
            const [x, y] = cubP(p.path, ease(p.t));
            A(fl.get(`p${r.id}-${p.i}`, "rect", { width: 22, height: 8, rx: 2, class: "cell" }), { x: (x - 11).toFixed(1), y: (y - 4).toFixed(1), style: `fill:${CC[p.i]}` });
            if (p.t >= 1) { stacks[p.i].push({ id: ++n, y: 44 }); if (stacks[p.i].length > MAX) stacks[p.i].shift(); }
          }
        }
      }
      rows = rows.filter(r => !r.split || r.parts.some(p => p.t < 1));
      stacks.forEach((st, i) => st.forEach((c, k) => {
        const ty = BOT - (k + 1) * (CH + 2);
        c.y = c.y == null ? ty : approach(c.y, ty, dt, 7);
        const hot = SCAN.includes(i) && Math.abs(c.y + CH / 2 - (beamY + 13)) < 16;
        A(cells.get("c" + c.id, "rect", { width: CW, height: CH, rx: 2, class: "cell" }), { x: CX[i] - CW / 2, y: c.y.toFixed(1), style: `fill:${CC[i]};opacity:${SCAN.includes(i) ? (hot ? 1 : .8) : .35}` });
      }));
      beamY += dt * 70; if (beamY > BOT - 26) { beamY = 40; val = Math.round(rnd(380, 620)); }
      beams.forEach(b => A(b, { y: beamY.toFixed(1) }));
      A(res, { text: `avg = ${val} ms` });
      cells.sweep(); fl.sweep();
    }
    loop(svg, frame);
  }

  /* ======================================================
     Dòng thời gian
     ====================================================== */
  function history() {
    const root = document.getElementById("w-history"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CAT = { ya: ["var(--c4)", 50, "trong Yandex"], oss: ["var(--c1)", 76, "mã nguồn mở"], co: ["var(--c2)", 102, "công ty, cloud"], ft: ["var(--c5)", 128, "tính năng lớn"] };
    const IT = [
      ["2008", "ya", "Metrica và báo cáo tính sẵn", "Yandex.Metrica ra mắt. Dữ liệu được tổng hợp trước thành các bảng báo cáo (lúc đầu trên MyISAM, sau đó trên các hệ lưu trữ tự viết). Đọc nhanh, nhưng chỉ trả lời được những báo cáo đã biết trước."],
      ["2009", "ya", "Nguyên mẫu ClickHouse", "Alexey Milovidov bắt đầu viết một DBMS lưu theo cột, với mục tiêu dựng báo cáo trực tiếp từ dữ liệu gốc chưa tổng hợp, ngay lúc người dùng hỏi."],
      ["2012", "ya", "Chạy production cho Metrica", "ClickHouse bắt đầu phục vụ Metrica. Trong vài năm sau, nó thay dần các bảng tính sẵn và được nhiều dịch vụ khác trong Yandex dùng."],
      ["2014", "ya", "Hàng tỷ sự kiện mỗi ngày", "Theo trang lịch sử trong tài liệu ClickHouse, khoảng năm 2014 Metrica theo dõi cỡ 12 tỷ sự kiện mỗi ngày, và báo cáo được dựng từ dữ liệu chưa tổng hợp."],
      ["2016", "oss", "Mở mã nguồn", "Tháng 6/2016, Yandex công bố ClickHouse trên GitHub theo giấy phép Apache 2.0."],
      ["2018", "oss", "Lan ra ngoài Yandex", "Cloudflare viết về việc chuyển hệ thống phân tích HTTP sang ClickHouse. Nhiều công ty khác dùng nó cho log, metric, quảng cáo và phân tích hành vi."],
      ["2021", "ft", "ClickHouse Keeper", "Dịch vụ đồng thuận viết bằng C++ dựa trên Raft, nói giao thức của ZooKeeper, để cụm ClickHouse không còn phải chạy ZooKeeper."],
      ["2021", "co", "ClickHouse, Inc.", "Tháng 9/2021 ClickHouse tách khỏi Yandex thành công ty riêng có trụ sở ở Mỹ. Alexey Milovidov làm CTO."],
      ["2022", "co", "ClickHouse Cloud", "Dịch vụ được quản lý: dữ liệu nằm trên object storage, tính toán tách khỏi lưu trữ với engine SharedMergeTree."],
      ["2023", "ft", "Lightweight DELETE", "DELETE FROM chỉ đánh dấu dòng đã xoá thay vì viết lại cả part, trở thành tính năng chính thức."],
      ["2024", "ft", "Bài báo VLDB, refreshable MV", "Đội ngũ ClickHouse công bố bài báo về kiến trúc tại VLDB 2024. Refreshable materialized view và kiểu JSON mới xuất hiện trong năm."],
      ["2025", "ft", "JSON chính thức, UPDATE nhẹ", "Kiểu JSON mới lên bản chính thức, lightweight UPDATE dựa trên patch part ra mắt. ClickHouse cũng mở rộng sang mảng quan sát hệ thống (log, trace, metric)."],
    ];
    const X0 = 40, X1 = 720, AX = 160, xs = IT.map((_, i) => X0 + (X1 - X0) * i / (IT.length - 1));
    Object.entries(CAT).forEach(([k, [col, , name]], i) => {
      E("circle", { cx: 40 + i * 170, cy: 14, r: 5, style: `fill:${col}` }, svg);
      E("text", { x: 50 + i * 170, y: 14, class: "sm", "dominant-baseline": "central", text: name }, svg);
    });
    E("line", { x1: X0 - 10, y1: AX, x2: X1 + 10, y2: AX, class: "wire" }, svg);
    const prog = E("line", { x1: X0 - 10, y1: AX, x2: X0, y2: AX, style: "stroke:var(--c2);stroke-width:3" }, svg);
    const ui = new Pool(E("g", {}, svg));
    IT.forEach(([yr, cat], i) => {
      const [col, y] = CAT[cat], x = xs[i];
      E("line", { x1: x, y1: y, x2: x, y2: AX, class: "wire dim" }, svg);
      E("text", { x, y: AX + 18, class: "mid xs mut", text: yr, transform: `rotate(-30 ${x} ${AX + 18})` }, svg);
      const dot = E("circle", { cx: x, cy: y, r: 7, style: `fill:${col};cursor:pointer` }, svg);
      dot.addEventListener("click", () => { stop(); sel(i); });
    });
    let cur = 4, px = xs[4], playing = false, t = 0, pulse = 0;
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
      const tx = Math.min(X1 - 80, Math.max(X0 + 80, xs[cur]));
      A(ui.get("lbl", "text", { class: "mid b sm" }), { x: tx, y: 200, text: IT[cur][2] });
      ui.sweep();
    });
  }

  /* ======================================================
     Lưu theo hàng và theo cột
     ====================================================== */
  // [tên, byte trung bình mỗi giá trị, tỷ lệ nén giả định]
  const HIT_COLS = [["EventDate", 2, 20], ["CounterID", 4, 10], ["UserID", 8, 2], ["Region", 4, 8], ["Browser", 12, 10], ["Duration", 4, 3], ["URL", 60, 4], ["Referer", 50, 4], ["Title", 80, 4]];
  const ROW_W = HIT_COLS.reduce((s, c) => s + c[1], 0);
  const PRESETS = { avg: ["EventDate", "Duration"], top: ["CounterID", "URL"], star: HIT_COLS.map(c => c[0]), point: HIT_COLS.map(c => c[0]) };
  function rowCol() {
    const root = document.getElementById("w-rowcol"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CCOL = ["var(--c1)", "var(--c5)", "var(--c4)", "var(--gold)", "var(--c3)", "var(--c2)", "var(--red)", "var(--muted)", "var(--c1)"];
    const chips = c.q('.chips[data-k="cols"]');
    HIT_COLS.forEach(([nm], i) => {
      const l = document.createElement("label");
      l.innerHTML = `<input type="checkbox" data-col="${i}"><span style="color:${CCOL[i]}">■</span> ${nm}`;
      chips.appendChild(l);
    });
    const boxes = [...chips.querySelectorAll("input")];
    const X0 = 20, W = 720, YR = 62, YC = 168, H = 34, NR = 8;
    E("text", { x: X0, y: YR - 14, class: "b sm", text: "Lưu theo hàng: dòng 1 | dòng 2 | dòng 3 | …" }, svg);
    E("text", { x: X0, y: YC - 14, class: "b sm", text: "Lưu theo cột: cả cột EventDate | cả cột CounterID | …" }, svg);
    const stG = E("g", {}, svg), hiG = E("g", {}, svg), headG = E("g", {}, svg);
    const hi = new Pool(hiG), heads = new Pool(headG);
    let preset = "avg", N, comp, sel = new Set(), segs = [], colLen = W, tr = 0, tc = 0, hold = 0;
    function setPreset(p) { preset = p; sel = new Set(PRESETS[p].map(n => HIT_COLS.findIndex(c => c[0] === n))); boxes.forEach((b, i) => b.checked = sel.has(i)); draw(); }
    boxes.forEach((b, i) => b.addEventListener("change", () => {
      if (b.checked) sel.add(i); else sel.delete(i);
      preset = "custom"; root.querySelectorAll('.seg[data-k="preset"] button').forEach(x => x.classList.remove("on")); draw();
    }));
    function draw() {
      stG.innerHTML = "";
      const rw = W / NR;
      for (let r = 0; r < NR; r++) {
        let x = X0 + r * rw;
        HIT_COLS.forEach(([nm, w], i) => {
          const cw = rw * w / ROW_W;
          E("rect", { x: x.toFixed(2), y: YR, width: Math.max(0.5, cw - 0.4).toFixed(2), height: H, style: `fill:${CCOL[i]};opacity:${sel.has(i) ? .9 : .22}` }, stG);
          x += cw;
        });
        E("line", { x1: X0 + r * rw, y1: YR - 3, x2: X0 + r * rw, y2: YR + H + 3, style: "stroke:var(--ink);stroke-width:1" }, stG);
        E("text", { x: X0 + r * rw + rw / 2, y: YR + H + 12, class: "mid xs mut", text: r < NR - 1 ? `dòng ${r + 1}` : "…" }, stG);
      }
      // dải cột: độ dài tỷ lệ với số byte (sau nén nếu bật)
      segs = []; let x = X0;
      HIT_COLS.forEach(([nm, w, r], i) => {
        const len = W * (comp ? w / r : w) / ROW_W;
        segs.push({ i, x0: x, x1: x + len });
        E("rect", { x: x.toFixed(2), y: YC, width: Math.max(0.6, len - 0.6).toFixed(2), height: H, style: `fill:${CCOL[i]};opacity:${sel.has(i) ? .9 : .22}` }, stG);
        if (len > 34) E("text", { x: (x + len / 2).toFixed(1), y: YC + H + 12, class: "mid xs mut", text: nm }, stG);
        x += len;
      });
      colLen = x - X0;
      if (comp) E("text", { x: x + 6, y: YC + H / 2 + 4, class: "xs mut", text: "← cả bảng sau nén" }, stG);
      tr = tc = 0; hold = 0;
      // số liệu
      const s = [...sel];
      if (!s.length) { out.innerHTML = `<span class="small">Chọn ít nhất một cột.</span>`; return; }
      const rowB = N * ROW_W, colB = N * s.reduce((a, i) => a + (comp ? HIT_COLS[i][1] / HIT_COLS[i][2] : HIT_COLS[i][1]), 0);
      if (preset === "point") {
        const g = s.reduce((a, i) => a + 8192 * (comp ? HIT_COLS[i][1] / HIT_COLS[i][2] : HIT_COLS[i][1]), 0);
        out.innerHTML = `<div class="stats"><span>Theo hàng (có B-tree) <b class="c3">≈ 1 trang 8 KB</b></span><span>Theo cột <b class="r">${s.length} cột × 1 granule ≈ ${fmtB(g)}</b></span></div>
          <div class="small">Lấy trọn một dòng theo khoá là sân nhà của lưu theo hàng: B-tree chỉ thẳng tới trang chứa dòng đó. ClickHouse phải mở ${s.length} tệp cột và đọc ít nhất một granule 8192 dòng trong mỗi tệp chỉ để lấy một dòng. Vẫn nhanh theo nghĩa tuyệt đối, nhưng không phải việc nó được thiết kế để làm.</div>`;
        return;
      }
      out.innerHTML = `<div class="stats"><span>Theo hàng <b class="r">${fmtB(rowB)}</b></span><span>Theo cột <b class="c3">${fmtB(colB)}</b></span><span>Đọc ít hơn <b>${(rowB / colB).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}×</b></span>
        <span>Ở 1 GB/s: <b>${(rowB / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} s</b> và <b>${(colB / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} s</b></span></div>
        <div class="small muted">${fmtN(N)} dòng, mỗi dòng ${ROW_W} byte trên ${HIT_COLS.length} cột. Truy vấn dùng ${s.length} cột (${s.map(i => HIT_COLS[i][0]).join(", ")}).${comp ? " Tỷ lệ nén từng cột là giả định minh hoạ, dữ liệu thật hãy đo bằng system.columns." : " Chưa tính nén."} Lưu theo hàng ở đây coi như không nén.</div>`;
    }
    c.seg("preset", v => setPreset(v));
    N = 10 ** c.range("n", v => fmtN(10 ** v), v => { N = 10 ** v; draw(); })();
    comp = c.check("comp", v => { comp = v; draw(); })();
    setPreset("avg");
    const SPEED = W / 3.2;
    loop(svg, dt => {
      if (!sel.size || preset === "point") { hi.sweep(); heads.sweep(); return; }
      if (tr >= W) { hold += dt; if (hold > 1.2) { tr = tc = 0; hold = 0; } }
      else { tr = Math.min(W, tr + SPEED * dt); tc += SPEED * dt; }
      A(hi.get("r", "rect", { y: YR - 4, height: H + 8, rx: 3, style: "fill:var(--c2);opacity:.22" }), { x: X0, width: tr.toFixed(1) });
      A(heads.get("hr", "rect", { y: YR - 7, width: 3, height: H + 14, class: "f1" }), { x: (X0 + tr - 1.5).toFixed(1) });
      // đầu đọc cột: đi tuần tự qua các đoạn được chọn, bỏ qua đoạn khác
      let left = tc, hx = null;
      for (const s of segs) {
        if (!sel.has(s.i)) continue;
        const len = s.x1 - s.x0, d = Math.min(len, Math.max(0, left));
        A(hi.get("c" + s.i, "rect", { y: YC - 4, height: H + 8, rx: 3, style: "fill:var(--c2);opacity:.22" }), { x: s.x0.toFixed(1), width: d.toFixed(1) });
        if (left > 0 && left <= len) hx = s.x0 + left;
        left -= len;
      }
      const done = left > 0;
      A(heads.get("hc", "rect", { y: YC - 7, width: 3, height: H + 14 }), { x: ((hx ?? X0) - 1.5).toFixed(1), class: "f1", opacity: hx == null ? 0 : 1 });
      A(heads.get("done", "text", { y: YC - 14, class: "end sm b", style: "fill:var(--c3)" }), { x: 740, text: done ? `✓ xong khi dải trên mới đi ${Math.round(100 * tr / W)}%` : "" });
      hi.sweep(); heads.sweep();
    });
  }

  /* ======================================================
     Codec: Delta, DoubleDelta, đo byte
     ====================================================== */
  // số bit DoubleDelta theo các ngưỡng của bộ mã kiểu Gorilla
  function ddBits(dd) {
    if (dd === 0) return 1;
    if (dd >= -63 && dd <= 64) return 2 + 7;
    if (dd >= -255 && dd <= 256) return 3 + 9;
    if (dd >= -2047 && dd <= 2048) return 4 + 12;
    if (dd >= -(2 ** 31) && dd < 2 ** 31) return 5 + 32;
    return 5 + 64;
  }
  function genSeries(kind, jit, n = 1000) {
    const r = mulberry32(kind === "ts" ? 11 : kind === "counter" ? 22 : 33), xs = [];
    if (kind === "ts") { let x = 1734600000; for (let i = 0; i < n; i++) { xs.push(x); const u = r(); x += u < jit / 100 ? (u < jit / 1000 ? 30 + Math.floor(r() * 300) : Math.floor(r() * 4)) : 1; } }
    else if (kind === "counter") { let x = 5e9; for (let i = 0; i < n; i++) { xs.push(x); x += Math.floor(r() * (8 + jit * 6)); } }
    else for (let i = 0; i < n; i++) xs.push(Math.floor(r() * 2 ** 21) * 2 ** 32 + Math.floor(r() * 2 ** 32));
    return { xs, w: kind === "ts" ? 4 : 8 };
  }
  function writeInt(dv, off, v, w) { if (w === 4) dv.setUint32(off, v >>> 0, true); else dv.setBigUint64(off, BigInt.asUintN(64, BigInt(v)), true); }
  function encodeRaw(xs, w) { const b = new Uint8Array(xs.length * w), dv = new DataView(b.buffer); xs.forEach((v, i) => writeInt(dv, i * w, v, w)); return b; }
  function encodeDelta(xs, w) { return encodeRaw(xs.map((v, i) => i ? v - xs[i - 1] : v), w); }
  function encodeDD(xs, w) {
    // giá trị đầu và delta đầu ghi nguyên độ rộng, sau đó mỗi Δ² một mã độ dài thay đổi
    const bits = [];
    const put = (v, nb) => { for (let k = nb - 1; k >= 0; k--) bits.push(Math.floor(v / 2 ** k) % 2); };
    const putSigned = (v, nb) => put(v < 0 ? v + 2 ** nb : v, nb);
    const head = encodeRaw(xs.slice(0, 1).concat(xs.length > 1 ? [xs[1] - xs[0]] : []), w);
    let total = head.length * 8;
    for (let i = 2; i < xs.length; i++) {
      const dd = (xs[i] - xs[i - 1]) - (xs[i - 1] - xs[i - 2]), nb = ddBits(dd); total += nb;
      if (nb === 1) put(0, 1);
      else if (nb === 9) { put(0b10, 2); putSigned(dd, 7); }
      else if (nb === 12) { put(0b110, 3); putSigned(dd, 9); }
      else if (nb === 16) { put(0b1110, 4); putSigned(dd, 12); }
      else if (nb === 37) { put(0b11110, 5); putSigned(dd, 32); }
      else { put(0b11111, 5); const big = BigInt.asUintN(64, (BigInt(xs[i]) - BigInt(xs[i - 1])) - (BigInt(xs[i - 1]) - BigInt(xs[i - 2]))); for (let k = 63; k >= 0; k--) bits.push(Number((big >> BigInt(k)) & 1n)); }
    }
    const body = new Uint8Array(Math.ceil(bits.length / 8));
    bits.forEach((b, i) => { if (b) body[i >> 3] |= 128 >> (i & 7); });
    const all = new Uint8Array(head.length + body.length); all.set(head); all.set(body, head.length);
    return { bytes: all, bits: total };
  }
  function entropyBytes(u8) { const f = new Array(256).fill(0); u8.forEach(b => f[b]++); let h = 0; f.forEach(c => { if (c) { const p = c / u8.length; h -= p * Math.log2(p); } }); return Math.ceil(h * u8.length / 8); }
  async function deflateSize(u8) {
    if (typeof CompressionStream === "undefined") return { n: entropyBytes(u8), est: true };
    const cs = new CompressionStream("deflate-raw"), w = cs.writable.getWriter();
    w.write(u8); w.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    return { n: buf.byteLength, est: false };
  }
  function codec() {
    const root = document.getElementById("w-codec"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const PX0 = 20, PX1 = 470, SHOW = 120;
    E("text", { x: PX0, y: 16, class: "b sm", text: "giá trị gốc (120 giá trị đầu)" }, svg);
    E("text", { x: PX0, y: 136, class: "b sm", text: "sau phép biến đổi" }, svg);
    E("text", { x: 500, y: 16, class: "b sm", text: "kích thước 1 000 giá trị" }, svg);
    const valLine = E("path", { class: "wire", style: "stroke:var(--c1);stroke-width:2" }, svg);
    E("line", { x1: PX0, y1: 190, x2: PX1, y2: 190, class: "wire dim" }, svg);
    const barsG = E("g", {}, svg), sizeG = E("g", {}, svg), lblG = E("g", {}, svg);
    const bars = new Pool(barsG), sizes = new Pool(sizeG);
    const tLbl = E("text", { x: PX1, y: 136, class: "end xs mut" }, lblG);
    let kind, cod, jit, token = 0;
    async function draw() {
      const my = ++token;
      const { xs, w } = genSeries(kind, jit);
      const sh = xs.slice(0, SHOW), lo = Math.min(...sh), hi = Math.max(...sh), sx = i => PX0 + (PX1 - PX0) * i / (SHOW - 1);
      const sy = v => 110 - 80 * (hi === lo ? .5 : (v - lo) / (hi - lo));
      A(valLine, { d: sh.map((v, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ") });
      const tv = xs.map((v, i) => cod === "none" ? v : cod === "delta" ? (i ? v - xs[i - 1] : 0) : (i > 1 ? (v - xs[i - 1]) - (xs[i - 1] - xs[i - 2]) : 0)).slice(0, SHOW);
      const am = Math.max(1, ...tv.map(v => Math.abs(cod === "none" ? v - lo : v)));
      tv.forEach((v, i) => {
        const vv = cod === "none" ? v - lo : v, h = 40 * vv / am;
        A(bars.get("b" + i, "rect", { width: Math.max(1, (PX1 - PX0) / SHOW - 1).toFixed(2) }), { x: (sx(i) - 1).toFixed(1), y: (h >= 0 ? 190 - h : 190).toFixed(1), height: Math.max(0.8, Math.abs(h)).toFixed(1), class: vv === 0 ? "fm" : "f2" });
      });
      bars.sweep();
      A(tLbl, { text: cod === "none" ? "không biến đổi (vẽ x − min)" : cod === "delta" ? `Δx, lớn nhất |${fmt(am)}|` : `Δ²x, lớn nhất |${fmt(am)}|` });
      const raw = encodeRaw(xs, w);
      let tr, trBits = null;
      if (cod === "none") tr = raw;
      else if (cod === "delta") tr = encodeDelta(xs, w);
      else { const e = encodeDD(xs, w); tr = e.bytes; trBits = e.bits; }
      const [dRaw, dTr] = await Promise.all([deflateSize(raw), deflateSize(tr)]);
      if (my !== token) return;
      const rows = [["dữ liệu gốc", raw.length, "fm"], ["gốc + nén chung", dRaw.n, "f1"],
        [cod === "none" ? "(không biến đổi)" : cod === "delta" ? "sau Delta" : "sau DoubleDelta", tr.length, "f2"], ["biến đổi + nén chung", dTr.n, "f3"]];
      const BX = 500, BW = 160;
      rows.forEach(([lab, n, cls], i) => {
        const y = 34 + i * 50, len = Math.max(2, BW * n / raw.length);
        A(sizes.get("l" + i, "text", { x: BX, class: "xs" }), { y, text: lab });
        A(sizes.get("r" + i, "rect", { x: BX, height: 16, rx: 3 }), { y: y + 6, width: len.toFixed(1), class: cls });
        A(sizes.get("t" + i, "text", { class: "xs mono" }), { x: (BX + len + 6).toFixed(1), y: y + 18, text: fmtB(n) });
      });
      sizes.sweep();
      const best = dTr.n, ratio = raw.length / best;
      let extra = "";
      if (cod === "dd") {
        const all = xs.slice(2).map((v, i) => (v - xs[i + 1]) - (xs[i + 1] - xs[i]));
        const z = all.filter(d => d === 0).length, s = all.filter(d => d !== 0 && ddBits(d) <= 16).length;
        extra = ` Δ² bằng 0 ở <b>${pct(z, all.length)}</b> vị trí (1 bit mỗi giá trị), nhỏ ở ${pct(s, all.length)} (9 tới 16 bit), còn lại tốn 37 hoặc 69 bit. Tổng ${fmt(trBits)} bit.`;
      }
      const note = kind === "random" ? " ID ngẫu nhiên không có cấu trúc nào để khai thác: biến đổi không giúp gì, có khi còn làm to ra. Với cột như vậy chỉ nên dùng nén chung." :
        cod === "delta" ? " Delta không tự làm nhỏ dữ liệu (mỗi hiệu vẫn chiếm đủ " + w + " byte), nhưng biến số lớn thành số nhỏ lặp lại, nên nén chung phía sau ép được mạnh hơn hẳn." :
        cod === "none" ? " Nén chung vẫn tìm được cấu trúc trong các byte cao giống nhau, nhưng không thấy được quy luật 'tăng đều'." : "";
      out.innerHTML = `<div class="stats"><span>Gốc <b>${fmtB(raw.length)}</b></span><span>Chỉ nén chung <b class="c1">${fmtB(dRaw.n)}</b></span><span>${cod === "none" ? "Không biến đổi" : cod === "delta" ? "Delta" : "DoubleDelta"} + nén chung <b class="c3">${fmtB(best)}</b></span><span>Tỷ lệ <b>${ratio.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}×</b></span></div>
        <div class="small">${extra}${note}${dTr.est ? " <i>(Trình duyệt không có CompressionStream: kích thước nén chung là ước lượng entropy bậc 0.)</i>" : ""}</div>`;
    }
    kind = c.seg("data", v => { kind = v; draw(); })();
    cod = c.seg("codec", v => { cod = v; draw(); })();
    jit = c.range("jit", v => v + "%", v => { jit = v; draw(); })();
    draw();
  }

  /* ======================================================
     Chỉ mục thưa: granule nào phải đọc
     ====================================================== */
  const IDX = { G: 32, K: 32 };
  function makeHits() {
    const r = mulberry32(7), W = [30, 8, 12, 20, 5, 10, 8, 7], tot = W.reduce((a, b) => a + b, 0), rows = [];
    for (let i = 0; i < IDX.G * IDX.K; i++) {
      let u = r() * tot, cid = 1; for (const w of W) { if ((u -= w) < 0) break; cid++; }
      rows.push({ c: Math.min(8, cid), d: 1 + Math.floor(r() * 14), u: Math.floor(r() * 1e6) });
    }
    return rows;
  }
  // khoá của dòng theo thứ tự ORDER BY
  const keyOf = (row, order) => order === "cd" ? [row.c, row.d] : order === "dc" ? [row.d, row.c] : [row.u];
  // granule [s, e] (theo thứ tự từ điển) có thể chứa dòng thoả điều kiện? conds[k] = [lo, hi] trên cột khoá k, null = không ràng buộc
  function granuleMayMatch(s, e, conds) {
    const inR = (x, cnd) => !cnd || (x >= cnd[0] && x <= cnd[1]);
    const meet = (a0, a1, cnd) => !cnd || (Math.max(a0, cnd[0]) <= Math.min(a1, cnd[1]));
    if (s.length === 1) return meet(s[0], e ? e[0] : Infinity, conds[0]);
    const e0 = e ? e[0] : Infinity, e1 = e ? e[1] : Infinity, A0 = conds[0], B = conds[1];
    if (s[0] === e0) return inR(s[0], A0) && meet(s[1], e1, B);
    if (inR(s[0], A0) && meet(s[1], Infinity, B)) return true;
    if (e0 !== Infinity && inR(e0, A0) && meet(-Infinity, e1, B)) return true;
    return !A0 || (A0[1] > s[0] && A0[0] < e0);
  }
  function selectGranules(rows, order, q, cv, dv) {
    const sorted = rows.slice().sort((a, b) => { const ka = keyOf(a, order), kb = keyOf(b, order); return ka[0] - kb[0] || (ka[1] ?? 0) - (kb[1] ?? 0); });
    const marks = []; for (let g = 0; g < IDX.G; g++) marks.push(keyOf(sorted[g * IDX.K], order));
    const cc = q !== "d" ? [cv, cv] : null, dc = q !== "c" ? [dv, dv] : null;
    const conds = order === "cd" ? [cc, dc] : order === "dc" ? [dc, cc] : [null];
    const match = row => (!cc || row.c === cv) && (!dc || row.d === dv);
    const gr = marks.map((s, g) => {
      const may = granuleMayMatch(s, marks[g + 1], conds);
      const m = sorted.slice(g * IDX.K, (g + 1) * IDX.K).filter(match).length;
      return { may, m };
    });
    return { sorted, marks, gr };
  }
  function sparseIndex() {
    const root = document.getElementById("w-index"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const rows = makeHits(), X0 = 20, W = 720, GW = W / IDX.G, YG = 96, HG = 56;
    const CCOL = ["var(--c1)", "var(--c5)", "var(--c4)", "var(--c3)", "var(--gold)", "var(--red)", "var(--c2)", "var(--muted)"];
    const bandG = E("g", {}, svg), gG = E("g", {}, svg), mG = E("g", {}, svg);
    const lab1 = E("text", { x: X0, y: 14, class: "xs mut" }, svg), lab2 = E("text", { x: X0, y: 50, class: "xs mut" }, svg);
    const scan = E("rect", { y: YG - 4, height: HG + 8, width: 3, class: "f1" }, svg);
    let order, q, cv, dv, res, sweep = 0;
    function draw() {
      res = selectGranules(rows, order, q, cv, dv);
      bandG.innerHTML = ""; gG.innerHTML = ""; mG.innerHTML = "";
      const rw = W / res.sorted.length;
      res.sorted.forEach((r, i) => {
        E("rect", { x: (X0 + i * rw).toFixed(2), y: 20, width: (rw + 0.3).toFixed(2), height: 18, style: `fill:${CCOL[r.c - 1]};opacity:${q !== "d" && r.c === cv ? 1 : .45}` }, bandG);
        E("rect", { x: (X0 + i * rw).toFixed(2), y: 56, width: (rw + 0.3).toFixed(2), height: 18, style: `fill:var(--c4);opacity:${q !== "c" && r.d === dv ? 1 : (0.08 + 0.5 * r.d / 14).toFixed(2)}` }, bandG);
      });
      A(lab1, { text: "CounterID của từng dòng theo thứ tự lưu trên đĩa (mỗi màu một giá trị)" });
      A(lab2, { text: "EventDate của từng dòng (càng đậm càng muộn)" });
      res.gr.forEach((g, i) => {
        const x = X0 + i * GW;
        g.el = E("rect", { x: x + 1, y: YG, width: GW - 2, height: HG, rx: 3, class: "box" }, gG);
        g.fill = E("rect", { x: x + 1, y: YG + HG, width: GW - 2, height: 0, rx: 2, class: "f2" }, gG);
        const k = res.marks[i];
        E("text", { x: x + GW / 2, y: YG + HG + 10, class: "xs mono", "text-anchor": "end", transform: `rotate(-60 ${x + GW / 2} ${YG + HG + 10})`, text: k.length === 1 ? String(k[0]).padStart(6, "0").slice(0, 3) + "…" : `(${k[0]},${k[1]})` }, mG);
      });
      E("text", { x: X0, y: YG - 8, class: "xs mut", text: "32 granule · nhãn bên dưới là mark (khoá dòng đầu granule)" }, mG);
      sweep = 0;
      const read = res.gr.filter(g => g.may).length, hit = res.gr.reduce((a, g) => a + g.m, 0), readRows = read * IDX.K;
      const keyName = order === "cd" ? "(CounterID, EventDate)" : order === "dc" ? "(EventDate, CounterID)" : "(UserID)";
      const cond = q === "c" ? `CounterID = ${cv}` : q === "d" ? `EventDate = ${dv}` : `CounterID = ${cv} AND EventDate = ${dv}`;
      let why;
      if (order === "u") why = "Khoá sắp xếp là UserID, không liên quan tới điều kiện: chỉ mục không loại được granule nào, phải quét toàn bộ.";
      else if ((order === "cd" && q === "c") || (order === "dc" && q === "d")) why = "Điều kiện nằm trên cột đầu của khoá: các dòng khớp nằm liền một dải, tìm nhị phân trên mark là ra ngay.";
      else if (q === "cd") why = "Điều kiện trên cả hai cột của khoá: dải cần đọc hẹp nhất.";
      else why = "Điều kiện chỉ nằm trên cột thứ hai của khoá. Chỉ loại được những granule mà cột đầu giữ nguyên một giá trị từ mark này tới mark sau (khi đó cột thứ hai mới có thứ tự). Cột đầu càng ít giá trị khác nhau thì càng loại được nhiều.";
      out.innerHTML = `<div class="mono small">ORDER BY ${keyName} · WHERE ${cond}</div>
        <div class="stats"><span>Granule phải đọc <b class="c2">${read}/${IDX.G}</b> (${pct(read, IDX.G)})</span><span>Trên bảng thật ≈ <b>${fmt(read * 8192)}</b> dòng</span><span>Dòng thực sự khớp <b class="c3">${pct(hit, readRows)}</b> số dòng đã đọc</span></div>
        <div class="small">${why}</div>`;
    }
    order = c.seg("order", v => { order = v; draw(); })();
    q = c.seg("q", v => { q = v; draw(); })();
    cv = c.range("c", null, v => { cv = v; draw(); })();
    dv = c.range("d", null, v => { dv = v; draw(); })();
    draw();
    loop(svg, dt => {
      sweep = Math.min(IDX.G + 6, sweep + dt * 26);
      res.gr.forEach((g, i) => {
        const on = i < sweep;
        A(g.el, { style: on && g.may ? "fill:color-mix(in srgb, var(--c2) 26%, var(--paper));stroke:var(--c2)" : on ? "opacity:.35" : "" });
        const h = on && g.may ? HG * g.m / IDX.K : 0;
        A(g.fill, { y: (YG + HG - h).toFixed(1), height: h.toFixed(1) });
      });
      const sx = X0 + Math.min(IDX.G, sweep) * GW;
      A(scan, { x: sx.toFixed(1), opacity: sweep < IDX.G ? 1 : 0 });
    });
  }

  /* ======================================================
     Insert → part → merge nền, "too many parts"
     ====================================================== */
  const MERGE = { DELAY: 60, THROW: 100, THREADS: 2, PER_PART: 0.12, ROWS_PER_S: 6e7, CAP: 2e8, WIN: 6 };
  // chọn cửa sổ liên tiếp các part rảnh có tổng dòng nhỏ nhất
  function pickMerge(parts) {
    let best = null;
    let i = 0;
    while (i < parts.length) {
      if (parts[i].busy || parts[i].rows >= MERGE.CAP) { i++; continue; }
      let j = i; while (j < parts.length && !parts[j].busy && parts[j].rows < MERGE.CAP) j++;
      const run = parts.slice(i, j);
      if (run.length >= 3) {
        const L = Math.min(MERGE.WIN, run.length);
        for (let k = 0; k + L <= run.length; k++) {
          const w = run.slice(k, k + L), s = w.reduce((a, p) => a + p.rows, 0);
          if (s <= MERGE.CAP && (!best || s < best.s)) best = { w, s };
        }
      }
      i = j;
    }
    return best;
  }
  function mergeSim() {
    const root = document.getElementById("w-merge"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), msg = root.querySelector(".msg");
    const ROWS = [1, 10, 100, 1000, 10000, 100000, 1000000];
    const X0 = 20, X1 = 740, Y0 = 52, PH = 20, GAP = 3;
    E("text", { x: X0, y: 18, class: "b sm", text: "Các part đang hoạt động trong một partition" }, svg);
    E("rect", { x: 420, y: 8, width: 320, height: 14, rx: 7, class: "box2" }, svg);
    const gauge = E("rect", { x: 420, y: 8, height: 14, rx: 7 }, svg);
    E("line", { x1: 420 + 320 * MERGE.DELAY / MERGE.THROW, y1: 4, x2: 420 + 320 * MERGE.DELAY / MERGE.THROW, y2: 26, class: "dash", style: "stroke:var(--gold)" }, svg);
    E("text", { x: 420 + 320 * MERGE.DELAY / MERGE.THROW, y: 38, class: "mid xs mut", text: `delay ${MERGE.DELAY}` }, svg);
    E("text", { x: 740, y: 38, class: "end xs mut", text: `throw ${MERGE.THROW}` }, svg);
    const gaugeT = E("text", { x: 412, y: 19, class: "end xs mono" }, svg);
    const partsG = E("g", {}, svg), pool = new Pool(partsG);
    let parts, nid, tIns, buf, tBuf, threads, rejected, madeEMA, insEMA, rowsEMA, flash;
    function reset() { parts = []; nid = 0; tIns = 0; buf = 0; tBuf = 0; threads = []; rejected = 0; madeEMA = 0; insEMA = 0; rowsEMA = 0; flash = 0; }
    reset();
    const rate = c.range("rate", v => v + "/s");
    const rowsI = c.range("rows", v => fmt(ROWS[v]));
    const asyncOn = c.check("async");
    c.btn("reset", reset);
    let made = 0, ins = 0, rowsIn = 0;
    function newPart(rows) { parts.push({ id: ++nid, rows, level: 0, busy: false, x: null, y: null, a: 0 }); made++; }
    loop(svg, dt => {
      if (!dt) return;
      const n = parts.length;
      const slow = n > MERGE.DELAY ? 1 + (n - MERGE.DELAY) / (MERGE.THROW - MERGE.DELAY) : 1;
      tIns += dt * rate() / slow;
      while (tIns >= 1) {
        tIns -= 1; ins++;
        const r = ROWS[rowsI()];
        if (asyncOn()) { buf += r; rowsIn += r; }
        else if (parts.length >= MERGE.THROW) { rejected++; flash = 1; }
        else { newPart(r); rowsIn += r; }
      }
      if (asyncOn()) {
        tBuf += dt;
        // xả bộ đệm sau ~200 ms hoặc khi đủ lớn (async_insert_busy_timeout_max_ms, async_insert_max_data_size)
        if (buf > 0 && (tBuf >= 0.2 || buf >= 100000)) { if (parts.length >= MERGE.THROW) { rejected++; flash = 1; } else newPart(buf); buf = 0; tBuf = 0; }
      } else if (buf) { newPart(buf); buf = 0; }
      // luồng merge
      threads = threads.filter(m => {
        m.t += dt;
        if (m.t < m.dur) return true;
        const first = parts.indexOf(m.w[0]);
        const np = { id: ++nid, rows: m.s, level: Math.max(...m.w.map(p => p.level)) + 1, busy: false, x: m.w[0].x, y: m.w[0].y, a: 1, fresh: 1 };
        parts = parts.filter(p => !m.w.includes(p));
        parts.splice(Math.max(0, first), 0, np);
        return false;
      });
      while (threads.length < MERGE.THREADS) {
        const b = pickMerge(parts); if (!b) break;
        b.w.forEach(p => p.busy = true);
        threads.push({ w: b.w, s: b.s, t: 0, dur: MERGE.PER_PART * b.w.length + b.s / MERGE.ROWS_PER_S });
      }
      const k = 1 - Math.exp(-dt / 2);
      madeEMA += (made / dt - madeEMA) * k; insEMA += (ins / dt - insEMA) * k; rowsEMA += (rowsIn / dt - rowsEMA) * k; made = 0; ins = 0; rowsIn = 0;
      flash = Math.max(0, flash - dt * 2);
      // vẽ
      let x = X0, y = Y0;
      const shown = parts.slice(0, 160);
      shown.forEach(p => {
        const w = 8 + 9 * Math.log10(Math.max(1, p.rows));
        if (x + w > X1) { x = X0; y += PH + GAP; }
        p.x = p.x == null ? x : approach(p.x, x, dt, 12); p.y = p.y == null ? y : approach(p.y, y, dt, 12);
        p.a = Math.min(1, p.a + dt * 4); if (p.fresh) p.fresh = Math.max(0, p.fresh - dt * 1.5);
        const op = Math.min(1, 0.35 + 0.16 * p.level);
        A(pool.get("p" + p.id, "rect", { height: PH, rx: 3, class: "cell" }), {
          x: p.x.toFixed(1), y: p.y.toFixed(1), width: w.toFixed(1),
          style: `fill:${p.fresh ? "var(--c3)" : "var(--c2)"};opacity:${(op * p.a).toFixed(2)};${p.busy ? "stroke:var(--c3);stroke-width:2;stroke-dasharray:3 2" : ""}`,
        });
        x += w + GAP;
      });
      A(pool.get("more", "text", { class: "xs mut" }), { x: X0, y: 262, text: parts.length > shown.length ? `… và ${parts.length - shown.length} part nữa không vẽ hết` : "" });
      pool.sweep();
      const n2 = parts.length, gw = 320 * Math.min(1, n2 / MERGE.THROW);
      A(gauge, { width: Math.max(14, gw).toFixed(1), style: `fill:${n2 >= MERGE.THROW ? "var(--red)" : n2 > MERGE.DELAY ? "var(--gold)" : "var(--c3)"}` });
      A(gaugeT, { text: `${n2} part`, style: flash ? "fill:var(--red)" : "" });
      stats.innerHTML = `<span>Part đang hoạt động <b class="${n2 > MERGE.DELAY ? "r" : "c3"}">${n2}</b></span><span>Insert <b>${insEMA.toFixed(1)}/s</b></span><span>Part mới <b class="c2">${madeEMA.toFixed(1)}/s</b></span><span>Dòng <b>${fmt(rowsEMA)}/s</b></span><span>Merge đang chạy <b class="c3">${threads.length}/${MERGE.THREADS}</b></span><span>Insert bị từ chối <b class="${rejected ? "r" : ""}">${fmt(rejected)}</b></span>`;
      msg.innerHTML = n2 >= MERGE.THROW ? `<span class="bad"><b>DB::Exception: Too many parts (${n2}).</b> Merges are processing significantly slower than inserts.</span> Server từ chối insert cho tới khi merge kéo số part xuống.`
        : n2 > MERGE.DELAY ? `<span style="color:var(--gold)">Vượt parts_to_delay_insert: server cố ý làm chậm mỗi insert để merge kịp đuổi theo.</span>`
        : asyncOn() ? "async_insert: các insert nhỏ được gom trong bộ đệm của server, mỗi khoảng 200 ms mới ghi ra một part." : "Ổn định: merge nền gộp part kịp với tốc độ insert. Mỗi merge tốn một chi phí cố định cho mỗi part, dù part to hay nhỏ.";
    });
  }

  /* ======================================================
     Data skipping index minmax
     ====================================================== */
  function skipIndex() {
    const root = document.getElementById("w-skip"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const NG = 64, RPG = 16, X0 = 34, X1 = 740, Y0 = 18, Y1 = 206, sy = v => Y1 - (Y1 - Y0) * v / 100;
    const DATA = {};
    ["trend", "burst", "random"].forEach((k, s) => {
      const r = mulberry32(100 + s), v = [];
      const bursts = [[150, 200], [520, 560], [800, 830]];
      for (let i = 0; i < NG * RPG; i++) {
        let x;
        if (k === "trend") x = 6 + 80 * i / (NG * RPG) + (r() - .5) * 18;
        else if (k === "burst") x = bursts.some(([a, b]) => i >= a && i < b) ? 55 + r() * 45 : 4 + r() * 32;
        else x = r() * 100;
        v.push(Math.max(0, Math.min(100, x)));
      }
      DATA[k] = v;
    });
    for (let k = 0; k <= 100; k += 25) { E("line", { x1: X0, y1: sy(k), x2: X1, y2: sy(k), class: "wire", style: "stroke-opacity:.25" }, svg); E("text", { x: X0 - 6, y: sy(k) + 4, class: "end xs mut", text: k }, svg); }
    E("text", { x: X0, y: 236, class: "xs mut", text: "thứ tự lưu trên đĩa (ORDER BY ts) →" }, svg);
    const blkG = E("g", {}, svg), dotG = E("g", {}, svg), lnG = E("g", {}, svg);
    const thr = E("line", { x1: X0, x2: X1, class: "dash", style: "stroke:var(--c1);stroke-width:2" }, lnG);
    const thrT = E("text", { x: X1, class: "end sm b", style: "fill:var(--c1)" }, lnG);
    const dots = [];
    for (let i = 0; i < NG * RPG; i++) dots.push(E("circle", { cx: (X0 + (X1 - X0) * (i + .5) / (NG * RPG)).toFixed(1), r: 1.6 }, dotG));
    let data, X, g;
    function draw() {
      const v = DATA[data];
      blkG.innerHTML = "";
      const nb = Math.ceil(NG / g), bw = (X1 - X0) / nb;
      let readB = 0, hits = 0;
      for (let b = 0; b < nb; b++) {
        const seg = v.slice(b * g * RPG, (b + 1) * g * RPG), mn = Math.min(...seg), mx = Math.max(...seg), read = mx > X;
        if (read) readB++;
        const x = X0 + b * bw;
        E("rect", { x: x + .5, y: Y0, width: bw - 1, height: Y1 - Y0, class: read ? "f2" : "fm", style: `opacity:${read ? .16 : .05}` }, blkG);
        E("rect", { x: x + bw / 2 - 2, y: sy(mx), width: 4, height: Math.max(1, sy(mn) - sy(mx)), rx: 2, class: read ? "f4" : "fm", style: `opacity:${read ? .8 : .45}` }, blkG);
      }
      v.forEach((x, i) => { const hit = x > X; if (hit) hits++; A(dots[i], { cy: sy(x).toFixed(1), class: hit ? "f3" : "fm", opacity: hit ? 1 : .55 }); });
      A(thr, { y1: sy(X), y2: sy(X) }); A(thrT, { y: sy(X) - 6, text: `duration > ${X}` });
      const readG = Math.min(NG, readB * g);
      out.innerHTML = `<div class="stats"><span>Khối index đọc <b class="c2">${readB}/${nb}</b></span><span>Granule đọc <b class="c2">${readG}/${NG}</b> (${pct(readG, NG)})</span><span>Dòng khớp <b class="c3">${fmt(hits)}</b> / ${fmt(NG * RPG)}</span></div>
        <div class="small">${data === "random" ? "Giá trị rải đều: khối nào cũng có cả giá trị nhỏ lẫn lớn, max của khối gần như luôn vượt ngưỡng. Index không bỏ qua được gì mà vẫn tốn công kiểm tra." : data === "trend" ? "Giá trị tương quan với thứ tự lưu (ví dụ thời gian phản hồi tăng dần theo ngày): mọi khối ở phần đầu đều có max dưới ngưỡng và bị bỏ qua." : "Các giá trị lớn tụ thành vài đợt: chỉ những khối chứa đợt đột biến phải đọc."} ${g > 1 ? `GRANULARITY ${g}: mỗi mục index tóm tắt ${g} granule, index nhỏ hơn nhưng khối to hơn nên khó bỏ qua hơn.` : ""}</div>`;
    }
    data = c.seg("data", v => { data = v; draw(); })();
    X = c.range("x", null, v => { X = v; draw(); })();
    g = c.range("g", null, v => { g = v; draw(); })();
    draw();
  }

  /* ======================================================
     ReplacingMergeTree / SummingMergeTree
     ====================================================== */
  function replacing() {
    const root = document.getElementById("w-replacing"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CITY = ["Hà Nội", "Huế", "Đà Nẵng", "Cần Thơ", "Vinh", "Hội An"], KEYS = ["u1", "u2", "u3", "u4"], PAGES = ["/", "/cart", "/blog", "/help"];
    const PW = 140, PH = 108, pool = new Pool(E("g", {}, svg));
    let eng, parts, nid, ver, msg;
    const keyCol = () => eng === "rep" ? "user_id" : "page";
    function collapse(rows) {
      const m = new Map();
      rows.slice().sort((a, b) => a.k.localeCompare(b.k)).forEach(r => {
        const o = m.get(r.k);
        if (!o) m.set(r.k, { ...r });
        else if (eng === "rep") { if (r.v >= o.v) m.set(r.k, { ...r }); }
        else o.n += r.n;
      });
      return [...m.values()];
    }
    function ins(silent) {
      const r = Math.random, n = 2 + Math.floor(r() * 2), rows = [], used = new Set();
      for (let i = 0; i < n; i++) {
        let k; do k = pick(eng === "rep" ? KEYS : PAGES); while (used.has(k)); used.add(k);
        rows.push(eng === "rep" ? { k, city: pick(CITY), v: ++ver } : { k, n: 1 + Math.floor(r() * 9) });
      }
      rows.sort((a, b) => a.k.localeCompare(b.k));
      parts.push({ id: ++nid, rows, level: 0, x: null, y: null, a: 0 });
      if (!silent) msg = `INSERT tạo part #${nid} với ${n} dòng, đã sắp theo ${keyCol()}.`;
      if (parts.length > 8) { mergeTwo(true); msg += " Có hơn 8 part nên merge nền tự gộp hai part cũ nhất."; }
      upd();
    }
    function mergeTwo(silent) {
      if (parts.length < 2) { msg = "Chỉ còn một part, không có gì để gộp."; upd(); return; }
      const [a, b] = parts, rows = collapse(a.rows.concat(b.rows));
      const np = { id: ++nid, rows, level: Math.max(a.level, b.level) + 1, x: a.x, y: a.y, a: 1, fresh: 1 };
      parts.splice(0, 2, np);
      if (!silent) msg = `Merge part #${a.id} và #${b.id} → #${np.id}: ${a.rows.length + b.rows.length} dòng còn ${rows.length}. ${eng === "rep" ? "Với mỗi user_id chỉ giữ dòng có ver lớn nhất." : "Các dòng cùng page được cộng views."} Các part khác chưa được đụng tới, nên vẫn có thể còn trùng.`;
      upd();
    }
    function opt() { if (parts.length < 2) { msg = "Đã chỉ còn một part."; upd(); return; } while (parts.length > 1) mergeTwo(true); msg = "OPTIMIZE TABLE … FINAL: ép gộp mọi part thành một. Đúng, nhưng viết lại toàn bộ bảng, chỉ nên dùng để bảo trì."; upd(); }
    function reset() { parts = []; nid = 0; ver = 0; for (let i = 0; i < 3; i++) ins(true); msg = "Ba lần INSERT tạo ba part. Thử SELECT có và không có FINAL."; upd(); }
    function upd() {
      const all = parts.flatMap(p => p.rows), fin = final(), res = fin ? collapse(all) : all.slice().sort((a, b) => a.k.localeCompare(b.k)), cnt = {};
      all.forEach(r => cnt[r.k] = (cnt[r.k] || 0) + 1);
      const truth = collapse(all);
      const head = eng === "rep" ? "<tr><th>user_id</th><th>city</th><th>ver</th></tr>" : "<tr><th>page</th><th>views</th></tr>";
      const body = res.map(r => `<tr class="${!fin && cnt[r.k] > 1 ? "bad" : ""}"><td>${r.k}</td>${eng === "rep" ? `<td>${r.city}</td><td>${r.v}</td>` : `<td>${r.n}</td>`}</tr>`).join("");
      const dup = !fin && res.length !== truth.length;
      out.innerHTML = `<div class="small">${msg}</div><div class="mono small" style="margin-top:6px">SELECT * FROM ${eng === "rep" ? "users" : "page_views"}${fin ? " FINAL" : ""} ORDER BY ${keyCol()}</div><table class="mini">${head}${body}</table>
        <div class="small">${dup ? `<span class="bad">${res.length} dòng, nhưng chỉ có ${truth.length} ${keyCol()} khác nhau: các dòng đỏ là bản chưa được gộp.</span>${eng === "sum" ? " Muốn đúng mà không cần FINAL: <code>SELECT page, sum(views) … GROUP BY page</code>." : " Muốn đúng mà không cần FINAL: <code>argMax(city, ver) … GROUP BY user_id</code>."}` : `<span class="good">${res.length} dòng, mỗi ${keyCol()} một dòng.</span>${fin && parts.length > 1 ? " FINAL gộp lúc đọc, các part trên đĩa vẫn nguyên." : ""}`}</div>`;
    }
    eng = c.seg("eng", v => { eng = v; reset(); })();
    const final = c.check("final", () => upd());
    c.btn("ins", () => ins()); c.btn("merge", () => mergeTwo()); c.btn("opt", opt); c.btn("reset", reset);
    reset();
    loop(svg, dt => {
      A(pool.get("ttl", "text", { x: 20, y: 18, class: "b sm" }), { text: eng === "rep" ? "ENGINE = ReplacingMergeTree(ver) ORDER BY user_id" : "ENGINE = SummingMergeTree ORDER BY page" });
      parts.forEach((p, j) => {
        const tx = 20 + (j % 5) * (PW + 8), ty = 32 + Math.floor(j / 5) * (PH + 10);
        p.x = p.x == null ? tx : approach(p.x, tx, dt, 9); p.y = p.y == null ? ty - 20 : approach(p.y, ty, dt, 9);
        p.a = Math.min(1, p.a + dt * 3); if (p.fresh) p.fresh = Math.max(0, p.fresh - dt);
        const g = pool.get("p" + p.id, "g");
        if (!g.firstChild) {
          E("rect", { width: PW, height: PH, rx: 8, class: "box", style: p.level ? "stroke:var(--c3);stroke-width:1.6" : "" }, g);
          E("rect", { width: PW, height: 20, rx: 8, class: p.level ? "f3" : "f2", style: "opacity:.85" }, g);
          E("text", { x: 8, y: 14, class: "xs b inv", text: `part #${p.id}${p.level ? ` · đã merge ${p.level}×` : ""}` }, g);
          p.rows.forEach((r, i) => E("text", { x: 8, y: 38 + i * 17, class: "xs mono", text: eng === "rep" ? `${r.k} · ${r.city} · v${r.v}` : `${r.k.padEnd(6, " ")} views=${r.n}` }, g));
        }
        A(g, { transform: `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`, opacity: p.a.toFixed(2) });
      });
      pool.sweep();
    });
  }

  /* ======================================================
     Materialized view với -State / -Merge
     ====================================================== */
  function matView() {
    const root = document.getElementById("w-mv"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const PAGES = ["/", "/cart", "/blog"], PCOL = { "/": "var(--c1)", "/cart": "var(--c2)", "/blog": "var(--c4)" }, BASE = { "/": 220, "/cart": 1300, "/blog": 650 };
    E("rect", { x: 14, y: 30, width: 196, height: 200, rx: 10, class: "box" }, svg);
    E("text", { x: 24, y: 50, class: "b sm", text: "events (bảng nguồn)" }, svg);
    E("rect", { x: 330, y: 30, width: 416, height: 232, rx: 10, class: "box" }, svg);
    E("text", { x: 340, y: 50, class: "b sm", text: "page_stats (bảng đích)" }, svg);
    E("path", { d: cubD([210, 130, 330, 130]), class: "wire" }, svg);
    E("text", { x: 270, y: 120, class: "mid xs mut", text: "MV: GROUP BY page" }, svg);
    E("text", { x: 270, y: 146, class: "mid xs mut", text: "trên lô vừa chèn" }, svg);
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let src, tgt, nb, mode, lastBatch, msg, tAuto = 0;
    function reset() { src = []; tgt = []; nb = 0; lastBatch = []; for (let i = 0; i < 2; i++) ins(true); msg = "Đã có hai lô. Bấm INSERT để chèn thêm, mỗi lô có số dòng khác nhau."; upd(); }
    function ins(silent) {
      const n = 3 + Math.floor(Math.random() * 28), slow = rnd(0.5, 1.8), batch = [];
      nb++;
      for (let i = 0; i < n; i++) {
        const page = Math.random() < .45 ? "/" : Math.random() < .5 ? "/cart" : "/blog";
        batch.push({ page, dur: Math.round(BASE[page] * slow * rnd(0.6, 1.4)), user: 1 + Math.floor(Math.random() * 60) });
      }
      src.push(...batch); lastBatch = batch;
      const g = {};
      batch.forEach(r => { const s = g[r.page] || (g[r.page] = { page: r.page, cnt: 0, sum: 0, users: new Set(), b: nb }); s.cnt++; s.sum += r.dur; s.users.add(r.user); });
      const rows = PAGES.filter(p => g[p]).map(p => ({ ...g[p], avg: g[p].sum / g[p].cnt, id: nb + p }));
      if (!silent) fly.add([210, 130, 330, 130], 0.7, "var(--c3)", null, 6);
      tgt.push(...rows);
      if (tgt.length > 12 && mode === "state") { merge(true); msg = `Lô ${nb}: ${n} dòng → ${rows.length} dòng trạng thái. Bảng đích có nhiều dòng nên merge nền tự gộp.`; }
      else msg = `Lô ${nb}: ${n} dòng vào events, view chỉ thấy đúng ${n} dòng này và chèn ${rows.length} dòng trạng thái vào page_stats.`;
      if (!silent) upd();
    }
    function merge(silent) {
      if (mode === "avg") { if (!silent) { msg = "Cột avg là số thường trong MergeTree thường: merge không biết gộp hai giá trị trung bình thế nào, các dòng giữ nguyên."; upd(); } return; }
      const m = {};
      tgt.forEach(r => { const s = m[r.page] || (m[r.page] = { page: r.page, cnt: 0, sum: 0, users: new Set(), b: "m", id: "m" + r.page + Math.random() }); s.cnt += r.cnt; s.sum += r.sum; r.users.forEach(u => s.users.add(u)); });
      tgt = PAGES.filter(p => m[p]).map(p => ({ ...m[p], avg: m[p].sum / m[p].cnt }));
      if (!silent) { msg = "Merge: các trạng thái cùng page được gộp (cộng tổng và số lượng, hợp tập người dùng). Kết quả truy vấn không đổi, chỉ ít dòng hơn."; upd(); }
    }
    function upd() {
      const rows = PAGES.map(p => {
        const s = src.filter(r => r.page === p), T = s.length ? s.reduce((a, r) => a + r.dur, 0) / s.length : 0, U = new Set(s.map(r => r.user)).size;
        const t = tgt.filter(r => r.page === p);
        const est = mode === "state" ? (t.reduce((a, r) => a + r.sum, 0) / Math.max(1, t.reduce((a, r) => a + r.cnt, 0))) : (t.reduce((a, r) => a + r.avg, 0) / Math.max(1, t.length));
        const u = new Set(); t.forEach(r => r.users.forEach(x => u.add(x)));
        const err = T ? Math.abs(est - T) / T : 0;
        return `<tr><td>${p}</td><td>${s.length}</td><td>${mode === "state" ? u.size : "—"}</td><td>${U}</td><td class="${err > .005 ? "bad" : "good"}">${Math.round(est)}</td><td>${Math.round(T)}</td></tr>`;
      }).join("");
      out.innerHTML = `<div class="small">${msg}</div><table class="mini"><tr><th>page</th><th>count</th><th>${mode === "state" ? "uniqMerge" : "uniq"}</th><th>uniq đúng</th><th>${mode === "state" ? "avgMerge" : "avg(avg)"}</th><th>avg đúng</th></tr>${rows}</table>
        <div class="small">${mode === "state" ? "avgState lưu (tổng, số lượng) nên gộp bao nhiêu lô cũng ra đúng đáp án. (uniqState ở đây là tập chính xác cho dễ nhìn; ClickHouse dùng cấu trúc phác thảo ở mục 12.)" : "<span class='bad'>Trung bình của các trung bình sai</span> vì lô có 3 dòng nặng ngang lô có 30 dòng. Số người dùng khác nhau cũng không gộp được từ các con số đếm riêng của từng lô."}</div>`;
    }
    mode = c.seg("mode", v => { mode = v; reset(); })();
    const auto = c.check("auto");
    c.btn("ins", () => ins()); c.btn("merge", () => merge()); c.btn("reset", reset);
    reset();
    loop(svg, dt => {
      if (auto()) { tAuto += dt; if (tAuto > 1.6) { tAuto = 0; ins(); } }
      A(ui.get("tot", "text", { x: 24, y: 72, class: "xs mut" }), { text: `${fmt(src.length)} dòng, ${nb} lô` });
      A(ui.get("lb", "text", { x: 24, y: 92, class: "xs" }), { text: `lô mới nhất: ${lastBatch.length} dòng` });
      lastBatch.slice(0, 32).forEach((r, i) => A(ui.get("d" + i, "circle", { r: 5 }), { cx: 34 + (i % 8) * 21, cy: 112 + Math.floor(i / 8) * 21, style: `fill:${PCOL[r.page]}` }));
      PAGES.forEach((p, i) => { A(ui.get("lg" + i, "circle", { r: 5 }), { cx: 30 + i * 60, cy: 210, style: `fill:${PCOL[p]}` }); A(ui.get("lt" + i, "text", { class: "xs" }), { x: 40 + i * 60, y: 214, text: p }); });
      const vis = tgt.slice(-12);
      vis.forEach((r, i) => {
        const y = 70 + i * 16;
        A(ui.get("tr" + i, "text", { x: 344, class: "xs mono" }), { y, text: mode === "state" ? `${r.page.padEnd(6, " ")} count=${String(r.cnt).padStart(3, " ")}  avgState=(Σ${r.sum}, n${r.cnt})  uniqState{${r.users.size}}` : `${r.page.padEnd(6, " ")} count=${String(r.cnt).padStart(3, " ")}  avg=${Math.round(r.avg)}`, style: `fill:${PCOL[r.page]}` });
      });
      A(ui.get("more", "text", { x: 344, y: 256, class: "xs mut" }), { text: tgt.length > 12 ? `… ${tgt.length - 12} dòng cũ hơn` : `${tgt.length} dòng` });
      ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     Truy vấn qua bảng Distributed
     ====================================================== */
  function distributed() {
    const root = document.getElementById("w-dist"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const INI = [80, 150], ROWS = 3e9;
    const stG = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let S, q, dead = new Set(), nodes = [], run = null, msg = "Bấm Chạy truy vấn.";
    function build() {
      stG.innerHTML = ""; nodes = [];
      E("rect", { x: INI[0] - 58, y: INI[1] - 32, width: 116, height: 64, rx: 10, class: "f1" }, stG);
      E("text", { x: INI[0], y: INI[1] - 8, class: "mid b inv sm", text: "initiator" }, stG);
      E("text", { x: INI[0], y: INI[1] + 12, class: "mid inv xs", text: "bảng Distributed" }, stG);
      for (let s = 0; s < S; s++) {
        const x = 260 + (S === 1 ? 220 : s * 440 / (S - 1));
        E("rect", { x: x - 40, y: 40, width: 80, height: 220, rx: 10, class: "box2" }, stG);
        E("text", { x, y: 56, class: "mid sm b", text: `shard ${s + 1}` }, stG);
        E("text", { x, y: 276, class: "mid xs mut", text: `${fmtN(ROWS / S)} dòng` }, stG);
        for (let r = 0; r < 2; r++) {
          const y = 110 + r * 90, n = { s, r, x, y };
          const g = E("g", { style: "cursor:pointer" }, stG);
          n.body = E("rect", { x: x - 30, y: y - 26, width: 60, height: 52, rx: 8 }, g);
          E("text", { x, y: y - 6, class: "mid b inv sm", text: `R${r + 1}` }, g);
          n.lab = E("text", { x, y: y + 12, class: "mid inv xs" }, g);
          g.addEventListener("click", () => { const k = s + ":" + r; dead.has(k) ? dead.delete(k) : dead.add(k); paint(); });
          nodes.push(n);
        }
      }
      E("text", { x: 20, y: 290, class: "xs mut", text: "mỗi shard: 2 replica giữ cùng dữ liệu (ReplicatedMergeTree)" }, stG);
      run = null; fly.clear(); paint();
    }
    function paint() { nodes.forEach(n => { const d = dead.has(n.s + ":" + n.r); A(n.body, { class: d ? "fr" : "f4", opacity: d ? .55 : 1 }); A(n.lab, { text: d ? "✕ chết" : "hits_local" }); }); }
    const alive = s => nodes.filter(n => n.s === s && !dead.has(n.s + ":" + n.r));
    function choose() { const ch = []; for (let s = 0; s < S; s++) { const a = alive(s); if (!a.length) return { err: s }; ch.push(pick(a)); } return { ch }; }
    function start() {
      if (run && !run.done) return;
      const { ch, err } = choose();
      run = { msgs: 0, sub: 0, done: false, phase: "", busy: new Set() };
      if (err != null) { run.done = true; msg = `<span class="bad">Lỗi: shard ${err + 1} không còn replica nào sống ("All connection tries failed").</span> Một shard là một phần dữ liệu không ai khác giữ, nên thiếu nó thì không thể trả kết quả đúng. Đây là lý do mỗi shard cần ít nhất 2 replica.`; upd(); return; }
      run.ch = ch;
      const pending = { n: 0 };
      const back = n => { run.msgs++; fly.add([n.x - 30, n.y, INI[0] + 58, INI[1]], 0.8, "var(--c3)", () => { if (--pending.n === 0) finish(); }, 5); };
      const scan = (n, then) => { run.busy.add(n); setTimeout(() => { run.busy.delete(n); then(); }, 700); };
      const sendMain = () => ch.forEach(n => { pending.n++; run.msgs++; fly.add([INI[0] + 58, INI[1], n.x - 30, n.y], 0.8, "var(--c1)", () => {
        if (q === "in") {
          // mỗi shard tự chạy subquery trên cả cụm: S truy vấn con
          let k = 0; ch.forEach(m => { k++; run.sub++; run.msgs += 2; fly.add([n.x, n.y + 26, m.x, m.y - 26], 0.6, "var(--red)", () => fly.add([m.x, m.y - 26, n.x, n.y + 26], 0.6, "var(--red)", () => { if (--k === 0) scan(n, () => back(n)); }, 3), 3); });
        } else scan(n, () => back(n));
      }, 6); });
      if (q === "gin") {
        run.phase = "GLOBAL IN: chạy subquery một lần";
        let k = 0; ch.forEach(n => { k++; run.sub++; run.msgs += 2; fly.add([INI[0] + 58, INI[1], n.x - 30, n.y], 0.7, "var(--gold)", () => fly.add([n.x - 30, n.y, INI[0] + 58, INI[1]], 0.7, "var(--gold)", () => { if (--k === 0) { run.phase = "gửi truy vấn chính kèm bảng tạm"; sendMain(); } }, 4), 4); });
      } else { run.phase = q === "in" ? "mỗi shard tự chạy subquery trên cả cụm" : "gửi truy vấn tới mỗi shard"; sendMain(); }
      msg = `Đang chạy… chọn ${ch.map(n => `S${n.s + 1}R${n.r + 1}`).join(", ")}.`; upd();
    }
    function finish() {
      run.done = true; run.phase = "gộp trạng thái";
      const failed = run.ch.length;
      msg = q === "agg" ? `Xong. ${failed} shard mỗi shard quét ${fmtN(ROWS / S)} dòng song song, gửi về vài dòng trạng thái tổng hợp; initiator chỉ gộp chúng. Thêm shard thì mỗi shard quét ít hơn.`
        : q === "in" ? `<span class="bad">${run.sub} truy vấn con</span> (= ${S}²): mỗi shard chạy lại cùng một subquery trên toàn cụm. Mặc định ClickHouse chặn kiểu này bằng <code>distributed_product_mode = 'deny'</code>; ở đây giả sử đã cho phép để thấy cái giá.`
        : `Chỉ ${run.sub} truy vấn con (= ${S}): initiator chạy subquery một lần, gửi kết quả như một bảng tạm kèm truy vấn chính tới từng shard.`;
      upd();
    }
    function upd() {
      out.innerHTML = `<div class="stats"><span>Shard <b class="c4">${S}</b></span><span>Thông điệp mạng <b>${run ? run.msgs : 0}</b></span><span>Truy vấn con <b class="${run && run.sub > S ? "r" : ""}">${run ? run.sub : 0}</b></span></div><div class="small">${msg}</div>`;
    }
    S = c.range("s", null, v => { S = v; dead = new Set([...dead].filter(k => +k.split(":")[0] < S)); build(); msg = "Bấm Chạy truy vấn."; upd(); })();
    q = c.seg("q", v => { q = v; })();
    c.btn("run", start); c.btn("heal", () => { dead.clear(); paint(); });
    build(); upd();
    loop(svg, dt => {
      const sql = q === "agg" ? "SELECT page, count() FROM hits GROUP BY page" : q === "in" ? "… WHERE UserID IN (SELECT UserID FROM vip_dist)" : "… WHERE UserID GLOBAL IN (SELECT UserID FROM vip_dist)";
      A(ui.get("sql", "text", { x: 20, y: 20, class: "mono xs" }), { text: sql });
      A(ui.get("ph", "text", { x: INI[0], y: INI[1] + 52, class: "mid xs mut" }), { text: run ? run.phase : "" });
      nodes.forEach((n, i) => {
        const busy = run && run.busy && run.busy.has(n);
        A(ui.get("ring" + i, "rect", { fill: "none", rx: 10, "stroke-width": 3 }), { x: n.x - 34, y: n.y - 30, width: 68, height: 60, style: `stroke:var(--c2);opacity:${busy ? .9 : 0}` });
      });
      ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     HyperLogLog
     ====================================================== */
  function h32(x) { x = Math.imul(x ^ (x >>> 16), 0x7feb352d); x = Math.imul(x ^ (x >>> 15), 0x846ca68b); return (x ^ (x >>> 16)) >>> 0; }
  class HLL {
    constructor(p, salt) { this.p = p; this.m = 1 << p; this.M = new Uint8Array(this.m); this.salt = salt; }
    add(id) {
      const h = h32(h32(id) ^ this.salt), j = h >>> (32 - this.p), w = (h << this.p) >>> 0;
      const rho = w === 0 ? 32 - this.p + 1 : Math.clz32(w) + 1;
      if (rho > this.M[j]) this.M[j] = rho;
    }
    estimate() {
      const m = this.m, a = m === 16 ? 0.673 : m === 32 ? 0.697 : m === 64 ? 0.709 : 0.7213 / (1 + 1.079 / m);
      let s = 0, z = 0; for (let j = 0; j < m; j++) { s += 2 ** -this.M[j]; if (!this.M[j]) z++; }
      let E = a * m * m / s;
      if (E <= 2.5 * m && z > 0) E = m * Math.log(m / z);
      else if (E > 2 ** 32 / 30) E = -(2 ** 32) * Math.log(1 - E / 2 ** 32);
      return E;
    }
  }
  function hll() {
    const root = document.getElementById("w-hll"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const X0 = 20, X1 = 740, YB = 130, Y0 = 18, CX0 = 60, CX1 = 740, CY0 = 160, CY1 = 230;
    const regG = E("g", {}, svg), chG = E("g", {}, svg), ptG = E("g", {}, svg);
    E("text", { x: X0, y: 12, class: "xs mut", text: "thanh ghi M[j] (cao = số 0 đầu dài nhất + 1)" }, svg);
    let p, sk, n, salt, regs = [], pts = [], dirty = true, tAuto = 0;
    const lx = v => CX0 + (CX1 - CX0) * (Math.log10(Math.max(100, v)) - 2) / 4.5;
    function buildRegs() {
      regG.innerHTML = ""; regs = [];
      const bw = (X1 - X0) / sk.m;
      for (let j = 0; j < sk.m; j++) regs.push(E("rect", { x: (X0 + j * bw).toFixed(2), width: Math.max(0.3, bw - (bw > 3 ? 1 : 0)).toFixed(2), class: "f2" }, regG));
    }
    function chart() {
      chG.innerHTML = "";
      const sig = 1.04 / Math.sqrt(sk.m), cy = e => (CY0 + CY1) / 2 - (CY1 - CY0) / 2 * Math.max(-1, Math.min(1, e / Math.max(0.05, 3 * sig)));
      E("rect", { x: CX0, y: cy(sig), width: CX1 - CX0, height: cy(-sig) - cy(sig), class: "f3", style: "opacity:.14" }, chG);
      E("line", { x1: CX0, y1: cy(0), x2: CX1, y2: cy(0), class: "wire" }, chG);
      E("text", { x: CX0 - 6, y: cy(sig) + 4, class: "end xs mut", text: "+" + (100 * sig).toFixed(1) + "%" }, chG);
      E("text", { x: CX0 - 6, y: cy(-sig) + 4, class: "end xs mut", text: "−" + (100 * sig).toFixed(1) + "%" }, chG);
      [100, 1e3, 1e4, 1e5, 1e6].forEach(v => E("text", { x: lx(v), y: CY1 + 10, class: "mid xs mut", text: fmtN(v) }, chG));
      E("text", { x: CX1, y: CY0 - 4, class: "end xs mut", text: "sai số tương đối theo n · dải xanh = ±1,04/√m" }, chG);
      ptG.innerHTML = ""; pts.forEach(([v, e]) => E("circle", { cx: lx(v), cy: cy(e), r: 2.5, class: "f4" }, ptG));
      chart.cy = cy;
    }
    function reset() { salt = (Math.random() * 2 ** 32) >>> 0; n = 0; sk = new HLL(p, salt); pts = []; buildRegs(); chart(); dirty = true; }
    function rebuild() { sk = new HLL(p, salt); for (let i = 0; i < n; i++) sk.add(i); pts = []; buildRegs(); chart(); dirty = true; }
    function addNew(k) { for (let i = 0; i < k; i++) sk.add(n++); const e = sk.estimate(); const err = (e - n) / n; pts.push([n, err]); if (pts.length > 200) { pts.shift(); chart(); } else E("circle", { cx: lx(n), cy: chart.cy(err), r: 2.5, class: "f4" }, ptG); dirty = true; }
    function dup(k) { if (!n) return; for (let i = 0; i < k; i++) sk.add(Math.floor(Math.random() * n)); dirty = true; upd(`Thêm ${fmt(k)} lượt của người dùng cũ: giá trị băm trùng với lần trước, không thanh ghi nào tăng.`); }
    function upd(note) {
      const e = n ? sk.estimate() : 0, err = n ? (e - n) / n : 0, sig = 1.04 / Math.sqrt(sk.m);
      out.innerHTML = `<div class="stats"><span>Thật <b>${fmt(n)}</b></span><span>Ước lượng <b class="c4">${fmt(e)}</b></span><span>Sai số <b class="${Math.abs(err) > 2 * sig ? "r" : "c3"}">${(100 * err).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%</b></span><span>Lý thuyết ±<b>${(100 * sig).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%</b></span>
        <span>Bộ nhớ HLL <b class="c3">${fmtB(sk.m * 6 / 8)}</b></span><span>Tập chính xác ≈ <b class="r">${fmtB(n * 8)}</b></span></div>
        <div class="small">${note || `m = 2<sup>${p}</sup> = ${fmt(sk.m)} thanh ghi, mỗi thanh ghi 6 bit. Bộ nhớ không đổi dù có một nghìn hay một tỷ người dùng.`}</div>`;
    }
    p = c.range("p", v => `${v} (m=${2 ** v})`, v => { p = v; rebuild(); upd(); })();
    const auto = c.check("auto");
    c.btn("add", () => { addNew(1000); upd(); }); c.btn("add10", () => { addNew(10000); upd(); }); c.btn("dup", () => dup(5000)); c.btn("reset", () => { reset(); upd(); });
    reset(); addNew(1000); upd();
    loop(svg, dt => {
      if (auto()) { tAuto += dt; if (tAuto > 0.25) { tAuto = 0; if (n < 3e6) { addNew(Math.max(200, Math.round(n * 0.08))); dup(300); upd("Luồng liên tục: người dùng mới xen lẫn lượt truy cập lặp lại."); } } }
      if (!dirty) return; dirty = false;
      const maxM = 24;
      regs.forEach((r, j) => { const h = (YB - Y0) * Math.min(maxM, sk.M[j]) / maxM; A(r, { y: (YB - h).toFixed(1), height: h.toFixed(1) }); });
    });
  }

  function init() {
    if (typeof MML !== "undefined") MML.init();
    [cover, history, rowCol, codec, sparseIndex, mergeSim, skipIndex, replacing, matView, distributed, hll]
      .forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  // để kiểm thử bằng node
  if (typeof module !== "undefined") module.exports = { ddBits, encodeDD, encodeDelta, encodeRaw, genSeries, granuleMayMatch, selectGranules, makeHits, HLL, h32, pickMerge, IDX };
})();
