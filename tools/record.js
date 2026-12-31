/* 화면 녹화 (PC 전용): 전체 화면, 창, 탭을 녹화하고, 원하면 일부분만 잘라낸다 */
'use strict';
T.make.record=root=>{
  const el=T.el,phone=/Android|iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  if(phone||!navigator.mediaDevices?.getDisplayMedia||!window.MediaRecorder){T.busy.record=()=>false;
    root.append(el('div',{className:'pickbox',style:'cursor:default'},T.html(T.pic('record')),el('b',{},'PC에서만 쓸 수 있습니다'),el('small',{},phone?'휴대폰 브라우저는 웹사이트의 화면 녹화를 막아 두었습니다.':'이 브라우저는 화면 녹화를 지원하지 않습니다. 크롬이나 엣지로 열어 주세요.')),
      ...(phone?[el('p',{className:'stat'},'휴대폰에서는 화면 위를 쓸어내리면 나오는 빠른 설정이나 제어 센터의 화면 녹화 버튼을 쓰세요. PC에서는 크롬이나 엣지로 이 페이지를 열면 됩니다.')]:[]));return}
  let mode='monitor',state='idle',rec=null,streams=[],ctx=null,chunks=[],t0=0,clock=0,file=null,size=null,stop=null,rect=null,url='',broke=false;
  const stat=T.stat(),out=T.results(),title=document.title;T.busy.record=()=>state!=='idle';
  const NOTE={monitor:'모니터에 보이는 모든 것을 녹화합니다. 메신저 알림도 함께 찍히니 주의하세요.',window:'고른 창만 녹화합니다. 다른 창이나 알림은 찍히지 않습니다. 녹화 중에는 창 크기를 바꾸지 마세요.',browser:'고른 브라우저 탭만 녹화합니다. 탭에서 나는 소리도 담을 수 있습니다.',part:'전체 화면을 녹화한 뒤, 남길 부분을 끌어서 고릅니다. 저장되는 영상에는 고른 부분만 남습니다.'};
  const note=el('p',{className:'hint',style:'text-align:left'},NOTE[mode]),mic=el('input',{type:'checkbox',id:'record-mic'}),snd=el('input',{type:'checkbox',id:'record-snd',checked:true});
  const opts=el('div',{className:'tool'},el('div',{},el('h2',{},'녹화할 화면'),T.seg([['monitor','전체 화면'],['window','창 하나'],['browser','탭 하나'],['part','일부분']],mode,v=>{mode=v;note.textContent=NOTE[v]},'녹화할 화면'),el('div',{style:'height:8px'}),note),
    el('div',{},el('label',{className:'chk'},snd,'컴퓨터에서 나는 소리 담기'),el('label',{className:'chk'},mic,'마이크로 내 목소리 담기')));
  const time=el('div',{hidden:true,style:'text-align:center;font-size:44px;font-weight:800;font-variant-numeric:tabular-nums'}),go=el('button',{type:'button',className:'big',id:'record-go'});
  const v=el('video',{muted:true,playsInline:true,preload:'auto',id:'record-video'}),sel=el('div',{className:'rsel',hidden:true}),stage=el('div',{className:'rstage'},v,sel),seek=el('input',{type:'range',min:0,max:1000,value:0,id:'record-seek','aria-label':'보이는 장면'});
  seek.oninput=()=>{if(size?.len)v.currentTime=size.len*seek.value/1000};
  const cut=el('button',{type:'button',className:'big',id:'record-cut',onclick:crop}),cutBox=el('div',{className:'tool',hidden:true},el('h2',{},'남길 부분을 끌어서 고르세요'),el('div',{style:'text-align:center'},stage),el('label',{className:'f'},'다른 장면 보기',seek),cut);
  const lite=(t,f)=>el('button',{type:'button',className:'lite',onclick:f},t),after=el('div',{className:'btns',hidden:true},lite('앞뒤 자르기 (영상 다듬기로)',trim),lite('일부분만 잘라내기',()=>{cutBox.hidden=!cutBox.hidden}));
  root.append(T.html('<style>.rstage{position:relative;display:inline-block;max-width:100%;touch-action:none;cursor:crosshair;user-select:none;line-height:0;box-shadow:0 2px 12px #0003;overflow:hidden}.rstage video{display:block;max-width:100%;max-height:60vh;pointer-events:none}.rsel{position:absolute;outline:3px solid #ff5a64;box-shadow:0 0 0 9999px #0009;pointer-events:none}</style>'),opts,time,go,stat,cutBox,out,after,
    T.html('<details><summary>알아두실 점</summary><p>녹화 시작을 누르면 브라우저가 어떤 화면을 공유할지 묻습니다. 여기서 고른 화면이 녹화됩니다.</p><p>컴퓨터 소리는 공유 창에서 오디오 공유를 켜야 담깁니다. 크롬과 엣지에서 탭이나 전체 화면을 고를 때 되고, 창 하나를 고르면 대개 담기지 않습니다.</p><p>녹화하는 동안 이 탭을 닫지 마세요. 다른 창에서 작업하는 것은 괜찮습니다. 아주 긴 녹화는 나눠서 하는 편이 안전합니다.</p><p>이용자 이름이나 업무 자료가 보이지 않는지 녹화 전에 확인하세요.</p></details>'));
  function draw(){go.disabled=state==='wait';go.textContent=state==='rec'?'녹화 끝내기':state==='wait'?'준비하는 중':file?'새로 녹화하기':'녹화 시작';opts.hidden=time.hidden=false;opts.hidden=state!=='idle';time.hidden=state!=='rec';cut.disabled=state==='wait'&&!stop||!rect&&!stop;cut.textContent=stop?'멈추기':rect?'이 부분만 저장 ('+rect.width+' × '+rect.height+')':'화면 위를 끌어 주세요'}
  const leave=e=>{e.preventDefault();e.returnValue=''};
  function end(){clearInterval(clock);for(const s of streams)for(const t of s.getTracks())t.stop();streams=[];ctx?.close();ctx=null;removeEventListener('beforeunload',leave);document.title=title}
  go.onclick=()=>state==='rec'?finish():start();
  function finish(){if(rec&&rec.state!=='inactive')rec.stop()}
  async function start(){
    state='wait';draw();stat.say('브라우저가 띄운 창에서 녹화할 화면을 골라 주세요.');
    try{
      let d;try{d=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:mode==='part'?'monitor':mode,frameRate:{ideal:30,max:30}},audio:snd.checked?{echoCancellation:false,noiseSuppression:false,autoGainControl:false}:false,systemAudio:snd.checked?'include':'exclude',selfBrowserSurface:'exclude',surfaceSwitching:'exclude'})}
      catch(e){throw T.err(e.name==='NotAllowedError'?'화면 공유를 취소했거나 막혀 있습니다. 다시 누르고 화면을 골라 주세요.':'화면을 가져오지 못했습니다. ('+e.message+')')}
      streams=[d];let m=null;if(mic.checked)try{m=await navigator.mediaDevices.getUserMedia({audio:true});streams.push(m)}catch{throw T.err('마이크를 쓸 수 없습니다. 주소창 옆에서 마이크를 허용하거나, 마이크 선택을 끄고 다시 해 주세요.')}
      const video=d.getVideoTracks()[0],tracks=[video],sounds=[d,m].filter(s=>s?.getAudioTracks().length);
      if(video.readyState==='ended')throw T.err('화면 공유가 중단되었습니다. 다시 눌러 주세요.');
      if(sounds.length){ctx=new AudioContext();await ctx.resume();const mix=ctx.createMediaStreamDestination();for(const s of sounds)ctx.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(mix);tracks.push(mix.stream.getAudioTracks()[0])}
      const type=['video/mp4;codecs=avc1.640033,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1.640033,opus','video/mp4;codecs=avc1,opus','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
      chunks=[];broke=false;rec=new MediaRecorder(new MediaStream(tracks),{...(type?{mimeType:type}:{}),videoBitsPerSecond:8e6,audioBitsPerSecond:128e3});
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onerror=e=>{console.error(e.error||e);broke=true};rec.onstop=save;video.addEventListener('ended',finish);
      /* 준비가 모두 끝난 뒤에야 이전 녹화를 치운다 */
      out.show([]);after.hidden=cutBox.hidden=true;file=null;rect=null;sel.hidden=true;
      rec.start(1000);t0=Date.now();state='rec';addEventListener('beforeunload',leave);
      const tick=()=>{const s=Math.floor((Date.now()-t0)/1000);time.textContent=(s>=3600?Math.floor(s/3600)+':':'')+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');document.title='● '+time.textContent+' 녹화 중'};tick();clock=setInterval(tick,500);
      stat.say('녹화하고 있습니다. '+(snd.checked&&!d.getAudioTracks().length?'고른 화면에서는 컴퓨터 소리가 담기지 않습니다. ':'')+'다 되면 이 화면으로 돌아와 끝내기를 누르세요.')
    }catch(e){console.error(e);end();state='idle';stat.say(e.user?e.message:'녹화를 시작하지 못했습니다. ('+e.message+')',true)}draw()}
  const probe=async b=>{const M=Mediabunny,i=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(b)}),t=await i.getPrimaryVideoTrack();return{i,t,w:await t.getDisplayWidth(),h:await t.getDisplayHeight()}};
  async function save(){
    const mime=rec.mimeType;state='wait';end();draw();stat.say('영상을 정리하는 중');
    const p=n=>String(n).padStart(2,'0'),d=new Date(t0),name='화면녹화_'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds()),raw=new Blob(chunks,{type:mime.split(';')[0]});chunks=[];
    try{
      if(!raw.size)throw T.err('녹화된 내용이 없습니다. 조금 더 길게 녹화해 주세요.');
      const mp4=/mp4/.test(mime),M=Mediabunny;let blob=raw;
      /* 녹화 직후 파일에는 전체 길이 정보가 없어 편집 프로그램이 못 읽을 때가 있다. 화질은 그대로 두고 다시 담는다 */
      try{const {i}=await probe(raw);blob=(await T.convert({input:i,format:mp4?new M.Mp4OutputFormat({fastStart:false}):new M.WebMOutputFormat(),opts:{},date:d,tick:()=>{},hold:()=>{}})).blob;i.dispose?.()}catch(e){console.warn(e)}
      file=new File([blob],name+(mp4?'.mp4':'.webm'),{type:blob.type,lastModified:+d});const q=await probe(file);size={w:q.w,h:q.h,len:await q.i.computeDuration()};q.i.dispose?.();
      if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);v.src=url;seek.value=Math.min(1000,500);v.onloadedmetadata=()=>{v.currentTime=size.len/2};
      out.show([{name:file.name,label:'완성',info:T.clock(size.len)+' · '+size.w+'×'+size.h,blob:file}]);after.hidden=false;cutBox.hidden=mode!=='part';
      stat.say((broke?'녹화가 도중에 끊겨 그때까지의 영상만 남았습니다. 창 크기를 바꾸면 이런 일이 생깁니다. ':'녹화를 마쳤습니다. ')+(mode==='part'?'아래에서 남길 부분을 골라 주세요.':'저장을 눌러 내려받으세요.'),broke)
    }catch(e){console.error(e);stat.say(e.user?e.message:'영상을 정리하지 못했습니다. ('+e.message+')',true)}state='idle';draw()}
  stage.onpointerdown=e=>{if(state!=='idle')return;e.preventDefault();stage.setPointerCapture(e.pointerId);const b=stage.getBoundingClientRect(),at=e=>[Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)),Math.min(1,Math.max(0,(e.clientY-b.top)/b.height))],[a,c]=at(e);
    stage.onpointermove=e=>{const [x,y]=at(e),even=n=>Math.round(n/2)*2,W=size.w&~1,H=size.h&~1,l=even(Math.min(a,x)*W),t=even(Math.min(c,y)*H),r={left:l,top:t,width:Math.min(W-l,even(Math.abs(x-a)*W)),height:Math.min(H-t,even(Math.abs(y-c)*H))};rect=r.width>=64&&r.height>=64?r:null;sel.hidden=!rect;if(rect){sel.style.left=r.left/size.w*100+'%';sel.style.top=r.top/size.h*100+'%';sel.style.width=r.width/size.w*100+'%';sel.style.height=r.height/size.h*100+'%'}draw()};
    stage.onpointerup=stage.onpointercancel=()=>{stage.onpointermove=null}};
  async function crop(){
    if(stop){stop();return}if(!rect||state!=='idle')return;state='wait';go.disabled=true;const M=Mediabunny;
    try{const {i}=await probe(file),r={...rect},{blob}=await T.convert({input:i,format:new M.Mp4OutputFormat({fastStart:false}),date:new Date(file.lastModified),tick:p=>stat.say('고른 부분만 남기는 중 '+Math.floor(p*100)+'%'),hold:f=>{stop=f;draw()},opts:{video:{crop:r,codec:'avc',bitrate:M.QUALITY_HIGH}}});i.dispose?.();
      const f=new File([blob],T.base(file.name)+'_일부.mp4',{type:blob.type,lastModified:file.lastModified});part=f;out.show([{name:f.name,label:'일부분',info:r.width+'×'+r.height,blob:f},{name:file.name,label:'전체',info:size.w+'×'+size.h,blob:file}],T.base(file.name)+'.zip');stat.say('고른 부분만 남긴 영상을 만들었습니다.')
    }catch(e){console.error(e);stat.say(e.user?e.message:'잘라내지 못했습니다. ('+e.message+')',true)}stop=null;state='idle';draw()}
  let part=null;
  async function trim(){const f=part&&T.base(part.name).startsWith(T.base(file.name))?part:file;location.hash='edit';for(let n=0;n<100&&!T.drop.edit;n++)await new Promise(r=>setTimeout(r,100));T.drop.edit?.([f])}
  draw();
};
