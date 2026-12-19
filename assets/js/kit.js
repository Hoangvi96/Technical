/* ==========================================================
   Bộ tiện ích dùng chung cho các mô phỏng SVG của mọi bài
   - E / A: tạo và cập nhật phần tử SVG
   - Pool: tái dùng phần tử theo khoá, sweep() xoá phần tử không dùng ở frame này
   - loop: vòng lặp rAF chỉ chạy khi khung đang hiện (IntersectionObserver)
   - Flyers: chấm bay theo đường cong Bézier
   - ctl: nối nút / thanh trượt / ô chọn trong một widget
   Nạp trước script riêng của bài; bài lấy ra bằng: const { E, A, ... } = Kit;
   ========================================================== */
(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- tiện ích SVG ---------------- */
  function E(tag, a, parent) {
    const e = document.createElementNS(NS, tag);
    if (a) A(e, a);
    if (parent) parent.appendChild(e);
    return e;
  }
  function A(e, a) {
    for (const k in a) {
      const v = a[k];
      if (k === "text") { const s = String(v); if (e.textContent !== s) e.textContent = s; }
      else if (e.getAttribute(k) !== String(v)) e.setAttribute(k, v);
    }
    return e;
  }
  class Pool {
    constructor(parent) { this.p = parent; this.m = new Map(); this.s = new Set(); }
    get(id, tag, init) {
      let e = this.m.get(id);
      if (!e) { e = E(tag, init, this.p); this.m.set(id, e); }
      this.s.add(id); return e;
    }
    sweep() { for (const [id, e] of this.m) if (!this.s.has(id)) { e.remove(); this.m.delete(id); } this.s.clear(); }
  }
  // vòng lặp rAF chỉ chạy khi phần tử đang hiện
  function loop(el, fn) {
    let vis = false, raf = 0, last = 0;
    const tick = t => {
      raf = 0; if (!vis) return;
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      fn(REDUCE ? dt * 0.6 : dt);
      raf = requestAnimationFrame(tick);
    };
    new IntersectionObserver(es => {
      vis = es[es.length - 1].isIntersecting;
      if (vis && !raf) { last = 0; raf = requestAnimationFrame(tick); }
    }, { rootMargin: "60px" }).observe(el);
  }
  const approach = (c, t, dt, k = 10) => c + (t - c) * (1 - Math.exp(-k * dt));
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  // đường cong Bézier bậc ba có tiếp tuyến nằm ngang ở hai đầu
  const cubD = ([x1, y1, x2, y2]) => { const m = (x1 + x2) / 2; return `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`; };
  function cubP([x1, y1, x2, y2], t) {
    const m = (x1 + x2) / 2, u = 1 - t;
    return [u * u * u * x1 + 3 * u * u * t * m + 3 * u * t * t * m + t * t * t * x2,
            u * u * u * y1 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y2];
  }
  const fmt = n => Math.round(n).toLocaleString("vi-VN");
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const PAL = ["var(--c1)", "var(--c5)", "var(--c4)", "var(--c3)", "var(--gold)", "var(--red)", "var(--c2)"];

  /* chấm bay: dùng chung cho mọi hình */
  class Flyers {
    constructor(g) { this.pool = new Pool(g); this.list = []; this.n = 0; }
    add(path, dur, color, done, r = 5) { this.list.push({ id: ++this.n, path, dur, t: 0, color, done, r }); }
    step(dt) {
      for (const f of this.list) {
        f.t += dt / f.dur;
        const [x, y] = cubP(f.path, ease(Math.min(1, f.t)));
        A(this.pool.get(f.id, "circle"), { cx: x.toFixed(1), cy: y.toFixed(1), r: f.r, style: `fill:${f.color}` });
      }
      const fin = this.list.filter(f => f.t >= 1);
      this.list = this.list.filter(f => f.t < 1);
      fin.forEach(f => f.done && f.done());
      this.pool.sweep();
    }
    clear() { this.list = []; this.pool.sweep(); }
  }

  /* điều khiển */
  function ctl(root) {
    const q = s => root.querySelector(s);
    return {
      btn(a, fn) { root.querySelectorAll(`[data-a="${a}"]`).forEach(b => b.addEventListener("click", fn)); },
      range(k, f, fn) {
        const i = q(`input[data-k="${k}"]`), o = i.parentElement.querySelector("output");
        const show = () => { if (o) o.textContent = f ? f(+i.value) : i.value; };
        i.addEventListener("input", () => { show(); fn && fn(+i.value); }); show();
        const get = () => +i.value;
        get.set = (v, max) => { if (max != null) i.max = max; i.value = v; show(); };
        return get;
      },
      check(k, fn) { const i = q(`input[data-k="${k}"]`); i.addEventListener("change", () => fn && fn(i.checked)); return () => i.checked; },
      seg(k, fn) {
        const s = q(`.seg[data-k="${k}"]`); let v = s.querySelector(".on").dataset.v;
        s.addEventListener("click", e => {
          const b = e.target.closest("button"); if (!b) return;
          s.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
          v = b.dataset.v; fn && fn(v);
        });
        return () => v;
      },
      select(k, fn) { const i = q(`select[data-k="${k}"]`); i.addEventListener("change", () => fn && fn(i.value)); return () => i.value; },
      q,
    };
  }
  function evlog(el, max = 40) {
    return (msg, cls = "") => {
      const d = document.createElement("div"); d.className = cls; d.textContent = msg;
      el.prepend(d); while (el.children.length > max) el.lastChild.remove();
    };
  }

  // toạ độ chuột → toạ độ viewBox của SVG
  function svgPt(svg, ev) {
    const m = svg.getScreenCTM(); if (!m) return null;
    const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
    const r = p.matrixTransform(m.inverse()); return [r.x, r.y];
  }

  window.Kit = { NS, REDUCE, E, A, Pool, loop, approach, ease, cubD, cubP, fmt, rnd, pick, PAL, Flyers, ctl, evlog, svgPt };
})();
