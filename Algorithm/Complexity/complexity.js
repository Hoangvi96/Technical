/* ==========================================================
   Độ phức tạp thuật toán: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, makeCanvas, line, circle, text, rrect, arrow, animLoop, player, seg, slider, check, setHTML, RD } = Notes;

/* ---------- tiện ích chung ---------- */
const C = v => css('--' + v);
const withAlpha = (g, a, fn) => { const o = g.globalAlpha; g.globalAlpha = a; fn(); g.globalAlpha = o; };
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
const sup = s => String(s).split('').map(c => SUP[c] || c).join('');
const vi = x => Math.round(x).toLocaleString('vi-VN');
const nice = v => v >= 100 ? vi(v) : v >= 10 ? v.toFixed(0) : v.toFixed(1).replace('.', ',');
/* số lớn cho theo log10: dưới 10^15 in đủ, lớn hơn thì 10^k */
const fmtBig = l => l < 15 ? vi(10 ** l) : '10' + sup(Math.floor(l));
/* log10(n!) : cộng thẳng khi nhỏ, Stirling khi lớn */
const lfact = n => { if (n <= 170) { let s = 0; const f = Math.floor(n); for (let i = 2; i <= f; i++) s += Math.log10(i); return s + (n - f) * Math.log10(f + 1); }
  return (n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n)) / Math.LN10; };
/* thời gian từ log10(giây) */
function fmtTime(ls) {
  if (ls < -9) return '< 1 ns';
  if (ls < -6) return nice(10 ** (ls + 9)) + ' ns';
  if (ls < -3) return nice(10 ** (ls + 6)) + ' µs';
  if (ls < 0) return nice(10 ** (ls + 3)) + ' ms';
  if (ls < Math.log10(60)) return nice(10 ** ls) + ' giây';
  if (ls < Math.log10(3600)) return nice(10 ** ls / 60) + ' phút';
  if (ls < Math.log10(86400)) return nice(10 ** ls / 3600) + ' giờ';
  if (ls < Math.log10(3.156e7)) return nice(10 ** ls / 86400) + ' ngày';
  const ly = ls - Math.log10(3.156e7);
  return ly < 6 ? nice(10 ** ly) + ' năm' : '≈ 10' + sup(Math.floor(ly)) + ' năm';
}
/* các lớp độ phức tạp, mỗi hàm trả về log10(số bước) */
const CLS = [
  ['O(1)', n => 0],
  ['O(log n)', n => Math.log10(Math.max(1, Math.log2(n)))],
  ['O(n)', n => Math.log10(n)],
  ['O(n log n)', n => Math.log10(n * Math.max(1, Math.log2(n)))],
  ['O(n²)', n => 2 * Math.log10(n)],
  ['O(n³)', n => 3 * Math.log10(n)],
  ['O(2ⁿ)', n => n * Math.log10(2)],
  ['O(n!)', n => lfact(n)],
];
/* RNG có seed để mô phỏng lặp lại được */
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { math: ["var(--c1)", 50, "toán học"], theory: ["var(--c4)", 78, "lý thuyết độ phức tạp"], algo: ["var(--c5)", 106, "thuật toán"] }, [
  ["1894", "math", "Ký hiệu O", "Paul Bachmann dùng chữ O trong cuốn Analytische Zahlentheorie để nói một hàm lớn cỡ chừng nào, bỏ qua hằng số."],
  ["1909", "math", "Landau", "Edmund Landau dùng O và thêm o nhỏ trong sách về số nguyên tố, làm ký hiệu phổ biến. Nhiều nơi gọi là ký hiệu Landau."],
  ["1936", "theory", "Máy Turing", "Alan Turing định nghĩa máy Turing: một mô hình tính toán đủ đơn giản để đếm được từng bước, nền cho mọi phép đo độ phức tạp sau này."],
  ["1945", "algo", "Merge sort", "John von Neumann mô tả merge sort: chia đôi, sắp hai nửa, trộn lại. Một trong những thuật toán O(n log n) đầu tiên."],
  ["1961", "algo", "Quicksort", "Tony Hoare công bố quicksort: trung bình O(n log n), xấu nhất O(n²), nhưng nhanh trong thực tế nhờ sắp xếp tại chỗ."],
  ["1962", "algo", "Karatsuba", "Anatoly Karatsuba nhân hai số n chữ số trong O(n^1,585), phá giả thuyết của Kolmogorov rằng không thể nhanh hơn n²."],
  ["1965", "theory", "Hartmanis–Stearns", "Bài báo On the computational complexity of algorithms đo độ khó bằng số bước theo độ dài đầu vào. Ngành lý thuyết độ phức tạp ra đời; hai ông nhận giải Turing năm 1993."],
  ["1971", "theory", "P và NP", "Stephen Cook chứng minh SAT là NP-đầy đủ. Câu hỏi P = NP? tới nay vẫn chưa ai trả lời và là một trong bảy bài toán thiên niên kỷ."],
  ["1976", "theory", "O, Ω, Θ", "Donald Knuth viết Big Omicron and big Omega and big Theta, đề xuất dùng thống nhất bộ ba ký hiệu này khi phân tích thuật toán."],
  ["2022", "algo", "pdqsort trong Go", "Go 1.19 đổi sort sang pdqsort: quicksort phát hiện được khi đang đi vào trường hợp xấu và chuyển sang heap sort, giữ O(n log n)."],
], 6);

/* ==========================================================
   1. Lật từng trang và mở giữa
   ========================================================== */
(() => {
  const box = $('w_search'), W = 760, H = 290, [cv, g] = makeCanvas(box, W, H);
  const ctl = el('div', { className: 'controls' }, box), cap = el('div', { className: 'readout' }, box);
  let n = 1000, tp = .73, B = 0, run = false, T = 0, bin = [];
  seg(ctl, [[16, '16 trang'], [1000, '1.000 trang'], [1e6, '1.000.000 trang']], 1000, v => { n = v; reset(); });
  const sl = slider(ctl, 'Vị trí của "Minh"', 1, 100, 1, 73, v => v + '%');
  sl.addEventListener('input', () => { tp = sl.value / 100; reset(); });
  const pb = el('button', { className: 'btn primary', textContent: '▶ Chạy' }, ctl);
  const rb = el('button', { className: 'btn', textContent: '↺ Làm lại' }, ctl);
  const target = () => Math.min(n - 1, Math.max(0, Math.round(tp * n) - 1));
  const linN = () => target() + 1;
  function reset() {
    B = 0; run = false; T = 0; pb.textContent = '▶ Chạy';
    const t = target(); bin = []; let lo = 0, hi = n - 1;
    while (lo <= hi) { const m = (lo + hi) >> 1; bin.push([lo, hi, m]); if (m === t) break; if (m < t) lo = m + 1; else hi = m - 1; }
    draw();
  }
  const done = () => B >= Math.max(linN(), bin.length);
  pb.onclick = () => { if (done()) { B = 0; T = 0; } run = !run; pb.textContent = run ? '❚❚ Dừng' : '▶ Chạy'; };
  rb.onclick = reset;
  const X0 = 40, X1 = 720, LW = X1 - X0, px = i => X0 + LW * i / n;
  function strip(y) {
    rrect(g, X0, y, LW, 38, 6, C('paper'), C('line'), 1.2);
    if (n <= 64) for (let i = 1; i < n; i++) line(g, [px(i), y], [px(i), y + 38], C('faint'), 1);
  }
  function marker(y) {
    const x = px(target() + .5);
    g.fillStyle = C('gold'); g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x - 6, y - 12); g.lineTo(x + 6, y - 12); g.closePath(); g.fill();
    text(g, 'Minh', x, y - 20, C('ink'), 'center', 11.5, true);
  }
  function draw() {
    g.clear();
    const t = target(), ln = Math.min(Math.floor(B), linN()), bk = Math.min(Math.floor(B), bin.length);
    // hàng 1: tìm tuyến tính
    text(g, '📖 Lật từng trang: O(n)', X0, 30, C('ink'), 'left', 14, true);
    strip(60);
    withAlpha(g, .45, () => rrect(g, X0, 60, Math.max(0, px(ln) - X0), 38, 6, C('orange')));
    if (ln > 0 && ln <= n) line(g, [px(ln), 56], [px(ln), 102], C('orange'), 2.5);
    marker(60);
    text(g, 'bước: ' + vi(ln), X1, 30, C('orange'), 'right', 14, true);
    // hàng 2: tìm nhị phân
    text(g, '✂️ Mở giữa, bỏ một nửa: O(log n)', X0, 160, C('ink'), 'left', 14, true);
    strip(190);
    const [lo, hi, m] = bk ? bin[bk - 1] : [0, n - 1, -1];
    withAlpha(g, .25, () => { if (lo > 0) rrect(g, X0, 190, px(lo) - X0, 38, 6, C('muted')); if (hi < n - 1) rrect(g, px(hi + 1), 190, X1 - px(hi + 1), 38, 6, C('muted')); });
    withAlpha(g, .22, () => rrect(g, px(lo), 190, Math.max(2, px(hi + 1) - px(lo)), 38, 4, C('accent')));
    for (let k = 0; k < bk; k++) { const x = px(bin[k][2] + .5); line(g, [x, 186], [x, 232], k === bk - 1 ? C('accent') : C('muted'), k === bk - 1 ? 2.5 : 1); }
    marker(190);
    text(g, 'bước: ' + bk, X1, 160, C('accent'), 'right', 14, true);
    text(g, 'trang 1', X0, 248, C('muted'), 'left', 11);
    text(g, 'trang ' + vi(n), X1, 248, C('muted'), 'right', 11);
    const lg = Math.ceil(Math.log2(n + 1));
    setHTML(cap, done()
      ? `Xong. Lật từng trang: <b style="color:var(--orange)">${vi(linN())} bước</b>; mở giữa: <b style="color:var(--accent)">${bin.length} bước</b> (không bao giờ quá ⌈log₂(n+1)⌉ = ${lg}). Với n = 1.000.000, mở giữa chỉ cần tối đa 20 lần, còn lật từng trang có thể tới 1 triệu lần.`
      : B === 0 ? `Danh bạ ${vi(n)} trang, "Minh" ở trang ${vi(t + 1)}. Hai cách được chạy với <b>cùng tốc độ bước</b> (tốc độ tăng dần để đỡ phải chờ). Bấm ▶ Chạy.`
      : bk >= bin.length ? `Mở giữa đã tìm thấy sau <b>${bin.length} bước</b>. Lật từng trang vẫn đang ở bước ${vi(ln)} / ${vi(linN())}…`
      : `Lần mở thứ ${bk}: còn lại khoảng trang ${vi(lo + 1)}–${vi(hi + 1)} (${vi(hi - lo + 1)} trang). Mỗi lần mở bỏ được một nửa.`);
  }
  animLoop(box, dt => { if (!run) return; T += dt; B += 3 * 2.6 ** T * dt; if (done()) { B = Math.max(linN(), bin.length); run = false; pb.textContent = '▶ Chạy lại'; } draw(); });
  reset(); RD.push(draw);
})();

/* ==========================================================
   2. Kẹp f(n) bằng c·g(n)
   ========================================================== */
(() => {
  const box = $('w_bigo'), W = 760, H = 320, [cv, g] = makeCanvas(box, W, H);
  const ctl = el('div', { className: 'controls' }, box), cap = el('div', { className: 'readout' }, box);
  const sc = slider(ctl, 'c =', 1, 6, .1, 2, v => v.toFixed(1).replace('.', ','));
  let low = false;
  check(ctl, 'Hiện chặn dưới 2·n² (Ω)', v => { low = v; draw(); });
  sc.addEventListener('input', draw);
  const f = n => 3 * n * n + 5 * n + 20, NM = 20, YM = 2000;
  const X0 = 64, X1 = 730, Y0 = 282, Y1 = 18;
  const px = n => X0 + (X1 - X0) * n / NM, py = y => Y0 - (Y0 - Y1) * y / YM;
  function curve(fn, col, w, dash) {
    g.save(); g.beginPath(); g.rect(X0, Y1, X1 - X0, Y0 - Y1); g.clip();
    g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath();
    for (let i = 0; i <= 400; i++) { const n = NM * i / 400, y = py(fn(n)); i ? g.lineTo(px(n), y) : g.moveTo(px(n), y); }
    g.stroke(); g.setLineDash([]); g.restore();
  }
  function draw() {
    g.clear(); const c = +sc.value;
    for (let y = 0; y <= YM; y += 500) { line(g, [X0, py(y)], [X1, py(y)], C('faint'), 1); text(g, vi(y), X0 - 8, py(y), C('muted'), 'right', 11); }
    for (let n = 0; n <= NM; n += 5) text(g, String(n), px(n), Y0 + 14, C('muted'), 'center', 11);
    text(g, 'n', X1, Y0 + 14, C('muted'), 'right', 12, true);
    line(g, [X0, Y0], [X1, Y0], C('line'), 1.4); line(g, [X0, Y0], [X0, Y1], C('line'), 1.4);
    // vùng f vượt c·n²
    withAlpha(g, .28, () => { for (let i = 0; i < 400; i++) { const n = NM * (i + .5) / 400; if (f(n) > c * n * n) {
      g.fillStyle = C('red'); const yt = py(Math.min(YM, f(n))), yb = py(Math.min(YM, c * n * n)); g.fillRect(px(n) - 1, yt, (X1 - X0) / 400 + 1, yb - yt); } } });
    let n0 = null;
    if (c > 3) { n0 = (5 + Math.sqrt(25 + 80 * (c - 3))) / (2 * (c - 3)); }
    if (n0 !== null && n0 <= NM) {
      line(g, [px(n0), Y1], [px(n0), Y0], C('green'), 1.5, [5, 4]);
      text(g, 'n₀ ≈ ' + n0.toFixed(1).replace('.', ','), px(n0) + 6, Y1 + 12, C('green'), 'left', 12, true);
      withAlpha(g, .07, () => { g.fillStyle = C('green'); g.fillRect(px(n0), Y1, X1 - px(n0), Y0 - Y1); });
    }
    curve(n => c * n * n, C('accent'), 2.5);
    if (low) curve(n => 2 * n * n, C('green'), 2, [6, 4]);
    curve(f, C('orange'), 2.8);
    // chú thích
    const lg = [[C('orange'), 'f(n) = 3n² + 5n + 20'], [C('accent'), 'c·n² với c = ' + c.toFixed(1).replace('.', ',')]];
    if (low) lg.push([C('green'), '2·n² (chặn dưới)']);
    lg.forEach(([col, s], i) => { line(g, [X0 + 16, Y1 + 14 + i * 20], [X0 + 40, Y1 + 14 + i * 20], col, 3); text(g, s, X0 + 48, Y1 + 14 + i * 20, C('ink'), 'left', 12.5, true); });
    setHTML(cap, c <= 3
      ? `Với c = ${c.toFixed(1).replace('.', ',')}, f(n) <b style="color:var(--red)">luôn vượt</b> c·n² dù n lớn đến đâu, vì riêng 3n² đã ≥ c·n². Tăng c lên trên 3.`
      : n0 > NM ? `c = ${c.toFixed(1).replace('.', ',')} đủ lớn, nhưng chỉ từ n₀ ≈ ${n0.toFixed(0)} trở đi f(n) mới nằm dưới c·n², ngoài khung hình. Tăng c thêm chút nữa.`
      : `Từ <b>n₀ ≈ ${n0.toFixed(1).replace('.', ',')}</b> trở đi, f(n) ≤ ${c.toFixed(1).replace('.', ',')}·n² mãi mãi, nên <b>f(n) = O(n²)</b>. Phần đỏ bên trái n₀ không quan trọng: định nghĩa chỉ đòi "từ một lúc nào đó".` +
        (low ? ` Đường xanh lá: f(n) ≥ 2n² với mọi n, nên f(n) = Ω(n²). Có cả O lẫn Ω ⇒ <b>f(n) = Θ(n²)</b>.` : ''));
  }
  draw(); RD.push(draw);
})();

/* ==========================================================
   3. Cuộc đua tăng trưởng
   ========================================================== */
(() => {
  const box = $('w_growth'), W = 760, H = 330, [cv, g] = makeCanvas(box, W, H);
  const ctl = el('div', { className: 'controls' }, box);
  const chips = el('div', { className: 'chips' }, box);
  const tbl = el('div', { className: 'scroll' }, box), cap = el('div', { className: 'readout' }, box);
  let logMode = false;
  const sn = slider(ctl, 'n =', 2, 60, 1, 20);
  seg(ctl, [[false, 'Thang thường'], [true, 'Thang log']], false, v => { logMode = v; draw(); });
  const on = CLS.map(() => true);
  CLS.forEach(([nm], i) => { const b = el('span', { className: 'chip on', textContent: nm }, chips); b.style.color = K(i);
    b.onclick = () => { on[i] = !on[i]; b.classList.toggle('on', on[i]); b.style.opacity = on[i] ? 1 : .45; draw(); }; });
  sn.addEventListener('input', draw);
  const X0 = 70, X1 = 680, Y0 = 296, Y1 = 16;
  function draw() {
    g.clear(); const N = +sn.value;
    const YM = logMode ? Math.max(1, Math.max(...CLS.map(([, L], i) => on[i] ? L(N) : 0)) * 1.05) : N * N * 1.15;
    const px = n => X0 + (X1 - X0) * (n - 1) / (N - 1), py = v => Y0 - (Y0 - Y1) * v / YM;
    // lưới
    const ticks = logMode ? (() => { const st = Math.max(1, Math.ceil(YM / 6)); const a = []; for (let v = 0; v <= YM; v += st) a.push([v, v === 0 ? '1' : '10' + sup(v)]); return a; })()
      : [0, .25, .5, .75, 1].map(f => [YM / 1.15 * f, vi(YM / 1.15 * f)]);
    ticks.forEach(([v, s]) => { line(g, [X0, py(v)], [X1, py(v)], C('faint'), 1); text(g, s, X0 - 8, py(v), C('muted'), 'right', 11); });
    [1, Math.round(N / 2), N].forEach(n => text(g, String(n), px(n), Y0 + 14, C('muted'), 'center', 11));
    text(g, 'n', X1 + 10, Y0 + 14, C('muted'), 'left', 12, true);
    line(g, [X0, Y0], [X1, Y0], C('line'), 1.4); line(g, [X0, Y0], [X0, Y1], C('line'), 1.4);
    const ends = [];
    CLS.forEach(([nm, L], i) => {
      if (!on[i]) return;
      g.save(); g.beginPath(); g.rect(X0, Y1 - 2, X1 - X0 + 2, Y0 - Y1 + 4); g.clip();
      g.strokeStyle = K(i); g.lineWidth = 2.6; g.beginPath();
      let exit = null;
      for (let k = 0; k <= 300; k++) { const n = 1 + (N - 1) * k / 300, v = logMode ? L(n) : 10 ** L(n), y = py(v);
        if (y < Y1 && exit === null) exit = n;
        k ? g.lineTo(px(n), Math.max(Y1 - 50, y)) : g.moveTo(px(n), Math.max(Y1 - 50, y)); }
      g.stroke(); g.restore();
      if (exit !== null) ends.push([px(exit), Y1 - 4, nm + ' ↑', i, 'top']);
      else { const v = logMode ? L(N) : 10 ** L(N); ends.push([X1 + 6, py(v), nm, i, 'side']); }
    });
    // nhãn ở cuối đường, tránh đè nhau
    const side = ends.filter(e => e[4] === 'side').sort((a, b) => b[1] - a[1]);
    side.forEach((e, k) => { e[1] = Math.min(Y0, e[1]); if (k && side[k - 1][1] - e[1] < 15) e[1] = side[k - 1][1] - 15; });
    side.forEach(([x, y, s, i]) => text(g, s, x, y, K(i), 'left', 12, true));
    ends.filter(e => e[4] === 'top').sort((a, b) => a[0] - b[0]).forEach(([x, y, s, i], k) => text(g, s, x, y + 14 + (k % 3) * 14, K(i), 'center', 11.5, true));
    // bảng thời gian
    const NS = [10, 100, 1000, 1e6, N];
    tbl.innerHTML = `<table class="t" style="font-size:13.5px"><tr><th>Lớp</th>${NS.map((n, j) => `<th>${j === 4 ? '<b>n = ' + N + '</b> (đang kéo)' : 'n = ' + vi(n)}</th>`).join('')}</tr>` +
      CLS.map(([nm, L], i) => `<tr><td><b style="color:${K(i)}">${nm}</b></td>${NS.map(n => { const ls = L(n) - 9;
        return `<td style="${ls > 0 ? 'color:var(--red);font-weight:600' : ''}">${fmtTime(ls)}</td>`; }).join('')}</tr>`).join('') + '</table>';
    const out = CLS.filter((c, i) => on[i] && (logMode ? c[1](N) : 10 ** c[1](N)) > YM).map(c => c[0]);
    setHTML(cap, logMode
      ? `Thang log: mỗi vạch là <b>gấp 10 lần</b>. Đa thức (n, n², n³) thành các đường gần thẳng, còn 2ⁿ và n! vẫn cong vút lên. Ở n = ${N}: n! ≈ ${fmtBig(CLS[7][1](N))} bước, n³ chỉ ${fmtBig(CLS[5][1](N))}.`
      : out.length ? `Ở n = ${N}, <b>${out.join(', ')}</b> đã vượt khỏi khung (khung cao bằng n²). Kéo n xuống còn 10 để thấy lúc đầu chúng chưa ghê gớm gì; sau đó chúng bỏ xa mọi đường khác.`
      : `Ở n nhỏ các đường gần nhau. Kéo n lên và xem đường nào rời khung trước.`);
  }
  draw(); RD.push(draw);
})();

/* ==========================================================
   4. Đếm phép trong từng đoạn code
   ========================================================== */
(() => {
  const box = $('w_code'), W = 760, H = 210;
  const ctl = el('div', { className: 'controls' }, box);
  const pre = el('pre', { className: 'code' }, box); pre.style.margin = '12px 0';
  const [cv, g] = makeCanvas(box, W, H);
  const ctl2 = el('div', { className: 'controls' }, box), cap = el('div', { className: 'readout' }, box);
  const k = s => `<span class="k">${s}</span>`, nn = s => `<span class="n">${s}</span>`;
  // mỗi đoạn: code (dòng có ★ là dòng được đếm), hàm đếm chạy thật, công thức, kết luận
  const SN = {
    one: { code: [`${k('for')} i := ${nn(0)}; i &lt; n; i++ {`, `★    sum += a[i]`, `}`],
      run: n => { let c = 0; for (let i = 0; i < n; i++) c++; return c; }, f: 'n', big: 'O(n)' },
    two: { code: [`${k('for')} i := ${nn(0)}; i &lt; n; i++ {`, `    ${k('for')} j := ${nn(0)}; j &lt; n; j++ {`, `★        count++`, `    }`, `}`],
      run: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c++; return c; }, f: 'n²', big: 'O(n²)' },
    tri: { code: [`${k('for')} i := ${nn(0)}; i &lt; n; i++ {`, `    ${k('for')} j := ${nn(0)}; j &lt; i; j++ {   <span class="c">// j chỉ chạy tới i</span>`, `★        ${k('if')} a[i] == a[j] { dup++ }`, `    }`, `}`],
      run: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) c++; return c; }, f: 'n(n−1)/2', big: 'O(n²): vẫn bậc hai, chỉ bớt một nửa hằng số' },
    dbl: { code: [`${k('for')} i := ${nn(1)}; i &lt; n; i *= ${nn(2)} {`, `★    steps++`, `}`],
      run: n => { let c = 0; for (let i = 1; i < n; i *= 2) c++; return c; }, f: '⌈log₂ n⌉', big: 'O(log n)' },
    nlog: { code: [`${k('for')} i := ${nn(0)}; i &lt; n; i++ {`, `    ${k('for')} j := ${nn(1)}; j &lt; n; j *= ${nn(2)} {`, `★        work++`, `    }`, `}`],
      run: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 1; j < n; j *= 2) c++; return c; }, f: 'n·⌈log₂ n⌉', big: 'O(n log n)' },
    seq: { code: [`${k('for')} i := ${nn(0)}; i &lt; n; i++ {`, `★    sum += a[i]`, `}`, `${k('for')} j := ${nn(0)}; j &lt; n; j++ {`, `★    mx = max(mx, a[j])`, `}`],
      run: n => { let c = 0; for (let i = 0; i < n; i++) c++; for (let j = 0; j < n; j++) c++; return c; }, f: '2n', big: 'O(n): tuần tự thì cộng, bỏ hằng số 2' },
    hid: { code: [`<span class="c">// trông như một vòng lặp…</span>`, `${k('for')} _, x := ${k('range')} a {`, `★    ${k('if')} slices.Contains(b, x) {   <span class="c">// …nhưng Contains duyệt cả b</span>`, `        common++`, `    }`, `}`],
      run: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c++; return c; }, f: 'n·m (ở đây m = n)', big: 'O(n·m) = O(n²) nếu hai slice cùng cỡ. Đổi b thành map: O(n + m)' },
  };
  let key = 'two';
  seg(ctl, [['one', '1 vòng'], ['two', '2 vòng lồng'], ['tri', 'Tam giác'], ['dbl', 'i *= 2'], ['nlog', 'n × log n'], ['seq', 'Nối tiếp'], ['hid', 'Vòng ẩn']], 'two', v => { key = v; draw(); });
  const sn = slider(ctl2, 'n =', 1, 1000, 1, 100);
  sn.addEventListener('input', draw);
  const cache = {};
  const series = kk => cache[kk] || (cache[kk] = Array.from({ length: 101 }, (_, i) => { const n = Math.max(1, i * 10); return [n, SN[kk].run(n)]; }));
  const X0 = 70, X1 = 730, Y0 = 180, Y1 = 14;
  function draw() {
    const s = SN[key], n = +sn.value;
    pre.innerHTML = s.code.map(l => l.startsWith('★') ? `<span style="display:inline-block;min-width:100%;background:#2a4366;border-radius:4px;margin:0 -6px;padding:0 6px">${l.slice(1)}   <span class="c">← đếm dòng này</span></span>` : l).join('\n');
    g.clear();
    const ser = series(key), ym = Math.max(1, ser[ser.length - 1][1]);
    const px = v => X0 + (X1 - X0) * v / 1000, py = v => Y0 - (Y0 - Y1) * v / ym;
    [0, .5, 1].forEach(f => { line(g, [X0, py(ym * f)], [X1, py(ym * f)], C('faint'), 1); text(g, vi(ym * f), X0 - 8, py(ym * f), C('muted'), 'right', 11); });
    [0, 250, 500, 750, 1000].forEach(v => text(g, String(v), px(v), Y0 + 14, C('muted'), 'center', 11));
    line(g, [X0, Y0], [X1, Y0], C('line'), 1.4);
    g.strokeStyle = C('accent'); g.lineWidth = 2.5; g.beginPath(); ser.forEach(([x, y], i) => i ? g.lineTo(px(x), py(y)) : g.moveTo(px(x), py(y))); g.stroke();
    const c1 = s.run(n), c2 = n * 2 <= 1000 ? s.run(n * 2) : null;
    line(g, [px(n), Y0], [px(n), py(c1)], C('orange'), 1.2, [4, 4]);
    circle(g, [px(n), py(c1)], 6, C('paper'), C('orange'), 2);
    if (c2 !== null) { circle(g, [px(2 * n), py(c2)], 5, C('paper'), C('red'), 2); text(g, '2n', px(2 * n), py(c2) - 14, C('red'), 'center', 11.5, true); }
    text(g, 'số lần dòng tô sáng chạy', X0 + 8, Y1 + 4, C('muted'), 'left', 11.5);
    setHTML(cap, `n = <b>${vi(n)}</b> → dòng được đếm chạy <b style="color:var(--orange)">${vi(c1)}</b> lần` +
      (c2 !== null ? `; n = ${vi(2 * n)} → <b style="color:var(--red)">${vi(c2)}</b> lần (gấp <b>${(c2 / Math.max(1, c1)).toFixed(2).replace('.', ',')}</b>).` : '.') +
      ` Công thức đếm: <code>${s.f}</code>. Kết luận: <b>${s.big}</b>.`);
  }
  draw(); RD.push(draw);
})();

/* ==========================================================
   5. Cây đệ quy
   ========================================================== */
(() => {
  const box = $('w_tree'), W = 760, H = 340, [cv, g] = makeCanvas(box, W, H);
  const ctl = el('div', { className: 'controls' }, box);
  const KINDS = {
    merge: { name: 'Merge sort, n = 16', rec: 'T(n) = 2T(n/2) + n' },
    bin: { name: 'Tìm nhị phân, n = 16', rec: 'T(n) = T(n/2) + 1' },
    fib: { name: 'fib(6) ngây thơ', rec: 'T(n) = T(n−1) + T(n−2) + 1' },
    memo: { name: 'fib(6) có memo', rec: 'mỗi giá trị tính một lần' },
  };
  let kind = 'merge', root, levels, maxD;
  function build() {
    const memo = new Set();
    const mk = (label, work, d, kids, hit) => ({ label, work, d, kids: kids || [], hit });
    const merge = (n, d) => mk(String(n), n, d, n > 1 ? [merge(n / 2, d + 1), merge(n / 2, d + 1)] : []);
    const bin = (n, d) => mk(String(n), 1, d, n > 1 ? [bin(n / 2, d + 1)] : []);
    const fib = (n, d) => mk('f' + n, 1, d, n >= 2 ? [fib(n - 1, d + 1), fib(n - 2, d + 1)] : []);
    const fm = (n, d) => { if (n >= 2 && memo.has(n)) return mk('f' + n, 1, d, [], true);
      const kids = n >= 2 ? [fm(n - 1, d + 1), fm(n - 2, d + 1)] : []; memo.add(n); return mk('f' + n, 1, d, kids); };
    root = kind === 'merge' ? merge(16, 0) : kind === 'bin' ? bin(16, 0) : kind === 'fib' ? fib(6, 0) : fm(6, 0);
    // xếp lá theo thứ tự DFS, nút trong nằm giữa các con
    let leaf = 0; levels = []; maxD = 0;
    const lay = nd => { maxD = Math.max(maxD, nd.d); (levels[nd.d] = levels[nd.d] || []).push(nd);
      if (!nd.kids.length) nd.x = leaf++; else { nd.kids.forEach(lay); nd.x = (nd.kids[0].x + nd.kids[nd.kids.length - 1].x) / 2; } };
    lay(root); root.leaves = leaf;
  }
  const X0 = 24, X1 = 640;
  function draw(step) {
    g.clear();
    const L = root.leaves, slot = (X1 - X0) / Math.max(L, 1), bw = Math.min(46, slot - 4), LH = Math.min(54, 280 / (maxD + 1));
    const P = nd => [X0 + slot * (nd.x + .5), 40 + nd.d * LH];
    text(g, 'việc ở tầng', 700, 12, C('muted'), 'center', 11.5, true);
    const walk = nd => nd.kids.forEach(c => { if (c.d <= step) { line(g, [P(nd)[0], P(nd)[1] + 11], [P(c)[0], P(c)[1] - 11], C('line'), 1.2); walk(c); } });
    walk(root);
    let tot = 0;
    levels.forEach((lv, d) => {
      if (d > step) return;
      const w = lv.reduce((s, nd) => s + nd.work, 0); tot += w;
      lv.forEach(nd => { const [x, y] = P(nd);
        rrect(g, x - bw / 2, y - 11, bw, 22, 6, nd.hit ? C('paper') : d === step ? C('accent') : C('paper'), nd.hit ? C('muted') : C('accent'), 1.4, nd.hit ? [3, 3] : null);
        text(g, nd.label, x, y, nd.hit ? C('muted') : d === step ? C('on-fill') : C('ink'), 'center', bw < 30 ? 10.5 : 12, true); });
      const y = 40 + d * LH;
      rrect(g, 668, y - 11, 64, 22, 6, d === step ? C('orange') : C('paper'), C('orange'), 1.2);
      text(g, String(w), 700, y, d === step ? C('on-fill') : C('ink'), 'center', 12, true);
    });
    const kd = KINDS[kind], lv = levels[step], w = lv.reduce((s, nd) => s + nd.work, 0);
    let msg = `<b>${kd.rec}</b>. Tầng ${step}: ${lv.length} lần gọi, tổng việc <b>${w}</b>; cộng dồn tới đây: <b>${tot}</b>.`;
    if (step === maxD) msg += kind === 'merge' ? ` Mỗi tầng đều làm đúng n = 16 việc, có log₂16 + 1 = 5 tầng ⇒ <b>Θ(n log n)</b>.`
      : kind === 'bin' ? ` Mỗi tầng 1 việc, log₂16 + 1 = 5 tầng ⇒ <b>Θ(log n)</b>.`
      : kind === 'fib' ? ` Tổng cộng <b>${tot}</b> lần gọi chỉ để tính fib(6); số lần gọi gần như nhân đôi khi n tăng 1 ⇒ <b>O(2ⁿ)</b>. fib(40) cần hơn 300 triệu lần gọi.`
      : ` Chỉ còn <b>${tot}</b> lần gọi; ô nét đứt là lần tra memo, trả về ngay. Mỗi n tính một lần ⇒ <b>O(n)</b>.`;
    return msg;
  }
  seg(ctl, Object.entries(KINDS).map(([k2, v]) => [k2, v.name]), 'merge', v => { kind = v; build(); pl.setCount(maxD + 1); });
  build();
  const pl = player(box, maxD + 1, draw, 1100);
})();

/* ==========================================================
   6. Quicksort: pivot tốt và pivot tệ
   ========================================================== */
(() => {
  const box = $('w_quick'), W = 760, H = 380, [cv, g] = makeCanvas(box, W, H);
  const ctl = el('div', { className: 'controls' }, box);
  const N = 16;
  let data = 'rand', piv = 'first', rows, pivRows, segRows, comps;
  seg(ctl, [['rand', 'Dữ liệu ngẫu nhiên'], ['sorted', 'Đã sắp xếp']], 'rand', v => { data = v; sim(); pl.setCount(rows.length); });
  seg(ctl, [['first', 'Pivot = phần tử đầu'], ['mid3', 'Trung vị của 3'], ['rand', 'Pivot ngẫu nhiên']], 'first', v => { piv = v; sim(); pl.setCount(rows.length); });
  function sim() {
    const a = Array.from({ length: N }, (_, i) => i + 1);
    if (data === 'rand') shuffle(a, rng(42));
    const calls = [], pr = rng(99);
    const qs = (arr, lo, hi, d) => {
      if (lo > hi) return;
      if (lo === hi) { calls.push({ lo, hi, d, p: lo, seg: arr.slice(lo, hi + 1) }); return; }
      let pi = lo;
      if (piv === 'mid3') { const m = (lo + hi) >> 1, c = [[arr[lo], lo], [arr[m], m], [arr[hi], hi]].sort((x, y) => x[0] - y[0]); pi = c[1][1]; }
      else if (piv === 'rand') pi = lo + Math.floor(pr() * (hi - lo + 1));
      const pv = arr[pi], part = arr.slice(lo, hi + 1), L = part.filter(x => x < pv), R = part.filter(x => x > pv);
      const out = [...L, pv, ...R]; out.forEach((x, i) => arr[lo + i] = x);
      calls.push({ lo, hi, d, p: lo + L.length, seg: out, cmp: hi - lo });
      qs(arr, lo, lo + L.length - 1, d + 1); qs(arr, lo + L.length + 1, hi, d + 1);
    };
    const init = a.slice(); qs(a, 0, N - 1, 0);
    const D = Math.max(...calls.map(c => c.d));
    rows = [init.slice()]; pivRows = [new Set()]; segRows = [[]]; comps = [0];
    let st = init.slice(), done = new Set(), cc = 0;
    for (let d = 0; d <= D; d++) {
      const cs = calls.filter(c => c.d === d), pv = new Set();
      cs.forEach(c => { c.seg.forEach((x, i) => st[c.lo + i] = x); pv.add(c.p); cc += c.cmp || 0; });
      rows.push(st.slice()); pivRows.push(new Set([...done, ...pv])); segRows.push(cs); comps.push(cc);
      pv.forEach(p => done.add(p));
    }
  }
  function draw(step) {
    g.clear();
    const RH = Math.min(26, (H - 30) / rows.length), cw = 38, X0 = 96;
    for (let r = 0; r <= step && r < rows.length; r++) {
      const y = 14 + r * RH, prev = pivRows[r - 1] || new Set(), now = pivRows[r], segs = segRows[r];
      text(g, r === 0 ? 'ban đầu' : 'tầng ' + (r - 1), X0 - 12, y + RH / 2 - 1, C('muted'), 'right', 11.5, true);
      rows[r].forEach((v, i) => {
        const x = X0 + i * cw, inSeg = segs.some(s => i >= s.lo && i <= s.hi), isNewP = now.has(i) && !prev.has(i);
        const fill = isNewP ? C('orange') : C('paper');
        rrect(g, x, y, cw - 4, RH - 4, 4, fill, isNewP ? C('orange') : inSeg || r === 0 ? C('accent') : C('faint'), 1.2);
        if (RH >= 13) text(g, String(v), x + (cw - 4) / 2, y + (RH - 4) / 2, isNewP ? C('on-fill') : prev.has(i) ? C('muted') : C('ink'), 'center', Math.min(12, RH - 5), true);
      });
    }
    const depth = rows.length - 1, last = step >= rows.length - 1;
    const nlog = Math.round(N * Math.log2(N)), n2 = N * (N - 1) / 2;
    return `Ô cam là pivot vừa chọn ở tầng này, ô xám là pivot đã đúng chỗ từ trước. So sánh đã làm: <b>${comps[step]}</b>.` +
      (last ? ` Kết thúc sau <b>${depth} tầng</b>, tổng <b>${comps[step]}</b> phép so sánh (n log₂ n = ${nlog}, n(n−1)/2 = ${n2}). ` +
        (depth >= N - 2 ? `<b style="color:var(--red)">Trường hợp xấu nhất</b>: mỗi lần chỉ tách ra được 1 phần tử, cây cao n tầng ⇒ O(n²).`
          : `Pivot chia khá đều, cây cao cỡ log n ⇒ O(n log n).`) : '');
  }
  sim();
  const pl = player(box, rows.length, draw, 800);
})();

/* ==========================================================
   7. append: nhân đôi và cộng thêm
   ========================================================== */
(() => {
  const box = $('w_amort'), W = 760, H = 320, [cv, g] = makeCanvas(box, W, H);
  const ctl = el('div', { className: 'controls' }, box), cap = el('div', { className: 'readout' }, box);
  let strat = 'dbl', len = 0, capa = 0, costs = [], total = 0, flash = 0;
  seg(ctl, [['dbl', 'Nhân đôi (×2)'], ['add', 'Cộng thêm 4 ô']], 'dbl', v => { strat = v; reset(); });
  const push = k => { for (let i = 0; i < k && len < 1024; i++) {
    let c = 1; if (len === capa) { c += len; capa = strat === 'dbl' ? Math.max(1, capa * 2) : capa + 4; flash = 1; }
    len++; costs.push(c); total += c; } draw(); };
  [[1, '+1'], [16, '+16'], [100, '+100']].forEach(([k2, s]) => { const b = el('button', { className: 'btn', textContent: 'append ' + s }, ctl); b.onclick = () => push(k2); });
  const rb = el('button', { className: 'btn', textContent: '↺ Làm lại' }, ctl);
  function reset() { len = 0; capa = 0; costs = []; total = 0; draw(); }
  rb.onclick = reset;
  const X0 = 50, X1 = 730;
  function draw() {
    g.clear();
    // dãy ô của slice
    text(g, `len = ${len}   cap = ${capa}`, X0, 20, C('ink'), 'left', 13, true);
    const cw = (X1 - X0) / Math.max(capa, 16);
    if (capa) { rrect(g, X0, 34, cw * capa, 26, 4, C('paper'), C('line'), 1.2);
      withAlpha(g, .55 + .45 * flash, () => rrect(g, X0, 34, cw * len, 26, 4, C('accent')));
      if (cw >= 6) for (let i = 1; i < capa; i++) line(g, [X0 + cw * i, 34], [X0 + cw * i, 60], C('faint'), 1); }
    // biểu đồ chi phí từng lần append
    const Y0 = 290, Y1 = 100, m = Math.max(4, ...costs), bw = (X1 - X0) / Math.max(costs.length, 32);
    text(g, 'chi phí mỗi lần append (1 = ghi phần tử, cột cao = phải chép cả mảng)', X0, 82, C('muted'), 'left', 11.5);
    line(g, [X0, Y0], [X1, Y0], C('line'), 1.2);
    costs.forEach((c, i) => { const h = (Y0 - Y1) * c / m; g.fillStyle = c > 1 ? C('red') : C('green'); g.fillRect(X0 + i * bw, Y0 - h, Math.max(1, bw - (bw > 3 ? 1 : 0)), h); });
    if (len) { const avg = total / len, y = Y0 - (Y0 - Y1) * avg / m;
      line(g, [X0, y], [X1, y], C('orange'), 2, [6, 4]);
      text(g, 'trung bình ' + avg.toFixed(2).replace('.', ','), X1, y - 10, C('orange'), 'right', 12.5, true); }
    text(g, String(m), X0 - 6, Y1, C('muted'), 'right', 11); text(g, '0', X0 - 6, Y0, C('muted'), 'right', 11);
    const copies = costs.filter(c => c > 1).length, avg = len ? total / len : 0;
    setHTML(cap, !len ? `Slice rỗng. Bấm append để thêm phần tử.`
      : strat === 'dbl' ? `${len} lần append, phải chép mảng <b>${copies}</b> lần, tổng chi phí <b>${total}</b> ⇒ trung bình <b style="color:var(--orange)">${avg.toFixed(2).replace('.', ',')}</b> mỗi lần. Append bao nhiêu đi nữa, trung bình vẫn dưới 3: <b>O(1) amortized</b>.`
      : `${len} lần append, phải chép mảng <b>${copies}</b> lần, tổng <b>${total}</b> ⇒ trung bình <b style="color:var(--red)">${avg.toFixed(1).replace('.', ',')}</b> và còn tăng theo n. Cộng thêm cố định thì cứ 4 lần lại chép một lần cả mảng: tổng O(n²), mỗi lần <b>O(n)</b>.`);
  }
  animLoop(box, dt => { if (flash > 0) { flash = Math.max(0, flash - dt * 2); draw(); } });
  draw(); RD.push(draw);
})();

/* ==========================================================
   9. Đua sắp xếp
   ========================================================== */
(() => {
  const box = $('w_race'), W = 760, H = 300, [cv, g] = makeCanvas(box, W, H);
  const ctl = el('div', { className: 'controls' }, box), cap = el('div', { className: 'readout' }, box);
  const sn = slider(ctl, 'n =', 8, 300, 1, 60);
  const pb = el('button', { className: 'btn primary', textContent: '▶ Đua' }, ctl);
  const rb = el('button', { className: 'btn', textContent: '🎲 Mảng mới' }, ctl);
  function* bubble(a) { const n = a.length; for (let i = 0; i < n - 1; i++) { let sw = false;
    for (let j = 0; j < n - 1 - i; j++) { yield [j, j + 1]; if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; sw = true; } } if (!sw) return; } }
  function* insertion(a) { for (let i = 1; i < a.length; i++) { let j = i;
    while (j > 0) { yield [j - 1, j]; if (a[j - 1] > a[j]) { [a[j - 1], a[j]] = [a[j], a[j - 1]]; j--; } else break; } } }
  function* merge(a) { const n = a.length;
    for (let w = 1; w < n; w *= 2) for (let lo = 0; lo < n - w; lo += 2 * w) {
      const mid = lo + w, hi = Math.min(lo + 2 * w, n), L = a.slice(lo, mid), R = a.slice(mid, hi); let i = 0, j = 0, k = lo;
      while (i < L.length && j < R.length) { yield [k, mid + j]; a[k++] = L[i] <= R[j] ? L[i++] : R[j++]; }
      while (i < L.length) a[k++] = L[i++]; while (j < R.length) a[k++] = R[j++]; } }
  const ALG = [['Bubble sort', bubble, n => n * (n - 1) / 2, 'O(n²)'], ['Insertion sort', insertion, n => n * (n - 1) / 4, 'O(n²)'], ['Merge sort', merge, n => n * Math.log2(n), 'O(n log n)']];
  let base = [], st = [], run = false, seed = 1;
  function reset() {
    const n = +sn.value; base = shuffle(Array.from({ length: n }, (_, i) => i + 1), rng(seed));
    st = ALG.map(([, gen]) => { const a = base.slice(); return { a, it: gen(a), cnt: 0, done: false, cur: null }; });
    run = false; pb.textContent = '▶ Đua'; draw();
  }
  sn.addEventListener('input', reset);
  rb.onclick = () => { seed++; reset(); };
  pb.onclick = () => { if (st.every(s => s.done)) reset(); run = !run; pb.textContent = run ? '❚❚ Dừng' : '▶ Đua'; };
  function draw() {
    g.clear(); const n = base.length, PW = 232, maxC = n * (n - 1) / 2;
    st.forEach((s, k) => {
      const x0 = 14 + k * (PW + 14), [nm, , , big] = ALG[k];
      rrect(g, x0, 6, PW, 210, 10, C('paper'), s.done ? C('green') : C('line'), s.done ? 2 : 1.2);
      text(g, nm, x0 + 12, 24, C('ink'), 'left', 13.5, true); text(g, big, x0 + PW - 12, 24, K(k), 'right', 12.5, true);
      const bw = (PW - 24) / n;
      s.a.forEach((v, i) => { const h = 160 * v / n, hot = s.cur && (i === s.cur[0] || i === s.cur[1]) && !s.done;
        g.fillStyle = hot ? C('red') : s.done ? C('green') : K(k); g.fillRect(x0 + 12 + i * bw, 206 - h, Math.max(1, bw - (bw > 3 ? 1 : 0)), h); });
      // thanh đếm so sánh
      const y = 236 + k * 20;
      text(g, nm.split(' ')[0], 90, y, C('ink'), 'right', 12, true);
      rrect(g, 100, y - 7, 520, 14, 4, C('faint'));
      rrect(g, 100, y - 7, Math.max(2, 520 * s.cnt / maxC), 14, 4, K(k));
      text(g, vi(s.cnt) + (s.done ? ' ✓' : ''), 630, y, C('ink'), 'left', 12, true);
    });
    const [b, ins, m] = st.map(s => s.cnt);
    setHTML(cap, st.every(s => s.done)
      ? `n = ${n}: bubble <b>${vi(b)}</b>, insertion <b>${vi(ins)}</b>, merge <b>${vi(m)}</b> phép so sánh. Lý thuyết: n(n−1)/2 = ${vi(n * (n - 1) / 2)}, ≈ n²/4 = ${vi(n * n / 4)}, ≈ n log₂ n = ${vi(n * Math.log2(n))}. ` +
        (n <= 16 ? `Với n nhỏ thế này, ba cách chênh nhau không nhiều.` : `Merge sort ít hơn bubble <b>${(b / Math.max(1, m)).toFixed(1).replace('.', ',')} lần</b>; tăng n thì khoảng cách càng lớn.`)
      : `Mỗi khung hình, cả ba được làm <b>cùng số phép so sánh</b>. Thanh dưới là số phép đã dùng (tối đa n(n−1)/2 = ${vi(maxC)}).`);
  }
  animLoop(box, dt => {
    if (!run) return; const n = base.length, k = Math.max(1, Math.round(dt * n * n / 14));
    st.forEach(s => { for (let i = 0; i < k && !s.done; i++) { const r = s.it.next(); if (r.done) { s.done = true; s.cur = null; } else { s.cur = r.value; s.cnt++; } } });
    if (st.every(s => s.done)) { run = false; pb.textContent = '▶ Đua lại'; }
    draw();
  });
  reset(); RD.push(draw);
})();

/* ==========================================================
   10. Máy tính ngân sách thời gian
   ========================================================== */
(() => {
  const box = $('w_budget'), W = 760, H = 330, [cv, g] = makeCanvas(box, W, H);
  const ctl = el('div', { className: 'controls' }, box), cap = el('div', { className: 'readout' }, box);
  const nOf = x => 10 ** x;
  const fmtN = n => n < 1e5 ? vi(n) : (n / 10 ** Math.floor(Math.log10(n))).toFixed(1).replace('.', ',') + ' × 10' + sup(Math.floor(Math.log10(n)));
  const sl = slider(ctl, 'n =', 1, 9, .05, 3, x => fmtN(nOf(x)));
  let lim = 1;
  seg(ctl, [[.1, '0,1 giây'], [1, '1 giây'], [10, '10 giây'], [60, '1 phút']], 1, v => { lim = v; draw(); });
  sl.addEventListener('input', draw);
  const X0 = 120, X1 = 600, LMIN = -9, LMAX = 6, px = l => X0 + (X1 - X0) * (Math.min(LMAX, Math.max(LMIN, l)) - LMIN) / (LMAX - LMIN);
  function draw() {
    g.clear(); const n = Math.round(nOf(+sl.value)), ll = Math.log10(lim);
    [-9, -6, -3, 0, 3, 6].forEach(l => { line(g, [px(l), 18], [px(l), 296], C('faint'), 1);
      text(g, ['1 ns', '1 µs', '1 ms', '1 s', '17 phút', '12 ngày'][(l + 9) / 3], px(l), 310, C('muted'), 'center', 11); });
    const ok = [];
    CLS.forEach(([nm, L], i) => {
      const ls = L(n) - 8, y = 30 + i * 34, fit = ls <= ll; if (fit) ok.push(nm);
      text(g, nm, X0 - 12, y, K(i), 'right', 13, true);
      rrect(g, X0, y - 10, Math.max(3, px(ls) - X0), 20, 5, fit ? C('green') : C('red'));
      if (ls > LMAX) text(g, '»', px(LMAX) + 4, y, C('red'), 'left', 15, true);
      text(g, fmtTime(ls), X1 + 18, y, fit ? C('green') : C('red'), 'left', 12.5, true);
    });
    line(g, [px(ll), 12], [px(ll), 296], C('ink'), 2, [6, 4]);
    text(g, 'giới hạn', px(ll), 8, C('ink'), 'center', 11, true);
    const best = ok[ok.length - 1];
    setHTML(cap, `Giả sử máy làm <b>10⁸ bước/giây</b>. Với n = <b>${fmtN(n)}</b> và ${String(lim).replace('.', ',')} giây, độ phức tạp lớn nhất còn kịp là <b style="color:var(--green)">${best || 'không lớp nào'}</b>.` +
      (best === 'O(1)' || best === 'O(log n)' ? ` n lớn tới mức không đọc hết dữ liệu kịp: cần công thức hoặc tìm nhị phân.` : ''));
  }
  draw(); RD.push(draw);
})();
})();
