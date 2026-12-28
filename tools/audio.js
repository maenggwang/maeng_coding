/* 소리 자르기: 녹음이나 영상의 소리를 자르고, 나누고, 키우고, MP3로 바꾼다 */
'use strict';
T.make.audio=root=>{
  const el=T.el;let file=null,input=null,info=null,url='',mode='cut',type='mp3',gain=1,stop=null,halted=false,ready=false;const stat=T.stat(),out=T.results();
  const box=T.picker({id:'audio',label:'녹음이나 영상 고르기',again:'다른 파일 고르기',hint:'영상을 넣으면 소리만 뽑습니다',accept:'audio/*,video/*,.m4a,.mp3,.wav,.ogg,.flac,.aac,.mp4,.mov,.mkv,.webm',on:open});
  const a=el('audio',{controls:true,preload:'metadata',id:'audio-player'}),head=el('p',{}),range=T.range('audio',a,reset),each=el('input',{type:'number',id:'audio-each',min:1,max:600,value:10,inputMode:'numeric'}),types=el('div');each.oninput=reset;
  const parts=el('label',{className:'f',hidden:true},'한 파일의 길이 (분)',each),go=T.runner('audio',stat,()=>mode==='each'?'나누기':'만들기',()=>!!info,make,()=>{halted=true;stop?.()});
  const work=el('div',{className:'tool',hidden:true},head,a,T.seg([['cut','고른 부분만'],['each','몇 분씩 나누기']],mode,v=>{mode=v;range.hidden=v!=='cut';parts.hidden=v==='cut';reset();go.draw()},'방법'),range,parts,
    el('div',{},el('h2',{},'소리 크기'),T.seg([[1,'그대로'],[1.5,'1.5배'],[2.5,'2.5배'],[4,'4배']],gain,v=>{gain=v;reset()},'소리 크기')),el('div',{},el('h2',{},'저장 형식'),types),go);
  root.append(work,box,stat,out,T.html('<details><summary>알아두실 점</summary><p>MP3는 거의 모든 기기에서 열립니다. 원본 형식은 다시 압축하지 않아 빠르지만 소리 크기를 바꿀 수 없습니다.</p><p>소리를 너무 키우면 잡음도 커지고 큰 소리가 찢어질 수 있습니다.</p><p>상담이나 회의 녹음은 당사자 동의와 기관의 개인정보 지침을 먼저 확인해 주세요.</p></details>'));
  const same=()=>{const M=Mediabunny,c=info?.codec;return c==='aac'?[M.Mp4OutputFormat,'.m4a',{fastStart:false}]:c==='mp3'?[M.Mp3OutputFormat,'.mp3']:/opus|vorbis/.test(c)?[M.OggOutputFormat,'.ogg']:c==='flac'?[M.FlacOutputFormat,'.flac']:/^pcm/.test(c)?[M.WavOutputFormat,'.wav']:null};
  async function open([f]){
    stat.say('파일을 읽는 중');out.show([]);info=null;
    try{const M=Mediabunny,i=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(f)});if(!await i.canRead())throw T.err('소리로 읽을 수 없는 파일입니다. AMR, WMA 같은 예전 형식은 지원하지 않습니다.');
      const t=await i.getPrimaryAudioTrack();if(!t)throw T.err('이 파일에는 소리가 없습니다.');const codec=await t.getCodec();if(!codec)throw T.err('이 소리의 압축 방식은 지원하지 않습니다.');
      input?.dispose?.();input=i;file=f;info={codec,ch:await t.getNumberOfChannels(),len:await i.computeDuration([t]),date:(await i.getMetadataTags()).creationTime||new Date(f.lastModified)};
      if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);a.src=url;range.set(info.len);head.replaceChildren(el('b',{},f.name),' · '+T.clock(info.len)+' · '+T.size(f.size));type='mp3';
      types.replaceChildren(T.seg(same()?[['mp3','MP3'],['same','원본 형식 ('+same()[1].slice(1)+')']]:[['mp3','MP3']],type,v=>{type=v;reset()},'저장 형식'));work.hidden=false;box.small(true);stat.say('');
    }catch(e){console.error(e);stat.say(e.user?f.name+': '+e.message:'이 파일을 읽지 못했습니다. ('+e.message+')',true)}go.draw()}
  function reset(){out.show([]);stat.say('')}
  const louder=s=>{const n=s.numberOfFrames,c=s.numberOfChannels,d=new Float32Array(n*c),p=new Float32Array(n);
    for(let k=0;k<c;k++){s.copyTo(p,{planeIndex:k,format:'f32-planar'});for(let i=0;i<n;i++){const v=p[i]*gain,q=Math.abs(v);d[k*n+i]=q<.8?v:Math.sign(v)*(.8+.2*Math.tanh((q-.8)/.2))}}
    return new Mediabunny.AudioSample({data:d,format:'f32-planar',numberOfChannels:c,sampleRate:s.sampleRate,timestamp:s.timestamp})};
  async function make(){
    if(type==='same'&&gain!==1)throw T.err('소리 크기를 바꾸려면 저장 형식을 MP3로 골라 주세요.');halted=false;const M=Mediabunny;
    if(!ready){await T.load('lib/mp3-encoder.js');if(!await M.canEncodeAudio('mp3'))MediabunnyMp3Encoder.registerMp3Encoder();ready=true}
    let list;if(mode==='cut'){const g=range.get();list=[[g.from,g.to]]}else{const m=+each.value*60;if(!(m>=60))throw T.err('1분 이상으로 적어 주세요.');list=[];for(let t=0;t<info.len-.05;t+=m)list.push([t,Math.min(info.len,t+m)]);if(list.length>200)throw T.err('파일이 너무 많아집니다. 한 파일의 길이를 늘려 주세요.')}
    const [F,ext,o]=type==='mp3'?[M.Mp3OutputFormat,'.mp3']:same(),res=[];
    for(const [i,[s,e]] of list.entries()){if(halted)throw T.err('멈췄습니다.');
      const {blob}=await T.convert({input,format:new F(o),date:new Date(+info.date+s*1000),hold:f=>stop=f,tick:p=>stat.say((list.length>1?list.length+'개 중 '+(i+1)+'번째 ':'')+'만드는 중 '+Math.floor(p*100)+'%'),
        opts:{tracks:'primary',video:{discard:true},...(s<.01&&e===info.len?{}:{trim:{start:s,end:e}}),audio:type==='mp3'?{codec:'mp3',bitrate:info.ch>1?160000:96000,...(info.ch>2?{numberOfChannels:2}:{}),...(gain!==1?{forceTranscode:true,process:louder}:{})}:{}}});
      const n=String(list.length).length;res.push({name:T.base(file.name)+(list.length>1?'_'+String(i+1).padStart(n,'0')+'of'+list.length:s<.01&&e===info.len?'_소리':'_자름')+ext,label:list.length>1?(i+1)+'/'+list.length:'완성',info:T.clock(s)+' ~ '+T.clock(e),blob:new Blob([blob],{type:ext==='.m4a'?'audio/mp4':blob.type})})}
    out.show(res,T.base(file.name)+'_나눔.zip');stat.say('다 됐습니다.')}
};
