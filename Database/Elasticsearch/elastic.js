/* ==========================================================
   Elasticsearch: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { pre: ["var(--c1)", 56, "tiền thân"], core: ["var(--c4)", 88, "sản phẩm, tính năng"], co: ["var(--c2)", 120, "công ty, giấy phép"] }, [
      ["1999", "pre", "Lucene", "Doug Cutting viết Lucene, thư viện Java cho tìm kiếm full-text dựa trên inverted index. Năm 2001 Lucene vào Apache."],
      ["2004", "pre", "Compass", "Shay Banon viết Compass, một lớp bọc Lucene, để làm app tìm công thức nấu ăn cho vợ đang học nấu ăn."],
      ["2010", "core", "Elasticsearch ra đời", "Shay viết lại từ đầu thành Elasticsearch: phân tán sẵn, nói chuyện bằng JSON qua HTTP, mở mã nguồn theo Apache 2.0."],
      ["2012", "co", "Thành lập công ty", "Công ty Elasticsearch được lập ra để hỗ trợ và phát triển dự án."],
      ["2013", "core", "ELK stack", "Logstash và Kibana về chung nhà: Elasticsearch + Logstash + Kibana thành bộ ELK, chuẩn mực cho tìm kiếm log."],
      ["2015", "co", "Đổi tên thành Elastic", "Công ty đổi tên thành Elastic. Beats ra đời để gom log và metric từ máy chủ."],
      ["2019", "core", "7.0: bỏ type, BM25 mặc định", "Bản 7.0 bỏ mapping type, mỗi index một kiểu document. (BM25 đã là thuật toán chấm điểm mặc định từ 5.0.)"],
      ["2021", "co", "Đổi giấy phép, OpenSearch", "Elastic chuyển sang SSPL và Elastic License. AWS tách nhánh từ 7.10 thành OpenSearch, giữ Apache 2.0."],
      ["2024", "co", "Thêm AGPL", "Elastic thêm AGPLv3 làm một lựa chọn giấy phép. Dòng 8.x tập trung vào tìm kiếm vector và tìm kiếm cho ứng dụng AI."],
    ], 2);

/* ==========================================================
   1. LIKE quét từng dòng vs inverted index tra thẳng
   ========================================================== */
(()=>{
  const box=$('w_like');
  const ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';ctl.style.marginBottom='10px';
  let mode=0,t=0;
  seg(ctl,[[0,"🐢 SQL: LIKE '%park%'"],[1,'⚡ Inverted index: tra "park"']],0,v=>{mode=v;t=0;});
  const W=760,H=310,[cv,g]=makeCanvas(box,W,H), cap=el('div',{className:'readout'},box);
  const DOCS=['I love running in the park','Running shoes for beginners','A quiet park near the lake','Coffee and cake recipes','Dogs play in the Park',
    'Weekend travel guide','Morning yoga routine','City parks map','Learn Go in 10 days','Lake fishing tips'];
  const LIKE=DOCS.map(d=>d.includes('park')), IDX=[0,2,4,7];
  const DICT=['dog','fish','guide','lake','learn','love','map','morning','park','play','quiet','run'], PK=DICT.indexOf('park');
  const rowY=i=>40+i*26;
  const draw=()=>{g.clear();
    text(g,'📄 Bảng articles (10 dòng ở đây, thật ra có thể 10 triệu)',16,16,css('--muted'),'left',12,true);
    let hitRows=[],readN=0;
    if(mode===0){const i=Math.min(10,Math.floor(t/.32));readN=i;hitRows=DOCS.map((d,j)=>j<i&&LIKE[j]?j:-1).filter(j=>j>=0);
      DOCS.forEach((d,j)=>{const y=rowY(j),cur=j===i&&i<10,done=j<i,hit=done&&LIKE[j];
        rrect(g,16,y,350,22,6,hit?TC('#ecf7f1'):cur?TC('#eef4fc'):done?TC('#f1efea'):TC('#fff'),hit?css('--green'):cur?css('--accent'):css('--faint'),hit||cur?1.6:1);
        text(g,(j+1)+'. '+d,26,y+11,css('--ink'),'left',12);
        if(done&&!LIKE[j]&&j===4)text(g,'✗ "Park" ≠ "park"',360,y+11,css('--red'),'right',11,true);
        else if(hit)text(g,'✓',356,y+11,css('--green'),'right',12,true);});
      if(i<10)text(g,'👉',8,rowY(i)+11,null,'center',12);
      rrect(g,400,40,344,96,10,TC('#f8f7f3'),css('--line'),1);
      text(g,"SELECT * FROM articles",414,62,css('--ink'),'left',12.5,true);
      text(g,"WHERE title LIKE '%park%';",414,84,css('--ink'),'left',12.5,true);
      text(g,'% ở đầu → không dùng được B-tree index',414,112,css('--muted'),'left',11.5);
      text(g,'Dòng đã đọc: '+readN+' / 10',400,168,css('--red'),'left',15,true);
      text(g,'Kết quả: '+hitRows.length+' dòng, không có thứ hạng',400,196,css('--ink'),'left',12.5);
      text(g,'• dòng 5 "Park" bị sót (LIKE phân biệt hoa thường,',400,226,css('--muted'),'left',11.5);
      text(g,'  ví dụ trên PostgreSQL)',400,244,css('--muted'),'left',11.5);
      text(g,'• "parks" khớp nhờ may mắn chứa chuỗi con "park"',400,266,css('--muted'),'left',11.5);
    }else{
      const ph=Math.min(1,t/1.2), j=Math.round(lerp(0,PK,ease(ph))), shown=t>1.4;
      DOCS.forEach((d,k)=>{const y=rowY(k),hit=shown&&IDX.includes(k);
        rrect(g,16,y,350,22,6,hit?TC('#ecf7f1'):TC('#fff'),hit?css('--green'):css('--faint'),hit?1.6:1);
        text(g,(k+1)+'. '+d,26,y+11,hit?css('--ink'):css('--muted'),'left',12);});
      text(g,'📖 Dictionary (đã sắp xếp)',600,16,css('--muted'),'left',12,true);
      DICT.forEach((w,k)=>{const y=40+k*21,on=k===j;rrect(g,600,y,144,18,5,on&&shown?TC('#ecf7f1'):on?TC('#eef4fc'):TC('#fbfaf7'),on?css('--accent'):css('--faint'),1);
        text(g,w,610,y+9,css('--ink'),'left',11.5,on);});
      rrect(g,404,150,168,70,10,shown?TC('#ecf7f1'):TC('#fbfaf7'),shown?css('--green'):css('--line'),1.4);
      text(g,'📑 Posting list',416,168,css('--muted'),'left',11.5,true);
      text(g,shown?'park → [1, 3, 5, 8]':'park → …',416,196,css('--ink'),'left',13,true);
      if(shown){arrow(g,[600,40+PK*21+9],[574,185],css('--green'),1.6);
        const p=Math.min(1,(t-1.4)/.6);IDX.forEach(k=>{const a=[404,185],b=[368,rowY(k)+11];arrow(g,a,lerpP(a,b,ease(p)),css('--green'),1.3);});}
      text(g,'Đã đọc: 1 term + '+(shown?4:0)+' doc',400,246,css('--green'),'left',15,true);
      text(g,'Bắt được cả "Park" và "parks"',400,272,css('--muted'),'left',11.5);
      text(g,'nhờ lowercase + stemming',400,290,css('--muted'),'left',11.5);
    }
    setHTML(cap,mode===0?'<b>LIKE</b> phải đọc <b>từng dòng</b> từ đầu tới cuối. 10 dòng thì nhanh, 10 triệu dòng thì không. Còn trượt "Park" và không biết dòng nào liên quan hơn.'
      :'<b>Inverted index</b>: tra "park" trong dictionary đã sắp xếp (như tra từ điển), lấy ngay posting list <b>[1, 3, 5, 8]</b>. Số dòng của bảng không quan trọng, chỉ đọc đúng những doc chứa term.');
  };
  animLoop(box,dt=>{t+=dt;if(t>(mode?4.5:5.2))t=0;draw();});draw();
})();

/* ==========================================================
   2. Pipeline full-text search
   ========================================================== */
(()=>{
  const box=$('w_pipe'),W=760,H=330,[cv,g]=makeCanvas(box,W,H);
  const B={doc:[16,16,200,124],an1:[238,16,170,124],idx:[428,16,160,298],q:[16,190,200,124],an2:[238,190,170,124],bm:[612,16,132,124],res:[612,190,132,124]};
  const ACT=['doc','an1','idx','q','an2','idx','bm','res'];
  const IDX=[['beginner','2'],['lake','3'],['love','1'],['near','3'],['park','1, 3'],['quiet','3'],['run','1, 2'],['shoe','2']];
  const STEPS=[
    '<b>Source documents</b>: ba doc cần index. Doc1 là ví dụ trong ghi chú: "I love running in the park".',
    '<b>Analysis (index time)</b>: lowercase, bỏ stop words, stemming. Doc1 → <code>[love, run, park]</code>.',
    '<b>Inverted index</b>: mỗi term trỏ tới danh sách doc chứa nó. <code>run → [1, 2]</code>, <code>park → [1, 3]</code>.',
    'Người dùng gõ query <b>"running in park"</b>.',
    '<b>Analysis (query time)</b>: query đi qua <b>đúng</b> analyzer đó → <code>[run, park]</code>.',
    '<b>Search (lookup)</b>: tra từng token trong index rồi gộp: <code>[1, 2] ∪ [1, 3] = [Doc1, Doc2, Doc3]</code>.',
    '<b>Relevance scoring (BM25)</b>: Doc1 khớp cả "run" lẫn "park" nên điểm cao nhất; Doc2 chỉ "run", Doc3 chỉ "park".',
    '<b>Results</b>: trả về đã sort theo <code>_score</code>. Top result là cái liên quan nhất ✅.'];
  let cur=0,T=0;
  const bx=(k,title,lines,i,reach)=>{const [x,y,w,h]=B[k],on=ACT[cur]===k;
    g.globalAlpha=cur>=reach?1:.3;
    rrect(g,x,y,w,h,10,on?TC('#eef4fc'):TC('#fbfaf7'),on?css('--accent'):css('--line'),on?2:1);
    text(g,title,x+10,y+16,on?css('--accent'):css('--ink'),'left',12.5,true);
    lines.forEach((l,j)=>text(g,l[0],x+10,y+38+j*(l[2]||20),l[1]||css('--ink'),'left',11,l[3]));
    g.globalAlpha=1;};
  const ctr=(k,side)=>{const [x,y,w,h]=B[k];return side==='r'?[x+w,y+h/2]:side==='l'?[x,y+h/2]:side==='t'?[x+w/2,y]:[x+w/2,y+h];};
  const LINKS=[['doc','an1',1,'r','l'],['an1','idx',2,'r','l'],['q','an2',4,'r','l'],['an2','idx',5,'r','l'],['idx','bm',6,'r','l'],['bm','res',7,'b','t']];
  const draw=()=>{g.clear();
    bx('doc','📄 Documents',[['1: I love running in the park'],['2: Running shoes for beginners'],['3: A quiet park near the lake']],0,0);
    bx('an1','⚙️ Analysis',cur>=1?[['1 → [love, run, park]'],['2 → [run, shoe, beginner]'],['3 → [quiet, park, near, lake]']]:[],1,1);
    const [ix,iy]=B.idx;g.globalAlpha=cur>=2?1:.3;
    rrect(g,ix,iy,160,298,10,ACT[cur]==='idx'?TC('#eef4fc'):TC('#fbfaf7'),ACT[cur]==='idx'?css('--accent'):css('--line'),ACT[cur]==='idx'?2:1);
    text(g,'📚 Inverted index',ix+10,iy+16,ACT[cur]==='idx'?css('--accent'):css('--ink'),'left',12.5,true);
    if(cur>=2)IDX.forEach(([t,p],j)=>{const y=iy+34+j*26,hit=cur>=5&&(t==='run'||t==='park');
      rrect(g,ix+8,y,144,22,5,hit?TC('#ecf7f1'):TC('#fff'),hit?css('--green'):css('--faint'),hit?1.6:1);
      text(g,t,ix+16,y+11,css('--ink'),'left',11.5,hit);text(g,'→ ['+p+']',ix+146,y+11,css('--muted'),'right',11.5);});
    if(cur>=5)text(g,'∪ → [Doc1, Doc2, Doc3]',ix+80,iy+268,css('--green'),'center',11.5,true);
    g.globalAlpha=1;
    bx('q','🔎 Search query',cur>=3?[['"running in park"',css('--ink'),20,true]]:[],3,3);
    bx('an2','⚙️ Analysis (y hệt)',cur>=4?[['→ [run, park]',css('--ink'),20,true],['lowercase, bỏ "in",',css('--muted')],['running → run',css('--muted')]]:[],4,4);
    bx('bm','📊 BM25',cur>=6?[['Doc1  4.8'],['Doc2  3.8'],['Doc3  2.1']]:[],6,6);
    bx('res','✅ Results',cur>=7?[['1. Doc1 🏆',css('--green'),20,true],['2. Doc2'],['3. Doc3']]:[],7,7);
    LINKS.forEach(([a,b,s,sa,sb])=>{const A=ctr(a,sa),Bp=ctr(b,sb);const v=sb==='t';const pA=v?[A[0],A[1]+2]:[A[0]+2,A[1]],pB=v?[Bp[0],Bp[1]-3]:[Bp[0]-3,Bp[1]];
      const act=cur===s,c=cur>=s?(act?css('--accent'):css('--muted')):css('--line');arrow(g,pA,pB,c,act?2:1.2);
      if(act){const f=(T*.9)%1;circle(g,lerpP(pA,pB,f),5,null,css('--orange'));}});
  };
  player(box,STEPS.length,k=>{cur=k;T=0;draw();return STEPS[k];},2000);
  animLoop(box,dt=>{T+=dt;draw();});
})();

/* ==========================================================
   3. Text analysis: từng khâu của analyzer
   ========================================================== */
(()=>{
  const box=$('w_analyze');
  const STOP=new Set('a an and are as at be but by for if in into is it no not of on or such that the their then there these they this to was will with i'.split(' '));
  const stem=w=>{if(w.length<=3||/(ss|us|is)$/.test(w))return w;if(/ies$/.test(w))return w.slice(0,-3)+'y';
    const m=w.match(/^(.+?)(ing|ed)$/);if(m&&m[1].length>=2&&/[aeiouy]/.test(m[1])){let s=m[1];
      if(/([b-df-hj-np-tv-z])\1$/i.test(s)&&!/(ll|ss|zz)$/i.test(s))s=s.slice(0,-1);else if(/(at|bl|iz|v)$/i.test(s))s+='e';return s;}
    if(/s$/.test(w))return w.slice(0,-1);return w;};
  const fold=w=>w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D');
  const ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';
  const inp=el('input',{type:'text',value:'I love running in the park',className:'btn'},ctl);inp.style.flex='1';inp.style.minWidth='240px';inp.style.fontWeight='400';
  const pre=el('div',{className:'controls'},box);
  ['I love running in the park','The RUNNING Shoes are the best','Phở bò Hà Nội ngon nhất','Café Đà Lạt <b>mở cửa</b> sớm'].forEach(s=>{const b=el('button',{className:'btn',textContent:s.replace(/<\/?b>/g,'')},pre);b.style.fontWeight='400';b.style.fontSize='13px';b.onclick=()=>{inp.value=s;up();};});
  const opt=el('div',{className:'controls'},box);
  const F={html:true,lower:true,stop:true,stem:true,fold:false};
  [['html','html_strip'],['lower','lowercase'],['stop','stop words'],['stem','stemming'],['fold','asciifolding']].forEach(([k,l])=>{const c=check(opt,l,v=>{F[k]=v;up();});c.checked=F[k];});
  const rows=el('div',{},box);rows.style.marginTop='12px';
  const cap=el('div',{className:'readout'},box);
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const row=(label,on,html)=>`<div class="lbl" style="margin-top:8px">${label}${on?'':' · <i>tắt</i>'}</div><div class="acc" style="margin-top:2px">${html||'<span>(trống)</span>'}</div>`;
  const chips=(arr,prev)=>arr.map((t,i)=>t===null?`<span><s>${esc(prev[i])}</s></span>`:`<span class="${prev&&prev[i]!==t?'got':''}">${esc(t)}</span>`).join('');
  function up(){
    let s=inp.value;const s0=s;if(F.html)s=s.replace(/<[^>]*>/g,' ');
    let out=row('① Character filter: html_strip',F.html,`<span>${esc(s.trim())}</span>`);
    let tk=s.match(/[\p{L}\p{N}]+/gu)||[];out+=row('② Tokenizer: standard (cắt theo khoảng trắng, dấu câu)',true,chips(tk));
    const stage=(label,on,fn)=>{const nx=on?tk.map(fn):tk.slice();out+=row(label,on,chips(nx,tk));tk=nx.filter(x=>x!==null);};
    stage('③ Token filter: lowercase',F.lower,w=>w.toLowerCase());
    stage('④ Token filter: stop words',F.stop,w=>STOP.has(w.toLowerCase())?null:w);
    stage('⑤ Token filter: stemming',F.stem,stem);
    stage('⑥ Token filter: asciifolding',F.fold,fold);
    rows.innerHTML=out;
    cap.innerHTML=`Kết quả cuối: <b>[${tk.map(esc).join(', ')}]</b> · ${tk.length} token. Chip <span class="acc" style="display:inline-flex;margin:0"><span class="got">xanh</span></span> là token vừa bị khâu đó đổi; chữ gạch là token bị bỏ.`+
      (/[^\x00-\x7f]/.test(s0)&&!F.fold?' Câu có dấu: thử bật <b>asciifolding</b> để "phở" và "pho" thành một.':'');
  }
  inp.oninput=up;
  up();
})();

/* ==========================================================
   4. Inverted index: thêm document, tra term
   ========================================================== */
(()=>{
  const box=$('w_index');
  const STOP=new Set('a an and are as at be but by for if in into is it no not of on or such that the their then there these they this to was will with i'.split(' '));
  const stem=w=>{if(w.length<=3||/(ss|us|is)$/.test(w))return w;if(/ies$/.test(w))return w.slice(0,-3)+'y';
    const m=w.match(/^(.+?)(ing|ed)$/);if(m&&m[1].length>=2&&/[aeiouy]/.test(m[1])){let s=m[1];
      if(/([b-df-hj-np-tv-z])\1$/.test(s)&&!/(ll|ss|zz)$/.test(s))s=s.slice(0,-1);else if(/(at|bl|iz|v)$/.test(s))s+='e';return s;}
    if(/s$/.test(w))return w.slice(0,-1);return w;};
  const term=w=>{w=w.toLowerCase();return STOP.has(w)?null:stem(w);};
  const ALL=['I love running in the park','Running shoes for beginners','A quiet park near the lake','Dogs run in the park every morning','The best running tips','Park opening hours and parking'];
  let n=3,sel='run';
  const ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';ctl.style.marginBottom='12px';
  const add=el('button',{className:'btn primary',textContent:'＋ Thêm doc'},ctl), rs=el('button',{className:'btn',textContent:'↺ Làm lại'},ctl);
  const wrap=el('div',{className:'dgrid'},box),L=el('div',{},wrap),R=el('div',{},wrap),cap=el('div',{className:'readout'},box);
  add.onclick=()=>{if(n<ALL.length){n++;render(ALL[n-1]);}};rs.onclick=()=>{n=3;sel='run';render();};
  function render(newDoc){
    const idx={};ALL.slice(0,n).forEach((d,i)=>(d.match(/[\p{L}\p{N}]+/gu)||[]).forEach(w=>{const t=term(w);if(!t)return;(idx[t]=idx[t]||{})[i+1]=(idx[t][i+1]||0)+1;}));
    const terms=Object.keys(idx).sort();if(!idx[sel])sel=terms[0];
    L.innerHTML='<div class="lbl">📄 Documents</div>';
    ALL.slice(0,n).forEach((d,i)=>{const on=idx[sel]&&idx[sel][i+1];
      el('div',{className:'doc'+(on?' on':''),innerHTML:`<b>Doc${i+1}</b>  `+d.replace(/[\p{L}\p{N}]+/gu,w=>term(w)===sel?`<b>${w}</b>`:w)},L);});
    R.innerHTML='<div class="lbl">📖 Dictionary → 📑 Posting list</div>';
    const tb=el('table',{className:'mini'},R);tb.innerHTML='<tr><th>term</th><th>doc (số lần)</th></tr>';
    terms.forEach(t=>{const tr=el('tr',{className:t===sel?'on':''},tb);tr.style.cursor='pointer';
      const isNew=newDoc&&idx[t][n]!==undefined;
      tr.innerHTML=`<td><b>${t}</b>${isNew?' <span style="color:var(--green)">●</span>':''}</td><td>[${Object.entries(idx[t]).map(([d,c])=>'Doc'+d+(c>1?' ×'+c:'')).join(', ')}]</td>`;
      tr.onclick=()=>{sel=t;render();};});
    const pl=Object.keys(idx[sel]).map(d=>'Doc'+d);
    cap.innerHTML=(newDoc?`Vừa index <b>Doc${n}</b>: "${newDoc}". Các term có chấm xanh vừa được cập nhật posting list. `:'')+
      `Tra <b>${sel}</b> → <b>[${pl.join(', ')}]</b>. ${n} doc, ${terms.length} term trong dictionary.`+(n>=ALL.length?' (Hết doc mẫu.)':'');
    add.disabled=n>=ALL.length;
  }
  render();
})();

/* ==========================================================
   5. Query analysis & lookup: cùng analyzer hay lệch
   ========================================================== */
(()=>{
  const box=$('w_lookup');
  const STOP=new Set('a an and are as at be but by for if in into is it no not of on or such that the their then there these they this to was will with i'.split(' '));
  const stem=w=>{if(w.length<=3||/(ss|us|is)$/.test(w))return w;if(/ies$/.test(w))return w.slice(0,-3)+'y';
    const m=w.match(/^(.+?)(ing|ed)$/);if(m&&m[1].length>=2&&/[aeiouy]/.test(m[1])){let s=m[1];
      if(/([b-df-hj-np-tv-z])\1$/.test(s)&&!/(ll|ss|zz)$/.test(s))s=s.slice(0,-1);else if(/(at|bl|iz|v)$/.test(s))s+='e';return s;}
    if(/s$/.test(w))return w.slice(0,-1);return w;};
  const full=s=>(s.match(/[\p{L}\p{N}]+/gu)||[]).map(w=>w.toLowerCase()).filter(w=>!STOP.has(w)).map(stem);
  const raw=s=>s.split(/\s+/).filter(Boolean);
  const DOCS=['I love running in the park','Running shoes for beginners','A quiet park near the lake'];
  const IDX={};DOCS.forEach((d,i)=>full(d).forEach(t=>{(IDX[t]=IDX[t]||new Set()).add(i);}));
  const TERMS=Object.keys(IDX).sort();
  let same=true,and=false;
  const ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';ctl.style.marginBottom='10px';
  const lab=el('label',{},ctl);el('span',{textContent:'Query:'},lab);
  const inp=el('input',{type:'text',value:'Running in PARK',className:'btn'},lab);inp.style.fontWeight='400';inp.style.width='200px';
  seg(ctl,[[1,'✅ Cùng analyzer'],[0,'❌ Lệch (chỉ cắt khoảng trắng)']],1,v=>{same=!!v;draw();});
  seg(ctl,[[0,'OR'],[1,'AND']],0,v=>{and=!!v;draw();});
  const W=760,H=330,[cv,g]=makeCanvas(box,W,H),cap=el('div',{className:'readout'},box);
  inp.oninput=()=>draw();
  function draw(){g.clear();
    const toks=(same?full(inp.value):raw(inp.value)).slice(0,7);
    rrect(g,16,14,200,40,9,TC('#fff7ef'),css('--orange'),1.3);text(g,'🔎 "'+inp.value.slice(0,24)+'"',26,34,css('--ink'),'left',12,true);
    text(g,same?'⚙️ lowercase · stop · stem':'⚙️ không lowercase, không stem',16,72,same?css('--green'):css('--red'),'left',11.5,true);
    text(g,'📖 Dictionary (index đã phân tích đầy đủ)',290,24,css('--muted'),'left',11.5,true);
    const rowY=j=>44+j*34;
    TERMS.forEach((t,j)=>{const hit=toks.includes(t),y=rowY(j);
      rrect(g,290,y,230,28,7,hit?TC('#ecf7f1'):TC('#fff'),hit?css('--green'):css('--faint'),hit?1.6:1);
      text(g,t,302,y+14,css('--ink'),'left',12,hit);text(g,'→ ['+[...IDX[t]].map(i=>'Doc'+(i+1)).join(', ')+']',510,y+14,css('--muted'),'right',11.5);});
    const sets=[];
    toks.forEach((t,i)=>{const y=96+i*32,hit=!!IDX[t];
      rrect(g,16,y,150,26,13,hit?TC('#ecf7f1'):TC('#fdeeee'),hit?css('--green'):css('--red'),1.4);
      text(g,t.length>18?t.slice(0,17)+'…':t,28,y+13,css('--ink'),'left',12,true);
      if(hit){sets.push(IDX[t]);bezPath(g,[168,y+13],[288,rowY(TERMS.indexOf(t))+14],css('--green'),1.6);}
      else text(g,'✗ không có',174,y+13,css('--red'),'left',11.5,true);});
    if(!toks.length)text(g,'(không có token)',16,110,css('--muted'),'left',12);
    let res=new Set();
    if(and){res=toks.length&&toks.every(t=>IDX[t])?new Set([0,1,2].filter(d=>toks.every(t=>IDX[t].has(d)))):new Set();}
    else sets.forEach(s=>s.forEach(d=>res.add(d)));
    text(g,'🔗 Gộp '+(and?'AND (∩)':'OR (∪)'),560,24,css('--muted'),'left',11.5,true);
    DOCS.forEach((d,i)=>{const y=44+i*74,on=res.has(i),m=toks.filter(t=>IDX[t]&&IDX[t].has(i));
      rrect(g,560,y,184,62,9,on?TC('#ecf7f1'):TC('#fbfaf7'),on?css('--green'):css('--faint'),on?1.6:1);
      text(g,(on?'✅ ':'· ')+'Doc'+(i+1),572,y+16,on?css('--green'):css('--muted'),'left',12,true);
      text(g,d.length>27?d.slice(0,26)+'…':d,572,y+36,css('--ink'),'left',11);
      if(m.length)text(g,'khớp: '+m.join(', '),572,y+52,css('--muted'),'left',11);});
    text(g,'Kết quả: '+res.size+' doc',560,280,res.size?css('--green'):css('--red'),'left',15,true);
    const miss=toks.filter(t=>!IDX[t]);
    setHTML(cap,same?`Query → <b>[${toks.join(', ')}]</b>, cùng chuẩn với index nên gặp nhau trong dictionary. ${and?'AND: doc phải có <b>mọi</b> token.':'OR: doc có <b>ít nhất một</b> token là được (mặc định của <code>match</code>).'} Ra <b>${res.size}</b> doc.`
      :`Query không qua analyzer: token <b>[${toks.join(', ')}]</b>. ${miss.length?'<b>'+miss.join(', ')+'</b> không có trong dictionary (index chỉ có dạng thường, đã stem như <code>run</code>, <code>park</code>).':''} Ra <b>${res.size}</b> doc dù dữ liệu có sẵn.`);
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   6. BM25: kéo tham số, xem thứ hạng
   ========================================================== */
(()=>{
  const box=$('w_bm25');
  const ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';ctl.style.marginBottom='10px';
  const k1=slider(ctl,'k1',0,3,.1,1.2,v=>v.toFixed(1)), b=slider(ctl,'b',0,1,.05,.75,v=>v.toFixed(2));
  const dr=slider(ctl,'df(run)',1,99,1,10,v=>v+'/100'), dp=slider(ctl,'df(park)',1,99,1,20,v=>v+'/100');
  const rs=el('button',{className:'btn',textContent:'↺ Mặc định'},ctl);
  rs.onclick=()=>{[[k1,1.2],[b,.75],[dr,10],[dp,20]].forEach(([r,v])=>{r.value=v;r.upd();});};
  const W=760,H=300,[cv,g]=makeCanvas(box,W,H),cap=el('div',{className:'readout'},box);
  const N=100,AVG=12;
  const D=[{n:'Doc1',d:'love · run · park',tf:{run:1,park:1},len:6},{n:'Doc2',d:'run ×3',tf:{run:3,park:0},len:8},
    {n:'Doc3',d:'park',tf:{run:0,park:1},len:5},{n:'Doc4',d:'run ×2 · park',tf:{run:2,park:1},len:60}];
  D.forEach((d,i)=>{d.y=60+i*56;});
  let scale=40;
  const idf=df=>Math.log(1+(N-df+.5)/(df+.5));
  function calc(){const K=+k1.value,B=+b.value,I={run:idf(+dr.value),park:idf(+dp.value)};
    D.forEach(d=>{d.p={};['run','park'].forEach(t=>{const f=d.tf[t];d.p[t]=f?I[t]*f*(K+1)/(f+K*(1-B+B*d.len/AVG)):0;});d.s=d.p.run+d.p.park;});
    const ord=D.slice().sort((a,c)=>c.s-a.s);ord.forEach((d,i)=>{d.rank=i;});return I;}
  animLoop(box,dt=>{const I=calc();const mx=Math.max(...D.map(d=>d.s),.5);scale=lerp(scale,430/mx,Math.min(1,dt*6));
    g.clear();
    text(g,'IDF(run) = '+I.run.toFixed(2),16,18,css('--k0'),'left',12.5,true);text(g,'IDF(park) = '+I.park.toFixed(2),170,18,css('--k1'),'left',12.5,true);
    text(g,'avgLen = '+AVG+' term · N = '+N+' doc',W-16,18,css('--muted'),'right',12);
    D.forEach(d=>{const ty=50+d.rank*58;d.y=lerp(d.y,ty,Math.min(1,dt*8));const y=d.y;
      rrect(g,16,y,728,50,10,d.rank===0?TC('#ecf7f1'):TC('#fbfaf7'),d.rank===0?css('--green'):css('--faint'),1.2);
      text(g,'#'+(d.rank+1),36,y+25,d.rank===0?css('--green'):css('--muted'),'center',15,true);
      text(g,d.n,60,y+17,css('--ink'),'left',13,true);text(g,d.d,60,y+35,css('--muted'),'left',11);
      text(g,d.len+' term'+(d.len>AVG*2?' (dài)':''),222,y+25,d.len>AVG*2?css('--red'):css('--muted'),'right',11);
      const x0=234,w1=d.p.run*scale,w2=d.p.park*scale;
      rrect(g,x0,y+14,Math.max(0,w1),22,4,css('--k0'));rrect(g,x0+w1,y+14,Math.max(0,w2),22,4,css('--k1'));
      text(g,d.s.toFixed(2),x0+w1+w2+8,y+25,css('--ink'),'left',13,true);});
    setHTML(cap,`Thứ hạng: <b>${D.slice().sort((a,c)=>c.s-a.s).map(d=>d.n).join(' › ')}</b>. `+
      `Thử: kéo <b>df(run)</b> lên cao (run thành từ phổ biến) để Doc3 vượt Doc2; kéo <b>b</b> về 0 để thôi phạt bài dài, Doc4 sẽ lên; kéo <b>k1</b> về 0 thì số lần xuất hiện không còn ý nghĩa.`);
  });
})();

/* ==========================================================
   7. text vs keyword, match vs term
   ========================================================== */
(()=>{
  const box=$('w_kw');
  const STOP=new Set('a an and are as at be but by for if in into is it no not of on or such that the their then there these they this to was will with i'.split(' '));
  const stem=w=>{if(w.length<=3||/(ss|us|is)$/.test(w))return w;if(/ies$/.test(w))return w.slice(0,-3)+'y';
    const m=w.match(/^(.+?)(ing|ed)$/);if(m&&m[1].length>=2&&/[aeiouy]/.test(m[1])){let s=m[1];
      if(/([b-df-hj-np-tv-z])\1$/.test(s)&&!/(ll|ss|zz)$/.test(s))s=s.slice(0,-1);else if(/(at|bl|iz|v)$/.test(s))s+='e';return s;}
    if(/s$/.test(w))return w.slice(0,-1);return w;};
  const fold=w=>w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
  const an=s=>(s.match(/[\p{L}\p{N}]+/gu)||[]).map(w=>w.toLowerCase()).filter(w=>!STOP.has(w)).map(stem).map(fold);
  let type='text',q='match';
  const ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';
  const sl=el('label',{},ctl);el('span',{textContent:'Giá trị lưu:'},sl);
  const sel=el('select',{},sl);['Running Shoes','Phở Bò Hà Nội','PAID'].forEach(v=>el('option',{value:v,textContent:v},sel));
  seg(ctl,[['text','📝 text'],['keyword','🏷️ keyword']],'text',v=>{type=v;up();});
  const c2=el('div',{className:'controls'},box);
  seg(c2,[['match','match'],['term','term']],'match',v=>{q=v;up();});
  const lab=el('label',{},c2);el('span',{textContent:'Query:'},lab);
  const inp=el('input',{type:'text',value:'running shoe',className:'btn'},lab);inp.style.fontWeight='400';inp.style.width='200px';
  const pre=el('div',{className:'controls'},box);
  const PRE={'Running Shoes':['running shoe','Running Shoes','run','shoes'],'Phở Bò Hà Nội':['pho bo','Phở Bò Hà Nội','hà nội'],'PAID':['paid','PAID']};
  const out=el('div',{},box);out.style.marginTop='12px';const cap=el('div',{className:'readout'},box);
  sel.onchange=()=>{inp.value=PRE[sel.value][0];up();};inp.oninput=()=>up();
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  function up(){
    pre.innerHTML='';el('span',{className:'muted small',textContent:'Thử nhanh:'},pre);
    PRE[sel.value].forEach(s=>{const bt=el('button',{className:'btn',textContent:s},pre);bt.style.fontWeight='400';bt.style.fontSize='13px';bt.onclick=()=>{inp.value=s;up();};});
    const v=sel.value,stored=type==='text'?an(v):[v];
    const looked=q==='match'?(type==='text'?an(inp.value):[inp.value]):[inp.value];
    const hits=looked.filter(t=>stored.includes(t)),ok=hits.length>0;
    out.innerHTML=`<div class="lbl">Term được lưu trong index (${type==='text'?'qua analyzer':'nguyên chuỗi'})</div><div class="acc">${stored.map(t=>`<span class="${hits.includes(t)?'got':''}">${esc(t)}</span>`).join('')}</div>`+
      `<div class="lbl" style="margin-top:10px">Term được tra (${q==='match'?(type==='text'?'match: query qua cùng analyzer':'match trên keyword: giữ nguyên'):'term: KHÔNG phân tích query'})</div><div class="acc">${looked.map(t=>`<span class="${hits.includes(t)?'got':''}">${esc(t)}</span>`).join('')||'<span>(trống)</span>'}</div>`;
    let why='';
    if(type==='text'&&q==='match')why='Hai bên cùng qua analyzer nên gặp nhau dù khác hoa thường, số ít/nhiều, dấu. Đây là cách đúng cho full-text.';
    else if(type==='text'&&q==='term')why=ok?'Khớp vì bạn gõ đúng y một token đã được phân tích. Hên thôi: <code>term</code> trên field <code>text</code> là lỗi kinh điển.':'<code>term</code> tra nguyên chuỗi, còn index chỉ chứa token đã lowercase/stem. Lỗi kinh điển: dùng <code>term</code> trên field <code>text</code>.';
    else if(type==='keyword'&&q==='term')why=ok?'Khớp <b>chính xác</b> từng ký tự. Đây là cách đúng cho status, email, tag: đặt trong <code>filter</code>.':'<code>keyword</code> phân biệt từng ký tự, hoa thường, dấu. Phải gõ đúng y nguyên.';
    else why='<code>match</code> trên <code>keyword</code> dùng analyzer của field (không phân tích gì), nên cũng phải đúng y nguyên chuỗi.';
    cap.innerHTML=(ok?'✅ <b>Khớp.</b> ':'❌ <b>Không khớp.</b> ')+why;
  }
  up();
})();

/* ==========================================================
   8. Shard, replica, node chết
   ========================================================== */
(()=>{
  const box=$('w_shard');
  const ctl=el('div',{className:'controls'},box);ctl.style.marginTop='0';ctl.style.marginBottom='10px';
  let rep=1;const dead=[false,false,false];
  el('span',{className:'muted small',textContent:'number_of_replicas:'},ctl);
  seg(ctl,[[0,'0'],[1,'1']],1,v=>{rep=v;draw();});
  const rv=el('button',{className:'btn',textContent:'↺ Hồi sinh mọi node'},ctl);rv.onclick=()=>{dead.fill(false);draw();};
  const W=760,H=300,[cv,g]=makeCanvas(box,W,H),cap=el('div',{className:'readout'},box);cv.style.cursor='pointer';
  const NX=i=>16+i*246, NY=56, NW=236, NH=170;
  cv.addEventListener('click',e=>{const [x,y]=cv.pos(e);for(let i=0;i<3;i++)if(x>NX(i)&&x<NX(i)+NW&&y>NY&&y<NY+NH){dead[i]=!dead[i];draw();}});
  function draw(){g.clear();
    const S=[0,1,2].map(s=>{const copies=[{node:s,role:'P'}];if(rep)copies.push({node:(s+1)%3,role:'R'});
      const alive=copies.filter(c=>!dead[c.node]);const prim=alive.find(c=>c.role==='P')||alive[0];
      return {s,copies,alive,prim,promoted:prim&&prim.role==='R',lost:!alive.length,missing:copies.length-alive.length};});
    const red=S.some(x=>x.lost),yellow=!red&&S.some(x=>x.missing>0),st=red?'red':yellow?'yellow':'green';
    const sc=st==='red'?css('--red'):st==='yellow'?css('--gold'):css('--green');
    rrect(g,16,10,200,32,16,st==='red'?TC('#fdeeee'):st==='yellow'?TC('#fff7ef'):TC('#ecf7f1'),sc,1.6);
    circle(g,[36,26],7,null,sc);text(g,'Cluster: '+st,52,26,css('--ink'),'left',13,true);
    text(g,'index "articles": 3 primary shard · '+rep+' replica',W-16,26,css('--muted'),'right',12);
    for(let i=0;i<3;i++){const x=NX(i),d=dead[i];
      rrect(g,x,NY,NW,NH,12,d?TC('#f1efea'):TC('#fbfaf7'),d?css('--red'):css('--line'),d?1.6:1.2,d?[5,4]:null);
      text(g,(d?'💀 ':'🖥️ ')+'Node '+(i+1),x+14,NY+20,d?css('--red'):css('--ink'),'left',13,true);
      if(d)text(g,'(bấm để hồi sinh)',x+NW-12,NY+20,css('--muted'),'right',11);
      let k=0;
      S.forEach(sh=>sh.copies.forEach(c=>{if(c.node!==i)return;const y=NY+40+k*58;k++;
        const isP=sh.prim===c, label=d?(c.role+sh.s):(isP?'P'+sh.s:'R'+sh.s);
        g.globalAlpha=d?.3:1;
        rrect(g,x+14,y,NW-28,48,9,isP&&!d?K(sh.s):TC('#fff'),K(sh.s),2,c.role==='R'&&!isP?[5,3]:null);
        text(g,label,x+30,y+24,isP&&!d?TC('#fff'):K(sh.s),'left',15,true);
        text(g,d?'mất cùng node':isP?(sh.promoted?'primary ↑ thăng cấp':'primary · ghi + đọc'):'replica · bản sao',x+70,y+24,isP&&!d?TC('#fff'):css('--muted'),'left',11.5,isP&&!d);
        g.globalAlpha=1;}));}
    const un=[];S.forEach(sh=>{if(sh.lost)un.push(['P'+sh.s+' (mất hết bản sao)',css('--red')]);else for(let m=0;m<sh.missing;m++)un.push(['R'+sh.s+' chưa có chỗ',css('--gold')]);});
    text(g,'Unassigned:',16,252,css('--muted'),'left',12,true);
    if(!un.length)text(g,'không có',100,252,css('--green'),'left',12);
    un.forEach(([s,c],j)=>{const x=100+j*170;rrect(g,x,240,160,24,6,TC('#fff'),c,1.4,[4,3]);text(g,s,x+80,252,c,'center',11.5,true);});
    text(g,'Doc vào shard nào: shard = hash(_id) % 3',16,284,css('--muted'),'left',11.5);
    const nd=dead.filter(Boolean).length;
    setHTML(cap,st==='green'?(nd?'Node chết nhưng mọi shard và replica vẫn đủ chỗ? Không thể với 3 node; thử lại.':`Đủ mọi primary${rep?' và replica':''}: <b>green</b>. ${rep?'Mỗi replica nằm ở node <b>khác</b> primary của nó. Bấm vào một node để giết nó.':'Không có replica: bấm giết một node xem chuyện gì xảy ra.'}`)
      :st==='yellow'?'<b>yellow</b>: '+S.filter(x=>x.promoted).map(x=>`replica <b>R${x.s}</b> được thăng cấp thành primary`).join(', ')+'. Dữ liệu vẫn đủ, search và ghi vẫn chạy, nhưng tạm thiếu replica. Thật ra ES sẽ tạo lại replica trên node còn sống sau một lúc (mặc định chờ 1 phút).'
      :'<b>red</b>: '+S.filter(x=>x.lost).map(x=>'shard '+x.s).join(', ')+' mất mọi bản sao. Search chỉ trả kết quả một phần, ghi vào shard đó lỗi. '+(rep?'':'Đây là lý do production luôn để ít nhất 1 replica.'));
  }
  draw();RD.push(draw);
})();

/* ==========================================================
   9. Ghi: buffer, translog, refresh, flush, merge
   ========================================================== */
(()=>{
  const box=$('w_write'),W=760,H=320,[cv,g]=makeCanvas(box,W,H);
  const S=[
    {buf:[],tl:[],seg:[],del:[],sync:false,in:null},
    {buf:[1],tl:[1],seg:[],del:[],in:1},
    {buf:[1,2,3],tl:[1,2,3],seg:[],del:[],in:3},
    {buf:[],tl:[1,2,3],seg:[['seg_1',[1,2,3]]],del:[],ref:true},
    {buf:[4,5],tl:[1,2,3,4,5],seg:[['seg_1',[1,2,3]]],del:[2],in:5},
    {buf:[],tl:[1,2,3,4,5],seg:[['seg_1',[1,2,3]],['seg_2',[4,5]]],del:[2],ref:true},
    {buf:[],tl:[],seg:[['seg_1',[1,2,3]],['seg_2',[4,5]]],del:[2],sync:true},
    {buf:[],tl:[],seg:[['seg_3',[1,3,4,5]]],del:[],sync:true,merge:true}];
  const STEPS=[
    'Index trống. Ba vùng cần để ý: <b>in-memory buffer</b>, <b>translog</b> (file trên disk) và các <b>segment</b> (nơi search thật sự đọc).',
    '<code>POST _doc</code>: Doc1 vào <b>buffer</b> trong RAM và được ghi nối đuôi vào <b>translog</b>. ES trả OK. Nhưng <b>search chưa thấy</b> Doc1.',
    'Ghi thêm Doc2, Doc3. Vẫn nằm trong buffer, vẫn chưa search được.',
    '<b>Refresh</b> (mặc định mỗi ~1 giây): buffer được biến thành <b>segment mới</b> (seg_1) trong filesystem cache. Giờ search thấy cả 3. Segment này <b>bất biến</b>, không bao giờ bị sửa.',
    'Ghi Doc4, Doc5. <code>DELETE</code> Doc2: segment bất biến nên không xóa được, chỉ <b>đánh dấu đã xóa</b> (search sẽ bỏ qua).',
    'Refresh lần nữa → <b>seg_2</b>. Mỗi lần refresh sinh một segment nhỏ. Translog vẫn giữ mọi thao tác: nếu node sập lúc này, khởi động lại sẽ chạy lại translog.',
    '<b>Flush</b>: segment được <b>fsync</b> xuống disk (Lucene commit), dữ liệu bền rồi nên <b>translog được dọn</b>.',
    '<b>Merge</b> chạy nền: gộp seg_1 + seg_2 thành <b>seg_3</b>. Doc2 đã đánh dấu xóa bị bỏ hẳn ở đây. Ít segment hơn → search nhanh hơn.'];
  let cur=0,T=0;
  const pill=(x,y,d,st)=>{rrect(g,x,y,48,24,12,st==='del'?TC('#fdeeee'):st==='ok'?TC('#ecf7f1'):TC('#fff'),st==='del'?css('--red'):st==='ok'?css('--green'):K(d-1),1.5);
    text(g,'Doc'+d,x+24,y+12,st==='del'?css('--red'):css('--ink'),'center',11.5,true);if(st==='del')line(g,[x+6,y+12],[x+42,y+12],css('--red'),1.5);};
  const draw=()=>{g.clear();const s=S[cur];
    rrect(g,16,40,110,80,10,TC('#fff7ef'),css('--orange'),1.3);text(g,'📥 Client',71,62,css('--ink'),'center',12.5,true);
    text(g,s.in?'POST _doc':(cur===4?'DELETE':'·'),71,90,css('--muted'),'center',11.5);
    const act=s.in!=null;
    rrect(g,170,24,240,112,12,act?TC('#eef4fc'):TC('#fbfaf7'),act?css('--accent'):css('--line'),act?2:1.2);
    text(g,'🧠 In-memory buffer (RAM)',182,42,css('--ink'),'left',12.5,true);text(g,'⚠ doc ở đây chưa search được',182,118,css('--red'),'left',11);
    s.buf.forEach((d,i)=>pill(182+i*54,70,d,''));
    rrect(g,170,170,240,112,12,s.tl.length?TC('#fbfaf7'):TC('#fbfaf7'),css('--line'),1.2);
    text(g,'📜 Translog (disk, ghi nối đuôi)',182,188,css('--ink'),'left',12.5,true);
    s.tl.forEach((d,i)=>pill(182+(i%4)*54,212+Math.floor(i/4)*32,d,''));
    if(!s.tl.length&&cur>=6)text(g,'đã dọn sau flush',290,232,css('--green'),'center',12,true);
    if(act){const f=(T*1.2)%1;arrow(g,[126,80],[168,80],css('--accent'),1.6);circle(g,lerpP([126,80],[168,80],f),4,null,css('--orange'));
      arrow(g,[126,96],[168,214],css('--muted'),1.2,[4,3]);}
    rrect(g,450,24,294,196,12,TC('#fbfaf7'),s.ref||s.merge?css('--green'):css('--line'),s.ref||s.merge?2:1.2);
    text(g,'🔎 Segments (search đọc ở đây)',462,42,css('--ink'),'left',12.5,true);
    s.seg.forEach(([n,ds],i)=>{const y=62+i*74,w=Math.max(130,ds.length*54+20);
      rrect(g,462,y,w,62,9,TC('#ecf7f1'),css('--green'),1.3);text(g,'🔒 '+n+(s.merge?' (merge)':''),472,y+14,css('--green'),'left',11.5,true);
      ds.forEach((d,j)=>pill(472+j*54,y+28,d,s.del.includes(d)?'del':'ok'));});
    if(!s.seg.length)text(g,'(chưa có segment nào)',597,120,css('--muted'),'center',12);
    if(s.ref){const f=(T*.8)%1;arrow(g,[410,80],[460,80],css('--green'),2);circle(g,lerpP([410,80],[460,80],f),5,null,css('--green'));text(g,'refresh',435,64,css('--green'),'center',11.5,true);}
    rrect(g,450,236,294,46,10,s.sync?TC('#ecf7f1'):TC('#fbfaf7'),s.sync?css('--green'):css('--line'),1.2);
    text(g,'💾 Disk: '+(s.sync?'segment đã fsync (bền)':'segment mới chỉ ở filesystem cache'),462,259,s.sync?css('--green'):css('--muted'),'left',11.5,s.sync);
    text(g,'search thấy: '+(s.seg.flatMap(x=>x[1]).filter(d=>!s.del.includes(d)).map(d=>'Doc'+d).join(', ')||'không có doc nào'),16,306,css('--ink'),'left',12,true);
  };
  player(box,STEPS.length,k=>{cur=k;T=0;draw();return STEPS[k];},2300);
  animLoop(box,dt=>{T+=dt;draw();});
})();

/* ==========================================================
   10. Query then fetch qua 3 shard
   ========================================================== */
(()=>{
  const box=$('w_qtf'),W=760,H=320,[cv,g]=makeCanvas(box,W,H);
  const SH=[[['D1',4.8],['D7',1.2],['D9',0.8]],[['D2',3.8],['D5',2.6],['D8',0.5]],[['D3',2.1],['D4',2.0],['D6',1.7]]];
  const TOP=['D1','D2','D5'];
  const STEPS=[
    'Client gửi <code>GET articles/_search</code> (query "run park", size 3) tới <b>một node bất kỳ</b>. Node đó làm <b>coordinator</b> cho request này.',
    '<b>Query phase</b>: coordinator gửi query tới <b>một bản</b> (primary hoặc replica) của <b>mọi</b> shard. Các shard chạy song song.',
    'Mỗi shard tra inverted index <b>của riêng nó</b>, chấm BM25, giữ top 3 cục bộ và trả về <b>chỉ ID + điểm</b>, chưa gửi nội dung.',
    'Coordinator gộp 9 ứng viên, sort theo <code>_score</code>, lấy top 3 toàn cục: <b>D1, D2, D5</b>.',
    '<b>Fetch phase</b>: chỉ hỏi lại shard 0 (D1) và shard 1 (D2, D5) để lấy <code>_source</code>. Shard 2 không có doc nào thắng nên không bị hỏi.',
    'Coordinator ghép kết quả và trả cho client: 3 doc, đã sort theo <code>_score</code>.'];
  let cur=0,T=0;
  const SX=470,SY=i=>14+i*102;
  const draw=()=>{g.clear();
    rrect(g,16,128,88,56,10,TC('#fff7ef'),css('--orange'),1.3);text(g,'👤 Client',60,156,css('--ink'),'center',12.5,true);
    rrect(g,150,96,200,128,12,cur===3?TC('#eef4fc'):TC('#fbfaf7'),cur===3?css('--accent'):css('--line'),cur===3?2:1.2);
    text(g,'🧭 Coordinator node',162,114,css('--ink'),'left',12.5,true);
    if(cur>=3){TOP.forEach((d,j)=>{const sc=[4.8,3.8,2.6][j];rrect(g,162,130+j*28,176,22,6,TC('#ecf7f1'),css('--green'),1.2);text(g,(j+1)+'. '+d+'  '+sc.toFixed(1)+(cur>=5?'  + _source':''),172,141+j*28,css('--ink'),'left',11.5,true);});}
    else if(cur===2)text(g,'nhận 9 cặp (ID, điểm)…',162,150,css('--muted'),'left',11.5);
    SH.forEach((L,i)=>{const y=SY(i),fetched=cur>=4&&L.some(d=>TOP.includes(d[0]));
      rrect(g,SX,y,274,88,12,TC('#fbfaf7'),fetched&&cur===4?css('--accent'):css('--line'),fetched&&cur===4?2:1.2);
      text(g,'📦 Shard '+i,SX+12,y+16,K(i),'left',12.5,true);
      L.forEach(([d,s],j)=>{const win=cur>=3&&TOP.includes(d),lo=cur===2;
        rrect(g,SX+12+j*86,y+34,78,40,8,win?TC('#ecf7f1'):lo?TC('#eef4fc'):TC('#fff'),win?css('--green'):lo?css('--accent'):css('--faint'),1.2);
        text(g,d,SX+51+j*86,y+48,css('--ink'),'center',12,true);text(g,cur>=2?s.toFixed(1):'…',SX+51+j*86,y+64,css('--muted'),'center',11);});
      const a=[350,160],b=[SX-2,y+44],f=(T*.9)%1;
      if(cur===1){arrow(g,a,b,css('--accent'),1.6);circle(g,lerpP(a,b,f),4,null,css('--orange'));}
      if(cur===2){arrow(g,b,a,css('--accent'),1.6);circle(g,lerpP(b,a,f),4,null,css('--accent'));}
      if(cur===4){if(fetched){arrow(g,a,b,css('--green'),1.8);circle(g,lerpP(b,a,f),4,null,css('--green'));}else text(g,'không bị hỏi',SX+262,y+16,css('--muted'),'right',11);}
    });
    const ca=[104,156],cb=[148,156],f=(T*.9)%1;
    if(cur===0){arrow(g,ca,cb,css('--accent'),1.8);circle(g,lerpP(ca,cb,f),4,null,css('--orange'));}
    if(cur===5){arrow(g,cb,ca,css('--green'),1.8);circle(g,lerpP(cb,ca,f),4,null,css('--green'));}
    text(g,cur<=3?'Pha 1: QUERY (ID + điểm)':'Pha 2: FETCH (_source)',16,24,cur<=3?css('--accent'):css('--green'),'left',13,true);
    text(g,'Mỗi shard trả về from + size kết quả',16,296,css('--muted'),'left',11.5);
  };
  player(box,STEPS.length,k=>{cur=k;T=0;draw();return STEPS[k];},2200);
  animLoop(box,dt=>{T+=dt;draw();});
})();

})();
