/* 파일 이름 한꺼번에 바꾸기 */
'use strict';
T.make.rename=root=>{
  const el=T.el;let items=[];const stat=T.stat(),out=T.results(),inp=(id,v,ph)=>el('input',{type:'text',id,value:v,placeholder:ph||''}),pat=inp('rename-pat','{원래이름}_{번호}'),from=inp('rename-from','','예: IMG_'),to=inp('rename-to','','비우면 지웁니다'),st=el('input',{type:'number',id:'rename-start',value:1,min:0,inputMode:'numeric'});
  const box=T.picker({id:'rename',label:'파일 고르기',again:'파일 더 넣기',hint:'사진, 문서 등 어떤 파일이든',accept:'',multiple:true,on:f=>{items.push(...f);items.sort((a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true}));changed()}});
  const day=d=>{d=new Date(d);return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')};
  function names(){const s=Math.max(0,Math.floor(+st.value)||0),pad=Math.max(2,String(s+items.length-1).length),seen={};return items.map((f,i)=>{const ext=f.name.match(/\.[^.]+$/)?.[0]||'';let o=T.base(f.name);if(from.value)o=o.split(from.value).join(to.value);
      let n=T.clean((pat.value||'{원래이름}').replaceAll('{원래이름}',o).replaceAll('{번호}',String(s+i).padStart(pad,'0')).replaceAll('{날짜}',day(f.lastModified)))||'이름 없음';const k=(n+ext).toLowerCase();seen[k]=(seen[k]||0)+1;if(seen[k]>1)n+=' ('+seen[k]+')';return n+ext})}
  let now=[];const list=T.list({items:()=>items,name:f=>now[items.indexOf(f)],info:f=>'원래: '+f.name,on:changed,locked:()=>T.busy.rename()});
  const chip=t=>el('button',{type:'button',className:'lite',onclick:()=>{const a=pat.selectionStart??pat.value.length,b=pat.selectionEnd??a;pat.setRangeText(t,a,b,'end');changed();pat.focus()}},t+' 넣기');
  const opts=el('div',{className:'tool'},el('label',{className:'f'},'새 이름',pat),el('div',{className:'btns'},chip('{원래이름}'),chip('{번호}'),chip('{날짜}')),el('div',{className:'two'},el('label',{className:'f'},'원래 이름에서 찾을 말',from),el('label',{className:'f'},'바꿀 말',to)),el('label',{className:'f'},'시작 번호',st));
  const go=T.runner('rename',stat,()=>items.length?items.length+'개 이름 바꾸기':'파일을 먼저 골라 주세요',()=>items.length>0,async()=>{if(items.reduce((a,f)=>a+f.size,0)>15e8)throw T.err('파일을 모두 더해 1.5GB가 넘습니다. 나눠서 해 주세요.');out.show(items.map((f,i)=>({name:now[i],label:String(i+1),blob:f})),'이름 바꾼 파일.zip');stat.say('이름을 바꿨습니다. 모두 저장을 누르면 압축 파일 하나로 받습니다.')});
  function changed(){now=names();out.show([]);stat.say('');list.draw();box.small(items.length>0);opts.hidden=!items.length;go.draw()}
  pat.oninput=from.oninput=to.oninput=st.oninput=changed;
  root.append(opts,box,list,go,stat,out,T.html('<details><summary>알아두실 점</summary><p>예: 새 이름에 김장나눔_{날짜}_{번호}라고 적으면 김장나눔_20261120_01.jpg처럼 바뀝니다. 날짜는 파일이 마지막으로 바뀐 날입니다.</p><p>원본은 그대로 두고 이름이 바뀐 사본을 만듭니다.</p></details>'));changed();
};
