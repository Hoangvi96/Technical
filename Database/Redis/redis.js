/* ==========================================================
   Redis — các mô phỏng của bài
   Mọi hình là SVG vẽ bằng biến màu CSS của theme, nên tự đổi màu theo
   giao diện Sáng / Tối. Hoạt hình chỉ chạy khi khung đang hiện
   trên màn hình (IntersectionObserver).
   ========================================================== */
(() => {
  "use strict";
  const { NS, REDUCE, E, A, Pool, loop, approach, ease, cubD, cubP, fmt, rnd, pick, PAL, Flyers, ctl, evlog } = Kit;

  const f1 = (v, d = 1) => v.toLocaleString("vi-VN", { maximumFractionDigits: d });
  const nice = v => { const p = 10 ** Math.floor(Math.log10(v)), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };

  /* ======================================================
     COVER: ứng dụng → Redis (RAM, 1 luồng) → database
     ====================================================== */
  function cover() {
    const svg = document.getElementById("cover"); if (!svg) return;
    const CL = [42, 80, 118, 156, 194].map(y => [56, y]);
    const R = [390, 118], RR = 48, DB = [690, 118];
    const wires = E("g", {}, svg);
    CL.forEach(([x, y]) => E("path", { d: cubD([x + 16, y, R[0] - RR, R[1]]), class: "wire" }, wires));
    E("path", { d: cubD([R[0] + RR, R[1], DB[0] - 44, DB[1]]), class: "wire dim" }, wires);
    E("text", { x: 56, y: 14, class: "mut mid", text: "ứng dụng" }, svg);
    CL.forEach(([x, y], i) => { E("circle", { cx: x, cy: y, r: 16, class: "f1" }, svg); E("text", { x, y, class: "inv mid b xs", text: "app" + (i + 1) }, svg); });
    const ring = E("circle", { cx: R[0], cy: R[1], r: RR + 10, fill: "none", class: "s2", "stroke-width": 3, "stroke-dasharray": "40 22", "stroke-linecap": "round" }, svg);
    E("circle", { cx: R[0], cy: R[1], r: RR, class: "f2" }, svg);
    E("text", { x: R[0], y: R[1] - 9, class: "inv mid b", text: "Redis" }, svg);
    E("text", { x: R[0], y: R[1] + 11, class: "inv mid xs", text: "RAM · 1 luồng" }, svg);
    E("text", { x: R[0], y: 206, class: "mut mid", text: "vòng lặp sự kiện" }, svg);
    const [dx, dy] = DB;
    E("path", { d: `M${dx - 40},${dy - 34} v68 a40,12 0 0 0 80,0 v-68`, class: "f4" }, svg);
    E("ellipse", { cx: dx, cy: dy - 34, rx: 40, ry: 12, class: "f4", style: "stroke:var(--on-fill);stroke-opacity:.6" }, svg);
    E("text", { x: dx, y: dy + 4, class: "inv mid b sm", text: "Database" }, svg);
    E("text", { x: dx, y: 186, class: "mut mid", text: "đĩa · chậm hơn" }, svg);
    const fly = new Flyers(E("g", {}, svg));
    const stat = E("text", { x: R[0], y: 22, class: "mid sm" }, svg);
    let t = 0, hit = 0, miss = 0, rot = 0;
    loop(svg, dt => {
      t -= dt; rot = (rot + dt * 80) % 360;
      A(ring, { transform: `rotate(${rot.toFixed(1)} ${R[0]} ${R[1]})` });
      if (t <= 0) {
        t = rnd(0.14, 0.34);
        const [x, y] = pick(CL);
        fly.add([x + 16, y, R[0] - RR, R[1]], 0.55, "var(--c1)", () => {
          if (Math.random() < 0.85) { hit++; fly.add([R[0] - RR, R[1], x + 16, y], 0.5, "var(--c3)", null, 4); }
          else {
            miss++;
            fly.add([R[0] + RR, R[1], DB[0] - 44, DB[1]], 0.7, "var(--red)", () =>
              fly.add([DB[0] - 44, DB[1], R[0] + RR, R[1]], 1.1, "var(--c4)", () =>
                fly.add([R[0] - RR, R[1], x + 16, y], 0.5, "var(--c3)", null, 4), 4), 4);
          }
        }, 4);
      }
      A(stat, { text: `cache hit ${hit + miss ? Math.round(100 * hit / (hit + miss)) : 0}% · ${hit} hit, ${miss} miss` });
      fly.step(dt);
    });
  }

  /* ======================================================
     W1: có cache và không có cache
     ====================================================== */
  function cacheSim() {
    const root = document.getElementById("w-cache"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const APP = [100, 150], RD = [380, 62], DBP = [650, 150];
    const CAP = 4000, TDB = 8, TC = 0.5;
    const bg = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let mode, rate, hitp, t = 0, S;
    function calc() {
      const h = mode === "cache" ? hitp / 100 : 0;
      const ldb = rate * (1 - h), rho = ldb / CAP;
      const tdb = rho < 1 ? TDB / (1 - rho) : Infinity;
      const T = mode === "cache" ? TC + (1 - h) * tdb : tdb;
      return { h, ldb, rho, tdb, T };
    }
    const ms = v => v === Infinity ? "∞" : v < 10 ? f1(v, 1) : fmt(v);
    function build() {
      bg.innerHTML = ""; fly.clear();
      S = calc();
      if (mode === "cache") {
        E("path", { d: cubD([APP[0] + 60, APP[1] - 12, RD[0] - 64, RD[1]]), class: "wire" }, bg);
        E("path", { d: cubD([RD[0] + 64, RD[1], DBP[0] - 60, DBP[1] - 12]), class: "wire" }, bg);
        E("rect", { x: RD[0] - 64, y: RD[1] - 28, width: 128, height: 56, rx: 10, class: "f2" }, bg);
        E("text", { x: RD[0], y: RD[1] - 8, class: "inv mid b", text: "Redis" }, bg);
        E("text", { x: RD[0], y: RD[1] + 12, class: "inv mid xs", text: `≈ ${f1(TC)} ms mỗi lượt` }, bg);
      } else {
        E("path", { d: cubD([APP[0] + 60, APP[1], DBP[0] - 60, DBP[1]]), class: "wire" }, bg);
      }
      E("rect", { x: APP[0] - 60, y: APP[1] - 30, width: 120, height: 60, rx: 10, class: "box" }, bg);
      E("rect", { x: APP[0] - 60, y: APP[1] - 30, width: 6, height: 60, rx: 3, class: "f1" }, bg);
      E("text", { x: APP[0], y: APP[1] - 8, class: "mid b sm", text: "Ứng dụng" }, bg);
      E("text", { x: APP[0], y: APP[1] + 12, class: "mid xs mut", text: `${fmt(rate)} request/s` }, bg);
      E("text", { x: DBP[0], y: 252, class: "mid xs mut", text: `tải của DB (sức chịu ${fmt(CAP)} truy vấn/s)` }, bg);
      const { ldb, rho, T } = S;
      out.innerHTML = `<div class="stats"><span>DB phải trả lời <b class="${rho >= 1 ? "r" : "c4"}">${fmt(ldb)}</b> truy vấn/s</span>
        <span>Tải DB <b class="${rho >= 0.8 ? "r" : "c3"}">${rho >= 1 ? "quá tải" : Math.round(rho * 100) + "%"}</b></span>
        <span>Độ trễ trung bình ≈ <b class="${T > 20 ? "r" : "c3"}">${ms(T)} ms</b></span></div>
        <div class="small muted">${rho >= 1
          ? "DB nhận nhiều hơn sức xử lý: hàng đợi dài mãi, request bắt đầu timeout, ứng dụng thử lại làm tải còn nặng hơn. Đây là cách một trang web sập vào giờ cao điểm."
          : mode === "cache"
            ? `Chỉ ${f1((1 - S.h) * 100, 1)}% request (miss) đi tới DB. Thử kéo hit từ 90% lên 99%: tải DB giảm thêm 10 lần dù hit chỉ tăng 9 điểm.`
            : rho > 0.6 ? "DB gần đầy tải: độ trễ tăng vọt theo dạng 1/(1−ρ), không tăng đều. Thêm một chút tải là rơi vào vùng quá tải." : "Tải còn thấp nên DB trả lời nhanh. Hãy kéo thanh tải lên."}</div>`;
    }
    mode = c.seg("mode", v => { mode = v; build(); })();
    rate = c.range("rate", fmt, v => { rate = v; build(); })();
    hitp = c.range("hit", v => v + "%", v => { hitp = v; build(); })();
    build();
    let shake = 0;
    loop(svg, dt => {
      const { h, rho, tdb } = S, over = rho >= 1;
      t -= dt;
      if (t <= 0) {
        t = rnd(0.6, 1.4) * 450 / rate;
        const back = Math.min(2.2, 0.5 * (over ? 4 : tdb / TDB));
        const dbRet = (x2, y2, then) => fly.add([DBP[0] - 60, DBP[1] + 10, x2, y2], back, over && Math.random() < 0.5 ? "var(--red)" : "var(--c4)", then, 4);
        if (mode === "cache") {
          fly.add([APP[0] + 60, APP[1] - 12, RD[0] - 64, RD[1]], 0.45, "var(--c1)", () => {
            if (mode !== "cache") return;
            if (Math.random() < h) fly.add([RD[0] - 64, RD[1] + 10, APP[0] + 60, APP[1] - 2], 0.4, "var(--c3)", null, 4);
            else fly.add([RD[0] + 64, RD[1], DBP[0] - 60, DBP[1] - 12], 0.5, "var(--red)", () => dbRet(RD[0] + 64, RD[1] + 12, () => fly.add([RD[0] - 64, RD[1] + 10, APP[0] + 60, APP[1] - 2], 0.4, "var(--c3)", null, 4)), 4);
          }, 4);
        } else {
          fly.add([APP[0] + 60, APP[1], DBP[0] - 60, DBP[1]], 0.8, "var(--c1)", () => dbRet(APP[0] + 60, APP[1] + 10), 4);
        }
      }
      shake = over ? shake + dt * 40 : 0;
      const sx = over ? Math.sin(shake) * 2 : 0;
      A(ui.get("db", "path", {}), { d: `M${DBP[0] - 58 + sx},${DBP[1] - 34} v68 a58,14 0 0 0 116,0 v-68`, class: over ? "fr" : "f4" });
      A(ui.get("dbt", "ellipse", { rx: 58, ry: 14, style: "stroke:var(--on-fill);stroke-opacity:.6" }), { cx: DBP[0] + sx, cy: DBP[1] - 34, class: over ? "fr" : "f4" });
      A(ui.get("dbl", "text", { class: "inv mid b sm" }), { x: DBP[0] + sx, y: DBP[1] + 4, text: over ? "QUÁ TẢI" : "Database" });
      A(ui.get("dbl2", "text", { class: "inv mid xs" }), { x: DBP[0] + sx, y: DBP[1] + 22, text: over ? "timeout" : `≈ ${ms(tdb)} ms/truy vấn` });
      A(ui.get("gbg", "rect", { x: DBP[0] - 70, y: 216, width: 140, height: 14, rx: 7, class: "box2" }), {});
      A(ui.get("gfg", "rect", { x: DBP[0] - 70, y: 216, height: 14, rx: 7 }), { width: (140 * Math.min(1, rho)).toFixed(1), class: rho >= 0.8 ? "fr" : rho >= 0.6 ? "fg" : "f3" });
      ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     W2: vòng lặp sự kiện một luồng
     ====================================================== */
  function loopSim() {
    const root = document.getElementById("w-loop"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CX = 50, M = [440, 150], MR = 46, QX0 = 200, QX1 = M[0] - MR - 18;
    const IO = 0.10, EX = 0.05, SLOW = 2.6, HX0 = 560, HX1 = 744, HY = 240, HH = 150;
    const bg = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let clients = [], queue = [], cur = null, now = 0, pendingSlow = false, nio, ncl;
    const doneT = [], hist = [];
    function build() {
      bg.innerHTML = "";
      const ys = Array.from({ length: ncl }, (_, i) => ncl === 1 ? 150 : 34 + 232 * i / (ncl - 1));
      clients = ys.map((y, i) => clients[i] ? Object.assign(clients[i], { y }) : { i, y, state: "think", tnext: now + rnd(0, 1), lat: 0, slow: false });
      queue = queue.filter(k => k.i < ncl);
      clients.forEach(k => E("path", { d: cubD([CX + 16, k.y, QX0 - 6, M[1]]), class: "wire dim" }, bg));
      E("line", { x1: QX0 - 6, y1: M[1], x2: M[0] - MR, y2: M[1], class: "wire" }, bg);
      E("text", { x: (QX0 + QX1) / 2, y: M[1] - 26, class: "mid xs mut", text: "socket sẵn sàng (epoll báo)" }, bg);
      E("text", { x: CX, y: 12, class: "mid xs mut", text: "client" }, bg);
      E("circle", { cx: M[0], cy: M[1], r: MR, class: "f2" }, bg);
      E("text", { x: M[0], y: M[1] + MR + 18, class: "mid sm b", text: "luồng chính" }, bg);
      E("line", { x1: HX0, y1: HY, x2: HX1, y2: HY, class: "wire" }, bg);
      E("text", { x: HX0, y: HY - HH - 12, class: "xs mut", text: "độ trễ 30 lệnh gần nhất" }, bg);
      if (nio > 1) for (let j = 0; j < 4; j++) {
        const a = -2.4 + j * 0.42, x = M[0] + Math.cos(a) * 74, y = M[1] + Math.sin(a) * 74;
        E("circle", { cx: x, cy: y, r: 11, class: "f5", "data-io": j }, bg);
        E("text", { x, y, class: "inv mid xs", text: "io" }, bg);
      }
    }
    nio = +c.seg("io", v => { nio = +v; build(); })();
    ncl = c.range("n", null, v => { ncl = v; build(); })();
    c.btn("slow", () => { pendingSlow = true; });
    build();
    loop(svg, dt => {
      now += dt;
      for (const k of clients) if (k.state === "think" && now >= k.tnext) {
        k.state = "fly"; k.slow = pendingSlow; pendingSlow = false;
        fly.add([CX + 16, k.y, QX0 - 6, M[1]], 0.35, k.slow ? "var(--red)" : "var(--c1)", () => { if (k.i >= ncl) return; k.qAt = now; k.state = "queued"; queue.push(k); }, 5);
      }
      if (!cur && queue.length) { const k = queue.shift(); cur = { k, t: 0, dur: (k.slow ? SLOW : EX) + IO / nio }; }
      if (cur) {
        cur.t += dt;
        if (cur.t >= cur.dur) {
          const k = cur.k; cur = null; k.state = "reply"; k.lat = now - k.qAt;
          doneT.push(now); hist.push({ lat: k.lat, slow: k.slow }); if (hist.length > 30) hist.shift();
          fly.add([M[0] - MR, M[1] + 10, CX + 16, k.y], 0.35, "var(--c3)", () => { k.state = "think"; k.tnext = now + rnd(0.2, 0.9); }, 4);
        }
      }
      while (doneT.length && doneT[0] < now - 4) doneT.shift();
      // client + vạch độ trễ
      clients.slice(0, ncl).forEach(k => {
        A(ui.get("c" + k.i, "circle", { r: 14 }), { cx: CX, cy: k.y, class: k.slow && k.state !== "think" ? "fr" : "f1" });
        A(ui.get("ct" + k.i, "text", { class: "inv mid xs b" }), { x: CX, y: k.y, text: "c" + (k.i + 1) });
        const w = Math.min(70, k.lat * 40);
        A(ui.get("cl" + k.i, "rect", { height: 5, rx: 2 }), { x: CX + 20, y: k.y + 10, width: w.toFixed(1), class: k.lat > 1.2 ? "fr" : k.lat > 0.5 ? "fg" : "f3" });
      });
      // hàng đợi
      const QN = Math.floor((QX1 - QX0) / 14);
      queue.slice(0, QN).forEach((k, j) => A(ui.get("q" + k.i, "circle", { r: 5 }), { cx: QX1 - j * 14, cy: M[1], class: k.slow ? "fr" : "f1" }));
      A(ui.get("qn", "text", { class: "xs mut mid" }), { x: (QX0 + QX1) / 2, y: M[1] + 20, text: queue.length ? `${queue.length} client đang chờ` : "" });
      // luồng chính
      const p = cur ? cur.t / cur.dur : 0;
      A(ui.get("arc", "circle", { cx: M[0], cy: M[1], r: MR + 7, fill: "none", "stroke-width": 5, pathLength: 100, transform: `rotate(-90 ${M[0]} ${M[1]})` }),
        { "stroke-dasharray": `${(p * 100).toFixed(1)} 100`, style: `stroke:${cur && cur.k.slow ? "var(--red)" : "var(--c3)"}` });
      A(ui.get("m1", "text", { class: "inv mid b sm" }), { x: M[0], y: M[1] - 8, text: cur ? (cur.k.slow ? "KEYS *" : "GET k") : "epoll_wait" });
      A(ui.get("m2", "text", { class: "inv mid xs" }), { x: M[0], y: M[1] + 12, text: cur ? `của c${cur.k.i + 1}` : "chờ sự kiện" });
      svg.querySelectorAll("[data-io]").forEach(e => e.style.opacity = cur ? (0.5 + 0.5 * Math.abs(Math.sin(now * 9 + +e.dataset.io))).toFixed(2) : ".4");
      // biểu đồ độ trễ
      const bw = (HX1 - HX0) / 30;
      hist.forEach((h, j) => A(ui.get("h" + j, "rect", {}), { x: (HX0 + j * bw + 1).toFixed(1), width: (bw - 2).toFixed(1), y: (HY - Math.min(HH, h.lat * 50)).toFixed(1), height: Math.min(HH, h.lat * 50).toFixed(1), class: h.slow ? "fr" : h.lat > 0.5 ? "fg" : "f3" }));
      ui.sweep(); fly.step(dt);
      const mx = hist.length ? Math.max(...hist.map(h => h.lat)) : 0;
      const txt = `<div class="stats"><span>Lệnh xong trong 4 giây qua <b class="c3">${doneT.length}</b></span><span>Hàng đợi <b class="${queue.length > 3 ? "r" : ""}">${queue.length}</b></span><span>Độ trễ lớn nhất gần đây <b class="${mx > 1.2 ? "r" : "c3"}">${f1(mx, 2)} s</b></span></div>
        <div class="small muted">${cur && cur.k.slow ? "Luồng chính đang quét toàn bộ keyspace. Mọi client khác, kể cả những lệnh GET chỉ cần vài micro giây, đều phải xếp hàng chờ." : nio > 1 ? "I/O thread lo phần đọc socket, phân tích lệnh và ghi trả lời. Luồng chính chỉ còn thực thi lệnh, nên mỗi lượt ngắn hơn. Nhưng lệnh chậm vẫn chặn tất cả." : "Mỗi lượt của luồng chính gồm: đọc socket, phân tích lệnh, thực thi, ghi trả lời. Thời gian thực thi thật của GET rất nhỏ so với phần I/O."}</div>`;
      if (out._t !== txt) { out.innerHTML = txt; out._t = txt; }
    });
  }

  /* ======================================================
     W3: encoding của hash / set / zset
     ====================================================== */
  function encSim() {
    const root = document.getElementById("w-enc"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const LIM = { entries: 128, value: 64, intset: 512 };
    const g = E("g", {}, svg);
    let type, items, enc, why, n;
    const isInt = s => /^-?[1-9][0-9]{0,17}$|^0$/.test(s);
    const hstr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    function reset() { items = []; n = 0; enc = null; why = "Key chưa tồn tại. Thêm phần tử đầu tiên để tạo key."; draw(); }
    function add(kind) {
      n++;
      const long = kind === "long";
      if (type === "hash") {
        const it = { a: "field:" + n, b: long ? "x".repeat(80) : "v" + n };
        items.push(it);
        if (!enc) enc = "listpack";
        if (enc === "listpack") {
          if (items.length > LIM.entries) { enc = "hashtable"; why = `Số field vượt hash-max-listpack-entries = ${LIM.entries} → chuyển sang hashtable.`; }
          else if (it.b.length > LIM.value) { enc = "hashtable"; why = `Một value dài ${it.b.length} byte > hash-max-listpack-value = ${LIM.value} → chuyển sang hashtable.`; }
        }
      } else if (type === "set") {
        let m;
        if (long) m = "u".repeat(80);
        else if (kind === "str") m = "user:" + n;
        else { do m = String(Math.floor(rnd(1, 30000))); while (items.some(x => x.a === m)); }
        if (items.some(x => x.a === m)) { m += ":" + n; }
        items.push({ a: m });
        if (!enc) enc = isInt(m) ? "intset" : m.length <= LIM.value ? "listpack" : "hashtable";
        else if (enc === "intset") {
          if (!isInt(m)) {
            if (items.length <= LIM.entries && m.length <= LIM.value) { enc = "listpack"; why = `"${m.length > 12 ? m.slice(0, 12) + "…" : m}" không phải số nguyên → intset không chứa được, chuyển sang listpack (set còn nhỏ).`; }
            else { enc = "hashtable"; why = "Thêm phần tử không phải số nguyên vào một set đã lớn (hoặc phần tử dài) → chuyển thẳng sang hashtable."; }
          } else if (items.length > LIM.intset) { enc = "hashtable"; why = `Số phần tử vượt set-max-intset-entries = ${LIM.intset} → hashtable.`; }
        } else if (enc === "listpack") {
          if (items.length > LIM.entries) { enc = "hashtable"; why = `Số phần tử vượt set-max-listpack-entries = ${LIM.entries} → hashtable.`; }
          else if (m.length > LIM.value) { enc = "hashtable"; why = `Phần tử dài ${m.length} byte > set-max-listpack-value = ${LIM.value} → hashtable.`; }
        }
      } else {
        const it = { a: long ? "m".repeat(80) : "m" + n, s: Math.round(rnd(0, 1000)), lv: 1 };
        while (Math.random() < 0.25 && it.lv < 32) it.lv++;
        items.push(it);
        if (!enc) enc = it.a.length <= LIM.value ? "listpack" : "skiplist";
        else if (enc === "listpack") {
          if (items.length > LIM.entries) { enc = "skiplist"; why = `Số phần tử vượt zset-max-listpack-entries = ${LIM.entries} → skiplist + dict.`; }
          else if (it.a.length > LIM.value) { enc = "skiplist"; why = `Member dài ${it.a.length} byte > zset-max-listpack-value = ${LIM.value} → skiplist + dict.`; }
        }
      }
      if (n === 1 && why.startsWith("Key chưa")) why = "Key vừa được tạo với encoding gọn nhất có thể.";
    }
    function cells() {
      const L = [];
      if (enc === "intset") {
        const vals = items.map(x => +x.a).sort((a, b) => a - b);
        const big = vals.some(v => v > 32767 || v < -32768);
        L.push({ u: 2, t: big ? "INT32" : "INT16", cls: "f4" }, { u: 2, t: "len " + vals.length, cls: "f4" });
        vals.forEach(v => L.push({ u: 1, t: v, cls: "f3" }));
        return L;
      }
      L.push({ u: 2, t: "tot-bytes", cls: "f4" }, { u: 2, t: "num " + (type === "set" ? items.length : items.length * 2), cls: "f4" });
      if (type === "hash") items.forEach(x => { L.push({ u: 1, t: x.a.replace("field:", "f"), cls: "f1" }); L.push({ u: x.b.length > 8 ? 4 : 1, t: x.b.length > 8 ? x.b.length + " byte" : x.b, cls: "f2" }); });
      else if (type === "set") items.forEach(x => L.push({ u: x.a.length > 16 ? 4 : x.a.length > 6 ? 2 : 1, t: x.a.length > 16 ? x.a.length + " byte" : x.a, cls: isInt(x.a) ? "f3" : "f1" }));
      else [...items].sort((p, q) => p.s - q.s).forEach(x => { L.push({ u: x.a.length > 8 ? 4 : 1, t: x.a.length > 8 ? x.a.length + " byte" : x.a, cls: "f1" }); L.push({ u: 1, t: x.s, cls: "f2" }); });
      L.push({ u: 1, t: "END", cls: "f4" });
      return L;
    }
    function draw() {
      g.innerHTML = "";
      E("text", { x: 20, y: 22, class: "b mono", text: `OBJECT ENCODING k  →  ${enc ? `"${enc}"` : "(nil)"}` }, g);
      if (!enc) { E("text", { x: 380, y: 140, class: "mid mut", text: "(key chưa tồn tại)" }, g); upd(); return; }
      if (enc === "listpack" || enc === "intset") {
        const L = cells(), tot = L.reduce((s, x) => s + x.u, 0);
        const U = tot <= 96 ? 24 : tot <= 240 ? 48 : tot <= 560 ? 96 : 160;
        const uw = 720 / U, rows = Math.ceil(tot / U), rh = Math.min(30, 180 / Math.max(1, rows));
        E("text", { x: 20, y: 46, class: "xs mut", text: enc === "intset" ? "một mảng số nguyên đã sắp xếp, liền nhau trong bộ nhớ (tìm bằng nhị phân)" : "một khối byte liền nhau: header · các entry nối đuôi · byte kết thúc (tìm bằng duyệt tuần tự)" }, g);
        let pos = 0;
        for (const x of L) {
          let u = x.u;
          while (u > 0) {
            const r = Math.floor(pos / U), col = pos % U, take = Math.min(u, U - col);
            const X = 20 + col * uw, Y = 58 + r * (rh + 4);
            E("rect", { x: X.toFixed(1), y: Y.toFixed(1), width: (take * uw - 1.5).toFixed(1), height: rh.toFixed(1), rx: 3, class: x.cls + " cell" }, g);
            if (uw * take >= 26 && rh >= 16 && u === x.u) E("text", { x: (X + take * uw / 2).toFixed(1), y: (Y + rh / 2).toFixed(1), class: "inv mid xs", text: String(x.t).slice(0, Math.max(2, Math.floor(take * uw / 6))) }, g);
            pos += take; u -= take;
          }
        }
      } else if (enc === "hashtable") {
        let size = 4; while (size < items.length) size *= 2;
        const bw = 720 / size, ch = new Array(size).fill(0);
        E("text", { x: 20, y: 46, class: "xs mut", text: `dict: ${size} bucket, ${items.length} phần tử, load factor ${f1(items.length / size, 2)} · mỗi phần tử là một entry riêng có con trỏ next` }, g);
        E("line", { x1: 20, y1: 236, x2: 740, y2: 236, class: "wire" }, g);
        items.forEach(x => { const b = hstr(x.a) & (size - 1); const k = ch[b]++; const hh = 16;
          E("rect", { x: (20 + b * bw + (bw > 6 ? 1 : 0)).toFixed(1), y: 232 - (k + 1) * (hh + 2), width: Math.max(0.8, bw - (bw > 6 ? 2 : 0.3)).toFixed(1), height: hh, rx: bw > 6 ? 2 : 0, class: (type === "hash" ? "f1" : isInt(x.a) ? "f3" : "f1") + (bw > 6 ? " cell" : "") }, g); });
        const mx = Math.max(...ch), empty = ch.filter(v => !v).length;
        E("text", { x: 740, y: 252, class: "xs mut end", text: `chuỗi dài nhất ${mx} · ${empty} bucket trống` }, g);
      } else {
        const L = [...items].sort((p, q) => p.s - q.s), bw = 720 / L.length, maxLv = Math.max(...L.map(x => x.lv));
        E("text", { x: 20, y: 46, class: "xs mut", text: `skiplist sắp theo score (${L.length} nút, tầng cao nhất ${maxLv}) + một dict member → score để ZSCORE là O(1)` }, g);
        E("line", { x1: 20, y1: 236, x2: 740, y2: 236, class: "wire" }, g);
        L.forEach((x, i) => { for (let l = 0; l < x.lv; l++) E("rect", { x: (20 + i * bw + (bw > 6 ? 1 : 0)).toFixed(1), y: 232 - (l + 1) * 22, width: Math.max(0.8, bw - (bw > 6 ? 2 : 0.3)).toFixed(1), height: 20, rx: 2, class: l ? "f4" : "f2" }, g); });
      }
      upd();
    }
    function upd() {
      const cx = { listpack: "Tra cứu O(n) nhưng n nhỏ, dữ liệu liền nhau nên rất hợp cache CPU và tốn ít byte cho mỗi phần tử.", intset: "Chỉ chứa số nguyên, đã sắp xếp: kiểm tra phần tử bằng tìm kiếm nhị phân O(log n), cực tiết kiệm bộ nhớ.", hashtable: "Tra cứu O(1) trung bình, nhưng mỗi phần tử tốn thêm một entry và con trỏ: tốn bộ nhớ hơn listpack nhiều lần.", skiplist: "ZADD, ZRANK, ZRANGE theo score là O(log n). Dict kèm theo cho phép ZSCORE O(1)." };
      out.innerHTML = `<div class="stats"><span>Số phần tử <b>${items.length}</b></span><span>Encoding <b class="${enc === "hashtable" || enc === "skiplist" ? "c2" : "c3"}">${enc || "—"}</b></span></div>
        <div class="small">${why}</div>${enc ? `<div class="small muted">${cx[enc]}</div>` : ""}`;
    }
    const strBtn = c.q('[data-a="str"]');
    type = c.seg("type", v => { type = v; strBtn.style.display = v === "set" ? "" : "none"; reset(); })();
    strBtn.style.display = type === "set" ? "" : "none";
    c.btn("add1", () => { add("short"); draw(); });
    c.btn("add10", () => { for (let i = 0; i < 10; i++) add("short"); draw(); });
    c.btn("add100", () => { for (let i = 0; i < 100; i++) add("short"); draw(); });
    c.btn("long", () => { add("long"); draw(); });
    c.btn("str", () => { add("str"); draw(); });
    c.btn("reset", reset);
    reset();
  }

  /* ======================================================
     W4: tìm kiếm trên skiplist
     ====================================================== */
  function skipSim() {
    const root = document.getElementById("w-skip"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const XH = 36, DX = 46, YB = 214, DY = 30, MAXL = 6, NMAX = 15;
    const g = E("g", {}, svg), ui = new Pool(E("g", {}, svg));
    let p, nodes = [], anim = null, tg, res = null;
    const X = i => XH + (i + 1) * DX, Y = l => YB - l * DY;
    const level = () => { let l = 1; while (Math.random() < p && l < MAXL) l++; return l; };
    const topL = () => Math.max(1, ...nodes.map(n => n.lv));
    const nextAt = (i, l) => { for (let j = i + 1; j < nodes.length; j++) if (nodes[j].lv > l) return j; return -1; };
    function build() {
      const s = new Set(); while (s.size < 12) s.add(Math.floor(rnd(1, 100)));
      nodes = [...s].sort((a, b) => a - b).map(v => ({ v, lv: level() })); anim = null; res = null; draw(); info();
    }
    function draw() {
      g.innerHTML = "";
      const L = topL();
      for (let l = 0; l < L; l++) E("text", { x: 8, y: Y(l), class: "xs mut", "dominant-baseline": "central", text: "L" + (l + 1) }, g);
      for (let l = 0; l < L; l++) {
        let i = -1;
        while (true) {
          const j = nextAt(i, l), x1 = X(i) + 15, x2 = j < 0 ? 748 : X(j) - 15;
          E("line", { x1, y1: Y(l), x2: x2 - 4, y2: Y(l), class: "wire", "data-e": `${i}:${l}` }, g);
          E("path", { d: `M${x2},${Y(l)} l-6,-4 v8z`, class: "fm" }, g);
          if (j < 0) break; i = j;
        }
      }
      E("rect", { x: X(-1) - 15, y: Y(L - 1) - 11, width: 30, height: Y(0) - Y(L - 1) + 22, rx: 4, class: "box2" }, g);
      E("text", { x: X(-1), y: YB + 26, class: "mid xs mut", text: "head" }, g);
      nodes.forEach((n, i) => {
        for (let l = 0; l < n.lv; l++) E("rect", { x: X(i) - 15, y: Y(l) - 11, width: 30, height: 22, rx: 4, class: "f4 cell", "data-n": `${i}:${l}` }, g);
        E("text", { x: X(i), y: YB + 26, class: "mid sm b", text: n.v }, g);
      });
    }
    function search(t) {
      const L = topL(); let x = -1, cmp = 0; const path = [{ x, l: L - 1 }];
      for (let l = L - 1; l >= 0; l--) {
        for (;;) { const j = nextAt(x, l); if (j < 0) break; cmp++; if (nodes[j].v < t) { x = j; path.push({ x, l }); } else break; }
        if (l > 0) path.push({ x, l: l - 1 });
      }
      const j = nextAt(x, 0), found = j >= 0 && nodes[j].v === t;
      if (found) path.push({ x: j, l: 0 });
      const lin = nodes.filter(n => n.v < t).length + (j >= 0 ? 1 : 0);
      return { path, cmp, found, j, lin };
    }
    function find() { res = search(tg); anim = { i: 0, t: 0 }; svg.querySelectorAll(".f2[data-n]").forEach(e => A(e, { class: "f4 cell" })); svg.querySelectorAll(".hot").forEach(e => e.classList.remove("hot")); info(true); }
    function info(running) {
      const tot = nodes.reduce((s, n) => s + n.lv, 0);
      if (!res) { out.innerHTML = `<div class="stats"><span>Số nút <b>${nodes.length}</b></span><span>Tổng con trỏ forward <b>${tot}</b> (trung bình ${f1(tot / Math.max(1, nodes.length), 2)} mỗi nút, lý thuyết 1/(1−p) = ${f1(1 / (1 - p), 2)})</span></div><div class="small muted">Bấm "Tìm" để xem đường đi.</div>`; return; }
      out.innerHTML = `<div class="stats"><span>Tìm <b>${tg}</b>: ${running ? "đang tìm…" : res.found ? '<b class="c3">có</b>' : '<b class="r">không có</b>'}</span><span>So sánh trên skiplist <b class="c2">${res.cmp}</b></span><span>Duyệt tuần tự cần <b>${res.lin}</b></span></div>
        <div class="small muted">Đi từ tầng cao nhất: còn tiến sang phải được (nút kế tiếp nhỏ hơn ${tg}) thì tiến, không thì xuống một tầng. ${!running && !res.found ? `Vị trí ${tg} sẽ được chèn là ngay trước ${res.j >= 0 ? nodes[res.j].v : "cuối danh sách"}.` : ""}</div>`;
    }
    p = +c.seg("p", v => { p = +v; build(); })();
    tg = c.range("tg", null, v => { tg = v; })();
    c.btn("find", find);
    c.btn("rand", () => { tg = pick(nodes).v; const i = c.q('input[data-k="tg"]'); i.value = tg; i.dispatchEvent(new Event("input")); find(); });
    c.btn("ins", () => {
      if (nodes.some(n => n.v === tg)) { res = null; out.innerHTML = `<div class="small">${tg} đã có trong danh sách.</div>`; return; }
      if (nodes.length >= NMAX) nodes.splice(Math.floor(Math.random() * nodes.length), 1);
      nodes.push({ v: tg, lv: level() }); nodes.sort((a, b) => a.v - b.v); res = null; anim = null; draw(); info();
    });
    c.btn("rebuild", build);
    build();
    loop(svg, dt => {
      if (anim && res) {
        anim.t += dt;
        if (anim.t > 0.42) { anim.t = 0; anim.i++; if (anim.i >= res.path.length) { anim = null; info(); } }
        if (anim) {
          for (let k = 0; k <= anim.i; k++) {
            const s = res.path[k];
            const e = s.x >= 0 && svg.querySelector(`[data-n="${s.x}:${s.l}"]`); if (e) A(e, { class: "f2 cell" });
            if (k > 0) { const pr = res.path[k - 1]; if (pr.l === s.l && pr.x !== s.x) { const w = svg.querySelector(`[data-e="${pr.x}:${s.l}"]`); if (w) w.classList.add("hot"); } }
          }
        }
      }
      if (res) {
        const s = res.path[anim ? anim.i : res.path.length - 1];
        A(ui.get("cur", "circle", { r: 20, fill: "none", "stroke-width": 3 }), { cx: X(s.x), cy: Y(s.l), style: `stroke:${!anim && res.found ? "var(--c3)" : !anim ? "var(--red)" : "var(--c2)"}` });
      }
      ui.sweep();
    });
  }

  /* ======================================================
     W5: eviction — LRU thật, LRU xấp xỉ (lấy mẫu), LFU, ngẫu nhiên
     ====================================================== */
  function evictSim() {
    const root = document.getElementById("w-evict"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const K = 2000, WIN = 2000, MINUTE = 4000, EVERY = 250, NPTS = 160, LFU_INIT = 5, LOGF = 10, POOL = 16;
    const X0 = 52, X1 = 744, Y0 = 16, Y1 = 214;
    const cdf = new Float64Array(K); { let s = 0; for (let r = 0; r < K; r++) { s += 1 / (r + 1); cdf[r] = s; } for (let r = 0; r < K; r++) cdf[r] /= s; }
    const perm = Array.from({ length: K }, (_, i) => i);
    const zipf = () => { const u = Math.random(); let lo = 0, hi = K - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < u) lo = m + 1; else hi = m; } return perm[lo]; };
    class Store {
      constructor() { this.m = new Map(); this.keys = []; this.idx = new Map(); }
      add(k, v) { this.idx.set(k, this.keys.length); this.keys.push(k); this.m.set(k, v); }
      del(k) { const i = this.idx.get(k), last = this.keys.pop(); if (last !== k) { this.keys[i] = last; this.idx.set(last, i); } this.idx.delete(k); this.m.delete(k); }
      rand() { return this.keys[Math.floor(Math.random() * this.keys.length)]; }
    }
    const POL = [
      { id: "lru", name: "LRU chính xác", col: "var(--c1)", dash: "5 4" },
      { id: "alru", name: "LRU xấp xỉ (Redis)", col: "var(--c1)" },
      { id: "lfu", name: "LFU (Redis)", col: "var(--c3)" },
      { id: "rnd", name: "Ngẫu nhiên", col: "var(--muted)" },
    ];
    let cap, samples, wl, clock, scanLeft, scanId, sinceScan;
    const lfuDecr = (m, nowMin) => { const per = nowMin - m.ldt; return per > m.c ? 0 : m.c - per; };
    const lfuIncr = cnt => { if (cnt >= 255) return 255; const base = Math.max(0, cnt - LFU_INIT); return Math.random() < 1 / (base * LOGF + 1) ? cnt + 1 : cnt; };
    function poolEvict(P, score) {
      const st = P.st;
      for (let i = 0; i < samples; i++) {
        const k = st.rand(), sc = score(st.m.get(k)), pool = P.pool;
        const at = pool.findIndex(e => e.k === k); if (at >= 0) pool.splice(at, 1);
        if (pool.length >= POOL && sc <= pool[0].sc) continue;
        let j = 0; while (j < pool.length && pool[j].sc < sc) j++;
        pool.splice(j, 0, { k, sc }); if (pool.length > POOL) pool.shift();
      }
      while (P.pool.length) { const e = P.pool.pop(); if (st.m.has(e.k)) { st.del(e.k); return; } }
      st.del(st.rand());
    }
    function reset() {
      POL.forEach(P => { P.st = new Store(); P.ring = new Uint8Array(WIN); P.sum = 0; P.pts = []; P.pool = []; P.lru = new Map(); P.hits = 0; P.reqs = 0; });
      clock = 0; scanLeft = 0; scanId = 0; sinceScan = 0;
    }
    function access(P, k) {
      const nowMin = Math.floor(clock / MINUTE), C = Math.max(1, Math.round(K * cap / 100));
      let hit;
      if (P.id === "lru") {
        hit = P.lru.has(k);
        if (hit) P.lru.delete(k); else if (P.lru.size >= C) P.lru.delete(P.lru.keys().next().value);
        P.lru.set(k, 1);
      } else {
        const st = P.st, m = st.m.get(k); hit = !!m;
        if (hit) {
          if (P.id === "alru") m.t = clock;
          else if (P.id === "lfu") { m.c = lfuIncr(lfuDecr(m, nowMin)); m.ldt = nowMin; }
        } else {
          while (st.keys.length >= C) {
            if (P.id === "rnd") st.del(st.rand());
            else if (P.id === "alru") poolEvict(P, x => clock - x.t);
            else poolEvict(P, x => 255 - lfuDecr(x, nowMin));
          }
          st.add(k, P.id === "lfu" ? { c: LFU_INIT, ldt: nowMin } : { t: clock });
        }
      }
      const r = clock % WIN; P.sum += (hit ? 1 : 0) - P.ring[r]; P.ring[r] = hit ? 1 : 0;
      P.hits += hit ? 1 : 0; P.reqs++;
    }
    function step(nreq) {
      for (let q = 0; q < nreq; q++) {
        let k;
        if (scanLeft > 0) { k = K + (scanId++); scanLeft--; }
        else { k = zipf(); if (wl === "scan" && ++sinceScan >= 5000) { sinceScan = 0; scanLeft = Math.round(K * cap / 100 * 3); } }
        for (const P of POL) access(P, k);
        clock++;
        if (clock % EVERY === 0) for (const P of POL) { P.pts.push(P.sum / Math.min(WIN, clock)); if (P.pts.length > NPTS) P.pts.shift(); }
      }
    }
    const axG = E("g", {}, svg), lines = POL.map(P => E("path", { fill: "none", "stroke-width": 2.4, style: `stroke:${P.col}`, "stroke-dasharray": P.dash || "none" }, svg));
    const sx = i => X0 + (X1 - X0) * i / (NPTS - 1), sy = v => Y1 - (Y1 - Y0) * v;
    for (let k = 0; k <= 4; k++) { const y = sy(k / 4); E("line", { x1: X0, y1: y, x2: X1, y2: y, class: "wire", style: "stroke-opacity:.35" }, axG); E("text", { x: X0 - 8, y: y + 4, class: "end xs mut", text: k * 25 + "%" }, axG); }
    E("text", { x: X0 - 8, y: 6, class: "end xs mut", text: "hit" }, axG);
    E("text", { x: X1, y: Y1 + 16, class: "end xs mut", text: `thời gian → (mỗi điểm là ${EVERY} request, tỷ lệ hit tính trên ${fmt(WIN)} request gần nhất)` }, axG);
    POL.forEach((P, i) => { const x = X0 + 10 + i * 172; E("line", { x1: x, y1: 246, x2: x + 22, y2: 246, "stroke-width": 2.4, style: `stroke:${P.col}`, "stroke-dasharray": P.dash || "none" }, axG); E("text", { x: x + 28, y: 250, class: "sm", text: P.name }, axG); });
    cap = c.range("cap", v => v + "%", v => { cap = v; })();
    samples = c.range("samples", null, v => { samples = v; })();
    wl = c.seg("wl", v => { wl = v; sinceScan = 0; })();
    c.btn("shift", () => { for (let i = K - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; } });
    c.btn("reset", reset);
    reset();
    let tOut = 0;
    loop(svg, dt => {
      step(Math.round(Math.min(dt, 0.05) * 60 * 120));
      POL.forEach((P, i) => A(lines[i], { d: P.pts.map((v, j) => `${j ? "L" : "M"}${sx(j + NPTS - P.pts.length).toFixed(1)},${sy(v).toFixed(1)}`).join(" ") || "M0,0" }));
      tOut -= dt;
      if (tOut <= 0) {
        tOut = 0.3;
        out.innerHTML = `<div class="stats">${POL.map(P => `<span>${P.name} <b style="color:${P.col}">${f1(100 * P.sum / Math.max(1, Math.min(WIN, clock)), 1)}%</b></span>`).join("")}</div>
          <div class="small muted">${fmt(clock)} request · cache chứa ${fmt(Math.round(K * cap / 100))} trên ${fmt(K)} key · ${scanLeft > 0 ? '<b class="r">đang có một đợt quét: hàng loạt key chỉ đọc một lần ùa vào cache</b>' : "truy cập theo phân bố Zipf: vài key rất nóng, phần lớn key nguội"}</div>`;
      }
    });
  }

  /* ======================================================
     W6: BGSAVE — fork và copy-on-write
     ====================================================== */
  function cowSim() {
    const root = document.getElementById("w-cow"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const COLS = 12, ROWS = 5, N = COLS * ROWS, CW = 30, X0 = 40, Y0 = 58, DUR = 9, HUGE = 6;
    const CH = [540, 128], DK = [690, 128];
    const bg = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let pages, forking, prog, peak, rate, thp, tw = 0, runs = 0, msg;
    const px = i => X0 + (i % COLS) * CW, py = i => Y0 + Math.floor(i / COLS) * CW;
    E("text", { x: X0, y: 24, class: "b sm", text: "bộ nhớ của Redis (tiến trình cha) · 60 trang" }, bg);
    E("text", { x: X0, y: 42, class: "xs mut", text: "client vẫn ghi liên tục trong lúc chụp" }, bg);
    E("rect", { x: CH[0] - 70, y: CH[1] - 40, width: 140, height: 80, rx: 10, class: "box" }, bg);
    E("rect", { x: CH[0] - 70, y: CH[1] - 40, width: 6, height: 80, rx: 3, class: "f4" }, bg);
    E("text", { x: CH[0], y: CH[1] - 18, class: "mid b sm", text: "tiến trình con" }, bg);
    E("path", { d: `M${DK[0] - 34},${DK[1] - 26} v52 a34,10 0 0 0 68,0 v-52`, class: "f4" }, bg);
    E("ellipse", { cx: DK[0], cy: DK[1] - 26, rx: 34, ry: 10, class: "f4", style: "stroke:var(--on-fill);stroke-opacity:.6" }, bg);
    E("text", { x: DK[0], y: DK[1] + 6, class: "inv mid xs b", text: "dump.rdb" }, bg);
    E("path", { d: cubD([CH[0] + 70, CH[1], DK[0] - 36, DK[1]]), class: "wire" }, bg);
    function reset() { pages = Array.from({ length: N }, () => ({ copied: false, flash: 0 })); forking = false; prog = 0; peak = 0; msg = "Bấm BGSAVE để fork một tiến trình con chụp dữ liệu xuống đĩa."; fly.clear(); }
    function copied() { return pages.filter(p => p.copied).length; }
    function write(i) {
      const p = pages[i]; p.flash = 1;
      if (!forking || p.copied) return;
      const grp = thp ? Array.from({ length: HUGE }, (_, k) => Math.floor(i / HUGE) * HUGE + k) : [i];
      grp.forEach(j => pages[j].copied = true);
      peak = Math.max(peak, copied());
    }
    rate = c.range("rate", v => v + "/s", v => { rate = v; })();
    thp = c.check("thp", v => { thp = v; })();
    c.btn("save", () => { if (forking) return; pages.forEach(p => p.copied = false); forking = true; prog = 0; peak = 0; runs++; msg = "fork() xong gần như tức thì: con dùng chung mọi trang với cha, chưa trang nào bị chép."; });
    c.btn("reset", reset);
    reset();
    loop(svg, dt => {
      if (rate > 0) {
        tw -= dt;
        if (tw <= 0) {
          tw = rnd(0.5, 1.5) / rate;
          const i = Math.floor(Math.random() * N);
          fly.add([X0 + 180, 4, px(i) + CW / 2 - 1, py(i) + CW / 2 - 1], 0.45, "var(--c1)", () => write(i), 3.5);
        }
      }
      if (forking) {
        prog += dt / DUR;
        if (prog >= 1) { prog = 1; forking = false; msg = `BGSAVE xong. Đỉnh bộ nhớ thêm: ${peak} trang (${Math.round(100 * peak / N)}%). Tiến trình con thoát, các bản sao được giải phóng.`; pages.forEach(p => p.copied = false); }
      }
      const scan = Math.floor(prog * N);
      pages.forEach((p, i) => {
        p.flash = Math.max(0, p.flash - dt * 3);
        A(ui.get("p" + i, "rect", { width: CW - 3, height: CW - 3, rx: 3 }), { x: px(i), y: py(i), class: (p.copied ? "fg" : "f2") + " cell", style: `fill-opacity:${(p.copied ? 1 : 0.55 + 0.45 * p.flash).toFixed(2)}` });
        if (p.copied) A(ui.get("pc" + i, "text", { class: "mid xs inv b" }), { x: px(i) + (CW - 3) / 2, y: py(i) + (CW - 3) / 2, text: "×2" });
        if (forking && i < scan) A(ui.get("ps" + i, "circle", { r: 2.5, class: "f4" }), { cx: px(i) + CW - 8, cy: py(i) + 5 });
      });
      if (forking) {
        A(ui.get("scan", "rect", { width: CW + 1, height: CW + 1, rx: 4, fill: "none", "stroke-width": 2, class: "s4" }), { x: px(Math.min(N - 1, scan)) - 2, y: py(Math.min(N - 1, scan)) - 2 });
        A(ui.get("lnk", "path", { class: "wire dim" }), { d: cubD([X0 + COLS * CW + 4, Y0 + 70, CH[0] - 70, CH[1]]) });
        A(ui.get("lnkt", "text", { class: "xs mut mid" }), { x: (X0 + COLS * CW + CH[0] - 70) / 2 + 2, y: CH[1] + 34, text: "dùng chung trang" });
      }
      A(ui.get("cht", "text", { class: "mid xs mut" }), { x: CH[0], y: CH[1] + 4, text: forking ? `đọc trang ${Math.min(N, scan + 1)}/${N}` : "(chưa chạy)" });
      A(ui.get("pbb", "rect", { x: CH[0] - 54, y: CH[1] + 16, width: 108, height: 8, rx: 4, class: "box2" }), {});
      A(ui.get("pbf", "rect", { x: CH[0] - 54, y: CH[1] + 16, height: 8, rx: 4, class: "f4" }), { width: (108 * prog).toFixed(1) });
      const cp = copied(), bw = COLS * CW - 3;
      A(ui.get("mb", "rect", { x: X0, y: 220, width: bw, height: 12, rx: 6, class: "box2" }), {});
      A(ui.get("mf", "rect", { x: X0, y: 220, height: 12, rx: 6, class: "f2" }), { width: (bw / 2).toFixed(1) });
      A(ui.get("mf2", "rect", { y: 220, height: 12, rx: 0, class: "fg" }), { x: (X0 + bw / 2).toFixed(1), width: (bw / 2 * cp / N).toFixed(1) });
      A(ui.get("mt", "text", { x: X0, y: 250, class: "xs" }), { text: `RAM dùng: ${N} + ${cp} trang = ${f1((N + cp) / N, 2)} × kích thước dữ liệu  (thang đo tới 2×)` });
      ui.sweep(); fly.step(dt);
      const txt = `<div class="stats"><span>Trang đang bị chép <b class="${cp > N / 3 ? "r" : "c2"}">${cp}/${N}</b></span><span>Đỉnh lần chụp này <b>${peak}</b></span><span>Tiến độ dump <b class="c4">${Math.round(prog * 100)}%</b></span></div><div class="small muted">${msg}${thp ? " Huge page đang bật: một lệnh ghi nhỏ cũng buộc chép cả khối lớn." : ""}</div>`;
      if (out._t !== txt) { out.innerHTML = txt; out._t = txt; }
    });
  }

  /* ======================================================
     W7: replication backlog, PSYNC một phần và toàn phần
     ====================================================== */
  function replSim() {
    const root = document.getElementById("w-repl"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), log = evlog(root.querySelector(".evlog")), st = root.querySelector(".stats");
    const MP = [100, 150], RP = [660, 150], RC = [380, 150], RR = 82;
    const bg = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let S, moff, roff, soff, link, rdb, replid, inflight, tw = 0, gen = 0;
    const rid = () => Array.from({ length: 6 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("") + "…";
    function build() {
      bg.innerHTML = "";
      E("rect", { x: MP[0] - 70, y: MP[1] - 44, width: 140, height: 88, rx: 12, class: "f2" }, bg);
      E("text", { x: MP[0], y: MP[1] - 22, class: "inv mid b", text: "Master" }, bg);
      E("rect", { x: RP[0] - 70, y: RP[1] - 44, width: 140, height: 88, rx: 12, class: "f3" }, bg);
      E("text", { x: RP[0], y: RP[1] - 22, class: "inv mid b", text: "Replica" }, bg);
      E("circle", { cx: RC[0], cy: RC[1], r: RR + 18, class: "box2" }, bg);
      E("circle", { cx: RC[0], cy: RC[1], r: RR - 20, class: "box" }, bg);
      E("text", { x: RC[0], y: RC[1] - 8, class: "mid sm b", text: "backlog" }, bg);
      E("text", { x: RC[0], y: RC[1] + 10, class: "mid xs mut", text: `vòng ${S} ô` }, bg);
    }
    function reset() { moff = 0; roff = 0; soff = 0; link = true; rdb = null; replid = rid(); inflight = 0; gen++; fly.clear(); root.querySelector(".evlog").innerHTML = ""; log(`replica kết nối, replid=${replid}`, "info"); build(); }
    function write() { moff++; }
    function send() {
      while (link && !rdb && soff < moff && inflight < 5) {
        const o = ++soff, my = gen; inflight++;
        fly.add([MP[0] + 70, MP[1] - 6, RP[0] - 70, RP[1] - 6], 0.6, "var(--c2)", () => { if (my !== gen) return; inflight--; if (link && o === roff + 1) roff = o; }, 4.5);
      }
    }
    function reconnect() {
      if (link) return; link = true; gen++; inflight = 0;
      const want = roff + 1, first = Math.max(1, moff - S + 1);
      log(`replica → PSYNC ${replid} ${want}`, "info");
      if (want >= first || moff === roff) {
        log(`master → +CONTINUE: gửi ${moff - roff} lệnh còn thiếu từ backlog`, "good"); soff = roff;
      } else {
        log(`master → +FULLRESYNC ${replid} ${moff}: offset ${want} đã bị ghi đè (backlog chỉ còn từ ${first})`, "bad");
        rdb = { off: moff, t: 0 }; const my = gen;
        fly.add([MP[0] + 70, MP[1] + 14, RP[0] - 70, RP[1] + 14], 1.6, "var(--c4)", () => { if (my !== gen) return; rdb.t = 1e-6; log("replica: xoá dữ liệu cũ, nạp file RDB…", "bad"); }, 11);
      }
    }
    S = c.range("s", null, v => { S = v; build(); })();
    const auto = c.check("auto");
    c.btn("write", () => { for (let i = 0; i < 3; i++) write(); });
    c.btn("cut", () => { if (!link) return; link = false; gen++; inflight = 0; soff = roff; log(`✂ mất kết nối ở offset ${roff}`, "bad"); });
    c.btn("reconnect", reconnect);
    c.btn("reset", reset);
    reset();
    loop(svg, dt => {
      if (auto()) { tw -= dt; if (tw <= 0) { tw = 0.35; write(); } }
      if (rdb && rdb.t > 0) { rdb.t += dt / 1.4; if (rdb.t >= 1) { roff = rdb.off; soff = roff; log(`replica nạp xong RDB, offset = ${roff}; tiếp tục nhận luồng lệnh`, "good"); rdb = null; } }
      send();
      const first = Math.max(1, moff - S + 1);
      for (let i = 0; i < S; i++) {
        const a = -Math.PI / 2 + 2 * Math.PI * i / S, x = RC[0] + Math.cos(a) * RR, y = RC[1] + Math.sin(a) * RR;
        let o = moff - ((moff - i) % S + S) % S; if (o < first || o < 1) o = 0;
        const sz = Math.min(26, 2 * Math.PI * RR / S - 4);
        A(ui.get("s" + i, "rect", { rx: 4 }), { x: (x - sz / 2).toFixed(1), y: (y - sz / 2).toFixed(1), width: sz.toFixed(1), height: sz.toFixed(1),
          class: (o === 0 ? "box" : o <= roff ? "f3" : "f2") + " cell", style: o && o <= roff ? "fill-opacity:.45" : "" });
        A(ui.get("st" + i, "text", { class: "mid xs" + (o && o > roff ? " inv" : "") }), { x: x.toFixed(1), y: y.toFixed(1), text: o && sz >= 18 ? o : "" });
      }
      const wa = -Math.PI / 2 + 2 * Math.PI * ((moff + 1) % S) / S;
      A(ui.get("wp", "circle", { r: 5, class: "f2" }), { cx: (RC[0] + Math.cos(wa) * (RR + 26)).toFixed(1), cy: (RC[1] + Math.sin(wa) * (RR + 26)).toFixed(1) });
      A(ui.get("lk", "line", { y1: MP[1] + 56, y2: RP[1] + 56, "stroke-width": 2 }), { x1: MP[0], x2: RP[0], style: link ? "stroke:var(--c3)" : "stroke:var(--red);stroke-dasharray:6 5" });
      A(ui.get("lkt", "text", { class: "mid xs b" }), { x: RC[0], y: MP[1] + 116, text: link ? (rdb ? "đang chuyển RDB" : "kết nối replication") : "✂ mất kết nối", style: link ? "fill:var(--c3)" : "fill:var(--red)" });
      A(ui.get("mo", "text", { class: "inv mid sm mono" }), { x: MP[0], y: MP[1] + 4, text: `offset ${moff}` });
      A(ui.get("mi", "text", { class: "inv mid xs mono" }), { x: MP[0], y: MP[1] + 24, text: `id ${replid}` });
      A(ui.get("ro", "text", { class: "inv mid sm mono" }), { x: RP[0], y: RP[1] + 4, text: rdb ? (rdb.t > 0 ? `nạp RDB ${Math.round(rdb.t * 100)}%` : "chờ RDB…") : `offset ${roff}` });
      A(ui.get("ri", "text", { class: "inv mid xs" }), { x: RP[0], y: RP[1] + 24, text: `lag ${moff - roff} lệnh` });
      ui.sweep(); fly.step(dt);
      const html = `<span>master_repl_offset <b class="c2">${moff}</b></span><span>backlog giữ offset <b>${moff ? first : "—"}…${moff || "—"}</b></span><span>replica offset <b class="c3">${roff}</b></span><span>thiếu <b class="${moff - roff > S ? "r" : ""}">${moff - roff}</b> ${!link ? (moff - roff <= S ? '<span class="small">(vẫn nối lại một phần được)</span>' : '<span class="small" style="color:var(--red)">(vượt backlog: sẽ phải đồng bộ toàn phần)</span>') : ""}</span>`;
      if (st._t !== html) { st.innerHTML = html; st._t = html; }
    });
  }

  /* ======================================================
     W8: Redis Cluster — CRC16 → hash slot → node, MOVED / ASK
     ====================================================== */
  // CRC16-CCITT (XMODEM): đa thức 0x1021, giá trị đầu 0 — đúng như cluster.c / crc16.c của Redis
  function crc16(bytes) {
    let crc = 0;
    for (const b of bytes) {
      crc ^= b << 8;
      for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return crc;
  }
  // keyHashSlot(): nếu có "{...}" không rỗng thì chỉ băm phần bên trong cặp ngoặc đầu tiên
  function hashSlot(key) {
    const b = new TextEncoder().encode(key);
    let part = b, tag = null;
    const s = b.indexOf(123);
    if (s >= 0) { const e = b.indexOf(125, s + 1); if (e > s + 1) { part = b.subarray(s + 1, e); tag = new TextDecoder().decode(part); } }
    const crc = crc16(part);
    return { crc, slot: crc & 16383, tag };
  }
  function slotSim() {
    const root = document.getElementById("w-slot"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout"), log = evlog(root.querySelector(".evlog"), 30);
    const NS_ = 16384, BX0 = 40, BX1 = 720, BY = 34;
    const NODES = [{ n: "A", col: "var(--c1)", x: 250 }, { n: "B", col: "var(--c3)", x: 400 }, { n: "C", col: "var(--c4)", x: 550 }, { n: "D", col: "var(--c5)", x: 700 }];
    const NY = 214, CLP = [70, 132];
    const addr = i => `10.0.0.${i + 1}:6379`;
    const barG = E("g", {}, svg), bg = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    let owner, cmap, mig, busy = false, info;
    const sx = s => BX0 + (BX1 - BX0) * s / NS_;
    function reset() {
      owner = new Uint8Array(NS_);
      for (let s = 0; s < NS_; s++) owner[s] = s <= 5460 ? 0 : s <= 10922 ? 1 : 2;
      cmap = owner.slice(); mig = null; fly.clear(); busy = false;
      root.querySelector(".evlog").innerHTML = ""; drawBar(); calc();
    }
    function drawBar() {
      barG.innerHTML = "";
      let s0 = 0;
      for (let s = 1; s <= NS_; s++) if (s === NS_ || owner[s] !== owner[s0]) {
        E("rect", { x: sx(s0).toFixed(2), y: BY, width: Math.max(1.2, sx(s) - sx(s0)).toFixed(2), height: 18, style: `fill:${NODES[owner[s0]].col}` }, barG);
        if (s - s0 > 1500) E("text", { x: ((sx(s0) + sx(s)) / 2).toFixed(1), y: BY + 9, class: "inv mid xs b", text: `${NODES[owner[s0]].n}: ${s0}–${s - 1}` }, barG);
        s0 = s;
      }
      E("text", { x: BX0, y: BY - 8, class: "xs mut", text: "0" }, barG);
      E("text", { x: BX1, y: BY - 8, class: "xs mut end", text: "16383" }, barG);
      E("text", { x: (BX0 + BX1) / 2, y: BY - 8, class: "xs mut mid", text: "16384 hash slot" }, barG);
    }
    bg.innerHTML = "";
    NODES.forEach((N, i) => {
      E("path", { d: cubD([CLP[0] + 18, CLP[1], N.x - 46, NY]), class: "wire dim" }, bg);
      E("rect", { x: N.x - 46, y: NY - 24, width: 92, height: 48, rx: 10, style: `fill:${N.col}` }, bg);
      E("text", { x: N.x, y: NY - 8, class: "inv mid b sm", text: "node " + N.n }, bg);
      E("text", { x: N.x, y: NY + 10, class: "inv mid xs mono", text: addr(i) }, bg);
    });
    E("circle", { cx: CLP[0], cy: CLP[1], r: 18, class: "f2" }, bg);
    E("text", { x: CLP[0], y: CLP[1], class: "inv mid xs b", text: "client" }, bg);
    const keyIn = c.q('input[data-k="key"]');
    function calc() {
      const key = keyIn.value, h = hashSlot(key);
      const hex = "0x" + h.crc.toString(16).toUpperCase().padStart(4, "0");
      info = { key, ...h };
      out.innerHTML = `<div class="mono">CRC16(${JSON.stringify(h.tag ?? key)}) = ${hex} &nbsp;→&nbsp; ${hex} mod 16384 = <b class="c2">slot ${h.slot}</b> &nbsp;→&nbsp; <b>node ${NODES[owner[h.slot]].n}</b>${mig && mig.slot === h.slot ? " (đang chuyển sang D)" : ""}</div>
        <div class="small muted">${h.tag !== null ? `Key có hash tag <code>{${h.tag}}</code>: chỉ phần trong ngoặc được băm, nên mọi key cùng tag nằm cùng slot và dùng chung được trong MULTI, Lua, MGET.` : key.includes("{") ? "Có dấu { nhưng không có hash tag hợp lệ (ngoặc rỗng hoặc thiếu }), nên cả key được băm." : "Không có hash tag: cả key được băm."}</div>`;
    }
    const moved = h => ((Math.imul(h.crc + 1, 2654435761) >>> 0) % 1000) / 1000 * 0.7 + 0.15;
    function route() {
      const steps = [], { slot } = info;
      let node = cmap[slot];
      for (let hop = 0; hop < 3; hop++) {
        if (mig && mig.slot === slot && node === mig.from) {
          if (mig.p >= moved(info)) { steps.push({ node, rep: `-ASK ${slot} ${addr(3)}`, bad: 1 }); steps.push({ node: 3, pre: "ASKING + ", rep: "\"giá trị\"" }); }
          else steps.push({ node, rep: "\"giá trị\" (key chưa bị chuyển đi)" });
          return steps;
        }
        if (owner[slot] !== node) { steps.push({ node, rep: `-MOVED ${slot} ${addr(owner[slot])}`, bad: 1, fix: owner[slot] }); node = owner[slot]; continue; }
        steps.push({ node, rep: "\"giá trị\"" }); return steps;
      }
      return steps;
    }
    function play(steps, i) {
      if (i >= steps.length) { busy = false; return; }
      const s = steps[i], N = NODES[s.node];
      log(`→ ${N.n}: ${s.pre || ""}GET ${info.key}`, "info");
      fly.add([CLP[0] + 18, CLP[1], N.x - 46, NY], 0.55, "var(--c2)", () => {
        lastRep = { x: N.x, text: s.rep, bad: s.bad, t: 2.2 };
        fly.add([N.x - 46, NY + 6, CLP[0] + 18, CLP[1] + 6], 0.45, s.bad ? "var(--red)" : "var(--c3)", () => {
          log(`← ${N.n}: ${s.rep}`, s.bad ? "bad" : "good");
          if (s.fix !== undefined) { cmap[info.slot] = s.fix; log(`  client cập nhật bảng slot: ${info.slot} → ${NODES[s.fix].n}`, ""); }
          play(steps, i + 1);
        }, 5);
      }, 5);
    }
    let lastRep = null;
    function send() { if (busy) return; calc(); busy = true; play(route(), 0); }
    keyIn.addEventListener("input", calc);
    keyIn.addEventListener("keydown", e => { if (e.key === "Enter") send(); });
    c.btn("send", send);
    c.btn("ex", e => { keyIn.value = e.currentTarget.dataset.v; calc(); send(); });
    c.btn("migrate", () => {
      calc();
      if (mig) return;
      const from = owner[info.slot];
      if (from === 3) { log(`slot ${info.slot} đã thuộc D`, ""); return; }
      mig = { slot: info.slot, from, p: 0 };
      log(`CLUSTER SETSLOT ${info.slot} IMPORTING (trên D), MIGRATING (trên ${NODES[from].n})`, "info");
      calc();
    });
    c.btn("reset", reset);
    reset();
    loop(svg, dt => {
      if (mig) {
        mig.p += dt / 8;
        if (mig.p >= 1) { owner[mig.slot] = 3; log(`MIGRATE xong, CLUSTER SETSLOT ${mig.slot} NODE D: từ giờ slot thuộc D`, "good"); mig = null; drawBar(); calc(); }
      }
      const s = info.slot, x = sx(s);
      A(ui.get("mk", "path", { class: "f2" }), { d: `M${x.toFixed(1)},${BY + 20} l-6,9 h12z` });
      A(ui.get("mkt", "text", { class: "mid xs b" }), { x: Math.max(70, Math.min(690, x)).toFixed(1), y: BY + 40, text: `slot ${s}` });
      A(ui.get("own", "rect", { y: NY - 28, width: 100, height: 56, rx: 12, fill: "none", "stroke-width": 2.5, class: "s2" }), { x: NODES[owner[s]].x - 50 });
      if (mig) {
        A(ui.get("mg", "path", { class: "wire hot", "stroke-width": 3 }), { d: cubD([NODES[mig.from].x + 46, NY - 10, NODES[3].x - 46, NY - 10]) });
        A(ui.get("mgt", "text", { class: "mid xs b", style: "fill:var(--c5)" }), { x: (NODES[mig.from].x + NODES[3].x) / 2, y: NY - 44, text: `MIGRATE slot ${mig.slot}: ${Math.round(mig.p * 100)}% key` });
        A(ui.get("mgb", "rect", { y: NY - 38, height: 5, rx: 2, class: "f5" }), { x: NODES[mig.from].x, width: ((NODES[3].x - NODES[mig.from].x) * mig.p).toFixed(1) });
      }
      if (lastRep) {
        lastRep.t -= dt;
        A(ui.get("rep", "text", { class: "mid xs b mono" }), { x: Math.min(690, lastRep.x), y: NY + 40, text: lastRep.t > 0 ? lastRep.text : "", style: lastRep.bad ? "fill:var(--red)" : "fill:var(--c3)" });
      }
      ui.sweep(); fly.step(dt);
    });
  }

  /* ======================================================
     W9: cache stampede, avalanche và cách chữa
     ====================================================== */
  function stampedeSim() {
    const root = document.getElementById("w-stampede"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const K = 20, TTL = 10, CAP = 100, SPEED = 2.5, WIN = 40, DTS = 0.02, SAMP = 0.1, BETA = 1;
    const X0 = 56, X1 = 744, Y0 = 70, Y1 = 250;
    const axG = E("g", {}, svg), area = E("path", { class: "f4", style: "fill-opacity:.18" }, svg), line = E("path", { fill: "none", "stroke-width": 2.2, style: "stroke:var(--c4)" }, svg);
    const capL = E("line", { x1: X0, x2: X1, class: "dash sr" }, svg), capT = E("text", { x: X1, class: "end xs b", style: "fill:var(--red)", text: "sức chịu của DB" }, svg);
    const ui = new Pool(E("g", {}, svg));
    let mode, jitter, lam, R, now, keys, inflight, series, acc, peak, nq, nreq, nwait;
    const ttl = () => TTL * (jitter ? 1 + rnd(-0.2, 0.2) : 1);
    function reset() {
      now = 0; acc = 0; peak = 0; nq = 0; nreq = 0; nwait = 0; inflight = []; series = [];
      keys = Array.from({ length: K }, () => ({ has: true, exp: ttl(), lock: false, delta: R, busy: 0 }));
    }
    function start(i) { const k = keys[i]; k.busy++; inflight.push({ i, end: now + R }); nq++; }
    function sim(h) {
      now += h;
      inflight = inflight.filter(q => {
        if (q.end > now) return true;
        const k = keys[q.i]; k.has = true; k.exp = now + ttl(); k.delta = R; k.lock = false; k.busy = Math.max(0, k.busy - 1); return false;
      });
      let n = lam * h; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
      for (let r = 0; r < n; r++) {
        nreq++;
        const i = Math.floor(Math.random() * K), k = keys[i];
        if (k.has && now < k.exp) {
          if (mode === "xfetch" && now - k.delta * BETA * Math.log(Math.random()) >= k.exp) start(i);
          continue;
        }
        if (mode === "lock") { if (!k.lock) { k.lock = true; start(i); } else nwait++; }
        else start(i);
      }
      peak = Math.max(peak, inflight.length);
      acc += h; if (acc >= SAMP) { acc -= SAMP; series.push(inflight.length); if (series.length > WIN / SAMP) series.shift(); }
    }
    mode = c.seg("mode", v => { mode = v; })();
    jitter = c.check("jitter", v => { jitter = v; })();
    lam = c.range("lam", v => fmt(v) + "/s", v => { lam = v; })();
    R = c.range("r", v => f1(v, 1) + " s", v => { R = v; })();
    c.btn("flush", () => keys.forEach(k => { k.has = false; k.lock = false; }));
    c.btn("reset", reset);
    reset();
    const KW = (X1 - X0) / K;
    E("text", { x: X0 - 6, y: 30, class: "end xs mut", text: "20 key" }, axG);
    E("text", { x: X0 - 6, y: 44, class: "end xs mut", text: "nóng" }, axG);
    let tOut = 0;
    loop(svg, dt => {
      let h = dt * SPEED; while (h > 1e-9) { const s = Math.min(DTS, h); sim(s); h -= s; }
      // dải 20 key: thanh còn lại của TTL
      keys.forEach((k, i) => {
        const x = X0 + i * KW, fresh = k.has && now < k.exp, frac = fresh ? Math.min(1, (k.exp - now) / (TTL * 1.2)) : 0;
        A(ui.get("kb" + i, "rect", { y: 22, height: 26, rx: 4, class: "box2" }), { x: (x + 2).toFixed(1), width: (KW - 4).toFixed(1) });
        A(ui.get("kf" + i, "rect", { rx: 3 }), { x: (x + 2).toFixed(1), y: (48 - 26 * frac).toFixed(1), width: (KW - 4).toFixed(1), height: (26 * frac).toFixed(1), class: k.busy ? "fg" : "f3" });
        A(ui.get("kx" + i, "text", { class: "mid xs b" }), { x: (x + KW / 2).toFixed(1), y: 35, text: k.busy ? k.busy : fresh ? "" : "✕", style: k.busy ? "fill:var(--ink)" : "fill:var(--red)" });
      });
      const ymax = nice(Math.max(CAP * 1.6, ...series) * 1.05);
      const sy = v => Y1 - (Y1 - Y0) * v / ymax, sx = j => X1 - (series.length - 1 - j) * (X1 - X0) / (WIN / SAMP - 1);
      axG.querySelectorAll(".ax").forEach(e => e.remove());
      for (let k = 0; k <= 4; k++) { const v = ymax * k / 4; E("line", { x1: X0, y1: sy(v), x2: X1, y2: sy(v), class: "wire ax", style: "stroke-opacity:.3" }, axG); E("text", { x: X0 - 6, y: sy(v) + 4, class: "end xs mut ax", text: fmt(v) }, axG); }
      E("text", { x: X0, y: Y0 - 6, class: "xs mut ax", text: "truy vấn đang chạy trên DB · 40 giây gần nhất" }, axG);
      const d = series.map((v, j) => `${j ? "L" : "M"}${sx(j).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
      A(line, { d: d || "M0,0" }); A(area, { d: d ? d + ` L${sx(series.length - 1).toFixed(1)},${Y1} L${sx(0).toFixed(1)},${Y1} Z` : "M0,0" });
      A(capL, { y1: sy(CAP), y2: sy(CAP) }); A(capT, { y: sy(CAP) - 5 });
      ui.sweep();
      tOut -= dt;
      if (tOut <= 0) {
        tOut = 0.25;
        out.innerHTML = `<div class="stats"><span>Request <b>${fmt(nreq)}</b></span><span>Truy vấn DB <b class="c4">${fmt(nq)}</b> (${f1(1000 * nq / Math.max(1, nreq), 1)} trên 1000 request)</span><span>Đỉnh truy vấn đồng thời <b class="${peak > CAP ? "r" : "c3"}">${fmt(peak)}</b></span>${mode === "lock" ? `<span>Request phải chờ khoá <b>${fmt(nwait)}</b></span>` : ""}</div>
          <div class="small muted">${mode === "none" ? `Khi một key hết hạn, mọi request tới key đó trong ${f1(R, 1)} s tính lại đều thấy miss và cùng hỏi DB.${jitter ? "" : " Cả 20 key lại cùng TTL nên hết hạn cùng lúc: tuyết lở."}` : mode === "lock" ? "Chỉ request đầu tiên giành được khoá (SET NX) mới hỏi DB; các request khác chờ rồi đọc lại, hoặc trả giá trị cũ." : "Mỗi request tự tung đồng xu: key càng gần hết hạn thì xác suất tính lại sớm càng cao, nên thường chỉ một request tính lại trước khi key kịp hết hạn."}</div>`;
      }
    });
  }

  /* ======================================================
     W10: pipelining
     ====================================================== */
  function pipeSim() {
    const root = document.getElementById("w-pipe"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CL = [80, 110], SV = [680, 110], OW = 0.7, PROC = 0.06, SCMD = 0.005;
    const bg = E("g", {}, svg), ui = new Pool(E("g", {}, svg)), fly = new Flyers(E("g", {}, svg));
    E("line", { x1: CL[0] + 40, y1: CL[1] - 12, x2: SV[0] - 40, y2: SV[1] - 12, class: "wire dim" }, bg);
    E("line", { x1: CL[0] + 40, y1: CL[1] + 12, x2: SV[0] - 40, y2: SV[1] + 12, class: "wire dim" }, bg);
    E("rect", { x: CL[0] - 40, y: CL[1] - 30, width: 80, height: 60, rx: 10, class: "f1" }, bg);
    E("text", { x: CL[0], y: CL[1], class: "inv mid b sm", text: "client" }, bg);
    const svR = E("rect", { x: SV[0] - 40, y: SV[1] - 30, width: 80, height: 60, rx: 10, class: "f2" }, bg);
    E("text", { x: SV[0], y: SV[1], class: "inv mid b sm", text: "Redis" }, bg);
    E("text", { x: 380, y: CL[1] - 22, class: "mid xs mut", text: "lệnh →" }, bg);
    E("text", { x: 380, y: CL[1] + 30, class: "mid xs mut", text: "← trả lời" }, bg);
    let mode, N, rtt, timers = [], vt = 0, sent = 0, got = 0, flash = 0, run = 0, finishedAt = -1;
    const after = (d, fn) => timers.push({ t: vt + d, fn, run });
    function restart() {
      run++; timers = []; fly.clear(); sent = 0; got = 0; vt = 0; finishedAt = -1;
      if (mode === "seq") seqStep(); else for (let i = 0; i < N; i++) after(i * 0.07, () => req(true));
      calc();
    }
    function req(pipe) {
      const my = run; sent++;
      fly.add([CL[0] + 40, CL[1] - 12, SV[0] - 40, SV[1] - 12], OW, "var(--c1)", () => {
        if (my !== run) return; flash = 1;
        after(PROC, () => fly.add([SV[0] - 40, SV[1] + 12, CL[0] + 40, CL[1] + 12], OW, "var(--c3)", () => {
          if (my !== run) return; got++;
          if (got >= N) { finishedAt = vt; after(1.6, restart); } else if (!pipe) seqStep();
        }, 4.5));
      }, 4.5);
    }
    function seqStep() { req(false); }
    function calc() {
      const r = rtt, s = SCMD, tSeq = N * (r + s), tPipe = r + N * s;
      const W = 560, mx = Math.max(tSeq, tPipe);
      bg.querySelectorAll(".bar").forEach(e => e.remove());
      [["tuần tự", tSeq, "f1"], ["pipeline", tPipe, "f3"]].forEach(([lab, v, cls], i) => {
        const y = 196 + i * 26;
        E("text", { x: 150, y: y + 9, class: "end sm bar", text: lab }, bg);
        E("rect", { x: 160, y, width: Math.max(2, W * v / mx).toFixed(1), height: 18, rx: 4, class: cls + " bar" }, bg);
        E("text", { x: 168 + Math.max(2, W * v / mx), y: y + 9, class: "sm b bar", "dominant-baseline": "central", text: f1(v, v < 1 ? 3 : 1) + " ms" }, bg);
      });
      out.innerHTML = `<div class="stats"><span>Tuần tự: N × (RTT + s) = <b class="c1">${f1(tSeq, 3)} ms</b></span><span>Pipeline: RTT + N × s ≈ <b class="c3">${f1(tPipe, 3)} ms</b></span><span>Nhanh hơn <b>${f1(tSeq / tPipe, 1)}×</b></span></div>
        <div class="small muted">Giả định mỗi lệnh tốn s = 5 µs xử lý ở server (con số minh hoạ). ${r >= 1 ? "Khi RTT lớn, gần như toàn bộ thời gian là chờ mạng: pipeline gom N lượt đi về thành một." : "Ngay cả khi RTT nhỏ, chạy tuần tự còn tốn một cặp lời gọi read()/write() cho mỗi lệnh ở cả hai phía, pipeline gộp chúng lại nên thực tế còn lợi hơn công thức."}</div>`;
    }
    mode = c.seg("mode", v => { mode = v; restart(); })();
    N = c.range("n", null, v => { N = v; restart(); })();
    rtt = +c.select("rtt", v => { rtt = +v; calc(); })();
    restart();
    loop(svg, dt => {
      vt += dt;
      const due = timers.filter(t => t.t <= vt && t.run === run); timers = timers.filter(t => t.t > vt && t.run === run);
      due.forEach(t => t.fn());
      flash = Math.max(0, flash - dt * 6);
      A(svR, { style: `filter:brightness(${(1 + flash * 0.35).toFixed(2)})` });
      A(ui.get("cnt", "text", { x: 380, y: 160, class: "mid sm" }), { text: `đã gửi ${sent}/${N} · đã nhận ${got}/${N}${finishedAt >= 0 ? ` · xong sau ${got ? (mode === "seq" ? N : 1) : 0} lượt đi về` : ""}` });
      ui.sweep(); fly.step(dt);
    });
  }

  function init() {
    if (typeof MML !== "undefined") MML.init();
    [cover, cacheSim, loopSim, encSim, skipSim, evictSim, cowSim, replSim, slotSim, stampedeSim, pipeSim]
      .forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
