/* ==========================================================
   Docker: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* ==========================================================
   1. Xung đột thư viện
   ========================================================== */
(()=>{
  const box=$('w_dep'),top=el('div',{className:'controls'},box);top.style.margin='0 0 8px';
  const W=900,H=250,[cv,g]=makeCanvas(box,W,H);let dk=false;
  /* [app A: 0 chưa có,1 chạy,2 hỏng ; app B ; thư viện chung ; lời] */
  const S={false:[[0,0,null,'Máy chủ mới tinh. Cần chạy <b>App A</b> (cần thư viện X bản 1) và <b>App B</b> (cần thư viện X bản 2).'],
    [1,0,'X bản 1','Cài App A: cài thư viện X <b>bản 1</b> thẳng lên máy. Chạy tốt.'],
    [2,1,'X bản 2','Cài App B: nâng thư viện X lên <b>bản 2</b>. App B chạy, nhưng <b>App A hỏng</b> vì bản 1 không còn.'],
    [1,2,'X bản 1','Hạ X về bản 1 để cứu App A thì tới lượt <b>App B hỏng</b>. Hai app giành nhau một chỗ cài.']],
   true:[[0,0,null,'Máy chủ mới tinh, <b>chỉ cài Docker</b>. Không cài thư viện nào lên máy.'],
    [1,0,null,'Chạy App A: image của nó mang theo sẵn thư viện X <b>bản 1</b>.'],
    [1,1,null,'Chạy App B: image của nó mang theo X <b>bản 2</b>. Hai bên <b>không nhìn thấy nhau</b>, cùng chạy tốt.'],
    [1,1,null,'Đem đúng hai image này sang máy khác (cùng loại CPU) là chạy y như vậy, không phải cài lại gì.']]};
  const draw=i=>{const [a,b,lib,m]=S[dk][i];g.clear();rrect(g,20,12,860,226,14,TC('#fff'),css('--line'),1.5);text(g,'🖥️ Máy chủ'+(dk&&i===3?' khác':''),40,34,css('--muted'),'left',13,true);
    [[a,'App A','X bản 1',150,0],[b,'App B','X bản 2',500,1]].forEach(([st,n,need,x,k])=>{if(!st){rrect(g,x,54,250,dk?120:62,10,null,css('--line'),1.3,[5,5]);text(g,'(chưa có '+n+')',x+125,54+(dk?60:31),css('--muted'),'center',13);return;}
      const c=st===2?css('--red'):css('--green');
      if(dk){rrect(g,x,54,250,120,12,rgba(css('--accent'),.07),css('--accent'),1.8);text(g,'📦 container',x+125,70,css('--accent'),'center',12,true);rrect(g,x+16,84,218,36,8,rgba(c,.15),c,1.5);text(g,n+' ✓ chạy tốt',x+125,102,css('--ink'),'center',13.5,true);rrect(g,x+16,128,218,34,8,rgba(K(k?3:1),.14),K(k?3:1),1.4);text(g,'thư viện '+need,x+125,145,css('--ink'),'center',12.5);}
      else{rrect(g,x,54,250,62,10,rgba(c,.13),c,1.8);text(g,n+(st===2?' ✗ hỏng':' ✓ chạy tốt'),x+125,75,css('--ink'),'center',14,true);text(g,'cần thư viện '+need,x+125,98,css('--muted'),'center',12);if(lib)arrow(g,[x+125,118],[x+125,144],c,1.8,st===2?[4,4]:null);}});
    if(dk){rrect(g,40,188,820,36,8,TC('#e8e5de'));text(g,'🐳 Docker + hệ điều hành (không cài thư viện X nào lên máy)',450,206,css('--muted'),'center',12.5);}
    else{rrect(g,40,148,820,34,8,lib?rgba(K(lib.endsWith('1')?1:3),.16):TC('#f8f7f3'),lib?K(lib.endsWith('1')?1:3):css('--line'),1.4);text(g,lib?'Thư viện dùng chung của máy: '+lib:'Thư viện dùng chung của máy: (trống)',450,165,css('--ink'),'center',13,!!lib);rrect(g,40,190,820,34,8,TC('#e8e5de'));text(g,'Hệ điều hành',450,207,css('--muted'),'center',12.5);}
    return m;};
  const pl=player(box,4,draw,2400);
  seg(top,[[false,'😫 Cài thẳng lên máy'],[true,'🐳 Dùng Docker']],false,v=>{dk=v;pl.setCount(4);});
})();

/* ==========================================================
   2. Sơ đồ kiến trúc (dùng chung)
   ========================================================== */
const DA={cli:[16,56,130,52,'⌨️ docker CLI'],daemon:[206,56,150,52,'🧑‍💼 dockerd'],cd:[416,56,150,52,'👨‍🍳 containerd'],runc:[626,56,90,52,'🔥 runc'],
  bk:[206,148,150,46,'🏗️ BuildKit'],img:[416,148,150,46,'📀 images'],reg:[770,56,114,52,'🏪 Registry'],
  net:[206,262,150,46,'🌐 network'],vol:[206,320,150,46,'💾 volume'],ct:[416,262,300,104,'']};
const dm=k=>{const [x,y,w,h]=DA[k];return [x+w/2,y+h/2];};
function drawDocker(g,hl,o){o=o||{};
  rrect(g,186,14,552,370,14,TC('#eef4fc'),TC('#bcd5f3'),1.4);text(g,'🖥️ DOCKER HOST (máy chạy Docker)',204,34,css('--accent'),'left',12,true);
  const c=TC('#b9c0c8');line(g,[146,82],[206,82],c,1.6);line(g,[356,82],[416,82],c,1.6);line(g,[566,82],[626,82],c,1.6);line(g,[281,108],[281,148],c,1.6);line(g,[491,108],[491,148],c,1.6);line(g,[356,171],[416,171],c,1.6);
  line(g,[671,108],[671,262],c,1.6);line(g,[356,285],[416,285],c,1.6);line(g,[356,343],[416,343],c,1.6);
  g.strokeStyle=c;g.lineWidth=1.6;g.beginPath();g.moveTo(566,171);g.lineTo(827,171);g.lineTo(827,108);g.stroke();
  Object.entries(DA).forEach(([k,[x,y,w,h,l]])=>{const on=hl.includes(k);
    if(k==='ct'){rrect(g,x,y,w,h,12,on?TC('#fff3ea'):TC('#ecf7f1'),on?css('--orange'):css('--green'),on?2.6:1.5,o.ct===0?[6,5]:null);
      const col=o.ct===1?css('--gold'):css('--green');if(o.ct===0)text(g,'(chưa có container)',x+w/2,y+h/2,css('--muted'),'center',12.5);
      else{text(g,'📦 container web',x+w/2,y+20,css('--ink'),'center',13.5,true);rrect(g,x+16,y+36,w-32,24,6,rgba(col,.2),col,1.3,o.ct===1?[4,4]:null);text(g,o.ct===1?'lớp ghi (mới tạo)':'nginx đang chạy + lớp ghi',x+w/2,y+48,css('--ink'),'center',12);rrect(g,x+16,y+66,w-32,24,6,TC('#e8e5de'));text(g,'các layer của image (chỉ đọc)',x+w/2,y+78,css('--muted'),'center',12);}return;}
    rrect(g,x,y,w,h,9,on?TC('#fff3ea'):TC('#fff'),on?css('--orange'):css('--line'),on?2.6:1.3,k==='img'&&o.img===0?[5,4]:null);text(g,k==='img'&&o.img===0?'📀 (chưa có image)':l,x+w/2,y+h/2,css('--ink'),'center',k==='img'&&o.img===0?12:13,true);});
}
(()=>{
  const box=$('w_arch'),W=900,H=398,[cv,g]=makeCanvas(box,W,H),chips=el('div',{className:'chips'},box),cap=el('div',{className:'readout'},box);
  const I={cli:['⌨️ docker CLI','Chương trình bạn gõ lệnh. Nó đổi lệnh thành request gửi tới dockerd qua API. Có thể điều khiển Docker ở <b>một máy khác</b>.'],
    daemon:['🧑‍💼 dockerd (Docker daemon)','Dịch vụ chạy nền, nhận request và lo tổng thể: image, network, volume, container. Lỗi <code>Cannot connect to the Docker daemon</code> nghĩa là nó chưa chạy (trên Mac: chưa mở Docker Desktop).<br>⚠️ Ai điều khiển được dockerd thì gần như có quyền <b>root</b> trên máy đó.'],
    cd:['👨‍🍳 containerd','Quản lý vòng đời container: chuẩn bị, khởi động, theo dõi, dừng. K8s cũng thường dùng chính containerd này, không cần dockerd.'],
    runc:['🔥 runc','Công cụ nhỏ gọi nhân Linux để tạo namespace, cgroup rồi khởi động tiến trình. Làm xong thì thoát, container vẫn chạy tiếp.'],
    bk:['🏗️ BuildKit','Bộ phận build image từ Dockerfile. Lo cache, build song song các bước không phụ thuộc nhau.'],
    img:['📀 images','Các image đã tải hoặc đã build trên máy. Hai image chung image gốc thì <b>dùng chung layer</b>, không tốn chỗ hai lần.'],
    reg:['🏪 Registry','Kho image ở ngoài. <code>docker pull</code> tải về, <code>docker push</code> đẩy lên. Mặc định là Docker Hub; công ty thường có kho riêng.'],
    net:['🌐 network','Mạng ảo nối các container. Trong network tự tạo, container gọi nhau bằng tên. Xem mục 7.'],
    vol:['💾 volume','Nơi giữ dữ liệu ngoài container. Xoá container, volume có tên vẫn còn. Xem mục 6.'],
    ct:['📦 container','Tiến trình của bạn, chạy trên các layer chỉ đọc của image cộng một lớp ghi riêng.']};
  const show=k=>{g.clear();drawDocker(g,[k]);cap.innerHTML=`<b>${I[k][0]}</b>: ${I[k][1]}`;[...chips.children].forEach(c=>c.classList.toggle('on',c.dataset.k===k));};
  Object.keys(I).forEach(k=>{const c=el('button',{className:'chip',textContent:I[k][0]},chips);c.dataset.k=k;c.onclick=()=>show(k);});
  cv.style.cursor='pointer';cv.addEventListener('click',e=>{const [x,y]=cv.pos(e);const h=Object.entries(DA).find(([k,[a,b,w,hh]])=>x>=a&&x<=a+w&&y>=b&&y<=b+hh);if(h)show(h[0]);});
  show('daemon');
})();
(()=>{
  const box=$('w_run'),W=900,H=398,[cv,g]=makeCanvas(box,W,H),o=css('--orange');
  const S=[
    [['cli','daemon'],{img:0,ct:0},[[[146,82],[204,82]]],'<b>1. CLI gửi yêu cầu.</b> Lệnh <code>docker run</code> được đổi thành request gửi tới dockerd.'],
    [['daemon','img'],{img:0,ct:0},[],'<b>2. Tìm image trên máy.</b> Đã có <code>nginx:1.27</code> chưa? Lần đầu thì chưa. Nếu có rồi, bỏ qua bước 3: vì vậy lần chạy sau nhanh hơn hẳn.'],
    [['reg','img'],{ct:0},[[[827,171],[568,171]]],'<b>3. Tải image.</b> Lấy từ registry, chỉ tải những <b>layer chưa có</b>. Đó là các dòng <code>Pull complete</code> bạn thấy trên màn hình.'],
    [['daemon','cd','ct'],{ct:1},[[[356,82],[414,82]]],'<b>4. Chuẩn bị container.</b> Lấy các layer chỉ đọc của image, đặt thêm một <b>lớp ghi</b> trống lên trên.'],
    [['daemon','net'],{ct:1},[[[356,285],[414,285]]],'<b>5. Nối mạng.</b> Cấp IP riêng cho container và mở cổng <code>8080</code> của máy bạn, dẫn vào cổng <code>80</code> bên trong. (Thực tế bước này đan xen với bước 6.)'],
    [['cd','runc','ct'],{},[[[566,82],[624,82]],[[671,108],[671,260]]],'<b>6. Khởi động.</b> containerd gọi runc, runc nhờ nhân Linux tạo namespace và cgroup rồi chạy nginx.'],
    [['ct'],{},[],'<b>7. Xong.</b> runc đã thoát, nginx chạy tiếp. Mở <code>http://localhost:8080</code> là thấy. Khi nào tiến trình nginx dừng thì container dừng.']];
  player(box,S.length,i=>{const [hl,op,ar,m]=S[i];g.clear();drawDocker(g,hl,op);ar.forEach(([a,b])=>arrow(g,a,b,o,3,null,11));return m;},2800);
})();

/* ==========================================================
   3. Layer & cache
   ========================================================== */
(()=>{
  const box=$('w_layer'),ctl=el('div',{className:'controls'},box);ctl.style.margin='0 0 10px';
  const W=900,H=270,[cv,g]=makeCanvas(box,W,H),cap=el('div',{className:'readout'},box);
  const D={good:[['FROM python:3.13-slim',5],['WORKDIR /app',0],['COPY requirements.txt .',1,'lib'],['RUN pip install …',40],['COPY . .',1,'code'],['CMD ["python","app.py"]',0]],
    bad:[['FROM python:3.13-slim',5],['WORKDIR /app',0],['COPY . .',1,'code'],['RUN pip install …',40],['CMD ["python","app.py"]',0]]};
  let d='bad',c='code';
  const draw=()=>{g.clear();const L=D[d];let hit=c==='first',tot=0;
    L.forEach(([n,s,dep],i)=>{if(dep&&(dep===c||(dep==='code'&&c==='lib')))hit=true;const y=14+i*38,col=hit?css('--orange'):css('--green');if(hit)tot+=s;
      rrect(g,20,y,400,32,7,rgba(col,.13),col,1.4);g.fillStyle=css('--ink');g.font='600 13px ui-monospace,Menlo,monospace';g.textAlign='left';g.textBaseline='middle';g.fillText(n,34,y+16);
      text(g,hit?'🔨 làm lại':'⚡ dùng cache',440,y+16,col,'left',13,true);
      const w=hit?Math.max(s?6:0,s*6):0;if(w)rrect(g,560,y+6,w,20,4,css('--orange'));text(g,hit?(s?s+' giây':'tức thì'):'0 giây',570+w,y+16,css('--muted'),'left',12);});
    text(g,'Tổng: ~'+tot+' giây',880,254,tot>20?css('--red'):css('--green'),'right',16,true);
    cap.innerHTML=c==='first'?'Lần build đầu tiên chưa có gì để dùng lại, phải làm hết. Hai cách viết như nhau.':c==='lib'?'Thêm thư viện mới thì cài lại là <b>đúng</b>, cách viết nào cũng phải cài.':d==='bad'?'Chỉ sửa một dòng code, nhưng <code>COPY . .</code> đứng trước nên bị coi là đã đổi → <code>pip install</code> phía sau <b>phải chạy lại</b>. Mỗi lần sửa code là một lần chờ.':'Sửa code chỉ ảnh hưởng từ <code>COPY . .</code> trở xuống. <code>pip install</code> đứng trên nên <b>dùng lại cache</b> → build gần như tức thì.';};
  seg(ctl,[['bad','❌ Chép code trước'],['good','✅ Chép requirements trước']],'bad',v=>{d=v;draw();});
  seg(ctl,[['first','Build lần đầu'],['code','Sửa 1 dòng code'],['lib','Thêm thư viện']],'code',v=>{c=v;draw();});draw();RD.push(draw);
})();

/* ==========================================================
   4. Volume
   ========================================================== */
(()=>{
  const box=$('w_vol'),top=el('div',{className:'controls'},box);top.style.margin='0 0 8px';
  const W=900,H=230,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let vol=false,alive=true,no=1,data=[],n=1;
  const btn=(t,c,f)=>{const b=el('button',{className:'btn '+c,textContent:t},ctl);b.onclick=()=>{cap.innerHTML=f();draw();};return b;};
  const w=btn('✍️ Ghi 1 đơn hàng','primary',()=>{data.push('đơn #'+n++);return `Đã ghi. Dữ liệu nằm ở <b>${vol?'volume <code>pgdata</code>, ngoài container':'lớp ghi, bên trong container'}</b>.`;}),
    r=btn('🗑️ docker rm -f db','danger',()=>{alive=false;const k=data.length;if(vol)return `Container bị xoá. Volume vẫn còn nguyên <b>${k} đơn</b>.`;data=[];return `Container bị xoá, lớp ghi mất theo. <b>${k?'Mất '+k+' đơn hàng.':'Lần này chưa có gì để mất.'}</b>`;}),
    c=btn('▶ docker run … db','',()=>{alive=true;no++;return vol?`Container mới gắn vào volume cũ → <b>thấy lại ${data.length} đơn</b>.`:'Container mới bắt đầu từ image sạch: <b>trống trơn</b>.';});
  const list=(x,y,ww)=>{const s=data.slice(-4);if(!s.length)text(g,'(trống)',x+ww/2,y,css('--muted'),'center',12.5);else text(g,(data.length>4?'… ':'')+s.join(', '),x+ww/2,y,css('--ink'),'center',12.5,true);};
  const draw=()=>{g.clear();w.disabled=r.disabled=!alive;c.disabled=alive;[w,r,c].forEach(b=>b.style.opacity=b.disabled?.4:1);
    if(alive){rrect(g,40,14,400,200,14,rgba(css('--accent'),.06),css('--accent'),1.8);text(g,'📦 container db (lần tạo thứ '+no+')',240,36,css('--ink'),'center',14,true);
      rrect(g,60,56,360,62,9,vol?TC('#fff'):rgba(css('--gold'),.18),vol?css('--line'):css('--gold'),1.6);text(g,'lớp ghi',240,74,css('--muted'),'center',12);if(vol)text(g,'(không chứa đơn hàng)',240,98,css('--muted'),'center',12.5);else list(60,98,360);
      rrect(g,60,130,360,66,9,TC('#e8e5de'));text(g,'layer của image (chỉ đọc)',240,163,css('--muted'),'center',13);}
    else{rrect(g,40,14,400,200,14,null,css('--red'),1.6,[7,6]);text(g,'💥 container đã bị xoá',240,114,css('--red'),'center',15,true);}
    if(vol){rrect(g,560,60,300,104,14,rgba(css('--green'),.12),css('--green'),1.8);text(g,'💾 volume pgdata',710,84,css('--ink'),'center',14,true);list(560,122,300);if(alive)arrow(g,[422,88],[556,108],css('--green'),2.2);}
    else{rrect(g,560,60,300,104,14,null,css('--line'),1.3,[6,6]);text(g,'(không có volume)',710,112,css('--muted'),'center',13);}};
  seg(top,[[false,'❌ Không có volume'],[true,'✅ Có -v pgdata:…']],false,v=>{vol=v;alive=true;no=1;data=[];n=1;cap.innerHTML='Container vừa chạy, chưa có dữ liệu. Ghi vài đơn hàng đi.';draw();});
  cap.innerHTML='Container vừa chạy, chưa có dữ liệu. Ghi vài đơn hàng đi.';draw();RD.push(draw);
})();

/* ==========================================================
   5. Mạng
   ========================================================== */
(()=>{
  const box=$('w_net'),ctl=el('div',{className:'controls'},box);ctl.style.margin='0 0 10px';
  const W=900,H=250,[cv,g]=makeCanvas(box,W,H),cap=el('div',{className:'readout'},box);
  const M={nop:'Chạy <code>docker run web</code> mà quên <code>-p</code>: container có cổng 80 nhưng <b>không ai mở lối từ máy bạn vào</b>. Trình duyệt báo từ chối kết nối.',
    p:'<code>-p 8080:80</code>: Docker mở cổng <b>8080 trên máy bạn</b> và dẫn vào cổng <b>80 trong container</b>. Mở <code>localhost:8080</code> là vào được.',
    lo:'App trong container <code>web</code> gọi <code>localhost:5432</code>. Nó đang <b>gọi chính mình</b>, mà trong <code>web</code> không có database nào → <code>connection refused</code>.',
    name:'Hai container ở cùng network tự tạo (<code>docker network create app-net</code>). Gọi <code>db:5432</code>, DNS nội bộ của Docker đổi <code>db</code> ra đúng IP. <b>Không cần <code>-p</code></b> cho database.'};
  const show=m=>{g.clear();const R=css('--red'),G=css('--green');
    rrect(g,20,96,140,56,10,TC('#fff'),css('--line'),1.4);text(g,'🌍 Trình duyệt',90,116,css('--ink'),'center',13,true);text(g,'trên máy bạn',90,136,css('--muted'),'center',11.5);
    rrect(g,300,14,580,222,14,TC('#eef4fc'),TC('#bcd5f3'),1.4);text(g,'🌐 network app-net',590,34,css('--accent'),'center',12.5,true);
    [[350,'📦 web','nghe cổng 80'],[660,'📦 db','nghe cổng 5432']].forEach(([x,n,s])=>{rrect(g,x,88,180,72,12,TC('#fff'),G,1.8);text(g,n,x+90,112,css('--ink'),'center',15,true);text(g,s,x+90,138,css('--muted'),'center',12);});
    if(m==='nop'){arrow(g,[162,124],[294,124],R,2.4,[6,5]);text(g,'✗ không có lối vào',228,106,R,'center',12,true);}
    if(m==='p'){rrect(g,262,106,76,36,8,TC('#fff3ea'),css('--orange'),1.8);text(g,'8080→80',300,124,css('--ink'),'center',12.5,true);arrow(g,[162,124],[259,124],G,2.4);arrow(g,[339,124],[349,124],G,2.4);text(g,'✓ vào được',210,106,G,'center',12,true);}
    if(m==='lo'){g.strokeStyle=R;g.lineWidth=2.4;g.setLineDash([6,5]);g.beginPath();g.moveTo(490,160);g.bezierCurveTo(490,214,390,214,390,170);g.stroke();g.setLineDash([]);arrow(g,[390,178],[390,162],R,2.4);text(g,'✗ localhost:5432 = gọi chính mình',440,218,R,'center',12.5,true);}
    if(m==='name'){arrow(g,[532,124],[657,124],G,2.6);text(g,'✓ db:5432',595,106,G,'center',13,true);}
    cap.innerHTML=M[m];};
  seg(ctl,[['nop','Quên -p'],['p','Có -p 8080:80'],['lo','web gọi localhost'],['name','web gọi db']],'nop',show);show('nop');
})();

})();
