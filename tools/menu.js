/* 홈, 왼쪽 메뉴, 도구 전환. 새 도구는 아래 목록에 한 줄 추가하면 홈과 메뉴에 나타난다 */
'use strict';
{
const $=i=>document.getElementById(i), V=document.currentScript.src.split('?')[1]||'';
const R='#e0564f', O='#d0702a', P='#75486a', S='#2c7075', G='#4a5fb0';           // 영상, 사진, 문서, 직인, 소리의 색
const video=['lib/mediabunny.js','tools/video.js'], pdf=['lib/pdf-lib.min.js','lib/fflate.js','tools/pdf.js'];
const tools=[
 {id:'split',view:'vsplit',tab:'나누기',set:'video',group:'영상',name:'영상 나누기',sub:'긴 영상을 원하는 길이로 잘라 저장합니다',c:R,js:video,
  icon:'<rect x="2.5" y="6" width="7" height="12" rx="2"/><rect x="14.5" y="6" width="7" height="12" rx="2"/><path d="M12 3v3M12 9.5v3M12 16v5"/>'},
 {id:'merge',view:'vmerge',tab:'합치기',set:'video',group:'영상',name:'영상 합치기',sub:'여러 영상을 순서대로 하나로 이어 붙입니다',c:R,js:video,
  icon:'<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M12 5.5v13M5.5 12h3.6M7.6 10.2 9.4 12l-1.8 1.8M18.5 12h-3.6M16.4 10.2 14.6 12l1.8 1.8"/>'},
 {id:'edit',tab:'다듬기',set:'video',group:'영상',name:'영상 다듬기',sub:'필요한 부분만 남기고, 돌리고, 용량을 줄입니다',c:R,js:['lib/mediabunny.js','lib/fflate.js','tools/edit.js'],
  icon:'<circle cx="6" cy="6.500" r="2.800"/><circle cx="6" cy="17.500" r="2.800"/><path d="M8.300 8.200 20 18M8.300 15.800 20 6"/>'},
 {id:'audio',group:'소리',name:'소리 자르기',sub:'녹음을 자르고 나누거나, 영상에서 소리만 뽑습니다',c:G,js:['lib/mediabunny.js','lib/fflate.js','tools/audio.js'],
  icon:'<path d="M3.500 10v4M7.200 6.500v11M11 3.500v17M14.800 8v8M18.500 5.500v13M21.500 10.500v3"/>'},
 {id:'album',group:'사진',name:'사진대지 만들기',sub:'사진에 날짜와 설명을 붙여 한글이나 PDF로 만듭니다',c:O,wide:1,js:['lib/pdf-lib.min.js','tools/album.js'],
  icon:'<rect x="4" y="2.5" width="16" height="19" rx="2"/><path d="M7 6h10v4.500H7zM7 13.500h10V18H7z"/>'},
 {id:'blur',group:'사진',name:'얼굴 가리기',sub:'사진에서 얼굴을 눌러 모자이크합니다',c:O,wide:1,js:['lib/fflate.js','tools/blur.js'],
  icon:'<circle cx="12" cy="12" r="9.500"/><path d="M6 9h12v4H6zM9 9v4M12 9v4M15 9v4M9.500 16.800h5"/>'},
 {id:'photo',group:'사진',name:'사진 줄이기·변환',sub:'여러 장의 용량을 줄이고 HEIC를 JPG로 바꿉니다',c:O,js:['lib/fflate.js','tools/photo.js'],
  icon:'<rect x="2.500" y="2.500" width="19" height="19" rx="2.500"/><path d="M9.500 6v3.500H6M14.500 18v-3.500H18M9.500 9.500 5.500 5.500M14.500 14.500l4 4"/>'},
 {id:'seal',tab:'만들기',set:'stamp',group:'직인',name:'직인 만들기',sub:'이름을 적고 견본을 보며 도장을 만듭니다',c:S,wide:1,js:['tools/seal.js'],
  icon:'<path d="M9 2.500h6v3c0 2-1.200 2.800-1.200 5H18a1 1 0 0 1 1 1V16H5v-4.500a1 1 0 0 1 1-1h4.200c0-2.200-1.200-3-1.200-5zM5 20.500h14"/>'},
 {id:'stamp',tab:'배경 지우기',set:'stamp',group:'직인',name:'직인 배경 지우기',sub:'종이에 찍은 도장이나 서명을 투명 이미지로 만듭니다',c:S,wide:1,js:['tools/stamp.js'],
  icon:'<path d="M7 3H5a2 2 0 0 0-2 2v2M17 3h2a2 2 0 0 1 2 2v2M7 21H5a2 2 0 0 1-2-2v-2M17 21h2a2 2 0 0 0 2-2v-2M11 3h2M11 21h2M3 11v2M21 11v2"/><circle cx="12" cy="12" r="5.200"/><path d="M12 9.500v5M10 12h4"/>'},
 {id:'pdf',tab:'합치기',set:'pdf',group:'문서',name:'PDF 합치기',sub:'PDF와 사진을 순서대로 한 파일로 묶습니다',c:P,js:pdf,
  icon:'<path d="M8 2.500h7l5 5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4.500a2 2 0 0 1 2-2zM15 2.500v5h5M13 11v6M10 14h6"/>'},
 {id:'pdfcut',tab:'나누기',set:'pdf',group:'문서',name:'PDF 나누기',sub:'필요한 쪽만 뽑거나 여러 파일로 나눕니다',c:P,js:pdf,
  icon:'<path d="M5 9V4.500a2 2 0 0 1 2-2h7l5 5V9M14 2.500v5h5M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4M2.500 12h3M8.500 12h3M14.500 12h3"/>'},
 {id:'pdfpages',tab:'쪽 정리',set:'pdf',group:'문서',name:'PDF 쪽 정리',sub:'쪽을 돌리고, 빼고, 순서를 바꾸고, 번호를 넣습니다',c:P,wide:1,js:['lib/pdf-lib.min.js','lib/fflate.js','tools/pages.js'],
  icon:'<rect x="3" y="3" width="7.500" height="10" rx="1.500"/><rect x="13.500" y="11" width="7.500" height="10" rx="1.500"/><path d="M14 4.500h3a2 2 0 0 1 2 2V8M17 6.300 19 8.300l2-2M10 19.500H7a2 2 0 0 1-2-2V16M3 17.700l2-2 2 2"/>'},
 {id:'pdfimg',tab:'사진으로',set:'pdf',group:'문서',name:'PDF를 사진으로',sub:'PDF 쪽을 JPG나 PNG 그림으로 바꿉니다',c:P,js:['lib/pdf-lib.min.js','lib/fflate.js','tools/pages.js'],
  icon:'<path d="M8 2.500h7l5 5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4.500a2 2 0 0 1 2-2zM15 2.500v5h5M6 17.500l4-4 3 3 2-2 5 4.500"/><circle cx="10" cy="9" r="1.200"/>'},
 {id:'pdfsmall',tab:'줄이기',set:'pdf',group:'문서',name:'PDF 용량 줄이기',sub:'스캔한 서류의 용량을 줄입니다',c:P,js:['lib/pdf-lib.min.js','lib/fflate.js','tools/pages.js'],
  icon:'<path d="M8 2.500h7l5 5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4.500a2 2 0 0 1 2-2zM15 2.500v5h5M13 9v4.500M11 11.700l2 2 2-2M10 17.500h6"/>'},
 {id:'excel',group:'문서',name:'엑셀 합치기',sub:'여러 엑셀 파일을 하나로 모읍니다',c:P,js:['lib/exceljs.min.js','tools/excel.js'],
  icon:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.300h18M3 14.600h18M9 4v16M15 4v16"/>'},
 {id:'hwpx',group:'문서',name:'한글 합치기',sub:'한글(hwpx) 문서를 순서대로 한 파일로 묶습니다',c:P,js:['lib/fflate.js','tools/hwpx.js'],
  icon:'<path d="M7 2.500h7l5 5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.500a2 2 0 0 1 2-2zM14 2.500v5h5M8.500 11h4M8.200 13.200h4.600M15.500 10.500v5.500M15.500 13h1.700"/><circle cx="10.500" cy="16.200" r="1.500"/>'},
];
const pic=t=>'<span class="pic" style="--c:'+t.c+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+t.icon+'</svg></span>';
T.pic=id=>pic(tools.find(t=>t.id===id));
const current=()=>tools.find(t=>'#'+t.id===location.hash);          // 없으면 홈
const groups=['영상','사진','소리','직인','문서'], of=g=>tools.filter(t=>t.group===g);

$('links').innerHTML='<a href="#home" class="tohome"><span class="pic" style="--c:#d9404a"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 11.500 12 4l8.500 7.500M6 9.500V20h12V9.500M10 20v-5.500h4V20"/></svg></span>홈</a>'+groups.map(g=>'<h3>'+g+'</h3>'+of(g).map(t=>'<a href="#'+t.id+'">'+pic(t)+t.name+'</a>').join('')).join('');
$('home').innerHTML=groups.map((g,i)=>'<section id="g'+i+'" style="--n:'+Math.min(3,of(g).length)+'"><h2>'+g+'</h2><div class="cards">'+of(g).map(t=>'<a href="#'+t.id+'">'+pic(t)+'<span><b>'+t.name+'</b><small>'+t.sub+'</small></span></a>').join('')+'</div></section>').join('');
$('more').innerHTML=tools.filter(t=>!t.view).map(t=>'<div class="tool" id="v-'+t.id+'" hidden></div>').join('');

let shown=null, homeY=0;                                            // 도구에서 뒤로 오면 홈에서 보던 자리로
$('home').onclick=e=>{if(e.target.closest('a'))homeY=scrollY};
for(const a of document.querySelectorAll('a[href="#home"]'))a.addEventListener('click',()=>{homeY=0;if(!current())scrollTo({top:0,behavior:'smooth'})});
async function show(){
  const t=current(), changed=shown!==t;shown=t;menu(false);
  for(const x of tools)$(x.view||'v-'+x.id).hidden=x!==t;
  $('home').hidden=!!t;document.body.classList.toggle('home',!t);
  if(!t){
    $('h').textContent='무엇을 맹글까요?';$('sub').textContent='설치 없이 바로 쓰는 영상, 사진, 문서 도구';document.title='맹글툴';document.body.classList.remove('wide');
    for(const a of $('links').querySelectorAll('a'))a.hash==='#home'?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
    $('tabs').hidden=false;$('tabs').setAttribute('aria-label','종류로 바로 가기');$('tabs').innerHTML=groups.map((g,i)=>'<button type="button" data-g="'+i+'">'+g+'</button>').join('');
    if(changed)scrollTo(0,homeY);return;
  }
  $('tabs').setAttribute('aria-label','같은 종류의 도구');$('h').textContent=t.name;$('sub').textContent=t.sub;document.title=t.name+' - 맹글툴';$('hpic').style.setProperty('--c',t.c);$('hpic').innerHTML=pic(t).replace(/^<span[^>]*>|<\/span>$/g,'');
  document.body.classList.toggle('wide',!!t.wide);
  for(const a of $('links').querySelectorAll('a'))a.hash==='#'+t.id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  const set=t.set?tools.filter(x=>x.set===t.set):[];$('tabs').hidden=!set.length;
  $('tabs').innerHTML=set.map(x=>'<a href="#'+x.id+'"'+(x===t?' aria-current="page"':'')+'>'+x.tab+'</a>').join('');
  if(changed)scrollTo(0,0);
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
$('tabs').onclick=e=>{const g=e.target.closest('[data-g]');if(g)$('g'+g.dataset.g).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};

/* 파일을 화면 아무 데나 놓으면 지금 열린 도구가 받는다 */
const drag=on=>document.body.classList.toggle('drag',on&&!!current()&&!T.busy[current().id]?.());
addEventListener('dragover',e=>{e.preventDefault();if([...e.dataTransfer.types].includes('Files'))drag(true)});
addEventListener('dragleave',e=>{if(!e.relatedTarget)drag(false)});
addEventListener('drop',e=>{e.preventDefault();drag(false);const f=[...e.dataTransfer.files],id=current()?.id;if(id&&f.length&&!T.busy[id]?.())T.drop[id]?.(f)});
show();
}
