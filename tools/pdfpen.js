/* PDF에 도장·서명 찍기, PDF 개인정보 가리기 */
'use strict';
{
const el=T.el;
/* 쪽을 넘기며 보는 화면. over(x,w,h)는 쪽 그림 위에 덧그린다 */
function viewer(id,over){
  const cv=el('canvas',{id:id+'-canvas',style:'box-shadow:0 2px 12px #0003'}),x=cv.getContext('2d'),label=el('b',{});let doc=null,n=1,bg=null,job=0;
  const b=(t,k)=>el('button',{type:'button',className:'lite',onclick:()=>v.go(n+k)},t),pre=b('이전 쪽',-1),nxt=b('다음 쪽',1);
  const v={cv,box:el('div',{className:'tool',style:'gap:10px'},el('div',{className:'canvasbox',style:'padding:12px'},cv),el('div',{style:'display:flex;align-items:center;justify-content:space-between;gap:8px'},pre,label,nxt)),
    get n(){return n},w:1,h:1,async open(d){doc=d;await v.go(1)},
    async go(k){if(k<1||k>doc.numPages)return;const me=++job;const p=await T.pdf.paint(doc,k,110);if(me!==job)return;n=k;bg=p.c;v.w=p.w;v.h=p.h;cv.width=bg.width;cv.height=bg.height;label.textContent=n+' / '+doc.numPages+'쪽';pre.disabled=n<2;nxt.disabled=n>=doc.numPages;v.turned?.();v.draw()},
    draw(){if(!bg)return;x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.drawImage(bg,0,0);over(x,cv.width,cv.height)},
    at(e){const r=cv.getBoundingClientRect();return[Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]}};return v}

T.make.pdfmark=root=>{
  let file=null,doc=null,pics=[],pic=null,marks={},sel=null,mm=20;const stat=T.stat(),out=T.results(),MM=72/25.4,list=()=>marks[view.n]||=[];
  const view=viewer('pdfmark',(x,W,H)=>{x.globalCompositeOperation='multiply';for(const m of list()){const [w,h]=size(m);x.drawImage(m.pic.c,m.x*W-w*W/2,m.y*H-h*H/2,w*W,h*H)}x.globalCompositeOperation='source-over';if(sel){const [w,h]=size(sel);x.strokeStyle='#d9404a';x.lineWidth=W/350;x.setLineDash([W/90,W/90]);x.strokeRect(sel.x*W-w*W/2,sel.y*H-h*H/2,w*W,h*H);x.setLineDash([])}});
  const size=m=>{const w=m.mm*MM;return[w/view.w,w*m.pic.c.height/m.pic.c.width/view.h]};
  const box=T.pdf.single('pdfmark',stat,async(f,d)=>{file=f;doc=d;marks={};sel=null;work.hidden=false;await view.open(d);touched()});
  const thumbs=el('div',{className:'thumbs'}),sz=el('input',{type:'range',min:5,max:90,value:20,id:'pdfmark-size'}),szt=el('span',{});sz.oninput=()=>{mm=+sz.value;if(sel)sel.mm=mm;touched()};
  const inp=el('input',{type:'file',id:'pdfmark-pic',accept:'image/*',style:'position:absolute;inset:0;opacity:0;width:100%'});inp.onchange=async()=>{const f=inp.files[0];inp.value='';if(!f)return;try{addPic(trim(await T.image(f,1200)))}catch(e){stat.say(e.message,true)}};
  /* 둘레의 빈 곳을 잘라야 크기를 mm로 맞출 수 있다 */
  function trim(c){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let a=c.width,b=c.height,r=-1,s=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(d[i+3]>20&&(d[i]<235||d[i+1]<235||d[i+2]<235)){if(x<a)a=x;if(x>r)r=x;if(y<b)b=y;if(y>s)s=y}}if(r<a)throw T.err('그림이 비어 있습니다.');const t=el('canvas',{width:r-a+1,height:s-b+1});t.getContext('2d').drawImage(c,-a,-b);return t}
  function addPic(c){pics.push(pic={c});pad.hidden=true;sel=null;touched();stat.say('찍을 자리를 누르세요.')}
  const pad=el('div',{className:'tool',hidden:true,style:'gap:8px'}),pc=el('canvas',{width:900,height:360,id:'pdfmark-pad',style:'width:100%;background:#fff;border-radius:14px;border:2px dashed var(--line);touch-action:none;display:block'}),px=pc.getContext('2d');px.lineWidth=9;px.lineCap=px.lineJoin='round';px.strokeStyle='#1b1b1f';
  const P=e=>{const r=pc.getBoundingClientRect();return[(e.clientX-r.left)*900/r.width,(e.clientY-r.top)*360/r.height]};pc.onpointerdown=e=>{pc.setPointerCapture(e.pointerId);px.beginPath();px.moveTo(...P(e));px.lineTo(...P(e));px.stroke();pc.onpointermove=e=>{px.lineTo(...P(e));px.stroke()}};pc.onpointerup=pc.onpointercancel=()=>pc.onpointermove=null;
  const lite=(t,f)=>el('button',{type:'button',className:'lite',onclick:f},t),clear=()=>px.clearRect(0,0,900,360);
  pad.append(el('p',{className:'hint'},'아래 칸에 손가락이나 마우스로 서명하세요'),pc,el('div',{className:'btns'},lite('다시 쓰기',clear),lite('이 서명 쓰기',()=>{try{addPic(trim(pc));clear()}catch{stat.say('서명을 먼저 써 주세요.',true)}})));
  const del=lite('고른 것 지우기',()=>{const a=list();a.splice(a.indexOf(sel),1);sel=null;touched()}),every=lite('모든 쪽 같은 자리에',()=>{for(let i=1;i<=doc.numPages;i++)if(i!==view.n)(marks[i]||=[]).push({...sel});touched();stat.say('모든 쪽에 넣었습니다.')});
  const total=()=>Object.values(marks).reduce((a,m)=>a+m.length,0);
  function touched(){out.show([]);thumbs.replaceChildren(...pics.map((p,i)=>{const b=el('button',{type:'button','aria-label':(i+1)+'번 도장','aria-pressed':p===pic,onclick:()=>{pic=p;sel=null;touched()}});b.style.background='#fff '+T.thumb(p.c)+' center/contain no-repeat';return b}));thumbs.hidden=!pics.length;szt.textContent=(sel||{mm}).mm+'mm';sz.value=(sel||{mm}).mm;del.disabled=!sel;every.disabled=!sel||doc?.numPages<2;go.draw();view.draw()}
  view.turned=()=>{sel=null;touched()};
  view.cv.onpointerdown=e=>{if(T.busy.pdfmark())return;const [a,b]=view.at(e);sel=list().findLast(m=>{const [w,h]=size(m);return Math.abs(a-m.x)<w/2&&Math.abs(b-m.y)<h/2});if(!sel){if(!pic){stat.say('도장 그림을 고르거나 서명을 먼저 써 주세요.',true);return}sel={pic,x:a,y:b,mm};list().push(sel);stat.say('')}
    const dx=sel.x-a,dy=sel.y-b,m=sel;view.cv.setPointerCapture(e.pointerId);view.cv.onpointermove=e=>{const [a,b]=view.at(e);m.x=a+dx;m.y=b+dy;view.draw()};touched()};view.cv.onpointerup=view.cv.onpointercancel=()=>view.cv.onpointermove=null;
  const go=T.runner('pdfmark',stat,()=>total()?total()+'곳에 찍어 저장':'찍을 자리를 눌러 주세요',()=>total()>0,async()=>{
    const {PDFDocument,degrees,BlendMode}=PDFLib;let p;try{p=await PDFDocument.load(await file.arrayBuffer())}catch{throw T.err('이 PDF는 편집 제한이 걸려 있거나 구조가 특이해 고칠 수 없습니다.')}
    const ims=new Map();for(const q of pics)if(Object.values(marks).some(a=>a.some(m=>m.pic===q)))ims.set(q,await p.embedPng(await(await T.blob(q.c,'image/png')).arrayBuffer()));
    p.getPages().forEach((g,i)=>{const R=(g.getRotation().angle%360+360)%360,b=g.getCropBox(),W=b.width,H=b.height,vw=R%180?H:W,vh=R%180?W:H;for(const m of marks[i+1]||[]){const w=m.mm*MM,h=w*m.pic.c.height/m.pic.c.width,x=m.x*vw-w/2,y=vh-m.y*vh-h/2,[X,Y]=R===0?[x,y]:R===90?[W-y,x]:R===180?[W-x,H-y]:[y,H-x];g.drawImage(ims.get(m.pic),{x:b.x+X,y:b.y+Y,width:w,height:h,rotate:degrees(R),blendMode:BlendMode.Multiply})}});
    out.show([{name:T.base(file.name)+'_날인.pdf',label:'완성',info:total()+'곳',blob:new Blob([await p.save()],{type:'application/pdf'})}]);stat.say('찍은 PDF를 만들었습니다. 열어서 자리를 확인해 주세요.')});
  const work=el('div',{className:'tool',hidden:true},el('div',{className:'btns'},el('label',{className:'lite',style:'position:relative;display:inline-flex;align-items:center;min-height:48px;border-radius:14px;font-weight:600;overflow:hidden;cursor:pointer'},'도장·서명 그림 고르기',inp),lite('직접 서명하기',()=>{pad.hidden=!pad.hidden})),pad,thumbs,view.box,el('label',{className:'f'},el('span',{},'가로 크기 ',szt),sz),el('div',{className:'btns'},del,every),go);
  root.append(work,box,stat,out,T.html('<details><summary>알아두실 점</summary><p>도장 그림이 없으면 도장·직인 만들기나 직인 배경 지우기에서 먼저 만들 수 있습니다. 흰 배경은 저절로 비칩니다.</p><p>그림을 얹는 방식이라 공인된 전자서명은 아닙니다. 기관 직인은 결재와 날인 규정에 맞게 쓰세요.</p></details>'));touched();
};

T.make.pdfhide=root=>{
  let file=null,doc=null,marks={},sel=null;const stat=T.stat(),out=T.results(),list=()=>marks[view.n]||=[],total=()=>Object.values(marks).reduce((a,m)=>a+m.length,0);
  const view=viewer('pdfhide',(x,W,H)=>{x.fillStyle='#000';for(const m of list())x.fillRect(m.x*W,m.y*H,m.w*W,m.h*H);if(sel){x.strokeStyle='#ff5a64';x.lineWidth=W/250;x.strokeRect(sel.x*W,sel.y*H,sel.w*W,sel.h*H)}});view.turned=()=>{sel=null;touched()};
  const box=T.pdf.single('pdfhide',stat,async(f,d)=>{file=f;doc=d;marks={};sel=null;work.hidden=false;await view.open(d);touched()}),lite=(t,f)=>el('button',{type:'button',className:'lite',onclick:f},t);
  view.cv.onpointerdown=e=>{if(T.busy.pdfhide())return;const [a,b]=view.at(e),hit=list().findLast(m=>a>m.x&&a<m.x+m.w&&b>m.y&&b<m.y+m.h),m={x:a,y:b,w:0,h:0};view.cv.setPointerCapture(e.pointerId);let on=false;
    view.cv.onpointermove=e=>{const [c,d]=view.at(e);if(!on){if(Math.hypot((c-a)*view.w,(d-b)*view.h)<4)return;on=true;list().push(m);sel=m}m.x=Math.min(a,c);m.y=Math.min(b,d);m.w=Math.abs(c-a);m.h=Math.abs(d-b);view.draw()};
    view.cv.onpointerup=view.cv.onpointercancel=()=>{view.cv.onpointermove=view.cv.onpointerup=null;if(!on)sel=hit||null;touched()}};
  const del=lite('고른 곳 지우기',()=>{const a=list();a.splice(a.indexOf(sel),1);sel=null;touched()});
  const word=el('input',{type:'text',id:'pdfhide-word',placeholder:'예: 홍길동, 남원시'});
  const find=lite('찾아서 가리기',async()=>{if(T.busy.pdfhide())return;find.disabled=true;let n=0,chars=0;try{
    const res=[...T.secret.map(s=>s.re),...word.value.split(/[,\n]/).map(s=>s.trim()).filter(Boolean).map(s=>new RegExp([...s.replace(/\s/g,'')].map(c=>c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g'))];
    for(let p=1;p<=doc.numPages;p++){stat.say(doc.numPages+'쪽 중 '+p+'쪽을 찾는 중');const {items,vp}=await T.pdf.text(doc,p);let s='';const at=[];
      for(const t of items){at.push([s.length,t]);s+=t.str;chars+=t.str.trim().length;if(t.hasEOL)s+='\n'}
      for(const re of res)for(const h of s.matchAll(re)){const a=h.index,b=a+h[0].length;let any=false;for(const [o,t] of at){const i=Math.max(0,a-o),j=Math.min(t.str.length,b-o);if(j<=i)continue;any=true;
          /* 한 조각 안에서 글자 폭의 비율로 자리를 잡는다. 한글은 숫자의 두 배로 본다 */
          const wt=q=>[...q].reduce((v,c)=>v+(/[ -~]/.test(c)?.55:1),0),all=wt(t.str)||1,u=wt(t.str.slice(0,i))/all,w=wt(t.str.slice(i,j))/all,fs=Math.hypot(t.transform[2],t.transform[3])||10,L=Math.hypot(t.transform[0],t.transform[1])||1,cx=t.transform[0]/L,cy=t.transform[1]/L,pad=fs*.3;
          const c=[[u*t.width-pad,-fs*.3],[(u+w)*t.width+pad,-fs*.3],[u*t.width-pad,fs*1.05],[(u+w)*t.width+pad,fs*1.05]].map(([X,Y])=>vp.convertToViewportPoint(t.transform[4]+X*cx-Y*cy,t.transform[5]+X*cy+Y*cx)),xs=c.map(q=>q[0]/vp.width),ys=c.map(q=>q[1]/vp.height),x=Math.max(0,Math.min(...xs)),y=Math.max(0,Math.min(...ys));
          (marks[p]||=[]).push({x,y,w:Math.min(1,Math.max(...xs))-x,h:Math.min(1,Math.max(...ys))-y})}if(any)n++}}
    stat.say(!chars?'이 PDF는 스캔한 그림이라 글자를 찾을 수 없습니다. 가릴 곳을 직접 끌어서 덮어 주세요.':n?n+'곳을 찾아 가렸습니다. 빠진 곳이 없는지 쪽마다 확인해 주세요.':'찾은 곳이 없습니다. 직접 끌어서 가려 주세요.',!n)}catch(e){console.error(e);stat.say('찾는 중에 문제가 생겼습니다. 직접 끌어서 가려 주세요.',true)}find.disabled=false;touched()});
  function touched(){out.show([]);del.disabled=!sel;go.draw();view.draw()}
  const go=T.runner('pdfhide',stat,()=>total()?total()+'곳 가려서 저장':'가릴 곳을 끌어서 덮어 주세요',()=>total()>0,async()=>{
    /* 글자가 숨은 채로 남지 않게 모든 쪽을 그림으로 바꿔 새 PDF를 만든다 */
    const p=await PDFLib.PDFDocument.create();for(let n=1;n<=doc.numPages;n++){stat.say(doc.numPages+'쪽 중 '+n+'쪽을 만드는 중');const {c,w,h}=await T.pdf.paint(doc,n,200),x=c.getContext('2d');x.fillStyle='#000';for(const m of marks[n]||[])x.fillRect(Math.floor(m.x*c.width),Math.floor(m.y*c.height),Math.ceil(m.w*c.width)+1,Math.ceil(m.h*c.height)+1);
      const j=await p.embedJpg(await(await T.blob(c,'image/jpeg',.85)).arrayBuffer());c.width=c.height=0;p.addPage([w,h]).drawImage(j,{x:0,y:0,width:w,height:h})}
    out.show([{name:'가림_'+T.base(file.name)+'.pdf',label:'완성',info:total()+'곳 가림',blob:new Blob([await p.save()],{type:'application/pdf'})}]);stat.say('가린 PDF를 만들었습니다. 보내기 전에 빠진 곳과 파일 이름의 개인정보도 확인해 주세요.')});
  const work=el('div',{className:'tool',hidden:true},el('label',{className:'f'},'함께 찾을 말 (이름, 주소 등을 쉼표로 구분)',word),el('div',{className:'btns'},find,del),el('p',{className:'hint'},'찾기는 주민번호, 전화번호, 이메일, 계좌·카드번호도 함께 찾습니다. 빠진 곳은 끌어서 덮으세요.'),view.box,go);
  root.append(work,box,stat,out,T.html('<details><summary>알아두실 점</summary><p>가린 자리의 글자는 파일에서 완전히 사라져 복사하거나 되돌릴 수 없습니다. 대신 모든 쪽이 그림으로 바뀌어 글자 검색이 되지 않습니다.</p><p>자동 찾기는 빠뜨릴 수 있습니다. 보내기 전에 쪽마다 눈으로 확인하세요. 원본은 그대로 남습니다.</p></details>'));touched();
};
}
