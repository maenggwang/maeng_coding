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
  if(iOS&&/^image\//.test(blob.type)&&navigator.canShare){const f=new File([blob],name,{type:blob.type});
    if(navigator.canShare({files:[f]}))try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}}
  const u=URL.createObjectURL(blob),a=T.el('a',{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e5);return true;
};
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
      return T.el('li',{},n,T.el('span',{},o.name,T.el('small',{},(o.info?o.info+' · ':'')+T.size(o.blob.size))),b)});
    box.replaceChildren(...(outs.length?[T.el('ul',{className:'rows sortlist'},rows)]:[]));
    if(outs.length>1){const b=T.el('button',{type:'button',className:'dark',style:'margin-top:10px'},'모두 저장 (압축 파일)');
      b.onclick=done(b,async()=>{const z={};for(const o of outs)z[o.name]=[new Uint8Array(await o.blob.arrayBuffer()),{level:0}];return T.save(new Blob([fflate.zipSync(z)],{type:'application/zip'}),zip)});box.append(b)}
  };
  return box;
};
/* 큰 실행 버튼: 누르면 작업하고, 오류를 쉬운 말로 알린다 */
T.runner=(id,stat,label,ready,work)=>{
  let busy=false;T.busy[id]=()=>busy;
  const b=T.el('button',{type:'button',className:'big'});
  b.draw=()=>{b.disabled=busy||!ready();b.textContent=busy?'만드는 중':label()};
  b.onclick=async()=>{busy=true;b.draw();stat.say('');await new Promise(r=>setTimeout(r,30));
    try{await work()}catch(e){console.error(e);stat.say(e.user?e.message:'작업 중에 문제가 생겼습니다. ('+(e.message||e)+')',true)}
    busy=false;b.draw()};
  b.draw();return b;
};
/* 사진 열기 */
T.image=async(file,max=1e9)=>{
  let b;try{b=await createImageBitmap(file)}catch{
    try{const i=new Image();i.src=URL.createObjectURL(file);await i.decode();b=i}catch{throw T.err(file.name+': '+(/hei[cf]$/i.test(file.name)?'아이폰 사진 형식(HEIC)은 이 브라우저에서 열 수 없습니다. 아이폰에서 직접 하거나 JPG로 바꿔 주세요.':'사진으로 열 수 없는 파일입니다.'))}}
  const w=b.naturalWidth||b.width,h=b.naturalHeight||b.height,k=Math.min(1,max/Math.max(w,h),Math.sqrt(16e6/(w*h)));
  const c=T.el('canvas',{width:Math.round(w*k),height:Math.round(h*k)}),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(b,0,0,c.width,c.height);b.close?.();return c;
};
T.thumb=(c,s=180)=>{const k=s/Math.max(c.width,c.height),t=T.el('canvas',{width:Math.max(1,c.width*k),height:Math.max(1,c.height*k)}),x=t.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,t.width,t.height);x.drawImage(c,0,0,t.width,t.height);return 'url('+t.toDataURL('image/jpeg',.8)+')'};
T.blob=(c,type,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('이미지 저장 실패')),type,q));
}
