/* ==========================================================
   Cây "Các bài viết" trong từng bài, dựng từ window.CATALOG (catalog.js).
   - Màn hình rộng: cột ở lề phải (.rail), chia nhóm như trang mục lục.
   - Màn hình hẹp hơn: một mục gập/mở ở cuối mục lục bên trái (trên điện thoại nằm trong ngăn kéo).
   Gốc site tính từ chính đường dẫn của file này, nên bài ở độ sâu nào cũng dùng được.
   ========================================================== */
(() => {
  const src = document.currentScript && document.currentScript.src;
  const root = src ? src.replace(/assets\/js\/sitenav\.js.*$/, "") : "";
  function build() {
    const groups = window.CATALOG || [], layout = document.querySelector(".layout"), toc = document.querySelector(".layout > .toc");
    if (!groups.length || !layout || layout.querySelector(".rail")) return;
    const here = decodeURIComponent(location.pathname).replace(/index\.html$/, "");
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const DOT = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5, #0f9d8f)", "var(--gold)"];
    let curGroup = -1;
    const tree = groups.map((g, i) => {
      const items = g.items.map(it => {
        const cur = here.endsWith("/" + it.path); if (cur) curGroup = i;
        return cur ? `<li class="cur" aria-current="page"><span>${esc(it.name)}</span></li>`
          : `<li><a href="${esc(root + it.path)}">${esc(it.name)}</a></li>`;
      }).join("");
      return `<li class="sn-g" style="--g:${DOT[i % DOT.length]}"><a class="sn-gh" href="${esc(root)}#${esc(g.id)}">${esc(g.title)}<span class="n">${g.items.length}</span></a><ol>${items}</ol></li>`;
    }).join("");
    const total = groups.reduce((s, g) => s + g.items.length, 0);
    const body = `<ol class="sn-tree">${tree}</ol><a class="sn-home" href="${esc(root)}">← Trang mục lục · ${total} bài</a>`;
    // cột phải: hàng có hình nhỏ (thumbs.js), chia nhóm
    const th = window.thumbSVG || (() => "");
    const railTree = groups.map((g, i) => `<li class="sr-g" style="--g:${DOT[i % DOT.length]}"><a class="sr-gh" href="${esc(root)}#${esc(g.id)}">${esc(g.title)}</a><ol>` +
      g.items.map(it => {
        const cur = here.endsWith("/" + it.path);
        const inner = `<span class="rail-thumb">${th(it.thumb)}</span><span class="rail-txt">${esc(it.name)}</span>`;
        return cur ? `<li class="cur" aria-current="page" style="--k:${esc(it.color)}"><span class="rail-item">${inner}</span></li>`
          : `<li style="--k:${esc(it.color)}"><a class="rail-item" href="${esc(root + it.path)}" title="${esc(it.title)}">${inner}</a></li>`;
      }).join("") + "</ol></li>").join("");
    const rail = document.createElement("aside");
    rail.className = "rail sitenav"; rail.setAttribute("aria-label", "Các bài viết");
    rail.innerHTML = `<h4>Các bài viết</h4><ol class="sr-tree">${railTree}</ol><a class="sn-home" href="${esc(root)}">← Trang mục lục · ${total} bài</a>`;
    layout.appendChild(rail); layout.classList.add("has-rail");
    const c = rail.querySelector("li.cur");
    if (c) requestAnimationFrame(() => { rail.scrollTop = Math.max(0, c.offsetTop - rail.clientHeight / 2 + c.offsetHeight / 2); });
    // cuối mục lục trái (màn hình hẹp)
    if (toc) {
      const d = document.createElement("details");
      d.className = "sitenav sn-intoc";
      d.innerHTML = `<summary>Các bài viết khác</summary>${body}`;
      toc.appendChild(d);
    }
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", build) : build();
})();
