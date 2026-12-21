/* ==========================================================
   ScyllaDB: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { paper: ["var(--c1)", 56, "bài báo nền móng"], cass: ["var(--c3)", 88, "Cassandra"], scylla: ["var(--c4)", 120, "ScyllaDB"] }, [
      ["2006", "paper", "Bigtable (Google)", "Bài báo ở OSDI mô tả kho bảng thưa sắp theo khoá với memtable, SSTable bất biến và compaction. Đây là nửa “lưu trữ” mà Cassandra và ScyllaDB kế thừa."],
      ["2007", "paper", "Dynamo (Amazon)", "Bài báo ở SOSP mô tả kho key-value luôn sẵn sàng cho giỏ hàng: băm nhất quán trên vòng token, không có máy chủ chính, N bản sao, chọn số bản phải trả lời khi đọc và ghi, hinted handoff và cây Merkle. Đây là nửa “phân tán”."],
      ["2008", "cass", "Facebook mở mã Cassandra", "Avinash Lakshman (đồng tác giả Dynamo) và Prashant Malik viết Cassandra cho tính năng tìm kiếm hộp thư, ghép phân tán kiểu Dynamo với lưu trữ kiểu Bigtable, rồi mở mã nguồn."],
      ["2010", "cass", "Dự án cấp cao của Apache", "Cassandra vào Apache Incubator năm 2009 và thành dự án cấp cao năm 2010. Nhiều công ty lớn dùng nó cho dữ liệu ghi nhiều, cần chạy nhiều datacenter."],
      ["2013", "cass", "Cassandra 1.2: vnodes, CQL 3", "Mỗi node nhận nhiều token (virtual nodes) để chia dữ liệu đều hơn. CQL 3 đưa vào mô hình bảng với partition key và clustering key như ngày nay."],
      ["2013", "scylla", "Cloudius Systems và OSv", "Avi Kivity và Dor Laor, hai người tạo ra KVM, lập công ty làm OSv: hệ điều hành gọn nhẹ chạy một ứng dụng trong máy ảo."],
      ["2015", "scylla", "Mở mã Seastar", "Framework C++ cho ứng dụng máy chủ: mỗi lõi một luồng, không chia sẻ, future/promise, I/O bất đồng bộ. Nền móng của ScyllaDB."],
      ["2015", "scylla", "Công bố ScyllaDB", "Tháng 9/2015: một Cassandra viết lại bằng C++ trên Seastar, tương thích CQL và định dạng SSTable, mã nguồn mở theo AGPL."],
      ["2016", "scylla", "ScyllaDB 1.0", "Bản sẵn sàng cho production đầu tiên. Công ty đổi tên thành ScyllaDB."],
      ["2019", "scylla", "Row-level repair", "Bản 3.1 thay repair dựa trên cây Merkle bằng repair theo từng hàng: chỉ gửi đúng những hàng khác nhau giữa các replica."],
      ["2020", "scylla", "Alternator", "Bản 4.0 đưa API tương thích DynamoDB (Alternator) vào bản chính thức: ứng dụng DynamoDB có thể chạy trên ScyllaDB."],
      ["2021", "cass", "Cassandra 4.0", "Bản lớn tập trung vào độ ổn định, mặc định 16 vnode mỗi node với thuật toán cấp token chia đều."],
      ["2023", "scylla", "Raft cho schema", "Dòng 5.x đưa thuật toán đồng thuận Raft vào quản lý schema: các thay đổi DDL đồng thời không còn làm cluster mâu thuẫn."],
      ["2024", "cass", "Cassandra 5.0", "Thêm chỉ mục SAI, memtable và SSTable dạng trie, Unified Compaction Strategy và tìm kiếm vector."],
      ["2024", "scylla", "ScyllaDB 6.0: tablets", "Topology quản lý bằng Raft, cho phép thêm nhiều node đồng thời. Tablets chia mỗi bảng thành các mảnh có thể di chuyển và cân bằng tải tự động."],
      ["2025", "scylla", "Gộp bản, đổi giấy phép", "Bản 6.2 là bản mã nguồn mở cuối cùng. Từ dòng 2025.1, một bản duy nhất được phát hành theo giấy phép source-available, gộp cả các tính năng trước đây của bản Enterprise."],
    ], 7);

/* ==========================================================
   1. Siêu thị: chạy khắp nơi vs đi thẳng
   ========================================================== */
(()=>{
  const box=$('w_market'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box), cap=el('div',{className:'readout'},box);
  let mode=0,t=0;
  seg(ctl,[[0,'❌ Chạy khắp siêu thị'],[1,'✅ Biết địa chỉ: đi thẳng']],0,v=>{mode=v;t=0;});
  const KHO=['Kho A','Kho B','Kho C'],BASE=[1,11,21];
  const SH=[];KHO.forEach((n,k)=>{for(let i=0;i<8;i++)SH.push({k,num:BASE[k]+i,x:212+k*182+(i%2)*80,y:62+Math.floor(i/2)*48});});
  const TG=SH.findIndex(s=>s.num===17), C=s=>[s.x+36,s.y+19], START=[100,236];
  const P0=[START,...SH.slice(0,TG+1).map(C)], P1=[START,[212+182+78,40],C(SH[TG])];
  const DUR=[.42,.8];
  const draw=()=>{g.clear();
    const P=mode?P1:P0,d=DUR[mode],T=(P.length-1)*d,tt=Math.min(t,T),i=Math.min(P.length-2,Math.floor(tt/d)),f=ease(Math.min(1,(tt-i*d)/d));
    const pos=lerpP(P[i],P[i+1],f),found=t>=T;
    const opened=mode?(found?1:0):Math.min(TG+1,Math.floor(tt/d+1e-9));
    KHO.forEach((n,k)=>{const x=204+k*182;rrect(g,x,28,170,244,12,TC('#fbfaf7'),css('--line'),1.2);text(g,'🏬 '+n,x+85,44,css('--muted'),'center',12,true);});
    SH.forEach((s,j)=>{const isT=j===TG,chk=!mode&&j<opened&&!isT,hit=isT&&found;
      rrect(g,s.x,s.y,72,38,7,hit?TC('#ecf7f1'):chk?TC('#f1efea'):TC('#fff'),hit?css('--green'):css('--line'),hit?2:1);
      text(g,'Kệ '+s.num,s.x+8,s.y+11,css('--muted'),'left',11,true);
      if(chk)text(g,'✗ đã tìm',s.x+8,s.y+27,css('--red'),'left',11);
      if(isT)for(let o=0;o<4;o++)rrect(g,s.x+8+o*15,s.y+22,12,11,2,o===3&&hit?css('--orange'):TC('#f1efea'));});
    for(let k=0;k<=i;k++){const b=k<i?P[k+1]:pos;line(g,P[k],b,mode?css('--green'):css('--red'),1.4,[4,4]);}
    text(g,'🧑',40,236,null,'center',26);text(g,'"Cho em 1 chai Coca"',96,276,css('--ink'),'center',12,true);
    if(mode){rrect(g,14,64,176,112,10,TC('#eef4fc'),TC('#bcd5f3'),1.2);text(g,'📋 Sổ địa chỉ',26,82,css('--accent'),'left',12,true);
      ['Coca','→ Kho B','→ Kệ 17','→ Ô 4'].forEach((s,j)=>text(g,s,30+j*10,104+j*18,css('--ink'),'left',12.5,j===0));}
    else{rrect(g,14,64,176,112,10,TC('#fdeeee'),css('--line'),1.2);text(g,'❓ Coca ở đâu?',26,82,css('--red'),'left',12,true);
      text(g,'Không có địa chỉ,',26,108,css('--ink'),'left',12);text(g,'phải mở lần lượt',26,128,css('--ink'),'left',12);text(g,'từng kệ để tìm.',26,148,css('--ink'),'left',12);}
    circle(g,pos,12,css('--accent'),TC('#fff'),2);text(g,found?'🥤':'🏃',pos[0],pos[1],null,'center',13);
    text(g,'Số kệ đã mở: '+opened,W-14,14,mode?css('--green'):css('--red'),'right',12.5,true);
    setHTML(cap,mode?`Có sổ địa chỉ <b>Coca → Kho B → Kệ 17 → Ô 4</b>: nhân viên đi thẳng, chỉ mở <b>${opened||1}</b> kệ${found?' và lấy được 🥤 ngay':''}. Đây là cách ScyllaDB làm khi query có <b>partition key</b>.`
      :`Không có địa chỉ: nhân viên mở lần lượt từng kệ. Đã mở <b>${opened}</b> kệ${found?', tới kệ 17 mới thấy 🥤':'…'} Siêu thị càng lớn càng chậm. Giống query <b>không</b> có partition key: phải quét cả cluster.`);
  };
  animLoop(box,dt=>{t+=dt;const P=mode?P1:P0;if(t>(P.length-1)*DUR[mode]+2.2)t=0;draw();});draw();
})();

/* ==========================================================
   2. Mapping MongoDB → ScyllaDB
   ========================================================== */
(()=>{
  const box=$('w_map'),wrap=el('div',{className:'dgrid'},box);
  const L=el('div',{},wrap),R=el('div',{},wrap),cap=el('div',{className:'readout'},box);
  el('div',{className:'lbl',textContent:'🍃 MongoDB'},L);el('div',{className:'lbl',textContent:'🐙 ScyllaDB'},R);
  const M=[
    ['database: app','keyspace: app','<b>database → keyspace</b>. Keyspace còn mang cấu hình replication: mỗi dữ liệu lưu mấy bản.'],
    ['collection: user_events','table: user_events','<b>collection → table</b>. Nhưng table phải <code>CREATE TABLE</code> với đủ cột và kiểu <b>trước</b> khi ghi.'],
    ['document { … } (JSON)','row: các cột có kiểu','<b>document → row</b>. Row không phải JSON tự do: chỉ có các cột đã khai báo.'],
    ['_id: "u123"','PRIMARY KEY ((user_id), ts)','<b>_id ≈ partition key + clustering key</b>. <code>user_id</code> chọn partition (node), <code>ts</code> phân biệt và sắp các sự kiện của cùng user. Một user có nhiều row.'],
    ['type: "login", ip: "1.2.3.4"','type text, ip text','<b>field → column</b>. Mỗi column có kiểu cố định.'],
    ['device: { os: "iOS", ver: 17 }','UDT / map<text,text> (hạn chế)','<b>nested object → UDT hoặc map</b>. Query sâu vào bên trong JSON gần như không có.'],
    ['find({ ip: "1.2.3.4" }) + index','❌ WHERE phải có partition key','MongoDB lọc theo field bất kỳ, thêm index là nhanh. ScyllaDB: không ad-hoc query, không aggregation pipeline, không JOIN.']];
  const ls=[],rs=[];
  M.forEach((m,i)=>{const a=el('div',{className:'doc',textContent:m[0]},L),b=el('div',{className:'doc',textContent:m[1]},R);ls.push(a);rs.push(b);
    const on=()=>{ls.forEach((x,j)=>x.classList.toggle('on',j===i));rs.forEach((x,j)=>x.classList.toggle('on',j===i));cap.innerHTML=m[2];};
    a.onclick=on;b.onclick=on;});
  cap.innerHTML='Bấm vào một dòng bên trái hoặc bên phải.';
})();

/* ==========================================================
   3. profile_id → hash → token → node → shard
   ========================================================== */
(()=>{
  const box=$('w_token'),W=760,H=320,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  const lab=el('label',{},ctl);el('span',{textContent:'profile_id ='},lab);
  const inp=el('input',{type:'text',value:'user_123',className:'btn'},lab);inp.style.fontWeight='400';inp.style.width='130px';
  const go=el('button',{className:'btn primary',textContent:'🔎 Tìm'},ctl);
  ['An','Bình','Chi','user_123'].forEach(n=>el('button',{className:'btn',textContent:n,onclick:()=>{inp.value=n;run();}},ctl));
  const cap=el('div',{className:'readout'},box);
  const NN=6,NS=4,CX=440,CY=162,R=112;
  const hash=s=>{let h=2166136261;for(const ch of s){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}return h;};
  let pid,h,tok,node,shard,t=0;
  function run(){pid=(inp.value.trim()||'user_123').slice(0,16);h=hash(pid);tok=h%1000;node=Math.floor(tok*NN/1000);shard=tok%NS;t=0;}
  go.onclick=run;inp.onkeydown=e=>{if(e.key==='Enter')run();};
  const ang=v=>-Math.PI/2+v/1000*Math.PI*2,pt=(v,r)=>[CX+Math.cos(ang(v))*r,CY+Math.sin(ang(v))*r];
  function draw(){g.clear();
    const S=[['profile_id',`'${pid}'`],['hash()',String(h)],['token',tok+'  (0–999)'],['node','Node '+(node+1)],['shard',`shard ${shard} (core ${shard})`],['partition','📦 '+pid]];
    const k=Math.min(S.length,Math.floor(t/.6)+1);
    S.forEach(([a,b],i)=>{const y=14+i*49,on=i<k;
      rrect(g,16,y,232,38,9,on?(i===k-1?TC('#eef4fc'):TC('#fff')):TC('#f8f7f3'),on?css('--accent'):css('--faint'),on?1.5:1);
      text(g,a,28,y+19,css('--muted'),'left',11.5,true);text(g,on?b:'…',104,y+19,on?css('--ink'):css('--muted'),'left',12.5,true);
      if(i<S.length-1)arrow(g,[132,y+39],[132,y+48],css('--line'),1.2,null,5);});
    circle(g,[CX,CY],R,css('--faint'),null,2);
    text(g,'Vòng token',CX,CY-8,css('--muted'),'center',12,true);text(g,'mỗi node giữ 1 dải',CX,CY+10,css('--muted'),'center',11);
    for(let i=0;i<NN;i++){const a0=i*1000/NN,a1=(i+1)*1000/NN,own=k>=4&&i===node;
      g.globalAlpha=own?1:.4;g.strokeStyle=own?css('--accent'):K(i);g.lineWidth=own?9:6;g.beginPath();g.arc(CX,CY,R,ang(a0)+.04,ang(a1)-.04);g.stroke();g.globalAlpha=1;
      const p=pt((a0+a1)/2,R);circle(g,p,19,own?css('--accent'):css('--line'),own?TC('#eef4fc'):TC('#fff'),own?2.5:1.3);text(g,'N'+(i+1),p[0],p[1],css('--ink'),'center',12,true);}
    if(k>=3){const p=pt(tok,R-30),q=pt(tok,R-6);line(g,p,q,css('--orange'),2);circle(g,p,6,TC('#fff'),css('--orange'),2);
      const lp=pt(tok,R-52);text(g,'token '+tok,lp[0],lp[1],css('--orange'),'center',11.5,true);}
    const nx=610,ny=40;rrect(g,nx,ny,138,236,12,TC('#fbfaf7'),k>=4?css('--accent'):css('--line'),1.3);
    text(g,k>=4?'🖥️ Node '+(node+1):'🖥️ Node ?',nx+69,ny+18,css('--ink'),'center',13,true);
    for(let s=0;s<NS;s++){const y=ny+38+s*48,on=k>=5&&s===shard;
      rrect(g,nx+10,y,118,40,8,on?TC('#fff7ef'):TC('#fff'),on?css('--orange'):css('--faint'),on?2:1);
      text(g,`Core ${s} · shard ${s}`,nx+18,y+13,css('--muted'),'left',11,true);
      if(on)text(g,k>=6?'📦 '+pid:'…',nx+18,y+29,css('--ink'),'left',11.5,true);}
    if(k>=4){const p=pt((node+.5)*1000/NN,R);line(g,[p[0]+19,p[1]],[nx,ny+118],css('--accent'),1.3,[4,4]);}
    setHTML(cap,k>=6?`<code>'${pid}'</code> → hash → token <b>${tok}</b> → nằm trong dải của <b>Node ${node+1}</b> → <b>shard ${shard}</b> (core ${shard}) → đọc partition. Không phải hỏi ${NN-1} node còn lại.`
      :'Đang tính địa chỉ…');
  }
  run();animLoop(box,dt=>{t+=dt;draw();});draw();
})();

/* ==========================================================
   4. Clustering key: bên trong partition
   ========================================================== */
(()=>{
  const box=$('w_cluster'),W=760,H=330,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  let q='all';
  seg(ctl,[['all','Tất cả'],['lim','LIMIT 3'],['range','created_at ≥ 09-20'],['bad',"title = 'Up'"]],'all',v=>{q=v;draw();});
  const add=el('button',{className:'btn',textContent:'➕ An bookmark thêm phim'},ctl);
  const rs=el('button',{className:'btn',textContent:'↺'},ctl);
  const cap=el('div',{className:'readout'},box);
  const INIT=[['2026-09-24 17:30','movie_123','Harry Potter'],['2026-09-23 20:10','movie_456','Avengers'],['2026-09-20 11:00','movie_789','Iron Man'],['2026-09-15 09:12','movie_321','Toy Story'],['2026-09-02 22:40','movie_654','Up']];
  const POOL=[['2026-09-21 08:05','movie_901','Coco'],['2026-09-25 21:30','movie_902','Frozen'],['2026-09-10 19:45','movie_903','Dune']];
  let rows,np,last=null;
  const reset=()=>{rows=INIT.slice();np=0;last=null;};
  add.onclick=()=>{if(np<POOL.length){last=POOL[np++];rows.push(last);rows.sort((a,b)=>a[0]<b[0]?1:a[0]>b[0]?-1:0);draw();}};
  rs.onclick=()=>{reset();draw();};
  const CQL={all:"SELECT * FROM bookmarks WHERE profile_id = 'An';",lim:"SELECT * FROM bookmarks WHERE profile_id = 'An' LIMIT 3;",
    range:"SELECT * FROM bookmarks WHERE profile_id = 'An' AND created_at >= '2026-09-20';",bad:"SELECT * FROM bookmarks WHERE profile_id = 'An' AND title = 'Up' ALLOW FILTERING;"};
  function draw(){g.clear();
    const sel=rows.map((r,i)=>q==='all'||q==='bad'||(q==='lim'&&i<3)||(q==='range'&&r[0]>='2026-09-20'));
    [['Tủ 001','An'],['Tủ 002','Bình'],['Tủ 003','Chi']].forEach(([a,b],i)=>{const y=34+i*94,on=i===0;
      rrect(g,16,y,150,76,10,on?TC('#eef4fc'):TC('#f8f7f3'),on?css('--accent'):css('--line'),on?2:1);
      text(g,'🗄️ '+a,30,y+24,css('--muted'),'left',12,true);text(g,b,30,y+50,css('--ink'),'left',15,true);
      text(g,'partition',150,y+50,css('--muted'),'right',11);});
    arrow(g,[166,72],[206,72],css('--accent'),2);
    rrect(g,210,14,536,306,12,TC('#fff'),css('--accent'),1.5);
    text(g,"Partition: profile_id = 'An'",224,32,css('--accent'),'left',12.5,true);
    const X=[226,404,540];['created_at ↓ (clustering)','item_id (clustering)','title'].forEach((s,i)=>text(g,s,X[i],56,css('--muted'),'left',11.5,true));
    line(g,[220,68],[736,68],css('--faint'),1);
    rows.forEach((r,i)=>{const y=74+i*30,s=sel[i],m=q==='bad'&&r[2]==='Up',nw=r===last;
      const fill=q==='bad'?(m?TC('#ecf7f1'):TC('#fdeeee')):s?TC('#eef4fc'):TC('#fff');
      rrect(g,220,y,504,26,6,fill,nw?css('--orange'):s?(q==='bad'?(m?css('--green'):css('--red')):css('--accent')):css('--faint'),nw?2:1);
      text(g,r[0],X[0],y+13,css('--ink'),'left',12.5,true);text(g,r[1],X[1],y+13,css('--muted'),'left',12);text(g,r[2],X[2],y+13,css('--ink'),'left',12.5);
      if(nw)text(g,'mới thêm',716,y+13,css('--orange'),'right',11,true);});
    const idx=sel.map((s,i)=>s?i:-1).filter(i=>i>=0);
    if(idx.length&&q!=='bad'){const a=74+idx[0]*30,b=74+idx[idx.length-1]*30+26;line(g,[732,a],[732,b],css('--accent'),3);}
    const n=idx.length;
    setHTML(cap,`<code>${CQL[q]}</code><br>`+(q==='bad'
      ?`<span class="muted"><code>title</code> không phải key: phải đọc <b>hết ${rows.length} row</b> trong partition rồi mới lọc ra 1 (đỏ = đọc bỏ). Không có profile_id còn tệ hơn: quét mọi partition trên mọi node.</span>`
      :`<span class="muted">Đọc <b>${n}</b> row nằm <b>liền nhau</b> (vạch xanh bên phải), vì row đã xếp sẵn theo <code>created_at DESC</code>. Thêm bookmark: row tự vào đúng chỗ theo thời gian, không cần sắp lại khi đọc.</span>`));
  }
  reset();draw();RD.push(draw);
})();

/* ==========================================================
   5. Một sự kiện, hai bảng
   ========================================================== */
(()=>{
  const box=$('w_qtable'),W=760,H=320,[cv,g]=makeCanvas(box,W,H);
  const T1={name:'watch_history_by_profile',key:'profile_id',x:16,parts:[['An',['Up','Coco']],['Bình',['Dune','Up']],['Chi',['Coco']]],add:[0,'Dune']};
  const T2={name:'watch_history_by_movie',key:'movie_id',x:396,parts:[['Up',['An','Bình']],['Coco',['An','Chi']],['Dune',['Bình']]],add:[2,'An']};
  const STEPS=[
    'Một <b>sự kiện xem</b> mới: An xem Dune lúc 20:10. Hệ thống có 2 câu hỏi quan trọng: "An đã xem gì?" và "Ai đã xem Dune?".',
    'Ghi vào <code>watch_history_by_profile</code>, partition <b>An</b>. Bảng này trả lời "An đã xem gì?".',
    'Ghi <b>thêm một lần nữa</b> vào <code>watch_history_by_movie</code>, partition <b>Dune</b>. Cùng một sự kiện lưu 2 nơi: <b>duplicate có chủ đích</b>.',
    "Query <code>WHERE profile_id = 'An'</code> → hash → đi thẳng partition An của bảng 1. Nhanh.",
    "Query <code>WHERE movie_id = 'Dune'</code> → đi thẳng partition Dune của bảng 2. Cũng nhanh, vì có bảng làm riêng cho câu này.",
    "Nếu <b>chỉ có bảng 1</b>: hỏi \"ai xem Dune?\" thì <code>movie_id</code> không phải partition key → phải mở <b>mọi</b> partition trên mọi node. CQL từ chối, trừ khi ép bằng <code>ALLOW FILTERING</code>."];
  function drawT(T,s,hi,scan,gone){
    const y0=104;g.globalAlpha=gone?.25:1;
    rrect(g,T.x,y0,348,206,12,TC('#fbfaf7'),css('--line'),1.3);
    text(g,'📋 '+T.name,T.x+12,y0+18,css('--ink'),'left',12.5,true);
    text(g,`PRIMARY KEY ((${T.key}), watched_at)`,T.x+12,y0+38,css('--muted'),'left',11);
    T.parts.forEach(([p,items],j)=>{const y=y0+52+j*50,on=hi===j,sc=scan;
      rrect(g,T.x+10,y,328,42,8,on?TC('#eef4fc'):sc?TC('#fdeeee'):TC('#fff'),on?css('--accent'):sc?css('--red'):css('--faint'),on||sc?2:1);
      text(g,'📦 '+p,T.x+22,y+21,css('--ink'),'left',12.5,true);
      const its=items.slice();const isNew=s>=(T===T1?1:2)&&T.add[0]===j;if(isNew)its.push(T.add[1]);
      its.forEach((it,m)=>{const x=T.x+100+m*62,nw=isNew&&m===its.length-1;rrect(g,x,y+10,56,22,6,nw?TC('#ecf7f1'):TC('#f1efea'),nw?css('--green'):null,1.5);text(g,it,x+28,y+21,css('--ink'),'center',11.5,nw);});
      if(sc)text(g,'🔍',T.x+326,y+21,null,'right',12);});
    if(gone){g.globalAlpha=1;text(g,'❌ chưa có bảng này',T.x+174,y0+110,css('--red'),'center',14,true);}
    g.globalAlpha=1;
  }
  player(box,STEPS.length,i=>{g.clear();
    rrect(g,290,10,180,54,10,TC('#fff7ef'),css('--orange'),1.5);text(g,'🎬 Sự kiện xem',380,28,css('--ink'),'center',12.5,true);text(g,'An xem Dune · 20:10',380,47,css('--muted'),'center',11.5);
    if(i===1||i===2){const tx=i===1?T1.x+174:T2.x+174;arrow(g,[380,64],[tx,100],css('--green'),2);text(g,i===1?'ghi lần 1':'ghi lần 2',(380+tx)/2+(i===1?-48:48),78,css('--green'),'center',11.5,true);}
    if(i>=3){const qs=i===3?"WHERE profile_id = 'An'":"WHERE movie_id = 'Dune'";const ok=i<5;
      rrect(g,i===3?16:396,70,i===3?220:240,28,8,ok?TC('#eef4fc'):TC('#fdeeee'),ok?css('--accent'):css('--red'),1.3);
      text(g,'🔎 '+qs,(i===3?16:396)+10,84,ok?css('--accent'):css('--red'),'left',11.5,true);}
    drawT(T1,i,i===3?0:-1,i===5,false);
    drawT(T2,i,i===4?2:-1,false,i===5);
    return STEPS[i];},1800);
})();

/* ==========================================================
   6a. Shard-per-core vs tranh khóa
   ========================================================== */
(()=>{
  const box=$('w_shard'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const NC=4,WORK=.45,LOCKX=.15,RATE=5;
  let mode=0,cores,Q,QS,lockBy,acc,rate,tp,tick;
  const reset=()=>{cores=[...Array(NC)].map(()=>({st:'idle',job:null,left:0,tot:1}));Q=[];QS=[[],[],[],[]];lockBy=-1;acc=0;rate=0;tp=0;tick=0;};
  seg(ctl,[[0,'💥 Chung một kho, tranh khóa'],[1,'🧠 Mỗi core một shard']],0,v=>{mode=v;reset();});
  reset();
  const CY=i=>44+i*66;
  function step(dt){
    acc+=dt*RATE;while(acc>=1){acc-=1;const j={k:Math.floor(Math.random()*NC)};if(mode)QS[j.k].push(j);else Q.push(j);}
    if(Q.length>40)Q.length=40;
    cores.forEach(c=>{if(c.st==='work'){c.left-=dt;if(c.left<=0){c.st='idle';c.job=null;tp++;if(!mode)lockBy=-1;}}});
    cores.forEach((c,i)=>{if(c.st!=='idle')return;const q=mode?QS[i]:Q;if(q.length){c.job=q.shift();if(mode){c.st='work';c.left=c.tot=WORK;}else c.st='wait';}});
    if(!mode&&lockBy<0){const w=cores.map((c,i)=>c.st==='wait'?i:-1).filter(i=>i>=0);
      if(w.length){lockBy=w[Math.floor(Math.random()*w.length)];const c=cores[lockBy];c.st='work';c.left=c.tot=WORK+LOCKX;}}
    tick+=dt;if(tick>=1){rate=rate?rate*.5+tp/tick*.5:tp/tick;tp=0;tick=0;}
    draw();
  }
  function dots(list,x,y){list.slice(0,10).forEach((j,n)=>circle(g,[x-n*14,y],5.5,null,K(j.k)));if(list.length>10)text(g,'+'+(list.length-10),x-148,y,css('--red'),'right',11.5,true);}
  function draw(){g.clear();
    text(g,'📥 Requests',16,16,css('--muted'),'left',12,true);
    if(mode)for(let i=0;i<NC;i++)dots(QS[i],200,CY(i));else dots(Q,200,150);
    cores.forEach((c,i)=>{const y=CY(i),x=236;
      if(!mode)line(g,[208,150],[x,y],css('--faint'),1);else line(g,[208,y],[x,y],css('--faint'),1);
      rrect(g,x,y-24,132,48,10,TC('#fff'),c.st==='work'?css('--accent'):c.st==='wait'?css('--red'):css('--line'),c.st==='idle'?1.2:2);
      text(g,'⚙️ Core '+i,x+10,y-10,css('--ink'),'left',12.5,true);
      text(g,c.st==='work'?'🔨 đang làm':c.st==='wait'?'⏳ chờ khóa':'· rảnh',x+10,y+9,c.st==='wait'?css('--red'):css('--muted'),'left',11.5);
      if(c.job)circle(g,[x+118,y-10],6,null,K(c.job.k));
      if(c.st==='work'){rrect(g,x+10,y+17,112,4,2,TC('#f1efea'));rrect(g,x+10,y+17,112*(1-c.left/c.tot),4,2,css('--accent'));}
      if(mode){const sx=520;line(g,[x+132,y],[sx,y],c.st==='work'?css('--accent'):css('--line'),c.st==='work'?2:1);
        rrect(g,sx,y-24,226,48,10,TC('#fbfaf7'),K(i),1.5);text(g,'📦 Shard '+i,sx+12,y-8,css('--ink'),'left',12.5,true);text(g,'chỉ Core '+i+' đụng vào, không cần khóa',sx+12,y+10,css('--muted'),'left',11);}
      else line(g,[x+132,y],[520,150],c.st==='work'?css('--accent'):c.st==='wait'?css('--red'):css('--line'),c.st==='work'?2.2:1,c.st==='wait'?[4,4]:null);});
    if(!mode){rrect(g,520,92,226,116,12,TC('#fbfaf7'),css('--line'),1.5);text(g,'📦 Dữ liệu chung',633,118,css('--ink'),'center',13.5,true);
      text(g,lockBy>=0?'🔒 khóa đang ở Core '+lockBy:'🔓 khóa rảnh',633,146,lockBy>=0?css('--red'):css('--green'),'center',12,true);
      text(g,'mỗi lúc chỉ 1 core được vào',633,174,css('--muted'),'center',11);}
    const ql=mode?QS.reduce((s,q)=>s+q.length,0):Q.length;
    setHTML(cap,`Xử lý ≈ <b>${rate.toFixed(1)}</b> request/giây (đến ${RATE}/giây) · đang chờ: <b>${ql}</b>${!mode&&ql>=40?'+ (quá tải)':''}<br><span class="muted">`+
      (mode?'Mỗi core có hàng đợi và shard riêng, 4 core chạy song song thật sự. Không lock, không tranh nhau, hàng đợi luôn ngắn.'
           :'4 core nhưng chỉ 1 core được cầm khóa vào kho chung; 3 core còn lại đứng chờ (đỏ). Thêm chi phí giành khóa + chuyển ngữ cảnh → hàng đợi dài dần.')+'</span>');
  }
  animLoop(box,step);draw();
})();

/* ==========================================================
   6b. Async I/O: một core, ba khách
   ========================================================== */
(()=>{
  const box=$('w_async'),W=760,H=280,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let mode=0;
  seg(ctl,[[0,'😐 Đồng bộ: đứng chờ'],[1,'⚡ Bất đồng bộ (Seastar)']],0,v=>{mode=v;draw();});
  const X0=110,U=42,NM=['A','B','C'];
  const PLAN=[
    {cpu:[[0,0,1],[0,4,5],[1,5,6],[1,9,10],[2,10,11],[2,14,15]],io:[[0,1,4],[1,6,9],[2,11,14]],end:15},
    {cpu:[[0,0,1],[1,1,2],[2,2,3],[0,4,5],[1,5,6],[2,6,7]],io:[[0,1,4],[1,2,5],[2,3,6]],end:7}];
  const xu=u=>X0+u*U;
  function draw(){g.clear();const P=PLAN[mode];
    text(g,'🧠 CPU core',16,58,css('--ink'),'left',12.5,true);
    rrect(g,X0,38,15*U,40,8,TC('#f8f7f3'),css('--faint'));
    if(!mode)for(let u=0;u<15;u++)if(!P.cpu.some(c=>u>=c[1]&&u<c[2]))text(g,'😐',xu(u)+U/2,58,null,'center',12);
    P.cpu.forEach(([k,a,b])=>{rrect(g,xu(a)+1,40,(b-a)*U-2,36,6,K(k));text(g,NM[k],xu(a)+U/2,58,TC('#fff'),'center',13,true);});
    text(g,'💾 Disk / Network',16,118,css('--ink'),'left',12.5,true);
    P.io.forEach(([k,a,b])=>{const y=104+k*34;rrect(g,xu(a)+1,y,(b-a)*U-2,26,6,rgba(K(k),.2),K(k),1.3);text(g,'chờ I/O của '+NM[k],xu(a)+8,y+13,css('--ink'),'left',11.5);});
    line(g,[X0,222],[X0+15*U,222],css('--line'),1);
    for(let u=0;u<=15;u++){line(g,[xu(u),218],[xu(u),226],css('--line'),1);text(g,String(u),xu(u),238,css('--muted'),'center',11);}
    line(g,[xu(P.end),30],[xu(P.end),228],mode?css('--green'):css('--red'),2,[5,4]);
    text(g,'xong cả 3: '+P.end+' đơn vị',xu(P.end)+(mode?6:-6),262,mode?css('--green'):css('--red'),mode?'left':'right',12.5,true);
    const busy=P.cpu.length;
    setHTML(cap,mode?`Gửi yêu cầu I/O của A xong, core chuyển ngay sang B, rồi C. Khi dữ liệu của A về thì quay lại A. Xong cả 3 trong <b>7</b> đơn vị, CPU bận <b>${busy}/7 ≈ ${Math.round(busy/7*100)}%</b>.`
      :`Core gửi I/O rồi <b>ngồi chờ</b> (😐) mới phục vụ khách sau. Xong cả 3 mất <b>15</b> đơn vị, CPU chỉ bận <b>${busy}/15 = ${Math.round(busy/15*100)}%</b> thời gian.`);
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   7. Replication & scale ngang
   ========================================================== */
(()=>{
  const box=$('w_repl'),W=760,H=320,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const sn=slider(ctl,'Số node',3,8,1,6),rf=slider(ctl,'RF',1,3,1,3);
  const dead=new Set();let sel=0;
  el('button',{className:'btn',textContent:'↺ Hồi sinh tất cả',onclick:()=>{dead.clear();draw();}},ctl);
  sn.addEventListener('input',()=>{dead.clear();draw();});rf.addEventListener('input',()=>draw());
  const USERS=['An','Bình','Chi','Dung','Hà','Khoa','Lan','Minh','Nam','Oanh','Phúc','Quân'];
  const TOK=USERS.map((u,i)=>Math.round(((i*5)%12)*1000/12+40));
  const CX=170,CY=162,R=118;
  const ang=v=>-Math.PI/2+v/1000*Math.PI*2,pt=(v,r)=>[CX+Math.cos(ang(v))*r,CY+Math.sin(ang(v))*r];
  const N=()=>+sn.value,RF=()=>Math.min(+rf.value,N());
  const owner=v=>Math.ceil(v*N()/1000)%N();
  const reps=v=>{const o=owner(v);return [...Array(RF())].map((_,j)=>(o+j)%N());};
  cv.onclick=e=>{const p=cv.pos(e),n=N();
    for(let j=0;j<n;j++){const q=pt(j*1000/n,R);if(Math.hypot(p[0]-q[0],p[1]-q[1])<24){dead.has(j)?dead.delete(j):dead.add(j);draw();return;}}
    TOK.forEach((v,i)=>{const q=pt(v,R-36);if(Math.hypot(p[0]-q[0],p[1]-q[1])<11){sel=i;draw();}});};
  function draw(){g.clear();const n=N();
    circle(g,[CX,CY],R,css('--faint'),null,2);
    const rs=reps(TOK[sel]);
    rs.forEach(j=>{const a=pt(TOK[sel],R-36),b=pt(j*1000/n,R);line(g,a,b,dead.has(j)?css('--red'):css('--accent'),1.6,dead.has(j)?[4,4]:null);});
    TOK.forEach((v,i)=>{const p=pt(v,R-36),alive=reps(v).some(j=>!dead.has(j)),o=owner(v);
      circle(g,p,i===sel?8:6,i===sel?css('--ink'):null,alive?K(o):css('--red'),2);
      const lp=pt(v,R-58);text(g,USERS[i],lp[0],lp[1],alive?css('--muted'):css('--red'),'center',11,i===sel);});
    for(let j=0;j<n;j++){const p=pt(j*1000/n,R),d=dead.has(j);
      circle(g,p,21,d?css('--red'):K(j),d?TC('#fdeeee'):TC('#fff'),2.2);text(g,d?'💀':'N'+(j+1),p[0],p[1],css('--ink'),'center',12,true);}
    const load=[...Array(n)].map(()=>0);TOK.forEach(v=>reps(v).forEach(j=>load[j]++));
    const ok=TOK.filter(v=>reps(v).some(j=>!dead.has(j))).length;
    const X=346;
    text(g,`📦 Partition "${USERS[sel]}" có ${rs.length} bản:`,X,22,css('--ink'),'left',13,true);
    rs.forEach((j,m)=>{const x=X+m*112;rrect(g,x,36,104,30,8,dead.has(j)?TC('#fdeeee'):TC('#ecf7f1'),dead.has(j)?css('--red'):css('--green'),1.3);
      text(g,'Node '+(j+1)+(dead.has(j)?' 💀':' ✅'),x+52,51,css('--ink'),'center',12,true);});
    text(g,'Số bản mỗi node giữ (tải):',X,92,css('--muted'),'left',12,true);
    const mx=Math.max(...load,1),BH=Math.min(22,170/n);
    load.forEach((l,j)=>{const y=106+j*BH;text(g,'N'+(j+1),X,y+BH/2-1,dead.has(j)?css('--red'):css('--ink'),'left',11.5,true);
      rrect(g,X+34,y+2,300*l/mx,BH-6,4,dead.has(j)?TC('#fde3e3'):K(j));text(g,String(l),X+40+300*l/mx,y+BH/2-1,css('--muted'),'left',11);});
    text(g,`Đọc được: ${ok}/12 partition`,X,300,ok===12?css('--green'):css('--red'),'left',13,true);
    const al=rs.filter(j=>!dead.has(j)).length;
    setHTML(cap,`Partition <b>${USERS[sel]}</b> nằm ở ${rs.map(j=>'Node '+(j+1)).join(', ')}: còn <b>${al}</b> bản sống → ${al?'vẫn đọc/ghi được ✅':'<b>mất dữ liệu</b> ❌'}. `+
      `${n} node, RF=${RF()}: mỗi node giữ trung bình ${(12*RF()/n).toFixed(1)} bản. Thêm node thì mỗi node gánh ít hơn (scale ngang); tăng RF thì chịu được nhiều node chết hơn.`);
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   8. LSM: memtable, commitlog, SSTable, compaction
   ========================================================== */
(()=>{
  const box=$('w_lsm'),W=760,H=310,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const NAMES=['An','Bình','Chi','Dung','Hà'];
  let mem,log,ss,ver,sid,msg,hl=-1;
  const reset=()=>{mem=[];log=[];ss=[];ver=0;sid=0;hl=-1;msg='Bấm <b>✍️ Ghi</b> vài lần.';};
  const flush=auto=>{if(!mem.length){msg='Memtable đang trống, chưa có gì để flush.';return;}
    ss.unshift({id:++sid,rows:mem.slice()});mem=[];log=[];hl=0;
    msg=(auto?'Memtable đầy → <b>tự flush</b>. ':'')+`Memtable (đã sắp theo key) được ghi thành <b>SSTable #${sid}</b>. SSTable là file <b>bất biến</b>: không bao giờ sửa, chỉ tạo mới. Phần commitlog tương ứng được bỏ.`;};
  el('button',{className:'btn primary',textContent:'✍️ Ghi 1 bản ghi',onclick:()=>{
    const k=NAMES[Math.floor(Math.random()*NAMES.length)];ver++;const r={k,v:ver};log.push(r);
    const i=mem.findIndex(x=>x.k===k);if(i>=0)mem[i]=r;else mem.push(r);mem.sort((a,b)=>a.k.localeCompare(b.k));hl=-1;
    msg=`Ghi <b>${k} = v${ver}</b>: nối đuôi commitlog (disk, ghi tuần tự) + cập nhật memtable (RAM) → trả <b>OK</b> ngay. Không phải tìm và sửa chỗ cũ trên disk.`;
    if(log.length>=8)flush(true);draw();}},ctl);
  el('button',{className:'btn',textContent:'💾 Flush',onclick:()=>{flush(false);draw();}},ctl);
  el('button',{className:'btn',textContent:'🧹 Compaction',onclick:()=>{
    if(ss.length<2){msg='Cần ít nhất 2 SSTable để gộp.';draw();return;}
    const tot=ss.reduce((s,t)=>s+t.rows.length,0),m=new Map();ss.forEach(t=>t.rows.forEach(r=>{if(!m.has(r.k)||m.get(r.k).v<r.v)m.set(r.k,r);}));
    const rows=[...m.values()].sort((a,b)=>a.k.localeCompare(b.k)),n=ss.length;ss=[{id:++sid,rows,comp:true}];hl=0;
    msg=`Gộp <b>${n}</b> SSTable (${tot} dòng) → <b>1</b> SSTable ${rows.length} dòng: mỗi key chỉ giữ bản mới nhất, bản cũ bị bỏ. Đọc về sau chỉ phải xem ít file hơn.`;draw();}},ctl);
  el('button',{className:'btn',textContent:'↺',onclick:()=>{reset();draw();}},ctl);
  function draw(){g.clear();
    rrect(g,16,118,100,60,10,TC('#fff'),css('--line'),1.3);text(g,'👩‍💻 Client',66,148,css('--ink'),'center',13,true);
    arrow(g,[116,138],[150,80],css('--accent'),1.6);arrow(g,[116,160],[150,214],css('--accent'),1.6);
    rrect(g,150,12,272,134,12,TC('#eef4fc'),TC('#bcd5f3'),1.3);text(g,'🧠 RAM · Memtable (sắp theo key)',162,30,css('--accent'),'left',12,true);
    mem.forEach((r,i)=>{const y=44+i*19;rrect(g,166,y,120,17,4,TC('#fff'),css('--faint'));text(g,r.k+' = v'+r.v,174,y+9,css('--ink'),'left',11.5,true);});
    if(!mem.length)text(g,'(trống)',166,60,css('--muted'),'left',11.5);
    rrect(g,150,160,596,142,12,TC('#f8f7f3'),css('--line'),1.2);text(g,'💾 Disk',162,176,css('--muted'),'left',12,true);
    text(g,'📜 Commitlog (nối đuôi)',166,198,css('--ink'),'left',11.5,true);
    log.forEach((r,i)=>{const x=166+(i%4)*62,y=210+Math.floor(i/4)*26;rrect(g,x,y,56,20,4,TC('#fff7ef'),css('--orange'),1);text(g,r.k+'·v'+r.v,x+28,y+10,css('--ink'),'center',11);});
    if(!log.length)text(g,'(trống)',166,222,css('--muted'),'left',11.5);
    text(g,'SSTable (bất biến)',440,198,css('--ink'),'left',11.5,true);
    ss.slice(0,4).forEach((t,i)=>{const x=440+i*76;rrect(g,x,206,70,90,8,i===hl?TC('#ecf7f1'):TC('#fff'),i===hl?css('--green'):css('--line'),i===hl?2:1.2);
      text(g,(t.comp?'🧹 #':'#')+t.id,x+35,218,css('--muted'),'center',11,true);
      t.rows.slice(0,5).forEach((r,m)=>text(g,r.k+' v'+r.v,x+8,234+m*13,css('--ink'),'left',11));});
    if(ss.length>4)text(g,'+'+(ss.length-4)+' file',742,198,css('--red'),'right',11.5,true);
    if(ss.length)arrow(g,[422,80],[470,200],css('--green'),1.4,[4,4]);
    setHTML(cap,msg+`<br><span class="muted">Đọc một key lúc này phải xem: memtable + <b>${ss.length}</b> SSTable.</span>`);
  }
  reset();draw();RD.push(draw);
})();

/* ==========================================================
   9. TTL & tombstone
   ========================================================== */
(()=>{
  const box=$('w_ttl'),W=760,H=290,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const ts=slider(ctl,'Thời gian',0,200,1,0,v=>v+' giờ');
  el('button',{className:'btn',textContent:'🧹 Compaction',onclick:()=>{IT.forEach(it=>{if(it.ttl!==null&&+ts.value>=it.ttl)it.purged=true;});draw();}},ctl);
  const IT=[
    {tb:'sessions',k:'An',col:'cả row',ttl:24,how:'USING TTL 86400 (row)'},
    {tb:'bookmarks',k:'Bình',col:'cả row',ttl:168,how:'default_time_to_live (table)'},
    {tb:'profiles',k:'Chi',col:'name',ttl:null,how:'không TTL'},
    {tb:'profiles',k:'Chi',col:'status',ttl:6,how:'USING TTL 21600 (column)'}];
  ts.addEventListener('input',()=>{IT.forEach(it=>{if(it.ttl!==null&&+ts.value<it.ttl)it.purged=false;});draw();});
  const X0=280,X1=740,xh=h=>X0+(X1-X0)*h/200;
  function draw(){g.clear();const t=+ts.value;
    line(g,[X0,262],[X1,262],css('--line'),1);
    [0,24,48,96,168,200].forEach(h=>{line(g,[xh(h),258],[xh(h),266],css('--line'),1);text(g,h+'h',xh(h),278,css('--muted'),'center',11);});
    IT.forEach((it,i)=>{const y=26+i*56,exp=it.ttl!==null&&t>=it.ttl;
      text(g,`${it.tb} · ${it.k} · ${it.col}`,16,y+8,css('--ink'),'left',12.5,true);text(g,it.how,16,y+28,css('--muted'),'left',11);
      const end=it.ttl===null?200:it.ttl;
      rrect(g,X0,y,xh(end)-X0,34,6,TC('#ecf7f1'),css('--green'),1.2);
      if(xh(end)-X0>44)text(g,it.ttl===null?'∞ sống mãi':'sống',X0+8,y+17,css('--green'),'left',11.5,true);
      if(exp){const w=xh(Math.max(t,it.ttl+3))-xh(it.ttl);
        if(!it.purged){rrect(g,xh(it.ttl),y,w,34,6,TC('#f1efea'),css('--line'),1.2,[4,3]);text(g,'🪦 tombstone',xh(it.ttl)+6,y+17,css('--muted'),'left',11.5,true);}
        else text(g,'🧹 đã xóa vật lý',xh(it.ttl)+6,y+17,css('--accent'),'left',11.5,true);}});
    line(g,[xh(t),14],[xh(t),262],css('--accent'),2);text(g,'bây giờ: '+t+'h',Math.min(xh(t)+4,X1-80),10,css('--accent'),'left',11.5,true);
    const tomb=IT.filter(it=>it.ttl!==null&&t>=it.ttl&&!it.purged).length;
    const live=it=>it.ttl===null||t<it.ttl;
    setHTML(cap,`<code>sessions 'An'</code>: ${live(IT[0])?'✅ còn':'∅ không thấy'} · <code>bookmarks 'Bình'</code>: ${live(IT[1])?'✅ còn':'∅ không thấy'} · <code>profiles 'Chi'</code>: name ✅, status ${live(IT[3])?'✅':'= <b>null</b> (chỉ cột hết hạn, row vẫn còn)'}`+
      `<br><span class="muted">Tombstone đang nằm trên disk chờ compaction: <b>${tomb}</b>. Hết TTL thì query không thấy nữa, nhưng phải đợi compaction mới xóa thật.</span>`);
  }
  draw();RD.push(draw);
})();

})();
