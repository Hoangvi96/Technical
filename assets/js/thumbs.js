/* ==========================================================
   Hình nhỏ cho từng kiểu bài (viewBox 132×100), dùng chung cho trang mục lục
   (home.js) và cột "Các bài viết" trong từng bài (sitenav.js).
   Vẽ bằng biến màu của theme nên tự đổi theo Sáng / Tối; --k là màu nhấn của bài.
   ========================================================== */
(() => {
  /* ---------- hình nhỏ cho từng kiểu bài (viewBox 132×100) ---------- */
  const THUMB = {
    // các ô chỉ dài thêm về bên phải
    log: () => [0, 1, 2].map(r => Array.from({ length: 6 - r }, (_, i) =>
      `<rect x="${12 + i * 18}" y="${20 + r * 24}" width="15" height="17" rx="3" fill="var(--k)" opacity="${0.35 + i * 0.12}"/>`).join("") +
      `<path d="M${14 + (6 - r) * 18} ${28 + r * 24}h8" stroke="var(--k)" stroke-width="2" stroke-dasharray="2 3"/>`).join(""),
    // một luồng quay vòng phục vụ nhiều client
    loop: () => `<circle cx="66" cy="50" r="24" fill="none" stroke="var(--k)" stroke-width="4" stroke-dasharray="110 40" stroke-linecap="round"/>
      <path d="M86 34l6 2-2 6" fill="none" stroke="var(--k)" stroke-width="3" stroke-linecap="round"/>` +
      [0, 1, 2, 3].map(i => `<circle cx="14" cy="${20 + i * 20}" r="5" fill="var(--muted)" opacity=".55"/><path d="M20 ${20 + i * 20}L40 50" stroke="var(--muted)" stroke-opacity=".35"/>`).join("") +
      `<rect x="104" y="38" width="20" height="24" rx="4" fill="var(--k)" opacity=".5"/>`,
    // dữ liệu xếp thành cột, tia quét chỉ đọc 2 cột
    columns: () => Array.from({ length: 6 }, (_, i) => {
      const hot = i === 1 || i === 4;
      return Array.from({ length: 5 }, (_, j) => `<rect x="${14 + i * 18}" y="${16 + j * 14}" width="14" height="11" rx="2" fill="var(--k)" opacity="${hot ? 0.85 : 0.18}"/>`).join("");
    }).join("") + `<path d="M8 88H124" stroke="var(--k)" stroke-width="2"/>`,
    // token ring với các node
    ring: () => `<circle cx="66" cy="50" r="32" fill="none" stroke="var(--k)" stroke-opacity=".35" stroke-width="7"/>` +
      Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 2 * Math.PI - Math.PI / 2;
        return `<circle cx="${(66 + 32 * Math.cos(a)).toFixed(1)}" cy="${(50 + 32 * Math.sin(a)).toFixed(1)}" r="7" fill="var(--k)" opacity="${i < 3 ? 1 : 0.45}"/>`; }).join("") +
      `<path d="M66 50L66 18" stroke="var(--k)" stroke-width="2" stroke-dasharray="3 3"/>`,
    // một tài liệu JSON
    doc: () => `<rect x="30" y="12" width="72" height="78" rx="6" fill="var(--paper)" stroke="var(--k)" stroke-width="2"/>
      <text x="38" y="30" font-family="var(--mono)" font-size="13" fill="var(--k)">{</text>
      <text x="38" y="86" font-family="var(--mono)" font-size="13" fill="var(--k)">}</text>` +
      [0, 1, 2, 3].map(i => `<rect x="${46 + (i === 2 ? 8 : 0)}" y="${36 + i * 11}" width="${[34, 26, 22, 30][i]}" height="5" rx="2.5" fill="var(--k)" opacity="${0.35 + i * 0.12}"/>`).join(""),
    // các điểm trong không gian vector, truy vấn nối tới láng giềng gần
    vector: () => {
      const P = [[24, 30], [40, 70], [58, 22], [62, 60], [80, 40], [96, 74], [108, 28], [30, 52], [88, 58], [72, 80]];
      const q = [70, 50];
      const near = P.map((p, i) => [Math.hypot(p[0] - q[0], p[1] - q[1]), i]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
      return near.map(i => `<path d="M${q[0]} ${q[1]}L${P[i][0]} ${P[i][1]}" stroke="var(--k)" stroke-width="2"/>`).join("") +
        P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${near.includes(i) ? "var(--k)" : "var(--muted)"}" opacity="${near.includes(i) ? 1 : 0.4}"/>`).join("") +
        `<circle cx="${q[0]}" cy="${q[1]}" r="6" fill="none" stroke="var(--k)" stroke-width="3"/>`;
    },
    // các phiên bản của một dòng (MVCC): bản cũ mờ dần
    versions: () => [0, 1, 2].map(i => `<rect x="${18 + i * 14}" y="${16 + i * 22}" width="76" height="18" rx="4" fill="var(--k)" opacity="${[.25, .5, 1][i]}"/>` +
      (i < 2 ? `<path d="M${56 + i * 14} ${34 + i * 22}v4" stroke="var(--k)" stroke-width="2" opacity=".6"/>` : "")).join("") +
      `<text x="66" y="94" text-anchor="middle" font-family="var(--mono)" font-size="9" fill="var(--muted)">xmin · xmax</text>`,
    // kính lúp trên các dòng chữ (inverted index)
    magnify: () => [0, 1, 2, 3, 4].map(r => `<rect x="14" y="${14 + r * 15}" width="${[70, 52, 78, 44, 64][r]}" height="7" rx="3" fill="var(--muted)" opacity=".3"/>`).join("") +
      `<rect x="34" y="29" width="30" height="7" rx="3" fill="var(--k)"/><circle cx="84" cy="54" r="20" fill="none" stroke="var(--k)" stroke-width="5"/><path d="M98 68L118 88" stroke="var(--k)" stroke-width="7" stroke-linecap="round"/>`,
    // cây B-tree: gốc, nhánh, lá
    btree: () => `<rect x="50" y="10" width="32" height="16" rx="4" fill="var(--k)"/>` +
      [22, 66, 110].map(x => `<path d="M66 26L${x} 46" stroke="var(--k)" stroke-width="2" opacity=".6"/><rect x="${x - 16}" y="46" width="32" height="14" rx="4" fill="var(--k)" opacity=".55"/>`).join("") +
      [8, 30, 52, 74, 96, 118].map((x, i) => `<path d="M${[22, 22, 66, 66, 110, 110][i]} 60L${x} 78" stroke="var(--muted)" stroke-opacity=".5" stroke-width="1.5"/><rect x="${x - 9}" y="78" width="18" height="12" rx="3" fill="var(--muted)" opacity=".35"/>`).join(""),
    // bảng có khóa chính và hàng
    table: () => `<rect x="14" y="12" width="104" height="78" rx="6" fill="var(--paper)" stroke="var(--k)" stroke-width="2"/><rect x="14" y="12" width="104" height="16" rx="6" fill="var(--k)"/>` +
      [0, 1, 2, 3].map(r => `<rect x="20" y="${35 + r * 13}" width="16" height="8" rx="2" fill="var(--k)" opacity=".7"/><rect x="42" y="${35 + r * 13}" width="${30 + (r * 17) % 40}" height="8" rx="2" fill="var(--muted)" opacity=".35"/>`).join(""),
    // nhiều nguồn dữ liệu đổ về một engine SQL
    fanin: () => [0, 1, 2, 3].map(i => `<rect x="10" y="${12 + i * 21}" width="30" height="15" rx="4" fill="var(--muted)" opacity=".35"/>` +
      `<path d="M40 ${19.5 + i * 21}C66 ${19.5 + i * 21} 62 50 84 50" fill="none" stroke="var(--k)" stroke-width="2" opacity=".75"/>`).join("") +
      `<rect x="84" y="34" width="38" height="32" rx="7" fill="var(--k)"/><text x="103" y="55" text-anchor="middle" font-family="var(--mono)" font-size="11" font-weight="700" fill="var(--paper)">SQL</text>`,
    // các đường tăng trưởng n, n log n, n², 2ⁿ
    curves: () => `<path d="M14 88H122M14 88V10" stroke="var(--muted)" stroke-opacity=".5" stroke-width="1.5"/>` +
      [[x => 3 + x * 0.25, .35], [x => 3 + x * Math.log2(x + 2) * 0.06, .55], [x => 3 + x * x * 0.0075, .8], [x => 2 ** (x / 15) + 2, 1]].map(([f, o]) =>
        `<path d="${Array.from({ length: 41 }, (_, i) => { const x = i * 2.6, y = Math.max(10, 88 - f(x)); return (i ? "L" : "M") + (14 + x).toFixed(1) + " " + y.toFixed(1); }).join("")}" fill="none" stroke="var(--k)" stroke-width="2.5" stroke-linecap="round" opacity="${o}"/>`).join(""),
    // các làn chạy xen kẽ (goroutine)
    lanes: () => [0, 1, 2, 3].map(r => `<path d="M14 ${22 + r * 19}H118" stroke="var(--muted)" stroke-opacity=".25" stroke-width="1.5"/>` +
      [0, 1, 2].map(j => `<rect x="${18 + j * 34 + r * 7}" y="${16 + r * 19}" width="16" height="12" rx="3" fill="var(--k)" opacity="${0.4 + j * 0.25}"/>`).join("")).join(""),
  };
  window.THUMB = THUMB;
  window.thumbSVG = t => `<svg viewBox="0 0 132 100" aria-hidden="true">${(THUMB[t] || THUMB.log)()}</svg>`;
})();
