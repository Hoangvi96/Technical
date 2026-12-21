/* ==========================================================
   Milvus: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { ann: ["var(--c1)", 56, "thuật toán ANN"], emb: ["var(--c2)", 88, "embedding, ứng dụng"], mil: ["var(--c4)", 120, "Milvus"] }, [
      ["2011", "ann", "Product quantization", "Jégou, Douze và Schmid công bố product quantization: nén vector thành mã ngắn để so khoảng cách nhanh, nền móng cho các index IVF_PQ."],
      ["2013", "emb", "word2vec", "Google công bố word2vec: một mạng nơ-ron đặt các từ cùng nghĩa gần nhau trong không gian vector. Vector bắt đầu mang ý nghĩa."],
      ["2016", "ann", "HNSW", "Malkov và Yashunin công bố HNSW, đồ thị nhiều tầng cho tìm láng giềng gần đúng, nhanh và chính xác cao."],
      ["2017", "ann", "Faiss", "Facebook mở mã Faiss, thư viện C++ gom các kỹ thuật ANN, chạy được trên GPU. Nhưng nó chỉ là thư viện: không lo thêm, xoá, lưu bền, chia nhiều máy."],
      ["2019", "mil", "Milvus mở mã nguồn", "Zilliz mở mã Milvus theo giấy phép Apache 2.0: một hệ thống quản lý dữ liệu vector hoàn chỉnh, dùng Faiss, hnswlib làm động cơ bên dưới."],
      ["2021", "mil", "Milvus 2.0 cloud-native", "Bản viết lại tách lưu trữ khỏi tính toán, mọi thay đổi đi qua log, dữ liệu bền nằm trên object storage. Ra chính thức đầu năm 2022."],
      ["2022", "emb", "ChatGPT và RAG", "Làn sóng LLM làm bùng nổ RAG: tìm vài đoạn tài liệu liên quan nhất rồi đưa vào prompt. Vector database thành hạ tầng phổ biến."],
      ["2024", "mil", "Hybrid search, BM25", "Milvus 2.4 có sparse vector, nhiều trường vector và hybrid search; 2.5 tích hợp full-text search BM25."],
      ["2025", "mil", "Milvus 2.6", "Streaming node mới, WAL ghi thẳng lên object storage (không bắt buộc Kafka hay Pulsar), thêm các kiểu lượng tử hoá mới."],
    ], 4);

/* ==========================================================
   1. L2 / IP / COSINE: kéo điểm q
   ========================================================== */
(()=>{
  const box=$('w_metric'),W=760,H=340,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let metric='COSINE',q=[1.0,1.0],drag=false;
  seg(ctl,[['L2','L2 (khoảng cách)'],['IP','IP (tích vô hướng)'],['COSINE','COSINE (góc)']],'COSINE',v=>{metric=v;draw();});
  const DOCS=[['mèo',1.1,1.7],['chó',1.7,1.1],['chó (bài rất dài)',3.3,2.15],['cún con',1.4,0.5],['ô tô',-1.6,0.9],['xe máy',-1.9,0.3,1],['pizza',0.4,-1.8],['bánh mì',-0.4,-2.0,1]];
  const O=[230,170],S=52,P=(x,y)=>[O[0]+x*S,O[1]-y*S],U=p=>[(p[0]-O[0])/S,(O[1]-p[1])/S];
  const score=d=>{const x=d[1],y=d[2],ip=q[0]*x+q[1]*y,nq=Math.hypot(q[0],q[1])||1e-9,nd=Math.hypot(x,y);
    if(metric==='L2')return Math.hypot(x-q[0],y-q[1]);if(metric==='IP')return ip;return ip/(nq*nd);};
  const MSG={L2:'<b>L2</b>: điểm nằm <b>gần nhất</b> thắng, số càng <b>nhỏ</b> càng giống. Độ dài vector có ảnh hưởng: "chó (bài rất dài)" nằm xa nên bị tụt hạng dù cùng hướng với "chó".',
    IP:'<b>IP</b>: thưởng cả hướng lẫn <b>độ dài</b>, số càng <b>lớn</b> càng giống. "chó (bài rất dài)" dễ lên đầu chỉ vì vector dài.',
    COSINE:'<b>COSINE</b>: chỉ xét <b>góc</b>, bỏ qua độ dài. "chó" và "chó (bài rất dài)" có điểm gần như bằng nhau.'};
  const draw=()=>{g.clear();
    for(let i=-4;i<=4;i++)line(g,P(i,-3.1),P(i,3.1),TC('#f1efea'),1);
    for(let j=-3;j<=3;j++)line(g,P(-4.2,j),P(4.2,j),TC('#f1efea'),1);
    line(g,P(-4.2,0),P(4.2,0),css('--line'),1.2);line(g,P(0,-3.1),P(0,3.1),css('--line'),1.2);
    const r=DOCS.map(d=>({d,s:score(d)})).sort((a,b)=>metric==='L2'?a.s-b.s:b.s-a.s),top=r.slice(0,3).map(x=>x.d);
    const qp=P(q[0],q[1]);
    DOCS.forEach(d=>{const p=P(d[1],d[2]),t=top.includes(d);
      if(metric!=='L2')line(g,O,p,t?rgba(css('--green'),.7):TC('#e7e3db'),t?2:1.2);
      else if(t)line(g,qp,p,css('--green'),1.6,[5,4]);});
    if(metric!=='L2')arrow(g,O,qp,css('--accent'),2.2);
    DOCS.forEach(d=>{const p=P(d[1],d[2]),t=top.includes(d);circle(g,p,t?7:5.5,t?css('--green'):css('--muted'),t?TC('#ecf7f1'):TC('#fff'),t?2:1.3);
      const lf=d[3]||p[0]>360;text(g,d[0],lf?p[0]-10:p[0]+10,p[1]-10,t?css('--ink'):css('--muted'),lf?'right':'left',12.5,t);});
    circle(g,qp,10,css('--accent'),css('--accent'));text(g,'q',qp[0],qp[1],TC('#fff'),'center',12,true);
    text(g,'"thú cưng dễ nuôi"',qp[0]-14,qp[1]+14,css('--accent'),'right',12,true);
    // bảng xếp hạng
    rrect(g,470,14,276,312,12,TC('#f8f7f3'),css('--faint'));
    text(g,'Xếp hạng theo '+metric,486,36,css('--ink'),'left',14,true);
    text(g,metric==='L2'?'nhỏ hơn = giống hơn':'lớn hơn = giống hơn',486,56,css('--muted'),'left',12);
    r.forEach((x,i)=>{const y=82+i*30,t=i<3;if(t)rrect(g,480,y-13,256,26,7,TC('#ecf7f1'));
      text(g,(i+1)+'.',492,y,css('--muted'),'left',12.5,true);text(g,x.d[0],514,y,css('--ink'),'left',13,t);
      text(g,x.s.toFixed(2),726,y,t?css('--green'):css('--muted'),'right',13,true);});
    cap.innerHTML=MSG[metric];};
  const move=e=>{if(!drag)return;const u=U(cv.pos(e));q=[Math.max(-4,Math.min(4,u[0])),Math.max(-3,Math.min(3,u[1]))];if(Math.hypot(q[0],q[1])<.15)q=[.15,.1];draw();};
  cv.addEventListener('pointerdown',e=>{const p=cv.pos(e);if(p[0]<455){drag=true;cv.setPointerCapture(e.pointerId);move(e);}});
  cv.addEventListener('pointermove',move);
  cv.addEventListener('pointerup',()=>{drag=false;});
  cv.style.cursor='crosshair';
  draw();RD.push(draw);
})();

/* ==========================================================
   2. Brute force vs ANN
   ========================================================== */
(()=>{
  const box=$('w_scan'),W=760,H=300,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let s=11;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  const N=120,pts=Array.from({length:N},()=>[rnd(),rnd()]),Q=[.74,.62];
  const dd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),dq=i=>dd(pts[i],Q);
  const nb=pts.map((p,i)=>{const near=pts.map((_,j)=>j).filter(j=>j!==i).sort((a,b)=>dd(pts[a],p)-dd(pts[b],p)).slice(0,5);
    near.push(Math.floor(rnd()*N));return [...new Set(near)].filter(j=>j!==i);});
  let start=0;pts.forEach((p,i)=>{if(dd(p,[.05,.08])<dd(pts[start],[.05,.08]))start=i;});
  const ev=[];{let cur=start;const seen=new Set([start]);ev.push({t:'hop',i:start,from:start});
    for(let it=0;it<40;it++){let best=cur;nb[cur].forEach(j=>{if(!seen.has(j)){seen.add(j);ev.push({t:'chk',i:j,from:cur});}if(dq(j)<dq(best))best=j;});
      if(best===cur)break;ev.push({t:'hop',i:best,from:cur});cur=best;}}
  let exact=0;for(let i=1;i<N;i++)if(dq(i)<dq(exact))exact=i;
  const annBest=()=>{let b=start;ev.slice(0,Math.floor(e)).forEach(x=>{if(dq(x.i)<dq(b))b=x.i;});return b;};
  let k=0,e=0,running=false;
  const go=el('button',{className:'btn primary',textContent:'▶ Tìm'},ctl);go.onclick=()=>{k=0;e=0;running=true;};
  const fmt=v=>{if(v<1e3)return v.toFixed(0);const x=Math.floor(Math.log10(v));return (v/10**x).toFixed(1).replace('.0','')+'×10'+String(x).split('').map(d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');};
  const bytes=b=>b<1e9?(b/1e6).toFixed(0)+' MB':b<1e12?(b/1e9).toFixed(1)+' GB':(b/1e12).toFixed(1)+' TB';
  const sN=slider(ctl,'số vector',4,9,.5,8,v=>fmt(10**v));
  const info=()=>{const n=10**+sN.value;cap.innerHTML=`Với <b>${fmt(n)}</b> vector 768 chiều (float32): FLAT tính <b>${fmt(n)}</b> khoảng cách và đọc <b>${bytes(n*768*4)}</b> cho <b>mỗi</b> câu hỏi. ANN như HNSW chỉ tính cỡ vài nghìn khoảng cách (≈ ef × M × số tầng), recall thường 95–99%.`;};
  sN.addEventListener('input',info);info();
  const LX=[20,390],PY=48,PW=350,PH=200,map=(p,x0)=>[x0+12+p[0]*(PW-24),PY+10+p[1]*(PH-20)];
  const draw=()=>{g.clear();
    [[0,'🐢 Quét hết (FLAT)'],[1,'⚡ ANN: đi theo đồ thị']].forEach(([i,t])=>{rrect(g,LX[i],PY,PW,PH,12,TC('#fbfaf7'),css('--faint'));text(g,t,LX[i],24,css('--ink'),'left',14,true);});
    // trái
    const kk=Math.floor(k);let best=-1;
    pts.forEach((p,i)=>{const done=i<kk;if(done&&(best<0||dq(i)<dq(best)))best=i;circle(g,map(p,LX[0]),3.2,null,done?TC('#c9c5bc'):css('--muted'));});
    if(kk<N&&running)line(g,map(Q,LX[0]),map(pts[kk],LX[0]),css('--orange'),1.4);
    if(best>=0)circle(g,map(pts[best],LX[0]),7,css('--green'),null,2);
    circle(g,map(Q,LX[0]),6,null,css('--accent'));
    text(g,'Đã tính: '+Math.min(N,kk)+' / '+N+' khoảng cách',LX[0],268,css('--orange'),'left',13,true);
    if(kk>=N)text(g,'→ chắc chắn đúng',LX[0],288,css('--green'),'left',12,true);
    // phải
    pts.forEach((p,i)=>nb[i].forEach(j=>{if(j>i)line(g,map(p,LX[1]),map(pts[j],LX[1]),TC('#f1efea'),1);}));
    pts.forEach(p=>circle(g,map(p,LX[1]),3.2,null,TC('#c9c5bc')));
    const ee=Math.floor(e);let checks=0;
    ev.slice(0,ee).forEach(x=>{if(x.t==='chk'){checks++;circle(g,map(pts[x.i],LX[1]),5,css('--orange'),null,1.5);}
      else if(x.i!==x.from)arrow(g,map(pts[x.from],LX[1]),map(pts[x.i],LX[1]),css('--accent'),2.2,null,7);});
    if(ee>0){const b=annBest();circle(g,map(pts[b],LX[1]),7,css('--green'),null,2);}
    circle(g,map(pts[start],LX[1]),5,null,css('--purple'));
    circle(g,map(Q,LX[1]),6,null,css('--accent'));
    text(g,'Đã tính: '+checks+' khoảng cách',LX[1],268,css('--orange'),'left',13,true);
    if(ee>=ev.length&&ev.length){const ok=annBest()===exact;text(g,ok?'→ tìm đúng điểm gần nhất, ít phép tính hơn nhiều':'→ điểm gần đúng (recall < 100%)',LX[1],288,ok?css('--green'):css('--orange'),'left',12,true);}
    text(g,'● q',740,24,css('--accent'),'right',12,true);};
  animLoop(box,dt=>{if(running){k=Math.min(N,k+dt*45);e=Math.min(ev.length,e+dt*8);if(k>=N&&e>=ev.length)running=false;}draw();});draw();
})();

/* ==========================================================
   3. IVF: cụm + nprobe
   ========================================================== */
(()=>{
  const box=$('w_ivf'),W=760,H=340,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let s=5;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,gs=()=>(rnd()+rnd()+rnd()-1.5)*.55;
  const X0=20,Y0=20,PW=500,PH=300,cl=v=>Math.min(.98,Math.max(.02,v));
  let C=[[.15,.2],[.47,.15],[.82,.22],[.25,.52],[.6,.5],[.9,.6],[.18,.85],[.55,.85],[.85,.9]];
  const pts=[];C.forEach(c=>{for(let i=0;i<18;i++)pts.push([cl(c[0]+gs()*.22),cl(c[1]+gs()*.22)]);});
  const dd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),near=p=>{let b=0;C.forEach((c,i)=>{if(dd(p,c)<dd(p,C[b]))b=i;});return b;};
  let asg=pts.map(near);C=C.map((c,i)=>{const m=pts.filter((_,j)=>asg[j]===i);return m.length?[m.reduce((a,p)=>a+p[0],0)/m.length,m.reduce((a,p)=>a+p[1],0)/m.length]:c;});asg=pts.map(near);
  let q=[.53,.33];
  const np=slider(ctl,'nprobe',1,C.length,1,1);np.addEventListener('input',()=>draw());
  const M=p=>[X0+p[0]*PW,Y0+p[1]*PH];
  cv.addEventListener('pointerdown',e=>{const p=cv.pos(e);if(p[0]>=X0&&p[0]<=X0+PW&&p[1]>=Y0&&p[1]<=Y0+PH){q=[(p[0]-X0)/PW,(p[1]-Y0)/PH];draw();}});
  cv.style.cursor='crosshair';
  const draw=()=>{g.clear();const n=+np.value;
    const order=C.map((_,i)=>i).sort((a,b)=>dd(q,C[a])-dd(q,C[b])),probed=new Set(order.slice(0,n));
    for(let gx=0;gx<PW;gx+=10)for(let gy=0;gy<PH;gy+=10){const c=near([(gx+5)/PW,(gy+5)/PH]);g.fillStyle=rgba(K(c),probed.has(c)?.13:.035);g.fillRect(X0+gx,Y0+gy,10,10);}
    rrect(g,X0,Y0,PW,PH,6,null,css('--faint'));
    const all=pts.map((_,i)=>i).sort((a,b)=>dd(pts[a],q)-dd(pts[b],q)),exact=all.slice(0,5);
    const cand=all.filter(i=>probed.has(asg[i])),found=cand.slice(0,5),rec=found.filter(i=>exact.includes(i)).length;
    order.slice(0,n).forEach(c=>line(g,M(q),M(C[c]),rgba(K(c),.7),1.2,[4,4]));
    pts.forEach((p,i)=>circle(g,M(p),3.4,null,probed.has(asg[i])?K(asg[i]):TC('#d9d5cc')));
    found.forEach(i=>circle(g,M(pts[i]),7,css('--ink'),null,1.8));
    exact.filter(i=>!found.includes(i)).forEach(i=>{g.setLineDash([3,3]);circle(g,M(pts[i]),8,css('--red'),null,1.8);g.setLineDash([]);});
    C.forEach((c,i)=>{const p=M(c),col=probed.has(i)?K(i):css('--muted');line(g,[p[0]-6,p[1]-6],[p[0]+6,p[1]+6],col,2.6);line(g,[p[0]-6,p[1]+6],[p[0]+6,p[1]-6],col,2.6);});
    circle(g,M(q),8,css('--accent'),css('--accent'));text(g,'q',M(q)[0],M(q)[1],TC('#fff'),'center',11,true);
    // bảng số
    const X=544;rrect(g,X,20,200,300,12,TC('#f8f7f3'),css('--faint'));
    text(g,'nlist = '+C.length+' cụm',X+14,44,css('--ink'),'left',13.5,true);
    text(g,'nprobe = '+n,X+14,68,css('--accent'),'left',13.5,true);
    text(g,'Đã so sánh:',X+14,100,css('--muted'),'left',12.5);
    text(g,C.length+' tâm + '+cand.length+' điểm',X+14,120,css('--ink'),'left',13.5,true);
    text(g,'= '+Math.round(100*cand.length/pts.length)+'% dữ liệu',X+14,140,css('--muted'),'left',12.5);
    rrect(g,X+14,154,172,10,5,TC('#efede8'));rrect(g,X+14,154,Math.max(4,172*cand.length/pts.length),10,5,css('--accent'));
    text(g,'recall@5',X+14,190,css('--muted'),'left',12.5);
    text(g,rec+' / 5',X+14,214,rec===5?css('--green'):css('--red'),'left',22,true);
    text(g,'✕ = tâm cụm',X+14,256,css('--muted'),'left',12);text(g,'○ đen = top-5 tìm được',X+14,276,css('--muted'),'left',12);text(g,'○ đỏ = bị bỏ sót',X+14,296,css('--red'),'left',12);
    cap.innerHTML=`Quét ${n}/${C.length} cụm, tức <b>${cand.length}/${pts.length}</b> điểm. Recall@5 = <b>${rec}/5</b>. `+(rec<5?'Một số hàng xóm thật nằm ở cụm chưa được quét: tăng nprobe.':(n<C.length?'Đủ 5/5 mà chỉ quét một phần dữ liệu: đây là lợi ích của IVF.':'nprobe = nlist thì quét hết, không khác FLAT.'));};
  draw();RD.push(draw);
})();

/* ==========================================================
   4. HNSW: tìm kiếm nhiều tầng
   ========================================================== */
(()=>{
  const box=$('w_hnsw'),W=760,H=380,[cv,g]=makeCanvas(box,W,H),EF=4;
  let s=3;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  const N=28,nodes=Array.from({length:N},(_,i)=>({x:.02+.96*(i+.1+rnd()*.8)/N,y:rnd(),lv:i%9===4?2:(i%3===1?1:0)}));
  const Q={x:.79,y:.62},dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*.15),dq=i=>dist(nodes[i],Q);
  const BAND={2:[16,92],1:[132,92],0:[248,116]},PX=[30,560];
  const pos=(n,L)=>[PX[0]+n.x*PX[1],BAND[L][0]+16+n.y*(BAND[L][1]-32)];
  const adj={};[2,1,0].forEach(L=>{const mem=nodes.map((_,i)=>i).filter(i=>nodes[i].lv>=L),Mx=L===0?3:2;adj[L]={};mem.forEach(i=>adj[L][i]=new Set());
    mem.forEach(i=>{mem.filter(j=>j!==i).sort((a,b)=>dist(nodes[a],nodes[i])-dist(nodes[b],nodes[i])).slice(0,Mx).forEach(j=>{adj[L][i].add(j);adj[L][j].add(i);});});});
  let truth=0;for(let i=1;i<N;i++)if(dq(i)<dq(truth))truth=i;
  const entry=nodes.map((_,i)=>i).filter(i=>nodes[i].lv===2).sort((a,b)=>nodes[a].x-nodes[b].x)[0];
  const steps=[],path=[];let cur=entry;
  steps.push({L:2,cur,chk:[],path:[],msg:'Bắt đầu ở <b>entry point</b> trên tầng cao nhất. Tầng này chỉ có vài nút, cạnh dài: mỗi bước nhảy được rất xa.'});
  for(let L=2;L>=0;L--){
    for(let it=0;it<12;it++){const nbs=[...adj[L][cur]];let best=cur;nbs.forEach(j=>{if(dq(j)<dq(best))best=j;});
      if(best===cur){if(L>0){path.push([L,cur,cur,'drop']);steps.push({L:L-1,cur,chk:nbs,path:path.slice(),msg:`Tầng ${L}: không hàng xóm nào gần q hơn nút hiện tại → <b>xuống tầng ${L-1}</b>, giữ nguyên vị trí.`});}
        break;}
      path.push([L,cur,best]);steps.push({L,cur:best,chk:nbs,path:path.slice(),msg:`Tầng ${L}: so ${nbs.length} hàng xóm của nút hiện tại, nhảy tới hàng xóm <b>gần q nhất</b>.`});cur=best;}}
  const vis=new Set([cur]);path.filter(p=>p[0]===0).forEach(p=>{vis.add(p[1]);vis.add(p[2]);});
  const pool=new Set();vis.forEach(v=>{pool.add(v);adj[0][v].forEach(j=>pool.add(j));});
  const efList=[...pool].sort((a,b)=>dq(a)-dq(b)).slice(0,EF);
  steps.push({L:0,cur,chk:[],path:path.slice(),ef:efList,msg:`Tầng 0 có mọi vector. Thay vì chỉ giữ 1 nút, HNSW giữ một danh sách <b>ef = ${EF}</b> ứng viên tốt nhất (xanh lá) và mở rộng dần từ chúng. `+(efList.includes(truth)?'Hàng xóm gần nhất thật (★) nằm trong danh sách → trả về top-k.':'Hàng xóm thật (★) chưa vào danh sách → cần ef lớn hơn.')+' ef càng lớn càng ít bị kẹt ở "cực tiểu địa phương", recall cao hơn nhưng chậm hơn.'});
  const draw=i=>{const st=steps[i];g.clear();
    [2,1,0].forEach(L=>{const [y,h]=BAND[L],on=st.L===L;rrect(g,20,y,580,h,12,on?TC('#eef4fc'):TC('#fbfaf7'),on?TC('#bcd5f3'):css('--faint'),1.2);
      text(g,'Tầng '+L,612,y+h/2-8,on?css('--accent'):css('--muted'),'left',13.5,true);
      text(g,L===2?'ít nút, cạnh dài':L===1?'trung gian':'mọi vector',612,y+h/2+10,css('--muted'),'left',11.5);});
    nodes.forEach(n=>{if(n.lv>0)for(let L=n.lv;L>0;L--)line(g,pos(n,L),pos(n,L-1),TC('#eeeae2'),1,[2,4]);});
    [2,1,0].forEach(L=>Object.keys(adj[L]).forEach(a=>adj[L][a].forEach(b=>{if(b>+a)line(g,pos(nodes[a],L),pos(nodes[b],L),TC('#e7e3db'),1.2);})));
    [2,1,0].forEach(L=>{const p=pos(Q,L);text(g,'★',p[0],p[1],rgba(css('--accent'),st.L===L?1:.35),'center',18,true);});
    st.path.forEach(([L,a,b,d])=>{if(d)arrow(g,pos(nodes[a],L),pos(nodes[a],L-1),css('--accent'),2,[5,4]);else arrow(g,pos(nodes[a],L),pos(nodes[b],L),css('--accent'),2.6,null,8);});
    [2,1,0].forEach(L=>Object.keys(adj[L]).forEach(k=>{const n=nodes[k],p=pos(n,L),isEf=st.ef&&L===0&&st.ef.includes(+k);
      circle(g,p,isEf?7:5,isEf?css('--green'):css('--muted'),isEf?TC('#ecf7f1'):TC('#fff'),isEf?2:1.2);}));
    st.chk.forEach(j=>circle(g,pos(nodes[j],st.path.length&&st.path[st.path.length-1][3]?st.L+1:st.L),8,css('--orange'),null,1.8));
    circle(g,pos(nodes[st.cur],st.L),8,css('--accent'),css('--accent'));
    if(st.ef){const p=pos(nodes[truth],0);text(g,'★ gần nhất thật',p[0],p[1]+18,css('--green'),'center',11.5,true);}
    text(g,'● hiện tại',612,350,css('--accent'),'left',12,true);text(g,'○ đang so',690,350,css('--orange'),'left',12,true);
    return st.msg;};
  player(box,steps.length,draw,1500);
})();

/* ==========================================================
   5. Kiến trúc: đường ghi / đọc / build index
   ========================================================== */
(()=>{
  const box=$('w_arch'),W=760,H=360,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const B={
    client:[14,150,96,52,'💻 Client','SDK (pymilvus, Go, Java…) gửi insert/search tới proxy qua gRPC hoặc REST.'],
    proxy:[134,150,104,52,'🚪 Proxy','Cổng vào, không giữ trạng thái: kiểm tra request, chia insert theo hash khóa chính vào các shard, gửi search tới query node rồi <b>gộp top-k</b>.'],
    coord:[282,16,200,52,'🧠 Coordinator','Root/Data/Query coord: quản lý metadata và timestamp, giao segment cho node, quyết định <b>seal, flush, compaction, build index</b>.'],
    etcd:[536,16,140,52,'🗂️ etcd','Lưu metadata: schema, danh sách segment, checkpoint của log.'],
    log:[282,150,200,52,'📜 Log broker (WAL)','Pulsar / Kafka (bản 2.6 dùng Woodpecker). Mọi insert/delete ghi vào đây <b>trước</b> khi trả OK: đây là nguồn sự thật của dữ liệu mới.'],
    qn:[540,106,206,52,'🔎 Query node','Nạp sealed segment + index từ object storage, và đọc log để có <b>growing segment</b>. Chạy search/query trên cả hai.'],
    dn:[540,190,206,52,'💾 Data node','Đọc log, gom dữ liệu vào buffer, <b>flush</b> segment xuống object storage thành binlog, chạy compaction.'],
    inn:[540,276,206,52,'🧮 Index node','Build index (HNSW, IVF…) cho từng sealed segment, ghi file index lên object storage.'],
    s3:[282,282,200,60,'🪣 Object storage','S3 / MinIO: binlog, deltalog, file index. Bền, rẻ, tách khỏi phần tính toán.']};
  const R=k=>[B[k][0]+B[k][2],B[k][1]+B[k][3]/2],Lf=k=>[B[k][0],B[k][1]+B[k][3]/2],T=k=>[B[k][0]+B[k][2]/2,B[k][1]];
  const OR=css('--orange'),AC=css('--accent'),PU=css('--purple');
  const PATHS=[
    {m:'w',c:OR,p:[[R('client')[0],166],[B.proxy[0],166]]},{m:'w',c:OR,p:[[R('proxy')[0],176],[B.log[0],176]]},
    {m:'w',c:OR,p:[[R('log')[0],186],[512,186],[512,216],Lf('dn')]},{m:'w',c:OR,p:[[R('log')[0],164],[512,164],[512,132],Lf('qn')]},
    {m:'w',c:OR,p:[[B.dn[0]+40,B.dn[1]+B.dn[3]],[B.dn[0]+40,262],[440,262],[440,B.s3[1]]]},
    {m:'r',c:AC,p:[[R('client')[0],188],[B.proxy[0],188]]},{m:'r',c:AC,p:[[186,B.proxy[1]],[186,96],[600,96],[600,B.qn[1]]]},
    {m:'r',c:AC,p:[[330,B.s3[1]],[330,236],[520,236],[520,150],Lf('qn')]},
    {m:'i',c:PU,p:[T('coord'),[382,90],[720,90],[720,B.inn[1]]]},{m:'i',c:PU,p:[[B.s3[0]+B.s3[2],300],Lf('inn')]},{m:'i',c:PU,p:[[B.inn[0],318],[B.s3[0]+B.s3[2],318]]}
  ];
  const USE={w:['client','proxy','log','dn','qn','s3'],r:['client','proxy','qn','s3'],i:['coord','s3','inn','dn'],all:Object.keys(B)};
  const TXT={w:'<b>Đường ghi</b>: client → proxy → <b>log broker</b> (trả OK ở đây). Query node đọc log thành growing segment (search thấy ngay, tùy consistency); data node gom vào buffer rồi <b>flush</b> segment xuống object storage.',
    r:'<b>Đường đọc</b>: proxy gửi search tới các query node. Mỗi query node tìm trên segment của nó (sealed lấy từ object storage, growing từ log), trả top-k; proxy gộp thành top-k cuối.',
    i:'<b>Build index</b>: khi segment đã seal + flush, coordinator giao việc cho index node. Index node đọc binlog từ object storage, build index, ghi file index ngược lại. Query node sau đó nạp index để tìm nhanh.',
    all:'Bấm vào từng hộp để đọc vai trò. Ba màu: cam = ghi, xanh = đọc, tím = build index.'};
  let mode='w',ph=0,hl=null;
  seg(ctl,[['w','✎ Đường ghi'],['r','🔎 Đường đọc'],['i','🧮 Build index'],['all','Tất cả']],'w',v=>{mode=v;hl=null;cap.innerHTML=TXT[v];});
  cap.innerHTML=TXT.w;
  cv.addEventListener('pointerdown',e=>{const p=cv.pos(e);Object.entries(B).forEach(([k,b])=>{if(p[0]>=b[0]&&p[0]<=b[0]+b[2]&&p[1]>=b[1]&&p[1]<=b[1]+b[3]){hl=k;cap.innerHTML='<b>'+b[4]+'</b>: '+b[5];}});});
  const along=(pts,t)=>{const seg_=[];let tot=0;for(let i=1;i<pts.length;i++){const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);seg_.push(l);tot+=l;}
    let d=t*tot;for(let i=0;i<seg_.length;i++){if(d<=seg_[i])return lerpP(pts[i],pts[i+1],seg_[i]?d/seg_[i]:0);d-=seg_[i];}return pts[pts.length-1];};
  const draw=()=>{g.clear();
    PATHS.forEach((P,n)=>{const on=mode==='all'||P.m===mode;g.globalAlpha=on?1:.12;
      for(let i=1;i<P.p.length;i++){if(i===P.p.length-1)arrow(g,P.p[i-1],P.p[i],P.c,1.8,null,7);else line(g,P.p[i-1],P.p[i],P.c,1.8);}
      if(on)for(let k=0;k<2;k++)circle(g,along(P.p,(ph*.4+k*.5+n*.13)%1),3.6,null,P.c);});
    g.globalAlpha=1;
    Object.entries(B).forEach(([k,b])=>{const on=USE[mode].includes(k);g.globalAlpha=on?1:.35;
      rrect(g,b[0],b[1],b[2],b[3],11,k==='log'?TC('#fff7ef'):k==='s3'?TC('#ecf7f1'):k==='coord'?TC('#eef4fc'):TC('#fff'),hl===k?css('--accent'):css('--line'),hl===k?2.5:1.3);
      text(g,b[4],b[0]+b[2]/2,b[1]+b[3]/2,css('--ink'),'center',13,true);});
    g.globalAlpha=1;
    text(g,'OK sau khi ghi log',258,140,css('--orange'),'center',11,mode==='w');
    text(g,'flush',446,256,css('--orange'),'left',11,true);};
  animLoop(box,dt=>{ph+=dt;draw();});draw();
})();

/* ==========================================================
   6. Buffer đầy → flush
   ========================================================== */
(()=>{
  const box=$('w_flush'),W=760,H=320,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const CAP=10;let grow=0,segs=[],fly=[],auto=false,acc=0,ph=0,cnt={auto:0,manual:0},drops=[];
  let msg='Bấm <b>Insert</b> để đưa một batch vào growing segment.';
  const bIns=el('button',{className:'btn',textContent:'✎ Insert 1 batch'},ctl);
  check(ctl,'Tự insert',v=>{auto=v;});
  const bFl=el('button',{className:'btn primary',textContent:'⤓ flush()'},ctl);
  const bCp=el('button',{className:'btn',textContent:'🧹 Compaction'},ctl);
  const bRs=el('button',{className:'btn danger',textContent:'Làm lại'},ctl);
  const seal=why=>{fly.push({n:grow,p:0});grow=0;cnt[why]++;};
  const ins=()=>{drops.push(0);grow++;
    if(grow>=CAP){seal('auto');msg='Buffer <b>đầy</b> → Milvus <b>tự seal + flush</b> segment. Không cần gọi gì, segment có kích thước đẹp.';}
    else msg=`Dữ liệu vào <b>growing segment</b> trong RAM (${grow}/${CAP}). Vẫn search được tùy consistency level, nhưng chưa có index đầy đủ.`;};
  bIns.onclick=ins;
  bFl.onclick=()=>{if(!grow){msg='Buffer đang trống, flush() không có gì để ghi.';return;}const n=grow;seal('manual');
    msg=`flush() ép ghi segment chỉ có <b>${n}/${CAP}</b> phần xuống disk ngay. An toàn và search được ngay, nhưng gọi dày sẽ đẻ ra nhiều <b>segment nhỏ</b>.`;};
  bCp.onclick=()=>{const small=segs.filter(x=>x.n<CAP);if(small.length<2){msg='Chưa có đủ segment nhỏ để gộp.';return;}
    let tot=small.reduce((a,x)=>a+x.n,0);const before=small.length;segs=segs.filter(x=>x.n>=CAP);let made=0;
    while(tot>0){const n=Math.min(CAP,tot);segs.push({n,idx:0});tot-=n;made++;}
    msg=`Compaction gộp <b>${before}</b> segment nhỏ thành <b>${made}</b>. Segment mới phải <b>build index lại</b>: tốn CPU và I/O. Đây là cái giá của việc flush quá dày.`;};
  bRs.onclick=()=>{grow=0;segs=[];fly=[];drops=[];cnt={auto:0,manual:0};msg='Đã làm lại.';};
  const SX=400,SY=64,SW=344;
  const layout=()=>{const out=[];let x=SX+14,y=SY+30;segs.forEach(sg=>{const w=sg.n*8+8;if(x+w>SX+SW-6){x=SX+14;y+=40;}out.push([x,y,w]);x+=w+8;});return [out,[x,y]];};
  const draw=()=>{g.clear();
    rrect(g,16,126,112,64,12,TC('#fff'),css('--line'),1.3);text(g,'📱 Ứng dụng',72,148,css('--ink'),'center',13,true);text(g,'insert / upsert',72,168,css('--muted'),'center',11.5);
    arrow(g,[130,158],[176,158],css('--orange'),1.8);
    drops.forEach(d=>rrect(g,lerp(130,186,d),152,10,12,2,css('--orange')));
    // RAM
    const RX=186,RY=20,RW=170,RH=290;rrect(g,RX,RY,RW,RH,12,TC('#fff7ef'),css('--orange'),1.4);
    text(g,'🟠 Growing segment',RX+RW/2,RY+18,css('--ink'),'center',13,true);text(g,'RAM buffer',RX+RW/2,RY+36,css('--muted'),'center',11.5);
    for(let i=0;i<CAP;i++){const y=RY+RH-26-i*20;rrect(g,RX+24,y,RW-48,16,4,i<grow?css('--orange'):TC('#fff'),i<grow?null:css('--faint'));}
    line(g,[RX+12,RY+RH-30-CAP*20+18],[RX+RW-12,RY+RH-30-CAP*20+18],css('--red'),1.4,[5,4]);
    text(g,'đầy ≈ 512 MB / 1M vector',RX+RW/2,RY+RH-30-CAP*20+8,css('--red'),'center',11,true);
    arrow(g,[RX+RW+2,158],[SX-4,158],css('--green'),1.8);text(g,'seal +',(RX+RW+SX)/2,130,css('--green'),'center',11,true);text(g,'flush',(RX+RW+SX)/2,144,css('--green'),'center',11,true);
    // storage
    rrect(g,SX,SY-30,SW,262,12,TC('#f6fbf8'),css('--line'),1.3);text(g,'🪣 Object storage (disk)',SX+14,SY-12,css('--ink'),'left',13,true);
    const [L,nx]=layout();
    segs.forEach((sg,i)=>{const [x,y,w]=L[i];if(y>SY+180)return;const small=sg.n<CAP;
      rrect(g,x,y,w,28,6,TC('#fff'),small?css('--red'):css('--green'),1.5,small?[4,3]:null);
      for(let j=0;j<sg.n;j++)rrect(g,x+4+j*8,y+5,6,18,2,sg.idx>=1?css('--green'):rgba(css('--orange'),.8));
      if(sg.idx>=1)text(g,'idx',x+w/2,y+36,css('--green'),'center',11,true);});
    fly.forEach(f=>{const p=lerpP([RX+RW/2-f.n*4,RY+RH-30],nx,ease(Math.min(1,f.p)));rrect(g,p[0],p[1],f.n*8+8,28,6,TC('#fff7ef'),css('--orange'),1.5);});
    const small=segs.filter(x=>x.n<CAP).length;
    text(g,`auto flush: ${cnt.auto} · flush(): ${cnt.manual} · segment: ${segs.length} (nhỏ: ${small})`,SX+14,SY+218,small>=4?css('--red'):css('--muted'),'left',12,true);
    setHTML(cap,msg+(small>=4?' <span class="muted">Đã có nhiều segment nhỏ: thử 🧹 Compaction.</span>':''));};
  animLoop(box,dt=>{ph+=dt;if(auto){acc+=dt;if(acc>.45){acc=0;ins();}}
    drops=drops.map(d=>d+dt*3).filter(d=>d<1);
    fly.forEach(f=>f.p+=dt*1.4);fly.filter(f=>f.p>=1).forEach(f=>segs.push({n:f.n,idx:0}));fly=fly.filter(f=>f.p<1);
    if(segs.length>30)segs=segs.slice(-30);
    segs.forEach(x=>x.idx=Math.min(1,x.idx+dt*.6));draw();});
  draw();
})();

/* ==========================================================
   7. smart_flush: batch + RAM + thời gian
   ========================================================== */
(()=>{
  const box=$('w_smart'),W=760,H=280,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const sB=slider(ctl,'batch ≥',1,30,1,10),sR=slider(ctl,'RAM ≥',50,95,5,80,v=>v+'%'),sT=slider(ctl,'thời gian ≥',5,120,5,60,v=>v+' s');
  let s=9;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  let t=0,next=1,batches=0,last=0,ram=40,hist=[],ev=[],bt=[],cnt={batch:0,ram:0,time:0},sizes=[],hacc=0;
  const COL={batch:css('--accent'),ram:css('--red'),time:css('--purple')},SPAN=240,X0=78,X1=740,Y0=20,Y1=196;
  const rst=el('button',{className:'btn',textContent:'Đếm lại'},ctl);rst.onclick=()=>{cnt={batch:0,ram:0,time:0};sizes=[];};
  const fire=why=>{ev.push([t,why]);cnt[why]++;sizes.push(batches);if(sizes.length>40)sizes.shift();batches=0;last=t;ram=36+rnd()*6;};
  const chk=()=>{if(batches>=+sB.value)fire('batch');else if(ram>=+sR.value)fire('ram');else if(batches>0&&t-last>=+sT.value)fire('time');};
  const step=dt=>{t+=dt*14;
    while(t>=next){batches++;bt.push(next);ram=Math.min(99,ram+1.5+rnd()*2.2);const busy=Math.sin(next/45)>0.1;next+=busy?.4+rnd()*1.2:4+rnd()*9;chk();}
    chk();hacc+=dt;if(hacc>.05){hacc=0;hist.push([t,ram]);}
    const lo=t-SPAN;hist=hist.filter(h=>h[0]>=lo);ev=ev.filter(x=>x[0]>=lo);bt=bt.filter(x=>x>=lo);};
  const X=tt=>X0+(tt-(t-SPAN))/SPAN*(X1-X0),Y=v=>Y1-(v-20)/80*(Y1-Y0);
  const draw=()=>{g.clear();
    rrect(g,X0,Y0,X1-X0,Y1-Y0,6,TC('#fbfaf7'),css('--faint'));
    [20,50,80,100].forEach(v=>{line(g,[X0,Y(v)],[X1,Y(v)],TC('#f1efea'),1);text(g,v+'%',X0-6,Y(v),css('--muted'),'right',11);});
    line(g,[X0,Y(+sR.value)],[X1,Y(+sR.value)],css('--red'),1.3,[6,4]);text(g,'ngưỡng RAM',X1-4,Y(+sR.value)-9,css('--red'),'right',11,true);
    ev.forEach(([tt,w])=>{line(g,[X(tt),Y0],[X(tt),Y1],COL[w],2);});
    g.strokeStyle=css('--green');g.lineWidth=2;g.beginPath();hist.forEach((h,i)=>{const p=[X(h[0]),Y(h[1])];i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);});g.stroke();
    bt.forEach(b=>line(g,[X(b),Y1+6],[X(b),Y1+16],css('--orange'),1.5));
    text(g,'batch đến',X0-6,Y1+11,css('--orange'),'right',11);
    text(g,'thời gian →',X1,Y1+28,css('--muted'),'right',11);
    const tot=cnt.batch+cnt.ram+cnt.time;
    text(g,'Flush: '+tot,X0,252,css('--ink'),'left',13,true);
    [['batch','theo batch'],['ram','theo RAM'],['time','theo thời gian']].forEach(([k,l],i)=>{const x=X0+90+i*150;rrect(g,x,245,12,12,3,COL[k]);text(g,l+': '+cnt[k],x+18,252,css('--ink'),'left',12.5);});
    const avg=sizes.length?sizes.reduce((a,b)=>a+b,0)/sizes.length:0;
    text(g,'TB '+avg.toFixed(1)+' batch / lần flush',X1,252,avg&&avg<3?css('--red'):css('--muted'),'right',12.5,true);
    setHTML(cap,!sizes.length?'Đang chạy… chờ lần flush đầu tiên.':avg<3?'⚠️ <b>Flush quá dày</b>: mỗi lần chỉ vài batch → nhiều segment nhỏ, tốn compaction, giảm throughput. Tăng ngưỡng batch / thời gian.':
      cnt.ram>cnt.batch+cnt.time?'⚠️ Phần lớn flush do <b>RAM</b>: buffer đang chịu áp lực, nên flush theo batch sớm hơn hoặc tăng RAM.':
      '✅ Cân bằng: lúc dồn dập thì flush theo <b>batch</b>, lúc thưa thì điều kiện <b>thời gian</b> giúp dữ liệu không nằm chờ quá lâu.');};
  animLoop(box,dt=>{step(dt);draw();});draw();
})();

/* ==========================================================
   8. Consistency level
   ========================================================== */
(()=>{
  const box=$('w_cons'),W=760,H=250,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),ctl2=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let lv='Bounded',who='other';
  seg(ctl,[['Strong','Strong'],['Bounded','Bounded'],['Session','Session'],['Eventually','Eventually']],'Bounded',v=>{lv=v;draw();});
  seg(ctl,[['self','An tự search'],['other','Bình search']],'other',v=>{who=v;draw();});
  const sq=slider(ctl2,'search sau khi insert',0,1500,50,200,v=>v+' ms'),sl=slider(ctl2,'query node trễ',50,1000,50,400,v=>v+' ms');
  [sq,sl].forEach(r=>r.addEventListener('input',()=>draw()));
  const T0=-500,T1=2600,X=v=>40+(v-T0)/(T1-T0)*500,AY=130;
  const draw=()=>{g.clear();const q=+sq.value,lag=+sl.value,svc=q-lag;
    const gt=lv==='Strong'?q:lv==='Bounded'?q-5000:lv==='Session'&&who==='self'?0:-Infinity;
    const wait=Math.max(0,gt-svc),exe=svc+wait,seen=exe>=0;
    line(g,[X(T0),AY],[X(T1),AY],css('--line'),2);
    for(let v=0;v<=2500;v+=500){line(g,[X(v),AY-4],[X(v),AY+4],css('--muted'),1);text(g,v+' ms',X(v),AY+16,css('--muted'),'center',11);}
    // write
    circle(g,[X(0),AY],7,null,css('--orange'));text(g,'An insert (ts = 0)',X(0),AY-58,css('--orange'),'center',12,true);line(g,[X(0),AY-48],[X(0),AY-8],css('--orange'),1.4);
    // query
    circle(g,[X(q),AY],7,null,css('--accent'));text(g,(who==='self'?'An':'Bình')+' search',X(q),AY-84,css('--accent'),'center',12,true);line(g,[X(q),AY-74],[X(q),AY-8],css('--accent'),1.4);
    // service time
    rrect(g,X(Math.max(T0,svc))-5,AY+30,10,10,2,css('--purple'));
    text(g,'query node đã đọc log tới '+Math.round(svc)+' ms',X(Math.max(T0,svc))-8,AY+52,css('--purple'),'left',11.5,true);
    if(svc<T0)text(g,'←',X(T0)+10,AY+35,css('--purple'),'left',12,true);
    // guarantee
    if(isFinite(gt)&&gt>=T0){line(g,[X(gt),AY-30],[X(gt),AY+80],css('--red'),1.4,[4,4]);text(g,'guarantee ts',X(gt),AY+90,css('--red'),'center',11.5,true);}
    else text(g,isFinite(gt)?'guarantee = q − 5 s (ngoài hình, không phải chờ)':'không có guarantee: chạy ngay',40,AY+90,css('--red'),'left',11.5,true);
    if(wait>0){rrect(g,X(q),AY+64,Math.max(3,X(q+wait)-X(q)),10,4,rgba(css('--red'),.5));text(g,'chờ '+Math.round(wait)+' ms',X(q+wait)+6,AY+69,css('--red'),'left',11.5,true);}
    // result
    rrect(g,580,24,166,150,12,seen?TC('#ecf7f1'):TC('#fdeeee'),seen?css('--green'):css('--red'),1.5);
    text(g,lv,663,48,css('--ink'),'center',15,true);
    text(g,seen?'✓ thấy bản ghi':'✗ chưa thấy',663,86,seen?css('--green'):css('--red'),'center',16,true);
    text(g,'của An',663,108,seen?css('--green'):css('--red'),'center',12.5);
    text(g,'chờ thêm: '+Math.round(wait)+' ms',663,144,css('--muted'),'center',12.5,true);
    const W_={Strong:'<b>Strong</b>: guarantee = lúc search. Query node phải đọc log tới thời điểm đó rồi mới chạy → luôn thấy, đổi lại phải <b>chờ</b> đúng bằng độ trễ.',
      Bounded:'<b>Bounded</b> (mặc định): guarantee = lúc search − vài giây (mặc định 5 s). Hầu như không phải chờ; thấy hay không tùy query node đã đọc log tới bản ghi chưa.',
      Session:who==='self'?'<b>Session</b>, An tự search: guarantee = lần ghi gần nhất của An → chờ tới khi đọc kịp bản ghi đó, nên An luôn thấy dữ liệu mình vừa ghi.':'<b>Session</b>, Bình search: Bình chưa ghi gì trong phiên của mình nên không có mốc phải chờ → giống Eventually.',
      Eventually:'<b>Eventually</b>: không chờ gì cả, chạy trên những gì query node đang có. Nhanh nhất, có thể thiếu dữ liệu mới.'};
    cap.innerHTML=W_[lv]+(seen?'':' Kéo "search sau khi insert" lớn hơn độ trễ, hoặc chọn Strong.');};
  draw();RD.push(draw);
})();

/* ==========================================================
   9. Recall vs latency
   ========================================================== */
(()=>{
  const box=$('w_tune'),W=760,H=280,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let kind='HNSW';
  const par=u=>kind==='HNSW'?Math.round(10*2**(u/100*6)):Math.max(1,Math.round(2**(u/100*8)));
  const rec=p=>kind==='HNSW'?Math.min(.999,1-.4*Math.exp(-(p-10)/50)):Math.min(.999,1-.72*Math.exp(-p/12));
  const lat=p=>kind==='HNSW'?.4+p*.012:.3+p*.08;
  seg(ctl,[['HNSW','HNSW'],['IVF','IVF_FLAT (nlist 1024)']],'HNSW',v=>{kind=v;sp.parentNode.firstChild.textContent=v==='HNSW'?'ef':'nprobe';sp.upd();draw();});
  const sp=slider(ctl,'ef',0,100,1,60,u=>par(u));sp.addEventListener('input',()=>draw());
  const X0=60,X1=520,Y0=20,Y1=230,LM=kind=>kind==='HNSW'?10:22,X=(l,m)=>X0+l/m*(X1-X0),Y=r=>Y1-(r-.3)/.7*(Y1-Y0);
  const draw=()=>{g.clear();const m=LM(kind),p=par(+sp.value),r=rec(p),l=lat(p);
    rrect(g,X0,Y0,X1-X0,Y1-Y0,6,TC('#fbfaf7'),css('--faint'));
    [.3,.5,.7,.9,1].forEach(v=>{line(g,[X0,Y(v)],[X1,Y(v)],TC('#f1efea'),1);text(g,(v*100)+'%',X0-6,Y(v),css('--muted'),'right',11);});
    for(let v=0;v<=m;v+=m/5)text(g,v.toFixed(0)+' ms',X(v,m),Y1+14,css('--muted'),'center',11);
    text(g,'recall@10',X0,Y0-8,css('--muted'),'left',11.5,true);text(g,'latency / query →',X1,Y1+30,css('--muted'),'right',11.5,true);
    line(g,[X0,Y(.95)],[X1,Y(.95)],css('--green'),1.3,[6,4]);text(g,'mục tiêu 95%',X1-6,Y(.95)+10,css('--green'),'right',11,true);
    g.strokeStyle=css('--accent');g.lineWidth=2.4;g.beginPath();for(let u=0;u<=100;u++){const pp=par(u),pt=[X(lat(pp),m),Y(rec(pp))];u?g.lineTo(pt[0],pt[1]):g.moveTo(pt[0],pt[1]);}g.stroke();
    circle(g,[X(l,m),Y(r)],8,css('--accent'),TC('#fff'),2.5);
    const XR=548;rrect(g,XR,20,198,210,12,TC('#f8f7f3'),css('--faint'));
    text(g,kind==='HNSW'?'ef = '+p:'nprobe = '+p,XR+14,46,css('--accent'),'left',15,true);
    text(g,'recall@10',XR+14,82,css('--muted'),'left',12);text(g,(r*100).toFixed(1)+'%',XR+14,106,r>=.95?css('--green'):css('--red'),'left',22,true);
    text(g,'latency',XR+14,144,css('--muted'),'left',12);text(g,l.toFixed(1)+' ms',XR+14,168,css('--ink'),'left',22,true);
    text(g,'(minh họa)',XR+14,206,css('--muted'),'left',11.5);
    cap.innerHTML=(r<.95?'Recall chưa đạt mục tiêu: tăng tham số.':l>(kind==='HNSW'?4:8)?'Recall đã rất cao nhưng latency tăng đều: thường không đáng, lùi về nấc nhỏ hơn mà vẫn ≥ 95%.':'✅ Vùng "đầu gối" của đường cong: recall đủ cao, latency còn thấp. Đây thường là điểm nên chọn.')+
      ' Đường cong luôn có dạng này: đầu dốc (tăng chút tham số được nhiều recall), sau đó phẳng (tốn nhiều thời gian để được thêm rất ít).';};
  draw();RD.push(draw);
})();

})();
