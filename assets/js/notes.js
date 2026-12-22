/* ==========================================================
   Tiện ích dùng chung cho các bài kiểu "ghi chú" (Kafka, ClickHouse, Trino).
   - Các hàm vẽ canvas (makeCanvas, rrect, text, player, slider...)
   - TC(hex): đổi màu viết cứng sang bảng màu tối khi bật giao diện Tối
   - RD: danh sách hàm vẽ lại khi đổi giao diện
   - timeline(): widget dòng thời gian ở mục Lịch sử (SVG, dùng Kit)
   Bài dùng:  const { $, css, K, el, ... } = Notes;
   ========================================================== */
(() => {
"use strict";
const RD = [];
const DARK = {"#fff": "#16213f", "#ffffff": "#16213f", "#111": "#e8edff", "#f8f7f3": "#0c1428", "#fbfaf7": "#0c1428", "#f7f5f0": "#0c1428", "#f5f3ee": "#0c1428", "#f6f5f1": "#0c1428", "#f3f1ec": "#141e3b", "#f1efea": "#141e3b", "#f1efe9": "#141e3b", "#efede8": "#141e3b", "#ece9e2": "#1a2547", "#e9e6df": "#1f2b4d", "#e8e5de": "#1f2b4d", "#e7e3db": "#1f2b4d", "#eee": "#1f2b4d", "#eeeae2": "#1f2b4d", "#d9d5cc": "#2b3a66", "#d6d2c9": "#2b3a66", "#c9c5bc": "#3a4a7a", "#9aa1a9": "#5d6b91", "#fff7ef": "rgba(255,169,77,.14)", "#fff1e3": "rgba(255,169,77,.18)", "#fff3ea": "rgba(255,169,77,.14)", "#f3effd": "rgba(183,148,255,.16)", "#6d43d9": "#b794ff", "#eef4fc": "rgba(76,201,240,.14)", "#bcd5f3": "rgba(76,201,240,.45)", "#2a78d6": "#4cc9f0", "#e6f5ec": "rgba(91,227,125,.14)", "#ecf7f1": "rgba(91,227,125,.12)", "#f6fbf8": "rgba(91,227,125,.06)", "#fdeeee": "rgba(255,93,143,.14)", "#fde3e3": "rgba(255,93,143,.20)", "#8a6a00": "#ffd84d", "#b9c0c8": "#4a5880", "#d5d9de": "#33416b", "#1f2328": "#e8edff", "#cde9da": "rgba(91,227,125,.35)", "#fff9e3": "rgba(255,216,77,.12)", "#d6e5f8": "rgba(76,201,240,.30)"};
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


  function timeline(id, CAT, IT, start) {
    const { E, A, Pool, loop, approach, ctl } = Kit;
    const root = document.getElementById(id); if (!root) return;
    const svg = root.querySelector("svg.kf"), c = ctl(root), out = root.querySelector(".readout");
    const LS = Math.min(170, 690 / Object.keys(CAT).length);
    const X0 = 36, X1 = 724, AX = 160, xs = IT.map((_, i) => X0 + (X1 - X0) * i / (IT.length - 1));
    Object.entries(CAT).forEach(([k, [col, y, name]], i) => {
      E("circle", { cx: 40 + i * LS, cy: 14, r: 5, style: `fill:${col}` }, svg);
      E("text", { x: 50 + i * LS, y: 14, class: "sm", "dominant-baseline": "central", text: name }, svg);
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
    let cur = start, px = xs[start], playing = false, t = 0, pulse = 0;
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

window.Notes = { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD, timeline };
if (typeof MML !== "undefined") MML.init();
})();
