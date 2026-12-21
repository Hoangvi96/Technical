/* ==========================================================
   ClickHouse: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { ya: ["var(--c4)", 50, "trong Yandex"], oss: ["var(--c1)", 76, "mã nguồn mở"], co: ["var(--c2)", 102, "công ty, cloud"], ft: ["var(--c5)", 128, "tính năng lớn"] }, [
      ["2008", "ya", "Metrica và báo cáo tính sẵn", "Yandex.Metrica ra mắt. Dữ liệu được tổng hợp trước thành các bảng báo cáo (lúc đầu trên MyISAM, sau đó trên các hệ lưu trữ tự viết). Đọc nhanh, nhưng chỉ trả lời được những báo cáo đã biết trước."],
      ["2009", "ya", "Nguyên mẫu ClickHouse", "Alexey Milovidov bắt đầu viết một DBMS lưu theo cột, với mục tiêu dựng báo cáo trực tiếp từ dữ liệu gốc chưa tổng hợp, ngay lúc người dùng hỏi."],
      ["2012", "ya", "Chạy production cho Metrica", "ClickHouse bắt đầu phục vụ Metrica. Trong vài năm sau, nó thay dần các bảng tính sẵn và được nhiều dịch vụ khác trong Yandex dùng."],
      ["2014", "ya", "Hàng tỷ sự kiện mỗi ngày", "Theo trang lịch sử trong tài liệu ClickHouse, khoảng năm 2014 Metrica theo dõi cỡ 12 tỷ sự kiện mỗi ngày, và báo cáo được dựng từ dữ liệu chưa tổng hợp."],
      ["2016", "oss", "Mở mã nguồn", "Tháng 6/2016, Yandex công bố ClickHouse trên GitHub theo giấy phép Apache 2.0."],
      ["2018", "oss", "Lan ra ngoài Yandex", "Cloudflare viết về việc chuyển hệ thống phân tích HTTP sang ClickHouse. Nhiều công ty khác dùng nó cho log, metric, quảng cáo và phân tích hành vi."],
      ["2021", "ft", "ClickHouse Keeper", "Dịch vụ đồng thuận viết bằng C++ dựa trên Raft, nói giao thức của ZooKeeper, để cụm ClickHouse không còn phải chạy ZooKeeper."],
      ["2021", "co", "ClickHouse, Inc.", "Tháng 9/2021 ClickHouse tách khỏi Yandex thành công ty riêng có trụ sở ở Mỹ. Alexey Milovidov làm CTO."],
      ["2022", "co", "ClickHouse Cloud", "Dịch vụ được quản lý: dữ liệu nằm trên object storage, tính toán tách khỏi lưu trữ với engine SharedMergeTree."],
      ["2023", "ft", "Lightweight DELETE", "DELETE FROM chỉ đánh dấu dòng đã xoá thay vì viết lại cả part, trở thành tính năng chính thức."],
      ["2024", "ft", "Bài báo VLDB, refreshable MV", "Đội ngũ ClickHouse công bố bài báo về kiến trúc tại VLDB 2024. Refreshable materialized view và kiểu JSON mới xuất hiện trong năm."],
      ["2025", "ft", "JSON chính thức, UPDATE nhẹ", "Kiểu JSON mới lên bản chính thức, lightweight UPDATE dựa trên patch part ra mắt. ClickHouse cũng mở rộng sang mảng quan sát hệ thống (log, trace, metric)."],
    ], 4);

/* ==========================================================
   1. Row-store vs Column-store
   ========================================================== */
(()=>{
  const box=$('w_rowcol'),W=900,H=300,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const COLS=['date','user','device','country','revenue','os','browser','url'],NEED=[0,4],R=6;
  let mode='row',t=0;
  seg(ctl,[['row','🧾 Row-store (PostgreSQL)'],['col','📊 Column-store (ClickHouse)']],'row',v=>{mode=v;t=0;up();});
  const nc=slider(ctl,'tổng số cột của bảng',8,200,1,100);
  const up=()=>{const N=+nc.value,pct=mode==='row'?100:100*2/N;
    cap.innerHTML=mode==='row'?`Các cột của một dòng nằm <b>sát nhau</b> trên disk, nên muốn lấy <code>date</code> và <code>revenue</code> vẫn phải đọc <b>cả dòng</b>: đọc <b>100%</b> data của bảng ${N} cột.`:
      `Mỗi cột là <b>một file riêng</b>. Query chỉ mở file <code>date</code> và <code>revenue</code>: đọc <b>${pct.toFixed(pct<10?1:0)}%</b> data (2/${N} cột), nhanh hơn khoảng <b>${Math.round(N/2)} lần</b> về I/O. ${N-2} cột còn lại không bị chạm tới.`;};
  nc.addEventListener('input',up);up();
  const cw=33,ch=30;
  const draw=()=>{g.clear();
    text(g,mode==='row'?'Trên disk: dòng 1 | dòng 2 | dòng 3 ...':'Trên disk: file date | file user | file device ...',20,18,css('--muted'),'left',13,true);
    COLS.forEach((c,j)=>{rrect(g,20+j*104,252,14,14,3,K(j));text(g,c,38+j*104,259,NEED.includes(j)?css('--ink'):css('--muted'),'left',12,NEED.includes(j));});
    let k=0;
    if(mode==='row'){for(let r=0;r<R;r++){const line=Math.floor(r/3),x0=20+(r%3)*292,y=48+line*90;
        text(g,'dòng '+(r+1),x0,y-8,css('--muted'),'left',11);
        COLS.forEach((c,j)=>{const x=x0+j*cw,read=k++<t;rrect(g,x,y,cw-3,ch,5,read?rgba(K(j),.85):rgba(K(j),.18),read?K(j):null,1);});}}
    else{COLS.forEach((c,j)=>{const line=Math.floor(j/4),x0=20+(j%4)*222,y=48+line*90,need=NEED.includes(j);
        text(g,c+'.bin'+(need?'  · READ':'  · SKIP'),x0,y-8,need?css('--ink'):css('--muted'),'left',11,need);
        for(let r=0;r<R;r++){const x=x0+r*cw,read=need&&(k++<t*1);rrect(g,x,y,cw-3,ch,5,read?rgba(K(j),.85):rgba(K(j),.18),read?K(j):null,1);}
        });}
    const total=mode==='row'?R*COLS.length:R*NEED.length;
    text(g,'Ô đã đọc: '+Math.min(Math.floor(t),total)+' / '+R*COLS.length,880,18,css('--accent'),'right',13,true);};
  animLoop(box,dt=>{t=Math.min(t+dt*14,60);draw();});draw();
})();

/* ==========================================================
   2. Cluster: local vs distributed, shard & replica
   ========================================================== */
(()=>{
  const box=$('w_cluster'),W=900,H=380,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const ROWS=[500,600,400],dead=Array(6).fill(false);let q='all',ph=-1,res=null;
  const N=[];for(let s=0;s<3;s++)for(let r=0;r<2;r++)N.push({s,r,id:s*2+r,x:40+s*290+r*125,y:250,w:115,h:82});
  seg(ctl,[['local','events_local @ Node 1'],['all','events_all (Distributed)']],'all',v=>{q=v;ph=-1;res=null;cap.innerHTML=hint();});
  const run=el('button',{className:'btn primary',textContent:'▶ count(*)'},ctl);run.onclick=()=>{ph=0;res=null;};
  const hint=()=>q==='local'?'Query <code>SELECT count(*) FROM events_local</code> gửi thẳng vào <b>Node 1</b>. Bấm ▶.':'Query <code>SELECT count(*) FROM events_all</code>. Distributed table sẽ fan-out tới <b>một replica còn sống</b> của mỗi shard. Bấm ▶.';
  cap.innerHTML=hint();
  cv.addEventListener('click',e=>{const [x,y]=cv.pos(e);N.forEach(n=>{if(x>n.x&&x<n.x+n.w&&y>n.y&&y<n.y+n.h){dead[n.id]=!dead[n.id];ph=-1;res=null;cap.innerHTML=hint();}});});
  cv.style.cursor='pointer';
  const targets=()=>{if(q==='local')return [dead[0]?null:N[0]];return [0,1,2].map(s=>N.find(n=>n.s===s&&!dead[n.id])||null);};
  const finish=()=>{const T=targets();
    if(q==='local'){res=T[0]?`Kết quả: <b>500M</b>. Đây chỉ là data của <b>Node 1</b> (shard 1); data của shard 2 và 3 không được đọc. Node 2 là replica nên cũng có đúng 500M đó.`:'❌ Node 1 đã tắt: không kết nối được. Local table không tự chuyển sang node khác.';}
    else{const miss=T.map((n,s)=>n?null:s+1).filter(Boolean);const sum=T.reduce((a,n,s)=>a+(n?ROWS[s]:0),0);
      res=miss.length?`❌ Shard ${miss.join(', ')} không còn replica nào sống → query <b>lỗi</b>. (Có thể đặt <code>skip_unavailable_shards = 1</code> để nhận kết quả thiếu: ${sum}M, nhưng con số đó sai.)`:
        `Kết quả: <b>${(sum/1000).toFixed(1)}B</b> = 500M + 600M + 400M. Mỗi shard tự đếm phần của mình, node nhận query chỉ cộng 3 con số lại.`+(T.some(n=>n.r===1)?' Shard có replica 1 chết vẫn trả lời được nhờ <b>replica 2</b>: đó là lý do có replica.':'')}
    cap.innerHTML=res;};
  const draw=()=>{g.clear();const T=ph>=0?targets():[];
    rrect(g,390,10,120,36,10,TC('#fff'),css('--line'),1.3);text(g,'💻 Client',450,28,css('--ink'),'center',13.5,true);
    if(q==='all'){rrect(g,340,78,220,48,12,TC('#fff7ef'),css('--orange'),1.6);text(g,'🛎️ events_all',450,95,css('--ink'),'center',14,true);text(g,'Distributed · không chứa data',450,113,css('--muted'),'center',11);
      line(g,[450,46],[450,78],css('--line'),1.4);}
    for(let s=0;s<3;s++){rrect(g,28+s*290,190,264,160,14,TC('#fbfaf7'),css('--line'),1.2,[5,4]);text(g,'SHARD '+(s+1)+' · '+ROWS[s]+'M dòng',160+s*290,208,css('--ink'),'center',13,true);
      text(g,'2 replica, data giống nhau',160+s*290,226,css('--muted'),'center',11);}
    N.forEach(n=>{const on=T.includes(n),d=dead[n.id];
      rrect(g,n.x,n.y,n.w,n.h,10,d?TC('#f1efe9'):on?TC('#eef4fc'):TC('#fff'),d?css('--line'):on?css('--accent'):css('--line'),on?2.2:1.2,d?[4,4]:null);
      text(g,(d?'💀 ':'🖥️ ')+'Node '+(n.id+1),n.x+n.w/2,n.y+18,d?css('--muted'):css('--ink'),'center',13,true);
      text(g,'Replica '+(n.r+1),n.x+n.w/2,n.y+38,css('--muted'),'center',11);
      rrect(g,n.x+12,n.y+52,n.w-24,20,6,d?TC('#e8e5de'):rgba(K(n.s),.18),d?null:K(n.s));text(g,'events_local',n.x+n.w/2,n.y+62,d?css('--muted'):css('--ink'),'center',11,true);});
    if(ph>=0){const out=Math.min(1,ph),back=Math.max(0,Math.min(1,ph-1.15));
      if(q==='local'){const a=[450,46],b=[N[0].x+N[0].w/2,N[0].y];line(g,a,b,css('--accent'),1.6,[5,4]);
        if(T[0]){if(ph<1)circle(g,lerpP(a,b,ease(out)),5,null,css('--accent'));else{const p=lerpP(b,a,ease(back));circle(g,p,5,null,css('--green'));text(g,'500M',p[0]+10,p[1],css('--green'),'left',12,true);}}}
      else T.forEach((n,s)=>{if(!n){text(g,'✗ không có replica',160+s*290,172,css('--red'),'center',12,true);return;}
        const a=[450,126],b=[n.x+n.w/2,n.y];line(g,a,b,css('--accent'),1.5,[5,4]);
        if(ph<1)circle(g,lerpP(a,b,ease(out)),5,null,css('--accent'));else{const p=lerpP(b,a,ease(back));circle(g,p,5,null,css('--green'));if(back<1)text(g,ROWS[s]+'M',p[0]+10,p[1],css('--green'),'left',12,true);}});
      if(ph>2.2&&!res)finish();}
    text(g,'bấm node để tắt/bật',880,370,css('--muted'),'right',11);};
  animLoop(box,dt=>{if(ph>=0&&ph<2.3)ph+=dt*.9;draw();});draw();
})();

/* ==========================================================
   3. Data parts & merge
   ========================================================== */
(()=>{
  const box=$('w_parts'),W=900,H=250,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let parts=[],blk=0,auto=true,mt=0,flash=null,single=0,st=0,rejected=0;
  const P='202609';
  const ins=rows=>{if(parts.length>=40){rejected++;return;}blk++;parts.push({min:blk,max:blk,lvl:0,rows,born:performance.now()});};
  const b1=el('button',{className:'btn primary',textContent:'+ INSERT 1 lô (10 000 dòng)'},ctl);b1.onclick=()=>ins(8000+Math.round(Math.random()*4000));
  const b2=el('button',{className:'btn danger',textContent:'+ INSERT từng dòng ×30'},ctl);b2.onclick=()=>{single+=30;};
  const cb=check(ctl,'merge nền',v=>{auto=v;});cb.checked=true;
  const rs=el('button',{className:'btn',textContent:'↺ Làm lại'},ctl);rs.onclick=()=>{parts=[];blk=0;single=0;rejected=0;flash=null;};
  const merge=()=>{if(parts.length<2)return;let best=-1,bs=1e18,len=Math.min(3,parts.length);
    for(let i=0;i+len<=parts.length;i++){const s=parts.slice(i,i+len).reduce((a,p)=>a+p.rows,0);if(s<bs){bs=s;best=i;}}
    const grp=parts.slice(best,best+len),np={min:grp[0].min,max:grp[len-1].max,lvl:Math.max(...grp.map(p=>p.lvl))+1,rows:bs,born:performance.now()};
    parts.splice(best,len,np);flash={p:np,t:0,from:grp.map(p=>P+'_'+p.min+'_'+p.max+'_'+p.lvl)};};
  const name=p=>P+'_'+p.min+'_'+p.max+'_'+p.lvl;
  const fmt=n=>n>=1000?(n/1000).toFixed(n>=10000?0:1)+'k':String(n);
  const draw=()=>{g.clear();const n=parts.length;
    text(g,'Partition '+P+' · '+n+' part đang active',20,18,css('--ink'),'left',14,true);
    const tot=parts.reduce((a,p)=>a+p.rows,0);text(g,'tổng '+tot.toLocaleString('vi-VN')+' dòng',880,18,css('--muted'),'right',12);
    let x=20,y=40;parts.forEach(p=>{const w=Math.max(18,Math.min(260,26+Math.log10(p.rows+1)*(p.lvl+1)*16)),hh=p.rows<10?26:48;
      if(x+w>880){x=20;y+=60;}const fl=flash&&flash.p===p,age=(performance.now()-p.born)/400;
      rrect(g,x,y,w,hh,7,fl?TC('#ecf7f1'):p.rows<10?TC('#fdeeee'):rgba(K(p.lvl),.16),fl?css('--green'):p.rows<10?css('--red'):K(p.lvl),fl?2.4:1.2);
      if(w>70){text(g,name(p),x+6,y+14,css('--ink'),'left',11,true);text(g,fmt(p.rows)+' dòng',x+6,y+33,css('--muted'),'left',11);}
      else if(w>30)text(g,fmt(p.rows),x+w/2,y+hh/2,css('--ink'),'center',10.5);
      if(age<1){g.globalAlpha=1-age;rrect(g,x-3,y-3,w+6,hh+6,9,null,css('--accent'),2);g.globalAlpha=1;}
      x+=w+8;});
    if(!n)text(g,'(trống) — bấm INSERT',20,60,css('--muted'),'left',13);
    const warn=n>=40?'❌ TOO_MANY_PARTS: INSERT bị từ chối':n>=20?'⚠️ Quá nhiều part: query & merge chậm dần':'';
    if(warn){rrect(g,560,214,320,28,8,n>=40?TC('#fdeeee'):TC('#fff3ea'),n>=40?css('--red'):css('--orange'));text(g,warn,720,228,n>=40?css('--red'):css('--orange'),'center',12.5,true);}
    text(g,'(ngưỡng 20 / 40 part chỉ để minh họa)',20,232,css('--muted'),'left',11);};
  const info=()=>{const n=parts.length;let s;
    if(flash&&flash.t<1.6)s=`🔁 Merge nền: <code>${flash.from.join('</code> + <code>')}</code> → <code>${name(flash.p)}</code>. Level tăng lên ${flash.p.lvl}: part này đã qua ${flash.p.lvl} vòng merge. Part cũ bị đánh dấu inactive rồi xóa sau.`;
    else if(n>=40)s=`❌ Số part vượt ngưỡng, ClickHouse <b>từ chối INSERT</b> để merge kịp đuổi theo${rejected?` (${rejected} lần INSERT bị từ chối)`:''}. Đây là hậu quả của việc INSERT từng dòng. Bật merge nền và chờ, hoặc làm lại.`;
    else if(single>0||parts.some(p=>p.rows<10))s='Mỗi INSERT 1 dòng cũng tạo <b>một part riêng</b> (ô đỏ nhỏ). Merge nền chỉ gom được vài part mỗi lần nên bị bỏ xa → số part tăng vọt.';
    else if(!n)s='Mỗi INSERT tạo một part bất biến, đã sắp theo ORDER BY. Bấm INSERT vài lần.';
    else s=`${n} part. ${auto?'Merge nền đang chạy: cứ có vài part nhỏ là gom lại thành part lớn hơn.':'Merge nền đang tắt: part chỉ tăng, không giảm.'}`;
    setHTML(cap,s);};
  [9800,11200,10400].forEach(r=>ins(r));
  animLoop(box,dt=>{mt+=dt;st+=dt;if(flash)flash.t+=dt;
    if(single>0&&st>.06){st=0;single--;ins(1);}
    if(auto&&mt>(single>0?.9:1.1)&&parts.length>=3){mt=0;merge();}
    else if(auto&&mt>2.5&&parts.length===2){mt=0;merge();}
    draw();info();});draw();info();
})();

/* ==========================================================
   4. Partition pruning
   ========================================================== */
(()=>{
  const box=$('w_partition'),W=900,H=170,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const ROWS=[82,79,88,90,95,93,101,104,98,107,112,120];let noDate=false;
  const a=slider(ctl,'từ tháng',1,12,1,9,v=>'2026-'+String(v).padStart(2,'0')),b=slider(ctl,'tới tháng',1,12,1,9,v=>'2026-'+String(v).padStart(2,'0'));
  check(ctl,'WHERE user_id = 42 (không dùng event_date)',v=>{noDate=v;draw();});
  const draw=()=>{g.clear();let lo=Math.min(+a.value,+b.value),hi=Math.max(+a.value,+b.value),rd=0,rr=0;
    text(g,noDate?'WHERE user_id = 42':`WHERE event_date >= '2026-${String(lo).padStart(2,'0')}-01' AND event_date < '${hi===12?'2027-01':'2026-'+String(hi+1).padStart(2,'0')}-01'`,20,18,css('--ink'),'left',13.5,true);
    for(let m=1;m<=12;m++){const x=20+(m-1)*72,read=noDate||(m>=lo&&m<=hi);if(read){rd++;rr+=ROWS[m-1];}
      rrect(g,x,40,64,80,10,read?TC('#eef4fc'):TC('#f1efe9'),read?css('--accent'):css('--line'),read?2:1);
      text(g,'2026'+String(m).padStart(2,'0'),x+32,60,read?css('--ink'):css('--muted'),'center',12.5,true);
      text(g,ROWS[m-1]+'M',x+32,82,css('--muted'),'center',11.5);text(g,read?'READ':'SKIP',x+32,104,read?css('--accent'):css('--muted'),'center',11.5,true);}
    const tot=ROWS.reduce((s,v)=>s+v,0);text(g,`Đọc ${rd}/12 partition · ${rr}M / ${tot}M dòng (${Math.round(100*rr/tot)}%)`,20,148,rd<12?css('--green'):css('--red'),'left',13.5,true);
    cap.innerHTML=noDate?'Điều kiện không dính tới <code>event_date</code> nên ClickHouse <b>không loại được partition nào</b>: phải xem cả 12. (Bên trong mỗi partition, sparse index của ORDER BY có giúp được hay không lại là chuyện khác, xem mục 5.)':
      `ClickHouse biết mỗi partition chứa tháng nào (min/max của <code>event_date</code>), nên ${12-rd} partition bị loại <b>trước khi mở bất kỳ file nào</b>.`;};
  [a,b].forEach(r=>r.addEventListener('input',draw));draw();RD.push(draw);
})();

/* ==========================================================
   5. Sparse primary index
   ========================================================== */
(()=>{
  const box=$('w_index'),W=900,H=300,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const NG=14,M=[];for(let i=0;i<NG;i++)M.push([20+Math.floor(i/2),i%2?470+(i*17)%30:100+(i*13)%30]);
  const END=[26,999],mk=i=>i<NG?M[i]:END,cmp=(x,y)=>x[0]-y[0]||x[1]-y[1];
  const Q={d:['WHERE event_date = \'09-24\'',i=>mk(i)[0]<=24&&24<=mk(i+1)[0]],
    du:['WHERE event_date = \'09-24\' AND user_id = 480',i=>cmp(mk(i),[24,480])<=0&&cmp([24,480],mk(i+1))<=0],
    u:['WHERE user_id = 480',i=>mk(i)[0]===mk(i+1)[0]?(mk(i)[1]<=480&&480<=mk(i+1)[1]):true]};
  let q='d';
  seg(ctl,[['d','event_date = 24/09'],['du','date + user_id'],['u','chỉ user_id']],'d',v=>{q=v;draw();});
  const draw=()=>{g.clear();const f=Q[q][1];let rd=0;
    text(g,'SELECT … FROM events '+Q[q][0],20,18,css('--ink'),'left',13.5,true);
    text(g,'mark',20,62,css('--muted'),'left',11.5,true);text(g,'(date, user)',20,76,css('--muted'),'left',10.5);
    for(let i=0;i<NG;i++){const x=95+i*57,read=f(i);if(read)rd++;const [d,u]=M[i];
      text(g,'#'+i,x+26,44,css('--muted'),'center',10.5);
      rrect(g,x,54,52,30,6,TC('#fff'),css('--line'));text(g,'09-'+d,x+26,63,css('--ink'),'center',10.5,true);text(g,String(u),x+26,76,css('--muted'),'center',10.5);
      rrect(g,x,94,52,120,8,read?rgba(css('--accent'),.75):TC('#f1efe9'),read?css('--accent'):css('--line'),read?1.6:1);
      for(let r=0;r<5;r++)rrect(g,x+8,104+r*21,36,13,3,read?'rgba(255,255,255,.55)':TC('#e8e5de'));
      text(g,read?'READ':'SKIP',x+26,230,read?css('--accent'):css('--muted'),'center',11.5,true);}
    text(g,'mỗi cột = 1 granule = 8 192 dòng, data sắp theo (event_date, user_id)',95,252,css('--muted'),'left',11.5);
    text(g,`Đọc ${rd}/${NG} granule ≈ ${(rd*8192).toLocaleString('vi-VN')} dòng`,95,280,rd<NG/2?css('--green'):css('--red'),'left',14,true);
    const T={d:`Tìm trên các mark: granule #7 bắt đầu bằng ngày 23 nhưng kết thúc ở mark #8 (ngày 24) nên <b>có thể</b> chứa vài dòng ngày 24 → phải đọc. Còn lại chỉ #8, #9. ${rd} granule thay vì ${NG}.`,
      du:'Có cả cột thứ hai của khóa → khoanh vùng hẹp hơn nữa: chỉ những granule mà khoảng (mark đầu, mark sau) bao được (24, 480).',
      u:'<code>user_id</code> chỉ có thứ tự <b>bên trong từng ngày</b>. Granule nào trải qua ranh giới hai ngày thì user_id có thể là bất kỳ → không loại được. Chỉ granule nằm gọn trong một ngày mới loại được nếu 480 nằm ngoài khoảng. Kết quả: đọc gần hết. Đây là lý do <b>cột hay lọc nên đứng đầu ORDER BY</b>.'};
    cap.innerHTML=T[q];};
  draw();RD.push(draw);
})();

/* ==========================================================
   6. Compression & LowCardinality
   ========================================================== */
(()=>{
  const box=$('w_compress'),W=900,H=200,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const NAMES=['Vietnam','Thailand','Singapore','Indonesia'],CNT=[14,8,6,4];
  const base=[];CNT.forEach((c,i)=>{for(let k=0;k<c;k++)base.push(i);});
  const shuf=base.map((v,i)=>[v,(i*37+11)%32]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
  let sorted=false,lc=false;
  seg(ctl,[[false,'Thứ tự lộn xộn'],[true,'Sắp theo ORDER BY']],false,v=>{sorted=v;draw();});check(ctl,'LowCardinality(String)',v=>{lc=v;draw();});
  const draw=()=>{g.clear();const arr=sorted?base:shuf;let runs=1;for(let i=1;i<arr.length;i++)if(arr[i]!==arr[i-1])runs++;
    arr.forEach((v,i)=>{const x=20+i*27;rrect(g,x,30,24,58,5,rgba(K(v),.8),K(v));
      g.save();g.translate(x+12,59);g.rotate(-Math.PI/2);text(g,lc?String(v):NAMES[v].slice(0,4),0,0,TC('#fff'),'center',lc?13:10.5,true);g.restore();
      if(i>0&&arr[i]!==arr[i-1])line(g,[x-2,24],[x-2,94],css('--ink'),1.2);});
    text(g,'country (32 dòng)'+(lc?' · mỗi dòng chỉ lưu mã 0–3':''),20,16,css('--muted'),'left',12,true);
    text(g,'số "khúc" giá trị liên tiếp giống nhau: '+runs,20,110,css('--ink'),'left',13,true);
    if(lc){NAMES.forEach((n,i)=>{rrect(g,500+i*96,100,90,22,6,rgba(K(i),.15),K(i));text(g,i+' → '+n,545+i*96,111,css('--ink'),'center',11.5,true);});text(g,'từ điển:',490,111,css('--muted'),'right',12,true);}
    const raw=arr.reduce((s,v)=>s+NAMES[v].length+1,0),dict=NAMES.reduce((s,n)=>s+n.length+1,0);
    const plain=lc?dict+arr.length:raw,comp=lc?dict+(sorted?runs*2:Math.ceil(arr.length*2/8)+4):(sorted?runs*12:Math.round(raw*.55));
    const bars=[['Thô (String)',raw,css('--noise')],['Đang lưu',plain,css('--accent')],['Sau nén (ước lượng)',comp,css('--green')]];
    bars.forEach(([n,v,c],k)=>{const y=140+k*19;text(g,n,20,y+7,css('--muted'),'left',11.5);rrect(g,170,y,Math.max(4,v*1.6),14,4,c);text(g,v+' byte',176+v*1.6,y+7,css('--ink'),'left',11.5,true);});
    cap.innerHTML=(sorted?`Sắp theo ORDER BY: các giá trị giống nhau dồn thành <b>${runs} khúc dài</b>, nén chỉ cần ghi "Vietnam ×14, Thailand ×8…".`:`Thứ tự lộn xộn: ${runs} khúc ngắn, nén kém hơn nhiều.`)+
      (lc?(sorted?'':' Dù lộn xộn, mỗi mã chỉ cần 2 bit nên vẫn nhỏ.')+' <b>LowCardinality</b>: chuỗi chỉ lưu một lần trong từ điển, mỗi dòng còn 1 byte mã số → nhỏ hơn và so sánh/GROUP BY nhanh hơn (so số thay vì so chuỗi).':' Bật LowCardinality để thay chuỗi bằng mã số.');};
  draw();RD.push(draw);
})();

/* ==========================================================
   7. Vectorized + parallel
   ========================================================== */
(()=>{
  const box=$('w_vector'),W=900,H=210,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const go=el('button',{className:'btn primary',textContent:'▶ Đua'},ctl);
  const co=slider(ctl,'core / server',1,16,1,8),sh=slider(ctl,'shard',1,4,1,2);
  let t=-1;const BASE=1/8;
  const lanes=()=>[['🐢 Từng dòng (row-at-a-time)',1,css('--red')],['🧱 Theo block (vectorized + SIMD)',6,css('--orange')],[`⚡ Block × ${co.value} core × ${sh.value} shard`,6*co.value*sh.value,css('--green')]];
  go.onclick=()=>{t=0;};
  const draw=()=>{g.clear();const L=lanes();
    L.forEach(([n,sp,c],k)=>{const y=14+k*64,p=t<0?0:Math.min(1,t*BASE*sp),done=p>=1;
      text(g,n,20,y+8,css('--ink'),'left',13,true);
      rrect(g,20,y+20,760,26,7,TC('#f1efe9'));
      if(k===0){rrect(g,20,y+20,760*p,26,7,rgba(c,.75));}
      else{const blocks=k===1?40:Math.min(160,40*co.value);const bw=760/blocks;const nb=Math.floor(p*blocks);
        for(let b=0;b<nb;b++)rrect(g,20+b*bw+1,y+21,Math.max(1,bw-2),24,3,rgba(c,.8));}
      const tt=t<0?'—':done?(1/(BASE*sp)).toFixed(sp>40?3:2)+' s':(Math.min(t,1/(BASE*sp))).toFixed(2)+' s';
      text(g,tt,800,y+33,done?c:css('--muted'),'left',13,true);
      text(g,'×'+sp,880,y+8,c,'right',12,true);});};
  const info=()=>{const s=6*co.value*sh.value;cap.innerHTML=`Cùng cộng 1 triệu giá trị <code>revenue</code>. Xử lý theo block nhanh hơn từng dòng vì bỏ được chi phí "gọi hàm cho mỗi dòng", dữ liệu nằm liền nhau trong cache và CPU cộng nhiều số bằng một lệnh SIMD. Rồi nhân với <b>${co.value} core</b> và <b>${sh.value} shard</b> → nhanh hơn khoảng <b>${s} lần</b> so với cách ngây thơ (tỷ lệ minh họa).`;};
  [co,sh].forEach(r=>r.addEventListener('input',()=>{info();}));info();
  animLoop(box,dt=>{if(t>=0&&t<9)t+=dt;draw();});draw();
})();

/* ==========================================================
   8. Vì sao nhanh: cộng dồn kỹ thuật
   ========================================================== */
(()=>{
  const box=$('w_why'),ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';
  const T=[['col','📊 Columnar: chỉ đọc 2/100 cột',true],['cmp','🗜️ Nén (~8×)',true],['part','🗂️ PARTITION BY tháng',true],['ord','🎯 ORDER BY event_date (skip granule)',true],['vec','🧱 Vectorized (~5×)',true],['core','🧠 16 core',true],['shard','🍰 4 shard',true]];
  const on={};T.forEach(([k,l,v])=>{on[k]=false;check(ctl,l,x=>{on[k]=x;up();});});
  const all=el('button',{className:'btn',textContent:'Bật tất cả'},ctl),none=el('button',{className:'btn',textContent:'Tắt tất cả'},ctl);
  const bars=el('div',{className:'bars'},box),cap=el('div',{className:'readout'},box);
  const mk=(name,color)=>{const r=el('div',{className:'bar-row'},bars);el('div',{innerHTML:name},r);const tr=el('div',{className:'bar-track'},r),f=el('div',{className:'bar-fill'},tr);f.style.background=color;const v=el('div',{className:'v'},r);return [f,v];};
  const [f1,v1]=mk('<b>Byte đọc</b>',css('--accent')),[f2,v2]=mk('<b>Thời gian</b>',css('--green'));
  const sz=b=>b>=1e12?(b/1e12).toFixed(1)+' TB':b>=1e9?(b/1e9).toFixed(1)+' GB':b>=1e6?(b/1e6).toFixed(1)+' MB':(b/1e3).toFixed(0)+' KB';
  const tm=s=>s>=3600?(s/3600).toFixed(1)+' giờ':s>=60?(s/60).toFixed(1)+' phút':s>=1?s.toFixed(1)+' giây':(s*1000).toFixed(0)+' ms';
  const up=()=>{let b=1e12;if(on.col)b*=.02;if(on.cmp)b/=8;if(on.part)b/=12;if(on.ord)b/=30;
    let speed=200e6;if(on.vec)speed*=5;if(on.core)speed*=16;if(on.shard)speed*=4;const s=b/speed+.005;
    f1.style.width=Math.max(1,100*(Math.log10(b)-5)/7)+'%';f2.style.width=Math.max(1,100*(Math.log10(s)+3)/7)+'%';v1.textContent=sz(b);v2.textContent=tm(s);
    const n=Object.values(on).filter(Boolean).length;
    cap.innerHTML=n===0?'Không có kỹ thuật nào: đọc nguyên 1 TB bằng một luồng xử lý từng dòng → hơn một tiếng. Bật từng công tắc.':
      n===7?'Tất cả cùng lúc: từ <b>1 TB</b> xuống còn vài MB phải đọc, chia cho 64 core xử lý theo block → <b>vài ms</b>. Không có phép màu nào riêng lẻ; mỗi kỹ thuật chỉ chia nhỏ thêm một lần, nhưng nhân lại thì khổng lồ.':
      `Đã bật ${n}/7. Để ý: 4 công tắc đầu giảm <b>lượng data phải đọc</b>, 3 công tắc sau tăng <b>tốc độ xử lý</b> phần còn lại.`;};
  all.onclick=()=>{ctl.querySelectorAll('input[type=checkbox]').forEach(c=>c.checked=true);Object.keys(on).forEach(k=>on[k]=true);up();};
  none.onclick=()=>{ctl.querySelectorAll('input[type=checkbox]').forEach(c=>c.checked=false);Object.keys(on).forEach(k=>on[k]=false);up();};
  up();
})();

/* ==========================================================
   9. Replacing & Summing: dòng trùng biến mất lúc nào
   ========================================================== */
(()=>{
  const box=$('w_engines'),top=el('div',{className:'controls'},box);top.style.marginTop='0';top.style.marginBottom='10px';
  const view=el('div',{},box);
  const S={
    rep:{cols:['user_id','name','version'],
      parts:[[[1,'Vi',1]],[[1,'Vi Hoang',2]],[[1,'Hoang Vi',3],[2,'An',1]]],merged:[[1,'Hoang Vi',3],[2,'An',1]],
      steps:[['ins',1,null,'<b>INSERT</b> (1, "Vi", v1) → part A.'],
        ['ins',2,null,'<b>INSERT</b> (1, "Vi Hoang", v2) → part B. Part A không bị sửa: part là bất biến.'],
        ['ins',3,null,'<b>INSERT</b> (1, "Hoang Vi", v3) và (2, "An", v1) → part C.'],
        ['q',3,['SELECT * FROM users','all'],'⚠️ Chưa merge → vẫn thấy <b>3 phiên bản</b> của user 1. ReplacingMergeTree <b>không</b> dedup lúc INSERT.'],
        ['q',3,['SELECT * FROM users FINAL','final'],'<code>FINAL</code>: ClickHouse merge "tạm" ngay lúc đọc, giữ version lớn nhất cho mỗi <code>user_id</code> → đúng, nhưng tốn thêm CPU/thời gian.'],
        ['m',3,null,'🔁 <b>Merge nền</b> gom A + B + C: các dòng cùng <code>ORDER BY</code> key (<code>user_id</code>) chỉ giữ dòng có <code>version</code> lớn nhất.'],
        ['qm',3,['SELECT * FROM users','merged'],'Sau merge, không cần FINAL vẫn ra 1 dòng/user. Nhưng bạn <b>không biết trước</b> merge chạy lúc nào, nên query cần chính xác vẫn nên dùng FINAL hoặc <code>argMax</code>.']]},
    sum:{cols:['date','product','revenue'],
      parts:[[['09-24','coca',10],['09-24','pepsi',5]],[['09-24','coca',20]],[['09-24','coca',15]]],merged:[['09-24','coca',45],['09-24','pepsi',5]],
      steps:[['ins',1,null,'Buổi sáng căng tin ghi: coca 10, pepsi 5 → part A.'],
        ['ins',2,null,'Buổi trưa: coca 20 → part B.'],
        ['ins',3,null,'Buổi chiều: coca 15 → part C.'],
        ['q',3,['SELECT * FROM revenue_daily','all'],'⚠️ Chưa merge → coca vẫn là <b>3 dòng</b>. Nếu code đọc dòng đầu tiên và coi đó là tổng thì sai (10 thay vì 45).'],
        ['q',3,['SELECT date, product, sum(revenue) … GROUP BY date, product','sum'],'✅ Cách query đúng: luôn <code>sum() … GROUP BY</code>. Đúng dù đã merge hay chưa.'],
        ['m',3,null,'🔁 <b>Merge nền</b>: các dòng cùng <code>(date, product)</code> được <b>cộng</b> cột số lại thành 1 dòng. Bảng nhỏ đi, query nhanh hơn.'],
        ['qm',3,['SELECT * FROM revenue_daily','merged'],'Giờ mỗi khóa chỉ còn 1 dòng. Nhưng vẫn giữ thói quen <code>sum() GROUP BY</code> vì lô INSERT tiếp theo lại tạo dòng mới.']]}};
  let sc='rep';
  const tbl=(cols,rows,cls)=>`<table class="mini"><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr>${rows.map((r,i)=>`<tr class="${cls&&cls(r,i)?'on':''}">${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</table>`;
  const draw=i=>{const s=S[sc],[kind,np,q,tip]=s.steps[i];const merged=kind==='m'||kind==='qm';
    let h='<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;min-height:150px">';
    if(merged)h+=`<div style="grid-column:1/-1"><p class="lbl">part all_1_3_1 (sau merge)</p>${tbl(s.cols,s.merged,()=>true)}</div>`;
    else s.parts.slice(0,np).forEach((p,k)=>{h+=`<div><p class="lbl">part ${'ABC'[k]} · all_${k+1}_${k+1}_0</p>${tbl(s.cols,p,()=>kind==='ins'&&k===np-1)}</div>`;});
    h+='</div>';
    if(q){const all=s.parts.flat();let rows=q[1]==='all'?all:q[1]==='merged'?s.merged:q[1]==='final'?s.merged:s.merged;
      h+=`<p class="lbl" style="margin-top:14px">${q[0]}</p>`+tbl(q[1]==='sum'?['date','product','sum(revenue)']:s.cols,rows,(r)=>q[1]==='all'&&all.filter(x=>x[sc==='rep'?0:1]===r[sc==='rep'?0:1]).length>1);}
    view.innerHTML=h;return tip;};
  const pl=player(box,S.rep.steps.length,draw,2200);
  seg(top,[['rep','ReplacingMergeTree (users)'],['sum','SummingMergeTree (căng tin)']],'rep',v=>{sc=v;pl.setCount(S[v].steps.length);});
})();

/* ==========================================================
   10. Aggregate state: avg
   ========================================================== */
(()=>{
  const box=$('w_avg'),ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';
  const n=slider(ctl,'số học sinh lớp 7B',1,12,1,1);
  const wrap=el('div',{className:'two'},box);wrap.style.marginTop='12px';const A=el('div',{className:'pc con'},wrap),B=el('div',{className:'pc pro'},wrap),cap=el('div',{className:'readout'},box);
  const up=()=>{const k=+n.value,s7a=27,c7a=3,s7b=5*k,c7b=k,avgA=9,avgB=5,wrong=(avgA+avgB)/2,right=(s7a+s7b)/(c7a+c7b);
    A.innerHTML=`<b>❌ Lưu sẵn kết quả avg</b><ul><li>7A: avg = <b>9</b></li><li>7B: avg = <b>5</b></li><li>Toàn khối: (9 + 5) / 2 = <b>${wrong.toFixed(2)}</b></li></ul>`;
    B.innerHTML=`<b>✅ Lưu state (tổng, số lượng)</b><ul><li>7A: avgState = (27, 3)</li><li>7B: avgState = (${s7b}, ${c7b})</li><li>avgMerge = (${s7a+s7b}, ${c7a+c7b}) → ${s7a+s7b} / ${c7a+c7b} = <b>${right.toFixed(2)}</b></li></ul>`;
    cap.innerHTML=Math.abs(wrong-right)<1e-9?'Hai lớp cùng sĩ số nên tình cờ ra giống nhau. Kéo thanh trượt để làm lệch sĩ số.':
      `Đáp án thật là <b>${right.toFixed(2)}</b>. Trung bình của các trung bình lệch <b>${Math.abs(wrong-right).toFixed(2)}</b> điểm vì lớp ${k>3?'7B':'7A'} đông hơn nhưng chỉ được tính "một phiếu". State giữ đủ thông tin để gộp đúng. Với <code>uniq</code> (đếm user khác nhau) còn rõ hơn: không thể cộng số user của hai ngày vì một người có thể xuất hiện cả hai ngày.`;};
  n.addEventListener('input',up);up();
})();

})();
