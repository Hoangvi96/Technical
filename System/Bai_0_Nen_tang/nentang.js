/* ==========================================================
   Bài số 0: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* ==========================================================
   Các mô phỏng
   ========================================================== */
/* 1. Hành trình một request */
(()=>{
  const box=$('w_req'),W=900,H=230,[cv,g]=makeCanvas(box,W,H);
  const B={ph:[30,90,150,64,'📱 Điện thoại','của bạn'],dns:[260,14,150,56,'📖 DNS','danh bạ'],app:[440,96,180,60,'⚙️ Ứng dụng','xem điểm'],db:[690,96,160,60,'🗄️ Database','bảng điểm']};
  const S=[[['ph'],[],'Bạn gõ số báo danh <b>012345</b> và bấm <b>Xem điểm</b>.'],
    [['ph','dns'],[[[170,88],[258,46],'diemthi.example ở đâu?']],'Điện thoại chỉ biết <b>tên</b> trang web. Nó hỏi <b>DNS</b> (danh bạ) để lấy địa chỉ dạng số của server.'],
    [['ph','app'],[[[182,122],[437,122],'✉️ điểm của 012345?']],'Có địa chỉ rồi, điện thoại gửi <b>request</b> tới <b>server</b>.'],
    [['app','db'],[[[622,116],[687,116],'tìm']],'<b>Ứng dụng</b> trên server hiểu câu hỏi, rồi nhờ <b>database</b> tìm dòng có số 012345.'],
    [['db','app'],[[[687,138],[622,138],'8,5']],'Database tìm thấy và trả về: Toán <b>8,5</b>.'],
    [['app','ph'],[[[437,132],[182,132],'✉️ Toán 8,5']],'Ứng dụng gửi câu trả lời (<b>response</b>) về điện thoại. Bạn thấy điểm. 🎉']];
  player(box,S.length,i=>{const [on,ar,m]=S[i];g.clear();rrect(g,420,54,450,150,14,TC('#eef4fc'),TC('#bcd5f3'),1.4);text(g,'🖥️ SERVER',436,74,css('--accent'),'left',12,true);
    Object.entries(B).forEach(([k,[x,y,w,h,a,b]])=>{const o=on.includes(k);rrect(g,x,y,w,h,10,o?TC('#fff3ea'):TC('#fff'),o?css('--orange'):css('--line'),o?2.4:1.3);text(g,a,x+w/2,y+h/2-10,css('--ink'),'center',14,true);text(g,b,x+w/2,y+h/2+12,css('--muted'),'center',12);});
    ar.forEach(([a,b,l])=>{arrow(g,a,b,css('--orange'),2.8,null,11);const small=l.length<5;text(g,l,(a[0]+b[0])/2-(i===1?70:0),(a[1]+b[1])/2+(i===4?16:-14)-(i===1?6:0),css('--orange'),'center',small?12.5:13,true);});
    text(g,'(Để dễ nhìn, ứng dụng và database vẽ chung một server. Ngoài đời thường tách ra.)',450,218,css('--muted'),'center',11.5);return m;},2600);
})();
/* 2. IP và cổng */
(()=>{
  const box=$('w_addr'),W=900,H=250,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const P={443:'🌐 web xem điểm',5432:'🗄️ database',3000:null};let m='srv',p=443;
  const draw=()=>{g.clear();[['me',30,'💻 Laptop của bạn','localhost'],['srv',500,'🖥️ Server','203.0.113.10']].forEach(([k,x,n,ip])=>{const o=k===m;
      rrect(g,x,14,370,222,14,o?TC('#eef4fc'):TC('#fff'),o?css('--accent'):css('--line'),o?2.2:1.3);text(g,'🏢 '+n,x+185,36,css('--ink'),'center',14.5,true);text(g,ip,x+185,58,css('--muted'),'center',13);
      Object.keys(P).forEach((q,i)=>{const y=76+i*52,hit=o&&+q===p,app=k==='srv'?P[q]:(q==='3000'?'🎮 trang bạn đang tự làm':null),c=hit?(app?css('--green'):css('--red')):css('--line');
        rrect(g,x+20,y,330,42,8,hit?rgba(c,.14):TC('#f8f7f3'),c,hit?2.2:1.2);text(g,'🚪 cổng '+q,x+36,y+21,css('--ink'),'left',13,true);text(g,app||'(không có ai)',x+334,y+21,app?css('--ink'):css('--muted'),'right',13);});});
    const app=m==='srv'?P[p]:(p===3000?1:null),a=(m==='srv'?'203.0.113.10':'localhost')+':'+p;
    cap.innerHTML=`Bạn gọi <code>${a}</code>. `+(app?(m==='me'?'✅ Gặp trang web bạn đang chạy trên chính laptop của mình. Người khác <b>không</b> vào được bằng địa chỉ này.':p===443?'✅ Gặp trang web xem điểm.':'⚠️ Có database ở đó. Ngoài đời người ta <b>khoá</b> cổng này với người ngoài, không thì ai cũng thử vào sửa điểm được.'):`❌ Đúng ${m==='me'?'máy của bạn':'toà nhà'}, nhưng <b>không ai mở cửa</b> ở cổng ${p}. Máy tính báo: <i>từ chối kết nối</i>.`+(m==='me'&&p===443?' Web xem điểm nằm ở server, không nằm ở máy bạn.':''));};
  seg(ctl,[['srv','203.0.113.10 (server)'],['me','localhost (máy mình)']],'srv',v=>{m=v;draw();});
  seg(ctl,[[443,'cổng 443'],[5432,'cổng 5432'],[3000,'cổng 3000']],443,v=>{p=v;draw();});draw();
})();
/* 3. Quá tải */
(()=>{
  const box=$('w_load'),W=900,H=270,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const CAP=200,MAXQ=1500;let up=[1,1,1,1,1,1],q=0;
  const n=slider(ctl,'người vào mỗi giây',50,1100,50,150),s=slider(ctl,'số server',1,6,1,1);
  s.addEventListener('input',()=>{for(let i=+s.value;i<6;i++)up[i]=1;});
  const sx=i=>500+(i%2)*190,sy=i=>14+Math.floor(i/2)*82;
  cv.style.cursor='pointer';cv.addEventListener('click',e=>{const [x,y]=cv.pos(e);for(let i=0;i<+s.value;i++)if(x>sx(i)&&x<sx(i)+176&&y>sy(i)&&y<sy(i)+70)up[i]=up[i]?0:1;});
  const draw=dt=>{const N=+n.value,S=+s.value,live=up.slice(0,S).filter(Boolean).length,C=live*CAP;q=Math.max(0,Math.min(MAXQ,q+(N-C)*dt));
    const full=q>=MAXQ-1&&N>C,use=live?(q>1?1:Math.min(1,N/C)):0;g.clear();
    rrect(g,20,60,150,70,10,TC('#fff'),css('--line'),1.4);text(g,'👥 '+N+' người',95,84,css('--ink'),'center',15,true);text(g,'mỗi giây',95,108,css('--muted'),'center',12);
    arrow(g,[172,95],[238,95],css('--muted'),2);
    rrect(g,240,60,160,70,10,TC('#eef4fc'),css('--accent'),1.6);text(g,'🔀 Load balancer',320,84,css('--ink'),'center',13.5,true);text(g,'chia đều khách',320,108,css('--muted'),'center',12);
    for(let i=0;i<S;i++){const x=sx(i),y=sy(i),o=up[i],c=!o?css('--red'):use>.99&&N>C?css('--red'):use>.8?css('--gold'):css('--green');if(o)line(g,[402,95],[x-2,y+35],css('--line'),1.6);}
    for(let i=0;i<S;i++){const x=sx(i),y=sy(i),o=up[i],c=!o?css('--red'):use>.99&&N>C?css('--red'):use>.8?css('--gold'):css('--green');rrect(g,x,y,176,70,10,o?TC('#fff'):TC('#f1efe9'),c,1.8);text(g,(o?'🖥️':'💥')+' Server '+(i+1),x+88,y+20,css('--ink'),'center',13,true);
      if(o){rrect(g,x+14,y+38,148,16,5,TC('#f1efe9'));rrect(g,x+14,y+38,148*use,16,5,c);text(g,Math.round(use*100)+'%',x+88,y+46,css('--ink'),'center',11.5,true);}else text(g,'hỏng (bấm để sửa)',x+88,y+46,css('--red'),'center',12);}
    text(g,'Hàng chờ: '+Math.round(q)+' người',20,170,css('--ink'),'left',13,true);rrect(g,20,184,380,20,6,TC('#f1efe9'));rrect(g,20,184,380*q/MAXQ,20,6,q>MAXQ*.6?css('--red'):css('--orange'));
    text(g,full?'🔥 Hàng đầy: người vào sau bị báo lỗi':q>1?'⏳ Có người phải chờ':'✓ Ai cũng xem được ngay',20,228,full?css('--red'):q>1?css('--orange'):css('--green'),'left',15,true);
    const need=Math.ceil(N/CAP);
    setHTML(cap,!live?'<b>Không còn server nào sống.</b> Trang web sập hoàn toàn. Bấm vào server để sửa.':N>C?`Có <b>${N}</b> người vào mỗi giây nhưng chỉ phục vụ được <b>${live} × 200 = ${C}</b>. Hàng chờ dài thêm ${N-C} người mỗi giây. Cần ít nhất <b>${need} server</b> đang sống.`:q>1?`Đủ sức rồi (${C} mỗi giây)${N===C?', nhưng <b>vừa khít</b> nên hàng chờ không ngắn lại được.':', hàng chờ đang ngắn dần.'}`:(live-1)*CAP<N?`Đang chạy tốt, nhưng <b>không có dự phòng</b>: hỏng thêm một server là quá tải.`:`Chạy tốt và <b>có dự phòng</b>: hỏng một server vẫn đủ sức phục vụ.`);};
  animLoop(box,dt=>draw(dt*1.5));draw(0);
})();

})();
