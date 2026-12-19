/* ==========================================================
   Golang — các mô phỏng của bài
   Mọi hình là SVG vẽ bằng biến màu CSS của theme, nên tự đổi màu theo
   giao diện Sáng / Tối. Hoạt hình chỉ chạy khi khung đang hiện
   trên màn hình (IntersectionObserver).
   ========================================================== */
(() => {
  "use strict";
  const { NS, REDUCE, E, A, Pool, loop, approach, ease, cubD, cubP, fmt, rnd, pick, PAL, Flyers, ctl, evlog } = Kit;
  const C = { g: "var(--c3)", p: "var(--c1)", m: "var(--c4)", ch: "var(--c2)", red: "var(--red)" };
  // một goroutine vẽ bằng <g> gồm hình tròn + số
  function gDot(pool, key, r = 8) {
    const e = pool.get(key, "g");
    if (!e.firstChild) { E("circle", { r, class: "f3" }, e); E("text", { class: "xs mid inv b" }, e); }
    return e;
  }

  /* ======================================================
     Hình bìa: go f() sinh goroutine → hàng đợi của P → chạy trên M
     ====================================================== */
  function cover() {
    const svg = document.getElementById("cover"); if (!svg) return;
    const ROWS = [45, 115, 185];
    E("rect", { x: 22, y: 92, width: 92, height: 46, rx: 10, class: "box" }, svg);
    E("text", { x: 68, y: 115, class: "mid b mono", text: "go f()" }, svg);
    E("text", { x: 300, y: 14, class: "mid mut", text: "hàng chờ trước mỗi quầy" }, svg);
    ROWS.forEach((y, i) => {
      E("path", { d: cubD([114, 115, 170, y]), class: "wire dim" }, svg);
      E("line", { x1: 170, y1: y, x2: 430, y2: y, class: "wire dim" }, svg);
      E("rect", { x: 440, y: y - 23, width: 90, height: 46, rx: 10, class: "box s1", style: "stroke-width:2" }, svg);
      E("text", { x: 452, y: y - 9, class: "sm b", style: "fill:var(--c1)", text: "P" + i }, svg);
      E("line", { x1: 530, y1: y, x2: 560, y2: y, class: "wire" }, svg);
      E("rect", { x: 560, y: y - 17, width: 92, height: 34, rx: 8, class: "f4 soft s4", style: "stroke-width:1.5" }, svg);
      E("text", { x: 606, y: y, class: "mid sm b", text: "M" + i + " · máy" }, svg);
    });
    E("text", { x: 730, y: 115, class: "mid mut", text: "xong ✓" }, svg);
    const pool = new Pool(E("g", null, svg));
    const P = ROWS.map(y => ({ y, q: [], run: null }));
    let gs = [], n = 0, spawnT = 0;
    loop(svg, dt => {
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnT = rnd(0.18, 0.4);
        const p = P.reduce((a, b) => (a.q.length + !!a.run <= b.q.length + !!b.run ? a : b));
        if (p.q.length < 9) { const g = { id: ++n, x: 114, y: 115, a: 1, work: rnd(0.9, 1.9) }; gs.push(g); p.q.push(g); }
      }
      P.forEach(p => {
        if (p.run) { p.run.work -= dt; if (p.run.work <= 0) { p.run.out = true; p.run = null; } }
        if (!p.run && p.q.length) p.run = p.q.shift();
        p.q.forEach((g, j) => { g.tx = 410 - j * 26; g.ty = p.y; });
        if (p.run) { p.run.tx = 498; p.run.ty = p.y; }
      });
      gs.forEach(g => {
        if (g.out) { g.tx = 760; g.ty = 115; g.a = approach(g.a, 0, dt, 2.2); }
        g.x = approach(g.x, g.tx, dt, g.out ? 2.5 : 7); g.y = approach(g.y, g.ty, dt, g.out ? 2.5 : 7);
        const e = gDot(pool, g.id, 8);
        A(e, { transform: `translate(${g.x.toFixed(1)},${g.y.toFixed(1)})`, opacity: g.a.toFixed(2) });
        A(e.lastChild, { text: g.id % 100 });
      });
      gs = gs.filter(g => g.a > 0.05);
      pool.sweep();
    });
  }

  /* ======================================================
     Mục 2: 8 request, chạy lần lượt hay đồng thời (biểu đồ Gantt)
     ====================================================== */
  function cafe() {
    const root = document.getElementById("w-cafe"); if (!root) return;
    const svg = root.querySelector("svg"), out = root.querySelector(".readout"), c = ctl(root);
    const N = 8, X0 = 100, SC = 10, Y0 = 34, RH = 26, UNIT = 10; // 1 đơn vị = 10 ms
    const bg = E("g", null, svg), fg = E("g", null, svg), pool = new Pool(fg);
    for (let i = 0; i < N; i++) {
      E("text", { x: X0 - 12, y: Y0 + i * RH + 11, class: "end sm", text: "request " + (i + 1) }, bg);
      E("line", { x1: X0, y1: Y0 + i * RH + 23, x2: X0 + 640, y2: Y0 + i * RH + 23, class: "wire dim" }, bg);
    }
    const AY = Y0 + N * RH + 6;
    E("line", { x1: X0, y1: AY, x2: X0 + 640, y2: AY, class: "wire" }, bg);
    for (let u = 0; u <= 64; u += 8) {
      E("line", { x1: X0 + u * SC, y1: AY, x2: X0 + u * SC, y2: AY + 5, class: "wire" }, bg);
      E("text", { x: X0 + u * SC, y: AY + 17, class: "mid xs mut", text: u * UNIT + " ms" }, bg);
    }
    E("rect", { x: X0, y: 6, width: 14, height: 12, rx: 3, class: "f2" }, bg);
    E("text", { x: X0 + 20, y: 13, class: "sm", style: "dominant-baseline:central", text: "dùng CPU" }, bg);
    E("rect", { x: X0 + 110, y: 6, width: 14, height: 12, rx: 3, class: "f1 soft s1 dash" }, bg);
    E("text", { x: X0 + 130, y: 13, class: "sm", style: "dominant-baseline:central", text: "chờ Redis / database (CPU rảnh)" }, bg);

    let kind, mode, cores, bars = [], fin = [], total = 0, T = 0;
    function simulate() {
      const segs = () => kind === "io" ? [["c", 1], ["w", 6], ["c", 1]] : [["c", 8]];
      const R = Array.from({ length: N }, (_, i) => ({ i, s: segs().map(x => [...x]), k: 0, last: -1, cells: [], done: -1 }));
      if (mode === "seq") {
        let t = 0;
        R.forEach(r => { r.s.forEach(([ty, d]) => { for (let u = 0; u < d; u++) r.cells.push([t++, ty]); }); r.done = t; });
        total = t;
      } else {
        let t = 0;
        while (R.some(r => r.done < 0) && t < 500) {
          const ready = R.filter(r => r.done < 0 && r.s[r.k][0] === "c").sort((a, b) => a.last - b.last || a.i - b.i).slice(0, cores);
          const waiting = R.filter(r => r.done < 0 && r.s[r.k][0] === "w");
          [...ready, ...waiting].forEach(r => {
            r.cells.push([t, r.s[r.k][0]]); if (r.s[r.k][0] === "c") r.last = t;
            if (--r.s[r.k][1] === 0) { r.k++; if (r.k >= r.s.length) r.done = t + 1; }
          });
          t++;
        }
        total = t;
      }
      // gộp các ô liền nhau cùng loại thành một thanh
      bars = [];
      R.forEach(r => r.cells.forEach(([t, ty]) => {
        const b = bars[bars.length - 1];
        if (b && b.r === r.i && b.ty === ty && b.t1 === t) b.t1++; else bars.push({ r: r.i, ty, t0: t, t1: t + 1 });
      }));
      fin = R.map(r => r.done);
      T = 0;
    }
    function text() {
      const seqT = 64, x = seqT / total;
      let msg;
      if (mode === "seq") msg = kind === "io"
        ? "Mỗi request chỉ dùng CPU 20 ms, còn 60 ms ngồi chờ. Chạy lần lượt nên trong lúc chờ, CPU không làm gì cả." + (cores > 1 ? " Thêm nhân CPU cũng vô ích vì lúc nào cũng chỉ có một việc." : "")
        : "Việc nào cũng cần CPU liên tục 80 ms." + (cores > 1 ? " Chạy lần lượt thì chỉ dùng được 1 nhân, các nhân còn lại bỏ không." : "");
      else if (kind === "io") msg = `Lúc một request chờ Redis, CPU làm request khác. Thời gian chờ của 8 request chồng lên nhau, nên nhanh hơn <b class="c3">${x.toFixed(1)} lần</b>` + (cores === 1 ? " dù chỉ có 1 nhân. Đây là <b>đồng thời</b>: một bộ não làm xen kẽ nhiều việc." : ". Thêm nhân giúp thêm một chút, vì nút nghẽn bây giờ là thời gian chờ chứ không phải CPU.");
      else msg = cores === 1
        ? "Không nhanh hơn chút nào: chỉ có 1 nhân, các goroutine chỉ thay phiên nhau dùng nó. Tệ hơn, request nào cũng xong muộn vì phải chia CPU. <b>Đồng thời không phải là song song.</b>"
        : `Nhanh hơn <b class="c3">${x.toFixed(1)} lần</b> nhờ ${cores} goroutine chạy <b>song song</b> thật trên ${cores} nhân. Với việc tính toán, chỉ thêm nhân CPU mới giúp.`;
      out.innerHTML = `Tổng thời gian: <b class="c2">${total * UNIT} ms</b> (lần lượt: ${seqT * UNIT} ms) · request đầu tiên xong lúc <b>${Math.min(...fin) * UNIT} ms</b><br><span class="small">${msg}</span>`;
    }
    const redo = () => { simulate(); text(); };
    kind = c.seg("kind", v => { kind = v; redo(); })();
    mode = c.seg("mode", v => { mode = v; redo(); })();
    cores = c.range("cores", null, v => { cores = v; redo(); })();
    c.btn("replay", () => { T = 0; });
    redo();
    loop(svg, dt => {
      T = Math.min(total + 4, T + dt * 22);
      bars.forEach((b, k) => {
        const w = Math.max(0, Math.min(b.t1, T) - b.t0) * SC;
        const e = pool.get("b" + k, "rect", { rx: 3 });
        A(e, { x: X0 + b.t0 * SC, y: Y0 + b.r * RH + 2, width: w.toFixed(1), height: 18, class: b.ty === "c" ? "f2" : "f1 soft s1 dash" });
      });
      fin.forEach((f, i) => A(pool.get("f" + i, "text", { class: "sm b", style: "fill:var(--c3)" }),
        { x: X0 + f * SC + 6, y: Y0 + i * RH + 15, text: T >= f ? "✓" : "" }));
      A(pool.get("cur", "line", { class: "wire", style: "stroke:var(--ink);stroke-opacity:.5" }),
        { x1: X0 + Math.min(T, total) * SC, x2: X0 + Math.min(T, total) * SC, y1: Y0 - 4, y2: AY });
      pool.sweep();
    });
  }

  /* ======================================================
     Mục 4: bộ lập lịch G-M-P
     ====================================================== */
  function gmp() {
    const root = document.getElementById("w-gmp"); if (!root) return;
    const svg = root.querySelector("svg"), out = root.querySelector(".readout"), c = ctl(root);
    const log = evlog(root.querySelector(".evlog"));
    const SLICE = 2.4, SYS = 3.6;
    const stat = E("g", null, svg), dyn = E("g", null, svg), pool = new Pool(dyn);
    let n, P, Ms, gs, glob, idle, gid, mid, done, steal = true;
    const cxOf = i => 380 + (i - (n - 1) / 2) * 185;

    function reset() {
      n = c.q('input[data-k="procs"]') ? +c.q('input[data-k="procs"]').value : 3;
      stat.innerHTML = ""; pool.sweep();
      gs = []; glob = []; idle = []; gid = 0; mid = 0; done = 0;
      E("text", { x: 20, y: 38, class: "sm b", text: "Hàng chung" }, stat);
      E("rect", { x: 128, y: 22, width: 620, height: 30, rx: 8, class: "box2" }, stat);
      E("text", { x: 20, y: 268, class: "sm b", style: "fill:var(--red)", text: "Máy kẹt, chờ hệ điều hành" }, stat);
      E("line", { x1: 20, y1: 254, x2: 740, y2: 254, class: "wire dim" }, stat);
      P = []; Ms = [];
      for (let i = 0; i < n; i++) {
        const cx = cxOf(i);
        E("text", { x: cx - 76, y: 84, class: "xs mut", text: "hàng chờ của quầy P" + i }, stat);
        E("rect", { x: cx - 78, y: 92, width: 156, height: 26, rx: 7, class: "box2" }, stat);
        E("rect", { x: cx - 78, y: 130, width: 156, height: 44, rx: 10, class: "box s1", style: "stroke-width:2" }, stat);
        E("text", { x: cx - 66, y: 152, class: "b", style: "fill:var(--c1);dominant-baseline:central", text: "P" + i }, stat);
        E("line", { x1: cx, y1: 174, x2: cx, y2: 204, class: "wire" }, stat);
        const m = { id: mid++, p: i, x: cx - 46, y: 204, g: null, t: 0 };
        Ms.push(m);
        P.push({ i, cx, q: [], run: null, m, tick: 0, idleT: 0 });
      }
      root.querySelector(".evlog").innerHTML = "";
      log(`${n} quầy (GOMAXPROCS=${n}), mỗi quầy có một máy M.`, "info");
    }
    function mkG(p) { const g = { id: ++gid, work: rnd(1.0, 3.2), ran: 0, st: "local", x: p.cx + 44, y: 152, a: 1 }; gs.push(g); return g; }
    function spawn() {
      const p = P[0];
      for (let k = 0; k < 8; k++) p.q.push(mkG(p));
      log(`go f() × 8 ở quầy P0 → 8 nhân viên mới xếp vào hàng của P0.`, "info");
    }
    function syscall() {
      const cand = P.filter(p => p.run);
      if (!cand.length) { log("Chưa có nhân viên nào đang làm việc để bị kẹt.", "bad"); return; }
      const p = pick(cand), g = p.run, m = p.m;
      g.st = "sys"; m.p = null; m.g = g; m.t = SYS; p.run = null;
      let nm;
      if (idle.length) { nm = idle.pop(); nm.p = p.i; log(`G${g.id} phải chờ hệ điều hành (syscall) → máy M${m.id} kẹt theo. Quầy P${p.i} lấy máy rảnh M${nm.id} để làm tiếp.`, "bad"); }
      else { nm = { id: mid++, p: p.i, x: p.cx - 46, y: 330, g: null, t: 0 }; Ms.push(nm); log(`G${g.id} phải chờ hệ điều hành (syscall) → máy M${m.id} kẹt theo. Không có máy rảnh, xin thêm máy mới M${nm.id} cho quầy P${p.i}.`, "bad"); }
      p.m = nm;
    }
    function findWork(p) {
      p.tick++;
      if (p.tick % 61 === 0 && glob.length) return glob.shift();
      if (p.q.length) return p.q.shift();
      if (glob.length) {
        const k = Math.min(glob.length, Math.floor(glob.length / n) + 1);
        const got = glob.splice(0, k);
        got.slice(1).forEach(g => { g.st = "local"; p.q.push(g); });
        log(`Quầy P${p.i} hết người → gọi ${k} người từ hàng chung.`);
        return got[0];
      }
      if (!steal) return null;
      p.idleT += 1 / 60;
      if (p.idleT < 0.35) return null;
      const victims = P.filter(o => o !== p && o.q.length > 0);
      if (!victims.length) return null;
      const v = pick(victims), k = Math.ceil(v.q.length / 2), got = v.q.splice(0, k);
      got.forEach(g => p.q.push(g));
      log(`Quầy P${p.i} rảnh → xin ${k} người (một nửa) từ hàng của P${v.i}.`, "good");
      return p.q.shift();
    }
    function step(dt) {
      for (const p of P) {
        const g = p.run;
        if (g) {
          g.work -= dt; g.ran += dt;
          if (g.work <= 0) { g.st = "done"; p.run = null; done++; }
          else if (g.ran >= SLICE && (p.q.length || glob.length)) {
            g.st = "global"; glob.push(g); p.run = null;
            log(`G${g.id} làm liền quá lâu → mời ra hàng chung, nhường máy cho người khác.`);
          }
        }
        if (!p.run) {
          const w = findWork(p);
          if (w) { w.st = "run"; w.ran = 0; p.run = w; p.idleT = 0; }
        } else p.idleT = 0;
      }
      for (const m of Ms) if (m.g) {
        m.t -= dt;
        if (m.t <= 0) {
          const g = m.g; g.st = "global"; glob.push(g); m.g = null; idle.push(m);
          log(`G${g.id} xong việc với hệ điều hành → ra hàng chung. Máy M${m.id} không còn quầy nên tạm tắt.`, "info");
        }
      }
    }
    function draw(dt) {
      const blocked = Ms.filter(m => m.g);
      blocked.forEach((m, k) => { m.tx = 140 + k * 120; m.ty = 282; });
      P.forEach(p => { p.m.tx = p.cx - 46; p.m.ty = 204; });
      idle.forEach(m => { m.tx = 700; m.ty = 330; });
      for (const m of Ms) {
        m.x = approach(m.x, m.tx, dt, 6); m.y = approach(m.y, m.ty, dt, 6);
        const vis = !idle.includes(m);
        const e = pool.get("m" + m.id, "g");
        if (!e.firstChild) { E("rect", { width: 92, height: 30, rx: 7, style: "stroke-width:1.5" }, e); E("text", { x: 46, y: 15, class: "mid sm b" }, e); }
        A(e, { transform: `translate(${m.x.toFixed(1)},${m.y.toFixed(1)})`, opacity: vis ? 1 : 0 });
        A(e.firstChild, { class: m.g ? "fr soft sr" : "f4 soft s4" });
        A(e.lastChild, { text: `M${m.id}` + (m.g ? " ⏳" : "") });
      }
      glob.forEach((g, j) => { g.tx = 146 + Math.min(j, 26) * 22; g.ty = 37; g.vis = j < 27; });
      P.forEach(p => {
        p.q.forEach((g, j) => { g.st = "local"; g.tx = p.cx - 66 + Math.min(j, 6) * 20; g.ty = 105; g.vis = j < 7; });
        if (p.run) { p.run.tx = p.cx + 44; p.run.ty = 152; p.run.vis = true; }
        A(pool.get("pq" + p.i, "text", { class: "xs b end", style: "fill:var(--c3)" }), { x: p.cx + 74, y: 88, text: p.q.length > 7 ? `+${p.q.length - 7}` : "" });
        A(pool.get("pi" + p.i, "text", { class: "sm mut", style: "dominant-baseline:central" }), { x: p.cx + 4, y: 152, text: p.run ? "chạy" : "rảnh" });
      });
      blocked.forEach(m => { m.g.tx = m.x + 112; m.g.ty = m.y + 15; m.g.vis = true; });
      A(pool.get("gq", "text", { class: "xs b", style: "fill:var(--c3)" }), { x: 742, y: 16, class: "xs b end", text: glob.length > 27 ? `+${glob.length - 27}` : "" });
      for (const g of gs) {
        if (g.st === "done") { g.ty = (g.ty ?? g.y) - 40 * dt; g.a = approach(g.a, 0, dt, 3); }
        g.x = approach(g.x, g.tx ?? g.x, dt, 7); g.y = approach(g.y, g.ty ?? g.y, dt, 7);
        const e = gDot(pool, "g" + g.id, 8);
        A(e, { transform: `translate(${g.x.toFixed(1)},${g.y.toFixed(1)})`, opacity: (g.vis === false ? 0 : g.a).toFixed(2) });
        A(e.lastChild, { text: g.id });
      }
      gs = gs.filter(g => g.a > 0.04);
      const nLocal = P.reduce((s, p) => s + p.q.length, 0), nRun = P.filter(p => p.run).length;
      out.innerHTML = `Nhân viên (G): <b class="c3">${nRun}</b> đang làm · <b>${nLocal + glob.length}</b> đang xếp hàng (${glob.length} ở hàng chung) · <b class="r">${blocked.length}</b> đang kẹt · ${done} đã xong<br>
        Máy (M): <b class="c4">${Ms.length}</b> đã dùng · ${n} đang ở quầy · ${blocked.length} đang kẹt · ${idle.length} đang tắt`;
    }
    reset();
    c.range("procs", null, () => { reset(); spawn(); });
    c.check("steal", v => { steal = v; log(v ? "Bật xin bớt việc (work stealing)." : "Tắt xin bớt việc: quầy rảnh sẽ ngồi chơi dù quầy khác còn cả hàng người.", "info"); });
    c.btn("spawn", spawn);
    c.btn("sys", syscall);
    c.btn("reset", () => { reset(); spawn(); });
    spawn();
    let started = false;
    loop(svg, dt => { if (!started) { started = true; } step(dt); draw(dt); pool.sweep(); });
  }

  /* ======================================================
     Mục 5: channel có / không có buffer
     ====================================================== */
  function chan() {
    const root = document.getElementById("w-chan"); if (!root) return;
    const svg = root.querySelector("svg"), out = root.querySelector(".readout"), c = ctl(root);
    const stat = E("g", null, svg), pool = new Pool(E("g", null, svg));
    const S = { x: 30, y: 70, w: 170, h: 84 }, R = { x: 560, y: 70, w: 170, h: 84 };
    const sBox = E("rect", { x: S.x, y: S.y, width: S.w, height: S.h, rx: 12, class: "box" }, svg);
    const rBox = E("rect", { x: R.x, y: R.y, width: R.w, height: R.h, rx: 12, class: "box" }, svg);
    svg.insertBefore(sBox, pool.p); svg.insertBefore(rBox, pool.p);
    E("text", { x: S.x + 12, y: S.y + 18, class: "sm b", style: "fill:var(--c3)", text: "goroutine gửi" }, svg);
    E("text", { x: R.x + 12, y: R.y + 18, class: "sm b", style: "fill:var(--c3)", text: "goroutine nhận" }, svg);
    E("text", { x: S.x + 12, y: S.y + 72, class: "xs mono mut", text: "ch <- v" }, svg);
    E("text", { x: R.x + 12, y: R.y + 72, class: "xs mono mut", text: "v := <-ch" }, svg);
    const sSt = E("text", { x: S.x + S.w / 2, y: S.y + S.h + 20, class: "mid sm b" }, svg);
    const rSt = E("text", { x: R.x + R.w / 2, y: R.y + R.h + 20, class: "mid sm b" }, svg);
    let cap, ts, tr, burst = false, items = [], buf = [], k = 0, snd, rcv, sbr = 0, rbr = 0, burstLeft = 0;
    const slotX = j => 380 - (cap * 44) / 2 + 22 + j * 44;
    function build() {
      stat.innerHTML = "";
      E("text", { x: 380, y: 40, class: "mid mono b", text: `ch := make(chan int${cap ? ", " + cap : ""})` }, stat);
      E("line", { x1: 200, y1: 112, x2: 560, y2: 112, class: "wire dim" }, stat);
      if (cap === 0) {
        E("rect", { x: 362, y: 84, width: 36, height: 56, rx: 6, class: "box2 dash s2" }, stat);
        E("text", { x: 380, y: 160, class: "mid xs mut", text: "không có chỗ chứa: phải trao tận tay" }, stat);
      } else {
        for (let j = 0; j < cap; j++) E("rect", { x: slotX(j) - 19, y: 92, width: 38, height: 40, rx: 6, class: "box2" }, stat);
        E("text", { x: 380, y: 160, class: "mid xs mut", text: `buffer ${cap} chỗ · vào bên trái, ra bên phải` }, stat);
      }
      items = []; buf = []; k = 0; sbr = rbr = 0;
      snd = { st: "make", t: ts, it: null }; rcv = { st: "recv", t: 0, it: null };
    }
    const sec = v => v / 10;
    cap = c.range("cap", v => v === 0 ? "0" : v + " chỗ", v => { cap = v; build(); })();
    ts = sec(c.range("ts", v => v * 100 + " ms", v => ts = sec(v))());
    tr = sec(c.range("tr", v => v * 100 + " ms", v => tr = sec(v))());
    c.check("burst", v => { burst = v; burstLeft = 0; });
    build();
    function step(dt) {
      if (snd.st === "make") {
        snd.t -= dt;
        if (snd.t <= 0) { const it = { id: ++k, x: S.x + 120, y: 112, a: 0 }; items.push(it); snd.it = it; snd.st = "send"; }
      }
      if (rcv.st === "proc") { rcv.t -= dt; if (rcv.t <= 0) { rcv.it.gone = true; rcv.it = null; rcv.st = "recv"; } }
      if (rcv.st === "recv" && buf.length) { const it = buf.shift(); rcv.it = it; it.where = "proc"; rcv.st = "proc"; rcv.t = tr; }
      if (snd.st === "send") {
        let sent = false;
        if (cap > 0 && buf.length < cap) { buf.push(snd.it); snd.it.where = "buf"; sent = true; }
        else if (cap === 0 && rcv.st === "recv") { rcv.it = snd.it; snd.it.where = "proc"; rcv.st = "proc"; rcv.t = tr; sent = true; }
        if (sent) {
          snd.it = null; snd.st = "make";
          if (burst) { if (burstLeft <= 0) burstLeft = 5; burstLeft--; snd.t = burstLeft > 0 ? 0.12 : ts * 5; }
          else snd.t = ts;
        }
      }
      const a = Math.min(1, dt / 5);
      sbr += a * ((snd.st === "send" ? 1 : 0) - sbr); rbr += a * ((rcv.st === "recv" ? 1 : 0) - rbr);
    }
    function draw(dt) {
      buf.forEach((it, j) => { it.tx = slotX(cap - 1 - j); it.ty = 112; });
      if (snd.it) { snd.it.tx = S.x + 140; snd.it.ty = 112; }
      if (rcv.it) { rcv.it.tx = R.x + 130; rcv.it.ty = 112; }
      for (const it of items) {
        if (it.gone) { it.tx = 770; it.ty = 112; }
        it.a = approach(it.a, it.gone ? 0 : 1, dt, it.gone ? 4 : 8);
        it.x = approach(it.x, it.tx ?? it.x, dt, 9); it.y = approach(it.y, it.ty ?? it.y, dt, 9);
        const e = pool.get(it.id, "g");
        if (!e.firstChild) { E("rect", { x: -13, y: -13, width: 26, height: 26, rx: 5, class: "f2" }, e); E("text", { class: "sm mid inv b" }, e); }
        A(e, { transform: `translate(${it.x.toFixed(1)},${it.y.toFixed(1)})`, opacity: it.a.toFixed(2) });
        A(e.lastChild, { text: it.id });
      }
      items = items.filter(it => !(it.gone && it.a < 0.05));
      pool.sweep();
      const sB = snd.st === "send", rB = rcv.st === "recv";
      A(sBox, { class: sB ? "box sr" : "box", style: sB ? "fill:color-mix(in srgb, var(--red) 12%, var(--paper));stroke-width:2" : "" });
      A(rBox, { class: rB ? "box sr" : "box", style: rB ? "fill:color-mix(in srgb, var(--red) 12%, var(--paper));stroke-width:2" : "" });
      A(sSt, { text: sB ? (cap === 0 ? "⏳ chặn: chờ người nhận" : "⏳ chặn: buffer đầy") : "đang chuẩn bị giá trị", style: sB ? "fill:var(--red)" : "fill:var(--muted)" });
      A(rSt, { text: rB ? "⏳ chặn: chưa có dữ liệu" : `đang xử lý ${rcv.it ? rcv.it.id : ""}`, style: rB ? "fill:var(--red)" : "fill:var(--muted)" });
      const sp = Math.round(sbr * 100), rp = Math.round(rbr * 100);
      let msg;
      if (cap === 0) msg = "Không có buffer: mỗi lần trao, cả hai phải cùng có mặt. Bên nào tới trước thì đứng chờ bên kia. Đây vừa là truyền dữ liệu, vừa là đồng bộ.";
      else if (burst) msg = "Gửi theo đợt: buffer hứng cả đợt, bên gửi đi tiếp ngay, bên nhận từ từ xử lý trong lúc bên gửi nghỉ. Đây là lúc buffer có ích nhất.";
      else if (ts < tr) msg = "Bên gửi nhanh hơn bên nhận: buffer sớm muộn cũng đầy, sau đó bên gửi bị chặn y như không có buffer. Buffer không làm bên nhận nhanh lên được.";
      else msg = "Bên nhận theo kịp: buffer gần như luôn trống, bên nhận thường phải đứng chờ dữ liệu.";
      out.innerHTML = `Bên gửi bị chặn <b class="r">${sp}%</b> thời gian · bên nhận bị chặn <b class="r">${rp}%</b> · trong buffer: <b class="c2">${buf.length}/${cap}</b><br><span class="small">${msg}</span>`;
    }
    loop(svg, dt => { step(dt); draw(dt); });
  }

  /* ======================================================
     Mục 6: worker pool
     ====================================================== */
  function workerPool() {
    const root = document.getElementById("w-pool"); if (!root) return;
    const svg = root.querySelector("svg"), out = root.querySelector(".readout"), c = ctl(root);
    const stat = E("g", null, svg), pool = new Pool(E("g", null, svg));
    const JX = 24, JY = 44, RX = 566, CELL = 17;
    let W, N, jobs, workers, clock, running, finished, speed, nDone;
    const cell = (x0, i) => [x0 + (i % 10) * CELL, JY + Math.floor(i / 10) * CELL];
    function build() {
      stat.innerHTML = "";
      E("text", { x: JX, y: 26, class: "sm b mono", style: "fill:var(--c2)", text: "jobs (chan Video)" }, stat);
      E("text", { x: RX, y: 26, class: "sm b mono", style: "fill:var(--c3)", text: "results" }, stat);
      E("text", { x: 382, y: 16, class: "mid xs mono mut", text: "for v := range jobs { … }" }, stat);
      workers = [];
      const h = Math.min(22, 220 / W), y0 = 30 + (220 - h * W) / 2;
      for (let i = 0; i < W; i++) {
        const y = y0 + i * h;
        E("rect", { x: 300, y, width: 164, height: h - 4, rx: 5, class: "box" }, stat);
        E("text", { x: 310, y: y + (h - 4) / 2, class: "xs b", style: "dominant-baseline:central;fill:var(--c3)", text: "worker " + (i + 1) }, stat);
        workers.push({ i, y: y + (h - 4) / 2, h: h - 4, job: null, t: 0 });
      }
      E("path", { d: cubD([JX + 172, 130, 300, 130]), class: "wire hot" }, stat);
      E("path", { d: cubD([464, 130, RX - 6, 130]), class: "wire dim" }, stat);
      jobs = Array.from({ length: N }, (_, i) => { const [x, y] = cell(JX, i); return { i, d: rnd(2, 6), st: "wait", x, y, tx: x, ty: y }; });
      clock = 0; running = false; finished = false; nDone = 0;
      speed = Math.max(3, (N * 4 / W) / 9);
      text();
    }
    const serial = () => jobs.reduce((s, j) => s + j.d, 0);
    function text() {
      const s = serial();
      if (!running && !finished) { out.innerHTML = `${N} video, ${W} worker. Nếu chỉ một worker làm hết thì mất khoảng <b>${Math.round(s)} s</b>. Bấm ▶ để chạy.`; return; }
      const busy = workers.filter(w => w.job).length;
      out.innerHTML = `Xong <b class="c3">${nDone}/${N}</b> · đồng hồ: <b>${clock.toFixed(1)} s</b> · worker đang bận: ${busy}/${W}` +
        (finished ? `<br><span class="small">Xong sau ${clock.toFixed(1)} s, nhanh hơn một worker <b class="c3">${(s / clock).toFixed(1)} lần</b>. Gần bằng ${W} lần nhưng không đúng ${W}: các việc dài ngắn khác nhau, cuối cùng vài worker còn làm trong khi số còn lại đã hết việc. Trên máy thật, số worker có ích còn bị giới hạn bởi số nhân CPU khi việc tốn CPU.</span>` : "");
    }
    W = c.range("w", null, v => { W = v; build(); })();
    N = c.range("n", null, v => { N = v; build(); })();
    c.btn("run", () => { if (finished) build(); running = true; });
    c.btn("reset", build);
    build();
    loop(svg, dt => {
      if (running) {
        const sdt = dt * speed; clock += sdt;
        for (const w of workers) {
          if (w.job) { w.t -= sdt; if (w.t <= 0) { const j = w.job; j.st = "done"; [j.tx, j.ty] = cell(RX, nDone++); w.job = null; } }
          if (!w.job) { const j = jobs.find(j => j.st === "wait"); if (j) { j.st = "run"; w.job = j; w.t = j.d; j.tx = 450; j.ty = w.y; } }
        }
        if (nDone === N) { running = false; finished = true; }
        text();
      }
      for (const w of workers) {
        const p = w.job ? 1 - w.t / w.job.d : 0;
        A(pool.get("wp" + w.i, "rect", { rx: 3, class: "f3 soft" }), { x: 362, y: w.y - w.h / 2 + 3, width: (76 * p).toFixed(1), height: Math.max(2, w.h - 6) });
      }
      for (const j of jobs) {
        j.x = approach(j.x, j.tx, dt, 9); j.y = approach(j.y, j.ty, dt, 9);
        const s = j.st === "run" ? Math.min(13, workers[0].h - 2) : 13;
        A(pool.get("j" + j.i, "rect", { rx: 3 }), { x: (j.x - (j.st === "run" ? s / 2 : 0)).toFixed(1), y: (j.y - (j.st === "run" ? s / 2 : 0)).toFixed(1), width: s, height: s, class: j.st === "done" ? "f3" : "f2", opacity: j.st === "wait" ? .9 : 1 });
      }
      pool.sweep();
    });
  }

  /* ======================================================
     Mục 7: data race với counter++
     ====================================================== */
  function race() {
    const root = document.getElementById("w-race"); if (!root) return;
    const svg = root.querySelector("svg"), out = root.querySelector(".readout"), c = ctl(root);
    const pool = new Pool(E("g", null, svg));
    const X0 = 70, Y0 = 20, H = 140, BW = 44, GAP = 12, MAXR = 12;
    E("line", { x1: X0, y1: Y0 + H, x2: 740, y2: Y0 + H, class: "wire" }, svg);
    E("line", { x1: X0, y1: Y0, x2: 740, y2: Y0, class: "wire dash", style: "stroke:var(--c3)" }, svg);
    E("text", { x: X0 - 8, y: Y0, class: "end sm b", style: "fill:var(--c3);dominant-baseline:central", text: "1.000" }, svg);
    E("text", { x: X0 - 8, y: Y0 + H, class: "end sm mut", style: "dominant-baseline:central", text: "0" }, svg);
    let how = c.seg("how", v => how = v)(), runs = [];
    const COL = { none: "var(--c2)", mutex: "var(--c1)", atomic: "var(--c5)" };
    const NAME = { none: "không khoá", mutex: "Mutex", atomic: "atomic" };
    function simulate() {
      if (how !== "none") return 1000;
      // goroutine thứ i bắt đầu quanh thời điểm i (lệch ngẫu nhiên vì chạy trên 4 nhân),
      // đọc counter, một lúc sau ghi lại giá trị đã đọc + 1. Hai lần đọc-ghi chồng nhau thì mất một lần cộng.
      const ev = [], reg = new Array(1000);
      for (let i = 0; i < 1000; i++) { const t = i + Math.random() * 2.5; ev.push([t, 0, i], [t + Math.random() * 0.4, 1, i]); }
      ev.sort((a, b) => a[0] - b[0]);
      let counter = 0;
      for (const [, k, i] of ev) { if (!k) reg[i] = counter; else counter = reg[i] + 1; }
      return counter;
    }
    function run() {
      const v = simulate();
      runs.push({ v, how, h: 0, id: Math.random() });
      if (runs.length > MAXR) runs.shift();
      const lost = 1000 - v;
      out.innerHTML = `Kết quả: <b class="${lost ? "r" : "c3"}">${v.toLocaleString("vi-VN")}</b>` + (lost ? ` · mất <b class="r">${lost}</b> lần cộng<br><span class="small">Mỗi lần mất là một lần hai goroutine cùng đọc một giá trị cũ rồi cùng ghi đè lên nhau. Chạy lại sẽ ra con số khác: lỗi race không lặp lại được, đó là lý do nó khó tìm.</span>` :
        `<br><span class="small">${how === "mutex" ? "Mutex bắt các goroutine xếp hàng để vào đoạn đọc-cộng-ghi, nên không lần cộng nào bị mất. Đổi lại, chúng phải chờ nhau." : "atomic.Int64.Add dùng một lệnh CPU đặc biệt làm cả đọc-cộng-ghi trong một bước không thể chen ngang. Nhanh hơn Mutex, nhưng chỉ dùng được cho các phép đơn giản."}</span>`);
    }
    c.btn("run", run);
    c.btn("clear", () => { runs = []; out.textContent = ""; });
    run();
    loop(svg, dt => {
      runs.forEach((r, i) => {
        r.h = approach(r.h, r.v / 1000 * H, dt, 6);
        const x = X0 + 14 + i * (BW + GAP);
        A(pool.get("b" + r.id, "rect", { rx: 4 }), { x, y: (Y0 + H - r.h).toFixed(1), width: BW, height: r.h.toFixed(1), style: `fill:${COL[r.how]}` });
        A(pool.get("v" + r.id, "text", { class: "mid xs b mono" }), { x: x + BW / 2, y: (Y0 + H - r.h - 8).toFixed(1), text: r.v });
        A(pool.get("n" + r.id, "text", { class: "mid xs mut" }), { x: x + BW / 2, y: Y0 + H + 14, text: NAME[r.how] });
      });
      pool.sweep();
    });
  }

  /* ======================================================
     Mục 8: go mod tidy / go mod vendor
     ====================================================== */
  function gomod() {
    const root = document.getElementById("w-mod"); if (!root) return;
    const out = root.querySelector(".readout"), c = ctl(root);
    const L = k => root.querySelector(`ul[data-f="${k}"]`);
    const MODS = {
      "github.com/gin-gonic/gin": { v: "v1.10.0", deps: ["github.com/go-playground/validator/v10 v10.22.1", "golang.org/x/net v0.30.0"] },
      "github.com/google/uuid": { v: "v1.6.0", deps: [] },
      "github.com/redis/go-redis/v9": { v: "v9.7.0", deps: ["github.com/cespare/xxhash/v2 v2.3.0", "github.com/dgryski/go-rendezvous v0.0.0-2020…"] },
    };
    let imports, mod, vendor, fresh;
    const need = () => {
      const r = [];
      imports.forEach(p => { r.push({ p, v: MODS[p].v, ind: false }); MODS[p].deps.forEach(d => { const [dp, dv] = d.split(" "); r.push({ p: dp, v: dv, ind: true }); }); });
      return r.sort((a, b) => a.ind - b.ind || a.p.localeCompare(b.p));
    };
    const key = m => m.p + " " + m.v;
    function reset() {
      imports = ["github.com/gin-gonic/gin", "github.com/google/uuid"];
      mod = need(); vendor = null; fresh = new Set();
      out.innerHTML = "Trạng thái ban đầu: đã tidy, chưa có thư mục <code>vendor/</code>. Hãy thử một thao tác.";
      render();
    }
    function render() {
      const inMod = new Set(mod.map(m => m.p)), needed = new Set(need().map(m => m.p));
      L("imports").innerHTML = imports.map(p => `<li class="${inMod.has(p) ? "" : "miss"}">"${p}"${inMod.has(p) ? "" : " ✕"}</li>`).join("");
      L("gomod").innerHTML = mod.map(m => `<li class="${fresh.has(key(m)) ? "add" : needed.has(m.p) ? "" : "extra"}" title="${m.p} ${m.v}">${m.p} ${m.v}${m.ind ? ' <span class="ind">// indirect</span>' : ""}</li>`).join("") || '<li class="empty">(trống)</li>';
      L("vendor").innerHTML = vendor ? vendor.map(m => `<li class="${fresh.has("v" + key(m)) ? "add" : ""}"># ${m.p} ${m.v}</li>`).join("") || '<li class="empty">(trống)</li>' : '<li class="empty">(chưa có thư mục vendor/)</li>';
      setTimeout(() => { fresh.clear(); root.querySelectorAll("li.add").forEach(li => li.classList.remove("add")); }, 1400);
    }
    const same = (a, b) => a && b && a.length === b.length && a.every((m, i) => key(m) === key(b[i]));
    c.btn("add", () => {
      if (imports.includes("github.com/redis/go-redis/v9")) { out.innerHTML = "Code đã import go-redis rồi."; return; }
      imports.push("github.com/redis/go-redis/v9");
      out.innerHTML = `Đã thêm <code>import "github.com/redis/go-redis/v9"</code> vào code, nhưng <code>go.mod</code> chưa biết module này (dòng đỏ). Build bây giờ sẽ lỗi.`;
      render();
    });
    c.btn("rm", () => {
      if (!imports.includes("github.com/google/uuid")) { out.innerHTML = "Code không còn import uuid."; return; }
      imports = imports.filter(p => p !== "github.com/google/uuid");
      out.innerHTML = `Đã bỏ import uuid khỏi code. <code>go.mod</code> vẫn còn dòng uuid (gạch ngang): không làm build lỗi, nhưng là nguyên liệu thừa trong danh sách, vẫn bị tải về mỗi lần build.`;
      render();
    });
    c.btn("tidy", () => {
      const nw = need(), old = new Set(mod.map(key)), nk = new Set(nw.map(key));
      const add = nw.filter(m => !old.has(key(m))), del = mod.filter(m => !nk.has(key(m)));
      mod = nw; add.forEach(m => fresh.add(key(m)));
      out.innerHTML = add.length || del.length
        ? `<code>go mod tidy</code>: ${add.length ? `thêm <b class="c3">${add.length}</b> module (${add.map(m => m.p.split("/").slice(-2).join("/")).join(", ")})` : ""}${add.length && del.length ? ", " : ""}${del.length ? `xoá <b class="r">${del.length}</b> module (${del.map(m => m.p.split("/").slice(-2).join("/")).join(", ")})` : ""}. Module mà code không import trực tiếp nhưng dependency cần thì được đánh dấu <code>// indirect</code>. <code>go.sum</code> cũng được cập nhật theo.` +
          (vendor && !same(vendor, mod) ? `<br><span class="small">Lưu ý: <code>vendor/</code> giờ đã lệch với <code>go.mod</code>.</span>` : "")
        : "<code>go mod tidy</code>: không có gì thay đổi, go.mod đã khớp với code.";
      render();
    });
    c.btn("vendor", () => {
      const inMod = new Set(mod.map(m => m.p)), miss = imports.filter(p => !inMod.has(p));
      if (miss.length) { out.innerHTML = `<b class="r">✕</b> <code>go mod vendor</code> báo lỗi: code import <code>${miss[0]}</code> mà go.mod không có. Chạy <code>go mod tidy</code> trước.`; return; }
      vendor = mod.map(m => ({ ...m })); vendor.forEach(m => fresh.add("v" + key(m)));
      out.innerHTML = `<code>go mod vendor</code>: chép mã nguồn của <b class="c2">${vendor.length}</b> module vào <code>vendor/</code> và ghi danh sách vào <code>vendor/modules.txt</code>. Từ giờ <code>go build</code> dùng thư mục này, không cần mạng.`;
      render();
    });
    c.btn("build", () => {
      const inMod = new Set(mod.map(m => m.p)), miss = imports.filter(p => !inMod.has(p));
      if (miss.length) out.innerHTML = `<b class="r">✕ build lỗi</b><br><code>main.go: no required module provides package ${miss[0]}; to add it: go get ${miss[0]}</code><br><span class="small">Sửa: chạy <code>go mod tidy</code> (hoặc <code>go get</code>).</span>`;
      else if (vendor && !same(vendor, mod)) out.innerHTML = `<b class="r">✕ build lỗi</b><br><code>go: inconsistent vendoring … run 'go mod vendor' to sync</code><br><span class="small">Có thư mục <code>vendor/</code> nên Go dùng nó, nhưng nó không còn khớp với <code>go.mod</code>. Sửa: chạy lại <code>go mod vendor</code>.</span>`;
      else if (vendor) out.innerHTML = `<b class="c3">✓ build thành công</b> từ <code>vendor/</code>, không cần mạng, không cần module cache.` + (mod.length > need().length ? ` <span class="small">(go.mod còn module thừa nhưng không làm build lỗi.)</span>` : "");
      else out.innerHTML = `<b class="r">✕ build lỗi</b><br><code>go: github.com/gin-gonic/gin@v1.10.0: Get "https://proxy.golang.org/…": dial tcp: lookup proxy.golang.org: no such host</code><br><span class="small">Danh sách đã khớp với code, nhưng máy build không có mạng nên không "đi chợ" tải thư viện về được. Sửa: chạy <code>go mod vendor</code> và commit thư mục <code>vendor/</code>.</span>`;
    });
    c.btn("reset", reset);
    reset();
  }

  function init() {
    if (typeof MML !== "undefined") MML.init();
    [cover, cafe, gmp, chan, workerPool, race, gomod]
      .forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
