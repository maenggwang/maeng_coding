/* 사진대지: 화면에 보이는 그대로 A4 PDF를 만든다 */
'use strict';
T.make.album=root=>{
  const el=T.el, W=1654, H=2339, FONT='"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const LAY={1:[1,1],2:[1,2],4:[2,2],6:[2,3]};
  let shots=[], per=+(T.keep('album-per')||2), fit=T.keep('album-fit')||'cover', dates=T.keep('album-dates')!=='0', turn=0;
  const box=T.picker({id:'album',label:'사진 고르기',again:'사진 더 넣기',hint:'여러 장을 한꺼번에 고를 수 있습니다',accept:'image/*',multiple:true,on:add});
  const title=el('input',{type:'text',id:'album-title',value:T.keep('album-title')??'사진대지',placeholder:'예: 가을 나들이 사진대지'});
  const org=el('input',{type:'text',id:'album-org',value:T.keep('album-org')||'',placeholder:'쪽 아래에 들어갈 기관명'});
  title.oninput=()=>{T.keep('album-title',title.value);preview()};org.oninput=()=>{T.keep('album-org',org.value);preview()};
  const list=T.list({items:()=>shots,name:x=>x.file.name,info:x=>x.c.width+' × '+x.c.height,pic:x=>x.pic,on:changed,locked:()=>T.busy.album(),
    extra:x=>{const d=el('input',{type:'text',value:x.date,placeholder:'날짜','aria-label':x.file.name+' 날짜'}),t=el('input',{type:'text',value:x.text,placeholder:'내용','aria-label':x.file.name+' 내용'});
      d.oninput=()=>{x.date=d.value;preview()};t.oninput=()=>{x.text=t.value;preview()};return el('div',{className:'extra'},d,t)}});
  const chk=el('input',{type:'checkbox',checked:dates,id:'album-dates'});chk.onchange=()=>{dates=chk.checked;T.keep('album-dates',dates?1:0);preview()};
  const pages=el('div',{className:'pages',tabIndex:0,'aria-label':'미리보기'}), stat=T.stat();
  const same=el('button',{type:'button',className:'lite',onclick:()=>{for(const x of shots){x.text||=shots[0].text;x.date||=shots[0].date}list.draw();preview()}},'빈칸을 1번과 같게 채우기');
  const go=T.runner('album',stat,()=>shots.length?'PDF로 저장':'사진을 먼저 골라 주세요',()=>shots.length>0,make);
  const opts=el('div',{className:'tool'},
    el('div',{className:'two'},el('label',{className:'f'},'제목',title),el('label',{className:'f'},'기관명 (선택)',org)),
    el('div',{},el('h2',{},'한 쪽에 넣을 사진'),T.seg([[1,'1장'],[2,'2장'],[4,'4장'],[6,'6장']],per,v=>{per=v;T.keep('album-per',v);preview()},'한 쪽에 넣을 사진')),
    el('div',{},el('h2',{},'사진 맞춤'),T.seg([['cover','칸에 꽉 채우기'],['contain','사진 전체 보이기']],fit,v=>{fit=v;T.keep('album-fit',v);preview()},'사진 맞춤')),
    el('label',{className:'chk'},chk,'날짜 칸 넣기'));
  const work=el('div',{className:'tool',hidden:true},el('div',{},el('h2',{},'미리보기'),pages),el('div',{className:'btns'},same),opts);
  root.append(list,box,stat,work,go,T.html('<details><summary>알아두실 점</summary><p>사진에 촬영 날짜가 들어 있으면 날짜 칸을 자동으로 채웁니다. 카카오톡으로 받은 사진은 날짜가 지워져 있을 수 있습니다.</p><p>PDF의 글자는 그림으로 들어가 나중에 PDF에서 고칠 수 없습니다. 고치려면 여기서 다시 만들어 주세요.</p><p>제목과 기관명은 이 브라우저에 기억됩니다.</p></details>'));

  async function add(files){
    stat.say('사진을 읽는 중');const bad=[];
    for(const file of files)try{const c=await T.image(file,2200);shots.push({file,c,pic:T.thumb(c),date:await taken(file),text:''});changed()}catch(e){bad.push(e.message)}
    stat.say(bad.join(' '),bad.length);
  }
  function changed(){list.draw();box.small(shots.length>0);work.hidden=!shots.length;same.hidden=shots.length<2;go.draw();preview()}
  /* JPG 안에 적힌 촬영 날짜(EXIF)를 읽는다 */
  async function taken(file){
    try{
      const v=new DataView(await file.slice(0,262144).arrayBuffer());if(v.getUint16(0)!==0xffd8)return '';
      for(let p=2;p<v.byteLength-10;){const m=v.getUint16(p),n=v.getUint16(p+2);
        if(m===0xffe1&&v.getUint32(p+4)===0x45786966){const t=p+10,le=v.getUint16(t)===0x4949,u16=o=>v.getUint16(o,le),u32=o=>v.getUint32(o,le);
          const find=(dir,tag)=>{for(let i=0,c=u16(dir);i<c;i++)if(u16(dir+2+i*12)===tag)return dir+2+i*12};
          const root=t+u32(t+4),ex=find(root,0x8769);let e=ex&&find(t+u32(ex+8),0x9003);e||=find(root,0x0132);if(!e)return '';
          let s='';for(let i=0;i<10;i++)s+=String.fromCharCode(v.getUint8(t+u32(e+8)+i));const d=s.split(':').map(Number);return d[0]>1990?d[0]+'. '+d[1]+'. '+d[2]+'.':''}
        if((m&0xff00)!==0xff00||m===0xffda)break;p+=2+n}
    }catch{}return '';
  }
  function wrap(x,text,w,max){
    const out=[];let line='';for(const ch of text){if(line&&x.measureText(line+ch).width>w){out.push(line.trimEnd());line=ch.trim()}else line+=ch}if(line)out.push(line);
    if(out.length>max){out.length=max;while(x.measureText(out[max-1]+'…').width>w)out[max-1]=out[max-1].slice(0,-1);out[max-1]+='…'}return out;
  }
  function draw(x,page){
    const [cols,rows]=LAY[per],m=120,name=title.value.trim(),foot=org.value.trim(),n=Math.ceil(shots.length/per);
    x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle=x.strokeStyle='#111';x.textBaseline='middle';x.textAlign='center';
    let top=m;if(name){let f=62;do x.font='700 '+f+'px '+FONT;while(x.measureText(name).width>W-2*m&&(f-=2)>24);x.fillText(name,W/2,m+44);x.lineWidth=5;x.beginPath();x.moveTo(m,m+104);x.lineTo(W-m,m+104);x.stroke();top=m+140}
    const low=H-m-(foot||n>1?56:0);if(foot||n>1){x.font='500 30px '+FONT;if(foot)x.fillText(foot,W/2,H-m-8);if(n>1){x.textAlign='right';x.fillText((page+1)+' / '+n,W-m,H-m-8)}}
    const gap=cols>1?28:34,w=(W-2*m-gap*(cols-1))/cols,h=(low-top-gap*(rows-1))/rows,dh=dates?58:0,th=84,lw=cols>1?104:150;
    for(let i=0;i<per;i++){const s=shots[page*per+i];if(!s)break;
      const X=m+(i%cols)*(w+gap),Y=top+Math.floor(i/cols)*(h+gap),ph=h-dh-th,c=s.c;
      x.save();x.beginPath();x.rect(X,Y,w,ph);x.clip();const k=Math[fit==='cover'?'max':'min'](w/c.width,ph/c.height);x.imageSmoothingQuality='high';x.drawImage(c,X+(w-c.width*k)/2,Y+(ph-c.height*k)/2,c.width*k,c.height*k);x.restore();
      x.lineWidth=2.5;x.strokeRect(X,Y,w,h);
      const line=(y,hh,a,b,max)=>{x.fillStyle='#f1f1f1';x.fillRect(X,y,lw,hh);x.fillStyle='#111';x.strokeRect(X,y,lw,hh);x.strokeRect(X,y,w,hh);x.textAlign='center';x.font='700 29px '+FONT;x.fillText(a,X+lw/2,y+hh/2+1);x.textAlign='left';x.font='500 29px '+FONT;const L=wrap(x,b,w-lw-36,max);L.forEach((t,j)=>x.fillText(t,X+lw+18,y+hh/2+1+(j-(L.length-1)/2)*36))};
      if(dates)line(Y+ph,dh,'일시',s.date,1);line(Y+ph+dh,th,'내용',s.text,2)}
  }
  const fonts=()=>{const t=[title.value,org.value,'일시내용…0123456789/. ',...shots.map(s=>s.date+s.text)].join('');return Promise.all([500,700].map(w=>document.fonts.load(w+' 30px "Pretendard Variable"',t).catch(()=>{})))};
  function sheet(page,k){const c=el('canvas',{width:W*k,height:H*k}),x=c.getContext('2d');x.scale(k,k);draw(x,page);return c}
  async function preview(){
    const me=++turn;await Promise.race([fonts(),new Promise(r=>setTimeout(r,2500))]);if(me!==turn)return;
    const at=pages.scrollLeft;pages.replaceChildren(...Array.from({length:Math.ceil(shots.length/per)},(_,i)=>sheet(i,.5)));pages.scrollLeft=at;
  }
  async function make(){
    await fonts();const pdf=await PDFLib.PDFDocument.create(),n=Math.ceil(shots.length/per),name=T.clean(title.value)||'사진대지';pdf.setTitle(name);
    for(let i=0;i<n;i++){stat.say(n+'쪽 중 '+(i+1)+'쪽을 만드는 중');const c=sheet(i,1),j=await pdf.embedJpg(await (await T.blob(c,'image/jpeg',.9)).arrayBuffer());c.width=c.height=0;pdf.addPage([595.28,841.89]).drawImage(j,{x:0,y:0,width:595.28,height:841.89})}
    const blob=new Blob([await pdf.save()],{type:'application/pdf'});await T.save(blob,name+'.pdf');stat.say(n+'쪽짜리 PDF를 저장했습니다. ('+T.size(blob.size)+')');
  }
  changed();
};
