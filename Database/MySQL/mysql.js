/* ==========================================================
   MySQL: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { core: ["var(--c4)", 56, "ra đời"], co: ["var(--c2)", 88, "công ty, giấy phép"], eng: ["var(--c5)", 120, "engine, phiên bản"] }, [
      ["1995", "core", "MySQL ra đời", "Michael “Monty” Widenius, David Axmark và Allan Larsson (công ty MySQL AB, Thụy Điển) phát hành MySQL: nhanh, dễ cài, miễn phí cho phần lớn người dùng."],
      ["2000", "co", "Giấy phép GPL", "MySQL chuyển sang GPL. Cùng Linux, Apache và PHP thành bộ LAMP, nền móng của hàng triệu website."],
      ["2001", "eng", "InnoDB vào MySQL", "MySQL 3.23 có InnoDB của Innobase: transaction, khóa theo hàng, khôi phục sau crash. Trước đó engine chính MyISAM khóa cả bảng và không có transaction."],
      ["2005", "co", "Oracle mua Innobase", "Oracle mua công ty làm InnoDB, khiến cộng đồng lo ngại về tương lai engine quan trọng nhất của MySQL."],
      ["2008", "co", "Sun mua MySQL AB", "Sun Microsystems mua MySQL AB với giá khoảng 1 tỷ USD."],
      ["2009", "co", "Oracle mua Sun, MariaDB ra đời", "Oracle thông báo mua Sun (hoàn tất 2010), sở hữu luôn MySQL. Monty tách nhánh MariaDB để giữ một bản hoàn toàn mở."],
      ["2010", "eng", "MySQL 5.5: InnoDB mặc định", "InnoDB thành storage engine mặc định. Từ đây nói MySQL gần như là nói MySQL + InnoDB."],
      ["2018", "eng", "MySQL 8.0", "Window function, CTE, data dictionary trong InnoDB, utf8mb4 mặc định, cải tiến lớn cho replication và JSON."],
      ["2024", "eng", "8.4 LTS và 9.x", "Oracle chia hai dòng phát hành: LTS ổn định lâu dài và Innovation ra tính năng mới theo quý."],
    ], 2);

/* ==========================================================
   1. Đường đi của một câu SELECT
   ========================================================== */
(()=>{
  const box=$('w_path'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const N={cli:[20,50,110,50,'💻 Ứng dụng'],con:[170,50,125,50,'🔌 Connection'],par:[310,50,125,50,'🧩 Parser'],
    opt:[450,50,125,50,'🧭 Optimizer'],exe:[590,50,140,50,'⚙️ Executor'],bp:[470,200,125,58,'🧠 Buffer pool'],dk:[610,200,120,58,'💾 Disk .ibd']};
  const order=['cli','con','par','opt','exe','bp','cli'];
  const subs={con:'1 thread / conn',par:'cây cú pháp',opt:'chọn index',exe:'gọi engine API',bp:'page 16 KB',dk:'users.ibd'};
  const caps=[
    'Ứng dụng gửi <code>SELECT name FROM users WHERE email = \'chi@x.vn\'</code> qua TCP cổng 3306.',
    '<b>Connection:</b> xác thực user/password, gán một <b>thread</b> phục vụ riêng connection này.',
    '<b>Parser:</b> tách câu SQL thành cây cú pháp, kiểm tra bảng và cột có tồn tại, user có quyền không.',
    '<b>Optimizer:</b> dựa vào thống kê, chọn cách chạy rẻ nhất: dùng <code>idx_email</code> thay vì quét cả bảng. <code>EXPLAIN</code> cho bạn xem quyết định này.',
    '<b>Executor:</b> gọi API của storage engine: "đọc hàng có email = ... theo idx_email".',
    '<b>InnoDB:</b> tìm page cần thiết trong <b>buffer pool</b> (RAM). Thiếu thì đọc page 16 KB từ disk vào. MyISAM, MEMORY cũng cắm được ở tầng này, nhưng gần như không ai dùng.',
    'Kết quả đi ngược lên server layer rồi về ứng dụng. Server layer không biết dữ liệu cất thế nào; đó là việc của engine.'];
  const box2=(k,on,dim)=>{const [x,y,w,h,l]=N[k],ac=css('--accent');
    rrect(g,x,y,w,h,9,on?TC('#eef4fc'):TC('#fff'),on?ac:css('--line'),on?2.2:1.2);
    text(g,l,x+w/2,y+(subs[k]?h/2-8:h/2),dim?css('--muted'):css('--ink'),'center',13,true);
    if(subs[k])text(g,subs[k],x+w/2,y+h/2+11,css('--muted'),'center',11);};
  const c=k=>[N[k][0]+N[k][2]/2,N[k][1]+N[k][3]/2];
  player(box,7,i=>{
    g.clear();const ac=css('--accent'),mu=css('--muted'),cur=order[i];
    rrect(g,155,14,590,104,12,TC('#fbfaf7'),css('--line'),1,[5,4]);text(g,'Server layer (SQL)',165,28,mu,'left',12,true);
    rrect(g,155,150,590,132,12,TC('#fbfaf7'),css('--line'),1,[5,4]);text(g,'Storage engine (cắm được)',165,164,mu,'left',12,true);
    rrect(g,460,174,280,100,10,TC('#fff7ef'),css('--orange'),1.4);text(g,'InnoDB (mặc định)',732,187,css('--orange'),'right',11,true);
    [['MyISAM',175],['MEMORY',310]].forEach(([s,x])=>{rrect(g,x,200,120,50,9,TC('#f5f3ee'),css('--line'),1,[4,3]);text(g,s,x+60,225,mu,'center',12);});
    const seq=[['cli','con'],['con','par'],['par','opt'],['opt','exe']];
    seq.forEach(([a,b],j)=>{const on=i>j&&i<6;arrow(g,[N[a][0]+N[a][2]+2,c(a)[1]],[N[b][0]-3,c(b)[1]],on?ac:css('--line'),on?2.2:1.2);});
    const dn=i>=5;arrow(g,[c('exe')[0],N.exe[1]+N.exe[3]+2],[c('exe')[0]-120,N.bp[1]-3],dn?ac:css('--line'),dn?2.2:1.2);
    arrow(g,[N.dk[0]-2,c('dk')[1]],[N.bp[0]+N.bp[2]+3,c('bp')[1]],i===5?css('--orange'):css('--line'),i===5?2:1.2,[4,3]);
    if(i===6){arrow(g,[N.exe[0]+20,N.exe[1]+N.exe[3]+14],[N.cli[0]+N.cli[2]/2,N.cli[1]+N.cli[3]+14],css('--green'),2.2,[6,4]);
      text(g,'kết quả: name = "Chi"',330,128,css('--green'),'center',12,true);}
    Object.keys(N).forEach(k=>box2(k,k===cur||(i===5&&k==='dk'),false));
    const p=c(cur);circle(g,[p[0],N[cur][1]-8],6,null,i===6?css('--green'):ac);
    return caps[i];
  },1500);
})();

/* ==========================================================
   2. Clustered index và secondary index
   ========================================================== */
(()=>{
  const box=$('w_cluster'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const top=el('div',{className:'controls'},box);box.insertBefore(top,cv.parentNode);
  const SEC=[['an@x.vn',3],['binh@x.vn',12],['chi@x.vn',7],['dung@x.vn',1],['giang@x.vn',9],['ha@x.vn',5]];
  const ROWS={1:['dung@x.vn','Dũng'],3:['an@x.vn','An'],5:['ha@x.vn','Hà'],7:['chi@x.vn','Chi'],9:['giang@x.vn','Giang'],12:['binh@x.vn','Bình']};
  const PA=[1,3,5],PB=[7,9,12];
  const Q={
    id:{n:2,caps:['<code>SELECT * FROM users WHERE id = 7</code>: đi thẳng clustered index từ gốc: 7 ≥ 6 nên rẽ sang page phải.',
      'Lá của clustered index chứa <b>nguyên hàng</b>. Xong sau <b>1 lần tra cây</b>. Tra theo PK là nhanh nhất.']},
    em:{n:3,caps:['<code>SELECT * FROM users WHERE email = \'chi@x.vn\'</code>: tra <code>idx_email</code> (đã sắp theo email), thấy <code>chi@x.vn → id 7</code>.',
      'Secondary index chỉ có email và <b>id</b>. Muốn lấy <code>name</code> thì phải cầm id = 7 đi tra tiếp clustered index.',
      'Lấy được hàng đầy đủ sau <b>2 lần tra cây</b>. Truy vấn trả nhiều hàng thì mỗi hàng đều tốn thêm lần tra thứ hai.']},
    cov:{n:2,caps:['<code>SELECT id FROM users WHERE email = \'chi@x.vn\'</code>: tra <code>idx_email</code>, thấy <code>chi@x.vn → id 7</code>.',
      'Mọi cột cần (<code>email</code>, <code>id</code>) đã có trong index. <b>Không cần</b> quay về bảng: <b>covering index</b>, EXPLAIN ghi <code>Using index</code>.']}
  };
  let mode='em';
  const draw=i=>{
    g.clear();const ac=css('--accent'),gr=css('--green'),ink=css('--ink'),mu=css('--muted'),or=css('--orange');
    const useSec=mode!=='id',secOn=useSec&&i>=0,toCl=mode==='em'&&i>=1,clOn=mode==='id'||toCl,done=(mode==='id'&&i>=1)||(mode==='em'&&i>=2);
    rrect(g,16,14,250,272,12,secOn?TC('#eef4fc'):TC('#f8f7f3'),secOn?ac:css('--line'),secOn?1.8:1);
    text(g,'idx_email (secondary)',30,34,secOn?ac:mu,'left',13,true);text(g,'lá: email → id (PK)',30,54,mu,'left',11);
    SEC.forEach(([e,id],r)=>{const y=66+r*32,hit=useSec&&e==='chi@x.vn';
      rrect(g,30,y,222,26,6,hit?TC('#ecf7f1'):TC('#fff'),hit?gr:css('--line'),hit?2:1);
      text(g,e,42,y+13,hit?gr:ink,'left',12,hit);text(g,'→ id '+id,240,y+13,hit?gr:mu,'right',12,true);});
    rrect(g,300,14,444,272,12,clOn?TC('#fff7ef'):TC('#f8f7f3'),clOn?or:css('--line'),clOn?1.8:1);
    text(g,'PRIMARY (clustered index) = chính là bảng',316,34,clOn?or:mu,'left',13,true);
    const R=[462,50,120,30];rrect(g,R[0],R[1],R[2],R[3],8,TC('#fff'),clOn?or:css('--line'),clOn?2:1);text(g,'id < 6 | id ≥ 6',R[0]+R[2]/2,R[1]+15,ink,'center',12,true);
    const pg=[[316,110,200],[528,110,200]];
    pg.forEach(([x,y,w],j)=>{const onP=clOn&&j===1;line(g,[R[0]+R[2]/2,R[1]+R[3]],[x+w/2,y],onP?or:css('--line'),onP?2.4:1.2);
      rrect(g,x,y,w,160,10,TC('#fff'),onP?or:css('--line'),onP?2:1);text(g,'page '+(j?'B':'A')+' (16 KB)',x+10,y+14,mu,'left',11,true);
      (j?PB:PA).forEach((id,r)=>{const yy=y+28+r*42,hit=clOn&&id===7&&done;
        rrect(g,x+8,yy,w-16,36,6,hit?TC('#ecf7f1'):TC('#fbfaf7'),hit?gr:css('--line'),hit?2:1);
        text(g,'id '+id+' · '+ROWS[id][1],x+16,yy+11,hit?gr:ink,'left',12,true);text(g,ROWS[id][0],x+16,yy+26,mu,'left',11);});});
    if(toCl)arrow(g,[252,66+2*32+13],[R[0]-2,R[1]+15],ac,2,[6,4]);
    if(toCl)text(g,'id = 7',335,97,ac,'center',11,true);
    if(mode==='cov'&&i>=1){rrect(g,30,256,222,24,6,TC('#ecf7f1'),gr);text(g,'✅ đủ cột, khỏi tra bảng',141,268,gr,'center',12,true);}
    return Q[mode].caps[i];
  };
  const p=player(box,Q[mode].n,draw,1600);
  seg(top,[['id','WHERE id = 7'],['em','SELECT * … WHERE email'],['cov','SELECT id … WHERE email']],mode,v=>{mode=v;p.setCount(Q[v].n);});
})();

/* ==========================================================
   3. AUTO_INCREMENT vs UUID: page split
   ========================================================== */
(()=>{
  const box=$('w_split'),W=760,H=250,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const CAP=8,MAXR=140;let mode=0,pages,splits,rows,acc=0,seq,touched;
  const reset=()=>{pages=[[]];splits=0;rows=0;seq=0;touched=-1;acc=0;};reset();
  seg(ctl,[[0,'🔢 BIGINT AUTO_INCREMENT'],[1,'🎲 UUIDv4 ngẫu nhiên']],0,v=>{mode=v;reset();});
  el('button',{className:'btn',textContent:'↻ Làm lại',onclick:reset},ctl);
  const insert=()=>{
    const k=mode===0?++seq:Math.random();
    let j=0;while(j<pages.length-1&&pages[j+1].length&&pages[j+1][0]<=k)j++;
    if(mode===0)j=pages.length-1;
    let p=pages[j];
    if(p.length>=CAP){
      if(mode===0){pages.push([]);j++;}
      else{const half=p.splice(CAP/2);pages.splice(j+1,0,half);splits++;if(k>=half[0])j++;}
      p=pages[j];
    }
    p.push(k);p.sort((a,b)=>a-b);rows++;touched=j;
  };
  const draw=()=>{
    g.clear();const ac=css('--accent'),gr=css('--green'),mu=css('--muted'),or=css('--orange'),rd=css('--red');
    const n=pages.length,pw=Math.min(40,(W-40)/Math.max(n,1)),x0=20,y0=40,ph=CAP*20;
    text(g,'Clustered index: các page lá theo thứ tự khóa  →',x0,18,mu,'left',12,true);
    pages.forEach((p,j)=>{const x=x0+j*pw,hot=j===touched;
      rrect(g,x+2,y0,pw-4,ph,5,TC('#fbfaf7'),hot?ac:css('--line'),hot?2:1);
      for(let s=0;s<p.length;s++){const yy=y0+ph-(s+1)*20;rrect(g,x+4,yy+2,pw-8,16,3,p.length>=CAP?rgba(gr,.55):rgba(or,.55));}});
    const fill=rows/(n*CAP);
    text(g,'Hàng: '+rows,20,224,css('--ink'),'left',13,true);
    text(g,'Page: '+n,140,224,css('--ink'),'left',13,true);
    text(g,'Page split: '+splits,250,224,splits?rd:css('--ink'),'left',13,true);
    text(g,'Độ đầy trung bình: '+Math.round(fill*100)+'%',400,224,fill>.9?gr:or,'left',13,true);
    setHTML(cap,mode===0
      ?'<b>Tăng dần:</b> hàng mới luôn nối vào <b>page cuối cùng</b>. Page đầy thì mở page mới bên phải, không phải tách page cũ. Page gần như đầy kín, page "nóng" luôn nằm sẵn trong buffer pool.'
      :'<b>Ngẫu nhiên:</b> hàng mới rơi vào <b>page bất kỳ</b>. Page đã đầy thì phải <b>tách đôi</b> (page split): tốn I/O, page chỉ đầy khoảng 70%, bảng và index to hơn, và page bị chạm rải khắp nơi nên buffer pool phải giữ nhiều hơn.');
  };
  animLoop(box,dt=>{acc+=dt;if(acc>.12){acc=0;if(rows<MAXR)insert();else reset();}draw();});draw();
})();

/* ==========================================================
   4. Đọc EXPLAIN
   ========================================================== */
(()=>{
  const box=$('w_explain'),wrap=el('div',{className:'dgrid'},box),L=el('div',{},wrap),R=el('div',{},wrap);
  el('div',{className:'lbl',textContent:'Query'},L);el('div',{className:'lbl',textContent:'EXPLAIN'},R);
  const tbl=el('table',{className:'mini'},R),cap=el('div',{className:'readout'},R);
  const Q=[
    ['SELECT * FROM orders\nWHERE id = 42',['const','PRIMARY','1',''],[],'Tra bằng PK: một hàng duy nhất. Tốt nhất có thể.'],
    ['SELECT * FROM orders\nWHERE user_id = 7',['ref','idx_user_created','120',''],[],'Dùng cột trái nhất của index, đọc ~120 hàng của user 7. Mỗi hàng còn phải quay về clustered index lấy đủ cột.'],
    ["SELECT * FROM orders\nWHERE user_id = 7\n  AND created_at >= '2026-12-01'",['range','idx_user_created','15','Using index condition'],[],'Dùng cả hai cột: tới user 7 rồi đọc một đoạn theo ngày. Chỉ ~15 hàng.'],
    ['SELECT id, created_at FROM orders\nWHERE user_id = 7',['ref','idx_user_created','120','Using index'],[],'<b>Covering:</b> <code>user_id</code>, <code>created_at</code> có trong index, <code>id</code> là PK đi kèm sẵn. Không cần quay về bảng.'],
    ["SELECT * FROM orders\nWHERE created_at >= '2026-12-01'",['ALL','NULL','998 304','Using where'],[0,1,2],'Thiếu cột trái <code>user_id</code> nên index không giúp được: <b>quét cả bảng</b>. Cần index bắt đầu bằng <code>created_at</code>.'],
    ['SELECT * FROM orders\nWHERE user_id = 7\nORDER BY total DESC',['ref','idx_user_created','120','Using filesort'],[3],'Lọc tốt, nhưng index không sắp theo <code>total</code> nên phải sắp lại trong bộ nhớ (<b>filesort</b>). Ít hàng thì không sao; nhiều thì thêm index <code>(user_id, total)</code>.']
  ];
  const H=['type','key','rows','Extra'];
  const docs=Q.map((q,i)=>{const d=el('div',{className:'doc',textContent:q[0]},L);d.onclick=()=>show(i);return d;});
  function show(i){docs.forEach((d,j)=>d.classList.toggle('on',i===j));const [_,v,bad,c]=Q[i];
    tbl.innerHTML='<tr>'+H.map(h=>'<th>'+h+'</th>').join('')+'</tr><tr>'+v.map((x,j)=>'<td class="'+(bad.includes(j)?'warn':x===''?'null':'')+'">'+(x||'NULL')+'</td>').join('')+'</tr>';
    cap.innerHTML=c;}
  show(0);
})();

/* ==========================================================
   5. Buffer pool, redo log, checkpoint
   ========================================================== */
(()=>{
  const box=$('w_redo'),W=760,H=290,[cv,g]=makeCanvas(box,W,H);
  const top=el('div',{className:'controls'},box);box.insertBefore(top,cv.parentNode);
  let crash=false;
  const S={
    ok:[
      ['<code>UPDATE accounts SET balance = 80 WHERE id = 1</code>. Page chứa hàng id = 1 đang nằm trong buffer pool (balance = 100).',{bp:100,log:0,dw:0,disk:100,ok:0}],
      ['Sửa page ngay trong RAM: balance = 80. Page thành <b>dirty</b>: RAM và disk đang khác nhau.',{bp:80,dirty:1,log:0,disk:100}],
      ['Ghi một bản ghi redo nhỏ "page 42: balance = 80" vào log buffer.',{bp:80,dirty:1,log:1,disk:100}],
      ['<b>COMMIT:</b> fsync redo log xuống disk (ghi nối đuôi, rất nhanh) rồi báo client OK. File dữ liệu <b>vẫn là 100</b>, và như vậy là đủ an toàn.',{bp:80,dirty:1,log:2,disk:100,ok:1}],
      ['<b>Checkpoint</b> (chạy nền, sau đó một lúc): chép dirty page ra <b>doublewrite buffer</b> trước.',{bp:80,dirty:1,log:2,dw:1,disk:100,ok:1}],
      ['Rồi mới ghi vào đúng chỗ trong <code>accounts.ibd</code>. Disk = 80, page hết dirty, vùng redo này được tái sử dụng. Nếu mất điện lúc đang ghi dở page, bản trong doublewrite dùng để sửa.',{bp:80,log:3,dw:1,disk:80,ok:1}]],
    crash:[
      ['<code>UPDATE accounts SET balance = 80 WHERE id = 1</code>. Page chứa hàng id = 1 đang nằm trong buffer pool (balance = 100).',{bp:100,log:0,disk:100}],
      ['Sửa page ngay trong RAM: balance = 80. Page thành <b>dirty</b>.',{bp:80,dirty:1,log:0,disk:100}],
      ['Ghi bản ghi redo "page 42: balance = 80" vào log buffer.',{bp:80,dirty:1,log:1,disk:100}],
      ['<b>COMMIT:</b> fsync redo log xuống disk, báo client OK. File dữ liệu vẫn là 100.',{bp:80,dirty:1,log:2,disk:100,ok:1}],
      ['💥 <b>Mất điện</b> trước checkpoint. RAM mất sạch, buffer pool trống. Trên disk: data file = 100, nhưng redo log có "balance = 80".',{bp:null,log:2,disk:100,ok:1,boom:1}],
      ['<b>Khởi động lại:</b> InnoDB đọc redo log, <b>phát lại</b> thay đổi vào page: balance = 80. Giao dịch đã COMMIT không mất.',{bp:80,dirty:1,log:2,disk:100,ok:1,rec:1}]]
  };
  const draw=i=>{
    g.clear();const st=(crash?S.crash:S.ok)[i][1],ac=css('--accent'),gr=css('--green'),or=css('--orange'),rd=css('--red'),ink=css('--ink'),mu=css('--muted');
    rrect(g,16,30,120,60,10,TC('#fff'),css('--line'));text(g,'💻 Client',76,52,ink,'center',13,true);
    text(g,st.ok?'✅ COMMIT OK':'đang chờ…',76,72,st.ok?gr:mu,'center',12,true);
    rrect(g,170,14,574,110,12,st.boom?TC('#fdeeee'):TC('#eef4fc'),st.boom?rd:ac,1.4);text(g,'RAM',184,30,st.boom?rd:ac,'left',12,true);
    text(g,'Buffer pool',290,48,ink,'center',13,true);
    if(st.bp==null)text(g,'(trống)',290,88,rd,'center',13,true);
    else{rrect(g,220,62,140,48,8,st.dirty?TC('#fff7ef'):TC('#fff'),st.dirty?or:css('--line'),st.dirty?2:1);
      text(g,'page 42',290,76,mu,'center',11);text(g,'id 1 · balance '+st.bp,290,95,st.dirty?or:ink,'center',13,true);
      if(st.dirty)text(g,'dirty',366,68,or,'left',11,true);}
    text(g,'Log buffer',560,48,ink,'center',13,true);
    rrect(g,470,62,180,48,8,TC('#fff'),css('--line'));if(st.log===1&&!st.boom)text(g,'page 42: balance=80',560,86,ac,'center',12,true);
    if(st.boom)text(g,'💥',700,40,rd,'center',22);
    rrect(g,16,150,728,126,12,TC('#f8f7f3'),css('--line'),1.2);text(g,'DISK',30,166,mu,'left',12,true);
    text(g,'Redo log (ghi nối đuôi)',150,184,ink,'center',13,true);
    for(let k=0;k<6;k++){const on=k===3&&st.log>=2&&st.log<3;rrect(g,40+k*37,200,33,38,5,on?TC('#ecf7f1'):st.log>=3&&k===3?TC('#f1efea'):TC('#fff'),on?gr:css('--line'),on?2:1);}
    text(g,st.log>=2&&st.log<3?'↑ balance=80':st.log>=3?'đã tái sử dụng được':'',150,254,st.log>=3?mu:gr,'center',11,true);
    text(g,'Doublewrite',400,184,ink,'center',13,true);
    rrect(g,340,200,120,38,6,st.dw?TC('#ecf7f1'):TC('#fff'),st.dw?gr:css('--line'),st.dw?2:1);if(st.dw)text(g,'bản sao page 42',400,219,gr,'center',11,true);
    text(g,'accounts.ibd',620,184,ink,'center',13,true);
    rrect(g,530,200,180,38,6,TC('#fff'),st.disk===80?gr:css('--line'),st.disk===80?2:1);text(g,'id 1 · balance '+st.disk,620,219,st.disk===80?gr:ink,'center',13,true);
    if(i===3)arrow(g,[560,112],[150,198],gr,2,[6,4]);
    if(st.rec)arrow(g,[150,198],[290,112],gr,2.2,[6,4]);
    if(!crash&&i===4)arrow(g,[290,112],[400,198],or,2,[6,4]);
    if(!crash&&i===5)arrow(g,[460,219],[528,219],or,2);
    if(i===1)arrow(g,[136,60],[218,86],ac,2);
    if(i===2)arrow(g,[362,86],[468,86],ac,2);
    return (crash?S.crash:S.ok)[i][0];
  };
  const p=player(box,6,draw,1700);
  check(top,'💥 Sập sau COMMIT',v=>{crash=v;p.setCount(6);});
})();

/* ==========================================================
   6. MVCC: hai transaction, chuỗi phiên bản
   ========================================================== */
(()=>{
  const box=$('w_mvcc'),W=760,H=280,[cv,g]=makeCanvas(box,W,H);
  const top=el('div',{className:'controls'},box);box.insertBefore(top,cv.parentNode);
  let iso='RR';
  const T1=['START TRANSACTION;\nSELECT balance → 100','','SELECT balance → 100','','SELECT balance → ?','COMMIT;'];
  const T2=['','START TRANSACTION;\nUPDATE balance = 80','','COMMIT;','',''];
  const draw=i=>{
    g.clear();const ac=css('--accent'),gr=css('--green'),or=css('--orange'),ink=css('--ink'),mu=css('--muted');
    text(g,'T1 (chỉ đọc)',90,16,ac,'center',13,true);text(g,'T2 (sửa)',270,16,or,'center',13,true);
    line(g,[90,28],[90,272],css('--line'),1.5,[4,4]);line(g,[270,28],[270,272],css('--line'),1.5,[4,4]);
    for(let k=0;k<=i;k++){const y=34+k*40;
      [[T1,90,ac],[T2,270,or]].forEach(([T,x,c])=>{let s=T[k];if(!s)return;
        if(k===4)s='SELECT balance → '+(iso==='RR'?'100':'80');
        const ls=s.split('\n'),h=ls.length*15+8,cur=k===i;
        rrect(g,x-82,y,164,h,6,cur?(c===ac?TC('#eef4fc'):TC('#fff7ef')):TC('#fff'),cur?c:css('--line'),cur?2:1);
        ls.forEach((l,j)=>text(g,l,x,y+11+j*15,ink,'center',11.5,cur));});}
    const rx=400;text(g,'Hàng id 1 (An) và chuỗi phiên bản',rx,16,mu,'left',12,true);
    const committed=i>=3,purged=i>=5,hasNew=i>=1;
    const vNew={v:80,trx:'trx T2',st:committed?'đã commit':'chưa commit'},vOld={v:100,trx:'trx cũ',st:'đã commit'};
    const drawV=(o,x,y,lab,hi,c)=>{rrect(g,x,y,150,58,8,hi?TC('#ecf7f1'):TC('#fff'),hi?gr:c||css('--line'),hi?2.2:1.2);
      text(g,lab,x+8,y+12,mu,'left',11,true);text(g,'balance = '+o.v,x+8,y+30,ink,'left',13,true);text(g,o.trx+' · '+o.st,x+8,y+47,mu,'left',11);};
    let see=100;if(i===4&&iso==='RC')see=80;
    if(!hasNew){drawV(vOld,rx,40,'bản hiện tại (trong bảng)',i===0,null);}
    else{drawV(vNew,rx,40,'bản hiện tại (trong bảng)',(i===4&&see===80),or);
      if(!purged){drawV(vOld,rx+190,120,'bản cũ (undo log)',(i===2||(i===4&&see===100)),null);
        arrow(g,[rx+150,70],[rx+190,140],mu,1.5,[5,4]);text(g,'roll pointer',rx+178,92,mu,'left',11);}
      else{rrect(g,rx+190,120,150,58,8,TC('#f5f3ee'),css('--line'),1,[4,3]);text(g,'undo đã được purge',rx+265,149,mu,'center',12,true);}}
    if(i===2||i===4){const p=see===100?[rx+188,149]:[rx-2,69];
      arrow(g,[174,i===2?126:206],p,ac,1.8,[6,4]);}
    rrect(g,rx,210,340,62,8,TC('#f8f7f3'),css('--line'));
    const rv=i===0?'T1 tạo read view: "chỉ thấy những gì đã commit tới lúc này".'
      :i===4&&iso==='RC'?'READ COMMITTED: mỗi câu SELECT tạo read view mới, nên thấy 80.'
      :i===4?'REPEATABLE READ: vẫn dùng read view từ bước 1, nên vẫn là 100.'
      :i===5?'Không còn ai cần bản 100: purge dọn undo log.':'Read view của T1 vẫn giữ nguyên.';
    const words=rv.split(' ');let l1='',l2='';words.forEach(w=>{(l1+w).length<52&&!l2?l1+=w+' ':l2+=w+' ';});
    text(g,l1,rx+12,230,ink,'left',12);text(g,l2,rx+12,250,ink,'left',12);
    const caps=['T1 bắt đầu và đọc: 100.','T2 sửa thành 80 nhưng <b>chưa commit</b>. Hàng trong bảng đã là 80, bản 100 được cất vào <b>undo log</b>, hàng mới trỏ về nó.',
      'T1 đọc lại: bản 80 thuộc transaction chưa commit, nên T1 đi theo chuỗi về bản 100. <b>Không phải chờ lock</b>.',
      'T2 COMMIT. Bản 80 giờ đã commit.',
      iso==='RR'?'<b>REPEATABLE READ</b> (mặc định MySQL): T1 vẫn thấy <b>100</b>, vì snapshot tạo từ đầu transaction. Đọc bao nhiêu lần cũng ra cùng kết quả.'
        :'<b>READ COMMITTED</b>: mỗi câu lệnh có snapshot mới, nên T1 thấy <b>80</b>. Cùng transaction, hai lần đọc ra hai kết quả.',
      'T1 COMMIT. Không transaction nào còn cần bản 100, luồng purge xóa nó khỏi undo log.'];
    return caps[i];
  };
  const p=player(box,6,draw,1700);
  seg(top,[['RR','REPEATABLE READ'],['RC','READ COMMITTED']],iso,v=>{iso=v;p.show(p.cur());});
})();

/* ==========================================================
   7. Lock và deadlock
   ========================================================== */
(()=>{
  const box=$('w_lock'),W=760,H=260,[cv,g]=makeCanvas(box,W,H);
  const top=el('div',{className:'controls'},box);box.insertBefore(top,cv.parentNode);
  let mode='bad';
  /* h: [T1 giữ, T2 giữ], w: [T1 chờ, T2 chờ] với 'A'/'B' */
  const S={
    bad:[
      ['T1: <code>UPDATE accounts ... WHERE id = 1</code> (An). T1 khóa hàng A.',{h1:['A'],h2:[],w1:null,w2:null},['UPDATE A ✓',''] ],
      ['T2: <code>UPDATE accounts ... WHERE id = 2</code> (Bình). T2 khóa hàng B.',{h1:['A'],h2:['B'],w1:null,w2:null},['UPDATE A ✓','UPDATE B ✓']],
      ['T1 muốn cộng tiền cho Bình: <code>UPDATE ... id = 2</code>. B đang bị T2 giữ, T1 <b>chờ</b>.',{h1:['A'],h2:['B'],w1:'B',w2:null},['UPDATE B …chờ','UPDATE B ✓']],
      ['T2 muốn cộng tiền cho An: <code>UPDATE ... id = 1</code>. A đang bị T1 giữ, T2 <b>chờ</b>. Hai bên chờ nhau mãi: <b>deadlock</b>.',{h1:['A'],h2:['B'],w1:'B',w2:'A',cyc:1},['UPDATE B …chờ','UPDATE A …chờ']],
      ['InnoDB phát hiện vòng chờ, <b>rollback T2</b> (bên tốn ít công hơn): <code>ERROR 1213: Deadlock found</code>. T2 nhả B, T1 lấy được B.',{h1:['A','B'],h2:[],w1:null,w2:null,dead:1},['UPDATE B ✓','ROLLBACK ✗']],
      ['T1 COMMIT. Ứng dụng bắt lỗi 1213 và <b>retry</b> T2 từ đầu, lần này chạy trơn tru.',{h1:[],h2:[],w1:null,w2:null},['COMMIT','retry…']]],
    good:[
      ['Quy ước: luôn khóa <b>id nhỏ trước</b>. T1 khóa A (id 1).',{h1:['A'],h2:[],w1:null,w2:null},['UPDATE A ✓','']],
      ['T2 cũng phải khóa A trước (id 1 &lt; 2). A đang bị T1 giữ, T2 <b>chờ</b>, chưa giữ gì cả.',{h1:['A'],h2:[],w1:null,w2:'A'},['','UPDATE A …chờ']],
      ['T1 khóa tiếp B. Không ai giữ B nên lấy được ngay.',{h1:['A','B'],h2:[],w1:null,w2:'A'},['UPDATE B ✓','']],
      ['T1 COMMIT, nhả cả A và B.',{h1:[],h2:[],w1:null,w2:'A'},['COMMIT','']],
      ['T2 lấy được A, rồi B. Chỉ phải chờ một chút, <b>không có vòng chờ</b>.',{h1:[],h2:['A','B'],w1:null,w2:null},['','UPDATE A ✓, B ✓']],
      ['T2 COMMIT. Cùng một thứ tự khóa thì không thể có deadlock giữa hai transaction này.',{h1:[],h2:[],w1:null,w2:null},['','COMMIT']]]
  };
  const P={T1:[120,130],T2:[640,130],A:[380,70],B:[380,190]};
  const draw=i=>{
    g.clear();const [cp,st,lg]=S[mode][i],ac=css('--accent'),or=css('--orange'),rd=css('--red'),gr=css('--green'),ink=css('--ink'),mu=css('--muted');
    const edge=(from,to,hold,c)=>{const a=P[from],b=P[to],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
      const s=[a[0]+ux*72,a[1]+uy*36],e=[b[0]-ux*82,b[1]-uy*30];
      if(hold){line(g,s,e,c,3);text(g,'giữ',(s[0]+e[0])/2,(s[1]+e[1])/2-10,c,'center',11,true);}
      else{arrow(g,s,e,c,2.2,[7,5]);text(g,'chờ',(s[0]+e[0])/2,(s[1]+e[1])/2+12,c,'center',11,true);}};
    st.h1.forEach(r=>edge('T1',r,1,ac));st.h2.forEach(r=>edge('T2',r,1,or));
    if(st.w1)edge('T1',st.w1,0,st.cyc?rd:ac);if(st.w2)edge('T2',st.w2,0,st.cyc?rd:or);
    [['A','Hàng A · id 1 · An'],['B','Hàng B · id 2 · Bình']].forEach(([k,l])=>{const [x,y]=P[k];
      rrect(g,x-80,y-24,160,48,9,TC('#fff'),css('--line'),1.4);text(g,l,x,y,ink,'center',13,true);});
    [['T1',ac,TC('#eef4fc')],['T2',or,TC('#fff7ef')]].forEach(([k,c,f])=>{const [x,y]=P[k],dead=k==='T2'&&st.dead;
      rrect(g,x-70,y-34,140,68,10,dead?TC('#fdeeee'):f,dead?rd:c,2);text(g,k,x,y-14,dead?rd:c,'center',15,true);
      text(g,lg[k==='T1'?0:1]||' ',x,y+10,dead?rd:ink,'center',12,true);});
    if(st.cyc){text(g,'🔁 vòng chờ: T1 → B → T2 → A → T1',380,130,rd,'center',13,true);}
    text(g,mode==='bad'?'T1: An → Bình (khóa A rồi B) · T2: Bình → An (khóa B rồi A)':'Cả hai: khóa id nhỏ trước (A rồi B)',380,248,mu,'center',12,true);
    return cp;
  };
  const p=player(box,6,draw,1700);
  seg(top,[['bad','❌ Ngược thứ tự'],['good','✅ Cùng thứ tự']],mode,v=>{mode=v;p.setCount(6);});
})();

/* ==========================================================
   8. Replication lag
   ========================================================== */
(()=>{
  const box=$('w_repl'),W=760,H=250,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const wr=slider(ctl,'Ghi trên source',2,40,1,8,v=>v+'/s'),ap=slider(ctl,'Replica áp dụng',4,40,1,15,v=>v+'/s');
  let src=0,arrived=0,applied=0,accW=0,mark=-1,markT=0,doneT=-1,flight=[],now=0;
  el('button',{className:'btn primary',textContent:'✍️ Đổi tên rồi đọc ở replica',onclick:()=>{src++;flight.push([src,now]);mark=src;markT=now;doneT=-1;}},ctl);
  el('button',{className:'btn',textContent:'↻ Làm lại',onclick:()=>{src=arrived=applied=accW=0;flight=[];mark=-1;doneT=-1;}},ctl);
  const step=dt=>{now+=dt;accW+=dt*+wr.value;while(accW>=1){accW--;src++;flight.push([src,now]);}
    while(flight.length&&now-flight[0][1]>=.35){arrived=flight.shift()[0];}
    applied=Math.min(arrived,applied+dt*+ap.value);
    if(mark>0&&doneT<0&&applied>=mark)doneT=now-markT;
    if(src-applied>2000){src=arrived=applied=0;flight=[];mark=-1;}};
  const draw=()=>{
    g.clear();const ac=css('--accent'),gr=css('--green'),or=css('--orange'),rd=css('--red'),ink=css('--ink'),mu=css('--muted');
    rrect(g,16,20,200,170,12,TC('#eef4fc'),ac,1.6);text(g,'Source (ghi)',116,40,ac,'center',14,true);
    text(g,'binlog tới #'+src,116,70,ink,'center',13,true);
    rrect(g,544,20,200,170,12,TC('#ecf7f1'),gr,1.6);text(g,'Replica (đọc)',644,40,gr,'center',14,true);
    text(g,'relay log tới #'+arrived,644,70,ink,'center',13,true);text(g,'đã áp dụng #'+Math.floor(applied),644,94,ink,'center',13,true);
    const q=Math.max(0,arrived-Math.floor(applied)),lag=q/(+ap.value);
    flight.forEach(([id,t])=>{const f=Math.min(1,(now-t)/.35),x=lerp(222,538,f);circle(g,[x,70+(id%3-1)*10],5,null,id===mark?rd:ac);});
    text(g,'mạng',380,46,mu,'center',11,true);
    const n=Math.min(q,48);for(let k=0;k<n;k++){const x=560+(k%12)*15,y=120+Math.floor(k/12)*12;
      const id=Math.floor(applied)+1+k;rrect(g,x,y,12,9,2,id===mark?rd:or);}
    if(q>48)text(g,'+'+(q-48)+' event',728,180,or,'right',11,true);
    text(g,'Lag ≈ '+lag.toFixed(1)+' s ('+q+' event đang chờ)',380,220,lag>2?rd:lag>.5?or:gr,'center',15,true);
    const bw=300,fr=Math.min(1,lag/10);rrect(g,230,234,bw,8,4,TC('#f1efea'));rrect(g,230,234,Math.max(4,bw*fr),8,4,lag>2?rd:lag>.5?or:gr);
    let s;
    if(mark<0)s=(+wr.value>+ap.value)?'Ghi nhanh hơn replica áp dụng: hàng đợi và <b>lag tăng mãi</b>. Thực tế thường do một transaction lớn, hoặc replica yếu hơn source.'
      :'Replica theo kịp: lag chỉ còn độ trễ mạng. Bấm nút đỏ để thử đọc ngay sau khi ghi.';
    else if(doneT<0)s='User vừa đổi tên (event đỏ #'+mark+'). Đọc ở replica lúc này trả về <b>tên cũ</b>: còn '+Math.max(0,mark-Math.floor(applied))+' event phải áp dụng trước. Đây là đọc <b>stale</b>.';
    else s='Replica đã áp dụng event #'+mark+' sau <b>'+doneT.toFixed(1)+' s</b>. Trong khoảng đó, ai đọc từ replica đều thấy tên cũ. Màn hình của chính user này nên đọc từ source.';
    setHTML(cap,s);
  };
  animLoop(box,dt=>{step(dt);draw();});draw();
})();

/* ==========================================================
   9. Connection pool
   ========================================================== */
(()=>{
  const box=$('w_pool'),W=760,H=270,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const rate=slider(ctl,'Request/giây',100,5000,100,800),mo=slider(ctl,'MaxOpenConns',5,100,5,25);
  let unl=false;check(ctl,'Không giới hạn (0)',v=>{unl=v;reset();});
  const QT=.04,MAXC=151,TO=1;
  let busy,openN,queue,acc,ok,timeout,refused,t;
  const reset=()=>{busy=[];openN=0;queue=[];acc=0;ok=0;timeout=0;refused=0;t=0;};reset();
  rate.addEventListener('input',reset);mo.addEventListener('input',reset);
  const step=dt=>{t+=dt;const lim=unl?Infinity:+mo.value;
    busy=busy.map(x=>x-dt).filter(x=>{if(x<=0){ok++;return false;}return true;});
    acc+=dt*+rate.value;while(acc>=1){acc--;queue.push(t);}
    while(queue.length&&t-queue[0]>TO){queue.shift();timeout++;}
    while(queue.length){
      if(busy.length<openN){queue.shift();busy.push(QT);continue;}
      if(openN<lim){if(openN>=MAXC){queue.shift();refused++;continue;}openN++;continue;}
      break;}
  };
  const draw=()=>{
    g.clear();const ac=css('--accent'),gr=css('--green'),or=css('--orange'),rd=css('--red'),ink=css('--ink'),mu=css('--muted');
    rrect(g,16,20,150,200,12,TC('#f8f7f3'),css('--line'));text(g,'App (goroutine)',91,38,ink,'center',13,true);
    const qn=queue.length,qh=Math.min(150,qn/4);rrect(g,56,210-qh,70,qh,4,qn>0?rgba(or,.6):TC('#f1efea'));
    text(g,qn+' đang chờ',91,64,qn>0?or:mu,'center',13,true);
    rrect(g,196,20,330,200,12,TC('#eef4fc'),ac,1.4);text(g,'Pool: '+openN+' conn mở ('+busy.length+' bận)',361,38,ac,'center',13,true);
    const shown=Math.min(openN,160);for(let k=0;k<shown;k++){const x=208+(k%16)*19.5,y=54+Math.floor(k/16)*16;
      rrect(g,x,y,16,12,3,k<busy.length?gr:TC('#fff'),k<busy.length?null:css('--line'));}
    rrect(g,556,20,188,200,12,TC('#fff7ef'),or,1.4);text(g,'MySQL',650,38,or,'center',14,true);
    text(g,'max_connections = '+MAXC,650,62,ink,'center',12);text(g,'thread đang dùng: '+openN,650,84,openN>=MAXC?rd:ink,'center',12,true);
    const fr=Math.min(1,openN/MAXC);rrect(g,576,100,148,12,6,TC('#f1efea'));rrect(g,576,100,Math.max(4,148*fr),12,6,fr>=1?rd:fr>.7?or:gr);
    arrow(g,[168,120],[194,120],mu,1.5);arrow(g,[528,120],[554,120],mu,1.5);
    const sec=Math.max(t,.5);
    text(g,'Xong: '+Math.round(ok/sec)+'/s',30,246,gr,'left',13,true);
    text(g,'Timeout (chờ > 1 s): '+timeout,200,246,timeout?rd:mu,'left',13,true);
    text(g,'Too many connections: '+refused,470,246,refused?rd:mu,'left',13,true);
    const capRate=Math.round((unl?MAXC:+mo.value)/QT);let s;
    if(unl&&refused)s='<b>Không giới hạn:</b> pool cứ mở thêm connection tới khi chạm <code>max_connections</code> = 151, rồi request bị từ chối <code>Too many connections</code>. Nhiều instance cùng làm vậy thì database sập trước.';
    else if(unl)s='<b>Không giới hạn:</b> tải nhẹ thì ổn. Tăng request/giây lên trên ~3.800 để thấy chuyện gì xảy ra.';
    else if(+rate.value>capRate)s=`Pool tối đa ${mo.value} conn × 25 query/s = <b>${capRate} query/s</b>, ít hơn tải ${rate.value}/s. Request <b>xếp hàng trong app</b> rồi timeout, nhưng database vẫn được bảo vệ. Cách sửa: tối ưu query, hoặc tăng pool nếu database còn sức.`;
    else s=`Đủ sức: ${mo.value} conn × 25 = ${capRate} query/s ≥ ${rate.value}/s. Pool tái sử dụng connection, không mở mới mỗi request.`;
    setHTML(cap,s);
  };
  animLoop(box,dt=>{step(dt);draw();});draw();
})();

})();
