/* ==========================================================
   MML — tiện ích dùng chung cho mọi chương
   - renderMath(): KaTeX offline + macro chung
   - buildTOC(): mục lục bên trái + scroll spy + thanh tiến độ
   - linkSymbols(): rê chuột lên ký hiệu → tô sáng mọi chỗ cùng ký hiệu
   - Plot: vẽ SVG nhỏ gọn (trục, đường, điểm, elip)
   - stats: hàm Gaussian 1D/2D
   ========================================================== */
const MML = (() => {
  const COLORS = ["#2a78d6", "#e0782b", "#2fa36b", "#8b5cf6"];

  /* ---------- KaTeX ---------- */
  // Ký hiệu có màu: \mu_k → \sym{mu}{\mu_k}
  const MACROS = {
    "\\sym": "\\htmlClass{sym sym-#1}{#2}",
    "\\N": "\\mathcal{N}",
    "\\E": "\\mathbb{E}",
    "\\R": "\\mathbb{R}",
    "\\T": "^{\\top}",
    "\\cmu": "\\htmlClass{sym sym-mu}{\\mu_k}",
    "\\csig": "\\htmlClass{sym sym-sigma}{\\Sigma_k}",
    "\\cpi": "\\htmlClass{sym sym-pi}{\\pi_k}",
    "\\crnk": "\\htmlClass{sym sym-r}{r_{nk}}",
  };
  function renderMath(root = document.body) {
    if (!window.renderMathInElement) return;
    renderMathInElement(root, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "$", right: "$", display: false },
      ],
      macros: MACROS, trust: true, strict: false, throwOnError: false,
    });
  }
  function tex(s, display = false) {
    return katex.renderToString(s, { macros: MACROS, trust: true, strict: false, throwOnError: false, displayMode: display });
  }

  /* ---------- mục lục + scroll spy ---------- */
  function label(h) {
    const num = h.querySelector(".num");
    const rest = [...h.childNodes].filter(n => !(n.classList && (n.classList.contains("num") || n.classList.contains("small")))).map(n => n.textContent).join("").trim();
    return (num ? num.textContent + ". " : "") + rest;
  }
  function buildTOC() {
    const nav = document.querySelector(".toc ol");
    if (!nav) return;
    const heads = [...document.querySelectorAll("main h2[id], main h3[id]")];
    nav.innerHTML = heads.map(h =>
      `<li class="${h.tagName === "H3" ? "sub" : ""}"><a href="#${h.id}">${h.dataset.toc || label(h)}</a></li>`).join("");
    const links = [...nav.querySelectorAll("a")];
    const bar = document.querySelector(".progress");
    // màn hình hẹp: mục lục thành ngăn kéo, mở bằng nút nổi ở góc dưới trái
    const toc = nav.closest(".toc"), fab = document.createElement("button"), scrim = document.createElement("div");
    fab.type = "button"; fab.className = "toc-fab"; fab.setAttribute("aria-expanded", "false");
    fab.innerHTML = '<span aria-hidden="true">☰</span> Mục lục<span class="cur"></span>';
    scrim.className = "toc-scrim"; document.body.append(fab); document.body.classList.add("has-toc-fab");
    // lớp mờ phải cùng tầng xếp chồng với mục lục (.layout có z-index riêng), nếu không nó sẽ đè lên mục lục
    toc.parentNode.insertBefore(scrim, toc);
    const curEl = fab.querySelector(".cur");
    const open = v => { document.body.classList.toggle("toc-open", v); fab.setAttribute("aria-expanded", v);
      if (v) { const a = nav.querySelector("a.active"); if (a) toc.scrollTop = a.offsetTop - toc.clientHeight / 3; } };
    fab.addEventListener("click", () => open(!document.body.classList.contains("toc-open")));
    scrim.addEventListener("click", () => open(false));
    // bấm một mục: đóng ngăn trước (mở khoá cuộn trang), rồi mới cuộn tới mục đó
    toc.addEventListener("click", e => {
      const a = e.target.closest("a"); if (!a) return;
      const wasOpen = document.body.classList.contains("toc-open"); open(false);
      const id = (a.getAttribute("href") || "").startsWith("#") && a.getAttribute("href").slice(1), el = id && document.getElementById(id);
      if (!wasOpen || !el) return;
      e.preventDefault();
      requestAnimationFrame(() => { el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        history.pushState(null, "", "#" + id); });
    });
    addEventListener("keydown", e => { if (e.key === "Escape") open(false); });
    let lastCur = null, lastReached = null, ticking = false;
    const onScroll = () => {
      ticking = false;
      let cur = heads[0];
      for (const h of heads) if (h.getBoundingClientRect().top < 120) cur = h;
      const reached = cur.getBoundingClientRect().top < 120;
      if (cur !== lastCur || reached !== lastReached) { lastCur = cur; lastReached = reached;
        links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + cur.id));
        const h2 = cur.tagName === "H2" ? cur : heads.slice(0, heads.indexOf(cur) + 1).reverse().find(h => h.tagName === "H2");
        const num = h2 && h2.querySelector(".num"); curEl.textContent = num && reached ? " · " + num.textContent.replace(/\.$/, "") : ""; }
      if (bar) {
        const max = document.documentElement.scrollHeight - innerHeight;
        bar.style.width = (100 * scrollY / Math.max(1, max)) + "%";
      }
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  }

  /* ---------- rung nhẹ (haptic) khi chạm, kéo, chọn trên điện thoại ----------
     Android: navigator.vibrate. iPhone: Safari không có API rung; từ iOS 18, bật/tắt một
     <input type="checkbox" switch> sẽ rung một nhịp, nên dùng một công tắc ẩn để "bấm hộ".
     Chỉ chạy với màn hình cảm ứng, tối đa ~1 nhịp / 45 ms để không rè rè. */
  const haptic = (() => {
    const coarse = matchMedia("(pointer: coarse)");
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const PAT = { tick: 6, select: 12, grab: 10, done: [10, 50, 14] };
    let sw = null, last = 0, busy = false;
    function fire(kind = "tick") {
      if (busy || !coarse.matches) return;
      const now = performance.now(); if (now - last < 45) return; last = now;
      if (typeof navigator.vibrate === "function") { try { navigator.vibrate(PAT[kind] || 8); } catch (e) {} return; }
      if (!ios) return;
      if (!sw) {
        sw = document.createElement("label"); sw.setAttribute("aria-hidden", "true"); sw.style.display = "none";
        sw.innerHTML = '<input type="checkbox" switch tabindex="-1">';
        ["click", "input", "change"].forEach(t => sw.addEventListener(t, e => e.stopPropagation()));
        document.body.appendChild(sw);
      }
      busy = true; try { sw.click(); } finally { busy = false; }
    }
    return fire;
  })();
  function autoHaptics() {
    // bấm nút, chọn trong danh sách, mở/đóng khối chứng minh
    document.addEventListener("click", e => {
      if (e.target.closest("button, .btn, summary, label.ck")) haptic("select");
    }, true);
    document.addEventListener("change", e => { if (e.target.matches("select, input[type=checkbox], input[type=radio]")) haptic("select"); }, true);
    // thanh trượt: rung theo từng nấc (≤ 40 nấc) hoặc mỗi 10% hành trình, chạm hai đầu thì rung đậm hơn
    const notch = new WeakMap();
    document.addEventListener("input", e => {
      const el = e.target; if (!el.matches || !el.matches("input[type=range]")) return;
      const min = +el.min || 0, max = el.max === "" ? 100 : +el.max, st = el.step === "any" ? 0 : (+el.step || 1), v = +el.value;
      const steps = st ? (max - min) / st : Infinity;
      const n = steps <= 40 ? Math.round((v - min) / st) : Math.floor((v - min) / (max - min) * 10 + 1e-9);
      if (notch.get(el) === n) return; const had = notch.has(el); notch.set(el, n);
      if (had) haptic(v <= min || v >= max ? "select" : "tick");
    }, true);
    // chạm xuống một canvas vẽ / kéo cả vùng
    document.addEventListener("pointerdown", e => { if (e.pointerType === "touch" && e.target.matches && e.target.matches("canvas.touch-draw")) haptic("grab"); }, true);
  }

  /* ---------- canvas kéo-thả trên màn hình cảm ứng ----------
     Vuốt trên canvas vẫn cuộn trang; chỉ khi ngón tay chạm trúng một điểm kéo được
     (widget gọi setPointerCapture trong pointerdown) thì mới chặn cuộn để kéo. */
  function grabTouch(cv) {
    cv.classList.remove("touch-draw"); let grab = false;
    const cap = cv.setPointerCapture.bind(cv);
    cv.setPointerCapture = id => { grab = true; haptic("grab"); try { cap(id); } catch (e) {} };
    const end = () => { grab = false; };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    const stop = e => { if (grab && e.cancelable) e.preventDefault(); };
    cv.addEventListener("touchstart", stop, { passive: false }); cv.addEventListener("touchmove", stop, { passive: false });
  }
  /* ---------- công thức dài trên màn hình hẹp ----------
     Không bắt người đọc vuốt ngang trong khung: nếu công thức tràn thì
       1. tràn ít (≤ 12%) → thu nhỏ vừa khung;
       2. có chuỗi "a = b = c" ở tầng ngoài cùng → xuống dòng trước mỗi dấu quan hệ, căn theo dấu "=";
       3. vẫn rộng → thu nhỏ tới 78%; quá nữa mới cho cuộn ngang, kèm mép mờ báo còn phần bị khuất. */
  const REL = new Set(["approx", "equiv", "le", "leq", "ge", "geq", "cong", "Rightarrow", "iff", "sim", "propto", "mapsto"]);
  // điểm ngắt ở tầng ngoài cùng: quan hệ (=, ≈, ≤ …), dấu +/− giữa các số hạng, khoảng cách \qquad / \quad
  function scan(tex) {
    const rel = [], op = [], sep = []; let d = 0, prev = "^";
    for (let i = 0; i < tex.length; i++) {
      const c = tex[i];
      if (c === "\\") {
        const m = /^\\([a-zA-Z]+|.)/.exec(tex.slice(i)), nm = m ? m[1] : "", L = m ? m[0].length : 1;
        if (nm === "left" || nm === "begin") d++;
        else if (nm === "right" || nm === "end") d--;
        else if (nm === "\\" && d === 0) return null;                        // đã tự xuống dòng
        else if (d === 0 && /[a-zA-Z]/.test(nm) && !/[a-zA-Z]/.test(tex[i + L] || " ")) {
          if (REL.has(nm)) { rel.push([i, i + L]); prev = "rel"; i += L - 1; continue; }
          if (nm === "qquad" || nm === "quad") { sep.push([i, i + L]); prev = "^"; i += L - 1; continue; }
          if (nm === "pm" || nm === "mp") { if (prev === "x") op.push(i); prev = "^"; i += L - 1; continue; }
        }
        if (nm !== "," && nm !== ";" && nm !== "!" && nm !== " ") prev = "x";
        i += L - 1; continue;
      }
      if (c === "{" || c === "(" || c === "[") d++;
      else if (c === "}" || c === ")" || c === "]") { d--; prev = "x"; }
      else if (d === 0 && (c === "=" || c === "<" || c === ">")) { const s0 = tex[i - 1] === ":" ? i - 1 : i; rel.push([s0, i + 1]); prev = "rel"; }
      else if (d === 0 && (c === "+" || c === "-")) { if (prev === "x") op.push(i); prev = "^"; }
      else if (c === "^" || c === "_") prev = "^";
      else if (!/\s/.test(c)) prev = "x";
    }
    return { rel, op, sep };
  }
  const AL = (lines) => "\\begin{aligned}" + lines.join("\\\\") + "\\end{aligned}";
  // các cách xếp lại, từ tự nhiên nhất tới kém tự nhiên nhất
  function layouts(tex) {
    if (/\\tag\b/.test(tex)) return [];
    const S = scan(tex); if (!S) return [];
    const out = [];
    // 1) hai công thức đứng cạnh nhau cách bằng \qquad → mỗi cái một dòng
    if (S.sep.length) {
      const parts = []; let last = 0; S.sep.forEach(([a, b]) => { parts.push(tex.slice(last, a)); last = b; }); parts.push(tex.slice(last));
      const ps = parts.map(x => x.trim()).filter(Boolean);
      if (ps.length > 1) out.push("\\begin{gathered}" + ps.join("\\\\") + "\\end{gathered}");
    }
    // 2) chuỗi quan hệ a = b = c → mỗi dấu "=" một dòng, căn theo dấu "="
    if (S.rel.length >= 2 && tex.slice(0, S.rel[0][0]).trim()) {
      const seg = S.rel.map(([a], k) => tex.slice(a, k + 1 < S.rel.length ? S.rel[k + 1][0] : tex.length));
      out.push(AL([tex.slice(0, S.rel[0][0]) + "&" + seg[0], ...seg.slice(1).map(x => "&" + x)]));
    }
    // 3) vế phải dài nhiều số hạng → ngắt trước dấu +/−, dòng sau thụt vào
    const r0 = S.rel.length ? S.rel[S.rel.length - 1][1] : 0, ops = S.op.filter(i => i > r0 + 1);
    if (ops.length) {
      const head = S.rel.length ? tex.slice(0, S.rel[S.rel.length - 1][0]) : "", rel = S.rel.length ? tex.slice(S.rel[S.rel.length - 1][0], r0) : "";
      const terms = []; let last = r0; ops.forEach(i => { terms.push(tex.slice(last, i)); last = i; }); terms.push(tex.slice(last));
      const total = terms.reduce((n, t) => n + t.length, 0);
      for (let k = 2; k <= Math.min(4, terms.length); k++) {
        const lines = [[]]; let len = 0;
        terms.forEach(t => { if (len > 0 && len + t.length / 2 > total / k && lines.length < k) { lines.push([]); len = 0; } lines[lines.length - 1].push(t); len += t.length; });
        if (lines.length < 2) continue;
        out.push(AL(lines.map((ts, j) => (j ? "&\\quad " : head + "&" + rel) + ts.join(""))));
      }
    }
    return out;
  }
  const over = el => el.scrollWidth / Math.max(1, el.clientWidth);
  function fitDisplay(el) {
    if (!el._orig) {
      const ann = el.querySelector('annotation[encoding="application/x-tex"]');
      if (!ann) return; el._orig = el.innerHTML; el._tex = ann.textContent;
    } else if (el._state) { el.innerHTML = el._orig; el.classList.remove("kd-scroll", "kd-end"); }
    el._state = 0;
    if (!el.clientWidth) return;
    let r = over(el); if (r <= 1.01) return;
    const scale = k => { const kx = el.querySelector(".katex"); if (kx) kx.style.fontSize = (1.08 * k) + "em"; };
    el._state = 1;
    if (r > 1.12) {                              // thử từng cách xếp lại, giữ cách vừa nhất
      const render = t => { try { el.innerHTML = katex.renderToString(t, { macros: MACROS, trust: true, strict: false, throwOnError: false, displayMode: true }); return !el.querySelector(".katex-error"); } catch (e) { return false; } };
      let best = null, bestR = r;
      for (const t of layouts(el._tex)) { if (!render(t)) continue; const rr = over(el); if (rr <= 1.01) return; if (rr < bestR - 0.04) { best = t; bestR = rr; } }
      if (best) render(best); else el.innerHTML = el._orig;
      r = over(el);
    }
    scale(Math.max(0.78, 1 / r) * 0.995);
    if (over(el) > 1.01) {                       // vẫn rộng: cho cuộn, mép phải mờ cho tới khi cuộn hết
      el.classList.add("kd-scroll");
      if (!el._sl) { el._sl = true; el.addEventListener("scroll", () => el.classList.toggle("kd-end", el.scrollLeft + el.clientWidth >= el.scrollWidth - 2), { passive: true }); }
    }
  }
  function fitMath(root = document) { root.querySelectorAll(".katex-display").forEach(fitDisplay); }
  function autoFitMath() {
    let w = innerWidth, t;
    const run = () => fitMath();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
    addEventListener("resize", () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(run, 150); });
    // công thức trong khối <details> chỉ đo được khi mở
    document.addEventListener("toggle", e => { if (e.target.open) fitMath(e.target); }, true);
  }

  /* chạm để chọn: dùng "click" để một cú vuốt cuộn trang không bị tính là chạm */
  function onTap(cv, fn) { cv.classList.remove("touch-draw"); cv.classList.add("tap"); cv.addEventListener("click", e => { haptic("tick"); fn(e); }); }

  /* ---------- liên kết ký hiệu ---------- */
  function linkSymbols() {
    document.addEventListener("mouseover", e => {
      const s = e.target.closest(".sym");
      if (!s) return;
      const cls = [...s.classList].find(c => c.startsWith("sym-"));
      document.querySelectorAll("." + cls).forEach(el => el.classList.add("hl"));
      document.querySelectorAll(`[data-sym="${cls}"]`).forEach(el => el.classList.add("hl"));
    });
    document.addEventListener("mouseout", e => {
      if (!e.target.closest(".sym")) return;
      document.querySelectorAll(".hl").forEach(el => el.classList.remove("hl"));
    });
  }

  /* ---------- nút copy cho code ---------- */
  function copyButtons() {
    document.querySelectorAll("pre.code").forEach(pre => {
      const b = document.createElement("button");
      b.className = "copy"; b.textContent = "Copy";
      b.onclick = () => { navigator.clipboard.writeText(pre.innerText.replace(/^Copy\n?/, "")); b.textContent = "Đã copy"; setTimeout(() => b.textContent = "Copy", 1200); };
      pre.appendChild(b);
    });
  }

  /* ---------- Gaussian ---------- */
  const SQ2PI = Math.sqrt(2 * Math.PI);
  const npdf = (x, m, v) => Math.exp(-0.5 * (x - m) ** 2 / v) / (SQ2PI * Math.sqrt(v));
  function npdf2(x, m, S) {               // S = [a, b, c] = [[a,b],[b,c]]
    const [a, b, c] = S, det = a * c - b * b;
    const dx = x[0] - m[0], dy = x[1] - m[1];
    const q = (c * dx * dx - 2 * b * dx * dy + a * dy * dy) / det;
    return Math.exp(-0.5 * q) / (2 * Math.PI * Math.sqrt(det));
  }
  function randn(rng = Math.random) {
    let u = 0, v = 0; while (u === 0) u = rng(); while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function seeded(seed = 1) {               // mulberry32
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  /* ---------- Plot: SVG gọn ---------- */
  const NS = "http://www.w3.org/2000/svg";
  class Plot {
    constructor(el, { w = 720, h = 300, xr = [0, 1], yr = [0, 1], pad = [16, 18, 36, 44], xlabel = "", ylabel = "", xticks, yticks, equal = false } = {}) {
      this.svg = document.createElementNS(NS, "svg");
      this.svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      el.appendChild(this.svg);
      Object.assign(this, { w, h, pad, xr, yr, xlabel, ylabel, xticks, yticks });
      const [t, r, b, l] = pad;
      this.iw = w - l - r; this.ih = h - t - b;
      if (equal) {                            // cùng tỉ lệ x/y
        const s = Math.min(this.iw / (xr[1] - xr[0]), this.ih / (yr[1] - yr[0]));
        const cx = (xr[0] + xr[1]) / 2, cy = (yr[0] + yr[1]) / 2;
        this.xr = [cx - this.iw / s / 2, cx + this.iw / s / 2]; this.yr = [cy - this.ih / s / 2, cy + this.ih / s / 2];
      }
      this.axes = this.g(); this.layer = this.g(); this.top = this.g();
      this.drawAxes();
    }
    X(v) { return this.pad[3] + (v - this.xr[0]) / (this.xr[1] - this.xr[0]) * this.iw; }
    Y(v) { return this.pad[0] + this.ih - (v - this.yr[0]) / (this.yr[1] - this.yr[0]) * this.ih; }
    invX(px) { return this.xr[0] + (px - this.pad[3]) / this.iw * (this.xr[1] - this.xr[0]); }
    invY(py) { return this.yr[0] + (this.pad[0] + this.ih - py) / this.ih * (this.yr[1] - this.yr[0]); }
    g(parent = this.svg) { const g = document.createElementNS(NS, "g"); parent.appendChild(g); return g; }
    el(tag, attrs, parent = this.layer) {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      parent.appendChild(e); return e;
    }
    clear(layer = this.layer) { while (layer.firstChild) layer.removeChild(layer.firstChild); }
    drawAxes() {
      const { pad: [t, , , l], iw, ih } = this, A = this.axes;
      this.clear(A);
      const ticks = (r, n) => { const st = niceStep((r[1] - r[0]) / n); const out = []; for (let v = Math.ceil(r[0] / st) * st; v <= r[1] + 1e-9; v += st) out.push(+v.toFixed(6)); return out; };
      for (const v of this.yticks || ticks(this.yr, 4)) {
        this.el("line", { x1: l, x2: l + iw, y1: this.Y(v), y2: this.Y(v), stroke: "#eeeae2" }, A);
        this.el("text", { x: l - 8, y: this.Y(v) + 4, "text-anchor": "end", "font-size": 11, fill: "#5d6670" }, A).textContent = v;
      }
      for (const v of this.xticks || ticks(this.xr, 8)) {
        this.el("text", { x: this.X(v), y: t + ih + 16, "text-anchor": "middle", "font-size": 11, fill: "#5d6670" }, A).textContent = v;
      }
      this.el("path", { d: `M${l},${t}V${t + ih}H${l + iw}`, fill: "none", stroke: "#9aa1a9" }, A);
      if (this.xlabel) this.el("text", { x: l + iw / 2, y: t + ih + 32, "text-anchor": "middle", "font-size": 12, fill: "#5d6670" }, A).textContent = this.xlabel;
      if (this.ylabel) this.el("text", { transform: `translate(12,${t + ih / 2}) rotate(-90)`, "text-anchor": "middle", "font-size": 12, fill: "#5d6670" }, A).textContent = this.ylabel;
    }
    line(xs, ys, { color = "#000", width = 2, dash = "", opacity = 1, fill = "none", layer = this.layer } = {}) {
      const d = xs.map((x, i) => `${i ? "L" : "M"}${this.X(x).toFixed(1)},${this.Y(Math.max(this.yr[0], Math.min(this.yr[1], ys[i]))).toFixed(1)}`).join("");
      return this.el("path", { d, fill, stroke: color, "stroke-width": width, "stroke-dasharray": dash, opacity, "stroke-linejoin": "round" }, layer);
    }
    area(xs, ys, { color = "#000", opacity = .12, layer = this.layer } = {}) {
      const d = `M${this.X(xs[0])},${this.Y(0)}` + xs.map((x, i) => `L${this.X(x).toFixed(1)},${this.Y(Math.min(this.yr[1], ys[i])).toFixed(1)}`).join("") + `L${this.X(xs[xs.length - 1])},${this.Y(0)}Z`;
      return this.el("path", { d, fill: color, opacity, stroke: "none" }, layer);
    }
    dot(x, y, { r = 4, color = "#000", stroke = "none", sw = 0, opacity = 1, layer = this.layer } = {}) {
      return this.el("circle", { cx: this.X(x), cy: this.Y(y), r, fill: color, stroke, "stroke-width": sw, opacity }, layer);
    }
    vline(x, { color = "#000", opacity = .35, dash = "4,3", layer = this.layer } = {}) {
      return this.el("line", { x1: this.X(x), x2: this.X(x), y1: this.pad[0], y2: this.pad[0] + this.ih, stroke: color, opacity, "stroke-dasharray": dash }, layer);
    }
    text(x, y, s, { size = 12, color = "#1f2328", anchor = "middle", weight = 400, layer = this.top } = {}) {
      const t = this.el("text", { x: this.X(x), y: this.Y(y), "font-size": size, fill: color, "text-anchor": anchor, "font-weight": weight }, layer);
      t.textContent = s; return t;
    }
    ellipse(m, S, { color = "#000", k = 1, width = 2, opacity = 1, layer = this.layer } = {}) {
      const [a, b, c] = S, tr = (a + c) / 2, d = Math.sqrt(((a - c) / 2) ** 2 + b * b);
      const l1 = tr + d, l2 = Math.max(tr - d, 1e-9);
      const ang = Math.atan2(l1 - a, b || 1e-12) * 180 / Math.PI;
      const sx = this.iw / (this.xr[1] - this.xr[0]), sy = this.ih / (this.yr[1] - this.yr[0]);
      const cx = this.X(m[0]), cy = this.Y(m[1]);
      return this.el("ellipse", { cx, cy, rx: k * Math.sqrt(l1) * sx, ry: k * Math.sqrt(l2) * sy,
        transform: `rotate(${-ang} ${cx} ${cy})`, fill: "none", stroke: color, "stroke-width": width, opacity }, layer);
    }
    star(x, y, { r = 9, layer = this.top } = {}) {
      const cx = this.X(x), cy = this.Y(y), pts = [];
      for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .42 : r; pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy - rr * Math.sin(a)).toFixed(1)}`); }
      return this.el("polygon", { points: pts.join(" "), fill: "#f5c518", stroke: "#000", "stroke-width": 1 }, layer);
    }
  }
  function niceStep(raw) { const p = 10 ** Math.floor(Math.log10(raw)), f = raw / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; }
  const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  const fmt = (v, d = 2) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d);
  function mix(hexes, ws) {               // trộn màu theo trọng số
    let r = 0, g = 0, b = 0;
    hexes.forEach((h, i) => { const n = parseInt(h.slice(1), 16); r += ws[i] * (n >> 16); g += ws[i] * (n >> 8 & 255); b += ws[i] * (n & 255); });
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }

  function init() { renderMath(); buildTOC(); linkSymbols(); copyButtons(); autoFitMath(); autoHaptics(); }
  return { COLORS, MACROS, renderMath, tex, init, grabTouch, onTap, fitMath, haptic, Plot, npdf, npdf2, randn, seeded, linspace, fmt, mix };
})();
