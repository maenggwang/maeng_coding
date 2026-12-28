/* 직인·서명 배경 지우기 */
'use strict';
T.make.stamp=root=>{
  const el=T.el;let src=null,name='',crop=null,mode='red',tone='own',result=null,timer;
  const box=T.picker({id:'stamp',label:'도장이나 서명 사진 고르기',again:'다른 사진 고르기',hint:'흰 종이에 찍어 밝은 곳에서 찍은 사진이 좋습니다',accept:'image/*,.heic,.heif',on:add});
  const cv=el('canvas',{id:'stamp-canvas'}),x=cv.getContext('2d'),show=el('canvas'),stat=T.stat();
  const range=el('input',{type:'range',min:5,max:60,value:22,id:'stamp-level','aria-label':'지우는 세기'});range.oninput=later;
  const whole=el('button',{type:'button',className:'lite',onclick:()=>{crop=null;paint();run()}},'전체 다시 고르기');
  const go=T.runner('stamp',stat,()=>'투명 이미지로 저장',()=>!!result,async()=>{const n=T.base(name)+'_투명.png';if(await T.save(await T.blob(result,'image/png'),n))stat.say(n+'를 저장했습니다.')});
  const work=el('div',{className:'tool',hidden:true},el('div',{},el('h2',{},'도장 부분을 끌어서 고르기'),el('div',{className:'canvasbox'},cv)),el('div',{className:'btns'},whole),
    el('div',{},el('h2',{},'종류'),T.seg([['red','빨간 도장'],['ink','검은 서명']],mode,v=>{mode=v;run()},'종류')),
    el('label',{className:'f'},'지우는 세기 (배경이 남으면 오른쪽으로)',range),
    el('div',{},el('h2',{},'색'),T.seg([['own','원래 색'],['#c8141e','선명한 빨강'],['#111111','검정']],tone,v=>{tone=v;run()},'색')),
    el('div',{},el('h2',{},'결과'),el('div',{className:'canvasbox checker'},show)),go);
  root.append(work,box,stat,T.html('<details><summary>알아두실 점</summary><p>본인 것이거나 사용 권한이 있는 도장과 서명에만 쓰세요. 권한 없이 만들거나 쓰면 문서 위조가 될 수 있습니다.</p><p>빨간 도장을 고르면 도장 밑에 겹친 검은 글씨는 대부분 지워집니다.</p><p>저장된 PNG 파일을 한글이나 워드에 그림으로 넣고 글 앞으로 배치하면 됩니다.</p></details>'));
  async function add([f]){stat.say('사진을 읽는 중');try{src=await T.image(f,2000);name=f.name;crop=null;work.hidden=false;box.small(true);const k=Math.min(1,1200/Math.max(src.width,src.height));cv.width=src.width*k;cv.height=src.height*k;stat.say('');paint();run()}catch(e){stat.say(e.message,true)}}
  function paint(){x.drawImage(src,0,0,cv.width,cv.height);whole.disabled=!crop;if(!crop)return;const [a,b,w,h]=[crop.x*cv.width,crop.y*cv.height,crop.w*cv.width,crop.h*cv.height];
    x.fillStyle='#0008';x.beginPath();x.rect(0,0,cv.width,cv.height);x.rect(a,b,w,h);x.fill('evenodd');x.strokeStyle='#fff';x.lineWidth=cv.width/250;x.strokeRect(a,b,w,h)}
  const at=e=>{const b=cv.getBoundingClientRect(),q=v=>Math.min(1,Math.max(0,v));return[q((e.clientX-b.left)/b.width),q((e.clientY-b.top)/b.height)]};
  cv.onpointerdown=e=>{const [a,b]=at(e),old=crop;cv.setPointerCapture(e.pointerId);cv.onpointermove=e=>{const [c,d]=at(e);crop={x:Math.min(a,c),y:Math.min(b,d),w:Math.abs(a-c),h:Math.abs(b-d)};paint()};
    cv.onpointerup=cv.onpointercancel=()=>{cv.onpointermove=cv.onpointerup=cv.onpointercancel=null;if(crop&&(crop.w<.02||crop.h<.02))crop=old;paint();run()}};
  function later(){clearTimeout(timer);timer=setTimeout(run,80)}
  function run(){
    if(!src)return;result=null;const r=crop||{x:0,y:0,w:1,h:1},w=Math.round(r.w*src.width),h=Math.round(r.h*src.height);
    const c=el('canvas',{width:w,height:h}),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(src,Math.round(r.x*src.width),Math.round(r.y*src.height),w,h,0,0,w,h);
    const im=q.getImageData(0,0,w,h),d=im.data;
    /* 그림자가 져도 되도록 구역마다 종이 밝기를 재서 나눈다 */
    const G=16,step=Math.max(1,Math.round(Math.max(w,h)/600)),bins=Array.from({length:G*G},()=>[]);
    for(let y=0;y<h;y+=step)for(let X=0;X<w;X+=step){const i=(y*w+X)*4;bins[Math.floor(y/h*G)*G+Math.floor(X/w*G)].push((d[i+1]+d[i+2])/2)}
    const lum=bins.map(b=>{b.sort((a,c)=>a-c);return b.length?b[Math.floor(b.length*.9)]:0});
    const wide=lum.map((_,i)=>{const gx=i%G,gy=i/G|0;let m=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const X=gx+a,Y=gy+b;if(X>=0&&X<G&&Y>=0&&Y<G)m=Math.max(m,lum[Y*G+X])}return Math.max(40,m)});
    const paper=(X,Y)=>{const u=Math.min(G-1,Math.max(0,X/w*G-.5)),v=Math.min(G-1,Math.max(0,Y/h*G-.5)),a=u|0,b=v|0,a2=Math.min(G-1,a+1),b2=Math.min(G-1,b+1),s=u-a,t=v-b;return(wide[b*G+a]*(1-s)+wide[b*G+a2]*s)*(1-t)+(wide[b2*G+a]*(1-s)+wide[b2*G+a2]*s)*t};
    const lo=range.value/100,hi=lo+.28;let sr=0,sg=0,sb=0,n=0,x0=w,y0=h,x1=-1,y1=-1;
    for(let Y=0;Y<h;Y++)for(let X=0;X<w;X++){const i=(Y*w+X)*4,p=paper(X,Y),R=d[i]/p,g=(d[i+1]+d[i+2])/2/p;
      let v=mode==='red'?R-g:1-(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/p;v=Math.min(1,Math.max(0,(v-lo)/(hi-lo)));v=v*v*(3-2*v);
      if(v>.9){sr+=d[i];sg+=d[i+1];sb+=d[i+2];n++}if(v>.25){if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}d[i+3]=v*255}
    if(x1<x0||!n){show.width=300;show.height=80;stat.say(mode==='red'?'빨간 도장을 찾지 못했습니다. 세기를 왼쪽으로 옮기거나 종류를 바꿔 보세요.':'서명을 찾지 못했습니다. 세기를 왼쪽으로 옮겨 보세요.',true);go.draw();return}
    const col=tone==='own'?[sr/n,sg/n,sb/n]:[1,3,5].map(i=>parseInt(tone.slice(i,i+2),16));for(let i=0;i<d.length;i+=4){d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2]}q.putImageData(im,0,0);
    const pad=Math.round(Math.max(x1-x0,y1-y0)*.03)+2;x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(w-1,x1+pad);y1=Math.min(h-1,y1+pad);
    result=el('canvas',{width:x1-x0+1,height:y1-y0+1});result.getContext('2d').drawImage(c,-x0,-y0);show.width=result.width;show.height=result.height;show.getContext('2d').drawImage(result,0,0);stat.say('');go.draw();
  }
};
