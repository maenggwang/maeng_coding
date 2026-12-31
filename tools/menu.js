/* 홈, 왼쪽 메뉴, 도구 전환. 새 도구는 아래 목록에 한 줄 추가하면 홈과 메뉴에 나타난다 */
'use strict';
{
const $=i=>document.getElementById(i), V=document.currentScript.src.split('?')[1]||'';
const R='#e0564f', O='#d0702a', P='#75486a', S='#2c7075', G='#4a5fb0', K='#2f7650', B='#8a5a1f';           // 영상, 사진, PDF, 직인, 소리, 문서, 글·계산의 색
const video=['lib/mediabunny.js','tools/video.js'], pdf=['lib/pdf-lib.min.js','lib/fflate.js','tools/pdf.js'];
const tools=[
 {id:'split',view:'vsplit',tab:'나누기',set:'video',group:'영상·소리',name:'영상 나누기',sub:'긴 영상을 원하는 길이로 잘라 저장합니다',c:R,js:video,
  icon:'<rect x="2.5" y="6" width="7" height="12" rx="2"/><rect x="14.5" y="6" width="7" height="12" rx="2"/><path d="M12 3v3M12 9.5v3M12 16v5"/>'},
 {id:'merge',view:'vmerge',tab:'합치기',set:'video',group:'영상·소리',name:'영상 합치기',sub:'여러 영상을 순서대로 하나로 이어 붙입니다',c:R,js:video,
  icon:'<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M12 5.5v13M5.5 12h3.6M7.6 10.2 9.4 12l-1.8 1.8M18.5 12h-3.6M16.4 10.2 14.6 12l1.8 1.8"/>'},
 {id:'edit',tab:'다듬기',set:'video',group:'영상·소리',name:'영상 다듬기',sub:'필요한 부분만 남기고, 돌리고, 용량을 줄입니다',c:R,js:['lib/mediabunny.js','lib/fflate.js','tools/edit.js'],
  icon:'<circle cx="6" cy="6.500" r="2.800"/><circle cx="6" cy="17.500" r="2.800"/><path d="M8.300 8.200 20 18M8.300 15.800 20 6"/>'},
 {id:'audio',group:'영상·소리',name:'소리 자르기',sub:'녹음을 자르고 나누거나, 영상에서 소리만 뽑습니다',c:G,js:['lib/mediabunny.js','lib/fflate.js','tools/audio.js'],
  icon:'<path d="M3.500 10v4M7.200 6.500v11M11 3.500v17M14.800 8v8M18.500 5.500v13M21.500 10.500v3"/>'},
 {id:'record',pc:1,group:'영상·소리',name:'화면 녹화',sub:'컴퓨터 화면 전체나 일부분을 소리와 함께 녹화합니다',c:R,js:['lib/mediabunny.js','lib/fflate.js','tools/record.js'],
  icon:'<rect x="2.500" y="3.500" width="19" height="13.500" rx="2"/><path d="M8 21h8M12 17v4"/><circle cx="12" cy="10.200" r="2.800" fill="#fff"/>'},
 {id:'album',group:'사진',name:'사진대지 만들기',sub:'사진에 날짜와 설명을 붙여 한글이나 PDF로 만듭니다',c:O,wide:1,js:['lib/pdf-lib.min.js','tools/album.js'],
  icon:'<rect x="4" y="2.5" width="16" height="19" rx="2"/><path d="M7 6h10v4.500H7zM7 13.500h10V18H7z"/>'},
 {id:'blur',group:'사진',name:'얼굴 가리기',sub:'사진에서 얼굴을 눌러 모자이크합니다',c:O,wide:1,js:['lib/fflate.js','tools/blur.js'],
  icon:'<circle cx="12" cy="12" r="9.500"/><path d="M6 9h12v4H6zM9 9v4M12 9v4M15 9v4M9.500 16.800h5"/>'},
 {id:'photo',group:'사진',name:'사진 줄이기·변환',sub:'여러 장의 용량을 줄이고 HEIC를 JPG로 바꿉니다',c:O,js:['lib/fflate.js','tools/photo.js'],
  icon:'<rect x="2.500" y="2.500" width="19" height="19" rx="2.500"/><path d="M9.500 6v3.500H6M14.500 18v-3.500H18M9.500 9.500 5.500 5.500M14.500 14.500l4 4"/>'},
 {id:'seal',tab:'만들기',set:'stamp',group:'직인',name:'도장·직인 만들기',sub:'이름을 적고 견본을 보며 도장을 만듭니다',c:S,wide:1,js:['tools/seal.js'],
  icon:'<path d="M9 2.500h6v3c0 2-1.200 2.800-1.200 5H18a1 1 0 0 1 1 1V16H5v-4.500a1 1 0 0 1 1-1h4.200c0-2.200-1.200-3-1.200-5zM5 20.500h14"/>'},
 {id:'stamp',tab:'배경 지우기',set:'stamp',group:'직인',name:'직인 배경 지우기',sub:'종이에 찍은 도장이나 서명을 투명 이미지로 만듭니다',c:S,wide:1,js:['tools/stamp.js'],
  icon:'<path d="M7 3H5a2 2 0 0 0-2 2v2M17 3h2a2 2 0 0 1 2 2v2M7 21H5a2 2 0 0 1-2-2v-2M17 21h2a2 2 0 0 0 2-2v-2M11 3h2M11 21h2M3 11v2M21 11v2"/><circle cx="12" cy="12" r="5.200"/><path d="M12 9.500v5M10 12h4"/>'},
 {id:'pdfmark',tab:'PDF에 찍기',set:'stamp',group:'직인',name:'PDF에 도장·서명',sub:'PDF 위에 직인이나 서명을 원하는 크기로 찍습니다',c:S,wide:1,js:['lib/pdf-lib.min.js','lib/fflate.js','tools/pages.js','tools/pdfpen.js'],
  icon:'<path d="M8 2.500h7l5 5V11M15 2.500v5h5M6 9V4.500a2 2 0 0 1 2-2M3 19c2-5 4-7 5.500-6.500S7 18 9 18s2-3 3.500-3 1 2.500 3 2.500 2-1.500 5.500-1.500M3 21.500h18"/>'},
 {id:'pdf',tab:'합치기',set:'pdf',group:'PDF',name:'PDF 합치기',sub:'PDF와 사진을 순서대로 한 파일로 묶습니다',c:P,js:pdf,
  icon:'<path d="M8 2.500h7l5 5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4.500a2 2 0 0 1 2-2zM15 2.500v5h5M13 11v6M10 14h6"/>'},
 {id:'pdfcut',tab:'나누기',set:'pdf',group:'PDF',name:'PDF 나누기',sub:'필요한 쪽만 뽑거나 여러 파일로 나눕니다',c:P,js:pdf,
  icon:'<path d="M5 9V4.500a2 2 0 0 1 2-2h7l5 5V9M14 2.500v5h5M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4M2.500 12h3M8.500 12h3M14.500 12h3"/>'},
 {id:'pdfpages',tab:'쪽 정리',set:'pdf',group:'PDF',name:'PDF 쪽 정리',sub:'쪽을 돌리고, 빼고, 순서를 바꾸고, 번호를 넣습니다',c:P,wide:1,js:['lib/pdf-lib.min.js','lib/fflate.js','tools/pages.js'],
  icon:'<rect x="3" y="3" width="7.500" height="10" rx="1.500"/><rect x="13.500" y="11" width="7.500" height="10" rx="1.500"/><path d="M14 4.500h3a2 2 0 0 1 2 2V8M17 6.300 19 8.300l2-2M10 19.500H7a2 2 0 0 1-2-2V16M3 17.700l2-2 2 2"/>'},
 {id:'pdfimg',tab:'사진으로',set:'pdf',group:'PDF',name:'PDF를 사진으로',sub:'PDF 쪽을 JPG나 PNG 그림으로 바꿉니다',c:P,js:['lib/pdf-lib.min.js','lib/fflate.js','tools/pages.js'],
  icon:'<path d="M8 2.500h7l5 5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4.500a2 2 0 0 1 2-2zM15 2.500v5h5M6 17.500l4-4 3 3 2-2 5 4.500"/><circle cx="10" cy="9" r="1.200"/>'},
 {id:'pdfsmall',tab:'줄이기',set:'pdf',group:'PDF',name:'PDF 용량 줄이기',sub:'스캔한 서류의 용량을 줄입니다',c:P,js:['lib/pdf-lib.min.js','lib/fflate.js','tools/pages.js'],
  icon:'<path d="M8 2.500h7l5 5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4.500a2 2 0 0 1 2-2zM15 2.500v5h5M13 9v4.500M11 11.700l2 2 2-2M10 17.500h6"/>'},
 {id:'pdfhide',tab:'가리기',set:'pdf',group:'PDF',name:'PDF 개인정보 가리기',sub:'이름과 주민번호를 찾아 지워지지 않게 덮습니다',c:P,wide:1,js:['lib/pdf-lib.min.js','lib/fflate.js','tools/pages.js','tools/pdfpen.js'],
  icon:'<path d="M8 2.500h7l5 5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4.500a2 2 0 0 1 2-2zM15 2.500v5h5M9.500 17.500h7"/><path d="M9.500 12.500h7" stroke-width="3.600"/>'},
 {id:'fill',tab:'명단 채우기',set:'hwpx',group:'문서',name:'명단으로 문서 만들기',sub:'엑셀 명단을 한글 서식에 채워 여러 장을 만듭니다',c:K,js:['lib/fflate.js','lib/xlsx.full.min.js','tools/fill.js'],
  icon:'<path d="M12.500 2.500H6a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h8M8 7h5M8 11h3"/><circle cx="17" cy="10.500" r="2.800"/><path d="M11.500 19.500c0-3 2.500-4.500 5.500-4.500s5.500 1.500 5.500 4.500z"/>'},
 {id:'hwpx',tab:'합치기',set:'hwpx',group:'문서',name:'한글 합치기',sub:'한글(hwpx) 문서를 순서대로 한 파일로 묶습니다',c:K,js:['lib/fflate.js','tools/hwpx.js'],
  icon:'<path d="M7 2.500h7l5 5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.500a2 2 0 0 1 2-2zM14 2.500v5h5M8.500 11h4M8.200 13.200h4.600M15.500 10.500v5.500M15.500 13h1.700"/><circle cx="10.500" cy="16.200" r="1.500"/>'},
 {id:'excel',tab:'합치기',set:'excel',group:'문서',name:'엑셀 합치기',sub:'여러 엑셀 파일을 하나로 모읍니다',c:K,js:['lib/exceljs.min.js','tools/excel.js'],
  icon:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.300h18M3 14.600h18M9 4v16M15 4v16"/>'},
 {id:'exsplit',tab:'나누기',set:'excel',group:'문서',name:'엑셀 나누기',sub:'담당자나 사업별로 명단을 나눠 저장합니다',c:K,js:['lib/exceljs.min.js','lib/fflate.js','tools/excel.js','tools/exsplit.js'],
  icon:'<rect x="3" y="3" width="18" height="7" rx="1.800"/><rect x="3" y="14" width="18" height="7" rx="1.800"/><path d="M9 3v7M15 3v7M9 14v7M15 14v7"/>'},
 {id:'rename',group:'문서',name:'파일 이름 바꾸기',sub:'여러 파일의 이름을 규칙에 맞게 한꺼번에 바꿉니다',c:K,js:['lib/fflate.js','tools/rename.js'],
  icon:'<path d="M12.500 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h7.500M19.500 5H21M19.500 19H21M16 3v18M13.500 3h5M13.500 21h5M6.500 14.500 9 9l2.500 5.500M7.300 13h3.400"/>'},
 {id:'mask',tab:'가리기',set:'text',group:'글·계산',name:'글 개인정보 가리기',sub:'AI에 붙이기 전에 이름을 가리고, 답을 받으면 되돌립니다',c:B,js:['tools/text.js'],
  icon:'<path d="M12 2.500 20 5.500V11c0 5-3.300 8.700-8 10.500C7.300 19.700 4 16 4 11V5.500z"/><path d="M8.500 9.500h7M8.500 13h4M15.500 13h.010"/>'},
 {id:'count',tab:'글자 수',set:'text',group:'글·계산',name:'글자 수 세기',sub:'공백 포함·제외 글자 수와 바이트를 셉니다',c:B,js:['tools/text.js'],
  icon:'<path d="M4 5h16M4 10h16M4 15h9M15.500 19.500l2-1.500v5M4 20h7"/>'},
 {id:'won',tab:'금액',set:'text',group:'글·계산',name:'금액 한글로 쓰기',sub:'1,234,000을 일금 일백이십삼만사천원정으로 바꿉니다',c:B,js:['tools/text.js'],
  icon:'<circle cx="12" cy="12" r="9.500"/><path d="M6.500 8.500 9 16l3-7.500L15 16l2.500-7.500M6 12h12"/>'},
 {id:'date',tab:'날짜',set:'text',group:'글·계산',name:'날짜·나이 계산',sub:'만 나이, 이용 기간, 며칠 뒤 날짜를 셉니다',c:B,js:['tools/text.js'],
  icon:'<rect x="3" y="4.500" width="18" height="16.500" rx="2.500"/><path d="M3 9.500h18M8 2.500v4M16 2.500v4M8.500 13.500h.010M12 13.500h.010M15.500 13.500h.010M8.500 17h.010M12 17h.010"/>'},
];
const pic=t=>'<span class="pic" style="--c:'+t.c+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+t.icon+'</svg></span>';
const only=t=>t.pc?' <em class="pcb">PC 전용</em>':'';
T.pic=id=>pic(tools.find(t=>t.id===id.replace(/\d$/,'')));
const current=()=>tools.find(t=>'#'+t.id===location.hash);          // 없으면 홈
const groups=['문서','글·계산','PDF','직인','사진','영상·소리'], of=g=>tools.filter(t=>t.group===g);

$('links').innerHTML='<a href="#home" class="tohome"><span class="pic" style="--c:#d9404a"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 11.500 12 4l8.500 7.500M6 9.500V20h12V9.500M10 20v-5.500h4V20"/></svg></span>홈</a>'+groups.map(g=>'<h3>'+g+'</h3>'+of(g).map(t=>'<a href="#'+t.id+'">'+pic(t)+'<span>'+t.name+only(t)+'</span></a>').join('')).join('');
const card=t=>'<a href="#'+t.id+'">'+pic(t)+'<span><b>'+t.name+only(t)+'</b><small>'+t.sub+'</small></span></a>';
$('home').innerHTML='<div id="found" hidden></div><section id="often"></section>'+groups.map((g,i)=>'<section id="g'+i+'" style="--n:'+(of(g).length===4?4:3)+'"><h2>'+g+'</h2><div class="cards">'+of(g).map(card).join('')+'</div></section>').join('');
$('more').innerHTML=tools.filter(t=>!t.view).map(t=>'<div class="tool" id="v-'+t.id+'" hidden></div>').join('');

/* 홈은 고른 종류만 보여 줘서 길게 내리지 않게 한다. 자주 쓰는 기능은 이 기기에서 연 횟수로 고른다 */
/* 사용자가 꾸민 홈은 이 기기의 브라우저에만 저장된다: mine 넣은 기능, start 시작 화면, slim 이름만 보기 */
const saved=k=>{try{return JSON.parse(T.keep(k))||{}}catch{return{}}};
const conf={mine:null,start:'often',slim:false,...saved('home')};if(!Array.isArray(conf.mine))conf.mine=null;
const keep=()=>T.keep('home',JSON.stringify(conf)), kinds=[['often','내 홈'],...groups.map((g,i)=>[String(i),g]),['all','전체']];if(!kinds.some(k=>k[0]===conf.start))conf.start='often';
let kind=conf.start, editing=false;
const mine=()=>{if(conf.mine)return conf.mine.map(id=>tools.find(t=>t.id===id)).filter(Boolean);const u=saved('uses'),base=['fill','mask','seal','pdf','photo','split'],n=t=>+u[t.id]||0,b=t=>{const i=base.indexOf(t.id);return i<0?99:i};return[...tools].sort((x,y)=>n(y)-n(x)||b(x)-b(y)).slice(0,6)};
function often(){
  document.body.classList.toggle('slim',!!conf.slim);const box=$('often'),el=T.el;if(editing){edit(box);return}
  const a=mine();box.innerHTML='<div class="hrow"><h2>'+(conf.mine?'내 홈':'자주 쓰는 기능')+'</h2><button type="button" class="lite">홈 꾸미기</button></div><div class="cards">'+a.map(card).join('')+'</div>'+(a.length?'':'<p class="hint">넣은 기능이 없습니다. 홈 꾸미기에서 골라 주세요.</p>');
  box.querySelector('.hrow button').onclick=()=>{editing=true;often();scrollTo(0,0)}}
function edit(box){
  const el=T.el,items=mine(),save=()=>{conf.mine=items.map(t=>t.id);keep()},done=el('button',{type:'button',className:'big',onclick:()=>{editing=false;often();scrollTo(0,0)}},'다 꾸몄어요');
  const list=T.list({items:()=>items,name:t=>t.name,info:t=>t.group,on:()=>{save();draw()}}),more=el('div'),none=el('p',{className:'hint'},'아래에서 넣을 기능을 눌러 주세요');
  const start=el('select',{id:'home-start','aria-label':'처음 열 때 보일 화면',onchange:()=>{conf.start=start.value;keep()}},kinds.map(([k,n])=>el('option',{value:k,selected:k===conf.start},n)));
  function draw(){list.draw();none.hidden=items.length>0;more.replaceChildren(...groups.map(g=>{const a=of(g).filter(t=>!items.includes(t));return a.length?el('div',{style:'margin-top:12px'},el('p',{className:'gname'},g),el('div',{className:'btns'},a.map(t=>el('button',{type:'button',className:'lite',onclick:()=>{items.push(t);save();draw()}},'+ '+t.name)))):''}).filter(Boolean))}
  box.replaceChildren(el('div',{className:'tool'},el('div',{className:'hrow'},el('h2',{},'홈 꾸미기'),el('button',{type:'button',className:'lite',onclick:()=>{Object.assign(conf,{mine:null,start:'often',slim:false});keep();T.keep('uses','{}');often()}},'처음 상태로')),
    el('div',{},el('h2',{},'내 홈에 둘 기능'),list,none),el('div',{},el('h2',{},'더 넣기'),more),
    el('label',{className:'f'},'처음 열 때 보일 화면',start),el('div',{},el('h2',{},'보기 방식'),T.seg([[false,'설명 함께'],[true,'이름만']],!!conf.slim,v=>{conf.slim=v;keep();document.body.classList.toggle('slim',v)},'보기 방식')),
    done,el('p',{className:'hint'},'바꾸는 대로 이 기기의 이 브라우저에 저장됩니다.')));draw()}
function pickKind(k){if(k!==undefined)kind=k;const q=!!$('q').value.trim();$('often').hidden=q||kind!=='often';groups.forEach((g,i)=>$('g'+i).hidden=q||!(kind==='all'||kind===String(i)));for(const b of $('tabs').querySelectorAll('[data-g]'))b.setAttribute('aria-pressed',!q&&b.dataset.g===kind)}
let shown=null, homeY=0;                                            // 도구에서 뒤로 오면 홈에서 보던 자리로
$('home').onclick=e=>{if(e.target.closest('a'))homeY=scrollY};
for(const a of document.querySelectorAll('a[href="#home"]'))a.addEventListener('click',()=>{homeY=0;if(editing){editing=false;often()}pickKind(conf.start);if($('q').value){$('q').value='';search()}if(!current())scrollTo({top:0,behavior:'smooth'})});
/* 검색: 치는 대로 맞는 도구만 보이고, 엔터를 누르면 맨 위 도구로 간다 */
let hits=[];
function search(){
  const v=$('q').value.trim(),on=!!v;hits=on?T.find(tools,v):[];$('qx').hidden=!$('q').value;$('found').hidden=!on;pickKind();if(!on)return;
  const f=$('found');f.innerHTML=hits.length?'<h2>찾은 기능 '+hits.length+'개</h2><div class="cards">'+hits.map(card).join('')+'</div>':'<h2>맞는 기능이 없습니다</h2><p>다른 말로 찾아보세요. 이런 말로 찾을 수 있습니다.</p><div class="btns">'+['도장','개인정보','용량 줄이기','나이','엑셀'].map(w=>'<button type="button" class="lite">'+w+'</button>').join('')+'</div>'}
$('q').oninput=search;$('qx').onclick=()=>{$('q').value='';search();$('q').focus()};
$('find').onsubmit=e=>{e.preventDefault();search();if(hits[0]){$('q').blur();homeY=0;location.hash=hits[0].id}};
$('found').onclick=e=>{const b=e.target.closest('button');if(b){$('q').value=b.textContent;search()}};
async function show(){
  const t=current(), changed=shown!==t;shown=t;menu(false);
  for(const x of tools)$(x.view||'v-'+x.id).hidden=x!==t;
  $('home').hidden=$('find').hidden=!!t;document.body.classList.toggle('home',!t);
  if(!t){
    $('h').textContent='무엇을 맹글까요?';$('sub').textContent='설치 없이 바로 쓰는 서류, 사진, 영상 도구';document.title='맹글툴';document.body.classList.remove('wide');
    for(const a of $('links').querySelectorAll('a'))a.hash==='#home'?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
    $('tabs').hidden=false;$('tabs').setAttribute('aria-label','종류 고르기');$('tabs').innerHTML=kinds.map(([k,g])=>'<button type="button" data-g="'+k+'">'+g+'</button>').join('');$('tabs').scrollLeft=0;often();pickKind();
    if(changed)scrollTo(0,homeY);return;
  }
  $('tabs').setAttribute('aria-label','같은 종류의 도구');$('h').innerHTML=t.name+only(t);$('sub').textContent=t.sub;document.title=t.name+' - 맹글툴';$('hpic').style.setProperty('--c',t.c);$('hpic').innerHTML=pic(t).replace(/^<span[^>]*>|<\/span>$/g,'');
  if(changed){const u=saved('uses');u[t.id]=(+u[t.id]||0)+1;T.keep('uses',JSON.stringify(u))}
  document.body.classList.toggle('wide',!!t.wide);
  for(const a of $('links').querySelectorAll('a'))a.hash==='#'+t.id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  const set=t.set?tools.filter(x=>x.set===t.set):[];$('tabs').hidden=!set.length;
  $('tabs').innerHTML=set.map(x=>'<a href="#'+x.id+'"'+(x===t?' aria-current="page"':'')+'>'+x.tab+'</a>').join('');
  if(changed)scrollTo(0,0);
  const on=$('tabs').querySelector('[aria-current]');if(on)$('tabs').scrollLeft=on.offsetLeft-$('tabs').offsetLeft-40;
  const box=$(t.view||'v-'+t.id);
  if(!t.view&&!box.children.length&&!box.textContent)box.textContent='불러오는 중';
  try{for(const f of t.js)await T.load(f+(V?'?'+V:''))}
  catch(e){console.error(e);(t.view?$(t.id==='split'?'msg':'mmsg'):box).textContent='도구를 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요.';return}
  if(T.make[t.id]){const f=T.make[t.id];delete T.make[t.id];box.textContent='';f(box)}
}
function menu(on){$('side').classList.toggle('on',on);$('side').setAttribute('aria-hidden',!on);$('menu').setAttribute('aria-expanded',on);if(on)($('links').querySelector('[aria-current]')||$('shut')).focus()}
$('menu').onclick=()=>menu(true);$('shut').onclick=$('shade').onclick=()=>{menu(false);$('menu').focus()};
$('links').onclick=e=>{if(e.target.closest('a'))menu(false)};
addEventListener('keydown',e=>{if(!$('side').classList.contains('on'))return;
  if(e.key==='Escape'){menu(false);$('menu').focus()}
  if(e.key==='Tab'){const f=[...$('panel').querySelectorAll('a,button')],i=f.indexOf(document.activeElement);if(e.shiftKey?i<=0:i===f.length-1){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}});
addEventListener('hashchange',show);
addEventListener('keydown',e=>{if(e.key==='/'&&!current()&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$('q').focus()}});
$('tabs').onclick=e=>{const g=e.target.closest('[data-g]');if(!g)return;$('q').value='';kind=g.dataset.g;if(editing){editing=false;often()}search();homeY=0;scrollTo(0,0)};

/* 파일을 화면 아무 데나 놓으면 지금 열린 도구가 받는다 */
const drag=on=>document.body.classList.toggle('drag',on&&!!current()&&!T.busy[current().id]?.());
addEventListener('dragover',e=>{e.preventDefault();if([...e.dataTransfer.types].includes('Files'))drag(true)});
addEventListener('dragleave',e=>{if(!e.relatedTarget)drag(false)});
addEventListener('drop',e=>{e.preventDefault();drag(false);const f=[...e.dataTransfer.files],id=current()?.id;if(id&&f.length&&!T.busy[id]?.())T.drop[id]?.(f)});
show();
}
