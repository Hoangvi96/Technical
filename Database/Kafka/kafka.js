/* ==========================================================
   Apache Kafka — các mô phỏng của bài
   Mọi hình là SVG vẽ bằng biến màu CSS của theme, nên tự đổi màu theo
   giao diện Sáng / Tối. Hoạt hình chỉ chạy khi khung đang hiện
   trên màn hình (IntersectionObserver).
   ========================================================== */
(() => {
  "use strict";
  const { NS, REDUCE, E, A, Pool, loop, approach, ease, cubD, cubP, fmt, rnd, pick, PAL, Flyers, ctl, evlog } = Kit;
  /* ======================================================
     COVER: 3 producer → 3 partition → 2 consumer group
     ====================================================== */
  function cover() {
    const svg = document.getElementById("cover"); if (!svg) return;
    const ROWS = [62, 115, 168], X0 = 196, XE = 556, CW = 22, MAXC = 16;
    const PROD = [[46, 52], [46, 115], [46, 178]], PCOL = ["var(--c1)", "var(--c5)", "var(--gold)"];
    E("rect", { x: 150, y: 24, width: 424, height: 182, rx: 12, class: "box2" }, svg);
    E("text", { x: 164, y: 42, class: "mut", text: "topic: orders" }, svg);
    ROWS.forEach((y, i) => E("text", { x: 170, y, class: "mut mid", text: "P" + i }, svg));
    const CONS = [{ x: 662, y: 72, cls: "f3", name: "C1", grp: 0 }, { x: 662, y: 168, cls: "f3", name: "C2", grp: 0 }, { x: 742, y: 120, cls: "f4", name: "C3", grp: 1 }];
    const OWN = [[0, 0, 1], [2, 2, 2]]; // OWN[g][p] = index trong CONS (nhóm g)
    const OWNIDX = [[0, 0, 1].map(i => i), [2, 2, 2]];
    const wires = E("g", {}, svg);
    for (let p = 0; p < 3; p++) {
      E("path", { d: cubD([XE + 4, ROWS[p], CONS[OWNIDX[0][p]].x - 18, CONS[OWNIDX[0][p]].y]), class: "wire" }, wires);
      E("path", { d: cubD([XE + 4, ROWS[p], CONS[2].x - 18, CONS[2].y]), class: "wire dim" }, wires);
    }
    PROD.forEach(([x, y], i) => {
      E("path", { d: cubD([x + 16, y, X0 - 6, ROWS[i]]), class: "wire" }, wires);
      E("circle", { cx: x, cy: y, r: 17, style: `fill:${PCOL[i]}` }, svg);
      E("text", { x, y, class: "inv mid b sm", text: "P" + (i + 1) }, svg);
    });
    E("text", { x: 46, y: 18, class: "mut mid", text: "producer" }, svg);
    CONS.forEach(c => { E("circle", { cx: c.x, cy: c.y, r: 17, class: c.cls }, svg); E("text", { x: c.x, y: c.y, class: "inv mid b sm", text: c.name }, svg); });
    E("text", { x: 662, y: 210, class: "mut mid", text: "nhóm A" }, svg);
    E("text", { x: 742, y: 160, class: "mut mid", text: "nhóm B" }, svg);
    const cellsG = E("g", {}, svg), markG = E("g", {}, svg), flyG = E("g", {}, svg);
    const cells = new Pool(cellsG), marks = new Pool(markG), fly = new Flyers(flyG);
    const parts = [0, 1, 2].map(() => ({ recs: [], leo: 0 }));
    const pos = [[0, 0, 0], [0, 0, 0]];
    let tp = 0, tr = [0, 0];
    // khởi tạo vài bản ghi
    for (let k = 0; k < 30; k++) { const p = k % 3; parts[p].recs.push({ off: parts[p].leo++, col: PCOL[k % 3], x: null, a: 1 }); }
    parts.forEach((pt, p) => { pos[0][p] = pt.leo - 2; pos[1][p] = pt.leo - 5; });
    const tx = (pt, off) => XE - (pt.leo - off) * CW;
    function frame(dt) {
      tp -= dt;
      if (tp <= 0) {
        tp = rnd(0.25, 0.6);
        const i = Math.floor(Math.random() * 3), p = Math.floor(Math.random() * 3);
        fly.add([PROD[i][0] + 16, PROD[i][1], XE - 10, ROWS[p]], 0.75, PCOL[i], () => {
          const pt = parts[p]; pt.recs.push({ off: pt.leo++, col: PCOL[i], x: XE - CW + 6, a: 0 });
        });
      }
      for (let g = 0; g < 2; g++) {
        tr[g] -= dt;
        if (tr[g] <= 0) {
          tr[g] = g ? 0.42 : 0.3;
          const cand = [0, 1, 2].filter(p => pos[g][p] < parts[p].leo).sort(() => Math.random() - .5);
          if (cand.length) {
            const p = cand[0], pt = parts[p], off = pos[g][p]++, c = CONS[OWNIDX[g][p]];
            fly.add([tx(pt, off) + CW / 2, ROWS[p], c.x - 16, c.y], 0.7, "var(--c2)", null, 4);
          }
        }
      }
      parts.forEach((pt, p) => {
        while (pt.recs.length && pt.recs[0].off < pt.leo - MAXC) pt.recs.shift();
        for (const r of pt.recs) {
          const t = tx(pt, r.off); r.x = r.x == null ? t : approach(r.x, t, dt, 8); r.a = Math.min(1, r.a + dt * 3);
          const fade = Math.min(1, (r.x - X0 + 4) / 30);
          const e = cells.get(`${p}-${r.off}`, "rect", { y: ROWS[p] - 14, width: CW - 3, height: 28, rx: 4, class: "cell" });
          A(e, { x: r.x.toFixed(1), style: `fill:${r.col};opacity:${Math.max(0, Math.min(r.a, fade)).toFixed(2)}` });
        }
        for (let g = 0; g < 2; g++) {
          const x = tx(pt, pos[g][p]) + CW / 2 - 1.5;
          A(marks.get(`${g}-${p}`, "path", { class: g ? "f4" : "f3" }), {
            d: g ? `M${x - 5},${ROWS[p] - 22} h10 l-5,6z` : `M${x - 5},${ROWS[p] + 22} h10 l-5,-6z`,
          });
        }
      });
      cells.sweep(); marks.sweep(); fly.step(dt);
    }
    loop(svg, frame);
  }

  /* ======================================================
     W1: N×M đường ống và N+M qua Kafka
     ====================================================== */
  function spaghetti() {
    const root = document.getElementById("w-spaghetti"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const SRC = ["Web app", "Mobile", "Thanh toán", "IoT", "CRM", "Log máy chủ"];
    const DST = ["Phân tích", "Tìm kiếm", "Cache", "Data lake", "Email", "Chống gian lận"];
    const wires = E("g", {}, svg), boxes = E("g", {}, svg), fg = E("g", {}, svg);
    const fly = new Flyers(fg);
    let mode, n, m, ys, yd, t = 0;
    const HUB = { x: 320, y: 120, w: 120, h: 90 };
    const spread = (k, a = 40, b = 300) => Array.from({ length: k }, (_, i) => k === 1 ? (a + b) / 2 : a + (b - a) * i / (k - 1));
    function build() {
      wires.innerHTML = ""; boxes.innerHTML = ""; fly.clear();
      ys = spread(n); yd = spread(m);
      if (mode === "direct") {
        ys.forEach(y1 => yd.forEach(y2 => E("path", { d: cubD([150, y1, 610, y2]), class: "wire" }, wires)));
      } else {
        ys.forEach((y, i) => E("path", { d: cubD([150, y, HUB.x, HUB.y + 20 + i * 50 / Math.max(1, n - 1)]), class: "wire" }, wires));
        yd.forEach((y, j) => E("path", { d: cubD([HUB.x + HUB.w, HUB.y + 20 + j * 50 / Math.max(1, m - 1), 610, y]), class: "wire" }, wires));
        E("rect", { x: HUB.x, y: HUB.y, width: HUB.w, height: HUB.h, rx: 12, class: "f4" }, boxes);
        E("text", { x: HUB.x + HUB.w / 2, y: HUB.y + 24, class: "inv mid b", text: "Kafka" }, boxes);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++)
          E("rect", { x: HUB.x + 16 + k * 15, y: HUB.y + 42 + r * 13, width: 12, height: 9, rx: 2, style: "fill:var(--on-fill);opacity:.75" }, boxes);
      }
      ys.forEach((y, i) => { E("rect", { x: 30, y: y - 15, width: 120, height: 30, rx: 8, class: "box" }, boxes); E("rect", { x: 30, y: y - 15, width: 5, height: 30, rx: 2, class: "f1" }, boxes); E("text", { x: 92, y, class: "mid sm", text: SRC[i] }, boxes); });
      yd.forEach((y, j) => { E("rect", { x: 610, y: y - 15, width: 120, height: 30, rx: 8, class: "box" }, boxes); E("rect", { x: 725, y: y - 15, width: 5, height: 30, rx: 2, class: "f3" }, boxes); E("text", { x: 670, y, class: "mid sm", text: DST[j] }, boxes); });
      E("text", { x: 90, y: 18, class: "mut mid", text: "nguồn (ghi)" }, boxes);
      E("text", { x: 670, y: 18, class: "mut mid", text: "đích (đọc)" }, boxes);
      const pipes = mode === "direct" ? n * m : n + m;
      out.innerHTML = `Trực tiếp: <b class="${mode === "direct" ? "r" : ""}">${n} × ${m} = ${n * m}</b> đường ống &nbsp;·&nbsp; Qua Kafka: <b class="${mode === "kafka" ? "c3" : ""}">${n} + ${m} = ${n + m}</b> đường ống.<br>
        <span class="muted small">${mode === "direct" ? `Mỗi đường là một tích hợp riêng phải viết, thử lại khi lỗi và giám sát. Thêm một hệ thống đích nữa thì phải sửa cả ${n} nguồn.` : `Nguồn ghi một lần vào Kafka, Kafka giữ dữ liệu lại, mỗi đích tự đọc theo tốc độ của mình. Thêm một đích mới chỉ cần thêm một consumer, không phải sửa nguồn nào.`}</span>`;
      void pipes;
    }
    mode = c.seg("mode", v => { mode = v; build(); })();
    n = c.range("n", null, v => { n = v; build(); })();
    m = c.range("m", null, v => { m = v; build(); })();
    build();
    loop(svg, dt => {
      t -= dt;
      if (t <= 0) {
        t = rnd(0.12, 0.3) * (6 / (n + 2));
        const i = Math.floor(Math.random() * n);
        if (mode === "direct") {
          const j = Math.floor(Math.random() * m);
          fly.add([150, ys[i], 610, yd[j]], 1.1, "var(--c2)");
        } else {
          const hy = HUB.y + 20 + i * 50 / Math.max(1, n - 1);
          fly.add([150, ys[i], HUB.x, hy], 0.7, "var(--c2)", () => {
            if (mode !== "kafka") return;
            yd.forEach((y, j) => fly.add([HUB.x + HUB.w, HUB.y + 20 + j * 50 / Math.max(1, m - 1), 610, y], rnd(0.6, 1.1), "var(--c2)", null, 4));
          });
        }
      }
      fly.step(dt);
    });
  }

  /* ======================================================
     W2: một partition, hai consumer
     ====================================================== */
  function logWidget() {
    const root = document.getElementById("w-log"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const X0 = 26, CW = 44, Y = 72, H = 44, KEEP = 15;
    const EV = ["click", "view", "buy", "pay", "add", "rate", "login", "share"];
    E("text", { x: X0, y: 22, class: "b", text: "partition 0 · topic page-events" }, svg);
    E("text", { x: 734, y: 22, class: "mut end", text: "producer ghi vào cuối ✎ →" }, svg);
    E("line", { x1: X0 - 6, y1: Y + H + 14, x2: 740, y2: Y + H + 14, class: "wire" }, svg);
    const cellsG = E("g", {}, svg), uiG = E("g", {}, svg), flyG = E("g", {}, svg);
    const cells = new Pool(cellsG), ui = new Pool(uiG), fly = new Flyers(flyG);
    let recs = [], leo = 0, start = 0, msg = "";
    const cons = [{ name: "A", pos: 0, cls: "f3", y: 160, x: null }, { name: "B", pos: 0, cls: "f4", y: 205, x: null }];
    const slotX = off => X0 + (off - start) * CW;
    function write() {
      const r = { off: leo++, ev: pick(EV), x: null, a: 0, dying: 0 };
      recs.push(r);
      while (recs.filter(q => !q.dying).length > KEEP) { const old = recs.find(q => !q.dying); old.dying = 1; start = old.off + 1; }
      msg = `Ghi offset ${r.off} ("${r.ev}").`;
      upd();
    }
    function read(i) {
      const k = cons[i];
      if (k.pos < start) { msg = `Consumer ${k.name}: offset ${k.pos} đã bị retention xoá → OFFSET_OUT_OF_RANGE, áp dụng auto.offset.reset=earliest: nhảy lên ${start}. ${start - k.pos} bản ghi bị bỏ lỡ!`; k.pos = start; upd(true); return; }
      if (k.pos >= leo) { msg = `Consumer ${k.name} đã đọc hết, poll() trả về rỗng và chờ dữ liệu mới.`; upd(); return; }
      const off = k.pos++;
      fly.add([slotX(off) + CW / 2 - 2, Y + H, (k.x ?? slotX(off)) + CW / 2 - 2, k.y - 14], 0.45, k.name === "A" ? "var(--c3)" : "var(--c4)", null, 4);
      msg = `Consumer ${k.name} đọc offset ${off}, vị trí mới = ${k.pos}. Bản ghi vẫn nằm nguyên trong log.`;
      upd();
    }
    function upd(bad) {
      out.innerHTML = `<div class="stats"><span>log start offset <b>${start}</b></span><span>LEO <b>${leo}</b></span>
        <span>lag A <b class="c3">${Math.max(0, leo - cons[0].pos)}</b></span><span>lag B <b class="c4">${Math.max(0, leo - cons[1].pos)}</b></span></div>
        <div class="small ${bad ? "" : "muted"}" style="${bad ? "color:var(--red)" : ""}">${msg}</div>`;
    }
    for (let i = 0; i < 6; i++) write();
    cons[0].pos = 4; cons[1].pos = 1; msg = "Bấm Ghi, hoặc bật Tự chạy.";
    upd();
    c.btn("write", write); c.btn("readA", () => read(0)); c.btn("readB", () => read(1));
    c.btn("rewind", () => { cons[1].pos = start; msg = `Consumer B seek về offset ${start}: đọc lại từ đầu. Không có gì bị mất vì đọc không xoá dữ liệu.`; upd(); });
    const auto = c.check("auto");
    const tm = [0, 0, 0];
    loop(svg, dt => {
      if (auto()) {
        tm[0] -= dt; tm[1] -= dt; tm[2] -= dt;
        if (tm[0] <= 0) { tm[0] = 1.0; write(); }
        if (tm[1] <= 0) { tm[1] = 0.75; if (cons[0].pos < leo) read(0); }
        if (tm[2] <= 0) { tm[2] = 2.6; read(1); }
      }
      for (const r of recs) {
        const tx = slotX(r.off);
        r.x = r.x == null ? tx : approach(r.x, tx, dt, 9);
        if (r.dying) r.dying += dt * 2.5; else r.a = Math.min(1, r.a + dt * 4);
        const op = r.dying ? Math.max(0, 1 - (r.dying - 1)) : r.a;
        const dy = r.a < 1 ? -(1 - r.a) * 40 : 0;
        const g = cells.get("r" + r.off, "g");
        if (!g.firstChild) {
          E("rect", { width: CW - 4, height: H, rx: 6, class: "f2 cell" }, g);
          E("text", { x: (CW - 4) / 2, y: H / 2, class: "inv mid sm b", text: r.ev }, g);
          E("text", { x: (CW - 4) / 2, y: -9, class: "mut mid mono xs", text: r.off }, g);
        }
        A(g, { transform: `translate(${r.x.toFixed(1)},${(Y + dy).toFixed(1)})`, opacity: op.toFixed(2) });
      }
      recs = recs.filter(r => !r.dying || r.dying < 2);
      // ô "tiếp theo" (LEO)
      A(ui.get("leo", "rect", { y: Y, width: CW - 4, height: H, rx: 6, class: "dash", fill: "none", style: "stroke:var(--muted)" }), { x: slotX(leo).toFixed(1) });
      A(ui.get("leoT", "text", { y: Y + H / 2, class: "mut mid xs" }), { x: (slotX(leo) + (CW - 4) / 2).toFixed(1), text: "LEO" });
      for (const k of cons) {
        const tx = slotX(Math.max(k.pos, start - 0.6));
        k.x = k.x == null ? tx : approach(k.x, tx, dt, 9);
        const cx = k.x + (CW - 4) / 2;
        A(ui.get("tri" + k.name, "path", { class: k.cls }), { d: `M${cx.toFixed(1)},${k.y - 22} l-7,10 h14z` });
        A(ui.get("lab" + k.name, "text", { class: "b sm" }), { x: (cx + 12).toFixed(1), y: k.y - 14, text: `${k.name} · vị trí ${k.pos} · lag ${leo - k.pos}` });
        A(ui.get("ln" + k.name, "line", { class: "wire dim" }), { x1: cx.toFixed(1), y1: Y + H + 14, x2: cx.toFixed(1), y2: k.y - 22 });
      }
      A(ui.get("ls", "text", { y: Y + H + 30, class: "mut xs" }), { x: X0 - 4, text: `← log start offset ${start}` });
      cells.sweep(); ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     W3: partitioner (murmur2 đúng như Kafka)
     ====================================================== */
  const ENC = new TextEncoder();
  function murmur2(str) {
    const d = ENC.encode(str), len = d.length, m = 0x5bd1e995, r = 24;
    let h = (0x9747b28c ^ len) | 0;
    const l4 = len >> 2;
    for (let i = 0; i < l4; i++) {
      const i4 = i * 4;
      let k = d[i4] | (d[i4 + 1] << 8) | (d[i4 + 2] << 16) | (d[i4 + 3] << 24);
      k = Math.imul(k, m); k ^= k >>> r; k = Math.imul(k, m);
      h = Math.imul(h, m); h ^= k;
    }
    const b = len & ~3;
    switch (len % 4) {
      case 3: h ^= d[b + 2] << 16; // fallthrough
      case 2: h ^= d[b + 1] << 8;  // fallthrough
      case 1: h ^= d[b]; h = Math.imul(h, m);
    }
    h ^= h >>> 13; h = Math.imul(h, m); h ^= h >>> 15;
    return h | 0;
  }
  function partitioner() {
    const root = document.getElementById("w-part"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const X0 = 232, CW = 30, MAXC = 17, PX = 150, PY = 150;
    const USERS = ["user-1", "user-2", "user-3", "user-4", "user-5"];
    const UCOL = { "user-1": "var(--c1)", "user-2": "var(--c5)", "user-3": "var(--c4)", "user-4": "var(--gold)", "user-5": "var(--c3)" };
    const colOf = k => k == null ? "var(--muted)" : UCOL[k] || PAL[(murmur2(k + "#c") >>> 0) % PAL.length];
    const short = k => k == null ? "∅" : /^user-\d$/.test(k) ? "u" + k.slice(5) : k.slice(0, 3);
    E("rect", { x: 20, y: PY - 34, width: 130, height: 68, rx: 10, class: "box" }, svg);
    E("rect", { x: 20, y: PY - 34, width: 6, height: 68, rx: 3, class: "f1" }, svg);
    E("text", { x: 86, y: PY - 12, class: "mid b", text: "Producer" }, svg);
    const keyT = E("text", { x: 86, y: PY + 12, class: "mid mono xs" }, svg);
    const rowsG = E("g", {}, svg), cellsG = E("g", {}, svg), flyG = E("g", {}, svg);
    const cells = new Pool(cellsG), fly = new Flyers(flyG);
    let N, rows, seqs = {}, sticky = { p: 0, left: 6 }, ry = [];
    function build() {
      rowsG.innerHTML = ""; rows = Array.from({ length: N }, () => ({ recs: [], leo: 0 })); seqs = {}; fly.clear();
      const h = Math.min(44, 270 / N);
      ry = Array.from({ length: N }, (_, i) => 150 + (i - (N - 1) / 2) * h);
      ry.forEach((y, i) => {
        E("path", { d: cubD([PX, PY, X0 - 30, y]), class: "wire" }, rowsG);
        E("rect", { x: X0 - 28, y: y - h / 2 + 3, width: 540, height: h - 6, rx: 6, class: "box2" }, rowsG);
        E("text", { x: X0 - 14, y, class: "mid b sm", text: "P" + i }, rowsG);
      });
    }
    function send(key) {
      let p, info;
      if (key == null) {
        if (sticky.left <= 0 || sticky.p >= N) { const old = sticky.p; sticky.p = N > 1 ? (old + 1 + Math.floor(Math.random() * (N - 1))) % N : 0; sticky.left = 6; }
        p = sticky.p; sticky.left--;
        info = `key = null → sticky partitioner: dính partition ${p} tới khi batch đầy (còn ${sticky.left} chỗ), rồi mới đổi.`;
      } else {
        const h = murmur2(key), pos = h & 0x7fffffff; p = pos % N;
        info = `murmur2("${key}") = ${h}  →  & 0x7fffffff = ${pos}  →  mod ${N} = <b class="c2">${p}</b>`;
      }
      const s = key == null ? 0 : (seqs[key] = (seqs[key] || 0) + 1);
      A(keyT, { text: key == null ? "key = null" : `key = "${key.length > 12 ? key.slice(0, 12) + "…" : key}"` });
      const rowN = N;
      fly.add([PX, PY, X0 + MAXC * CW - CW, ry[p]], 0.55, colOf(key), () => {
        if (rowN !== N) return;
        const row = rows[p]; row.recs.push({ off: row.leo++, key, s, x: null, a: 0 });
        if (row.recs.length > MAXC) row.recs.shift();
      });
      out.innerHTML = info;
    }
    N = c.range("n", null, v => { N = v; build(); out.innerHTML = `Đã đổi thành ${N} partition. Gửi lại cùng một key để thấy nó có thể sang partition khác.`; })();
    build();
    const keyIn = c.q('input[data-k="key"]');
    const nokey = c.check("nokey"), auto = c.check("auto");
    c.btn("send", () => send(nokey() ? null : (keyIn.value || "")));
    keyIn.addEventListener("keydown", e => { if (e.key === "Enter") send(nokey() ? null : keyIn.value); });
    out.textContent = "Gõ key rồi bấm Gửi.";
    let t = 0;
    loop(svg, dt => {
      if (auto()) { t -= dt; if (t <= 0) { t = 0.32; send(nokey() ? null : pick(USERS)); } }
      const h = Math.min(44, 270 / N), ch = Math.min(34, h - 10);
      rows.forEach((row, p) => {
        const n = row.recs.length;
        row.recs.forEach((r, i) => {
          const tx = X0 + (MAXC - n + i) * CW; r.x = r.x == null ? tx : approach(r.x, tx, dt, 10); r.a = Math.min(1, r.a + dt * 5);
          const g = cells.get(`${N}-${p}-${r.off}`, "g");
          if (!g.firstChild) {
            E("rect", { width: CW - 3, height: ch, rx: 4, class: "cell", style: `fill:${colOf(r.key)}` }, g);
            E("text", { x: (CW - 3) / 2, y: ch > 26 ? ch / 2 - 6 : ch / 2, class: "inv mid xs b", text: short(r.key) }, g);
            if (ch > 26 && r.key != null) E("text", { x: (CW - 3) / 2, y: ch / 2 + 7, class: "inv mid xs", text: "#" + r.s }, g);
          }
          A(g, { transform: `translate(${r.x.toFixed(1)},${(ry[p] - ch / 2).toFixed(1)})`, opacity: r.a.toFixed(2) });
        });
      });
      cells.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     Hình tĩnh: cluster 3 broker, topic 3 partition, RF 3
     ====================================================== */
  function clusterFig() {
    const svg = document.getElementById("fig-cluster"); if (!svg) return;
    const BX = [30, 290, 550], W = 180;
    const LEAD = [0, 1, 2]; // leader của P0 ở B1, P1 ở B2, P2 ở B3
    const yOf = p => 82 + p * 52;
    const linesG = E("g", {}, svg), boxG = E("g", {}, svg), flyG = E("g", {}, svg);
    BX.forEach((x, b) => {
      E("rect", { x, y: 20, width: W, height: 216, rx: 12, class: "box" }, boxG);
      E("rect", { x, y: 20, width: W, height: 34, rx: 12, class: "f4" }, boxG);
      E("rect", { x, y: 40, width: W, height: 14, class: "f4" }, boxG);
      E("text", { x: x + W / 2, y: 37, class: "inv mid b", text: `Broker ${b + 1}` }, boxG);
      for (let p = 0; p < 3; p++) {
        const lead = LEAD[p] === b;
        E("rect", { x: x + 14, y: yOf(p) - 18, width: W - 28, height: 36, rx: 8, class: lead ? "f4 soft" : "box2", style: lead ? "stroke:var(--c4);stroke-width:2" : "" }, boxG);
        E("rect", { x: x + 14, y: yOf(p) - 18, width: 6, height: 36, rx: 3, class: "f2" }, boxG);
        E("text", { x: x + 30, y: yOf(p), class: "b sm", "dominant-baseline": "central", text: `orders-P${p}` }, boxG);
        E("text", { x: x + W - 22, y: yOf(p), class: "end sm", "dominant-baseline": "central", text: lead ? "★ leader" : "follower" }, boxG);
      }
    });
    const paths = [];
    for (let p = 0; p < 3; p++) for (let b = 0; b < 3; b++) if (b !== LEAD[p]) {
      const L = LEAD[p], x1 = BX[L] + (b > L ? W - 14 : 14), x2 = BX[b] + (b > L ? 14 : W - 14);
      const path = [x1, yOf(p) + 6, x2, yOf(p) + 6];
      paths.push(path);
      E("path", { d: cubD(path), class: "wire dim", style: "stroke:var(--c4)" }, linesG);
    }
    const fly = new Flyers(flyG); let t = 0;
    loop(svg, dt => { t -= dt; if (t <= 0) { t = 0.35; fly.add(pick(paths), 1.0, "var(--c2)", null, 3.5); } fly.step(dt); });
  }

  /* ======================================================
     W4: replication — leader, ISR, HW, acks, bầu leader
     ====================================================== */
  function replication() {
    const root = document.getElementById("w-repl"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), log = evlog(root.querySelector(".evlog"));
    const ROWY = [102, 162, 222], X0 = 168, CW = 32, WIN = 18, TICK = 0.25, LAGMAX = 3;
    const bg = E("g", {}, svg), cellsG = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    const cells = new Pool(cellsG);
    E("rect", { x: 20, y: 12, width: 150, height: 40, rx: 10, class: "box" }, bg);
    E("rect", { x: 20, y: 12, width: 6, height: 40, rx: 3, class: "f1" }, bg);
    E("text", { x: 98, y: 32, class: "mid b", text: "Producer" }, bg);
    let S, acks = "all", minISR = 2, acc = 0, autoT = 0;
    function reset() {
      S = { reps: [0, 1, 2].map(i => ({ name: "B" + (i + 1), up: true, log: [], slow: false, isr: true, last: 0, born: new Map() })),
        leader: 0, hw: 0, seq: 0, acked: new Set(), pending: new Map(), lost: new Set(), rejected: 0, time: 0 };
      S.reps[1].slow = c.q('[data-k="slow2"]').checked; S.reps[2].slow = c.q('[data-k="slow3"]').checked;
      root.querySelector(".evlog").innerHTML = "";
      for (let i = 0; i < 4; i++) { const id = ++S.seq; S.reps.forEach(r => r.log.push(id)); S.acked.add(id); }
      S.hw = 4;
      log("Khởi đầu: B1 là leader, ISR = {B1, B2, B3}, 4 bản ghi đã committed.", "info");
    }
    const isrUp = () => S.reps.filter(r => r.up && r.isr);
    function write() {
      const id = ++S.seq, L = S.leader == null ? null : S.reps[S.leader];
      if (!L) {
        if (acks === "0") { S.acked.add(id); S.lost.add(id); log(`m${id}: acks=0, gửi đi mà không có leader nào nhận → mất, producer không hề biết.`, "bad"); }
        else { S.rejected++; log(`m${id}: LEADER_NOT_AVAILABLE, partition đang offline. Producer thử lại rồi báo lỗi.`, "bad"); }
        return;
      }
      if (acks === "all" && isrUp().length < minISR) {
        S.rejected++; log(`m${id}: NOT_ENOUGH_REPLICAS (ISR = ${isrUp().length} < min.insync.replicas = ${minISR}). Từ chối ghi để giữ độ bền.`, "bad"); return;
      }
      L.log.push(id); L.born.set(L.log.length - 1, S.time);
      const off = L.log.length - 1;
      if (acks === "all") { S.pending.set(id, off); log(`m${id} → offset ${off} trên ${L.name}, chờ ISR chép xong mới ack.`); }
      else { S.acked.add(id); log(`m${id} → offset ${off} trên ${L.name}, ack ngay (acks=${acks}).`, "info"); }
    }
    function elect(old) {
      let cand = S.reps.map((r, i) => i).filter(i => i !== old && S.reps[i].up && S.reps[i].isr);
      let unclean = false;
      if (!cand.length && c.q('[data-k="unclean"]').checked) {
        cand = S.reps.map((r, i) => i).filter(i => i !== old && S.reps[i].up).sort((a, b) => S.reps[b].log.length - S.reps[a].log.length);
        unclean = cand.length > 0;
      }
      if (!cand.length) { S.leader = null; log("Không còn replica nào trong ISR còn sống → partition OFFLINE, ngừng nhận ghi và đọc.", "bad"); return; }
      S.leader = cand[0]; const L = S.reps[S.leader]; L.isr = true;
      S.reps.forEach(r => { r.last = S.time; });
      log(unclean ? `Unclean election: ${L.name} (ngoài ISR) lên làm leader. Partition chạy lại nhưng có thể mất dữ liệu.` : `Controller bầu ${L.name} (nằm trong ISR) làm leader mới.`, unclean ? "bad" : "good");
      if (unclean) S.reps.forEach(r => { if (r !== L) r.isr = false; });
      const inLog = new Set(L.log);
      const newly = [...S.acked].filter(id => !inLog.has(id) && !S.lost.has(id));
      newly.forEach(id => S.lost.add(id));
      if (newly.length) log(`Mất ${newly.length} bản ghi ĐÃ được ack: ${newly.map(i => "m" + i).join(", ")}.`, "bad");
      for (const [id] of S.pending) {
        const k = L.log.indexOf(id);
        if (k >= 0) S.pending.set(id, k);
        else { S.pending.delete(id); log(`m${id} hết thời gian chờ ack → producer gửi lại (idempotent, không tạo bản trùng).`); retry(id); }
      }
      S.hw = Math.min(S.hw, L.log.length);
    }
    function retry(id) {
      const L = S.reps[S.leader];
      if (acks === "all" && isrUp().length < minISR) { S.rejected++; log(`m${id}: gửi lại bị từ chối, NOT_ENOUGH_REPLICAS.`, "bad"); return; }
      L.log.push(id); L.born.set(L.log.length - 1, S.time); S.pending.set(id, L.log.length - 1);
    }
    function kill() {
      if (S.leader == null) { log("Hiện không có leader để làm sập.", ""); return; }
      const i = S.leader, L = S.reps[i];
      L.up = false; L.isr = false;
      log(`💥 ${L.name} (leader) sập. Trên nó có ${L.log.length - S.hw} bản ghi chưa committed.`, "bad");
      elect(i);
    }
    function revive() {
      const i = S.reps.findIndex(r => !r.up);
      if (i < 0) { log("Mọi broker đều đang chạy.", ""); return; }
      const r = S.reps[i]; r.up = true; r.isr = false; r.last = S.time;
      if (S.leader == null) {
        const hadAll = S.acked.size === 0 || [...S.acked].every(id => S.lost.has(id) || r.log.includes(id));
        if (r.wasLast || c.q('[data-k="unclean"]').checked) {
          r.isr = true; S.leader = i; log(`${r.name} sống lại${r.wasLast ? " (là replica cuối cùng trong ISR)" : " (unclean)"} → lên làm leader.`, r.wasLast ? "good" : "bad");
          S.reps.forEach(x => { x.last = S.time; });
          void hadAll;
        } else log(`${r.name} sống lại nhưng không phải replica cuối cùng trong ISR → vẫn chờ, partition còn offline.`, "bad");
      } else log(`${r.name} sống lại làm follower: cắt phần đuôi lệch khỏi leader rồi chép lại.`, "info");
    }
    function tick() {
      S.time += TICK;
      if (S.leader == null) return;
      const L = S.reps[S.leader]; L.last = S.time; L.isr = true;
      S.reps.forEach((f, i) => {
        if (i === S.leader || !f.up) return;
        let k = 0; while (k < f.log.length && k < L.log.length && f.log[k] === L.log[k]) k++;
        if (k < f.log.length) { log(`${f.name} cắt bỏ ${f.log.length - k} bản ghi lệch khỏi leader (truncate về offset ${k}).`, "bad"); f.log.length = k; }
        if (f.log.length < L.log.length && (!f.slow || Math.random() < 0.05)) {
          const off = f.log.length; f.log.push(L.log[off]); f.born.set(off, S.time);
          const vs = Math.max(0, Math.max(...S.reps.map(r => r.log.length)) + 1 - WIN);
          const x = X0 + (off - vs) * CW + CW / 2 - 1;
          fly.add([x, ROWY[S.leader] + 12, x, ROWY[i] - 12], 0.25, "var(--c4)", null, 3);
        }
        if (f.log.length >= L.log.length) f.last = S.time;
        if (f.isr && S.time - f.last > LAGMAX) { f.isr = false; log(`${f.name} tụt hậu quá replica.lag.time.max.ms → bị loại khỏi ISR.`, "bad"); }
        if (!f.isr && f.log.length >= L.log.length && S.leader != null) { f.isr = true; log(`${f.name} đã đuổi kịp → vào lại ISR.`, "good"); }
      });
      const isr = isrUp();
      S.reps.forEach(r => { r.wasLast = false; });
      if (isr.length === 1) isr[0].wasLast = true;
      S.hw = Math.max(S.hw > L.log.length ? 0 : S.hw, Math.min(...isr.map(r => r.log.length)));
      for (const [id, off] of S.pending) if (off < S.hw && L.log[off] === id) { S.pending.delete(id); S.acked.add(id); log(`m${id} đã committed (offset ${off} < HW) → ack cho producer.`, "good"); }
    }
    c.btn("write", write); c.btn("kill", kill); c.btn("revive", revive); c.btn("reset", reset);
    acks = c.seg("acks", v => { acks = v; log(`Producer đổi sang acks=${v}.`, "info"); })();
    minISR = +c.select("minisr", v => { minISR = +v; log(`min.insync.replicas = ${v}.`, "info"); })();
    c.check("slow2", v => { S.reps[1].slow = v; }); c.check("slow3", v => { S.reps[2].slow = v; });
    const auto = c.check("auto");
    reset();
    loop(svg, dt => {
      acc += dt; while (acc >= TICK) { acc -= TICK; tick(); }
      if (auto()) { autoT -= dt; if (autoT <= 0) { autoT = 0.7; write(); } }
      const maxLen = Math.max(...S.reps.map(r => r.log.length));
      const vs = Math.max(0, maxLen + 1 - WIN);
      const L = S.leader == null ? null : S.reps[S.leader];
      S.reps.forEach((r, i) => {
        const y = ROWY[i], lead = i === S.leader;
        A(ui.get("bx" + i, "rect", { x: 20, y: y - 24, width: 136, height: 48, rx: 10 }), { class: lead ? "f4 soft" : "box", style: lead ? "stroke:var(--c4);stroke-width:2" : "", opacity: r.up ? 1 : .55 });
        A(ui.get("nm" + i, "text", { x: 32, y: y - 7, class: "b sm" }), { text: `Broker ${i + 1}` });
        A(ui.get("rl" + i, "text", { x: 32, y: y + 11, class: "sm" }), { text: !r.up ? "✕ đã sập" : lead ? "★ leader" : r.slow ? "follower (chậm)" : "follower", style: !r.up ? "fill:var(--red)" : "" });
        A(ui.get("isr" + i, "rect", { x: 118, y: y - 19, width: 30, height: 16, rx: 8 }), { style: `fill:${r.up && r.isr ? "var(--c3)" : "var(--faint)"}` });
        A(ui.get("isrt" + i, "text", { x: 133, y: y - 11, class: "mid xs b" }), { text: "ISR", style: r.up && r.isr ? "fill:var(--on-fill)" : "fill:var(--muted)" });
        r.log.forEach((id, off) => {
          if (off < vs) return;
          const committed = L && off < S.hw && L.log[off] === id;
          const age = S.time - (r.born.get(off) ?? -9);
          const g = cells.get(`${i}-${off}-${id}`, "g");
          if (!g.firstChild) { E("rect", { width: CW - 3, height: 30, rx: 4, class: "cell" }, g); E("text", { x: (CW - 3) / 2, y: 15, class: "mid xs b" }, g); }
          A(g, { transform: `translate(${X0 + (off - vs) * CW},${y - 15})`, opacity: r.up ? Math.min(1, 0.3 + age * 3) : 0.35 });
          A(g.firstChild, { class: committed ? "cell f2" : "cell f2 soft" });
          A(g.lastChild, { text: "m" + id, style: committed ? "fill:var(--on-fill)" : "fill:var(--ink)" });
        });
        const lx = X0 + (r.log.length - vs) * CW;
        A(ui.get("leo" + i, "path", { class: "fm" }), { d: `M${lx + 2},${y - 6} l6,6 l-6,6z`, opacity: r.up && r.log.length > vs ? .7 : 0 });
        A(ui.get("leoT" + i, "text", { x: X0 + 4, y, class: "mut sm", "dominant-baseline": "central" }), { text: r.up && r.log.length <= vs && maxLen > WIN - 1 ? `← LEO = ${r.log.length}, tụt sau leader ${L ? L.log.length - r.log.length : "?"} bản ghi` : "" });
      });
      const hx = X0 + (S.hw - vs) * CW - 1.5;
      A(ui.get("hw", "line", { y1: 70, y2: 250, class: "dash sr" }), { x1: hx, x2: hx });
      A(ui.get("hwt", "text", { y: 264, class: "mid b sm", style: "fill:var(--red)" }), { x: hx, text: `HW = ${S.hw}` });
      A(ui.get("ct", "text", { x: X0, y: 288, class: "sm", style: "fill:var(--c3)" }), { text: S.leader == null ? "Consumer: partition offline, không đọc được" : `Consumer đọc được offset ${Math.max(0, vs)}…${S.hw - 1} (dưới HW)` });
      A(ui.get("ack", "text", { x: 184, y: 26, class: "sm" }), { text: `acks=${acks} · min.insync.replicas=${minISR}` });
      const pend = [...S.pending.keys()];
      A(ui.get("pend", "text", { x: 184, y: 44, class: "mut sm" }), { text: pend.length ? "chờ ack: " + pend.slice(-8).map(i => "m" + i).join(" ") : "không có bản ghi nào đang chờ ack" });
      cells.sweep(); ui.sweep(); fly.step(dt);
      stats.innerHTML = `<span>Leader <b class="c4">${S.leader == null ? "—" : S.reps[S.leader].name}</b></span>
        <span>ISR <b class="c3">{${isrUp().map(r => r.name).join(", ")}}</b></span><span>HW <b>${S.hw}</b></span>
        <span>Đã ack <b>${S.acked.size}</b></span><span>Bị từ chối <b>${S.rejected}</b></span>
        <span>Mất dù đã ack <b class="r">${S.lost.size}</b></span>`;
    });
  }

  /* ======================================================
     W5: producer batching (thời gian chậm 20×)
     ====================================================== */
  function batching() {
    const root = document.getElementById("w-batch"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), stats = root.querySelector(".stats");
    const SLOW = 20, RTT = 8, INFL = 5, ROWS = [72, 120, 168], BX = 250, BW = 200;
    E("rect", { x: 20, y: 90, width: 120, height: 60, rx: 10, class: "box" }, svg);
    E("rect", { x: 20, y: 90, width: 6, height: 60, rx: 3, class: "f1" }, svg);
    E("text", { x: 82, y: 112, class: "mid b", text: "Ứng dụng" }, svg);
    E("text", { x: 82, y: 132, class: "mid mono xs", text: "send()" }, svg);
    E("rect", { x: 180, y: 30, width: 300, height: 170, rx: 12, class: "box2" }, svg);
    E("text", { x: 194, y: 48, class: "mut", text: "RecordAccumulator" }, svg);
    ROWS.forEach((y, p) => {
      E("text", { x: 200, y, class: "b sm", "dominant-baseline": "central", text: "P" + p }, svg);
      E("rect", { x: BX, y: y - 11, width: BW, height: 22, rx: 6, class: "box" }, svg);
    });
    E("rect", { x: 640, y: 80, width: 110, height: 80, rx: 10, class: "f4" }, svg);
    E("text", { x: 695, y: 112, class: "mid b inv", text: "Broker" }, svg);
    const brkT = E("text", { x: 695, y: 134, class: "mid xs inv" }, svg);
    E("text", { x: 560, y: 222, class: "mid mut sm", text: "Sender: tối đa 5 request đang bay, RTT 8 ms" }, svg);
    E("path", { d: "M480,120 L640,120", class: "wire" }, svg);
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let rate, linger, bsize;
    rate = c.range("rate", v => v + "/s", v => { rate = v; })();
    linger = c.range("linger", v => v + " ms", v => { linger = v; })();
    bsize = c.range("bsize", v => v + " bản ghi", v => { bsize = v; })();
    const batches = [[], [], []], born = [0, 0, 0];
    let now = 0, inflight = [], hist = [], acc = 0, rr = 0, totalReq = 0;
    function poisson(l) { if (l > 30) return Math.max(0, Math.round(l + Math.sqrt(l) * (Math.random() * 2 - 1) * 1.2)); let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
    loop(svg, dt => {
      const sdt = dt * 1000 / SLOW; now += sdt;
      acc += rate * sdt / 1000;
      const nArr = poisson(acc); acc = Math.max(0, acc - nArr);
      for (let k = 0; k < nArr; k++) {
        const p = rr = (rr + 1 + Math.floor(Math.random() * 2)) % 3;
        if (!batches[p].length) born[p] = now;
        batches[p].push(now);
        if (fly.list.length < 50) fly.add([140, 120, BX, ROWS[p]], 0.3, "var(--c2)", null, 3.5);
      }
      inflight = inflight.filter(r => {
        if (now - r.t < RTT) return true;
        r.recs.forEach(t0 => hist.push({ t: now, lat: now - t0 })); return false;
      });
      if (inflight.length < INFL) {
        const ready = [0, 1, 2].filter(p => batches[p].length && (batches[p].length >= bsize || now - born[p] >= linger));
        if (ready.length) {
          let recs = [];
          ready.forEach(p => { const take = batches[p].splice(0, bsize); recs = recs.concat(take); born[p] = batches[p].length ? now : 0; });
          inflight.push({ t: now, recs, id: ++totalReq }); hist.push({ t: now, req: recs.length });
        }
      }
      hist = hist.filter(h => now - h.t < 2000);
      ROWS.forEach((y, p) => {
        const n = batches[p].length, w = Math.min(1, n / bsize) * BW;
        A(ui.get("bar" + p, "rect", { x: BX, y: y - 11, height: 22, rx: 6, class: "f2" }), { width: w.toFixed(1) });
        A(ui.get("bt" + p, "text", { x: BX + BW + 8, y, class: "mono xs", "dominant-baseline": "central" }), { text: `${n}/${bsize}` });
        const age = n ? Math.min(1, linger ? (now - born[p]) / linger : 1) : 0;
        A(ui.get("ag" + p, "rect", { x: BX, y: y + 13, height: 3, class: "f1" }), { width: (age * BW).toFixed(1) });
      });
      inflight.forEach(r => {
        const f = Math.min(1, (now - r.t) / RTT), go = f < .5, x = go ? 480 + f * 2 * 150 : 630 - (f - .5) * 2 * 150;
        const g = ui.get("req" + r.id, "g");
        if (!g.firstChild) { E("rect", { y: -10, width: 34, height: 20, rx: 4 }, g); E("text", { x: 17, y: 0, class: "mid xs b inv" }, g); }
        A(g.firstChild, { class: go ? "f2" : "f3" });
        A(g.lastChild, { text: go ? r.recs.length : "ack" });
        A(g, { transform: `translate(${x - 17},${go ? 110 : 132})` });
      });
      A(brkT, { text: `${totalReq} request` });
      ui.sweep(); fly.step(dt);
      const reqs = hist.filter(h => h.req), lats = hist.filter(h => h.lat != null);
      const win = Math.min(2, Math.max(0.05, now / 1000)), rps = reqs.length / win, per = reqs.length ? reqs.reduce((s, h) => s + h.req, 0) / reqs.length : 0;
      const lat = lats.length ? lats.reduce((s, h) => s + h.lat, 0) / lats.length : 0;
      stats.innerHTML = `<span>Request/s <b class="c2">${fmt(rps)}</b></span><span>Bản ghi mỗi request <b>${per.toFixed(1)}</b></span>
        <span>Độ trễ trung bình <b class="c1">${lat.toFixed(1)} ms</b></span><span class="muted small">(gồm thời gian chờ trong batch + RTT)</span>`;
    });
  }

  /* ======================================================
     W6: consumer group và rebalance
     ====================================================== */
  function rangeAssign(P, mem) {
    const out = {}, n = mem.length; if (!n) return out;
    const base = Math.floor(P / n), extra = P % n; let p = 0;
    mem.forEach((m, i) => { const k = base + (i < extra ? 1 : 0); for (let j = 0; j < k; j++) out[p++] = m; });
    return out;
  }
  function stickyAssign(P, mem, prev) {
    const out = {}, n = mem.length; if (!n) return out;
    const base = Math.floor(P / n), extra = P % n;
    const own = new Map(mem.map(m => [m, []]));
    for (let p = 0; p < P; p++) if (own.has(prev[p])) own.get(prev[p]).push(p);
    const order = [...mem].sort((a, b) => own.get(b).length - own.get(a).length);
    const quota = new Map(order.map((m, i) => [m, base + (i < extra ? 1 : 0)]));
    const free = [];
    for (let p = 0; p < P; p++) if (!own.has(prev[p])) free.push(p);
    for (const m of mem) { const l = own.get(m); while (l.length > quota.get(m)) free.push(l.pop()); }
    free.sort((a, b) => a - b);
    for (const p of free) {
      const m = mem.filter(x => own.get(x).length < quota.get(x)).sort((a, b) => own.get(a).length - own.get(b).length)[0];
      own.get(m).push(p);
    }
    for (const [m, l] of own) l.forEach(p => { out[p] = m; });
    return out;
  }
  function group() {
    const root = document.getElementById("w-group"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CX = 540, G2X = 712, LX = 54, CW = 22, NC = 8;
    const wireG = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), cellsP = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let NP, proto, members = [], nextId = 1, assign = {}, paused = {}, rebUntil = 0, now = 0, info = "", crashed = null;
    let parts = [], g2on = true;
    const yP = p => 165 + (p - (NP - 1) / 2) * Math.min(38, 290 / NP);
    const yC = i => 165 + (i - (members.length - 1) / 2) * Math.min(44, 290 / Math.max(1, members.length));
    function resetParts() { parts = Array.from({ length: NP }, () => ({ leo: 6, pos: 6, pos2: 6, t: rnd(0, 1), tc: 0, tc2: 0 })); }
    function rebalance(reason) {
      const ids = members.filter(m => m.alive).map(m => m.id);
      const prev = assign;
      const next = proto === "eager" ? rangeAssign(NP, ids) : stickyAssign(NP, ids, prev);
      let moved = [];
      for (let p = 0; p < NP; p++) if (prev[p] !== next[p]) moved.push(p);
      if (proto === "eager") {
        for (let p = 0; p < NP; p++) paused[p] = now + 1.4;
        info = `${reason} → rebalance kiểu <b>eager</b>: mọi consumer thu hồi hết partition, cả nhóm dừng ~1,4 s rồi mới nhận lại.`;
      } else {
        moved.forEach(p => { paused[p] = now + 1.4; });
        info = `${reason} → rebalance <b>cooperative</b>: chỉ ${moved.length ? moved.map(p => "P" + p).join(", ") : "không partition nào"} đổi chủ và tạm dừng, các partition khác chạy tiếp.`;
      }
      rebUntil = now + 1.4;
      assign = next;
    }
    function addC() { if (members.length >= 8) return; members.push({ id: nextId++, alive: true, x: null }); rebalance("Thêm consumer C" + (nextId - 1)); }
    function removeC() { if (members.length <= 1) return; const m = members.pop(); rebalance(`C${m.id} rời nhóm (LeaveGroup)`); }
    function crashC() {
      const alive = members.filter(m => m.alive); if (alive.length <= 1 || crashed) return;
      const m = pick(alive); m.alive = false; crashed = { m, at: now };
      info = `💥 C${m.id} sập. Group coordinator chưa biết ngay: phải chờ hết session.timeout.ms (thu nhỏ còn 2 s) không nhận heartbeat. Trong lúc đó partition của nó không ai đọc, lag tăng.`;
    }
    NP = c.range("np", null, v => { NP = v; resetParts(); assign = {}; rebalance(`Topic có ${NP} partition`); })();
    proto = c.seg("proto", v => { proto = v; })();
    c.check("g2", v => { g2on = v; });
    c.btn("add", addC); c.btn("remove", removeC); c.btn("crash", crashC);
    resetParts();
    for (let i = 0; i < 3; i++) members.push({ id: nextId++, alive: true, x: null });
    assign = rangeAssign(NP, members.map(m => m.id)); info = "Nhóm order-service có 3 consumer.";
    E("text", { x: LX - 30, y: 16, class: "mut", text: "topic: orders" }, svg);
    E("text", { x: CX, y: 16, class: "mut mid", text: "group: order-service" }, svg);
    const g2T = E("text", { x: G2X, y: 16, class: "mut mid", text: "group: analytics" }, svg);
    loop(svg, dt => {
      now += dt;
      if (crashed && now - crashed.at > 2) { const m = crashed.m; members = members.filter(x => x !== m); crashed = null; rebalance(`Hết session timeout, C${m.id} bị loại khỏi nhóm`); }
      wireG.innerHTML = "";
      const midx = new Map(members.map((m, i) => [m.id, i]));
      // partition
      for (let p = 0; p < NP; p++) {
        const pt = parts[p], y = yP(p), h = Math.min(26, 290 / NP - 8);
        pt.t -= dt; if (pt.t <= 0) { pt.t = rnd(0.5, 1.1); pt.leo++; }
        A(ui.get("pl" + p, "text", { x: LX - 30, class: "b sm", "dominant-baseline": "central" }), { y, text: "P" + p });
        for (let k = 0; k < NC; k++) {
          const off = pt.leo - NC + k;
          A(cellsP.get(`c${p}-${k}`, "rect", { width: CW - 3, rx: 3, class: "cell" }), {
            x: LX + k * CW, y: y - h / 2, height: h, class: off < pt.pos ? "cell f2 soft" : "cell f2" });
        }
        const lag = pt.leo - pt.pos;
        A(ui.get("lag" + p, "text", { x: LX + NC * CW + 6, class: "mono xs", "dominant-baseline": "central" }), { y, text: `lag ${lag}`, style: lag > 6 ? "fill:var(--red)" : "fill:var(--muted)" });
        const owner = assign[p], m = owner != null ? members.find(x => x.id === owner) : null;
        const isPaused = (paused[p] || 0) > now;
        if (m && !isPaused) {
          const path = [LX + NC * CW + 50, y, CX - 20, yC(midx.get(m.id))];
          E("path", { d: cubD(path), class: "wire", style: m.alive ? "stroke:var(--c3);stroke-opacity:.6" : "stroke:var(--red);stroke-dasharray:3 4" }, wireG);
          if (m.alive) { pt.tc -= dt; if (pt.tc <= 0 && pt.pos < pt.leo) { pt.tc = 0.32 * Math.max(1, Object.values(assign).filter(v => v === owner).length) / 1.5; pt.pos++; fly.add(path, 0.6, "var(--c3)", null, 3.5); } }
        }
        if (g2on) {
          const path = [LX + NC * CW + 50, y, G2X - 20, 165];
          E("path", { d: cubD(path), class: "wire dim", style: "stroke:var(--c4)" }, wireG);
          pt.tc2 -= dt; if (pt.tc2 <= 0 && pt.pos2 < pt.leo) { pt.tc2 = 0.25 * NP; pt.pos2++; fly.add(path, 0.9, "var(--c4)", null, 3); }
        } else pt.pos2 = pt.leo;
      }
      members.forEach((m, i) => {
        const y = yC(i); m.y = m.y == null ? y : approach(m.y, y, dt, 8);
        const mine = Object.keys(assign).filter(p => assign[p] === m.id && +p < NP);
        A(ui.get("cc" + m.id, "circle", { cx: CX, r: 18 }), { cy: m.y.toFixed(1), class: !m.alive ? "fr" : mine.length ? "f3" : "fm", opacity: m.alive ? 1 : .8 });
        A(ui.get("ct" + m.id, "text", { x: CX, class: "inv mid b sm" }), { y: m.y.toFixed(1), text: m.alive ? "C" + m.id : "✕" });
        A(ui.get("cl" + m.id, "text", { x: CX + 26, class: "sm", "dominant-baseline": "central" }), { y: m.y.toFixed(1), text: !m.alive ? `C${m.id} sập` : mine.length ? mine.map(p => "P" + p).join(", ") : "rảnh (thừa)", style: mine.length || !m.alive ? "" : "fill:var(--muted)" });
      });
      A(g2T, { opacity: g2on ? 1 : 0 });
      A(ui.get("g2c", "circle", { cx: G2X, cy: 165, r: 18, class: "f4" }), { opacity: g2on ? 1 : 0 });
      A(ui.get("g2t", "text", { x: G2X, y: 165, class: "inv mid b sm", text: "A1" }), { opacity: g2on ? 1 : 0 });
      A(ui.get("g2l", "text", { x: G2X, y: 198, class: "mid xs mut", text: "đọc cả 6" }), { opacity: g2on ? 1 : 0, text: `đọc cả ${NP} partition` });
      const reb = rebUntil > now;
      A(ui.get("rb", "text", { x: CX, y: 318, class: "mid b sm", style: "fill:var(--red)" }), { text: reb ? "⏸ đang rebalance…" : "" });
      cellsP.sweep(); ui.sweep(); fly.step(dt);
      const idle = members.filter(m => m.alive).length - NP;
      out.innerHTML = `<div class="stats"><span>Partition <b class="c2">${NP}</b></span><span>Consumer <b class="c3">${members.length}</b></span>
        <span>Tổng lag nhóm order-service <b>${parts.reduce((s, p) => s + p.leo - p.pos, 0)}</b></span>${idle > 0 ? `<span><b class="r">${idle}</b> consumer ngồi không vì chỉ có ${NP} partition</span>` : ""}</div>
        <div class="small">${info}</div>`;
    });
  }

  /* ======================================================
     W7: ngữ nghĩa giao nhận khi consumer sập
     ====================================================== */
  function semantics() {
    const root = document.getElementById("w-sem"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const NM = 12, X0 = 26, CW = 59, TY = 44, TH = 50, BATCH = 3, STEP = 0.75;
    const ui = new Pool(E("g", {}, svg));
    E("text", { x: X0, y: 18, class: "b sm", text: "topic: orders → consumer gửi email xác nhận" }, svg);
    let S, mode, running = false, acc = 0;
    function reset() {
      S = { count: Array(NM).fill(0), pend: Array(NM).fill(0), committed: 0, steps: [], si: 0, down: 0, done: false, crashes: 0, msg: "Bấm ▶ Chạy." };
      plan();
    }
    function plan() {
      const a = S.committed, b = Math.min(NM, a + BATCH);
      if (a >= NM) { S.steps = []; S.done = true; running = false; S.msg = "Đã xử lý hết topic."; return; }
      const proc = [];
      for (let o = a; o < b; o++) proc.push({ k: "proc", o, label: `xử lý ${o}` });
      const poll = { k: "poll", label: `poll ${a}–${b - 1}` }, commit = { k: "commit", o: b, label: `commit ${b}` };
      if (mode === "most") S.steps = [poll, commit, ...proc];
      else if (mode === "least") S.steps = [poll, ...proc, commit];
      else S.steps = [poll, { k: "begin", label: "begin txn" }, ...proc, { k: "txc", o: b, label: `commit txn (${b})` }];
      S.si = 0; S.batch = [a, b];
    }
    function step() {
      if (S.done || S.down > 0) return;
      const st = S.steps[S.si]; if (!st) return;
      if (st.k === "proc") { if (mode === "exact") S.pend[st.o]++; else S.count[st.o]++; S.msg = mode === "exact" ? `Xử lý offset ${st.o}: email được chuẩn bị trong transaction, chưa ai thấy.` : `Xử lý offset ${st.o}: gửi email.`; }
      if (st.k === "commit") { S.committed = st.o; S.msg = `Commit offset ${st.o} vào __consumer_offsets.`; }
      if (st.k === "poll") S.msg = `poll() trả về offset ${S.batch[0]}…${S.batch[1] - 1}.`;
      if (st.k === "begin") S.msg = "Mở transaction.";
      if (st.k === "txc") { for (let o = S.batch[0]; o < S.batch[1]; o++) { S.count[o] += S.pend[o]; S.pend[o] = 0; } S.committed = st.o; S.msg = `Commit transaction: kết quả và offset ${st.o} cùng được ghi, một cách nguyên tử.`; }
      S.si++;
      if (S.si >= S.steps.length) plan();
    }
    function crash() {
      if (S.done || S.down > 0) return;
      S.crashes++; S.down = 1.6;
      const lost = mode === "exact" ? S.pend.reduce((s, v) => s + v, 0) : 0;
      S.pend.fill(0);
      S.msg = `💥 Consumer sập ở bước "${S.steps[S.si] ? S.steps[S.si].label : "?"}". ${mode === "exact" && lost ? `Transaction dở dang bị huỷ (${lost} kết quả chưa commit bị bỏ).` : ""} Khởi động lại sẽ đọc tiếp từ offset đã commit = ${S.committed}.`;
    }
    mode = c.seg("mode", v => { mode = v; running = false; reset(); })();
    const rand = c.check("rand");
    const runBtn = c.q('[data-a="run"]');
    c.btn("run", () => { if (S.done) reset(); running = !running; });
    c.btn("crash", crash);
    c.btn("reset", () => { running = false; reset(); });
    reset();
    loop(svg, dt => {
      if (S.down > 0) { S.down -= dt; if (S.down <= 0) { plan(); S.msg = `Consumer khởi động lại, đọc tiếp từ offset ${S.committed}.`; } }
      else if (running) {
        acc += dt;
        if (acc >= STEP) { acc = 0; if (rand() && Math.random() < 0.13 && S.si > 0) crash(); else step(); }
      }
      const cur = S.steps[S.si], inBatch = o => S.batch && o >= S.batch[0] && o < S.batch[1];
      for (let o = 0; o < NM; o++) {
        const x = X0 + o * CW, n = S.count[o];
        const lost = o < S.committed && n === 0 && !(S.down <= 0 && inBatch(o) && mode === "most");
        const col = n >= 2 ? "var(--c2)" : n === 1 ? "var(--c3)" : lost ? "var(--red)" : "var(--faint)";
        A(ui.get("r" + o, "rect", { y: TY, width: CW - 6, height: TH, rx: 8, class: "cell" }), { x, style: `fill:${col};stroke-width:${cur && cur.o === o && cur.k === "proc" && S.down <= 0 ? 3 : .8};stroke:${cur && cur.o === o && cur.k === "proc" && S.down <= 0 ? "var(--ink)" : ""}` });
        A(ui.get("rn" + o, "text", { y: TY + 22, class: "mid b" }), { x: x + (CW - 6) / 2, text: S.pend[o] ? `${n}+${S.pend[o]}?` : n, style: n || lost ? "fill:var(--on-fill)" : "fill:var(--muted)" });
        A(ui.get("rs" + o, "text", { y: TY + 39, class: "mid xs" }), { x: x + (CW - 6) / 2, text: n >= 2 ? "trùng" : n === 1 ? "đúng" : lost ? "mất" : "", style: "fill:var(--on-fill)" });
        A(ui.get("ro" + o, "text", { y: TY - 6, class: "mid mono xs mut" }), { x: x + (CW - 6) / 2, text: o });
      }
      const cx = X0 + S.committed * CW - 3;
      A(ui.get("cm", "path", { class: "f4" }), { d: `M${cx},${TY + TH + 4} l-7,11 h14z` });
      A(ui.get("cmt", "text", { y: TY + TH + 28, class: "mid sm b", style: "fill:var(--c4)" }), { x: Math.min(700, Math.max(60, cx)), text: `committed = ${S.committed}` });
      // các bước của lô hiện tại
      const n = S.steps.length, bw = n ? Math.min(118, 700 / n) : 0;
      S.steps.forEach((st, i) => {
        const x = X0 + i * (bw + 4), done = i < S.si, on = i === S.si && S.down <= 0;
        const cls = st.k === "commit" || st.k === "txc" ? "f4" : st.k === "proc" ? "f3" : "f1";
        A(ui.get("st" + i, "rect", { y: 160, height: 34, rx: 8 }), { x, width: bw, class: on ? cls : done ? cls + " soft" : "box", style: on ? "stroke:var(--ink);stroke-width:2" : "" });
        A(ui.get("stt" + i, "text", { y: 177, class: "mid sm" }), { x: x + bw / 2, text: (done ? "✓ " : "") + st.label, style: on ? "fill:var(--on-fill)" : "" });
      });
      A(ui.get("lab", "text", { x: X0, y: 150, class: "mut sm" }), { text: "Các bước của lô hiện tại:" });
      A(ui.get("boom", "text", { x: 380, y: 230, class: "mid b", style: "fill:var(--red)" }), { text: S.down > 0 ? "💥 consumer đã sập, đang khởi động lại…" : "" });
      ui.sweep();
      const ok = S.count.filter(v => v === 1).length, dup = S.count.filter(v => v >= 2).length, lost = S.count.filter((v, o) => v === 0 && o < S.committed && !(inBatch(o) && S.down <= 0 && mode === "most")).length;
      const lbl = running ? "⏸ Dừng" : "▶ Chạy"; if (runBtn.textContent !== lbl) runBtn.textContent = lbl;
      out.innerHTML = `<div class="stats"><span>Đúng một lần <b class="c3">${ok}</b></span><span>Trùng <b class="c2">${dup}</b></span><span>Mất <b class="r">${lost}</b></span><span>Số lần sập <b>${S.crashes}</b></span></div><div class="small muted">${S.msg}</div>`;
    });
  }

  /* ======================================================
     W8: zero-copy
     ====================================================== */
  function zeroCopy() {
    const root = document.getElementById("w-zc"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    E("rect", { x: 10, y: 10, width: 740, height: 76, rx: 10, class: "box2" }, svg);
    E("text", { x: 22, y: 28, class: "mut sm", text: "user space (JVM của broker)" }, svg);
    E("rect", { x: 10, y: 94, width: 740, height: 96, rx: 10, class: "box2" }, svg);
    E("text", { x: 22, y: 112, class: "mut sm", text: "kernel space" }, svg);
    E("text", { x: 380, y: 222, class: "mid mut sm", text: "phần cứng" }, svg);
    const B = { disk: [40, 200, 120, 34, "Đĩa"], pc: [170, 128, 140, 40, "Page cache"], app: [310, 40, 140, 36, "Buffer ứng dụng"], sock: [450, 128, 140, 40, "Socket buffer"], nic: [610, 200, 120, 34, "Card mạng (NIC)"] };
    const ctr = k => [B[k][0] + B[k][2] / 2, B[k][1] + B[k][3] / 2];
    const edgeG = E("g", {}, svg);
    for (const k in B) { const [x, y, w, h, t] = B[k]; E("rect", { x, y, width: w, height: h, rx: 8, class: k === "disk" || k === "nic" ? "f4" : "box" }, svg); E("text", { x: x + w / 2, y: y + h / 2, class: "mid sm b" + (k === "disk" || k === "nic" ? " inv" : ""), text: t }, svg); }
    const ui = new Pool(E("g", {}, svg));
    let mode, hot, seq = [], si = 0, t = 0, counts = { cpu: 0, dma: 0, cs: 0 };
    function build() {
      const s = [];
      if (!hot) s.push(["disk", "pc", "DMA"]);
      if (mode === "copy") s.push(["pc", "app", "CPU"], ["app", "sock", "CPU"], ["sock", "nic", "DMA"]);
      else s.push(["pc", "nic", "DMA"]);
      seq = s; si = 0; t = 0;
      edgeG.innerHTML = "";
      seq.forEach(([a, b, kind]) => { const [x1, y1] = ctr(a), [x2, y2] = ctr(b); E("line", { x1, y1, x2, y2, class: "wire", style: kind === "CPU" ? "stroke:var(--red);stroke-width:2" : "stroke:var(--c4);stroke-width:2" }, edgeG); const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; E("text", { x: mx + 6, y: my - 6, class: "xs b", style: kind === "CPU" ? "fill:var(--red)" : "fill:var(--c4)", text: kind === "CPU" ? "CPU copy" : "DMA" }, edgeG); });
      if (mode === "zero") { const [x1, y1] = ctr("pc"), [x2, y2] = ctr("sock"); E("line", { x1: x1 + 70, y1: y1 - 10, x2: x2 - 70, y2: y2 - 10, class: "wire dim" }, edgeG); E("text", { x: (x1 + x2) / 2, y: y1 - 16, class: "mid xs mut", text: "chỉ chép mô tả (vị trí, độ dài)" }, edgeG); }
      const cpu = seq.filter(s => s[2] === "CPU").length, dma = seq.length - cpu, cs = mode === "copy" ? 4 : 2;
      out.innerHTML = `<div class="stats"><span>Chép bằng CPU <b class="r">${cpu}</b></span><span>Chép bằng DMA <b class="c4">${dma}</b></span><span>Chuyển ngữ cảnh user ↔ kernel <b>${cs}</b></span></div>
      <div class="small muted">${mode === "copy" ? "read() chép từ page cache lên bộ nhớ ứng dụng, write() lại chép xuống socket buffer: hai lần CPU phải tự chép từng byte, bốn lần chuyển ngữ cảnh." : "sendfile() bảo kernel gửi thẳng từ page cache ra card mạng. CPU không chép byte nào, chỉ có hai lần chuyển ngữ cảnh (gọi và trả về)."}${hot ? " Dữ liệu đã nằm trong page cache nên không phải đọc đĩa." : ""}</div>`;
      void counts;
    }
    mode = c.seg("mode", v => { mode = v; build(); })();
    hot = c.check("hot", v => { hot = v; build(); })();
    build();
    loop(svg, dt => {
      t += dt / 0.9;
      if (t >= 1) { t = 0; si = (si + 1) % (seq.length + 1); }
      if (si < seq.length) {
        const [a, b] = seq[si], [x1, y1] = ctr(a), [x2, y2] = ctr(b), e = ease(t);
        A(ui.get("blk", "rect", { width: 26, height: 16, rx: 3, class: "f2" }), { x: x1 + (x2 - x1) * e - 13, y: y1 + (y2 - y1) * e - 8, opacity: 1 });
      } else A(ui.get("blk", "rect", {}), { opacity: 0 });
      ui.sweep();
    });
  }

  /* ======================================================
     W9: segment, retention, compaction
     ====================================================== */
  function compaction() {
    const root = document.getElementById("w-compact"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const KEYS = ["K1", "K2", "K3", "K4"], KCOL = { K1: "var(--c1)", K2: "var(--c3)", K3: "var(--c4)", K4: "var(--c5)" };
    const SEG = 4, CW = 40, GAP = 3, SG = 16, X0 = 16, MAXX = 744;
    const segP = new Pool(E("g", {}, svg)), cells = new Pool(E("g", {}, svg));
    let segs, leo, recMap, msg;
    function reset() { segs = [{ base: 0, recs: [] }]; leo = 0; recMap = new Map(); for (let i = 0; i < 11; i++) write(true); msg = "Ghi vài bản ghi rồi thử Compaction."; render(); }
    function write(silent, tomb) {
      let s = segs[segs.length - 1];
      if (s.recs.length >= SEG) { s = { base: leo, recs: [] }; segs.push(s); }
      const key = tomb ? tomb : pick(KEYS);
      const r = { off: leo++, key, val: tomb ? null : Math.floor(rnd(1, 99)), seen: false, x: null, y: null, a: 0, dying: 0 };
      s.recs.push(r);
      if (!silent) msg = tomb ? `Ghi tombstone ${key} = null ở offset ${r.off}: đánh dấu xoá key ${key}.` : `Ghi ${key} = ${r.val} ở offset ${r.off}.`;
      if (segs.reduce((n, s) => n + s.recs.length, 0) > 30) retain(true);
      render();
    }
    function retain(auto) {
      if (segs.length <= 1) { msg = "Chỉ còn segment đang mở, retention không xoá segment active."; render(); return; }
      const s = segs.shift(); s.recs.forEach(r => { r.dying = 0.01; dying.push(r); });
      msg = `${auto ? "Log quá dài, " : ""}Retention xoá nguyên segment ${s.base} (offset ${s.base}–${s.base + SEG - 1}). Log start offset giờ là ${segs[0].recs.length ? segs[0].recs[0].off : segs[0].base}.`;
      render();
    }
    function compact() {
      const latest = {};
      segs.forEach(s => s.recs.forEach(r => { latest[r.key] = r.off; }));
      let removed = 0, tombs = 0;
      segs.slice(0, -1).forEach(s => {
        s.recs = s.recs.filter(r => {
          const drop = r.off < latest[r.key] || (r.val === null && r.seen);
          if (r.val === null && !drop) r.seen = true;
          if (drop) { r.dying = 0.01; dying.push(r); removed++; if (r.val === null) tombs++; }
          return !drop;
        });
      });
      // gộp các segment đã đóng bị teo nhỏ (cleaner ghi lại thành segment mới)
      const closed = segs.slice(0, -1), merged = [];
      closed.forEach(s => { const last = merged[merged.length - 1]; if (last && last.recs.length + s.recs.length <= SEG) last.recs.push(...s.recs); else if (s.recs.length) merged.push(s); });
      segs = [...merged, segs[segs.length - 1]];
      msg = removed ? `Compaction xoá ${removed} bản ghi cũ${tombs ? ` (trong đó ${tombs} tombstone đã quá delete.retention.ms)` : ""}, giữ bản mới nhất của mỗi key. Offset không bị đánh số lại.` : "Không có gì để dọn: mỗi key trong các segment đã đóng đều là bản mới nhất (hoặc nằm trong segment active).";
      if (segs.slice(0, -1).some(s => s.recs.some(r => r.val === null && r.seen)) && !tombs) msg += " Tombstone được giữ lại thêm một vòng (delete.retention.ms) rồi mới bị xoá.";
      render();
    }
    let dying = [];
    function layout() {
      let x = X0, y = 46;
      segs.forEach((s, i) => {
        const w = Math.max(1, s.recs.length) * (CW + GAP) - GAP + 12;
        if (x + w > MAXX) { x = X0; y += 92; }
        s.x = x; s.y = y; s.w = w;
        s.recs.forEach((r, k) => { r.tx = x + 6 + k * (CW + GAP); r.ty = y + 14; });
        x += w + SG; void i;
      });
    }
    function render() {
      layout();
      const state = {};
      segs.forEach(s => s.recs.forEach(r => { state[r.key] = r.val; }));
      const tbl = KEYS.filter(k => k in state).map(k => state[k] === null ? `<s>${k}</s>` : `${k}=${state[k]}`).join(" · ");
      out.innerHTML = `<div class="small">${msg}</div><div class="small muted">Trạng thái suy ra khi đọc log từ đầu: <span class="mono">${tbl || "trống"}</span> · ${segs.reduce((n, s) => n + s.recs.length, 0)} bản ghi trong ${segs.length} segment</div>`;
    }
    c.btn("write", () => write(false)); c.btn("tomb", () => write(false, pick(KEYS))); c.btn("retain", () => retain(false)); c.btn("compact", compact); c.btn("reset", () => { dying = []; reset(); });
    reset();
    loop(svg, dt => {
      segs.forEach((s, i) => {
        const act = i === segs.length - 1;
        A(segP.get(s, "rect", { height: 74, rx: 10 }), { x: s.x, y: s.y, width: s.w, class: act ? "box" : "box2", style: act ? "stroke:var(--c2);stroke-width:1.6;stroke-dasharray:5 4" : "" });
        A(segP.get(s.base + "t", "text", { class: "xs mut" }), { x: s.x + 4, y: s.y - 5, text: act ? `segment ${s.base} · active` : `segment ${s.base}` });
        s.recs.forEach(r => drawRec(r, dt));
      });
      dying.forEach(r => { r.dying += dt * 1.6; drawRec(r, dt); });
      dying = dying.filter(r => r.dying < 1);
      segP.sweep(); cells.sweep();
    });
    function drawRec(r, dt) {
      r.x = r.x == null ? r.tx : approach(r.x, r.tx, dt, 8); r.y = r.y == null ? r.ty : approach(r.y, r.ty, dt, 8);
      r.a = Math.min(1, r.a + dt * 4);
      const g = cells.get(r, "g");
      if (!g.firstChild) {
        E("rect", { width: CW, height: 40, rx: 6, class: "cell", style: r.val === null ? "fill:var(--muted)" : `fill:${KCOL[r.key]}` }, g);
        E("text", { x: CW / 2, y: 13, class: "inv mid xs b", text: r.key }, g);
        E("text", { x: CW / 2, y: 28, class: "inv mid xs", text: r.val === null ? "∅" : r.val }, g);
        E("text", { x: CW / 2, y: 50, class: "mid mono xs mut", text: r.off }, g);
      }
      A(g, { transform: `translate(${r.x.toFixed(1)},${(r.y - (r.dying ? r.dying * 20 : 0)).toFixed(1)})`, opacity: (r.dying ? 1 - r.dying : r.a).toFixed(2) });
    }
  }

  /* ======================================================
     W10: lag theo thời gian
     ====================================================== */
  function lagChart() {
    const root = document.getElementById("w-lag"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const X0 = 70, X1 = 740, Y0 = 20, Y1 = 210, T = 600;
    const axG = E("g", {}, svg), area = E("path", { class: "f2", style: "fill-opacity:.15" }, svg), line = E("path", { class: "wire", style: "stroke:var(--c2);stroke-width:2.5" }, svg);
    const drain = E("line", { class: "dash s3", y1: Y0, y2: Y1 }, svg), drainT = E("text", { class: "sm b", style: "fill:var(--c3)" }, svg);
    const dot = E("circle", { r: 5, class: "f2" }, svg);
    let lam, mu, P, C, L0, ymax = 1, lagAt;
    const nice = v => { const p = 10 ** Math.floor(Math.log10(v)), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
    function draw() {
      const g = Math.min(C, P) * mu, slope = lam - g;
      lagAt = t => Math.max(0, L0 + slope * t);
      ymax = nice(Math.max(1000, lagAt(0), lagAt(T)) * 1.1);
      const sx = t => X0 + (X1 - X0) * t / T, sy = v => Y1 - (Y1 - Y0) * v / ymax;
      axG.innerHTML = "";
      for (let k = 0; k <= 10; k++) { const x = sx(k * 60); E("line", { x1: x, y1: Y1, x2: x, y2: Y1 + 4, class: "wire" }, axG); E("text", { x, y: Y1 + 18, class: "mid xs mut", text: k + "′" }, axG); }
      for (let k = 0; k <= 4; k++) { const v = ymax * k / 4, y = sy(v); E("line", { x1: X0, y1: y, x2: X1, y2: y, class: "wire", style: "stroke-opacity:.35" }, axG); E("text", { x: X0 - 8, y: y + 4, class: "end xs mut", text: v >= 1e6 ? (v / 1e6).toLocaleString("vi-VN") + " tr" : v >= 1e3 ? (v / 1e3).toLocaleString("vi-VN") + " k" : v }, axG); }
      E("text", { x: X1, y: Y1 + 36, class: "end xs mut", text: "thời gian (phút)" }, axG);
      E("text", { x: X0 - 8, y: 10, class: "end xs mut", text: "lag" }, axG);
      const tz = slope < 0 ? L0 / -slope : Infinity;
      const pts = [[0, lagAt(0)]]; if (tz < T) pts.push([tz, 0]); pts.push([T, lagAt(T)]);
      const d = pts.map(([t, v], i) => `${i ? "L" : "M"}${sx(t).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
      A(line, { d }); A(area, { d: d + ` L${X1},${Y1} L${X0},${Y1} Z` });
      if (tz < T && tz > 0) { A(drain, { x1: sx(tz), x2: sx(tz), opacity: 1 }); A(drainT, { x: sx(tz) + 6, y: Y0 + 14, text: `hết lag sau ${tz < 60 ? Math.round(tz) + " s" : (tz / 60).toFixed(1).replace(".", ",") + " phút"}`, opacity: 1 }); }
      else { A(drain, { opacity: 0 }); A(drainT, { opacity: 0 }); }
      A(dot, { cx: sx(0), cy: sy(lagAt(0)) });
      const need = Math.ceil(lam / mu);
      out.innerHTML = `<div class="stats"><span>Nhóm xử lý <b class="c3">min(${C}, ${P}) × ${fmt(mu)} = ${fmt(g)}/s</b></span><span>Ghi vào <b class="c1">${fmt(lam)}/s</b></span>
        <span>${slope > 0 ? `Lag tăng <b class="r">${fmt(slope)}/s</b>` : `Lag giảm <b class="c3">${fmt(-slope)}/s</b>`}</span></div>
        <div class="small">${C > P ? `<b class="r">${C - P} consumer ngồi không</b> vì chỉ có ${P} partition: thêm consumer không giúp được, phải thêm partition. ` : ""}Cần ít nhất ⌈${fmt(lam)} / ${fmt(mu)}⌉ = <b>${need}</b> consumer đang làm việc, tức cũng cần ≥ ${need} partition.${slope > 0 ? ` Sau 10 phút lag là ${fmt(lagAt(T))}.` : ""}</div>`;
    }
    lam = c.range("lam", fmt, v => { lam = v; draw(); })();
    mu = c.range("mu", fmt, v => { mu = v; draw(); })();
    P = c.range("p", null, v => { P = v; draw(); })();
    C = c.range("c", null, v => { C = v; draw(); })();
    L0 = c.range("l0", fmt, v => { L0 = v; draw(); })();
    draw();
    let t = 0;
    loop(svg, dt => {
      t = (t + dt * 100) % T;
      A(dot, { cx: X0 + (X1 - X0) * t / T, cy: Y1 - (Y1 - Y0) * lagAt(t) / ymax });
    });
  }

  /* ======================================================
     Hình KRaft
     ====================================================== */
  function kraftFig() {
    const svg = document.getElementById("fig-kraft"); if (!svg) return;
    const fly = new Flyers(E("g", {}, svg)), wires = E("g", {}, svg), g = E("g", {}, svg);
    E("text", { x: 190, y: 16, class: "mid b", text: "Trước đây: ZooKeeper" }, g);
    E("text", { x: 570, y: 16, class: "mid b", text: "KRaft (Kafka 4.0+)" }, g);
    E("line", { x1: 380, y1: 8, x2: 380, y2: 232, class: "wire dim" }, g);
    // trái
    const zk = [[130, 60], [190, 46], [250, 60]];
    E("rect", { x: 100, y: 28, width: 180, height: 56, rx: 12, class: "box2" }, g);
    zk.forEach(([x, y]) => { E("circle", { cx: x, cy: y, r: 13, class: "f5" }, g); E("text", { x, y, class: "inv mid xs b", text: "ZK" }, g); });
    E("text", { x: 190, y: 76, class: "mid xs mut", text: "ensemble ZooKeeper riêng" }, g);
    const bl = [50, 125, 200, 275].map((x, i) => ({ x, y: 180, ctl: i === 1 }));
    bl.forEach(b => { E("rect", { x: b.x, y: b.y, width: 62, height: 38, rx: 8, class: b.ctl ? "f4" : "box" }, g); E("text", { x: b.x + 31, y: b.y + 13, class: "mid xs b" + (b.ctl ? " inv" : ""), text: "broker" }, g); E("text", { x: b.x + 31, y: b.y + 27, class: "mid xs" + (b.ctl ? " inv" : " mut"), text: b.ctl ? "controller" : "" }, g); });
    const lp = [];
    const c0 = bl[1];
    lp.push([190, 84, c0.x + 31, c0.y]);
    E("path", { d: `M190,84 L${c0.x + 31},${c0.y}`, class: "wire" }, wires);
    bl.forEach(b => { if (!b.ctl) { const p = [c0.x + 31, c0.y + 38, b.x + 31, b.y + 38]; E("path", { d: `M${p[0]},${p[1]} Q${(p[0] + p[2]) / 2},${p[1] + 30} ${p[2]},${p[3]}`, class: "wire dim" }, wires); } });
    E("text", { x: 190, y: 140, class: "mid xs mut", text: "controller đọc metadata từ ZK rồi đẩy cho broker" }, g);
    // phải
    const cs = [[490, 66, false], [570, 50, true], [650, 66, false]];
    cs.forEach(([x, y, lead]) => {
      E("rect", { x: x - 34, y: y - 18, width: 68, height: 36, rx: 8, class: lead ? "f4" : "box", style: lead ? "" : "stroke:var(--c4);stroke-width:1.6" }, g);
      E("text", { x, y: y - 5, class: "mid xs b" + (lead ? " inv" : ""), text: lead ? "★ controller" : "controller" }, g);
      for (let k = 0; k < 5; k++) E("rect", { x: x - 25 + k * 10, y: y + 4, width: 8, height: 7, rx: 1.5, style: `fill:${lead ? "#fff" : "var(--c4)"};opacity:.75` }, g);
    });
    E("text", { x: 570, y: 108, class: "mid xs mut", text: "__cluster_metadata nhân bản bằng Raft" }, g);
    const br = [430, 505, 580, 655].map(x => ({ x, y: 180 }));
    br.forEach(b => { E("rect", { x: b.x, y: b.y, width: 62, height: 38, rx: 8, class: "box" }, g); E("text", { x: b.x + 31, y: b.y + 19, class: "mid xs b", text: "broker" }, g); });
    const rp = [];
    [cs[0], cs[2]].forEach(([x, y]) => { const p = [570 + (x < 570 ? -34 : 34), 50, x, y - 18]; rp.push(p); });
    E("path", { d: "M536,50 L490,48", class: "wire", style: "stroke:var(--c4)" }, wires);
    E("path", { d: "M604,50 L650,48", class: "wire", style: "stroke:var(--c4)" }, wires);
    const bp = br.map(b => [570, 68, b.x + 31, b.y]);
    bp.forEach(p => E("path", { d: `M${p[0]},${p[1]} L${p[2]},${p[3]}`, class: "wire dim" }, wires));
    E("text", { x: 570, y: 232, class: "mid xs mut", text: "broker kéo (fetch) log metadata như một consumer" }, g);
    let t = 0;
    const line = (p, k) => [p[0] + (p[2] - p[0]) * k, p[1] + (p[3] - p[1]) * k];
    const dots = [];
    loop(svg, dt => {
      t -= dt;
      if (t <= 0) { t = 0.7; rp.forEach(p => dots.push({ p, k: 0, col: "var(--c4)" })); bp.forEach(p => dots.push({ p, k: -0.25 - Math.random() * .3, col: "var(--c2)" })); dots.push({ p: [c0.x + 31, c0.y + 38, pick(bl.filter(b => !b.ctl)).x + 31, 218], k: 0, col: "var(--c4)" }); }
      dots.forEach(d => { d.k += dt * 1.1; });
      while (dots.length && dots[0].k > 1) dots.shift();
      const pool = fly.pool;
      dots.forEach((d, i) => { if (d.k < 0 || d.k > 1) return; const [x, y] = line(d.p, d.k); A(pool.get("d" + i, "circle"), { cx: x, cy: y, r: 3.5, style: `fill:${d.col}` }); });
      pool.sweep();
      void lp;
    });
  }

  /* ======================================================
     Dòng thời gian lịch sử
     ====================================================== */
  function history() {
    const root = document.getElementById("w-history"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CAT = { db: ["var(--c4)", 50, "database"], mq: ["var(--c1)", 76, "hàng đợi tin nhắn"], batch: ["var(--c5)", 102, "dữ liệu lớn theo lô"], kafka: ["var(--c2)", 128, "Kafka"] };
    const IT = [
      ["1970s", "db", "Write-ahead log trong cơ sở dữ liệu", "Các hệ quản trị cơ sở dữ liệu ghi mọi thay đổi vào một log trước khi sửa dữ liệu thật. Log dùng để phục hồi sau sự cố và để nhân bản sang máy khác. Log đã là nguồn sự thật, nhưng bị giấu bên trong database."],
      ["~1990", "mq", "TIBCO và publish/subscribe", "Các sàn giao dịch tài chính cần đẩy giá chứng khoán tới hàng trăm màn hình cùng lúc. Mô hình publish/subscribe ra đời: bên phát không cần biết ai đang nghe."],
      ["1993", "mq", "IBM MQSeries", "Hàng đợi tin nhắn cho doanh nghiệp: chuyển tin nhắn tin cậy giữa các ứng dụng ngân hàng, bảo hiểm. Mỗi tin được xác nhận riêng và bị xoá khi đã nhận."],
      ["1998", "mq", "Chuẩn JMS của Java", "Java Message Service chuẩn hoá cách ứng dụng Java gửi và nhận tin nhắn, mở đường cho hàng loạt broker tương thích."],
      ["2004", "mq", "ActiveMQ", "Broker JMS mã nguồn mở phổ biến. Đây chính là thứ LinkedIn thử dùng làm trục dữ liệu trước Kafka, và thấy nó không theo kịp lượng dữ liệu hành vi."],
      ["2004", "batch", "Bài báo MapReduce của Google", "Google mô tả cách xử lý hàng terabyte dữ liệu trên hàng nghìn máy rẻ tiền. Thế giới bắt đầu gom mọi log về một chỗ để phân tích theo lô."],
      ["2006", "batch", "Hadoop", "Bản mã nguồn mở của ý tưởng MapReduce. Các công ty chép log vào Hadoop mỗi giờ hoặc mỗi đêm. Dữ liệu phân tích được, nhưng luôn trễ."],
      ["2007", "mq", "RabbitMQ", "Broker theo chuẩn AMQP, mạnh về định tuyến và xác nhận từng tin. Rất tốt cho hàng đợi tác vụ, nhưng không được thiết kế để giữ và đọc lại hàng tỷ sự kiện."],
      ["2008", "batch", "Scribe (Facebook), sau đó Flume", "Công cụ gom log từ hàng nghìn máy về Hadoop. Chúng đẩy dữ liệu về kho để xử lý sau, không phục vụ được bên nào cần dữ liệu ngay."],
      ["2010", "kafka", "LinkedIn viết Kafka", "Jay Kreps, Neha Narkhede và Jun Rao gộp ba dòng ý tưởng: log của database, publish/subscribe của hàng đợi, và thông lượng của hệ dữ liệu lớn. Cùng một nguồn, phục vụ cả thời gian thực lẫn theo lô."],
      ["2011", "kafka", "Mở mã nguồn, vào Apache Incubator", "Kafka được mở mã nguồn đầu năm 2011. Bài báo “Kafka: a Distributed Messaging System for Log Processing” trình bày thiết kế tại hội thảo NetDB."],
      ["2012", "kafka", "Dự án cấp cao của Apache", "Kafka rời giai đoạn ươm tạo, trở thành top-level project của Apache Software Foundation."],
      ["2013", "kafka", "Kafka 0.8: replication", "Mỗi partition được chép ra nhiều broker với leader và follower. Từ đây Kafka đủ bền để làm xương sống dữ liệu, không chỉ để gom log."],
      ["2014", "kafka", "Thành lập Confluent", "Ba tác giả rời LinkedIn, lập công ty Confluent để phát triển Kafka và hệ sinh thái quanh nó."],
      ["2016", "kafka", "Kafka Connect và Kafka Streams", "Bản 0.9 (cuối 2015) có Kafka Connect và consumer mới. Bản 0.10 (2016) có Kafka Streams. Kafka từ ống dẫn trở thành nền tảng xử lý luồng."],
      ["2017", "kafka", "Exactly-once, rồi Kafka 1.0", "Bản 0.11 thêm producer idempotent và transaction, cho phép xử lý đúng một lần. Cuối năm ra bản 1.0."],
      ["2019", "kafka", "Bảy nghìn tỷ tin mỗi ngày", "LinkedIn cho biết hệ thống Kafka của họ xử lý hơn 7 nghìn tỷ tin nhắn mỗi ngày. Kafka lúc này đã có mặt ở phần lớn các công ty lớn."],
      ["2022", "kafka", "KRaft sẵn sàng cho production", "Bản 3.3 cho phép chạy Kafka không cần ZooKeeper: metadata của cluster thành một log nhân bản bằng Raft."],
      ["2025", "kafka", "Kafka 4.0: tạm biệt ZooKeeper", "ZooKeeper bị bỏ hẳn. Giao thức rebalance mới cho consumer (KIP-848) được dùng chính thức, và tính năng hàng đợi (share group) bắt đầu ra mắt."],
    ];
    const X0 = 36, X1 = 724, AX = 160, xs = IT.map((_, i) => X0 + (X1 - X0) * i / (IT.length - 1));
    Object.entries(CAT).forEach(([k, [col, y, name]], i) => {
      E("circle", { cx: 40 + i * 150, cy: 14, r: 5, style: `fill:${col}` }, svg);
      E("text", { x: 50 + i * 150, y: 14, class: "sm", "dominant-baseline": "central", text: name }, svg);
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
    let cur = 9, px = xs[9], playing = false, t = 0, pulse = 0;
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
     Một ngày có sự cố: gọi trực tiếp và qua Kafka
     ====================================================== */
  function incident() {
    const root = document.getElementById("w-incident"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), msgEl = root.querySelector(".msg");
    const SV = [{ name: "Email", cap: 4, y: 55 }, { name: "Kho hàng", cap: 4, y: 145 }, { name: "Phân tích", cap: 3, y: 235 }];
    const OX = 140, OY = 145, KX = 300, KW = 150, SX = 600;
    const bg = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg)), marks = new Pool(E("g", {}, svg));
    E("rect", { x: 14, y: OY - 34, width: 126, height: 68, rx: 10, class: "box" }, bg);
    E("rect", { x: 14, y: OY - 34, width: 6, height: 68, rx: 3, class: "f1" }, bg);
    E("text", { x: 80, y: OY - 12, class: "mid b sm", text: "Dịch vụ" }, bg);
    E("text", { x: 80, y: OY + 4, class: "mid b sm", text: "đơn hàng" }, bg);
    const latT = E("text", { x: 80, y: OY + 22, class: "mid mono xs" }, bg);
    const wireG = E("g", {}, svg); svg.insertBefore(wireG, bg);
    let mode, spike, down = [false, false, false], S, acc = 0, xmarks = [];
    function reset() {
      S = { ok: 0, fail: 0, lost: 0, lat: [], backlog: [0, 0, 0], done: [0, 0, 0], load: [0, 0, 0], logN: 0, pt: [0, 0, 0] };
      fly.clear();
    }
    function build() {
      wireG.innerHTML = "";
      SV.forEach(s => {
        if (mode === "direct") E("path", { d: cubD([OX, OY, SX, s.y]), class: "wire" }, wireG);
        else E("path", { d: cubD([KX + KW, OY, SX, s.y]), class: "wire" }, wireG);
      });
      if (mode === "kafka") E("path", { d: cubD([OX, OY, KX, OY]), class: "wire" }, wireG);
    }
    mode = c.seg("mode", v => { mode = v; reset(); build(); })();
    spike = c.check("spike", v => { spike = v; })();
    [0, 1, 2].forEach(i => c.check("d" + i, v => { down[i] = v; }));
    c.btn("reset", () => { reset(); });
    reset(); build();
    function order() {
      const rate = spike ? 8 : 2;
      if (mode === "direct") {
        let lat = 0, failed = false;
        SV.forEach((s, i) => {
          const over = S.load[i] > s.cap ? (S.load[i] - s.cap) / S.load[i] : 0;
          const bad = down[i] || Math.random() < over;
          if (bad) { lat += 2000; if (i === 1) failed = true; else S.lost++; }
          else { lat += over > 0 ? 400 : 60; S.done[i]++; }
          fly.add([OX, OY, SX, s.y], 0.6, bad ? "var(--red)" : "var(--c2)", bad ? () => xmarks.push({ x: SX - 12, y: s.y, t: 0 }) : null, 4);
        });
        if (failed) S.fail++; else S.ok++;
        S.lat.push(lat);
      } else {
        S.ok++; S.lat.push(15);
        fly.add([OX, OY, KX, OY], 0.35, "var(--c2)", () => { S.logN++; S.backlog = S.backlog.map(b => b + 1); }, 4);
      }
      if (S.lat.length > 30) S.lat.shift();
      void rate;
    }
    loop(svg, dt => {
      const rate = spike ? 8 : 2;
      SV.forEach((s, i) => { S.load[i] = approach(S.load[i], down[i] ? 0 : rate, dt, 1.5); });
      acc += dt * rate;
      while (acc >= 1) { acc -= 1; order(); }
      if (mode === "kafka") {
        SV.forEach((s, i) => {
          if (down[i] || S.backlog[i] <= 0) return;
          S.pt[i] += dt * s.cap;
          while (S.pt[i] >= 1 && S.backlog[i] > 0) { S.pt[i] -= 1; S.backlog[i]--; S.done[i]++; fly.add([KX + KW, OY, SX, s.y], 0.5, "var(--c3)", null, 3.5); }
        });
      }
      // Kafka box
      const kOn = mode === "kafka";
      A(ui.get("kb", "rect", { x: KX, y: OY - 40, width: KW, height: 80, rx: 12, class: "f4" }), { opacity: kOn ? 1 : 0 });
      A(ui.get("kt", "text", { x: KX + KW / 2, y: OY - 24, class: "mid b inv", text: "Kafka" }), { opacity: kOn ? 1 : 0 });
      for (let k = 0; k < 7; k++) {
        const filled = kOn && k < Math.min(7, S.logN);
        A(ui.get("kc" + k, "rect", { y: OY - 4, width: 16, height: 20, rx: 3 }), { x: KX + 12 + k * 18, style: `fill:var(--on-fill);opacity:${kOn ? (filled ? .85 : .25) : 0}` });
      }
      A(ui.get("kn", "text", { x: KX + KW / 2, y: OY + 30, class: "mid xs inv" }), { text: kOn ? `${fmt(S.logN)} sự kiện đã lưu` : "", opacity: kOn ? 1 : 0 });
      // dịch vụ
      SV.forEach((s, i) => {
        const over = mode === "direct" && !down[i] && S.load[i] > s.cap + 0.2;
        const lag = S.backlog[i];
        const st = down[i] ? "✕ SẬP" : mode === "kafka" ? (lag > 3 ? `đang xử lý dần · lag ${lag}` : "ổn · lag " + lag) : over ? "⚠ quá tải" : "ổn";
        A(ui.get("sb" + i, "rect", { x: SX, y: s.y - 26, width: 150, height: 52, rx: 10 }), { class: down[i] ? "box" : "box", style: down[i] ? "stroke:var(--red);stroke-width:2" : over ? "stroke:var(--gold);stroke-width:2" : "" });
        A(ui.get("sa" + i, "rect", { x: SX + 144, y: s.y - 26, width: 6, height: 52, rx: 3 }), { class: down[i] ? "fr" : "f3" });
        A(ui.get("sn" + i, "text", { x: SX + 12, y: s.y - 8, class: "b sm" }), { text: `${s.name} (${s.cap}/s)` });
        A(ui.get("ss" + i, "text", { x: SX + 12, y: s.y + 11, class: "xs" }), { text: st, style: down[i] ? "fill:var(--red)" : over || lag > 3 ? "fill:var(--gold)" : "fill:var(--c3)" });
        if (mode === "kafka") {
          const w = Math.min(130, lag * 2);
          A(ui.get("lb" + i, "rect", { x: SX + 10, y: s.y + 18, height: 4, rx: 2, class: "f2" }), { width: w });
        }
      });
      xmarks.forEach(m => { m.t += dt; });
      xmarks = xmarks.filter(m => m.t < 0.8);
      xmarks.forEach((m, k) => A(marks.get("x" + k, "text", { class: "mid b", style: "fill:var(--red)" }), { x: m.x, y: m.y - m.t * 20, text: "✕", opacity: (1 - m.t / 0.8).toFixed(2) }));
      marks.sweep(); ui.sweep(); fly.step(dt);
      const avg = S.lat.length ? S.lat.reduce((a, b) => a + b, 0) / S.lat.length : 0;
      A(latT, { text: `trễ ~${fmt(avg)} ms`, style: avg > 1000 ? "fill:var(--red)" : "" });
      stats.innerHTML = `<span>Đơn thành công <b class="c3">${fmt(S.ok)}</b></span><span>Đơn thất bại <b class="r">${fmt(S.fail)}</b></span>
        <span>Sự kiện bị mất <b class="r">${fmt(S.lost)}</b></span><span>Độ trễ đặt hàng <b class="${avg > 1000 ? "r" : "c1"}">${fmt(avg)} ms</b></span>`;
      let m;
      if (mode === "direct") {
        const p = [];
        if (down[1]) p.push("Kho hàng sập nên không giữ được hàng: đơn bị từ chối, khách thấy lỗi.");
        if (down[0] || down[2]) p.push("Dịch vụ phụ sập: đơn vẫn qua nhưng phải chờ timeout 2 giây, và sự kiện gửi cho nó mất luôn, sống lại cũng không lấy lại được.");
        if (spike) p.push("Black Friday: tải 8 đơn/s vượt sức cả ba dịch vụ, lời gọi vượt sức bị timeout. Kho hàng quá tải nên một phần đơn thất bại.");
        m = p.length ? p.join(" ") : "Ngày bình thường: mọi thứ ổn, nhưng độ trễ đặt hàng là tổng thời gian gọi cả ba dịch vụ.";
      } else {
        if (down.some(x => x)) m = "Dịch vụ sập thì sự kiện nằm chờ trong Kafka (lag tăng). Bỏ tick để nó sống lại: nó đọc tiếp từ offset cũ và xử lý hết, không mất sự kiện nào. Đơn hàng không hề bị ảnh hưởng.";
        else if (spike) m = "Black Friday: Kafka nhận hết với độ trễ ~15 ms. Dịch vụ nào chậm hơn tải thì lag tăng dần; tắt Black Friday là chúng xử lý dần cho hết.";
        else m = "Dịch vụ đơn hàng chỉ ghi một lần vào Kafka rồi trả lời khách ngay. Ba dịch vụ phía sau tự đọc theo sức của mình.";
      }
      if (msgEl.textContent !== m) msgEl.textContent = m;
    });
  }

  /* ======================================================
     Consumer khởi động: committed offset và auto.offset.reset
     ====================================================== */
  function offsetReset() {
    const root = document.getElementById("w-reset"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const X0 = 26, ST = 41, CW = 38, Y = 74, H = 40, MAX = 17, L = "ABCDEFGHIJKLMNOPQ";
    E("text", { x: X0, y: 18, class: "b sm", text: "partition 0 · topic orders" }, svg);
    const ui = new Pool(E("g", {}, svg));
    let state, reset, S;
    const sx = o => X0 + o * ST;
    function start() {
      const cfg = { new: { committed: null, logStart: 0 }, has: { committed: 4, logStart: 0 }, gone: { committed: 2, logStart: 8 } }[state];
      const valid = cfg.committed != null && cfg.committed >= cfg.logStart;
      let pos, err = false, why;
      const leo = 13;
      if (valid) { pos = cfg.committed; why = `Group đã có committed offset = ${cfg.committed} và offset này vẫn còn trong log → đọc tiếp từ ${cfg.committed}. <b>auto.offset.reset=${reset} không được dùng.</b>`; }
      else {
        const reason = cfg.committed == null ? "Group mới, chưa từng commit" : `Committed offset = ${cfg.committed} nhưng retention đã xoá tới offset ${cfg.logStart - 1} → offset không còn hợp lệ`;
        if (reset === "earliest") { pos = cfg.logStart; why = `${reason} → dùng <b>earliest</b>: đọc từ bản ghi cũ nhất còn lưu, offset ${cfg.logStart}${cfg.logStart ? " (không phải 0)" : ""}.`; }
        else if (reset === "latest") { pos = leo; why = `${reason} → dùng <b>latest</b>: đứng ở cuối (offset ${leo}), chỉ đọc bản ghi mới đến sau.`; }
        else { pos = null; err = true; why = `${reason} → <b>none</b>: ném <code>NoOffsetForPartitionException</code>, ứng dụng phải tự xử lý.`; }
      }
      S = { ...cfg, valid, start: pos, pos, leo, err, why, t: 0, px: X0 - 30, readT: 0, prodT: 0 };
    }
    state = c.seg("state", v => { state = v; start(); })();
    reset = c.seg("reset", v => { reset = v; start(); })();
    c.btn("start", start);
    start();
    loop(svg, dt => {
      S.t += dt;
      const moving = S.t < 1.0;
      if (!moving && !S.err) {
        S.readT += dt; if (S.readT > 0.45 && S.pos < S.leo) { S.readT = 0; S.pos++; }
        S.prodT += dt; if (S.prodT > 1.6 && S.leo < MAX) { S.prodT = 0; S.leo++; }
      }
      const tgt = S.err ? X0 - 30 : sx(S.start == null ? 0 : (moving ? S.start : S.pos)) + CW / 2;
      S.px = approach(S.px, tgt, dt, moving ? 4 : 10);
      let lost = 0, skipped = 0, done = 0;
      for (let o = 0; o < MAX; o++) {
        const x = sx(o), exists = o < S.leo, deleted = o < S.logStart;
        let fill = "var(--c2)", op = exists ? 1 : 0, label = L[o], strike = false, tc = "var(--on-fill)";
        if (deleted) { fill = "var(--faint)"; tc = "var(--muted)"; label = "xoá"; if (S.committed != null && o >= S.committed) lost++; }
        else if (S.start != null && o < S.start) {
          if (S.valid) { fill = "var(--c3)"; op = .45; }
          else { fill = "var(--faint)"; strike = true; tc = "var(--muted)"; skipped++; }
        } else if (S.start != null && o < S.pos && !moving) { fill = "var(--c3)"; done++; }
        A(ui.get("c" + o, "rect", { y: Y, width: CW, height: H, rx: 6, class: "cell" }), { x, style: `fill:${fill};opacity:${op}` + (strike ? ";stroke:var(--red);stroke-dasharray:3 3" : "") });
        A(ui.get("t" + o, "text", { y: Y + H / 2, class: "mid sm b" }), { x: x + CW / 2, text: exists ? label : "", style: `fill:${tc}` });
        A(ui.get("s" + o, "line", { class: "sr", "stroke-width": 1.5 }), { x1: x + 6, y1: Y + H - 8, x2: x + CW - 6, y2: Y + 8, opacity: strike && exists ? .8 : 0 });
        A(ui.get("o" + o, "text", { y: Y - 6, class: "mid mono xs mut" }), { x: x + CW / 2, text: exists ? o : "" });
      }
      if (S.logStart) A(ui.get("del", "text"), { y: Y + H + 18, class: "mid xs", style: "fill:var(--muted)", x: (sx(0) + sx(S.logStart)) / 2, text: `← retention đã xoá offset 0–${S.logStart - 1} →` });
      if (S.committed != null) {
        const bx = sx(S.committed) + CW / 2;
        A(ui.get("bm", "text"), { y: Y + H + 38, class: "mid sm b", x: bx, text: `🔖 committed = ${S.committed}${S.valid ? "" : " (không còn)"}`, style: S.valid ? "fill:var(--c4)" : "fill:var(--red)" });
        A(ui.get("bml", "line"), { y1: Y + H + 2, y2: Y + H + 24, class: "dash", x1: bx, x2: bx, style: `stroke:${S.valid ? "var(--c4)" : "var(--red)"}` });
      }
      A(ui.get("cp", "path", {}), { d: `M${S.px.toFixed(1)},${Y - 18} l-8,-12 h16z`, class: S.err ? "fr" : "f3" });
      A(ui.get("ct", "text", { y: Y - 36, class: "mid sm b" }), { x: Math.max(60, Math.min(700, S.px)), text: S.err ? "✕ consumer báo lỗi" : moving ? "consumer: đọc từ đâu?" : `consumer · vị trí ${S.pos}`, style: S.err ? "fill:var(--red)" : "fill:var(--c3)" });
      A(ui.get("leo", "text", { y: Y + H + 58, class: "xs mut" }), { x: X0, text: `LEO = ${S.leo} · bản ghi mới tiếp tục đến từ producer` });
      ui.sweep();
      const parts = [];
      if (!S.err && !moving) parts.push(`<span>Đã xử lý trong lần chạy này <b class="c3">${done}</b></span>`);
      if (skipped) parts.push(`<span>Bỏ qua dù còn lưu <b class="r">${skipped}</b></span>`);
      if (lost) parts.push(`<span>Mất vì retention <b class="r">${lost}</b></span>`);
      out.innerHTML = `<div class="small">${S.why}</div>${parts.length ? `<div class="stats">${parts.join("")}</div>` : ""}`;
    });
  }

  /* ======================================================
     listeners và advertised.listeners
     ====================================================== */
  function listeners() {
    const root = document.getElementById("w-listeners"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const frameG = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    const CL = [125, 120], BR = [628, 120], GH = [150, 200];
    let adv, where, step = -1, t = 0;
    function build() {
      frameG.innerHTML = "";
      if (where === "same") {
        E("rect", { x: 10, y: 40, width: 740, height: 190, rx: 14, class: "box2", style: "stroke-dasharray:6 4" }, frameG);
        E("text", { x: 22, y: 58, class: "mut sm", text: "máy chủ kafka-1 (client chạy cùng máy)" }, frameG);
      } else {
        E("rect", { x: 10, y: 40, width: 320, height: 190, rx: 14, class: "box2", style: "stroke-dasharray:6 4" }, frameG);
        E("text", { x: 22, y: 58, class: "mut sm", text: "máy / container của client" }, frameG);
        E("rect", { x: 420, y: 40, width: 330, height: 190, rx: 14, class: "box2", style: "stroke-dasharray:6 4" }, frameG);
        E("text", { x: 432, y: 58, class: "mut sm", text: "máy chủ kafka-1" }, frameG);
        E("rect", { x: GH[0] - 110, y: GH[1] - 16, width: 220, height: 32, rx: 8, class: "box", style: "stroke-dasharray:3 3" }, frameG);
        E("text", { x: GH[0], y: GH[1], class: "mid xs mut", text: "localhost:9092 · không có gì lắng nghe" }, frameG);
      }
      E("rect", { x: CL[0] - 100, y: CL[1] - 30, width: 200, height: 60, rx: 10, class: "box" }, frameG);
      E("rect", { x: CL[0] - 100, y: CL[1] - 30, width: 6, height: 60, rx: 3, class: "f1" }, frameG);
      E("text", { x: CL[0], y: CL[1] - 8, class: "mid b sm", text: "Client (producer)" }, frameG);
      E("text", { x: CL[0], y: CL[1] + 12, class: "mid mono xs", text: "bootstrap=kafka-1.internal" }, frameG);
      E("rect", { x: BR[0] - 110, y: BR[1] - 44, width: 220, height: 88, rx: 10, class: "f4" }, frameG);
      E("text", { x: BR[0], y: BR[1] - 24, class: "mid b inv", text: "Broker kafka-1" }, frameG);
      E("text", { x: BR[0], y: BR[1] - 2, class: "mid mono xs inv", text: "listeners=0.0.0.0:9092" }, frameG);
      E("text", { x: BR[0], y: BR[1] + 18, class: "mid mono xs inv", text: "advertised=" + (adv === "local" ? "localhost:9092" : "kafka-1.internal:9092") }, frameG);
      step = -1; t = 0; fly.clear();
    }
    const ok = () => adv === "dns" || where === "same";
    function run(k) {
      step = k;
      const advS = adv === "local" ? "localhost:9092" : "kafka-1.internal:9092";
      if (k === 0) fly.add([CL[0] + 100, CL[1] - 14, BR[0] - 110, BR[1] - 14], 1.0, "var(--c1)", () => run(1), 6);
      else if (k === 1) fly.add([BR[0] - 110, BR[1] + 4, CL[0] + 100, CL[1] + 4], 1.0, "var(--c4)", () => run(2), 6);
      else if (k === 2) {
        if (ok()) fly.add([CL[0] + 100, CL[1] + 20, BR[0] - 110, BR[1] + 26], 1.0, "var(--c2)", () => run(3), 6);
        else fly.add([CL[0], CL[1] + 30, GH[0] + 40, GH[1] - 16], 0.8, "var(--red)", () => run(3), 6);
      }
      const lines = [
        `① Gửi Metadata request tới <code>kafka-1.internal:9092</code> (bootstrap) ✓`,
        `② Broker trả lời: leader của <code>orders-0</code> ở <code>${advS}</code>`,
        ok() ? `③ Kết nối tới <code>${advS}</code> → <b class="c3">thành công, gửi dữ liệu</b>` : `③ Kết nối tới <code>localhost:9092</code> → chính máy client, không có broker → <b class="r">Connection refused</b>`,
      ];
      const expl = ok() ? (adv === "local" ? "Chạy được, nhưng chỉ vì client nằm cùng máy với broker. Chuyển client sang máy khác hoặc container khác là hỏng ngay." : "Broker quảng cáo một tên mà client resolve được, nên client kết nối đúng broker dù ở đâu.")
        : "Bước ① thành công nên dễ tưởng mạng không có vấn đề. Lỗi nằm ở bước ③: client làm đúng theo địa chỉ broker quảng cáo, nhưng địa chỉ đó sai đối với nó.";
      out.innerHTML = lines.map((l, i) => `<div class="small" style="opacity:${i <= Math.min(k, 2) ? 1 : .35}">${l}</div>`).join("") + `<div class="small muted" style="margin-top:6px">${expl}</div>`;
    }
    adv = c.seg("adv", v => { adv = v; build(); })();
    where = c.seg("where", v => { where = v; build(); })();
    build();
    loop(svg, dt => {
      if (step === -1 || step === 3) { t += dt; if (t > (step === 3 ? 1.8 : 0.3)) { t = 0; run(0); } }
      const res = step === 3;
      const fail = res && !ok();
      A(ui.get("res", "text", { class: "mid b" }), { x: fail ? GH[0] + 140 : BR[0], y: fail ? GH[1] + 4 : BR[1] + 66, text: res ? (fail ? "✕ refused" : "✓ đã kết nối") : "", style: fail ? "fill:var(--red)" : "fill:var(--c3)" });
      const lbl = ["① metadata?", "② leader ở " + (adv === "local" ? "localhost:9092" : "kafka-1.internal:9092"), "③ kết nối…", ""][Math.max(0, step)] || "";
      A(ui.get("lbl", "text", { x: 380, y: 26, class: "mid sm b" }), { text: step >= 0 ? lbl : "" });
      ui.sweep(); fly.step(dt);
    });
  }

  function init() {
    if (typeof MML !== "undefined") MML.init();
    [offsetReset, listeners, history, incident, cover, spaghetti, logWidget, partitioner, clusterFig, replication, batching, group, semantics, zeroCopy, compaction, lagChart, kraftFig]
      .forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
