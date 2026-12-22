/* ==========================================================
   Product Metrics: các mô phỏng của bài (DOM và SVG, màu theo biến CSS của theme).
   ========================================================== */
(() => {
const $=id=>document.getElementById(id);
const el=(tag,props,parent)=>{const e=Object.assign(document.createElement(tag),props||{});parent&&parent.appendChild(e);return e;};
const vn=n=>Math.round(n).toLocaleString('vi-VN'), dec=(n,d=1)=>n.toLocaleString('vi-VN',{maximumFractionDigits:d});
function seg(parent,opts,val,on){const s=el('span',{className:'seg'},parent);
  const bs=opts.map(([v,l])=>{const b=el('button',{textContent:l},s);if(v===val)b.classList.add('on');
    b.onclick=()=>{bs.forEach(x=>x.classList.remove('on'));b.classList.add('on');on(v);};return b;});return bs;}
function slider(parent,label,min,max,step,value,fmt,on){const lab=el('label',{},parent);el('span',{textContent:label},lab);
  const r=el('input',{type:'range',min,max,step},lab), o=el('output',{},lab);r.value=value;
  const u=()=>{o.textContent=fmt(+r.value);};r.addEventListener('input',()=>{u();on();});u();return r;}
function bars(box,rows,max,color){box.innerHTML=rows.map(([l,v,t,c])=>`<div class="bar-row" title="${l}: ${t}"><span>${l}</span><div class="bar-track"><div class="bar-fill" style="width:${100*v/max}%;background:${c||color||'var(--k0)'}"></div></div><span class="v">${t}</span></div>`).join('');}

/* Stickiness */
(()=>{const box=$('w_dau'),N=8,D=10,names=['An','Bình','Chi','Dũng','Giang','Hiếu','Khánh','Linh'];
  const P={mix:(i,d)=>i<2||(d+i*3)%5===0, vang:(i,d)=>d===i||d===(i+2)%D, fan:(i,d)=>(d+i)%5!==0};
  let m;const load=k=>{m=names.map((_,i)=>Array.from({length:D},(_,d)=>P[k](i,d)));};load('mix');
  const c=el('div',{className:'controls'},box);c.style.margin='0 0 10px';
  const bs=seg(c,[['mix','Trộn lẫn'],['vang','Toàn khách vãng lai'],['fan','Toàn fan cứng']],'mix',k=>{load(k);draw();});
  const g=el('div',{className:'sgrid'},box),r=el('div',{className:'readout'},box);
  function draw(){g.innerHTML='<span></span>'+Array.from({length:D},(_,d)=>`<span class="hd">N${d+1}</span>`).join('');
    names.forEach((n,i)=>{el('span',{textContent:n,className:'nm'},g);for(let d=0;d<D;d++){const b=el('button',{className:'cell'+(m[i][d]?' on':'')},g);b.setAttribute('aria-label',`${n}, ngày ${d+1}: ${m[i][d]?'có vào':'không vào'}`);
      b.onclick=()=>{m[i][d]=!m[i][d];bs.forEach(x=>x.classList.remove('on'));draw();g.querySelectorAll('.cell')[i*D+d].focus();};}});
    el('span',{textContent:'DAU',className:'nm tot'},g);let tot=0;for(let d=0;d<D;d++){const s=m.filter(x=>x[d]).length;tot+=s;el('span',{textContent:s,className:'hd tot'},g);}
    const mau=m.filter(x=>x.some(Boolean)).length,dau=tot/D;
    r.innerHTML=mau?`DAU trung bình = ${tot} ÷ ${D} = <b>${dec(dau)}</b> · Số người vào ít nhất một lần = <b>${mau}</b> · Stickiness = ${dec(dau)} ÷ ${mau} = <b>${dec(100*dau/mau)}%</b><br>Trung bình mỗi người ghé <b>${dec(tot/mau)}</b> trên ${D} ngày.`:'Không ai vào cả. MAU bằng 0 nên không tính được stickiness.';}
  draw();})();

/* Trung bình và trung vị */
(()=>{const box=$('w_watch'),b=el('div',{className:'bars'},box),c=el('div',{className:'controls'},box),r=el('div',{className:'readout'},box);
  var s=slider(c,'Bạn thứ năm (phút)',0,480,5,380,v=>v,draw);
  function draw(){const a=[10,15,20,25,+s.value],mean=a.reduce((x,y)=>x+y)/5,med=[...a].sort((x,y)=>x-y)[2];
    bars(b,a.map((v,i)=>[i<4?'Bạn '+(i+1):'Bạn 5 😴',v,v+' phút']),480);
    r.innerHTML=`Trung bình = <b>${dec(mean)} phút</b> · Trung vị = <b>${med} phút</b>. ${mean>2*med?'Chỉ một người đã kéo trung bình lên rất xa mức của đa số.':'Hai số khá gần nhau vì không có ai quá khác biệt.'}`;}
  draw();})();

/* TTFP */
bars($('b_ttfp'),[['Tháng 10',120,'120 giây','var(--k0)'],['Tháng 11',300,'300 giây','var(--k1)']],300);

/* Retention */
(()=>{const W=720,H=300,L=44,R=120,T=16,B=36,x=d=>L+(W-L-R)*d/30,y=v=>T+(H-T-B)*(1-v/100),X=[0,1,7,30];
  const S=[['Tháng 10','var(--k0)',[100,50,30,18]],['Tháng 11','var(--k1)',[100,40,20,10]]];
  let h=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="ret_t" style="width:100%;height:auto;display:block" font-size="13" font-family="inherit">`;
  [0,25,50,75,100].forEach(v=>h+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--faint)"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end" fill="var(--muted)">${v}</text>`);
  X.forEach(d=>h+=`<text x="${x(d)+(d===1?6:0)}" y="${H-12}" text-anchor="middle" fill="var(--muted)">${d===0?'':d===30?'Ngày 30':d===1?'Ngày 1':'Ngày 7'}</text>`);
  S.forEach(([n,c,v])=>{h+=`<polyline fill="none" stroke="${c}" stroke-width="2" points="${v.map((q,i)=>x(X[i])+','+y(q)).join(' ')}"/>`;
    v.forEach((q,i)=>h+=`<circle cx="${x(X[i])}" cy="${y(q)}" r="5" fill="${c}" stroke="var(--paper)" stroke-width="2"/><circle class="hit" tabindex="0" data-t="<b>${n}, ngày ${X[i]}:</b> còn ${q} trên 100 người." cx="${x(X[i])}" cy="${y(q)}" r="12" fill="transparent"/>`);
    h+=`<text x="${x(30)+12}" y="${y(v[3])+4}" fill="var(--ink)" font-weight="600">${n}: ${v[3]}%</text>`;});
  $('b_ret').innerHTML=h+'</svg>';
  $('b_ret').querySelectorAll('.hit').forEach(c=>['mouseenter','focus','click'].forEach(e=>c.addEventListener(e,()=>{$('ret_r').innerHTML=c.dataset.t;})));})();

/* Phễu */
(()=>{const box=$('w_fun'),b=el('div',{className:'bars'},box),c=el('div',{className:'controls'},box),r=el('div',{className:'readout'},box);
  const base=[80,62.5,40,25],N=['Tải app','Đăng ký','Xem phim đầu','Dùng thử','Trả tiền'];
  var s=base.map((v,i)=>slider(c,`${N[i]} → ${N[i+1]}`,5,100,2.5,v,x=>dec(x)+'%',draw));
  el('button',{className:'btn',textContent:'↺ Về ban đầu'},c).onclick=()=>{s.forEach((x,i)=>{x.value=base[i];x.dispatchEvent(new Event('input'));});};
  function draw(){if(!s)return;let v=[20000];s.forEach(x=>v.push(v[v.length-1]*x.value/100));
    bars(b,v.map((q,i)=>[N[i],q,vn(q)+(i?` (${dec(+s[i-1].value)}%)`:'')]),20000);const e=v[4],d=Math.round(e)-1000;
    r.innerHTML=`Từ tải app tới trả tiền: ${vn(e)} ÷ 20.000 = <b>${dec(100*e/20000)}%</b>. ${d?`So với ban đầu: <b>${d>0?'+':'−'}${vn(Math.abs(d))} người</b> trả tiền.`:'Đây là số ban đầu của Cú Đêm trong câu chuyện.'}`;}
  draw();})();

/* Xô thủng */
(()=>{const box=$('w_churn'),b=el('div',{className:'bars'},box),c=el('div',{className:'controls'},box),r=el('div',{className:'readout'},box);
  var ch=slider(c,'Churn mỗi tháng',1,15,.5,8,v=>dec(v)+'%',draw),nw=slider(c,'Người mới mỗi tháng',0,3000,100,1000,vn,draw);
  function draw(){if(!ch||!nw)return;const p=ch.value/100,a=+nw.value;let n=19400;const v=[n];for(let i=0;i<12;i++){n=n*(1-p)+a;v.push(n);}
    const pick=[0,3,6,9,12];bars(b,pick.map(i=>[i?`Sau ${i} tháng`:'Bây giờ',v[i],vn(v[i])]),Math.max(...v,19400));
    r.innerHTML=`Tháng đầu: mất khoảng <b>${vn(19400*p)}</b>, thêm <b>${vn(a)}</b> người. Sau một năm: <b>${vn(v[12])}</b> người, thu khoảng <b>${vn(v[12]*.05)} triệu đồng/tháng</b>.<br>Nếu cứ giữ như vậy rất lâu, số người sẽ dừng quanh <b>${vn(a/p)}</b> (người mới ÷ churn).`;}
  draw();})();

/* Cây metric */
(()=>{const box=$('w_tree'),W=860,H=604,c=el('div',{className:'controls'},box);c.style.margin='0 0 10px';
  const wrap=el('div',{className:'scroll'},box),r=el('div',{className:'readout'},box);
  // [x, y, rộng, cao, tên, số, trạng thái, giải thích, ô liên quan]
  const N={
    rev:[315,4,230,52,'💰 Tiền gói','1 tỷ → 970 triệu','bad','Kết quả cuối cùng, và thường lộ ra <b>muộn nhất</b>. Bằng số người trả tiền × 50.000đ. Conversion đưa người vào, Churn lấy người ra.',['conv','churn','ltv']],
    conv:[100,96,200,52,'Conversion Rate','5% (tháng 11)','flat','Vòi nước: người mới thành người trả tiền. Người xem thấy đáng thì dễ trả tiền hơn.',['rev','star','ltv']],
    ltv:[330,96,200,52,'LTV ÷ CAC','2,5 → 1,25 lần','new','Nên bổ sung. Cho biết kéo một người về có đáng tiền không. Churn càng cao thì LTV càng thấp; Conversion càng thấp thì CAC càng cao.',['rev','conv','churn']],
    churn:[560,96,200,52,'Churn Rate','4% → 8%','bad','Lỗ thủng của cái xô: người đang trả tiền huỷ gói. Thường là hậu quả đến sau, khi các nhánh bên dưới đã xấu một thời gian.',['rev','star','ltv','ret']],
    star:[265,196,330,58,'⭐ Sao Bắc Đẩu: người xem xong mỗi tuần','62.000 → 51.000','bad','Thân cây. Cả bốn nhánh dưới cùng nuôi nó, và nó nuôi Conversion và Churn phía trên.',['conv','churn','b0','b1','b2','b3']],
    b0:[0,312,203,40,'👋 Có người đến không?','','br','Nhánh <b>số lượng</b>. Không ai đến thì các nhánh sau không có gì để đo.',['star','mau','dau']],
    b1:[219,312,203,40,'▶️ Vào là xem được không?','','br','Nhánh <b>dễ dùng</b>. Đây là nơi trang chủ 3.0 gây chuyện.',['star','ttfp','eng','find']],
    b2:[438,312,203,40,'🍿 Xem có thấy đáng không?','','br','Nhánh <b>chất lượng</b>: phim có đúng gu, phát có mượt không.',['star','comp','watch','qos']],
    b3:[657,312,203,40,'🔁 Có quay lại không?','','br','Nhánh <b>thói quen</b>. Ba nhánh kia tốt thì nhánh này thường tốt theo.',['star','ret','stick','act']],
    mau:[18,368,185,50,'MAU','180.000 → 200.000','good','Số người khác nhau trong tháng. Tăng nhờ quảng cáo, nên một mình nó dễ gây yên tâm giả. Là mẫu số của Stickiness.',['b0','dau','stick']],
    dau:[18,428,185,50,'DAU','45.000 → 40.000','bad','Số người khác nhau mỗi ngày. Là tử số của Stickiness.',['b0','mau','stick','eng']],
    ttfp:[237,368,185,50,'Time to First Play','2 → 5 phút','bad','<b>Nơi vụ án bắt đầu.</b> Chờ lâu thì nhiều người thoát ra trước khi xem.',['b1','eng','find']],
    eng:[237,428,185,50,'Engagement','85% → 75%','bad','Tỉ lệ người vào có bấm xem. Bị Time to First Play kéo xuống; tới lượt nó kéo tổng Watch Time xuống.',['b1','ttfp','watch','dau']],
    find:[237,488,185,50,'Tỉ lệ tìm thấy phim','55%','new','Nên bổ sung. Giải thích vì sao Time to First Play dài: tìm mãi không ra phim.',['b1','ttfp']],
    comp:[456,368,185,50,'Completion Rate','65% và 20% (tuỳ phim)','flat','Bấm vào rồi có xem hết không. Nối thẳng tới sao Bắc Đẩu, vì ngôi sao đếm người <b>xem xong</b>.',['b2','star','watch','qos']],
    watch:[456,428,185,50,'Watch Time','56.100 → 45.000 giờ','bad','Bằng số người có xem × số phút mỗi người. Ở đây giảm vì <b>mất người xem</b>.',['b2','eng','comp']],
    qos:[456,488,185,50,'Chất lượng phát','giật 1,5%','new','Nên bổ sung. Phim giật kéo Completion xuống, dễ bị hiểu nhầm là phim dở.',['b2','comp','watch']],
    ret:[675,368,185,50,'Retention ngày 7','30% → 20%','bad','Người mới có quay lại không. Người bỏ sớm sẽ không trở thành khách trả tiền lâu dài.',['b3','act','stick','churn']],
    stick:[675,428,185,50,'Stickiness','25% → 20%','bad','<b>Phép tính:</b> DAU ÷ MAU. MAU tăng mà DAU giảm thì nó giảm từ cả hai phía.',['b3','dau','mau','ret']],
    act:[675,488,185,50,'Activation Rate','30%','new','Nên bổ sung. Người mới xem xong phim đầu tiên trong 7 ngày; thường là dấu hiệu báo trước của Retention.',['b3','ret']],
    guard:[0,556,860,40,'🚧 Guardrail: tỉ lệ phát lỗi, khiếu nại, lượt huỷ không được tăng khi ta đẩy số khác lên','','new','Nên bổ sung. Hàng rào quanh cả cây: đẩy một nhánh lên mà làm gãy nhánh khác thì không tính là thắng.',[]]};
  const CASE=['ttfp','eng','star','ret','churn','rev'];
  const S={bad:['var(--t-red)','var(--red)','▼ xấu đi'],good:['var(--t-green)','var(--green)','▲ tăng'],flat:['var(--paper)','var(--noise)',''],new:['var(--paper)','var(--k7)','＋ nên thêm'],br:['var(--t-blue)','var(--k0)','']};
  const cx=k=>N[k][0]+N[k][2]/2,bot=k=>N[k][1]+N[k][3];let p='';
  p+=`M430 ${bot('rev')}V76M${cx('conv')} 96V76H${cx('churn')}V96M430 76V96`;
  p+=`M430 196V172M${cx('conv')} 148V172H${cx('churn')}V148M430 254V284M${cx('b0')} 312V284H${cx('b3')}V312`;
  ['b1','b2'].forEach(b=>p+=`M${cx(b)} 284V312`);
  [['b0','mau','dau'],['b1','ttfp','eng','find'],['b2','comp','watch','qos'],['b3','ret','stick','act']].forEach(([b,...m])=>{const x=N[b][0]+8;p+=`M${x} 352V${N[m[m.length-1]][1]+25}`;m.forEach(k=>p+=`M${x} ${N[k][1]+25}H${N[k][0]}`);});
  let h=`<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Cây metric" style="width:100%;min-width:760px;height:auto;display:block" font-family="inherit"><path d="${p}" fill="none" stroke="var(--noise)" stroke-width="1.6"/>`;
  [['KẾT QUẢ · đến muộn',14],['GIÁ TRỊ',229],['ĐẦU VÀO · sửa được',275]].forEach(([s,y])=>h+=`<text x="0" y="${y}" font-size="11" font-weight="700" fill="var(--muted)" letter-spacing=".5">${s}</text>`);
  for(const k in N){const [x,y,w,hh,n,v,s]=N[k],[bg,bd,tag]=S[s],one=!v,m=x+w/2;
    h+=`<g class="tn" data-k="${k}" tabindex="0" role="button" aria-label="${n} ${v} ${tag}"><rect x="${x+1}" y="${y+1}" width="${w-2}" height="${hh-2}" rx="9" fill="${bg}" stroke="${bd}" stroke-width="1.5" ${s==='new'?'stroke-dasharray="5 4"':''}/>`+
      `<text x="${m}" y="${y+(one?hh/2+4.5:hh/2-5)}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">${n}</text>`+
      (one?'':`<text x="${m}" y="${y+hh/2+14}" text-anchor="middle" font-size="12" fill="var(--muted)">${s==='bad'?'▼ ':s==='good'?'▲ ':''}${v}</text>`)+
      `<g class="no" style="display:none"><circle cx="${x+w-13}" cy="${y+13}" r="11" fill="var(--ink)"/><text x="${x+w-13}" y="${y+17.5}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--paper)"></text></g></g>`;}
  wrap.innerHTML=h+'</svg>';
  const lg=el('p',{className:'small muted'},null);lg.style.margin='8px 0 0';lg.innerHTML='🟥 ▼ đang xấu đi · 🟩 ▲ đang tăng · ⬜ không có số để so hai tháng · viền đứt là 5 thứ nên bổ sung ở mục 13';box.insertBefore(lg,r);
  const G=[...wrap.querySelectorAll('.tn')],nm=k=>N[k][4];
  const paint=(on,main,num)=>G.forEach(g=>{const k=g.dataset.k,i=num?num.indexOf(k):-1;g.style.opacity=!on||on.includes(k)?1:.25;g.querySelector('rect').setAttribute('stroke-width',k===main||i>=0?3.5:1.5);
    const b=g.querySelector('.no');b.style.display=i>=0?'':'none';b.querySelector('text').textContent=i+1;});
  const bs=seg(c,[['all','🌳 Toàn cảnh'],['case','🔍 Đường đi của vụ án']],'all',k=>k==='all'?all():kase());
  const all=()=>{paint();r.innerHTML='Nhìn màu trước: tháng 11 có rất nhiều ô đỏ, nhưng <b>MAU lại xanh</b>. Chỉ nhìn MAU thì tưởng mọi thứ đang ổn.';};
  const kase=()=>{paint(CASE,null,CASE);r.innerHTML='<b>1.</b> Chờ 5 phút mới xem được phim → <b>2.</b> nhiều người thoát khi chưa xem gì → <b>3.</b> ít người xem xong phim hơn → <b>4.</b> họ ít quay lại → <b>5.</b> người trả tiền huỷ gói → <b>6.</b> tiền giảm.<br><span class="muted">A/B test ở mục 11 mới xác nhận trang chủ làm tăng TTFP và giảm Retention. Đoạn từ đó tới Churn vẫn là giả thuyết.</span>';};
  G.forEach(g=>{const k=g.dataset.k,f=()=>{bs.forEach(b=>b.classList.remove('on'));const a=N[k];paint(a[8].length?[k,...a[8]]:null,k);
      r.innerHTML=`<b>${a[4]}</b>${a[5]?' · '+a[5]:''}<br>${a[7]}${a[8].length?`<br><span class="muted">Nối với: ${a[8].map(nm).join(' · ')}</span>`:''}`;};
    g.addEventListener('click',f);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f();}});});
  all();})();
})();
if (typeof MML !== "undefined") MML.init();
