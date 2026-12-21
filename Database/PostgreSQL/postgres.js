/* ==========================================================
   PostgreSQL: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { pre: ["var(--c1)", 50, "Berkeley"], core: ["var(--c4)", 76, "lõi, phiên bản"], rep: ["var(--c5)", 102, "replication"], feat: ["var(--c2)", 128, "kiểu dữ liệu, extension"] }, [
      ["1974", "pre", "Ingres ở Berkeley", "Michael Stonebraker và Eugene Wong ở Đại học California, Berkeley xây Ingres, một trong những database quan hệ đầu tiên. Nhiều người từ Ingres về sau lập ra Sybase, tổ tiên của SQL Server."],
      ["1986", "pre", "Dự án POSTGRES", "Stonebraker bắt đầu POSTGRES (post-Ingres): kiểu dữ liệu do người dùng định nghĩa, quy tắc, lưu trữ không ghi đè. Ngôn ngữ truy vấn lúc đầu là POSTQUEL, chưa phải SQL."],
      ["1994", "core", "Postgres95: thêm SQL", "Hai sinh viên Andrew Yu và Jolly Chen thay POSTQUEL bằng SQL và phát hành Postgres95 theo giấy phép mã nguồn mở."],
      ["1996", "core", "Đổi tên PostgreSQL", "Dự án đổi tên thành PostgreSQL, ra bản 6.0. Một nhóm phát triển toàn cầu tình nguyện tiếp quản, không công ty nào sở hữu."],
      ["2005", "core", "8.0 chạy trên Windows", "Bản 8.0 chạy trên Windows, có point-in-time recovery và savepoint."],
      ["2010", "rep", "Streaming replication", "Bản 9.0 có streaming replication và hot standby sẵn trong lõi: replica đọc được trong lúc nhận WAL."],
      ["2014", "feat", "JSONB", "Bản 9.4 thêm kiểu jsonb lưu JSON dạng nhị phân, đánh index bằng GIN. PostgreSQL thành lựa chọn cho cả dữ liệu dạng document."],
      ["2017", "rep", "Logical replication, partitioning", "Bản 10 có logical replication và partitioning khai báo (PARTITION BY)."],
      ["2023", "feat", "pgvector và làn sóng AI", "Extension pgvector đưa tìm kiếm vector vào PostgreSQL. Bản 16, 17 tiếp tục cải tiến song song hóa, logical replication và VACUUM."],
    ], 3);

/* ==========================================================
   1. Kết nối → backend process, PgBouncer
   ========================================================== */
(()=>{
  const box=$('w_proc'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const nc=slider(ctl,'Kết nối từ app',20,600,10,80);
  let pgb=false;check(ctl,'Đi qua PgBouncer (pool 30)',v=>{pgb=v;acc=1;});
  const MAXC=300,POOL=30,MB=10;
  let acc=1,busy=new Set(),wait=0;
  const step=dt=>{acc+=dt;if(acc<.3)return;acc=0;
    const n=+nc.value,back=pgb?Math.min(POOL,n):Math.min(n,MAXC),want=Math.max(1,Math.round(n*.12));
    const act=Math.min(back,want);wait=Math.max(0,want-act);
    busy=new Set();while(busy.size<act)busy.add(Math.floor(Math.random()*back));};
  const draw=()=>{
    g.clear();const ac=css('--accent'),gr=css('--green'),or=css('--orange'),rd=css('--red'),ink=css('--ink'),mu=css('--muted');
    const n=+nc.value,back=pgb?Math.min(POOL,n):Math.min(n,MAXC),refused=pgb?0:Math.max(0,n-MAXC);
    rrect(g,16,14,150,236,12,TC('#f8f7f3'),css('--line'));text(g,'💻 App',91,32,ink,'center',13,true);
    text(g,n+' kết nối',91,52,ac,'center',13,true);
    const dots=Math.min(n,100),per=Math.ceil(n/100);
    for(let k=0;k<dots;k++){const x=34+(k%10)*12,y=72+Math.floor(k/10)*14;circle(g,[x,y],3.5,null,(pgb||k*per<n-refused)?ac:rd);}
    if(per>1)text(g,'1 chấm ≈ '+per+' kết nối',91,222,mu,'center',11);
    if(pgb){rrect(g,184,80,118,92,10,TC('#f3effd'),css('--purple'),1.6);text(g,'PgBouncer',243,100,css('--purple'),'center',13,true);
      text(g,n+' client',243,122,ink,'center',12);text(g,'→ '+back+' server',243,140,ink,'center',12,true);
      if(wait>0)text(g,wait+' đang xếp hàng',243,158,or,'center',11,true);
      arrow(g,[168,126],[182,126],mu,1.5);arrow(g,[304,126],[318,126],mu,1.5);}
    else arrow(g,[168,126],[318,126],mu,1.5);
    rrect(g,320,14,424,236,12,TC('#eef4fc'),ac,1.4);
    rrect(g,334,24,130,24,6,TC('#fff'),ac,1.2);text(g,'postmaster (fork)',399,36,ac,'center',11,true);
    text(g,back+' backend process',730,36,ink,'right',12,true);
    for(let k=0;k<MAXC;k++){const x=334+(k%25)*16,y=56+Math.floor(k/25)*12;
      if(k<back)rrect(g,x,y,13,9,2,busy.has(k)?gr:TC('#fff'),busy.has(k)?null:css('--line'));
      else rrect(g,x,y,13,9,2,null,css('--faint'),1,[2,2]);}
    [['checkpointer',334],['WAL writer',436],['autovacuum',538],['bgwriter',640]].forEach(([s,x])=>{
      rrect(g,x,214,96,28,6,TC('#fff7ef'),or,1.2);text(g,s,x+48,228,or,'center',11,true);});
    text(g,'tiến trình nền',334,206,mu,'left',11);
    const ram=back*MB;
    text(g,'RAM cho backend ≈ '+ram+' MB',20,276,ram>2000?rd:ram>800?or:gr,'left',13,true);
    text(g,'max_connections = '+MAXC,330,276,ink,'left',13);
    text(g,refused?'Bị từ chối: '+refused:'Bị từ chối: 0',560,276,refused?rd:mu,'left',13,true);
    let s;
    if(pgb)s=`<b>PgBouncer</b> nhận cả ${n} kết nối của app nhưng chỉ mở <b>${back}</b> kết nối thật tới Postgres. Một client chỉ mượn kết nối thật trong lúc chạy transaction, xong trả lại. RAM nhỏ, không chạm <code>max_connections</code>.`;
    else if(refused)s=`Vượt <code>max_connections</code>: <b>${refused}</b> kết nối bị từ chối (<code>too many clients already</code>). Mà ${back} process đang mở thì chỉ khoảng ${busy.size} đang thực sự chạy query; phần còn lại ngồi chờ, vẫn giữ RAM.`;
    else s=`Mỗi kết nối là một <b>process</b> riêng. ${back} process, nhưng chỉ khoảng ${busy.size} đang chạy query (ô xanh). Kéo lên vài trăm để thấy lãng phí.`;
    setHTML(cap,s);
  };
  animLoop(box,dt=>{step(dt);draw();});draw();
})();

/* ==========================================================
   2. Heap page, ctid, index → heap
   ========================================================== */
(()=>{
  const box=$('w_heap'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const IDX=[['an@x.vn',0,1],['binh@x.vn',0,2],['chi@x.vn',1,2],['dung@x.vn',0,3],['giang@x.vn',1,1],['ha@x.vn',1,3]];
  const PG=[[['1','An',101],['2','Bình',101],['3','Dũng',102]],[['4','Giang',103],['5','Chi',103],['6','Hà',104]]];
  const caps=[
    'Tra <code>idx_email</code> (B-tree, sắp theo email): <code>chi@x.vn</code> trỏ tới <b>ctid (1,2)</b>. Lá index chứa địa chỉ vật lý, không chứa PK.',
    'Nhảy thẳng vào <b>page 1</b> của heap, đọc <b>line pointer 2</b>, lần theo nó tới tuple. Một cây, một lần nhảy. InnoDB thì phải tra thêm cây PK.',
    'Index <b>không biết</b> tuple còn sống hay không. Thông tin đó (xmin, xmax) nằm trong header của tuple ở heap, nên Index Scan luôn phải vào heap để kiểm tra MVCC.',
    '<code>SELECT email ... WHERE email = ?</code>: cột cần đã có trong index. Nếu <b>visibility map</b> nói page 1 "all-visible" (mọi tuple đều sống với mọi người) thì bỏ qua heap: <b>Index Only Scan</b>. VACUUM là thứ cập nhật visibility map.'];
  const PX=[290,520];
  const draw=i=>{
    g.clear();const ac=css('--accent'),gr=css('--green'),or=css('--orange'),ink=css('--ink'),mu=css('--muted');
    rrect(g,16,14,240,272,12,TC('#eef4fc'),ac,1.4);text(g,'idx_email (B-tree)',30,32,ac,'left',13,true);text(g,'lá: email → ctid',30,50,mu,'left',11);
    IDX.forEach(([e,p,o],r)=>{const y=64+r*34,hit=e==='chi@x.vn';
      rrect(g,28,y,216,28,6,hit?TC('#ecf7f1'):TC('#fff'),hit?gr:css('--line'),hit?2:1);
      text(g,e,38,y+14,hit?gr:ink,'left',12,hit);text(g,'('+p+','+o+')',234,y+14,hit?gr:mu,'right',12,true);});
    PG.forEach((rows,pi)=>{const x=PX[pi],w=210,on=pi===1&&(i===1||i===2);
      rrect(g,x,14,w,232,10,TC('#fff'),on?or:css('--line'),on?2:1.2);
      text(g,'heap page '+pi+' (8 KB)',x+10,30,on?or:mu,'left',12,true);
      rrect(g,x+8,40,w-16,16,4,TC('#f5f3ee'));text(g,'page header',x+w/2,48,mu,'center',11);
      rows.forEach((_,k)=>{const lx=x+10+k*30,hit=on&&k===1;rrect(g,lx,62,26,18,4,hit?TC('#fff7ef'):TC('#fbfaf7'),hit?or:css('--line'),hit?2:1);
        text(g,String(k+1),lx+13,71,hit?or:ink,'center',11,true);});
      text(g,'→ line pointer',x+104,71,mu,'left',11);
      text(g,'chỗ trống',x+w/2,104,mu,'center',11);
      rows.forEach((_,k)=>{line(g,[x+23+k*30,80],[x+23+k*30,210-k*40],css('--faint'),1,[2,3]);});
      rows.forEach(([id,nm,xm],k)=>{const ty=210-k*40,hit=pi===1&&k===1&&i>=1&&i<=2;
        rrect(g,x+8,ty,w-16,34,6,hit?TC('#ecf7f1'):TC('#fbfaf7'),hit?gr:css('--line'),hit?2:1);
        text(g,'('+pi+','+(k+1)+') id '+id+' · '+nm,x+16,ty+11,hit?gr:ink,'left',12,true);
        const hdr='xmin '+xm+' · xmax –';
        text(g,hdr,x+16,ty+25,i===2&&hit?or:mu,'left',11,i===2&&hit);
});});
    if(i>=1&&i<=2){arrow(g,[244,64+2*34+14],[PX[1]+38,64],ac,2.2,[6,4]);}
    rrect(g,290,256,440,30,8,i===3?TC('#ecf7f1'):TC('#f8f7f3'),i===3?gr:css('--line'),i===3?1.8:1);
    text(g,'visibility map:  page 0 ✓ all-visible   ·   page 1 ✓ all-visible',510,271,i===3?gr:mu,'center',12,i===3);
    if(i===3){text(g,'✅ đủ cột, page all-visible: khỏi vào heap',136,282,gr,'center',11,true);}
    return caps[i];
  };
  player(box,4,draw,1800);
})();

/* ==========================================================
   3. MVCC: xmin/xmax, hai phiên bản trong page
   ========================================================== */
(()=>{
  const box=$('w_mvcc');
  const top=el('div',{className:'controls'},box);
  const W=760,H=290,[cv,g]=makeCanvas(box,W,H);
  let iso='RC';
  const T1=['BEGIN;\nSELECT → 100','','SELECT → 100','','SELECT → ?','COMMIT;'];
  const T2=['','BEGIN; (xid 205)\nUPDATE balance = 80','','COMMIT;','',''];
  const draw=i=>{
    g.clear();const ac=css('--accent'),gr=css('--green'),or=css('--orange'),rd=css('--red'),ink=css('--ink'),mu=css('--muted');
    text(g,'T1 (chỉ đọc)',80,16,ac,'center',13,true);text(g,'T2 (sửa)',240,16,or,'center',13,true);
    line(g,[80,28],[80,282],css('--line'),1.5,[4,4]);line(g,[240,28],[240,282],css('--line'),1.5,[4,4]);
    for(let k=0;k<=i;k++){const y=32+k*42;
      [[T1,80,ac,TC('#eef4fc')],[T2,240,or,TC('#fff7ef')]].forEach(([T,x,c,f])=>{let s=T[k];if(!s)return;
        if(k===4)s='SELECT → '+(iso==='RR'?'100':'80');
        const ls=s.split('\n'),h=ls.length*15+8,cur=k===i;
        rrect(g,x-74,y,148,h,6,cur?f:TC('#fff'),cur?c:css('--line'),cur?2:1);
        ls.forEach((l,j)=>text(g,l,x,y+11+j*15,ink,'center',11.5,cur));});}
    const rx=340,cw=[56,50,50,64,150],hd=['ctid','xmin','xmax','balance','trạng thái'];
    text(g,'Heap page 0 của bảng accounts (dòng của An)',rx,16,mu,'left',12,true);
    let cx=rx;hd.forEach((h,j)=>{rrect(g,cx,30,cw[j]-2,24,4,TC('#f5f3ee'));text(g,h,cx+6,42,mu,'left',11,true);cx+=cw[j];});
    const c205=i>=3,dead=i>=5;
    const rows=[{ctid:'(0,1)',xmin:'90',xmax:i>=1?'205':'',bal:100,st:i===0?'sống':!c205?'205 đang sửa':dead?'dead tuple':'hết hạn với ai mới'}];
    if(i>=1)rows.push({ctid:'(0,2)',xmin:'205',xmax:'',bal:80,st:c205?'sống':'205 chưa commit'});
    const vis=(i===4&&iso==='RC')?1:(i===5?-1:0);
    rows.forEach((r,k)=>{const y=60+k*40,hi=k===vis&&i!==1&&i!==3,isDead=k===0&&dead;let x=rx;
      const fill=hi?TC('#ecf7f1'):isDead?TC('#fdeeee'):TC('#fff'),stroke=hi?gr:isDead?rd:css('--line');
      rrect(g,rx,y,cw.reduce((a,b)=>a+b)-2,34,6,fill,stroke,hi||isDead?2:1);
      [r.ctid,r.xmin,r.xmax||'–',String(r.bal),r.st].forEach((v,j)=>{
        const c=j===2&&r.xmax?or:j===4&&isDead?rd:ink;text(g,v,x+6,y+17,c,'left',12,j===0||j===3||hi);x+=cw[j];});});
    if(i>=1){arrow(g,[rx+cw[0]+cw[1]+cw[2]+cw[3]+cw[4]+4,77],[rx+cw[0]+cw[1]+cw[2]+cw[3]+cw[4]+4,113],mu,1.5);
      text(g,'t_ctid',rx+cw.reduce((a,b)=>a+b)+10,95,mu,'left',11);}
    if(i===2||i===4){const tgt=vis===1?[rx-2,117]:[rx-2,77];arrow(g,[156,i===2?126:211],tgt,ac,1.8,[6,4]);}
    rrect(g,rx,160,392,120,8,TC('#f8f7f3'),css('--line'));
    const snap=i===0||i===2?'Snapshot của T1: xid 205 chưa commit':i===4?(iso==='RC'?'RC: câu này lấy snapshot MỚI, thấy 205 đã commit':'RR: dùng lại snapshot từ đầu transaction'):i===5?'Không snapshot nào còn cần (0,1)':i===3?'Commit log: 205 đã commit':'T2 ghi tuple mới, không khóa người đọc';
    text(g,snap,rx+12,180,ink,'left',12,true);
    const rule=['Luật: thấy tuple nếu xmin đã commit','và xmax trống hoặc chưa commit (theo snapshot).'];
    text(g,rule[0],rx+12,206,mu,'left',12);text(g,rule[1],rx+12,224,mu,'left',12);
    if(i>=1)text(g,'Cùng page, balance không có index → HOT update',rx+12,252,or,'left',12,true);
    if(i===5)text(g,'(0,1) chờ VACUUM hoặc HOT pruning dọn',rx+12,270,rd,'left',12,true);
    const caps=['T1 bắt đầu, đọc tuple <b>(0,1)</b>: balance 100, tạo bởi xid 90 (đã commit từ lâu).',
      'T2 (xid 205) UPDATE: <b>không sửa tại chỗ</b>. Ghi <code>xmax = 205</code> vào (0,1) và chèn tuple mới <b>(0,2)</b> với <code>xmin = 205</code>. Bản cũ vẫn nằm nguyên trong heap.',
      'T1 đọc lại: (0,2) có xmin 205 <b>chưa commit</b> nên vô hình; (0,1) có xmax 205 chưa commit nên vẫn sống. T1 thấy 100, <b>không phải chờ lock</b>.',
      'T2 COMMIT: chỉ cần đánh dấu xid 205 là "đã commit" trong commit log. Không phải chép hay dọn gì cả.',
      iso==='RC'?'<b>READ COMMITTED</b> (mặc định Postgres): mỗi câu lệnh lấy snapshot mới, thấy 205 đã commit, nên đọc <b>(0,2) = 80</b>.'
        :'<b>REPEATABLE READ</b>: T1 giữ snapshot từ đầu, vẫn thấy <b>(0,1) = 100</b>. Nếu T1 thử UPDATE dòng này lúc đó: lỗi <code>could not serialize access</code>.',
      'T1 COMMIT. Không còn snapshot nào cần (0,1): nó thành <b>dead tuple</b>, vẫn chiếm chỗ trong page cho tới khi được dọn (mục 5).'];
    return caps[i];
  };
  const p=player(box,6,draw,1700);
  seg(top,[['RC','READ COMMITTED'],['RR','REPEATABLE READ']],iso,v=>{iso=v;p.show(p.cur());});
})();

/* ==========================================================
   4. VACUUM, autovacuum và bloat
   ========================================================== */
(()=>{
  const box=$('w_vacuum'),W=760,H=270,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const rate=slider(ctl,'UPDATE/giây',2,30,1,8);
  let auto=true,longTx=false,longStart=0;
  const ca=check(ctl,'Autovacuum',v=>{auto=v;});ca.checked=true;
  check(ctl,'Transaction mở lâu',v=>{longTx=v;longStart=now;});
  const LIVE=40,MAXS=300,COLS=30;
  let slots,now=0,acc=0,cool=0,flash=0,flashTxt='',runs=0;
  const reset=()=>{slots=[];for(let k=0;k<LIVE;k++)slots.push({s:'L',t:0});for(let k=0;k<8;k++)slots.push({s:'F',t:0});cool=0;flash=0;runs=0;};
  const removable=x=>x.s==='D'&&(!longTx||x.t<longStart);
  el('button',{className:'btn',textContent:'🧱 VACUUM FULL',onclick:()=>{slots=slots.filter(x=>x.s==='L'||(x.s==='D'&&!removable(x)));flash=1.6;flashTxt='VACUUM FULL: viết lại bảng (khóa ACCESS EXCLUSIVE)';}},ctl);
  el('button',{className:'btn',textContent:'↻ Làm lại',onclick:reset},ctl);
  reset();
  const update=()=>{const live=slots.map((x,k)=>x.s==='L'?k:-1).filter(k=>k>=0);const k=live[Math.floor(Math.random()*live.length)];
    slots[k]={s:'D',t:now};
    const fr=slots.map((x,j)=>x.s==='F'?j:-1).filter(j=>j>=0);
    if(fr.length)slots[fr[Math.floor(Math.random()*fr.length)]]={s:'L',t:now};else slots.push({s:'L',t:now});};
  const step=dt=>{now+=dt;acc+=dt*+rate.value;cool-=dt;flash-=dt;
    while(acc>=1){acc--;update();}
    const dead=slots.filter(x=>x.s==='D').length;
    if(auto&&cool<=0&&dead>=5+.2*LIVE){let n=0;slots.forEach(x=>{if(removable(x)){x.s='F';n++;}});
      cool=1.2;runs++;flash=.8;flashTxt='autovacuum: dọn '+n+' dead tuple';}
    if(slots.length>=MAXS)reset();};
  const draw=()=>{
    g.clear();const gr=css('--green'),rd=css('--red'),or=css('--orange'),ink=css('--ink'),mu=css('--muted'),pu=css('--purple');
    text(g,'Bảng accounts: 40 dòng thật, mỗi ô là một chỗ chứa tuple',20,18,mu,'left',12,true);
    if(flash>0)text(g,flashTxt,740,18,pu,'right',12,true);
    slots.forEach((x,k)=>{const cx=20+(k%COLS)*24,cy=34+Math.floor(k/COLS)*17;
      if(x.s==='L')rrect(g,cx,cy,21,13,3,rgba(gr,.6));
      else if(x.s==='D')rrect(g,cx,cy,21,13,3,removable(x)?rgba(rd,.75):rgba(or,.8));
      else rrect(g,cx,cy,21,13,3,TC('#fff'),css('--line'));});
    const dead=slots.filter(x=>x.s==='D').length,stuck=slots.filter(x=>x.s==='D'&&!removable(x)).length;
    const bloat=Math.round(100*(slots.length-LIVE)/slots.length);
    [[rgba(gr,.6),'sống'],[rgba(rd,.75),'dead (dọn được)'],[rgba(or,.8),'dead (bị giữ lại)'],[TC('#fff'),'trống, dùng lại được']].forEach(([c,l],j)=>{
      const x=20+j*170;rrect(g,x,214,16,12,3,c,css('--line'));text(g,l,x+22,220,mu,'left',12);});
    text(g,'Kích thước: '+slots.length+' ô',20,252,slots.length>120?rd:ink,'left',13,true);
    text(g,'n_dead_tup: '+dead,200,252,dead>20?rd:ink,'left',13,true);
    text(g,'Bloat: '+bloat+'%',360,252,bloat>60?rd:bloat>30?or:gr,'left',13,true);
    text(g,'autovacuum đã chạy: '+runs+' lần',500,252,mu,'left',13);
    let s;
    if(!auto)s='<b>Tắt autovacuum:</b> dead tuple không ai dọn, mỗi UPDATE lại cần chỗ mới nên bảng <b>phình mãi</b>. Query quét bảng chậm dần vì phải đọc cả rác. Bấm VACUUM FULL để viết lại bảng (thật thì bảng bị khóa suốt lúc đó).';
    else if(longTx)s=`<b>Transaction mở lâu</b> giữ snapshot cũ: dead tuple sinh ra sau lúc đó có thể vẫn "cần" với nó, nên VACUUM <b>không được xóa</b> (ô cam: ${stuck}). Autovacuum chạy liên tục mà vô ích. Thủ phạm thường gặp: <code>idle in transaction</code>, báo cáo chạy hàng giờ.`;
    else s='Mỗi UPDATE biến một ô xanh thành đỏ và cần một chỗ mới. Khi số dead tuple vượt <code>50 + 20% × số dòng</code> (ở đây thu nhỏ), <b>autovacuum</b> đánh dấu chúng thành chỗ trống, dòng mới dùng lại. Bảng ổn định ở một kích thước, không phình thêm.';
    setHTML(cap,s);
  };
  animLoop(box,dt=>{step(dt);draw();});draw();
})();

/* ==========================================================
   5. Chọn loại index
   ========================================================== */
(()=>{
  const box=$('w_index'),wrap=el('div',{className:'dgrid'},box),L=el('div',{},wrap),R=el('div',{},wrap);
  el('div',{className:'lbl',textContent:'Query'},L);el('div',{className:'lbl',textContent:'Index nên dùng'},R);
  const name=el('div',{className:'formula'},R),code=el('pre',{className:'json'},R),cap=el('div',{className:'readout'},R);
  const Q=[
    ["SELECT * FROM users\nWHERE email = $1",'B-tree',"CREATE UNIQUE INDEX ON users (email);",'Mặc định cho bằng, so sánh khoảng, ORDER BY. Đa số index trong thực tế là B-tree.'],
    ["SELECT * FROM users\nWHERE lower(email) = lower($1)",'B-tree trên biểu thức',"CREATE INDEX ON users (lower(email));",'<b>Expression index:</b> index trên <code>email</code> không dùng được khi query bọc cột trong hàm. Index phải khớp đúng biểu thức trong WHERE.'],
    ["SELECT * FROM orders\nWHERE status = 'pending'\nORDER BY created_at",'B-tree partial',"CREATE INDEX ON orders (created_at)\n  WHERE status = 'pending';",'<b>Partial index:</b> chỉ 1% đơn đang <code>pending</code> nên index chỉ chứa 1% dòng: nhỏ, nằm gọn trong RAM, ghi rẻ hơn.'],
    ["SELECT * FROM products\nWHERE attrs @> '{\"color\":\"red\"}'",'GIN',"CREATE INDEX ON products\n  USING gin (attrs jsonb_path_ops);",'<b>GIN</b> (inverted index): mỗi khóa/giá trị trong JSON trỏ tới các dòng chứa nó. <code>jsonb_path_ops</code> nhỏ hơn, chỉ phục vụ <code>@&gt;</code>.'],
    ["SELECT * FROM products\nWHERE tags && ARRAY['sale']",'GIN',"CREATE INDEX ON products USING gin (tags);",'Mảng cũng dùng GIN: các toán tử <code>&amp;&amp;</code> (giao), <code>@&gt;</code> (chứa). Full-text <code>tsvector @@ tsquery</code> cũng vậy.'],
    ["SELECT * FROM products\nWHERE name ILIKE '%phone%'",'GIN + pg_trgm',"CREATE EXTENSION pg_trgm;\nCREATE INDEX ON products\n  USING gin (name gin_trgm_ops);",'B-tree không giúp được <code>%</code> ở đầu. <b>pg_trgm</b> cắt chuỗi thành bộ 3 ký tự rồi index bằng GIN.'],
    ["SELECT * FROM stores\nORDER BY location <-> point(106.7,10.8)\nLIMIT 5",'GiST',"CREATE INDEX ON stores USING gist (location);",'<b>GiST</b>: cây cho dữ liệu "có hình": điểm, vùng, khoảng thời gian chồng nhau. Hỗ trợ tìm láng giềng gần nhất (<code>&lt;-&gt;</code>). PostGIS dùng GiST.'],
    ["SELECT count(*) FROM logs  -- 2 tỷ dòng\nWHERE created_at >= now() - interval '1 hour'",'BRIN',"CREATE INDEX ON logs USING brin (created_at);",'<b>BRIN</b> chỉ lưu min/max của từng khối page. Bảng ghi nối đuôi theo thời gian thì cực hợp: index vài trăm KB thay vì hàng chục GB.']
  ];
  const docs=Q.map((q,i)=>{const d=el('div',{className:'doc',textContent:q[0]},L);d.onclick=()=>show(i);return d;});
  function show(i){docs.forEach((d,j)=>d.classList.toggle('on',i===j));const [_,n,c,t]=Q[i];
    name.textContent=n;code.textContent=c;cap.innerHTML=t;}
  show(0);
})();

/* ==========================================================
   6. Planner: selectivity → plan
   ========================================================== */
(()=>{
  const box=$('w_plan');
  const ctl=el('div',{className:'controls'},box);
  const W=760,H=280,[cv,g]=makeCanvas(box,W,H);
  const cap=el('div',{className:'readout'},box);
  const N=1e6,P=1e4,LO=-5,HI=Math.log10(.6);
  const selOf=v=>Math.pow(10,LO+(HI-LO)*v/100);
  const fmtP=s=>{const p=s*100;return (p<.01?p.toFixed(3):p<1?p.toFixed(2):p.toFixed(1)).replace('.',',')+'%';};
  const sel=slider(ctl,'Tỉ lệ dòng khớp',0,100,1,30,v=>fmtP(selOf(v)));
  let stale=false;check(ctl,'Thống kê cũ (planner tưởng 0,01%)',v=>{stale=v;draw();});
  sel.addEventListener('input',()=>draw());
  const PL=[
    ['Seq Scan',s=>P*1+N*.0125,'k1'],
    ['Index Scan',s=>8+N*s*4,'k0'],
    ['Bitmap Heap Scan',s=>{const pg=P*(1-Math.exp(-N*s/P));return 300+pg*(4-3*Math.sqrt(pg/P))+N*s*.1;},'k2']];
  const X0=64,X1=500,Y0=22,Y1=232,CL=1,CH=7;
  const px=s=>X0+(Math.log10(s)-LO)/(HI-LO)*(X1-X0),py=c=>Y1-(Math.log10(Math.max(10,c))-CL)/(CH-CL)*(Y1-Y0);
  const best=s=>{let b=0;PL.forEach((p,k)=>{if(p[1](s)<PL[b][1](s))b=k;});return b;};
  function draw(){
    g.clear();const ink=css('--ink'),mu=css('--muted'),rd=css('--red'),gr=css('--green'),or=css('--orange');
    const s=selOf(+sel.value),est=stale?1e-4:s,ch=best(est),opt=best(s);
    line(g,[X0,Y1],[X1,Y1],css('--line'),1.2);line(g,[X0,Y0],[X0,Y1],css('--line'),1.2);
    [[1e-5,'0,001%'],[1e-4,'0,01%'],[1e-3,'0,1%'],[1e-2,'1%'],[.1,'10%']].forEach(([v,l])=>{text(g,l,px(v),Y1+14,mu,'center',11);line(g,[px(v),Y1],[px(v),Y1+4],css('--line'));});
    [[100,'100'],[1e4,'10k'],[1e6,'1M']].forEach(([v,l])=>{text(g,l,X0-6,py(v),mu,'right',11);line(g,[X0,py(v)],[X1,py(v)],css('--faint'),1,[2,4]);});
    text(g,'chi phí ước lượng (log)',X0+4,Y0-8,mu,'left',11,true);text(g,'tỉ lệ dòng khớp (log) →',X1,Y1+30,mu,'right',11,true);
    PL.forEach(([n,f,k],j)=>{g.strokeStyle=css('--'+k);g.lineWidth=j===ch?3:1.6;g.beginPath();
      for(let t=0;t<=100;t++){const v=selOf(t),x=px(v),y=py(f(v));t?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();});
    line(g,[px(s),Y0],[px(s),Y1],ink,1.4);text(g,'thực tế',px(s)+4,Y0+6,ink,'left',11,true);
    if(stale){line(g,[px(est),Y0],[px(est),Y1],or,1.6,[5,4]);text(g,'planner tưởng',px(est)+4,Y0+22,or,'left',11,true);}
    PL.forEach(([n,f,k],j)=>{circle(g,[px(s),py(f(s))],j===ch?6:4,null,css('--'+k));});
    const RX=524;
    PL.forEach(([n,f,k],j)=>{const y=24+j*44,on=j===ch;rrect(g,RX,y,220,36,8,on?TC('#eef4fc'):TC('#fff'),on?css('--'+k):css('--line'),on?2.2:1);
      rrect(g,RX+10,y+14,12,8,2,css('--'+k));text(g,n,RX+30,y+12,ink,'left',12,on);
      text(g,'cost '+Math.round(f(s)).toLocaleString('vi-VN'),RX+30,y+27,mu,'left',11);if(on)text(g,'✓ chọn',RX+212,y+12,css('--'+k),'right',11,true);});
    const rows=Math.max(1,Math.round(N*s)),erow=Math.max(1,Math.round(N*est)),bad=ch!==opt;
    rrect(g,RX,162,220,70,8,bad?TC('#fdeeee'):TC('#ecf7f1'),bad?rd:gr,1.4);
    text(g,'rows ước lượng: '+erow.toLocaleString('vi-VN'),RX+12,180,ink,'left',12);
    text(g,'actual rows: '+rows.toLocaleString('vi-VN'),RX+12,198,ink,'left',12);
    text(g,bad?'chậm ≈ '+(PL[ch][1](s)/PL[opt][1](s)).toFixed(0)+'× so với plan đúng':'plan hợp lý',RX+12,218,bad?rd:gr,'left',12,true);
    let t;
    if(bad)t=`Thống kê cũ: planner tưởng chỉ ~${erow} dòng khớp nên chọn <b>${PL[ch][0]}</b>, nhưng thực tế có ${rows.toLocaleString('vi-VN')} dòng: mỗi dòng một lần nhảy ngẫu nhiên vào heap. Trong EXPLAIN ANALYZE thấy ngay <code>rows=${erow}</code> vs <code>actual rows=${rows}</code>. Sửa bằng <code>ANALYZE orders;</code>`;
    else if(ch===1)t='Rất ít dòng: <b>Index Scan</b> đi index rồi nhảy vào heap theo từng ctid. Vài chục lần đọc ngẫu nhiên là xong.';
    else if(ch===2)t='Nhiều dòng hơn: <b>Bitmap Heap Scan</b> gom hết ctid từ index thành bitmap, rồi đọc heap <b>theo thứ tự page</b>, mỗi page một lần, thay vì nhảy lung tung.';
    else t='Phần lớn bảng khớp: đọc tuần tự cả heap (<b>Seq Scan</b>) rẻ hơn, vì đọc tuần tự nhanh hơn đọc ngẫu nhiên nhiều (<code>random_page_cost = 4</code> so với <code>seq_page_cost = 1</code>). Index không phải lúc nào cũng tốt.';
    setHTML(cap,t);
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   7. WAL, checkpoint, PITR
   ========================================================== */
(()=>{
  const box=$('w_wal'),W=760,H=290,[cv,g]=makeCanvas(box,W,H);
  const TX=h=>214+h/10.4*526,SEG=.85;
  const caps=[
    '<b>COMMIT:</b> thay đổi được ghi vào <b>WAL</b> (file 16 MB nối đuôi nhau) và fsync. Page trong shared buffers đã sửa nhưng <b>chưa ghi</b> ra data file (dirty). COMMIT vẫn an toàn.',
    '<b>Checkpoint</b> (mặc định tối đa 5 phút hoặc khi WAL đủ <code>max_wal_size</code>): ghi mọi dirty page ra data file. WAL trước checkpoint không còn cần cho crash recovery.',
    'Giả sử mất điện lúc 10:03. Khởi động lại, Postgres bắt đầu từ <b>checkpoint cuối</b> (10:00) và <b>phát lại WAL</b> tới cuối. Giao dịch đã COMMIT không mất.',
    'Muốn khôi phục về quá khứ thì cần thêm: <b>base backup</b> hằng đêm (<code>pg_basebackup</code>) và <b>lưu trữ mọi file WAL</b> (archive) sang nơi khác.',
    '10:05: ai đó chạy <code>DROP TABLE orders</code>. Bản ghi DROP vào WAL, standby phát lại và <b>xóa theo ngay</b>. Replication không cứu được.',
    '<b>PITR:</b> dựng server mới từ base backup 00:00, phát lại WAL đã lưu trữ tới <code>recovery_target_time = 10:04:59</code>, dừng ngay trước DROP. Bảng <code>orders</code> trở lại.'];
  const draw=i=>{
    g.clear();const ac=css('--accent'),gr=css('--green'),or=css('--orange'),rd=css('--red'),ink=css('--ink'),mu=css('--muted'),pu=css('--purple');
    rrect(g,16,24,178,62,10,i===0?TC('#fff7ef'):TC('#fff'),i===0?or:css('--line'),i===0?2:1.2);text(g,'🧠 Shared buffers',105,42,ink,'center',12,true);
    text(g,i===0?'page orders: dirty':i===2?'(mất khi sập)':'page orders: sạch',105,64,i===0?or:i===2?rd:mu,'center',11,true);
    rrect(g,16,100,178,56,10,i===1?TC('#ecf7f1'):TC('#fff'),i===1?gr:css('--line'),i===1?2:1.2);text(g,'💾 Data files',105,118,ink,'center',12,true);
    text(g,i===1?'đã ghi tới checkpoint':'cập nhật ở checkpoint',105,138,i===1?gr:mu,'center',11);
    rrect(g,16,186,178,56,10,i>=3?TC('#f3effd'):TC('#fff'),i>=3?pu:css('--line'),i>=3?2:1.2);text(g,'📦 Base backup 00:00',105,204,ink,'center',12,true);
    text(g,'pg_basebackup',105,224,mu,'center',11);
    text(g,'WAL (primary)',214,16,mu,'left',12,true);
    const nS=12;
    for(let k=0;k<nS;k++){const a=TX(k*SEG),b=(k===nS-1?TX(10.3):TX((k+1)*SEG))-3,cur=k===nS-1;
      const old=i>=1&&(k+1)*SEG<=10&&i<3;
      rrect(g,a,28,b-a,30,4,cur&&i===0?TC('#fff7ef'):old?TC('#f1efea'):TC('#fff'),cur&&i===0?or:css('--line'),cur&&i===0?2:1);
      text(g,'…0'+(k+1).toString(16).toUpperCase(),(a+b)/2,43,old?mu:ink,'center',11);}
    [3,6,9,10].forEach(h=>{const x=TX(h),on=i===1||(i===2&&h===10);line(g,[x,22],[x,168],on?gr:css('--line'),on?1.6:1,[4,3]);
      if(on||i<1)text(g,'ckpt',x,70,on?gr:mu,'center',11,on);});
    line(g,[TX(0),168],[TX(10.4),168],css('--line'),1.2);
    [0,3,6,9].forEach(h=>{text(g,('0'+h).slice(-2)+':00',TX(h),182,mu,'center',11);});
    if(i===0)arrow(g,[TX(10.15),60],[196,52],or,1.8,[5,4]);
    if(i===1)arrow(g,[196,56],[196,108],gr,2);
    if(i===2){const x=TX(10.05);text(g,'💥',x+16,92,rd,'center',16);
      line(g,[TX(10),100],[620,100],gr,1,[3,3]);
      rrect(g,280,78,340,74,8,TC('#ecf7f1'),gr,1.4);text(g,'Phóng to 10:00 → 10:03',290,92,mu,'left',11,true);
      line(g,[300,100],[300,146],gr,1.6,[4,3]);text(g,'checkpoint 10:00',306,140,gr,'left',11,true);
      arrow(g,[304,118],[560,118],gr,2.4);text(g,'phát lại WAL từ đây',430,108,gr,'center',11,true);
      text(g,'💥 10:03',592,118,rd,'center',12,true);}
    rrect(g,214,200,526,44,8,i>=3?TC('#f3effd'):TC('#f8f7f3'),i>=3?pu:css('--line'),1.2,i>=3?null:[4,3]);
    text(g,'WAL archive (S3 / NAS)',222,212,i>=3?pu:mu,'left',11,true);
    if(i>=3)for(let k=0;k<(i===5?nS:nS-1);k++){const a=TX(k*SEG),b=(k===nS-1?TX(10.3):TX((k+1)*SEG))-3;rrect(g,a,220,b-a,18,3,TC('#fff'),pu,1);}
    if(i===3)arrow(g,[TX(5),60],[TX(5),218],pu,1.6,[5,4]);
    const xd=TX(10.08);
    if(i>=4){line(g,[xd,22],[xd,248],rd,2);text(g,'DROP TABLE 10:05',xd-4,90,rd,'right',12,true);
      if(i===4){rrect(g,560,110,170,40,8,TC('#fdeeee'),rd,1.4);text(g,'Standby: orders đã mất',645,130,rd,'center',12,true);}}
    if(i===5){arrow(g,[196,214],[TX(0)+4,256],pu,2);line(g,[TX(0),262],[xd-8,262],gr,3);
      arrow(g,[xd-30,262],[xd-6,262],gr,3);text(g,'phát lại tới 10:04:59, dừng trước DROP',TX(4.5),278,gr,'center',12,true);}
    return caps[i];
  };
  player(box,6,draw,1900);
})();

/* ==========================================================
   8. Streaming replication và synchronous_commit
   ========================================================== */
(()=>{
  const box=$('w_repl');
  const top=el('div',{className:'controls'},box);
  const W=760,H=270,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let mode='local',slow=false;
  seg(top,[['off','off'],['local','on (standby async)'],['sync','on + standby đồng bộ'],['apply','remote_apply']],mode,v=>{mode=v;reset();});
  const rtt=slider(ctl,'Độ trễ mạng (RTT)',1,100,1,20,v=>v+' ms');
  check(ctl,'Standby phát lại chậm',v=>{slow=v;});
  let tx,now,acc,id,applyAcc,crash,lost,cel;
  const reset=()=>{tx=[];now=0;acc=0;id=0;applyAcc=0;crash=-1;lost=0;cel=0;};reset();
  el('button',{className:'btn danger',textContent:'💥 Primary sập',onclick:()=>{if(crash>=0)return;crash=now;
    lost=tx.filter(t=>t.ack!=null&&t.ack<=now&&t.arr>now).length;}},ctl);
  const D=()=>.4+(+rtt.value)/100*1.4;
  const step=dt=>{
    if(crash>=0){cel+=dt;if(cel>3.2)reset();return;}
    now+=dt;acc+=dt*5;
    while(acc>=1){acc--;id++;const fl=mode==='off'?.6:.12;
      tx.push({id,t0:now,fl:now+fl,arr:now+.12+D(),app:null,ack:mode==='off'?now:mode==='local'?now+fl:null});}
    applyAcc+=dt*(slow?1.5:12);
    tx.forEach(t=>{if(t.app==null&&t.arr<=now&&applyAcc>=1){applyAcc--;t.app=now;}});
    if(applyAcc>2)applyAcc=2;
    tx.forEach(t=>{if(t.ack==null){if(mode==='sync')t.ack=t.arr+D();if(mode==='apply'&&t.app!=null)t.ack=t.app+D();}});
    tx=tx.filter(t=>!(t.app!=null&&t.ack!=null&&t.ack<now-.2&&now-t.t0>8));
    if(tx.length>400)reset();};
  const draw=()=>{
    g.clear();const ac=css('--accent'),gr=css('--green'),or=css('--orange'),rd=css('--red'),ink=css('--ink'),mu=css('--muted');
    const down=crash>=0;
    rrect(g,16,20,180,150,12,down?TC('#fdeeee'):TC('#eef4fc'),down?rd:ac,1.6);text(g,down?'💥 Primary sập':'Primary',106,40,down?rd:ac,'center',14,true);
    const waiting=tx.filter(t=>t.ack==null||t.ack>now).length,acked=tx.filter(t=>t.ack!=null&&t.ack<=now).length;
    text(g,'đã COMMIT #'+id,106,70,ink,'center',13,true);
    text(g,'client đang chờ: '+waiting,106,96,waiting>3?or:mu,'center',12,true);
    if(mode==='off'){const nf=tx.filter(t=>t.fl>now).length;text(g,'chưa xuống disk local: '+nf,106,120,nf?or:mu,'center',11,true);}
    rrect(g,564,20,180,150,12,TC('#ecf7f1'),gr,1.6);text(g,'Standby (hot standby)',654,40,gr,'center',14,true);
    const got=tx.filter(t=>t.arr<=now),rec=got.length?Math.max(...got.map(t=>t.id)):0,ap=tx.filter(t=>t.app!=null),apn=ap.length?Math.max(...ap.map(t=>t.id)):0;
    text(g,'đã nhận WAL tới #'+rec,654,70,ink,'center',12,true);text(g,'đã phát lại tới #'+apn,654,92,ink,'center',12,true);
    const q=got.filter(t=>t.app==null).length;for(let k=0;k<Math.min(q,30);k++)rrect(g,584+(k%10)*14,108+Math.floor(k/10)*12,11,9,2,or);
    if(q)text(g,q+' chờ phát lại',654,156,or,'center',11,true);
    text(g,'WAL stream',380,56,mu,'center',11,true);line(g,[200,76],[560,76],css('--faint'),1,[3,4]);
    tx.forEach(t=>{const st=t.t0+.12;if(now>=st&&now<t.arr){const f=(now-st)/(t.arr-st);
      circle(g,[lerp(204,556,f),76],5,null,(t.ack!=null&&t.ack<=now)?rd:ac);}
      if((mode==='sync'||mode==='apply')&&t.ack!=null){const s0=mode==='sync'?t.arr:t.app;if(now>=s0&&now<t.ack){const f=(now-s0)/(t.ack-s0);
        circle(g,[lerp(556,204,f),130],4,null,gr);}}});
    if(mode==='sync'||mode==='apply')text(g,'ACK về primary',380,148,gr,'center',11,true);
    const r=+rtt.value,lat=mode==='off'?0:mode==='local'?1:mode==='sync'?1+r:1+r+(slow?40:2);
    const risk=tx.filter(t=>t.ack!=null&&t.ack<=now&&t.arr>now).length;
    rrect(g,16,186,728,74,10,TC('#f8f7f3'),css('--line'));
    text(g,'COMMIT chờ ≈ '+lat+' ms',32,206,lat>50?rd:lat>10?or:gr,'left',13,true);
    text(g,'Đã báo OK mà standby chưa có: '+(down?lost:risk),300,206,(down?lost:risk)?rd:gr,'left',13,true);
    text(g,'Đọc ở standby thấy ngay sau COMMIT: '+(mode==='apply'?'có':'không chắc'),32,234,mode==='apply'?gr:or,'left',13,true);
    if(down)text(g,lost?'❌ Failover sang standby: mất '+lost+' giao dịch đã báo thành công':'✅ Failover: không mất giao dịch nào đã báo thành công',740,234,lost?rd:gr,'right',12,true);
    const M={off:'<code>off</code>: báo OK trước cả khi WAL xuống disk local. Nhanh nhất; sập có thể mất ~0,6 s giao dịch cuối (dữ liệu không hỏng). Hợp cho log, số liệu tạm.',
      local:'<b>Async</b> (thường gặp nhất): COMMIT chỉ chờ disk của primary. Chấm <b>đỏ</b> là giao dịch đã báo OK cho client nhưng còn đang bay trên mạng: primary sập lúc này là <b>mất</b> chúng khi failover.',
      sync:'<b>Standby đồng bộ:</b> COMMIT chờ standby ghi WAL xuống disk và gửi ACK. Không mất khi failover, nhưng mỗi COMMIT chậm thêm <b>một vòng mạng</b>. Standby chết thì primary đứng chờ (nên có 2 standby).',
      apply:'<code>remote_apply</code>: chờ standby <b>phát lại xong</b>, nên đọc ở standby ngay sau COMMIT thấy dữ liệu mới. Chậm nhất, nhất là khi standby phát lại chậm.'};
    setHTML(cap,M[mode]);
  };
  animLoop(box,dt=>{step(dt);draw();});draw();
})();

/* ==========================================================
   9. Partitioning và partition pruning
   ========================================================== */
(()=>{
  const box=$('w_part');
  const top=el('div',{className:'controls'},box);
  const W=760,H=240,[cv,g]=makeCanvas(box,W,H);
  const cap=el('div',{className:'readout'},box);
  let mode='dec';
  const M={
    dec:{sql:"WHERE created_at >= '2026-12-01'",hit:[11],t:'Điều kiện trên khóa partition: planner <b>bỏ qua 11 partition</b>, chỉ quét <code>orders_2026_12</code>. EXPLAIN chỉ còn một nhánh.'},
    q2:{sql:"WHERE created_at BETWEEN '2026-03-01' AND '2026-05-31'",hit:[2,3,4],t:'Khoảng 3 tháng: chỉ 3 partition được đọc, kết quả gộp lại (<code>Append</code>).'},
    user:{sql:'WHERE user_id = 7',hit:[0,1,2,3,4,5,6,7,8,9,10,11],t:'Không lọc theo <code>created_at</code>: phải hỏi <b>cả 12 partition</b> (mỗi cái tra index riêng của nó). Chia partition sai khóa thì query còn chậm hơn bảng thường.'},
    drop:{sql:'DROP TABLE orders_2026_01;',hit:[],drop:0,t:'Xóa dữ liệu cũ: <code>DETACH</code>/<code>DROP</code> cả partition, tức thì, không sinh dead tuple. So với <code>DELETE ... WHERE created_at &lt; ...</code> hàng chục triệu dòng: chậm, nặng WAL, để lại bloat cho VACUUM.'}};
  seg(top,[['dec','Tháng 12'],['q2','Tháng 3 → 5'],['user','Theo user_id'],['drop','Xóa tháng 1']],mode,v=>{mode=v;draw();});
  function draw(){
    g.clear();const m=M[mode],ac=css('--accent'),gr=css('--green'),rd=css('--red'),ink=css('--ink'),mu=css('--muted');
    rrect(g,230,14,300,48,10,TC('#eef4fc'),ac,1.6);text(g,'orders (bảng cha)',380,30,ac,'center',13,true);
    text(g,'PARTITION BY RANGE (created_at)',380,48,mu,'center',11);
    g.font='600 12px '+FONT;const sw=g.measureText(m.sql).width+24;
    rrect(g,380-sw/2,70,sw,24,6,TC('#fff'),css('--line'));text(g,m.sql,380,82,ink,'center',12,true);
    for(let k=0;k<12;k++){const x=22+k*61,y=120,hit=m.hit.includes(k),dr=m.drop===k;
      if(hit)arrow(g,[380,96],[x+27,y-3],ac,1.6);
      rrect(g,x,y,54,70,8,dr?TC('#fdeeee'):hit?TC('#ecf7f1'):TC('#f8f7f3'),dr?rd:hit?gr:css('--line'),hit||dr?2:1,dr?[5,4]:null);
      text(g,'2026',x+27,y+16,mu,'center',11);text(g,(k<9?'0':'')+(k+1),x+27,y+38,dr?rd:hit?gr:ink,'center',16,true);
      text(g,dr?'xóa':hit?'quét':'bỏ qua',x+27,y+58,dr?rd:hit?gr:mu,'center',11,hit||dr);}
    const n=m.hit.length;
    text(g,mode==='drop'?'1 partition bị gỡ trong tích tắc':'Partition phải đọc: '+n+' / 12',380,218,mode==='user'?rd:gr,'center',13,true);
    setHTML(cap,m.t);
  }
  draw();RD.push(draw);
})();

})();
