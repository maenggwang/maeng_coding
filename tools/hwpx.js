/* 한글(hwpx) 합치기. hwpx는 XML 파일들을 묶은 압축 파일이다.
   두 번째 문서부터 글자 모양·문단 모양 같은 설정의 번호를 새로 매겨 첫 문서에 더하고, 본문은 새 구역으로 붙인다 */
'use strict';
T.make.hwpx=root=>{
  const el=T.el;let items=[];const stat=T.stat(),out=T.results(),dec=new TextDecoder(),enc=new TextEncoder();
  const HEAD='Contents/header.xml',HPF='Contents/content.hpf',RDF='META-INF/container.rdf';
  const box=T.picker({id:'hwpx',label:'한글(hwpx) 파일 고르기',again:'파일 더 넣기',hint:'올린 순서대로 묶습니다',accept:'.hwpx,.hwp,application/hwp+zip',multiple:true,on:async files=>{
    stat.say('파일을 읽는 중');const bad=[];for(const f of files)try{items.push(await read(f))}catch(e){console.error(e);bad.push(e.user?e.message:f.name+': 열 수 없는 파일입니다.')}changed();stat.say(bad.join(' '),bad.length)}});
  async function read(file){
    const b=new Uint8Array(await file.arrayBuffer());
    if(b[0]===0xd0&&b[1]===0xcf)throw T.err(file.name+': 예전 형식(hwp)입니다. 한글에서 열어 다른 이름으로 저장 → 파일 형식 hwpx로 바꾼 뒤 올려 주세요.');
    if(b[0]!==0x50)throw T.err(file.name+': 한글(hwpx) 파일이 아닙니다.');
    const z=fflate.unzipSync(b);if(!z[HEAD]||!z[HPF])throw T.err(file.name+': 암호가 걸려 있거나 한글(hwpx) 파일이 아닙니다.');
    const hpf=xml(z[HPF]),files=[...all(hpf,'item')].map(i=>({id:i.getAttribute('id'),href:i.getAttribute('href'),el:i})),order=[...all(hpf,'itemref')].map(i=>i.getAttribute('idref'));
    const secs=order.map(id=>files.find(f=>f.id===id)).filter(f=>f&&/section\d+\.xml$/i.test(f.href)&&z[f.href]);if(!secs.length)throw T.err(file.name+': 본문을 찾지 못했습니다. 암호나 배포용 제한이 걸려 있을 수 있습니다.');
    return{file,z,secs:secs.length}}
  function xml(b){const d=new DOMParser().parseFromString(dec.decode(b),'application/xml');if(d.getElementsByTagName('parsererror').length)throw Error('XML 오류');return d}
  const all=(d,n)=>d.getElementsByTagNameNS('*',n), kids=(e,n)=>e?[...e.children].filter(c=>c.localName===n):[];
  const text=d=>enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>'+new XMLSerializer().serializeToString(d.documentElement));
  const LANG={HANGUL:'hangul',LATIN:'latin',HANJA:'hanja',JAPANESE:'japanese',OTHER:'other',SYMBOL:'symbol',USER:'user'};
  /* 설정 목록: [묶음 이름, 항목 이름, 이 항목을 가리키는 속성들] */
  const KIND=[['borderFills','borderFill',['borderFillIDRef']],['charProperties','charPr',['charPrIDRef']],['tabProperties','tabPr',['tabPrIDRef']],['numberings','numbering',['outlineShapeIDRef']],['bullets','bullet',[]],['paraProperties','paraPr',['paraPrIDRef']],['memoProperties','memoPr',['memoShapeIDRef']],['styles','style',['styleIDRef','nextStyleIDRef']]];
  function join(){
    const base=items[0].z,res={...base},hpf=xml(base[HPF]),head=xml(base[HEAD]),rdf=base[RDF]&&xml(base[RDF]);
    const man=all(hpf,'manifest')[0],spine=all(hpf,'spine')[0],ref=all(head,'refList')[0];
    let secNo=Math.max(-1,...Object.keys(res).map(k=>+(k.match(/section(\d+)\.xml$/i)?.[1]??-1)))+1;
    items.slice(1).forEach((it,di)=>{
      const z=it.z,oh=xml(z[HEAD]),op=xml(z[HPF]),or=all(oh,'refList')[0],map={},tag='d'+(di+2)+'_';
      /* 글꼴: 이름이 같으면 함께 쓴다 */
      map.font={};const faces=all(ref,'fontfaces')[0];
      for(const of of all(or,'fontface')){const lang=of.getAttribute('lang'),m=map.font[LANG[lang]]={};let nf=[...all(ref,'fontface')].find(f=>f.getAttribute('lang')===lang);
        if(!nf){nf=head.importNode(of,false);faces.append(nf)}
        for(const f of kids(of,'font')){const have=kids(nf,'font'),same=have.find(h=>h.getAttribute('face')===f.getAttribute('face')&&h.getAttribute('type')===f.getAttribute('type'));
          if(same)m[f.getAttribute('id')]=same.getAttribute('id');else{const id=String(Math.max(-1,...have.map(h=>+h.getAttribute('id')))+1),c=head.importNode(f,true);c.setAttribute('id',id);nf.append(c);m[f.getAttribute('id')]=id}}
        nf.setAttribute('fontCnt',kids(nf,'font').length)}
      faces.setAttribute('itemCnt',kids(faces,'fontface').length);
      /* 그림 파일 */
      map.bin={};for(const i of all(op,'item')){const id=i.getAttribute('id'),href=i.getAttribute('href');if(/^(header|settings)$/.test(id)||/section\d+\.xml$/i.test(href)||!/BinData|masterpage/i.test(href)||!z[href])continue;
        const nh=href.replace(/[^/]+$/,n=>tag+n),c=hpf.importNode(i,true);c.setAttribute('id',tag+id);c.setAttribute('href',nh);man.append(c);map.bin[id]=tag+id;res[nh]=z[href];if(/masterpage/i.test(href))(map.masters||=[]).push(nh)}
      /* 새 번호를 먼저 모두 정하고, 그다음 옮기면서 가리키는 번호를 바꾼다 */
      const move=[];
      for(const [group,name] of KIND){map[name]={};const og=kids(or,group)[0];if(!og)continue;let ng=kids(ref,group)[0];
        if(!ng){ng=head.importNode(og,false);const later=KIND.slice(KIND.findIndex(k=>k[0]===group)+1).map(k=>kids(ref,k[0])[0]).find(Boolean);ref.insertBefore(ng,later||null)}
        const have=kids(ng,name);let next=Math.max(have.length?-1:(+kids(og,name)[0]?.getAttribute('id')||0)-1,...have.map(h=>+h.getAttribute('id')))+1;
        for(const o of kids(og,name)){const id=o.getAttribute('id'),same=name==='style'&&have.find(h=>h.getAttribute('name')===o.getAttribute('name')&&h.getAttribute('type')===o.getAttribute('type'));
          if(same)map[name][id]=same.getAttribute('id');else{map[name][id]=String(next++);move.push([o,ng,map[name][id]])}}}
      const attrs={};for(const [,name,as] of KIND)for(const a of as)attrs[a]=map[name];attrs.binaryItemIDRef=map.bin;
      const fix=e=>{for(const a of [...e.attributes]){const m=attrs[a.name];if(m&&m[a.value]!==undefined)a.value=m[a.value]}
        if(e.localName==='fontRef')for(const a of [...e.attributes]){const v=map.font[a.name]?.[a.value];if(v!==undefined)a.value=v}
        if(e.localName==='heading'){const m={NUMBER:map.numbering,BULLET:map.bullet}[e.getAttribute('type')],v=m?.[e.getAttribute('idRef')];if(v!==undefined)e.setAttribute('idRef',v)}
        if(e.localName==='masterPage'&&map.bin[e.getAttribute('idRef')])e.setAttribute('idRef',map.bin[e.getAttribute('idRef')])};
      const fixAll=n=>{fix(n);for(const e of n.getElementsByTagName('*'))fix(e)};
      for(const [o,ng,id] of move){const c=head.importNode(o,true);fixAll(c);c.setAttribute('id',id);ng.append(c)}
      for(const [group,name] of KIND){const g=kids(ref,group)[0];if(g)g.setAttribute('itemCnt',kids(g,name).length)}
      for(const h of map.masters||[]){const d=xml(res[h]);fixAll(d.documentElement);res[h]=text(d)}
      /* 본문 */
      const byId=Object.fromEntries([...all(op,'item')].map(i=>[i.getAttribute('id'),i]));
      for(const r of all(op,'itemref')){const i=byId[r.getAttribute('idref')],href=i?.getAttribute('href');if(!href||!/section\d+\.xml$/i.test(href)||!z[href])continue;
        const d=xml(z[href]);fixAll(d.documentElement);const id='section'+secNo,nh='Contents/'+id+'.xml';secNo++;res[nh]=text(d);
        const ni=hpf.importNode(i,true);ni.setAttribute('id',id);ni.setAttribute('href',nh);man.append(ni);const nr=hpf.importNode(r,true);nr.setAttribute('idref',id);spine.append(nr);
        if(rdf){const ds=[...rdf.documentElement.children],a=ds.find(e=>[...e.children].some(c=>c.localName==='hasPart'&&/section/i.test(c.getAttributeNS(c.lookupNamespaceURI('rdf')||'http://www.w3.org/1999/02/22-rdf-syntax-ns#','resource')||c.getAttribute('rdf:resource')))),b=ds.find(e=>/section\d+\.xml$/i.test(e.getAttribute('rdf:about')||''));
          if(a&&b){const x=a.cloneNode(true),y=b.cloneNode(true);for(const c of x.children)c.setAttribute('rdf:resource',nh);y.setAttribute('rdf:about',nh);rdf.documentElement.append(x,y)}}}
    });
    const count=all(spine,'itemref').length&&[...all(spine,'itemref')].filter(r=>/^section/i.test(r.getAttribute('idref'))).length;
    head.documentElement.setAttribute('secCnt',Object.keys(res).filter(k=>/^Contents\/section\d+\.xml$/i.test(k)).length);
    res[HEAD]=text(head);res[HPF]=text(hpf);if(rdf)res[RDF]=text(rdf);
    if(res['Preview/PrvText.txt'])res['Preview/PrvText.txt']=items[0].z['Preview/PrvText.txt'];
    /* mimetype은 압축하지 않은 채 맨 앞에 있어야 한다 */
    const zip={mimetype:[res.mimetype||enc.encode('application/hwp+zip'),{level:0}]};for(const [k,v] of Object.entries(res))if(k!=='mimetype')zip[k]=v;
    return{blob:new Blob([fflate.zipSync(zip)],{type:'application/hwp+zip'}),count};
  }
  const list=T.list({items:()=>items,name:x=>x.file.name,info:x=>T.size(x.file.size),on:changed,locked:()=>T.busy.hwpx()});
  const hint=el('p',{className:'hint pc'},'파일을 끌어서 순서를 바꿀 수 있습니다');
  const go=T.runner('hwpx',stat,()=>items.length<2?'파일을 2개 이상 골라 주세요':items.length+'개 합치기',()=>items.length>1,async()=>{const r=join();out.show([{name:T.title(items.map(x=>x.file.name),'.hwpx'),label:'완성',info:'문서 '+items.length+'개',blob:r.blob}]);stat.say('하나로 합쳤습니다. 한글에서 열어 모양을 확인한 뒤 쓰세요.')});
  function changed(){out.show([]);stat.say('');list.draw();hint.hidden=items.length<2;box.small(items.length>0);go.draw()}
  root.append(list,hint,box,go,stat,out,T.html('<details><summary>알아두실 점</summary><p>시험 중인 기능입니다. 원본은 그대로 두고, 합친 파일을 한글에서 열어 확인한 뒤 쓰세요.</p><p>hwpx 파일만 됩니다. 예전 형식(hwp)은 한글에서 열어 다른 이름으로 저장할 때 hwpx를 고르면 됩니다.</p><p>문서마다 새 쪽에서 시작하고, 용지 방향과 여백은 문서별로 유지됩니다. 같은 이름의 스타일은 첫 번째 문서의 것을 따릅니다.</p></details>'));changed();
};
