/* ==========================================================
   Redis: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { pre: ["var(--c1)", 50, "bối cảnh"], core: ["var(--c4)", 76, "lõi Redis"], ha: ["var(--c5)", 102, "nhân bản, phân tán"], co: ["var(--c2)", 128, "công ty, giấy phép"] }, [
      ["2003", "pre", "memcached", "Brad Fitzpatrick viết memcached cho LiveJournal: một cache trong RAM, truy cập qua mạng, nhưng giá trị chỉ là chuỗi byte."],
      ["2009", "core", "Redis ra đời", "Salvatore Sanfilippo (antirez) viết Redis để thay MySQL trong dịch vụ thống kê thời gian thực LLOOGG: một danh sách trong bộ nhớ với LPUSH và LTRIM. Mở mã nguồn theo giấy phép BSD."],
      ["2010", "co", "VMware tài trợ", "antirez được tài trợ để làm Redis toàn thời gian. Nhà tài trợ sau đó chuyển sang Pivotal (2013) và Redis Labs (2015)."],
      ["2013", "ha", "Sentinel ổn định", "Redis 2.8 có PSYNC (đồng bộ lại một phần cho replica) và Sentinel ổn định: tự phát hiện master chết và đưa replica lên thay."],
      ["2015", "ha", "Redis Cluster", "Redis 3.0 ra mắt Redis Cluster: chia dữ liệu theo 16384 hash slot ra nhiều master, mỗi master có replica."],
      ["2018", "core", "Stream", "Redis 5.0 thêm kiểu Stream với consumer group, dùng làm hàng đợi sự kiện nhẹ."],
      ["2020", "core", "ACL, RESP3, I/O thread", "Redis 6.0 thêm phân quyền ACL, TLS, giao thức RESP3 và luồng I/O phụ. antirez rời vai trò người duy trì chính."],
      ["2024", "co", "Đổi giấy phép, Valkey", "Từ 7.4, Redis chuyển sang giấy phép RSALv2/SSPLv1. Cộng đồng cùng AWS, Google Cloud và nhiều công ty tách nhánh thành Valkey dưới Linux Foundation, giữ giấy phép BSD."],
      ["2025", "core", "Redis 8", "Redis 8 thêm AGPLv3 làm lựa chọn giấy phép, gộp JSON, tìm kiếm, time series vào bản chính và có thêm vector set."],
    ], 1);

/* ==========================================================
   1. Một luồng, nhiều client
   ========================================================== */
(()=>{
  const box=$('w_loop'),W=760,H=300,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const kb=el('button',{className:'btn danger',textContent:'🐢 Gửi KEYS * (quét 1 triệu key)'},ctl);
  const rb=el('button',{className:'btn',textContent:'↺ Làm lại'},ctl);
  const CL=['An','Bình','Chi','Dũng'].map((n,i)=>({n,y:48+i*68,acc:i*.13}));
  const CMD=['GET','SET','INCR','HGET','TTL'];
  const QX=200,QW=280,QY=150,EX=580,EY=150;
  let q=[],cur=null,fly=[],T=0,served=0,worst=0;
  kb.onclick=()=>{fly.push({c:0,p:0,cmd:'KEYS *',dur:3,slow:true});};
  rb.onclick=()=>{q=[];cur=null;fly=[];served=0;worst=0;};
  const step=dt=>{T+=dt;
    CL.forEach((c,i)=>{c.acc+=dt;if(c.acc>.6){c.acc=Math.random()*.15;fly.push({c:i,p:0,cmd:CMD[(Math.random()*CMD.length)|0],dur:.1});}});
    fly.forEach(f=>{f.p+=dt*(f.back?1.6:1.4);});
    fly.filter(f=>!f.back&&f.p>=1).forEach(f=>{f.t0=T;q.push(f);});
    fly=fly.filter(f=>f.p<1);
    if(!cur&&q.length){cur=q.shift();cur.t=0;worst=Math.max(worst,T-cur.t0);}
    if(cur){cur.t+=dt;if(cur.t>=cur.dur){fly.push({c:cur.c,p:0,back:true,slow:cur.slow});served++;cur=null;}}
  };
  const draw=()=>{g.clear();
    CL.forEach((c,i)=>{rrect(g,16,c.y-22,96,44,10,TC('#fff'),K(i),1.6);text(g,'💻 '+c.n,64,c.y,css('--ink'),'center',13.5,true);
      bezPath(g,[112,c.y],[QX,QY],css('--faint'),1.2);bezPath(g,[EX-50,EY+30],[112,c.y+12],css('--faint'),1,[3,4]);});
    // queue
    rrect(g,QX,QY-26,QW,52,10,TC('#f8f7f3'),css('--line'),1.3);text(g,'hàng chờ: '+q.length+' lệnh',QX+QW/2,QY-40,css('--muted'),'center',12,true);
    const n=Math.min(q.length,8);
    for(let k=0;k<n;k++){const it=q[k],x=QX+QW-40-k*34;rrect(g,x,QY-15,32,30,7,it.slow?TC('#fde3e3'):TC('#fff'),it.slow?css('--red'):K(it.c),1.5);
      text(g,it.slow?'KEYS':it.cmd,x+16,QY,it.slow?css('--red'):css('--ink'),'center',11,true);}
    arrow(g,[QX+QW+4,QY],[EX-50,EY],css('--line'),1.6);
    // executor
    const busy=!!cur,slow=cur&&cur.slow;
    circle(g,[EX,EY],46,slow?css('--red'):css('--accent'),slow?TC('#fdeeee'):TC('#eef4fc'),2);
    if(cur){g.strokeStyle=slow?css('--red'):css('--accent');g.lineWidth=5;g.beginPath();g.arc(EX,EY,46,-Math.PI/2,-Math.PI/2+6.283*Math.min(1,cur.t/cur.dur));g.stroke();}
    text(g,'⚙️ 1 luồng',EX,EY-12,css('--ink'),'center',13,true);
    text(g,cur?(slow?'KEYS * …':cur.cmd):'rảnh',EX,EY+10,slow?css('--red'):css('--muted'),'center',12,true);
    rrect(g,660,EY-34,90,68,10,TC('#f3effd'),css('--purple'),1.4);text(g,'🧠 RAM',705,EY-8,css('--ink'),'center',13,true);text(g,'dữ liệu',705,EY+12,css('--muted'),'center',11.5);
    line(g,[EX+46,EY],[660,EY],css('--purple'),1.4);
    // flying
    fly.forEach(f=>{const c=CL[f.c];const P=f.back?bez([EX-50,EY+30],[112,c.y+12],f.p):bez([112,c.y],[QX,QY],f.p);
      circle(g,P,f.slow?6:4,null,f.back?css('--green'):(f.slow?css('--red'):K(f.c)));});
    text(g,'Đã trả lời: '+served+' lệnh',EX,270,css('--green'),'center',12.5,true);
    const headWait=q.length?((T-q[0].t0)*1000|0):0;
    setHTML(cap,slow?`<b style="color:var(--red)">KEYS * đang chạy</b>: luồng duy nhất bận quét cả keyspace, ${q.length} lệnh GET/SET nhỏ xíu phải xếp hàng chờ (lệnh đầu hàng đã chờ ~${headWait} ms). Mọi client đều thấy Redis "đứng hình". Trên production dùng <code>SCAN</code> để quét từng đợt nhỏ.`:
      q.length>2?`Đang xả hàng chờ: ${q.length} lệnh còn đợi. Lệnh chờ lâu nhất từ đầu tới giờ: <b>${(worst*1000)|0} ms</b>.`:
      `Mỗi lệnh chỉ chiếm luồng một chút, nên hàng chờ gần như rỗng dù chỉ có <b>một</b> luồng thực thi. Không cần khóa: hai lệnh không bao giờ chạy chen nhau, nên <code>INCR</code> luôn nguyên tử.`);
  };
  animLoop(box,dt=>{step(dt);draw();});draw();
})();

/* ==========================================================
   2. Năm kiến trúc và khi master chết
   ========================================================== */
(()=>{
  const box=$('w_arch'),W=760,H=340,[cv,g]=makeCanvas(box,W,H);
  const ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let mode='standalone',kill=null,T=0,dots=[],acc=0,okN=0,failN=0;
  const reset=()=>{kill=null;dots=[];okN=0;failN=0;};
  seg(ctl,[['standalone','Standalone'],['ms','Master–Slave'],['sentinel','Sentinel'],['cluster','Cluster'],['managed','Managed']],'standalone',v=>{mode=v;reset();});
  const kb=el('button',{className:'btn danger',textContent:'💀 Giết master'},ctl);kb.onclick=()=>{if(kill===null)kill=T;};
  const rb=el('button',{className:'btn',textContent:'↺ Khôi phục'},ctl);rb.onclick=reset;
  const APP=[70,170];
  const SH=[['Master 1','slot 0–5460'],['Master 2','slot 5461–10922'],['Master 3','slot 10923–16383']];
  const LAY={
    standalone:{n:{m:[420,170,'M','Redis','1 instance']},rep:[],victim:'m'},
    ms:{n:{m:[380,170,'M','Master','ghi'],r1:[620,90,'R','Slave 1','đọc'],r2:[620,250,'R','Slave 2','đọc']},rep:[['m','r1'],['m','r2']],victim:'m',promo:null},
    sentinel:{n:{m:[380,190,'M','Master','ghi'],r1:[620,130,'R','Slave 1','đọc'],r2:[620,270,'R','Slave 2','đọc'],s1:[300,48,'S','Sentinel',''],s2:[430,48,'S','Sentinel',''],s3:[560,48,'S','Sentinel','']},
      rep:[['m','r1'],['m','r2']],victim:'m',promo:'r1',delay:3},
    cluster:{n:{m1:[340,70,'M',...SH[0]],m2:[340,170,'M',...SH[1]],m3:[340,270,'M',...SH[2]],r1:[590,70,'R','Replica 1',''],r2:[590,170,'R','Replica 2',''],r3:[590,270,'R','Replica 3','']},
      rep:[['m1','r1'],['m2','r2'],['m3','r3']],victim:'m2',promo:'r2',delay:2.2},
    managed:{n:{m1:[360,85,'M',...SH[0]],m2:[360,175,'M',...SH[1]],m3:[360,265,'M',...SH[2]],r1:[590,85,'R','Replica 1',''],r2:[590,175,'R','Replica 2',''],r3:[590,265,'R','Replica 3','']},
      rep:[['m1','r1'],['m2','r2'],['m3','r3']],victim:'m2',promo:'r2',delay:1.6}};
  const ph=()=>kill===null?-1:T-kill;
  const dead=id=>kill!==null&&id===LAY[mode].victim;
  const promoted=()=>{const L=LAY[mode];return L.promo&&kill!==null&&ph()>=L.delay;};
  const role=id=>dead(id)?'D':(promoted()&&id===LAY[mode].promo?'M':LAY[mode].n[id][2]);
  const masterOf=sh=>{const L=LAY[mode];if(mode==='cluster'||mode==='managed'){const m='m'+(sh+1);return dead(m)&&promoted()?L.promo:m;}return dead('m')&&promoted()?L.promo:'m';};
  const spawn=()=>{const L=LAY[mode],w=Math.random()<.55;let tg;
    if(mode==='standalone')tg='m';
    else if(mode==='ms'||mode==='sentinel')tg=w?masterOf(0):(promoted()?'r2':(Math.random()<.5?'r1':'r2'));
    else tg=masterOf((Math.random()*3)|0);
    const p=L.n[tg];dots.push({b:[p[0]-62,p[1]],t:0,ok:!dead(tg),w});};
  const node=(id)=>{const p=LAY[mode].n[id],r=role(id),x=p[0],y=p[1];
    if(p[2]==='S'){rrect(g,x-52,y-17,104,34,9,TC('#fff1e3'),css('--gold'),1.5);text(g,'🟡 Sentinel',x,y,css('--ink'),'center',12,true);return;}
    const fill=r==='D'?TC('#f1efea'):r==='M'?TC('#fdeeee'):TC('#ecf7f1'),st=r==='D'?css('--noise'):r==='M'?css('--red'):css('--green');
    rrect(g,x-62,y-24,124,48,10,fill,st,r==='M'&&p[2]==='R'?2.6:1.6);
    const lab=r==='D'?'💀 '+p[3]:(r==='M'?'🔴 ':'🟢 ')+(r==='M'&&p[2]==='R'?'Master mới':p[3]);
    text(g,lab,x,y-(p[4]||r!==p[2]?8:0),r==='D'?css('--muted'):css('--ink'),'center',13,true);
    const sub=r==='M'&&p[2]==='R'?(mode==='sentinel'?'(từng là '+p[3]+')':LAY[mode].n[LAY[mode].victim][4]):p[4];
    if(sub)text(g,sub,x,y+11,css('--muted'),'center',11);};
  const draw=()=>{g.clear();const L=LAY[mode],P=ph();
    if(mode==='managed'){rrect(g,250,30,440,300,16,TC('#f3effd'),css('--purple'),1.4,[6,4]);text(g,'☁️ Managed Redis: provider lo HA, backup, monitoring',470,46,css('--purple'),'center',12,true);}
    // replication
    L.rep.forEach(([a,b])=>{let A=a,B=b;if(dead(a)&&promoted()){if(b===L.promo)return;A=L.promo;}
      if(dead(A)||dead(B))return;const pa=L.n[A],pb=L.n[B];const vert=Math.abs(pa[0]-pb[0])<10,dn=pb[1]>pa[1],s=vert?[pa[0],pa[1]+(dn?24:-24)]:[pa[0]+62,pa[1]],e=vert?[pb[0],pb[1]+(dn?-24:24)]:[pb[0]-62,pb[1]];
      line(g,s,e,css('--green'),1.3,[5,4]);circle(g,lerpP(s,e,(T*.5)%1),3,null,css('--green'));});
    if(mode==='ms'||mode==='sentinel')text(g,'replication async',505,mode==='ms'?170:200,css('--green'),'center',11.5,true);
    if(mode==='sentinel'){['s1','s2','s3'].forEach(s=>['m','r1','r2'].forEach(t=>{const a=L.n[s],b=L.n[t];line(g,[a[0],a[1]+17],[b[0],b[1]-24],css('--gold'),1,[2,5]);}));
      line(g,APP,[L.n.s1[0]-52,L.n.s1[1]],css('--gold'),1.2,[4,4]);text(g,'master ở đâu?',150,95,css('--gold'),'left',11.5,true);
      if(kill!==null&&!promoted()&&P>.8)text(g,'Sentinel: master không trả lời… vote '+Math.min(3,1+Math.floor((P-.8)/.5))+'/3',430,82,css('--red'),'center',12,true);}
    // app
    rrect(g,APP[0]-56,APP[1]-26,112,52,10,TC('#eef4fc'),css('--accent'),1.6);text(g,'🟦 App',APP[0],APP[1],css('--ink'),'center',14,true);
    Object.keys(L.n).forEach(node);
    // dots
    dots.forEach(d=>{const a=[APP[0]+56,APP[1]],t=d.ok?d.t:Math.min(d.t,.85),P_=lerpP(a,d.b,Math.min(1,t));
      if(d.ok)circle(g,P_,d.w?4.5:3.5,null,d.w?css('--accent'):css('--green'));
      else{circle(g,P_,4.5,null,css('--red'));if(d.t>.85)text(g,'✗',P_[0],P_[1]-12,css('--red'),'center',14,true);}});
    text(g,'● ghi',30,320,css('--accent'),'left',12,true);text(g,'● đọc',80,320,css('--green'),'left',12,true);
    text(g,'thành công '+okN+' · lỗi '+failN,140,320,failN?css('--red'):css('--muted'),'left',12,true);
    const k=kill!==null,pr=promoted();
    const M={standalone:k?'<b>Redis chết → mọi request lỗi</b>, cache mất (nếu không bật persistence). Phải đợi khởi động lại. Chỉ hợp dev/local, cache không quan trọng, job ngắn hạn.':'Chỉ một instance: không bản sao, không failover, không scale. Setup cực nhanh, dễ debug.',
      ms:k?'Master chết: <b>đọc từ slave vẫn chạy</b> (dữ liệu dừng ở thời điểm master chết), nhưng <b>mọi lệnh ghi lỗi</b>. Không ai tự promote: ops phải vào làm tay rồi đổi config app. Hợp hệ read-heavy có đội ops trực.':'Master nhận ghi, slave nhận đọc, replication async. Giảm tải đọc và có bản sao, nhưng không scale ghi.',
      sentinel:k?(pr?'Sentinel đã đạt quorum và <b>promote Slave 1 lên master</b>; app hỏi Sentinel địa chỉ master mới rồi nối lại. Ghi bị gián đoạn vài giây. Vẫn chỉ một master: không sharding, master vẫn là nút cổ chai.':'Sentinel phát hiện master không trả lời, đang <b>vote</b>. Trong lúc này lệnh ghi lỗi, đọc từ slave vẫn chạy.'):'3+ Sentinel giám sát master và slave. App không nhớ cứng địa chỉ master mà hỏi Sentinel. Hợp session, auth, rate limit, cache production dữ liệu vừa.',
      cluster:k?(pr?'<b>Replica 2 thành master mới</b> của slot 5461–10922. Client cập nhật slot map và route tiếp. Chỉ shard 2 bị gián đoạn ngắn.':'Master 2 chết: <b>chỉ key thuộc slot 5461–10922 lỗi</b>, hai shard kia vẫn chạy bình thường. Các master khác đang xác nhận và bầu Replica 2.'):'3 master chia 16384 slot, mỗi master có replica. Client cluster-aware gửi thẳng tới master giữ slot. Scale cả dữ liệu lẫn throughput, đổi lại setup và debug phức tạp, lệnh nhiều key bị giới hạn.',
      managed:k?(pr?'Provider đã tự failover xong, bạn không phải làm gì. Bạn vẫn nên hiểu slot, hash tag và cấu hình client, vì bên trong vẫn là cluster.':'Provider phát hiện node lỗi và tự failover…'):'Bên trong vẫn là cluster + replica, nhưng provider (AWS, GCP, Azure) lo vận hành, backup, monitoring. Hợp production critical, team nhỏ. Đổi lại chi phí cao hơn, ít quyền can thiệp.'};
    setHTML(cap,M[mode]);};
  animLoop(box,dt=>{T+=dt;acc+=dt;if(acc>.28){acc=0;spawn();}
    dots.forEach(d=>{d.t+=dt*1.5;if(d.t>=1&&!d.done){d.done=1;d.ok?okN++:failN++;}});dots=dots.filter(d=>d.t<(d.ok?1:1.4));draw();});draw();
})();

/* ==========================================================
   3. Key → CRC16 → slot → master
   ========================================================== */
(()=>{
  const box=$('w_slot'),ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';ctl.style.marginBottom='10px';
  const crc16=b=>{let c=0;for(const x of b){c^=x<<8;for(let i=0;i<8;i++)c=c&0x8000?((c<<1)^0x1021)&0xffff:(c<<1)&0xffff;}return c;};
  const hs=key=>{const b=new TextEncoder().encode(key);let part=b,tag=null;const s=b.indexOf(123);if(s>=0){const e=b.indexOf(125,s+1);if(e>s+1){part=b.subarray(s+1,e);tag=new TextDecoder().decode(part);}}const c=crc16(part);return {crc:c,slot:c&16383,tag};};
  const inp=el('input',{type:'text',value:'profile:123'},ctl);Object.assign(inp.style,{font:'14px var(--mono)',padding:'6px 10px',borderRadius:'8px',border:'1px solid var(--line)',width:'200px',background:'var(--paper)',color:'var(--ink)'});
  ['profile:123','history:123','profile:{123}','history:{123}','foo'].forEach(k=>{const b=el('button',{className:'btn',textContent:k},ctl);b.onclick=()=>{inp.value=k;draw();};});
  const W=760,H=250,[cv,g]=makeCanvas(box,W,H),cap=el('div',{className:'readout'},box);
  const R=[[0,5460,'A',0],[5461,10922,'B',2],[10923,16383,'C',3]],X0=40,X1=720,sx=s=>X0+(X1-X0)*s/16383;
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const draw=()=>{g.clear();const key=inp.value;
    if(!key){setHTML(cap,'Gõ một key.');return;}
    const h=hs(key),own=R.findIndex(r=>h.slot>=r[0]&&h.slot<=r[1]),hex='0x'+h.crc.toString(16).toUpperCase().padStart(4,'0');
    const st=[['🔑 key',key.length>16?key.slice(0,15)+'…':key],['CRC16('+(h.tag!==null?'"'+h.tag+'"':'key')+')',hex+' = '+h.crc],['% 16384','slot '+h.slot],['slot map','Master '+R[own][2]]];
    st.forEach(([a,b],i)=>{const x=20+i*186;rrect(g,x,16,166,52,10,i===3?rgba(K(R[own][3]),.15):TC('#f8f7f3'),i===3?K(R[own][3]):css('--line'),1.4);
      text(g,a,x+83,32,css('--muted'),'center',11.5,true);text(g,b,x+83,52,css('--ink'),'center',13,true);if(i<3)arrow(g,[x+168,42],[x+184,42],css('--muted'),1.4,null,6);});
    R.forEach(([a,b,n,k])=>{rrect(g,sx(a),110,sx(b)-sx(a)-2,26,4,rgba(K(k),.25),K(k),1);text(g,a+'–'+b,(sx(a)+sx(b))/2,123,css('--ink'),'center',11.5,true);});
    text(g,'0',X0,148,css('--muted'),'center',11);text(g,'16383',X1,148,css('--muted'),'center',11);text(g,'16384 hash slot',W/2,96,css('--muted'),'center',12,true);
    const px=sx(h.slot);g.fillStyle=css('--ink');g.beginPath();g.moveTo(px,108);g.lineTo(px-7,98);g.lineTo(px+7,98);g.closePath();g.fill();
    line(g,[px,110],[px,136],css('--ink'),2.5);
    R.forEach(([a,b,n,k],i)=>{const x=110+i*200,on=i===own;rrect(g,x,180,140,50,10,on?rgba(K(k),.18):TC('#fff'),on?K(k):css('--line'),on?2.4:1.2);
      text(g,'🔴 Master '+n,x+70,198,css('--ink'),'center',13.5,true);text(g,a+'–'+b,x+70,216,css('--muted'),'center',11.5);});
    arrow(g,[px,138],[110+own*200+70,178],K(R[own][3]),2);
    setHTML(cap,`CRC16(<code>${esc(h.tag!==null?'"'+h.tag+'"':'"'+key+'"')}</code>) = ${hex} = ${h.crc} → ${h.crc} mod 16384 = <b>slot ${h.slot}</b> → <b>Master ${R[own][2]}</b>.`+
      (h.tag!==null?` Key có hash tag nên <b>chỉ băm phần trong ngoặc</b> <code>${esc(h.tag)}</code>: mọi key có <code>{${esc(h.tag)}}</code> đều về slot ${h.slot}.`:' Không có hash tag: băm cả key, đổi một ký tự là slot nhảy đi chỗ khác hẳn.'));};
  inp.oninput=draw;
  draw();RD.push(draw);
})();

/* ==========================================================
   4. Hash tag và hot slot
   ========================================================== */
(()=>{
  const box=$('w_tag'),ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';ctl.style.marginBottom='10px';
  const crc16=b=>{let c=0;for(const x of b){c^=x<<8;for(let i=0;i<8;i++)c=c&0x8000?((c<<1)^0x1021)&0xffff:(c<<1)&0xffff;}return c;};
  const slot=key=>{const b=new TextEncoder().encode(key);let part=b;const s=b.indexOf(123);if(s>=0){const e=b.indexOf(125,s+1);if(e>s+1)part=b.subarray(s+1,e);}return crc16(part)&16383;};
  const own=s=>s<=5460?0:s<=10922?1:2,MN=['A','B','C'],MK=[0,2,3];
  const MODES={none:u=>[`profile:${u}`,`history:${u}`,`recommendation:${u}`],
    user:u=>[`profile:{${u}}`,`history:{${u}}`,`recommendation:{${u}}`],
    module:u=>[`{homepage}:profile:${u}`,`{homepage}:history:${u}`,`{homepage}:recommendation:${u}`]};
  let mode='none';
  seg(ctl,[['none','Không tag'],['user','Tag theo user {123}'],['module','Tag cả module {homepage}']],'none',v=>{mode=v;draw();});
  const W=760,H=270,[cv,g]=makeCanvas(box,W,H),cap=el('div',{className:'readout'},box);
  const load={};Object.keys(MODES).forEach(m=>{const c=[0,0,0];for(let u=1;u<=3000;u++)MODES[m](u).forEach(k=>c[own(slot(k))]++);load[m]=c;});
  const draw=()=>{g.clear();const ks=MODES[mode](123),sl=ks.map(slot),same=sl.every(s=>s===sl[0]);
    text(g,'3 key của user 123',20,18,css('--muted'),'left',12,true);
    ks.forEach((k,i)=>{const y=34+i*46,m=own(sl[i]);rrect(g,20,y,250,38,8,TC('#fff'),K(MK[m]),1.5);text(g,k,32,y+19,css('--ink'),'left',12.5,true);
      rrect(g,280,y+5,96,28,7,rgba(K(MK[m]),.16),K(MK[m]),1);text(g,'slot '+sl[i]+' · '+MN[m],328,y+19,css('--ink'),'center',11.5,true);});
    rrect(g,20,180,356,64,10,same?TC('#ecf7f1'):TC('#fdeeee'),same?css('--green'):css('--red'),1.5);
    text(g,'MGET 3 key trên',198,198,css('--muted'),'center',12,true);
    text(g,same?'✓ OK: cùng slot '+sl[0]:'✗ CROSSSLOT',198,222,same?css('--green'):css('--red'),'center',15,true);
    text(g,'Tải 3 master (9.000 key)',420,18,css('--muted'),'left',12,true);
    const c=load[mode],tot=c[0]+c[1]+c[2];
    c.forEach((v,i)=>{const y=40+i*62,w=300*v/tot,hot=v/tot>.6;text(g,'Master '+MN[i],420,y+14,css('--ink'),'left',13,true);
      rrect(g,420,y+26,300,20,5,TC('#f1efea'));if(w>0)rrect(g,420,y+26,Math.max(4,w),20,5,hot?css('--red'):K(MK[i]));
      text(g,(100*v/tot).toFixed(0)+'%'+(hot?' 🔥 hot node':''),720,y+14,hot?css('--red'):css('--ink'),'right',12,true);});
    text(g,mode==='module'?'mọi key băm "homepage" → một slot':'phân bố gần đều',570,236,mode==='module'?css('--red'):css('--green'),'center',12,true);
    setHTML(cap,{none:'Băm cả key nên 3 key của cùng user rơi vào <b>3 slot khác nhau</b>. Hai key có thể cùng nằm ở một master nhưng vẫn khác slot, nên lệnh nhiều key vẫn báo <code>CROSSSLOT</code>. Tải thì chia đều.',
      user:'Chỉ băm <code>123</code> → 3 key <b>cùng slot</b>, <code>MGET</code>/transaction/Lua chạy được. Mỗi user một tag khác nhau nên 3.000 user vẫn <b>rải đều</b> trên 3 master. Đây là cách đúng: tag theo entity.',
      module:'Mọi key đều băm <code>homepage</code> → <code>MGET</code> chạy được, nhưng <b>toàn bộ 9.000 key dồn vào một slot, một master</b>. Hai master còn lại ngồi chơi: hot slot / hot node. Cluster 3 master mà tải như 1 master.'}[mode]);};
  draw();RD.push(draw);
})();

/* ==========================================================
   5. Replication lag và stale read
   ========================================================== */
(()=>{
  const box=$('w_lag'),W=760,H=250,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let src='replica';
  seg(ctl,[['master','GET → Master'],['replica','GET → Replica']],'replica',v=>{src=v;draw();});
  const lag=slider(ctl,'replication lag',0,50,1,20,v=>v+' ms'),rd=slider(ctl,'đọc lúc',0,60,1,5,v=>v+' ms');
  const X0=110,X1=730,tx=t=>X0+(X1-X0)*(t+10)/70,YM=80,YR=160;
  const lane=(y,label,ch)=>{text(g,label,20,y,css('--ink'),'left',13,true);
    rrect(g,tx(-10),y-14,tx(ch)-tx(-10),28,6,TC('#f1efea'),css('--line'),1);if(tx(ch)-tx(-10)>40)text(g,'"old"',(tx(-10)+tx(ch))/2,y,css('--muted'),'center',12,true);
    rrect(g,tx(ch),y-14,X1-tx(ch),28,6,TC('#ecf7f1'),css('--green'),1);text(g,'"A"',(tx(ch)+X1)/2,y,css('--green'),'center',12,true);};
  const draw=()=>{g.clear();const L=+lag.value,r=+rd.value;
    for(let t=0;t<=60;t+=10){line(g,[tx(t),40],[tx(t),206],css('--faint'),1);text(g,t+' ms',tx(t),222,css('--muted'),'center',11);}
    lane(YM,'🔴 Master',0);lane(YR,'🟢 Replica',L);
    arrow(g,[tx(0),24],[tx(0),YM-16],css('--accent'),2);text(g,'SET = "A"',tx(0)+6,26,css('--accent'),'left',12,true);
    arrow(g,[tx(0)+2,YM+14],[tx(L),YR-16],css('--green'),1.5,[5,4]);text(g,'async',tx(L/2)+8,(YM+YR)/2,css('--green'),'left',11.5,true);
    const y=src==='master'?YM:YR,stale=src==='replica'&&r<L;
    arrow(g,[tx(r),206],[tx(r),y+16],stale?css('--red'):css('--accent'),2.2);
    rrect(g,tx(r)-44,190,88,22,6,stale?TC('#fdeeee'):TC('#eef4fc'),stale?css('--red'):css('--accent'),1.3);
    text(g,'GET → '+(stale?'"old"':'"A"'),tx(r),201,stale?css('--red'):css('--accent'),'center',12,true);
    setHTML(cap,stale?`<b style="color:var(--red)">Stale read</b>: đọc lúc ${r} ms nhưng replica tới ${L} ms mới nhận bản ghi. API vừa báo "lưu thành công" mà lại trả về giá trị cũ. Đọc master, hoặc chấp nhận dữ liệu cũ trong khoảng ${L} ms.`:
      src==='master'?`Đọc từ master: luôn thấy <b>"A"</b> ngay sau khi ghi. Đúng cho read-after-write, đổi lại master gánh thêm tải đọc.`:
      `Đọc lúc ${r} ms, replica đã nhận bản ghi từ ${L} ms → thấy <b>"A"</b>. Replica giảm tải cho master và vẫn đúng, miễn là đọc sau khi replication bắt kịp. Kéo "đọc lúc" về trước ${L} ms để thấy stale read.`);};
  [lag,rd].forEach(s=>s.addEventListener('input',draw));
  draw();RD.push(draw);
})();

/* ==========================================================
   6. Failover từng bước
   ========================================================== */
(()=>{
  const box=$('w_fail'),W=760,H=320,[cv,g]=makeCanvas(box,W,H);
  let cur=0,T=0,acc=0,dots=[];
  const M=[['A','0–5460',60],['B','5461–10922',160],['C','10923–16383',260]];
  const STEPS=[
    'Bình thường: client giữ <b>slot map</b>. Key <code>profile:{123}</code> ở slot 5970 (và mọi key slot 5461–10922) đi tới <b>Master B</b>. B sao chép async sang Replica B1.',
    '<b>Master B chết</b> 💀. Request tới slot 5461–10922 bị timeout / lỗi. Shard A và C vẫn phục vụ bình thường.',
    'Các node khác không nghe B trả lời: đánh dấu nghi ngờ (PFAIL), rồi khi đa số master đồng ý thì đánh dấu <b>FAIL</b>. Mất cỡ <code>cluster-node-timeout</code> (vài giây). <span class="extra-badge">Bổ sung</span>',
    'Replica B1 xin bầu, các master bỏ phiếu → <b>B1 được promote</b> thành master.',
    '<b>Slot 5461–10922 vẫn còn nguyên, chỉ đổi chủ</b>: B → B1. Dữ liệu B1 có là dữ liệu đã replicate tới lúc B chết.',
    'Client gửi nhầm tới B cũ thì lỗi hoặc nhận <code>MOVED</code> → <b>làm mới topology</b>, cập nhật slot map, từ giờ route tới B1. App không phải đổi code gì.',
    'B sống lại sẽ nhập vào làm <b>replica của B1</b>. Lưu ý: lệnh ghi B đã trả OK nhưng chưa kịp sang B1 thì <b>mất</b> (replication async).'];
  const CLI=[30,100,130,60];
  const draw=()=>{g.clear();const i=cur,bDead=i>=1&&i<=5,b1M=i>=3,mapNew=i>=5;
    // client + slot map
    rrect(g,...CLI,10,TC('#eef4fc'),css('--accent'),1.6);text(g,'🟦 API',CLI[0]+65,CLI[1]+20,css('--ink'),'center',13.5,true);text(g,'key slot 5970',CLI[0]+65,CLI[1]+42,css('--muted'),'center',11.5);
    text(g,'Slot map của client',30,190,css('--muted'),'left',12,true);
    M.forEach(([n,r],k)=>{const y=202+k*30,hl=k===1;rrect(g,30,y,190,26,6,hl&&mapNew?TC('#ecf7f1'):hl?TC('#fff7ef'):TC('#fff'),hl?(mapNew?css('--green'):css('--orange')):css('--line'),1.2);
      text(g,r,40,y+13,css('--ink'),'left',12);text(g,'→ '+(hl&&mapNew?'B1':n),210,y+13,hl&&mapNew?css('--green'):css('--ink'),'right',12,true);});
    // dots
    dots.forEach(d=>{const t=d.ok?d.t:Math.min(d.t,.85),P=lerpP(d.a,d.b,Math.min(1,t));circle(g,P,4.5,null,d.ok?css('--accent'):css('--red'));if(!d.ok&&d.t>.85)text(g,'✗',P[0],P[1]-12,css('--red'),'center',14,true);});
    // nodes
    M.forEach(([n,r,y],k)=>{const isB=k===1,dead=isB&&bDead,back=isB&&i===6;
      const mx=370,rx=600;
      const mf=dead?TC('#f1efea'):back?TC('#ecf7f1'):TC('#fdeeee'),ms=dead?css('--noise'):back?css('--green'):css('--red');
      rrect(g,mx-70,y-24,140,48,10,mf,ms,1.6);text(g,dead?'💀 Master '+n:back?'🟢 Replica B':'🔴 Master '+n,mx,y-8,dead?css('--muted'):css('--ink'),'center',13,true);
      text(g,back?'của B1':r,mx,y+11,css('--muted'),'center',11);
      const rM=isB&&b1M;rrect(g,rx-70,y-24,140,48,10,rM?TC('#fdeeee'):TC('#ecf7f1'),rM?css('--red'):css('--green'),rM?2.6:1.6);
      text(g,(rM?'🔴 Master ':'🟢 Replica ')+n+'1',rx,y-8,css('--ink'),'center',13,true);text(g,rM?r:'',rx,y+11,css('--muted'),'center',11);
      if(!dead&&!(isB&&b1M)){line(g,[mx+70,y],[rx-70,y],css('--green'),1.2,[5,4]);circle(g,lerpP([mx+70,y],[rx-70,y],(T*.5)%1),3,null,css('--green'));}
      if(back){line(g,[rx-70,y],[mx+70,y],css('--green'),1.2,[5,4]);circle(g,lerpP([rx-70,y],[mx+70,y],(T*.5)%1),3,null,css('--green'));}});
    if(i===2){[0,2].forEach(k=>{line(g,[370,M[k][2]+(k?-24:24)],[370,160+(k?24:-24)],css('--red'),1.4,[3,4]);});text(g,'PFAIL → FAIL',460,112,css('--red'),'center',12,true);}
    if(i===3){[0,2].forEach(k=>arrow(g,[440,M[k][2]],[530,160+(k?14:-14)],css('--purple'),1.6));text(g,'vote ✓✓',485,128,css('--purple'),'center',12,true);}
  };
  player(box,STEPS.length,k=>{cur=k;dots=[];draw();return STEPS[k];},2200);
  animLoop(box,dt=>{T+=dt;acc+=dt;if(acc>.45){acc=0;const toB1=cur>=5;dots.push({a:[160,130],b:toB1?[530,160]:[300,160],t:0,ok:toB1||cur===0});}
    dots.forEach(d=>d.t+=dt*1.3);dots=dots.filter(d=>d.t<1.4);draw();});
})();

/* ==========================================================
   7. Connection pool
   ========================================================== */
(()=>{
  const box=$('w_pool'),W=760,H=300,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const pods=slider(ctl,'số pod',1,150,1,20),ps=slider(ctl,'PoolSize',10,200,10,100),rps=slider(ctl,'lệnh/s mỗi pod',500,20000,500,5000),lat=slider(ctl,'latency Redis',1,60,1,2,v=>v+' ms');
  const MAXC=10000;let T=0,flick=0,busySet=[];
  const draw=()=>{g.clear();const P=+ps.value,need=+rps.value*(+lat.value)/1000,n=+pods.value,tot=n*P;
    const busy=Math.min(P,Math.round(need)),wait=Math.max(0,need-P),ex=need>P;
    text(g,'Pool của 1 pod: '+busy+'/'+P+' connection bận',20,18,css('--ink'),'left',13,true);
    const cols=20,cs=19;
    for(let k=0;k<P;k++){const x=20+(k%cols)*cs,y=34+Math.floor(k/cols)*cs,b=busySet[k];
      rrect(g,x,y,cs-3,cs-3,3,b?(ex?css('--red'):css('--orange')):(k<10?TC('#ecf7f1'):TC('#f6f5f1')),b?null:(k<10?css('--green'):css('--faint')),1);}
    text(g,'ô viền xanh = MinIdleConns (10 kết nối giữ sẵn)',20,236,css('--muted'),'left',11.5);
    // queue
    const qx=440;text(g,'Request chờ connection',qx,18,css('--ink'),'left',13,true);
    rrect(g,qx,34,300,40,8,TC('#f8f7f3'),css('--line'),1.2);
    const qn=Math.min(14,Math.ceil(wait/Math.max(1,need)*14*1.5));
    for(let k=0;k<qn;k++)circle(g,[qx+288-k*20,54],6,null,css('--red'));
    text(g,ex?'≈'+Math.round(wait)+' lệnh thiếu connection':'không ai phải chờ',qx,88,ex?css('--red'):css('--green'),'left',12,true);
    if(ex)text(g,'→ chờ PoolTimeout rồi lỗi',qx,106,css('--red'),'left',12,true);
    text(g,'cần ≈ '+(+rps.value).toLocaleString('vi')+'/s × '+lat.value+' ms = '+need.toFixed(0)+' conn',qx,126,css('--muted'),'left',12);
    // total
    text(g,'Tổng connection tới Redis = '+n+' pod × '+P,qx,150,css('--ink'),'left',13,true);
    const sc=Math.max(MAXC*1.25,tot*1.05),w=300*Math.min(1,tot/sc);
    rrect(g,qx,166,300,24,6,TC('#f1efea'));rrect(g,qx,166,Math.max(4,w),24,6,tot>MAXC?css('--red'):css('--accent'));
    const mx=qx+300*MAXC/sc;line(g,[mx,158],[mx,198],css('--red'),1.6,[4,3]);text(g,'maxclients 10.000',mx,210,css('--red'),'center',11.5,true);
    text(g,tot.toLocaleString('vi'),qx+Math.max(4,w)+6>qx+260?qx+Math.max(4,w)-6:qx+Math.max(4,w)+6,178,qx+Math.max(4,w)+6>qx+260?TC('#fff'):css('--ink'),qx+Math.max(4,w)+6>qx+260?'right':'left',12,true);
    text(g,'(maxclients là giới hạn phía Redis, mặc định 10.000)',qx,236,css('--muted'),'left',11.5);
    setHTML(cap,tot>MAXC?`❌ ${n} pod × ${P} = <b>${tot.toLocaleString('vi')}</b> connection, vượt <code>maxclients</code> của Redis: connection mới bị từ chối. Scale pod mà không giảm PoolSize là cách hay gặp để đụng giới hạn này.`:
      ex?`❌ Mỗi lệnh giữ connection ${lat.value} ms, cần ~${need.toFixed(0)} connection nhưng pool chỉ có ${P}: <b>pool exhausted</b>, request xếp hàng rồi lỗi sau <code>PoolTimeout</code>. Thủ phạm thường là <b>Redis chậm</b> (lệnh nặng, hot key), không hẳn do PoolSize nhỏ.`:
      `✅ Cần ~${need.toFixed(0)} connection, pool ${P} dư sức. Tổng ${tot.toLocaleString('vi')} connection tới Redis. PoolSize lớn hơn mức cần chỉ làm tăng tổng connection khi scale pod.`);};
  [pods,ps,rps,lat].forEach(s=>s.addEventListener('input',draw));
  animLoop(box,dt=>{T+=dt;flick+=dt;if(flick>.25){flick=0;const P=+ps.value,b=Math.min(P,Math.round(+rps.value*(+lat.value)/1000*(0.85+Math.random()*.3)));
    const idx=[...Array(P).keys()].sort(()=>Math.random()-.5).slice(0,b);busySet=[];idx.forEach(k=>busySet[k]=1);}draw();});
  draw();
})();

/* ==========================================================
   8. Retry storm
   ========================================================== */
(()=>{
  const box=$('w_retry'),W=760,H=280,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let st='ok',L=1000,hist=Array.from({length:150},()=>[1000,2000,0]),acc=0;const BASE=1000;
  seg(ctl,[['ok','✅ Redis khỏe'],['slow','🐢 Redis chậm']],'ok',v=>{st=v;});
  const mr=slider(ctl,'MaxRetries',0,10,1,2),rt=slider(ctl,'ReadTimeout',100,2000,100,500,v=>v+' ms');
  const cap0=()=>st==='ok'?2000:900;
  const sim=()=>{const R=+mr.value,c=L>cap0()?cap0()*.7:cap0(),f=L>c?1-c/L:.005,S=f>=.999?R+1:(1-f**(R+1))/(1-f);
    L+=(BASE*S-L)*.25;hist.push([L,cap0(),f**(R+1)]);if(hist.length>150)hist.shift();};
  const X0=60,X1=740,Y0=240,Y1=24,MAXY=8000,sy=v=>Y0-(Y0-Y1)*Math.min(v,MAXY)/MAXY;
  const draw=()=>{g.clear();
    for(let v=0;v<=MAXY;v+=2000){line(g,[X0,sy(v)],[X1,sy(v)],css('--faint'),1);text(g,v/1000+'k',X0-8,sy(v),css('--muted'),'right',11);}
    text(g,'lệnh/s tới Redis',X0,12,css('--muted'),'left',11.5,true);text(g,'← 15 giây gần nhất',X1,Y0+18,css('--muted'),'right',11);
    const n=hist.length,dx=(X1-X0)/149;
    g.strokeStyle=css('--red');g.lineWidth=1.6;g.setLineDash([6,4]);g.beginPath();hist.forEach(([l,c],k)=>{const x=X1-(n-1-k)*dx;k?g.lineTo(x,sy(c)):g.moveTo(x,sy(c));});g.stroke();g.setLineDash([]);
    line(g,[X0,sy(BASE)],[X1,sy(BASE)],css('--muted'),1,[2,4]);text(g,'traffic thật 1k',X0+6,sy(BASE)-9,css('--muted'),'left',11);
    g.strokeStyle=css('--green');g.lineWidth=2.6;g.beginPath();hist.forEach(([l],k)=>{const x=X1-(n-1-k)*dx;k?g.lineTo(x,sy(l)):g.moveTo(x,sy(l));});g.stroke();
    if(n){const [l,c]=hist[n-1];circle(g,[X1,sy(l)],5,null,l>c?css('--red'):css('--green'));text(g,'năng lực '+(c/1000).toFixed(1)+'k',X1-4,sy(c)-10,css('--red'),'right',11.5,true);}
    const last=hist[n-1]||[BASE,2000,0],R=+mr.value,tmo=+rt.value,worst=((R+1)*tmo+Math.min(R,10)*175)/1000;
    setHTML(cap,`Tải thực tế ≈ <b>${Math.round(last[0]).toLocaleString('vi')} lệnh/s</b> (gấp <b>${(last[0]/BASE).toFixed(1)}×</b> traffic thật) · user nhận lỗi ≈ <b>${(100*last[2]).toFixed(0)}%</b> · chờ xấu nhất ≈ <b>${worst.toFixed(1)} s</b>/request.<br>`+
      (last[0]>last[1]*1.5?'🌪️ <b>Retry storm</b>: phần lớn tải là retry. Thêm retry không giảm lỗi bao nhiêu nhưng nhân tải lên một Redis vốn đã quá tải, và user chờ lâu hơn.':
       st==='slow'?'Redis quá tải nhẹ. Với ít retry, tải chỉ nhích lên chút: chịu lỗi một phần nhưng hệ thống không tự đè chết mình.':'Redis khỏe: retry gần như không xảy ra. Thử chuyển sang 🐢 Redis chậm.'));};
  animLoop(box,dt=>{acc+=dt;while(acc>.1){acc-=.1;sim();}draw();});
  draw();
})();

/* ==========================================================
   9. Chọn kiến trúc
   ========================================================== */
(()=>{
  const box=$('w_choose'),ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';ctl.style.marginBottom='12px';
  const out=el('div',{},box);
  const ROWS=[['Standalone','❌','❌','⭐'],['Master–Slave','❌','❌ (manual)','⭐⭐'],['Sentinel','❌','✅','⭐⭐⭐'],['Cluster','✅','✅','⭐⭐⭐⭐'],['Managed Redis','✅','✅','⭐⭐']];
  const REC={dev:[0,'Chạy local, cache không quan trọng, job ngắn hạn: một instance là đủ. Chết thì khởi động lại.'],
    cache:[0,'Cache đơn giản: <b>Standalone</b> nếu mất cache chấp nhận được, hoặc <b>Sentinel</b> nếu cache production cần HA. Đừng quên TTL.',2],
    session:[2,'Session / Auth / rate limit: mất là user bị đăng xuất hoặc lọt rate limit, nên cần <b>HA tự động</b>. Dữ liệu vừa một máy nên chưa cần sharding: <b>Sentinel</b>.'],
    big:[3,'Dữ liệu vượt RAM một máy hoặc ghi rất nhiều: cần <b>sharding</b>. <b>Cluster</b> chia 16384 slot cho nhiều master. Nhớ: client cluster-aware, hash tag cho lệnh nhiều key.'],
    noops:[4,'Team nhỏ, không muốn trực vận hành: <b>Managed Redis</b>. Bên trong vẫn là cluster, nên các rule về slot, hash tag, pool, timeout vẫn áp dụng.']};
  const render=k=>{const [r,why,alt]=REC[k];
    out.innerHTML=`<div class="scroll"><table class="mini"><tr><th>Mô hình</th><th>Scale data</th><th>High availability</th><th>Độ phức tạp</th></tr>`+
      ROWS.map((x,i)=>`<tr class="${i===r||i===alt?'on':''}"><td><b>${x[0]}</b>${i===r?' ← gợi ý':i===alt?' ← hoặc':''}</td><td>${x[1]}</td><td>${x[2]}</td><td>${x[3]}</td></tr>`).join('')+
      `</table></div><div class="readout">${why}</div>`;};
  seg(ctl,[['dev','🧪 Dev / local'],['cache','🗃️ Cache đơn giản'],['session','🔐 Session / Auth'],['big','📈 Data lớn, traffic cao'],['noops','🙅 Không muốn ops']],'session',render);
  render('session');
})();

})();
