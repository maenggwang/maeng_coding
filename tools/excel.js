/* 엑셀 합치기 */
'use strict';
/* 예전 xls와 csv는 값만 옮겨 새 형식으로 바꾼 뒤 읽는다 */
T.readBook=async file=>{
    let data=await file.arrayBuffer();const head=new Uint8Array(data,0,Math.min(2,data.byteLength)),zip=head[0]===0x50&&head[1]===0x4b;
    if(!zip){await T.load('lib/xlsx.full.min.js');let b;
      if(/\.csv$/i.test(file.name)){let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{t=new TextDecoder('euc-kr').decode(data)}b=XLSX.read(t,{type:'string',raw:true});
        for(const s of Object.values(b.Sheets))for(const [k,c] of Object.entries(s))if(k[0]!=='!'&&c.t==='s'&&/^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(c.v)){c.t='n';c.v=+c.v}}
      else b=XLSX.read(data,{cellDates:false,cellNF:true});
      data=XLSX.write(b,{type:'array',bookType:'xlsx'})}
    const wb=new ExcelJS.Workbook();await wb.xlsx.load(data);if(!wb.worksheets.length)throw T.err(file.name+': 시트가 없습니다.');return{file,wb,old:!zip}};
T.make.excel=root=>{
  const el=T.el;let items=[],mode='sheets';const stat=T.stat(),out=T.results();
  const box=T.picker({id:'excel',label:'엑셀 파일 고르기',again:'파일 더 넣기',hint:'xlsx, xls, csv',accept:'.xlsx,.xlsm,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv',multiple:true,on:async files=>{
    stat.say('파일을 읽는 중');const bad=[];for(const f of files)try{items.push(await T.readBook(f))}catch(e){console.error(e);bad.push(e.user?e.message:f.name+': 열 수 없는 파일입니다. 암호가 걸려 있으면 풀고 다시 해 주세요.')}changed();stat.say(bad.join(' '),bad.length)}});
  const list=T.list({items:()=>items,name:x=>x.file.name,info:x=>'시트 '+x.wb.worksheets.length+'개 · '+T.size(x.file.size),on:changed,locked:()=>T.busy.excel()});
  const hint=el('p',{className:'hint pc'},'파일을 끌어서 순서를 바꿀 수 있습니다');
  const head=el('input',{type:'number',min:0,max:20,value:1,id:'excel-head',inputMode:'numeric'}),from=el('input',{type:'checkbox',id:'excel-from',checked:true});head.oninput=from.onchange=()=>{out.show([]);stat.say('')};
  const rows=el('div',{className:'tool',hidden:true},el('label',{className:'f'},'제목 줄 수 (첫 파일에서만 가져옵니다)',head),el('label',{className:'chk'},from,'맨 끝 칸에 원본 파일 이름 적기'));
  const opts=el('div',{className:'tool'},el('div',{},el('h2',{},'합치는 방법'),T.seg([['sheets','시트별로 모으기'],['rows','한 시트에 이어 붙이기']],mode,v=>{mode=v;rows.hidden=v!=='rows';out.show([]);stat.say('')},'합치는 방법')),rows);
  const go=T.runner('excel',stat,()=>items.length<2?'파일을 2개 이상 골라 주세요':items.length+'개 합치기',()=>items.length>1,async()=>{
    const wb=new ExcelJS.Workbook(),info=mode==='rows'?joinRows(wb):joinSheets(wb);
    out.show([{name:T.title(items.map(x=>x.file.name),'.xlsx'),label:'완성',info,blob:new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}]);stat.say('하나로 합쳤습니다. 숫자가 맞는지 한 번 확인해 주세요.')});
  const plain=v=>v&&typeof v==='object'&&('formula'in v||'sharedFormula'in v)?v.result??null:v;
  const range=m=>{const [a,b]=m.split(':').map(t=>{const q=t.match(/([A-Z]+)(\d+)/);return[+q[2],[...q[1]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)]});return[...a,...(b||a)]};
  const cell=(a,b,value)=>{b.style=structuredClone(a.style||{});if(!a.isMerged||a.master===a)b.value=value};
  function widths(a,b){for(let i=1;i<=a.columnCount;i++){const c=a.getColumn(i);if(c.width)b.getColumn(i).width=c.width;if(c.hidden)b.getColumn(i).hidden=true}}
  function joinSheets(wb){
    const used=new Set();let n=0;
    for(const x of items){
      const names={};for(const s of x.wb.worksheets){let base=s.name;if(used.has(base.toLowerCase())||/^(sheet|시트)\d*$/i.test(base))base=T.base(x.file.name)+(x.wb.worksheets.length>1?'_'+s.name:'');base=base.replace(/[\\/*?:[\]]/g,' ').replace(/^'|'$/g,'').slice(0,31);let t=base;for(let i=2;used.has(t.toLowerCase());i++)t=base.slice(0,27)+' ('+i+')';used.add(t.toLowerCase());names[s.name]=t}
      const renamed=Object.entries(names).some(([a,b])=>a!==b);
      for(const s of x.wb.worksheets){
        const d=wb.addWorksheet(names[s.name],{properties:s.properties,pageSetup:s.pageSetup,views:s.views,state:s.state,headerFooter:s.headerFooter});widths(s,d);
        s.eachRow({includeEmpty:true},(r,i)=>{const q=d.getRow(i);if(r.height)q.height=r.height;if(r.hidden)q.hidden=true;
          r.eachCell({includeEmpty:true},(c,j)=>{let v=c.value;if(c.formula)v=renamed&&c.formula.includes('!')?plain(v):{formula:c.formula,result:c.result};cell(c,q.getCell(j),v)})});
        for(const m of s.model.merges||[])d.mergeCellsWithoutStyle(m);
        for(const g of s.getImages?.()||[]){const im=x.wb.getImage(+g.imageId);if(im?.buffer)d.addImage(wb.addImage({buffer:im.buffer,extension:im.extension}),{tl:g.range.tl,br:g.range.br,ext:g.range.ext,editAs:g.range.editAs})}
        n++}}
    return '시트 '+n+'개'}
  function joinRows(wb){
    const d=wb.addWorksheet('합침'),h=Math.max(0,Math.floor(+head.value)||0),cols=Math.max(...items.map(x=>x.wb.worksheets[0].columnCount));let at=1,count=0;widths(items[0].wb.worksheets[0],d);
    items.forEach((x,k)=>{const s=x.wb.worksheets[0],map={};
      s.eachRow({includeEmpty:false},(r,i)=>{if(k&&i<=h)return;let any=false;r.eachCell({includeEmpty:false},c=>{const v=plain(c.value);if(v!==null&&v!=='')any=true});if(!any&&i>h)return;
        const q=d.getRow(at);if(r.height)q.height=r.height;r.eachCell({includeEmpty:true},(c,j)=>cell(c,q.getCell(j),plain(c.value)));
        if(from.checked){const e=q.getCell(cols+1);if(i>h){e.value=T.base(x.file.name)}else if(i===h)e.value='원본 파일';if(i<=h)e.style=structuredClone(r.getCell(Math.max(1,s.columnCount)).style||{})}
        map[i]=at++;if(i>h)count++});
      for(const m of s.model.merges||[]){const [a,b,c,e]=range(m);if(map[a]&&map[c]&&map[c]-map[a]===c-a)d.mergeCellsWithoutStyle(map[a],b,map[c],e)}});
    if(from.checked)d.getColumn(cols+1).width=24;if(h)d.views=[{state:'frozen',ySplit:h}];return '자료 '+count.toLocaleString()+'줄'}
  function changed(){out.show([]);stat.say('');list.draw();hint.hidden=items.length<2;box.small(items.length>0);opts.hidden=!items.length;go.draw()}
  root.append(list,hint,box,opts,go,stat,out,T.html('<details><summary>알아두실 점</summary><p>시트별로 모으기는 표 모양, 색, 수식을 최대한 유지합니다. 차트, 피벗 표, 매크로는 옮겨지지 않습니다.</p><p>한 시트에 이어 붙이기는 각 파일의 첫 번째 시트만 합치고, 수식은 계산된 값으로 바꿉니다. 칸 순서가 같은 파일끼리 쓰세요.</p><p>예전 형식(xls)과 csv는 값만 옮겨지고 색과 테두리는 사라집니다.</p></details>'));changed();
};
