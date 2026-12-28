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
    org:[{label:'기본',shape:'square',fill:0,ring:1,font:0,tail:'의인'},{label:'두 줄 테두리',shape:'square',fill:0,ring:2,font:1,tail:'의인'},{label:'굵은 고딕',shape:'square',fill:0,ring:1,font:5,tail:'직인'},{label:'바탕 채움',shape:'square',fill:1,ring:1,font:4,tail:'의인'},
      {label:'가로쓰기',shape:'square',fill:0,ring:1,font:3,tail:'직인',dir:'h'},{label:'붓글씨',shape:'square',fill:0,ring:1,font:7,tail:'의인'}]};
  const BASE={lines:0,dir:'v',color:RED,bold:0,edge:5}, EX={me:'홍길동',org:'행복상사대표'};
  const st={me:{...BASE,...SAMPLES.me[0],text:'',mm:15},org:{...BASE,...SAMPLES.org[0],text:'',mm:27}};
  let kind='me',turn=0;const s=()=>st[kind];
  const full=(o,k=kind)=>[...((o.text||EX[k]).replace(/\s/g,'')+(o.tail||''))];

  /* ---------- 그리기 ---------- */
  const mc=el('canvas',{width:8,height:8}).getContext('2d',{willReadFrequently:true});
  const css=o=>{const f=FONTS[o.font];return f[1]+' 200px "'+f[0]+'","Noto Serif KR",serif'};
  /* 글자를 줄로 나눈다. 개인 도장은 성을 앞줄에 크게, 기관은 앞줄부터 채운다 */
  function split(ch,o,k){
    const n=ch.length,L=Math.min(n,o.lines||(o.shape==='oval'?(n>4?2:1):o.shape==='circle'?(n<3?1:n>6?3:2):Math.ceil(Math.sqrt(n)))),base=Math.floor(n/L),more=n%L,out=[];
    for(let i=0,p=0;i<L;i++){const c=base+((k==='me'?i>=L-more:i<more)?1:0);out.push(ch.slice(p,p+c));p+=c}return out}
  function draw(o,k,px){
    const oval=o.shape==='oval',w=Math.round(oval?px*.74:px),h=px,c=el('canvas',{width:w,height:h}),x=c.getContext('2d'),W=w/2,H=h/2,e=px*o.edge/200;
    const path=d=>{x.beginPath();if(o.shape==='square')x.roundRect(d,d,w-2*d,h-2*d,Math.max(0,px*.045-d));else x.ellipse(W,H,W-d,H-d,0,0,7)};
    x.fillStyle=x.strokeStyle=o.color;let inn=e+px*.045;
    if(o.fill){path(px*.004);x.fill();x.globalCompositeOperation='destination-out';inn=px*.075;if(o.ring===2){x.lineWidth=e*.45;path(px*.04);x.stroke();inn=px*.095}}
    else{x.lineWidth=e;path(e/2+px*.004);x.stroke();if(o.ring===2){x.lineWidth=e*.4;path(e*1.75);x.stroke();inn=e*2+px*.04}}
    /* 줄마다 칸을 나누고, 둥근 도장은 칸이 테두리 안에 들어오게 좁힌다 */
    const rows=split(full(o,k),o,k),L=rows.length,A=W-inn,B=H-inn,round=o.shape!=='square',v=o.dir==='v';
    const ky=!round?1:L===1?(v?.93:.62):.8,kx=!round?1:L===1&&v?1:.8,gap=px*.018;
    x.font=css(o);x.textBaseline='alphabetic';x.textAlign='left';x.lineJoin='round';
    rows.forEach((r,i)=>r.forEach((ch,j)=>{
      let X0,X1,Y0,Y1;const f=(a,n)=>-1+2*a/n;
      if(v){X1=-f(i,L);X0=-f(i+1,L);Y0=f(j,r.length);Y1=f(j+1,r.length)}else{X0=f(j,r.length);X1=f(j+1,r.length);Y0=f(i,L);Y1=f(i+1,L)}
      Y0*=ky;Y1*=ky;X0*=kx;X1*=kx;
      if(round){const far=Math.max(Math.abs(Y0),Math.abs(Y1)),lim=Math.sqrt(Math.max(.05,1-(far*.9)**2));if(L===1&&v){X0*=lim*.92;X1*=lim*.92}else{const m=Math.min(1,lim/Math.max(kx,.01)*1.06);X0*=m;X1*=m}}
      X0=W+X0*A+gap/2;X1=W+X1*A-gap/2;Y0=H+Y0*B+gap/2;Y1=H+Y1*B-gap/2;
      const m=x.measureText(ch),gw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,gh=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;if(!(gw>0&&gh>0))return;
      const bw=o.bold*px/320;let sx=(X1-X0-bw)/gw,sy=(Y1-Y0-bw)/gh;const MAX=round&&L===1?1.35:1.75;if(sx>sy*MAX)sx=sy*MAX;if(sy>sx*MAX)sy=sx*MAX;
      x.save();x.translate((X0+X1)/2,(Y0+Y1)/2);x.scale(sx,sy);const tx=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,ty=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
      x.fillText(ch,tx,ty);if(bw){x.lineWidth=bw/Math.sqrt(sx*sy);x.strokeText(ch,tx,ty)}x.restore()}));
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
    const tails=me?[['','없음'],['인','인'],['印','印']]:[['','없음'],['인','인'],['의인','의인'],['직인','직인']];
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
