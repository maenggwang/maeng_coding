/* 사진 줄이기·변환 */
'use strict';
T.make.photo=root=>{
  const el=T.el;let items=[],side=1600,cap=0,type='image/jpeg';const stat=T.stat(),out=T.results();
  const box=T.picker({id:'photo',label:'사진 고르기',again:'사진 더 넣기',hint:'여러 장을 한꺼번에. 아이폰 사진(HEIC)도 됩니다',accept:'image/*,.heic,.heif',multiple:true,on:async files=>{
    out.show([]);const bad=[];for(const [i,f] of files.entries()){stat.say(files.length+'장 중 '+(i+1)+'번째를 읽는 중');try{const c=await T.image(f,4000),t=T.thumb(c);items.push({file:f,w:c.width,h:c.height,pic:t});c.width=c.height=0;draw()}catch(e){bad.push(e.message)}}stat.say(bad.join(' '),bad.length)}});
  const list=T.list({items:()=>items,name:x=>x.file.name,info:x=>x.w+' × '+x.h+' · '+T.size(x.file.size),pic:x=>x.pic,on:()=>{reset();draw()},locked:()=>T.busy.photo()});
  const opts=el('div',{className:'tool'},el('div',{},el('h2',{},'긴 쪽 크기'),T.seg([[0,'원본'],[2400,'크게'],[1600,'보통'],[1000,'작게']],side,v=>{side=v;reset()},'긴 쪽 크기')),
    el('div',{},el('h2',{},'한 장의 최대 용량'),T.seg([[0,'제한 없음'],[1e6,'1MB'],[5e5,'500KB'],[2e5,'200KB']],cap,v=>{cap=v;reset()},'최대 용량')),
    el('div',{},el('h2',{},'저장 형식'),T.seg([['image/jpeg','JPG'],['image/png','PNG']],type,v=>{type=v;reset()},'저장 형식')));
  const go=T.runner('photo',stat,()=>items.length?items.length+'장 바꾸기':'사진을 먼저 골라 주세요',()=>items.length>0,async()=>{
    const res=[],ext=type==='image/png'?'.png':'.jpg';let before=0,after=0,over=0;
    for(const [i,x] of items.entries()){stat.say(items.length+'장 중 '+(i+1)+'번째를 만드는 중');const src=await T.image(x.file);let k=Math.min(1,(side||1e9)/Math.max(src.width,src.height)),q=.88,b;
      for(let n=0;n<14;n++){const c=el('canvas',{width:Math.max(1,Math.round(src.width*k)),height:Math.max(1,Math.round(src.height*k))}),g=c.getContext('2d');if(ext==='.jpg'){g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)}g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);b=await T.blob(c,type,q);c.width=c.height=0;
        if(!cap||b.size<=cap)break;if(ext==='.jpg'&&q>.6)q-=.1;else k*=Math.max(.6,Math.min(.92,Math.sqrt(cap/b.size)))}
      src.width=src.height=0;let name=T.base(x.file.name)+'_변환'+ext;for(let n=2;res.some(o=>o.name===name);n++)name=T.base(x.file.name)+'_변환 ('+n+')'+ext;
      before+=x.file.size;after+=b.size;if(cap&&b.size>cap)over++;res.push({name,label:(i+1)+'/'+items.length,pic:x.pic,info:T.size(x.file.size)+' → ',blob:b})}
    out.show(res,'변환한 사진.zip');stat.say('전체 '+T.size(before)+'에서 '+T.size(after)+'로 바꿨습니다.'+(after>before?' 용량이 늘었으니 JPG나 더 작은 크기를 골라 보세요.':'')+(over?' '+over+'장은 정한 용량을 맞추지 못했습니다.':''))});
  function reset(){out.show([]);stat.say('')}
  function draw(){list.draw();box.small(items.length>0);opts.hidden=!items.length;go.draw()}
  root.append(list,box,opts,go,stat,out,T.html('<details><summary>알아두실 점</summary><p>사진에 들어 있던 촬영 위치와 날짜 정보는 지워집니다. 날짜가 필요한 사진대지는 원본 사진으로 만드세요.</p><p>PNG는 도장이나 화면 캡처에 알맞고, 일반 사진은 JPG가 훨씬 작습니다.</p></details>'));draw();
};
