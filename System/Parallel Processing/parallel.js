/* ==========================================================
   Parallel Processing: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, el, FONT, rgba, makeCanvas, line, circle, text, rrect, arrow,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* dòng thời gian ở mục 0 Lịch sử */
Notes.timeline("w-history", { os: ["var(--c4)", 56, "phần cứng và hệ điều hành"], idea: ["var(--c1)", 92, "lý thuyết và ngôn ngữ khác"], py: ["var(--c2)", 128, "Python"] }, [
  ["1961", "os", "CTSS: chia sẻ thời gian", "Hệ CTSS ở MIT cho nhiều người dùng chung một CPU: hệ điều hành chuyển qua lại giữa các chương trình rất nhanh, ai cũng tưởng máy đang chạy riêng cho mình. Đây là concurrency mà không có parallelism: vẫn chỉ một CPU."],
  ["1965", "idea", "Dijkstra và semaphore", "Edsger Dijkstra viết “Cooperating Sequential Processes”, đặt ra bài toán loại trừ lẫn nhau và công cụ semaphore. Lock, Semaphore trong Python ngày nay đều là hậu duệ của ý tưởng này."],
  ["1971", "os", "Unix và fork()", "Unix coi mỗi chương trình đang chạy là một process có bộ nhớ riêng, tạo process con bằng fork(). ProcessPoolExecutor trên Linux vẫn dùng đúng cơ chế này."],
  ["1974", "idea", "Hoare và monitor", "Tony Hoare (cùng Per Brinch Hansen) đề xuất monitor: dữ liệu chung chỉ được sửa bên trong một vùng có khoá. Đây là nền của synchronized trong Java và threading.Condition trong Python."],
  ["1978", "idea", "CSP: giao tiếp bằng thông điệp", "Hoare công bố Communicating Sequential Processes: các tiến trình không chia sẻ bộ nhớ mà gửi thông điệp cho nhau. Go lấy ý tưởng này làm goroutine và channel."],
  ["~1992", "py", "Python có thread, kèm GIL", "Guido van Rossum thêm hỗ trợ thread cho Python cùng một khoá toàn cục (GIL) để trình thông dịch đơn giản và an toàn. Lúc đó máy tính cá nhân chỉ có một CPU nên GIL gần như không tốn gì."],
  ["1995", "os", "POSIX threads", "Chuẩn pthreads (IEEE 1003.1c) thống nhất cách tạo thread trên các hệ Unix. Thread của Python trên Linux và macOS là pthread thật do hệ điều hành điều phối."],
  ["2005", "os", "CPU nhiều nhân lên máy bàn", "Intel và AMD bán CPU hai nhân cho máy cá nhân. Herb Sutter viết “The Free Lunch Is Over”: xung nhịp hết tăng, muốn nhanh hơn thì phần mềm phải chạy song song. Từ đây GIL bắt đầu thành vấn đề."],
  ["2008", "py", "Python 2.6: multiprocessing", "Module multiprocessing (PEP 371) cho phép dùng nhiều process với API giống threading, là cách chính thức để vượt qua GIL khi tính toán."],
  ["2009", "idea", "Go và Node.js", "Go ra mắt với goroutine chạy song song trên nhiều nhân, không có GIL. Cùng năm, Node.js phổ biến mô hình một thread với event loop cho ứng dụng nhiều I/O."],
  ["2011", "py", "Python 3.2: concurrent.futures", "ThreadPoolExecutor và ProcessPoolExecutor (PEP 3148) gom thread và process về chung một API: submit, map, Future, as_completed."],
  ["2014", "py", "Python 3.4: asyncio", "Thư viện asyncio (PEP 3156) đưa event loop vào thư viện chuẩn. Ban đầu coroutine viết bằng yield from."],
  ["2015", "py", "Python 3.5: async / await", "PEP 492 thêm cú pháp async def và await, làm code bất đồng bộ đọc gần giống code tuần tự."],
  ["2023", "idea", "Java 21: virtual thread", "Java có thread ảo nhẹ như coroutine nhưng viết như code đồng bộ. Cùng năm, Python chấp nhận PEP 703: kế hoạch bỏ GIL theo từng bước."],
  ["2024", "py", "Python 3.13: bản không GIL thử nghiệm", "Lần đầu có bản build free-threaded chính thức (python3.13t), ở mức thử nghiệm."],
  ["2025", "py", "Python 3.14: free-threaded được hỗ trợ", "PEP 779 đưa bản không GIL lên mức được hỗ trợ chính thức, nhưng chưa phải mặc định. Python 3.14 cũng có InterpreterPoolExecutor: nhiều trình thông dịch con, mỗi cái một GIL, trong cùng một process."],
], 7);

/* ==========================================================
   Bộ mô phỏng lịch chạy (dùng chung cho các widget)
   tasks: [[['cpu',1],['io',2]], ...]
   K: số worker, S: số "ô CPU" (1 = GIL / 1 thread), mode: 'share' (chia thời gian) | 'fifo' (không giành quyền)
   ========================================================== */
function simulate(tasks,o){
  const dt=.01,K=o.K,S=o.S,mode=o.mode||'share',startup=o.startup||0,block=!!o.block;
  const n=tasks.length,st=tasks.map(()=>({seg:0,rem:0,w:-1,done:false,end:0})),rec=tasks.map(()=>[]);
  const workers=Array.from({length:K},()=>-1),queue=[...Array(n).keys()],fifo=[];
  const isCpu=i=>{const s=tasks[i][st[i].seg];return s[0]==='cpu'||(block&&s[0]==='io');};
  const take=w=>{if(!queue.length)return;const i=queue.shift();workers[w]=i;st[i].w=w;st[i].seg=0;st[i].rem=tasks[i][0][1];if(isCpu(i))fifo.push(i);};
  for(let w=0;w<K;w++)take(w);
  let t=0;
  while(st.some(s=>!s.done)&&t<120){
    const active=workers.filter(i=>i>=0),cpu=active.filter(isCpu);
    const rate={};
    if(t<startup){active.forEach(i=>rate[i]=-1);}
    else if(mode==='share'){const r=cpu.length?Math.min(1,S/cpu.length):1;cpu.forEach(i=>rate[i]=r);}
    else{fifo.filter(i=>cpu.includes(i)).forEach((i,k)=>rate[i]=k<S?1:0);}
    for(let i=0;i<n;i++){const s=st[i];
      if(s.done){rec[i].push(0);continue;}
      if(s.w<0){rec[i].push(1);continue;}                       // chờ tới lượt (chưa có worker)
      if(t<startup){rec[i].push(5);continue;}                   // process đang khởi động
      if(isCpu(i)){const r=rate[i]||0;rec[i].push(r>0?(tasks[i][s.seg][0]==='io'?6:2+(r<.99?.5:0)):4);s.rem-=r*dt;}
      else{rec[i].push(3);s.rem-=dt;}
      if(s.rem<=1e-9){const wasCpu=isCpu(i);if(wasCpu){const k=fifo.indexOf(i);if(k>=0)fifo.splice(k,1);}
        s.seg++;if(s.seg>=tasks[i].length){s.done=true;s.end=t+dt;workers[s.w]=-1;const w=s.w;s.w=-2;take(w);}
        else{s.rem=tasks[i][s.seg][1];if(isCpu(i))fifo.push(i);}}}
    t+=dt;}
  return {T:t,rec,dt,ends:st.map(s=>s.end)};
}
/* mã trạng thái: 0 xong · 1 chờ tới lượt · 2 CPU · 2.5 CPU chia sẻ · 3 chờ I/O · 4 chờ GIL/CPU · 5 khởi động · 6 blocking sleep (giữ thread) */
function drawLane(g,rec,dt,x0,y,h,scale,upto){
  const C={1:1,2:css('--k0'),2.5:1,3:1,4:css('--red'),5:css('--purple'),6:1};
  let i=0;const N=upto===undefined?rec.length:Math.min(rec.length,Math.round(upto/dt));
  while(i<N){const c=rec[i];let j=i;while(j<N&&rec[j]===c)j++;
    if(c&&C[c]){const x=x0+i*dt*scale,w=Math.max(1,(j-i)*dt*scale);
      if(c===3){rrect(g,x,y,w,h,2,rgba(css('--orange'),.25),css('--orange'),1);}
      else if(c===6){rrect(g,x,y,w,h,2,rgba(css('--red'),.25),css('--red'),1);for(let k=x+3;k<x+w;k+=6)line(g,[k,y+h-1],[Math.min(x+w,k+4),y+1],rgba(css('--red'),.6),1);}
      else if(c===1){rrect(g,x,y+h/2-1,w,2,1,TC('#d9d5cc'));}
      else if(c===2.5){rrect(g,x,y,w,h,2,rgba(css('--red'),.75));for(let k=x;k<x+w;k+=6)rrect(g,k,y,Math.min(3,x+w-k),h,0,css('--k0'));}
      else rrect(g,x,y,w,h,2,C[c]);}
    i=j;}
}
function axis(g,x0,x1,y,T,scale,unit){unit=unit||'s';line(g,[x0,y],[x1,y],css('--line'),1);const step=T>12?2:T>5?1:.5;
  for(let s=0;s<=T+1e-9;s+=step){const x=x0+s*scale;if(x>x1+1)break;line(g,[x,y],[x,y+4],css('--muted'),1);text(g,(Math.round(s*10)/10)+unit,x,y+13,css('--muted'),'center',10.5);}}
/* ô chú giải: c = mã trạng thái */
function legend(g,items,x0,y,gap){items.forEach(([l,c],j)=>{const x=x0+j*gap;
  if(c===3)rrect(g,x,y,14,12,2,rgba(css('--orange'),.25),css('--orange'));
  else if(c===6)rrect(g,x,y,14,12,2,rgba(css('--red'),.25),css('--red'));
  else rrect(g,x,y,14,12,2,c===2?css('--k0'):c===4?css('--red'):css('--purple'));
  text(g,l,x+20,y+6,css('--muted'),'left',11.5);});}

/* ==========================================================
   1. Concurrency vs Parallelism
   ========================================================== */
(()=>{
  const box=$('a_cp'),W=900,H=210,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const dish=[['cpu',1],['io',2],['cpu',1]],tasks=[dish,dish,dish];
  const M={seq:[{K:1,S:1,mode:'fifo'},'🐢 Tuần tự: 1 đầu bếp, nấu xong món này mới sang món khác',`Nấu xong món A (kể cả lúc <b>đứng chờ</b> nước sôi) rồi mới tới B, C → <b>12 phút</b>. Phần lớn thời gian đầu bếp đứng không.`],
    con:[{K:3,S:1,mode:'fifo'},'🔀 Concurrency: 1 đầu bếp, xen kẽ khi chờ',`Vẫn <b>một</b> đầu bếp (1 thread, như async), nhưng món A đang chờ nước sôi thì chuyển sang làm món B, C → <b>6 phút</b>. Không lúc nào có hai việc tay được làm cùng lúc: ô xanh không bao giờ chồng nhau theo chiều dọc.`],
    par:[{K:3,S:3,mode:'share'},'⚡ Parallelism: 3 đầu bếp, mỗi người một món',`Ba đầu bếp (3 core) làm cùng lúc → <b>4 phút</b>, bằng đúng thời gian một món. Ô xanh chồng nhau theo chiều dọc: đó là <b>song song thật</b>. Đổi lại tốn 3 người.`]};
  let m='seq',R=simulate(tasks,M.seq[0]),t=0;
  seg(ctl,[['seq','Tuần tự'],['con','Concurrency'],['par','Parallelism']],'seq',v=>{m=v;R=simulate(tasks,M[m][0]);t=0;cap.innerHTML=M[m][2];});
  cap.innerHTML=M.seq[2];
  const draw=()=>{g.clear();const x0=110,scale=(860-x0)/12;
    text(g,M[m][1],20,16,css('--ink'),'left',13.5,true);
    ['Món A','Món B','Món C'].forEach((n,k)=>{const y=40+k*42;text(g,n,20,y+13,css('--ink'),'left',13,true);rrect(g,x0,y,12*scale,26,4,TC('#f8f7f3'));drawLane(g,R.rec[k],R.dt,x0,y,26,scale,t);});
    axis(g,x0,860,172,12,scale,'′');
    const x=x0+Math.min(t,R.T)*scale;line(g,[x,32],[x,168],css('--ink'),1.2,[3,3]);
    text(g,'⏱ '+Math.min(t,R.T).toFixed(1)+' / '+R.T.toFixed(1)+' phút',880,16,css('--accent'),'right',13,true);
    legend(g,[['làm tay (CPU)',2],['chờ (I/O)',3]],110,192,150);};
  animLoop(box,dt=>{t+=dt*2.4;if(t>R.T+2)t=0;draw();});draw();RD.push(draw);
})();

/* ==========================================================
   3. Event loop: await vs blocking sleep
   ========================================================== */
(()=>{
  const box=$('a_loop'),W=900,H=250,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const job=[['cpu',.5],['io',2],['cpu',.5]],tasks=[job,job,job];
  let block=false,R=simulate(tasks,{K:3,S:1,mode:'fifo'}),t=0;
  seg(ctl,[[false,'await asyncio.sleep(2) ✅'],[true,'time.sleep(2) ❌ blocking']],false,v=>{block=v;R=simulate(tasks,{K:3,S:1,mode:'fifo',block:v});t=0;});
  el('button',{className:'btn',textContent:'↺ Chạy lại',onclick:()=>{t=0;}},ctl);
  const info=k=>{const st=[0,1,2].map(i=>R.rec[i][Math.min(k,R.rec[i].length-1)]);
    const idx=f=>st.map((s,i)=>f(s)?i:-1).filter(i=>i>=0);
    return {runI:st.findIndex(s=>s===2||s===6),wait:idx(s=>s===3),ready:idx(s=>s===4),done:idx(s=>s===0)};};
  const draw=()=>{g.clear();const x0=150,T=Math.max(R.T,6.2),scale=(860-x0)/T,k=Math.round(Math.min(t,R.T)/R.dt);
    const {runI,wait,ready,done}=info(k),nm=i=>'coro '+'ABC'[i],sleeping=runI>=0&&R.rec[runI][k]===6;
    rrect(g,20,14,110,40,10,TC('#eef4fc'),css('--accent'),1.6);text(g,'🔁 Event loop',75,34,css('--ink'),'center',13,true);
    text(g,runI>=0?('▶ đang chạy: '+nm(runI)+(sleeping?' (đang time.sleep, giữ cả thread!)':'')):(done.length===3?'✓ tất cả xong':'⏸ rảnh, chờ I/O xong'),150,24,sleeping?css('--red'):css('--ink'),'left',13,true);
    text(g,'⏳ chờ I/O: '+(wait.map(nm).join(', ')||'—')+'    ✋ sẵn sàng, chờ tới lượt: '+(ready.map(nm).join(', ')||'—'),150,44,css('--muted'),'left',12);
    [0,1,2].forEach(i=>{const y=72+i*42;text(g,nm(i),20,y+13,runI===i?css('--accent'):css('--ink'),'left',13,true);rrect(g,x0,y,T*scale,26,4,TC('#f8f7f3'));drawLane(g,R.rec[i],R.dt,x0,y,26,scale,t);});
    axis(g,x0,860,204,T,scale);const x=x0+Math.min(t,R.T)*scale;line(g,[x,64],[x,200],css('--ink'),1.2,[3,3]);
    text(g,'tổng: '+R.T.toFixed(1)+'s',880,44,block?css('--red'):css('--green'),'right',14,true);
    legend(g,[['chạy code',2],['chờ I/O (nhường loop)',3],['sẵn sàng nhưng loop bận',4],['time.sleep: giữ loop',6]],150,228,180);
    setHTML(cap,block?'<code>time.sleep(2)</code> không có <code>await</code>, nên coroutine <b>không nhường</b> event loop: hai coroutine kia dù sẵn sàng cũng phải đứng chờ (ô đỏ). Tổng ≈ <b>9 giây</b>, tệ y như chạy tuần tự, dù code trông có vẻ "async".':
      '<code>await asyncio.sleep(2)</code> báo cho event loop: "tôi chờ đây, cho người khác chạy". Ba khoảng chờ <b>chồng lên nhau</b> → tổng ≈ <b>3,5 giây</b> thay vì 9. Event loop chỉ có 1 thread: ô xanh không bao giờ chồng nhau theo chiều dọc.');};
  animLoop(box,dt=>{t+=dt*1.6;if(t>R.T+2.5)t=0;draw();});draw();RD.push(draw);
})();

/* ==========================================================
   5. Ví dụ f + g
   ========================================================== */
(()=>{
  const box=$('a_fg'),W=900,H=170,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  let kind='io',how='thread',R,t=0;
  const run=()=>{const ty=kind==='io'?'io':'cpu',tasks=[[[ty,2]],[[ty,3]]];
    R=how==='seq'?simulate(tasks,{K:1,S:1}):how==='thread'?simulate(tasks,{K:2,S:1,mode:'share'}):simulate(tasks,{K:2,S:2,mode:'share',startup:.25});t=0;
    const T=R.T.toFixed(1);
    cap.innerHTML=({io:{seq:`Gọi <code>f(x)</code> rồi <code>g(x)</code> bình thường: 2 + 3 = <b>${T} giây</b>.`,
        thread:`Ví dụ gốc: <code>run_in_executor(None, …)</code> + <code>gather</code>. Hai hàm ngủ trong hai thread, lúc ngủ <b>nhả GIL</b> → hai khoảng chờ chồng lên nhau → <b>≈ ${T} giây</b> (đúng như kết quả 3.01 giây trong ghi chú).`,
        process:`Process pool cũng ra ≈ 3 giây, cộng thêm chi phí khởi động process (ô tím) → <b>≈ ${T} giây</b>. Với việc <b>chờ</b>, process là dùng dao mổ trâu giết gà.`},
      cpu:{seq:`f, g tính toán 2s và 3s chạy tuần tự: <b>${T} giây</b>.`,
        thread:`Cùng code thread pool, nhưng f và g giờ là vòng lặp Python. GIL chỉ cho <b>một thread chạy tại một thời điểm</b>: hai thread thay nhau giữ GIL (nửa xanh, nửa đỏ) → <b>≈ ${T} giây</b>, không nhanh hơn tuần tự chút nào.`,
        process:`Dùng <code>ProcessPoolExecutor</code>: mỗi hàm một process, mỗi process một GIL riêng, chạy trên <b>2 core thật</b> → <b>≈ ${T} giây</b> (3s + chi phí khởi động).`}})[kind][how];};
  seg(ctl,[['io','time.sleep (ví dụ gốc)'],['cpu','CPU-bound (tính toán)']],'io',v=>{kind=v;run();});
  seg(ctl,[['seq','Tuần tự'],['thread','Thread pool'],['process','Process pool']],'thread',v=>{how=v;run();});
  run();
  const draw=()=>{g.clear();const x0=90,T=5.5,scale=(860-x0)/T;
    ['f(x)','g(x)'].forEach((n,k)=>{const y=22+k*44;text(g,n,20,y+14,css('--ink'),'left',13.5,true);rrect(g,x0,y,T*scale,28,4,TC('#f8f7f3'));drawLane(g,R.rec[k],R.dt,x0,y,28,scale,t);});
    axis(g,x0,860,118,T,scale);const x=x0+Math.min(t,R.T)*scale;line(g,[x,14],[x,114],css('--ink'),1.2,[3,3]);
    text(g,'⏱ '+Math.min(t,R.T).toFixed(2)+'s',880,140,Math.min(t,R.T)>=R.T-.01?css('--green'):css('--accent'),'right',14,true);
    legend(g,[['CPU',2],['chờ (sleep/I/O)',3],['chờ GIL',4],['khởi động process',5]],90,150,150);};
  animLoop(box,dt=>{t+=dt*1.5;if(t>R.T+2)t=0;draw();});draw();RD.push(draw);
})();

/* ==========================================================
   6a. Đua 4 kiểu
   ========================================================== */
(()=>{
  const box=$('a_race'),W=900,H=440,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const WL={io:[['cpu',.02],['io',1],['cpu',.02]],cpu:[['cpu',1]],mix:[['cpu',.35],['io',.8],['cpu',.15]]};
  let wl='io',ft=false,res=[],t=0;
  seg(ctl,[['io','⏳ I/O-bound (gọi API 1s)'],['cpu','🔥 CPU-bound (tính 1s)'],['mix','🔀 Trộn']],'io',v=>{wl=v;run();});
  const ctl2=el('div',{className:'controls'},box);box.insertBefore(ctl2,cap);
  const co=slider(ctl2,'Số core',1,8,1,4),wk=slider(ctl2,'Số worker',1,8,1,4);check(ctl2,'Python 3.14t (không GIL)',v=>{ft=v;run();});
  [co,wk].forEach(r=>r.addEventListener('input',()=>run()));
  function run(){const tasks=Array(8).fill(WL[wl]),C=+co.value,Wk=+wk.value;
    res=[['🐢 Tuần tự',simulate(tasks,{K:1,S:1})],
      ['🔀 Async (1 thread)',simulate(tasks,{K:8,S:1,mode:'fifo'})],
      [`🧵 Thread × ${Wk}`+(ft?' (3.14t)':''),simulate(tasks,{K:Wk,S:ft?Math.min(Wk,C):1,mode:'share'})],
      [`🏭 Process × ${Wk}`,simulate(tasks,{K:Wk,S:Math.min(Wk,C),mode:'share',startup:.4})]];
    t=0;const sorted=res.map(([n,r])=>[n,r.T]).sort((a,b)=>a[1]-b[1]);
    const E={io:`Tác vụ <b>chờ I/O</b>: async và thread chồng các khoảng chờ lên nhau nên nhanh hẳn. Async chạy cả 8 cùng lúc chỉ với 1 thread; thread bị giới hạn bởi số worker (${Wk}). Process cũng nhanh nhưng tốn thời gian khởi động, phí phạm cho việc chỉ để chờ.`,
      cpu:ft?`Bản <b>không GIL</b>: thread tính song song thật trên ${Math.min(Wk,C)} core, nhanh ngang process mà không tốn khởi động và không phải pickle dữ liệu.`:`Tác vụ <b>tính toán</b>: async không giúp gì (1 thread, chẳng có gì để chờ). Thread cũng không: GIL bắt các thread thay nhau chạy, ô đỏ là lúc chờ GIL. Chỉ <b>process</b> dùng được ${Math.min(Wk,C)} core → nhanh khoảng ${(res[0][1].T/res[3][1].T).toFixed(1)} lần.${Wk>C?` (Worker nhiều hơn core: các process phải chia nhau ${C} core, không nhanh thêm.)`:''}`,
      mix:`Trộn: phần chờ thì async/thread tận dụng được, phần tính thì chỉ process (hoặc 3.14t) chạy song song. Thực tế hay kết hợp: async điều phối I/O, process pool lo phần tính (mục 8).`}[wl];
    cap.innerHTML=`Xếp hạng: ${sorted.map(([n,T],i)=>(i===0?'🥇 ':'')+n.replace(/ ×.*/,'')+' <b>'+T.toFixed(2)+'s</b>').join(' · ')}<br>${E}`;}
  run();
  const draw=()=>{g.clear();const x0=170,Tm=Math.max(...res.map(r=>r[1].T)),scale=(860-x0)/Tm;let y=8;
    res.forEach(([n,r])=>{text(g,n,20,y+10,css('--ink'),'left',13,true);
      const done=t>=r.T;text(g,(done?'✓ ':'')+Math.min(t,r.T).toFixed(2)+'s',880,y+10,done?css('--green'):css('--muted'),'right',12.5,true);
      for(let i=0;i<8;i++){const yy=y+22+i*9;rrect(g,x0,yy,Tm*scale,7,2,TC('#f8f7f3'));drawLane(g,r.rec[i],r.dt,x0,yy,7,scale,t);}
      text(g,'8 tác vụ',x0-10,y+22+36,css('--muted'),'right',11);
      y+=22+8*9+8;});
    axis(g,x0,860,y+6,Tm,scale);const x=x0+Math.min(t,Tm)*scale;line(g,[x,4],[x,y],css('--ink'),1,[3,3]);};
  animLoop(box,dt=>{const Tm=Math.max(...res.map(r=>r[1].T));t+=dt*Math.max(1,Tm/5);if(t>Tm+1.5)t=0;draw();});draw();RD.push(draw);
})();

/* ==========================================================
   6b. Định luật Amdahl
   ========================================================== */
(()=>{
  const box=$('a_amdahl'),W=900,H=320,[cv,g]=makeCanvas(box,W,H),ctl=el('div',{className:'controls'},box),cap=el('div',{className:'readout'},box);
  const pr=slider(ctl,'Phần song song được p',50,99,1,90,v=>v+'%'),nr=slider(ctl,'Số core n',1,64,1,8);
  const S=(p,n)=>1/((1-p)+p/n);
  const X0=70,X1=640,Y0=280,Y1=24,lx=v=>X0+(X1-X0)*Math.log2(v)/6,ly=v=>Y0-(Y0-Y1)*Math.log2(v)/6;
  const draw=()=>{g.clear();const p=+pr.value/100,n=+nr.value,s=S(p,n);
    [1,2,4,8,16,32,64].forEach(v=>{line(g,[lx(v),Y1],[lx(v),Y0],css('--faint'),1);text(g,String(v),lx(v),Y0+14,css('--muted'),'center',11);
      line(g,[X0,ly(v)],[X1,ly(v)],css('--faint'),1);text(g,'×'+v,X0-8,ly(v),css('--muted'),'right',11);});
    text(g,'số core (thang log)',(X0+X1)/2,Y0+32,css('--muted'),'center',11.5);
    line(g,[lx(1),ly(1)],[lx(64),ly(64)],css('--muted'),1.2,[5,4]);text(g,'lý tưởng: ×n',lx(40),ly(40)-12,css('--muted'),'right',11.5);
    [[.5,3],[.9,6],[.95,2],[.99,1]].forEach(([q,k])=>{if(Math.abs(q-p)<.005)return;g.strokeStyle=rgba(css('--k'+k),.35);g.lineWidth=1.4;g.beginPath();
      for(let i=0;i<=120;i++){const v=2**(6*i/120);i?g.lineTo(lx(v),ly(S(q,v))):g.moveTo(lx(v),ly(S(q,v)));}g.stroke();
      text(g,'p='+Math.round(q*100)+'%',X1+6,ly(S(q,64)),rgba(css('--k'+k),.8),'left',11);});
    g.strokeStyle=css('--accent');g.lineWidth=3;g.beginPath();
    for(let i=0;i<=120;i++){const v=2**(6*i/120);i?g.lineTo(lx(v),ly(S(p,v))):g.moveTo(lx(v),ly(S(p,v)));}g.stroke();
    const lim=1/(1-p);if(lim<=64){line(g,[X0,ly(lim)],[X1,ly(lim)],css('--red'),1.2,[3,4]);text(g,'trần ×'+lim.toFixed(1),X0+6,ly(lim)-9,css('--red'),'left',11.5,true);}
    circle(g,[lx(n),ly(s)],6,css('--ink'),css('--accent'),2);
    /* thanh thời gian bên phải */
    const bx=715,bw=125;text(g,'Thời gian chạy',bx,34,css('--ink'),'left',13,true);
    [[1,'1 core'],[n,n+' core']].forEach(([c,lab],k)=>{const y=60+k*70,ser=(1-p)*bw,par=p/c*bw;
      text(g,lab,bx,y,css('--muted'),'left',12);rrect(g,bx,y+10,ser,24,3,css('--red'));rrect(g,bx+ser,y+10,Math.max(1,par),24,3,css('--k0'));
      text(g,Math.round(100*((1-p)+p/c))+'%',bx+ser+par+6,y+22,css('--ink'),'left',12,true);});
    legend(g,[['phần tuần tự',4]],bx,206,0);legend(g,[['phần song song',2]],bx,226,0);
    text(g,'Nhanh hơn: ×'+s.toFixed(2),bx,268,css('--accent'),'left',15,true);
    text(g,'Hiệu suất mỗi core: '+Math.round(100*s/n)+'%',bx,290,css('--muted'),'left',12);
    setHTML(cap,`p = ${Math.round(p*100)}%, n = ${n}: nhanh hơn <b>×${s.toFixed(2)}</b>, mỗi core chỉ được dùng hiệu quả <b>${Math.round(100*s/n)}%</b>. `+
      `Dù có vô số core, phần tuần tự ${Math.round((1-p)*100)}% vẫn phải chạy một mình, nên tối đa chỉ nhanh <b>×${lim.toFixed(1)}</b>. `+
      (p<.9?'Phần tuần tự lớn: tối ưu nó trước khi thêm core.':n>lim?'Số core đã vượt quá trần: thêm core gần như không còn tác dụng.':'Muốn tăng tiếp: giảm phần tuần tự (khởi động process, gộp kết quả, đọc file một luồng…).'));};
  [pr,nr].forEach(r=>r.addEventListener('input',draw));draw();RD.push(draw);
})();

/* ==========================================================
   6c. Chọn cái nào
   ========================================================== */
(()=>{
  const box=$('a_choose'),view=el('div',{},box),cap=el('div',{className:'readout'},box);
  const TREE={q:'Thời gian chủ yếu đi đâu?',o:[['⏳ Chờ mạng / đĩa / DB / API',{q:'Bạn có (hoặc dùng được) thư viện async cho thứ đang gọi không? Số việc có lớn không (hàng trăm, hàng nghìn)?',o:[['✅ Có thư viện async, rất nhiều việc',{r:'🔀 <b>asyncio</b> + thư viện async (<code>httpx.AsyncClient</code>, <code>aiohttp</code>, <code>asyncpg</code>…) + <code>asyncio.Semaphore</code> để giới hạn số kết nối. Rẻ nhất, scale tới hàng nghìn tác vụ trên 1 thread.'}],
        ['🧰 Chỉ có thư viện đồng bộ (requests, driver cũ), vài chục việc',{r:'🧵 <b>ThreadPoolExecutor</b> (10–50 worker). Không phải viết lại code; GIL không thành vấn đề vì lúc chờ I/O thread nhả GIL. Nếu đã ở trong code async thì gọi qua <code>asyncio.to_thread</code>.'}]]}],
      ['🔥 CPU tính toán',{q:'Phần tính toán viết bằng gì?',o:[['🐍 Vòng lặp Python thuần',{q:'Mỗi việc chạy lâu không (≥ vài trăm ms), dữ liệu gửi đi có nhỏ không?',o:[['✅ Việc to, dữ liệu nhỏ (đường dẫn file, id…)',{r:'🏭 <b>ProcessPoolExecutor</b> với số worker ≈ số core. Gửi đường dẫn/khoảng chỉ số chứ không gửi dữ liệu lớn. Muốn thử: Python <b>3.14t</b> + ThreadPool cũng song song được, khỏi pickle.'}],
            ['⚠️ Việc rất nhỏ, rất nhiều',{r:'🏭 <b>ProcessPoolExecutor</b> nhưng gom việc bằng <code>chunksize</code> (vd 1000 việc/lần gửi), không thì chi phí pickle và gửi qua lại ăn hết lợi ích. Hoặc cân nhắc vector hoá bằng NumPy/Polars trước: thường nhanh hơn cả song song.'}]]}],
        ['🧮 Thư viện C (NumPy, Pillow, hashlib, Polars…)',{r:'🧵 <b>ThreadPoolExecutor</b> thường đủ, vì các thư viện này nhả GIL khi chạy phần C. Nhiều thư viện (NumPy, Polars) còn tự đa luồng sẵn bên trong: đo trước khi thêm song song, kẻo các luồng giành core của nhau.'}]]}],
      ['🤷 Chưa biết / chương trình chỉ chạy vài giây',{r:'🐢 <b>Giữ tuần tự</b>, đo trước bằng <code>time.perf_counter()</code> hoặc <code>cProfile</code>. Song song làm code khó đọc, khó debug hơn; chỉ đáng khi đã biết chỗ chậm là gì.'}]]};
  const path=[];
  const render=()=>{let node=TREE;path.forEach(i=>node=node.o[i][1]);
    let h='',n=TREE;path.forEach((i,k)=>{h+=`<div class="muted small" style="margin:4px 0">${k+1}. ${n.q} → <b>${n.o[i][0]}</b></div>`;n=n.o[i][1];});
    if(node.r)h+=`<div class="callout ok" style="margin:12px 0 0"><div class="icon">👉</div><div>${node.r}</div></div>`;
    else h+=`<p style="margin:10px 0 8px;font-weight:600">${path.length+1}. ${node.q}</p><div style="display:flex;flex-wrap:wrap;gap:8px">`+node.o.map((o,i)=>`<button class="btn" data-i="${i}">${o[0]}</button>`).join('')+'</div>';
    view.innerHTML=h;view.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>{path.push(+b.dataset.i);render();});
    cap.innerHTML=path.length?'':'Bắt đầu từ câu hỏi quan trọng nhất: thời gian đang bị tiêu vào việc gì.';
    if(path.length)el('button',{className:'btn',textContent:'↺ Hỏi lại từ đầu',onclick:()=>{path.length=0;render();}},cap);};
  render();
})();

/* ==========================================================
   7. Race condition & Lock
   ========================================================== */
(()=>{
  const box=$('a_lock'),top=el('div',{className:'controls'},box);top.style.marginTop='0';top.style.marginBottom='8px';
  const W=900,H=230,[cv,g]=makeCanvas(box,W,H);let lock=false;
  const S={false:[[0,null,null,'',' ','counter = 0. Hai thread đều muốn cộng 1. Đáp án đúng phải là 2.'],
      [0,0,null,'T1: đọc counter → tmp = 0','','<b>T1</b> đọc counter = 0 vào biến tạm.'],
      [0,0,0,'','T2: đọc counter → tmp = 0','Hệ điều hành / GIL chuyển sang <b>T2</b> ngay sau khi T1 đọc. T2 cũng đọc được 0.'],
      [1,0,1,'','T2: tmp + 1 = 1 → ghi counter = 1','T2 cộng và ghi: counter = 1.'],
      [1,1,1,'T1: tmp + 1 = 1 → ghi counter = 1','','T1 quay lại, cộng <b>giá trị cũ nó đã đọc</b> (0) và ghi đè: counter = 1. ❌ <b>Mất một lần cộng</b>. Lặp 100.000 lần là mất hàng nghìn lần.']],
    true:[[0,null,null,'',' ','counter = 0, có <code>lock = threading.Lock()</code>.'],
      [0,0,null,'🔒 T1 lấy lock · đọc → tmp = 0','','<b>T1</b> giữ lock rồi đọc.'],
      [0,0,null,'','⏳ T2 xin lock… phải chờ','Có chuyển sang T2 thì T2 cũng <b>không vào được</b>: lock đang ở T1, T2 bị chặn.'],
      [1,1,null,'T1: ghi counter = 1 · 🔓 trả lock','','T1 làm xong cả ba bước (đọc–cộng–ghi) rồi mới trả lock.'],
      [2,1,1,'','🔒 T2 lấy lock · đọc 1 → ghi 2 · 🔓','T2 vào, đọc giá trị <b>mới</b> = 1, ghi 2. ✅ Đúng. Cái giá: hai thread phải xếp hàng ở đoạn này.']]};
  const draw=i=>{g.clear();const s=S[lock][i];
    rrect(g,360,20,180,70,14,TC('#fff7ef'),css('--orange'),2);text(g,'bộ nhớ chung',450,40,css('--muted'),'center',11.5);text(g,'counter = '+s[0],450,64,css('--ink'),'center',20,true);
    if(lock){const holder=i===1||i===2||i===3?'T1':i===4?'T2':null;text(g,holder?'🔒 lock: '+holder:'🔓 lock: trống',450,108,css('--purple'),'center',12.5,true);}
    [['🧵 Thread 1',120,1,3],['🧵 Thread 2',780,2,4]].forEach(([n,x,ti,li])=>{rrect(g,x-110,20,220,150,14,TC('#fff'),s[li]?css('--accent'):css('--line'),s[li]?2.2:1.2);
      text(g,n,x,40,css('--ink'),'center',14,true);text(g,'tmp = '+(s[ti]===null?'—':s[ti]),x,72,css('--muted'),'center',13);
      const msg=s[li];if(msg&&msg.trim())msg.split(' · ').forEach((w,k)=>text(g,w,x,104+k*20,css('--accent'),'center',12,true));});
    if(s[3])arrow(g,[230,70],[358,60],css('--accent'),1.8);if(s[4]&&s[4].trim())arrow(g,[670,70],[542,60],css('--accent'),1.8);
    text(g,'counter += 1  =  đọc → cộng → ghi (3 bước, có thể bị chen giữa)',450,200,css('--muted'),'center',12);
    return s[5];};
  const pl=player(box,5,draw,1800);
  seg(top,[[false,'Không khoá'],[true,'with lock:']],false,v=>{lock=v;pl.setCount(5);});
})();

})();
