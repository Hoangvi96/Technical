/* ==========================================================
   Kubernetes: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* ==========================================================
   1. Bốn thời kỳ
   ========================================================== */
(()=>{
  const box=$('w_era'),ctl=el('div',{className:'controls'},box);ctl.style.margin='0 0 10px';
  const W=900,H=270,[cv,g]=makeCanvas(box,W,H),cap=el('div',{className:'readout'},box);
  const INFO={phys:'<b>Máy vật lý:</b> mỗi ứng dụng một máy cho khỏi giành tài nguyên và khỏi xung đột thư viện. <b>Khổ:</b> máy phần lớn thời gian để trống mà vẫn tốn tiền; muốn thêm máy phải mua và lắp.',
    vm:'<b>Máy ảo:</b> một máy vật lý chia thành nhiều máy ảo, tách biệt tốt, tận dụng hơn. <b>Khổ:</b> mỗi máy ảo cõng cả một hệ điều hành riêng, nặng hàng GB, khởi động thường tính bằng phút.',
    ct:'<b>Container:</b> dùng chung nhân hệ điều hành, chỉ mang theo ứng dụng và thư viện. Nhẹ, khởi động thường tính bằng giây, chạy đâu cũng giống nhau. <b>Khổ mới:</b> giờ có hàng trăm container trên hàng chục máy. Cái nào ở máy nào? Cái nào chết? Ai bật lại?',
    k8:'<b>Kubernetes:</b> gom nhiều máy thành <b>một cụm</b>. Bạn nói "cần 3 bản A, 2 bản B", K8s lo xếp chỗ, canh chừng, thay thế. <b>Đổi lại:</b> phải học và vận hành thêm chính K8s.'};
  const app=(x,y,w,n,i,h)=>{rrect(g,x,y,w,h||30,6,rgba(K(i),.16),K(i),1.4);text(g,n,x+w/2,y+(h||30)/2,K(i),'center',12.5,true);};
  const srv=(x,w,l)=>{rrect(g,x,20,w,220,12,TC('#fff'),css('--line'),1.4);text(g,l,x+w/2,226,css('--muted'),'center',12);};
  const osb=(x,y,w,l)=>{rrect(g,x,y,w,24,5,TC('#e8e5de'));text(g,l,x+w/2,y+12,css('--muted'),'center',11.5);};
  const D={phys(){[0,1,2].forEach(i=>{const x=30+i*290;srv(x,260,'🖥️ Máy '+(i+1));osb(x+14,186,232,'Hệ điều hành');app(x+14,150,232,'App '+'ABC'[i],i);rrect(g,x+14,36,232,106,6,null,css('--line'),1.2,[5,5]);text(g,'bỏ trống',x+130,89,css('--muted'),'center',13);});},
    vm(){srv(30,840,'🖥️ Một máy vật lý');osb(44,186,812,'Hypervisor (phần mềm chia máy ảo)');[0,1,2].forEach(i=>{const x=44+i*274;rrect(g,x,36,264,142,8,TC('#f8f7f3'),css('--line'),1.2);text(g,'💻 VM '+(i+1),x+132,54,css('--muted'),'center',12);app(x+12,72,240,'App '+'ABC'[i],i);rrect(g,x+12,110,240,56,6,rgba(css('--red'),.1),css('--red'),1.2);text(g,'cả một hệ điều hành riêng',x+132,138,css('--red'),'center',12);});},
    ct(){srv(30,840,'🖥️ Một máy');osb(44,186,812,'Một hệ điều hành dùng chung + container runtime');for(let r=0;r<3;r++)for(let c=0;c<6;c++){app(44+c*137,40+r*48,127,'📦 '+'ABC'[(r+c)%3],(r+c)%3,38);}},
    k8(){rrect(g,30,14,840,40,10,TC('#eef4fc'),css('--accent'),1.8);text(g,'☸️ Kubernetes: "muốn 3 bản A, 2 bản B, 4 bản C"',450,34,css('--ink'),'center',14,true);
      const L=[[0,1,2],[0,2,2],[0,1,2]];L.forEach((a,i)=>{const x=30+i*290;arrow(g,[x+130,56],[x+130,78],css('--accent'),1.6);rrect(g,x,82,260,166,12,TC('#fff'),css('--line'),1.4);text(g,'🖥️ Máy '+(i+1),x+130,234,css('--muted'),'center',12);a.forEach((k,j)=>app(x+14,94+j*42,232,'📦 '+'ABC'[k],k,34));});}};
  const show=m=>{g.clear();D[m]();cap.innerHTML=INFO[m];};
  seg(ctl,[['phys','🖥️ Vật lý'],['vm','💻 Máy ảo'],['ct','📦 Container'],['k8','☸️ K8s']],'phys',show);show('phys');
})();

/* ==========================================================
   2. Sự cố 2 giờ sáng
   ========================================================== */
(()=>{
  const box=$('w_night'),top=el('div',{className:'controls'},box);top.style.margin='0 0 8px';
  const W=900,H=270,[cv,g]=makeCanvas(box,W,H);let k8=false;
  /* [giờ, máy 2 còn sống?, app trên từng máy (0 không,1 chạy,2 đang dựng), máy nhận request, tình trạng, người trực, giải thích] */
  const S={false:[
    ['01:59',1,[1,1,0],[0,1],'ok','😴 đang ngủ','Mọi thứ bình thường. Load balancer chia request cho máy 1 và máy 2, danh sách IP được ghi tay trong file cấu hình.'],
    ['02:00',0,[1,0,0],[0,1],'bad','😴 đang ngủ','<b>Máy 2 chết.</b> Load balancer cấu hình đơn giản vẫn gửi một phần request sang máy 2 → <b>một phần người dùng gặp lỗi</b>.'],
    ['02:10',0,[1,0,0],[0,1],'bad','📱 bị gọi dậy','Cảnh báo reo. Người trực dậy, mở máy tính, dò xem hỏng ở đâu.'],
    ['02:30',0,[1,0,2],[0,1],'bad','😫 SSH vào máy 3','Cài ứng dụng lên máy 3 bằng tay: đúng phiên bản nào, thư viện gì, file cấu hình nằm đâu?'],
    ['02:50',0,[1,0,1],[0,2],'ok','😮‍💨 sửa xong','Sửa IP trong load balancer từ máy 2 sang máy 3. Hết lỗi sau <b>khoảng 50 phút</b>, và một người mất ngủ.']],
   true:[
    ['01:59',1,[1,1,0],[0,1],'ok','😴 đang ngủ','Deployment khai <code>replicas: 2</code>. Service chuyển request tới 2 Pod.'],
    ['02:00',0,[1,0,0],[0,1],'bad','😴 đang ngủ','<b>Máy 2 chết.</b> Kubelet trên máy 2 ngừng báo cáo. Trong khoảng ngắn đầu tiên, một số request <b>vẫn có thể lỗi</b>: K8s chưa biết ngay.'],
    ['~02:01',0,[1,0,0],[0],'ok','😴 đang ngủ','Sau khoảng một phút không có tin, node bị đánh dấu <code>NotReady</code>. Service ngừng gửi request sang máy 2, bản trên máy 1 gánh hết.'],
    ['~02:06',0,[1,0,2],[0],'ok','😴 đang ngủ','K8s mặc định chờ thêm <b>5 phút</b> (phòng khi máy chỉ mất mạng thoáng qua), rồi loại Pod cũ và tạo Pod thay thế. Scheduler chọn máy 3.'],
    ['~02:07',0,[1,0,1],[0,2],'ok','😴 vẫn ngủ','Pod mới sẵn sàng, Service tự thêm vào. Đủ 2 bản. <b>Không ai phải dậy</b>; sáng mai sửa máy 2.']]};
  const draw=i=>{g.clear();const [clk,alive,apps,to,st,who,msg]=S[k8][i],ok=st==='ok';
    rrect(g,20,14,120,36,9,TC('#1f2328'));text(g,'🕑 '+clk,80,32,TC('#fff'),'center',15,true);
    text(g,'Người trực: '+who,880,32,css('--ink'),'right',14,true);
    rrect(g,20,112,130,52,10,ok?TC('#ecf7f1'):TC('#fdeeee'),ok?css('--green'):css('--red'),1.6);text(g,'👥 Người dùng',85,130,css('--ink'),'center',13,true);text(g,ok?'truy cập tốt':'một phần bị lỗi',85,149,ok?css('--green'):css('--red'),'center',12);
    rrect(g,230,112,150,52,10,k8?TC('#eef4fc'):TC('#fff'),k8?css('--accent'):css('--line'),1.6);text(g,k8?'☎️ Service':'🔀 Load balancer',305,130,css('--ink'),'center',13,true);text(g,k8?'tự cập nhật':'IP ghi tay',305,149,css('--muted'),'center',11.5);
    arrow(g,[152,138],[227,138],css('--muted'),1.6);
    [0,1,2].forEach(m=>{const y=62+m*66,up=m!==1||alive,cy=y+27;
      if(to.includes(m))arrow(g,[382,138],[556,cy],up?css('--green'):css('--red'),1.8,up?null:[5,4]);
      rrect(g,560,y,320,54,10,up?TC('#fff'):TC('#f1efe9'),up?css('--line'):css('--red'),up?1.3:2);
      text(g,(up?'🖥️':'💥')+' Máy '+(m+1),576,cy,up?css('--ink'):css('--red'),'left',13.5,true);
      if(!up)text(g,'chết',864,cy,css('--red'),'right',13,true);
      else if(apps[m]){const run=apps[m]===1,c=run?css('--green'):css('--gold');rrect(g,690,y+11,176,32,7,rgba(c,.15),c,1.4,run?null:[5,4]);text(g,run?'📦 app đang chạy':'📦 đang dựng…',778,cy,css('--ink'),'center',12.5,true);}
      else text(g,'còn trống',864,cy,css('--muted'),'right',12);});
    return msg;};
  const pl=player(box,5,draw,2600);
  seg(top,[[false,'😫 Không có K8s'],[true,'☸️ Có K8s']],false,v=>{k8=v;pl.setCount(5);});
})();

/* ==========================================================
   3. Vòng lặp đối chiếu
   ========================================================== */
(()=>{
  const box=$('w_rec'),W=900,H=300,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const CAP=4;let pods=[],nodes=[{up:true},{up:true},{up:true}],seq=1,on=true,acc=0,log=['Cụm vừa khởi động.'];
  const want=slider(ctl,'số bản mong muốn',1,14,1,5);
  const kill=el('button',{className:'btn danger',textContent:'💀 Giết 1 Pod'},ctl),nd=el('button',{className:'btn danger',textContent:'🔌 Tắt / bật máy 2'},ctl);
  const c=check(ctl,'vòng lặp đối chiếu',v=>{on=v;say(v?'Bật lại vòng lặp: K8s bắt đầu so sánh và sửa.':'<b>Tắt vòng lặp.</b> Giờ Pod chết là mất luôn, không ai bù.');});c.checked=true;
  const say=s=>{log.unshift(s);log.length=Math.min(log.length,3);cap.innerHTML=log.map((l,i)=>`<div style="opacity:${1-i*.3}">${l}</div>`).join('');};
  const running=()=>pods.filter(p=>p.st==='run');
  const killPod=p=>{if(!p||p.st==='lost')return;pods=pods.filter(q=>q!==p);say(`💀 Pod <b>web-${p.id}</b> bị giết.`);};
  const toggle=i=>{const n=nodes[i];n.up=!n.up;if(!n.up){n.t=0;pods.filter(p=>p.node===i).forEach(p=>{p.st='lost';});say(`🔌 <b>Máy ${i+1} tắt.</b> Các Pod trên đó mất liên lạc.`);}
    else{pods=pods.filter(p=>!(p.node===i&&p.st==='lost'));say(`🔌 Máy ${i+1} bật lại, trống và sẵn sàng nhận Pod mới. Pod đang chạy ở máy khác <b>không tự dời về</b>.`);}};
  kill.onclick=()=>{const r=running();killPod(r[Math.floor(Math.random()*r.length)]);};nd.onclick=()=>toggle(1);
  const slot=(n,k)=>[40+n*290+(k%2)*122,112+Math.floor(k/2)*62];
  const place=()=>{const out=[];nodes.forEach((_,n)=>pods.filter(p=>p.node===n).forEach((p,k)=>out.push([p,...slot(n,k)])));return out;};
  cv.style.cursor='pointer';
  cv.addEventListener('click',e=>{const [x,y]=cv.pos(e);const hit=place().find(([p,a,b])=>x>a&&x<a+114&&y>b&&y<b+52);if(hit)return killPod(hit[0]);
    nodes.forEach((_,n)=>{const a=30+n*290;if(x>a&&x<a+260&&y>70&&y<108)toggle(n);});});
  const tick=()=>{ if(!on)return;
    nodes.forEach((n,i)=>{if(!n.up){n.t++;if(n.t===4){const l=pods.filter(p=>p.node===i).length;if(l){pods=pods.filter(p=>p.node!==i);say(`⏱ Máy ${i+1} mất liên lạc quá lâu (ngoài đời mặc định khoảng 5–6 phút) → loại ${l} Pod khỏi danh sách.`);}}}});
    const d=+want.value,n=pods.length;
    if(n<d){pods.push({id:seq++,node:null,st:'pend'});say(`🔁 <b>Controller:</b> muốn ${d}, đang có ${n} → tạo thêm 1 Pod.`);}
    else if(n>d){const p=pods.find(q=>q.st==='pend')||pods.filter(q=>q.st!=='lost').pop();if(p){pods=pods.filter(q=>q!==p);say(`🔁 <b>Controller:</b> muốn ${d}, đang có ${n} → xoá bớt 1 Pod.`);}}
    pods.forEach(p=>{if(p.st==='start'&&++p.age>1)p.st='run';});
    const p=pods.find(q=>q.st==='pend');if(p){const free=nodes.map((m,i)=>[i,pods.filter(q=>q.node===i).length,m.up]).filter(a=>a[2]&&a[1]<CAP).sort((a,b)=>a[1]-b[1]);
      if(free.length){p.node=free[0][0];p.st='start';p.age=0;}else if(n>=d&&!p.warn){p.warn=1;say('⛔ <b>Scheduler:</b> không máy nào còn chỗ → Pod nằm ở <code>Pending</code>. Phải thêm máy hoặc giảm số bản.');}}};
  const draw=()=>{g.clear();const r=running().length,d=+want.value,ok=r===d;
    rrect(g,30,12,840,44,10,on?(ok?TC('#ecf7f1'):TC('#fff3ea')):TC('#f1efe9'),on?(ok?css('--green'):css('--orange')):css('--line'),1.6);
    text(g,`📝 Muốn: ${d}     👀 Đang chạy: ${r}`,50,34,css('--ink'),'left',15,true);
    text(g,!on?'⏸ vòng lặp đang tắt'+(ok?'':', lệch mà không ai sửa'):ok?'✓ khớp, không cần làm gì':'🔁 lệch, đang sửa…',850,34,!on?css('--muted'):ok?css('--green'):css('--orange'),'right',14,true);
    nodes.forEach((n,i)=>{const x=30+i*290;rrect(g,x,68,260,174,12,n.up?TC('#fff'):TC('#f1efe9'),n.up?css('--line'):css('--red'),n.up?1.4:2);text(g,(n.up?'🖥️ Máy ':'💥 Máy ')+(i+1)+(n.up?'':' (tắt)'),x+130,90,n.up?css('--ink'):css('--red'),'center',13.5,true);
      for(let k=0;k<CAP;k++){const [a,b]=slot(i,k);rrect(g,a,b,114,52,8,null,css('--faint'),1,[4,4]);}});
    place().forEach(([p,x,y])=>{const col={start:css('--gold'),run:css('--green'),lost:css('--red')}[p.st];rrect(g,x,y,114,52,8,rgba(col,.15),col,1.5);text(g,'📦 web-'+p.id,x+57,y+18,css('--ink'),'center',12.5,true);text(g,{start:'đang khởi động',run:'Running',lost:'mất liên lạc'}[p.st],x+57,y+37,css('--muted'),'center',11);});
    const pe=pods.filter(p=>p.st==='pend');text(g,'Pending (chưa có máy): '+(pe.length?pe.map(p=>'web-'+p.id).join(', '):'không có'),30,272,pe.length?css('--orange'):css('--muted'),'left',13,pe.length>0);};
  for(let i=0;i<14;i++)tick();log=[];say('Cụm đang ổn định: đủ 5 bản. Thử giết một Pod xem.');
  animLoop(box,dt=>{acc+=dt;if(acc>.75){acc=0;tick();}draw();});draw();
})();

/* ==========================================================
   4 + 5. Sơ đồ kiến trúc (dùng chung)
   ========================================================== */
const ARCH={
  kubectl:[16,140,112,46,'⌨️ kubectl'],
  etcd:[180,50,160,50,'📒 etcd'],sched:[352,50,160,50,'🧭 scheduler'],cm:[524,50,160,50,'🔁 controller mgr'],ccm:[696,50,160,50,'☁️ cloud ctrl mgr'],
  api:[180,140,676,46,'🛎️ kube-apiserver'],
  user:[16,330,112,46,'👥 Người dùng'],
  kubelet1:[176,268,100,42,'👷 kubelet'],rt1:[284,268,100,42,'📦 runtime'],px1:[392,268,104,42,'🚏 kube-proxy'],pod1:[176,330,320,58,'Pod'],
  kubelet2:[546,268,100,42,'👷 kubelet'],rt2:[654,268,100,42,'📦 runtime'],px2:[762,268,104,42,'🚏 kube-proxy'],pod2:[546,330,320,58,'Pod']};
const mid=k=>{const [x,y,w,h]=ARCH[k];return [x+w/2,y+h/2];};
function drawArch(g,hl,podSt,opt){opt=opt||{};
  rrect(g,162,14,714,186,14,TC('#eef4fc'),TC('#bcd5f3'),1.4);text(g,'🧠 CONTROL PLANE',180,32,css('--accent'),'left',12,true);
  [[162,'WORKER NODE 1'],[532,'WORKER NODE 2']].forEach(([x,l])=>{rrect(g,x,234,348,170,14,TC('#ecf7f1'),TC('#cde9da'),1.4);text(g,'💪 '+l,x+332,252,css('--green'),'right',12,true);});
  if(!opt.plain){const c=TC('#b9c0c8');['etcd','sched','cm','ccm'].forEach(k=>line(g,[mid(k)[0],100],[mid(k)[0],140],c,1.6));
    line(g,[128,163],[180,163],c,1.6);['kubelet1','kubelet2'].forEach(k=>line(g,[mid(k)[0],268],[mid(k)[0],186],c,1.6));}
  Object.entries(ARCH).forEach(([k,[x,y,w,h,l]])=>{const on=hl.includes(k);
    if(k.startsWith('pod')){if(on)rrect(g,x-4,y-4,w+8,h+8,10,null,css('--orange'),2.4);
      const list=podSt[k]||[];if(!list.length)text(g,'(chưa có Pod)',x+w/2,y+h/2,css('--muted'),'center',12);
      const pw=(w-(list.length-1)*8)/Math.max(1,list.length);
      list.forEach(([n,st],i)=>{const col=st==='run'?css('--green'):st==='start'?css('--gold'):css('--noise'),px=x+i*(pw+8);rrect(g,px,y,pw,h,8,TC('#fff'),col,1.6,st==='wait'?[5,4]:null);text(g,n,px+pw/2,y+20,css('--ink'),'center',12.5,true);text(g,{run:'Running',start:'đang khởi động',wait:'đã giao máy'}[st],px+pw/2,y+40,css('--muted'),'center',11);});return;}
    rrect(g,x,y,w,h,9,on?TC('#fff3ea'):TC('#fff'),on?css('--orange'):css('--line'),on?2.6:1.3);text(g,l,x+w/2,y+h/2,css('--ink'),'center',13,true);});
}
(()=>{
  const box=$('w_arch'),W=900,H=416,[cv,g]=makeCanvas(box,W,H),chips=el('div',{className:'chips'},box),cap=el('div',{className:'readout'},box);
  const I={api:['🛎️ kube-apiserver','Cửa vào duy nhất của cụm. Xác thực, kiểm tra quyền, kiểm tra hợp lệ rồi mới đọc ghi etcd. Mọi component khác đều hỏi và báo cáo ở đây.','Không ra lệnh hay thay đổi gì được. Pod đang chạy <b>vẫn chạy</b>.'],
    etcd:['📒 etcd','Sổ cái: lưu trạng thái mong muốn và trạng thái thực tế của cả cụm. Thường chạy 3 hoặc 5 bản; phải còn <b>quá bán</b> thì mới ghi được.','Mất dữ liệu etcd mà không có bản sao lưu là <b>mất trí nhớ của cả cụm</b>. Đây là thứ phải backup.'],
    sched:['🧭 kube-scheduler','Tìm Pod chưa có máy, lọc máy không đủ điều kiện, chấm điểm, chọn máy tốt nhất.','Pod mới nằm ở <code>Pending</code>. Pod cũ không ảnh hưởng.'],
    cm:['🔁 kube-controller-manager','Chứa nhiều vòng lặp đối chiếu: Deployment, ReplicaSet, Node, Job… Thấy lệch thì sửa.','Cụm ngừng tự chữa: Pod mất không được bù, máy chết không ai xử lý.'],
    ccm:['☁️ cloud-controller-manager','Nối K8s với cloud: xin load balancer, cập nhật thông tin máy ảo. Cụm tự dựng trên máy riêng thường không có.','Không tạo được load balancer mới trên cloud.'],
    kubelet:['👷 kubelet','Có trên mỗi máy. Nhận danh sách Pod được giao, gọi runtime chạy container, kiểm tra sức khoẻ, báo cáo về API server.','Máy đó bị coi là <code>NotReady</code>, sau một lúc Pod được thay bằng Pod mới ở máy khác.'],
    rt:['📦 container runtime','Tải image và chạy container (containerd, CRI-O). Kubelet ra lệnh cho nó qua giao diện chuẩn tên CRI.','Máy đó không khởi động được container mới.'],
    px:['🚏 kube-proxy','Cài luật mạng trên máy để địa chỉ Service dẫn tới đúng Pod đang sẵn sàng.','Luật cũ vẫn còn tác dụng, nhưng không cập nhật khi Pod thay đổi → request dần đi lạc.'],
    pod:['📦 Pod','Nơi ứng dụng của bạn chạy. Một Pod có một hoặc vài container, chung IP. Pod là đồ tạm.','Container lỗi: kubelet khởi động lại. Mất cả Pod: controller tạo Pod mới.'],
    kubectl:['⌨️ kubectl','Công cụ dòng lệnh của bạn. Nó chỉ gửi request tới API server, không nằm trong cụm.','Không ảnh hưởng gì tới cụm.']};
  const pods={pod1:[['web-1','run'],['web-2','run']],pod2:[['web-3','run'],['db-0','run']]},base=k=>k.replace(/[12]$/,'');
  const show=k=>{const [n,a,b]=I[k];g.clear();drawArch(g,Object.keys(ARCH).filter(x=>base(x)===k),pods);cap.innerHTML=`<b>${n}</b>: ${a}<br><b>Nếu nó chết:</b> ${b}`;[...chips.children].forEach(c=>c.classList.toggle('on',c.dataset.k===k));};
  Object.keys(I).forEach(k=>{const c=el('button',{className:'chip',textContent:I[k][0]},chips);c.dataset.k=k;c.onclick=()=>show(k);});
  cv.style.cursor='pointer';cv.addEventListener('click',e=>{const [x,y]=cv.pos(e);const h=Object.entries(ARCH).find(([k,[a,b,w,hh]])=>x>=a&&x<=a+w&&y>=b&&y<=b+hh);if(h&&I[base(h[0])])show(base(h[0]));});
  show('api');
})();
(()=>{
  const box=$('w_apply'),W=900,H=416,[cv,g]=makeCanvas(box,W,H),P=(a,b)=>({pod1:[['web-1',a],['web-2',a]],pod2:[['web-3',b||a]]});
  const top=k=>[mid(k)[0],100],bar=k=>[mid(k)[0],140],kb=k=>[mid(k)[0],268],ab=k=>[mid(k)[0],186];
  const S=[
    [['kubectl','api'],{},[[[128,163],[178,163]]],'<b>1. Bạn gửi yêu cầu.</b> <code>kubectl apply -f web.yaml</code> gửi nội dung YAML tới API server: "tôi muốn 3 bản <code>web</code>".'],
    [['api'],{},[],'<b>2. API server kiểm tra.</b> Bạn là ai? Có quyền tạo Deployment ở namespace này không? YAML có hợp lệ không? Sai thì từ chối ngay.'],
    [['api','etcd'],{},[[bar('etcd'),top('etcd')]],'<b>3. Ghi vào sổ cái.</b> Deployment được lưu trong etcd. Lúc này lệnh của bạn đã trả về "created", nhưng <b>chưa có container nào chạy</b>.'],
    [['cm','api'],{},[[top('cm'),bar('cm')]],'<b>4. Controller thấy lệch.</b> Deployment controller tạo ReplicaSet, ReplicaSet controller đếm: muốn 3, có 0 → tạo 3 Pod. Các Pod này <b>chưa có máy</b> (<code>Pending</code>).'],
    [['sched','api'],P('wait'),[[top('sched'),bar('sched')]],'<b>5. Scheduler chọn máy.</b> web-1, web-2 về node 1, web-3 về node 2. Nó chỉ <b>ghi tên máy</b> vào Pod qua API server, không tự chạy gì cả.'],
    [['kubelet1','kubelet2','rt1','rt2'],P('start'),[[ab('kubelet1'),kb('kubelet1')],[ab('kubelet2'),kb('kubelet2')]],'<b>6. Kubelet nhận việc.</b> Kubelet trên từng máy thấy Pod được giao cho mình → bảo container runtime tải image và chạy. Plugin mạng (CNI) cấp IP cho Pod.'],
    [['kubelet1','kubelet2','api'],P('run'),[[kb('kubelet1'),ab('kubelet1')],[kb('kubelet2'),ab('kubelet2')]],'<b>7. Báo cáo.</b> Pod chạy và đạt <code>readinessProbe</code>, kubelet báo về API server. Thực tế = mong muốn, controller không còn gì để làm.'],
    [['user','px1','px2','pod1','pod2'],P('run'),[[[128,353],[168,353]]],'<b>8. Nhận request.</b> 3 Pod được đưa vào danh sách của Service <code>web</code>, kube-proxy cập nhật luật mạng trên mọi máy. Người dùng ngoài cụm còn đi qua Ingress/Gateway hoặc load balancer (hình đã lược bớt).']];
  player(box,S.length,i=>{const [hl,p,ar,m]=S[i];g.clear();drawArch(g,hl,p);ar.forEach(([a,b])=>arrow(g,a,b,css('--orange'),3,null,11));
    if(i===3){rrect(g,620,206,240,24,7,TC('#fff9e3'),css('--gold'),1.4);text(g,'3 Pod Pending, chưa có máy',740,218,css('--ink'),'center',12,true);}return m;},3000);
})();

/* ==========================================================
   6. Rolling update
   ========================================================== */
(()=>{
  const box=$('w_roll'),top=el('div',{className:'controls'},box);top.style.margin='0 0 8px';
  const W=900,H=190,[cv,g]=makeCanvas(box,W,H);let bad=false;
  const good=[[['1','1','1','1'],'Ban đầu: 4 Pod <b>v1</b> đang phục vụ. Bạn đổi image sang v2 rồi <code>kubectl apply</code>.']];
  for(let k=0;k<4;k++){const o=Array(4-k).fill('1'),n=Array(k).fill('2');
    good.push([[...o,...n,'s'],`Tạo thêm 1 Pod <b>v2</b> (được dư 1). Nó đang khởi động nên <b>chưa nhận request</b>; 4 Pod kia vẫn phục vụ.`]);
    good.push([[...o.slice(1),...n,'2'],`Pod v2 đạt <code>readinessProbe</code> → bắt đầu nhận request, rồi 1 Pod v1 được tắt. ${k===3?'<b>Xong:</b> cả 4 Pod là v2, không lúc nào thiếu Pod phục vụ.':'Còn '+(3-k)+' Pod v1.'}`]);}
  const fail=[good[0],good[1],[['1','1','1','1','x'],'Bản v2 <b>bị lỗi</b>: không đạt <code>readinessProbe</code>. K8s <b>dừng ở đây</b>, không tắt thêm Pod v1 nào.'],
    [['1','1','1','1','x'],'Người dùng không thấy gì khác: request chỉ tới 4 Pod v1. <code>kubectl rollout status</code> cho bạn biết việc ra bản mới đang kẹt.'],
    [['1','1','1','1'],'Bạn chạy <code>kubectl rollout undo deployment/web</code>. Pod lỗi bị gỡ, mọi thứ như cũ. Bước quay lui này <b>do bạn làm</b>, K8s không tự làm.']];
  const draw=i=>{const [p,m]=(bad?fail:good)[i];g.clear();const ok=p.filter(x=>x==='1'||x==='2').length;
    text(g,'Đang phục vụ: '+ok+' / 4 Pod',20,20,css('--green'),'left',14,true);
    p.forEach((s,k)=>{const x=20+k*174,c={1:css('--k0'),2:css('--green'),s:css('--gold'),x:css('--red')}[s],serve=s==='1'||s==='2';
      rrect(g,x,44,160,84,12,rgba(c,.14),c,1.8,serve?null:[6,4]);text(g,'📦 '+(s==='1'?'v1':'v2'),x+80,72,css('--ink'),'center',17,true);text(g,{1:'Ready',2:'Ready',s:'đang khởi động…',x:'❌ không đạt probe'}[s],x+80,102,css('--muted'),'center',12.5);
      text(g,serve?'⬆ nhận request':'không nhận request',x+80,150,serve?css('--green'):css('--muted'),'center',12);});
    return m;};
  const pl=player(box,good.length,draw,1900);
  seg(top,[[false,'✅ Bản v2 tốt'],[true,'💥 Bản v2 bị lỗi']],false,v=>{bad=v;pl.setCount(v?fail.length:good.length);});
})();

})();
