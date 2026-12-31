/* 모든 도구가 함께 쓰는 부품 */
'use strict';
const T={make:{},drop:{},busy:{}};
{
const loaded={};
T.load=src=>loaded[src]??=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete loaded[src];s.remove();no(Error(src))};document.body.append(s)});
/* 요소 만들기: T.el('p',{className:'stat'},'글자') */
T.el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))k.includes('-')?e.setAttribute(k,v):e[k]=v;e.append(...kids.flat());return e};
T.html=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild};
T.size=b=>b>=1e9?(b/1e9).toFixed(1)+'GB':b>=1e6?Math.round(b/1e6)+'MB':Math.max(1,Math.round(b/1e3))+'KB';
T.base=n=>n.replace(/\.[^.]+$/,'');
T.clean=n=>n.replace(/[\\/:*?"<>|\n\r\t]/g,' ').replace(/ +/g,' ').trim();
T.title=(names,ext)=>T.base(names[0])+(names.length>1?' 외 '+(names.length-1)+'개':'')+ext;
T.keep=(k,v)=>{try{if(v===undefined)return localStorage.getItem('tool-'+k);localStorage.setItem('tool-'+k,v)}catch{}return null};
T.err=(text)=>Object.assign(Error(text),{user:true});

const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
/* 저장. 아이폰에서 사진은 공유 창을 띄워 사진 앱에 넣을 수 있게 한다 */
T.save=async(blob,name)=>{
  if(iOS&&/^(image|video)\//.test(blob.type)&&navigator.canShare){const f=new File([blob],name,{type:blob.type});
    if(navigator.canShare({files:[f]}))try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}}
  const u=URL.createObjectURL(blob),a=T.el('a',{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e5);return true;
};
/* 글에서 찾는 개인정보의 모양 */
T.secret=[
 {name:'주민번호',re:/(?<!\d)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\s?[-–]?\s?[1-8][\d*]{6}(?![\d*])/g},
 {name:'이메일',re:/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g},
 {name:'카드번호',re:/(?<!\d)\d{4}[- ]\d{4}[- ]\d{4}[- ]\d{4}(?!\d)/g},
 {name:'전화',re:/(?<![\d-])(?:\+82[- ]?|0)(?:1[016789]|2|[3-6][1-5]|70|50\d)\)?[-. ]?\d{3,4}[-. ]?\d{4}(?![\d-])/g},
 {name:'계좌번호',re:/(?<![\d-])(?=(?:\d-?){10,16}(?![\d-]))\d{2,6}(?:-\d{2,8}){2,3}(?![\d-])/g},
 {name:'생년월일',re:/(?<=생년월일\s*[:：]?\s*|생일\s*[:：]?\s*)\d{2,4}[-./년 ]{1,2}\d{1,2}[-./월 ]{1,2}\d{1,2}일?|(?<!\d)\d{2,4}[-./년 ]{1,2}\d{1,2}[-./월 ]{1,2}\d{1,2}일?(?=\s?생(?!각|활))/g},
 {name:'주소',re:/(?:(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|충청|전라|경상)[가-힣]*\s+)?(?!반드시|필요시)[가-힣]{2,}[시군구]\s+(?:[가-힣]+[구읍면]\s+)?(?:[가-힣\d]+[동리]\s+)?(?:[가-힣\d]+(?:로|길)\s*(?:\d+번?길\s*)?)?(?<=[동리로길]\s*)\d+(?:-\d+)?(?:번지)?(?!\d|\s?[회명시분개일월년차세번])(?:,?\s*[가-힣\d]*(?:아파트|빌라|맨션|주공)?\s*\d+동)?(?:\s*\d+호)?/g},
];
/* 파일 고르기 상자 */
T.picker=({id,label,again,hint,accept,multiple,on})=>{
  const b=T.el('b',{},label),input=T.el('input',{type:'file',accept,multiple:!!multiple,'aria-label':label,id:id+'-file'});
  const box=T.el('label',{className:'pickbox'},T.html(T.pic(id)),b,T.el('small',{className:'pc'},'또는 이 화면에 끌어다 놓으세요'),T.el('small',{},hint),input);
  input.onchange=()=>{const f=[...input.files];input.value='';if(f.length&&!T.busy[id]?.())on(f)};
  T.drop[id]=f=>on(multiple?f:f.slice(0,1));
  box.small=v=>{box.classList.toggle('small',v);b.textContent=v?again:label};return box;
};
/* 여러 개 중 하나 고르기 */
T.seg=(opts,value,on,label)=>{
  const box=T.el('div',{className:'seg',role:'group','aria-label':label});
  const draw=()=>box.replaceChildren(...opts.map(([v,t])=>T.el('button',{type:'button','aria-pressed':v===value,onclick:()=>{value=v;draw();on(v)}},t)));
  draw();return box;
};
/* 순서를 바꿀 수 있는 목록. PC는 끌어서, 폰은 화살표로 */
const svg=d=>T.html('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>');
T.list=({items,name,info,pic,extra,on,locked=()=>false})=>{
  const ul=T.el('ul',{className:'rows sortlist'});let held=false,late=false;
  const go=(i,j)=>{const a=items();a.splice(j,0,...a.splice(i,1));on()};
  ul.draw=()=>{
    if(held){late=true;return}
    const a=items();ul.classList.toggle('can',a.length>1&&!locked());
    ul.replaceChildren(...a.map((x,i)=>{
      const n=T.el('i',{},''+(i+1)),p=pic?.(x);if(p)n.style.backgroundImage=p;else{n.className='doc';n.style.setProperty('--c','#75486a')}
      const btn=(d,l,f)=>{const b=T.el('button',{type:'button','aria-label':name(x)+' '+l,disabled:locked(),onclick:f},svg(d));return b};
      const mv=T.el('div',{className:'mv'});
      if(i)mv.append(btn('M12 19V5M6 11l6-6 6 6','위로',()=>go(i,i-1)));else if(a.length>1)mv.append(btn('M12 5v14M6 13l6 6 6-6','아래로',()=>go(0,1)));
      mv.append(btn('M6 6l12 12M18 6 6 18','빼기',()=>{items().splice(i,1);on()}));
      return T.el('li',{},n,T.el('span',{},name(x),T.el('small',{},info(x))),mv,...(extra?[extra(x)]:[]))}));
  };
  ul.onpointerdown=e=>{
    const li=e.target.closest('li');if(e.pointerType!=='mouse'||e.button||!li||held||locked()||items().length<2||e.target.closest('button,input'))return;
    const all=[...ul.children],from=all.indexOf(li),y0=e.pageY,mid=all.map(x=>{const b=x.getBoundingClientRect();return b.top+scrollY+b.height/2}),gap=li.offsetHeight+10;let to=from;
    const move=e=>{const d=e.pageY-y0;if(!held){if(Math.abs(d)<5)return;held=true;ul.classList.add('moving');li.classList.add('held')}
      to=mid.filter((m,i)=>i!==from&&m<mid[from]+d).length;li.style.transform='translateY('+d+'px)';
      all.forEach((x,i)=>{if(i!==from)x.style.transform=i>from&&i<=to?'translateY(-'+gap+'px)':i<from&&i>=to?'translateY('+gap+'px)':''})};
    const end=e=>{removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);if(!held)return;
      held=false;ul.classList.remove('moving');if(e.type==='pointerup'&&to!==from)go(from,to);else ul.draw()};
    addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end);
  };
  return ul;
};
/* 상태 글 */
T.stat=()=>{const p=T.el('p',{className:'stat',role:'status'});p.say=(t,err)=>{p.textContent=t;p.classList.toggle('err',!!err)};return p};
/* 완성 파일 목록. 여러 개면 압축 파일 하나로도 받을 수 있다 */
T.results=()=>{
  const box=T.el('div');
  box.show=(outs,zip)=>{
    const done=(b,f)=>async()=>{b.disabled=true;if(await f())b.textContent='저장함';b.disabled=false};
    const rows=outs.map(o=>{const n=T.el('i',{},o.label);if(o.pic)n.style.backgroundImage=o.pic;else{n.className='doc';n.style.setProperty('--c','#75486a')}
      const b=T.el('button',{type:'button','aria-label':o.name+' 저장'},'저장');b.onclick=done(b,()=>T.save(o.blob,o.name));
      return T.el('li',{},n,T.el('span',{},o.name,T.el('small',{},(o.info?o.info+(o.info.endsWith('→ ')?'':' · '):'')+T.size(o.blob.size))),b)});
    box.replaceChildren(...(outs.length?[T.el('ul',{className:'rows sortlist'},rows)]:[]));
    if(outs.length>1){const b=T.el('button',{type:'button',className:'dark',style:'margin-top:10px'},'모두 저장 (압축 파일)');
      b.onclick=done(b,async()=>{const z={};for(const o of outs)z[o.name]=[new Uint8Array(await o.blob.arrayBuffer()),{level:0}];return T.save(new Blob([fflate.zipSync(z)],{type:'application/zip'}),zip)});box.append(b)}
  };
  return box;
};
/* 큰 실행 버튼: 누르면 작업하고, 오류를 쉬운 말로 알린다 */
T.runner=(id,stat,label,ready,work,stop)=>{
  let busy=false;T.busy[id]=()=>busy;
  const b=T.el('button',{type:'button',className:'big'});
  b.draw=()=>{b.disabled=busy?!stop:!ready();b.textContent=busy?(stop?'멈추기':'만드는 중'):label()};
  b.onclick=async()=>{if(busy){stop();return}busy=true;b.draw();stat.say('');await new Promise(r=>setTimeout(r,30));
    try{await work()}catch(e){console.error(e);stat.say(e.user?e.message:'작업 중에 문제가 생겼습니다. ('+(e.message||e)+')',true)}
    busy=false;b.draw()};
  b.draw();return b;
};
/* 사진 열기 */
T.image=async(file,max=1e9)=>{
  let b;try{b=await createImageBitmap(file)}catch{
    /* 아이폰 사진(HEIC)은 변환 라이브러리를 그때 불러와 연다 */
    const head=new TextDecoder('latin1').decode(await file.slice(4,12).arrayBuffer());
    if(/^ftyp(hei|hev|mif1|msf1)/.test(head))try{await T.load('lib/heic-to.js');b=await HeicTo({blob:file,type:'bitmap'})}catch(e){console.error(e);throw T.err(file.name+': 아이폰 사진(HEIC)을 여는 데 실패했습니다. JPG로 바꿔서 다시 해 주세요.')}
    else try{const i=new Image();i.src=URL.createObjectURL(file);await i.decode();b=i}catch{throw T.err(file.name+': 사진으로 열 수 없는 파일입니다.')}}
  const w=b.naturalWidth||b.width,h=b.naturalHeight||b.height,k=Math.min(1,max/Math.max(w,h),Math.sqrt(16e6/(w*h)));
  const c=T.el('canvas',{width:Math.round(w*k),height:Math.round(h*k)}),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(b,0,0,c.width,c.height);b.close?.();return c;
};
T.thumb=(c,s=180)=>{const k=s/Math.max(c.width,c.height),t=T.el('canvas',{width:Math.max(1,c.width*k),height:Math.max(1,c.height*k)}),x=t.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,t.width,t.height);x.drawImage(c,0,0,t.width,t.height);return 'url('+t.toDataURL('image/jpeg',.8)+')'};
/* 시간 표시와 읽기: 65.5 ↔ 1:05.5 */
T.clock=s=>{s=Math.round(s*10)/10;const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=(s%60).toFixed(1).replace(/\.0$/,'');return(h?h+':'+String(m).padStart(2,'0'):m)+':'+(+x<10?'0':'')+x};
T.unclock=t=>{const p=String(t).trim().split(':');return p.length<4&&p.every(x=>/^\d+(\.\d+)?$/.test(x))?p.reduce((a,x)=>a*60+ +x,0):NaN};
/* 재생기 아래에서 시작과 끝을 고르는 칸 */
T.range=(id,player,changed)=>{
  const a=T.el('input',{type:'text',id:id+'-from',inputMode:'text'}),b=T.el('input',{type:'text',id:id+'-to',inputMode:'text'});let end=0;
  const btn=(t,f)=>T.el('button',{type:'button',className:'lite',onclick:f},t),put=(i,v)=>{i.value=T.clock(v);changed()};a.oninput=b.oninput=changed;
  const box=T.el('div',{className:'tool',style:'gap:10px'},T.el('div',{className:'two'},T.el('label',{className:'f'},'시작 (분:초)',a),T.el('label',{className:'f'},'끝 (분:초)',b)),
    T.el('div',{className:'btns'},btn('재생 위치를 시작으로',()=>put(a,player.currentTime)),btn('재생 위치를 끝으로',()=>put(b,player.currentTime)),btn('고른 부분 재생',()=>{const {from,to}=box.get();player.currentTime=from;player.ontimeupdate=()=>{if(player.currentTime>=to){player.pause();player.ontimeupdate=null}};player.play()?.catch(()=>{})})));
  box.set=v=>{end=v;a.value=T.clock(0);b.value=T.clock(Math.floor(v*10)/10)};
  box.get=()=>{const from=T.unclock(a.value);let to=T.unclock(b.value);if(!(from>=0)||!(to>=0))throw T.err('시간을 1:05처럼 분:초로 적어 주세요.');if(to>=Math.floor(end*10)/10-.05)to=end;if(from>=to)throw T.err('끝 시간이 시작 시간보다 뒤여야 합니다.');return{from,to,all:from<.05&&to===end}};
  return box};
/* 큰 결과물을 조각으로 모아 담는 그릇 (영상, 소리) */
T.sink=()=>{let blobs=[],end=0;const fixes=[];return{stream:new WritableStream({write({data,position}){if(position===end){blobs.push(new Blob([data]));end+=data.length}else fixes.push([position,data.slice()])}}),
  blob(type){let b=new Blob(blobs);for(const [p,d] of fixes)b=new Blob([b.slice(0,p),d,b.slice(p+d.length)]);return new Blob([b],{type:type.split(';')[0]})}}};
/* 영상·소리 변환 한 번. 진행률을 알려 주고 도중에 멈출 수 있다 */
T.convert=async({input,format,opts,date,tick,hold})=>{
  const M=Mediabunny,out=T.sink(),o=new M.Output({format,target:new M.StreamTarget(out.stream,{chunked:true,chunkSize:4*2**20})});
  const c=await M.Conversion.init({input,output:o,showWarnings:false,tags:t=>({...t,...(date?{creationTime:date}:{})}),...opts});
  const lost=c.discardedTracks.filter(d=>!/discarded_by_user|user/.test(d.reason)&&d.track.type!=='subtitle');
  if(!c.isValid){const w=lost.map(d=>d.reason).join();throw T.err(/encod/.test(w)?'이 브라우저는 이 형식으로 다시 만들지 못합니다. 브라우저를 최신 버전으로 업데이트하거나 다른 설정을 골라 주세요.':'이 파일의 압축 방식은 이 브라우저에서 처리할 수 없습니다.')}
  c.onProgress=p=>tick(p);hold(()=>c.cancel());try{await c.execute()}catch(e){if(c.state==='canceled'||/cancel/i.test(e.name+e.message))throw T.err('멈췄습니다.');throw e}finally{hold(null)}
  return{blob:out.blob(format.mimeType),lost}};
T.blob=(c,type,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('이미지 저장 실패')),type,q));
}
