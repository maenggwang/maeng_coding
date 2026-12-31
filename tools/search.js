/* 기능 검색: 이름, 비슷한 말, 초성, 오타로 도구를 찾는다. 새 도구를 넣으면 아래에 비슷한 말을 적어 준다 */
'use strict';
{
const WORDS={
split:'동영상 비디오 분할 쪼개기 자르기 조각 2분 패밀리앨범 컷',merge:'동영상 비디오 이어붙이기 붙이기 연결 병합 하나로',edit:'영상용량 동영상용량 동영상 비디오 편집 자르기 트림 회전 돌리기 용량줄이기 압축 무음 음소거 구간 화질',
audio:'음성 녹음 오디오 음악 mp3 wav 추출 벨소리 자르기 회의녹음 노래 사운드',record:'스크린 캡처 캡쳐 레코딩 화면녹화 모니터 녹화기 강의 화면촬영 ocam 오캠',
album:'사진첩 사진대장 앨범 활동사진 증빙 결과보고 사진붙이기 사진표 전지 콜라주',blur:'모자이크 블러 초상권 흐리게 가림 스티커 사진개인정보 이미지',photo:'이미지 그림 압축 용량 리사이즈 크기 heic jpg png 변환 아이폰 아이폰사진 축소',
seal:'도장 인감 스탬프 기관장 막도장 관인 도장만들기 제작 인장',stamp:'누끼 투명 배경제거 도장배경 서명 png 인감 스캔 사인',pdfmark:'날인 싸인 사인 전자서명 도장찍기 직인찍기 서명하기 계약서 인감 스탬프',
pdf:'피디에프 병합 묶기 하나로 이어붙이기 사진pdf 이미지pdf 변환',pdfcut:'피디에프 분할 자르기 추출 페이지추출 쪼개기 뽑기',pdfpages:'피디에프 페이지 회전 순서 삭제 쪽번호 페이지번호 편집 정렬 돌리기',pdfimg:'피디에프 이미지 그림 변환 jpg png 캡처',pdfsmall:'피디에프 압축 용량 축소 작게 스캔 메일첨부',pdfhide:'피디에프 마스킹 비식별 주민등록번호 주민번호 전화번호 모자이크 블라인드 삭제 검은칠 정보공개',
fill:'메일머지 자동작성 자동화 일괄 대량 수료증 상장 동의서 안내문 서식 양식 한글 hwpx hwp 이름넣기 이름표 엑셀한글 계획서 초대장 라벨',hwpx:'hwp 아래아한글 문서합치기 병합 묶기 취합 하나로',excel:'엑셀 xlsx csv 시트 병합 취합 통합 모으기 스프레드시트 하나로',exsplit:'xlsx csv 시트 분할 분리 담당자별 필터 쪼개기 스프레드시트',rename:'파일명 이름변경 일괄변경 번호매기기 사진이름 정리 파일정리',
mask:'마스킹 비식별 익명 가명 개인정보보호 챗gpt 클로드 ai 인공지능 상담일지 주민번호 이름가리기 블라인드 치환',count:'글자수 자수 단어수 바이트 byte 원고지 자소서 글자세기 카운트',won:'일금 한글금액 숫자 원정 영수증 견적서 계약서 돈 지출결의 숫자한글변환',date:'만나이 나이계산 디데이 d-day 기간 근속 달력 생년월일 며칠 개월 날수 이용기간 일수 연령 생일'};
const CH='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JU='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',JO=' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ',MIX={ㅘ:'ㅗㅏ',ㅙ:'ㅗㅐ',ㅚ:'ㅗㅣ',ㅝ:'ㅜㅓ',ㅞ:'ㅜㅔ',ㅟ:'ㅜㅣ',ㅢ:'ㅡㅣ',ㄳ:'ㄱㅅ',ㄵ:'ㄴㅈ',ㄶ:'ㄴㅎ',ㄺ:'ㄹㄱ',ㄻ:'ㄹㅁ',ㄼ:'ㄹㅂ',ㄽ:'ㄹㅅ',ㄾ:'ㄹㅌ',ㄿ:'ㄹㅍ',ㅀ:'ㄹㅎ',ㅄ:'ㅂㅅ'};
/* 한/영을 바꾸지 않고 친 글자도 알아본다: dudtkd → 영상 */
const KEY=Object.fromEntries([...'rRseEfaqQtTdwWczxvgkoiOjpuPhynbml'].map((k,i)=>[k,[...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎㅏㅐㅑㅒㅓㅔㅕㅖㅗㅛㅜㅠㅡㅣ'][i]]));
const code=c=>c.charCodeAt(0)-0xac00,syl=c=>c>='가'&&c<='힣';
const jamo=s=>[...s].map(c=>{const n=code(c);return syl(c)?CH[n/588|0]+(MIX[JU[(n%588)/28|0]]||JU[(n%588)/28|0])+(n%28?MIX[JO[n%28]]||JO[n%28]:''):MIX[c]||c}).join('');
const cho=s=>[...s].map(c=>syl(c)?CH[code(c)/588|0]:c).join('');
const flat=s=>s.normalize('NFC').toLowerCase().replace(/[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]/g,'');
function gap(a,b,max){if(Math.abs(a.length-b.length)>max)return 99;let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[b.length]}
/* 찾는 말 하나가 도구의 말 하나와 얼마나 가까운지 0~10 */
function near(q,w){
  if(q===w)return 10;if(!q||!w)return 0;
  const a=jamo(q),b=jamo(w);if(b.startsWith(a))return 6+3*a.length/b.length;
  if(q.length>1&&w.includes(q))return 6+2*q.length/w.length;if(w.length>1&&q.includes(w))return 4+4*w.length/q.length;
  if(/^[ㄱ-ㅎ]{2,}$/.test(q)&&cho(w).includes(q))return 5+3*q.length/w.length;
  if(a.length>=4&&/[가-힣a-z]/.test(q)){const m=a.length>=9?2:1,d=gap(a,b,m);if(d<=m)return 6-d*1.2;const e=a.length>=7&&b.length>a.length?gap(a,b.slice(0,a.length),m):99;if(e<=m)return 4.5-e}
  return 0}
const STOP=new Set('방법 하는법 하는방법 하는 하기 기능 도구 툴 프로그램 해줘 좀 어떻게 싶어 싶다 싶은데 싶어요 에서 으로 있는 여러 한번에 싸이트 사이트 앱 무료 하고 파일 그리고'.split(' '));
const VERB=[[/^(자르|잘라|짜르|짤라|잘르).*/,'자르기'],[/^(합치|합쳐|합친|합칠|합침).*/,'합치기'],[/^(나누|나눠|나눈|나눌|나뉘).*/,'나누기'],[/^(줄이|줄여|줄인|줄일).*/,'줄이기'],[/^(가리|가려|가린|가릴).*/,'가리기'],[/^(바꾸|바꿔|바꾼|바꿀).*/,'바꾸기'],[/^(지우|지워|지운|지울).*/,'지우기'],[/^(만들|만드).*/,'만들기'],[/^(찍기|찍어|찍는|찍을|찍고).*/,'찍기'],[/^(돌리|돌려|돌린|돌릴).*/,'돌리기'],[/^(붙이|붙여|붙인|붙일).*/,'붙이기'],[/^(세기|세는|세어|셀).*/,'세기'],[/^(이어|잇기|잇는).*/,'이어붙이기'],[/^(쪼개|쪼갠|쪼갤).*/,'쪼개기'],[/^녹화.*/,'녹화'],[/^(누구|몇살|몇세|살).*/,'나이']];
const tail=w=>w.length>2?w.replace(/(에서|으로|에게|까지|부터|이랑|하고|에다|들을|들|을|를|은|는|이|가|에|의|로|와|과|도|만)$/,''):w;
const token=t=>{for(const [r,v] of VERB)if(r.test(t))return v;return t};
let index=null;
T.find=(tools,query)=>{
  index??=tools.map(t=>({t,name:[...t.name.split(/[ ·]/).map(flat),flat(t.name)].filter(Boolean),kw:((WORDS[t.id]||'')+' '+t.group.replace('·',' ')).split(' ').map(flat).filter(Boolean),sub:t.sub.split(/[ ,·]/).map(w=>token(tail(flat(w)))).filter(w=>w.length>1)}));
  const run=q=>{
    const raw=q.split(/\s+/).map(flat).filter(Boolean),ws=raw.filter(w=>!STOP.has(w)).map(w=>({a:w,b:token(tail(w))})),all=flat(q);if(!all)return[];if(!ws.length)ws.push({a:all,b:all});
    const best=(list,w)=>Math.max(0,...list.map(x=>Math.max(near(w.a,x),w.b===w.a?0:near(w.b,x)*.97)));
    const r=index.map(x=>{let sum=0,hit=0;for(const w of ws){const v=Math.max(best(x.name,w)*1.15,best(x.kw,w),best(x.sub,w)*.6);if(v>=2.5){sum+=v;hit++}}
      if(ws.length>1){const v=near(all,x.name.at(-1));if(v>5){sum=Math.max(sum,v*ws.length*1.1);hit=Math.max(hit,1)}}return{t:x.t,hit,s:sum/ws.length}}).filter(x=>x.hit);
    if(!r.length)return r;const h=Math.max(...r.map(x=>x.hit)),top=Math.max(...r.filter(x=>x.hit===h).map(x=>x.s));return r.filter(x=>x.hit===h&&x.s>=top*.62).sort((a,b)=>b.s-a.s)};
  let r=run(query);
  if((!r.length||r[0].s<5)&&/^[a-zA-Z\s]{3,}$/.test(query)){const k=[...query].map(c=>KEY[c]||KEY[c.toLowerCase()]||c).join(''),z=index.map(x=>({t:x.t,s:Math.max(...k.split(/\s+/).filter(Boolean).map(w=>Math.max(...[...x.name.map(n=>[n,1.15]),...x.kw.map(n=>[n,1])].map(([n,m])=>{const j=jamo(n);return m*(j===w?10:j.startsWith(w)||w.startsWith(j)&&n.length>1?7:0)}))))})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s);if(z.length)r=z.filter(x=>x.s>=z[0].s*.6)}
  return r.slice(0,8).map(x=>x.t)};
}
