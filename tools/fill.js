/* 명단으로 문서 만들기: 한글(hwpx) 서식의 {{이름}} 자리에 엑셀 명단의 값을 채운다 */
'use strict';
T.make.fill=root=>{
  const el=T.el,dec=new TextDecoder(),enc=new TextEncoder(),HEAD='Contents/header.xml',HPF='Contents/content.hpf',RDF='META-INF/container.rdf',RE=/\{\{\s*([^{}]+?)\s*\}\}/g;
  let form=null,sheet=null,mode='each';const stat=T.stat(),out=T.results(),key=s=>s.replace(/\s/g,'').toLowerCase();
  const xml=b=>{const d=new DOMParser().parseFromString(dec.decode(b),'application/xml');if(d.getElementsByTagName('parsererror').length)throw Error('XML 오류');return d};
  const text=d=>enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>'+new XMLSerializer().serializeToString(d.documentElement)),all=(d,n)=>[...d.getElementsByTagNameNS('*',n)];
  const para=n=>{for(n=n.parentNode;n&&n.localName!=='p';)n=n.parentNode;return n};
  /* 한 문단의 글자 조각들. 한글은 한 낱말도 여러 조각으로 나눠 저장할 때가 있다 */
  function nodes(d){const m=new Map();for(const t of all(d,'t')){const w=d.createTreeWalker(t,4);for(let n;n=w.nextNode();){const p=para(n);if(p)(m.get(p)||m.set(p,[]).get(p)).push(n)}}return m}
  function put(d,vals){
    for(const [p,ns] of nodes(d)){const s=ns.map(n=>n.data).join('');const hits=[...s.matchAll(RE)].filter(h=>key(h[1])in vals).reverse();if(!hits.length)continue;
      for(const h of hits){const a=h.index,b=a+h[0].length;let at=0,first=true;
        for(const n of ns){const L=n.data.length,x=Math.max(0,a-at),y=Math.min(L,b-at);at+=L;if(x>=L||y<=0||y<=x)continue;n.data=n.data.slice(0,x)+(first?vals[key(h[1])]:'')+n.data.slice(y);first=false}}
      for(const n of ns)if(/\n/.test(n.data)){const f=d.createDocumentFragment(),t=n.parentNode;n.data.split(/\r?\n/).forEach((x,i)=>{if(i)f.append(d.createElementNS(p.namespaceURI,(p.prefix?p.prefix+':':'')+'lineBreak'));f.append(x)});t.replaceChild(f,n)}
      /* 저장된 줄 위치를 지워 한글이 새로 계산하게 한다 */
      for(let q=p;q;q=para(q))for(const c of [...q.children])if(c.localName==='linesegarray')c.remove()}
    return d}
  const boxF=T.picker({id:'fill',label:'한글 서식 고르기',again:'다른 서식 고르기',hint:'바뀔 자리에 {{이름}}처럼 적은 hwpx',accept:'.hwpx,.hwp,application/hwp+zip',on:([f])=>take([f])});
  const boxX=T.picker({id:'fill2',label:'엑셀 명단 고르기',again:'다른 명단 고르기',hint:'첫 줄에 이름, 생년월일 같은 제목이 있는 표',accept:'.xlsx,.xlsm,.xls,.csv',on:([f])=>take([f])});
  T.drop.fill=take;
  async function take(files){if(T.busy.fill())return;stat.say('파일을 읽는 중');const bad=[];
    for(const f of files)try{/\.(xlsx|xlsm|xls|csv)$/i.test(f.name)?await readX(f):await readF(f)}catch(e){console.error(e);bad.push(e.user?e.message:f.name+': 열 수 없는 파일입니다.')}
    changed();if(bad.length)stat.say(bad.join(' '),true)}
  async function readF(file){
    const b=new Uint8Array(await file.arrayBuffer());if(b[0]===0xd0&&b[1]===0xcf)throw T.err(file.name+': 예전 형식(hwp)입니다. 한글에서 다른 이름으로 저장 → hwpx로 바꾼 뒤 올려 주세요.');if(b[0]!==0x50)throw T.err(file.name+': 한글(hwpx) 파일이 아닙니다.');
    const z=fflate.unzipSync(b);if(!z[HEAD]||!z[HPF])throw T.err(file.name+': 암호가 걸려 있거나 한글(hwpx) 파일이 아닙니다.');
    const hpf=xml(z[HPF]),href=Object.fromEntries(all(hpf,'item').map(i=>[i.getAttribute('id'),i.getAttribute('href')])),secs=all(hpf,'itemref').map(r=>r.getAttribute('idref')).filter(id=>/section\d+\.xml$/i.test(href[id]||'')&&z[href[id]]).map(id=>({id,href:href[id]}));
    const keys=new Map();for(const s of secs)for(const ns of nodes(xml(z[s.href])).values())for(const h of ns.map(n=>n.data).join('').matchAll(RE))keys.set(key(h[1]),h[1]);
    if(!keys.size)throw T.err(file.name+': 바꿀 자리를 찾지 못했습니다. 한글에서 바뀔 곳에 {{이름}}처럼 중괄호 두 개로 적어 저장해 주세요.');form={file,z,secs,keys}}
  async function readX(file){
    const data=await file.arrayBuffer();let wb;
    if(/\.csv$/i.test(file.name)){let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{t=new TextDecoder('euc-kr').decode(data)}wb=XLSX.read(t,{type:'string',raw:true})}else wb=XLSX.read(data,{dateNF:'yyyy-mm-dd'});
    const a=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:'',blankrows:false}).map(r=>r.map(v=>String(v).trim())).filter(r=>r.some(Boolean));
    /* 표 위에 큰 제목이 있으면 서식의 자리 이름과 가장 많이 맞는 줄을 제목 줄로 본다 */
    if(a.length<2)throw T.err(file.name+': 첫 줄 제목 아래에 명단이 있어야 합니다.');sheet={file,a}}
  const info=el('div',{className:'tool',style:'gap:8px'}),name=el('select',{id:'fill-name'});name.onchange=()=>out.show([]);let use=null;
  const nameBox=el('label',{className:'f'},'파일 이름에 붙일 칸',name);
  const work=el('div',{className:'tool',hidden:true},info,el('div',{},el('h2',{},'만드는 방법'),T.seg([['each','한 사람에 한 파일'],['one','한 파일에 모두']],mode,v=>{mode=v;nameBox.hidden=v==='one';out.show([]);stat.say('')},'만드는 방법')),nameBox);
  function changed(){
    out.show([]);stat.say('');boxF.small(!!form);boxX.small(!!sheet);work.hidden=!(form&&sheet);use=null;
    fs.textContent=form?form.file.name+' · 바꿀 자리 '+[...form.keys.values()].map(k=>'{{'+k+'}}').join(', '):'';
    xs.textContent=sheet?sheet.file.name:'';
    if(form&&sheet){let best=0,at=0;sheet.a.slice(0,10).forEach((r,i)=>{const n=r.filter(v=>form.keys.has(key(v))).length;if(n>best){best=n;at=i}});
      const head=sheet.a[at],rows=sheet.a.slice(at+1),col={};head.forEach((h,i)=>{if(h&&!(key(h)in col))col[key(h)]=i});
      const miss=[...form.keys].filter(([k])=>!(k in col)).map(x=>x[1]);use={rows,col,miss,found:form.keys.size-miss.length};
      info.replaceChildren(el('p',{},el('b',{},'명단 '+rows.length+'명'),' · 채울 자리 '+use.found+'개'),...(miss.length?[el('p',{className:'stat err'},'명단에 없는 자리: '+miss.join(', ')+'. 엑셀 제목을 같은 이름으로 맞춰 주세요. 이대로 만들면 {{ }} 표시가 그대로 남습니다.')]:[]));
      name.replaceChildren(...head.map((h,i)=>h?el('option',{value:i},h):'').filter(Boolean));const n=head.findIndex(h=>/이름|성명|성함/.test(h));if(n>=0)name.value=n}
    go.draw()}
  const fs=el('p',{className:'stat'}),xs=el('p',{className:'stat'});
  const pack=res=>{const zip={mimetype:[res.mimetype||enc.encode('application/hwp+zip'),{level:0}]};for(const [k,v] of Object.entries(res))if(k!=='mimetype')zip[k]=v;return new Blob([fflate.zipSync(zip)],{type:'application/hwp+zip'})};
  const go=T.runner('fill',stat,()=>!form?'한글 서식을 먼저 골라 주세요':!sheet?'엑셀 명단을 골라 주세요':use.rows.length+'명 문서 만들기',()=>!!use&&use.found>0&&use.rows.length>0,async()=>{
    const {rows,col}=use,vals=r=>Object.fromEntries(Object.entries(col).map(([k,i])=>[k,r[i]||''])),src=form.secs.map(s=>dec.decode(form.z[s.href])),parse=(s)=>new DOMParser().parseFromString(s,'application/xml'),base=T.base(form.file.name);
    if(mode==='each'){const res=[],seen={};
      for(const [n,r] of rows.entries()){if(n%10===0){stat.say(rows.length+'명 중 '+(n+1)+'번째를 만드는 중');await new Promise(q=>setTimeout(q))}
        const z={...form.z};form.secs.forEach((s,i)=>z[s.href]=text(put(parse(src[i]),vals(r))));if(z['Preview/PrvText.txt'])z['Preview/PrvText.txt']=enc.encode('');
        let nm=T.clean(base+'_'+(r[+name.value]||n+1));seen[nm]=(seen[nm]||0)+1;if(seen[nm]>1)nm+=' ('+seen[nm]+')';res.push({name:nm+'.hwpx',label:String(n+1),blob:pack(z)})}
      out.show(res,base+'_명단.zip');stat.say(res.length+'개를 만들었습니다. 하나를 한글에서 열어 확인한 뒤 쓰세요.');return}
    const z={...form.z},hpf=xml(z[HPF]),head=xml(z[HEAD]),rdf=z[RDF]&&xml(z[RDF]),man=all(hpf,'manifest')[0],spine=all(hpf,'spine')[0];let no=Math.max(...Object.keys(z).map(k=>+(k.match(/section(\d+)\.xml$/i)?.[1]??-1)))+1;
    for(const [n,r] of rows.entries())form.secs.forEach((s,i)=>{const b=text(put(parse(src[i]),vals(r)));if(!n){z[s.href]=b;return}
      const id='section'+no,href='Contents/'+id+'.xml';no++;z[href]=b;const a=all(hpf,'item').find(x=>x.getAttribute('id')===s.id).cloneNode(true);a.setAttribute('id',id);a.setAttribute('href',href);man.append(a);const q=all(hpf,'itemref').find(x=>x.getAttribute('idref')===s.id).cloneNode(true);q.setAttribute('idref',id);spine.append(q);
      if(rdf){const ds=[...rdf.documentElement.children],x=ds.find(e=>[...e.children].some(c=>c.localName==='hasPart'&&/section/i.test(c.getAttribute('rdf:resource')||''))),y=ds.find(e=>/section\d+\.xml$/i.test(e.getAttribute('rdf:about')||''));if(x&&y){const u=x.cloneNode(true),w=y.cloneNode(true);for(const c of u.children)c.setAttribute('rdf:resource',href);w.setAttribute('rdf:about',href);rdf.documentElement.append(u,w)}}});
    head.documentElement.setAttribute('secCnt',Object.keys(z).filter(k=>/^Contents\/section\d+\.xml$/i.test(k)).length);z[HEAD]=text(head);z[HPF]=text(hpf);if(rdf)z[RDF]=text(rdf);
    out.show([{name:base+'_전체.hwpx',label:'완성',info:rows.length+'명',blob:pack(z)}]);stat.say('한 파일에 모았습니다. 한글에서 열어 확인한 뒤 쓰세요.')});
  root.append(el('div',{className:'tool',style:'gap:8px'},el('h2',{},'1. 한글 서식'),boxF,fs),el('div',{className:'tool',style:'gap:8px'},el('h2',{},'2. 엑셀 명단'),boxX,xs),work,go,stat,out,
    T.html('<details open><summary>쓰는 방법</summary><p>한글 문서에서 사람마다 달라지는 곳에 {{이름}}, {{생년월일}}처럼 중괄호 두 개로 적고 hwpx로 저장합니다. 표 안에 적어도 됩니다.</p><p>엑셀 첫 줄에 이름, 생년월일처럼 같은 말로 제목을 적고 아래에 명단을 넣습니다. 첫 번째 시트만 읽습니다.</p><p>수료증, 안내문, 동의서, 개별 계획서처럼 내용은 같고 이름만 바뀌는 문서에 알맞습니다. 글자 모양은 {{이름}}에 준 모양을 따릅니다.</p></details>'));changed();
};
