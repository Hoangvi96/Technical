/* ==========================================================
   MongoDB — các mô phỏng của bài
   Mọi hình là SVG vẽ bằng biến màu CSS của theme, nên tự đổi màu theo
   giao diện Sáng / Tối. Hoạt hình chỉ chạy khi khung đang hiện
   trên màn hình (IntersectionObserver).
   ========================================================== */
(() => {
  "use strict";
  const { NS, REDUCE, E, A, Pool, loop, approach, ease, cubD, cubP, fmt, rnd, pick, PAL, Flyers, ctl, evlog } = Kit;
  /* ======================================================
     Thuật toán thuần (không đụng DOM), dùng chung và để kiểm thử
     ====================================================== */
  function seeded(seed) {               // mulberry32
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const hex2 = n => n.toString(16).padStart(2, "0");
  const ALG = {
    // ObjectId: 4 byte thời gian (big-endian) + 5 byte ngẫu nhiên + 3 byte bộ đếm (big-endian)
    parseOid(s) {
      const h = String(s).trim().replace(/^ObjectId\(\s*["']?|["']?\s*\)$/g, "").toLowerCase();
      if (!/^[0-9a-f]{24}$/.test(h)) return null;
      const bytes = []; for (let i = 0; i < 24; i += 2) bytes.push(parseInt(h.slice(i, i + 2), 16));
      const ts = parseInt(h.slice(0, 8), 16);
      return { hex: h, bytes, ts, rand: h.slice(8, 18), counter: parseInt(h.slice(18, 24), 16), date: new Date(ts * 1000) };
    },
    makeOid(ts, rand5, counter) {
      const b = [(ts >>> 24) & 255, (ts >>> 16) & 255, (ts >>> 8) & 255, ts & 255, ...rand5, (counter >>> 16) & 255, (counter >>> 8) & 255, counter & 255];
      return b.map(hex2).join("");
    },
    // chi phí của trang bài viết: hiển thị bài + 10 bình luận mới nhất
    POST: 3000, COMMENT: 400, COMMENT_REF: 450, PAGE: 10, MAXDOC: 16 * 1024 * 1024,
    embedCost(mode, n) {
      const k = Math.min(ALG.PAGE, n);
      if (mode === "embed") {
        const size = ALG.POST + n * ALG.COMMENT;
        return { queries: 1, docs: 1, bytes: size, writes: 1, docSize: size, tooBig: size > ALG.MAXDOC };
      }
      if (mode === "ref") return { queries: 2, docs: 1 + k, bytes: ALG.POST + k * ALG.COMMENT_REF, writes: 1, docSize: ALG.POST, tooBig: false };
      const size = ALG.POST + k * ALG.COMMENT;
      return { queries: 1, docs: 1, bytes: size, writes: 2, docSize: size, tooBig: false };
    },
    // quét collection hoặc index cho find({age: {$gte: a, $lte: b}})
    scan(ages, a, b, useIdx) {
      const steps = [];
      let keys = 0, docs = 0, ret = 0;
      if (!useIdx) {
        ages.forEach((age, i) => { docs++; const hit = age >= a && age <= b; if (hit) ret++; steps.push({ kind: "doc", i, hit }); });
        return { steps, keys, docs, ret, plan: "COLLSCAN" };
      }
      const idx = ages.map((age, i) => ({ age, i })).sort((x, y) => x.age - y.age || x.i - y.i);
      let p = idx.findIndex(e => e.age >= a); if (p < 0) p = idx.length;
      steps.push({ kind: "seek", pos: p });
      for (; p < idx.length && idx[p].age <= b; p++) { keys++; docs++; ret++; steps.push({ kind: "key", pos: p, i: idx[p].i, hit: true }); }
      return { steps, keys, docs, ret, plan: "IXSCAN → FETCH", idx };
    },
    // index ghép: query {status: "A", qty: {$gt: 10}} sort {date: 1}, có thể limit
    esr(docs, fields, limit) {
      const cmp = (x, y) => { for (const f of fields) { if (x[f] < y[f]) return -1; if (x[f] > y[f]) return 1; } return x.id - y.id; };
      const idx = docs.slice().sort(cmp);
      const isEq = f => f === "status";
      const okField = (d, f) => f === "status" ? d.status === "A" : f === "qty" ? d.qty > 10 : true;
      // vùng quét liền mạch: khớp mọi trường bằng ở tiền tố, cộng trường đầu tiên không phải bằng (nếu có cận)
      let lead = []; for (const f of fields) { lead.push(f); if (!isEq(f)) break; }
      const inRegion = d => lead.every(f => okField(d, f));
      const sortByIndex = fields.slice(0, fields.indexOf("date")).every(isEq);
      const match = d => d.status === "A" && d.qty > 10;
      const steps = []; let keys = 0, fetched = 0; const out = [];
      for (let p = 0; p < idx.length; p++) {
        const d = idx[p];
        if (!inRegion(d)) continue;
        keys++; const hit = match(d);
        steps.push({ pos: p, hit });
        if (hit) { fetched++; out.push(d); if (sortByIndex && limit && out.length >= limit) break; }
      }
      let res = out;
      if (!sortByIndex) res = out.slice().sort((x, y) => x.date - y.date || x.id - y.id);
      if (limit) res = res.slice(0, limit);
      const region = idx.map(inRegion);
      return { idx, steps, keys, docs: fetched, ret: res.length, res, sortByIndex, sorted: sortByIndex ? 0 : out.length, region };
    },
    // aggregation: các stage cài bằng JS thường
    agg: {
      match: (ds, q) => ds.filter(d => Object.entries(q).every(([k, v]) => k.split(".").reduce((o, p) => o && o[p], d) === v)),
      unwind: (ds, f) => ds.flatMap(d => (d[f] || []).map(x => ({ ...d, [f]: x }))),
      group: ds => { const m = new Map(); ds.forEach(d => m.set(d.items.sku, (m.get(d.items.sku) || 0) + d.items.qty)); return [...m].map(([k, v]) => ({ _id: k, sold: v })); },
      sort: ds => ds.slice().sort((a, b) => b.sold - a.sold || (a._id < b._id ? -1 : 1)),
      limit: (ds, n) => ds.slice(0, n),
    },
    pipeline(order) {
      const A_ = ALG.agg;
      const M = { name: "$match", arg: '{ status: "paid" }', f: ds => A_.match(ds, { status: "paid" }) };
      const U = { name: "$unwind", arg: '"$items"', f: ds => A_.unwind(ds, "items") };
      const G = { name: "$group", arg: '{ _id: "$items.sku", sold: { $sum: "$items.qty" } }', f: A_.group };
      const S = { name: "$sort", arg: "{ sold: -1 }", f: A_.sort };
      const L = { name: "$limit", arg: "3", f: ds => A_.limit(ds, 3) };
      return order === "late" ? [U, M, G, S, L] : [M, U, G, S, L];
    },
    runPipeline(input, stages) {
      const outs = [input]; let processed = 0;
      stages.forEach(s => { processed += outs[outs.length - 1].length; outs.push(s.f(outs[outs.length - 1])); });
      return { outs, processed };
    },
    // oplog: áp dụng một dòng lên document
    applyEntry(doc, e) {
      const d = { ...doc, tags: doc.tags.slice() };
      if (e.set) for (const [k, v] of Object.entries(e.set)) {
        const m = k.match(/^tags\.(\d+)$/);
        if (m) d.tags[+m[1]] = v; else d[k] = v;
      }
      if (e.inc) for (const [k, v] of Object.entries(e.inc)) d[k] = (d[k] || 0) + v;
      if (e.push) for (const [k, v] of Object.entries(e.push)) d[k] = d[k].concat([v]);
      return d;
    },
    majority: n => Math.floor(n / 2) + 1,
    // chia chunk tại trung vị; trả null nếu không tách được (mọi khoá bằng nhau → jumbo)
    splitPoint(keys, cmp) {
      const s = keys.slice().sort(cmp);
      const m = s[Math.floor(s.length / 2)];
      if (s.some(k => cmp(k, m) < 0)) return m;
      const hi = s.find(k => cmp(k, m) > 0);
      return hi === undefined ? null : hi;
    },
  };
  if (typeof window !== "undefined") window.MongoAlg = ALG;

  /* ======================================================
     COVER: ứng dụng → primary → oplog → 2 secondary
     ====================================================== */
  function cover() {
    const svg = document.getElementById("cover"); if (!svg) return;
    const APP = [56, 115], PR = { x: 190, y: 26, w: 270, h: 178 };
    const SEC = [{ x: 570, y: 18, w: 180, h: 88 }, { x: 570, y: 124, w: 180, h: 88 }];
    const bg = E("g", {}, svg);
    E("path", { d: cubD([APP[0] + 22, APP[1], PR.x, PR.y + 70]), class: "wire" }, bg);
    SEC.forEach(s => E("path", { d: cubD([PR.x + PR.w, PR.y + 150, s.x, s.y + 62]), class: "wire dim", style: "stroke:var(--gold)" }, bg));
    E("circle", { cx: APP[0], cy: APP[1], r: 24, class: "f1" }, bg);
    E("text", { x: APP[0], y: APP[1], class: "inv mid b sm", text: "App" }, bg);
    E("text", { x: APP[0], y: APP[1] + 40, class: "mut mid", text: "ứng dụng" }, bg);
    E("rect", { x: PR.x, y: PR.y, width: PR.w, height: PR.h, rx: 12, class: "box" }, bg);
    E("rect", { x: PR.x, y: PR.y, width: PR.w, height: 28, rx: 12, class: "f3" }, bg);
    E("rect", { x: PR.x, y: PR.y + 16, width: PR.w, height: 12, class: "f3" }, bg);
    E("text", { x: PR.x + PR.w / 2, y: PR.y + 15, class: "inv mid b sm", text: "PRIMARY" }, bg);
    E("text", { x: PR.x + 12, y: PR.y + 44, class: "mut sm", text: "collection orders" }, bg);
    E("text", { x: PR.x + 12, y: PR.y + 134, class: "mut sm", text: "oplog →" }, bg);
    SEC.forEach((s, i) => {
      E("rect", { x: s.x, y: s.y, width: s.w, height: s.h, rx: 12, class: "box" }, bg);
      E("rect", { x: s.x, y: s.y, width: s.w, height: 24, rx: 12, class: "f4" }, bg);
      E("rect", { x: s.x, y: s.y + 12, width: s.w, height: 12, class: "f4" }, bg);
      E("text", { x: s.x + s.w / 2, y: s.y + 13, class: "inv mid b sm", text: "SECONDARY " + (i + 1) }, bg);
    });
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    const ops = [];                 // các dòng oplog trên primary
    const applied = [0, 0];
    const KINDS = ["i", "u", "i", "u", "d", "i"];
    for (let k = 0; k < 9; k++) ops.push({ n: k, op: KINDS[k % 6], x: null, a: 1 });
    applied[0] = 8; applied[1] = 6;
    let tw = 0, tr = [0.2, 0.5];
    const OPCOL = { i: "var(--c2)", u: "var(--gold)", d: "var(--red)" };
    const CW = 20, OX1 = PR.x + PR.w - 14;      // ô oplog mới nhất nằm sát mép phải
    const ox = n => OX1 - (ops.length - 1 - n) * CW - CW;
    loop(svg, dt => {
      tw -= dt;
      if (tw <= 0) {
        tw = rnd(0.55, 1.0);
        const op = pick(KINDS);
        fly.add([APP[0] + 22, APP[1], PR.x + 30, PR.y + 70], 0.7, "var(--c2)", () => { ops.push({ n: ops.length, op, x: null, a: 0 }); });
      }
      for (let s = 0; s < 2; s++) {
        tr[s] -= dt;
        if (tr[s] <= 0) {
          tr[s] = s ? 0.75 : 0.5;
          if (applied[s] < ops.length) {
            const n = applied[s]++, sx = SEC[s];
            fly.add([ox(n) + CW / 2, PR.y + 150, sx.x + 10, sx.y + 62], 0.6, "var(--gold)", null, 3.5);
          }
        }
      }
      // document trong collection: 18 ô gần nhất
      const nDocs = ops.filter(o => o.op !== "d").length;
      for (let k = 0; k < 18; k++) {
        const r = Math.floor(k / 9), c = k % 9;
        A(ui.get("d" + k, "rect", { width: 24, height: 26, rx: 4 }), { x: PR.x + 12 + c * 28, y: PR.y + 54 + r * 32, class: k < Math.min(18, nDocs) ? "f2 cell" : "box2", opacity: k < nDocs ? 1 : .4 });
        A(ui.get("dt" + k, "text", { class: "mid xs b mono" }), { x: PR.x + 24 + c * 28, y: PR.y + 67 + r * 32, text: k < nDocs ? "{ }" : "", style: "fill:var(--on-fill)" });
      }
      // oplog trên primary
      const vis = ops.slice(-11);
      for (const o of vis) {
        const tx = ox(o.n); o.x = o.x == null ? tx : approach(o.x, tx, dt, 8); o.a = Math.min(1, o.a + dt * 3);
        const g = ui.get("o" + o.n, "g");
        if (!g.firstChild) { E("rect", { width: CW - 3, height: 24, rx: 3, class: "cell" }, g); E("text", { x: (CW - 3) / 2, y: 12, class: "mid xs b mono inv" }, g); }
        A(g, { transform: `translate(${o.x.toFixed(1)},${PR.y + 140})`, opacity: Math.min(o.a, Math.max(0, (o.x - PR.x - 60) / 30)).toFixed(2) });
        A(g.firstChild, { style: `fill:${OPCOL[o.op]}` }); A(g.lastChild, { text: o.op });
      }
      // secondary: số dòng đã áp dụng và độ trễ
      SEC.forEach((s, i) => {
        A(ui.get("sa" + i, "text", { x: s.x + 12, y: s.y + 44, class: "sm" }), { text: `đã áp dụng ${applied[i]} / ${ops.length} dòng` });
        const lag = ops.length - applied[i];
        A(ui.get("sl" + i, "text", { x: s.x + 12, y: s.y + 66, class: "mut sm" }), { text: lag ? `trễ ${lag} dòng` : "đã bắt kịp ✓" });
        for (let k = 0; k < 7; k++) {
          const n = applied[i] - 7 + k;
          A(ui.get(`sc${i}-${k}`, "rect", { width: 14, height: 14, rx: 3 }), { x: s.x + 12 + k * 17, y: s.y + 72 - 2, style: n >= 0 ? `fill:${OPCOL[ops[n].op]}` : "fill:var(--faint)", opacity: n >= 0 ? .9 : .4 });
        }
      });
      ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     W1: dòng thời gian
     ====================================================== */
  function history() {
    const root = document.getElementById("w-history"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CAT = { co: ["var(--c4)", 50, "công ty, giấy phép"], st: ["var(--c1)", 76, "lưu trữ, độ bền"], q: ["var(--c2)", 102, "truy vấn"], d: ["var(--c5)", 128, "phân tán, vận hành"] };
    const IT = [
      ["2007", "co", "Thành lập 10gen", "Dwight Merriman, Kevin Ryan (hai người đứng đầu DoubleClick) và Eliot Horowitz lập 10gen ở New York. Mục tiêu ban đầu là một nền tảng đám mây, cơ sở dữ liệu chỉ là một bộ phận."],
      ["2009", "co", "MongoDB mở mã nguồn", "Cơ sở dữ liệu được tách ra thành sản phẩm riêng, mở mã nguồn với tên MongoDB (từ humongous). Bản 1.0 ra trong năm 2009."],
      ["2010", "d", "1.6: sharding và replica set", "Sharding sẵn sàng cho production, replica set thay cho kiểu master–slave cũ: có bầu primary tự động khi máy chết."],
      ["2012", "q", "2.2: aggregation framework", "Pipeline $match, $group, $sort… ra đời, thay dần cho map-reduce viết bằng JavaScript. Khoá toàn cục được thu lại thành khoá theo database."],
      ["2012", "st", "Mặc định chờ xác nhận khi ghi", "Các driver chuyển sang MongoClient, mặc định chờ server xác nhận lượt ghi thay vì bắn rồi quên."],
      ["2013", "co", "Đổi tên thành MongoDB Inc.", "10gen đổi tên theo sản phẩm. MongoDB lúc này đã là cơ sở dữ liệu NoSQL phổ biến nhất."],
      ["2013", "d", "2.4: hashed shard key", "Hashed sharding giúp rải đều insert ngay cả khi khoá tăng dần. Bản này cũng có text search ở dạng thử nghiệm."],
      ["2014", "st", "Mua lại WiredTiger", "Công ty của Keith Bostic và Michael Cahill (những người làm Berkeley DB) về với MongoDB, mang theo một storage engine hiện đại: MVCC, nén, khoá theo document."],
      ["2015", "st", "3.0 → 3.2: WiredTiger mặc định", "3.0 cho chọn WiredTiger, 3.2 đặt nó làm mặc định. 3.2 cũng thêm $lookup, schema validation và giao thức bầu cử dựa trên Raft (pv1)."],
      ["2016", "d", "MongoDB Atlas", "Dịch vụ MongoDB được quản lý trên AWS, sau đó cả Azure và Google Cloud. Atlas dần trở thành nguồn thu chính của công ty."],
      ["2017", "d", "3.6: change streams", "Change streams, retryable writes và causal consistency. Cùng năm, MongoDB Inc. lên sàn chứng khoán Nasdaq."],
      ["2018", "co", "Chuyển sang SSPL", "Giấy phép đổi từ AGPL sang SSPL để chặn các nhà cung cấp đám mây bán lại MongoDB. OSI không công nhận SSPL là nguồn mở."],
      ["2018", "st", "4.0: transaction nhiều document", "Transaction ACID với snapshot isolation trên replica set, xây trên MVCC của WiredTiger."],
      ["2019", "d", "4.2: transaction phân tán", "Transaction chạy qua nhiều shard bằng two-phase commit. Engine cũ MMAPv1 bị bỏ hẳn."],
      ["2021", "d", "5.0: resharding, time series", "Đổi shard key trực tuyến, time series collection, versioned API. Write concern mặc định thành majority."],
      ["2022", "d", "6.0: cân bằng theo dung lượng", "Balancer cân theo dung lượng dữ liệu thay vì số chunk, kích thước range mặc định 128 MB. Queryable Encryption ở dạng xem trước."],
      ["2023", "q", "7.0 và Atlas Vector Search", "Queryable Encryption chính thức. Atlas Vector Search cho tìm kiếm theo embedding, phục vụ các ứng dụng AI."],
      ["2024", "st", "8.0: tập trung vào hiệu năng", "Bản lớn tập trung tối ưu đọc ghi và sao chép, có config shard (config server kiêm shard dữ liệu)."],
      ["2025", "q", "Search cho bản tự cài", "Mua Voyage AI (mô hình embedding). Search và Vector Search bắt đầu có bản xem trước cho Community và Enterprise tự cài."],
    ];
    const X0 = 36, X1 = 724, AX = 160, xs = IT.map((_, i) => X0 + (X1 - X0) * i / (IT.length - 1));
    Object.entries(CAT).forEach(([k, [col, y, name]], i) => {
      E("circle", { cx: 40 + i * 175, cy: 14, r: 5, style: `fill:${col}` }, svg);
      E("text", { x: 50 + i * 175, y: 14, class: "sm", "dominant-baseline": "central", text: name }, svg);
    });
    E("line", { x1: X0 - 10, y1: AX, x2: X1 + 10, y2: AX, class: "wire" }, svg);
    const prog = E("line", { x1: X0 - 10, y1: AX, x2: X0, y2: AX, style: "stroke:var(--c3);stroke-width:3" }, svg);
    const ui = new Pool(E("g", {}, svg));
    IT.forEach(([yr, cat], i) => {
      const [col, y] = CAT[cat], x = xs[i];
      E("line", { x1: x, y1: y, x2: x, y2: AX, class: "wire dim" }, svg);
      E("text", { x, y: AX + 18, class: "mid xs mut", text: yr, transform: `rotate(-30 ${x} ${AX + 18})` }, svg);
      const dot = E("circle", { cx: x, cy: y, r: 7, style: `fill:${col};cursor:pointer` }, svg);
      dot.addEventListener("click", () => { stop(); sel(i); });
    });
    let cur = 1, px = xs[1], playing = false, t = 0, pulse = 0;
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
      const tx = Math.min(X1 - 90, Math.max(X0 + 90, xs[cur]));
      A(ui.get("lbl", "text", { class: "mid b sm" }), { x: tx, y: 196, text: IT[cur][2] });
      ui.sweep();
    });
  }

  /* ======================================================
     Hình: một đơn hàng trong 4 bảng và trong 1 document
     ====================================================== */
  function figMismatch() {
    const svg = document.getElementById("fig-mismatch"); if (!svg) return;
    const bg = E("g", {}, svg), fly = new Flyers(E("g", {}, svg)), ui = new Pool(E("g", {}, svg));
    const T = [
      { name: "orders", x: 10, y: 22, rows: ["id  cust  status", "1001  42  paid"] },
      { name: "customers", x: 170, y: 22, rows: ["id  name  tier", "42  Lan   gold"] },
      { name: "order_items", x: 10, y: 142, rows: ["order  sku     qty", "1001  BOOK-17  2", "1001  PEN-03   5"] },
      { name: "addresses", x: 170, y: 142, rows: ["id  cust  city", "7   42    Đà Nẵng"] },
    ];
    const TW = 150, TH = 96;
    E("text", { x: 160, y: 12, class: "mut mid", text: "quan hệ: 4 bảng, nối bằng khoá ngoại" }, bg);
    E("text", { x: 598, y: 12, class: "mut mid", text: "document: một khối" }, bg);
    // khoá ngoại
    [[0, 1], [0, 2], [1, 3]].forEach(([a, b]) => {
      const A_ = T[a], B = T[b];
      E("path", { d: `M${A_.x + TW / 2},${A_.y + TH / 2} L${B.x + TW / 2},${B.y + TH / 2}`, class: "wire dim" }, bg);
    });
    T.forEach(t => {
      E("rect", { x: t.x, y: t.y, width: TW, height: TH, rx: 8, class: "box" }, bg);
      E("rect", { x: t.x, y: t.y, width: TW, height: 22, rx: 8, class: "f1" }, bg);
      E("rect", { x: t.x, y: t.y + 12, width: TW, height: 10, class: "f1" }, bg);
      E("text", { x: t.x + 10, y: t.y + 11, class: "inv b sm", "dominant-baseline": "central", text: t.name }, bg);
      t.rows.forEach((r, i) => E("text", { x: t.x + 8, y: t.y + 38 + i * 18, class: "mono xs" + (i ? "" : " mut"), text: r }, bg));
    });
    // đối tượng trong code ở giữa
    const OB = { x: 336, y: 100, w: 92, h: 70 };
    E("rect", { x: OB.x, y: OB.y, width: OB.w, height: OB.h, rx: 10, class: "box2" }, bg);
    E("text", { x: OB.x + OB.w / 2, y: OB.y + 22, class: "mid b sm", text: "Order" }, bg);
    E("text", { x: OB.x + OB.w / 2, y: OB.y + 42, class: "mid xs mut", text: "đối tượng" }, bg);
    E("text", { x: OB.x + OB.w / 2, y: OB.y + 56, class: "mid xs mut", text: "trong code" }, bg);
    const DOC = { x: 446, y: 22, w: 304, h: 236 };
    E("rect", { x: DOC.x, y: DOC.y, width: DOC.w, height: DOC.h, rx: 10, class: "box" }, bg);
    E("rect", { x: DOC.x, y: DOC.y, width: 6, height: DOC.h, rx: 3, class: "f2" }, bg);
    const LINES = ["{ _id: 1001,", "  customer: { _id: 42, name: \"Lan\",", "              tier: \"gold\" },", "  ship_to: { city: \"Đà Nẵng\" },", "  items: [", "    { sku: \"BOOK-17\", qty: 2 },", "    { sku: \"PEN-03\",  qty: 5 }", "  ],", "  status: \"paid\" }"];
    LINES.forEach((l, i) => E("text", { x: DOC.x + 18, y: DOC.y + 26 + i * 19, class: "mono xs", text: l }, bg));
    let t = 0, phase = 0;
    loop(svg, dt => {
      t -= dt;
      if (t <= 0) {
        t = 3.2; phase = 1 - phase;
        const ox = OB.x, oy = OB.y + OB.h / 2, rx = OB.x + OB.w;
        if (phase) {      // tạo đơn: 1 insert orders + 2 insert order_items; 1 insert document
          fly.add([ox, oy, T[0].x + TW, T[0].y + 48], 0.9, "var(--c2)");
          fly.add([ox, oy + 6, T[2].x + TW, T[2].y + 48], 0.9, "var(--c2)");
          fly.add([ox, oy + 12, T[2].x + TW, T[2].y + 66], 1.1, "var(--c2)");
          fly.add([rx, oy, DOC.x, DOC.y + 110], 0.9, "var(--c2)", null, 6);
        } else {          // đọc lại: join 4 bảng; 1 lần đọc document
          T.forEach((tb, i) => fly.add([tb.x + TW, tb.y + 40, ox, oy - 10 + i * 6], 0.8 + i * 0.15, "var(--c1)", null, 4));
          fly.add([DOC.x, DOC.y + 110, rx, oy], 0.8, "var(--c1)", null, 6);
        }
      }
      A(ui.get("l1", "text", { x: 160, y: 258, class: "mid sm b" }), { text: phase ? "tạo đơn: 3 INSERT vào 2 bảng (cần transaction)" : "đọc đơn: JOIN 4 bảng", style: phase ? "fill:var(--c2)" : "fill:var(--c1)" });
      A(ui.get("l2", "text", { x: 598, y: 250, class: "mid sm b" }), { text: phase ? "tạo đơn: 1 insert" : "đọc đơn: 1 lần đọc theo _id", style: phase ? "fill:var(--c2)" : "fill:var(--c1)" });
      ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     W2: giải mã và sinh ObjectId
     ====================================================== */
  function objectId() {
    const root = document.getElementById("w-oid"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const inp = c.q('input[data-k="hex"]');
    const X0 = 20, CW = 60, Y = 34, H = 46;
    const SEC = [[0, 4, "var(--c1)", "thời điểm"], [4, 9, "var(--c4)", "ngẫu nhiên"], [9, 12, "var(--c2)", "bộ đếm"]];
    const colOf = i => SEC.find(s => i >= s[0] && i < s[1])[2];
    const ui = new Pool(E("g", {}, svg));
    E("text", { x: X0, y: 18, class: "mut sm", text: "12 byte = 24 ký tự hex" }, svg);
    SEC.forEach(([a, b, col, name]) => {
      const x1 = X0 + a * CW, x2 = X0 + b * CW - 4;
      E("path", { d: `M${x1},${Y + H + 8} v6 H${x2} v-6`, class: "wire", style: `stroke:${col}` }, svg);
      E("text", { x: (x1 + x2) / 2, y: Y + H + 28, class: "mid b sm", text: `${b - a} byte · ${name}`, style: `fill:${col}` }, svg);
    });
    const crypto_ = window.crypto;
    const rb = n => { const a = new Uint8Array(n); if (crypto_ && crypto_.getRandomValues) crypto_.getRandomValues(a); else for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256); return [...a]; };
    let rand5 = rb(5), counter = (rb(3).reduce((s, b) => s * 256 + b, 0));
    let cur = null, flash = new Array(12).fill(0), gens = [];
    const pad = n => String(n).padStart(2, "0");
    const local = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    function ago(sec) {
      const s = Math.round(Date.now() / 1000 - sec), a = Math.abs(s), suf = s >= 0 ? "trước" : "nữa (thời điểm trong tương lai)";
      if (a < 60) return `${a} giây ${suf}`; if (a < 3600) return `${Math.round(a / 60)} phút ${suf}`;
      if (a < 86400) return `${Math.round(a / 3600)} giờ ${suf}`; if (a < 86400 * 400) return `${Math.round(a / 86400)} ngày ${suf}`;
      return `${(a / 86400 / 365.25).toFixed(1)} năm ${suf}`;
    }
    function show(hex, fromGen) {
      const p = ALG.parseOid(hex);
      if (!p) { cur = null; out.innerHTML = `<span style="color:var(--red)">Không phải ObjectId hợp lệ: cần đúng 24 ký tự hex (0–9, a–f).</span>`; return; }
      if (cur) p.bytes.forEach((b, i) => { if (b !== cur.bytes[i]) flash[i] = 1; });
      cur = p;
      const list = gens.length ? `<div class="small" style="margin-top:6px">Vừa sinh (theo thứ tự): ${gens.slice(-5).map(g => `<span class="mono">${g.slice(0, 8)}<span style="color:var(--c4)">${g.slice(8, 18)}</span><b class="c2">${g.slice(18)}</b></span>`).join(" · ")}</div>` : "";
      out.innerHTML = `<div class="stats"><span>Thời điểm <b class="c1">0x${p.hex.slice(0, 8)} = ${p.ts}</b></span>
        <span>UTC <b>${p.date.toISOString().replace(".000Z", "Z")}</b></span><span>Giờ máy bạn <b>${local(p.date)}</b></span></div>
        <div class="stats"><span>Ngẫu nhiên <b class="c4">${p.rand}</b></span><span>Bộ đếm <b class="c2">0x${p.hex.slice(18)} = ${p.counter}</b></span><span class="muted">tạo ${ago(p.ts)}</span></div>
        <div class="small muted">Trong mongosh: <code>ObjectId("${p.hex}").getTimestamp()</code>${fromGen ? ". Hai lần sinh trong cùng một giây chỉ khác nhau ở bộ đếm." : ""}</div>${list}`;
    }
    function gen() {
      counter = (counter + 1) & 0xffffff;
      const h = ALG.makeOid(Math.floor(Date.now() / 1000), rand5, counter);
      gens.push(h); inp.value = h; show(h, true);
    }
    c.btn("gen", gen);
    c.btn("gen5", () => { for (let i = 0; i < 5; i++) gen(); });
    c.btn("proc", () => { rand5 = rb(5); counter = rb(3).reduce((s, b) => s * 256 + b, 0); gens = []; gen(); });
    inp.addEventListener("input", () => show(inp.value));
    show(inp.value);
    loop(svg, dt => {
      for (let i = 0; i < 12; i++) {
        flash[i] = Math.max(0, flash[i] - dt * 1.5);
        const x = X0 + i * CW, ok = !!cur;
        A(ui.get("c" + i, "rect", { y: Y, width: CW - 4, height: H, rx: 6 }), { x, class: "cell", style: `fill:${ok ? colOf(i) : "var(--faint)"}`, opacity: ok ? 1 : .5 });
        A(ui.get("t" + i, "text", { y: Y + H / 2, class: "mid b mono" }), { x: x + (CW - 4) / 2, text: ok ? hex2(cur.bytes[i]) : "??", style: ok ? "fill:var(--on-fill);font-size:15px" : "fill:var(--muted)" });
        A(ui.get("f" + i, "rect", { y: Y - 3, width: CW + 2, height: H + 6, rx: 8, fill: "none", "stroke-width": 2.5 }), { x: x - 3, style: `stroke:var(--gold);opacity:${flash[i].toFixed(2)}` });
        A(ui.get("i" + i, "text", { y: Y + H + 48, class: "mid xs mut" }), { x: x + (CW - 4) / 2, text: "byte " + i });
      }
      A(ui.get("dt", "text", { x: 740, y: 18, class: "end sm b" }), { text: cur ? "→ " + cur.date.toISOString().slice(0, 19).replace("T", " ") + " UTC" : "", style: "fill:var(--c1)" });
      ui.sweep();
    });
  }

  /* ======================================================
     W3: nhúng, tham chiếu hay subset
     ====================================================== */
  function embedWidget() {
    const root = document.getElementById("w-embed"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), msg = root.querySelector(".msg");
    const MODES = [["embed", "nhúng", "var(--c2)"], ["ref", "tham chiếu", "var(--c4)"], ["subset", "subset", "var(--c5)"]];
    const nOf = v => Math.max(0, Math.round(10 ** (v / 20)) - 1);
    const fb = b => b < 1024 ? `${Math.round(b)} B` : b < 1048576 ? `${(b / 1024).toFixed(b < 10240 ? 1 : 0)} KB` : `${(b / 1048576).toFixed(1)} MB`;
    const METRICS = [
      ["byte đọc / lượt xem", r => r.bytes, true, fb],
      ["lệnh đọc / lượt xem", r => r.queries, false, v => v],
      ["lệnh ghi / bình luận", r => r.writes, false, v => v],
      ["document lớn nhất", r => r.docSize, true, fb],
    ];
    const PW = 178, PY = 36, PH = 146;
    METRICS.forEach(([name], i) => {
      const x = 12 + i * 186;
      E("rect", { x, y: PY - 26, width: PW, height: PH + 62, rx: 10, class: "box2" }, svg);
      E("text", { x: x + PW / 2, y: PY - 10, class: "mid b sm", text: name }, svg);
      E("line", { x1: x + 12, y1: PY + PH, x2: x + PW - 12, y2: PY + PH, class: "wire" }, svg);
    });
    const ui = new Pool(E("g", {}, svg));
    let mode, n, ratio;
    const hs = {};
    function upd() {
      const r = ALG.embedCost(mode, n);
      const cur = MODES.find(m => m[0] === mode);
      const readBytes = r.bytes * ratio;
      stats.innerHTML = `<span>Bình luận mỗi bài <b>${fmt(n)}</b></span><span>Thiết kế <b style="color:${cur[2]}">${cur[1]}</b></span>
        <span>Mỗi lượt xem đọc <b>${r.queries}</b> lệnh, <b>${fb(r.bytes)}</b></span><span>Mỗi bình luận mới: <b>${r.writes}</b> lệnh ghi</span>
        <span>Đọc cho ${ratio} lượt xem / 1 bình luận <b>${fb(readBytes)}</b></span>`;
      let m;
      if (mode === "embed") m = r.tooBig ? `<b style="color:var(--red)">Không ghi được nữa:</b> document vượt 16 MiB (lỗi <code>BSONObjectTooLarge</code>) khi bài có khoảng ${fmt(Math.floor((ALG.MAXDOC - ALG.POST) / ALG.COMMENT))} bình luận. Nhưng rắc rối bắt đầu từ lâu trước đó: mỗi lượt xem kéo cả ${fb(r.bytes)} vào cache dù chỉ hiển thị 10 bình luận.`
        : n <= 50 ? "Ít bình luận: nhúng là lựa chọn tốt nhất, một lần đọc, một lần ghi, document vẫn nhỏ." : `Mỗi lượt xem đọc ${fb(r.bytes)} chỉ để hiện 10 bình luận, và mỗi bình luận mới làm document to thêm. Mảng này đang không có giới hạn.`;
      else if (mode === "ref") m = "Bài viết luôn nhỏ, bình luận tăng bao nhiêu cũng được. Đổi lại mỗi lượt xem cần hai truy vấn, truy vấn thứ hai dùng index <code>{ post_id: 1, created_at: -1 }</code>.";
      else m = "Một lần đọc như nhúng, document vẫn nhỏ như tham chiếu. Giá phải trả: mỗi bình luận mới cần hai lệnh ghi (insert vào <code>comments</code> và <code>$push</code> kèm <code>$slice: -10</code> vào bài viết), và 10 bình luận trong bài là bản chép.";
      msg.innerHTML = m;
      METRICS.forEach(([, f, log], i) => {
        const vals = MODES.map(([k]) => f(ALG.embedCost(k, n)));
        const mx = log ? Math.log10(ALG.MAXDOC * 1.2) : 3;
        vals.forEach((v, j) => { hs[`${i}-${j}`] = log ? Math.max(0.02, Math.log10(Math.max(1, v)) / mx) : v / mx; });
      });
    }
    mode = c.seg("mode", v => { mode = v; upd(); })();
    n = nOf(c.range("n", v => fmt(nOf(v)), v => { n = nOf(v); upd(); })());
    ratio = c.range("ratio", v => v + " : 1", v => { ratio = v; upd(); })();
    upd();
    const cur = {};
    loop(svg, dt => {
      METRICS.forEach(([, f, , fm], i) => {
        const x = 12 + i * 186;
        MODES.forEach(([k, name, col], j) => {
          const key = `${i}-${j}`; cur[key] = approach(cur[key] ?? 0, hs[key], dt, 8);
          const h = cur[key] * PH * 0.86, bx = x + 22 + j * 50, on = k === mode;
          const r = ALG.embedCost(k, n), v = f(r), bad = i === 3 && r.tooBig;
          A(ui.get("b" + key, "rect", { width: 36, rx: 4 }), { x: bx, y: (PY + PH - h).toFixed(1), height: h.toFixed(1), style: `fill:${bad ? "var(--red)" : col};opacity:${on ? 1 : .3}` });
          A(ui.get("v" + key, "text", { class: "mid xs b" }), { x: bx + 18, y: (PY + PH - h - 6).toFixed(1), text: fm(v), opacity: on ? 1 : .6 });
          A(ui.get("n" + key, "text", { class: "mid xs" }), { x: bx + 18, y: PY + PH + 14, text: name, opacity: on ? 1 : .6 });
        });
        if (i === 0 || i === 3) A(ui.get("lg" + i, "text", { class: "mid xs mut" }), { x: x + PW / 2, y: PY + PH + 30, text: "thang log" });
      });
      // thước 16 MiB
      const r = ALG.embedCost(mode, n), frac = Math.min(1, r.docSize / ALG.MAXDOC);
      const GX = 150, GW = 590, GY = 238;
      A(ui.get("gl", "text", { x: 14, y: GY + 7, class: "sm b" }), { text: "so với 16 MiB" });
      A(ui.get("gb", "rect", { y: GY, height: 14, rx: 7, class: "box2" }), { x: GX, width: GW });
      A(ui.get("gf", "rect", { y: GY, height: 14, rx: 7 }), { x: GX, width: Math.max(3, frac * GW).toFixed(1), style: `fill:${r.tooBig ? "var(--red)" : MODES.find(m => m[0] === mode)[2]}` });
      A(ui.get("gt", "text", { y: GY + 28, class: "xs mut" }), { x: GX, text: `${fb(r.docSize)} = ${(frac * 100).toFixed(frac < 0.01 ? 3 : 1)}% giới hạn` });
      ui.sweep();
    });
  }

  /* ======================================================
     W4: WiredTiger — cache, journal, checkpoint, mất điện
     ====================================================== */
  function wiredTiger() {
    const root = document.getElementById("w-wt"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), log = evlog(root.querySelector(".evlog"));
    const FLUSH = 1.0, CKPT = 8.0;
    const CL = { x: 14, y: 52, w: 110, h: 56 }, CA = { x: 168, y: 22, w: 300, h: 112 }, JB = { x: 168, y: 160, w: 300, h: 54 };
    const DF = { x: 520, y: 22, w: 226, h: 112 }, JD = { x: 520, y: 160, w: 226, h: 54 };
    const bg = E("g", {}, svg);
    const box = (b, title, cls) => {
      E("rect", { x: b.x, y: b.y, width: b.w, height: b.h, rx: 10, class: "box" }, bg);
      E("rect", { x: b.x, y: b.y, width: 6, height: b.h, rx: 3, class: cls }, bg);
      E("text", { x: b.x + 14, y: b.y + 15, class: "b sm", text: title }, bg);
    };
    box(CL, "Client", "f1"); box(CA, "Cache WiredTiger (RAM)", "f2"); box(JB, "Bộ đệm journal (RAM)", "fg");
    box(DF, "Tệp dữ liệu (đĩa)", "f3"); box(JD, "Tệp journal (đĩa)", "fg");
    E("line", { x1: 494, y1: 12, x2: 494, y2: 222, class: "wire dim" }, bg);
    E("text", { x: 318, y: 238, class: "mid xs mut", text: "RAM: mất khi mất điện" }, bg);
    E("text", { x: 633, y: 238, class: "mid xs mut", text: "đĩa: còn sau khi mất điện" }, bg);
    E("path", { d: cubD([CL.x + CL.w, CL.y + 20, CA.x, CA.y + 56]), class: "wire" }, bg);
    E("path", { d: cubD([CL.x + CL.w, CL.y + 36, JB.x, JB.y + 30]), class: "wire" }, bg);
    E("path", { d: cubD([CA.x + CA.w, CA.y + 60, DF.x, DF.y + 60]), class: "wire dim", style: "stroke:var(--c3)" }, bg);
    E("path", { d: cubD([JB.x + JB.w, JB.y + 30, JD.x, JD.y + 30]), class: "wire dim", style: "stroke:var(--gold)" }, bg);
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let S, jmode = "0", autoT = 0;
    function reset() {
      S = { seq: 0, writes: [], buf: [], jdisk: [], ckptMax: 0, ckptN: 0, tf: FLUSH, tc: CKPT, acked: 0, lost: 0, pend: [], down: 0, crashes: 0, recovered: 0, soon: -1 };
      root.querySelector(".evlog").innerHTML = "";
      log("Bắt đầu: dữ liệu rỗng, checkpoint #0.", "info");
    }
    function write() {
      if (S.down > 0) { log("Máy đang khởi động lại, lượt ghi bị từ chối.", "bad"); return; }
      const id = ++S.seq;
      S.writes.push({ id, born: 0 });
      S.buf.push(id);
      fly.add([CL.x + CL.w, CL.y + 20, CA.x + 20, CA.y + 56], 0.35, "var(--c2)", null, 4);
      fly.add([CL.x + CL.w, CL.y + 36, JB.x + 20, JB.y + 30], 0.35, "var(--gold)", null, 4);
      if (jmode === "0") { S.acked++; S.writes[S.writes.length - 1].ack = true; }
      else { S.pend.push(id); if (S.soon < 0) S.soon = 0.15; }
    }
    function flush(reason) {
      if (!S.buf.length) return;
      fly.add([JB.x + JB.w, JB.y + 30, JD.x + 10, JD.y + 30], 0.4, "var(--gold)", null, 5);
      S.jdisk.push(...S.buf); const n = S.buf.length; S.buf = [];
      if (S.pend.length) {
        S.pend.forEach(id => { const w = S.writes.find(x => x.id === id); if (w) w.ack = true; });
        S.acked += S.pend.length; log(`Journal sync (${reason}): ${n} thao tác xuống đĩa → ack ${S.pend.length} lượt ghi j: true.`, "good"); S.pend = [];
      }
    }
    function checkpoint() {
      if (S.seq === S.ckptMax) { S.tc = CKPT; return; }
      S.ckptN++; S.ckptMax = S.seq;
      fly.add([CA.x + CA.w, CA.y + 60, DF.x + 10, DF.y + 60], 0.6, "var(--c3)", null, 7);
      // journal trước checkpoint không còn cần cho phục hồi
      S.jdisk = S.jdisk.filter(id => id > S.ckptMax);
      log(`Checkpoint #${S.ckptN}: ghi mọi trang bẩn xuống tệp dữ liệu (tới w${S.ckptMax}). Journal cũ hơn có thể dọn.`, "info");
    }
    function crash() {
      if (S.down > 0) return;
      const durable = new Set(S.jdisk);
      const lostAck = S.writes.filter(w => w.ack && w.id > S.ckptMax && !durable.has(w.id)).map(w => w.id);
      const lostPend = S.pend.length;
      log(`💥 Mất điện. RAM mất sạch: cache, bộ đệm journal (${S.buf.length} thao tác chưa xuống đĩa).`, "bad");
      log(`Khởi động lại: nạp checkpoint #${S.ckptN} (tới w${S.ckptMax}), phát lại ${S.jdisk.length} thao tác từ journal.`, "info");
      if (lostAck.length) log(`Mất ${lostAck.length} lượt ghi ĐÃ được ack: ${lostAck.slice(0, 8).map(i => "w" + i).join(", ")}${lostAck.length > 8 ? "…" : ""}.`, "bad");
      else log("Không mất lượt ghi nào đã được ack.", "good");
      if (lostPend) log(`${lostPend} lượt ghi j: true chưa kịp ack: client nhận lỗi mạng và biết phải thử lại.`, "");
      S.lost += lostAck.length; S.crashes++;
      const keep = S.ckptMax > 0 || S.jdisk.length ? Math.max(S.ckptMax, ...S.jdisk) : 0;
      S.writes = S.writes.filter(w => w.id <= S.ckptMax || durable.has(w.id));
      S.writes.forEach(w => { w.ack = true; });
      S.recovered = S.writes.length; S.buf = []; S.pend = []; S.soon = -1;
      S.down = 1.6; void keep;
    }
    c.btn("write", write); c.btn("crash", crash); c.btn("reset", reset);
    jmode = c.seg("j", v => { jmode = v; log(v === "1" ? "Chuyển sang j: true: chỉ ack khi journal đã xuống đĩa." : "Chuyển sang j: false: ack ngay khi đã vào cache.", "info"); })();
    const auto = c.check("auto");
    reset();
    loop(svg, dt => {
      if (S.down > 0) { S.down -= dt; if (S.down <= 0) log("Máy chạy lại bình thường.", "good"); }
      else {
        S.tf -= dt; S.tc -= dt;
        if (S.soon >= 0) { S.soon -= dt; if (S.soon < 0) flush("j: true, ghi ngay"); }
        if (S.tf <= 0) { S.tf = FLUSH; flush("định kỳ 100 ms"); }
        if (S.tc <= 0) { S.tc = CKPT; checkpoint(); }
        if (auto()) { autoT -= dt; if (autoT <= 0) { autoT = 0.28; write(); } }
      }
      // cache: 24 lượt ghi gần nhất
      const vis = S.writes.slice(-24), dsk = new Set(S.jdisk), bufS = new Set(S.buf);
      for (let k = 0; k < 24; k++) {
        const w = vis[k], x = CA.x + 16 + (k % 12) * 23, y = CA.y + 28 + Math.floor(k / 12) * 38;
        const dirty = w && w.id > S.ckptMax;
        A(ui.get("ca" + k, "rect", { width: 20, height: 30, rx: 3 }), { x, y, class: w ? (dirty ? "f2 cell" : "box2") : "box2", opacity: w ? 1 : .3 });
        A(ui.get("ct" + k, "text", { class: "mid xs b mono" }), { x: x + 10, y: y + 15, text: w ? w.id : "", style: dirty ? "fill:var(--on-fill)" : "fill:var(--ink)" });
        if (w && !w.ack) A(ui.get("cp" + k, "circle", { r: 3 }), { cx: x + 17, cy: y + 4, class: "fr" });
      }
      A(ui.get("cl", "text", { x: CA.x + 16, y: CA.y + 104, class: "xs mut" }), { text: `ô cam = trang bẩn (sau checkpoint #${S.ckptN}) · chấm đỏ = chưa ack` });
      const drawRow = (ids, b, pre, solid) => {
        const v = ids.slice(-10);
        for (let k = 0; k < 10; k++) {
          const id = v[k], x = b.x + 14 + k * 21, y = b.y + 22;
          A(ui.get(pre + k, "rect", { width: 18, height: 24, rx: 3 }), { x, y, style: id ? "fill:var(--gold)" : "fill:var(--faint)", opacity: id ? (solid ? 1 : .45) : .3 });
          A(ui.get(pre + "t" + k, "text", { class: "mid xs mono b" }), { x: x + 9, y: y + 12, text: id || "" });
        }
        A(ui.get(pre + "n", "text", { class: "xs mut end" }), { x: b.x + b.w - 8, y: b.y + 15, text: ids.length > 10 ? `+${ids.length - 10} cũ hơn` : "" });
      };
      drawRow(S.buf, JB, "jb", false); drawRow(S.jdisk, JD, "jd", true);
      A(ui.get("df1", "text", { x: DF.x + 14, y: DF.y + 44, class: "sm" }), { text: `checkpoint #${S.ckptN}` });
      A(ui.get("df2", "text", { x: DF.x + 14, y: DF.y + 66, class: "sm mut" }), { text: S.ckptMax ? `ảnh chụp nhất quán tới w${S.ckptMax}` : "chưa có dữ liệu" });
      A(ui.get("df3", "text", { x: DF.x + 14, y: DF.y + 90, class: "xs mut" }), { text: `phục hồi = checkpoint + ${S.jdisk.length} thao tác journal` });
      // đồng hồ
      const bar = (y, frac, label, col) => {
        A(ui.get("bb" + y, "rect", { x: 168, y, width: 300, height: 8, rx: 4, class: "box2" }), {});
        A(ui.get("bf" + y, "rect", { x: 168, y, height: 8, rx: 4 }), { width: (300 * Math.max(0, Math.min(1, frac))).toFixed(1), style: `fill:${col}` });
        A(ui.get("bl" + y, "text", { x: 160, y: y + 4, class: "xs end", "dominant-baseline": "central" }), { text: label });
      };
      bar(254, 1 - S.tf / FLUSH, "journal sync “100 ms”", "var(--gold)");
      bar(268, 1 - S.tc / CKPT, "checkpoint “60 s”", "var(--c3)");
      A(ui.get("down", "text", { x: 633, y: 262, class: "mid b" }), { text: S.down > 0 ? "💥 đang phục hồi…" : "", style: "fill:var(--red)" });
      A(ui.get("dov", "rect", { x: 160, y: 14, width: 316, height: 208, rx: 12 }), { style: `fill:var(--red);opacity:${S.down > 0 ? (0.12 * Math.min(1, S.down)).toFixed(3) : 0}` });
      ui.sweep(); fly.step(dt);
      stats.innerHTML = `<span>Đã ghi <b>${S.seq}</b></span><span>Đã ack <b>${S.acked}</b></span><span>Chờ ack <b>${S.pend.length}</b></span>
        <span>Checkpoint <b class="c3">#${S.ckptN}</b></span><span>Lần mất điện <b>${S.crashes}</b></span><span>Mất dù đã ack <b class="r">${S.lost}</b></span>`;
    });
  }

  /* ======================================================
     W5: COLLSCAN và IXSCAN
     ====================================================== */
  function scanWidget() {
    const root = document.getElementById("w-scan"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), msg = root.querySelector(".msg");
    const R = seeded(7), N = 40;
    const ages = Array.from({ length: N }, () => 18 + Math.floor(R() * 53));
    const sorted = ages.map((age, i) => ({ age, i })).sort((x, y) => x.age - y.age || x.i - y.i);
    const LEAF = 5, NL = N / LEAF, LW = 88, LX = k => 14 + k * 92, LY = 104, KW = 17;
    const DOCX = i => 16 + (i % 10) * 74, DOCY = i => 178 + Math.floor(i / 10) * 34;
    const keyX = p => LX(Math.floor(p / LEAF)) + 2 + (p % LEAF) * KW;
    const bg = E("g", {}, svg);
    E("text", { x: 14, y: 16, class: "b sm", text: "Index { age: 1 } · B-tree" }, bg);
    E("text", { x: 14, y: 166, class: "b sm", text: "Collection customers · thứ tự lưu trên đĩa (không theo tuổi)" }, bg);
    const RX = 380 - NL * 12, RY = 30;
    E("rect", { x: RX - 4, y: RY, width: (NL - 1) * 24 + 8, height: 24, rx: 5, class: "box2" }, bg);
    for (let k = 1; k < NL; k++) E("text", { x: RX + (k - 1) * 24 + 12, y: RY + 12, class: "mid xs mono", text: sorted[k * LEAF].age }, bg);
    E("text", { x: RX - 10, y: RY + 12, class: "end xs mut", "dominant-baseline": "central", text: "gốc" }, bg);
    for (let k = 0; k < NL; k++) {
      E("path", { d: `M${RX + Math.max(0, k - 0.5) * 24},${RY + 24} L${LX(k) + LW / 2},${LY}`, class: "wire dim" }, bg);
      E("rect", { x: LX(k), y: LY, width: LW, height: 24, rx: 4, class: "box" }, bg);
    }
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let useIdx, lo, hi, run = null, ex = new Map(), hitDoc = new Set(), keyMark = new Map(), cursor = null, seekOn = 0;
    function prep() {
      run = null; ex = new Map(); hitDoc = new Set(); keyMark = new Map(); cursor = null; fly.clear();
      const a = Math.min(lo, hi), b = Math.max(lo, hi);
      const r = ALG.scan(ages, a, b, useIdx === "1");
      stats.innerHTML = `<span>Kế hoạch <b>${r.plan}</b></span><span>keysExamined <b>–</b></span><span>docsExamined <b>–</b></span><span>nReturned <b>–</b></span>`;
      msg.textContent = `Truy vấn: tuổi từ ${a} tới ${b}. Bấm Chạy truy vấn.`;
      return r;
    }
    function start() {
      const r = prep(); run = { r, k: 0, t: 0, keys: 0, docs: 0, ret: 0 };
    }
    useIdx = c.seg("idx", v => { useIdx = v; prep(); })();
    lo = c.range("lo", null, v => { lo = v; prep(); })();
    hi = c.range("hi", null, v => { hi = v; prep(); })();
    c.btn("run", start);
    prep();
    loop(svg, dt => {
      if (run && run.k < run.r.steps.length) {
        run.t -= dt;
        if (run.t <= 0) {
          const s = run.r.steps[run.k++];
          run.t = s.kind === "seek" ? 0.7 : 0.14;
          if (s.kind === "doc") { run.docs++; ex.set(s.i, 1); if (s.hit) { run.ret++; hitDoc.add(s.i); } cursor = { doc: s.i }; }
          else if (s.kind === "seek") { seekOn = 1; cursor = { seek: s.pos }; }
          else { run.keys++; run.docs++; run.ret++; keyMark.set(s.pos, 1); hitDoc.add(s.i); ex.set(s.i, 1); cursor = { key: s.pos, doc: s.i };
            fly.add([keyX(s.pos) + KW / 2, LY + 24, DOCX(s.i) + 34, DOCY(s.i)], 0.35, "var(--c5)", null, 3.5); }
          const done = run.k >= run.r.steps.length;
          stats.innerHTML = `<span>Kế hoạch <b>${run.r.plan}</b></span><span>keysExamined <b class="c4">${run.keys}</b></span>
            <span>docsExamined <b class="c2">${run.docs}</b></span><span>nReturned <b class="c3">${run.ret}</b></span>`;
          if (done) {
            const total = run.r.plan === "COLLSCAN";
            msg.innerHTML = total ? `COLLSCAN đọc cả <b>${N}</b> document để trả về ${run.ret}. Với 40 triệu document thì là 40 triệu lần đọc, bất kể kết quả ít hay nhiều.`
              : `Đi từ gốc xuống đúng lá chứa tuổi ${Math.min(lo, hi)}, rồi đọc tuần tự các khoá liền nhau tới ${Math.max(lo, hi)}. Chỉ chạm ${run.keys} khoá và ${run.docs} document: tỉ lệ ${run.ret ? "1 : 1" : "–"}, không phí lần đọc nào.`;
          }
        }
      }
      seekOn = Math.max(0, seekOn - dt * 1.2);
      const a = Math.min(lo, hi), b = Math.max(lo, hi), idx = useIdx === "1";
      // khoá trong lá
      sorted.forEach((e, p) => {
        const inR = e.age >= a && e.age <= b, mk = keyMark.has(p);
        A(ui.get("k" + p, "rect", { width: KW - 2, height: 20, rx: 3 }), { x: keyX(p), y: LY + 2, style: `fill:${mk ? "var(--c5)" : inR ? "color-mix(in srgb, var(--c5) 30%, transparent)" : "transparent"}`, opacity: idx ? 1 : .35 });
        A(ui.get("kt" + p, "text", { class: "mid xs mono" }), { x: keyX(p) + (KW - 2) / 2, y: LY + 12, text: e.age, style: mk ? "fill:var(--on-fill)" : "", opacity: idx ? 1 : .35 });
      });
      // document
      ages.forEach((age, i) => {
        const hit = hitDoc.has(i), seen = ex.has(i);
        A(ui.get("d" + i, "rect", { width: 68, height: 28, rx: 5 }), { x: DOCX(i), y: DOCY(i), class: hit ? "f3 cell" : seen ? "box2" : "box", style: seen && !hit ? "stroke:var(--red);stroke-dasharray:3 2" : "" });
        A(ui.get("dt" + i, "text", { class: "mid xs" }), { x: DOCX(i) + 34, y: DOCY(i) + 14, text: `age: ${age}`, style: hit ? "fill:var(--on-fill);font-weight:700" : seen ? "fill:var(--muted)" : "" });
      });
      // con trỏ
      if (cursor && cursor.doc != null) A(ui.get("cur", "rect", { width: 74, height: 34, rx: 7, fill: "none", "stroke-width": 2.5 }), { x: DOCX(cursor.doc) - 3, y: DOCY(cursor.doc) - 3, style: "stroke:var(--c1)" });
      if (cursor && (cursor.key != null || cursor.seek != null)) {
        const p = cursor.key ?? cursor.seek, lx = keyX(Math.min(p, N - 1));
        A(ui.get("kc", "rect", { width: KW + 2, height: 26, rx: 4, fill: "none", "stroke-width": 2.5 }), { x: lx - 2, y: LY - 1, style: "stroke:var(--c1)" });
      }
      A(ui.get("seek", "path", { fill: "none", "stroke-width": 2.5 }), cursor && cursor.seek != null ? { d: `M${RX + 40},${RY + 24} L${keyX(Math.min(cursor.seek, N - 1)) + 8},${LY}`, style: `stroke:var(--c1);opacity:${(0.3 + seekOn * 0.7).toFixed(2)}` } : { d: "M0,0", style: "opacity:0" });
      A(ui.get("rng", "text", { x: 746, y: 16, class: "end sm b" }), { text: `age ∈ [${a}, ${b}]`, style: "fill:var(--c1)" });
      ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     W6: index ghép và quy tắc ESR
     ====================================================== */
  function esrWidget() {
    const root = document.getElementById("w-esr"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), msg = root.querySelector(".msg");
    const R = seeded(11), N = 30;
    const dates = Array.from({ length: N }, (_, i) => i + 1).sort(() => R() - .5);
    const docs = Array.from({ length: N }, (_, i) => ({ id: i, status: R() < 0.42 ? "A" : R() < 0.5 ? "B" : "C", date: dates[i], qty: 1 + Math.floor(R() * 20) }));
    const ORD = { sdq: ["status", "date", "qty"], sqd: ["status", "qty", "date"], qsd: ["qty", "status", "date"], dsq: ["date", "status", "qty"] };
    const SH = { status: "s", date: "d", qty: "q" };
    const CW = 49, Y1 = 46, Y2 = 102, H = 44;
    const pos = p => [12 + (p % 15) * CW, p < 15 ? Y1 : Y2];
    const bg = E("g", {}, svg);
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    E("text", { x: 12, y: 176, class: "b sm", text: "Kết quả theo thứ tự trả về" }, bg);
    let ord, lim, r, run = null, mark = new Map(), outN = 0, sortPhase = 0, curP = -1;
    function prep() {
      r = ALG.esr(docs, ORD[ord], lim ? 3 : 0); run = null; mark = new Map(); outN = 0; sortPhase = 0; curP = -1; fly.clear();
      stats.innerHTML = `<span>Index <b>{ ${ORD[ord].join(", ")} }</b></span><span>Bấm Chạy</span>`;
      msg.textContent = "";
    }
    function done() {
      const ok = r.sortByIndex;
      stats.innerHTML = `<span>keysExamined <b class="c4">${r.keys}</b></span><span>docsExamined <b class="c2">${r.docs}</b></span><span>nReturned <b class="c3">${r.ret}</b></span>
        <span>SORT trong bộ nhớ <b class="${ok ? "c3" : "r"}">${ok ? "không" : `có (${r.sorted} document)`}</b></span>`;
      const T = {
        sdq: "ESR: chỉ quét các khoá status = \"A\" (liền nhau), trong đó đã sắp theo date. Khoá có qty ≤ 10 bị bỏ qua ngay trên index. Kết quả chảy ra đúng thứ tự, không cần SORT" + (lim ? ", và dừng ngay khi đủ 3 kết quả." : ". Bật limit(3) để thấy nó dừng sớm."),
        sqd: "ERS: quét ít khoá nhất (status = \"A\" và qty > 10 nằm liền nhau), nhưng trong vùng đó khoá sắp theo qty chứ không theo date, nên phải SORT trong bộ nhớ. SORT là stage chặn: phải đọc hết ứng viên mới trả được kết quả đầu tiên" + (lim ? ", limit(3) không giúp gì cho việc quét." : "."),
        qsd: "RES: trường khoảng đứng đầu nên vùng quét là mọi khoá có qty > 10, kể cả status B, C. Xem nhiều khoá hơn và vẫn phải SORT.",
        dsq: "Sort đứng đầu: không phải SORT, nhưng không có trường bằng nào thu hẹp vùng quét, nên duyệt cả index theo date" + (lim ? "; với limit(3) thì dừng sớm, nhưng nếu hiếm khoá khớp thì vẫn phải đi rất xa." : "."),
      };
      msg.textContent = T[ord];
    }
    ord = c.seg("ord", v => { ord = v; prep(); })();
    lim = c.check("limit", v => { lim = v; prep(); })();
    c.btn("run", () => { prep(); run = { k: 0, t: 0 }; });
    prep();
    loop(svg, dt => {
      if (run) {
        run.t -= dt;
        if (run.t <= 0) {
          if (run.k < r.steps.length) {
            const s = r.steps[run.k++]; run.t = 0.16; curP = s.pos;
            mark.set(s.pos, s.hit ? 2 : 1);
            if (s.hit && r.sortByIndex) { const [x, y] = pos(s.pos); const k = outN++; fly.add([x + CW / 2, y + H, 12 + k * 52 + 24, 190], 0.4, "var(--c3)", null, 4); }
          } else if (!r.sortByIndex && sortPhase === 0) { sortPhase = 1; run.t = 1.0; curP = -1; }
          else { if (!r.sortByIndex) outN = r.ret; curP = -1; run = null; done(); }
        }
      }
      const f = ORD[ord];
      A(ui.get("ttl", "text", { x: 12, y: 18, class: "b sm" }), { text: `Index { ${f.map(x => x + ": 1").join(", ")} } · mỗi ô ghi ${f.map(x => SH[x]).join("·")}` });
      r.idx.forEach((d, p) => {
        const [x, y] = pos(p), m = mark.get(p), inR = r.region[p];
        A(ui.get("c" + p, "rect", { width: CW - 4, height: H, rx: 5 }), { x, y, class: m === 2 ? "f3 cell" : m === 1 ? "f5 cell soft" : "box", style: inR ? "stroke:var(--c5);stroke-width:1.6" : "", opacity: inR ? 1 : .55 });
        const txt = f.map(k => k === "status" ? d.status : d[k]).join("·");
        A(ui.get("t" + p, "text", { class: "mid xs mono b" }), { x: x + (CW - 4) / 2, y: y + 15, text: txt, style: m === 2 ? "fill:var(--on-fill)" : "" });
        A(ui.get("u" + p, "text", { class: "mid xs mut" }), { x: x + (CW - 4) / 2, y: y + 32, text: m === 2 ? "✓" : m === 1 ? "bỏ" : "", style: m === 2 ? "fill:var(--on-fill)" : "" });
      });
      if (curP >= 0) { const [x, y] = pos(curP); A(ui.get("cur", "rect", { width: CW + 2, height: H + 6, rx: 7, fill: "none", "stroke-width": 2.5 }), { x: x - 3, y: y - 3, style: "stroke:var(--c1)" }); }
      A(ui.get("leg", "text", { x: 748, y: 18, class: "end xs mut" }), { text: "viền xanh ngọc = vùng quét liền mạch" });
      // stage SORT
      const needSort = !r.sortByIndex;
      A(ui.get("sb", "rect", { x: 560, y: 160, width: 188, height: 24, rx: 12 }), { style: `fill:${needSort ? "var(--red)" : "var(--c3)"};opacity:${needSort ? (sortPhase ? 1 : .35) : .35}` });
      A(ui.get("st", "text", { x: 654, y: 172, class: "mid b xs inv" }), { text: needSort ? (sortPhase ? `SORT ${r.sorted} document…` : "cần SORT trong bộ nhớ") : "không cần SORT" });
      const shown = r.res.slice(0, outN);
      for (let k = 0; k < 14; k++) {
        const d = shown[k];
        A(ui.get("o" + k, "rect", { y: 190, width: 48, height: 40, rx: 5 }), { x: 12 + k * 52, class: d ? "f3 cell" : "box2", opacity: d ? 1 : .35 });
        A(ui.get("ot" + k, "text", { y: 210, class: "mid xs mono b" }), { x: 36 + k * 52, text: d ? `d=${d.date}` : "", style: "fill:var(--on-fill)" });
      }
      A(ui.get("ft", "text", { x: 12, y: 258, class: "xs mut" }), { text: `Truy vấn: status = "A", qty > 10, sort date tăng dần${lim ? ", limit 3" : ""} · ${docs.filter(d => d.status === "A" && d.qty > 10).length} document khớp trong ${N}` });
      A(ui.get("ft2", "text", { x: 12, y: 280, class: "xs mut" }), { text: "s = status, d = date, q = qty · ô xanh lá: khớp, lấy document · ô nhạt: xem rồi bỏ" });
      ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     W7: aggregation pipeline
     ====================================================== */
  function aggWidget() {
    const root = document.getElementById("w-agg"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), pre = root.querySelector("pre.json");
    const ORDERS = [
      { _id: 1, status: "paid", items: [{ sku: "book", qty: 2 }, { sku: "pen", qty: 5 }] },
      { _id: 2, status: "new", items: [{ sku: "bag", qty: 1 }] },
      { _id: 3, status: "paid", items: [{ sku: "pen", qty: 10 }, { sku: "ink", qty: 2 }, { sku: "cup", qty: 1 }] },
      { _id: 4, status: "cancelled", items: [{ sku: "book", qty: 4 }, { sku: "bag", qty: 2 }] },
      { _id: 5, status: "paid", items: [{ sku: "cup", qty: 3 }] },
      { _id: 6, status: "new", items: [{ sku: "pen", qty: 2 }, { sku: "book", qty: 1 }, { sku: "ink", qty: 1 }] },
      { _id: 7, status: "paid", items: [{ sku: "book", qty: 3 }, { sku: "bag", qty: 1 }] },
      { _id: 8, status: "cancelled", items: [{ sku: "cup", qty: 6 }, { sku: "pen", qty: 3 }] },
      { _id: 9, status: "paid", items: [{ sku: "ink", qty: 4 }, { sku: "pen", qty: 1 }] },
      { _id: 10, status: "new", items: [{ sku: "book", qty: 2 }, { sku: "cup", qty: 2 }, { sku: "bag", qty: 3 }] },
    ];
    const COLX = k => 8 + k * 125, CW = 116, TOP = 58, AV = 218;
    const ui = new Pool(E("g", {}, svg));
    let order, stages, res, step = 0, born = [];
    const label = d => d.sold != null ? `${d._id}: ${d.sold}` : Array.isArray(d.items) ? `#${d._id} ${d.status === "cancelled" ? "cancel" : d.status} · ${d.items.length} món` : `#${d._id} ${d.status === "paid" ? "✓" : "✗"} ${d.items.sku}×${d.items.qty}`;
    const color = d => d.sold != null ? "var(--c3)" : d.status === "paid" ? "var(--c2)" : "var(--muted)";
    const js = d => JSON.stringify(d).replace(/"(\w+)":/g, "$1: ").replace(/,/g, ", ");
    function prep() {
      stages = ALG.pipeline(order); res = ALG.runPipeline(ORDERS, stages); step = 0; born = [0];
      show();
    }
    function show() {
      const outs = res.outs, cur = outs[step];
      let processed = 0; for (let k = 0; k < step; k++) processed += outs[k].length;
      stats.innerHTML = outs.slice(0, step + 1).map((o, k) => `<span>${k ? `sau <code>${stages[k - 1].name}</code>` : "đầu vào"} <b>${o.length}</b></span>`).join("") +
        `<span>Tổng document đã đi qua các stage <b class="${order === "late" ? "r" : "c3"}">${processed}</b>${step === stages.length ? ` <span class="muted">(cách kia: ${ALG.runPipeline(ORDERS, ALG.pipeline(order === "late" ? "early" : "late")).processed})</span>` : ""}</span>`;
      pre.textContent = (step ? `// đầu ra của ${stages[step - 1].name}: ${stages[step - 1].arg}\n` : "// collection orders\n") + cur.map(js).join("\n");
    }
    order = c.seg("order", v => { order = v; prep(); })();
    c.btn("step", () => { if (step < stages.length) { step++; born[step] = 0; show(); } });
    c.btn("all", () => { while (step < stages.length) { step++; born[step] = 0; } show(); });
    c.btn("reset", prep);
    prep();
    loop(svg, dt => {
      for (let k = 0; k <= 5; k++) {
        const x = COLX(k);
        const name = k ? stages[k - 1].name : "orders";
        A(ui.get("h" + k, "rect", { y: 8, width: CW, height: 26, rx: 8 }), { x, class: k ? (k <= step ? "f1" : "box2") : "f2" });
        A(ui.get("ht" + k, "text", { y: 21, class: "mid b sm mono" }), { x: x + CW / 2, text: name, style: (k === 0 || k <= step) ? "fill:var(--on-fill)" : "" });
        if (k < 5) A(ui.get("ar" + k, "text", { y: 21, class: "mid b" }), { x: x + CW + 4.5, text: "›" });
        const list = k <= step ? res.outs[k] : [];
        A(ui.get("n" + k, "text", { y: 48, class: "mid xs mut" }), { x: x + CW / 2, text: k <= step ? `${list.length} document` : "" });
        if (k <= step) born[k] = Math.min(1, (born[k] ?? 1) + dt * 2.2);
        const h = list.length ? Math.min(20, AV / list.length - 2) : 0;
        const maxShown = 26;
        list.slice(0, maxShown).forEach((d, i) => {
          const y = TOP + i * (h + 2), a = born[k] ?? 1;
          const g = ui.get(`d${k}-${i}`, "g");
          if (!g.firstChild) { E("rect", { rx: 3 }, g); E("text", { class: "xs mono", "dominant-baseline": "central" }, g); }
          A(g, { transform: `translate(${(x - (1 - ease(a)) * 40).toFixed(1)},${y.toFixed(1)})`, opacity: a.toFixed(2) });
          A(g.firstChild, { width: CW, height: h.toFixed(1), style: `fill:${color(d)};opacity:.9` });
          A(g.lastChild, { x: 5, y: (h / 2).toFixed(1), text: h >= 8 ? label(d) : "", style: `fill:var(--on-fill);font-size:${Math.min(10.5, h * 0.8).toFixed(1)}px` });
        });
      }
      A(ui.get("leg", "text", { x: 8, y: 284, class: "xs mut" }), { text: "cam: đơn paid · xám: đơn new / cancelled (sẽ bị $match loại) · xanh lá: kết quả gom nhóm" });
      ui.sweep();
    });
  }

  /* ======================================================
     W8: oplog idempotent
     ====================================================== */
  function oplogWidget() {
    const root = document.getElementById("w-oplog"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const PB = { x: 14, y: 30, w: 200, h: 150 }, OL = { x: 250, y: 30, w: 260, h: 150 }, SB = { x: 546, y: 30, w: 200, h: 150 };
    const bg = E("g", {}, svg);
    [[PB, "PRIMARY", "f3"], [OL, "oplog (local.oplog.rs)", "fg"], [SB, "SECONDARY", "f4"]].forEach(([b, t, cls]) => {
      E("rect", { x: b.x, y: b.y, width: b.w, height: b.h, rx: 10, class: "box" }, bg);
      E("rect", { x: b.x, y: b.y, width: b.w, height: 24, rx: 10, class: cls }, bg);
      E("rect", { x: b.x, y: b.y + 12, width: b.w, height: 12, class: cls }, bg);
      E("text", { x: b.x + b.w / 2, y: b.y + 12, class: "mid b sm inv", text: t }, bg);
    });
    E("path", { d: cubD([PB.x + PB.w, PB.y + 80, OL.x, OL.y + 80]), class: "wire" }, bg);
    E("path", { d: cubD([OL.x + OL.w, OL.y + 80, SB.x, SB.y + 80]), class: "wire" }, bg);
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    const TAGS = ["db", "nosql", "go", "ops", "web", "ai"];
    let mode, P, Sd, ops, applied, nt, flashS = 0, queue = [];
    function reset() { P = { _id: 1, views: 5, tags: ["db"] }; Sd = { ...P, tags: P.tags.slice() }; ops = []; applied = 0; nt = 1; queue = []; fly.clear(); render(); }
    const docLines = d => ["{ _id: 1,", `  views: ${d.views},`, `  tags: [${d.tags.map(t => `"${t}"`).join(", ")}] }`];
    const entryText = e => mode === "real"
      ? `u {_id:1} $set ${Object.entries(e.set).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ")}`
      : `u {_id:1} ${e.inc ? `$inc views: ${e.inc.views}` : `$push tags: "${e.push.tags}"`}`;
    function client(kind) {
      let e;
      if (kind === "inc") { P = ALG.applyEntry(P, { inc: { views: 1 } }); e = mode === "real" ? { set: { views: P.views } } : { inc: { views: 1 } }; }
      else { const t = TAGS[nt++ % TAGS.length]; P = ALG.applyEntry(P, { push: { tags: t } }); e = mode === "real" ? { set: { [`tags.${P.tags.length - 1}`]: t } } : { push: { tags: t } }; }
      ops.push(e);
      fly.add([PB.x + PB.w, PB.y + 80, OL.x + 20, OL.y + 40 + Math.min(5, ops.length - 1) * 22], 0.45, "var(--gold)", null, 4);
      render();
    }
    function applyNext(k, replay) {
      queue.push({ k, replay });
    }
    function render() {
      const same = JSON.stringify(P) === JSON.stringify(Sd);
      out.innerHTML = `<div class="cols"><div><b class="c3">Primary</b><pre class="json">${JSON.stringify(P)}</pre></div><div><b class="c4">Secondary</b><pre class="json">${JSON.stringify(Sd)}</pre></div></div>
        <div class="small" style="margin-top:6px">${same ? `<b class="c3">Khớp ✓</b> ` : `<b class="r">Lệch ✗</b> `}${mode === "real"
          ? "Mỗi dòng oplog nói \"đặt giá trị thành X\", nên áp dụng lại bao nhiêu lần cũng ra cùng kết quả."
          : (same ? "Thử phát lại: lệnh \"cộng 1\" hay \"thêm vào mảng\" áp dụng hai lần sẽ cho kết quả khác." : "Phát lại lệnh gốc làm views bị cộng hai lần và tag bị thêm trùng. Đây là lý do oplog thật không ghi lệnh gốc.")}</div>`;
    }
    mode = c.seg("mode", v => { mode = v; reset(); })();
    c.btn("inc", () => client("inc")); c.btn("push", () => client("push"));
    c.btn("replay", () => { const n = ops.length; if (!n) return; for (let k = Math.max(0, n - 2); k < n; k++) applyNext(k, true); });
    c.btn("reset", reset);
    reset();
    let tPull = 0;
    loop(svg, dt => {
      tPull -= dt;
      if (tPull <= 0 && applied < ops.length) { tPull = 0.5; applyNext(applied++, false); }
      for (const q of queue) {
        const y = OL.y + 40 + Math.max(0, Math.min(5, q.k - Math.max(0, ops.length - 6))) * 22;
        const e = ops[q.k];
        fly.add([OL.x + OL.w, y, SB.x + 20, SB.y + 80], 0.45, q.replay ? "var(--red)" : "var(--gold)", () => { Sd = ALG.applyEntry(Sd, e); if (q.replay) flashS = 1; render(); }, 5);
      }
      queue = [];
      flashS = Math.max(0, flashS - dt);
      [[PB, P, "p"], [SB, Sd, "s"]].forEach(([b, d, k]) => docLines(d).forEach((l, i) =>
        A(ui.get(k + i, "text", { class: "mono xs" }), { x: b.x + 12, y: b.y + 50 + i * 20, text: l.length > 30 ? l.slice(0, 29) + "…" : l })));
      A(ui.get("sf", "rect", { x: SB.x - 3, y: SB.y - 3, width: SB.w + 6, height: SB.h + 6, rx: 12, fill: "none", "stroke-width": 3 }), { style: `stroke:var(--red);opacity:${flashS.toFixed(2)}` });
      A(ui.get("sa", "text", { x: SB.x + 12, y: SB.y + 136, class: "xs mut" }), { text: `đã áp dụng ${applied} / ${ops.length} dòng` });
      const first = Math.max(0, ops.length - 6);
      for (let i = 0; i < 6; i++) {
        const e = ops[first + i];
        A(ui.get("o" + i, "rect", { width: OL.w - 20, height: 19, rx: 4 }), { x: OL.x + 10, y: OL.y + 31 + i * 22, style: e ? `fill:${mode === "real" ? "var(--gold)" : "var(--red)"};opacity:.18` : "fill:transparent" });
        A(ui.get("ot" + i, "text", { class: "mono xs", "dominant-baseline": "central" }), { x: OL.x + 16, y: OL.y + 41 + i * 22, text: e ? `${first + i + 1}. ${entryText(e)}` : "" });
      }
      const same = JSON.stringify(P) === JSON.stringify(Sd);
      A(ui.get("st", "text", { x: 380, y: 214, class: "mid b" }), { text: applied < ops.length ? "secondary đang đuổi theo…" : same ? "primary và secondary khớp ✓" : "primary và secondary LỆCH ✗", style: applied < ops.length ? "fill:var(--muted)" : same ? "fill:var(--c3)" : "fill:var(--red)" });
      A(ui.get("md", "text", { x: 380, y: 240, class: "mid sm mut" }), { text: mode === "real" ? "oplog ghi kết quả: views = 6, tags.2 = \"go\"" : "giả định: oplog ghi lệnh gốc $inc / $push" });
      ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     W9: replica set — write concern, bầu primary, rollback
     ====================================================== */
  function replSet() {
    const root = document.getElementById("w-repl"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), log = evlog(root.querySelector(".evlog"));
    const ROWY = [96, 160, 224], X0 = 176, CW = 32, WIN = 17, TICK = 0.25, ETO = 2.5;
    const ui = new Pool(E("g", {}, svg)), cells = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    const bg = E("g", {}, svg);
    E("rect", { x: 14, y: 10, width: 148, height: 40, rx: 10, class: "box" }, bg);
    E("rect", { x: 14, y: 10, width: 6, height: 40, rx: 3, class: "f1" }, bg);
    E("text", { x: 92, y: 30, class: "mid b", text: "Ứng dụng" }, bg);
    let S, wc = "maj", autoT = 0, acc = 0;
    const NAMES = ["M1", "M2", "M3"];
    function reset() {
      S = { n: NAMES.map((nm, i) => ({ name: nm, up: true, log: [], born: new Map() })), primary: 0, term: 1, seq: 0,
        acked: new Set(), pending: new Set(), lost: new Set(), errors: 0, rolled: 0, time: 0, elect: null, cand: null, votes: 0, slow: c.q('[data-k="slow"]').checked };
      root.querySelector(".evlog").innerHTML = "";
      for (let i = 0; i < 3; i++) { const id = ++S.seq; S.n.forEach(m => m.log.push({ id, t: 1 })); S.acked.add(id); }
      log("Khởi đầu: M1 là primary (term 1), 3 thao tác đã có trên cả ba máy.", "info");
    }
    const P = () => S.primary == null ? null : S.n[S.primary];
    const same = (a, b) => a && b && a.id === b.id && a.t === b.t;
    // điểm commit đa số: độ dài tiền tố trùng với primary mà ít nhất 2 máy có
    function commitIdx() {
      const L = P(); if (!L) return S.lastCommit || 0;
      const lens = S.n.map(m => { let k = 0; while (k < m.log.length && k < L.log.length && same(m.log[k], L.log[k])) k++; return k; }).sort((a, b) => b - a);
      return lens[ALG.majority(3) - 1];
    }
    const newer = (a, b) => { const x = a.log[a.log.length - 1], y = b.log[b.log.length - 1]; return x.t !== y.t ? x.t > y.t : a.log.length > b.log.length; };
    function write() {
      const L = P();
      const id = ++S.seq;
      if (!L) { S.errors++; log(`w${id}: NotWritablePrimary, không có primary. Driver chờ rồi báo lỗi.`, "bad"); return; }
      L.log.push({ id, t: S.term }); L.born.set(L.log.length - 1, S.time);
      fly.add([162, 36, X0 + Math.min(WIN - 1, L.log.length - 1 - Math.max(0, maxLen() + 1 - WIN)) * CW + 14, ROWY[S.primary] - 12], 0.35, "var(--c1)", null, 4);
      if (wc === "1") { S.acked.add(id); log(`w${id} → ${L.name}, ack ngay (w: 1).`, "info"); }
      else { S.pending.add(id); log(`w${id} → ${L.name}, chờ đa số có bản chép rồi mới ack.`); }
    }
    const maxLen = () => Math.max(...S.n.map(m => m.log.length));
    function kill() {
      const L = P(); if (!L) { log("Hiện không có primary để làm sập.", ""); return; }
      const ci = commitIdx(); S.lastCommit = ci;
      L.up = false; log(`💥 ${L.name} (primary) sập. Trên nó có ${L.log.length - ci} thao tác chưa nằm trên đa số.`, "bad");
      S.primary = null; S.elect = { t: ETO, phase: 0 };
    }
    function startElection() {
      const ups = S.n.map((m, i) => i).filter(i => S.n[i].up);
      if (ups.length < ALG.majority(3)) { log(`Chỉ còn ${ups.length}/3 máy: không đủ đa số (${ALG.majority(3)}) để bầu. Không có primary, không nhận ghi.`, "bad"); S.elect = null; return; }
      // ứng viên: máy có oplog mới nhất (máy khác sẽ từ chối bầu cho ứng viên cũ hơn mình)
      const cand = ups.slice().sort((a, b) => newer(S.n[a], S.n[b]) ? -1 : newer(S.n[b], S.n[a]) ? 1 : a - b)[0];
      S.term++; S.cand = cand; S.votes = 1; S.elect = { t: 0.9, phase: 1 };
      log(`${S.n[cand].name} không nghe heartbeat của primary quá electionTimeoutMillis → tăng term lên ${S.term}, tự ứng cử.`, "info");
      ups.filter(i => i !== cand).forEach(i => {
        const ok = !newer(S.n[i], S.n[cand]);
        fly.add([60, ROWY[i], 60, ROWY[cand] + (i < cand ? -20 : 20)], 0.6, ok ? "var(--c3)" : "var(--red)", () => { if (ok) S.votes++; }, 5);
        log(`${S.n[i].name} ${ok ? "bầu cho" : "từ chối"} ${S.n[cand].name} (oplog của ứng viên ${ok ? "mới bằng hoặc hơn" : "cũ hơn"} của mình).`, ok ? "good" : "bad");
      });
    }
    function finishElection() {
      const cand = S.cand;
      if (S.votes >= ALG.majority(3)) {
        S.primary = cand; S.elect = null; S.cand = null;
        const L = P();
        log(`${L.name} được ${S.votes}/3 phiếu → PRIMARY mới (term ${S.term}).`, "good");
        const has = new Set(L.log.map(e => e.id));
        const gone = [...S.acked].filter(id => !has.has(id) && !S.lost.has(id));
        gone.forEach(id => S.lost.add(id));
        if (gone.length) log(`${gone.length} lượt ghi w: 1 ĐÃ được ack không có trên primary mới: ${gone.map(i => "w" + i).join(", ")} → sẽ bị rollback.`, "bad");
        [...S.pending].forEach(id => {
          if (has.has(id)) return;
          S.pending.delete(id);
          L.log.push({ id, t: S.term }); L.born.set(L.log.length - 1, S.time); S.pending.add(id);
          log(`w${id} chưa được ack → driver tự thử lại (retryable write) trên ${L.name}.`, "info");
        });
      } else { log(`${S.n[cand].name} không đủ phiếu, chờ rồi bầu lại.`, "bad"); S.elect = { t: ETO, phase: 0 }; S.cand = null; }
    }
    function revive() {
      const i = S.n.findIndex(m => !m.up);
      if (i < 0) { log("Mọi máy đều đang chạy.", ""); return; }
      const m = S.n[i]; m.up = true;
      log(`${m.name} sống lại, thấy term ${S.term} > term của mình → trở thành secondary.`, "info");
      if (!P() && !S.elect) S.elect = { t: ETO, phase: 0 };
    }
    function rollbackCheck(f, L) {
      let k = 0; while (k < f.log.length && k < L.log.length && same(f.log[k], L.log[k])) k++;
      if (k < f.log.length) {
        const rb = f.log.slice(k);
        f.log.length = k; S.rolled += rb.length;
        log(`ROLLBACK trên ${f.name}: gỡ ${rb.map(e => "w" + e.id).join(", ")} (không có trên primary), ghi ra thư mục rollback/ rồi đồng bộ tiếp.`, "bad");
      }
    }
    function tick() {
      S.time += TICK;
      const L = P(); if (!L) return;
      S.n.forEach((f, i) => {
        if (i === S.primary || !f.up) return;
        rollbackCheck(f, L);
        if (f.log.length < L.log.length && (!S.slow || Math.random() < 0.06)) {
          const off = f.log.length; f.log.push(L.log[off]); f.born.set(off, S.time);
          const vs = Math.max(0, maxLen() + 1 - WIN), x = X0 + (off - vs) * CW + 14;
          fly.add([x, ROWY[S.primary] + (i > S.primary ? 14 : -14), x, ROWY[i] + (i > S.primary ? -14 : 14)], 0.25, "var(--gold)", null, 3);
        }
      });
      const ci = commitIdx(); S.lastCommit = ci;
      for (let k = 0; k < ci; k++) { const id = L.log[k].id; if (S.pending.has(id)) { S.pending.delete(id); S.acked.add(id); log(`w${id} đã nằm trên đa số → ack cho ứng dụng.`, "good"); } }
    }
    c.btn("write", write); c.btn("kill", kill); c.btn("revive", revive); c.btn("reset", reset);
    wc = c.seg("w", v => { wc = v; log(`Ứng dụng đổi sang ${v === "1" ? "w: 1" : 'w: "majority"'}.`, "info"); })();
    c.check("slow", v => { S.slow = v; });
    const auto = c.check("auto");
    reset();
    loop(svg, dt => {
      acc += dt; while (acc >= TICK) { acc -= TICK; tick(); }
      if (S.elect) { S.elect.t -= dt; if (S.elect.t <= 0) { if (S.elect.phase === 0) startElection(); else finishElection(); } }
      if (auto()) { autoT -= dt; if (autoT <= 0) { autoT = 0.7; write(); } }
      const vs = Math.max(0, maxLen() + 1 - WIN), L = P(), ci = S.lastCommit || 0;
      S.n.forEach((m, i) => {
        const y = ROWY[i], pri = i === S.primary, cand = i === S.cand;
        A(ui.get("bx" + i, "rect", { x: 14, y: y - 26, width: 148, height: 52, rx: 10 }), { class: pri ? "f3 soft" : cand ? "fg soft" : "box", style: pri ? "stroke:var(--c3);stroke-width:2" : "", opacity: m.up ? 1 : .5 });
        A(ui.get("nm" + i, "text", { x: 26, y: y - 8, class: "b sm" }), { text: m.name });
        A(ui.get("rl" + i, "text", { x: 26, y: y + 12, class: "sm" }), { text: !m.up ? "✕ đã sập" : pri ? "★ PRIMARY" : cand ? "ứng cử…" : "secondary", style: !m.up ? "fill:var(--red)" : pri ? "fill:var(--c3)" : "" });
        const lt = m.log.length ? m.log[m.log.length - 1].t : 0;
        A(ui.get("tm" + i, "text", { x: 154, y: y - 8, class: "end xs mut" }), { text: `term ${pri || cand ? S.term : lt}` });
        m.log.forEach((e, off) => {
          if (off < vs) return;
          const com = L && off < ci && same(L.log[off], e);
          const age = S.time - (m.born.get(off) ?? -9);
          const g = cells.get(`${i}-${off}-${e.id}-${e.t}`, "g");
          if (!g.firstChild) { E("rect", { width: CW - 3, height: 30, rx: 4, class: "cell" }, g); E("text", { x: (CW - 3) / 2, y: 15, class: "mid xs b" }, g); }
          A(g, { transform: `translate(${X0 + (off - vs) * CW},${y - 15})`, opacity: m.up ? Math.min(1, 0.3 + age * 3) : 0.4 });
          const lost = S.lost.has(e.id) && !(L && L.log.some(x => same(x, e)));
          A(g.firstChild, { class: com ? "cell f2" : "cell f2 soft", style: lost ? "stroke:var(--red);stroke-width:2" : "" });
          A(g.lastChild, { text: "w" + e.id, style: com ? "fill:var(--on-fill)" : "fill:var(--ink)" });
        });
      });
      const hx = X0 + (ci - vs) * CW - 1.5;
      A(ui.get("cp", "line", { y1: 62, y2: 256, class: "dash" }), { x1: hx, x2: hx, style: "stroke:var(--c3)" });
      A(ui.get("cpt", "text", { y: 270, class: "mid b sm", style: "fill:var(--c3)" }), { x: Math.max(X0 + 60, hx), text: "majority commit point" });
      A(ui.get("rc", "text", { x: X0, y: 294, class: "sm" }), { text: `đọc "majority" thấy tới w${ci ? (L ? L.log[ci - 1].id : "?") : "–"} · đọc "local" trên primary thấy tới w${L && L.log.length ? L.log[L.log.length - 1].id : "–"}` });
      const el = S.elect;
      A(ui.get("el", "text", { x: 190, y: 26, class: "sm b" }), { text: el ? (el.phase === 0 ? `không nghe heartbeat… bầu lại sau ${el.t.toFixed(1)} s (“10 s”)` : `đang bầu: term ${S.term}, ${S.votes} phiếu / cần ${ALG.majority(3)}`) : (L ? `primary: ${L.name} · term ${S.term}` : "không có primary"), style: el ? "fill:var(--gold)" : L ? "fill:var(--c3)" : "fill:var(--red)" });
      A(ui.get("wc", "text", { x: 190, y: 44, class: "mut sm" }), { text: `write concern: ${wc === "1" ? "w: 1" : 'w: "majority"'} · chờ ack: ${[...S.pending].slice(-8).map(i => "w" + i).join(" ") || "không"}` });
      cells.sweep(); ui.sweep(); fly.step(dt);
      stats.innerHTML = `<span>Primary <b class="c3">${L ? L.name : "—"}</b></span><span>Term <b>${S.term}</b></span>
        <span>Đã ack <b>${S.acked.size}</b></span><span>Lỗi ghi <b>${S.errors}</b></span><span>Thao tác bị rollback <b class="r">${S.rolled}</b></span>
        <span>Mất dù đã ack <b class="r">${S.lost.size}</b></span>`;
    });
  }

  /* ======================================================
     Hình: kiến trúc sharded cluster
     ====================================================== */
  function figShard() {
    const svg = document.getElementById("fig-shard"); if (!svg) return;
    const bg = E("g", {}, svg), fly = new Flyers(E("g", {}, svg)), ui = new Pool(E("g", {}, svg));
    const APP = [[60, 70], [60, 170]], MS = [[250, 70], [250, 170]], CFG = { x: 190, y: 214 };
    const SH = [{ x: 460, y: 14, n: "Shard A", r: "userId < 3000" }, { x: 460, y: 94, n: "Shard B", r: "3000 ≤ userId < 7000" }, { x: 460, y: 174, n: "Shard C", r: "userId ≥ 7000" }];
    const SW = 286, SHH = 66;
    APP.forEach(([x, y], i) => MS.forEach(([mx, my]) => E("path", { d: cubD([x + 34, y, mx - 50, my]), class: "wire dim" }, bg)));
    MS.forEach(([x, y]) => SH.forEach(s => E("path", { d: cubD([x + 50, y, s.x, s.y + SHH / 2]), class: "wire dim" }, bg)));
    MS.forEach(([x, y]) => E("path", { d: `M${x},${y + 18} L${CFG.x + 60},${CFG.y}`, class: "wire dim", style: "stroke-dasharray:3 4" }, bg));
    APP.forEach(([x, y], i) => { E("rect", { x: x - 40, y: y - 18, width: 80, height: 36, rx: 8, class: "box" }, bg); E("rect", { x: x - 40, y: y - 18, width: 5, height: 36, rx: 2, class: "f1" }, bg); E("text", { x, y, class: "mid sm b", text: "App " + (i + 1) }, bg); });
    MS.forEach(([x, y]) => { E("rect", { x: x - 50, y: y - 18, width: 100, height: 36, rx: 18, class: "f1" }, bg); E("text", { x, y, class: "mid b sm inv", text: "mongos" }, bg); });
    E("rect", { x: CFG.x, y: CFG.y, width: 120, height: 32, rx: 8, class: "box2" }, bg);
    E("text", { x: CFG.x + 60, y: CFG.y + 16, class: "mid xs b", text: "config servers (RS)" }, bg);
    SH.forEach(s => {
      E("rect", { x: s.x, y: s.y, width: SW, height: SHH, rx: 10, class: "box" }, bg);
      E("rect", { x: s.x, y: s.y, width: 6, height: SHH, rx: 3, class: "f4" }, bg);
      E("text", { x: s.x + 16, y: s.y + 20, class: "b sm", text: s.n }, bg);
      E("text", { x: s.x + 16, y: s.y + 42, class: "xs mono", text: s.r }, bg);
      [0, 1, 2].forEach(k => { E("circle", { cx: s.x + SW - 70 + k * 24, cy: s.y + 33, r: 9, class: k ? "f4" : "f3" }, bg); });
      E("text", { x: s.x + SW - 46, y: s.y + 56, class: "mid xs mut", text: "replica set" }, bg);
    });
    let t = 0, kind = 0;
    loop(svg, dt => {
      t -= dt;
      if (t <= 0) {
        t = 2.4; kind = 1 - kind;
        const a = pick([0, 1]), m = pick([0, 1]);
        fly.add([APP[a][0] + 40, APP[a][1], MS[m][0] - 50, MS[m][1]], 0.6, "var(--c1)", () => {
          const targets = kind ? [1] : [0, 1, 2];
          targets.forEach(s => fly.add([MS[m][0] + 50, MS[m][1], SH[s].x, SH[s].y + SHH / 2], 0.7, kind ? "var(--c3)" : "var(--gold)", null, 4.5));
        }, 5);
      }
      A(ui.get("q", "text", { x: 250, y: 22, class: "mid sm b" }), { text: kind ? "find({ userId: 4521 }) → chỉ shard B" : "find({ city: \"Huế\" }) → hỏi cả 3 shard", style: kind ? "fill:var(--c3)" : "fill:var(--gold)" });
      ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     W10: shard key, chunk, balancer
     ====================================================== */
  function shardWidget() {
    const root = document.getElementById("w-shard"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root);
    const stats = root.querySelector(".stats"), msg = root.querySelector(".msg");
    const SPLIT = 16, CAP = 360, BX = i => 12 + i * 250, BW = 236, BY = 26, BH = 236, CWc = 55, CHc = 30;
    const COUNTRIES = ["BR", "DE", "JP", "US", "VN"], CW_ = [0.05, 0.1, 0.15, 0.2, 0.5];
    const NAMES = ["Shard A", "Shard B", "Shard C"];
    const bg = E("g", {}, svg);
    NAMES.forEach((n, i) => {
      E("rect", { x: BX(i), y: BY, width: BW, height: BH, rx: 12, class: "box" }, bg);
      E("rect", { x: BX(i), y: BY, width: BW, height: 26, rx: 12, class: "f4" }, bg);
      E("rect", { x: BX(i), y: BY + 14, width: BW, height: 12, class: "f4" }, bg);
      E("text", { x: BX(i) + BW / 2, y: BY + 13, class: "mid b sm inv", text: n }, bg);
    });
    const ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let key, S, insT = 0, balT = 0;
    const MIN = -Infinity, MAX = Infinity;
    const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
    let hashSalt = 0;
    const hash = n => { let h = (n * 2654435761 + hashSalt) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return h % 1000; };
    function reset() {
      S = { chunks: [], n: 0, recent: [], migrations: 0, moving: null, splits: 0, cid: 0 };
      if (key === "hash") for (let k = 0; k < 6; k++) S.chunks.push({ id: ++S.cid, lo: k === 0 ? MIN : Math.round(k * 1000 / 6), hi: k === 5 ? MAX : Math.round((k + 1) * 1000 / 6), shard: Math.floor(k / 2), keys: [], jumbo: false });
      else S.chunks.push({ id: ++S.cid, lo: MIN, hi: MAX, shard: 0, keys: [], jumbo: false });
      fly.clear(); upd();
    }
    function genKey() {
      const n = S.n;
      if (key === "mono") return n;
      if (key === "hash") return hash(n);
      if (key === "rand") return Math.floor(Math.random() * 1000);
      let r = Math.random(), k = 0; while (r > CW_[k]) { r -= CW_[k]; k++; } return COUNTRIES[Math.min(k, 4)];
    }
    const inChunk = (ch, k) => (ch.lo === MIN || cmp(k, ch.lo) >= 0) && (ch.hi === MAX || cmp(k, ch.hi) < 0);
    function insert() {
      if (S.n >= CAP) return;
      const k = genKey(); S.n++;
      const ch = S.chunks.find(x => inChunk(x, k));
      ch.keys.push(k); S.recent.push(ch.shard); if (S.recent.length > 40) S.recent.shift();
      const sx = BX(ch.shard) + BW / 2;
      fly.add([380, 2, sx, BY + 40], 0.45, "var(--c2)", null, 3.5);
      if (ch.keys.length > SPLIT && !ch.jumbo) {
        const m = ALG.splitPoint(ch.keys, cmp);
        if (m === null) { ch.jumbo = true; }
        else {
          const right = { id: ++S.cid, lo: m, hi: ch.hi, shard: ch.shard, keys: ch.keys.filter(x => cmp(x, m) >= 0), jumbo: false };
          ch.hi = m; ch.keys = ch.keys.filter(x => cmp(x, m) < 0);
          S.chunks.splice(S.chunks.indexOf(ch) + 1, 0, right); S.splits++;
        }
      } else if (ch.keys.length > SPLIT && ch.jumbo) { /* jumbo cứ to mãi */ }
    }
    const load = () => [0, 1, 2].map(s => S.chunks.filter(x => x.shard === s).reduce((a, x) => a + x.keys.length, 0));
    function balance() {
      if (S.moving) return;
      const l = load(), mx = l.indexOf(Math.max(...l)), mn = l.indexOf(Math.min(...l));
      if (l[mx] - l[mn] < 2 * SPLIT) return;
      const cand = S.chunks.filter(x => x.shard === mx && !x.jumbo && x.keys.length > 0);
      if (!cand.length) return;
      const ch = cand[0];
      S.moving = { ch, from: mx, to: mn, t: 0 };
    }
    const fk = v => v === MIN ? "−∞" : v === MAX ? "+∞" : String(v);
    function upd() {
      const l = load(), cnt = [0, 1, 2].map(s => S.chunks.filter(x => x.shard === s).length);
      const share = [0, 1, 2].map(s => S.recent.length ? S.recent.filter(x => x === s).length / S.recent.length : 0);
      const hot = Math.max(...share);
      stats.innerHTML = NAMES.map((n, i) => `<span>${n} <b>${l[i]}</b> doc · ${cnt[i]} chunk</span>`).join("") +
        `<span>Tách chunk <b>${S.splits}</b></span><span>Di chuyển <b class="c4">${S.migrations}</b></span><span>Insert dồn vào shard nóng nhất <b class="${hot > 0.6 ? "r" : "c3"}">${Math.round(hot * 100)}%</b></span>` +
        (S.chunks.some(x => x.jumbo) ? `<span>Jumbo <b class="r">${S.chunks.filter(x => x.jumbo).length}</b></span>` : "");
      const T = {
        mono: "Khoá tăng dần: mọi insert rơi vào chunk cuối [x, +∞), nằm trên đúng một shard. Balancer cần mẫn chuyển các chunk cũ đi, nên dữ liệu trông có vẻ cân, nhưng mọi lượt ghi vẫn đổ vào một máy.",
        hash: "Hashed: collection rỗng được chia sẵn thành nhiều chunk theo giá trị băm, rải đều cho các shard. Insert rải đều lên cả ba shard ngay từ đầu, gần như không cần di chuyển. Đổi lại, truy vấn khoảng theo _id phải hỏi mọi shard.",
        rand: "Khoá ngẫu nhiên, ranged: lúc đầu mọi thứ nằm trên một chunk ở shard A; sau khi tách và di chuyển, insert dần rải đều. Truy vấn khoảng theo userId vẫn chỉ chạm vài shard.",
        low: "Chỉ có 5 giá trị và VN chiếm một nửa: chunk chỉ chứa \"VN\" không tách được nữa (ranh giới phải là một giá trị khoá) → jumbo, balancer không chuyển được, shard chứa nó nóng mãi.",
      };
      msg.innerHTML = T[key] + (S.n >= CAP ? ` <b>Đã đủ ${CAP} document, bấm Làm lại để chạy tiếp.</b>` : "") + ` <span class="muted">(Mô hình kiểu trước 6.0: chunk tự tách khi đầy; từ 6.0 balancer cân theo dung lượng và chỉ tách khi cần di chuyển.)</span>`;
    }
    key = c.seg("key", v => { key = v; hashSalt = Math.floor(Math.random() * 1e6); reset(); })();
    const run = c.check("run"), bal = c.check("bal");
    c.btn("reset", reset);
    reset();
    let ut = 0;
    loop(svg, dt => {
      if (run()) { insT -= dt; while (insT <= 0) { insT += 0.11; insert(); } }
      if (bal()) { balT -= dt; if (balT <= 0) { balT = 0.6; balance(); } }
      if (S.moving) {
        S.moving.t += dt / 0.6;
        if (S.moving.t >= 1) { S.moving.ch.shard = S.moving.to; S.migrations++; S.moving = null; }
      }
      ut -= dt; if (ut <= 0) { ut = 0.25; upd(); }
      const pos = new Map();
      [0, 1, 2].forEach(s => {
        const list = S.chunks.filter(x => x.shard === s);
        list.forEach((ch, k) => pos.set(ch.id, [BX(s) + 10 + (k % 4) * (CWc + 2), BY + 34 + Math.floor(k / 4) * (CHc + 4)]));
        const share = S.recent.length ? S.recent.filter(x => x === s).length / S.recent.length : 0;
        A(ui.get("sb" + s, "rect", { y: BY + BH + 12, height: 12, rx: 6, class: "box2" }), { x: BX(s), width: BW });
        A(ui.get("sf" + s, "rect", { y: BY + BH + 12, height: 12, rx: 6 }), { x: BX(s), width: Math.max(0, share * BW).toFixed(1), style: `fill:${share > 0.6 ? "var(--red)" : "var(--c2)"}` });
        A(ui.get("st" + s, "text", { y: BY + BH + 38, class: "mid xs" }), { x: BX(s) + BW / 2, text: `${Math.round(share * 100)}% insert gần đây` });
      });
      for (const ch of S.chunks) {
        let [x, y] = pos.get(ch.id) || [0, 0];
        if (S.moving && S.moving.ch === ch) {
          const tgtList = S.chunks.filter(q => q.shard === S.moving.to).length;
          const tx = BX(S.moving.to) + 10 + (tgtList % 4) * (CWc + 2), ty = BY + 34 + Math.floor(tgtList / 4) * (CHc + 4), e = ease(Math.min(1, S.moving.t));
          x = x + (tx - x) * e; y = y + (ty - y) * e - Math.sin(Math.PI * e) * 30;
        }
        const fill = Math.min(1, ch.keys.length / SPLIT);
        const g = ui.get("c" + ch.id, "g");
        if (!g.firstChild) { E("rect", { width: CWc, height: CHc, rx: 4, class: "box2" }, g); E("rect", { x: 0, width: 4, rx: 2, class: "f2" }, g); E("text", { x: CWc / 2 + 2, y: 11, class: "mid mono", style: "font-size:8.5px" }, g); E("text", { x: CWc / 2 + 2, y: 23, class: "mid mono", style: "font-size:8.5px" }, g); }
        A(g, { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
        A(g.childNodes[0], { style: ch.jumbo ? "stroke:var(--red);stroke-width:2" : S.moving && S.moving.ch === ch ? "stroke:var(--c4);stroke-width:2" : "" });
        A(g.childNodes[1], { y: (CHc * (1 - fill)).toFixed(1), height: (CHc * fill).toFixed(1) });
        A(g.childNodes[2], { text: `[${fk(ch.lo)},` });
        A(g.childNodes[3], { text: ch.jumbo ? "jumbo!" : `${fk(ch.hi)}) ${ch.keys.length}`, style: `font-size:8.5px;${ch.jumbo ? "fill:var(--red);font-weight:700" : ""}` });
      }
      A(ui.get("kk", "text", { x: 380, y: 14, class: "mid xs mut" }), { text: { mono: "shard key: { _id: 1 } (ObjectId tăng dần)", hash: "shard key: { _id: \"hashed\" } · khoảng là giá trị băm", rand: "shard key: { userId: 1 }", low: "shard key: { country: 1 }" }[key] });
      ui.sweep(); fly.step(dt);
    });
  }

  function init() {
    if (typeof MML !== "undefined") MML.init();
    [cover, history, figMismatch, objectId, embedWidget, wiredTiger, scanWidget, esrWidget, aggWidget, oplogWidget, replSet, figShard, shardWidget]
      .forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
  }
  if (typeof document === "undefined") return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
