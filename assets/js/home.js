/* ==========================================================
   Trang mục lục: dựng thẻ bài từ window.CATALOG (assets/js/catalog.js),
   tìm theo chữ và lọc theo tag. Hình nhỏ trên thẻ là SVG vẽ bằng biến màu
   của theme nên tự đổi theo giao diện Sáng / Tối.
   ========================================================== */
(() => {
  "use strict";
  const groups = window.CATALOG || [];
  const all = groups.flatMap(g => g.items.map(it => ({ ...it, group: g.id })));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // bỏ dấu tiếng Việt để tìm "kafka", "nhat ky" hay "nhật ký" đều ra
  const fold = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

  const thumb = window.thumbSVG;

  /* ---------- dựng trang ---------- */
  const root = document.getElementById("catalog");
  const tagCount = new Map();
  all.forEach(it => it.tags.forEach(t => tagCount.set(t, (tagCount.get(t) || 0) + 1)));

  document.getElementById("stat-articles").textContent = all.length;
  document.getElementById("stat-sims").textContent = all.reduce((s, it) => s + (it.sims || 0), 0);
  document.getElementById("stat-groups").textContent = groups.length;

  root.innerHTML = groups.map(g => `
    <section class="group" id="${esc(g.id)}">
      <h2>${esc(g.title)}</h2>
      <p>${esc(g.desc)}</p>
      <div class="cards">${g.items.map(it => `
        <a class="card" href="${esc(it.path)}" style="--k:${esc(it.color)}" data-path="${esc(it.path)}">
          <div class="thumb">${thumb(it.thumb)}</div>
          <div>
            <span class="name">${esc(it.name)}</span>
            <h3>${esc(it.title)}</h3>
            <p>${esc(it.desc)}</p>
            <div class="meta">${it.tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}
              <span class="n">${it.sections} mục · ${it.sims} mô phỏng</span></div>
          </div>
        </a>`).join("")}
      </div>
    </section>`).join("") + `<p class="empty" hidden>Không có bài nào khớp. Thử từ khoá khác nhé.</p>`;

  /* ---------- tìm và lọc ---------- */
  const input = document.getElementById("q"), chipsEl = document.getElementById("chips"), countEl = document.getElementById("count");
  const tags = [...tagCount.keys()].sort((a, b) => tagCount.get(b) - tagCount.get(a) || a.localeCompare(b)).slice(0, 10);
  chipsEl.innerHTML = tags.map(t => `<button type="button" class="chip" data-tag="${esc(t)}">${esc(t)}</button>`).join("");
  let tag = null;

  // tô đậm chỗ khớp trong tiêu đề và mô tả (so khớp sau khi bỏ dấu)
  function mark(text, q) {
    if (!q) return esc(text);
    const f = fold(text), i = f.indexOf(q);
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
  }
  function apply() {
    const q = fold(input.value.trim());
    let shown = 0;
    all.forEach(it => {
      const card = root.querySelector(`.card[data-path="${CSS.escape(it.path)}"]`);
      const hay = fold([it.name, it.title, it.desc, it.tags.join(" ")].join(" "));
      const ok = (!q || hay.includes(q)) && (!tag || it.tags.includes(tag));
      card.hidden = !ok; if (ok) shown++;
      card.querySelector("h3").innerHTML = mark(it.title, q);
      card.querySelector("p").innerHTML = mark(it.desc, q);
    });
    root.querySelectorAll(".group").forEach(g => { g.hidden = !g.querySelector(".card:not([hidden])"); });
    root.querySelector(".empty").hidden = shown > 0;
    countEl.textContent = shown === all.length ? `${all.length} bài` : `${shown} / ${all.length} bài`;
    const u = new URL(location.href);
    q ? u.searchParams.set("q", input.value.trim()) : u.searchParams.delete("q");
    tag ? u.searchParams.set("tag", tag) : u.searchParams.delete("tag");
    history.replaceState(null, "", u);
  }
  input.addEventListener("input", apply);
  chipsEl.addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return;
    tag = tag === b.dataset.tag ? null : b.dataset.tag;
    chipsEl.querySelectorAll(".chip").forEach(c => c.classList.toggle("on", c.dataset.tag === tag));
    apply();
  });
  // phím "/" để nhảy vào ô tìm kiếm
  document.addEventListener("keydown", e => {
    if (e.key === "/" && document.activeElement !== input && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); }
    if (e.key === "Escape" && document.activeElement === input) { input.value = ""; apply(); }
  });
  // giữ trạng thái tìm/lọc trong URL để chia sẻ được
  const p = new URLSearchParams(location.search);
  if (p.get("q")) input.value = p.get("q");
  if (p.get("tag") && tags.includes(p.get("tag"))) { tag = p.get("tag"); chipsEl.querySelector(`[data-tag="${CSS.escape(tag)}"]`).classList.add("on"); }
  apply();

  /* ---------- cây "Các bài viết" bên trái ---------- */
  (() => {
    const tree = document.querySelector(".sitetree .tree"); if (!tree) return;
    const toc = tree.closest(".toc"), DOT = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)", "var(--gold)"];
    tree.innerHTML = groups.map((g, i) => `<li style="--g:${DOT[i % DOT.length]}"><a class="gh" href="#${esc(g.id)}">${esc(g.title)}<span class="n">${g.items.length}</span></a>` +
      `<ol class="items">${g.items.map(it => `<li><a href="${esc(it.path)}" data-path="${esc(it.path)}">${esc(it.name)}</a></li>`).join("")}</ol></li>`).join("");
    toc.querySelector(".total").textContent = `${all.length} bài · ${groups.length} nhóm`;
    const heads = [...tree.querySelectorAll(".gh")], secs = groups.map(g => document.getElementById(g.id));
    // màn hình hẹp: ngăn kéo mở bằng nút nổi ở góc dưới trái (giống trong các bài)
    const fab = document.createElement("button"), scrim = document.createElement("div");
    fab.type = "button"; fab.className = "toc-fab"; fab.setAttribute("aria-expanded", "false");
    fab.innerHTML = '<span aria-hidden="true">☰</span> Các bài viết<span class="cur"></span>';
    scrim.className = "toc-scrim"; document.body.append(fab); toc.parentNode.insertBefore(scrim, toc);
    const curEl = fab.querySelector(".cur");
    const open = v => { document.body.classList.toggle("toc-open", v); fab.setAttribute("aria-expanded", v); };
    fab.addEventListener("click", () => open(!document.body.classList.contains("toc-open")));
    scrim.addEventListener("click", () => open(false));
    addEventListener("keydown", e => { if (e.key === "Escape") open(false); });
    toc.addEventListener("click", e => { const a = e.target.closest("a.gh"); if (!a) return;
      const wasOpen = document.body.classList.contains("toc-open"); open(false); if (!wasOpen) return;
      e.preventDefault(); const el = document.getElementById(a.getAttribute("href").slice(1));
      requestAnimationFrame(() => el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })); });
    // ô tìm kiếm dính trên cùng cao bao nhiêu thì nhảy tới nhóm chừa bấy nhiêu (trên điện thoại nó cao gấp đôi)
    const finder = document.querySelector(".finder");
    const fh = () => document.documentElement.style.setProperty("--finder-h", finder.offsetHeight + "px");
    addEventListener("resize", fh); fh();
    // tô nhóm đang xem
    let last = -1;
    const spy = () => { let k = -1; secs.forEach((g, i) => { if (g && !g.hidden && g.getBoundingClientRect().top < innerHeight * 0.4) k = i; });
      if (k === last) return; last = k; heads.forEach((h, i) => h.classList.toggle("cur", i === k));
      curEl.textContent = k >= 0 ? " · " + groups[k].title : ""; };
    addEventListener("scroll", spy, { passive: true }); spy();
    // làm mờ bài không khớp khi đang tìm/lọc
    const sync = () => tree.querySelectorAll(".items a").forEach(a => {
      const c = root.querySelector(`.card[data-path="${CSS.escape(a.dataset.path)}"]`); a.classList.toggle("off", !!c && c.hidden); });
    input.addEventListener("input", sync); chipsEl.addEventListener("click", sync); sync();
  })();
})();
