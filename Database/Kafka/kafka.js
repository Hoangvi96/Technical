/* ==========================================================
   Apache Kafka — các mô phỏng của bài
   Phần 1: hình cover và dòng thời gian (SVG, dùng Kit).
   Phần 2: 15 widget canvas. Màu nền sáng viết cứng được đi qua TC()
   để đổi sang bảng màu tối khi bật giao diện Tối.
   Hoạt hình chỉ chạy khi khung đang hiện trên màn hình.
   ========================================================== */
(() => {
  "use strict";
  const { NS, REDUCE, E, A, Pool, loop, approach, ease, cubD, cubP, fmt, rnd, pick, PAL, Flyers, ctl, evlog } = Kit;

  function cover() {
    const svg = document.getElementById("cover"); if (!svg) return;
    const ROWS = [62, 115, 168], X0 = 196, XE = 556, CW = 22, MAXC = 16;
    const PROD = [[46, 52], [46, 115], [46, 178]], PCOL = ["var(--c1)", "var(--c5)", "var(--gold)"];
    E("rect", { x: 150, y: 24, width: 424, height: 182, rx: 12, class: "box2" }, svg);
    E("text", { x: 164, y: 42, class: "mut", text: "topic: orders" }, svg);
    ROWS.forEach((y, i) => E("text", { x: 170, y, class: "mut mid", text: "P" + i }, svg));
    const CONS = [{ x: 662, y: 72, cls: "f3", name: "C1", grp: 0 }, { x: 662, y: 168, cls: "f3", name: "C2", grp: 0 }, { x: 742, y: 120, cls: "f4", name: "C3", grp: 1 }];
    const OWN = [[0, 0, 1], [2, 2, 2]]; // OWN[g][p] = index trong CONS (nhóm g)
    const OWNIDX = [[0, 0, 1].map(i => i), [2, 2, 2]];
    const wires = E("g", {}, svg);
    for (let p = 0; p < 3; p++) {
      E("path", { d: cubD([XE + 4, ROWS[p], CONS[OWNIDX[0][p]].x - 18, CONS[OWNIDX[0][p]].y]), class: "wire" }, wires);
      E("path", { d: cubD([XE + 4, ROWS[p], CONS[2].x - 18, CONS[2].y]), class: "wire dim" }, wires);
    }
    PROD.forEach(([x, y], i) => {
      E("path", { d: cubD([x + 16, y, X0 - 6, ROWS[i]]), class: "wire" }, wires);
      E("circle", { cx: x, cy: y, r: 17, style: `fill:${PCOL[i]}` }, svg);
      E("text", { x, y, class: "inv mid b sm", text: "P" + (i + 1) }, svg);
    });
    E("text", { x: 46, y: 18, class: "mut mid", text: "producer" }, svg);
    CONS.forEach(c => { E("circle", { cx: c.x, cy: c.y, r: 17, class: c.cls }, svg); E("text", { x: c.x, y: c.y, class: "inv mid b sm", text: c.name }, svg); });
    E("text", { x: 662, y: 210, class: "mut mid", text: "nhóm A" }, svg);
    E("text", { x: 742, y: 160, class: "mut mid", text: "nhóm B" }, svg);
    const cellsG = E("g", {}, svg), markG = E("g", {}, svg), flyG = E("g", {}, svg);
    const cells = new Pool(cellsG), marks = new Pool(markG), fly = new Flyers(flyG);
    const parts = [0, 1, 2].map(() => ({ recs: [], leo: 0 }));
    const pos = [[0, 0, 0], [0, 0, 0]];
    let tp = 0, tr = [0, 0];
    // khởi tạo vài bản ghi
    for (let k = 0; k < 30; k++) { const p = k % 3; parts[p].recs.push({ off: parts[p].leo++, col: PCOL[k % 3], x: null, a: 1 }); }
    parts.forEach((pt, p) => { pos[0][p] = pt.leo - 2; pos[1][p] = pt.leo - 5; });
    const tx = (pt, off) => XE - (pt.leo - off) * CW;
    function frame(dt) {
      tp -= dt;
      if (tp <= 0) {
        tp = rnd(0.25, 0.6);
        const i = Math.floor(Math.random() * 3), p = Math.floor(Math.random() * 3);
        fly.add([PROD[i][0] + 16, PROD[i][1], XE - 10, ROWS[p]], 0.75, PCOL[i], () => {
          const pt = parts[p]; pt.recs.push({ off: pt.leo++, col: PCOL[i], x: XE - CW + 6, a: 0 });
        });
      }
      for (let g = 0; g < 2; g++) {
        tr[g] -= dt;
        if (tr[g] <= 0) {
          tr[g] = g ? 0.42 : 0.3;
          const cand = [0, 1, 2].filter(p => pos[g][p] < parts[p].leo).sort(() => Math.random() - .5);
          if (cand.length) {
            const p = cand[0], pt = parts[p], off = pos[g][p]++, c = CONS[OWNIDX[g][p]];
            fly.add([tx(pt, off) + CW / 2, ROWS[p], c.x - 16, c.y], 0.7, "var(--c2)", null, 4);
          }
        }
      }
      parts.forEach((pt, p) => {
        while (pt.recs.length && pt.recs[0].off < pt.leo - MAXC) pt.recs.shift();
        for (const r of pt.recs) {
          const t = tx(pt, r.off); r.x = r.x == null ? t : approach(r.x, t, dt, 8); r.a = Math.min(1, r.a + dt * 3);
          const fade = Math.min(1, (r.x - X0 + 4) / 30);
          const e = cells.get(`${p}-${r.off}`, "rect", { y: ROWS[p] - 14, width: CW - 3, height: 28, rx: 4, class: "cell" });
          A(e, { x: r.x.toFixed(1), style: `fill:${r.col};opacity:${Math.max(0, Math.min(r.a, fade)).toFixed(2)}` });
        }
        for (let g = 0; g < 2; g++) {
          const x = tx(pt, pos[g][p]) + CW / 2 - 1.5;
          A(marks.get(`${g}-${p}`, "path", { class: g ? "f4" : "f3" }), {
            d: g ? `M${x - 5},${ROWS[p] - 22} h10 l-5,6z` : `M${x - 5},${ROWS[p] + 22} h10 l-5,-6z`,
          });
        }
      });
      cells.sweep(); marks.sweep(); fly.step(dt);
    }
    loop(svg, frame);
  }

  function history() {
    const root = document.getElementById("w-history"); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const CAT = { db: ["var(--c4)", 50, "database"], mq: ["var(--c1)", 76, "hàng đợi tin nhắn"], batch: ["var(--c5)", 102, "dữ liệu lớn theo lô"], kafka: ["var(--c2)", 128, "Kafka"] };
    const IT = [
      ["1970s", "db", "Write-ahead log trong cơ sở dữ liệu", "Các hệ quản trị cơ sở dữ liệu ghi mọi thay đổi vào một log trước khi sửa dữ liệu thật. Log dùng để phục hồi sau sự cố và để nhân bản sang máy khác. Log đã là nguồn sự thật, nhưng bị giấu bên trong database."],
      ["~1990", "mq", "TIBCO và publish/subscribe", "Các sàn giao dịch tài chính cần đẩy giá chứng khoán tới hàng trăm màn hình cùng lúc. Mô hình publish/subscribe ra đời: bên phát không cần biết ai đang nghe."],
      ["1993", "mq", "IBM MQSeries", "Hàng đợi tin nhắn cho doanh nghiệp: chuyển tin nhắn tin cậy giữa các ứng dụng ngân hàng, bảo hiểm. Mỗi tin được xác nhận riêng và bị xoá khi đã nhận."],
      ["1998", "mq", "Chuẩn JMS của Java", "Java Message Service chuẩn hoá cách ứng dụng Java gửi và nhận tin nhắn, mở đường cho hàng loạt broker tương thích."],
      ["2004", "mq", "ActiveMQ", "Broker JMS mã nguồn mở phổ biến. Đây chính là thứ LinkedIn thử dùng làm trục dữ liệu trước Kafka, và thấy nó không theo kịp lượng dữ liệu hành vi."],
      ["2004", "batch", "Bài báo MapReduce của Google", "Google mô tả cách xử lý hàng terabyte dữ liệu trên hàng nghìn máy rẻ tiền. Thế giới bắt đầu gom mọi log về một chỗ để phân tích theo lô."],
      ["2006", "batch", "Hadoop", "Bản mã nguồn mở của ý tưởng MapReduce. Các công ty chép log vào Hadoop mỗi giờ hoặc mỗi đêm. Dữ liệu phân tích được, nhưng luôn trễ."],
      ["2007", "mq", "RabbitMQ", "Broker theo chuẩn AMQP, mạnh về định tuyến và xác nhận từng tin. Rất tốt cho hàng đợi tác vụ, nhưng không được thiết kế để giữ và đọc lại hàng tỷ sự kiện."],
      ["2008", "batch", "Scribe (Facebook), sau đó Flume", "Công cụ gom log từ hàng nghìn máy về Hadoop. Chúng đẩy dữ liệu về kho để xử lý sau, không phục vụ được bên nào cần dữ liệu ngay."],
      ["2010", "kafka", "LinkedIn viết Kafka", "Jay Kreps, Neha Narkhede và Jun Rao gộp ba dòng ý tưởng: log của database, publish/subscribe của hàng đợi, và thông lượng của hệ dữ liệu lớn. Cùng một nguồn, phục vụ cả thời gian thực lẫn theo lô."],
      ["2011", "kafka", "Mở mã nguồn, vào Apache Incubator", "Kafka được mở mã nguồn đầu năm 2011. Bài báo “Kafka: a Distributed Messaging System for Log Processing” trình bày thiết kế tại hội thảo NetDB."],
      ["2012", "kafka", "Dự án cấp cao của Apache", "Kafka rời giai đoạn ươm tạo, trở thành top-level project của Apache Software Foundation."],
      ["2013", "kafka", "Kafka 0.8: replication", "Mỗi partition được chép ra nhiều broker với leader và follower. Từ đây Kafka đủ bền để làm xương sống dữ liệu, không chỉ để gom log."],
      ["2014", "kafka", "Thành lập Confluent", "Ba tác giả rời LinkedIn, lập công ty Confluent để phát triển Kafka và hệ sinh thái quanh nó."],
      ["2016", "kafka", "Kafka Connect và Kafka Streams", "Bản 0.9 (cuối 2015) có Kafka Connect và consumer mới. Bản 0.10 (2016) có Kafka Streams. Kafka từ ống dẫn trở thành nền tảng xử lý luồng."],
      ["2017", "kafka", "Exactly-once, rồi Kafka 1.0", "Bản 0.11 thêm producer idempotent và transaction, cho phép xử lý đúng một lần. Cuối năm ra bản 1.0."],
      ["2019", "kafka", "Bảy nghìn tỷ tin mỗi ngày", "LinkedIn cho biết hệ thống Kafka của họ xử lý hơn 7 nghìn tỷ tin nhắn mỗi ngày. Kafka lúc này đã có mặt ở phần lớn các công ty lớn."],
      ["2022", "kafka", "KRaft sẵn sàng cho production", "Bản 3.3 cho phép chạy Kafka không cần ZooKeeper: metadata của cluster thành một log nhân bản bằng Raft."],
      ["2025", "kafka", "Kafka 4.0: tạm biệt ZooKeeper", "ZooKeeper bị bỏ hẳn. Giao thức rebalance mới cho consumer (KIP-848) được dùng chính thức, và tính năng hàng đợi (share group) bắt đầu ra mắt."],
    ];
    const X0 = 36, X1 = 724, AX = 160, xs = IT.map((_, i) => X0 + (X1 - X0) * i / (IT.length - 1));
    Object.entries(CAT).forEach(([k, [col, y, name]], i) => {
      E("circle", { cx: 40 + i * 150, cy: 14, r: 5, style: `fill:${col}` }, svg);
      E("text", { x: 50 + i * 150, y: 14, class: "sm", "dominant-baseline": "central", text: name }, svg);
    });
    E("line", { x1: X0 - 10, y1: AX, x2: X1 + 10, y2: AX, class: "wire" }, svg);
    const prog = E("line", { x1: X0 - 10, y1: AX, x2: X0, y2: AX, style: "stroke:var(--c2);stroke-width:3" }, svg);
    const ui = new Pool(E("g", {}, svg));
    IT.forEach(([yr, cat], i) => {
      const [col, y] = CAT[cat], x = xs[i];
      E("line", { x1: x, y1: y, x2: x, y2: AX, class: "wire dim" }, svg);
      E("text", { x, y: AX + 18, class: "mid xs mut", text: yr, transform: `rotate(-30 ${x} ${AX + 18})` }, svg);
      const dot = E("circle", { cx: x, cy: y, r: 7, style: `fill:${col};cursor:pointer` }, svg);
      dot.addEventListener("click", () => { stop(); sel(i); });
    });
    let cur = 9, px = xs[9], playing = false, t = 0, pulse = 0;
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
      const tx = Math.min(X1 - 60, Math.max(X0 + 60, xs[cur]));
      A(ui.get("lbl", "text", { class: "mid b sm" }), { x: tx, y: 196, text: IT[cur][2] });
      ui.sweep();
    });
  }

  function init() {
    if (typeof MML !== "undefined") MML.init();
    [cover, history].forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

/* ==========================================================
   Phần 2: widget canvas
   ========================================================== */
(() => {
"use strict";
const RD = [];   // các hàm vẽ lại khi đổi giao diện
const DARK = {
  '#fff': '#16213f', '#ffffff': '#16213f', '#111': '#e8edff',
  '#f8f7f3': '#0c1428', '#fbfaf7': '#0c1428', '#f7f5f0': '#0c1428', '#f3f1ec': '#141e3b', '#f1efea': '#141e3b',
  '#efede8': '#141e3b', '#e9e6df': '#1f2b4d', '#e7e3db': '#1f2b4d', '#eee': '#1f2b4d', '#eeeae2': '#1f2b4d',
  '#d9d5cc': '#2b3a66', '#9aa1a9': '#5d6b91',
  '#fff7ef': 'rgba(255,169,77,.14)', '#fff1e3': 'rgba(255,169,77,.18)', '#fff3ea': 'rgba(255,169,77,.14)',
  '#f3effd': 'rgba(183,148,255,.16)', '#6d43d9': '#b794ff',
  '#eef4fc': 'rgba(76,201,240,.14)', '#bcd5f3': 'rgba(76,201,240,.45)',
  '#e6f5ec': 'rgba(91,227,125,.14)', '#f6fbf8': 'rgba(91,227,125,.06)',
  '#fdeeee': 'rgba(255,93,143,.14)', '#fde3e3': 'rgba(255,93,143,.20)',
  '#8a6a00': '#ffd84d',
};
const isDark = () => document.documentElement.dataset.theme === 'dark';
const TC = h => (isDark() && DARK[h.toLowerCase()]) || h;
new MutationObserver(() => RD.forEach(f => { try { f(); } catch (e) { console.error(e); } }))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

const $=id=>document.getElementById(id);
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const K=i=>css('--k'+(((i%8)+8)%8));
const el=(tag,props,parent)=>{const e=Object.assign(document.createElement(tag),props||{});parent&&parent.appendChild(e);return e;};
const FONT='-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif';
const lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t<.5?2*t*t:1-(-2*t+2)**2/2, lerpP=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
function rgba(hex,a){const n=parseInt(hex.replace('#',''),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`;}
function makeCanvas(box,W,H){
  const cv=document.createElement('canvas'), dpr=Math.max(1,window.devicePixelRatio||1);
  cv.width=W*dpr; cv.height=H*dpr; cv.style.aspectRatio=W+'/'+H;
  const wrap=document.createElement('div'); wrap.className='cvwrap'; wrap.appendChild(cv); box.appendChild(wrap);
  const hint=document.createElement('div'); hint.className='cvhint'; hint.textContent='← vuốt ngang để xem hết hình →'; box.appendChild(hint);
  wrap.addEventListener('scroll',()=>hint.classList.add('seen'),{once:true,passive:true});
  const g=cv.getContext('2d'); g.scale(dpr,dpr);
  g.clear=()=>{g.clearRect(0,0,W,H)};
  cv.pos=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];};
  return [cv,g];
}
function line(g,a,b,c,w,dash){g.strokeStyle=c;g.lineWidth=w||1;g.setLineDash(dash||[]);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.setLineDash([]);}
function circle(g,p,r,stroke,fill,w){g.beginPath();g.arc(p[0],p[1],r,0,7);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w||1.5;g.stroke();}}
function text(g,s,x,y,c,align,size,bold){g.fillStyle=c||css('--ink');g.font=(bold?'600 ':'')+Math.round(size||13)+'px '+FONT;g.textAlign=align||'left';g.textBaseline='middle';g.fillText(s,x,y);}
function rrect(g,x,y,w,h,r,fill,stroke,lw,dash){
  r=Math.max(0,Math.min(r,w/2,h/2));g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
  if(fill){g.fillStyle=fill;g.fill();} if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.setLineDash(dash||[]);g.stroke();g.setLineDash([]);}
}
function arrow(g,a,b,c,w,dash,h){line(g,a,b,c,w,dash);const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);h=h||8;g.fillStyle=c;g.beginPath();g.moveTo(b[0],b[1]);
  g.lineTo(b[0]-h*Math.cos(ang-.42),b[1]-h*Math.sin(ang-.42));g.lineTo(b[0]-h*Math.cos(ang+.42),b[1]-h*Math.sin(ang+.42));g.closePath();g.fill();}
function bez(a,b,t){const c1=[a[0]+(b[0]-a[0])*.5,a[1]],c2=[a[0]+(b[0]-a[0])*.5,b[1]],u=1-t;
  return [u*u*u*a[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t*t*t*b[0],u*u*u*a[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t*t*t*b[1]];}
function bezPath(g,a,b,c,w,dash){g.strokeStyle=c;g.lineWidth=w||1;g.setLineDash(dash||[]);g.beginPath();g.moveTo(a[0],a[1]);const mx=a[0]+(b[0]-a[0])*.5;g.bezierCurveTo(mx,a[1],mx,b[1],b[0],b[1]);g.stroke();g.setLineDash([]);}
/* chỉ chạy animation khi widget đang hiện trên màn hình */
function animLoop(box,step){let vis=false,last=0,id=0;
  const tick=ts=>{id=0;if(!vis)return;const dt=last?Math.min(.05,(ts-last)/1000):0;last=ts;step(dt);id=requestAnimationFrame(tick);};
  new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis&&!id){last=0;id=requestAnimationFrame(tick);}}).observe(box);}
function player(box,count,draw,ms){
  const ctl=el('div',{className:'controls'},box), play=el('button',{className:'btn primary',textContent:'▶ Chạy'},ctl),
    prev=el('button',{className:'btn',textContent:'◀',title:'Lùi 1 bước'},ctl), next=el('button',{className:'btn',textContent:'▶|',title:'Tiến 1 bước'},ctl),
    rg=el('input',{type:'range',min:0,max:count-1,value:0},ctl), lab=el('span',{className:'muted small'},ctl), cap=el('div',{className:'readout'},box);
  rg.style.flex='1'; rg.style.minWidth='120px';
  let timer=null;
  const show=i=>{i=Math.max(0,Math.min(+rg.max,i));rg.value=i;lab.textContent='bước '+(i+1)+'/'+(+rg.max+1);cap.innerHTML=draw(i)||'';};
  const stop=()=>{clearInterval(timer);timer=null;play.textContent='▶ Chạy';};
  play.onclick=()=>{ if(timer)return stop(); if(+rg.value>=+rg.max)show(0); play.textContent='❚❚ Dừng';
    timer=setInterval(()=>{ if(+rg.value>=+rg.max)return stop(); show(+rg.value+1); },ms); };
  prev.onclick=()=>{stop();show(+rg.value-1)}; next.onclick=()=>{stop();show(+rg.value+1)}; rg.oninput=()=>{stop();show(+rg.value)};
  show(0);RD.push(()=>show(+rg.value));
  return {show,stop,cur:()=>+rg.value,setCount:c=>{stop();rg.max=c-1;show(0)}};
}
function seg(parent,opts,val,on){const s=el('span',{className:'seg'},parent);
  const bs=opts.map(([v,l])=>{const b=el('button',{textContent:l},s);if(v===val)b.classList.add('on');
    b.onclick=()=>{bs.forEach(x=>x.classList.remove('on'));b.classList.add('on');on(v);};return b;});return s;}
function slider(parent,label,min,max,step,value,fmt){const lab=el('label',{},parent);el('span',{textContent:label},lab);
  const r=el('input',{type:'range',min,max,step,value},lab), o=el('output',{},lab);
  r.upd=()=>{o.textContent=fmt?fmt(+r.value):r.value;};r.addEventListener('input',r.upd);r.upd();return r;}
function check(parent,label,on){const lab=el('label',{},parent);const c=el('input',{type:'checkbox'},lab);el('span',{textContent:label},lab);c.onchange=()=>on(c.checked);return c;}
function setHTML(node,s){if(node._s!==s){node._s=s;node.innerHTML=s;}}

/* ==========================================================
   1. Trước / sau khi có Kafka
   ========================================================== */
(()=>{
  const box=$('a_intro'),W=900,H=290,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box); let target=0,m=0,ph=0;
  const cap=el('div',{className:'readout'},box);
  const msg=[`<b>12 đường nối</b> (3 × 4). Thêm 1 service đọc là phải sửa code cả 3 bên gửi. Email chậm hay chết thì Order bị chậm, lỗi theo.`,
             `<b>7 đường nối</b> (3 + 4). Bên gửi không cần biết ai đọc. Email chết thì event vẫn nằm trong Kafka, sống lại đọc tiếp từ chỗ cũ.`];
  seg(ctl,[[0,'😵 Trước: gọi trực tiếp'],[1,'😌 Sau: qua Kafka']],0,v=>{target=v;cap.innerHTML=msg[v];});
  cap.innerHTML=msg[0];
  const L=[['Order',60],['User',145],['Inventory',230]].map(([n,y])=>({n,p:[120,y]}));
  const R=[['Email',40],['Analytics',110],['Search',180],['Billing',250]].map(([n,y])=>({n,p:[780,y]}));
  const KB=[450,145];
  const draw=()=>{g.clear();
    if(m<.99){g.globalAlpha=1-m;L.forEach((l,i)=>R.forEach((r,j)=>{const a=[l.p[0]+60,l.p[1]],b=[r.p[0]-60,r.p[1]];
      line(g,a,b,css('--line'),1.3);circle(g,lerpP(a,b,(ph*.45+i*.17+j*.29)%1),3.5,null,K(i));}));g.globalAlpha=1;}
    if(m>.01){g.globalAlpha=m;
      L.forEach((l,i)=>{const a=[l.p[0]+60,l.p[1]],b=[KB[0]-78,KB[1]+(i-1)*20];arrow(g,a,b,css('--line'),1.5);circle(g,lerpP(a,b,(ph*.6+i*.3)%1),3.5,null,K(i));});
      R.forEach((r,j)=>{const a=[KB[0]+78,KB[1]+(j-1.5)*16],b=[r.p[0]-62,r.p[1]];arrow(g,a,b,css('--line'),1.5);circle(g,lerpP(a,b,(ph*.6+j*.23+.5)%1),3.5,null,K(j%3));});
      rrect(g,KB[0]-78,KB[1]-40,156,80,14,TC('#fff7ef'),css('--orange'),2);
      text(g,'Kafka',KB[0],KB[1]-10,css('--ink'),'center',20,true);text(g,'topic: business-events',KB[0],KB[1]+16,css('--muted'),'center',12);
      g.globalAlpha=1;}
    [...L,...R].forEach(s=>{rrect(g,s.p[0]-60,s.p[1]-20,120,40,10,TC('#fff'),css('--line'),1.2);text(g,s.n,s.p[0],s.p[1],css('--ink'),'center',14,true);});
    text(g,'Bên gửi',120,14,css('--muted'),'center',12);text(g,'Bên nhận',780,14,css('--muted'),'center',12);
  };
  animLoop(box,dt=>{ph+=dt;m+=(target-m)*Math.min(1,dt*4);draw();});draw();
})();

/* ==========================================================
   2. Bản đồ cluster + chú giải
   ========================================================== */
(()=>{
  const box=$('a_map'),W=900,H=400,[cv,g]=makeCanvas(box,W,H);
  const ITEMS=[['event','📨 Event'],['producer','🏭 Producer'],['consumer','👨‍💻 Consumer'],['topic','🗂️ Topic'],['partition','🔀 Partition'],
    ['offset','🔖 Offset'],['leader','★ Leader / Replica'],['broker','🖥️ Broker'],['cluster','🌐 Cluster'],['group','👥 Consumer Group'],['controller','🧑‍⚖️ Controller']];
  const INFO={
    event:'📨 <b>Event</b> = key + value + timestamp (+ headers). Ví dụ key=<code>u42</code>, value=<code>{"orderId":1001,"status":"PAID"}</code>. Ô có viền đen là một event ở P0, offset 3.',
    producer:'🏭 <b>Producer</b> gửi event thẳng tới <b>leader</b> của partition. Partition được chọn theo hash(key).',
    consumer:'👨‍💻 <b>Consumer</b> chủ động <b>pull</b> (kéo) dữ liệu từ leader và tự nhớ mình đã đọc tới offset nào.',
    topic:'🗂️ <b>Topic</b> <code>orders</code> chính là toàn bộ các ô màu: 3 partition × 3 bản sao, rải trên 3 broker.',
    partition:'🔀 <b>Partition</b> P0 (xanh dương) có 3 bản sao trên 3 broker khác nhau. Topic có 3 partition thì một group đọc song song tối đa 3 consumer.',
    offset:'🔖 Số nhỏ dưới mỗi ô là <b>offset</b>: 0, 1, 2… tăng dần trong từng partition, không đổi, không dùng lại.',
    leader:'★ Mỗi partition có đúng 1 <b>leader</b> (đậm) nhận ghi/đọc. Các <b>replica</b> (nhạt) liên tục chép từ leader để dự phòng. Leader được rải đều để chia tải.',
    broker:'🖥️ 3 <b>broker</b> = 3 server. Mỗi broker giữ leader của một vài partition và replica của các partition khác.',
    cluster:'🌐 <b>Cluster</b> = các broker phối hợp với nhau. Client chỉ cần biết vài địa chỉ (<code>bootstrap.servers</code>) là tìm ra cả cluster.',
    group:'👥 <b>Group A</b> chia nhau P0–P2 (C1 đọc 2, C2 đọc 1). <b>Group B</b> đọc toàn bộ, độc lập. Mỗi group có bookmark (offset) riêng.',
    controller:'🧑‍⚖️ <b>Controller</b> theo dõi broker sống/chết và bầu leader mới khi cần. Ở chế độ KRaft, controller là một quorum đồng thuận bằng Raft.'};
  let cur=null,pinned=null,ph=0;
  const chips=$('chips'),info=$('mapinfo');
  const cs=ITEMS.map(([k,l])=>{const c=el('span',{className:'chip',textContent:l},chips);
    c.onmouseenter=()=>{cur=k;info.innerHTML=INFO[k];};
    c.onmouseleave=()=>{cur=pinned;info.innerHTML=pinned?INFO[pinned]:'Chọn một khái niệm.';};
    c.onclick=()=>{pinned=pinned===k?null:k;cur=pinned;cs.forEach(x=>x.classList.toggle('on',x===c&&pinned===k));info.innerHTML=pinned?INFO[pinned]:'Chọn một khái niệm.';};return c;});
  const on=tags=>!cur||tags.includes(cur);
  const A=tags=>{g.globalAlpha=on(tags)?1:.13;};
  const BX=[190,345,500],BW=140,BY=62,BH=300,RY=[132,212,292],CW=22;
  const tapeX=b=>BX[b]+14;
  const P1=[22,98,130,46],P2=[22,262,130,46];
  const CON=[{n:'C1 ← P0, P1',r:[708,84,165,44],parts:[0,1]},{n:'C2 ← P2',r:[708,150,165,44],parts:[2]},{n:'C3 ← P0, P1, P2',r:[708,300,165,44],parts:[0,1,2]}];
  const draw=()=>{g.clear();
    A(['cluster']);rrect(g,175,20,490,365,16,TC('#f7f5f0'),css('--line'),1.5,[6,4]);text(g,'🌐 Cluster',188,38,css('--muted'),'left',13,true);
    for(let b=0;b<3;b++){
      A(['broker']);rrect(g,BX[b],BY,BW,BH,12,TC('#fff'),css('--line'),1.5);text(g,'🖥️ Broker '+(b+1),BX[b]+10,BY+18,css('--ink'),'left',13,true);
      if(b===0){A(['controller']);rrect(g,BX[b]+10,BY+32,112,20,10,TC('#f3effd'),null);text(g,'🧑‍⚖️ Controller',BX[b]+16,BY+42,TC('#6d43d9'),'left',11,true);}
      for(let p=0;p<3;p++){const lead=p===b,x=tapeX(b),y=RY[p];
        const tags=['topic','leader'];if(p===0)tags.push('partition');if(p===0&&lead)tags.push('offset','event');
        A(tags);text(g,`P${p} `+(lead?'★ leader':'replica'),x,y-24,lead?css('--ink'):css('--muted'),'left',11.5,lead);
        for(let i=0;i<5;i++){rrect(g,x+i*CW,y-14,CW-3,28,4,rgba(K(p),lead?.85:.3),lead&&cur==='leader'?css('--gold'):null,2);
          text(g,String(i),x+i*CW+(CW-3)/2,y+22,css('--muted'),'center',9.5);}
        if(p===0&&lead&&cur==='event'){rrect(g,x+3*CW-2,y-16,CW+1,32,5,null,TC('#111'),2.2);}
      }
    }
    const lc=(p)=>[tapeX(p)+5*CW,RY[p]];
    A(['producer']);
    [[P1,0],[P1,1],[P2,2]].forEach(([r,p],i)=>{const a=[r[0]+r[2],r[1]+r[3]/2],b=[tapeX(p)-4,RY[p]];bezPath(g,a,b,rgba(K(p),.6),1.6,[4,3]);circle(g,bez(a,b,(ph*.5+i*.33)%1),3.5,null,K(p));});
    [P1,P2].forEach((r,i)=>{rrect(g,...r,10,TC('#fff'),css('--line'),1.4);text(g,'🏭 Producer '+(i+1),r[0]+r[2]/2,r[1]+r[3]/2,css('--ink'),'center',13,true);});
    A(['group']);rrect(g,693,40,195,170,14,TC('#fbfaf7'),css('--line'),1.3,[5,4]);text(g,'👥 Group A: order-service',703,60,css('--muted'),'left',11.5,true);
    rrect(g,693,255,195,110,14,TC('#fbfaf7'),css('--line'),1.3,[5,4]);text(g,'👥 Group B: analytics',703,275,css('--muted'),'left',11.5,true);
    A(['consumer']);
    CON.forEach((c,ci)=>{c.parts.forEach((p,j)=>{const a=lc(p),b=[c.r[0],c.r[1]+c.r[3]/2];bezPath(g,a,b,rgba(K(p),.35),1.2);circle(g,bez(a,b,(ph*.4+j*.27+ci*.15)%1),3,null,K(p));});});
    CON.forEach(c=>{rrect(g,...c.r,10,TC('#fff'),css('--line'),1.4);text(g,'👨‍💻 '+c.n,c.r[0]+10,c.r[1]+c.r[3]/2,css('--ink'),'left',12.5,true);});
    if(cur==='event'){g.globalAlpha=1;const x=tapeX(0)+3*CW+CW/2;rrect(g,x-90,RY[0]+32,190,48,8,TC('#111'),null);
      text(g,'key: u42   ts: 10:05:31',x+5,RY[0]+46,TC('#fff'),'center',11);text(g,'value: {"orderId":1001,…}',x+5,RY[0]+64,TC('#fff'),'center',11);}
    g.globalAlpha=1;
  };
  animLoop(box,dt=>{ph+=dt;draw();});draw();
})();

/* ==========================================================
   4a. Hành trình của một message
   ========================================================== */
(()=>{
  const box=$('a_flow'),W=900,H=370,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  const sendBtn=el('button',{className:'btn',textContent:'📨 Gửi 1 message'},ctl);
  const autoBtn=el('button',{className:'btn primary',textContent:'▶ Producer tự gửi'},ctl);
  const resetBtn=el('button',{className:'btn',textContent:'↺ Reset'},ctl);
  const ctl2=el('div',{className:'controls'},box);
  const pr=slider(ctl2,'Producer',0.5,6,0.5,2,v=>v+' msg/s');
  const cr=slider(ctl2,'Mỗi consumer',0.25,4,0.25,1.5,v=>v+' msg/s');
  const cap=el('div',{className:'readout'},box);
  const KEYS=['u1','u2','u3','u4','u5'],NP=3,hash=k=>[...k].reduce((s,c)=>s+c.charCodeAt(0),0);
  const CW=32,X0=232,NC=11,ROWY=[62,170,278],RH=40,PROD=[20,120,130,80];
  const CONS=[{n:'Consumer 1',parts:[0,1],box:[730,72,150,86]},{n:'Consumer 2',parts:[2],box:[730,236,150,72]}];
  let parts,tokens,auto=false,acc=0,last='',ph=0;
  const keyColor=k=>K(KEYS.indexOf(k));
  function reset(){parts=[0,1,2].map(()=>({msgs:[],done:0,next:0}));tokens=[];last='';CONS.forEach(c=>{c.acc=0;c.rr=0;c.busy=false;});}
  const startOf=p=>Math.max(0,parts[p].msgs.length-NC);
  const cellX=(p,i)=>X0+(i-startOf(p))*CW;
  function send(key){key=key||KEYS[Math.floor(Math.random()*KEYS.length)];const h=hash(key),p=h%NP;
    tokens.push({k:'p',key,p,a:[PROD[0]+PROD[2],PROD[1]+PROD[3]/2],t:0,sp:1.5});
    last=`📨 key=<b>${key}</b> → hash = ${h} → ${h} % 3 = <b>P${p}</b>`;}
  sendBtn.onclick=()=>send();
  autoBtn.onclick=()=>{auto=!auto;autoBtn.textContent=auto?'❚❚ Dừng producer':'▶ Producer tự gửi';};
  resetBtn.onclick=reset;
  function step(dt){ph+=dt;
    if(auto){acc+=dt*(+pr.value);while(acc>=1){acc-=1;send();}}
    const rate=+cr.value;
    CONS.forEach(c=>{c.acc=Math.min(1,c.acc+dt*rate);if(c.busy||c.acc<1)return;
      for(let j=0;j<c.parts.length;j++){const p=c.parts[(c.rr+j)%c.parts.length],P=parts[p];
        if(P.next<P.msgs.length){c.rr=(c.rr+j+1)%c.parts.length;const i=P.next++;c.busy=true;c.acc=0;
          tokens.push({k:'c',c,p,i,key:P.msgs[i].key,a:[cellX(p,i)+CW/2,ROWY[p]],t:0,sp:Math.max(1.6,rate*1.5)});break;}}});
    tokens.forEach(t=>t.t+=dt*t.sp);
    tokens.filter(t=>t.t>=1).forEach(t=>{if(t.k==='p')parts[t.p].msgs.push({key:t.key});
      else{parts[t.p].done++;t.c.busy=false;last=`✅ ${t.c.n} xử lý xong P${t.p} offset ${t.i} → commit offset <b>${t.i+1}</b> (lần sau đọc từ ${t.i+1})`;}});
    tokens=tokens.filter(t=>t.t<1);
    draw();
    const lag=parts.reduce((s,P)=>s+P.msgs.length-P.done,0);
    setHTML(cap,(last||'Bấm <b>Gửi 1 message</b> để bắt đầu.')+`<br><span class="muted">Tổng lag: <b>${lag}</b> · mỗi consumer xử lý tối đa ${cr.value} msg/s; Consumer 1 gánh 2 partition nên dễ bị dồn hơn.</span>`);
  }
  function draw(){g.clear();
    rrect(g,...PROD,12,TC('#fff'),css('--line'),1.5);text(g,'🏭 Producer',PROD[0]+PROD[2]/2,PROD[1]+28,css('--ink'),'center',15,true);
    text(g,'hash(key) % 3',PROD[0]+PROD[2]/2,PROD[1]+56,css('--muted'),'center',11.5);
    KEYS.forEach((k,i)=>{const y=228+i*24;circle(g,[38,y],7,null,keyColor(k));text(g,`${k} → P${hash(k)%3}`,52,y,css('--muted'),'left',12);});
    for(let p=0;p<NP;p++){const P=parts[p],s=startOf(p),y=ROWY[p];
      text(g,`Partition ${p}`+(s>0?'  (… ẩn bớt ô cũ)':''),X0,y-RH/2-12,css('--muted'),'left',12,true);
      rrect(g,X0-3,y-RH/2-3,NC*CW+6,RH+6,8,TC('#f8f7f3'),css('--line'));
      for(let i=s;i<P.msgs.length;i++){const x=cellX(p,i),c=keyColor(P.msgs[i].key),st=i<P.done?0:i<P.next?1:2;
        rrect(g,x+2,y-RH/2+2,CW-4,RH-4,5,rgba(c,st===0?.22:st===1?.6:.95),st===1?c:null,2,[3,2]);
        text(g,P.msgs[i].key,x+CW/2,y,st===0?c:TC('#fff'),'center',10,true);
        text(g,String(i),x+CW/2,y+RH/2+11,css('--muted'),'center',10);}
      if(P.done>=s){const cx=X0+(P.done-s)*CW;line(g,[cx,y-RH/2-4],[cx,y+RH/2+4],css('--gold'),3);text(g,'🔖'+P.done,cx,y+RH/2+26,css('--ink'),'center',11);}
      const lag=P.msgs.length-P.done;
      text(g,`LEO ${P.msgs.length}`,X0+NC*CW+12,y-9,css('--muted'),'left',12);
      text(g,`lag ${lag}`,X0+NC*CW+12,y+9,lag>5?css('--red'):css('--ink'),'left',12.5,true);}
    rrect(g,712,36,182,290,14,TC('#fbfaf7'),css('--line'),1.2,[5,4]);text(g,'👥 group: order-service',722,52,css('--muted'),'left',11.5,true);
    CONS.forEach(c=>{const [x,y,w,h]=c.box;
      c.parts.forEach(p=>bezPath(g,[X0+NC*CW+64,ROWY[p]],[x,y+h/2],rgba(K(p),.25),1.5,[4,4]));
      rrect(g,x,y,w,h,10,TC('#fff'),c.busy?css('--accent'):css('--line'),c.busy?2:1.3);
      text(g,'👨‍💻 '+c.n,x+10,y+20,css('--ink'),'left',13,true);text(g,'đọc '+c.parts.map(p=>'P'+p).join(', '),x+10,y+42,css('--muted'),'left',12);
      if(c.busy){g.strokeStyle=css('--accent');g.lineWidth=2.5;g.beginPath();g.arc(x+w-18,y+20,7,ph*6,ph*6+4.2);g.stroke();}});
    tokens.forEach(t=>{let b;
      if(t.k==='p'){const n=parts[t.p].msgs.length;b=[Math.min(cellX(t.p,n),X0+(NC-1)*CW)+CW/2,ROWY[t.p]];}
      else{const [x,y,w,h]=t.c.box;b=[x+12,y+h/2];}
      const q=t.k==='p'?bez(t.a,b,ease(Math.min(1,t.t))):lerpP(t.a,b,ease(Math.min(1,t.t)));
      circle(g,q,11,TC('#fff'),keyColor(t.key),2);text(g,t.key,q[0],q[1],TC('#fff'),'center',9.5,true);});
  }
  reset();animLoop(box,step);draw();
})();

/* ==========================================================
   4b. Replication & leader election
   ========================================================== */
(()=>{
  const box=$('a_repl'),W=900,H=270,[cv,g]=makeCanvas(box,W,H);
  const cap=el('div',{className:'readout'},box);
  const ctl=el('div',{className:'controls'},box);
  let alive=[true,true,true],leader=[0,1,2],ctrl=0,flash=[0,0,0],ph=0,last='';
  el('button',{className:'btn',textContent:'↺ Bật lại tất cả',onclick:()=>{alive=[true,true,true];leader=[0,1,2];ctrl=0;flash=[0,0,0];last='';}},ctl);
  const BX=[40,340,640],BW=220,BY=30,BH=200;
  function toggle(b){alive[b]=!alive[b];
    last=alive[b]?`🔌 Broker ${b+1} sống lại: quay về làm follower, chép bù dữ liệu còn thiếu rồi vào lại ISR. Leader hiện tại giữ nguyên.`:`💥 Broker ${b+1} tắt.`;
    for(let p=0;p<3;p++)if(!alive[leader[p]]){const c=[0,1,2].map(k=>(p+k)%3).find(x=>alive[x]);
      if(c!==undefined){leader[p]=c;flash[p]=1.5;last+=` P${p}: bầu Broker ${c+1} làm leader mới.`;}}
    if(!alive[ctrl]){const c=[0,1,2].find(x=>alive[x]);if(c!==undefined){ctrl=c;last+=` Controller chuyển sang Broker ${c+1}.`;}}}
  cv.style.cursor='pointer';
  cv.onclick=e=>{const [x,y]=cv.pos(e);BX.forEach((bx,b)=>{if(x>=bx&&x<=bx+BW&&y>=BY&&y<=BY+BH)toggle(b);});};
  function draw(){g.clear();
    for(let b=0;b<3;b++){const x=BX[b],up=alive[b];
      rrect(g,x,BY,BW,BH,14,up?TC('#fff'):TC('#f1efea'),up?css('--line'):css('--red'),up?1.5:2,up?null:[6,4]);
      text(g,'🖥️ Broker '+(b+1)+(up?'':'  ✕ OFFLINE'),x+14,BY+20,up?css('--ink'):css('--red'),'left',14,true);
      if(up&&ctrl===b){rrect(g,x+BW-104,BY+10,94,20,10,TC('#f3effd'),null);text(g,'🧑‍⚖️ controller',x+BW-57,BY+20,TC('#6d43d9'),'center',11,true);}
      for(let p=0;p<3;p++){const y=BY+44+p*50,isL=up&&leader[p]===b,dead=!up||!alive[leader[p]]&&!isL;
        rrect(g,x+14,y,BW-28,38,8,rgba(K(p),isL?.9:up?.25:.06),isL?css('--gold'):null,3);
        text(g,`P${p}  `+(isL?'★ leader':up?'follower · ISR':'—'),x+26,y+19,isL?TC('#fff'):up?css('--ink'):css('--noise'),'left',13,true);
        if(up&&!isL&&alive[leader[p]]){g.globalAlpha=.4+.4*Math.sin(ph*4+p+b);text(g,'⟳',x+BW-34,y+19,K(p),'center',17,true);g.globalAlpha=1;}
        if(isL&&flash[p]>0){g.globalAlpha=Math.min(1,flash[p]);rrect(g,x+10-flash[p]*3,y-4-flash[p]*3,BW-20+flash[p]*6,46+flash[p]*6,10,null,css('--gold'),3);g.globalAlpha=1;
          text(g,'⚡ leader mới',x+BW-30,y-6,css('--orange'),'right',11,true);}
      }
    }
    text(g,'Bấm vào một broker để tắt / bật',W/2,H-14,css('--muted'),'center',12);
    const n=alive.filter(Boolean).length;
    const rows=[0,1,2].map(p=>{const la=alive[leader[p]];
      const isr=[0,1,2].filter(b=>alive[b]).map(b=>'B'+(b+1)).join(', ');
      const st=!la?'💀 offline: không đọc, không ghi':n>=2?'✅ ghi được với acks=all':'⛔ ISR = 1 &lt; min.insync.replicas = 2 → acks=all bị từ chối (NotEnoughReplicas), vẫn đọc được';
      return `<b>P${p}</b>: leader ${la?'B'+(leader[p]+1):'—'} · ISR {${isr}} · ${st}`;});
    setHTML(cap,(last?last+'<br>':'')+rows.join('<br>'));
  }
  animLoop(box,dt=>{ph+=dt;flash=flash.map(f=>Math.max(0,f-dt));draw();});draw();
})();

/* ==========================================================
   5. Thứ tự: có key vs không key
   ========================================================== */
(()=>{
  const box=$('a_order'),W=900,H=350,[cv,g]=makeCanvas(box,W,H);
  const ctl0=el('div',{className:'controls'},box);let mode='key';
  const SEQ=['A1','B1','C1','A2','A3','B2','C2','B3','C3'],PT=[4,1,2],NM={1:'tạo',2:'thanh toán',3:'giao'},OC={A:0,B:1,C:3},SPD=['chậm','nhanh','vừa'];
  function sim(){const ev=SEQ.map((id,i)=>({id,o:id[0],n:+id[1],send:i,p:mode==='key'?{A:0,B:1,C:2}[id[0]]:i%3}));
    const free=[0,0,0];ev.forEach(e=>{e.start=Math.max(e.send,free[e.p]);e.done=e.start+PT[e.p];free[e.p]=e.done;});
    ev.forEach(e=>{e.before=ev.filter(o=>o.o===e.o&&o.n<e.n&&o.done>e.done);});return ev;}
  let EV=sim();const T=()=>Math.max(...EV.map(e=>e.done));
  const chip=(e,x,y,w,full,bad)=>{rrect(g,x,y-12,w,24,7,bad?TC('#fde3e3'):rgba(K(OC[e.o]),full?.9:.18),bad?css('--red'):null,1.5);
    text(g,w>60?`${e.id} ${NM[e.n]}`:e.id,x+8,y,bad?css('--red'):full?TC('#fff'):K(OC[e.o]),'left',12,true);};
  function draw(t){g.clear();
    text(g,'Producer gửi',20,22,css('--muted'),'left',12.5,true);
    EV.forEach((e,k)=>chip(e,20,52+k*30,130,e.send<=t));
    for(let p=0;p<3;p++){const y=78+p*100;
      text(g,`P${p} · consumer ${SPD[p]} (${PT[p]}s/msg)`,200,y-34,css('--muted'),'left',12,true);
      rrect(g,195,y-22,330,44,8,TC('#f8f7f3'),css('--line'));
      const q=EV.filter(e=>e.p===p&&e.send<=t&&t<e.start);q.forEach((e,k)=>chip(e,470-k*52,y,46,true));
      rrect(g,540,y-26,110,52,10,TC('#fff'),css('--line'),1.4);
      const cur=EV.find(e=>e.p===p&&e.start<=t&&t<e.done);
      if(cur){chip(cur,550,y-6,46,true);const f=(t-cur.start)/PT[p];rrect(g,550,y+12,90,6,3,TC('#eee'),null);rrect(g,550,y+12,90*Math.max(.08,f),6,3,css('--accent'),null);
        text(g,'⚙️',628,y-6,css('--ink'),'center',13);}
      else text(g,'rảnh',595,y,css('--muted'),'center',12);
      arrow(g,[652,y],[676,y],css('--line'),1.5);}
    text(g,'DB nhận được',690,22,css('--muted'),'left',12.5,true);
    const dn=EV.filter(e=>e.done<=t).sort((a,b)=>a.done-b.done||a.send-b.send);
    dn.forEach((e,k)=>{const bad=e.before.length>0;chip(e,690,52+k*30,bad?110:130,true,bad);
      if(bad)text(g,`⚠ trước ${e.before[0].id}`,806,52+k*30,css('--red'),'left',11.5,true);});
    const bad=dn.filter(e=>e.before.length);
    if(t===0)return `Chế độ: <b>${mode==='key'?'key = orderId → A vào P0, B vào P1, C vào P2':'không key → event thứ i vào P(i % 3)'}</b>. Bấm ▶ Chạy.`;
    if(t<T())return `t = ${t}s. ${bad.length?`<span style="color:var(--red)"><b>${bad.length}</b> event đã vượt mặt event trước nó của cùng đơn!</span>`:'Chưa có event nào sai thứ tự.'}`;
    return mode==='key'?`✅ Xong ở t = ${T()}s. Mọi đơn đều đúng thứ tự tạo → thanh toán → giao, vì các event của một đơn nằm chung một partition và được xử lý tuần tự.`
      :`❌ Xong ở t = ${T()}s. <b>${bad.length}</b> event sai thứ tự (${bad.map(e=>e.id).join(', ')}). Các event của cùng một đơn nằm ở partition khác nhau, consumer nhanh chậm khác nhau nên "giao" có thể tới trước "thanh toán".`;}
  const pl=player(box,T()+2,draw,800);
  seg(ctl0,[['key','🔑 Có key = orderId'],['rr','🎲 Không key (rải đều)']],'key',v=>{mode=v;EV=sim();pl.setCount(T()+2);});
})();

/* ==========================================================
   6. Consumer group & rebalance
   ========================================================== */
(()=>{
  const box=$('a_group'),W=900,H=370,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  const ps=slider(ctl,'Số partition',1,8,1,4);
  const add=el('button',{className:'btn',textContent:'➕ Thêm consumer'},ctl);
  const kill=el('button',{className:'btn danger',textContent:'💥 Consumer crash'},ctl);
  let group2=false;check(ctl,'Thêm group 2 (analytics)',v=>group2=v);
  const cap=el('div',{className:'readout'},box);
  let P=4,cons=[1,2,3],nid=4,phase=0,grow=1,ph=0,ev='';
  const assign=(P,n)=>{const out=[],per=Math.floor(P/n),ex=P%n;let p=0;for(let c=0;c<n;c++){const k=per+(c<ex?1:0);for(let j=0;j<k;j++)out[p++]=c;}return out;};
  const rebalance=m=>{phase=1.4;grow=0;ev=m;};
  ps.addEventListener('input',()=>{const v=+ps.value;if(v!==P){rebalance(v>P?`tăng partition ${P} → ${v}`:`giảm partition ${P} → ${v} (thực tế Kafka không cho giảm, chỉ để minh họa)`);P=v;}});
  add.onclick=()=>{if(cons.length>=8)return;cons.push(nid);rebalance(`C${nid} join group`);nid++;};
  kill.onclick=()=>{if(cons.length<=1)return;const i=Math.floor(Math.random()*cons.length),id=cons.splice(i,1)[0];rebalance(`C${id} crash, bị loại khỏi group`);};
  const TOP=50,SPAN=300;
  function draw(){g.clear();
    const n=cons.length,as=assign(P,n),pY=i=>TOP+(i+.5)*SPAN/P,ph_=Math.min(30,SPAN/P-8);
    rrect(g,20,20,220,340,14,TC('#fff7ef'),css('--orange'),1.4);text(g,'🗂️ topic: orders',34,38,css('--ink'),'left',13,true);
    for(let i=0;i<P;i++){rrect(g,40,pY(i)-ph_/2,180,ph_,7,rgba(K(i),.85),null);text(g,'P'+i,52,pY(i),TC('#fff'),'left',12.5,true);}
    const gA=[390,20,190,340];rrect(g,...gA,14,TC('#fbfaf7'),css('--line'),1.3,[5,4]);text(g,'👥 Group A: order-service',400,38,css('--muted'),'left',12,true);
    const cY=j=>TOP+(j+.5)*SPAN/n,ch=Math.min(34,SPAN/n-8);
    if(phase<=0)for(let i=0;i<P;i++){const j=as[i],a=[220,pY(i)],b=[410,cY(j)];g.globalAlpha=grow;bezPath(g,a,b,rgba(K(i),.6),2);
      circle(g,bez(a,b,(ph*.5+i*.13)%1),3.5,null,K(i));g.globalAlpha=1;}
    cons.forEach((id,j)=>{const idle=j>=P,y=cY(j);
      rrect(g,410,y-ch/2,150,ch,8,idle?TC('#f1efea'):TC('#fff'),phase>0?css('--gold'):idle?css('--line'):css('--accent'),1.5,idle?[4,3]:null);
      const mine=as.map((c,i)=>c===j?'P'+i:null).filter(Boolean).join(',');
      text(g,`C${id}`,420,y,idle?css('--noise'):css('--ink'),'left',13,true);
      text(g,phase>0?'⏸ chờ…':idle?'idle 😴':mine,556,y,phase>0?css('--orange'):idle?css('--noise'):css('--muted'),'right',12,phase>0);});
    if(phase>0){g.globalAlpha=.5+.5*Math.sin(ph*8);text(g,'🔄 Rebalancing…',485,350,css('--orange'),'center',13,true);g.globalAlpha=1;}
    if(group2){const gB=[640,20,240,340],asB=assign(P,2);rrect(g,...gB,14,TC('#f6fbf8'),css('--green'),1.3,[5,4]);text(g,'👥 Group B: analytics',650,38,css('--muted'),'left',12,true);
      [0,1].forEach(j=>{const y=TOP+(j+.5)*SPAN/2;
        for(let i=0;i<P;i++)if(asB[i]===j){const a=[220,pY(i)],b=[670,y];bezPath(g,a,b,rgba(K(i),.25),1.2,[3,3]);circle(g,bez(a,b,(ph*.35+i*.17)%1),3,null,K(i));}
        rrect(g,670,y-18,190,36,8,TC('#fff'),css('--green'),1.5);text(g,`B${j+1}`,680,y,css('--ink'),'left',13,true);
        text(g,asB.map((c,i)=>c===j?'P'+i:null).filter(Boolean).join(',')||'idle',852,y,css('--muted'),'right',12);});}
    const par=Math.min(n,P);
    setHTML(cap,`Group A: <b>${n}</b> consumer, <b>${P}</b> partition → parallelism = min(${n}, ${P}) = <b>${par}</b>`+
      (n>P?` · <span style="color:var(--orange)">${n-P} consumer idle</span>`:'')+(ev?`<br>Sự kiện gần nhất: ${ev} → <b>rebalance</b>: cả group tạm dừng rồi chia lại.`:'')+
      (group2?'<br>Group B đọc <b>toàn bộ</b> partition độc lập: rebalance của group A không ảnh hưởng group B.':''));
  }
  animLoop(box,dt=>{ph+=dt;if(phase>0){phase-=dt;if(phase<=0)grow=0;}else grow=Math.min(1,grow+dt*2);draw();});draw();
})();

/* ==========================================================
   7. Consumer lag
   ========================================================== */
(()=>{
  const box=$('a_lag'),W=900,H=330,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  const pr=slider(ctl,'Producer',0,600,20,240,v=>v+'/s');
  const nc=slider(ctl,'Số consumer',1,10,1,2);
  const cr=slider(ctl,'Tốc độ 1 consumer',20,150,10,100,v=>v+'/s');
  const ctl2=el('div',{className:'controls'},box);
  const spike=el('button',{className:'btn',textContent:'⚡ Spike ×3 trong 10s'},ctl2);
  el('button',{className:'btn',textContent:'↺ Reset',onclick:()=>{t=0;lag=0;hist=[];spikeUntil=-1;}},ctl2);
  const cap=el('div',{className:'readout'},box);
  const NP=6,WIN=60,X0=70,X1=880;let t=0,lag=0,spikeUntil=-1,hist=[],tc=0;
  spike.onclick=()=>spikeUntil=t+10;
  const nice=v=>{if(v<=0)return 10;const p=10**Math.floor(Math.log10(v)),f=v/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p;};
  function panel(y0,h,key,ymax,label,series){
    const X=tt=>X0+(tt-(t-WIN))/WIN*(X1-X0),Y=v=>y0+h-v/ymax*h;
    for(let k=0;k<=4;k++){const v=ymax*k/4;line(g,[X0,Y(v)],[X1,Y(v)],TC('#eeeae2'),1);text(g,String(Math.round(v)),X0-6,Y(v),css('--muted'),'right',10.5);}
    line(g,[X0,y0],[X0,y0+h],TC('#9aa1a9'),1);text(g,label,X0+6,y0-8,css('--muted'),'left',12,true);
    series.forEach(([f,c,w,fill])=>{if(hist.length<2)return;g.beginPath();hist.forEach((s,i)=>{const x=X(s.t),y=Y(Math.min(ymax,f(s)));i?g.lineTo(x,y):g.moveTo(x,y);});
      if(fill){g.lineTo(X(hist[hist.length-1].t),Y(0));g.lineTo(X(hist[0].t),Y(0));g.closePath();g.fillStyle=fill;g.fill();}
      else{g.strokeStyle=c;g.lineWidth=w;g.stroke();}});
    return {X,Y};}
  function draw(){g.clear();
    const last=hist[hist.length-1]||{in:0,out:0,cap:0,lag:0};
    const m1=nice(Math.max(...hist.map(s=>Math.max(s.in,s.cap)),50)*1.1);
    const a=panel(28,120,'thr',m1,'Throughput (msg/s)',[[s=>s.cap,css('--green'),1.5],[s=>s.in,css('--orange'),2.5],[s=>s.out,css('--accent'),2.5]]);
    const lx=X1-330;[[css('--orange'),'vào (producer)'],[css('--accent'),'ra (consumer)'],[css('--green'),'capacity']].forEach(([c,l],i)=>{line(g,[lx+i*112-2,14],[lx+i*112+14,14],c,3);text(g,l,lx+i*112+18,14,css('--muted'),'left',11);});
    const m2=nice(Math.max(...hist.map(s=>s.lag),100)*1.1);
    panel(190,110,'lag',m2,'Consumer lag (message)',[[s=>s.lag,null,0,rgba(css('--red'),.15)],[s=>s.lag,css('--red'),2.5]]);
    text(g,`${Math.round(t)}s`,X1,318,css('--muted'),'right',11);text(g,`${Math.max(0,Math.round(t-WIN))}s`,X0,318,css('--muted'),'left',11);
    if(t<spikeUntil){rrect(g,X1-118,160,118,22,11,TC('#fff3ea'),css('--orange'));text(g,'⚡ giờ cao điểm',X1-59,171,css('--orange'),'center',11.5,true);}
  }
  animLoop(box,dt=>{const S=dt*6;if(S<=0){draw();return;}
    const inR=+pr.value*(t<spikeUntil?3:1),C=+nc.value,capR=Math.min(C,NP)*+cr.value;
    const out=Math.min(capR,inR+lag/S);lag=Math.max(0,lag+(inR-out)*S);t+=S;
    hist.push({t,in:inR,out,cap:capR,lag});while(hist.length&&hist[0].t<t-WIN)hist.shift();
    draw();tc+=dt;if(tc>.2){tc=0;
      const st=inR>capR?`<span style="color:var(--red)">📈 Lag tăng ~${Math.round(inR-capR)} msg/s: consumer không theo kịp.</span>`
        :lag>1?`📉 Đang xả lag, còn khoảng <b>${Math.ceil(lag/(capR-inR))}s</b>.`:'✅ Consumer theo kịp, lag ≈ 0.';
      setHTML(cap,`Capacity = min(${C}, 6 partition) × ${cr.value} = <b>${capR}</b> msg/s`+(C>NP?` <span style="color:var(--orange)">(${C-NP} consumer idle: thêm nữa cũng vô ích!)</span>`:'')+
        `<br>Producer: <b>${inR}</b> msg/s · Lag: <b>${Math.round(lag)}</b> · ${st}`);}});
  draw();
})();

/* ==========================================================
   8. Heartbeat vs max.poll.interval
   ========================================================== */
(()=>{
  const box=$('a_poll'),W=900,H=220,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  const pt=slider(ctl,'Xử lý 1 batch mất',0.5,10,0.5,2,v=>v+' phút');
  let crash=false;check(ctl,'Process treo hẳn từ phút 3 (GC dài / deadlock)',v=>{crash=v;draw();});
  const cap=el('div',{className:'readout'},box);
  const TM=12,X0=170,X1=880,MAXP=5,SESS=.75,HB=.05,X=m=>X0+m/TM*(X1-X0),Y1=58,Y2=128;
  function draw(){g.clear();const p=+pt.value;let kick=null,why='';
    text(g,'Heartbeat (thread nền)',X0-12,Y1,css('--ink'),'right',12.5,true);text(g,'Main: poll() → xử lý',X0-12,Y2,css('--ink'),'right',12.5,true);
    line(g,[X0,186],[X1,186],TC('#9aa1a9'),1);for(let m=0;m<=TM;m++){line(g,[X(m),183],[X(m),189],TC('#9aa1a9'),1);text(g,m+"'",X(m),201,css('--muted'),'center',10.5);}
    if(crash){kick=3+SESS;why='session';rrect(g,X(0),Y2-14,X(3)-X(0),28,6,rgba(css('--accent'),.25),null);
      rrect(g,X(3),Y2-14,X(kick)-X(3),28,6,TC('#e9e6df'),null);text(g,'treo',X(3)+4,Y2,css('--muted'),'left',11);}
    else{let t=0;while(t<TM){line(g,[X(t),Y2-20],[X(t),Y2+20],css('--ink'),2);
        if(p>MAXP){rrect(g,X(t)+2,Y2-14,X(Math.min(TM,t+p))-X(t)-2,28,6,rgba(css('--accent'),.25),null);
          rrect(g,X(t),Y2+22,X(t+MAXP)-X(t),4,2,rgba(css('--red'),.5),null);text(g,'max.poll.interval.ms = 5 phút',X(t)+4,Y2+34,css('--red'),'left',10.5);
          kick=t+MAXP;why='poll';break;}
        rrect(g,X(t)+2,Y2-14,X(Math.min(TM,t+p))-X(t)-3,28,6,rgba(css('--accent'),.35),null);t+=p;}}
    const hbEnd=crash?3:(kick??TM);
    for(let m=0;m<hbEnd;m+=HB)line(g,[X(m),Y1-10],[X(m),Y1+10],css('--green'),1);
    if(crash){rrect(g,X(3),Y1-3,X(kick)-X(3),6,3,rgba(css('--red'),.5),null);text(g,'session.timeout = 45s',X(3),Y1-20,css('--red'),'left',10.5);}
    if(kick!==null){line(g,[X(kick),24],[X(kick),168],css('--red'),2,[5,4]);text(g,'💥 bị đá khỏi group',Math.min(X(kick)+6,X1-120),20,css('--red'),'left',12,true);}
    cap.innerHTML=crash?`Process treo nên <b>heartbeat cũng tắt</b>. Sau <code>session.timeout.ms</code> = 45s, broker coi consumer đã chết → rebalance, partition giao cho consumer khác.`
      :p>MAXP?`Heartbeat vẫn đều (thread nền còn sống) nhưng main thread không gọi <code>poll()</code> trong ${MAXP} phút → consumer bị coi là <b>treo</b>, tự rời group → <b>rebalance</b>. Batch đang xử lý chưa commit sẽ bị consumer khác <b>xử lý lại</b>.`
      :`Mỗi batch ${p} phút &lt; ${MAXP} phút → <code>poll()</code> được gọi đều, consumer ổn định. Heartbeat (mỗi 3s) chỉ chứng minh process còn sống.`;}
  pt.addEventListener('input',draw);draw();RD.push(draw);
})();

/* ==========================================================
   9. earliest / latest / committed
   ========================================================== */
(()=>{
  const box=$('a_reset'),W=900,H=420,[cv,g]=makeCanvas(box,W,H);
  let st='new',rs='latest',extra=0;
  const ctl=el('div',{className:'controls'},box);
  seg(ctl,[['new','🆕 Group mới'],['has','🔖 Đã commit offset 3'],['gone','🗑️ Offset 2 đã bị retention xóa']],'new',v=>{st=v;extra=0;draw();});
  const ctl2=el('div',{className:'controls'},box);el('span',{innerHTML:'<code>auto.offset.reset</code> ='},ctl2);
  seg(ctl2,[['earliest','earliest'],['latest','latest'],['none','none']],'latest',v=>{rs=v;draw();});
  el('button',{className:'btn',textContent:'📨 Producer gửi thêm',onclick:()=>{if(extra<4){extra++;draw();}}},ctl2);
  el('button',{className:'btn',textContent:'↺',onclick:()=>{extra=0;draw();}},ctl2);
  const cap=el('div',{className:'readout'},box);
  const LT='ABCDEFGHIJKLMNOPQRSTUVWXYZ',CW=56,Y=78;
  function draw(){g.clear();
    const gone=st==='gone',first=gone?10:0,base=gone?13:4,end=base+extra,com=st==='has'?3:gone?2:null;
    const valid=com!==null&&com>=first&&com<=base;
    const start=valid?com:rs==='earliest'?first:rs==='latest'?base:null;
    let x0=40;
    if(gone){rrect(g,x0,Y-26,2*CW-6,52,8,TC('#efede8'),css('--line'),1,[4,3]);
      g.save();g.beginPath();g.rect(x0,Y-26,2*CW-6,52);g.clip();g.strokeStyle=TC('#d9d5cc');for(let k=-60;k<2*CW;k+=10){g.beginPath();g.moveTo(x0+k,Y+26);g.lineTo(x0+k+52,Y-26);g.stroke();}g.restore();
      text(g,'0 … 9',x0+CW-3,Y-6,css('--muted'),'center',13,true);text(g,'đã xóa',x0+CW-3,Y+12,css('--muted'),'center',11);x0+=2*CW;}
    const cx=o=>x0+(o-first)*CW;
    for(let o=first;o<end;o++){const x=cx(o),read=start!==null&&o>=start,nw=o>=base;
      rrect(g,x,Y-26,CW-6,52,8,read?TC('#e6f5ec'):TC('#f3f1ec'),read?css('--green'):css('--line'),read?1.8:1,nw?[4,3]:null);
      text(g,LT[o],x+(CW-6)/2,Y-4,read?css('--ink'):css('--noise'),'center',18,true);
      text(g,read?'✓ đọc':'bỏ qua',x+(CW-6)/2,Y+15,read?css('--green'):css('--noise'),'center',10.5,read);
      text(g,String(o),x+(CW-6)/2,Y+38,css('--muted'),'center',11);
      if(nw)text(g,'mới',x+(CW-6)/2,Y-36,css('--accent'),'center',10.5,true);}
    text(g,'offset',x0-8,Y+38,css('--muted'),'right',11);
    const endX=cx(end);rrect(g,endX,Y-26,40,52,8,null,css('--line'),1,[2,4]);text(g,'…',endX+20,Y,css('--muted'),'center',16);
    if(com!==null){const bx=valid?cx(com)-3:40+CW-3;
      line(g,[bx,Y-30],[bx,Y+30],valid?css('--gold'):css('--red'),3);
      text(g,`🔖 committed = ${com}`+(valid?'':' (không còn!)'),valid?bx:40,Y-48,valid?css('--ink'):css('--red'),valid?'center':'left',12,true);}
    if(start!==null){const sx=start>=end?endX+4:cx(start)-3;arrow(g,[sx,Y+78],[sx,Y+52],css('--accent'),2.5);
      text(g,'consumer bắt đầu ở đây',sx,Y+88,css('--accent'),'center',12,true);}
    else{rrect(g,40,Y+56,520,30,8,TC('#fdeeee'),css('--red'));text(g,'❌ Lỗi: NoOffsetForPartition / OffsetOutOfRange: consumer không chạy',52,Y+71,css('--red'),'left',12.5,true);}
    // flowchart
    const AC=css('--accent'),FA=css('--line');
    const N=(x,y,w,h,s,act,sub)=>{rrect(g,x-w/2,y-h/2,w,h,10,act?TC('#eef4fc'):TC('#fff'),act?AC:FA,act?2.2:1.2);
      text(g,s,x,sub?y-8:y,act?css('--ink'):css('--muted'),'center',12.5,act);if(sub)text(g,sub,x,y+10,css('--muted'),'center',11);};
    const E=(a,b,act,l)=>{arrow(g,a,b,act?AC:FA,act?2.4:1.2);if(l)text(g,l,(a[0]+b[0])/2+6,(a[1]+b[1])/2-8,act?AC:css('--muted'),'left',11.5,true);};
    const y1=222,y2=300,y3=382,useR=!valid;
    N(450,y1,330,40,'Group có committed offset hợp lệ?',true);
    E([360,y1+20],[190,y2-22],valid,'có');E([540,y1+20],[610,y2-22],!valid,'không');
    N(190,y2,250,44,'Đọc tiếp từ committed offset',valid,'bỏ qua auto.offset.reset');
    N(610,y2,250,44,'Dùng auto.offset.reset',useR);
    [['earliest',440,'offset cũ nhất còn lưu'],['latest',610,'cuối topic, chờ msg mới'],['none',780,'báo lỗi']].forEach(([k,x,sub])=>{
      const act=useR&&rs===k;E([610,y2+22],[x,y3-22],act);N(x,y3,160,44,k,act,sub);});
    const nl=extra?' Message mới <b>'+[...Array(extra)].map((_,i)=>LT[base+i]).join(', ')+'</b> gửi sau khi consumer chạy nên đều được đọc.':'';
    let s;
    if(valid)s=`Group đã có bookmark ở offset <b>${com}</b> → đọc tiếp từ ${LT[com]}. Giá trị <code>${rs}</code> <b>không được dùng tới</b>.`;
    else if(rs==='none')s=`${gone?'Bookmark offset 2 đã bị retention xóa':'Group mới, chưa có bookmark'} + <code>none</code> → consumer báo lỗi, bạn phải tự quyết (vd reset offset bằng tay).`;
    else if(gone)s=rs==='earliest'?`Bookmark offset 2 không còn → <b>earliest</b>: đọc từ offset <b>10</b> (K), không phải 0!`:`Bookmark offset 2 không còn → <b>latest</b>: bỏ qua K, L, M, chỉ chờ message mới.`;
    else s=rs==='earliest'?`Group mới, chưa có bookmark → <b>earliest</b>: đọc từ đầu A → B → C → D.`:`Group mới, chưa có bookmark → <b>latest</b>: đứng ở cuối topic, bỏ qua A–D. Bấm <b>Producer gửi thêm</b> để thấy nó chỉ đọc message mới.`;
    cap.innerHTML=s+(start!==null?nl:'');}
  draw();RD.push(draw);
})();

/* ==========================================================
   10. Commit trước / sau / auto + crash
   ========================================================== */
(()=>{
  const box=$('a_commit'),W=900,H=320,[cv,g]=makeCanvas(box,W,H);
  let mode='after';
  const ctl=el('div',{className:'controls'},box);
  seg(ctl,[['before','Commit trước, xử lý sau'],['after','Xử lý xong mới commit'],['auto','Auto commit (timer 5s)']],'after',v=>{mode=v;rebuild();});
  const ctl2=el('div',{className:'controls'},box);
  const cr=slider(ctl2,'💥 Crash sau bước',1,12,1,4);
  const P=(a,b)=>({t:'poll',a,b,l:`poll ${a}–${b-1}`}),C=(o,auto)=>({t:'commit',o,l:(auto?'⏰ ':'')+`commit ${o}`}),X=o=>({t:'proc',o,l:`xử lý ${o}`});
  const SC={before:[P(0,4),C(4),X(0),X(1),X(2),X(3),P(4,8),C(8),X(4),X(5),X(6),X(7)],
            after:[P(0,4),X(0),X(1),X(2),X(3),C(4),P(4,8),X(4),X(5),X(6),X(7),C(8)],
            auto:[P(0,4),X(0),X(1),C(4,1),X(2),X(3),P(4,8),X(4),X(5),C(8,1),X(6),X(7)]};
  let frames=[],pl;
  function build(){const sc=SC[mode],k=+cr.value,F=[];
    let cnt=Array(8).fill(0),com=0,fetched=-1;const snap=(o)=>F.push(Object.assign({cnt:[...cnt],com,fetched},o));
    snap({i:-1,ph:'start',msg:'Consumer bắt đầu, committed offset = 0.'});
    for(let i=0;i<k&&i<sc.length;i++){const s=sc[i];
      if(s.t==='poll')fetched=s.b-1;if(s.t==='commit')com=s.o;if(s.t==='proc')cnt[s.o]++;
      snap({i,ph:'run',msg:s.t==='poll'?`poll() lấy offset ${s.a}–${s.b-1} về bộ nhớ.`:s.t==='commit'?`${s.l.startsWith('⏰')?'Timer nền tự':'Chủ động'} commit offset <b>${s.o}</b> ("lần sau đọc từ ${s.o}").`:`Xử lý xong offset ${s.o}.`});}
    const crashed=k<sc.length;
    if(crashed){snap({i:k-1,ph:'crash',msg:`💥 Consumer crash! Mọi thứ trong bộ nhớ mất. Committed offset đang là <b>${com}</b>.`});
      fetched=com-1;snap({i:k-1,ph:'restart',msg:`🔄 Khởi động lại, Kafka trả về committed offset = <b>${com}</b> → đọc lại từ đó.`});
      for(let o=com;o<8;o++){cnt[o]++;fetched=o;snap({i:k-1,ph:'re',re:o,msg:`Xử lý offset ${o}`+(cnt[o]>1?' <b style="color:var(--orange)">lần thứ 2!</b>':'.')});}com=8;}
    const lost=cnt.map((c,o)=>c===0?o:null).filter(o=>o!==null),dup=cnt.map((c,o)=>c>1?o:null).filter(o=>o!==null);
    const sem={before:'at-most-once',after:'at-least-once',auto:'phụ thuộc thời điểm crash'}[mode];
    snap({i:k-1,ph:'end',crashed,msg:(!crashed?'Không crash: mọi message được xử lý đúng 1 lần.':
      `Kết quả: ${lost.length?`<b style="color:var(--red)">mất ${lost.join(', ')}</b>`:'không mất gì'} · ${dup.length?`<b style="color:var(--orange)">xử lý trùng ${dup.join(', ')}</b>`:'không trùng'}.`)+` Kiểu này là <b>${sem}</b>.`
      +(mode==='auto'?' Timer commit vị trí message đã <i>giao cho app</i>, không chờ xử lý xong (giống librdkafka/Go), nên tùy lúc crash mà mất hoặc trùng.':'')});
    return F;}
  function draw(f){const F=frames[f],sc=SC[mode];g.clear();
    const CW=96,x0=60,y=70,end=F.ph==='end';
    text(g,'Partition (offset 0–7)',x0,22,css('--muted'),'left',12,true);
    for(let o=0;o<8;o++){const x=x0+o*CW,c=F.cnt[o];let fill=TC('#f3f1ec'),st=css('--line'),lab='',lc=css('--muted');
      if(c===1){fill=TC('#e6f5ec');st=css('--green');lab='✓';lc=css('--green');}
      else if(c>1){fill=TC('#fff1e3');st=css('--orange');lab='×'+c;lc=css('--orange');}
      else if(end&&F.crashed){fill=TC('#fdeeee');st=css('--red');lab='✗ mất';lc=css('--red');}
      else if(o<=F.fetched){fill=TC('#eef4fc');st=TC('#bcd5f3');lab='đã poll';lc=css('--accent');}
      if(F.re===o)st=css('--ink');
      rrect(g,x,y-28,CW-10,56,9,fill,st,F.re===o?2.5:1.5);text(g,String(o),x+(CW-10)/2,y-8,css('--ink'),'center',17,true);text(g,lab,x+(CW-10)/2,y+14,lc,'center',12,true);}
    const bx=x0+F.com*CW-5;line(g,[bx,y-36],[bx,y+36],css('--gold'),3.5);text(g,'🔖 '+F.com,bx,y+48,css('--ink'),'center',12,true);
    // timeline
    text(g,'Kịch bản',20,140,css('--muted'),'left',12,true);
    const k=+cr.value,cw=70;
    sc.forEach((s,i)=>{const x=20+i*cw,yy=170,done=i<=F.i,curr=i===F.i&&F.ph==='run',dead=i>=k;
      rrect(g,x,yy-15,cw-6,30,7,curr?TC('#eef4fc'):done?TC('#fff'):TC('#f7f5f0'),curr?css('--accent'):dead?TC('#e7e3db'):css('--line'),curr?2:1,dead?[3,3]:null);
      text(g,s.l,x+(cw-6)/2,yy,dead?css('--noise'):s.t==='commit'?TC('#8a6a00'):css('--ink'),'center',11.5,s.t==='commit');});
    if(k<sc.length){const cx=20+k*cw-3;line(g,[cx,145],[cx,195],css('--red'),2.5);text(g,'💥',cx,138,css('--red'),'center',15);}
    if(['crash','restart','re','end'].includes(F.ph)&&F.crashed!==false&&k<sc.length){
      rrect(g,20,226,860,60,10,F.ph==='crash'?TC('#fdeeee'):TC('#f8f7f3'),null);
      text(g,F.ph==='crash'?'💥 CRASH':`🔄 Restart → đọc từ committed offset ${frames.find(q=>q.ph==='restart').com}`,36,246,F.ph==='crash'?css('--red'):css('--ink'),'left',13,true);
      const reF=frames.filter(q=>q.ph==='re');reF.forEach((q,j)=>{const x=36+j*64,on=frames.indexOf(q)<=f;
        rrect(g,x,260,56,20,6,on?(q.cnt[q.re]>1?TC('#fff1e3'):TC('#e6f5ec')):TC('#fff'),css('--line'));text(g,'xử lý '+q.re,x+28,270,on?css('--ink'):css('--noise'),'center',10.5);});}
    return F.msg;}
  function rebuild(){cr.max=SC[mode].length;if(+cr.value>+cr.max)cr.value=cr.max;cr.upd();frames=build();if(pl)pl.setCount(frames.length);}
  frames=build();pl=player(box,frames.length,draw,900);
  cr.addEventListener('input',rebuild);
})();

/* ==========================================================
   11a. acks = 0 / 1 / all
   ========================================================== */
(()=>{
  const box=$('a_acks'),W=900,H=290,[cv,g]=makeCanvas(box,W,H);
  let acks='1',crash=true;
  const ctl=el('div',{className:'controls'},box);el('span',{innerHTML:'<code>acks</code> ='},ctl);
  let pl;
  seg(ctl,[['0','0'],['1','1'],['all','all']],'1',v=>{acks=v;rebuild();});
  const ck=check(ctl,'💥 Leader sập ngay sau đó',v=>{crash=v;rebuild();});ck.checked=true;
  const B=[[300,60],[520,60],[730,60]],BW=160,BH=170,PR=[30,110,150,80];
  function build(){const F=[],s={send:false,l:false,f:false,ok:false,dead:false,nl:false,ar:[]};const add=(m,ch)=>{Object.assign(s,ch);F.push(Object.assign({},s,{m}));s.ar=[];};
    add('Producer chuẩn bị gửi message <b>m</b> (sẽ là offset 3). Cả 3 broker đang có offset 0–2.',{});
    if(acks==='0'){
      add('<b>acks=0</b>: bắn đi là coi như xong, producer <b>không chờ</b> ai xác nhận.',{send:true,ok:true,ar:['P>B1']});
      add('Leader B1 ghi m vào log.',{l:true});
      if(crash){add('💥 Leader B1 sập trước khi follower kịp kéo m về.',{dead:true});
        add('<span style="color:var(--red)">Controller bầu B2 làm leader. B2 không có m → <b>m MẤT</b>, producer không hề biết.</span>',{nl:true});}
      else{add('Follower B2, B3 kéo m về.',{f:true,ar:['B1>B2','B1>B3']});add('Không có sự cố thì ổn. Nhưng nếu leader lỗi ngay lúc ghi, producer cũng không bao giờ biết.',{});}}
    else if(acks==='1'){
      add('Producer gửi m tới leader B1.',{send:true,ar:['P>B1']});
      add('<b>acks=1</b>: leader ghi xong là trả ✅ ack ngay, không chờ follower.',{l:true,ok:true,ar:['B1>P']});
      if(crash){add('💥 Leader B1 sập trước khi follower kịp kéo m về.',{dead:true});
        add('<span style="color:var(--red)">B2 lên làm leader nhưng không có m → <b>m MẤT</b> dù producer đã nhận ✅!</span>',{nl:true});}
      else{add('Follower B2, B3 kéo m về.',{f:true,ar:['B1>B2','B1>B3']});add('Không có sự cố thì ổn, nhưng luôn có một khoảng hở giữa lúc ack và lúc follower chép xong.',{});}}
    else{
      add('Producer gửi m tới leader B1.',{send:true,ar:['P>B1']});
      add('Leader B1 ghi m nhưng <b>chưa</b> trả ack.',{l:true});
      add('Follower trong ISR kéo m về (cần ít nhất <code>min.insync.replicas</code> = 2 bản).',{f:true,ar:['B1>B2','B1>B3']});
      add('<b>acks=all</b>: đủ ISR có m rồi mới trả ✅ ack.',{ok:true,ar:['B1>P']});
      if(crash){add('💥 Leader B1 sập ngay sau khi ack.',{dead:true});
        add('<span style="color:var(--green)">B2 lên làm leader và <b>đã có m</b> → không mất gì ✅</span>',{nl:true});}
      else add('Chậm hơn acks=1 một chút (chờ follower) nhưng an toàn nhất.',{});}
    return F;}
  let F=build();
  function draw(i){const s=F[i];g.clear();
    rrect(g,...PR,12,TC('#fff'),css('--line'),1.5);text(g,'🏭 Producer',PR[0]+PR[2]/2,PR[1]+26,css('--ink'),'center',14,true);
    text(g,s.ok?'✅ nhận ack':s.send?'⏳ chờ…':'',PR[0]+PR[2]/2,PR[1]+54,s.ok?css('--green'):css('--muted'),'center',12.5,true);
    B.forEach(([x,y],b)=>{const dead=b===0&&s.dead,lead=(b===0&&!s.dead)||(b===1&&s.nl);
      rrect(g,x,y,BW,BH,12,dead?TC('#f1efea'):TC('#fff'),dead?css('--red'):lead?css('--gold'):css('--line'),lead||dead?2.5:1.3,dead?[5,4]:null);
      text(g,`Broker ${b+1} `+(dead?'✕':lead?'★ leader':'follower'),x+12,y+20,dead?css('--red'):css('--ink'),'left',13,true);
      const has=b===0?s.l:s.f;
      for(let o=0;o<4;o++){const cx=x+14+o*35,cy=y+70,isM=o===3;if(isM&&!has){rrect(g,cx,cy-20,30,40,6,null,css('--line'),1,[3,3]);continue;}
        rrect(g,cx,cy-20,30,40,6,isM?css('--orange'):rgba(css('--accent'),.25),null);text(g,isM?'m':String(o),cx+15,cy,isM?TC('#fff'):css('--ink'),'center',13,true);}
      if(b>0&&s.nl&&b===1){text(g,s.f?'có m ✅':'thiếu m ❌',x+BW/2,y+130,s.f?css('--green'):css('--red'),'center',14,true);}});
    const pt={P:[PR[0]+PR[2],PR[1]+PR[3]/2],B1:[B[0][0],B[0][1]+70],B2:[B[1][0],B[1][1]+70],B3:[B[2][0],B[2][1]+70]};
    s.ar.forEach(a=>{const [f,t]=a.split('>');if(a==='B1>P'){arrow(g,[B[0][0],B[0][1]+120],[PR[0]+PR[2],PR[1]+60],css('--green'),2.5);text(g,'ack',230,PR[1]+100,css('--green'),'center',12,true);}
      else if(f==='P')arrow(g,pt.P,pt.B1,css('--orange'),2.5);
      else{const a0=[B[0][0]+BW,B[0][1]+140],b0=t==='B2'?[B[1][0],B[1][1]+140]:[B[2][0],B[2][1]+150];bezPath(g,a0,b0,css('--accent'),2,[5,4]);
        circle(g,b0,4,null,css('--accent'));}});
    if(s.ar.some(a=>a.startsWith('B1>B')))text(g,'follower kéo dữ liệu (fetch)',610,250,css('--accent'),'center',11.5);
    return s.m;}
  pl=player(box,F.length,draw,1100);
  function rebuild(){F=build();pl.setCount(F.length);}
})();

/* ==========================================================
   11b. batch.size × linger.ms
   ========================================================== */
(()=>{
  const box=$('a_batch'),W=900,H=200,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  const lg=slider(ctl,'linger.ms',0,30,1,5,v=>v+' ms'),bs=slider(ctl,'batch.size',1,12,1,8,v=>v+' msg');
  const cap=el('div',{className:'readout'},box);
  let seed=7;const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const AR=[];[8,32,58,82].forEach(c=>{for(let i=0;i<8;i++)AR.push(c+(rnd()-.5)*10);});for(let i=0;i<8;i++)AR.push(rnd()*100);AR.sort((a,b)=>a-b);
  const X0=40,X1=880,X=t=>X0+t/100*(X1-X0);
  function draw(){g.clear();const L=+lg.value,BS=+bs.value,bt=[];let cur=null;
    const close=at=>{cur.sent=at;bt.push(cur);cur=null;};
    AR.forEach(a=>{if(cur&&a>cur.t0+L)close(cur.t0+L);if(!cur)cur={t0:a,ms:[]};cur.ms.push(a);if(cur.ms.length>=BS)close(a);});if(cur)close(cur.t0+L);
    line(g,[X0,150],[X1,150],TC('#9aa1a9'),1);for(let t=0;t<=100;t+=10){line(g,[X(t),147],[X(t),153],TC('#9aa1a9'));text(g,t+' ms',X(t),166,css('--muted'),'center',10.5);}
    bt.forEach((b,i)=>{const c=K(i%6);b.ms.forEach((a,j)=>circle(g,[X(a),40+(j%4)*12],4.5,null,c));
      rrect(g,X(b.t0)-4,96,Math.max(8,X(b.sent)-X(b.t0)+8),14,5,rgba(c,.25),c,1.2);arrow(g,[X(b.sent),96],[X(b.sent),80],c,1.5,null,6);
      text(g,String(b.ms.length),X(b.sent),126,c,'center',10.5,true);});
    text(g,'gửi request ↑ (số = số message trong batch)',X0,188,css('--muted'),'left',11);
    const lat=AR.reduce((s,a)=>{const b=bt.find(b=>b.ms.includes(a));return s+b.sent-a;},0)/AR.length;
    cap.innerHTML=`<b>${bt.length}</b> request cho ${AR.length} message · trung bình <b>${(AR.length/bt.length).toFixed(1)}</b> msg/request · độ trễ thêm trung bình <b>${lat.toFixed(1)} ms</b>.`+
      (L===0?' <span class="muted">linger = 0 → gần như mỗi message một request: tốn network, broker phải xử lý nhiều request nhỏ.</span>':
       L>=20?' <span class="muted">Chờ lâu → ít request nhưng message phải đợi lâu hơn.</span>':' <span class="muted">Vài ms chờ là đủ gom batch, đổi lại throughput tăng rõ rệt.</span>');}
  lg.addEventListener('input',draw);bs.addEventListener('input',draw);draw();RD.push(draw);
})();

/* ==========================================================
   11c. cleanup.policy delete vs compact
   ========================================================== */
(()=>{
  const box=$('a_compact'),W=900,H=190,[cv,g]=makeCanvas(box,W,H);
  let pol='compact',t=0,run=false;
  const ctl=el('div',{className:'controls'},box);
  seg(ctl,[['delete','delete (retention)'],['compact','compact']],'compact',v=>{pol=v;t=0;run=false;cap.innerHTML=msg();});
  el('button',{className:'btn primary',textContent:'🧹 Chạy cleaner',onclick:()=>{t=0;run=true;}},ctl);
  el('button',{className:'btn',textContent:'↺',onclick:()=>{t=0;run=false;}},ctl);
  const cap=el('div',{className:'readout'},box);
  const R=[['u1',100],['u2',50],['u1',120],['u3',70],['u2',0],['u1',90],['u4',30],['u3',null],['u2',20]],UC={u1:0,u2:1,u3:3,u4:2};
  const keep=()=>R.map((r,i)=>pol==='delete'?i>=4:R.findLastIndex(q=>q[0]===r[0])===i);
  const msg=()=>pol==='delete'?'<b>delete</b>: khi segment cũ (offset 0–3) quá <code>retention.ms</code> thì xóa nguyên khối, không quan tâm key. Hợp với log, event, clickstream.'
    :'<b>compact</b>: chỉ giữ <b>bản mới nhất của mỗi key</b>. Offset giữ nguyên (sinh ra "lỗ"). Value <code>null</code> là <i>tombstone</i>: đánh dấu xóa key u3, chính nó cũng bị dọn sau <code>delete.retention.ms</code>. Hợp với topic trạng thái, CDC, <code>__consumer_offsets</code>.';
  cap.innerHTML=msg();
  function draw(){g.clear();const kp=keep(),e=ease(Math.min(1,t));let j=0;
    R.forEach((r,i)=>{const x0=24+i*96,x1=24+(kp[i]?j++:0)*96,x=kp[i]?lerp(x0,x1,e):x0,a=kp[i]?1:1-e;if(a<=0.01)return;
      g.globalAlpha=a;const c=K(UC[r[0]]),tomb=r[1]===null;
      rrect(g,x,40,86,70,9,tomb?TC('#f3f1ec'):rgba(c,.15),c,1.6,tomb?[4,3]:null);
      text(g,r[0],x+43,60,c,'center',15,true);text(g,tomb?'null 🪦':'số dư '+r[1],x+43,86,css('--ink'),'center',12);
      text(g,'offset '+i,x+43,126,css('--muted'),'center',11);g.globalAlpha=1;});
    text(g,run&&t>=1?'Sau khi dọn':'Log hiện tại',24,20,css('--muted'),'left',12,true);
    if(run&&t>=1)text(g,'Consumer mới đọc từ đầu vẫn dựng lại được trạng thái mới nhất của mọi key.',24,165,css('--green'),'left',12.5,true);}
  animLoop(box,dt=>{if(run&&t<1)t+=dt*.8;draw();});draw();
})();

/* ==========================================================
   11d. advertised.listeners
   ========================================================== */
(()=>{
  const box=$('a_listen'),W=900,H=270,[cv,g]=makeCanvas(box,W,H);
  let bad=true,pl;
  const ctl=el('div',{className:'controls'},box);
  seg(ctl,[[true,'❌ advertised = localhost:9092'],[false,'✅ advertised = kafka-1:9092']],true,v=>{bad=v;pl.setCount(5);});
  const AP=[30,90,210,90],SV=[530,30,355,200];
  const STEPS=[
    ()=>'App (máy 10.0.0.5) có <code>bootstrap.servers=kafka-1:9092</code>.',
    ()=>'① App kết nối tới <code>kafka-1:9092</code> để hỏi metadata: thành công ✓ (đây chỉ là bước "làm quen").',
    ()=>bad?'② Broker trả lời: "leader của P0 nằm ở <b style="color:var(--red)">localhost:9092</b>" (lấy từ advertised.listeners).':'② Broker trả lời: "leader của P0 nằm ở <b>kafka-1:9092</b>".',
    ()=>bad?'③ App kết nối <code>localhost:9092</code>… nhưng localhost của App là <b>chính máy App</b> → <span style="color:var(--red)">❌ Connection refused</span>.':'③ App kết nối <code>kafka-1:9092</code> → ✓ tới đúng broker.',
    ()=>bad?'Triệu chứng kinh điển: bootstrap thì được, produce/consume lại timeout, log báo <code>Connection to node 1 (localhost/127.0.0.1:9092) could not be established</code>.':'Produce / consume bình thường ✅. Quy tắc: advertised.listeners phải là địa chỉ mà <b>client</b> resolve và kết nối được.'];
  function draw(i){g.clear();
    rrect(g,...AP,12,TC('#fff'),css('--line'),1.5);text(g,'💻 App',AP[0]+AP[2]/2,AP[1]+30,css('--ink'),'center',15,true);text(g,'máy 10.0.0.5',AP[0]+AP[2]/2,AP[1]+56,css('--muted'),'center',12);
    rrect(g,...SV,14,TC('#fbfaf7'),css('--line'),1.5,[5,4]);text(g,'🖥️ Server kafka-1',SV[0]+14,SV[1]+20,css('--ink'),'left',14,true);
    rrect(g,SV[0]+20,SV[1]+40,SV[2]-40,60,10,TC('#fff7ef'),css('--orange'),1.5);text(g,'Kafka broker',SV[0]+SV[2]/2,SV[1]+70,css('--ink'),'center',14,true);
    text(g,'listeners=PLAINTEXT://0.0.0.0:9092',SV[0]+20,SV[1]+128,css('--muted'),'left',11.5);
    text(g,'advertised.listeners=PLAINTEXT://'+(bad?'localhost':'kafka-1')+':9092',SV[0]+20,SV[1]+150,bad?css('--red'):css('--green'),'left',11.5,true);
    const a=[AP[0]+AP[2],AP[1]+30],b=[SV[0]+20,SV[1]+60];
    if(i===1)arrow(g,a,b,css('--accent'),2.5);
    if(i===2){arrow(g,[SV[0]+20,SV[1]+85],[AP[0]+AP[2],AP[1]+62],css('--orange'),2.5);rrect(g,300,150,230,30,8,TC('#fff'),css('--orange'));
      text(g,'leader P0 @ '+(bad?'localhost':'kafka-1')+':9092',415,165,bad?css('--red'):css('--ink'),'center',12,true);}
    if(i>=3){if(bad){g.strokeStyle=css('--red');g.lineWidth=2.5;g.setLineDash([5,4]);g.beginPath();g.moveTo(AP[0]+60,AP[1]+AP[3]);
        g.bezierCurveTo(AP[0]+60,AP[1]+AP[3]+70,AP[0]+170,AP[1]+AP[3]+70,AP[0]+150,AP[1]+AP[3]+4);g.stroke();g.setLineDash([]);
        text(g,'localhost:9092 = chính mình ❌',AP[0]+AP[2]/2,AP[1]+AP[3]+72,css('--red'),'center',12.5,true);}
      else{arrow(g,a,b,css('--green'),2.5);text(g,'✓',(a[0]+b[0])/2,(a[1]+b[1])/2-12,css('--green'),'center',18,true);}}
    return STEPS[i]();}
  pl=player(box,5,draw,1300);
})();
})();
