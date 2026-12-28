/* PDF 합치기와 나누기 */
'use strict';
{
const el=T.el, A4=[595.28,841.89];
const openPdf=async f=>{try{return await PDFLib.PDFDocument.load(await f.arrayBuffer())}catch(e){throw T.err(f.name+': '+(/encrypt/i.test(e.message)?'암호나 편집 제한이 걸려 있어 열 수 없습니다. 제한을 푼 파일로 다시 해 주세요.':'PDF로 열 수 없는 파일입니다.'))}};
const toBlob=async p=>new Blob([await p.save()],{type:'application/pdf'});
T.make.pdf=root=>{
  let items=[];const stat=T.stat(),out=T.results();
  const box=T.picker({id:'pdf',label:'PDF나 사진 고르기',again:'파일 더 넣기',hint:'올린 순서대로 묶습니다',accept:'application/pdf,.pdf,image/*,.heic,.heif',multiple:true,on:async files=>{
    stat.say('파일을 읽는 중');const bad=[];
    for(const file of files)try{if(/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name)){const doc=await openPdf(file);items.push({file,doc,n:doc.getPageCount()})}else{const c=await T.image(file,2400);items.push({file,c,n:1,pic:T.thumb(c)})}}catch(e){bad.push(e.message)}
    changed();stat.say(bad.join(' '),bad.length)}});
  const list=T.list({items:()=>items,name:x=>x.file.name,info:x=>x.n+'쪽 · '+T.size(x.file.size),pic:x=>x.pic,on:changed,locked:()=>T.busy.pdf()});
  const hint=el('p',{className:'hint pc'},'파일을 끌어서 순서를 바꿀 수 있습니다');
  const go=T.runner('pdf',stat,()=>items.length>1||items[0]?.c?items.length+'개 합치기 ('+items.reduce((a,x)=>a+x.n,0)+'쪽)':'파일을 2개 이상 골라 주세요',()=>items.length>1||!!items[0]?.c,async()=>{
    const p=await PDFLib.PDFDocument.create();
    for(const x of items)if(x.doc)for(const g of await p.copyPages(x.doc,x.doc.getPageIndices()))p.addPage(g);
      else{const j=await p.embedJpg(await(await T.blob(flat(x.c),'image/jpeg',.9)).arrayBuffer()),[W,H]=x.c.width>x.c.height?[A4[1],A4[0]]:A4,k=Math.min((W-56)/j.width,(H-56)/j.height);p.addPage([W,H]).drawImage(j,{x:(W-j.width*k)/2,y:(H-j.height*k)/2,width:j.width*k,height:j.height*k})}
    out.show([{name:T.title(items.map(x=>x.file.name),'.pdf'),label:'완성',info:p.getPageCount()+'쪽',blob:await toBlob(p)}]);stat.say('하나로 묶었습니다.')});
  const flat=c=>{const t=el('canvas',{width:c.width,height:c.height}),q=t.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,t.width,t.height);q.drawImage(c,0,0);return t};
  function changed(){out.show([]);stat.say('');list.draw();hint.hidden=items.length<2;box.small(items.length>0);go.draw()}
  root.append(list,hint,box,go,stat,out,T.html('<details><summary>알아두실 점</summary><p>PDF는 글자와 화질이 그대로 유지됩니다. 사진은 A4 한 쪽에 한 장씩 들어갑니다.</p><p>입력칸이 있는 PDF 서식은 합치면 입력 기능이 사라질 수 있습니다.</p></details>'));changed();
};
T.make.pdfcut=root=>{
  let doc=null,file=null,mode='pick';const stat=T.stat(),out=T.results();
  const box=T.picker({id:'pdfcut',label:'PDF 고르기',again:'다른 PDF 고르기',hint:'한 번에 하나씩 나눕니다',accept:'application/pdf,.pdf',on:async([f])=>{stat.say('파일을 읽는 중');out.show([]);try{doc=await openPdf(f);file=f;info.replaceChildren(el('b',{},f.name),' · '+doc.getPageCount()+'쪽');work.hidden=false;box.small(true);stat.say('')}catch(e){stat.say(e.message,true)}draw()}});
  const info=el('p',{}),pick=el('input',{type:'text',id:'pdfcut-pages',placeholder:'예: 1-3, 5, 8-10'}),each=el('input',{type:'number',min:1,value:2,id:'pdfcut-each',inputMode:'numeric'});
  const L1=el('label',{className:'f'},'뽑을 쪽 (쉼표로 나누면 파일도 따로 만들어집니다)',pick),L2=el('label',{className:'f',hidden:true},'한 파일에 넣을 쪽수',each);
  const one=el('input',{type:'checkbox',id:'pdfcut-one'}),L3=el('label',{className:'chk'},one,'뽑은 쪽을 한 파일로 묶기');
  const draw=()=>{L1.hidden=L3.hidden=mode!=='pick';L2.hidden=mode!=='each';go.draw()};
  pick.oninput=each.oninput=one.onchange=()=>{out.show([]);stat.say('');go.draw()};
  function groups(){
    const n=doc.getPageCount(),k=mode==='all'?1:Math.floor(+each.value);
    if(mode!=='pick'){if(!(k>=1))throw T.err('쪽수를 1 이상으로 적어 주세요.');const g=[];for(let i=1;i<=n;i+=k)g.push([i,Math.min(n,i+k-1)]);return g.map(seq)}
    const g=pick.value.split(/[,，\s]+(?![-~])/).filter(Boolean).map(t=>{const m=t.match(/^(\d+)(?:\s*[-~]\s*(\d+))?$/);if(!m)throw T.err('"'+t+'"를 알아볼 수 없습니다. 1-3, 5처럼 적어 주세요.');const a=+m[1],b=+(m[2]||a);if(a<1||b>n||a>b)throw T.err('"'+t+'"는 범위를 벗어납니다. 이 파일은 '+n+'쪽까지 있습니다.');return seq([a,b])});
    return one.checked&&g.length?[g.flat()]:g}
  const seq=([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i);
  const go=T.runner('pdfcut',stat,()=>!doc?'PDF를 먼저 골라 주세요':mode==='pick'?'고른 쪽 뽑기':'나누기',()=>doc&&(mode!=='pick'||pick.value.trim()),async()=>{
    const g=groups(),res=[],w=String(doc.getPageCount()).length;if(g.length>300)throw T.err('파일이 '+g.length+'개나 만들어집니다. 300개 이하가 되게 나눠 주세요.');
    for(const [i,ps] of g.entries()){const p=await PDFLib.PDFDocument.create();for(const c of await p.copyPages(doc,ps.map(x=>x-1)))p.addPage(c);
      const run=ps.every((v,j)=>!j||v===ps[j-1]+1),z=v=>String(v).padStart(w,'0'),t=run?z(ps[0])+(ps.length>1?'-'+z(ps.at(-1)):'')+'쪽':'뽑은 쪽';
      let name=T.base(file.name)+'_'+t+'.pdf';for(let q=2;res.some(o=>o.name===name);q++)name=T.base(file.name)+'_'+t+' ('+q+').pdf';
      res.push({name,label:(i+1)+'/'+g.length,info:ps.length+'쪽',blob:await toBlob(p)})}
    out.show(res,T.base(file.name)+'_나눔.zip');stat.say(res.length+'개 파일을 만들었습니다.')});
  const work=el('div',{className:'tool',hidden:true},info,T.seg([['pick','쪽 고르기'],['each','몇 쪽씩'],['all','한 쪽씩']],mode,v=>{mode=v;out.show([]);draw()},'나누는 방법'),L1,L3,L2);
  root.append(work,box,go,stat,out);draw();
};
}
