/* 엑셀 나누기: 고른 칸의 값이 같은 줄끼리 시트나 파일로 나눈다 */
'use strict';
T.make.exsplit=root=>{
  const el=T.el;let book=null,mode='files';const stat=T.stat(),out=T.results(),reset=()=>{out.show([]);stat.say('')};
  const box=T.picker({id:'exsplit',label:'엑셀 파일 고르기',again:'다른 파일 고르기',hint:'xlsx, xls, csv',accept:'.xlsx,.xlsm,.xls,.csv',on:async([f])=>{stat.say('파일을 읽는 중');try{book=await T.readBook(f);sh.replaceChildren(...book.wb.worksheets.map((s,i)=>el('option',{value:i},s.name)));guess();fields();box.small(true);work.hidden=false;reset()}catch(e){console.error(e);stat.say(e.user?e.message:f.name+': 열 수 없는 파일입니다. 암호가 걸려 있으면 풀고 다시 해 주세요.',true)}go.draw()}});
  const plain=v=>v&&typeof v==='object'&&('formula'in v||'sharedFormula'in v)?v.result??null:v;
  const show=v=>{v=plain(v);if(v==null)return'';if(v instanceof Date)return v.toISOString().slice(0,10);if(typeof v==='object')return(v.richText?v.richText.map(t=>t.text).join(''):v.text&&typeof v.text==='object'?show(v.text):v.text??v.error??'')+'';return String(v)};
  const sh=el('select',{id:'exsplit-sheet'}),hd=el('input',{type:'number',min:1,max:20,value:1,id:'exsplit-head',inputMode:'numeric'}),col=el('select',{id:'exsplit-col'}),info=el('p',{className:'stat'});
  const ws=()=>book.wb.worksheets[+sh.value||0],H=()=>Math.max(1,Math.floor(+hd.value)||1);
  /* 채워진 칸이 가장 많은 첫 줄을 제목 줄로 짐작한다 */
  function guess(){let best=0,at=1;for(let i=1;i<=Math.min(10,ws().rowCount);i++){const s=new Set();ws().getRow(i).eachCell(c=>{if(!c.isMerged||c.master===c)if(show(c.value).trim())s.add(c.col)});if(s.size>best){best=s.size;at=i}}hd.value=at}
  function fields(){const r=ws().getRow(H()),o=[];for(let i=1;i<=ws().columnCount;i++){const t=show(r.getCell(i).value).trim();if(t)o.push(el('option',{value:i},t))}col.replaceChildren(...o);count()}
  function groups(){const m=new Map(),s=ws(),c=+col.value;for(let i=H()+1;i<=s.rowCount;i++){const r=s.getRow(i);let any=false;r.eachCell(x=>{if(show(x.value).trim())any=true});if(!any)continue;const k=show(r.getCell(c).value).trim()||'빈칸';(m.get(k)||m.set(k,[]).get(k)).push(i)}return m}
  function count(){reset();const g=groups(),a=[...g].map(([k,v])=>k+' '+v.length+'줄');info.textContent=g.size?g.size+'묶음: '+a.slice(0,8).join(', ')+(a.length>8?' 외':''):'나눌 자료가 없습니다';go.draw()}
  sh.onchange=()=>{guess();fields()};hd.oninput=fields;col.onchange=count;
  function put(d,rows){const s=ws();for(let i=1;i<=s.columnCount;i++){const c=s.getColumn(i);if(c.width)d.getColumn(i).width=c.width;if(c.hidden)d.getColumn(i).hidden=true}
    [...Array.from({length:H()},(_,i)=>i+1),...rows].forEach((n,k)=>{const r=s.getRow(n),q=d.getRow(k+1);if(r.height)q.height=r.height;r.eachCell({includeEmpty:true},(a,j)=>{const b=q.getCell(j);b.style=structuredClone(a.style||{});b.value=n>H()&&a.isMerged?plain(a.master.value):!a.isMerged||a.master===a?plain(a.value):null})});
    for(const m of s.model.merges||[]){const e=+m.match(/(\d+)$/)[1];if(e<=H())d.mergeCellsWithoutStyle(m)}d.views=[{state:'frozen',ySplit:H()}]}
  const go=T.runner('exsplit',stat,()=>'나누기',()=>!!book&&col.options.length>0&&groups().size>0,async()=>{
    const g=[...groups()],base=T.base(book.file.name),type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',save=async w=>new Blob([await w.xlsx.writeBuffer()],{type});
    if(g.length>300)throw T.err('묶음이 '+g.length+'개나 됩니다. 이름처럼 값이 모두 다른 칸 대신 담당자, 분류 같은 칸을 골라 주세요.');
    const used=new Set(),safe=(k,max)=>{const b=T.clean(k.replace(/[[\]]/g,' ')).replace(/^'|'$/g,'').slice(0,max)||'빈칸';let t=b;for(let i=2;used.has(t.toLowerCase());i++)t=b.slice(0,max-5)+' ('+i+')';used.add(t.toLowerCase());return t};
    if(mode==='sheets'){const w=new ExcelJS.Workbook();for(const [k,r] of g)put(w.addWorksheet(safe(k,31)),r);out.show([{name:base+'_나눔.xlsx',label:'완성',info:'시트 '+g.length+'개',blob:await save(w)}])}
    else{const res=[];for(const [i,[k,r]] of g.entries()){stat.say(g.length+'개 중 '+(i+1)+'번째를 만드는 중');const w=new ExcelJS.Workbook();put(w.addWorksheet('자료'),r);res.push({name:base+'_'+safe(k,60)+'.xlsx',label:String(i+1),info:r.length+'줄',blob:await save(w)})}out.show(res,base+'_나눔.zip')}
    stat.say(g.length+'묶음으로 나눴습니다. 모두 '+g.reduce((a,x)=>a+x[1].length,0).toLocaleString()+'줄입니다.')});
  const work=el('div',{className:'tool',hidden:true},el('div',{className:'two'},el('label',{className:'f'},'시트',sh),el('label',{className:'f'},'제목이 있는 줄',hd)),el('label',{className:'f'},'나누는 기준 칸',col),info,el('div',{},el('h2',{},'저장 방법'),T.seg([['files','파일 여러 개'],['sheets','한 파일에 시트별로']],mode,v=>{mode=v;reset()},'저장 방법')),go);
  root.append(work,box,stat,out,T.html('<details><summary>알아두실 점</summary><p>전체 명단을 담당자별, 사업별, 월별 파일로 나눌 때 씁니다. 위쪽 제목 줄은 모든 파일에 똑같이 들어갑니다.</p><p>수식은 계산된 값으로 바뀝니다. 예전 형식(xls)과 csv는 색과 테두리가 사라집니다.</p></details>'));go.draw();
};
