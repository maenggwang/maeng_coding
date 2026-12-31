/* 글 개인정보 가리기, 글자 수 세기, 금액 한글로, 날짜·나이 계산 */
'use strict';
{
const el=T.el,area=(id,ph,rows=7)=>el('textarea',{id,placeholder:ph,rows,spellcheck:false}),fld=(t,...k)=>el('label',{className:'f'},t,...k);
const copy=(t,get)=>{const b=el('button',{type:'button',className:'dark'},t);b.onclick=async()=>{const v=get();if(!v)return;try{await navigator.clipboard.writeText(v)}catch{const a=el('textarea',{value:v,style:'position:fixed;opacity:0'});document.body.append(a);a.select();document.execCommand('copy');a.remove()}b.textContent='복사했습니다';setTimeout(()=>b.textContent=t,1500)};return b};
const rows=a=>a.map(([k,v,big])=>el('div',{className:'kv'+(big?' top':'')},el('span',{},k),el('b',{},v)));

T.make.mask=root=>{
  T.busy.mask=()=>false;let mode='tag',map=new Map();
  const src=area('mask-src','상담일지나 회의록을 붙여 넣으세요',8),names=el('input',{type:'text',id:'mask-names',placeholder:'예: 홍길동, 김영희'}),res=area('mask-out','',8),chips=el('div',{className:'btns'}),info=T.stat(),back=area('mask-back','AI가 써 준 답을 붙여 넣으세요',6),done=area('mask-done','',6);res.readOnly=done.readOnly=true;
  const list=()=>[...new Set(names.value.split(/[,\n]/).map(s=>s.trim()).filter(s=>s.length>1))].sort((a,b)=>b.length-a.length),esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const SUR='김이박최정강조윤장임한오서신권황안송류유전홍고문양손배백허남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용';
  function run(){
    const s=src.value,L=list();map=new Map();const n={},kinds=[...L.map(x=>({name:'이름',re:new RegExp(esc(x),'g')})),...T.secret],hits=[];
    for(const k of kinds)for(const h of s.matchAll(k.re)){const a=h.index,b=a+h[0].length;if(!hits.some(q=>a<q.b&&b>q.a))hits.push({a,b,t:h[0],k:k.name})}
    hits.sort((x,y)=>x.a-y.a);let o='',at=0;const sum={};
    for(const h of hits){let r;if(mode==='tag'){r=[...map].find(([,v])=>v===h.t)?.[0];if(!r){n[h.k]=(n[h.k]||0)+1;r='['+h.k+n[h.k]+']';map.set(r,h.t)}}
      else r=h.k==='이름'?h.t[0]+(h.t.length>2?'*'.repeat(h.t.length-2)+h.t.at(-1):'*'):h.k==='주민번호'?h.t.replace(/\d/g,(d,i)=>i<6?d:'*'):h.k==='이메일'?h.t.replace(/^(.{1,2})[^@]*/,'$1***'):h.k==='전화'?h.t.replace(/\d{3,4}(?=\D?\d{4}$)/,m=>'*'.repeat(m.length)):h.t.replace(/[\d가-힣]/g,'*');
      o+=s.slice(at,h.a)+r;at=h.b;sum[h.k]=(sum[h.k]||0)+1}res.value=o+s.slice(at);
    info.say(!s?'':hits.length?'가린 곳: '+Object.entries(sum).map(([k,v])=>k+' '+v).join(', ')+'. 빠진 것이 없는지 꼭 읽어 보세요.':'찾은 개인정보가 없습니다. 이름은 위 칸에 직접 적어 주세요.');
    const c=new Set();for(const h of s.matchAll(/(?:이름|성명|성함|이용자|훈련생|대상자|보호자)\s*[:：]\s*([가-힣]{2,4})(?![가-힣])|([가-힣]{2,4})\s?(?=님|씨|이용자|훈련생|어르신|선생님|팀장|과장|사회복지사)/g)){const v=h[1]||h[2];if(v.length===3&&SUR.includes(v[0])&&!L.includes(v))c.add(v)}
    chips.replaceChildren(...(c.size?[el('span',{className:'hint'},'이름인가요?')]:[]),...[...c].slice(0,8).map(v=>el('button',{type:'button',className:'lite',onclick:()=>{names.value=[names.value.trim().replace(/,$/,''),v].filter(Boolean).join(', ');run()}},v+' 넣기')));chips.hidden=!c.size;rev.hidden=mode!=='tag';undo()}
  function undo(){let t=back.value;for(const [k,v] of [...map].reverse())t=t.replace(new RegExp('\\[\\s*'+esc(k.slice(1,-1))+'\\s*\\]|'+esc(k.slice(1,-1))+'(?!\\d)','g'),()=>v);done.value=t}
  src.oninput=names.oninput=run;back.oninput=undo;
  const rev=el('div',{className:'tool'},el('h2',{style:'margin:10px 0 0'},'AI 답변을 원래 이름으로 되돌리기'),back,done,copy('되돌린 글 복사',()=>done.value));
  root.append(fld('원래 글',src),fld('가릴 이름 (쉼표로 구분)',names),chips,T.seg([['tag','번호표로 바꾸기'],['star','별표로 가리기']],mode,v=>{mode=v;run()},'가리는 방식'),info,fld('가린 글',res),copy('가린 글 복사',()=>res.value),rev,
    T.html('<details><summary>알아두실 점</summary><p>번호표로 바꾸면 홍길동이 [이름1]이 됩니다. AI에 붙여 답을 받은 뒤 아래 칸에 넣으면 원래 이름으로 되돌립니다. 이 화면을 닫으면 짝은 사라집니다.</p><p>주민번호, 전화, 이메일, 계좌·카드번호, 생년월일, 주소를 찾습니다. 빠뜨리거나 잘못 찾을 수 있으니 붙이기 전에 한 번 읽어 보세요. 장애 유형이나 가족 상황처럼 누구인지 짐작할 수 있는 내용은 직접 고쳐야 합니다.</p></details>'));run();
};

T.make.count=root=>{
  T.busy.count=()=>false;const src=area('count-src','글을 붙여 넣으세요',10),lim=el('input',{type:'number',id:'count-lim',inputMode:'numeric',min:0,placeholder:'예: 500'}),box=el('div',{}),bar=T.stat();let sp=true;
  const len=s=>typeof Intl!=='undefined'&&Intl.Segmenter?[...new Intl.Segmenter('ko',{granularity:'grapheme'}).segment(s)].length:[...s].length;
  function run(){const t=src.value.replace(/\r/g,''),a=len(t.replace(/\n/g,'')),b=len(t.replace(/\s/g,'')),n2=[...t.replace(/\n/g,'')].reduce((v,c)=>v+(c.charCodeAt(0)<128?1:2),0),L=+lim.value,now=sp?a:b;
    box.replaceChildren(...rows([['공백 포함',a.toLocaleString()+'자',1],['공백 제외',b.toLocaleString()+'자',1],['낱말',(t.trim()?t.trim().split(/\s+/).length:0).toLocaleString()+'개'],['바이트 (한글 2바이트)',n2.toLocaleString()+'B'],['바이트 (UTF-8, 한글 3바이트)',new TextEncoder().encode(t.replace(/\n/g,'')).length.toLocaleString()+'B'],['200자 원고지',Math.ceil(a/200)+'장']]));
    bar.say(L>0?(now>L?(now-L).toLocaleString()+'자 넘었습니다':(L-now).toLocaleString()+'자 더 쓸 수 있습니다'):'',L>0&&now>L)}
  src.oninput=lim.oninput=run;root.append(src,box,fld('글자 수 제한',lim),T.seg([[true,'공백 포함'],[false,'공백 제외']],sp,v=>{sp=v;run()},'제한 기준'),bar,T.html('<p class="hint">줄바꿈은 글자 수에 넣지 않습니다. 사이트마다 세는 법이 조금 다를 수 있습니다.</p>'));run();
};

T.won=s=>{if(/^0+$/.test(s))return'영';const D='영일이삼사오육칠팔구',U=['','십','백','천'],G=['','만','억','조','경'];s=s.replace(/^0+/,'');let o='';for(let g=Math.ceil(s.length/4)-1;g>=0;g--){const p=s.slice(Math.max(0,s.length-(g+1)*4),s.length-g*4);let q='';[...p].forEach((c,i)=>{if(c!=='0')q+=D[c]+U[p.length-1-i]});if(q)o+=q+G[g]}return o};
T.make.won=root=>{
  T.busy.won=()=>false;const inp=el('input',{type:'text',id:'won-in',inputMode:'numeric',placeholder:'예: 1,234,000',autocomplete:'off'}),st=T.stat(),box=el('div',{className:'tool',style:'gap:10px'});
  function run(){const s=inp.value.replace(/[,\s원₩]/g,'');box.replaceChildren();if(!s){st.say('');return}if(!/^\d{1,20}$/.test(s)){st.say('숫자만 적어 주세요. 20자리까지 됩니다.',true);return}st.say('');
    const n=BigInt(s).toLocaleString('ko-KR'),k=T.won(s);for(const t of ['일금 '+k+'원정','일금 '+k+'원정 (₩'+n+')','금 '+n+'원 (금 '+k+'원)',k+'원']){const c=copy('복사',()=>t);c.className='lite';box.append(el('div',{className:'line'},el('span',{},t),c))}}
  inp.oninput=run;root.append(fld('금액',inp),st,box,T.html('<p class="hint">영수증, 지출결의서, 계약서에 쓰는 한글 금액입니다. 변조를 막으려고 일백, 일천처럼 일을 붙여 적습니다.</p>'));run();
};

T.make.date=root=>{
  T.busy.date=()=>false;let mode='age',unit='d',inc=true;const DAY=864e5,W='일월화수목금토';
  const today=()=>{const d=new Date();return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()))},iso=d=>d.toISOString().slice(0,10),full=d=>d.getUTCFullYear()+'년 '+(d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일 ('+W[d.getUTCDay()]+')';
  const read=t=>{const m=t.trim().match(/^(\d{4})\D{0,3}(\d{1,2})\D{0,3}(\d{1,2})\D{0,2}$/);if(!m)return null;const d=new Date(Date.UTC(+m[1],m[2]-1,+m[3]));return d.getUTCMonth()===m[2]-1&&d.getUTCDate()===+m[3]&&+m[1]>1800?d:null};
  const add=(d,n)=>{const y=d.getUTCFullYear(),m=d.getUTCMonth()+n,last=new Date(Date.UTC(y,m+1,0)).getUTCDate();return new Date(Date.UTC(y,m,Math.min(d.getUTCDate(),last)))};
  const ymd=(a,b)=>{let n=(b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth();if(add(a,n)>b)n--;return[Math.floor(n/12),n%12,Math.round((b-add(a,n))/DAY)]};
  const inp=(id,v)=>el('input',{type:'text',id,inputMode:'numeric',placeholder:'예: 19900315',value:v,autocomplete:'off'}),b=inp('date-birth',''),on=inp('date-on',iso(today())),f=inp('date-from',''),t=inp('date-to',iso(today())),s=inp('date-start',iso(today())),n=el('input',{type:'number',id:'date-n',value:'30',inputMode:'text'}),chk=el('input',{type:'checkbox',checked:true,id:'date-inc'});
  const box=el('div',{}),st=T.stat(),pane={age:el('div',{className:'two'},fld('생년월일',b),fld('기준일',on)),span:el('div',{className:'tool',style:'gap:8px'},el('div',{className:'two'},fld('시작일',f),fld('종료일',t)),el('label',{className:'chk'},chk,'첫날도 하루로 세기')),after:el('div',{className:'tool',style:'gap:10px'},el('div',{className:'two'},fld('기준일',s),fld('더할 수 (빼려면 -)',n)),T.seg([['d','일'],['w','주'],['m','개월'],['y','년']],unit,v=>{unit=v;run()},'단위'))};
  function run(){for(const k in pane)pane[k].hidden=k!==mode;box.replaceChildren();st.say('');const bad=(...a)=>{const x=a.filter(i=>i.value.trim()&&!read(i.value));if(x.length)st.say('"'+x[0].value+'"는 없는 날짜이거나 읽을 수 없습니다. 19900315처럼 적어 주세요.',true);return a.some(i=>!read(i.value))};
    if(mode==='age'){if(bad(b,on))return;const x=read(b.value),y=read(on.value);if(x>y){st.say('생년월일이 기준일보다 뒤입니다.',true);return}let [a,m,d]=ymd(x,y);/* 2월 29일생은 평년에 3월 1일부터 한 살을 더한다 */if(x.getUTCDate()===29&&x.getUTCMonth()===1&&y.getUTCMonth()===1&&y.getUTCDate()===28&&m===0&&d===0){a--;m=11;d=30}const yy=y.getUTCFullYear()-x.getUTCFullYear();
      box.append(...rows([['만 나이',a+'세',1],['정확히',a+'년 '+m+'개월 '+d+'일'],['연 나이 (올해 − 태어난 해)',yy+'세'],['세는나이',yy+1+'세']]))}
    if(mode==='span'){if(bad(f,t))return;const x=read(f.value),y=read(t.value);if(x>y){st.say('종료일이 시작일보다 앞입니다.',true);return}const e=new Date(+y+(chk.checked?DAY:0)),N=Math.round((e-x)/DAY),[a,m,d]=ymd(x,e);let w=0;for(let q=+x+(chk.checked?0:DAY);q<=+y;q+=DAY){const k=new Date(q).getUTCDay();if(k&&k<6)w++}
      box.append(...rows([['날짜 수',N.toLocaleString()+'일',1],['기간',[a&&a+'년',m&&m+'개월',(d||!(a||m))&&d+'일'].filter(Boolean).join(' '),1],['주',Math.floor(N/7)+'주 '+N%7+'일'],['평일 (주말만 뺌)',w.toLocaleString()+'일']]))}
    if(mode==='after'){if(bad(s)||n.value===''||!Number.isInteger(+n.value)||Math.abs(+n.value)>40000)return;const x=read(s.value),k=+n.value,y=unit==='d'?new Date(+x+k*DAY):unit==='w'?new Date(+x+k*7*DAY):add(x,unit==='m'?k:k*12),D=Math.round((y-today())/DAY);
      box.append(...rows([['날짜',full(y),1],['오늘부터',D?Math.abs(D).toLocaleString()+(D>0?'일 뒤':'일 전'):'오늘']]))}}
  for(const i of [b,on,f,t,s,n])i.oninput=run;chk.onchange=run;
  root.append(T.seg([['age','만 나이'],['span','기간'],['after','며칠 뒤']],mode,v=>{mode=v;run()},'계산 종류'),...Object.values(pane),st,box,T.html('<p class="hint">평일은 토요일과 일요일만 뺀 숫자입니다. 공휴일은 따로 빼 주세요.</p>'));run();
};
}
