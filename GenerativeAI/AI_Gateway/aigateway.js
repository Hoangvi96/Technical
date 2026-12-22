/* ==========================================================
   AI Gateway: các mô phỏng của bài.
   Tiện ích vẽ và màu theo theme nằm ở assets/js/notes.js.
   ========================================================== */
(() => {
"use strict";
const { $, css, K, el, FONT, lerp, ease, lerpP, rgba, makeCanvas, line, circle, text, rrect, arrow, bez, bezPath,
  animLoop, player, seg, slider, check, setHTML, TC, RD } = Notes;

/* ==========================================================
   Sơ đồ luồng từng bước (dùng chung)
   ========================================================== */
function fit(g,s,x,y,c,max,size,bold){let z=size;do{g.font=(bold?'600 ':'')+z+'px '+FONT;if(g.measureText(s).width<=max)break;z-=.5;}while(z>9);g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);}
function flowWidget(id,N,S){
  const box=$(id),top=el('div',{className:'controls'},box);top.style.margin='0 0 8px';
  const rows=Math.max(...Object.values(N).map(n=>n[1])),W=900,H=Math.round(16+rows*92+60+16),[cv,g]=makeCanvas(box,W,H);let cur=0;
  const R=k=>[20+N[k][0]*177.5,16+N[k][1]*92,150,60],M=k=>{const r=R(k);return [r[0]+75,r[1]+30];};
  const edge=(a,b)=>{const p=M(a),q=M(b),dx=q[0]-p[0],dy=q[1]-p[1],t=Math.min(dx?80/Math.abs(dx):9,dy?35/Math.abs(dy):9);return [p[0]+dx*t,p[1]+dy*t];};
  const draw=i=>{const [hl,ar,msg,bad]=S[cur][1][i];g.clear();
    const used=new Set();S[cur][1].forEach(s=>{s[0].concat(s[3]).forEach(x=>used.add(x));s[1].forEach(a=>{a.forEach(x=>used.add(x));line(g,edge(a[0],a[1]),edge(a[1],a[0]),TC('#d5d9de'),1.4);});});
    Object.keys(N).forEach(k=>{if(!used.has(k))return;const [x,y,w,h]=R(k),b=bad.includes(k),on=hl.includes(k);
      rrect(g,x,y,w,h,10,b?TC('#fdeeee'):on?TC('#fff3ea'):TC('#fff'),b?css('--red'):on?css('--orange'):css('--line'),b||on?2.4:1.3);
      fit(g,N[k][2],x+w/2,y+(N[k][3]?22:30),css('--ink'),w-12,13.5,true);if(N[k][3])fit(g,N[k][3],x+w/2,y+42,css('--muted'),w-12,11.5);});
    ar.forEach(([a,b])=>arrow(g,edge(a,b),edge(b,a),bad.includes(b)||bad.includes(a)?css('--red'):css('--orange'),2.8,null,11));
    return '<b>'+(i+1)+'.</b> '+msg;};
  const pl=player(box,S[0][1].length,draw,3200);
  if(S.length>1)seg(top,S.map((s,i)=>[i,s[0]]),0,v=>{cur=v;pl.setCount(S[v][1].length);});
}
/* ==========================================================
   Bản đồ hệ thống GenAI (dùng chung cho cả bộ bài)
   ========================================================== */
const GMAP={
  Enterprise_AI_Platform:[30,12,840,30,'🏢 Enterprise AI Platform (khung bao quanh tất cả)','Gom mọi mảnh bên dưới thành một nền tảng dùng chung cho cả công ty, kèm phân quyền, bảo mật, chi phí.'],
  _user:[50,58,620,34,'👥 Người dùng: web, app, Slack, Zalo…','Nơi câu hỏi bắt đầu và câu trả lời kết thúc.'],
  Dify:[50,116,304,40,'🧩 Dify','Dựng chatbot, agent, RAG trên giao diện kéo thả.'],
  n8n:[366,116,304,40,'🔗 n8n','Tự động hoá quy trình nối nhiều ứng dụng, có bước AI.'],
  LangChain:[50,180,97,40,'LangChain','Bộ đồ nghề để viết agent nhanh bằng code.'],
  LangGraph:[154,180,97,40,'LangGraph','Vẽ luồng agent thành đồ thị, có lưu trạng thái.'],
  LlamaIndex:[258,180,97,40,'LlamaIndex','Nối LLM với tài liệu của bạn.'],
  PydanticAI:[362,180,97,40,'PydanticAI','Agent có kiểu dữ liệu chặt, output được kiểm tra.'],
  OpenAI_Agents_SDK:[466,180,97,40,'OpenAI Agents','Bộ agent gọn nhẹ: agent, tool, handoff, guardrail.'],
  AutoGen:[570,180,100,40,'AutoGen','Nhiều agent trò chuyện với nhau. Đã ngừng phát triển, người kế nhiệm là Microsoft Agent Framework.'],
  RAG_System:[50,244,304,40,'📚 RAG System','Tìm đoạn tài liệu liên quan rồi đưa cho LLM đọc trước khi trả lời.'],
  Temporal:[366,244,304,40,'⏳ Temporal','Giữ cho quy trình dài không bị mất khi máy chết giữa chừng.'],
  AI_Gateway:[50,308,304,40,'🚪 AI Gateway','Cửa chung để gọi mọi model: khoá, hạn mức, dự phòng, ghi chi phí.'],
  LiteLLM:[366,308,304,40,'🔌 LiteLLM','Một phần mềm AI Gateway mã nguồn mở, cũng là thư viện gọi nhiều model.'],
  _model:[50,372,304,40,'🧠 Model qua API','OpenAI, Claude, Gemini… Bạn gửi chữ lên, trả tiền theo token.'],
  Hugging_Face:[366,372,304,40,'🤗 Hugging Face','Kho model và dữ liệu mở, kèm thư viện để tự chạy.'],
  Langfuse:[700,92,156,150,'🔍 Langfuse','Ghi lại từng bước AI đã làm, chấm điểm, quản lý prompt. Tự cài được.'],
  LangSmith:[700,262,156,150,'🔬 LangSmith','Quan sát và đánh giá, do công ty LangChain làm.']};
function mapWidget(id,me){
  const box=$(id),W=900,H=430,[cv,g]=makeCanvas(box,W,H),cap=el('div',{className:'readout'},box);
  const G=[[104,'KÉO THẢ, ÍT CODE'],[168,'FRAMEWORK VIẾT AGENT BẰNG CODE'],[232,'TRI THỨC VÀ ĐỘ BỀN'],[296,'CỬA GỌI MODEL'],[360,'MODEL']];
  const show=sel=>{g.clear();rrect(g,30,12,840,410,14,TC('#f8f7f3'),css('--line'),1.3);G.forEach(([y,l])=>text(g,l,50,y+1,css('--muted'),'left',10.5,true));text(g,'QUAN SÁT',778,80,css('--muted'),'center',10.5,true);
    [92,156,220,284,348].forEach((y,i)=>arrow(g,[360,y+1],[360,[115,179,243,307,371][i]],TC('#b9c0c8'),1.6,null,7));arrow(g,[671,200],[698,167],TC('#b9c0c8'),1.4,[4,4],7);arrow(g,[671,328],[698,337],TC('#b9c0c8'),1.4,[4,4],7);
    Object.entries(GMAP).forEach(([k,[x,y,w,h,l]])=>{const m=k===me,s=k===sel;rrect(g,x,y,w,h,9,m?TC('#fff3ea'):s?TC('#eef4fc'):TC('#fff'),m?css('--orange'):s?css('--accent'):css('--line'),m||s?2.6:1.3);fit(g,l,x+w/2,y+h/2,css('--ink'),w-8,13,true);});
    const d=GMAP[sel];cap.innerHTML='<b>'+d[4]+'</b>: '+d[5]+(sel===me?' <b>← bạn đang ở đây</b>':sel[0]==='_'?'':` <a href="../${sel}/${sel}_bai_hoc.html">Mở bài →</a>`);};
  cv.style.cursor='pointer';cv.addEventListener('click',e=>{const [x,y]=cv.pos(e);const h=Object.entries(GMAP).find(([k,[a,b,w,hh]])=>x>=a&&x<=a+w&&y>=b&&y<=b+hh);if(h)show(h[0]);});
  show(me&&GMAP[me]?me:'_user');
}
/* ==========================================================
   Từ khó: bấm vào để xem nghĩa
   ========================================================== */
const GL={
'LLM':'Mô hình ngôn ngữ lớn, bộ não phía sau ChatGPT, Claude. Nó đọc chữ và viết tiếp chữ.',
'model':'Mô hình AI: phần "bộ não" đã được huấn luyện sẵn. LLM là một loại model.',
'token':'Mẩu chữ nhỏ mà AI đọc và viết, cỡ một phần của từ. Dịch vụ AI thường tính tiền theo số token.',
'prompt':'Toàn bộ phần chữ gửi cho AI: lời dặn, câu hỏi, tài liệu kèm theo.',
'API':'Cửa để phần mềm này nhờ phần mềm kia làm việc. Giống quầy gọi món: đưa yêu cầu đúng mẫu, nhận lại kết quả.',
'API key':'Chuỗi bí mật giống mật khẩu, cho biết ai đang gọi dịch vụ và ai trả tiền.',
'JSON':'Cách ghi dữ liệu theo cặp "tên: giá trị" để máy đọc được, ví dụ {"size": "L", "so_luong": 2}.',
'framework':'Bộ code khung có sẵn. Bạn chỉ điền phần riêng của mình thay vì viết từ đầu.',
'thư viện':'Code người khác viết sẵn, mình cài vào để dùng lại.',
'SDK':'Bộ code có sẵn giúp lập trình viên dùng một dịch vụ dễ hơn.',
'database':'Kho dữ liệu của phần mềm, như một tủ hồ sơ có ngăn nắp, tắt máy vẫn còn.',
'agent':'AI được trao công cụ và tự làm nhiều bước: nghĩ, dùng công cụ, xem kết quả, nghĩ tiếp.',
'Agent':'AI được trao công cụ và tự làm nhiều bước: nghĩ, dùng công cụ, xem kết quả, nghĩ tiếp.',
'tool':'Công cụ mà AI được phép nhờ dùng, thực chất là một hàm trong code, ví dụ tra đơn hàng.',
'middleware':'Đoạn code chen vào giữa các bước để kiểm tra hoặc sửa dữ liệu, như trạm soát vé.',
'Middleware':'Đoạn code chen vào giữa các bước để kiểm tra hoặc sửa dữ liệu, như trạm soát vé.',
'embedding':'Dãy số đại diện cho ý nghĩa của một đoạn chữ. Hai câu gần nghĩa thì hai dãy số gần nhau.',
'vector DB':'Kho chuyên cất các dãy số embedding và tìm rất nhanh dãy nào gần nhau.',
'Vector DB':'Kho chuyên cất các dãy số embedding và tìm rất nhanh dãy nào gần nhau.',
'webhook':'Địa chỉ web để ứng dụng khác báo tin tới khi có chuyện xảy ra, như số điện thoại nhận tin.',
'Webhook':'Địa chỉ web để ứng dụng khác báo tin tới khi có chuyện xảy ra, như số điện thoại nhận tin.',
'backend':'Phần chạy ở máy chủ, người dùng không nhìn thấy: xử lý đơn, tính tiền, lưu dữ liệu.',
'worker':'Chương trình chuyên nhận việc và làm, như một người thợ đang chờ phiếu việc.',
'Worker':'Chương trình chuyên nhận việc và làm, như một người thợ đang chờ phiếu việc.',
'log':'Nhật ký chương trình tự ghi khi chạy.',
'trace':'Bản ghi đầy đủ các bước máy đã làm để trả lời một câu hỏi.',
'Trace':'Bản ghi đầy đủ các bước máy đã làm để trả lời một câu hỏi.',
'cache':'Chỗ cất tạm kết quả vừa có, lần sau hỏi y hệt thì lấy ra luôn.',
'Cache':'Chỗ cất tạm kết quả vừa có, lần sau hỏi y hệt thì lấy ra luôn.',
'fallback':'Phương án dự phòng: cái chính hỏng thì chuyển sang cái phụ.',
'request':'Một lần gửi yêu cầu tới máy chủ.',
'Request':'Một lần gửi yêu cầu tới máy chủ.',
'GPU':'Con chip tính toán song song rất nhanh. Model AI lớn thường cần nó để chạy.',
'mã nguồn mở':'Code được công khai, ai cũng xem và dùng được theo điều kiện trong giấy phép.',
'cloud':'Máy chủ đi thuê qua mạng, không phải tự mua.',
'Docker':'Công cụ đóng gói phần mềm vào một chiếc hộp, mang sang máy nào cũng chạy giống nhau.',
'Kubernetes':'Phần mềm quản lý nhiều hộp Docker trên nhiều máy, hỏng thì tự thay.',
'K8s':'Viết tắt của Kubernetes: phần mềm quản lý nhiều hộp Docker trên nhiều máy.',
'PostgreSQL':'Một phần mềm database rất phổ biến, miễn phí.',
'Redis':'Kho dữ liệu nằm trong bộ nhớ, đọc ghi rất nhanh, hay dùng làm chỗ cất tạm.',
'MCP':'Chuẩn chung để cắm công cụ và dữ liệu vào AI, giống cổng USB-C.',
'OpenTelemetry':'Chuẩn chung để các phần mềm ghi nhật ký theo cùng một kiểu.',
'guardrail':'Chốt kiểm tra, chặn nội dung xấu hoặc ngoài phạm vi.',
'Guardrail':'Chốt kiểm tra, chặn nội dung xấu hoặc ngoài phạm vi.',
'reranker':'Model chấm lại các đoạn vừa tìm được, xếp đoạn sát câu hỏi nhất lên đầu.',
'MIT':'Một loại giấy phép rất thoáng: dùng, sửa, bán đều được, chỉ cần giữ lời ghi tác giả.',
'SSO':'Đăng nhập một lần bằng tài khoản công ty, dùng được nhiều phần mềm.',
'cron':'Đồng hồ hẹn giờ của máy chủ, tới giờ thì chạy một chương trình.',
'triển khai':'Đưa code mới lên máy chủ cho người dùng thật sử dụng.',
'fine-tuning':'Huấn luyện thêm một model có sẵn bằng dữ liệu của mình.',
'container':'Chiếc hộp chứa phần mềm và mọi thứ nó cần, tách biệt với phần còn lại của máy.',
'script':'Chương trình nhỏ, thường chỉ làm một việc.',
'Git':'Công cụ lưu mọi lần sửa code, quay lại bản cũ được.',
'vLLM':'Phần mềm giúp chạy model AI trên máy chủ của mình và cho nhiều người cùng dùng.',
'SQLite':'Database nhỏ nằm gọn trong một file, hợp để thử.',
'Slack':'Ứng dụng nhắn tin nhóm trong công ty.',
'CRM':'Phần mềm quản lý thông tin khách hàng.',
'streaming':'Gửi câu trả lời dần dần từng chữ, thay vì chờ xong hết.',
'RAG':'Tìm tài liệu liên quan trước, rồi đưa cho AI đọc để trả lời.'};
(()=>{
  const keys=Object.keys(GL).sort((a,b)=>b.length-a.length),re=new RegExp('(?<![\\p{L}\\p{N}_-])('+keys.join('|')+')(?![\\p{L}\\p{N}_-])','u');
  const wrap=(root,seen)=>{const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('a,code,pre,button,script,.gl,h1,h2,h3,h4,summary,.formula,.flow,.note-badge,.widget-title')?2:1});const L=[];while(w.nextNode())L.push(w.currentNode);
    L.forEach(n=>{let t=n;for(;;){const m=re.exec(t.data);if(!m)break;const a=t.splitText(m.index),b=a.splitText(m[0].length),k=m[0].toLowerCase();if(!seen.has(k)){seen.add(k);const s=document.createElement('span');s.className='gl';s.dataset.k=m[0];a.replaceWith(s);s.appendChild(a);}t=b;}});};
  window.addEventListener('DOMContentLoaded',()=>{let seen=new Set();[...document.querySelector('.content').children].forEach(c=>{if(c.tagName==='H2')seen=new Set();if(c.previousElementSibling&&(c.previousElementSibling.id==='words'||(c.previousElementSibling.id==='s2'&&c.classList.contains('scroll'))))return;if(!c.classList.contains('widget'))wrap(c,seen);});
    document.querySelectorAll('.readout').forEach(r=>{const f=()=>wrap(r,new Set([...r.querySelectorAll('.gl')].map(x=>x.dataset.k.toLowerCase())));f();new MutationObserver(f).observe(r,{childList:true});});});
  let pop=null;const hide=()=>{pop&&pop.remove();pop=null;};
  const show=s=>{hide();pop=el('div',{className:'glpop'},document.body);const b=el('b',{textContent:s.dataset.k+': '},pop);pop.append(GL[s.dataset.k]);const r=s.getBoundingClientRect();pop.style.top=(scrollY+r.bottom+8)+'px';pop.style.left=Math.max(8,Math.min(r.left,document.documentElement.clientWidth-pop.offsetWidth-8))+'px';};
  document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('.gl');if(s&&s.dataset.k)show(s);else hide();});
  document.addEventListener('mouseover',e=>{const s=e.target.closest&&e.target.closest('.gl');if(s&&s.dataset.k)show(s);});
  document.addEventListener('mouseout',e=>{if(e.target.closest&&e.target.closest('.gl'))hide();});
})();

flowWidget('w_flow',{"a": [0.0, 0.0, "🤖 Chatbot", ""], "b": [0.0, 2.0, "📝 App viết bài", ""], "gw": [1.7, 1.0, "🚪 AI Gateway", "một địa chỉ"], "log": [1.7, 2.0, "📒 Sổ chi phí", ""], "A": [4.0, 0.0, "🧠 Hãng A", ""], "B": [4.0, 2.0, "🧠 Hãng B", ""], "ca": [1.7, 0.0, "⚡ Cache", "câu đã trả lời"]},[["😫 Mỗi app tự gọi", [[["a", "A"], [["a", "A"]], "Chatbot gọi thẳng hãng A, khoá API nằm trong code chatbot.", []], [["b", "B"], [["b", "B"]], "App viết bài gọi hãng B, khoá khác, cách ghi log khác.", []], [["A"], [["a", "A"]], "Hãng A lỗi giữa giờ cao điểm.", ["A"]], [["a"], [["A", "a"]], "Chatbot sập. Muốn sang hãng B phải sửa code, thử, triển khai lại.", ["a"]]]], ["🚪 Có AI Gateway", [[["a", "gw"], [["a", "gw"]], "Chatbot gọi gateway bằng <b>khoá ảo</b> của riêng nó.", []], [["gw"], [], "Gateway kiểm tra: khoá đúng không, còn hạn mức không, có dữ liệu cần che không.", []], [["ca"], [["gw", "ca"], ["ca", "gw"]], "Câu này đã có ai hỏi y hệt chưa? Chưa có trong cache, đi tiếp.", []], [["A"], [["gw", "A"]], "Gọi hãng A. Hãng A đang lỗi.", ["A"]], [["B"], [["gw", "B"]], "Thử lại không được → <b>fallback</b> <span class=\"muted small\">(chuyển sang phương án dự phòng)</span> sang hãng B.", []], [["log"], [["gw", "log"]], "Ghi sổ: chatbot dùng bao nhiêu token, hết bao nhiêu tiền.", []], [["a"], [["gw", "a"]], "Khách vẫn nhận câu trả lời, có thể chậm hơn chút. Code chatbot không đổi dòng nào.", []]]]]);
mapWidget('w_map',"AI_Gateway");
(()=>{const box=$('w_cost'),ctl=el('div',{className:'controls'},box);const p=v=>v+'%';const c=slider(ctl,'trúng cache',0,60,5,20,p),r=slider(ctl,'câu dễ → model nhỏ',0,90,10,50,p);const out=el('div',{className:'bars'},box),cap=el('div',{className:'readout'},box);
const draw=()=>{const n=10000*30,base=n*.01,left=n*(1-c.value/100),cost=left*(r.value/100)*.001+left*(1-r.value/100)*.01,f=v=>Math.round(v).toLocaleString('vi-VN')+' USD';
out.innerHTML=[['Gọi thẳng',base,css('--red')],['Qua gateway',cost,css('--green')]].map(([l,v,k])=>`<div class="bar-row"><span>${l}</span><div class="bar-track"><div class="bar-fill" style="width:${v/base*100}%;background:${k}"></div></div><span class="v">${f(v)}/tháng</span></div>`).join('');
cap.innerHTML=`Giảm <b>${Math.round((1-cost/base)*100)}%</b>. Chưa trừ tiền chạy gateway. Và nhớ kiểm tra: model nhỏ có trả lời đủ tốt không? Cache có trả nhầm câu của khách này cho khách khác không?`;};c.addEventListener('input',draw);r.addEventListener('input',draw);draw();})();
})();
