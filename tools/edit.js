/* 영상 다듬기: 구간 자르기, 돌리기, 소리 끄기, 용량 줄이기 */
'use strict';
T.make.edit=root=>{
  const el=T.el;let file=null,input=null,info=null,turn=0,size=0,url='',stop=null;const stat=T.stat(),out=T.results();
  const box=T.picker({id:'edit',label:'영상 고르기',again:'다른 영상 고르기',hint:'MP4, MOV, MKV, WebM',accept:'video/*,.mkv,.mov,.mp4,.m4v,.webm,.ts,.mts,.3gp',on:open});
  const v=el('video',{controls:true,playsInline:true,preload:'metadata',id:'edit-video'}),head=el('p',{}),range=T.range('edit',v,reset),mute=el('input',{type:'checkbox',id:'edit-mute'}),note=el('p',{className:'stat'});mute.onchange=reset;
  v.onerror=()=>{if(file)note.textContent='이 브라우저가 이 영상을 재생하지 못해 화면이 안 보일 수 있습니다. 시간을 직접 적으면 자를 수 있습니다.'};
  const go=T.runner('edit',stat,()=>'이대로 만들기',()=>!!info,make,()=>stop?.());
  const turns=el('div'),sizes=el('div');
  const segs=()=>{turns.replaceChildren(T.seg([[0,'그대로'],[90,'오른쪽'],[180,'거꾸로'],[270,'왼쪽']],turn,x=>{turn=x;reset()},'돌리기'));sizes.replaceChildren(T.seg([[0,'원본'],[1080,'1080p'],[720,'720p'],[480,'480p']],size,x=>{size=x;reset()},'화면 크기'))};
  const work=el('div',{className:'tool',hidden:true},head,el('div',{className:'canvasbox'},v),note,el('div',{},el('h2',{},'남길 부분'),range),el('div',{},el('h2',{},'돌리기'),turns),el('div',{},el('h2',{},'화면 크기 (작을수록 용량이 줄어듭니다)'),sizes),el('label',{className:'chk'},mute,'소리 빼기'),go);
  root.append(T.html('<style>#edit-video,#audio-player{display:block;max-width:100%;max-height:50vh}#audio-player{width:100%}</style>'),work,box,stat,out,T.html('<details><summary>알아두실 점</summary><p>화면 크기를 원본으로 두면 다시 압축하지 않아 빠르고 화질이 그대로입니다. 대신 시작 지점이 고른 시간보다 0~몇 초 앞에서 시작할 수 있습니다.</p><p>화면 크기를 줄이면 다시 압축하느라 영상 길이만큼 걸릴 수 있습니다. 카카오톡이나 메일로 보낼 때 쓰면 좋습니다.</p></details>'));
  async function open([f]){
    stat.say('영상을 읽는 중');out.show([]);info=null;
    try{const M=Mediabunny,i=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(f)});if(!await i.canRead())throw T.err('영상으로 읽을 수 없는 파일입니다. AVI, WMV 같은 예전 형식은 지원하지 않습니다.');
      const t=await i.getPrimaryVideoTrack();if(!t)throw T.err('이 파일에는 영상이 없습니다.');if(!await t.getCodec())throw T.err('이 영상의 압축 방식은 지원하지 않습니다.');
      input?.dispose?.();input=i;file=f;info={w:await t.getDisplayWidth(),h:await t.getDisplayHeight(),len:await i.computeDuration(),date:(await i.getMetadataTags()).creationTime||new Date(f.lastModified),codec:await t.getCodec()};
      if(url)URL.revokeObjectURL(url);note.textContent='';url=URL.createObjectURL(f);v.src=url;turn=size=0;mute.checked=false;segs();range.set(info.len);
      head.replaceChildren(el('b',{},f.name),' · '+T.clock(info.len)+' · '+info.w+'×'+info.h+' · '+T.size(f.size));work.hidden=false;box.small(true);stat.say('');
    }catch(e){console.error(e);stat.say(e.user?f.name+': '+e.message:'이 파일을 읽지 못했습니다. ('+e.message+')',true)}go.draw()}
  function reset(){out.show([]);stat.say('')}
  async function make(){
    const M=Mediabunny,g=range.get(),short=Math.min(info.w,info.h),small=size&&size<short;
    if(g.all&&!turn&&!small&&!mute.checked)throw T.err(size?'원본이 이미 그 크기보다 작습니다. 바꿀 것을 골라 주세요.':'바꿀 것을 하나 이상 골라 주세요.');
    const mp4=!/vp8/.test(info.codec)||small,F=mp4?M.Mp4OutputFormat:M.WebMOutputFormat,wide=(info.w>info.h)!==(turn%180!==0),video={};if(turn)video.rotate=turn;
    if(small)Object.assign(video,wide?{height:size}:{width:size},{codec:'avc',bitrate:M.QUALITY_MEDIUM});
    const {blob,lost}=await T.convert({input,format:new F(mp4?{fastStart:false}:{}),date:new Date(+info.date+g.from*1000),tick:p=>stat.say((small?'다시 압축하는 중 ':'만드는 중 ')+Math.floor(p*100)+'%'),hold:f=>stop=f,
      opts:{tracks:'primary',...(g.all?{}:{trim:{start:g.from,end:g.to}}),video,audio:mute.checked?{discard:true}:{}}});
    const what=[!g.all&&'자름',turn&&'돌림',small&&size+'p',mute.checked&&'무음'].filter(Boolean).join('_');
    out.show([{name:T.base(file.name)+'_'+what+(mp4?'.mp4':'.webm'),label:'완성',info:T.size(file.size)+' → ',blob}]);stat.say('다 됐습니다.'+(lost.some(d=>d.track.type==='audio')&&!mute.checked?' 소리 형식을 처리할 수 없어 소리 없이 저장됩니다.':''),lost.length>0&&!mute.checked)}
};
