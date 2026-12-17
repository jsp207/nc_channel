// @ts-nocheck
// 상품 콘텐츠 관리 v0.4.1 (12-17) : 목록 · 등록을 한 파일(product-content-v041.html)에서 연다
// 주소 규칙(상품 전시 관리 v0.4.1 product-v041.html과 같음) : 파라미터 없음 = 목록, ?view=new = 등록, ?id=콘텐츠 ID = 상세
//  화면 전환은 새로고침 없이 history.pushState로 하고, 뒤로 가기 · 앞으로 가기도 같은 규칙으로 그린다
// 기준 : 12-17 전달 시안 캡처 2장(목록 · 등록)
//  - 목록 : 조회 조건(콘텐츠명 / 콘텐츠 ID) · 검색어 · 분류 · 상품 유형 / [초기화] [조회]
//           → 조회 결과 총 N건(No. · 콘텐츠 ID · 콘텐츠명 · 분류 · 상품 유형 · 적용 상품 수 · 최종 수정자 · 최종 수정 일시) → 페이지 번호 · [등록]
//           [등록]을 누르면 같은 파일의 등록 화면(?view=new)으로 바꾼다
//  - 등록 : [상품 콘텐츠 | 상품정보고시(TBD)] 탭 → 콘텐츠 정보([불러오기]) : 콘텐츠명* · 상품 유형* · 본문*(에디터) → [취소] [저장]
//           [저장] : 필수값 확인 → 등록 확인 → 콘텐츠 ID 자동 채번(6자리) · 분류 'EPC 콘텐츠' · 적용 상품 수 0 → 목록으로 돌아감
//           [취소] · 뒤로 가기 : 작성 중인 내용이 있으면 삭제 확인 후 목록으로 돌아감
//  - 상품 유형 = EPC LV3 서비스 유형(src/data/epc-codes.json). LV2별로 묶어 보여 준다. 미확정 LV3(SKB기업솔루션)은 고를 수 없다
// 전제(미확정) 표시
//  - 분류 : 시안 목록에는 'EPC 콘텐츠'만 있다. 상품정보고시 탭이 TBD라서 '상품정보고시'는 미확정 항목으로만 보여 준다
//  - 불러오기 : 기존 콘텐츠를 골라 본문을 복사한다고 보고 만들었다(콘텐츠명은 복사하지 않음, 상품 유형은 비어 있을 때만 채움)
//  - 콘텐츠명 최대 글자 수(50자)는 미확정
//  - 12-17 적용 상품 수 : 상품 그룹 관리 '적용 전시 수'와 같은 방식으로 상품 전시 데이터에서 센다(샘플 고정값 cnt는 쓰지 않음)
//    적용 전시 = 연결 상품(첫 번째 PO)의 LV3가 이 콘텐츠의 상품 유형과 같은 상품 전시. PS 상품 전시는 뺀다(product-group-store.ts applied와 같은 판정)
//    전제(미확정) : 콘텐츠를 상품 유형으로만 붙인다고 보고 포함 방식은 '상품 유형' 하나다. 전시별 직접 지정 · 제외는 아직 없다
//    상세의 [적용 전시 상품] 팝업도 상품 그룹 관리 상세 팝업과 같은 구성(총 N건 · 전시 ID · 버전 · 전시명 · 전시 채널 · 운영 상태 · 포함 방식 · [확인])
//  - 12-17 상세 추가 : 목록의 콘텐츠 ID를 누르면 상세(?id=콘텐츠 ID). 상세 시안이 없어 결제관리 상세 모양(기본 정보 · 본문 · 처리 정보, [목록])으로 보여 준다
//    상세 항목(콘텐츠 ID · 분류 · 콘텐츠명 · 상품 유형 · 적용 상품 수 · 최종 수정자 · 최종 수정 일시 · 본문)은 목록 열 기준으로 정했다(미확정). 수정 화면은 이번 범위에 없다
import "./admin-shell.css";
import "./payment2.css";
import "./payment4.css";
import "./payment6.css";
import "./list-unified.css";
import "./product-group.css";          // 적용 전시 상품 팝업 : 상품 그룹 관리와 같은 운영 상태 글자색(.pg-st) · 버튼 간격(.pg-ml)
import "./product-content-v041.css";
import { requireAuthentication } from "./auth";
import { LV3S, lv2sOf, lv3sOf, isTbd } from "./data/epc";
import { dispRows, typeOf, chName } from "./product-group-store";

requireAuthentication();

const FILE = 'product-content-v041.html';
const URLS = { list: FILE, form: `${FILE}?view=new`, detail: `${FILE}?id=` };
const urlOf = (view, id) => view === 'detail' ? URLS.detail + encodeURIComponent(id) : URLS[view];
const SKEY = 'nova.product-content-v041.v1';
const QP = () => new URLSearchParams(location.search);
const viewOf = () => QP().get('view') === 'new' ? 'form' : QP().get('id') ? 'detail' : 'list';
let PAGE = viewOf(), DID = QP().get('id') || '';
const SIZE = 10, NM_MAX = 50;
const USER = '김수정(123457)';
const CLS = ['EPC 콘텐츠'];                       // 분류. 상품정보고시는 미확정(TBD)
const CLS_TBD = ['상품정보고시'];
const $ = s => document.querySelector(s);
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);
const dotAt = s => String(s || '').replace(/-/g, '.');
const nowTs = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const svg = (p, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${p}</svg>`;
const CLR = svg('<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="m9 9 6 6M15 9l-6 6" stroke="#fff"/>');

/* ================= 데이터 ================= */
// 시안 1페이지 10건(000100 ~ 000091)은 캡처 값 그대로. 나머지 90건은 샘플로 만든다
const TOP = [
  ['5G 프리미엄 이용 안내', '이동전화 요금제형', 0, '김지훈', '2026-04-15 17:45'],
  ['T 우주패스 혜택 안내', '플랫폼', 45, '이서연', '2026-04-15 16:20'],
  ['로밍 요금제 유의사항', '로밍 요금제', 12, '박민수', '2026-04-15 14:08'],
  ['갤럭시 S26 구매 안내', '이동전화형', 8, '최유진', '2026-04-14 18:32'],
  ['결합 할인 혜택 안내', '이동전화 서비스 기반 옵션형', 30, '정하늘', '2026-04-14 15:10'],
  ['청소년 요금제 이용 안내', '이동전화 요금제형', 0, '한도윤', '2026-04-14 11:45'],
  ['폰 안심 보험 유의사항', '보험형', 19, '윤서진', '2026-04-13 16:30'],
  ['T 데이 혜택 안내', '플랫폼', 27, '강민지', '2026-04-13 13:25'],
  ['스마트기기 상품 안내', 'Wearable형', 0, '오지훈', '2026-04-12 17:05'],
  ['아이폰 17 구매 안내', '이동전화형', 3, '배수아', '2026-04-12 10:40'],
];
const NAMES = ['요금제 변경 유의사항', '데이터 쉐어링 이용 안내', '가족 결합 혜택 안내', '해외 로밍 패스 안내', '태블릿 요금제 안내', '워치 데이터 요금제 안내',
  '분실 파손 보험 안내', '멤버십 혜택 안내', '키즈폰 이용 안내', 'IoT 회선 이용 안내', '앱 서비스 구독 안내', '번호이동 유의사항', '기기변경 혜택 안내',
  '중고폰 반납 프로그램 안내', '부가서비스 해지 안내', '5G 요금제 비교 안내', '갤럭시 탭 구매 안내', '에어팟 구매 안내', '기업 회선 이용 안내', '클럽 혜택 안내'];
const PEOPLE = ['김지훈', '이서연', '박민수', '최유진', '정하늘', '한도윤', '윤서진', '강민지', '오지훈', '배수아'];
const TYS = () => Object.keys(LV3S).filter(k => !isTbd(k));
const bodyOf = (nm, ty) => `<h3>${esc(nm)}</h3><p>${esc(ty)} 상품 가입 고객에게 보여 주는 안내 콘텐츠입니다.</p><ol><li>가입 전 이용 조건을 확인해 주세요.</li><li>혜택 적용 기간과 유의사항은 상품마다 다를 수 있습니다.</li></ol>`;
function seed() {
  const out = TOP.map(([nm, ty, , by, upd], i) => ({ id: String(100 - i).padStart(6, '0'), nm, cls: CLS[0], ty, by: `${by}(123456)`, upd, body: bodyOf(nm, ty) }));
  const tys = TYS(), base = new Date(2026, 3, 12, 9, 30);
  for (let n = 90; n >= 1; n--) {
    const k = 90 - n, nm = NAMES[k % NAMES.length] + (k >= NAMES.length ? ` ${Math.floor(k / NAMES.length) + 1}` : ''), ty = tys[(k * 7) % tys.length];
    const d = new Date(base.getTime() - (k + 1) * 7.3 * 3600e3), p = x => String(x).padStart(2, '0');
    out.push({ id: String(n).padStart(6, '0'), nm, cls: CLS[0], ty, by: `${PEOPLE[k % PEOPLE.length]}(123456)`, upd: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`, body: bodyOf(nm, ty) });
  }
  return out;
}
function load() { try { const l = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (Array.isArray(l) && l.length) return l; } catch { /* 저장소 없음 */ } return seed(); }
const ROWS = load();
const saveRows = () => { try { localStorage.setItem(SKEY, JSON.stringify(ROWS)); return true; } catch { return false; } };
// 적용 전시 : 상품 전시 중 연결 상품 LV3 = 이 콘텐츠의 상품 유형(PS 상품 전시 제외). [{ r: 전시 행, how: 'ty' }]
const appliedOf = c => dispRows().filter(d => d.kind !== 'ps' && typeOf(d.conn)?.ty === c.ty).map(d => ({ r: d, how: 'ty' }));
const nextId = () => String(Math.max(0, ...ROWS.map(r => +r.id)) + 1).padStart(6, '0');

/* ================= 공통 UI ================= */
const crumb = a => `<nav class="crumb" aria-label="현재 위치">${['홈', '상품 관리', ...a].map((c, i, all) => i === all.length - 1 ? `<b>${esc(c)}</b>` : esc(c)).join('<span aria-hidden="true">›</span>')}</nav>`;
const opts = (arr, v, all) => (all != null ? `<option value="">${esc(all)}</option>` : '') + arr.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${val === v ? 'selected' : ''}>${esc(lab)}</option>`; }).join('');
// 상품 유형 : LV1 상품의 LV2별 묶음. 미확정 LV3는 고를 수 없다
const tyOpts = (v, first, firstDisabled) => `<option value="" ${firstDisabled ? 'disabled' : ''} ${v ? '' : 'selected'}>${esc(first)}</option>`
  + lv2sOf('상품').map(g => { const l = lv3sOf(g); return l.length ? `<optgroup label="${esc(g)}">${l.map(k => `<option value="${esc(k)}" ${k === v ? 'selected' : ''} ${isTbd(k) ? 'disabled' : ''}>${esc(k)}${isTbd(k) ? ' (미확정)' : ''}</option>`).join('')}</optgroup>` : ''; }).join('');
const clsOpts = v => opts(CLS, v, '전체') + CLS_TBD.map(c => `<option value="" disabled>${esc(c)} (미확정)</option>`).join('');
const clearInp = (attrs, val, ph, max) => `<span class="pc4-inp"><input type="text" ${attrs} value="${esc(val)}" placeholder="${esc(ph)}" ${max ? `maxlength="${max}"` : ''}><button type="button" class="pc4-x" data-a="clr" aria-label="입력값 지우기" ${val ? '' : 'hidden'}>${CLR}</button></span>`;
const PG_IC = { first: '<path d="M7 6v12M17 6l-6 6 6 6"/>', prev: '<path d="m15 6-6 6 6 6"/>', next: '<path d="m9 6 6 6-6 6"/>', last: '<path d="M17 6v12M7 6l6 6-6 6"/>' };
function pager(total, cur, act) {
  const tot = Math.max(1, Math.ceil(total / SIZE)); cur = Math.min(cur, tot);
  const B = (p, ic, lab, dis) => `<button type="button" class="pc4-pi" data-a="${act}" data-p="${p}" ${dis ? 'disabled' : ''} aria-label="${lab}">${svg(PG_IC[ic])}</button>`;
  const s = Math.floor((cur - 1) / 10) * 10 + 1, e = Math.min(tot, s + 9);
  let h = `<nav class="pager" aria-label="페이지">${B(1, 'first', '첫 페이지', cur <= 1)}${B(cur - 1, 'prev', '이전 페이지', cur <= 1)}`;
  for (let i = s; i <= e; i++) h += `<button type="button" class="${i === cur ? 'on' : ''}" data-a="${act}" data-p="${i}" ${i === cur ? 'aria-current="page"' : ''}>${i}</button>`;
  return h + `${B(cur + 1, 'next', '다음 페이지', cur >= tot)}${B(tot, 'last', '마지막 페이지', cur >= tot)}</nav>`;
}
const sliceP = (rows, p) => rows.slice((p - 1) * SIZE, p * SIZE);
function toast(msg) { const r = $('#toast-root'); r.innerHTML = `<div class="toast" role="status"><span>${esc(msg)}</span></div>`; clearTimeout(toast.t); toast.t = setTimeout(() => r.innerHTML = '', 3000); }
// 화면 전환 : 같은 파일 안에서 목록 · 등록 · 상세. 등록으로 갈 때마다 입력값을 새로 시작한다
function go(view, msg, replace, id = '') {
  PAGE = view; DID = view === 'detail' ? id : '';
  history[replace ? 'replaceState' : 'pushState'](null, '', urlOf(view, DID));
  UI.tab = 'content';
  if (view === 'form') { UI.src = false; initForm(); }
  UI.modal = null; render(); window.scrollTo(0, 0);
  if (msg) toast(msg);
}

/* ================= 상태 ================= */
const F0 = () => ({ key: 'nm', q: '', cls: '', ty: '' });
const UI = { f: F0(), fA: F0(), page: 1, tab: 'content', fm: null, fm0: '', modal: null };

/* ================= 목록 ================= */
function listRows(f = UI.fA) {
  const q = f.q.trim().toLowerCase();
  return ROWS.filter(r => (!q || String(f.key === 'id' ? r.id : r.nm).toLowerCase().includes(q)) && (!f.cls || r.cls === f.cls) && (!f.ty || r.ty === f.ty))
    .sort((a, b) => b.upd.localeCompare(a.upd) || b.id.localeCompare(a.id));
}
function vList() {
  const f = UI.f, rows = listRows(), P = sliceP(rows, UI.page), start = rows.length - (UI.page - 1) * SIZE;
  return `${crumb(['상품 콘텐츠 관리'])}<h1 class="lst-title">상품 콘텐츠 관리</h1>
  <form class="lst-filter pc4-filter" autocomplete="off" onsubmit="return false"><div class="lf-row">
   <span class="lf-g"><label class="lf-l" for="fKey">조회 조건</label><select id="fKey" data-f="key">${opts([['nm', '콘텐츠명'], ['id', '콘텐츠 ID']], f.key)}</select></span>
   <span class="lf-g pc4-q"><label class="lf-l" for="fQ">검색어</label>${clearInp('id="fQ" data-f="q" data-enter="search"', f.q, '검색어를 입력하세요', 50)}</span>
   <span class="lf-g"><label class="lf-l" for="fCls">분류</label><select id="fCls" data-f="cls">${clsOpts(f.cls)}</select></span>
   <span class="lf-g"><label class="lf-l" for="fTy">상품 유형</label><select id="fTy" data-f="ty">${tyOpts(f.ty, '전체')}</select></span>
   <span class="lf-acts"><button type="button" class="btn dark" data-a="reset">초기화</button><button type="button" class="btn pri" data-a="search">조회</button></span></div></form>
  <div class="pm3-bar"><h2 class="lst-count">조회 결과 <span>총 <b>${rows.length}</b>건</span></h2></div>
  <div class="tw"><table class="tbl lst-table pc4-list"><colgroup><col class="c-no"><col class="c-id"><col><col class="c-cls"><col class="c-ty"><col class="c-cnt"><col class="c-by"><col class="c-at"></colgroup>
   <thead><tr><th>No.</th><th>콘텐츠 ID</th><th>콘텐츠명</th><th>분류</th><th>상품 유형</th><th>적용 상품 수</th><th>최종 수정자</th><th>최종 수정 일시</th></tr></thead>
   <tbody>${P.map((r, i) => `<tr><td class="num">${start - i}</td><td class="num"><a class="pc4-lk" href="${urlOf('detail', r.id)}" data-a="open" data-id="${r.id}" title="상세 화면으로 이동">${r.id}</a></td><td class="l" title="${esc(r.nm)}">${esc(r.nm)}</td><td class="l">${esc(r.cls)}</td><td class="l">${esc(r.ty)}</td><td class="num">${appliedOf(r).length}</td><td class="num">${esc(r.by)}</td><td class="num">${dotAt(r.upd)}</td></tr>`).join('')
    || '<tr><td colspan="8" class="empty">조회 결과가 없습니다.</td></tr>'}</tbody></table></div>
  <div class="lst-bottom">${pager(rows.length, UI.page, 'pg')}<div class="lst-foot"><a class="btn pri lg" href="${URLS.form}" data-a="new">등록</a></div></div>`;
}

/* ================= 등록 : 에디터 ================= */
// 시안 툴바 순서 : B · i · U · A⋮ | 왼쪽 정렬 · 가운데 정렬 · 번호 목록 · ¶⋮ | 링크 · 이미지 · +⋮ | 실행 취소 · 다시 실행 · 더 보기
// 프로토타입이라 document.execCommand로 서식을 넣는다. ⋮가 붙은 버튼은 아래로 메뉴가 열린다
const DOTS = '<i class="pc4-dots" aria-hidden="true"></i>';
const IC = {
  left: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  center: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  ol: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 5h1.5v4M4 9h3M4 15.5c.3-.6.9-1 1.6-1 .8 0 1.4.5 1.4 1.2 0 1-1.5 1.5-3 2.8h3" stroke-width="1.3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>',
  img: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  undo: '<path d="M9 8 5 12l4 4"/><path d="M5 12h9a5 5 0 0 1 5 5"/>',
  redo: '<path d="m15 8 4 4-4 4"/><path d="M19 12h-9a5 5 0 0 0-5 5"/>',
  more: '<circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/>',
};
const MENUS = {
  font: [['size', '3', '보통 글자'], ['size', '2', '작은 글자'], ['size', '5', '큰 글자'], ['sep'], ['color', '#1A1A1A', '기본 색'], ['color', '#3617CE', '강조 색'], ['color', '#D2382B', '빨간 색'], ['color', '#454F59', '보조 색']],
  para: [['block', 'P', '본문'], ['block', 'H2', '제목 1'], ['block', 'H3', '제목 2'], ['block', 'H4', '제목 3'], ['block', 'BLOCKQUOTE', '인용'], ['sep'], ['cmd', 'justifyRight', '오른쪽 정렬'], ['cmd', 'insertUnorderedList', '글머리 기호 목록']],
  ins: [['table', '', '표 (3 x 3)'], ['cmd', 'insertHorizontalRule', '구분선']],
  more: [['src', '', 'HTML 보기'], ['cmd', 'removeFormat', '서식 지우기'], ['clear', '', '본문 전체 지우기']],
};
const tb = (cmd, inner, label, cls = '') => `<button type="button" class="pc4-tb ${cls}" data-ed="${cmd}" title="${label}" aria-label="${label}">${inner}</button>`;
function toolbar() {
  return `<div class="pc4-tbar" role="toolbar" aria-label="본문 서식">
   <span class="pc4-tg">${tb('bold', '<b>B</b>', '굵게')}${tb('italic', '<i class="pc4-it">i</i>', '기울임')}${tb('underline', '<u>U</u>', '밑줄')}${tb('menu:font', `<b class="pc4-a">A</b>${DOTS}`, '글자 크기 · 색', 'dd')}</span>
   <span class="pc4-tg">${tb('justifyLeft', svg(IC.left), '왼쪽 정렬')}${tb('justifyCenter', svg(IC.center), '가운데 정렬')}${tb('insertOrderedList', svg(IC.ol), '번호 목록')}${tb('menu:para', `<b class="pc4-a">¶</b>${DOTS}`, '문단 서식', 'dd')}</span>
   <span class="pc4-tg">${tb('link', svg(IC.link), '링크')}${tb('image', svg(IC.img), '이미지')}${tb('menu:ins', `${svg(IC.plus)}${DOTS}`, '삽입', 'dd')}</span>
   <span class="pc4-tg pc4-tr">${tb('undo', svg(IC.undo), '실행 취소', 'lt')}${tb('redo', svg(IC.redo), '다시 실행', 'lt')}${tb('menu:more', svg(IC.more), '더 보기')}</span>
   <div class="pc4-menu" id="edMenu" role="menu" hidden></div>
   <input type="file" id="edFile" accept="image/*" hidden></div>`;
}
function vEditor(body) {
  return `<div class="pc4-ed${UI.src ? ' src' : ''}" id="ed">${toolbar()}
   <div class="pc4-area" id="edArea" contenteditable="true" role="textbox" aria-multiline="true" aria-label="본문">${body}</div>
   <textarea class="pc4-src" id="edSrc" aria-label="본문 HTML" spellcheck="false"></textarea></div>`;
}
const area = () => $('#edArea');
const bodyNow = () => UI.src ? $('#edSrc').value : area().innerHTML;
const bodyEmpty = h => !String(h).replace(/<(img|table|hr)\b/gi, 'x').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '').trim();
function edMenu(key, btn) {
  const m = $('#edMenu');
  if (!m.hidden && m.dataset.k === key) { m.hidden = true; return; }
  m.dataset.k = key;
  m.innerHTML = MENUS[key].map(([t, v, l]) => t === 'sep' ? '<hr>' : `<button type="button" role="menuitem" data-mi="${t}" data-v="${esc(v)}">${t === 'color' ? `<i class="pc4-sw" style="background:${v}"></i>` : ''}${esc(t === 'src' && UI.src ? '편집 화면으로 보기' : l)}</button>`).join('');
  m.style.left = `${btn.offsetLeft}px`; m.hidden = false;
}
let SEL = null;   // 메뉴 · 프롬프트를 여는 동안 본문 선택 영역을 기억한다
const keepSel = () => { const s = getSelection(); if (s.rangeCount && area()?.contains(s.anchorNode)) SEL = s.getRangeAt(0).cloneRange(); };
const backSel = () => { area().focus(); if (SEL) { const s = getSelection(); s.removeAllRanges(); s.addRange(SEL); } };
const exec = (c, v = null) => { backSel(); document.execCommand(c, false, v); keepSel(); syncForm(); };
function edAct(cmd, btn) {
  if (UI.src && !['menu:more'].includes(cmd)) { toast('HTML 보기에서는 서식 버튼을 쓸 수 없습니다.'); return; }
  if (cmd.startsWith('menu:')) { edMenu(cmd.slice(5), btn); return; }
  $('#edMenu').hidden = true;
  if (cmd === 'link') { keepSel(); const u = prompt('연결할 주소를 입력하세요', 'https://'); if (u && u !== 'https://') exec('createLink', u); return; }
  if (cmd === 'image') { keepSel(); $('#edFile').click(); return; }
  exec(cmd);
}
function menuAct(t, v) {
  $('#edMenu').hidden = true;
  if (t === 'size') exec('fontSize', v);
  if (t === 'color') exec('foreColor', v);
  if (t === 'block') exec('formatBlock', v);
  if (t === 'cmd') exec(v);
  if (t === 'table') exec('insertHTML', `<table class="pc4-t"><tbody>${'<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>'.repeat(3)}</tbody></table><p><br></p>`);
  if (t === 'clear') { if (bodyEmpty(bodyNow()) || confirm('본문을 모두 지울까요?')) { if (UI.src) $('#edSrc').value = ''; else area().innerHTML = ''; syncForm(); } }
  if (t === 'src') {
    if (!UI.src) { $('#edSrc').value = area().innerHTML; UI.src = true; } else { area().innerHTML = $('#edSrc').value; UI.src = false; }
    $('#ed').classList.toggle('src', !!UI.src);
  }
}

/* ================= 등록 화면 ================= */
function initForm() { UI.fm = { nm: '', ty: '', body: '' }; UI.fm0 = JSON.stringify(UI.fm); }
function syncForm() { if (PAGE === 'form' && UI.fm && $('#edArea')) UI.fm.body = bodyNow(); }
const norm = fm => JSON.stringify({ ...fm, body: bodyEmpty(fm.body) ? '' : fm.body });
const dirty = () => { syncForm(); return !!UI.fm && norm(UI.fm) !== norm(JSON.parse(UI.fm0)); };
function vForm() {
  const g = UI.fm;
  const tabs = `<div class="tabs p6-tabs pc4-tabs" role="tablist">${[['content', '상품 콘텐츠'], ['notice', '상품정보고시(TBD)']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${UI.tab === k}" class="${UI.tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${l}</button>`).join('')}</div>`;
  const head = `${crumb(['상품 콘텐츠 관리', '상품 콘텐츠 등록'])}<div class="ph pc4-ph"><h1 class="h1">상품 콘텐츠 등록</h1></div>${tabs}`;
  const foot = '<div class="foot pc4-foot"><button type="button" class="btn lg" data-a="cancel">취소</button><button type="button" class="btn lg pri" data-a="save">저장</button></div>';
  if (UI.tab === 'notice') return `${head}<div class="emptybox pc4-tbd">상품정보고시 항목은 정의 전입니다(TBD). 항목이 정해지면 이 탭에 등록 화면을 추가합니다.</div>${foot}`;
  return `${head}
  <section class="sec pc4-sec"><div class="sec-h"><h3>콘텐츠 정보</h3><span class="sp"></span><button type="button" class="btn pc4-load" data-a="load">불러오기</button></div>
   <table class="ft pc4-ft"><colgroup><col class="k"><col><col class="k"><col class="v2"></colgroup><tbody>
    <tr><th class="req">콘텐츠명</th><td>${clearInp('id="fmNm" data-fm="nm"', g.nm, '콘텐츠명을 입력하세요', NM_MAX)}</td>
     <th class="req">상품 유형</th><td><select class="sel pc4-sel${g.ty ? '' : ' ph'}" id="fmTy" data-fm="ty" aria-label="상품 유형">${tyOpts(g.ty, '상품 유형을 선택하세요', true)}</select></td></tr>
    <tr><th class="req">본문</th><td colspan="3">${vEditor(g.body)}</td></tr>
   </tbody></table></section>${foot}`;
}
/* ================= 상세 화면 (읽기 전용) ================= */
// 12-17 결제관리 상세(payment-mer6-detail.html · payment-pg6-detail.html, src/payment6-base.ts vMerD · vPgD)와 같은 모양
//  경로 → 제목(.ph .h1) → 탭(.tabs.p6-tabs) → 섹션(.sec, 4칸 표 .ft) → 처리 정보 → 하단 버튼(.foot.p6-foot)
//  body 클래스 : 상세일 때만 결제 상세와 같은 p4d를 쓰고 목록 규칙(ul)은 뺀다(EPC 상품 관리 v0.4 epc-v04.ts와 같은 방식)
const byId = id => ROWS.find(r => r.id === id);
const ph = (t, right = '') => `<div class="ph"><h1 class="h1">${t}</h1><div class="ph-r">${right}</div></div>`;
const sec = (t, body, hint = '') => `<section class="sec"><div class="sec-h"><h3>${t}</h3>${hint ? `<span class="hint">${hint}</span>` : ''}</div>${body}</section>`;
const ft = rows => `<table class="ft"><colgroup><col class="k"><col><col class="k"><col></colgroup><tbody>${rows}</tbody></table>`;
function vDetail() {
  const r = byId(DID);
  const head = `${crumb(['상품 콘텐츠 관리', '상품 콘텐츠 상세'])}${ph('상품 콘텐츠 상세')}`;
  const foot = '<div class="foot p6-foot"><a class="btn lg" href="' + URLS.list + '" data-a="list">목록</a></div>';
  if (!r) return `${head}<div class="emptybox">콘텐츠 ID ${esc(DID)}에 해당하는 상품 콘텐츠가 없습니다.</div>${foot}`;
  const tabs = `<div class="tabs p6-tabs" role="tablist">${[['content', '상품 콘텐츠'], ['notice', '상품정보고시(TBD)']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${UI.tab === k}" class="${UI.tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (UI.tab === 'notice') return `${head}${tabs}<div class="emptybox pc4-tbd">상품정보고시 항목은 정의 전입니다(TBD).</div>${foot}`;
  return `${head}${tabs}
  ${sec('기본 정보', ft(`<tr><th>콘텐츠 ID</th><td class="mid">${esc(r.id)}</td><th>분류</th><td>${esc(r.cls)}</td></tr>
   <tr><th>콘텐츠명</th><td>${esc(r.nm)}</td><th>상품 유형</th><td>${esc(r.ty)}</td></tr>
   <tr><th>적용 상품 수</th><td colspan="3">${appliedOf(r).length}건 <button type="button" class="btn sm pg-ml" data-a="map">적용 전시 상품</button></td></tr>`))}
  ${sec('본문', `<div class="pc4-doc pc4-area">${r.body}</div>`)}
  ${sec('처리 정보', ft(`<tr><th>최종 수정 일시</th><td>${dotAt(r.upd)}</td><th>최종 수정자</th><td>${esc(r.by)}</td></tr>`))}
  ${foot}`;
}

function formErr(g) {
  if (!g.nm.trim()) return ['콘텐츠명을 입력해 주세요.', '#fmNm'];
  if (!g.ty) return ['상품 유형을 선택해 주세요.', '#fmTy'];
  if (bodyEmpty(g.body)) return ['본문을 입력해 주세요.', '#edArea'];
  return null;
}

/* ================= 팝업 ================= */
// 불러오기 : 기존 상품 콘텐츠를 골라 본문을 가져온다(전제 · 미확정, 파일 맨 위 참고)
const LF0 = () => ({ key: 'nm', q: '', ty: '' });
function mLoad(m) {
  const L = listRows({ ...m.fA, cls: '' }), P = sliceP(L, m.page);
  return { t: '콘텐츠 불러오기', w: 'pc4-mload',
    b: `<form class="pc4-mf" autocomplete="off" onsubmit="return false">
      <select data-m="key" aria-label="조회 조건">${opts([['nm', '콘텐츠명'], ['id', '콘텐츠 ID']], m.f.key)}</select>
      <input type="text" data-m="q" data-enter="mFind" value="${esc(m.f.q)}" placeholder="검색어를 입력하세요" aria-label="검색어">
      <select data-m="ty" aria-label="상품 유형">${tyOpts(m.f.ty, '상품 유형 전체')}</select>
      <button type="button" class="btn" data-a="mReset">초기화</button><button type="button" class="btn pri" data-a="mFind">조회</button></form>
     <h2 class="lst-count pc4-mc">조회 결과 <span>총 <b>${L.length}</b>건</span></h2>
     <div class="tw"><table class="tbl pc4-mt"><thead><tr><th class="c">선택</th><th>콘텐츠 ID</th><th class="l">콘텐츠명</th><th class="l">상품 유형</th><th>최종 수정 일시</th></tr></thead>
      <tbody>${P.map(r => `<tr class="${m.sel === r.id ? 'on' : ''}" data-a="mRow" data-id="${r.id}"><td class="c"><input type="radio" name="mPick" value="${r.id}" ${m.sel === r.id ? 'checked' : ''} aria-label="${esc(r.nm)} 선택"></td><td>${r.id}</td><td class="l">${esc(r.nm)}</td><td class="l">${esc(r.ty)}</td><td>${dotAt(r.upd)}</td></tr>`).join('')
       || '<tr><td colspan="5" class="empty">조회 결과가 없습니다.</td></tr>'}</tbody></table></div>
     ${L.length > SIZE ? pager(L.length, m.page, 'mPg') : ''}
     <p class="pc4-mnote">고른 콘텐츠의 본문을 지금 본문 자리에 넣습니다. 콘텐츠명은 가져오지 않고, 상품 유형은 비어 있을 때만 채웁니다.</p>`,
    f: `<button type="button" class="btn" data-a="close">취소</button><button type="button" class="btn pri" data-a="mOk" ${m.sel ? '' : 'disabled'}>불러오기</button>` };
}
// 적용 전시 상품 : 상품 그룹 관리 상세 팝업(product-group.ts mMap, 보기 모드)과 같은 구성
const HOWN = { ty: '상품 유형' };
const stLb = (t, c) => `<span class="pg-st ${c}">${esc(t)}</span>`;
function mMap(m) {
  const L = appliedOf(byId(DID)), P = sliceP(L, m.page);
  return { t: '적용 전시 상품', w: 'w9', b: `<h2 class="lst-count pg-mc">적용 전시 <span>총 <b>${L.length}</b>건</span></h2>
   <div class="tw"><table class="tbl"><thead><tr><th>전시 ID</th><th>버전</th><th class="l">전시명</th><th class="l">전시 채널</th><th>운영 상태</th><th>포함 방식</th></tr></thead><tbody>
    ${P.map(x => `<tr><td>${x.r.code}</td><td>V${x.r.v}</td><td class="l">${esc(x.r.n)}</td><td class="l">${esc(x.r.ch.map(chName).join(', ') || '-')}</td><td>${stLb(x.r.st, x.r.stc)}</td><td>${HOWN[x.how]}</td></tr>`).join('')
     || '<tr><td colspan="6" class="empty">적용 전시가 없습니다.</td></tr>'}</tbody></table></div>
   ${L.length > SIZE ? pager(L.length, m.page, 'mPg') : ''}`, f: '<button type="button" class="btn pri" data-a="close">확인</button>' };
}
function renderModal() {
  const r = $('#modal-root'), m = UI.modal;
  if (!m) { r.innerHTML = ''; return; }
  const f = m.type === 'load' ? mLoad(m) : m.type === 'map' ? mMap(m)
    : { t: m.title, w: 'w5', b: `<p class="pc4-msg">${esc(m.body)}</p>`, f: `${m.alert ? '' : '<button type="button" class="btn" data-a="close">취소</button>'}<button type="button" class="btn pri" data-a="ok">${esc(m.ok)}</button>` };
  r.innerHTML = `<div class="dimbg"><div class="mdl ${f.w}" role="dialog" aria-modal="true" aria-labelledby="mdl-t"><div class="mdl-h"><h2 id="mdl-t">${f.t}</h2><button type="button" class="x" data-a="close" aria-label="닫기">×</button></div><div class="mdl-b">${f.b}</div><div class="mdl-f">${f.f}</div></div></div>`;
}
const confirmBox = (title, body, ok, run) => { UI.modal = { type: 'confirm', title, body, ok, run }; renderModal(); };
const alertBox = (title, body, run) => { UI.modal = { type: 'confirm', alert: true, title, body, ok: '확인', run: run || (() => { UI.modal = null; renderModal(); }) }; renderModal(); };

/* ================= 렌더 ================= */
function render() {
  syncForm();
  $('#view').innerHTML = PAGE === 'form' ? vForm() : PAGE === 'detail' ? vDetail() : vList();
  // 상세는 결제관리 상세와 같은 body.p4d, 목록 · 등록은 목록 규칙 body.ul(p4l)
  document.body.classList.toggle('p4d', PAGE === 'detail');
  document.body.classList.toggle('ul', PAGE !== 'detail');
  document.body.classList.toggle('p4l', PAGE !== 'detail');
  if (PAGE === 'form' && UI.src && $('#edSrc')) $('#edSrc').value = UI.fm.body;
  renderModal();
}

/* ================= 액션 ================= */
const A = {
  search() { UI.fA = { ...UI.f }; UI.page = 1; render(); },
  reset() { UI.f = F0(); UI.fA = F0(); UI.page = 1; render(); },
  pg(el) { UI.page = +el.dataset.p; render(); window.scrollTo(0, 0); },
  clr(el) {
    const inp = el.previousElementSibling; inp.value = ''; el.hidden = true;
    if (inp.dataset.f) UI.f[inp.dataset.f] = '';
    if (inp.dataset.fm) UI.fm[inp.dataset.fm] = '';
    inp.focus();
  },
  tab(el) { if (UI.tab === el.dataset.v) return; syncForm(); UI.tab = el.dataset.v; render(); },
  new(el, e) { e?.preventDefault(); go('form'); },
  open(el, e) { e?.preventDefault(); go('detail', '', false, el.dataset.id); },
  list(el, e) { e?.preventDefault(); go('list'); },
  map() { UI.modal = { type: 'map', page: 1 }; renderModal(); },
  cancel() {
    if (!dirty()) { go('list'); return; }
    confirmBox('입력한 내용을 삭제하시겠습니까?', '저장하지 않은 내용은 사라집니다.', '삭제', () => go('list'));
  },
  save() {
    syncForm();
    const g = UI.fm, e = formErr(g);
    if (e) {
      if (UI.tab !== 'content') { UI.tab = 'content'; render(); }
      alertBox('저장할 수 없습니다', e[0], () => { UI.modal = null; renderModal(); $(e[1])?.focus(); }); return;
    }
    confirmBox('상품 콘텐츠를 등록하시겠습니까?', `분류 : EPC 콘텐츠 · 상품 유형 : ${g.ty}`, '등록', () => {
      const r = { id: nextId(), nm: g.nm.trim(), cls: CLS[0], ty: g.ty, by: USER, upd: nowTs(), body: g.body };
      ROWS.unshift(r);
      if (!saveRows()) { ROWS.shift(); alertBox('저장하지 못했습니다', '브라우저 저장소를 쓸 수 없습니다. 본문 이미지 용량이 크면 줄여서 다시 시도해 주세요.'); return; }
      UI.f = F0(); UI.fA = F0(); UI.page = 1;   // 새 콘텐츠가 맨 위에 보이도록 조회 조건을 처음으로
      go('list', `콘텐츠 ID ${r.id}로 등록되었습니다.`);
    });
  },
  load() { keepSel(); UI.modal = { type: 'load', f: LF0(), fA: LF0(), page: 1, sel: '' }; renderModal(); },
  mFind() { const m = UI.modal; m.fA = { ...m.f }; m.page = 1; renderModal(); },
  mReset() { const m = UI.modal; m.f = LF0(); m.fA = LF0(); m.page = 1; renderModal(); },
  mPg(el) { UI.modal.page = +el.dataset.p; renderModal(); },
  mRow(el) { UI.modal.sel = el.dataset.id; renderModal(); },
  mOk() {
    const src = ROWS.find(r => r.id === UI.modal.sel); if (!src) return;
    const put = () => {
      UI.modal = null;
      if (UI.src) $('#edSrc').value = src.body; else area().innerHTML = src.body;
      UI.fm.body = src.body;
      if (!UI.fm.ty) UI.fm.ty = src.ty;
      render(); toast(`${src.nm} 본문을 불러왔습니다.`);
    };
    if (bodyEmpty(bodyNow())) put();
    else confirmBox('본문을 바꾸시겠습니까?', '지금 작성한 본문은 불러온 콘텐츠 본문으로 바뀝니다.', '바꾸기', put);
  },
  ok() { UI.modal?.run(); },
  close() { UI.modal = null; renderModal(); },
};

/* ================= 이벤트 ================= */
document.addEventListener('mousedown', e => { if (e.target.closest('[data-ed],[data-mi]')) e.preventDefault(); });   // 툴바를 눌러도 본문 선택이 풀리지 않게
document.addEventListener('click', e => {
  const ed = e.target.closest('[data-ed]'); if (ed) { edAct(ed.dataset.ed, ed); return; }
  const mi = e.target.closest('[data-mi]'); if (mi) { menuAct(mi.dataset.mi, mi.dataset.v); return; }
  if (!e.target.closest('#edMenu')) { const m = $('#edMenu'); if (m) m.hidden = true; }
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  A[el.dataset.a]?.(el, e);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.f) UI.f[el.dataset.f] = el.value;
  if (el.dataset.m && UI.modal) UI.modal.f[el.dataset.m] = el.value;
  if (el.dataset.fm) { UI.fm[el.dataset.fm] = el.value; if (el.id === 'fmTy') el.classList.toggle('ph', !el.value); }
  if (el.id === 'edFile' && el.files[0]) {
    const f = el.files[0], rd = new FileReader();
    rd.onload = () => { exec('insertImage', rd.result); el.value = ''; };
    rd.readAsDataURL(f);
  }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.f && el.type === 'text') UI.f[el.dataset.f] = el.value;
  if (el.dataset.m && el.type === 'text' && UI.modal) UI.modal.f[el.dataset.m] = el.value;
  if (el.dataset.fm) UI.fm[el.dataset.fm] = el.value;
  const x = el.closest('.pc4-inp')?.querySelector('.pc4-x'); if (x) x.hidden = !el.value;
  if (el.id === 'edArea' || el.id === 'edSrc') syncForm();
});
document.addEventListener('selectionchange', () => keepSel());
document.addEventListener('keydown', e => {
  const el = e.target;
  if (e.key === 'Escape') { const m = $('#edMenu'); if (m && !m.hidden) { m.hidden = true; return; } if (UI.modal) { A.close(); return; } }
  if (e.key === 'Enter' && el.dataset.enter) { e.preventDefault(); A[el.dataset.enter]?.(el); }
});
window.addEventListener('beforeunload', e => { if (PAGE === 'form' && dirty()) { e.preventDefault(); e.returnValue = ''; } });
// 뒤로 가기 · 앞으로 가기 : 등록 화면에서 작성 중이면 확인하고, 취소하면 등록 화면 주소로 되돌린다
window.addEventListener('popstate', () => {
  const v = viewOf();
  if (PAGE === 'form' && v !== 'form' && dirty() && !confirm('작성 중인 내용이 사라집니다. 이동할까요?')) { history.pushState(null, '', URLS.form); return; }
  go(v, '', true, QP().get('id') || '');
});

/* ================= 시작 ================= */
if (PAGE === 'form') initForm();
render();
