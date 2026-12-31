/* PDF 쪽 정리, PDF를 사진으로, PDF 용량 줄이기. 쪽을 그리는 일은 pdf.js가 맡는다 */
'use strict';
{
const el=T.el, at=p=>new URL('lib/pdfjs/'+p,document.baseURI).href;let lib;
const load=()=>lib??=import(at('pdf.js')).then(m=>{m.GlobalWorkerOptions.workerSrc=at('worker.js');return m},e=>{lib=null;throw e});
async function openPdf(f){const m=await load();try{return await m.getDocument({data:new Uint8Array(await f.arrayBuffer()),cMapUrl:at('cmaps/'),cMapPacked:true,standardFontDataUrl:at('standard_fonts/'),isEvalSupported:false}).promise}
  catch(e){console.error(e);throw T.err(f.name+': '+(e.name==='PasswordException'?'암호가 걸려 있어 열 수 없습니다. 암호를 푼 파일로 다시 해 주세요.':'PDF로 열 수 없는 파일입니다.'))}}
/* dpi가 0이면 폭 160픽셀 미리보기 */
async function paint(doc,n,dpi,gray){const p=await doc.getPage(n),b=p.getViewport({scale:1});let k=dpi?dpi/72:200/b.width;k=Math.min(k,Math.sqrt(16e6/(b.width*b.height)));const v=p.getViewport({scale:k}),c=el('canvas',{width:Math.round(v.width),height:Math.round(v.height)}),x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await p.render({canvasContext:x,viewport:v,intent:dpi?'print':'display'}).promise;p.cleanup();
  if(gray){const im=x.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=d[i]*.3+d[i+1]*.59+d[i+2]*.11;x.putImageData(im,0,0)}return{c,w:b.width,h:b.height}}
/* PDF 하나를 고르는 공통 부분 */
const single=(id,stat,onOpen)=>{const box=T.picker({id,label:'PDF 고르기',again:'다른 PDF 고르기',hint:'한 번에 하나씩',accept:'application/pdf,.pdf',on:async([f])=>{stat.say('파일을 읽는 중');try{const d=await openPdf(f);box.small(true);stat.say('');await onOpen(f,d)}catch(e){console.error(e);stat.say(e.user?e.message:'파일을 읽지 못했습니다. ('+e.message+')',true)}}});return box};

T.pdf={paint,single,async text(doc,n){const p=await doc.getPage(n);return{items:(await p.getTextContent()).items.filter(i=>'str'in i),vp:p.getViewport({scale:1})}}};
T.make.pdfpages=root=>{
  let file=null,doc=null,pages=[],num='none',job=0;const stat=T.stat(),out=T.results(),grid=el('div',{className:'pgrid'}),info=el('p',{});
  const box=single('pdfpages',stat,async(f,d)=>{file=f;doc=d;pages=Array.from({length:d.numPages},(_,i)=>({n:i+1,turn:0}));out.show([]);work.hidden=false;draw();const me=++job;for(const p of [...pages]){if(me!==job)return;try{p.pic=(await paint(d,p.n,0)).c;draw(p)}catch(e){console.warn(e)}}});
  const go=T.runner('pdfpages',stat,()=>pages.length?'PDF로 저장 ('+pages.length+'쪽)':'남은 쪽이 없습니다',()=>pages.length>0,make);
  const all=el('button',{type:'button',className:'lite',onclick:()=>{for(const p of pages)p.turn=(p.turn+90)%360;draw()}},'모두 돌리기'),back=el('button',{type:'button',className:'lite',onclick:()=>{const old=new Map(pages.map(p=>[p.n,p.pic]));pages=Array.from({length:doc.numPages},(_,i)=>({n:i+1,turn:0,pic:keep.get(i+1)||old.get(i+1)}));draw()}},'처음으로');
  const keep=new Map(),work=el('div',{className:'tool',hidden:true},info,el('p',{className:'hint pc'},'쪽을 끌어서 순서를 바꿀 수 있습니다'),grid,el('div',{className:'btns'},all,back),el('div',{},el('h2',{},'쪽 번호 넣기'),T.seg([['none','안 넣기'],['center','아래 가운데'],['right','아래 오른쪽']],num,v=>{num=v;out.show([])},'쪽 번호')),go);
  const svg=d=>T.html('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>');
  function draw(one){
    out.show([]);if(one){keep.set(one.n,one.pic);if(one.e){one.e.querySelector('.pv').replaceChildren(one.pic);fit(one)}return}
    info.replaceChildren(el('b',{},file.name),' · '+doc.numPages+'쪽 중 '+pages.length+'쪽 남김');
    grid.replaceChildren(...pages.map((p,i)=>{const b=(d,l,f,off)=>el('button',{type:'button','aria-label':p.n+'쪽 '+l,title:l,disabled:!!off,onclick:f},svg(d)),mv=k=>()=>{pages.splice(i+k,0,...pages.splice(i,1));draw()};
      p.e=el('div',{className:'pg'},el('div',{className:'pv'},p.pic||''),el('small',{},(i+1)+(p.n!==i+1?' (원래 '+p.n+')':'')),el('div',{className:'pb'},b('M15 5l-7 7 7 7','앞으로',mv(-1),!i),b('M20 11a8 8 0 1 0-2.300 6.200M20 4v7h-7','돌리기',()=>{p.turn=(p.turn+90)%360;draw()}),b('M6 6l12 12M18 6 6 18','빼기',()=>{pages.splice(i,1);draw()}),b('M9 5l7 7-7 7','뒤로',mv(1),i===pages.length-1)));p.e.page=p;if(p.pic)fit(p);return p.e}));go.draw()}
  function fit(p){const s=p.turn%180?Math.min(1,p.pic.width/p.pic.height,p.pic.height/p.pic.width):1;p.pic.style.transform='rotate('+p.turn+'deg) scale('+s+')'}
  grid.onpointerdown=e=>{const g=e.target.closest('.pg');if(e.pointerType!=='mouse'||e.button||!g||e.target.closest('button'))return;e.preventDefault();let on=false;const X=e.clientX,Y=e.clientY;
    const move=e=>{if(!on&&Math.hypot(e.clientX-X,e.clientY-Y)<6)return;on=true;g.classList.add('held');const o=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.pg');if(o&&o!==g&&o.parentNode===grid){const r=o.getBoundingClientRect(),a=[...grid.children],down=a.indexOf(g)<a.indexOf(o);if(down?e.clientX>r.left+r.width*.4:e.clientX<r.left+r.width*.6)o[down?'after':'before'](g)}};
    const end=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);if(on){pages=[...grid.children].map(x=>x.page);draw()}};addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end)};
  async function make(){
    const {PDFDocument,StandardFonts,degrees,rgb}=PDFLib;let src;try{src=await PDFDocument.load(await file.arrayBuffer())}catch{throw T.err('이 PDF는 편집 제한이 걸려 있거나 구조가 특이해 고칠 수 없습니다.')}
    const p=await PDFDocument.create(),font=num!=='none'&&await p.embedFont(StandardFonts.Helvetica),cs=await p.copyPages(src,pages.map(x=>x.n-1));
    cs.forEach((g,i)=>{const R=((g.getRotation().angle+pages[i].turn)%360+360)%360;g.setRotation(degrees(R));p.addPage(g);if(!font)return;
      const b=g.getCropBox(),W=b.width,H=b.height,vw=R%180?H:W,t=num==='center'?'- '+(i+1)+' -':(i+1)+' / '+cs.length,s=10.5,tw=font.widthOfTextAtSize(t,s),x=num==='center'?(vw-tw)/2:vw-tw-34,y=22;
      const [px,py]=R===0?[x,y]:R===90?[W-y,x]:R===180?[W-x,H-y]:[y,H-x];g.drawText(t,{x:b.x+px,y:b.y+py,size:s,font,color:rgb(.15,.15,.15),rotate:degrees(R)})});
    out.show([{name:T.base(file.name)+'_정리.pdf',label:'완성',info:cs.length+'쪽',blob:new Blob([await p.save()],{type:'application/pdf'})}]);stat.say('정리한 PDF를 만들었습니다.')}
  root.append(T.html('<style>.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px}.pg{background:var(--fill);border-radius:14px;padding:8px;text-align:center;user-select:none}.pg.held{outline:3px solid var(--hot);opacity:.75}.pv{height:170px;display:grid;place-items:center;overflow:hidden}.pv canvas{max-width:100%;max-height:170px;background:#fff;box-shadow:0 1px 6px #0003;transition:transform .15s}.pg small{display:block;margin:6px 0 2px;color:var(--soft);font-weight:600;font-size:13px}.pb{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.pb button{background:none;padding:0;min-height:44px;display:grid;place-items:center;color:var(--hotink)}.pb button:disabled{opacity:.25}.pb svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}@media(hover:hover) and (pointer:fine){.pg{cursor:grab}}</style>'),work,box,stat,out,T.html('<details><summary>알아두실 점</summary><p>글자와 화질은 그대로 유지됩니다. 원본 파일은 바뀌지 않습니다.</p><p>쪽 번호는 정리한 순서대로 1부터 매깁니다.</p></details>'));
};

T.make.pdfimg=root=>{
  let file=null,doc=null,dpi=150,type='image/jpeg';const stat=T.stat(),out=T.results(),info=el('p',{}),pick=el('input',{type:'text',id:'pdfimg-pages',placeholder:'비우면 모든 쪽. 예: 1-3, 5'});const reset=()=>{out.show([]);stat.say('')};pick.oninput=reset;
  const box=single('pdfimg',stat,(f,d)=>{file=f;doc=d;out.show([]);info.replaceChildren(el('b',{},f.name),' · '+d.numPages+'쪽');work.hidden=false;go.draw()});
  const go=T.runner('pdfimg',stat,()=>'사진으로 바꾸기',()=>!!doc,async()=>{
    const N=doc.numPages,ns=[...new Set((pick.value.trim()?pick.value.split(',').filter(t=>t.trim()):['1-'+N]).flatMap(t=>{const m=t.trim().match(/^(\d+)(?:\s*[-~]\s*(\d+))?$/),a=+m?.[1],b=+(m?.[2]||a);if(!m||a<1||b>N||a>b)throw T.err('"'+t.trim()+'"를 확인해 주세요. 이 파일은 '+N+'쪽까지 있습니다.');return Array.from({length:b-a+1},(_,i)=>a+i)}))],ext=type==='image/png'?'.png':'.jpg',res=[];
    for(const [i,n] of ns.entries()){stat.say(ns.length+'쪽 중 '+(i+1)+'번째를 바꾸는 중');const {c}=await paint(doc,n,dpi);res.push({name:T.base(file.name)+'_'+String(n).padStart(String(N).length,'0')+'쪽'+ext,label:n+'쪽',pic:T.thumb(c),info:c.width+' × '+c.height,blob:await T.blob(c,type,.92)});c.width=c.height=0}
    out.show(res,T.base(file.name)+'_사진.zip');stat.say(res.length+'장을 만들었습니다.')});
  const work=el('div',{className:'tool',hidden:true},info,el('label',{className:'f'},'바꿀 쪽',pick),el('div',{},el('h2',{},'선명도'),T.seg([[100,'작게'],[150,'보통'],[250,'선명하게']],dpi,v=>{dpi=v;reset()},'선명도')),el('div',{},el('h2',{},'저장 형식'),T.seg([['image/jpeg','JPG'],['image/png','PNG']],type,v=>{type=v;reset()},'저장 형식')),go);
  root.append(work,box,stat,out,T.html('<details><summary>알아두실 점</summary><p>한글 문서에 PDF 내용을 그림으로 넣을 때 쓰면 좋습니다. 글자가 많은 쪽은 PNG가 더 깨끗합니다.</p></details>'));
};

T.make.pdfsmall=root=>{
  let file=null,doc=null,level=1,gray=false;const LV=[[110,.55],[150,.68],[200,.8]],stat=T.stat(),out=T.results(),info=el('p',{}),g=el('input',{type:'checkbox',id:'pdfsmall-gray'});g.onchange=()=>{gray=g.checked;out.show([])};
  const box=single('pdfsmall',stat,(f,d)=>{file=f;doc=d;out.show([]);info.replaceChildren(el('b',{},f.name),' · '+d.numPages+'쪽 · '+T.size(f.size));work.hidden=false;go.draw()});
  const go=T.runner('pdfsmall',stat,()=>'용량 줄이기',()=>!!doc,async()=>{
    const [dpi,q]=LV[level],p=await PDFLib.PDFDocument.create();
    for(let n=1;n<=doc.numPages;n++){stat.say(doc.numPages+'쪽 중 '+n+'쪽을 줄이는 중');const {c,w,h}=await paint(doc,n,dpi,gray),j=await p.embedJpg(await(await T.blob(c,'image/jpeg',q)).arrayBuffer());c.width=c.height=0;p.addPage([w,h]).drawImage(j,{x:0,y:0,width:w,height:h})}
    const blob=new Blob([await p.save()],{type:'application/pdf'});if(blob.size>=file.size*.95){stat.say('이 PDF는 이미 작아서 줄지 않습니다. 원본을 그대로 쓰는 편이 낫습니다. ('+T.size(file.size)+' → '+T.size(blob.size)+')',true);return}
    out.show([{name:T.base(file.name)+'_줄임.pdf',label:'완성',info:T.size(file.size)+' → ',blob}]);stat.say(Math.round((1-blob.size/file.size)*100)+'% 줄었습니다. 글자가 잘 보이는지 열어서 확인해 주세요.')});
  const work=el('div',{className:'tool',hidden:true},info,el('div',{},el('h2',{},'줄이는 정도'),T.seg([[0,'많이'],[1,'보통'],[2,'조금']],level,v=>{level=v;out.show([])},'줄이는 정도')),el('label',{className:'chk'},g,'흑백으로 바꾸기'),go);
  root.append(work,box,stat,out,T.html('<details><summary>알아두실 점</summary><p>스캔한 서류나 사진이 많은 PDF에 효과가 큽니다. 한글이나 워드로 만든 PDF는 대개 줄지 않습니다.</p><p>모든 쪽이 그림으로 바뀌어 글자를 검색하거나 복사할 수 없게 됩니다. 원본은 따로 보관하세요.</p></details>'));
};
}
