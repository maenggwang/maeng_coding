/* 영상 나누기와 합치기 */
'use strict';
{
const $=i=>document.getElementById(i), MB=window.Mediabunny;
const tint=['#ff8a73','#ffd23f','#8fd0ff','#ffb3c7','#c9b6ff'], sizes=[1,2,3,4,5];
const inArtifact=!!window.claude?.use, dl=inArtifact?window.claude.use('downloads').catch(()=>null):null;
let limit=120, src=null, cuts=null, parts=[], busy=false, stop=false, turn=0, loads=0;
try{const v=+localStorage.getItem('split-limit');if(v>0)limit=v}catch{}

const time=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return [h&&h+'시간',m&&m+'분',(x||s<60)&&x+'초'].filter(Boolean).join(' ')};
const size=b=>b>=1e9?(b/1e9).toFixed(1)+'GB':Math.max(1,Math.round(b/1e6))+'MB';
const say=t=>$('msg').textContent=t;

let pics=[], custom=!sizes.includes(limit/60);
function strip(lens,name,info){
  document.body.classList.add('has');pics=[];
  $('strip').className=lens.length>5?'many':'';
  $('strip').replaceChildren(...lens.map(l=>{const d=document.createElement('div'),t=document.createElement('span');if(lens.length<=5)d.style.flexGrow=Math.max(l,Math.max(...lens)/3);t.textContent=l?time(l):'';d.append(t);return d}));
  const n=document.createElement('b'),t=document.createElement('span');n.textContent=name;t.textContent=info;$('cap').replaceChildren(n,t);
}
/* 조각마다 첫 장면을 뽑아 보여 준다. 브라우저가 재생 못 하는 영상이면 단색으로 둔다 */
async function frames(file,starts,alive,put){
  const v=document.createElement('video'),url=URL.createObjectURL(file),c=document.createElement('canvas');
  const wait=(ev,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('timeout')),ms);v.addEventListener(ev,()=>{clearTimeout(t);ok()},{once:true});v.addEventListener('error',()=>{clearTimeout(t);no(Error('video'))},{once:true})});
  v.muted=true;v.playsInline=true;v.preload='auto';
  try{
    const ready=wait('loadeddata',8000);v.src=url;v.load();await ready;
    const k=Math.min(1,480/Math.max(v.videoWidth,v.videoHeight));c.width=v.videoWidth*k;c.height=v.videoHeight*k;
    for(let i=0;i<Math.min(starts.length,24);i++){
      if(!alive())break;
      const s=wait('seeked',5000);v.currentTime=starts[i]+.3;await s;if(!alive())break;
      c.getContext('2d').drawImage(v,0,0,c.width,c.height);
      put(i,'url('+c.toDataURL('image/jpeg',.75)+')');
    }
  }catch(e){console.warn('미리보기 없음',e.message)}
  v.removeAttribute('src');v.load();URL.revokeObjectURL(url);
}
function controls(){
  const chip=(t,on,f)=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',on);b.disabled=busy;b.onclick=f;return b};
  $('presets').replaceChildren(...sizes.map(m=>chip(m+'분',!custom&&limit===m*60,()=>{custom=false;setLimit(m*60)})),chip('직접',custom,()=>{custom=true;controls();$('min').focus()}));
  $('custom').hidden=!custom;
  for(const [i,v] of [['min',Math.floor(limit/60)],['sec',limit%60]]){if(document.activeElement!==$(i))$(i).value=v;$(i).disabled=busy}
  $('file').disabled=busy;
}
function setLimit(s){limit=s;try{localStorage.setItem('split-limit',s)}catch{}controls();clearParts();plan()}
function clearParts(){parts=[];$('done').hidden=true;$('list').replaceChildren()}
function typed(){const s=Math.floor(+$('min').value||0)*60+Math.floor(+$('sec').value||0);if(s>=1)setLimit(s);else{turn++;cuts=null;$('go').disabled=true;$('go').textContent='길이를 1초 이상으로 정해 주세요'}}
$('min').oninput=$('sec').oninput=typed;

const bad=(kind,why)=>Object.assign(Error(kind),{kind,why});
/* 폰 갤러리 파일은 읽기 방식에 따라 실패할 수 있어 세 가지 방식으로 차례로 시도한다 */
async function open(file){
  let last;
  for(const how of ['stream','buffer','copy']){
    if(how==='copy'&&file.size>5e8)break;
    try{return await openWith(file,how)}catch(e){last=e.kind?e:bad('read',e.name+': '+e.message);if(e.kind==='codec'||e.kind==='novideo')break}
  }
  throw file.size?last:bad('read','빈 파일로 전달됨');
}
async function openWith(file,how){
  const {Input,BlobSource,ALL_FORMATS,EncodedPacketSink,Mp4OutputFormat,WebMOutputFormat}=MB;
  const input=new Input({formats:ALL_FORMATS,source:new BlobSource(how==='copy'?new Blob([await new Response(file).arrayBuffer()]):file,{useStreamReader:how==='stream'})});
  const head=new Uint8Array(await file.slice(0,12).arrayBuffer());
  if(!await input.canRead())throw bad('format','파일 앞부분 '+[...head].map(x=>x>31&&x<127?String.fromCharCode(x):'.').join(''));
  const v=await input.getPrimaryVideoTrack();
  if(!v)throw bad('novideo','');
  const vc=await v.getCodec(), vconf=await v.getDecoderConfig();
  if(!vc||!vconf)throw bad('codec','영상 압축 방식 '+(vc||await v.getInternalCodecId()||'알 수 없음'));
  let a=await input.getPrimaryAudioTrack(), lost=false;
  if(a&&!await a.getCodec()){lost=true;a=null;for(const t of await input.getAudioTracks())if(await t.getCodec()){a=t;lost=false;break}}
  const ac=a&&await a.getCodec(), aconf=a&&await a.getDecoderConfig();
  const fits=f=>{const c=f.getSupportedCodecs();return c.includes(vc)&&(!ac||c.includes(ac))};
  const Fmt=(vc==='vp8'||ac==='vorbis'?[WebMOutputFormat,Mp4OutputFormat]:[Mp4OutputFormat,WebMOutputFormat]).find(F=>fits(new F()));
  if(!Fmt)throw bad('codec','영상 '+vc+', 소리 '+ac);
  const tags=await input.getMetadataTags();
  const vs=new EncodedPacketSink(v), first=await vs.getFirstKeyPacket();
  return{file,input,v,vc,vconf,vs,a:aconf?a:null,ac,aconf,as:aconf?new EncodedPacketSink(a):null,lost,Fmt,first,
    end:await input.computeDuration(aconf?[v,a]:[v]),matrix:await v.getTransformationMatrix(),
    date:tags.creationTime||new Date(file.lastModified)};
}
/* 자를 수 있는 지점(키프레임) 가운데 한도를 넘지 않는 가장 늦은 곳을 고른다 */
async function findCuts(s,max,alive,opt={verifyKeyPackets:true}){
  if(!s.first)throw bad('codec','시작 지점 없음');
  const keys=[s.first];
  for(;;){
    const k=keys.at(-1); if(s.end-k.timestamp<=max+.001)break;
    let n=await s.vs.getKeyPacket(k.timestamp+max,opt);
    if(!n||n.timestamp<=k.timestamp)n=await s.vs.getNextKeyPacket(k,opt);
    if(!alive())return null;
    if(!n)break;
    keys.push(n);
  }
  return keys;
}
async function plan(){
  const me=++turn; cuts=null;
  if(!src)return;
  $('go').disabled=true;$('go').textContent='자를 지점을 찾는 중';
  try{
    const ok=()=>me===turn;let k;try{k=await findCuts(src,limit,ok)}catch(e){if(e.kind)throw e;k=await findCuts(src,limit,ok,{})} if(!k||me!==turn)return;
    cuts=k; const lens=k.map((x,i)=>(k[i+1]?.timestamp??src.end)-x.timestamp);
    strip(lens,src.file.name,time(src.end-k[0].timestamp)+' · '+size(src.file.size)+' · '+k.length+'조각');
    frames(src.file,k.map(x=>x.timestamp-k[0].timestamp),()=>me===turn,(i,u)=>{pics[i]=u;for(const d of [$('strip').children[i],parts[i]?.pic])if(d)d.style.backgroundImage=u});
    $('go').disabled=k.length<2;$('go').textContent=k.length<2?'이미 정한 길이보다 짧습니다':k.length+'개로 나누기';
    say(lens.some(l=>l>limit+.5)?'이 영상은 자를 수 있는 지점이 드물어 일부 조각이 정한 길이보다 깁니다.':src.lost?'이 영상의 소리 형식은 지원하지 않아 소리 없이 저장됩니다.':'');
  }catch(e){console.error(e);if(me===turn)fail(e)}
}
function reason(e){return {novideo:'이 파일에는 영상이 없습니다.',codec:'파일은 읽었지만, 안에 든 영상의 압축 방식을 지원하지 않습니다.',format:'영상 파일로 알아볼 수 없습니다. 이름만 MP4이거나 파일이 손상되었을 수 있습니다.'}[e.kind]||'기기에서 파일을 읽지 못했습니다. 클라우드에만 있는 영상이면 기기에 내려받고, Claude 앱이라면 크롬에서 이 페이지를 열어 다시 해 보세요.'}
function fail(e){
  $('go').disabled=true;$('go').textContent='나눌 수 없는 영상입니다';$('picktext').textContent='다른 영상 고르기';
  say(reason(e));const f=e.file||src?.file,d=document.createElement('small');d.style.cssText='display:block;font-weight:400;margin-top:6px';
  d.textContent='원인 확인용: '+[e.kind||'기타',e.why||e.message,f&&(f.type||'종류 없음')+', '+f.size.toLocaleString()+'바이트'].filter(Boolean).join(' / ');$('msg').append(d);
}
async function load(file){
  if(!file||busy)return;
  clearParts();turn++;src?.input.dispose?.();src=null;cuts=null;say('');$('go').disabled=true;$('go').textContent='영상을 읽는 중';
  const me=++loads;
  try{const s=await open(file);if(me!==loads)return;src=s;$('picktext').textContent='다른 영상 고르기';await plan()}catch(e){if(me!==loads)return;console.error(e);strip([0],file.name,size(file.size));e.file=file;fail(e)}
}
/* 출력 조각을 Blob으로 모은다. 메모리에 한 덩어리로 쥐지 않아 큰 영상도 버틴다 */
function sink(){
  let blobs=[],end=0;const fixes=[];
  return{stream:new WritableStream({write({data,position}){
    if(position===end){blobs.push(new Blob([data]));end+=data.length}else fixes.push([position,data.slice()])}}),
    blob(type){let b=new Blob(blobs);for(const [p,d] of fixes)b=new Blob([b.slice(0,p),d,b.slice(p+d.length)]);return new Blob([b],{type})}};
}
async function cutOne(s,from,to,onTime){
  const {Output,StreamTarget,EncodedVideoPacketSource,EncodedAudioPacketSource}=MB;
  const t0=from.timestamp,t1=to?to.timestamp:Infinity,out=sink();
  const o=new Output({format:new s.Fmt(s.Fmt===MB.Mp4OutputFormat?{fastStart:false}:{}),target:new StreamTarget(out.stream,{chunked:true,chunkSize:8*2**20})});
  const vo=new EncodedVideoPacketSource(s.vc);o.addVideoTrack(vo,s.Fmt===MB.Mp4OutputFormat?{transformationMatrix:s.matrix}:{});
  const ao=s.a&&new EncodedAudioPacketSource(s.ac);if(ao)o.addAudioTrack(ao);
  o.setMetadataTags({creationTime:new Date(+s.date+(t0-s.first.timestamp)*1000)});
  await o.start();
  const video=async()=>{let meta={decoderConfig:s.vconf};
    for await(const p of s.vs.packets(from,to||undefined)){
      if(stop)throw Error('stop');
      if(to&&p.sequenceNumber>=to.sequenceNumber)break;
      if(p.timestamp<t0)continue;
      await vo.add(p.clone({timestamp:p.timestamp-t0}),meta);meta=undefined;onTime(p.timestamp);
    }vo.close()};
  const audio=async()=>{if(!ao)return;let meta={decoderConfig:s.aconf};
    const st=await s.as.getPacket(t0)||await s.as.getFirstPacket();
    if(st)for await(const p of s.as.packets(st)){
      if(stop)throw Error('stop');
      if(p.timestamp+p.duration>t1+1e-4)break;
      if(p.timestamp<t0)continue;
      await ao.add(p.clone({timestamp:p.timestamp-t0}),meta);meta=undefined;
    }ao.close()};
  try{await Promise.all([video(),audio()]);await o.finalize()}catch(e){await o.cancel().catch(()=>{});throw e}
  return out.blob(o.format.mimeType);
}
$('go').onclick=async()=>{
  if(busy){stop=true;return}
  if(!cuts||cuts.length<2)return;
  clearParts();busy=true;stop=false;controls();$('bar').hidden=false;$('bar').value=0;$('go').textContent='멈추기';
  const base=src.file.name.replace(/\.[^.]+$/,''),ext=new src.Fmt().fileExtension,t0=cuts[0].timestamp,span=src.end-t0;
  let lock;try{lock=await navigator.wakeLock?.request('screen')}catch{}
  try{
    for(let i=0;i<cuts.length;i++){
      say(cuts.length+'개 중 '+(i+1)+'번째 조각을 만드는 중');
      const blob=await cutOne(src,cuts[i],cuts[i+1],t=>$('bar').value=(t-t0)/span);
      parts.push({blob,name:base+'_'+String(i+1).padStart(String(cuts.length).length,'0')+'of'+cuts.length+ext,len:(cuts[i+1]?.timestamp??src.end)-cuts[i].timestamp});
    }
    render();say(parts.length+'개로 나눴습니다. '+(iOS&&!inArtifact?'저장을 누르고 공유 창에서 비디오 저장을 고르면 사진 앱에 들어갑니다.':'저장할 조각을 누르세요.'));
  }catch(e){parts=[];if(e.message!=='stop')console.error(e);say(e.message==='stop'?'멈췄습니다.':'자르는 중에 문제가 생겼습니다. 기기의 빈 공간을 확인하고 다시 해 보세요.')}
  busy=false;lock?.release?.();$('bar').hidden=true;$('go').textContent=cuts.length+'개로 나누기';controls();
};
function row(label,pic,name,info){
  const li=document.createElement('li'),n=document.createElement('i'),t=document.createElement('span'),m=document.createElement('small');
  n.textContent=label;if(pic)n.style.backgroundImage=pic;t.textContent=name;m.textContent=info;t.append(m);li.append(n,t);return{li,n};
}
function fileRow(p,label,pic){
  const {li,n}=row(label,pic,p.name,time(p.len)+' · '+size(p.blob.size)),b=document.createElement('button');
  b.textContent='저장';b.setAttribute('aria-label',p.name+' 저장');b.onclick=()=>save(p);p.b=b;p.pic=n;li.append(b);return li;
}
function render(){$('list').replaceChildren(...parts.map((p,i)=>fileRow(p,(i+1)+'/'+parts.length,pics[i])));$('done').hidden=false}
/* 아이폰: 내려받기는 '파일' 앱으로 가므로 공유 창을 띄워 '비디오 저장'으로 사진 앱에 넣는다 */
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
async function share(ps){
  if(inArtifact||!iOS||!navigator.canShare)return null;
  const files=ps.map(p=>new File([p.blob],p.name,{type:p.blob.type.split(';')[0]}));
  if(!navigator.canShare({files}))return null;
  try{await navigator.share({files});ps.forEach(p=>p.b.textContent='완료');return true}
  catch(e){if(e.name==='AbortError')return false;console.error(e);return null}
}
async function save(p){
  const say=p.say||(t=>$('msg').textContent=t);
  const sh=await share([p]);if(sh!==null)return sh;
  if(!inArtifact){const u=URL.createObjectURL(p.blob),a=document.createElement('a');a.href=u;a.download=p.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e5);p.b.textContent='저장함';return true}
  const d=await dl;
  if(!d){say('여기서는 저장할 수 없습니다. 이 페이지의 주인 계정으로 로그인해 브라우저에서 열어 주세요.');return false}
  try{await d.save({filename:p.name,data:p.blob});p.b.textContent='저장함';return true}
  catch(e){say(e.code==='declined'?'저장을 취소했습니다.':e.code==='rate_limited'?'잠시 뒤에 다시 눌러 주세요.':e.code==='too_large'||e.code==='host_unavailable'?'이 앱에서는 이 크기의 파일을 저장할 수 없습니다. 크롬 같은 브라우저에서 이 페이지를 열어 주세요.':'저장하지 못했습니다. 브라우저에서 이 페이지를 열어 다시 해 보세요.');return false}
}
$('all').onclick=async()=>{$('all').disabled=true;if(await share(parts)===null)for(const p of parts){if(!await save(p))break;await new Promise(r=>setTimeout(r,900))}$('all').disabled=false};
$('file').onchange=e=>{load(e.target.files[0]);e.target.value=''};
T.drop.split=f=>load(f[0]);T.drop.merge=f=>add(f);T.busy.split=()=>busy;T.busy.merge=()=>mbusy;

/* ---------- 합치기 ---------- */
const merging=()=>location.hash==='#merge';
let held=null, items=[], mbusy=false, mstop=false, mres=null, shots=Promise.resolve(), reading=Promise.resolve();
const msay=t=>$('mmsg').textContent=t;
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
function show(){
  if(held){held.late=true;return}
  const ok=items.filter(x=>x.s), wait=items.length-ok.length;
  $('items').replaceChildren(...items.map((x,i)=>{
    const {li,n}=row(i+1,x.pic,x.file.name,x.s?time(x.s.end-x.s.first.timestamp)+' · '+size(x.file.size):'읽는 중'),mv=document.createElement('div');mv.className='mv';x.n=n;
    const btn=(d,label,off,f)=>{const b=document.createElement('button');b.innerHTML=icon(d);b.setAttribute('aria-label',x.file.name+' '+label);b.disabled=off||mbusy;b.onclick=f;mv.append(b)};
    if(i)btn('M12 19V5M6 11l6-6 6 6','위로',false,()=>{items.splice(i-1,0,...items.splice(i,1));changed()});
    else if(items.length>1)btn('M12 5v14M6 13l6 6 6-6','아래로',false,()=>{items.splice(1,0,...items.splice(0,1));changed()});
    btn('M6 6l12 12M18 6 6 18','빼기',false,()=>{items.splice(i,1);x.s?.input.dispose?.();changed()});
    li.append(mv);return li}));
  $('items').classList.toggle('sort',items.length>1&&!mbusy);$('hint').hidden=items.length<2||mbusy;
  $('mdrop').className=items.length?'small':'';$('mpick').textContent=items.length?'영상 더 넣기':'영상 여러 개 고르기';$('mfile').disabled=mbusy;
  $('mgo').disabled=!mbusy&&(wait>0||ok.length<2);
  $('mgo').textContent=mbusy?'멈추기':wait?'영상을 읽는 중':ok.length<2?'영상을 2개 이상 골라 주세요':ok.length+'개 합치기';
}
/* PC: 마우스로 줄을 끌어 순서를 바꾼다. 폰은 화살표를 쓴다 */
$('items').onpointerdown=e=>{
  const li=e.target.closest('li');if(e.pointerType!=='mouse'||e.button||!li||mbusy||held||items.length<2||e.target.closest('button'))return;
  const all=[...$('items').children],from=all.indexOf(li),y0=e.pageY,mid=all.map(x=>{const b=x.getBoundingClientRect();return b.top+scrollY+b.height/2}),gap=li.offsetHeight+10;let to=from;
  const move=e=>{const d=e.pageY-y0;if(!held){if(Math.abs(d)<5)return;held={};$('items').classList.add('moving');li.classList.add('held')}
    const at=mid[from]+d;to=mid.filter((m,i)=>i!==from&&m<at).length;
    li.style.transform='translateY('+d+'px)';all.forEach((x,i)=>{if(i!==from)x.style.transform=i>from&&i<=to?'translateY(-'+gap+'px)':i<from&&i>=to?'translateY('+gap+'px)':''})};
  const end=e=>{removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);if(!held)return;
    held=null;$('items').classList.remove('moving');if(e.type==='pointerup'&&to!==from){items.splice(to,0,...items.splice(from,1));changed()}else show()};
  addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end);
};
function changed(){
  mres=null;$('mlist').replaceChildren();show();
  const ok=items.filter(x=>x.s).map(x=>x.s);
  msay(ok.length<2||ok.length<items.length?'':'전체 '+time(ok.reduce((t,s)=>t+s.end-s.first.timestamp,0))+'. '+(same(ok)?'화질 그대로 빠르게 합칩니다.':'형식이 서로 달라 다시 압축합니다. 시간이 걸릴 수 있습니다.'));
}
function add(files){
  if(mbusy)return;
  const fresh=[...files].map(file=>({file}));if(!fresh.length)return;
  items.push(...fresh);changed();
  for(const x of fresh)reading=reading.then(async()=>{
    if(!items.includes(x))return;
    try{const s=await open(x.file);if(!s.first)throw bad('codec','시작 지점 없음');x.s=s;changed();
      shots=shots.then(()=>frames(x.file,[0],()=>items.includes(x),(i,u)=>{x.pic=u;if(x.n)x.n.style.backgroundImage=u}));
    }catch(e){console.error(e);items=items.filter(y=>y!==x);changed();msay(x.file.name+': '+reason(e)+(e.why?' ('+e.why+')':''))}
  });
}
/* 압축 설정까지 모두 같아야 다시 압축하지 않고 이어 붙일 수 있다 */
function same(list){
  const hex=d=>d?[...new Uint8Array(d.buffer||d,d.byteOffset||0,d.byteLength)].join():'';
  const key=s=>JSON.stringify([s.vc,s.vconf.codec,s.vconf.codedWidth,s.vconf.codedHeight,hex(s.vconf.description),s.matrix,s.ac,s.aconf&&[s.aconf.codec,s.aconf.sampleRate,s.aconf.numberOfChannels,hex(s.aconf.description)]]);
  return list.every(s=>key(s)===key(list[0])&&(s.vconf.description||!/avc|hevc/.test(s.vc)));
}
const halt=()=>{if(mstop)throw Error('stop')};
function newOutput(Fmt,date){
  const out=sink(),o=new MB.Output({format:new Fmt(Fmt===MB.Mp4OutputFormat?{fastStart:false}:{}),target:new MB.StreamTarget(out.stream,{chunked:true,chunkSize:8*2**20})});
  o.setMetadataTags({creationTime:date});return{o,out};
}
async function joinCopy(list,at,tick){
  const a=list[0],{o,out}=newOutput(a.Fmt,a.date);
  const vo=new MB.EncodedVideoPacketSource(a.vc),ao=a.a&&new MB.EncodedAudioPacketSource(a.ac);
  o.addVideoTrack(vo,a.Fmt===MB.Mp4OutputFormat?{transformationMatrix:a.matrix}:{});if(ao)o.addAudioTrack(ao);await o.start();
  const run=async(dst,sk,conf,audio)=>{let meta={decoderConfig:conf};
    for(let i=0;i<list.length;i++){const s=list[i],t0=s.first.timestamp;
      const from=audio?await s[sk].getFirstPacket():s.first;if(!from)continue;
      for await(const p of s[sk].packets(from)){halt();if(p.timestamp<t0)continue;
        const t=p.timestamp-t0+at[i];await dst.add(p.clone({timestamp:t}),meta);meta=undefined;if(!audio)tick(t)}}
    dst.close()};
  try{await Promise.all([run(vo,'vs',a.vconf),ao&&run(ao,'as',a.aconf,true)]);await o.finalize()}catch(e){await o.cancel().catch(()=>{});throw e}
  return{blob:out.blob(o.format.mimeType),ext:o.format.fileExtension};
}
/* 소리를 48kHz 스테레오로 맞춘다. 덩어리 경계가 튀지 않게 직전 값과 위치를 이어 간다 */
function stereo(R){
  let pos=0,pl=0,pr=0,first=true;
  return f=>{
    const n=f.numberOfFrames,ch=f.numberOfChannels,get=i=>{const a=new Float32Array(n);f.copyTo(a,{planeIndex:i,format:'f32-planar'});return a};
    const L=get(0),Q=ch>1?get(1):L,M=ch>2&&ch!==4?get(2):null,step=f.sampleRate/R,out=[];
    if(M)for(let i=0;i<n;i++){L[i]=L[i]*.7+M[i]*.5;Q[i]=Q[i]*.7+M[i]*.5}
    if(first){pl=L[0];pr=Q[0];pos=1;first=false}
    /* 위치 0은 직전 덩어리의 마지막 값, 1부터 이번 덩어리 */
    for(;pos<=n;pos+=step){const i=Math.floor(pos),t=pos-i,a=i?L[i-1]:pl,b=i?Q[i-1]:pr;out.push(a+((i<n?L[i]:a)-a)*t,b+((i<n?Q[i]:b)-b)*t)}
    pos-=n;pl=L[n-1];pr=Q[n-1];return new Float32Array(out);
  };
}
async function joinEncode(list,at,tick){
  let w=await list[0].v.getDisplayWidth(),h=await list[0].v.getDisplayHeight();const k=Math.min(1,1920/Math.max(w,h));w=Math.round(w*k/2)*2;h=Math.round(h*k/2)*2;
  for(const s of list)if(!await s.v.canDecode()||(s.a&&!await s.a.canDecode()))throw bad('decode',s.file.name);
  const vc=await MB.getFirstEncodableVideoCodec(['avc','hevc','vp9'],{width:w,height:h}),sound=list.some(s=>s.a),R=48000,C=2;
  const ac=sound&&await MB.getFirstEncodableAudioCodec(['aac','opus'],{sampleRate:R,numberOfChannels:C});
  if(!vc||(sound&&!ac))throw bad('encode','');
  const {o,out}=newOutput(MB.Mp4OutputFormat,list[0].date);
  const vo=new MB.VideoSampleSource({codec:vc,bitrate:MB.QUALITY_HIGH,keyFrameInterval:1,sizeChangeBehavior:'contain',transform:{width:w,height:h,fit:'contain'}});
  const ao=sound&&new MB.AudioSampleSource({codec:ac,bitrate:192000});
  o.addVideoTrack(vo);if(ao)o.addAudioTrack(ao);await o.start();
  const video=async()=>{for(let i=0;i<list.length;i++){const s=list[i],t0=s.first.timestamp;
    for await(const f of new MB.VideoSampleSink(s.v).samples(t0)){try{halt();const t=Math.max(0,f.timestamp-t0)+at[i];f.setTimestamp(t);await vo.add(f);tick(t)}finally{f.close()}}}vo.close()};
  const audio=async()=>{if(!ao)return;let now=0;
    const put=async data=>{const q=new MB.AudioSample({data,format:'f32',numberOfChannels:C,sampleRate:R,timestamp:now});await ao.add(q);q.close();now+=data.length/C/R};
    /* 소리가 없는 구간은 무음으로 채워야 뒤 영상의 소리가 밀리지 않는다 */
    const quiet=async to=>{while(to-now>.005){const n=Math.min(R,Math.round((to-now)*R));if(n<1)break;await put(new Float32Array(n*C))}};
    for(let i=0;i<list.length;i++){const s=list[i],t0=s.first.timestamp,conv=stereo(R);await quiet(at[i]);
      if(s.a)for await(const f of new MB.AudioSampleSink(s.a).samples(t0)){try{halt();const t=f.timestamp-t0+at[i];await quiet(t);const d=conv(f);if(d.length)await put(d)}finally{f.close()}}}
    await quiet(at[list.length]);ao.close()};
  try{await Promise.all([video(),audio()]);await o.finalize()}catch(e){await o.cancel().catch(()=>{});throw e}
  return{blob:out.blob(o.format.mimeType),ext:o.format.fileExtension};
}
$('mgo').onclick=async()=>{
  if(mbusy){mstop=true;return}
  const list=items.map(x=>x.s);if(list.length<2||list.some(s=>!s))return;
  mbusy=true;mstop=false;$('mlist').replaceChildren();show();$('mbar').hidden=false;$('mbar').value=0;
  const at=[0];for(const s of list)at.push(at.at(-1)+s.end-s.first.timestamp);const total=at.at(-1);
  let last=-1;const copy=same(list),tick=t=>{const p=Math.min(99,Math.floor(t/total*100));if(p!==last){last=p;$('mbar').value=p/100;msay((copy?'합치는 중 ':'다시 압축하며 합치는 중 ')+p+'%')}};
  let lock;try{lock=await navigator.wakeLock?.request('screen')}catch{}
  try{
    const {blob,ext}=await(copy?joinCopy:joinEncode)(list,at,tick);
    mres={blob,len:total,say:msay,name:list[0].file.name.replace(/\.[^.]+$/,'')+' 외 '+(list.length-1)+'개'+ext};
    $('mlist').replaceChildren(fileRow(mres,'완성',items[0].pic));
    msay('하나로 합쳤습니다. '+(iOS&&!inArtifact?'저장을 누르고 공유 창에서 비디오 저장을 고르면 사진 앱에 들어갑니다.':'저장을 누르세요.'));
  }catch(e){if(e.message!=='stop')console.error(e);
    msay(e.message==='stop'?'멈췄습니다.':e.kind==='decode'?e.why+': 이 브라우저가 이 영상을 풀 수 없어 형식이 다른 영상과 합칠 수 없습니다. 그 영상을 찍은 폰에서 해 보세요.':e.kind==='encode'?'이 브라우저는 영상을 다시 압축하지 못합니다. 브라우저를 최신 버전으로 업데이트해 주세요.':'합치는 중에 문제가 생겼습니다. 기기의 빈 공간을 확인하고 다시 해 보세요. ('+e.message+')')}
  mbusy=false;lock?.release?.();$('mbar').hidden=true;show();
};
$('mfile').onchange=e=>{add([...e.target.files]);e.target.value=''};
controls();plan();
if(!MB){$('file').disabled=$('mfile').disabled=true;say('이 브라우저에서는 영상 처리 도구가 실행되지 않습니다. 크롬을 최신 버전으로 업데이트해 주세요.')}
}
