/* ==========================================================
   Trino: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { eco: ["var(--c1)", 50, "bối cảnh"], fb: ["var(--c4)", 76, "Presto ở Facebook"], co: ["var(--c2)", 102, "công ty, dịch vụ"], trino: ["var(--c5)", 128, "Trino"] }, [
      ["2008", "eco", "Hive ở Facebook", "Facebook viết Hive để chạy SQL trên Hadoop. Mỗi câu SQL được dịch thành các job MapReduce, ghi kết quả trung gian xuống đĩa, nên mất từ vài phút tới vài giờ."],
      ["2010", "eco", "Bài báo Dremel của Google", "Google mô tả Dremel: truy vấn tương tác trên dữ liệu cỡ petabyte trong vài giây, bằng cách lưu theo cột và chạy song song trên cây máy chủ. Cả ngành bắt đầu đi tìm SQL tương tác trên dữ liệu lớn."],
      ["2012", "fb", "Presto ra đời ở Facebook", "Martin Traverso, Dain Sundstrom, David Phillips và Eric Hwang bắt đầu viết Presto để query kho Hive hàng trăm petabyte một cách tương tác: xử lý trong bộ nhớ, pipeline giữa các stage, không đi qua MapReduce."],
      ["2013", "fb", "Mở mã nguồn Presto", "Tháng 11 năm 2013 Facebook mở mã nguồn Presto. Kiến trúc connector cho phép đọc không chỉ Hive mà cả nhiều nguồn khác."],
      ["2016", "co", "Amazon Athena dùng Presto", "AWS ra mắt Athena, dịch vụ query dữ liệu trên S3 bằng SQL, xây trên Presto. Presto trở thành engine phổ biến cho data lake."],
      ["2017", "co", "Thành lập Starburst", "Starburst được lập ra để hỗ trợ Presto cho doanh nghiệp. Về sau đây là công ty đứng sau Trino."],
      ["2019", "trino", "Tách nhánh PrestoSQL", "Các tác giả gốc đã rời Facebook, tiếp tục phát triển dự án dưới tên PrestoSQL với Presto Software Foundation. Facebook giữ nhánh PrestoDB và đưa nó vào Linux Foundation."],
      ["2020", "trino", "Đổi tên thành Trino", "Tháng 12 năm 2020, PrestoSQL đổi tên thành Trino để tránh nhầm với nhánh PrestoDB. Code, cộng đồng và các tác giả gốc giữ nguyên."],
      ["2022", "trino", "Fault-tolerant execution", "Trino thêm chế độ chạy chịu lỗi: kết quả trung gian được ghi ra bộ nhớ ngoài, task lỗi được chạy lại, nên dùng được cho các job ETL dài chứ không chỉ query tương tác."],
    ], 2);

/* ==========================================================
   1. Trước / sau khi có Trino
   ========================================================== */
(()=>{
  const box=$('w_intro'),W=900,H=300,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box); let target=0,m=0,ph=0;
  const cap=el('div',{className:'readout'},box);
  const msg=[`<b>ETL truyền thống:</b> mỗi nguồn cần một pipeline copy dữ liệu sang kho, thường chạy theo lịch nên dữ liệu <b>trễ</b> vài giờ tới một ngày. Thêm nguồn = viết thêm pipeline. Bù lại query trên kho nhanh và không làm phiền DB nguồn.`,
             `<b>Với Trino:</b> analyst viết SQL vào Trino, Trino đọc trực tiếp nguồn <b>lúc query chạy</b>, chỉ lấy phần cần thiết. Dữ liệu luôn mới, thêm nguồn = thêm một file catalog. Đổi lại tốc độ phụ thuộc nguồn, và query nặng tạo tải lên DB nguồn. Thực tế hai cách thường đi cùng nhau: Trino query lakehouse và JOIN sang nguồn sống.`];
  seg(ctl,[[0,'🏭 Trước: ETL vào kho'],[1,'⚡ Sau: Trino query tại chỗ']],0,v=>{target=v;cap.innerHTML=msg[v];});
  cap.innerHTML=msg[0];
  const S=[['🐘 PostgreSQL',50],['🍃 MongoDB',117],['🟥 Redis',184],['🪣 S3 / Iceberg',251]].map(([n,y],i)=>({n,p:[100,y],i}));
  const BI=[810,150], ETL=[370,150], DW=[590,150], TR=[470,150];
  const node=(p,w,h,label,sub,fill,stroke)=>{rrect(g,p[0]-w/2,p[1]-h/2,w,h,12,fill,stroke,1.6);text(g,label,p[0],p[1]-(sub?9:0),css('--ink'),'center',15,true);if(sub)text(g,sub,p[0],p[1]+13,css('--muted'),'center',11.5);};
  const draw=()=>{g.clear();
    if(m<.99){g.globalAlpha=1-m;
      S.forEach(s=>{const a=[s.p[0]+75,s.p[1]],b=[ETL[0]-70,ETL[1]+(s.i-1.5)*14];arrow(g,a,b,css('--line'),1.4);circle(g,lerpP(a,b,(ph*.35+s.i*.25)%1),3.5,null,K(s.i));});
      arrow(g,[ETL[0]+70,ETL[1]],[DW[0]-80,DW[1]],css('--line'),2);circle(g,lerpP([ETL[0]+70,ETL[1]],[DW[0]-80,DW[1]],(ph*.35)%1),4,null,css('--orange'));
      arrow(g,[DW[0]+80,DW[1]],[BI[0]-62,BI[1]],css('--line'),2);
      node(ETL,140,74,'ETL jobs','chạy mỗi đêm ⏰',TC('#fff7ef'),css('--orange'));
      node(DW,160,84,'🏛️ Data Warehouse','bản copy (trễ ~1 ngày)',TC('#f3effd'),css('--purple'));
      g.globalAlpha=1;}
    if(m>.01){g.globalAlpha=m;
      S.forEach(s=>{const a=[TR[0]-80,TR[1]+(s.i-1.5)*16],b=[s.p[0]+75,s.p[1]];line(g,a,b,css('--accent'),1.4,[5,4]);
        circle(g,lerpP(b,a,(ph*.55+s.i*.21)%1),3.5,null,K(s.i));});
      arrow(g,[BI[0]-62,BI[1]-8],[TR[0]+82,TR[1]-8],css('--muted'),1.6);text(g,'SQL',(BI[0]+TR[0])/2+10,TR[1]-22,css('--muted'),'center',12,true);
      arrow(g,[TR[0]+82,TR[1]+10],[BI[0]-62,BI[1]+10],css('--green'),1.8);text(g,'kết quả',(BI[0]+TR[0])/2+10,TR[1]+28,css('--green'),'center',12,true);
      node(TR,160,96,'🐰 Trino','coordinator + workers',TC('#eef4fc'),css('--accent'));
      text(g,'đọc tại chỗ khi query chạy',275,290,css('--accent'),'center',12,true);
      g.globalAlpha=1;}
    S.forEach(s=>{rrect(g,s.p[0]-75,s.p[1]-22,150,44,10,TC('#fff'),css('--line'),1.2);text(g,s.n,s.p[0],s.p[1],css('--ink'),'center',14,true);});
    node(BI,120,60,'📊 BI / Analyst','',TC('#fff'),css('--line'));
    text(g,'Nguồn dữ liệu',100,14,css('--muted'),'center',12);
  };
  animLoop(box,dt=>{ph+=dt;m+=(target-m)*Math.min(1,dt*4);draw();});draw();
})();

/* ==========================================================
   2. Bản đồ cụm Trino
   ========================================================== */
(()=>{
  const box=$('w_arch'),W=900,H=360,[cv,g]=makeCanvas(box,W,H);
  const chips=el('div',{className:'chips'},box), cap=el('div',{className:'readout'},box);
  const INFO={
    client:['💻 Client','CLI, JDBC, Python, Go, DBeaver, Superset… gửi SQL qua <b>HTTP</b> tới coordinator và kéo kết quả về theo <code>nextUri</code>. Client không bao giờ nói chuyện trực tiếp với worker.'],
    coord:['🧠 Coordinator','"Bộ não": parse, phân tích, lập và tối ưu kế hoạch, chia query thành stage/task, giao split cho worker, theo dõi tiến độ và trả kết quả. <b>Chỉ có một</b> trong cụm.'],
    worker:['⚙️ Worker','"Cơ bắp": chạy task, đọc split qua connector, lọc, tính toán, JOIN trong RAM, trao đổi dữ liệu với worker khác. Thêm worker = thêm sức xử lý song song.'],
    conn:['🔌 Connector / Catalog','Plugin nói chuyện với nguồn. Trên coordinator: lấy metadata, liệt kê split, nhận điều kiện được đẩy xuống. Trên worker: đọc dữ liệu thật. Mỗi file <code>etc/catalog/*.properties</code> = một catalog.'],
    split:['🧩 Split','Một lát dữ liệu nguồn (một file Parquet, một khoảng dòng, một shard…). Coordinator giao split cho task trên worker; nhiều split = đọc song song.'],
    exch:['🔀 Exchange','Dữ liệu chuyển giữa các stage qua mạng, ví dụ chia lại theo hash khóa JOIN. Mỗi <code>Exchange</code>/<code>RemoteSource</code> trong EXPLAIN là một lần dữ liệu di chuyển.'],
    page:['📄 Page','Lô vài nghìn hàng lưu theo <b>cột</b>. Đơn vị dữ liệu chảy giữa các operator và giữa các worker (các khối sọc đang chạy trên hình).']};
  let hl=null,ph=0;
  Object.entries(INFO).forEach(([k,[n]])=>{const c=el('span',{className:'chip',textContent:n},chips);
    const on=()=>{hl=k;[...chips.children].forEach(x=>x.classList.toggle('on',x===c));cap.innerHTML='<b>'+n+'</b>: '+INFO[k][1];};
    c.onmouseenter=on;c.onclick=on;});
  cap.innerHTML='Chọn một khái niệm bên trên.';
  const CL=[30,145,130,70],CO=[220,95,230,170],WK=[[540,22,170,88],[540,136,170,88],[540,250,170,88]],SR=[['🐘 PostgreSQL',58],['🍃 MongoDB',180],['🟥 Redis',302]];
  const A=k=>hl===null||hl===k?1:.22;
  const pageBlk=(p,c)=>{for(let i=0;i<3;i++)rrect(g,p[0]-9+i*6,p[1]-6,5,12,1.5,c);};
  const draw=()=>{g.clear();
    // client <-> coord
    g.globalAlpha=Math.max(A('client'),A('coord'))*(hl==='client'||hl==='coord'||hl===null?1:.6);
    arrow(g,[CL[0]+CL[2],CL[1]+22],[CO[0],CL[1]+22],css('--muted'),1.6);arrow(g,[CO[0],CL[1]+48],[CL[0]+CL[2],CL[1]+48],css('--green'),1.6);
    text(g,'HTTP',190,CL[1]+8,css('--muted'),'center',11);
    // coord -> workers (tasks)
    g.globalAlpha=hl===null||hl==='coord'||hl==='split'||hl==='worker'?1:.22;
    WK.forEach(w=>line(g,[CO[0]+CO[2],CO[1]+85],[w[0],w[1]+20],css('--accent'),1.3,[4,4]));
    text(g,'task + split',495,72,css('--accent'),'center',11.5,true);
    // workers <-> sources
    g.globalAlpha=hl===null||hl==='conn'||hl==='worker'||hl==='page'?1:.22;
    WK.forEach((w,i)=>SR.forEach(([n,y],j)=>line(g,[w[0]+w[2],w[1]+44],[790,y],i===j?css('--line'):TC('#ece9e2'),i===j?1.5:1)));
    // exchange
    g.globalAlpha=A('exch');
    [[WK[0],WK[1]],[WK[1],WK[2]]].forEach(([a,b])=>{arrow(g,[a[0]+60,a[1]+a[3]],[b[0]+60,b[1]],css('--purple'),2);arrow(g,[b[0]+110,b[1]],[a[0]+110,a[1]+a[3]],css('--purple'),2);});
    // pages moving
    g.globalAlpha=A('page');
    WK.forEach((w,i)=>{const t=(ph*.45+i*.3)%1;pageBlk(lerpP([790,SR[i][1]],[w[0]+w[2],w[1]+44],t),K(i));});
    pageBlk(lerpP([WK[0][0]+60,WK[0][1]+WK[0][3]],[WK[1][0]+60,WK[1][1]],(ph*.6)%1),css('--purple'));
    pageBlk(lerpP([WK[1][0]+110,WK[1][1]],[WK[0][0]+110,WK[0][1]+WK[0][3]],(ph*.6+.5)%1),css('--purple'));
    // nodes
    g.globalAlpha=A('client');rrect(g,...CL,12,TC('#fff'),hl==='client'?css('--accent'):css('--line'),hl==='client'?2.5:1.2);text(g,'💻 Client',CL[0]+CL[2]/2,CL[1]+CL[3]/2,css('--ink'),'center',14,true);
    g.globalAlpha=Math.max(A('coord'),hl==='conn'?1:0);
    rrect(g,...CO,14,TC('#eef4fc'),hl==='coord'?css('--accent'):TC('#bcd5f3'),hl==='coord'?2.5:1.5);text(g,'🧠 Coordinator',CO[0]+CO[2]/2,CO[1]+22,css('--ink'),'center',15,true);
    ['Parser · Analyzer','Planner · Optimizer','Scheduler'].forEach((s,i)=>{rrect(g,CO[0]+18,CO[1]+44+i*32,CO[2]-36,26,8,TC('#fff'),css('--faint'));text(g,s,CO[0]+CO[2]/2,CO[1]+57+i*32,css('--muted'),'center',12);});
    g.globalAlpha=A('conn');rrect(g,CO[0]+CO[2]-34,CO[1]+CO[3]-24,30,20,6,TC('#fff7ef'),css('--orange'));text(g,'🔌',CO[0]+CO[2]-19,CO[1]+CO[3]-14,null,'center',12);
    text(g,'metadata, split',CO[0]+CO[2]-40,CO[1]+CO[3]-14,css('--orange'),'right',11);
    WK.forEach((w,i)=>{g.globalAlpha=A('worker');rrect(g,...w,12,TC('#fff'),hl==='worker'?css('--accent'):css('--line'),hl==='worker'?2.5:1.3);text(g,'⚙️ Worker '+(i+1),w[0]+14,w[1]+18,css('--ink'),'left',13.5,true);
      g.globalAlpha=A('split');for(let s=0;s<3;s++)rrect(g,w[0]+14+s*22,w[1]+40,17,17,4,rgba(K(i).startsWith('#')?K(i):TC('#2a78d6'),.25),K(i),1.2);
      text(g,'splits',w[0]+82,w[1]+49,css('--muted'),'left',11);
      g.globalAlpha=A('conn');rrect(g,w[0]+w[2]-28,w[1]+34,24,20,6,TC('#fff7ef'),css('--orange'));text(g,'🔌',w[0]+w[2]-16,w[1]+44,null,'center',11);});
    SR.forEach(([n,y],j)=>{g.globalAlpha=A('conn');rrect(g,790,y-24,105,48,10,TC('#fff'),css('--line'),1.2);text(g,n,842,y,css('--ink'),'center',12.5,true);});
    g.globalAlpha=A('exch');text(g,'exchange ⇅',WK[0][0]+WK[0][2]+8,(WK[0][1]+WK[0][3]+WK[1][1])/2,css('--purple'),'left',11.5,true);
    g.globalAlpha=1;
  };
  animLoop(box,dt=>{ph+=dt;draw();});draw();
})();

/* ==========================================================
   3. Vòng đời một query
   ========================================================== */
(()=>{
  const box=$('w_life'),W=900,H=380,[cv,g]=makeCanvas(box,W,H);
  let cur=0,ph=0;
  const CL=[15,150,100,60],CO=[150,20,260,340],WK=[[480,40,150,84],[480,148,150,84],[480,256,150,84]],PG=[700,55,180,70],MG=[700,255,180,70];
  const OR=css('--orange'),GR=css('--green');
  const STEPS=[
    '① Client gửi câu SQL bằng <code>POST /v1/statement</code>. Coordinator trả về ngay <code>id</code> + <code>nextUri</code>; query ở trạng thái <b>QUEUED</b> (resource group có thể giữ nó chờ nếu cụm đang bận).',
    '② <b>Parse</b> thành cây cú pháp, <b>Analyzer</b> hỏi connector metadata: catalog <code>postgresql</code> có bảng <code>orders</code> không, cột <code>customer_id</code> kiểu gì… Sai tên cột hay kiểu không khớp → lỗi ngay ở đây, chưa đọc dòng dữ liệu nào.',
    '③ <b>Planner + Optimizer</b> lập kế hoạch và tối ưu: đẩy filter/cột cần đọc xuống connector, chọn thứ tự JOIN, chọn broadcast hay partitioned dựa trên thống kê. Query sang <b>PLANNING</b>.',
    '④ Kế hoạch được cắt thành các <b>fragment/stage</b> tại những chỗ dữ liệu phải đi qua mạng: Stage 2 quét orders, Stage 3 quét customers, Stage 1 JOIN, Stage 0 gom kết quả.',
    '⑤ <b>Scheduler</b> hỏi connector danh sách <b>split</b>, tạo <b>task</b> cho từng stage trên các worker và giao split cho chúng. Query sang <b>RUNNING</b>.',
    '⑥ Mỗi worker đọc split được giao qua connector (cam = orders từ PostgreSQL, xanh = customers từ MongoDB), lọc và chọn cột ngay khi đọc. Dữ liệu chảy thành từng <b>page</b> theo cột.',
    '⑦ <b>Exchange</b>: hàng được chia lại theo <code>hash(customer_id)</code> để hàng cùng khóa về cùng worker (partitioned join). Nếu là broadcast thì chỉ phía build được nhân bản tới mọi worker.',
    '⑧ Mỗi worker hash join phần của mình, kết quả chảy về stage output. Client gọi <code>GET nextUri</code> lấy từng phần: kết quả đầu tiên có thể tới <b>trước khi</b> query chạy xong.',
    '⑨ Hết dữ liệu: response cuối không còn <code>nextUri</code>, query <b>FINISHED</b>, bộ nhớ trên worker được giải phóng. Mọi thứ chạy trong RAM, không ghi trung gian xuống đĩa (trừ khi bật spill hoặc fault-tolerant execution).'];
  const STATE=['QUEUED','QUEUED','PLANNING','PLANNING','RUNNING','RUNNING','RUNNING','RUNNING','FINISHED'];
  const pill=(i,label,on)=>{const y=CO[1]+44+i*34;rrect(g,CO[0]+16,y,CO[2]-32,26,8,on?TC('#2a78d6'):TC('#fff'),on?css('--accent'):css('--faint'),1.2);text(g,label,CO[0]+CO[2]/2,y+13,on?TC('#fff'):css('--muted'),'center',12.5,true);};
  const render=()=>{const i=cur;g.clear();
    // nodes
    rrect(g,...CL,12,TC('#fff'),i===0||i>=7?css('--accent'):css('--line'),1.5);text(g,'💻 Client',CL[0]+CL[2]/2,CL[1]+CL[3]/2,css('--ink'),'center',13.5,true);
    rrect(g,...CO,14,TC('#eef4fc'),TC('#bcd5f3'),1.5);text(g,'🧠 Coordinator',CO[0]+CO[2]/2,CO[1]+20,css('--ink'),'center',15,true);
    pill(0,'Parser · Analyzer',i===1);pill(1,'Planner · Optimizer',i===2||i===3);pill(2,'Scheduler',i===4);
    const st=STATE[i],sc=st==='FINISHED'?css('--green'):st==='RUNNING'?css('--accent'):css('--orange');
    rrect(g,CO[0]+60,CO[1]+CO[3]-34,CO[2]-120,24,12,TC('#fff'),sc,1.5);text(g,'state: '+st,CO[0]+CO[2]/2,CO[1]+CO[3]-22,sc,'center',12,true);
    // plan tree
    if(i>=2&&i<=8){const X=CO[0]+CO[2]/2,Y=CO[1]+160,col=i>=3;
      const N=[['Output',X,Y,0],['Join',X,Y+42,1],['Scan orders',X-62,Y+88,2],['Scan customers',X+62,Y+88,3]];
      line(g,[X,Y+10],[X,Y+32],css('--line'),1.3);line(g,[X,Y+52],[X-62,Y+78],css('--line'),1.3);line(g,[X,Y+52],[X+62,Y+78],css('--line'),1.3);
      N.forEach(([n,x,y,s])=>{const c=col?K(s===2?1:s===3?2:s===1?3:0):css('--line');const w=n.length*7+20;
        rrect(g,x-w/2,y-11,w,22,7,col?rgba(c,.13):TC('#fff'),c,1.3);text(g,n,x,y,css('--ink'),'center',11.5,true);
        if(col)text(g,'S'+s,x+w/2+10,y,c,'center',11,true);});
      if(col)text(g,'cắt tại các Exchange → 4 stage',X,Y+118,css('--muted'),'center',11.5);}
    WK.forEach((w,k)=>{rrect(g,...w,12,TC('#fff'),i>=4&&i<=7?css('--accent'):css('--line'),1.4);text(g,'⚙️ Worker '+(k+1),w[0]+12,w[1]+16,css('--ink'),'left',13,true);
      if(i>=4){for(let s=0;s<2;s++){rrect(g,w[0]+12+s*20,w[1]+34,15,15,3,rgba(OR,.25),OR,1.2);}for(let s=0;s<2;s++){rrect(g,w[0]+56+s*20,w[1]+34,15,15,3,rgba(GR,.25),GR,1.2);}
        text(g,i>=7?'hash join ✓':'task S1·S2·S3',w[0]+12,w[1]+66,i>=7?css('--green'):css('--muted'),'left',11.5,i>=7);}});
    rrect(g,...PG,12,TC('#fff'),css('--line'),1.3);text(g,'🐘 PostgreSQL',PG[0]+PG[2]/2,PG[1]+25,css('--ink'),'center',14,true);text(g,'public.orders',PG[0]+PG[2]/2,PG[1]+48,OR,'center',12,true);
    rrect(g,...MG,12,TC('#fff'),css('--line'),1.3);text(g,'🍃 MongoDB',MG[0]+MG[2]/2,MG[1]+25,css('--ink'),'center',14,true);text(g,'crm.customers',MG[0]+MG[2]/2,MG[1]+48,GR,'center',12,true);
    // arrows per step
    const ca=[CL[0]+CL[2],CL[1]+20],cb=[CO[0],CL[1]+20];
    if(i===0){arrow(g,ca,cb,css('--accent'),2.5);text(g,'POST',132,CL[1]+6,css('--accent'),'center',11,true);circle(g,lerpP(ca,cb,(ph*.8)%1),4,null,css('--accent'));}
    if(i===1){[[PG[0],PG[1]+35],[MG[0],MG[1]+35]].forEach(p=>{line(g,[CO[0]+CO[2],CO[1]+57],p,css('--orange'),1.4,[5,4]);});text(g,'metadata?',555,22,css('--orange'),'center',12,true);}
    if(i===4){WK.forEach(w=>{const a=[CO[0]+CO[2],CO[1]+125],b=[w[0],w[1]+42];arrow(g,a,b,css('--accent'),1.6);circle(g,lerpP(a,b,(ph*.7)%1),3.5,null,css('--accent'));});text(g,'task + split',445,135,css('--accent'),'center',11,true);
      [[PG[0],PG[1]+35],[MG[0],MG[1]+35]].forEach(p=>line(g,[CO[0]+CO[2],CO[1]+125],p,css('--line'),1,[3,4]));}
    if(i===5){WK.forEach((w,k)=>{const a1=[PG[0],PG[1]+35],a2=[MG[0],MG[1]+35],b=[w[0]+w[2],w[1]+42];line(g,a1,b,rgba(OR,.4),1.2);line(g,a2,b,rgba(GR,.4),1.2);
        circle(g,lerpP(a1,b,(ph*.6+k*.33)%1),4,null,OR);circle(g,lerpP(a2,b,(ph*.6+k*.33+.5)%1),4,null,GR);});}
    if(i===6){const pairs=[[0,1],[1,2],[0,2]];pairs.forEach(([a,b],k)=>{const A_=[WK[a][0]+WK[a][2]-10,WK[a][1]+70],B_=[WK[b][0]+WK[b][2]-10,WK[b][1]+14];
        g.strokeStyle=css('--purple');g.lineWidth=1.6;g.beginPath();g.moveTo(A_[0],A_[1]);g.quadraticCurveTo(A_[0]+40+k*18,(A_[1]+B_[1])/2,B_[0],B_[1]);g.stroke();
        const t=(ph*.7+k*.3)%1,u=1-t,P=[u*u*A_[0]+2*u*t*(A_[0]+40+k*18)+t*t*B_[0],u*u*A_[1]+2*u*t*((A_[1]+B_[1])/2)+t*t*B_[1]];circle(g,P,4,null,k%2?OR:GR);});
      text(g,'hash(customer_id)',WK[0][0]+WK[0][2]/2,WK[0][1]-12,css('--purple'),'center',12,true);}
    if(i===7){WK.forEach((w,k)=>{if(k===0)return;const a=[w[0]+20,w[1]],b=[WK[0][0]+20,WK[0][1]+WK[0][3]];arrow(g,a,b,css('--green'),1.5);});
      const a=[WK[0][0],WK[0][1]+40],b=[CO[0]+CO[2],CO[1]+40];arrow(g,a,b,css('--green'),2);circle(g,lerpP(a,b,(ph*.7)%1),4,null,css('--green'));
      const c1=[CO[0],CL[1]+44],c2=[CL[0]+CL[2],CL[1]+44];arrow(g,c1,c2,css('--green'),2.5);circle(g,lerpP(c1,c2,(ph*.8)%1),4,null,css('--green'));text(g,'GET nextUri',CL[0]+CL[2]/2,CL[1]+CL[3]+16,css('--green'),'center',11.5,true);}
    if(i===8){text(g,'✓ không còn nextUri',CL[0]+CL[2]/2,CL[1]+CL[3]+16,css('--green'),'center',12,true);}
  };
  const pl=player(box,STEPS.length,k=>{cur=k;render();return STEPS[k];},1800);
  animLoop(box,dt=>{ph+=dt;render();});
})();

/* ==========================================================
   4. MongoDB: document → row
   ========================================================== */
(()=>{
  const box=$('w_mongo'),ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';ctl.style.marginBottom='12px';
  const wrap=el('div',{},box),L=el('div',{className:'mdocs'},wrap),R=el('div',{},wrap),cap=el('div',{className:'readout'},box);R.style.marginTop='12px';
  let mode=0,sel=-1;
  const DOCS=[
    [`{ <span class="k">_id</span>: ObjectId("65f1…a1"),\n  <span class="k">customer_id</span>: 1, <span class="k">name</span>: "An",\n  <span class="k">vip</span>: true,\n  <span class="k">address</span>: { <span class="k">city</span>: "Hà Nội" },\n  <span class="k">tags</span>: ["app", "new"] }`,
     `{ <span class="k">_id</span>: ObjectId("65f1…a1"),\n  <span class="k">customer_id</span>: 1, <span class="k">name</span>: "An",\n  <span class="k">vip</span>: true,\n  <span class="k">address</span>: { <span class="k">city</span>: "Hà Nội" },\n  <span class="k">tags</span>: ["app", "new"] }`],
    [`{ <span class="k">_id</span>: ObjectId("65f1…b2"),\n  <span class="k">customer_id</span>: 2, <span class="k">name</span>: "Bình",\n  <span class="k">vip</span>: false,\n  <span class="k">address</span>: { <span class="k">city</span>: "HCM" },\n  <span class="k">tags</span>: ["web"] }`,
     `{ <span class="k">_id</span>: ObjectId("65f1…b2"),\n  <span class="k">customer_id</span>: 2, <span class="k">name</span>: "Bình",\n  <span class="miss">/* không có vip, tags */</span>\n  <span class="k">address</span>: { <span class="k">city</span>: "HCM" } }`],
    [`{ <span class="k">_id</span>: ObjectId("65f1…c3"),\n  <span class="k">customer_id</span>: 3, <span class="k">name</span>: "Chi",\n  <span class="k">vip</span>: true,\n  <span class="k">address</span>: { <span class="k">city</span>: "Đà Nẵng" },\n  <span class="k">tags</span>: [] }`,
     `{ <span class="k">_id</span>: ObjectId("65f1…c3"),\n  <span class="k">customer_id</span>: <span class="bad">"3"</span>, <span class="k">name</span>: "Chi",\n  <span class="k">vip</span>: true, <span class="bad">phone: "0905…"</span>,\n  <span class="k">address</span>: { <span class="k">city</span>: "Đà Nẵng" },\n  <span class="k">tags</span>: [] }`]];
  const ROWS=[
    [['1','An','true','{city=Hà Nội}','[app, new]'],['1','An','true','{city=Hà Nội}','[app, new]']],
    [['2','Bình','false','{city=HCM}','[web]'],['2','Bình',null,'{city=HCM}',null]],
    [['3','Chi','true','{city=Đà Nẵng}','[]'],['⚠ "3"?','Chi','true','{city=Đà Nẵng}','[]']]];
  const COLS=[['customer_id','bigint'],['name','varchar'],['vip','boolean'],['address','row(city varchar)'],['tags','array(varchar)']];
  const TIP=[[`Document 1 → hàng 1. <code>address</code> là object lồng nên thành kiểu <code>ROW</code>, truy cập bằng <code>address.city</code>. <code>tags</code> là mảng nên thành <code>ARRAY</code>. <code>_id</code> là cột ẩn: không hiện với <code>SELECT *</code>, nhưng gọi <code>SELECT _id</code> thì có.`,
              `Document 2 → hàng 2. Mọi document có cùng tập trường và cùng kiểu, nên ánh xạ gọn gàng. Đây là trường hợp lý tưởng.`,
              `Document 3 → hàng 3. Mảng rỗng <code>[]</code> vẫn là <code>ARRAY</code> rỗng, không phải NULL.`],
             [`Document 1 vẫn bình thường. Schema của bảng nằm trong collection <code>_schema</code>, không phải "đoán lại" từ từng document mỗi lần query.`,
              `Document 2 <b>thiếu</b> <code>vip</code> và <code>tags</code> → hai cột đó là <b>NULL</b>. Điều này an toàn, nhưng nhớ rằng <code>WHERE vip = false</code> sẽ <b>không</b> lấy hàng này (NULL ≠ false); cần <code>COALESCE(vip, false)</code>.`,
              `Document 3 có <code>customer_id</code> là <b>chuỗi</b> trong khi schema khai báo <code>bigint</code>: giá trị không khớp kiểu có thể ra NULL hoặc gây kết quả bất ngờ, và JOIN theo cột này sẽ âm thầm bỏ sót hàng. Trường <code>phone</code> không có trong <code>_schema</code> nên <b>không hiện</b> thành cột. → Chạy <code>DESCRIBE</code>, kiểm tra <code>_schema</code>, chuẩn hóa dữ liệu nguồn.`]];
  seg(ctl,[[0,'✅ Document đồng nhất'],[1,'⚠️ Document lệch cấu trúc']],0,v=>{mode=v;render();});
  const render=()=>{L.innerHTML='<p class="lbl" style="grid-column:1/-1;margin:0">Collection crm.customers</p>';
    DOCS.forEach((d,i)=>{const n=el('div',{className:'doc'+(i===sel?' on':''),innerHTML:d[mode]},L);n.onclick=()=>{sel=i;render();};});
    let h='<p class="lbl">SELECT * FROM mongodb.crm.customers</p><div class="scroll"><table class="mini"><tr>'+COLS.map(([c,t])=>`<th>${c}<small>${t}</small></th>`).join('')+'</tr>';
    ROWS.forEach((r,i)=>{h+=`<tr class="${i===sel?'on':''}">`+r[mode].map(v=>v===null?'<td class="null">NULL</td>':v.startsWith('⚠')?`<td class="warn">${v}</td>`:`<td>${v}</td>`).join('')+'</tr>';});
    h+='</table></div><p class="lbl" style="margin-top:14px">Document trong _schema (rút gọn)</p><pre class="json">{ <span class="k">table</span>: <span class="s">"customers"</span>,\n  <span class="k">fields</span>: [\n    { <span class="k">name</span>: <span class="s">"_id"</span>, <span class="k">type</span>: <span class="s">"ObjectId"</span>, <span class="k">hidden</span>: true },\n    { <span class="k">name</span>: <span class="s">"customer_id"</span>, <span class="k">type</span>: <span class="s">"bigint"</span>, <span class="k">hidden</span>: false },\n    { <span class="k">name</span>: <span class="s">"address"</span>, <span class="k">type</span>: <span class="s">"row(city varchar)"</span>, … } … ] }</pre>';
    R.innerHTML=h;
    R.querySelectorAll('tr').forEach((tr,k)=>{if(k>0)tr.style.cursor='pointer',tr.onclick=()=>{sel=k-1;render();};});
    cap.innerHTML=sel<0?(mode?'Ba document có cấu trúc <b>khác nhau</b>. Bấm từng document để xem điều gì xảy ra.':'Ba document có cùng cấu trúc. Bấm vào một document.'):TIP[mode][sel];};
  render();
})();

/* ==========================================================
   5. Redis: key/value → bảng
   ========================================================== */
(()=>{
  const box=$('w_redis'),ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';ctl.style.marginBottom='12px';
  const wrap=el('div',{className:'dgrid'},box),L=el('div',{},wrap),R=el('div',{},wrap),cap=el('div',{className:'readout'},box);
  const U=[['user:1','An','HN'],['user:2','Bình','HCM'],['user:3','Chi','ĐN']];
  const S=s=>`<span class="s">${s}</span>`,Kk=s=>`<span class="k">${s}</span>`,C=s=>`<span class="c">${s}</span>`;
  const MODES={
    none:{redis:U.map(([k,n,c])=>`SET ${k} '{"name":"${n}","city":"${c}"}'`).join('\n'),def:C('# không có file etc/redis/user.json'),
      sql:'SELECT _key, _value FROM redis.default.user',cols:[['_key','varchar'],['_value','varchar']],
      rows:U.map(([k,n,c])=>[k,`{"name":"${n}","city":"${c}"}`]),
      tip:'Không có table definition → chỉ có <b>cột nội bộ</b> (<code>_key</code>, <code>_value</code>, <code>_key_length</code>, <code>_key_corrupt</code>…), mặc định bị ẩn nên phải gọi tên. Value chỉ là một chuỗi, muốn lấy <code>city</code> phải tự <code>json_extract_scalar(_value, \'$.city\')</code>.'},
    json:{redis:U.map(([k,n,c])=>`SET ${k} '{"name":"${n}","city":"${c}"}'`).join('\n'),
      def:`{ ${Kk('"tableName"')}: ${S('"user"')}, ${Kk('"schemaName"')}: ${S('"default"')},\n  ${Kk('"key"')}: { ${Kk('"dataFormat"')}: <span class="h">"raw"</span>,\n    ${Kk('"fields"')}: [ { ${Kk('"name"')}: ${S('"user_key"')}, ${Kk('"type"')}: ${S('"VARCHAR"')} } ] },\n  ${Kk('"value"')}: { ${Kk('"dataFormat"')}: <span class="h">"json"</span>,\n    ${Kk('"fields"')}: [\n      { ${Kk('"name"')}: ${S('"name"')}, ${Kk('"mapping"')}: ${S('"name"')}, ${Kk('"type"')}: ${S('"VARCHAR"')} },\n      { ${Kk('"name"')}: ${S('"city"')}, ${Kk('"mapping"')}: ${S('"city"')}, ${Kk('"type"')}: ${S('"VARCHAR"')} } ] } }`,
      sql:'SELECT * FROM redis.default.user',cols:[['user_key','varchar'],['name','varchar'],['city','varchar']],rows:U,
      tip:'Value là chuỗi JSON, bộ giải mã <code>json</code> lấy từng trường theo <code>mapping</code> thành cột SQL. Value không parse được → cột <code>_value_corrupt = true</code> thay vì làm hỏng query.'},
    hash:{redis:U.map(([k,n,c])=>`HSET ${k} name ${n} city ${c}`).join('\n'),
      def:`{ ${Kk('"tableName"')}: ${S('"user"')}, ${Kk('"schemaName"')}: ${S('"default"')},\n  ${Kk('"key"')}: { ${Kk('"dataFormat"')}: <span class="h">"raw"</span>,\n    ${Kk('"fields"')}: [ { ${Kk('"name"')}: ${S('"user_key"')}, ${Kk('"type"')}: ${S('"VARCHAR"')} } ] },\n  ${Kk('"value"')}: { ${Kk('"dataFormat"')}: <span class="h">"hash"</span>,\n    ${Kk('"fields"')}: [\n      { ${Kk('"name"')}: ${S('"name"')}, ${Kk('"mapping"')}: ${S('"name"')}, ${Kk('"type"')}: ${S('"VARCHAR"')} },\n      { ${Kk('"name"')}: ${S('"city"')}, ${Kk('"mapping"')}: ${S('"city"')}, ${Kk('"type"')}: ${S('"VARCHAR"')} } ] } }`,
      sql:'SELECT * FROM redis.default.user',cols:[['user_key','varchar'],['name','varchar'],['city','varchar']],rows:U,
      tip:'Value là <b>Redis hash</b>, định dạng <code>hash</code> (chỉ dùng được cho value) ánh xạ từng field của hash thành cột. Redis connector chỉ hỗ trợ value kiểu <b>string</b> và <b>hash</b>.'}};
  const render=m=>{const M=MODES[m];
    L.innerHTML=`<p class="lbl">Dữ liệu trong Redis</p><pre class="json">${M.redis}</pre><p class="lbl" style="margin-top:14px">etc/redis/user.json</p><pre class="json">${M.def}</pre>`;
    R.innerHTML=`<p class="lbl">${M.sql}</p><div class="scroll"><table class="mini"><tr>${M.cols.map(([c,t])=>`<th>${c}<small>${t}</small></th>`).join('')}</tr>${M.rows.map(r=>'<tr>'+r.map((v,i)=>`<td class="${m==='none'&&i===1?'int':''}">${v}</td>`).join('')+'</tr>').join('')}</table></div>
      <div class="callout info" style="margin:14px 0 0;font-size:14px"><div class="icon">🔍</div><div><code>WHERE user_key = 'user:2'</code> → GET đúng 1 key.<br><code>WHERE city = 'HCM'</code> → quét mọi key rồi lọc trong Trino.</div></div>`;
    cap.innerHTML=M.tip;};
  seg(ctl,[['none','Không có table definition'],['json','value = JSON'],['hash','value = Redis hash']],'none',render);render('none');
})();

/* ==========================================================
   6. Client protocol: nextUri
   ========================================================== */
(()=>{
  const box=$('w_proto'),wrap=el('div',{className:'http'},box),
    Lw=el('div',{},wrap),Rw=el('div',{},wrap),acc=el('div',{className:'acc'},box);
  el('p',{className:'lbl',textContent:'Request'},Lw);const req=el('pre',{className:'json'},Lw);
  el('p',{className:'lbl',textContent:'Response'},Rw);const res=el('pre',{className:'json'},Rw);res.style.whiteSpace='pre-wrap';res.style.wordBreak='break-all';
  const NAT=['ALGERIA','ARGENTINA','BRAZIL','CANADA','EGYPT','ETHIOPIA'];
  const k=s=>`<span class="k">"${s}"</span>`,s=x=>`<span class="s">"${x}"</span>`,H=x=>`<span class="h">${x}</span>`;
  const id='20261207_075012_00003_abcde',base='http://trino:8080/v1/statement';
  const cols=`  ${k('columns')}: [ { ${k('name')}: ${s('name')}, ${k('type')}: ${s('varchar(25)')} } ],\n`;
  const data=a=>`  ${k('data')}: [ ${a.map(x=>'['+s(x)+']').join(', ')} ],\n`;
  const S=[
    [`${H('POST')} /v1/statement\nX-Trino-User: vi\nX-Trino-Catalog: tpch\nX-Trino-Schema: tiny\n\nSELECT name FROM nation\nORDER BY name LIMIT 6`,
     `{ ${k('id')}: ${s(id)},\n  ${k('infoUri')}: ${s('http://trino:8080/ui/query.html?…')},\n  ${H('"nextUri"')}: ${s(base+'/queued/…/1')},\n  ${k('stats')}: { ${k('state')}: ${s('QUEUED')} } }`,0,
     'Coordinator trả lời <b>ngay lập tức</b>, chưa có dữ liệu. Thứ quan trọng nhất là <code>nextUri</code>: "muốn biết tiếp thì gọi địa chỉ này". <code>infoUri</code> mở trang query trên Web UI.'],
    [`${H('GET')} /v1/statement/queued/…/1`,
     `{ ${k('id')}: ${s(id)},\n  ${H('"nextUri"')}: ${s(base+'/executing/…/2')},\n  ${k('stats')}: { ${k('state')}: ${s('RUNNING')}, … } }`,0,
     'Query đang chạy, vẫn chưa có hàng nào. Client cứ đi theo <code>nextUri</code>; mỗi request có thể chờ một chút (long polling) tới khi có dữ liệu mới.'],
    [`${H('GET')} /v1/statement/executing/…/2`,
     `{ ${k('id')}: ${s(id)},\n${cols}${data(NAT.slice(0,3))}  ${H('"nextUri"')}: ${s(base+'/executing/…/3')},\n  ${k('stats')}: { ${k('state')}: ${s('RUNNING')} } }`,3,
     'Phần kết quả đầu tiên: <code>columns</code> là <b>metadata</b> (tên + kiểu), <code>data</code> là mảng các hàng. Vẫn còn <code>nextUri</code> → còn dữ liệu.'],
    [`${H('GET')} /v1/statement/executing/…/3`,
     `{ ${k('id')}: ${s(id)},\n${cols}${data(NAT.slice(3))}  ${H('"nextUri"')}: ${s(base+'/executing/…/4')},\n  ${k('stats')}: { ${k('state')}: ${s('FINISHING')} } }`,6,
     'Phần thứ hai. JDBC <code>ResultSet.next()</code> hay Python <code>fetchall()</code> làm đúng vòng lặp này giúp bạn, gom các <code>data</code> lại.'],
    [`${H('GET')} /v1/statement/executing/…/4`,
     `{ ${k('id')}: ${s(id)},\n${cols}  ${k('stats')}: { ${k('state')}: ${s('FINISHED')} } }\n\n<span class="c">// không còn nextUri → hết</span>`,6,
     '<b>Không còn <code>nextUri</code></b> = query kết thúc. Nếu lỗi, response có trường <code>error</code>. Muốn hủy giữa chừng: gửi <code>DELETE</code> tới <code>nextUri</code> hiện tại.']];
  player(box,S.length,i=>{req.innerHTML=S[i][0];res.innerHTML=S[i][1];
    acc.innerHTML='<span>client đã nhận:</span>'+NAT.map((n,j)=>`<span class="${j<S[i][2]?'got':''}">${n}</span>`).join('');return S[i][3];},2200);
})();

/* ==========================================================
   7. Hash join từng bước
   ========================================================== */
(()=>{
  const box=$('w_hash'),W=900,H=420,[cv,g]=makeCanvas(box,W,H);
  const B=[[1,'Hà Nội'],[2,'HCM'],[2,'Đà Nẵng'],[4,'Huế']], A=[[101,1],[102,2],[103,3],[104,2],[105,4]];
  const NB=3,h=x=>x%NB;
  const steps=1+B.length+A.length+1;
  const BX=20,BY=70,AX=690,BKX=280,BKY=[90,170,250],RH=32;
  const state=i=>{const built=Math.max(0,Math.min(B.length,i)),probed=Math.max(0,Math.min(A.length,i-B.length));
    let cmp=0,out=[];for(let j=0;j<probed;j++){const key=A[j][1];const bucket=B.filter(b=>h(b[0])===h(key));cmp+=1+bucket.length;bucket.filter(b=>b[0]===key).forEach(b=>out.push([A[j][0],b[1]]));}
    return {built,probed,cmp:cmp+built,out};};
  const draw=i=>{g.clear();const st=state(i),bi=i>=1&&i<=B.length?i-1:-1,pj=i>B.length&&i<=B.length+A.length?i-B.length-1:-1;
    text(g,'B = addresses (build)',BX,40,css('--purple'),'left',13,true);
    rrect(g,BX,BY-22,190,22,6,TC('#f5f3ee'));text(g,'id',BX+14,BY-11,css('--muted'),'left',12,true);text(g,'city',BX+70,BY-11,css('--muted'),'left',12,true);
    B.forEach(([id,c],k)=>{const y=BY+k*RH,on=k===bi;rrect(g,BX,y,190,RH-4,6,on?TC('#f3effd'):k<st.built?TC('#fbfaf7'):TC('#fff'),on?css('--purple'):css('--faint'),on?2:1);
      text(g,String(id),BX+14,y+14,css('--ink'),'left',13,true);text(g,c,BX+70,y+14,css('--ink'),'left',13);if(k<st.built&&!on)text(g,'✓',BX+176,y+14,css('--green'),'center',13,true);});
    text(g,'Bảng băm  h(id) = id mod 3',BKX,40,css('--accent'),'left',13,true);
    for(let b=0;b<NB;b++){const y=BKY[b];const hit=(bi>=0&&h(B[bi][0])===b)||(pj>=0&&h(A[pj][1])===b);
      rrect(g,BKX,y,54,48,8,hit?TC('#2a78d6'):TC('#eef4fc'),css('--accent'),1.4);text(g,'['+b+']',BKX+27,y+24,hit?TC('#fff'):css('--accent'),'center',14,true);
      const items=B.slice(0,st.built).filter(x=>h(x[0])===b);
      items.forEach((x,k)=>{const xx=BKX+70+k*104;const match=pj>=0&&x[0]===A[pj][1];const miss=pj>=0&&h(A[pj][1])===b&&!match;
        rrect(g,xx,y+6,96,36,8,match?TC('#ecf7f1'):miss?TC('#fdeeee'):TC('#fff'),match?css('--green'):miss?css('--red'):css('--line'),match||miss?2:1.2);
        text(g,x[0]+' → '+x[1],xx+48,y+24,css('--ink'),'center',12.5,true);if(k>0)arrow(g,[xx-12,y+24],[xx-2,y+24],css('--muted'),1.2,null,5);});
      if(!items.length)text(g,'(rỗng)',BKX+70,y+24,css('--muted'),'left',12);}
    text(g,'A = orders (probe)',AX,40,css('--orange'),'left',13,true);
    rrect(g,AX,BY-22,190,22,6,TC('#f5f3ee'));text(g,'order',AX+14,BY-11,css('--muted'),'left',12,true);text(g,'id',AX+90,BY-11,css('--muted'),'left',12,true);
    A.forEach(([o,id],k)=>{const y=BY+k*RH,on=k===pj;rrect(g,AX,y,190,RH-4,6,on?TC('#fff7ef'):k<st.probed?TC('#fbfaf7'):TC('#fff'),on?css('--orange'):css('--faint'),on?2:1);
      text(g,String(o),AX+14,y+14,css('--ink'),'left',13);text(g,String(id),AX+90,y+14,css('--ink'),'left',13,true);if(k<st.probed&&!on)text(g,'✓',AX+176,y+14,css('--green'),'center',13,true);});
    if(bi>=0)arrow(g,[BX+190,BY+bi*RH+14],[BKX-4,BKY[h(B[bi][0])]+24],css('--purple'),2);
    if(pj>=0)arrow(g,[AX-4,BY+pj*RH+14],[BKX+70+2*104+4,BKY[h(A[pj][1])]+24],css('--orange'),2,[5,4]);
    // results
    text(g,'Kết quả ('+st.out.length+' hàng)',20,345,css('--green'),'left',13,true);
    st.out.forEach(([o,c],k)=>{const x=20+k*144;rrect(g,x,360,136,34,8,TC('#ecf7f1'),css('--green'),1.2);text(g,o+' · '+c,x+68,377,css('--ink'),'center',13,true);});
    rrect(g,690,300,190,40,10,TC('#fff'),css('--line'));text(g,'Hash join: '+st.cmp+' thao tác',785,313,css('--accent'),'center',12.5,true);text(g,'Nested loop: '+(A.length*B.length)+' so sánh',785,330,css('--muted'),'center',11.5);
    if(i===0)return 'Bắt đầu. Nguyên tắc: đọc hết phía <b>build</b> (bảng nhỏ) vào bảng băm trong RAM, sau đó stream phía <b>probe</b> (bảng lớn) qua, không cần giữ probe trong bộ nhớ.';
    if(bi>=0){const [id,c]=B[bi];const same=B.slice(0,bi).filter(x=>h(x[0])===h(id));
      return `<b>Build ${bi+1}/4:</b> hàng (${id}, ${c}) → h(${id}) = ${id} mod 3 = <b>${h(id)}</b> → thêm vào bucket [${h(id)}]`+(same.length?(same.some(x=>x[0]===id)?`. Bucket đã có id ${id}: các hàng <b>cùng khóa</b> nằm chung một danh sách.`:`. Bucket đã có id ${same[0][0]} (khác khóa nhưng <b>trùng hash</b>, gọi là collision): khi probe vẫn phải so sánh khóa.`):'.');}
    if(pj>=0){const [o,id]=A[pj];const bucket=B.filter(x=>h(x[0])===h(id)),m=bucket.filter(x=>x[0]===id);
      return `<b>Probe ${pj+1}/5:</b> order ${o} có id ${id} → h(${id}) = <b>${h(id)}</b> → nhìn bucket [${h(id)}] `+(bucket.length?`(${bucket.length} mục), so khóa: `+(m.length?`<b>${m.length} hàng khớp</b> → xuất ${m.length} hàng kết quả`+(m.length>1?' (một order nhiều địa chỉ = nhân bản hàng).':'.'):'không có khóa nào bằng '+id+' (chỉ trùng hash) → không xuất gì.'):'rỗng → không khớp, bỏ qua <b>mà không cần so sánh với hàng nào</b>.');}
    return `Xong: ${B.length} lần chèn + ${A.length} lần tra bảng băm + vài so sánh trong bucket = <b>${st.cmp}</b> thao tác, ra <b>K = ${st.out.length}</b> hàng. Nested loop cần ${A.length} × ${B.length} = <b>20</b> phép so sánh. Ví dụ nhỏ nên chênh lệch chưa rõ; với hai bảng hàng triệu dòng, khoảng cách lên tới hàng nghìn, hàng triệu lần (thử ở widget bên dưới).`;};
  player(box,steps,draw,1500);
})();

/* ==========================================================
   8. Nested loop vs hash join: chi phí
   ========================================================== */
(()=>{
  const box=$('w_cost'),ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';
  const P=x=>{const e=Math.floor(x),m=Math.pow(10,x-e);return (m>=9.5?'10':m.toFixed(m<1.95?1:0).replace('.0',''))+(e?'×10^'+e:'');};
  const fmt=v=>{if(v<1e3)return v.toFixed(0);const e=Math.floor(Math.log10(v));return (v/10**e).toFixed(1).replace('.0','')+'×10'+String(e).split('').map(d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');};
  const t=s=>s<1e-3?'< 1 ms':s<1?(s*1000).toFixed(0)+' ms':s<120?s.toFixed(1)+' giây':s<7200?(s/60).toFixed(0)+' phút':s<86400*3?(s/3600).toFixed(0)+' giờ':s<86400*730?(s/86400).toFixed(0)+' ngày':(s/86400/365).toFixed(0)+' năm';
  const nA=slider(ctl,'A (probe) hàng',2,9,.5,6,v=>fmt(10**v)), nB=slider(ctl,'B (build) hàng',2,8,.5,3,v=>fmt(10**v)), rr=slider(ctl,'khớp TB / hàng A',0,4,1,1);
  const bars=el('div',{className:'bars'},box),cap=el('div',{className:'readout'},box);
  const mk=(name,color)=>{const r=el('div',{className:'bar-row'},bars);el('div',{innerHTML:name},r);const tr=el('div',{className:'bar-track'},r),f=el('div',{className:'bar-fill'},tr);f.style.background=color;const v=el('div',{className:'v'},r);return [f,v];};
  const [f1,v1]=mk('<b>Nested loop</b>',css('--red')),[f2,v2]=mk('<b>Hash join</b>',css('--green'));
  const up=()=>{const N=10**+nA.value,M=10**+nB.value,K=N*+rr.value,nl=N*M,hj=N+M+K,MAX=18;
    f1.style.width=Math.max(1,100*Math.log10(nl)/MAX)+'%';f2.style.width=Math.max(1,100*Math.log10(hj)/MAX)+'%';
    v1.textContent=fmt(nl)+' · '+t(nl/1e8);v2.textContent=fmt(hj)+' · '+t(hj/1e8);
    cap.innerHTML=`N = ${fmt(N)}, M = ${fmt(M)}, K = ${fmt(K)}. Hash join nhanh hơn khoảng <b>${fmt(nl/hj)}</b> lần.`+(+rr.value>=3?' Để ý: khi mỗi hàng khớp nhiều hàng, <b>K</b> bắt đầu chiếm phần lớn chi phí, kết quả "nổ" ra.':'')+(+nB.value>7?' Phía build lớn cỡ này thì bảng băm có thể không vừa RAM một worker, xem mục 8.':'');};
  [nA,nB,rr].forEach(r=>r.addEventListener('input',up));up();
})();

/* ==========================================================
   9. Broadcast vs partitioned
   ========================================================== */
(()=>{
  const box=$('w_dist'),W=900,H=330,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let mode='broadcast',skew=false,ph=0;const PROBE=200,LIMIT=4;
  seg(ctl,[['broadcast','📡 Broadcast'],['partitioned','🔀 Partitioned']],'broadcast',v=>{mode=v;up();});
  const gb=v=>v<1?Math.round(v*1024)+' MB':(v<10?v.toFixed(1):Math.round(v))+' GB';
  const bs=slider(ctl,'build sau lọc',1,4,.05,2,v=>gb(10**v/1024)),wk=slider(ctl,'worker',2,8,1,4);check(ctl,'skew 50%',v=>{skew=v;up();});
  let mem=[],net=0;
  const calc=()=>{const b=10**+bs.value/1024,n=+wk.value;
    if(mode==='broadcast'){mem=Array(n).fill(b);net=b*n;}
    else{mem=Array(n).fill(skew?b*.5/n:b/n);if(skew)mem[0]=b*(.5+.5/n);net=b+PROBE;}};
  const up=()=>{calc();const n=mem.length,mx=Math.max(...mem),oom=mx>LIMIT;
    cap.innerHTML=`Bộ nhớ bảng băm: <b>${mode==='broadcast'?gb(mem[0])+' trên mỗi worker':(skew?'worker nóng '+gb(mem[0])+', còn lại '+gb(mem[1]):gb(mem[0])+' mỗi worker')}</b> · Dữ liệu qua mạng ≈ <b>${gb(net)}</b> `+
      (mode==='broadcast'?`(build × ${n} worker; probe ${PROBE} GB đọc tại chỗ, không di chuyển).`:`(chia lại cả build và probe ${PROBE} GB).`)+'<br>'+
      (oom?`<span style="color:var(--red)">❌ Vượt giới hạn ${LIMIT} GB/node → query bị kill (<code>EXCEEDED_LOCAL_MEMORY_LIMIT</code>).</span> `+(mode==='broadcast'?'Chuyển sang <b>Partitioned</b>.':'Do <b>skew</b>: một khóa quá nóng dồn hết vào một worker, thêm worker cũng không cứu được.'):
      mode==='broadcast'?(net<PROBE?'✅ Build nhỏ: broadcast rẻ hơn vì không phải xáo trộn 200 GB của probe.':'⚠️ Vừa RAM nhưng gửi build tới mọi worker đã tốn hơn cả việc chia lại probe.'):
      (skew?'⚠️ Chạy được nhưng worker nóng làm việc gấp nhiều lần, cả query phải chờ nó.':'✅ An toàn về bộ nhớ, đổi lại phải chuyển cả probe qua mạng.'));};
  [bs,wk].forEach(r=>r.addEventListener('input',up));up();
  const draw=()=>{g.clear();const n=mem.length,gap=12,wW=Math.min(120,(820-gap*(n-1))/n),x0=(W-(n*wW+gap*(n-1)))/2,top=150,hh=150,scale=Math.max(LIMIT*1.6,Math.max(...mem)*1.1);
    rrect(g,150,18,200,48,10,TC('#f3effd'),css('--purple'),1.5);text(g,'B: build',250,34,css('--ink'),'center',13.5,true);text(g,gb(10**+bs.value/1024),250,52,css('--purple'),'center',12,true);
    rrect(g,550,18,200,48,10,TC('#fff7ef'),css('--orange'),1.5);text(g,'A: probe',650,34,css('--ink'),'center',13.5,true);text(g,PROBE+' GB',650,52,css('--orange'),'center',12,true);
    for(let i=0;i<n;i++){const x=x0+i*(wW+gap),cx=x+wW/2;
      // flows
      const fb=[250,66],fa=[650,66],to=[cx,top-4];
      line(g,fb,to,rgba(css('--purple'),mode==='broadcast'?.45:.25),1.2);
      if(mode==='partitioned')line(g,fa,to,rgba(css('--orange'),.3),1.2);
      const d=mode==='broadcast'?3:(skew&&i===0?4:1);
      for(let k=0;k<d;k++)circle(g,lerpP(fb,to,(ph*.5+k/d+i*.13)%1),3.2,null,css('--purple'));
      if(mode==='partitioned')for(let k=0;k<(skew&&i===0?4:2);k++)circle(g,lerpP(fa,to,(ph*.5+k/2+i*.21+.3)%1),3.2,null,css('--orange'));
      else{rrect(g,x+6,top+hh+12,wW-12,16,4,rgba(css('--orange'),.2),css('--orange'));text(g,'probe tại chỗ',cx,top+hh+20,css('--orange'),'center',10.5);}
      rrect(g,x,top,wW,hh,10,TC('#fff'),css('--line'),1.3);text(g,'W'+(i+1),cx,top+14,css('--muted'),'center',12,true);
      const fh=Math.min(hh-28,(hh-28)*mem[i]/scale),over=mem[i]>LIMIT;
      rrect(g,x+12,top+hh-6-fh,wW-24,fh,5,over?rgba(css('--red'),.8):rgba(css('--purple'),.55));
      text(g,gb(mem[i]),cx,top+hh-14-fh,over?css('--red'):css('--ink'),'center',11.5,true);}
    const ly=top+hh-6-(hh-28)*LIMIT/scale;line(g,[x0-10,ly],[x0+n*(wW+gap)-gap+10,ly],css('--red'),1.4,[6,4]);text(g,'giới hạn 4 GB',x0-14,ly,css('--red'),'right',11.5,true);};
  animLoop(box,dt=>{ph+=dt;draw();});draw();
})();

/* ==========================================================
   10. Dynamic filtering
   ========================================================== */
(()=>{
  const box=$('w_df'),W=900,H=300,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const VIP=[2,5,7],ORD=Array.from({length:48},(_,i)=>i%5===2?VIP[(i*2)%3]:[1,3,4,6,8][(i*7+Math.floor(i/12))%5]);
  let df=true,t=-1,running=false;
  seg(ctl,[[true,'⚡ Dynamic filtering BẬT'],[false,'Tắt']],true,v=>{df=v;t=-1;running=false;draw();info();});
  const go=el('button',{className:'btn primary',textContent:'▶ Quét'},ctl);go.onclick=()=>{t=0;running=true;};
  const matches=ORD.filter(c=>VIP.includes(c)).length;
  const info=(done)=>{const read=df?matches:48;cap.innerHTML=done?`Kết quả: PostgreSQL trả về <b>${read}</b> hàng (thay vì 48), JOIN ra <b>${matches}</b> hàng. `+(df?`Bộ lọc <code>customer_id IN (2, 5, 7)</code> được tạo <b>lúc chạy</b> từ phía build và đẩy xuống scan: đọc ít hơn khoảng ${Math.round(48/matches)} lần, ít dữ liệu qua mạng, ít tải cho DB nguồn.`:'Không có bộ lọc: đọc cả 48 hàng, chuyển hết sang Trino rồi JOIN mới loại bỏ phần lớn. Với 1 tỷ đơn hàng, đó là 1 tỷ hàng phải kéo qua mạng.'):
    (df?'Phía build chạy trước: lọc <code>vip = true</code> được 3 khách (2, 5, 7). Bấm ▶ Quét.':'Bấm ▶ Quét để xem phía probe phải đọc bao nhiêu.');};
  info();
  const draw=()=>{g.clear();
    text(g,'customers (build) · vip = true',20,22,css('--green'),'left',13,true);
    for(let c=1;c<=8;c++){const y=36+(c-1)*30,v=VIP.includes(c);rrect(g,20,y,170,25,6,v?TC('#ecf7f1'):TC('#fff'),v?css('--green'):css('--faint'),v?1.6:1);
      text(g,'c'+c,36,y+12.5,v?css('--ink'):css('--muted'),'left',13,true);text(g,v?'vip ✓':'—',172,y+12.5,v?css('--green'):css('--muted'),'right',12,v);}
    if(df){rrect(g,225,118,150,64,10,TC('#eef4fc'),css('--accent'),1.6);text(g,'dynamic filter',300,138,css('--accent'),'center',12.5,true);text(g,'id IN (2, 5, 7)',300,160,css('--ink'),'center',13,true);
      arrow(g,[192,150],[222,150],css('--accent'),1.8);arrow(g,[378,150],[412,150],css('--accent'),1.8);}
    text(g,'orders (probe) · PostgreSQL',420,22,css('--orange'),'left',13,true);
    const cw=38,chh=46;let read=0;
    ORD.forEach((c,i)=>{const col=i%12,row=Math.floor(i/12),x=420+col*cw,y=36+row*(chh+6),m=VIP.includes(c),seen=t>=0&&i<t;
      const isRead=seen&&(!df||m);if(isRead)read++;
      rrect(g,x,y,cw-4,chh,6,isRead?(m?TC('#ecf7f1'):TC('#fff7ef')):(seen?TC('#f6f5f1'):TC('#fff')),isRead?(m?css('--green'):css('--orange')):css('--faint'),isRead?1.5:1);
      text(g,'c'+c,x+(cw-4)/2,y+chh/2,seen&&!isRead?TC('#c9c5bc'):css('--ink'),'center',12,isRead);
      if(seen&&!isRead)line(g,[x+6,y+chh-6],[x+cw-10,y+6],TC('#d6d2c9'),1);});
    if(t>=0&&t<48){const col=t%12,row=Math.floor(t/12);rrect(g,420+col*cw-2,36+row*(chh+6)-2,cw,chh+4,7,null,css('--accent'),2.2);}
    text(g,'Đọc từ nguồn: '+read+' hàng',420,262,css('--orange'),'left',13.5,true);
    text(g,'Khớp JOIN: '+ORD.slice(0,Math.max(0,t)).filter(c=>VIP.includes(c)).length,640,262,css('--green'),'left',13.5,true);
    text(g,df?'ô gạch = bị bộ lọc bỏ qua, không đọc':'mọi ô đều phải đọc',420,284,css('--muted'),'left',12);};
  let acc=0;animLoop(box,dt=>{if(running){acc+=dt;if(acc>.07){acc=0;t++;if(t>=48){t=48;running=false;info(true);}}}draw();});draw();
})();

/* ==========================================================
   11. Đọc EXPLAIN
   ========================================================== */
(()=>{
  const box=$('w_explain'),pre=el('pre',{className:'plan'},box),cap=el('div',{className:'readout'},box);
  const L=[
    ['frag','Fragment 0 [SINGLE]','<b>Fragment = stage.</b> <code>[SINGLE]</code>: chạy trên một node duy nhất để gom kết quả cuối trả cho client.'],
    ['','    Output[columnNames = [order_id, name]]','Toán tử cuối cùng: đặt tên các cột trả về.'],
    ['','    └─ RemoteSource[sourceFragmentIds = [1]]','<b>RemoteSource</b> = nhận dữ liệu qua mạng từ Fragment 1. Mỗi RemoteSource là đầu nhận của một <b>Exchange</b>.'],
    ['frag','Fragment 1 [HASH]','<code>[HASH]</code>: stage chạy song song trên nhiều worker, dữ liệu đến đã được chia theo hash của khóa JOIN. Đây là nơi JOIN diễn ra.'],
    ['','    InnerJoin[criteria = (customer_id = customer_id_0), <b>distribution = PARTITIONED</b>]','Hash join. <code>distribution = PARTITIONED</code>: cả hai phía đã được chia lại theo <code>hash(customer_id)</code>. Nếu thấy <code>REPLICATED</code> nghĩa là <b>broadcast</b> join. <code>customer_id_0</code> là tên nội bộ của cột phía customers.'],
    ['dim','    │   dynamicFilterAssignments = {customer_id_0 -> #df_388}','Phía build sẽ gom các giá trị <code>customer_id_0</code> thành dynamic filter tên <code>#df_388</code>, rồi gửi sang phía probe.'],
    ['','    ├─ RemoteSource[sourceFragmentIds = [2]]','Nhánh trên = phía <b>probe</b> (orders), đến từ Fragment 2.'],
    ['','    └─ LocalExchange[partitioning = HASH, arguments = [customer_id_0]]','Chia lại dữ liệu <b>trong một worker</b> giữa các thread, để nhiều thread cùng xây bảng băm song song. Không đi qua mạng.'],
    ['','       └─ RemoteSource[sourceFragmentIds = [3]]','Nhánh dưới = phía <b>build</b> (customers), đến từ Fragment 3. Bảng băm được xây từ nhánh này.'],
    ['frag','Fragment 2 [SOURCE]','<code>[SOURCE]</code>: stage đọc nguồn, task nhận split từ connector PostgreSQL.'],
    ['dim','    Output partitioning: HASH [customer_id]','Dữ liệu ra khỏi fragment này được chia theo <code>hash(customer_id)</code> gửi tới Fragment 1: đây là <b>Exchange</b> phía probe, chi phí mạng nằm ở đây.'],
    ['','    ScanFilterProject[table = postgresql:public.orders, dynamicFilters = {customer_id = #df_388}]','Đọc orders, lọc và chọn cột trong cùng một toán tử. <code>dynamicFilters</code>: lúc chạy sẽ áp <code>#df_388</code> để bỏ bớt hàng không có khách khớp.'],
    ['frag','Fragment 3 [SOURCE]','Stage đọc customers từ MongoDB.'],
    ['dim','    Output partitioning: HASH [customer_id_0]','Exchange phía build: customers cũng được chia theo hash khóa JOIN, vì đây là partitioned join. Với broadcast sẽ thấy <code>BROADCAST</code> thay vì HASH.'],
    ['','    TableScan[table = mongodb:crm.customers]','Đọc collection customers qua connector MongoDB. Nếu có điều kiện WHERE được đẩy xuống, nó sẽ hiện trong phần mô tả bảng.']];
  const spans=L.map(([c,s,tip],i)=>{const sp=el('span',{className:'ln '+c,innerHTML:s},pre);sp.onclick=()=>{spans.forEach(x=>x.classList.remove('on'));sp.classList.add('on');cap.innerHTML=tip;};return sp;});
  cap.innerHTML='Bấm vào một dòng. Đọc từ <b>dưới lên</b>: dữ liệu bắt đầu ở các Fragment [SOURCE] và chảy lên Fragment 0.';
})();

})();
