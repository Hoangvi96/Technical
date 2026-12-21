/* ==========================================================
   MongoDB: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { co: ["var(--c4)", 50, "công ty, giấy phép"], st: ["var(--c1)", 76, "lưu trữ, độ bền"], q: ["var(--c2)", 102, "truy vấn"], d: ["var(--c5)", 128, "phân tán, vận hành"] }, [
      ["2007", "co", "Thành lập 10gen", "Dwight Merriman, Kevin Ryan (hai người đứng đầu DoubleClick) và Eliot Horowitz lập 10gen ở New York. Mục tiêu ban đầu là một nền tảng đám mây, cơ sở dữ liệu chỉ là một bộ phận."],
      ["2009", "co", "MongoDB mở mã nguồn", "Cơ sở dữ liệu được tách ra thành sản phẩm riêng, mở mã nguồn với tên MongoDB (từ humongous). Bản 1.0 ra trong năm 2009."],
      ["2010", "d", "1.6: sharding và replica set", "Sharding sẵn sàng cho production, replica set thay cho kiểu master–slave cũ: có bầu primary tự động khi máy chết."],
      ["2012", "q", "2.2: aggregation framework", "Pipeline $match, $group, $sort… ra đời, thay dần cho map-reduce viết bằng JavaScript. Khoá toàn cục được thu lại thành khoá theo database."],
      ["2012", "st", "Mặc định chờ xác nhận khi ghi", "Các driver chuyển sang MongoClient, mặc định chờ server xác nhận lượt ghi thay vì bắn rồi quên."],
      ["2013", "co", "Đổi tên thành MongoDB Inc.", "10gen đổi tên theo sản phẩm. MongoDB lúc này đã là cơ sở dữ liệu NoSQL phổ biến nhất."],
      ["2013", "d", "2.4: hashed shard key", "Hashed sharding giúp rải đều insert ngay cả khi khoá tăng dần. Bản này cũng có text search ở dạng thử nghiệm."],
      ["2014", "st", "Mua lại WiredTiger", "Công ty của Keith Bostic và Michael Cahill (những người làm Berkeley DB) về với MongoDB, mang theo một storage engine hiện đại: MVCC, nén, khoá theo document."],
      ["2015", "st", "3.0 → 3.2: WiredTiger mặc định", "3.0 cho chọn WiredTiger, 3.2 đặt nó làm mặc định. 3.2 cũng thêm $lookup, schema validation và giao thức bầu cử dựa trên Raft (pv1)."],
      ["2016", "d", "MongoDB Atlas", "Dịch vụ MongoDB được quản lý trên AWS, sau đó cả Azure và Google Cloud. Atlas dần trở thành nguồn thu chính của công ty."],
      ["2017", "d", "3.6: change streams", "Change streams, retryable writes và causal consistency. Cùng năm, MongoDB Inc. lên sàn chứng khoán Nasdaq."],
      ["2018", "co", "Chuyển sang SSPL", "Giấy phép đổi từ AGPL sang SSPL để chặn các nhà cung cấp đám mây bán lại MongoDB. OSI không công nhận SSPL là nguồn mở."],
      ["2018", "st", "4.0: transaction nhiều document", "Transaction ACID với snapshot isolation trên replica set, xây trên MVCC của WiredTiger."],
      ["2019", "d", "4.2: transaction phân tán", "Transaction chạy qua nhiều shard bằng two-phase commit. Engine cũ MMAPv1 bị bỏ hẳn."],
      ["2021", "d", "5.0: resharding, time series", "Đổi shard key trực tuyến, time series collection, versioned API. Write concern mặc định thành majority."],
      ["2022", "d", "6.0: cân bằng theo dung lượng", "Balancer cân theo dung lượng dữ liệu thay vì số chunk, kích thước range mặc định 128 MB. Queryable Encryption ở dạng xem trước."],
      ["2023", "q", "7.0 và Atlas Vector Search", "Queryable Encryption chính thức. Atlas Vector Search cho tìm kiếm theo embedding, phục vụ các ứng dụng AI."],
      ["2024", "st", "8.0: tập trung vào hiệu năng", "Bản lớn tập trung tối ưu đọc ghi và sao chép, có config shard (config server kiêm shard dữ liệu)."],
      ["2025", "q", "Search cho bản tự cài", "Mua Voyage AI (mô hình embedding). Search và Vector Search bắt đầu có bản xem trước cho Community và Enterprise tự cài."],
    ], 1);

/* ==========================================================
   1. Nhúng hay tham chiếu
   ========================================================== */
(()=>{
  const box=$('w_embed'),W=760,H=280,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let mode=0;
  const toN=v=>Math.max(1,Math.round(10**(v*5.5/100)));
  seg(ctl,[[0,'📦 Nhúng vào user'],[1,'🔗 Tách collection bookmarks']],0,v=>{mode=v;draw();});
  const n=slider(ctl,'Số phim đã xem',0,100,1,13,v=>toN(v).toLocaleString('vi-VN'));
  n.addEventListener('input',()=>draw());
  const kb=b=>b<1024?b+' B':b<1048576?(b/1024).toFixed(1)+' KB':(b/1048576).toFixed(1)+' MB';
  const mid=i=>'movie_'+String(i+1).padStart(3,'0');
  function draw(){
    g.clear();const N=toN(+n.value),ink=css('--ink'),mu=css('--muted'),show=Math.min(N,4);
    if(mode===0){
      rrect(g,30,16,420,250,12,TC('#f8f7f3'),css('--accent'),1.6);
      text(g,'users  (1 document)',46,36,css('--accent'),'left',13,true);
      ['_id: "user_123"','name: "An", age: 20','bookmarks: ['].forEach((s,i)=>text(g,s,50,62+i*22,ink,'left',13));
      for(let i=0;i<show;i++){rrect(g,70,120+i*26,360,22,6,TC('#fff'),css('--line'));
        text(g,'{ movie_id: "'+mid(i)+'", position: '+(i+1)*317+' }',82,131+i*26,ink,'left',12);}
      if(N>4)text(g,'… và '+(N-4).toLocaleString('vi-VN')+' mục nữa',82,131+4*26,mu,'left',12,true);
      text(g,']',50,250,ink,'left',13);
      const size=120+N*95,lim=16*1048576,fr=Math.min(1,size/lim),x0=490,w=240,over=size>lim;
      text(g,'Kích thước document user',x0,50,mu,'left',12,true);
      rrect(g,x0,66,w,22,6,TC('#f1efea'));
      rrect(g,x0,66,Math.max(6,w*fr),22,6,over?css('--red'):fr>.4?css('--orange'):css('--green'));
      text(g,kb(Math.min(size,lim+1))+(over?'+':'')+' / 16 MB',x0,104,over?css('--red'):ink,'left',13,true);
      text(g,'✅ Một lần đọc là có đủ',x0,144,css('--green'),'left',13,true);
      text(g,over?'❌ Vượt giới hạn 16 MB, không lưu được':'⚠️ Mảng càng dài, mỗi lần ghi càng nặng',x0,172,over?css('--red'):css('--orange'),'left',12.5,true);
      setHTML(cap,over?'<b>Vượt 16 MB.</b> Bookmark tăng mãi theo thời gian, nhúng vào user sớm muộn cũng đụng trần. Chưa tới trần thì mỗi lần cập nhật vị trí xem cũng phải đụng vào một document khổng lồ.'
        :'<b>Nhúng:</b> đọc user là có luôn danh sách bookmark, rất tiện khi danh sách <b>nhỏ và có giới hạn</b>. Thử kéo số phim lên vài trăm nghìn xem chuyện gì xảy ra.');
    }else{
      rrect(g,30,80,230,110,12,TC('#f8f7f3'),css('--accent'),1.6);
      text(g,'users',46,100,css('--accent'),'left',13,true);
      ['_id: "user_123"','name: "An"','age: 20'].forEach((s,i)=>text(g,s,50,126+i*20,ink,'left',13));
      rrect(g,330,16,400,250,12,TC('#fff7ef'),css('--orange'),1.6);
      text(g,'bookmarks  ('+N.toLocaleString('vi-VN')+' document nhỏ)',346,36,css('--orange'),'left',13,true);
      for(let i=0;i<show;i++){const y=54+i*44;
        arrow(g,[350,y+18],[264,135],css('--line'),1.2,[4,4]);
        rrect(g,350,y,360,36,8,TC('#fff'),css('--line'));
        text(g,'profile_id: "user_123"',362,y+11,ink,'left',12,true);
        text(g,'movie_id: "'+mid(i)+'", position: '+(i+1)*317,362,y+26,mu,'left',12);}
      if(N>4)text(g,'… và '+(N-4).toLocaleString('vi-VN')+' document nữa',362,240,mu,'left',12,true);
      text(g,'mỗi doc ~100 B',145,214,css('--green'),'center',12,true);
      setHTML(cap,'<b>Tách collection:</b> mỗi bookmark là một document nhỏ, cập nhật vị trí xem chỉ đụng đúng một document, số lượng bao nhiêu cũng được. Đổi lại cần <b>index</b> <code>{profile_id: 1, movie_id: 1}</code> để tìm nhanh: đó chính là nội dung các mục sau.');
    }
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   2. COLLSCAN vs IXSCAN
   ========================================================== */
(()=>{
  const box=$('w_scan'),W=760,H=320,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let mode=0,t=0;
  seg(ctl,[[0,'🐢 COLLSCAN (chưa có index)'],[1,'⚡ IXSCAN (có index age_1)']],0,v=>{mode=v;t=0;draw();});
  el('button',{className:'btn',textContent:'↻ Chạy lại',onclick:()=>{t=0;}},ctl);
  const names=['An','Bình','Chi','Dũng','Giang','Hà','Huy','Khoa','Lan','Linh','Mai','Minh','Nam','Ngọc','Phúc','Quân','Sơn','Tâm','Thảo','Trang','Tú','Uyên','Vy','Yến'];
  const ages=[31,22,25,40,19,28,35,25,21,33,27,38,20,24,30,26,36,25,23,29,34,18,32,39];
  const D=names.map((n,i)=>({i,id:i+1,n,a:ages[i]}));
  const IX=[...D].sort((x,y)=>x.a-y.a||x.id-y.id);
  const HIT=IX.map((d,r)=>d.a===25?r:-1).filter(r=>r>=0);
  const pos=i=>[200+(i%6)*92,36+Math.floor(i/6)*70];
  const RY=r=>36+r*11.4, IXX=20, IXW=150;
  const card=(d,fill,stroke,lw)=>{const [x,y]=pos(d.i);rrect(g,x,y,84,58,8,fill,stroke,lw);
    text(g,'_id '+d.id,x+8,y+13,css('--muted'),'left',11);text(g,d.n,x+8,y+30,css('--ink'),'left',13,true);text(g,'age: '+d.a,x+8,y+46,css('--ink'),'left',12);};
  const draw=()=>{g.clear();const ink=css('--ink'),mu=css('--muted'),gr=css('--green'),ac=css('--accent');
    text(g,'Collection users (24 doc)',200,16,mu,'left',12,true);
    text(g,'Index age_1 (đã sắp xếp)',IXX,16,mu,'left',12,true);
    if(mode===0){
      const k=Math.floor(t*5);if(t>24/5+1.6)t=0;
      rrect(g,IXX,30,IXW,276,10,TC('#f8f7f3'),css('--line'),1,[5,4]);
      text(g,'(chưa có index)',IXX+IXW/2,168,mu,'center',12,true);
      let m=0;D.forEach(d=>{const ex=d.i<k,cur=d.i===k,ok=ex&&d.a===25;if(ok)m++;
        card(d,ok?TC('#ecf7f1'):ex?TC('#f1efea'):TC('#fff'),ok?gr:cur?ac:css('--line'),cur||ok?2.2:1);});
      if(k<24){const [x,y]=pos(k);text(g,'đang đọc',x+42,y+66,ac,'center',11,true);}
      setHTML(cap,`<b>COLLSCAN:</b> đã đọc <b>${Math.min(k,24)}</b>/24 document, khớp <b>${m}</b>. Phải đọc <b>hết</b> vì không biết còn ai 25 tuổi ở cuối hay không. Với 1 triệu document là 1 triệu lần đọc.`);
    }else{
      if(t>4.5)t=0;
      const hops=[12,6,7],h=Math.min(2,Math.floor(t*3)),found=t<1?0:Math.min(3,Math.floor((t-1)*3)+1);
      rrect(g,IXX,30,IXW,276,10,TC('#eef4fc'),css('--accent'),1.2);
      IX.forEach((d,r)=>{const y=RY(r)+4,hit=HIT.indexOf(r),on=hit>=0&&hit<found;
        if(on)rrect(g,IXX+4,y-5.5,IXW-8,11,3,TC('#ecf7f1'));
        text(g,d.a+'  →  _id '+d.id,IXX+14,y,on?gr:ink,'left',11,on);});
      if(t<1){const r=hops[h];arrow(g,[IXX+IXW+16,RY(r)+4],[IXX+IXW-4,RY(r)+4],ac,2);text(g,'bước '+(h+1),IXX+IXW+20,RY(r)+4,ac,'left',11,true);}
      D.forEach(d=>{const hit=HIT.map(r=>IX[r].i).indexOf(d.i),on=hit>=0&&hit<found;card(d,on?TC('#ecf7f1'):TC('#fff'),on?gr:css('--line'),on?2.2:1);});
      HIT.forEach((r,j)=>{if(j<found){const [x,y]=pos(IX[r].i);arrow(g,[IXX+IXW-4,RY(r)+4],[x,y+29],gr,1.4,[4,3]);}});
      setHTML(cap,t<1?'<b>IXSCAN:</b> đi trong index đã sắp xếp để tới <code>age = 25</code>, chỉ vài bước.'
        :`<b>IXSCAN:</b> đọc <b>${found}</b> key liền nhau, theo RecordId lấy đúng <b>${found}</b> document. 24 hay 1 triệu document thì số bước gần như không đổi.`);
    }
  };
  animLoop(box,dt=>{t+=dt;draw();});draw();
})();

/* ==========================================================
   3. B-tree và range query
   ========================================================== */
(()=>{
  const box=$('w_btree'),W=760,H=270,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const lo=slider(ctl,'$gte',18,41,1,20),hi=slider(ctl,'$lte',18,41,1,30);
  lo.addEventListener('input',()=>draw());hi.addEventListener('input',()=>draw());
  const keys=[...Array(24)].map((_,i)=>18+i),leaves=[0,1,2,3,4,5].map(j=>keys.slice(j*4,j*4+4));
  const LW=110,GAP=12,LX=j=>20+j*(LW+GAP),LY=190,LH=34;
  const IN=[{x:LX(1)-10,ks:[leaves[1][0],leaves[2][0]],ch:[0,1,2]},{x:LX(4)-10,ks:[leaves[4][0],leaves[5][0]],ch:[3,4,5]}],IY=110,IW=130,IH=30;
  const R={x:W/2-70,y:30,w:140,h:30};
  function draw(){
    g.clear();const a=Math.min(+lo.value,+hi.value),b=Math.max(+lo.value,+hi.value);
    const ac=css('--accent'),gr=css('--green'),ink=css('--ink'),mu=css('--muted');
    const leafA=Math.floor((a-18)/4),leafB=Math.floor((b-18)/4),inA=leafA<3?0:1;
    text(g,'B-tree index age_1',20,20,mu,'left',12,true);
    IN.forEach((n,i)=>{const on=i===inA;line(g,[R.x+R.w/2,R.y+R.h],[n.x+IW/2,IY],on?ac:css('--line'),on?2.6:1.2);
      n.ch.forEach(j=>{const o=on&&j===leafA;line(g,[n.x+IW/2,IY+IH],[LX(j)+LW/2,LY],o?ac:css('--line'),o?2.6:1.2);});});
    rrect(g,R.x,R.y,R.w,R.h,8,TC('#eef4fc'),ac,2);text(g,'gốc:  < 30 | ≥ 30',R.x+R.w/2,R.y+R.h/2,ink,'center',11.5,true);
    IN.forEach((n,i)=>{rrect(g,n.x,IY,IW,IH,8,i===inA?TC('#eef4fc'):TC('#fff'),i===inA?ac:css('--line'),i===inA?2:1.2);
      text(g,'nhánh: '+n.ks.join(' | '),n.x+IW/2,IY+IH/2,ink,'center',12,true);});
    leaves.forEach((ks,j)=>{const x=LX(j);
      if(j<5){const sc=j>=leafA&&j<leafB;arrow(g,[x+LW+1,LY+LH/2],[LX(j+1)-1,LY+LH/2],sc?gr:css('--line'),sc?2:1.2,null,5);}
      ks.forEach((k,c)=>{const cx=x+c*LW/4,inR=k>=a&&k<=b;
        rrect(g,cx+1,LY,LW/4-2,LH,5,inR?TC('#ecf7f1'):TC('#fff'),k===a?ac:inR?gr:css('--line'),k===a?2.2:inR?1.6:1);
        text(g,k,cx+LW/8,LY+LH/2,inR?gr:ink,'center',12,inR);});});
    const x1=LX(leafA)+((a-18)%4)*LW/4+4,x2=LX(leafB)+((b-18)%4+1)*LW/4-4,yb=LY+LH+16;
    line(g,[x1,yb],[x2,yb],gr,2);line(g,[x1,yb-5],[x1,yb+5],gr,2);line(g,[x2,yb-5],[x2,yb+5],gr,2);
    text(g,'đọc liền '+(b-a+1)+' key',(x1+x2)/2,yb+14,gr,'center',12,true);
    const q=a===b?`{ age: ${a} }`:`{ age: { $gte: ${a}, $lte: ${b} } }`;
    setHTML(cap,`<code>find(${q})</code>: đi <b>3 bước</b> từ gốc → nhánh → lá để tới key <b>${a}</b>, rồi đọc tiếp <b>${b-a+1}</b> key liền nhau qua các lá nối nhau. Không cần lật các key còn lại.`);
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   4. Compound index và leftmost prefix
   ========================================================== */
(()=>{
  const box=$('w_compound'),W=760,H=290,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const G=[['user_001',['movie_001','movie_002','movie_003']],['user_002',['movie_001','movie_005']],['user_123',['movie_001','movie_002','movie_456','movie_999']]];
  const ROWS=[];G.forEach(([p,ms],gi)=>ms.forEach(m=>ROWS.push({p,m,gi})));
  const Q={
    pm:{code:['find({ profile_id: "user_123",','       movie_id: "movie_456" })'],hit:r=>r.p==='user_123'&&r.m==='movie_456',ok:1,v:'✅ Tối ưu: đọc đúng 1 key',
        tip:'Tìm <code>user_123</code> trước, rồi trong nhóm đó tìm <code>movie_456</code>. Đúng như ghi chú Notion mô tả.'},
    p:{code:['find({ profile_id: "user_123" })'],hit:r=>r.p==='user_123',ok:1,v:'✅ Dùng được: tiền tố bên trái',
        tip:'<code>profile_id</code> là field <b>đầu tiên</b> của index, nên các bookmark của <code>user_123</code> nằm liền một đoạn.'},
    m:{code:['find({ movie_id: "movie_001" })'],hit:r=>r.m==='movie_001',ok:0,v:'❌ Không tận dụng tốt',
        tip:'<code>movie_001</code> nằm <b>rải rác</b> trong mọi nhóm user, vì index sắp theo <code>profile_id</code> trước. Phải lục cả index (hoặc COLLSCAN). Cần thì tạo index riêng <code>{movie_id: 1}</code>.'},
    ps:{code:['find({ profile_id: "user_123" })','  .sort({ movie_id: 1 })'],hit:r=>r.p==='user_123',ok:1,v:'✅ Lọc + sắp xếp "miễn phí"',
        tip:'Trong nhóm <code>user_123</code>, key đã sắp theo <code>movie_id</code> sẵn: đọc theo thứ tự là xong, không cần sort trong RAM.'},
    mp:{code:['find({ movie_id: "movie_456",','       profile_id: "user_123" })'],hit:r=>r.p==='user_123'&&r.m==='movie_456',ok:1,v:'✅ Vẫn tối ưu',
        tip:'Viết đảo thứ tự field <b>trong câu query</b> không sao: MongoDB vẫn khớp đủ hai field với index. Thứ tự <b>trong index</b> mới quan trọng.'}};
  let cur='pm';
  seg(ctl,[['pm','profile + movie'],['p','chỉ profile'],['m','chỉ movie'],['ps','profile + sort'],['mp','movie + profile']],cur,v=>{cur=v;draw();});
  function draw(){
    g.clear();const q=Q[cur],ink=css('--ink'),mu=css('--muted'),gr=css('--green'),rd=css('--red');
    text(g,'Index (profile_id, movie_id)',20,16,mu,'left',12,true);
    const RH=27,Y0=34;let first=-1,last=-1,n=0;
    G.forEach(([p,ms],gi)=>{const r0=ROWS.findIndex(r=>r.gi===gi),y=Y0+r0*RH;
      rrect(g,20,y+2,120,ms.length*RH-4,8,TC('#eef4fc'),css('--accent'),1.2);text(g,p,80,y+ms.length*RH/2,ink,'center',13,true);});
    ROWS.forEach((r,i)=>{const y=Y0+i*RH,h=q.hit(r);if(h){n++;if(first<0)first=i;last=i;}
      const fill=h?TC('#ecf7f1'):(!q.ok?TC('#fdeeee'):TC('#fff')),st=h?gr:(!q.ok?rd:css('--line'));
      line(g,[140,y+RH/2],[160,y+RH/2],css('--line'),1);
      rrect(g,160,y+3,170,RH-6,6,fill,st,h?2:1);text(g,r.m,174,y+RH/2,h?gr:ink,'left',12.5,h);});
    if(q.ok&&first>=0){const ya=Y0+first*RH+4,yb=Y0+(last+1)*RH-4;line(g,[344,ya],[344,yb],gr,3);text(g,'đoạn liền nhau',352,(ya+yb)/2,gr,'left',12,true);}
    if(!q.ok){text(g,'lục khắp index',344,Y0+ROWS.length*RH/2,rd,'left',12,true);}
    rrect(g,470,30,270,40+q.code.length*20,10,TC('#f8f7f3'),css('--line'));
    text(g,'Query',484,46,mu,'left',11,true);q.code.forEach((s,i)=>text(g,s,484,68+i*20,ink,'left',12.5));
    const vy=100+q.code.length*20;
    rrect(g,470,vy,270,64,10,q.ok?TC('#ecf7f1'):TC('#fdeeee'),q.ok?gr:rd,1.4);
    text(g,q.v,484,vy+22,q.ok?gr:rd,'left',13.5,true);
    text(g,'key khớp: '+n+(q.ok?'':' (rải rác ở '+new Set(ROWS.filter(q.hit).map(r=>r.gi)).size+' nhóm)'),484,vy+46,ink,'left',12);
    setHTML(cap,q.tip);
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   5. Số index và chi phí ghi
   ========================================================== */
(()=>{
  const box=$('w_cost'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const k=slider(ctl,'Số index phụ',0,8,1,3);
  const F=['profile_id','movie_id','updated_at','position','chapter_id','title','genre','country'];
  const CL=[70,110],DC=[260,110],IP=i=>[470+(i>=4?140:0),24+(i%4)*58];
  let u=0,done=0;
  const P=()=>({n:+k.value,T:.7+.38*+k.value+.5});
  const step=dt=>{const {n,T}=P();u+=dt;if(u>T){u=0;done++;}
    g.clear();const ac=css('--accent'),or=css('--orange'),ink=css('--ink'),mu=css('--muted');
    for(let i=0;i<n;i++){const p=IP(i);line(g,[DC[0]+60,DC[1]],[p[0],p[1]+20],css('--line'),1.1,[4,4]);}
    arrow(g,[CL[0]+50,CL[1]],[DC[0]-62,DC[1]],css('--line'),1.6);
    rrect(g,CL[0]-50,CL[1]-26,100,52,10,TC('#fff'),css('--line'),1.3);text(g,'💬 insertOne',CL[0],CL[1],ink,'center',13,true);
    rrect(g,DC[0]-60,DC[1]-30,120,60,10,TC('#fff7ef'),or,1.6);text(g,'📄 Documents',DC[0],DC[1]-6,ink,'center',13,true);text(g,'ghi 1 lần',DC[0],DC[1]+14,mu,'center',11);
    const cur=u<.7?-1:Math.floor((u-.7)/.38);
    for(let i=0;i<8;i++){const p=IP(i),on=i<n,act=i===cur;
      if(!on){rrect(g,p[0],p[1],120,40,8,null,css('--faint'),1,[4,4]);continue;}
      rrect(g,p[0],p[1],120,40,8,act?TC('#eef4fc'):TC('#fff'),act?ac:css('--line'),act?2.4:1.2);
      text(g,'📑 '+F[i]+'_1',p[0]+60,p[1]+20,act?ac:ink,'center',12,act);}
    if(u<.7)circle(g,lerpP([CL[0]+50,CL[1]],[DC[0]-60,DC[1]],ease(u/.7)),6,null,or);
    else if(cur<n){const p=IP(cur),f=ease(((u-.7)%.38)/.38);circle(g,lerpP([DC[0]+60,DC[1]],[p[0],p[1]+20],f),5,null,ac);}
    const cost=1+n,max=9,bw=360;
    text(g,'Việc phải làm mỗi lần ghi',20,206,mu,'left',12,true);
    rrect(g,20,218,bw,18,5,TC('#f1efea'));rrect(g,20,218,bw*cost/max,18,5,n>5?css('--red'):n>2?or:css('--green'));
    text(g,cost+' thao tác (1 doc + '+n+' index)',bw+30,227,ink,'left',12,true);
    text(g,'RAM / disk cho index',20,256,mu,'left',12,true);
    rrect(g,20,268,bw,18,5,TC('#f1efea'));if(n)rrect(g,20,268,bw*n/8,18,5,css('--purple'));
    text(g,'~'+(n*1.5).toFixed(1)+' GB (minh họa)',bw+30,277,ink,'left',12,true);
    setHTML(cap,`<b>${n} index phụ</b> (+ index <code>_id</code> có sẵn): mỗi insert làm <b>${cost}</b> việc, tốc độ ghi minh họa ≈ <b>${Math.round(10000/cost).toLocaleString('vi-VN')}</b> doc/s. `+
      (n===0?'Ghi nhanh nhất, nhưng mọi query khác <code>_id</code> đều COLLSCAN.':n<=3?'Hợp lý nếu mỗi index phục vụ một query thật.':'Nhiều index: ghi chậm hẳn, tốn RAM. Kiểm tra index nào thật sự được dùng.'));
  };
  animLoop(box,step);step(0);
})();

/* ==========================================================
   6. Đọc explain()
   ========================================================== */
(()=>{
  const box=$('w_explain'),ctl=el('div',{className:'controls'},box),pre=el('pre',{className:'plan'},box),cap=el('div',{className:'readout'},box);
  pre.style.marginTop='12px';
  const PL={
    coll:[
      ['frag','queryPlanner.winningPlan:','Kế hoạch được chọn để chạy. Đọc từ <b>trong ra ngoài</b>: stage lồng sâu nhất chạy trước.'],
      ['','  stage: <b>"COLLSCAN"</b>','<b>COLLSCAN</b> = quét toàn bộ collection. Không có index nào dùng được cho <code>age</code>.'],
      ['','  filter: { age: { $eq: 25 } }','Điều kiện được kiểm tra trên <b>từng document</b> sau khi đọc lên.'],
      ['frag','executionStats:','Số liệu khi chạy thật (vì dùng <code>"executionStats"</code>).'],
      ['','  nReturned: 3','Số document trả về.'],
      ['','  totalKeysExamined: 0','Không đọc key index nào: xác nhận không dùng index.'],
      ['','  totalDocsExamined: <b>1000000</b>','Đọc cả 1 triệu document để trả 3. Tỷ lệ 1.000.000 : 3 là <b>dấu hiệu thiếu index</b>.'],
      ['dim','  executionTimeMillis: 420','Thời gian chạy (minh họa). Collection càng lớn càng chậm.']],
    ix:[
      ['frag','queryPlanner.winningPlan:','Kế hoạch được chọn. Stage lồng trong (IXSCAN) chạy trước, đưa RecordId lên stage ngoài (FETCH).'],
      ['','  stage: "FETCH"','<b>FETCH</b> = theo RecordId lấy document đầy đủ từ collection.'],
      ['','  inputStage: { stage: <b>"IXSCAN"</b>,','<b>IXSCAN</b> = đi theo index. Đây là thứ ta muốn thấy.'],
      ['','    indexName: "age_1",','Tên index được dùng (MongoDB tự đặt <code>field_hướng</code>).'],
      ['','    indexBounds: { age: [ "[25, 25]" ] } }','Đoạn key được đọc trong B-tree: chỉ đúng giá trị 25. Với range query sẽ thấy ví dụ <code>[20, 30]</code>.'],
      ['frag','executionStats:','Số liệu khi chạy thật.'],
      ['','  nReturned: 3','Trả về 3 document.'],
      ['','  totalKeysExamined: 3','Đọc 3 key trong index.'],
      ['','  totalDocsExamined: <b>3</b>','Chỉ đọc 3 document: <b>đọc bao nhiêu trả bấy nhiêu</b>, lý tưởng.'],
      ['dim','  executionTimeMillis: 0','Gần như tức thì.']]};
  let spans=[];
  const show=m=>{pre.innerHTML='';spans=PL[m].map(([c,s,tip])=>{const sp=el('span',{className:'ln '+c,innerHTML:s},pre);
      sp.onclick=()=>{spans.forEach(x=>x.classList.remove('on'));sp.classList.add('on');cap.innerHTML=tip;};return sp;});
    cap.innerHTML='Bấm vào một dòng để xem giải thích. Chú ý <b>stage</b> và tỷ lệ <code>totalDocsExamined</code> / <code>nReturned</code>.';};
  seg(ctl,[['coll','Trước: chưa có index'],['ix','Sau: createIndex({ age: 1 })']],'coll',show);
  show('coll');
})();

/* ==========================================================
   7. Aggregation pipeline
   ========================================================== */
(()=>{
  const box=$('w_agg'),W=760,H=320,[cv,g]=makeCanvas(box,W,H);
  const IN=[['An',1,1500],['An',2,120],['Bình',1,2400],['Bình',3,900],['Chi',1,700],['Chi',3,1800],['Dũng',2,2000],['Dũng',3,50]];
  const M=IN.filter(d=>d[2]>=600);
  const GR=[1,2,3].map(mv=>[mv,M.filter(d=>d[1]===mv).length]);
  const SO=[...GR].sort((a,b)=>b[1]-a[1]),LI=SO.slice(0,2);
  const COLS=[['bookmarks','8 document'],['$match','position ≥ 600'],['$group','theo movie_id'],['$sort','viewers: -1'],['$limit','2']];
  const CX=i=>10+i*150,CW=138,Y0=58,CH=26;
  const mv=n=>'movie_00'+n;
  const cardD=(x,y,d,bad)=>{rrect(g,x,y,CW,CH,6,bad?TC('#fdeeee'):TC('#fff'),bad?css('--red'):css('--line'));rrect(g,x,y,5,CH,2,K(d[1]-1));
    text(g,d[0]+' · '+d[1]+' · '+d[2],x+12,y+CH/2,bad?css('--red'):css('--ink'),'left',12);};
  const cardG=(x,y,d)=>{rrect(g,x,y,CW,CH+6,6,TC('#f8f7f3'),css('--line'));rrect(g,x,y,5,CH+6,2,K(d[0]-1));
    text(g,mv(d[0]),x+12,y+11,css('--ink'),'left',12,true);text(g,'viewers: '+d[1],x+12,y+24,css('--muted'),'left',11);};
  const CAP=[
    '<b>Đầu vào:</b> 8 bookmark (người · phim · position giây). Pipeline chưa chạy.',
    '<b>$match</b> giữ bookmark xem quá 600 giây (10 phút). 2 bản ghi bị loại (đỏ). Stage này đặt đầu nên <b>dùng được index</b>.',
    '<b>$group</b> gom theo <code>movie_id</code>, đếm số người: 6 document thành 3.',
    '<b>$sort</b> xếp theo <code>viewers</code> giảm dần.',
    '<b>$limit</b> lấy 2 phim đầu: <b>movie_001</b> (3 người) và <b>movie_003</b> (2 người). Xong!'];
  const draw=i=>{g.clear();
    COLS.forEach(([h,s],c)=>{const on=c<=i,x=CX(c);g.globalAlpha=on?1:.3;
      text(g,h,x+CW/2,18,c===i?css('--accent'):css('--ink'),'center',14,true);text(g,s,x+CW/2,38,css('--muted'),'center',11.5);
      if(c<4)arrow(g,[x+CW+2,18],[CX(c+1)-2,18],css('--line'),1.4,null,6);g.globalAlpha=1;});
    IN.forEach((d,r)=>cardD(CX(0),Y0+r*(CH+5),d,i>=1&&d[2]<600));
    if(i>=1)M.forEach((d,r)=>cardD(CX(1),Y0+r*(CH+5),d,false));
    if(i>=2)GR.forEach((d,r)=>cardG(CX(2),Y0+r*(CH+12),d));
    if(i>=3)SO.forEach((d,r)=>cardG(CX(3),Y0+r*(CH+12),d));
    if(i>=4){LI.forEach((d,r)=>cardG(CX(4),Y0+r*(CH+12),d));text(g,'✅ kết quả',CX(4)+CW/2,Y0+2*(CH+12)+12,css('--green'),'center',12,true);}
    return CAP[i];};
  player(box,5,draw,1500);
})();

/* ==========================================================
   8. Replica set và write concern
   ========================================================== */
(()=>{
  const box=$('w_repl'),W=760,H=280,[cv,g]=makeCanvas(box,W,H);
  let mode=0;
  const ctl=el('div',{className:'controls'},box);
  const N=[[110,140],[340,140],[610,60],[610,220]];   // client, A, B, C
  const S0={role:['P','S','S'],doc:[0,0,0],down:[0,0,0],msg:[[0,1,'insert','--accent']],cap:'Client gửi <code>insert({profile_id: "user_123", position: 1234})</code> tới <b>primary A</b>.'};
  const W1=[S0,
    {role:['P','S','S'],doc:[1,0,0],down:[0,0,0],msg:[[1,0,'OK (w: 1)','--green']],cap:'<b>w: 1</b>: A ghi vào oplog của mình là báo <b>OK</b> ngay. Client yên tâm "đã lưu". B và C <b>chưa</b> kịp chép.'},
    {role:['P','S','S'],doc:[1,0,0],down:[1,0,0],msg:[],cap:'A <b>sập</b> trước khi B, C kịp chép bản ghi.'},
    {role:['P','P','S'],doc:[1,0,0],down:[1,0,0],msg:[[2,3,'bầu chọn','--purple']],cap:'B và C bầu <b>B làm primary mới</b> trong vài giây. B không có bản ghi kia.'},
    {role:['S','P','S'],doc:[2,0,0],down:[0,0,0],msg:[],cap:'A quay lại làm secondary, bản ghi không có trên primary mới bị <b>rollback</b>. ❌ Client tưởng đã lưu nhưng dữ liệu <b>mất</b>.'}];
  const WM=[S0,
    {role:['P','S','S'],doc:[1,0,0],down:[0,0,0],msg:[[1,2,'oplog','--orange'],[1,3,'oplog','--orange']],cap:'<b>w: "majority"</b>: A ghi xong nhưng <b>chưa báo</b>. B, C đang chép qua oplog.'},
    {role:['P','S','S'],doc:[1,1,0],down:[0,0,0],msg:[[1,0,'OK (majority 2/3)','--green']],cap:'B đã có bản ghi: <b>2/3 node</b> là đa số → giờ mới báo <b>OK</b>. Chậm hơn w: 1 một chút.'},
    {role:['P','S','S'],doc:[1,1,0],down:[1,0,0],msg:[],cap:'A <b>sập</b>.'},
    {role:['S','P','S'],doc:[1,1,1],down:[1,0,0],msg:[[2,3,'chép tiếp','--orange']],cap:'B (có bản ghi) được bầu làm primary, C chép tiếp từ B. ✅ Dữ liệu client đã được báo OK <b>vẫn còn</b>.'}];
  const draw=i=>{g.clear();const s=(mode?WM:W1)[i],ink=css('--ink'),mu=css('--muted');
    s.msg.forEach(([a,b,l,c])=>{const pa=N[a],pb=N[b],v=pa[0]===pb[0],f=a+b===1?[.3,.64]:v?[.42,.8]:[.3,.7],q=a>b&&!v?[1-f[1],1-f[0]]:f;
      arrow(g,lerpP(pa,pb,q[0]),lerpP(pa,pb,q[1]),css(c),2.4);
      if(v)text(g,l,pa[0]+10,lerp(pa[1],pb[1],.6),css(c),'left',12,true);else text(g,l,(pa[0]+pb[0])/2,(pa[1]+pb[1])/2-14,css(c),'center',12,true);});
    rrect(g,N[0][0]-60,N[0][1]-28,120,56,10,TC('#fff'),css('--line'),1.3);text(g,'💻 Client',N[0][0],N[0][1],ink,'center',14,true);
    ['A','B','C'].forEach((nm,j)=>{const p=N[j+1],down=s.down[j],P=s.role[j]==='P'&&!down;
      rrect(g,p[0]-75,p[1]-30,150,60,12,down?TC('#f1efea'):P?TC('#eef4fc'):TC('#fff'),down?css('--noise'):P?css('--accent'):css('--line'),P?2.4:1.3,down?[5,4]:null);
      text(g,'Node '+nm,p[0],p[1]-12,down?mu:ink,'center',14,true);
      text(g,down?'💥 sập':P?'PRIMARY':'secondary',p[0],p[1]+8,down?css('--red'):P?css('--accent'):mu,'center',12,true);
      if(s.doc[j]){const bx=p[0]-40,by=p[1]+36;rrect(g,bx,by,80,20,6,s.doc[j]===2?TC('#fdeeee'):TC('#fff7ef'),s.doc[j]===2?css('--red'):css('--orange'));
        text(g,s.doc[j]===2?'rollback ✗':'📄 bản ghi',p[0],by+10,s.doc[j]===2?css('--red'):css('--orange'),'center',11,true);}});
    return s.cap;};
  seg(ctl,[[0,'w: 1'],[1,'w: "majority"']],0,v=>{mode=v;pl.show(0);});
  const pl=player(box,5,draw,1600);
})();

/* ==========================================================
   9. Sharding và shard key
   ========================================================== */
(()=>{
  const box=$('w_shard'),W=760,H=290,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let mode=0,dots=[],cnt=[0,0,0],acc=0,seed=7;
  const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  seg(ctl,[[0,'profile_id (hashed)'],[1,'created_at (tăng dần)'],[2,'country']],0,v=>{mode=v;dots=[];cnt=[0,0,0];step(0);});
  const SRC=[60,145],MS=[240,145],SH=[0,1,2].map(i=>[470,55+i*90]);
  const SUB=[['hash 00–55','hash 55–aa','hash aa–ff'],['cũ nhất → T-60','T-60 → T-30','T-30 → mới nhất'],['VN','TH','US + khác']];
  const pick=()=>{const r=rnd();return mode===0?Math.floor(r*3):mode===1?2:(r<.85?0:r<.93?1:2);};
  const CAP=['<b>Hashed profile_id:</b> băm giá trị rồi chia, document rải <b>đều</b> ba shard. Query <code>{profile_id: ...}</code> vẫn đi thẳng tới đúng một shard.',
    '<b>created_at tăng dần:</b> document mới luôn rơi vào <b>chunk cuối</b> → một shard gánh hết lượt ghi (hotspot), hai shard kia ngồi chơi.',
    '<b>country:</b> quá <b>ít giá trị</b>, phần lớn người dùng cùng một nước → shard VN quá tải, chunk VN to mà không chia nhỏ được (jumbo chunk).'];
  const step=dt=>{acc+=dt;if(acc>.22){acc=0;dots.push({t:0,s:pick()});}
    dots.forEach(d=>d.t+=dt*1.5);dots=dots.filter(d=>{if(d.t>=2){cnt[d.s]++;return false;}return true;});
    g.clear();const ink=css('--ink'),mu=css('--muted'),ac=css('--accent');
    arrow(g,[SRC[0]+48,SRC[1]],[MS[0]-58,MS[1]],css('--line'),1.5);
    SH.forEach(p=>arrow(g,[MS[0]+58,MS[1]],[p[0]-2,p[1]],css('--line'),1.3));
    rrect(g,SRC[0]-48,SRC[1]-26,96,52,10,TC('#fff'),css('--line'),1.3);text(g,'💬 app ghi',SRC[0],SRC[1],ink,'center',13,true);
    rrect(g,MS[0]-58,MS[1]-30,116,60,12,TC('#eef4fc'),ac,1.8);text(g,'🧭 mongos',MS[0],MS[1]-8,ink,'center',14,true);text(g,'xem shard key',MS[0],MS[1]+12,mu,'center',11);
    const tot=Math.max(1,cnt[0]+cnt[1]+cnt[2]),mx=Math.max(1,...cnt);
    SH.forEach((p,i)=>{const hot=cnt[i]/tot>.6&&tot>10;
      rrect(g,p[0],p[1]-30,120,60,10,hot?TC('#fdeeee'):TC('#fff'),hot?css('--red'):css('--line'),hot?2:1.3);
      text(g,'Shard '+(i+1),p[0]+60,p[1]-11,ink,'center',13,true);text(g,SUB[mode][i],p[0]+60,p[1]+11,mu,'center',11);
      rrect(g,606,p[1]-10,130,20,5,TC('#f1efea'));rrect(g,606,p[1]-10,Math.max(2,130*cnt[i]/mx),20,5,hot?css('--red'):K(i));
      text(g,cnt[i]+' doc · '+Math.round(100*cnt[i]/tot)+'%',606,p[1]+22,hot?css('--red'):mu,'left',11,true);});
    dots.forEach(d=>{const p=d.t<1?lerpP([SRC[0]+48,SRC[1]],[MS[0]-58,MS[1]],d.t):lerpP([MS[0]+58,MS[1]],[SH[d.s][0]-2,SH[d.s][1]],d.t-1);circle(g,p,4.5,null,d.t<1?css('--orange'):K(d.s));});
    setHTML(cap,CAP[mode]);
  };
  animLoop(box,step);step(0);
})();

})();
