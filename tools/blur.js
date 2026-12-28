/* 얼굴 가리기: 누른 곳을 원본 픽셀이 남지 않게 덮어쓴다 */
'use strict';
T.make.blur=root=>{
  const el=T.el;let shots=[],cur=0,sel=null,style='mosaic',r=.1;
  const box=T.picker({id:'blur',label:'사진 고르기',again:'사진 더 넣기',hint:'여러 장도 됩니다',accept:'image/*,.heic,.heif',multiple:true,on:add});
  const cv=el('canvas',{id:'blur-canvas'}),x=cv.getContext('2d'),stat=T.stat(),out=T.results(),thumbs=el('div',{className:'thumbs'});
  const range=el('input',{type:'range',min:1,max:35,value:10,id:'blur-size','aria-label':'가리는 크기'});
  range.oninput=()=>{r=range.value/100;if(sel){sel.w=sel.h=r;paint()}out.show([])};
  const undo=el('button',{type:'button',className:'lite',onclick:()=>{shots[cur].marks.pop();sel=null;touched()}},'되돌리기');
  const del=el('button',{type:'button',className:'lite',onclick:()=>{const m=shots[cur].marks;m.splice(m.indexOf(sel),1);sel=null;touched()}},'고른 곳 지우기');
  const drop=el('button',{type:'button',className:'lite',onclick:()=>{shots.splice(cur,1);cur=Math.max(0,cur-1);sel=null;touched()}},'이 사진 빼기');
  const go=T.runner('blur',stat,()=>shots.length>1?shots.length+'장 만들기':'가린 사진 만들기',()=>shots.some(s=>s.marks.length),make);
  const work=el('div',{className:'tool',hidden:true},thumbs,el('p',{className:'hint'},'얼굴을 누르면 가려집니다. 가린 곳은 끌어서 옮길 수 있습니다.'),el('div',{className:'canvasbox'},cv),
    el('div',{className:'btns'},undo,del,drop),el('label',{className:'f'},'가리는 크기',range),
    T.seg([['mosaic','모자이크'],['black','검은색'],['white','흰색']],style,v=>{style=v;touched()},'가리는 방식'),go);
  root.append(work,box,stat,out,T.html('<details><summary>알아두실 점</summary><p>저장되는 사진은 가린 부분이 덮어써져 되돌릴 수 없습니다. 원본은 그대로 남습니다.</p><p>사진에 들어 있던 촬영 위치와 날짜 정보도 함께 지워집니다.</p><p>얼굴을 자동으로 찾지 않습니다. 배경에 있는 사람, 이름표, 차량 번호도 직접 확인해 주세요.</p></details>'));

  async function add(files){stat.say('사진을 읽는 중');const bad=[];const first=shots.length;
    for(const file of files)try{const c=await T.image(file);shots.push({file,c,pic:T.thumb(c),marks:[]})}catch(e){bad.push(e.message)}
    if(shots.length>first)cur=first;sel=null;touched();stat.say(bad.join(' '),bad.length)}
  function touched(){out.show([]);work.hidden=!shots.length;box.small(shots.length>0);go.draw();if(!shots.length)return;
    const s=shots[cur],k=Math.min(1,1400/Math.max(s.c.width,s.c.height));cv.width=s.c.width*k;cv.height=s.c.height*k;
    thumbs.hidden=shots.length<2;thumbs.replaceChildren(...shots.map((t,i)=>{const b=el('button',{type:'button','aria-label':(i+1)+'번 사진','aria-pressed':i===cur,onclick:()=>{cur=i;sel=null;touched()}});b.style.backgroundImage=t.pic;return b}));paint()}
  /* 크기 값은 사진의 짧은 변을 1로 본 반지름 */
  function cover(x,src,m,W,H){
    const u=Math.min(W,H),rx=m.w*u,ry=m.h*u*1.2,X=m.x*W-rx,Y=m.y*H-ry,w=rx*2,h=ry*2;x.save();x.beginPath();x.ellipse(m.x*W,m.y*H,rx,ry,0,0,7);x.clip();
    if(style!=='mosaic'){x.fillStyle=style;x.fill();x.restore();return}
    const n=6,t=el('canvas',{width:n,height:Math.round(n*1.2)}),q=t.getContext('2d'),kx=src.width/W,ky=src.height/H;
    /* 단계적으로 줄여 평균을 내야 얼굴 특징이 남지 않는다 */
    let a=el('canvas',{width:96,height:115});const b=a.getContext('2d');b.fillStyle='#888';b.fillRect(0,0,96,115);b.imageSmoothingQuality='high';b.drawImage(src,X*kx,Y*ky,w*kx,h*ky,0,0,96,115);
    for(const z of [48,24,12]){const c=el('canvas',{width:z,height:Math.round(z*1.2)});c.getContext('2d').drawImage(a,0,0,c.width,c.height);a=c}
    q.drawImage(a,0,0,t.width,t.height);x.imageSmoothingEnabled=false;x.drawImage(t,X,Y,w,h);x.restore();
  }
  function paint(){const s=shots[cur];x.drawImage(s.c,0,0,cv.width,cv.height);for(const m of s.marks)cover(x,s.c,m,cv.width,cv.height);
    if(sel){const u=Math.min(cv.width,cv.height);x.lineWidth=cv.width/220;for(const [c,d] of [['#fff',[]],['#d9404a',[cv.width/60,cv.width/60]]]){x.setLineDash(d);x.strokeStyle=c;x.beginPath();x.ellipse(sel.x*cv.width,sel.y*cv.height,sel.w*u,sel.h*u*1.2,0,0,7);x.stroke()}x.setLineDash([])}
    undo.disabled=!s.marks.length;del.disabled=!sel;go.draw()}
  const at=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
  cv.onpointerdown=e=>{if(T.busy.blur())return;const [px,py]=at(e),s=shots[cur],u=Math.min(cv.width,cv.height);cv.setPointerCapture(e.pointerId);
    sel=s.marks.findLast(m=>((px-m.x)*cv.width/(m.w*u))**2+((py-m.y)*cv.height/(m.h*u*1.2))**2<1);
    if(!sel){sel={x:px,y:py,w:r,h:r};s.marks.push(sel)}else{r=sel.w;range.value=r*100}
    const dx=sel.x-px,dy=sel.y-py;cv.onpointermove=e=>{const [a,b]=at(e);sel.x=Math.min(1,Math.max(0,a+dx));sel.y=Math.min(1,Math.max(0,b+dy));paint()};out.show([]);paint()};
  cv.onpointerup=cv.onpointercancel=()=>{cv.onpointermove=null};
  async function make(){
    const res=[];for(const [i,s] of shots.entries()){const c=el('canvas',{width:s.c.width,height:s.c.height}),q=c.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,c.width,c.height);q.drawImage(s.c,0,0);for(const m of s.marks)cover(q,s.c,m,c.width,c.height);
      res.push({name:T.base(s.file.name)+'_가림.jpg',label:(i+1)+'/'+shots.length,pic:T.thumb(c),info:s.marks.length+'곳 가림',blob:await T.blob(c,'image/jpeg',.92)})}
    const seen={};for(const o of res){const k=o.name;seen[k]=(seen[k]||0)+1;if(seen[k]>1)o.name=k.replace('.jpg',' ('+seen[k]+').jpg')}
    sel=null;paint();out.show(res,'가린 사진.zip');const none=shots.filter(s=>!s.marks.length).length;stat.say(none?'가린 곳이 없는 사진이 '+none+'장 있습니다. 확인해 주세요.':'다 됐습니다. 저장하기 전에 빠진 얼굴이 없는지 확인해 주세요.',none>0)}
  touched();
};
