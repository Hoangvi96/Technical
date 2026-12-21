/* ==========================================================
   SQL Server: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { co: ["var(--c2)", 56, "đối tác, nền tảng"], core: ["var(--c4)", 88, "engine, tính năng"], ha: ["var(--c5)", 120, "HA, nền tảng chạy"] }, [
      ["1989", "co", "SQL Server 1.0", "Microsoft hợp tác với Sybase và Ashton-Tate, đưa Sybase SQL Server lên OS/2 dưới tên SQL Server 1.0."],
      ["1993", "core", "Lên Windows NT", "SQL Server 4.21 chạy trên Windows NT. Năm sau Microsoft và Sybase chia tay, mỗi bên phát triển nhánh riêng."],
      ["1998", "core", "SQL Server 7.0 viết lại engine", "Engine lưu trữ và bộ tối ưu truy vấn được viết lại: page 8 KB, khóa theo hàng, tự quản lý bộ nhớ. Đây là nền móng của SQL Server ngày nay."],
      ["2005", "core", "SQL Server 2005", "Snapshot isolation, DMV để quan sát hệ thống, SSIS cho ETL, database mirroring."],
      ["2012", "ha", "Always On, columnstore", "Always On Availability Groups cho high availability nhiều bản sao, và columnstore index cho báo cáo phân tích."],
      ["2016", "core", "Query Store", "Query Store lưu lịch sử execution plan và hiệu năng, giúp tìm câu chậm đi vì đổi plan."],
      ["2017", "ha", "Chạy trên Linux", "SQL Server 2017 chạy được trên Linux và trong container Docker."],
      ["2019", "core", "Accelerated Database Recovery", "Khôi phục và rollback transaction dài gần như tức thì nhờ lưu phiên bản dòng ngay trong database."],
      ["2022", "co", "Gắn với Azure", "SQL Server 2022 kết nối chặt với Azure (link tới Azure SQL Managed Instance), thêm ledger chống sửa dữ liệu."],
    ], 2);

/* ==========================================================
   1. INNER JOIN và LEFT JOIN
   ========================================================== */
(()=>{
  const box=$('w_join'),W=760,H=310,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let mode=0,sel=0;
  const C=[[1,'An','Hà Nội'],[2,'Bình','TP.HCM'],[3,'Chi','Đà Nẵng']];
  const O=[[101,1,'250.000'],[102,3,'400.000'],[103,1,'90.000']];
  seg(ctl,[[0,'INNER JOIN'],[1,'LEFT JOIN']],0,v=>{mode=v;draw();});
  seg(ctl,[[0,'Tất cả'],[1,'An'],[2,'Bình'],[3,'Chi']],0,v=>{sel=v;draw();});
  const st=cid=>sel===0?0:cid===sel?1:-1;
  function table(x,y,w,title,head,cols,rows){
    text(g,title,x,y,css('--accent'),'left',13,true);
    rrect(g,x,y+12,w,24,6,TC('#f5f3ee'));
    head.forEach((h,i)=>text(g,h,x+cols[i],y+24,css('--muted'),'left',12,true));
    rows.forEach(([cells,cid],j)=>{const ry=y+42+j*30,s=st(cid);
      rrect(g,x,ry,w,26,6,s===1?TC('#eef4fc'):s===-1?TC('#f5f3ee'):TC('#fff'),s===1?css('--accent'):css('--line'),s===1?1.6:1);
      rrect(g,x,ry,5,26,2,s===-1?css('--line'):K(cid-1));
      cells.forEach((c,i)=>text(g,c===null?'NULL':String(c),x+cols[i],ry+13,c===null?css('--red'):s===-1?css('--noise'):css('--ink'),'left',12.5,c===null));});
  }
  function draw(){
    g.clear();
    table(20,16,220,'Customers',['Id','Name','City'],[14,50,120],C.map(c=>[c,c[0]]));
    table(20,170,220,'Orders',['Id','CustomerId','Total'],[14,62,150],O.map(o=>[o,o[1]]));
    O.forEach((o,j)=>{const oy=170+42+j*30+13,cy=16+42+(o[1]-1)*30+13,s=st(o[1]);
      if(s===-1)return;const c=K(o[1]-1);
      g.strokeStyle=c;g.lineWidth=s===1?2.4:1.6;g.beginPath();g.moveTo(240,oy);g.bezierCurveTo(300+j*10,oy,300+j*10,cy,240,cy);g.stroke();
      circle(g,[240,oy],3.5,null,c);circle(g,[240,cy],3.5,null,c);});
    arrow(g,[330,150],[372,150],css('--line'),1.6);
    const R=[];
    C.forEach(c=>{const os=O.filter(o=>o[1]===c[0]).sort((a,b)=>a[0]-b[0]);
      if(os.length)os.forEach(o=>R.push([[c[1],o[0],o[2]],c[0]]));
      else if(mode===1)R.push([[c[1],null,null],c[0]]);});
    table(390,60,350,'Kết quả '+(mode?'LEFT JOIN':'INNER JOIN')+' ('+R.length+' dòng)',['c.Name','o.Id','o.Total'],[14,140,240],R);
    const nm=sel?C[sel-1][1]:'';
    let s=mode===0?'<b>INNER JOIN</b>: chỉ giữ cặp (khách, đơn) khớp <code>o.CustomerId = c.Id</code>. Bình chưa có đơn nên <b>biến mất</b> khỏi kết quả.'
      :'<b>LEFT JOIN</b>: giữ <b>mọi khách</b>. Bình không có đơn vẫn xuất hiện, cột của Orders là <code>NULL</code>. Hay dùng cho câu hỏi "khách nào chưa mua gì" (<code>WHERE o.Id IS NULL</code>).';
    if(sel===1)s+=' An có <b>2 đơn</b> nên ra 2 dòng: JOIN nhân dòng theo số cặp khớp.';
    if(sel===2)s+=mode?' Bình: 1 dòng với NULL.':' Bình: 0 dòng.';
    if(sel===3)s+=' Chi có 1 đơn → 1 dòng.';
    setHTML(cap,s);
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   2. Heap và clustered index
   ========================================================== */
(()=>{
  const box=$('w_heap'),W=760,H=310,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let mode=0;
  const IDS=[12,3,20,7,17,1,24,9,15,5,22,11,2,18,8,14,23,6,19,10,4,16,21,13],T=17,PER=4,PW=112,GAP=12,X0=14,PY=150;
  seg(ctl,[[0,'🧺 Heap'],[1,'📚 Clustered index (Id)']],0,v=>{mode=v;draw();});
  const n=slider(ctl,'Số dòng đã chèn',1,24,1,16);
  n.addEventListener('input',()=>draw());
  const px=i=>X0+i*(PW+GAP);
  function draw(){
    g.clear();const N=+n.value,rows=IDS.slice(0,N),last=IDS[N-1];
    const ord=mode?[...rows].sort((a,b)=>a-b):rows,P=[];
    for(let i=0;i<ord.length;i+=PER)P.push(ord.slice(i,i+PER));
    const has=rows.includes(T);
    let tp=0;if(mode)P.forEach((p,i)=>{if(p[0]<=T)tp=i;});
    const read=i=>mode?i===tp:true;
    if(mode){
      rrect(g,X0,24,px(5)+PW-X0,46,10,TC('#eef4fc'),css('--accent'),1.6);
      text(g,'Root (B-tree): page nào chứa khoảng Id nào',X0+12,36,css('--accent'),'left',12,true);
      P.forEach((p,i)=>{const cx=px(i)+PW/2;text(g,'≥ '+p[0],cx,56,i===tp?css('--green'):css('--ink'),'center',12.5,true);
        arrow(g,[cx,70],[cx,PY-4],i===tp?css('--green'):css('--line'),i===tp?2.2:1.2);});
    }else{
      rrect(g,X0,24,px(5)+PW-X0,46,10,TC('#f8f7f3'),css('--line'),1.2,[5,4]);
      text(g,'IAM: danh sách các page của bảng, không nói Id nào nằm ở đâu',X0+12,47,css('--muted'),'left',12.5,true);
      P.forEach((p,i)=>line(g,[px(i)+PW/2,70],[px(i)+PW/2,PY-4],css('--line'),1.2,[4,4]));
    }
    for(let i=0;i<6;i++){const x=px(i),p=P[i];
      if(!p){rrect(g,x,PY,PW,128,10,null,css('--faint'),1,[4,4]);text(g,'(trống)',x+PW/2,PY+64,css('--noise'),'center',11);continue;}
      const r=read(i);
      rrect(g,x,PY,PW,128,10,r?(mode?TC('#ecf7f1'):TC('#fff7ef')):TC('#fff'),r?(mode?css('--green'):css('--orange')):css('--line'),r?2:1.1);
      text(g,'Page '+(i+1)+' · 8 KB',x+PW/2,PY+14,css('--muted'),'center',11.5,true);
      p.forEach((id,j)=>{const y=PY+26+j*24,hit=id===T,nw=id===last;
        rrect(g,x+8,y,PW-16,20,5,hit?TC('#e6f5ec'):TC('#f8f7f3'),hit?css('--green'):nw?css('--purple'):null,1.6);
        text(g,'Id '+id+(nw?'  ← mới':''),x+16,y+10,hit?css('--green'):css('--ink'),'left',12,hit||nw);});
    }
    const nread=mode?(P.length?2:1):P.length+1;
    text(g,'Tìm WHERE Id = '+T+': đọc '+nread+' page'+(mode?' (root + 1 lá)':' (IAM + quét mọi page)'),X0,296,mode?css('--green'):css('--orange'),'left',13,true);
    setHTML(cap,mode
      ?'<b>Clustered:</b> dòng luôn nằm <b>theo thứ tự Id</b>. Root cho biết Id '+T+' ở page nào, đọc đúng page đó là xong. Bảng 1 triệu dòng cũng chỉ 3–4 tầng B-tree. Để ý dòng <b>← mới</b> (Id '+last+') phải chen vào giữa: page đầy thì phải <b>tách page</b> (page split).'+(has?'':' (Id '+T+' chưa được chèn, tìm 1 page là biết không có.)')
      :'<b>Heap:</b> dòng mới cứ đặt vào chỗ trống ở cuối, <b>không thứ tự</b>. Không có index thì không biết Id '+T+' nằm đâu, phải quét <b>mọi page</b> (Table Scan). '+(has?'':'Id '+T+' chưa có, nhưng vẫn phải quét hết mới dám nói "không có".'));
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   3. Index seek + Key Lookup / covering index
   ========================================================== */
(()=>{
  const box=$('w_lookup'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  let mode=0;
  const P={1:['Bình','HCM'],2:['Dũng','HN'],3:['Hà','ĐN'],4:['An','HN'],5:['Giang','HP'],6:['Chi','ĐN']};
  const IX=[[['an@x.vn',4],['binh@x.vn',1]],[['chi@x.vn',6],['dung@x.vn',2]],[['giang@x.vn',5],['ha@x.vn',3]]];
  const PK=[[1,2],[3,4],[5,6]];
  const LW=108,LY=112,LX=[20,136,252],RX=[400,516,632];
  const node=(x,y,w,h,on,c)=>rrect(g,x,y,w,h,8,on?(c==='o'?TC('#fff7ef'):TC('#ecf7f1')):TC('#fff'),on?(c==='o'?css('--orange'):css('--green')):css('--line'),on?2.2:1.1);
  function draw(i){
    g.clear();const ink=css('--ink'),mu=css('--muted'),cov=mode===1,RH=cov?34:24;
    text(g,'IX_Customers_Email (nonclustered)',190,14,css('--accent'),'center',13,true);
    text(g,'PK_Customers (clustered, theo Id)',570,14,css('--purple'),'center',13,true);
    node(110,32,160,32,i>=1);text(g,'an… | chi… | giang…',190,48,ink,'center',12,true);
    LX.forEach((x,k)=>{arrow(g,[190,64],[x+LW/2,LY-3],i>=1&&k===1?css('--green'):css('--line'),i>=1&&k===1?2:1);
      node(x,LY,LW,2*RH+10,i>=2&&k===1);
      IX[k].forEach(([em,id],j)=>{const y=LY+5+j*RH,hit=i>=2&&k===1&&j===0;
        if(hit)rrect(g,x+4,y,LW-8,RH-2,5,TC('#e6f5ec'));
        text(g,em+' → '+id,x+8,y+11,hit?css('--green'):ink,'left',11.5,hit);
        if(cov)text(g,'+ '+P[id][0]+', '+P[id][1],x+8,y+25,css('--orange'),'left',11,true);});});
    node(490,32,160,32,i>=3&&!cov,'o');text(g,'1 | 3 | 5',570,48,cov?css('--noise'):ink,'center',12,true);
    RX.forEach((x,k)=>{const on=i>=4&&!cov&&k===2;
      arrow(g,[570,64],[x+LW/2,LY-3],on?css('--orange'):css('--line'),on?2:1);
      node(x,LY,LW,58,on,'o');
      PK[k].forEach((id,j)=>{const y=LY+5+j*24,hit=on&&id===6;
        if(hit)rrect(g,x+4,y,LW-8,22,5,TC('#fff7ef'));
        text(g,id+' · '+P[id][0]+' · '+P[id][1],x+8,y+11,cov?css('--noise'):hit?css('--orange'):ink,'left',11.5,hit);});});
    if(i>=3&&!cov){g.strokeStyle=css('--orange');g.lineWidth=2;g.setLineDash([6,4]);g.beginPath();g.moveTo(LX[1]+LW/2,LY+58);
      g.lineTo(LX[1]+LW/2,204);g.lineTo(380,204);g.lineTo(380,48);g.lineTo(484,48);g.stroke();g.setLineDash([]);
      arrow(g,[470,48],[488,48],css('--orange'),2);
      text(g,'Key Lookup Id = 6',380,218,css('--orange'),'center',12,true);}
    const pages=cov?[0,1,2,2,2][i]:[0,1,2,3,4][i],done=cov?i>=3:i>=4;
    rrect(g,20,236,720,50,10,done?TC('#ecf7f1'):TC('#f8f7f3'),done?css('--green'):css('--line'));
    text(g,"SELECT Name, City FROM Customers WHERE Email = 'chi@x.vn'",36,252,ink,'left',12.5,true);
    text(g,done?'✅ Kết quả: Chi · Đà Nẵng':'… đang tìm',36,272,done?css('--green'):mu,'left',12.5,true);
    text(g,'Page đã đọc: '+pages,724,262,cov?css('--green'):css('--orange'),'right',14,true);
    const C0=['Query cần <b>Name, City</b> nhưng tìm theo <b>Email</b>. Có index trên Email, chưa đọc gì.',
      '<b>Index Seek</b>: vào root của IX_Customers_Email. "chi@x.vn" nằm giữa "chi…" và "giang…" → xuống lá thứ 2.',
      cov?'Tìm thấy <b>chi@x.vn → Id 6</b>, và lá đã có sẵn <b>Name, City</b> (cột INCLUDE).':'Tìm thấy <b>chi@x.vn → Id 6</b>. Nhưng lá chỉ có Email + Id, <b>không có Name, City</b>.',
      cov?'Đủ cột rồi: trả kết quả luôn, <b>không cần Key Lookup</b>. Chỉ 2 page.':'<b>Key Lookup</b>: cầm Id 6 sang clustered index, vào root: Id 6 thuộc nhánh "5".',
      cov?'<b>Covering index</b>: 2 page thay vì 4. Query trả 10.000 dòng thì tiết kiệm 10.000 lần lookup. Giá phải trả: index to hơn, ghi Name/City phải cập nhật thêm index.':'Đọc lá chứa Id 6 → có <b>Chi, ĐN</b>. Tổng 4 page cho 1 dòng. Trả 10.000 dòng thì là <b>10.000 lần lookup</b>: lúc đó optimizer thà Scan cả bảng (mục 5).'];
    return C0[i];
  }
  seg(ctl,[[0,'Index thường (Email)'],[1,'Covering: INCLUDE (Name, City)']],0,v=>{mode=v;pl.show(0);});
  const pl=player(box,5,draw,1500);
})();

/* ==========================================================
   4. Optimizer: Seek + Lookup hay Scan
   ========================================================== */
(()=>{
  const box=$('w_plan'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let bad=false;
  const N=1e6,PAGES=12500,SCAN=PAGES*.25,seek=r=>3+r,cost=(p,r)=>p?SCAN:seek(r);
  const rowsOf=v=>Math.round(10**(1+v*5/100));
  const fmt=r=>r>=1e6?'1 triệu':r>=1e3?(r/1e3).toLocaleString('vi-VN',{maximumFractionDigits:1})+' nghìn':String(r);
  const s=slider(ctl,'Số dòng khớp',0,100,1,30,v=>fmt(rowsOf(v))+' ('+(rowsOf(v)/N*100).toLocaleString('vi-VN',{maximumFractionDigits:3})+'%)');
  s.addEventListener('input',()=>draw());
  check(ctl,'Ước lượng sai (statistics cũ / plan cache từ tham số hiếm: 10 dòng)',v=>{bad=v;draw();});
  const XL=70,XR=730,YT=24,YB=240,X=r=>XL+(XR-XL)*(Math.log10(r)-1)/5,Y=c=>YB-(YB-YT)*Math.log10(c)/6.2;
  function draw(){
    g.clear();const ink=css('--ink'),mu=css('--muted'),r=rowsOf(+s.value),est=bad?10:r;
    line(g,[XL,YB],[XR,YB],css('--line'),1.2);line(g,[XL,YT],[XL,YB],css('--line'),1.2);
    [10,100,1e3,1e4,1e5,1e6].forEach(v=>{line(g,[X(v),YB],[X(v),YB+5],css('--line'));text(g,fmt(v),X(v),YB+16,mu,'center',11);});
    [10,1e3,1e5].forEach(c=>{line(g,[XL,Y(c)],[XR,Y(c)],css('--faint'),1,[3,4]);text(g,fmt(c),XL-6,Y(c),mu,'right',11);});
    text(g,'số dòng khớp (thang log)',XR,YB+34,mu,'right',11.5);
    text(g,'chi phí (minh họa)',XL+6,YT-6,mu,'left',11.5);
    g.strokeStyle=css('--accent');g.lineWidth=2.4;g.beginPath();
    for(let k=0;k<=100;k++){const rr=10**(1+k*.05),y=Math.max(YT,Y(seek(rr)));k?g.lineTo(X(rr),y):g.moveTo(X(rr),y);}g.stroke();
    line(g,[XL,Y(SCAN)],[XR,Y(SCAN)],css('--orange'),2.4);
    text(g,'Index Seek + Key Lookup',X(45),Y(seek(45))+22,css('--accent'),'left',12.5,true);
    text(g,'Clustered Index Scan (cả bảng)',XR,Y(SCAN)-12,css('--orange'),'right',12.5,true);
    const tip=SCAN-3;line(g,[X(tip),YT],[X(tip),YB],css('--purple'),1.2,[5,4]);
    text(g,'điểm hòa vốn ≈ '+fmt(Math.round(tip))+' dòng',X(tip)+6,YT+8,css('--purple'),'left',11.5,true);
    const pick=cost(1,est)<cost(0,est)?1:0,best=cost(1,r)<cost(0,r)?1:0,act=cost(pick,r),opt=cost(best,r),slow=act/opt;
    line(g,[X(r),YT],[X(r),YB],ink,1.2);
    if(bad){circle(g,[X(est),Y(cost(pick,est))],6,css('--muted'),TC('#fff'),2);text(g,'ước lượng',X(est)+8,Y(cost(pick,est))+14,mu,'left',11.5,true);}
    const ok=slow<1.05,pc=ok?css('--green'):css('--red');
    circle(g,[X(r),Math.max(YT,Y(act))],8,TC('#fff'),pc,2);
    text(g,(pick?'Scan':'Seek')+(ok?' ✓':' ✗ chậm ×'+(slow>=10?Math.round(slow):slow.toFixed(1))),X(r)+(X(r)>600?-12:12),Math.max(YT,Y(act))+(X(r)>600?16:0),pc,X(r)>600?'right':'left',13,true);
    const nm=p=>p?'<b>Scan</b>':'<b>Seek + Lookup</b>';
    setHTML(cap,'Thực tế khớp <b>'+fmt(r)+'</b> dòng. Optimizer ước lượng <b>'+fmt(est)+'</b> dòng → chọn '+nm(pick)+'. '+
      (ok?(pick?'Nhiều dòng quá: mỗi dòng một lần lookup thì đắt hơn đọc tuần tự cả bảng, nên Scan là đúng.':'Ít dòng: đi B-tree rồi lookup vài lần là rẻ nhất.')
         :'❌ Đúng ra phải '+nm(best)+'. Plan này <b>chậm ~'+(slow>=10?Math.round(slow):slow.toFixed(1))+' lần</b>: do ước lượng sai. Thường gặp khi statistics cũ hoặc parameter sniffing.'));
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   5. WAL, crash, redo/undo
   ========================================================== */
(()=>{
  const box=$('w_wal'),W=760,H=320,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  let mode=0;
  const L1='LSN 101 · T1 An 500→400',L2='LSN 102 · T1 Bình 200→300',LC='LSN 103 · T1 COMMIT';
  const A=[
    {cl:'BEGIN TRAN',buf:[500,200,0],lb:[],ldf:[],mdf:[500,200,0],cap:'Page chứa tài khoản An và Bình được đọc từ disk vào <b>buffer pool</b> (RAM).'},
    {cl:'2 × UPDATE',buf:[400,300,1],lb:[L1,L2],ldf:[],mdf:[500,200,0],cap:'UPDATE sửa page <b>trong RAM</b> (dirty page, màu cam) và ghi <b>log record</b> vào log buffer. Disk chưa đổi gì.'}];
  const S=[[...A,
    {cl:'COMMIT → ✅ OK',buf:[400,300,1],lb:[],ldf:[L1,L2,LC],mdf:[500,200,0],cap:'<b>COMMIT</b>: log buffer được ghi xuống file <b>.ldf</b> (kèm bản ghi COMMIT). Chỉ khi log đã nằm trên disk mới báo OK. File data <b>.mdf vẫn là 500/200</b>.'},
    {cl:'✅ đã báo OK',crash:1,ldf:[L1,L2,LC],mdf:[500,200,0],cap:'💥 <b>Mất điện</b>. RAM mất sạch, kể cả dirty page. Trên disk: .mdf còn số cũ, nhưng .ldf có đủ log.'},
    {cl:'Restart',ldf:[L1,L2,LC],mdf:[400,300,2],rec:'REDO T1 (đã COMMIT)',cap:'<b>Recovery</b>: đọc log, thấy T1 đã COMMIT mà .mdf chưa có → <b>REDO</b> LSN 101, 102. ✅ An 400, Bình 300: đúng như client đã được báo.'}],
    [...A,
    {cl:'(chưa COMMIT)',buf:[400,300,0],lb:[],ldf:[L1,L2],mdf:[400,300,1],cap:'<b>Checkpoint</b> chạy giữa chừng: ghi dirty page xuống .mdf, dù T1 chưa commit. Luật WAL: <b>log phải xuống disk trước</b> page tương ứng, nên .ldf đã có LSN 101, 102.'},
    {cl:'(chưa COMMIT)',crash:1,ldf:[L1,L2],mdf:[400,300,1],cap:'💥 <b>Crash trước COMMIT</b>. .mdf đang chứa số <b>chưa commit</b> (400/300).'},
    {cl:'Restart',ldf:[L1,L2],mdf:[500,200,2],rec:'UNDO T1 (không có COMMIT)',cap:'<b>Recovery</b>: log của T1 không có bản ghi COMMIT → <b>UNDO</b> theo giá trị cũ trong log. ✅ An 500, Bình 200: như T1 chưa từng chạy.'}]];
  const vals=(x,y,v)=>{const c=v[2]===1?css('--orange'):v[2]===2?css('--green'):css('--ink');
    text(g,'An:   '+v[0],x,y,c,'left',13,true);text(g,'Bình: '+v[1],x,y+20,c,'left',13,true);};
  const recs=(x,y,a)=>{if(!a.length)text(g,'(trống)',x,y,css('--noise'),'left',11.5);
    a.forEach((r,j)=>text(g,r,x,y+j*18,r===LC?css('--green'):css('--ink'),'left',11.5,r===LC));};
  function draw(i){
    const s=S[mode][i];g.clear();const mu=css('--muted');
    rrect(g,20,20,180,60,10,TC('#fff'),css('--line'));text(g,'💻 Client · T1',110,38,mu,'center',12,true);
    text(g,s.cl,110,60,s.cl.includes('OK')?css('--green'):css('--ink'),'center',13,true);
    rrect(g,220,10,520,130,12,TC('#f8f7f3'),s.crash?css('--red'):css('--line'),1.4,s.crash?[6,4]:null);
    text(g,'RAM (mất khi crash)',232,24,s.crash?css('--red'):mu,'left',12,true);
    rrect(g,236,36,236,92,10,TC('#fff'),css('--line'));text(g,'Buffer pool · page Accounts',248,50,mu,'left',12,true);
    rrect(g,488,36,236,92,10,TC('#fff'),css('--line'));text(g,'Log buffer',500,50,mu,'left',12,true);
    if(s.crash){text(g,'💥 mất',354,90,css('--red'),'center',16,true);text(g,'💥 mất',606,90,css('--red'),'center',16,true);}
    else{if(s.buf)vals(248,78,s.buf);else text(g,'(trống)',248,78,css('--noise'),'left',11.5);if(s.lb)recs(500,74,s.lb);else text(g,'(trống)',500,74,css('--noise'),'left',11.5);}
    rrect(g,220,170,520,130,12,TC('#f8f7f3'),css('--line'));text(g,'Disk',232,184,mu,'left',12,true);
    rrect(g,236,196,236,92,10,TC('#fff'),css('--accent'),1.4);text(g,'Data file (.mdf)',248,210,css('--accent'),'left',12,true);vals(248,238,s.mdf);
    rrect(g,488,196,236,92,10,TC('#fff'),css('--purple'),1.4);text(g,'Log file (.ldf)',500,210,css('--purple'),'left',12,true);recs(500,234,s.ldf);
    if(!s.crash&&s.lb&&s.lb.length===0&&i===2)arrow(g,[606,130],[606,194],css('--purple'),2.2);
    if(mode===1&&i===2)arrow(g,[354,130],[354,194],css('--orange'),2.2);
    if(s.rec){arrow(g,[488,250],[476,250],css('--green'),2.2);rrect(g,20,196,180,92,10,TC('#ecf7f1'),css('--green'),1.6);
      text(g,'🔁 Recovery',110,220,css('--green'),'center',13,true);text(g,s.rec.split(' (')[0],110,246,css('--ink'),'center',13,true);text(g,'('+s.rec.split(' (')[1],110,266,mu,'center',11.5);}
    return s.cap;
  }
  seg(ctl,[[0,'Kịch bản 1: COMMIT rồi crash'],[1,'Kịch bản 2: crash trước COMMIT']],0,v=>{mode=v;pl.show(0);});
  const pl=player(box,5,draw,1700);
})();

/* ==========================================================
   6. Isolation level: dirty read, blocking, RCSI
   ========================================================== */
(()=>{
  const box=$('w_iso'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  let mode=1;
  const CX=[170,330,490,650],Y1=70,Y2=160;
  const T2=[
    [null,null,['SELECT Balance','→ 400 ⚠️ dirty','r'],['dùng 400','số không có thật ❌','r']],
    [null,null,['SELECT Balance','⏳ chờ khóa X…','o'],['→ 500 ✅','nhưng phải chờ','o']],
    [null,null,['SELECT Balance','→ 500 ✅ bản cũ','g'],['không phải chờ','đúng ✅','g']]];
  const T1=[['BEGIN TRAN','','n'],['UPDATE Id=1','Balance = 400','o'],['(đang làm việc khác)','giữ khóa X','n'],['ROLLBACK','→ 500','n']];
  const col=k=>k==='r'?css('--red'):k==='o'?css('--orange'):k==='g'?css('--green'):css('--ink');
  const bub=(x,y,b)=>{const c=col(b[2]);rrect(g,x-72,y-24,144,48,10,b[2]==='r'?TC('#fdeeee'):b[2]==='g'?TC('#ecf7f1'):b[2]==='o'?TC('#fff7ef'):TC('#fff'),c,1.4);
    text(g,b[0],x,y-8,css('--ink'),'center',12,true);if(b[1])text(g,b[1],x,y+10,c,'center',12,true);};
  function draw(i){
    g.clear();const mu=css('--muted');
    CX.forEach((x,k)=>text(g,'t'+k,x,18,k===i?css('--accent'):mu,'center',12.5,true));
    line(g,[80,Y1],[740,Y1],css('--faint'),2);line(g,[80,Y2],[740,Y2],css('--faint'),2);
    text(g,'T1',30,Y1,css('--accent'),'left',15,true);text(g,'T2',30,Y2,css('--purple'),'left',15,true);
    text(g,'(ghi)',30,Y1+18,mu,'left',11);text(g,'(đọc)',30,Y2+18,mu,'left',11);
    if(mode===1&&i>=2){const xe=i>=3?CX[3]:CX[2]+90,yb=Y2+34;g.strokeStyle=css('--red');g.lineWidth=3;g.setLineDash([6,5]);g.beginPath();g.moveTo(CX[2],yb);g.lineTo(xe,yb);g.stroke();g.setLineDash([]);
      text(g,'⏳ bị chặn',(CX[2]+xe)/2,yb+12,css('--red'),'center',11.5,true);}
    for(let k=0;k<=i;k++){bub(CX[k],Y1,T1[k]);if(T2[mode][k])bub(CX[k],Y2,T2[mode][k]);}
    const val=i===1||i===2?400:500,lock=i===1||i===2;
    rrect(g,80,214,330,70,10,TC('#fff'),lock?css('--orange'):css('--line'),1.4);
    text(g,'Dòng Accounts Id = 1',96,232,mu,'left',12,true);
    text(g,'Balance = '+val+(lock?'  (chưa commit)':''),96,256,lock?css('--orange'):css('--ink'),'left',14,true);
    if(lock)text(g,'🔒 X lock của T1',394,232,css('--orange'),'right',12,true);
    if(mode===2){rrect(g,430,214,310,70,10,TC('#f3effd'),css('--purple'),1.2);text(g,'Version store (tempdb)',446,232,css('--purple'),'left',12,true);
      text(g,lock?'bản đã commit: Balance = 500':'(không cần bản cũ)',446,256,lock?css('--ink'):mu,'left',13,lock);}
    const C=[['Ban đầu Balance = 500. T1 bắt đầu transaction.','T1 UPDATE thành 400, <b>chưa commit</b>, giữ khóa X trên dòng.'],
      ['<b>READ UNCOMMITTED</b>: T2 đọc luôn <b>400</b>, không thèm hỏi khóa. Đó là <b>dirty read</b>.','<b>READ COMMITTED</b> (mặc định): T2 xin khóa S, nhưng T1 đang giữ X → T2 <b>đứng chờ</b>.','<b>RCSI</b>: T2 không xin khóa, đọc <b>bản đã commit gần nhất</b> (500) trong version store. Không chờ.'],
      ['T1 ROLLBACK, số dư về 500. Nhưng T2 đã dùng 400: con số <b>chưa từng tồn tại</b>. ❌','T1 ROLLBACK, nhả khóa. T2 được đọc: <b>500</b>, đúng, nhưng đã phải chờ bằng đúng thời gian T1 giữ khóa.','T1 ROLLBACK. T2 đã có 500 từ trước, <b>đúng và không chờ</b>. Cái giá: tempdb phải giữ các bản cũ.']];
    return i<2?C[0][i]:C[i-1][mode];
  }
  seg(ctl,[[0,'READ UNCOMMITTED'],[1,'READ COMMITTED'],[2,'RCSI']],1,v=>{mode=v;pl.show(0);});
  const pl=player(box,4,draw,1700);
})();

/* ==========================================================
   7. Backup và point-in-time restore
   ========================================================== */
(()=>{
  const box=$('w_backup'),W=760,H=215,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let full=1;
  const D=['CN','T2','T3','T4','T5','T6','T7','CN'],X0=110,X1=740,X=h=>X0+(X1-X0)*h/168,YF=40,YD=90,YL=140;
  const hm=h=>D[Math.floor(h/24)]+' '+String(Math.floor(h%24)).padStart(2,'0')+':'+(h%1?'30':'00');
  seg(ctl,[[1,'FULL recovery'],[0,'SIMPLE recovery']],1,v=>{full=v;draw();});
  const t=slider(ctl,'Quay về lúc',1,167.5,.5,110.5,hm);
  t.addEventListener('input',()=>draw());
  const mark=(x,y,c,on,lab,big)=>{const w=big?12:8;rrect(g,x-w/2,y-11,w,22,3,on?c:TC('#fff'),on?c:css('--line'),1.4);if(lab)text(g,lab,x,y-20,on?c:css('--muted'),'center',11,true);};
  function draw(){
    g.clear();const T=+t.value,mu=css('--muted'),d=Math.min(144,Math.floor(T/24)*24),lastLog=Math.ceil(T/6)*6;
    text(g,'Full',20,YF,css('--accent'),'left',13,true);text(g,'Diff',20,YD,css('--purple'),'left',13,true);text(g,'Log',20,YL,css('--green'),'left',13,true);
    for(let k=0;k<=7;k++){line(g,[X(k*24),YF-26],[X(k*24),YL+24],css('--faint'),1);text(g,D[k],X(k*24),YL+40,mu,'center',12,true);}
    line(g,[X0,YL+24],[X1,YL+24],css('--line'),1.4);
    const restoreTo=full?T:d;
    if(!full&&T>d){rrect(g,X(d),YF-28,X(T)-X(d),YL-YF+52,4,TC('#fde3e3'));text(g,'mất '+(T-d).toLocaleString('vi-VN')+' giờ',(X(d)+X(T))/2,YL+56,css('--red'),'center',12,true);}
    mark(X(0),YF,css('--accent'),true,'',true);
    for(let h=24;h<=144;h+=24)mark(X(h),YD,css('--purple'),h===d);
    if(full){for(let h=6;h<=168;h+=6){const on=h>d&&h<=lastLog;mark(X(h),YL,css('--green'),on);}
      if(lastLog>d)text(g,'STOPAT',X(lastLog),YL+17,css('--green'),'center',11,true);}
    else{line(g,[X0,YL],[X1,YL],css('--line'),1,[4,5]);text(g,'SIMPLE: không có log backup',(X0+X1)/2,YL-16,mu,'center',12,true);}
    line(g,[X(T),YF-30],[X(T),YL+24],css('--red'),2,[5,3]);
    text(g,'⏪ '+hm(T),X(T),12,css('--red'),'center',12.5,true);
    const nLog=full?Math.max(0,(lastLog-d)/6):0;
    const steps=['<b>Full</b> CN 00:00'];if(d>0)steps.push('<b>Diff</b> '+hm(d)+' (chỉ cần bản diff mới nhất, vì diff cộng dồn từ full)');
    if(full&&nLog)steps.push('<b>'+nLog+' log backup</b> sau '+hm(d)+', cái cuối dùng <code>STOPAT</code> '+hm(T));
    setHTML(cap,'Restore: '+steps.join(' → ')+'. '+(full?'✅ Về <b>đúng '+hm(T)+'</b>, không mất gì trước thời điểm đó.'
      :(T>d?'❌ Chỉ về được <b>'+hm(restoreTo)+'</b>, mất '+(T-d).toLocaleString('vi-VN')+' giờ dữ liệu. Muốn về đúng phút thì cần FULL + log backup.':'Vừa khớp lúc có backup, may mắn!')));
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   8. Always On Availability Group
   ========================================================== */
(()=>{
  const box=$('w_ag'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box);
  let sync=1;
  const AP=[80,150],LS=[260,150],N1=[500,70],N2=[500,230];
  const S=[[
    {lsn:[499,499],role:['P','S'],msg:[[AP,LS,'COMMIT'],[LS,N1,'']],cap:'App gửi COMMIT giao dịch #500 qua <b>listener</b>, listener trỏ tới primary SQL1.'},
    {lsn:[500,499],role:['P','S'],msg:[[N1,N2,'gửi log #500','o']],cap:'SQL1 ghi log #500 xuống disk của mình, đồng thời gửi log sang SQL2.'}],
    ];
  const tail={1:[
    {lsn:[500,500],role:['P','S'],msg:[[N2,N1,'ACK: đã ghi','g'],[N1,AP,'✅ OK','g']],cap:'<b>Sync</b>: SQL2 ghi log #500 xuống disk, gửi ACK. Lúc này SQL1 mới báo <b>OK</b> cho app. Commit chậm thêm một vòng mạng.'},
    {lsn:[500,500],role:['X','S'],msg:[],cap:'💥 SQL1 sập. SQL2 đã có đủ log tới #500.'},
    {lsn:[500,500],role:['X','P'],msg:[[LS,N2,'']],cap:'<b>Failover tự động</b> sau vài giây: SQL2 thành primary, listener trỏ sang SQL2. App kết nối lại, <b>không mất</b> giao dịch #500. ✅'}],
    0:[
    {lsn:[500,499],role:['P','S'],msg:[[N1,AP,'✅ OK','g'],[N1,N2,'log #500 đang gửi…','o']],cap:'<b>Async</b>: SQL1 báo <b>OK</b> ngay, không chờ SQL2. Commit nhanh, nhưng log #500 vẫn đang trên đường.'},
    {lsn:[500,499],role:['X','S'],msg:[],cap:'💥 SQL1 sập trước khi log #500 tới SQL2. SQL2 chỉ có tới #499.'},
    {lsn:[500,499],role:['X','P'],msg:[[LS,N2,'']],cap:'<b>Forced failover</b> (làm tay, chấp nhận mất dữ liệu): SQL2 thành primary. Giao dịch #500 app đã được báo OK nhưng <b>mất</b>. ❌'}]};
  const arr=(a,b,l,k)=>{const c=k==='g'?css('--green'):css('--orange'),down=b[1]>a[1],x=a[0]+(down?22:-22);
    arrow(g,[x,down?a[1]+34:a[1]-34],[x,down?b[1]-34:b[1]+34],c,2.4);
    text(g,l,x+(down?10:-10),150,c,down?'left':'right',12,true);};
  const nodeB=(p,nm,role,lsn)=>{const down=role==='X',P=role==='P';
    rrect(g,p[0]-80,p[1]-32,160,64,12,down?TC('#f1efea'):P?TC('#eef4fc'):TC('#fff'),down?css('--noise'):P?css('--accent'):css('--line'),P?2.4:1.3,down?[5,4]:null);
    text(g,nm,p[0],p[1]-14,down?css('--muted'):css('--ink'),'center',14,true);
    text(g,down?'💥 sập':P?'PRIMARY':'secondary ('+(sync?'sync':'async')+')',p[0],p[1]+4,down?css('--red'):P?css('--accent'):css('--muted'),'center',12,true);
    text(g,'log tới #'+lsn,p[0],p[1]+21,lsn===500?css('--green'):css('--orange'),'center',11.5,true);};
  function draw(i){
    const s=i<2?S[0][i]:tail[sync][i-2];g.clear();
    rrect(g,AP[0]-60,AP[1]-28,120,56,10,TC('#fff'),css('--line'),1.3);text(g,'💻 App',AP[0],AP[1],css('--ink'),'center',14,true);
    rrect(g,LS[0]-70,LS[1]-22,140,44,22,TC('#f3effd'),css('--purple'),1.3);text(g,'🔀 Listener',LS[0],LS[1],css('--purple'),'center',13,true);
    nodeB(N1,'SQL1',s.role[0],s.lsn[0]);nodeB(N2,'SQL2',s.role[1],s.lsn[1]);
    line(g,[AP[0]+60,AP[1]],[LS[0]-70,LS[1]],css('--line'),1.2);
    const tgt=s.role[1]==='P'?N2:N1;line(g,[LS[0]+70,LS[1]],[tgt[0]-80,tgt[1]],css('--line'),1.2,[4,4]);
    s.msg.forEach(([a,b,l,k])=>{if(a===LS){arrow(g,[LS[0]+70,LS[1]],[b[0]-82,b[1]],css('--accent'),2.4);}
      else if(a===AP){arrow(g,[AP[0]+60,AP[1]],[LS[0]-72,LS[1]],css('--accent'),2.4);text(g,l,(AP[0]+LS[0])/2+5,AP[1]-14,css('--accent'),'center',12,true);}
      else if(b===AP){arrow(g,[N1[0]-82,N1[1]-8],[AP[0]+10,AP[1]-30],css('--green'),2.4);text(g,l,250,72,css('--green'),'center',12.5,true);}
      else arr(a,b,l,k);});
    rrect(g,610,100,140,100,10,TC('#f8f7f3'),css('--line'));
    text(g,'Mỗi commit:',622,118,css('--muted'),'left',11.5,true);
    text(g,'ghi log local',622,140,css('--ink'),'left',11.5);
    text(g,sync?'+ chờ SQL2 ghi':'(không chờ SQL2)',622,158,sync?css('--orange'):css('--green'),'left',11.5,true);
    text(g,sync?'mất dữ liệu: 0':'có thể mất dữ liệu',622,180,sync?css('--green'):css('--red'),'left',11.5,true);
    return s.cap;
  }
  seg(ctl,[[1,'Synchronous commit'],[0,'Asynchronous commit']],1,v=>{sync=v;pl.show(0);});
  const pl=player(box,5,draw,1700);
})();

/* ==========================================================
   9. Connection pool
   ========================================================== */
(()=>{
  const box=$('w_pool'),W=760,H=280,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const rate=slider(ctl,'Request/giây',5,100,5,40);
  const dur=slider(ctl,'Thời gian mỗi query',20,1000,10,100,v=>v+' ms');
  const pool=slider(ctl,'MaxOpenConns',1,30,1,10);
  const TO=1;let Q=[],C=[],acc=0,win=0,ok=0,to=0,okR=0,toR=0,flash=[];
  el('button',{className:'btn',textContent:'↻ Reset',onclick:()=>{Q=[];C=[];acc=0;ok=to=okR=toR=0;win=0;flash=[];}},ctl);
  const step=dt=>{
    const P=+pool.value;while(C.length<P)C.push(null);if(C.length>P){C=C.slice(0,P).map(c=>c);}
    acc+=(+rate.value)*dt;while(acc>=1){acc--;Q.push({w:0});}
    Q.forEach(q=>q.w+=dt);
    const keep=[];Q.forEach(q=>{if(q.w>TO){to++;flash.push(.8);}else keep.push(q);});Q=keep;
    for(let i=0;i<C.length;i++){const c=C[i];if(c){c.left-=dt;if(c.left<=0){C[i]=null;ok++;}}}
    for(let i=0;i<C.length&&Q.length;i++)if(!C[i]){Q.shift();const d=(+dur.value/1000)*(.6+.8*Math.random());C[i]={left:d,d};}
    flash=flash.map(f=>f-dt).filter(f=>f>0);
    win+=dt;if(win>=1){okR=ok/win;toR=to/win;ok=to=0;win=0;}
    draw();
  };
  function draw(){
    g.clear();const mu=css('--muted'),P=C.length,busy=C.filter(Boolean).length;
    rrect(g,16,20,230,220,12,TC('#f8f7f3'),css('--line'));text(g,'⏳ Đang chờ kết nối: '+Q.length,30,38,Q.length?css('--orange'):mu,'left',12.5,true);
    Q.slice(0,70).forEach((q,k)=>{const x=34+(k%10)*21,y=64+Math.floor(k/10)*24;circle(g,[x,y],7,null,q.w>.7*TO?css('--red'):q.w>.3*TO?css('--orange'):css('--accent'));});
    if(Q.length>70)text(g,'+'+(Q.length-70),230,226,css('--red'),'right',12,true);
    arrow(g,[250,130],[282,130],css('--line'),1.6);
    rrect(g,286,20,280,220,12,TC('#fff'),css('--accent'),1.4);text(g,'🔌 Pool: '+busy+'/'+P+' đang dùng',300,38,css('--accent'),'left',12.5,true);
    const cols=6,cw=40,ch=30;
    C.forEach((c,k)=>{const x=302+(k%cols)*44,y=56+Math.floor(k/cols)*35;rrect(g,x,y,cw,ch,6,TC('#f8f7f3'),c?css('--accent'):css('--line'),1.2);
      if(c){const f=1-Math.max(0,c.left)/c.d;rrect(g,x+2,y+2,(cw-4)*f,ch-4,4,css('--accent'));}});
    arrow(g,[570,130],[602,130],css('--line'),1.6);
    rrect(g,606,40,140,180,16,TC('#eef4fc'),css('--accent'),1.4);text(g,'🗄️ SQL Server',676,70,css('--ink'),'center',13,true);
    text(g,busy+' query',676,110,css('--accent'),'center',18,true);text(g,'đang chạy',676,132,mu,'center',12);
    text(g,'✅ '+Math.round(okR)+' xong/giây',24,262,css('--green'),'left',13,true);
    text(g,'❌ '+Math.round(toR)+' timeout/giây (chờ > 1 s)',220,262,toR>0?css('--red'):mu,'left',13,true);
    if(flash.length){rrect(g,16,20,230,220,12,null,css('--red'),3);}
    const need=(+rate.value)*(+dur.value)/1000;
    setHTML(cap,'Cần trung bình ≈ '+rate.value+' req/s × '+(+dur.value/1000).toLocaleString('vi-VN')+' s = <b>'+need.toLocaleString('vi-VN',{maximumFractionDigits:1})+' kết nối</b>, pool có <b>'+P+'</b>. '+
      (need<P*.8?'✅ Dư, request gần như không phải chờ.':need<P?'⚠️ Sát trần: lúc đông là bắt đầu xếp hàng.':'❌ Thiếu: request xếp hàng, chờ quá 1 s là <b>timeout</b>. Tăng pool chỉ đỡ tạm (DB cũng có giới hạn); cách gốc là làm query nhanh lại (index, plan).'));
  }
  animLoop(box,step);
})();

})();
