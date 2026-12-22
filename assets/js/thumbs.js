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
    // điện thoại gửi câu hỏi tới server, server trả lời
    web: () => `<rect x="14" y="24" width="26" height="46" rx="5" fill="none" stroke="var(--k)" stroke-width="3"/><circle cx="27" cy="63" r="2" fill="var(--k)"/>` +
      `<path d="M46 40H82" stroke="var(--k)" stroke-width="2.5" stroke-dasharray="4 4"/><path d="M78 35l6 5-6 5" fill="none" stroke="var(--k)" stroke-width="2.5"/>` +
      `<path d="M84 58H48" stroke="var(--muted)" stroke-opacity=".6" stroke-width="2.5" stroke-dasharray="4 4"/><path d="M52 53l-6 5 6 5" fill="none" stroke="var(--muted)" stroke-opacity=".6" stroke-width="2.5"/>` +
      [0, 1, 2].map(i => `<rect x="90" y="${22 + i * 18}" width="30" height="14" rx="3" fill="var(--k)" opacity="${0.45 + i * 0.2}"/><circle cx="96" cy="${29 + i * 18}" r="2" fill="var(--paper)"/>`).join(""),
    // các container xếp chồng trên một con tàu
    container: () => [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [1, 2]].map(([c, r]) =>
      `<rect x="${24 + c * 22}" y="${50 - r * 16}" width="20" height="14" rx="2" fill="var(--k)" opacity="${0.4 + ((c + r) % 3) * 0.2}"/>`).join("") +
      `<path d="M14 66H118L108 84H26Z" fill="var(--k)"/><path d="M8 90Q24 84 40 90T72 90T104 90T128 90" fill="none" stroke="var(--k)" stroke-width="2" opacity=".5"/>`,
    // các node, mỗi node có vài Pod, một bộ điều khiển ở giữa
    cluster: () => `<circle cx="66" cy="50" r="13" fill="var(--k)"/><path d="M66 41v18M57 50h18" stroke="var(--paper)" stroke-width="2.5"/>` +
      [[22, 22], [110, 22], [22, 78], [110, 78]].map(([x, y]) => `<path d="M66 50L${x} ${y}" stroke="var(--k)" stroke-opacity=".35" stroke-width="2"/>` +
        `<rect x="${x - 18}" y="${y - 13}" width="36" height="26" rx="6" fill="var(--paper)" stroke="var(--k)" stroke-width="2"/>` +
        [0, 1, 2].map(i => `<circle cx="${x - 9 + i * 9}" cy="${y}" r="3.2" fill="var(--k)" opacity="${i === 2 && y > 50 && x > 66 ? 0.2 : 0.8}"/>`).join("")).join(""),
    // bản đồ: các điểm nối với nhau, một điểm được đánh dấu
    map: () => `<path d="M10 20L46 12L86 22L122 14V84L86 92L46 82L10 90Z" fill="var(--k)" opacity=".1" stroke="var(--k)" stroke-opacity=".4"/>` +
      `<path d="M28 66L50 38L76 56L100 32" fill="none" stroke="var(--k)" stroke-width="2.5" stroke-dasharray="5 4"/>` +
      [[28, 66], [50, 38], [76, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="var(--k)"/>`).join("") +
      `<path d="M100 18c-7 0-12 5-12 11 0 8 12 19 12 19s12-11 12-19c0-6-5-11-12-11z" fill="var(--k)"/><circle cx="100" cy="29" r="4" fill="var(--paper)"/>`,
    // trang tài liệu được trích ra rồi đưa vào khung trả lời
    rag: () => [0, 1].map(i => `<rect x="${12 + i * 8}" y="${16 + i * 8}" width="40" height="52" rx="4" fill="var(--paper)" stroke="var(--muted)" stroke-opacity=".5"/>`).join("") +
      [0, 1, 2, 3].map(r => `<rect x="26" y="${34 + r * 9}" width="${[26, 18, 24, 14][r]}" height="4" rx="2" fill="${r === 1 ? "var(--k)" : "var(--muted)"}" opacity="${r === 1 ? 1 : 0.35}"/>`).join("") +
      `<path d="M66 50H80" stroke="var(--k)" stroke-width="2.5"/><path d="M76 45l6 5-6 5" fill="none" stroke="var(--k)" stroke-width="2.5"/>` +
      `<path d="M86 26h34a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H100l-10 9v-9h-4a6 6 0 0 1-6-6V32a6 6 0 0 1 6-6z" fill="var(--k)" opacity=".85"/>` +
      `<rect x="92" y="36" width="24" height="4" rx="2" fill="var(--paper)"/><rect x="92" y="46" width="16" height="4" rx="2" fill="var(--k)" stroke="var(--paper)"/>`,
    // các mắt xích nối thành chuỗi
    chain: () => [0, 1, 2, 3].map(i => `<rect x="${10 + i * 28}" y="${38 + (i % 2) * 6}" width="34" height="18" rx="9" fill="none" stroke="var(--k)" stroke-width="5" opacity="${0.5 + i * 0.16}"/>`).join(""),
    // đồ thị có nhánh và vòng lặp quay lại
    graph: () => `<path d="M26 50H54M54 50L86 26M54 50L86 74M86 26H110M86 74C108 74 108 50 86 50" fill="none" stroke="var(--k)" stroke-width="2.5" stroke-opacity=".6"/>` +
      `<path d="M86 50C70 50 70 74 86 74" fill="none" stroke="var(--k)" stroke-width="2.5" stroke-dasharray="3 4"/>` +
      [[26, 50, 1], [54, 50, 1], [86, 26, .6], [86, 74, .6], [110, 26, .4]].map(([x, y, o]) => `<circle cx="${x}" cy="${y}" r="9" fill="var(--k)" opacity="${o}"/>`).join("") +
      `<circle cx="54" cy="50" r="13" fill="none" stroke="var(--k)" stroke-width="2"/>`,
    // chồng tài liệu có mục lục
    stack: () => [2, 1, 0].map(i => `<rect x="${28 + i * 10}" y="${18 + i * 8}" width="52" height="64" rx="5" fill="var(--paper)" stroke="var(--k)" stroke-width="2" opacity="${1 - i * 0.25}"/>`).join("") +
      [0, 1, 2, 3, 4].map(r => `<rect x="36" y="${30 + r * 10}" width="${[36, 28, 34, 22, 30][r]}" height="4" rx="2" fill="var(--k)" opacity=".45"/>`).join("") +
      [0, 1, 2].map(r => `<rect x="98" y="${28 + r * 16}" width="22" height="10" rx="3" fill="var(--k)" opacity="${0.5 + r * 0.2}"/><path d="M80 ${44 + r * 6}L98 ${33 + r * 16}" stroke="var(--k)" stroke-opacity=".35"/>`).join(""),
    // các thanh span của một lần chạy (trace)
    trace: () => [[0, 104, 1], [8, 40, .75], [52, 50, .75], [16, 22, .5], [60, 18, .5], [82, 16, .5]].map(([x, w, o], i) =>
      `<rect x="${14 + x}" y="${16 + i * 12}" width="${w}" height="8" rx="3" fill="var(--k)" opacity="${o}"/>`).join("") +
      `<path d="M14 88H118" stroke="var(--muted)" stroke-opacity=".5"/>` + [0, 1, 2, 3, 4].map(i => `<path d="M${14 + i * 26} 85v6" stroke="var(--muted)" stroke-opacity=".5"/>`).join(""),
    // nhiều nguồn vào một cửa, từ cửa ra nhiều hãng
    gateway: () => [0, 1, 2].map(i => `<circle cx="16" cy="${24 + i * 26}" r="6" fill="var(--muted)" opacity=".5"/><path d="M22 ${24 + i * 26}L52 50" stroke="var(--muted)" stroke-opacity=".45" stroke-width="2"/>` +
      `<rect x="96" y="${16 + i * 26}" width="24" height="16" rx="4" fill="var(--k)" opacity="${0.45 + i * 0.2}"/><path d="M80 50L96 ${24 + i * 26}" stroke="var(--k)" stroke-opacity=".6" stroke-width="2"/>`).join("") +
      `<rect x="52" y="32" width="28" height="36" rx="6" fill="var(--k)"/><path d="M60 46h12M60 54h12" stroke="var(--paper)" stroke-width="2.5"/>`,
    // các agent trò chuyện, chuyển việc cho nhau
    agents: () => [[18, 18, 1], [74, 18, .6], [46, 58, .8]].map(([x, y, o]) =>
      `<path d="M${x} ${y}h40a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H${x + 16}l-8 8v-8h-8a6 6 0 0 1-6-6V${y + 6}a6 6 0 0 1 6-6z" fill="var(--k)" opacity="${o}"/>` +
      `<circle cx="${x + 12}" cy="${y + 13}" r="2.4" fill="var(--paper)"/><circle cx="${x + 20}" cy="${y + 13}" r="2.4" fill="var(--paper)"/><circle cx="${x + 28}" cy="${y + 13}" r="2.4" fill="var(--paper)"/>`).join(""),
    // tờ khai: ô đúng có dấu tích, ô sai bị gạch
    form: () => `<rect x="28" y="10" width="76" height="80" rx="6" fill="var(--paper)" stroke="var(--k)" stroke-width="2"/>` +
      [0, 1, 2, 3].map(r => `<rect x="38" y="${22 + r * 17}" width="12" height="4" rx="2" fill="var(--muted)" opacity=".5"/><rect x="54" y="${18 + r * 17}" width="30" height="11" rx="3" fill="none" stroke="var(--k)" stroke-opacity=".6"/>` +
        (r === 2 ? `<path d="M88 ${20 + r * 17}l7 7M95 ${20 + r * 17}l-7 7" stroke="var(--red)" stroke-width="2.5"/>` : `<path d="M88 ${24 + r * 17}l3 3 6-7" fill="none" stroke="var(--k)" stroke-width="2.5"/>`)).join(""),
    // các bước nối tiếp, bước đã xong có dấu lưu
    checkpoint: () => `<path d="M16 50H116" stroke="var(--muted)" stroke-opacity=".4" stroke-width="3"/><path d="M16 50H70" stroke="var(--k)" stroke-width="3"/>` +
      [0, 1, 2, 3, 4].map(i => `<circle cx="${18 + i * 24}" cy="50" r="9" fill="${i < 3 ? "var(--k)" : "var(--paper)"}" stroke="var(--k)" stroke-width="2"/>` +
        (i < 3 ? `<path d="M${14 + i * 24} 50l3 3 6-6" fill="none" stroke="var(--paper)" stroke-width="2"/>` : "")).join("") +
      `<path d="M70 26v10M64 32l6 6 6-6" fill="none" stroke="var(--k)" stroke-width="2.5"/><rect x="58" y="70" width="24" height="16" rx="3" fill="var(--k)" opacity=".5"/><rect x="63" y="70" width="14" height="6" fill="var(--paper)"/>`,
    // các khối trong một quy trình tự động
    flow: () => [[12, 40], [48, 18], [48, 62], [86, 40]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="30" height="22" rx="6" fill="var(--k)" opacity="${[1, .6, .6, .85][i]}"/>`).join("") +
      `<path d="M42 51C46 51 44 29 48 29M42 51C46 51 44 73 48 73M78 29C82 29 82 51 86 51M78 73C82 73 82 51 86 51" fill="none" stroke="var(--k)" stroke-width="2"/>` +
      `<path d="M116 51H124" stroke="var(--k)" stroke-width="2"/><circle cx="101" cy="51" r="4" fill="var(--paper)"/>`,
    // kho model: lưới các ô, một ô nổi bật
    hub: () => [0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<rect x="${16 + c * 26}" y="${14 + r * 26}" width="22" height="22" rx="5" fill="var(--k)" opacity="${r === 1 && c === 2 ? 1 : 0.15 + ((r * 4 + c) % 4) * 0.1}"/>`).join("")).join("") +
      `<path d="M73 47l3 3 6-6" fill="none" stroke="var(--paper)" stroke-width="2.5"/>`,
    // nhiều ứng dụng đứng trên một nền chung
    platform: () => [0, 1, 2, 3].map(i => `<rect x="${16 + i * 26}" y="${18 + (i % 2) * 8}" width="20" height="${30 - (i % 2) * 8}" rx="4" fill="var(--k)" opacity="${0.45 + i * 0.12}"/>`).join("") +
      [0, 1, 2].map(r => `<rect x="12" y="${54 + r * 11}" width="108" height="8" rx="3" fill="var(--k)" opacity="${0.85 - r * 0.25}"/>`).join(""),
    // phễu: số người rơi dần qua từng bước
    funnel: () => [[0, 104], [1, 80], [2, 56], [3, 34]].map(([i, w]) => `<rect x="${66 - w / 2}" y="${14 + i * 19}" width="${w}" height="15" rx="4" fill="var(--k)" opacity="${1 - i * 0.2}"/>`).join("") +
      `<path d="M100 40l10 6M92 59l10 6M82 78l10 6" stroke="var(--red)" stroke-width="2" stroke-dasharray="2 3"/>`,
  };
  window.THUMB = THUMB;
  window.thumbSVG = t => `<svg viewBox="0 0 132 100" aria-hidden="true">${(THUMB[t] || THUMB.log)()}</svg>`;
})();
