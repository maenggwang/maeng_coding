/* 직인 만들기: 이름을 적으면 도장 모양의 투명 이미지를 만든다 */
'use strict';
T.make.seal=root=>{
  const el=T.el, RED='#c8141e';
  /* 서체 추가: [글꼴 이름, 굵기, 화면에 보일 이름, 패키지 이름] */
  const FONTS=[['Nanum Myeongjo',800,'나눔명조','nanum-myeongjo'],['Song Myung',400,'송명','song-myung'],['Gowun Batang',700,'고운바탕','gowun-batang'],['Hahmlet',800,'함렛','hahmlet'],['Noto Serif KR',900,'본명조','noto-serif-kr'],
    ['Black Han Sans',400,'검은고딕','black-han-sans'],['Yeon Sung',400,'연성체','yeon-sung'],['Nanum Brush Script',400,'나눔붓','nanum-brush-script'],['East Sea Dokdo',400,'동해독도','east-sea-dokdo']];
  /* 견본. 누르면 이 값들이 그대로 적용된다 */
  const SAMPLES={
    me:[{label:'동그라미',shape:'circle',fill:0,ring:1,font:0,tail:'인'},{label:'동그라미 한 줄',shape:'circle',fill:0,ring:1,font:1,tail:'',lines:1},{label:'타원',shape:'oval',fill:0,ring:1,font:0,tail:'',lines:1},{label:'타원 붓글씨',shape:'oval',fill:0,ring:1,font:7,tail:'',lines:1},
      {label:'동그라미 채움',shape:'circle',fill:1,ring:1,font:4,tail:'인'},{label:'타원 채움',shape:'oval',fill:1,ring:1,font:2,tail:'',lines:1},{label:'동그라미 두 줄 테두리',shape:'circle',fill:0,ring:2,font:3,tail:'印'},{label:'네모',shape:'square',fill:0,ring:1,font:1,tail:'인'}],
    org:[{label:'기본',shape:'square',fill:0,ring:1,font:0,tail:'인'},{label:'두 줄 테두리',shape:'square',fill:0,ring:2,font:1,tail:'인'},{label:'굵은 고딕',shape:'square',fill:0,ring:1,font:5,tail:'인'},{label:'바탕 채움',shape:'square',fill:1,ring:1,font:4,tail:'인'},
      {label:'가로쓰기',shape:'square',fill:0,ring:1,font:3,tail:'인',dir:'h'},{label:'붓글씨',shape:'square',fill:0,ring:1,font:7,tail:'인'}]};
  const BASE={lines:0,dir:'v',color:RED,bold:0,edge:5}, EX={me:'홍길동',org:'행복상사대표'};
  const st={me:{...BASE,...SAMPLES.me[0],text:'',mm:15},org:{...BASE,...SAMPLES.org[0],text:'',mm:27}};
  let kind='me',turn=0;const s=()=>st[kind];
  /* 이름 끝에 이미 의인, 직인, 印을 적었으면 덧붙이지 않는다 */
  const full=(o,k=kind)=>{const t=(o.text||EX[k]).replace(/\s/g,'');return[...t+(/([의직]인|印)$/.test(t)?'':o.tail||'')]};

  /* ---------- 그리기 ---------- */
  const mc=el('canvas',{width:8,height:8}).getContext('2d',{willReadFrequently:true});
  const css=o=>{const f=FONTS[o.font];return f[1]+' 200px "'+f[0]+'","Noto Serif KR",serif'};
  /* 글자를 줄로 나눈다. 빈칸이 적고 칸이 정사각형에 가까운 줄 수를 고른다. 남는 글자는 개인은 뒷줄, 기관은 앞줄에 둔다 */
  function split(ch,o,k){
    const n=ch.length;let L=Math.min(n,o.lines||0);
    if(!L){if(o.shape==='oval')L=n>4?2:1;else if(n<3)L=1;else{let best=99;for(let l=2;l<=Math.min(n,6);l++){const R=Math.ceil(n/l),c=Math.abs(Math.log(R/l))+(l*R-n)/n+(l*R>n&&R<l?.05:0)+(l*R===n&&R>l?.05:0);if(c<best-1e-9){best=c;L=l}}}}
    const base=Math.floor(n/L),more=n%L,out=[];
    for(let i=0,p=0;i<L;i++){const c=base+((k==='me'?i>=L-more:i<more)?1:0);out.push(ch.slice(p,p+c));p+=c}return out}
  /* 글자의 테두리 크기(w, h)와 눈에 보이는 크기(ew, eh). 광의 ㅏ 가지처럼 가는 획이 삐져나온 글자는 몸통이 작아 보이므로, 잉크가 퍼진 정도를 함께 본다 */
  const seen=new Map(),pc=el('canvas',{width:120,height:120}).getContext('2d',{willReadFrequently:true});
  function look(t,x){
    const q=x.measureText(t),l=q.actualBoundingBoxLeft,r=q.actualBoundingBoxRight,u=q.actualBoundingBoxAscent,d=q.actualBoundingBoxDescent,w=l+r,h=u+d,key=[x.font,t,w,h,l,u].join('|');if(seen.has(key))return seen.get(key);
    const m={l,r,u,d,w,h,ew:w,eh:h,arm:0,full:w};if(w>0&&h>0){pc.setTransform(1,0,0,1,0,0);pc.clearRect(0,0,120,120);pc.setTransform(120/w,0,0,120/h,0,0);pc.font=x.font;pc.fillText(t,l,u);const D=pc.getImageData(0,0,120,120).data;let n=0,X=0,Y=0,XX=0,YY=0;
      /* 오른쪽으로 삐져나온 가지(ㅏ, ㅑ, ㅘ)를 찾는다: 세로로 잉크가 거의 없는 오른쪽 구간 */
      if(/[가-힣]/.test(t)&&[0,2,9].includes(((t.charCodeAt(0)-0xac00)%588)/28|0)){let c=119;for(;c>70;c--){let k=0;for(let b=0;b<120;b++)if(D[(b*120+c)*4+3]>90)k++;if(k>26)break}const arm=(119-c)/120;if(arm>.04&&arm<.38)m.arm=arm}
      /* 가지가 너무 짧으면 사가 시로 읽히므로 글자 폭의 13%는 남긴다 */
      const K=m.k=m.arm?Math.min(1,Math.max(.68,.13/m.arm)):1,cut=1-m.arm,W1=1-m.arm*(1-K),warp=a=>{a/=120;return(a<cut?a:cut+(a-cut)*K)/W1*120};m.w=w*W1;m.full=w;
      for(let b=0;b<120;b++)for(let a=0;a<120;a++){const k=D[(b*120+a)*4+3];if(k){n+=k;const A=warp(a);X+=k*A;Y+=k*b;XX+=k*A*A;YY+=k*b*b}}
      if(n){const sx=Math.sqrt(XX/n-(X/n)**2)/120,sy=Math.sqrt(YY/n-(Y/n)**2)/120,e=s=>Math.min(1.1,Math.max(.82,(s/.3)**.6));m.ew=m.w*e(sx);m.eh=h*e(sy);m.sx=sx;m.sy=sy}}
    seen.set(key,m);return m}
  function draw(o,k,px){
    const oval=o.shape==='oval',w=Math.round(oval?px*.74:px),h=px,c=el('canvas',{width:w,height:h}),x=c.getContext('2d'),W=w/2,H=h/2,e=px*o.edge/200;
    const path=d=>{x.beginPath();if(o.shape==='square')x.roundRect(d,d,w-2*d,h-2*d,Math.max(0,px*.045-d));else x.ellipse(W,H,W-d,H-d,0,0,7)};
    x.fillStyle=x.strokeStyle=o.color;let inn=e+px*.045;
    if(o.fill){path(px*.004);x.fill();x.globalCompositeOperation='destination-out';inn=px*.075;if(o.ring===2){x.lineWidth=e*.45;path(px*.04);x.stroke();inn=px*.095}}
    else{x.lineWidth=e;path(e/2+px*.004);x.stroke();if(o.ring===2){x.lineWidth=e*.4;path(e*1.75);x.stroke();inn=e*2+px*.04}}
    /* 모든 글자가 같은 크기의 칸과 같은 배율을 쓴다. 글자가 적은 줄도 글자를 키우지 않고 간격만 벌린다 */
    const rows=split(full(o,k),o,k),L=rows.length,R=Math.max(...rows.map(r=>r.length)),v=o.dir==='v',nx=v?L:R,ny=v?R:L,A=W-inn,B=H-inn;
    let a=A,b=B;
    if(o.shape!=='square'){/* 글자 묶음의 네 귀퉁이가 둥근 테두리에 닿는 크기 */
      const want=(L===1?1.12:1)*nx/ny,t=Math.atan2(A,want*B),F=L===1?1.03:R>2||L>2?1.02:1.05;a=Math.min(A,A*Math.cos(t)*F);b=Math.min(B,B*Math.sin(t)*F)}
    const gap=px*(nx*ny>9?.02:.026),bw=o.bold*px/320;
    x.font=css(o);x.textBaseline='alphabetic';x.textAlign='left';x.lineJoin='round';
    const g=rows.map(r=>r.map(t=>look(t,x))),flat=rows.flatMap((r,i)=>r.map((t,j)=>({t,...g[i][j]}))).filter(q=>q.w>0&&q.h>0);if(!flat.length)return c;
    const kr=flat.filter(q=>/[가-힣]/.test(q.t)),ref=kr.length?kr:flat,mid=k=>{const a=ref.map(q=>q[k]).sort((a,b)=>a-b);return a[a.length>>1]},EW=mid('ew'),EH=mid('eh');
    /* 줄마다 글자 수가 다르면 적은 줄은 좁고 길게, 많은 줄은 넓고 낮게 잡아 빈칸 없이 글자 넓이를 비슷하게 만든다 */
    const wt=rows.map(r=>r.length**.6),sum=wt.reduce((a,b)=>a+b),A2=2*(v?a:b),B2=2*(v?b:a),MAX=o.shape==='square'?1.9:1.6;let at=0;
    rows.forEach((r,i)=>{const line=A2*wt[i]/sum,cell=B2/r.length,mid0=-A2/2+at+line/2;at+=line;
      const cw=(v?line:cell)-gap,ch=(v?cell:line)-gap;
      r.forEach((t,j)=>{const m=g[i][j];if(!(m.w>0&&m.h>0))return;const p=-B2/2+cell*(j+.5),X=W+(v?-mid0:p),Y=H+(v?p:mid0);
        /* 눈에 보이는 크기(ew, eh)를 맞추되, 삐져나온 획은 글자 사이 틈의 절반까지만 넘어가게 한다 */
        const lim=(c,e,f)=>Math.min((c*.97-bw)/e,(c+gap*.55-bw)/f);let fx=lim(cw,m.ew,m.w),fy=lim(ch,m.eh,m.h);const base=(EW/EH)/(m.ew/m.eh);
        if(fx>fy*MAX*Math.max(1,base))fx=fy*MAX*Math.max(1,base);if(fy>fx*MAX*Math.max(1,1/base))fy=fx*MAX*Math.max(1,1/base);
        const ty=(m.u-m.d)/2,ink=()=>{x.fillText(t,0,0);if(bw){x.lineWidth=bw/Math.sqrt(fx*fy);x.strokeText(t,0,0)}},x0=X-fx*m.w/2,cut=m.full*(1-m.arm),big=px*2;
        x.save();if(m.arm){x.beginPath();x.rect(x0-big,-big,big+fx*cut+.6,big*3);x.clip()}x.translate(x0,Y+fy*ty);x.scale(fx,fy);x.translate(m.l,0);ink();x.restore();
        /* 가지는 길이만 줄여 그린다. 굵기는 그대로다 */
        if(m.arm){x.save();x.beginPath();x.rect(x0+fx*cut-.2,-big,big,big*3);x.clip();x.translate(x0+fx*cut,Y+fy*ty);x.scale(fx*m.k,fy);x.translate(m.l-cut,0);ink();x.restore()}})});
    return c;
  }
  /* ---------- 서체 불러오기 ---------- */
  const sheet={};
  const face=(i,text)=>{const f=FONTS[i];sheet[i]??=new Promise((ok,no)=>{const l=el('link',{rel:'stylesheet',href:'https://cdn.jsdelivr.net/npm/@fontsource/'+f[3]+'@6.0.0/'+f[1]+'.css',onload:ok,onerror:()=>{delete sheet[i];l.remove();no(Error(f[2]))}});document.head.append(l)});
    return sheet[i].then(()=>document.fonts.load(f[1]+' 40px "'+f[0]+'"',text)).then(r=>r.length>0)};

  /* ---------- 화면 ---------- */
  const stat=T.stat(),big=el('canvas',{id:'seal-view'}),paper=el('canvas',{id:'seal-paper'}),samples=el('div',{className:'tiles'}),fonts=el('div',{className:'tiles'}),panel=el('div',{className:'tool'});
  const name=el('input',{type:'text',id:'seal-text',maxLength:20,autocomplete:'off'}),lab=el('label',{className:'f'}),size=el('input',{type:'number',id:'seal-mm',min:5,max:80,step:'0.5',inputMode:'decimal'});
  name.oninput=()=>{s().text=name.value;refresh()};size.oninput=()=>{s().mm=+size.value||0;refresh(true)};
  const set=(k,v)=>{s()[k]=v;refresh()};
  const slide=(id,k,min,max,step)=>{const i=el('input',{type:'range',id,min,max,step,value:s()[k]});i.oninput=()=>{s()[k]=+i.value;refresh(true)};return i};
  const field=(t,n)=>el('div',{},el('h2',{},t),n);
  function controls(){
    const o=s(),me=kind==='me';lab.replaceChildren(me?'이름':'기관이나 직함 이름',name);name.value=o.text;name.placeholder='예: '+EX[kind];size.value=o.mm;
    const tails=me?[['','없음'],['인','인'],['印','印']]:[['','없음'],['인','인'],['직인','직인']];
    panel.replaceChildren(
      field('모양',T.seg([['circle','동그라미'],['oval','타원'],['square','네모']],o.shape,v=>set('shape',v),'모양')),
      field('끝에 붙일 글자',T.seg(tails,o.tail,v=>set('tail',v),'끝에 붙일 글자')),
      field('글자와 바탕',T.seg([[0,'글자에 색'],[1,'바탕에 색']],o.fill,v=>set('fill',v),'글자와 바탕')),
      field('테두리',T.seg([[1,'한 줄'],[2,'두 줄']],o.ring,v=>set('ring',v),'테두리')),
      el('div',{className:'two'},field('쓰는 방향',T.seg([['v','세로'],['h','가로']],o.dir,v=>set('dir',v),'쓰는 방향')),field('줄 수',T.seg([[0,'자동'],[1,'1'],[2,'2'],[3,'3'],[4,'4']],o.lines,v=>set('lines',v),'줄 수'))),
      field('색',T.seg([[RED,'인주 빨강'],['#a3152a','진한 빨강'],['#1d3f9e','파랑'],['#111111','검정']],o.color,v=>set('color',v),'색')),
      el('div',{className:'two'},el('label',{className:'f'},'글자 굵기',slide('seal-bold','bold',0,8,1)),el('label',{className:'f'},'테두리 굵기',slide('seal-edge','edge',2,10,.5))));
  }
  const tile=(o,label,on,act)=>{const c=draw(o,kind,150),b=el('button',{type:'button','aria-pressed':on,onclick:act},c,el('span',{},label));return b};
  /* 서류에 찍힌 모습. 이름 끝에 도장을 겹쳐 보여 준다 */
  function onPaper(c){
    const o=s(),P=9,x=paper.getContext('2d');paper.width=100*P;paper.height=40*P;x.fillStyle='#fff';x.fillRect(0,0,paper.width,paper.height);x.fillStyle='#222';x.font='500 '+4.6*P+'px "Pretendard Variable",Pretendard,sans-serif';x.textAlign='center';const D=new Date();x.fillText(D.getFullYear()+'년 '+(D.getMonth()+1)+'월 '+D.getDate()+'일',50*P,11*P);
    const t=(o.text||EX[kind]).trim(),line=kind==='me'?'신청인   '+t:t;let f=kind==='me'?5.2:6.6;do x.font='700 '+f*P+'px "Pretendard Variable",Pretendard,sans-serif';while(x.measureText(line).width>62*P&&(f-=.2)>2);x.fillText(line,46*P,27*P);
    const r=46*P+x.measureText(line).width/2,h=Math.min(80,Math.max(5,o.mm||15))*P,w=h*c.width/c.height;x.globalCompositeOperation='multiply';x.drawImage(c,Math.min(paper.width-w-P,r+(kind==='me'?1.5*P:-w*.35)),25.3*P-h/2,w,h);x.globalCompositeOperation='source-over'}
  function paint(tiles=true){
    const o=s(),c=draw(o,kind,720);big.width=c.width;big.height=c.height;big.getContext('2d').drawImage(c,0,0);onPaper(c);go.draw();if(!tiles)return;
    samples.replaceChildren(...SAMPLES[kind].map(p=>{const {label,...v}=p,t={...o,lines:0,dir:'v',...v};return tile({...t,color:o.color},label,Object.entries({lines:0,dir:'v',...v}).every(([k,z])=>o[k]===z),()=>{Object.assign(o,{lines:0,dir:'v',...v});controls();refresh()})}));
    fonts.replaceChildren(...FONTS.map((f,i)=>tile({...o,font:i},f[2]+(failed.has(i)?' (불러오지 못함)':''),o.font===i,()=>set('font',i))));
  }
  const failed=new Set();
  async function refresh(light){
    const me=++turn;paint(!light);if(light)return;const text=[...new Set([...full(s()),...'인印의직'])].join('');
    const jobs=FONTS.map((f,i)=>face(i,text).then(()=>failed.delete(i),e=>{console.warn(e);failed.add(i)}).then(()=>{if(me===turn&&i===s().font)paint(false)}));
    await Promise.all(jobs);if(me===turn)paint();
  }
  /* 한글이나 워드가 실제 크기로 넣을 수 있게 PNG에 해상도를 적는다 */
  async function sized(c,mm){
    const b=new Uint8Array(await(await T.blob(c,'image/png')).arrayBuffer()),d=new Uint8Array(21),v=new DataView(d.buffer),ppm=Math.round(c.height/mm*1000);v.setUint32(0,9);d.set([112,72,89,115],4);v.setUint32(8,ppm);v.setUint32(12,ppm);d[16]=1;
    let r=-1;for(let i=4;i<17;i++){r^=d[i];for(let k=0;k<8;k++)r=r>>>1^(r&1?0xedb88320:0)}v.setUint32(17,~r>>>0);return new Blob([b.subarray(0,33),d,b.subarray(33)],{type:'image/png'})}
  const go=T.runner('seal',stat,()=>s().text.trim()?'투명 이미지로 저장':(kind==='me'?'이름을':'기관 이름을')+' 먼저 적어 주세요',()=>!!s().text.trim(),async()=>{
    const o=s();if(!(o.mm>=5&&o.mm<=80))throw T.err('크기를 5에서 80 사이로 적어 주세요.');if(failed.has(o.font))throw T.err('고른 서체를 불러오지 못했습니다. 다른 서체를 고르거나 인터넷 연결을 확인해 주세요.');
    await face(o.font,full(o).join(''));const n=T.clean(o.text)+(kind==='me'?'_도장':'_직인')+'.png';if(await T.save(await sized(draw(o,kind,1200),o.mm),n))stat.say(n+'를 저장했습니다.')});
  root.append(T.html('<style>.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}.tiles button{background:#fff;color:#2b1d2a;padding:10px 4px 8px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:7px;border:2px solid var(--line);font-size:13px;line-height:1.25}.tiles button[aria-pressed=true]{border-color:var(--hot);box-shadow:0 0 0 1px var(--hot)}.tiles canvas{height:64px;width:auto}.look{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:10px}.look .canvasbox{border:1px solid var(--line)}.look .canvasbox:last-child{background:#fff}.look canvas{cursor:default;touch-action:auto}#seal-view{height:170px;width:auto;margin:16px}@media(max-width:560px){.look{grid-template-columns:minmax(0,1fr)}}</style>'),
    T.seg([['me','개인 도장'],['org','기관 직인']],kind,v=>{kind=v;stat.say('');controls();refresh()},'도장 종류'),lab,
    el('div',{},el('h2',{},'미리보기'),el('div',{className:'look'},el('div',{className:'canvasbox checker'},big),el('div',{className:'canvasbox'},paper))),
    field('견본에서 고르기',samples),field('서체',fonts),panel,el('label',{className:'f'},'실제 크기 (세로, mm)',size),go,stat,
    T.html('<details open><summary>꼭 확인해 주세요</summary><p>본인 도장이나 사용 권한을 받은 기관의 직인만 만드세요. 남의 도장이나 기관 직인을 허락 없이 만들거나 쓰면 처벌받을 수 있습니다.</p><p>여기서 만든 이미지는 인감이나 등록된 직인을 대신하지 못합니다. 기관 직인은 내부 직인 규정에 따라 등록하고 쓰세요.</p><p>세로쓰기는 옛 도장처럼 오른쪽 줄부터 읽습니다. 왼쪽부터 읽히게 하려면 쓰는 방향을 가로로 바꾸세요.</p><p>한자는 서체에 없는 글자면 본명조로 나옵니다. 적은 이름은 저장되거나 전송되지 않지만, 필요한 글꼴 조각은 인터넷에서 받아 옵니다.</p></details>'));
  controls();refresh();
};
