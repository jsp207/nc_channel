// @ts-nocheck
// 상품 그룹 관리 v0.1 (12-08) : 목록(product-group.html) · 상세(product-group-detail.html?id=) · 등록/수정(product-group-form.html[?id=])
// 기준 : ref/product-admin-prototype-v41.html '상품 관리 › 상품 그룹 관리' 최종 상태
//  - 목록 : 검색어(그룹명 / 그룹 ID) · 설정 항목 · 사용 여부(12-09 상품 유형 검색 항목 삭제) → 조회 결과(No. · 그룹 ID · 설정 항목 · 그룹명 · 적용 전시 수 · 사용 여부 · 최종 수정 일시) · [등록]
//  - 상세 : [상세 정보] · [변경 이력] 탭. 기본 정보(그룹 ID · 설정 항목 · 그룹명 · 사용 여부 · 적용 전시 수 N건 [적용 전시 상품]) → {설정 항목} 그룹 설정 · [목록] [삭제] [수정]
//  - 등록 · 수정 : 기본 정보(설정 항목(등록 때만) · 그룹 ID · 그룹명 · 사용 여부 · 수정 때 적용 전시 수) → {설정 항목} 그룹 설정 · [취소] [저장]
//    설정 항목은 등록 때 기본 선택 없음. 고르면 그룹 설정 영역이 나온다. 등록 후에는 바꿀 수 없다
//  - 적용 대상(적용 범위 · 상품 유형 · 특정 전시) 영역은 ref처럼 숨긴다(HIDE_SCOPE). 새 그룹은 공통(전체 상품)으로 저장한다
//  - 적용 전시 상품 팝업 : 운영 상태 · 전시 채널 · 포함 방식(적용 전체 / 상품 유형 / 직접 지정 / 제외) · 검색. 수정 화면에서만 제외 / 지정 해제 / 제외 취소
//  - EPC 상품 불러오기 팝업(SB BO-SHP-ETC-PG014-PU06 구성) : 설정 항목 공통. 검색어 · 체크 박스 다중 선택 · 이미 추가된 상품 비활성 · 페이지네이션 · [취소] [추가]
//    연관 및 유사상품은 최대 10개
//  - 12-09 '설정 항목' 표기를 목록 · 상세 · 등록 모두 '그룹 유형'으로 바꿨다(값 · 저장 키(item)는 그대로)
//  - 12-09 EPC 상품 불러오기 팝업을 상품 전시 등록 v0.4.1 연결 상품의 'EPC 상품 조회' 팝업 구성으로 바꿨다
//    (조회 조건 패널 → 검색결과 N건 → 스크롤 표(전체 선택 · 행 클릭 선택 · 추가된 상품 비활성) → [취소] [추가 (N)])
//    요금제 = LV2 이동전화 · LV3 이동전화 요금제형을 미리 선택하고 고정, 연관 및 유사상품 = LV2 · LV3 전체에서 선택
//    T기프트 · 사은품 · 티다팩 = EPC 분류가 없어 LV 셀렉트 박스 없이 같은 틀(검색어 · 표 · 버튼)로 보여 준다. 팝업 제목 옆에 그룹 유형을 표시
// 데이터 · 적용 판정은 src/product-group-store.ts (상품 전시 등록 v0.4.1과 함께 쓴다)
import "./admin-shell.css";
import "./payment2.css";
import "./payment4.css";
import "./payment6.css";
import "./list-unified.css";
import "./product-group.css";
import { requireAuthentication } from "./auth";
import {
  GRS, byId, saveGroups, nextId, nowTs, dotAt, ITEMS, itN, setTitle, LV, tyTx, HIDE_SCOPE, USER, REL_MAX,
  TDS_JOIN, TDS_INST, TDS_SHIP, INST_DEF, TDS_TAB, defVal, poolOf, itemBy, itemName, itemCode, ITEM_COLS,
  applied, excluded, chName, modeTx, diff
} from "./product-group-store";
import { epcOf } from "./display-data";
import { lv2sOf, lv3sOf, lv3Tbd, isTbd } from "./data/epc";

requireAuthentication();

const PAGE = document.body.dataset.page || 'list';
const QP = new URLSearchParams(location.search);
const URLS = { list: 'product-group.html', det: 'product-group-detail.html', form: 'product-group-form.html' };
const TKEY = 'nova.product-group.toast';
const SIZE = 10;
const $ = s => document.querySelector(s);
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);
const clone = o => JSON.parse(JSON.stringify(o));
const opts = (arr, v, all) => (all != null ? `<option value="">${esc(all)}</option>` : '') + arr.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${val === v ? 'selected' : ''}>${esc(lab)}</option>`; }).join('');
const radios = (name, arr, v, act) => `<div class="ck-g rd">${arr.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<label><input type="radio" name="${name}" value="${esc(val)}" data-c="${act}" ${val === v ? 'checked' : ''}>${esc(lab)}</label>`; }).join('')}</div>`;
const crumb = a => `<nav class="crumb" aria-label="현재 위치">${['홈', '상품 관리', ...a].map((c, i, all) => i === all.length - 1 ? `<b>${esc(c)}</b>` : esc(c)).join('<span aria-hidden="true">›</span>')}</nav>`;
const ph = (t, r = '') => `<div class="ph"><h1 class="h1">${t}</h1><div class="ph-r">${r}</div></div>`;
const sec = (t, body, hint = '', right = '') => `<section class="sec"><div class="sec-h"><h3>${t}</h3>${hint ? `<span class="hint">${hint}</span>` : ''}${right ? `<span class="p5-r">${right}</span>` : ''}</div>${body}</section>`;
const ft = rows => `<table class="ft"><tbody>${rows}</tbody></table>`;
const lf = (l, c, cls = '') => `<span class="lf-g ${cls}"><label class="lf-l">${l}</label>${c}</span>`;
const tbl = (head, body, cls = '') => `<div class="tw"><table class="tbl ${cls}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
const empty = (n, t) => `<tr><td colspan="${n}" class="empty">${t}</td></tr>`;
const stLb = (t, c) => `<span class="pg-st ${c}">${esc(t)}</span>`;
// 12-08 상품관리 메뉴 기준(상품 콘텐츠 관리 · EPC 상품 관리)으로 맞춘 표기
//  · 사용 여부 = 배지(사용 / 미사용), 일시 = YYYY.MM.DD HH:MM:SS, 목록 ID = 링크 글자색
const useBdg = u => u === 'Y' ? '<span class="bdg ok">사용</span>' : '<span class="bdg">미사용</span>';
const tsFull = v => { const t = dotAt(v); return /^\d{4}\.\d{2}\.\d{2} \d{2}:\d{2}$/.test(t) ? `${t}:00` : t; };
const GRIP = '<svg viewBox="0 0 12 16" aria-hidden="true"><circle cx="3.5" cy="3" r="1.4"/><circle cx="8.5" cy="3" r="1.4"/><circle cx="3.5" cy="8" r="1.4"/><circle cx="8.5" cy="8" r="1.4"/><circle cx="3.5" cy="13" r="1.4"/><circle cx="8.5" cy="13" r="1.4"/></svg>';
function pager(total, cur, act) {
  const tot = Math.max(1, Math.ceil(total / SIZE)); cur = Math.min(cur, tot);
  const B = (p, l, lab, dis) => `<button type="button" data-a="${act}" data-p="${p}" ${dis ? 'disabled' : ''} aria-label="${lab}">${l}</button>`;
  const s = Math.max(1, Math.min(cur - 4, tot - 9)), e = Math.min(tot, s + 9);
  let h = `<nav class="pager" aria-label="페이지">${B(1, '|‹', '처음', cur <= 1)}${B(cur - 1, '‹', '이전', cur <= 1)}`;
  for (let i = s; i <= e; i++) h += `<button type="button" class="pg${i === cur ? ' on' : ''}" data-a="${act}" data-p="${i}" ${i === cur ? 'aria-current="page"' : ''}>${i}</button>`;
  return h + `${B(cur + 1, '›', '다음', cur >= tot)}${B(tot, '›|', '마지막', cur >= tot)}</nav>`;
}
const sliceP = (rows, p) => rows.slice((p - 1) * SIZE, p * SIZE);
function toast(msg) { const r = $('#toast-root'); r.innerHTML = `<div class="toast" role="status"><span>${esc(msg)}</span></div>`; clearTimeout(toast.t); toast.t = setTimeout(() => r.innerHTML = '', 3000); }
function go(url, msg) { if (msg) { try { sessionStorage.setItem(TKEY, msg); } catch { /* 토스트만 생략 */ } } location.href = url; }

/* ================= 상태 ================= */
const F0 = () => ({ ck: 'all', q: '', it: '', l2: '', l3: '', use: '' });
const UI = { f: F0(), fA: F0(), page: 1, tab: 'det', hpage: 1, fm: null, fm0: '', modal: null };
const cur = () => byId(QP.get('id')) || null;

/* ================= 목록 ================= */
function listRows() {
  const f = UI.fA, q = f.q.trim().toLowerCase();
  return GRS.slice().sort((a, b) => a.id < b.id ? 1 : -1).filter(g => (!q || (f.ck === 'id' ? [g.id] : f.ck === 'nm' ? [g.nm] : [g.id, g.nm]).some(v => String(v).toLowerCase().includes(q)))
    && (!f.it || g.item === f.it) && (!f.use || g.use === f.use));   // 12-09 상품 유형(LV2 · LV3) 검색 항목 삭제
}
function vList() {
  const f = UI.f, rows = listRows(), P = sliceP(rows, UI.page);
  return `${crumb(['상품 그룹 관리'])}<h1 class="lst-title">상품 그룹 관리</h1>
  <form class="lst-filter" autocomplete="off" onsubmit="return false"><div class="lf-row">
   ${lf('검색어', `<select data-f="ck" aria-label="검색 구분">${opts([['all', '전체'], ['nm', '그룹명'], ['id', '그룹 ID']], f.ck)}</select><input type="text" data-f="q" data-enter="search" value="${esc(f.q)}" maxlength="20" placeholder="그룹명 또는 그룹 ID 입력" aria-label="검색어">`, 'p6-q')}
   ${lf('그룹 유형', `<select data-f="it">${opts(ITEMS, f.it, '전체')}</select>`)}
   ${lf('사용 여부', `<select data-f="use">${opts([['Y', '사용'], ['N', '미사용']], f.use, '전체')}</select>`)}
   <span class="lf-acts"><button type="button" class="btn dark" data-a="reset">초기화</button><button type="button" class="btn pri" data-a="search">조회</button></span></div></form>
  <div class="pm3-bar"><h2 class="lst-count">조회 결과 <span>총 <b>${rows.length}</b>건</span></h2></div>
  ${tbl('<th class="l">그룹 ID</th><th class="l">그룹 유형</th><th class="l">그룹명</th><th>적용 전시 수</th><th>사용 여부</th><th>최종 등록(수정) 일시</th>',
    P.map(g => `<tr class="click" data-a="open" data-id="${g.id}" tabindex="0" title="상세 화면으로 이동"><td class="l"><a class="pg-lk" href="${URLS.det}?id=${g.id}">${g.id}</a></td><td class="l">${esc(itN(g.item))}</td><td class="l">${esc(g.nm)}</td><td>${applied(g).length}건</td><td>${useBdg(g.use)}</td><td class="num">${tsFull(g.upd)}</td></tr>`).join('')
    || empty(6, '조회 결과가 없습니다.'), 'lst-table pg-list')}
  <div class="lst-bottom">${pager(rows.length, UI.page, 'pg')}<div class="lst-foot"><a class="btn pri lg" href="${URLS.form}">등록</a></div></div>`;
}

/* ================= 그룹 설정 (설정 항목별) ================= */
// 요금제 · T기프트 · 사은품 · 티다팩 · 연관 및 유사상품 : 노출 결과 표. 등록 · 수정에서는 순서 변경(▲▼) · 연결 해제 · [EPC 상품 불러오기]
function itemsHtml(g, ed) {
  const k = g.item, C = ITEM_COLS[k], L = g.v.items.map(id => itemBy(k, id)).filter(Boolean), n = C.head.length + 3 + (ed ? 1 : 0);
  const title = k === 'rel' ? `노출 상품 <span class="p6-cnt">${L.length}건 · 최대 ${REL_MAX}개</span>` : `노출 결과 <span class="p6-cnt">${L.length}건</span>`;
  // 12-08 순서 변경 : ▲▼ 버튼 → 손잡이를 끌어서 바꾼다(상품 전시 등록 노출 결과 표와 같은 방식). 손잡이에 포커스를 두고 위 · 아래 화살표 키로도 옮긴다
  const rows = L.map((x, i) => `<tr${ed ? ` class="pg-dr" data-i="${i}"` : ''}><td>${ed ? `<button type="button" class="pg-grip" draggable="true" data-gi="${i}" aria-label="${esc(itemName(k, x))} 순서 이동 (위·아래 화살표 키)" title="끌어서 순서 변경">${GRIP}</button>` : i + 1}</td>
    <td class="num">${esc(itemCode(k, x))}</td><td class="l"><b>${esc(itemName(k, x))}</b></td>${C.cells(x).map(v => `<td class="l">${esc(v)}</td>`).join('')}
    ${ed ? `<td><button type="button" class="btn sm" data-a="rm" data-i="${i}">연결 해제</button></td>` : ''}</tr>`).join('');
  return `<div class="pg-sub"><h4>${title}</h4>${ed ? `<button type="button" class="btn sm" data-a="load" ${k === 'rel' && L.length >= REL_MAX ? 'disabled' : ''}>EPC 상품 불러오기</button>` : ''}</div>
  ${tbl(`<th>순서</th><th>${k === 'plan' || k === 'rel' ? 'EPC 상품 ID' : '코드'}</th><th class="l">${C.nm}</th>${C.head.map(h => `<th class="l">${h}</th>`).join('')}${ed ? '<th>연결 해제</th>' : ''}`,
    rows || empty(n, ed ? '노출할 상품이 없습니다. [EPC 상품 불러오기]로 가져오세요.' : '노출할 상품이 없습니다.'), 'pg-items')}`;
}
// 단말기 설정 : 전체 적용 / 통합 App · 통합 Web 탭 · 모든 채널 동일 적용 · 모상품 그룹명(적용 전시별 EPC 값) · 가입 유형 · 할부개월수(가입 유형별) · 배송방식
//  ref 이력 : 노출 서비스(바로주문 · T기프트 · 티다팩) 행은 뺐다
function tdsHtml(g, ed) {
  const v = g.v, ks = v.split ? ['app', 'web'] : ['aw']; if (!ks.includes(v.tab)) v.tab = ks[0];
  const o = v.v[v.tab], cbs = (f, all, on) => ed ? `<div class="ck-g">${all.map(x => `<label><input type="checkbox" data-c="tds" data-k="${f}" value="${esc(x)}" ${on.includes(x) ? 'checked' : ''}>${esc(x)}</label>`).join('')}</div>` : esc(on.join(', ') || '-');
  const inst = o.join.length ? o.join.map((j, i) => `<tr>${i === 0 ? `<th rowspan="${o.join.length}">할부개월수</th>` : ''}<th class="pg-s">${esc(j)}</th><td>${ed ? `<div class="ck-g">${TDS_INST.map(m => `<label><input type="checkbox" data-c="inst" data-j="${esc(j)}" value="${esc(m)}" ${(o.inst[j] || []).includes(m) ? 'checked' : ''}>${esc(m)}</label>`).join('')}</div>` : esc((o.inst[j] || []).join(', ') || '-')}</td></tr>`).join('')
    : '<tr><th colspan="2">할부개월수</th><td><span class="dim-t">가입 유형을 선택하면 유형별로 할부 개월 수를 정할 수 있습니다</span></td></tr>';
  return `<div class="pg-tdsh"><div class="tabs" role="tablist">${ks.map(k => `<button type="button" role="tab" class="${k === v.tab ? 'on' : ''}" aria-selected="${k === v.tab}" data-a="tdsTab" data-v="${k}">${TDS_TAB[k]}</button>`).join('')}</div>
   ${ed ? `<label class="pg-same"><input type="checkbox" data-c="tdsSame" ${v.split ? '' : 'checked'}>모든 채널 동일 적용</label>` : `<span class="dim-t">모든 채널 동일 적용 · ${v.split ? 'N' : 'Y'}</span>`}</div>
  <table class="ft pg-tds"><colgroup><col class="k"><col class="k2"><col></colgroup><tbody>
   <tr><th colspan="2">모상품 그룹명</th><td><span class="dim-t">적용 전시별 EPC 모상품 그룹명이 적용됩니다</span></td></tr>
   <tr><th colspan="2">가입 유형</th><td>${cbs('join', TDS_JOIN, o.join)}</td></tr>${inst}
   <tr><th colspan="2">배송방식</th><td>${cbs('ship', TDS_SHIP, o.ship)}</td></tr></tbody></table>`;
}
const setHtml = (g, ed) => g.item === 'tds' ? tdsHtml(g, ed) : itemsHtml(g, ed);
const tdsOk = o => o.join.length && o.join.every(j => (o.inst[j] || []).length) && o.ship.length;

/* ================= 상세 ================= */
const mapCell = g => `${applied(g).length}건 <button type="button" class="btn sm pg-ml" data-a="map">적용 전시 상품</button>`;
function vDet() {
  const g = cur();
  if (!g) return `${crumb(['상품 그룹 관리', '상세'])}${ph('상품 그룹 상세')}<div class="emptybox">상품 그룹을 찾을 수 없습니다.</div><div class="foot"><a class="btn lg" href="${URLS.list}">목록</a></div>`;
  // 12-08 상품관리 메뉴 기준 : 경로 마지막은 '상세', 탭은 상세보기 · 변경이력조회 N(상품 콘텐츠 관리와 같음)
  const tabs = `<div class="tabs p6-tabs" role="tablist">${[['det', '상세보기'], ['his', `변경이력조회 <b class="pg-tn">${g.hist.length}</b>`]].map(([k, l]) => `<button type="button" role="tab" aria-selected="${UI.tab === k}" class="${UI.tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${l}</button>`).join('')}</div>`;
  const head = `${crumb(['상품 그룹 관리', '상세'])}${ph('상품 그룹 상세')}${tabs}`;
  if (UI.tab === 'his') {
    const H = g.hist.slice().reverse(), P = sliceP(H, UI.hpage);
    return `${head}${sec(`변경이력조회 <span class="p6-cnt">총 ${H.length}건</span>`, tbl('<th>No.</th><th>유형 및 구분</th><th class="l">변경 내역</th><th>변경 일시</th><th>담당자</th>',
      P.map((x, i) => `<tr><td>${H.length - ((UI.hpage - 1) * SIZE + i)}</td><td>${esc(x[0])}</td><td class="l">${esc(x[1])}</td><td class="num">${tsFull(x[2])}</td><td>${esc(x[3])}</td></tr>`).join('') || empty(5, '변경 이력이 없습니다.')))}
    ${H.length > SIZE ? pager(H.length, UI.hpage, 'hpg') : ''}<div class="foot p6-foot"><a class="btn lg" href="${URLS.list}">목록</a></div>`;
  }
  return `${head}
  ${sec('기본 정보', ft(`<tr><th>그룹 ID</th><td>${g.id}</td><th>그룹 유형</th><td>${esc(itN(g.item))}</td></tr>
   <tr><th>그룹명</th><td>${esc(g.nm)}</td><th>사용 여부</th><td>${useBdg(g.use)}</td></tr>
   <tr><th>적용 전시 수</th><td colspan="3">${mapCell(g)}</td></tr>`))}
  ${HIDE_SCOPE ? '' : sec('적용 대상', ft(`<tr><th>적용 범위</th><td colspan="3">${modeTx(g)}</td></tr>${g.mode === 'com' ? '' : `<tr><th>상품 유형</th><td colspan="3">${esc(tyTx(g.tys) || '-')}</td></tr>`}`))}
  ${sec(setTitle(g.item), setHtml(g, false))}
  <p class="p5-note">적용 전시에서 이 항목을 "상품 그룹 설정"으로 둔 전시에 반영됩니다. "운영자 설정"인 전시는 그대로 유지됩니다.</p>
  <div class="foot p6-foot"><span class="p6-l"><a class="btn lg" href="${URLS.list}">목록</a><button type="button" class="btn lg dng" data-a="del">삭제</button></span><a class="btn lg pri" href="${URLS.form}?id=${g.id}">수정</a></div>`;
}

/* ================= 등록 · 수정 ================= */
function initForm() {
  const g = cur();
  UI.fm = g ? clone(g) : { id: '', item: '', nm: '', mode: 'com', tys: [], add: [], exc: [], use: 'Y', upd: '', by: '', reg: '', regBy: '', v: { items: [] }, hist: [] };
  UI.fm0 = JSON.stringify(UI.fm);
}
function vForm() {
  const g = UI.fm, isNew = !g.id, title = isNew ? '상품 그룹 등록' : '상품 그룹 수정';
  return `${crumb(['상품 그룹 관리', isNew ? '등록' : '수정'])}${ph(title)}
  ${sec('기본 정보', ft(`<tr><th class="req">그룹 유형</th><td colspan="3">${isNew ? radios('item', ITEMS, g.item, 'item') : `${esc(itN(g.item))} <span class="dim-t p6-s">· 등록 후 바꿀 수 없습니다</span>`}</td></tr>
   <tr><th>그룹 ID</th><td colspan="3">${isNew ? '<span class="dim-t">저장하면 그룹 ID가 자동으로 채번됩니다</span>' : g.id}</td></tr>
   <tr><th class="req">그룹명</th><td colspan="3"><span class="pg-nm"><input class="inp p5-full" id="gNm" maxlength="40" value="${esc(g.nm)}" placeholder="그룹명을 입력하세요"><span class="pg-cnt" id="gNmCnt">${g.nm.length} / 40</span></span></td></tr>
   <tr><th>사용 여부</th><td colspan="3">${radios('use', ['Y', 'N'], g.use, 'use')}</td></tr>
   ${isNew ? '' : `<tr><th>적용 전시 수</th><td colspan="3">${mapCell(g)}</td></tr>`}`))}
  ${g.item ? sec(setTitle(g.item), setHtml(g, true)) : ''}
  <div class="foot p6-foot"><button type="button" class="btn lg" data-a="cancel">취소</button><button type="button" class="btn lg pri" data-a="save">저장</button></div>`;
}
const dirty = () => UI.fm && JSON.stringify(UI.fm) !== UI.fm0;
function formErr(g) {
  if (!g.item) return '그룹 유형을 선택해 주세요.';
  if (!g.nm.trim()) return '그룹명을 입력해 주세요.';
  if (g.item === 'tds') { const v = g.v, ks = v.split ? ['app', 'web'] : ['aw'], bad = ks.filter(k => !tdsOk(v.v[k])); if (bad.length) return `${bad.map(k => TDS_TAB[k]).join(', ')} 탭의 가입 유형 · 할부개월수 · 배송방식을 1개 이상 선택해 주세요.`; }
  return '';
}

/* ================= 팝업 ================= */
// 적용 전시 상품 : 상세(보기) · 수정(제외 / 지정 해제 / 제외 취소)
const MF0 = () => ({ st: '', ch: '', how: '', ck: 'n', q: '' });
const HOWN = { ty: '상품 유형', dir: '직접 지정', exc: '제외' };
const ST_OPTS = ['예정', '전시중', '미전시', '종료', '작성중'];
function mapList(g, f) {
  const q = f.q.trim().toLowerCase(), all = [...applied(g), ...excluded(g)];
  return all.filter(x => (f.how ? x.how === f.how : x.how !== 'exc') && (!q || String(f.ck === 'id' ? x.r.code : x.r.n).toLowerCase().includes(q)) && (!f.st || x.r.st === f.st) && (!f.ch || x.r.ch.includes(f.ch)));
}
function mMap(m) {
  const g = m.ed ? UI.fm : cur(), L = mapList(g, m.fA), P = sliceP(L, m.page), f = m.f;
  const howTx = x => x.how === 'ty' && g.mode === 'com' ? '공통' : HOWN[x.how];
  const act = x => x.how === 'ty' ? `<button type="button" class="btn sm" data-a="exc" data-id="${x.r.id}">제외</button>` : x.how === 'dir' ? `<button type="button" class="btn sm" data-a="exc" data-id="${x.r.id}">지정 해제</button>` : `<button type="button" class="btn sm" data-a="inc" data-id="${x.r.id}">제외 취소</button>`;
  return { t: '적용 전시 상품', w: 'w9', b: `<form class="lst-filter pg-mf" autocomplete="off" onsubmit="return false"><div class="lf-row">
    ${lf('운영 상태', `<select data-m="st">${opts(ST_OPTS, f.st, '전체')}</select>`)}${lf('전시 채널', `<select data-m="ch">${opts([['통합 APP', '통합 App'], ['통합 WEB', '통합 Web']], f.ch, '전체')}</select>`)}
    ${lf('포함 방식', `<select data-m="how">${opts([['', '적용 전체'], ['ty', '상품 유형'], ['dir', '직접 지정'], ['exc', '제외']], f.how)}</select>`)}</div>
    <div class="lf-row">${lf('검색', `<select data-m="ck" aria-label="검색 구분">${opts([['n', '전시명'], ['id', '전시 ID']], f.ck)}</select><input type="text" data-m="q" data-enter="mFind" value="${esc(f.q)}" placeholder="검색어를 입력하세요" aria-label="검색어">`)}
    <span class="lf-acts"><button type="button" class="btn dark" data-a="mReset">초기화</button><button type="button" class="btn pri" data-a="mFind">조회</button></span></div></form>
   <h2 class="lst-count pg-mc">조회 결과 <span>총 <b>${L.length}</b>건</span></h2>
   ${tbl(`<th>전시 ID</th><th>버전</th><th class="l">전시명</th><th class="l">전시 채널</th><th>운영 상태</th><th>포함 방식</th>${m.ed ? '<th>관리</th>' : ''}`,
    P.map(x => `<tr class="${x.how === 'exc' ? 'pg-off' : ''}"><td>${x.r.code}</td><td>V${x.r.v}</td><td class="l">${esc(x.r.n)}</td><td class="l">${esc(x.r.ch.map(chName).join(', ') || '-')}</td><td>${stLb(x.r.st, x.r.stc)}</td><td>${howTx(x)}</td>${m.ed ? `<td>${act(x)}</td>` : ''}</tr>`).join('')
    || empty(m.ed ? 7 : 6, m.fA.how === 'exc' ? '제외한 전시가 없습니다.' : '조회 결과가 없습니다.'))}
   ${L.length > SIZE ? pager(L.length, m.page, 'mPg') : ''}`, f: `<button type="button" class="btn pri" data-a="close">확인</button>` };
}
// EPC 상품 불러오기 (12-09) : 상품 전시 등록 v0.4.1 연결 상품 'EPC 상품 조회' 팝업(display-create-v041.ts drawConn)과 같은 구성
//  조회 조건 패널(LV2 · LV3 · 검색어 / 초기화 · 조회) → 검색결과 N건 → 스크롤 표 → [취소] [추가 (N)]
//  그룹 유형에 맞는 LV 값을 미리 선택 : 요금제 = 이동전화 › 이동전화 요금제형(고정), 연관 및 유사상품 = 전체(LV1 상품 범위에서 선택)
//  T기프트 · 사은품 · 티다팩은 EPC 분류가 없어 LV 셀렉트 박스 없이 같은 틀로 보여 준다
const LOCK = { plan: { g: '이동전화', k: '이동전화 요금제형' } };
const isEpc = k => k === 'plan' || k === 'rel';
const LF0 = () => { const L = LOCK[UI.fm && UI.fm.item]; return { g: L ? L.g : '', k: L ? L.k : '', q: '' }; };
// LV3 선택지 : 고른 LV2에 속한 값만. 미확정(SKB기업솔루션 · 기술서비스)은 '(미확정)'을 붙여 보여 주되 고를 수 없다
const lv3OptHtml = (g, v) => ['', ...lv3sOf(g, '상품')].map(x => `<option value="${esc(x)}" ${x === v ? 'selected' : ''} ${isTbd(x) ? 'disabled' : ''}>${esc(x || '전체')}${isTbd(x) ? ' (미확정)' : ''}</option>`).join('')
  + (g && lv3Tbd(g) ? '<option value="" disabled>LV3 (미확정)</option>' : '');
function loadList(m) {
  const k = UI.fm.item, a = m.fA, q = a.q.trim().toLowerCase();
  return poolOf(k).filter(x => {
    if (!isEpc(k)) return !q || [itemName(k, x), itemCode(k, x)].some(v => String(v).toLowerCase().includes(q));
    const e = epcOf(x);
    return (!a.g || e.lv2 === a.g) && (!a.k || e.lv3 === a.k) && (!q || [x.name, x.id, x.epc, e.spec].some(v => String(v || '').toLowerCase().includes(q)));
  });
}
function mLoad(m) {
  const k = UI.fm.item, C = ITEM_COLS[k], f = m.f, epc = isEpc(k), lock = LOCK[k], has = UI.fm.v.items, L = loadList(m);
  const left = (k === 'rel' ? REL_MAX : Infinity) - has.length - m.sel.length;
  const pick = L.filter(x => !has.includes(x.id)).map(x => x.id), nOn = pick.filter(id => m.sel.includes(id)).length;
  const lvF = epc ? `<label class="l" for="lmG">LV2 · 서비스 도메인</label><select id="lmG" data-m="g" data-c="mg" ${lock ? 'disabled' : ''}>${opts(lv2sOf('상품'), f.g, '전체')}</select>
     <label class="l" for="lmK">LV3 · 서비스 유형</label><select id="lmK" data-m="k" ${lock ? 'disabled' : ''}>${lv3OptHtml(f.g, f.k)}</select>` : '';
  const ph = epc ? '상품명, EPC 상품ID, 상품 코드 또는 Product Spec 입력' : `${C.nm} 또는 코드 입력`;
  const head = epc ? ['EPC 상품ID', '버전', 'EPC 상품명', 'LV1', 'LV2', 'LV3', 'Product Spec', '판매상태'] : ['코드', C.nm, ...C.head];
  const cells = x => { if (!epc) return [esc(itemCode(k, x)), null, ...C.cells(x).map(esc)]; const e = epcOf(x); return [x.epc, x.ver, null, e.lv1, e.lv2, e.lv3, esc(e.spec), `<span class="sale-chip">${esc(x.sale || '-')}</span>`]; };
  const rows = L.map(x => {
    const done = has.includes(x.id), on = m.sel.includes(x.id), full = !done && !on && left <= 0, nm = itemName(k, x);
    return `<tr class="${done ? 'done' : ''} ${on ? 'on' : ''} ${full ? 'full' : ''}" ${done || full ? '' : `data-a="lRow" data-id="${esc(x.id)}"`}><td class="c"><input type="checkbox" data-c="lPick" value="${esc(x.id)}" ${on || done ? 'checked' : ''} ${done || full ? 'disabled' : ''} aria-label="${esc(nm)} 선택"></td>`
      + cells(x).map(v => v === null ? `<td class="nm">${esc(nm)}${done ? ' <span class="chip">추가됨</span>' : ''}</td>` : `<td>${v}</td>`).join('') + '</tr>';
  }).join('') || `<tr class="empty-row"><td colspan="${head.length + 1}">검색 결과가 없어요</td></tr>`;
  return { t: 'EPC 상품 조회', sub: `그룹 유형 : ${itN(k)}${lock ? ` · ${lock.g} › ${lock.k} (고정)` : ''}`, w: 'pg-epc',
    b: `<form class="epc-search ${epc ? 'lv' : ''}" autocomplete="off" onsubmit="return false">
     <div class="fields">${lvF}<label class="l" for="lmQ">검색어</label><input type="text" id="lmQ" data-m="q" data-enter="mFind" value="${esc(f.q)}" placeholder="${ph}"></div>
     <div class="acts"><button type="button" class="btn dark-out" data-a="mReset">초기화</button><button type="button" class="btn pri" data-a="mFind">조회</button></div></form>
    <div class="epc-head"><b>검색결과</b><span>${L.length}건</span>${k === 'rel' ? `<em class="pg-lim">최대 ${REL_MAX}개 · 지금 ${has.length + m.sel.length}개</em>` : ''}</div>
    <div class="epc-tbl"><table><thead><tr><th class="c"><input type="checkbox" data-c="lAll" ${pick.length && nOn === pick.length ? 'checked' : ''} ${pick.length ? '' : 'disabled'} aria-label="검색결과 전체 선택"></th>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`,
    f: `<button type="button" class="btn dark-out" data-a="close">취소</button><button type="button" class="btn pri" data-a="lOk" ${m.sel.length ? '' : 'disabled'}>${m.sel.length ? `추가 (${m.sel.length})` : '추가'}</button>`,
    after: r => { const all = r.querySelector('[data-c="lAll"]'); if (all) all.indeterminate = nOn > 0 && nOn < pick.length; } };
}
function renderModal() {
  const r = $('#modal-root'), m = UI.modal;
  if (!m) { r.innerHTML = ''; return; }
  const f = m.type === 'map' ? mMap(m) : m.type === 'load' ? mLoad(m)
    : { t: m.title, w: 'w5', b: `<p class="pg-msg">${esc(m.body)}</p>`, f: `${m.alert ? '' : '<button type="button" class="btn" data-a="close">취소</button>'}<button type="button" class="btn pri" data-a="ok">${esc(m.ok)}</button>` };
  const sc = r.querySelector('.mdl-b')?.scrollTop || 0, tsc = r.querySelector('.epc-tbl')?.scrollTop || 0;
  r.innerHTML = `<div class="dimbg"><div class="mdl ${f.w}" role="dialog" aria-modal="true" aria-labelledby="mdl-t"><div class="mdl-h"><h2 id="mdl-t">${f.t}</h2>${f.sub ? `<span class="mdl-sub">${esc(f.sub)}</span>` : ''}<button type="button" class="x" data-a="close" aria-label="닫기">×</button></div><div class="mdl-b">${f.b}</div><div class="mdl-f">${f.f}</div></div></div>`;
  const b = r.querySelector('.mdl-b'); if (b) b.scrollTop = sc;
  const t = r.querySelector('.epc-tbl'); if (t) t.scrollTop = tsc;
  f.after?.(r);
}
const confirmBox = (title, body, ok, run) => { UI.modal = { type: 'confirm', title, body, ok, run }; renderModal(); };
const alertBox = (title, body, run) => { UI.modal = { type: 'confirm', alert: true, title, body, ok: '확인', run: run || (() => { UI.modal = null; renderModal(); }) }; renderModal(); };

/* ================= 렌더 ================= */
function ftCols(root) {
  root.querySelectorAll('table.ft:not(.pg-tds)').forEach(t => {
    const n = Math.max(0, ...[...t.rows].map(r => [...r.cells].reduce((a, c) => a + c.colSpan, 0)));
    if (n === 4 && !t.querySelector('colgroup')) t.insertAdjacentHTML('afterbegin', '<colgroup><col class="k"><col><col class="k"><col></colgroup>');
  });
}
function render() {
  $('#view').innerHTML = PAGE === 'det' ? vDet() : PAGE === 'form' ? vForm() : vList();
  ftCols($('#view')); renderModal();
}

/* ================= 액션 ================= */
const mv = (a, i, j) => { if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; };
const A = {
  search() { UI.fA = { ...UI.f }; UI.page = 1; render(); },
  reset() { UI.f = F0(); UI.fA = F0(); UI.page = 1; render(); },
  pg(el) { UI.page = +el.dataset.p; render(); window.scrollTo(0, 0); },
  hpg(el) { UI.hpage = +el.dataset.p; render(); },
  open(el) { location.href = `${URLS.det}?id=${el.dataset.id}`; },
  tab(el) { UI.tab = el.dataset.v; UI.hpage = 1; render(); },
  del() {
    const g = cur(), n = applied(g).length;
    confirmBox('상품 그룹을 삭제하시겠습니까?', `적용 전시 ${n}건은 이 항목이 각 전시의 운영자 설정 값으로 돌아갑니다.`, '삭제', () => {
      GRS.splice(GRS.indexOf(g), 1); saveGroups(); go(URLS.list, '삭제되었습니다.'); });
  },
  cancel() {
    const g = UI.fm, back = g.id ? `${URLS.det}?id=${g.id}` : URLS.list;
    if (!dirty()) { location.href = back; return; }
    confirmBox('입력한 내용을 삭제하시겠습니까?', '저장하지 않은 내용은 사라집니다.', '삭제', () => { UI.fm0 = JSON.stringify(UI.fm); location.href = back; });
  },
  save() {
    const g = UI.fm, e = formErr(g);
    if (e) { alertBox('저장할 수 없습니다', e); return; }
    const isNew = !g.id, n = applied(g).length;
    confirmBox(isNew ? '상품 그룹을 등록하시겠습니까?' : '변경 사항을 저장하시겠습니까?', `적용 전시 ${n}건 중 이 항목을 "상품 그룹 설정"으로 둔 전시에 바로 반영됩니다.`, isNew ? '등록' : '저장', () => {
      g.nm = g.nm.trim(); g.upd = nowTs(); g.by = USER;
      if (isNew) { g.id = nextId(); g.reg = g.upd; g.regBy = g.by; g.hist = [['등록', `그룹 등록 · ${itN(g.item)}`, g.upd, g.by]]; GRS.unshift(g); }
      else { const o = byId(g.id); diff(o, g).forEach(d => g.hist.push(['수정', d, g.upd, g.by])); GRS[GRS.indexOf(o)] = g; }
      if (!saveGroups()) { alertBox('저장하지 못했습니다', '브라우저 저장소를 쓸 수 없습니다.'); return; }
      UI.fm0 = JSON.stringify(g); go(`${URLS.det}?id=${g.id}`, isNew ? '등록되었습니다.' : '저장되었습니다.');
    });
  },
  ok() { UI.modal?.run(); },
  close() { const m = UI.modal; UI.modal = null; if (m && m.type === 'map' && m.ed) render(); else renderModal(); },
  // 그룹 설정
  rm(el) { UI.fm.v.items.splice(+el.dataset.i, 1); render(); },
  tdsTab(el) { const g = PAGE === 'form' ? UI.fm : cur(); g.v.tab = el.dataset.v; render(); },
  load() { UI.modal = { type: 'load', f: LF0(), fA: LF0(), page: 1, sel: [] }; renderModal(); $('#lmQ')?.focus(); },
  // 행을 눌러도 선택(체크 박스 칸을 누르면 체크 박스 change가 처리)
  lRow(el, e) { if (e && e.target.closest('input')) return; const m = UI.modal, id = el.dataset.id, i = m.sel.indexOf(id); i >= 0 ? m.sel.splice(i, 1) : m.sel.push(id); renderModal(); },
  map() { UI.modal = { type: 'map', ed: PAGE === 'form', f: MF0(), fA: MF0(), page: 1 }; renderModal(); },
  // 팝업 공통
  mFind() { const m = UI.modal; m.fA = { ...m.f }; m.page = 1; renderModal(); },
  mReset() { const m = UI.modal; m.f = m.type === 'map' ? MF0() : LF0(); m.fA = { ...m.f }; m.page = 1; renderModal(); },
  mPg(el) { UI.modal.page = +el.dataset.p; renderModal(); },
  exc(el) { const g = UI.fm, id = +el.dataset.id, i = g.add.indexOf(id); if (i >= 0) g.add.splice(i, 1); else if (!g.exc.includes(id)) g.exc.push(id); renderModal(); },
  inc(el) { const g = UI.fm; g.exc = g.exc.filter(x => x !== +el.dataset.id); renderModal(); },
  lOk() { const m = UI.modal, n = m.sel.length; UI.fm.v.items.push(...m.sel); UI.modal = null; render(); toast(`EPC 상품 ${n}건을 추가했습니다.`); },
};
// change 이벤트 (data-c)
const C = {
  l2() { UI.f.l3 = ''; render(); },
  mg() { UI.modal.f.k = ''; renderModal(); },   // LV2를 바꾸면 LV3는 전체로 돌아가고 선택지가 그 LV2 값으로 바뀐다. 검색결과는 [조회] 때 반영
  item(el) { UI.fm.item = el.value; UI.fm.v = defVal(el.value); render(); },
  use(el) { UI.fm.use = el.value; },
  tdsSame(el) {
    const v = UI.fm.v; v.split = !el.checked;
    if (v.split) { v.v.app = clone(v.v.aw); v.v.web = clone(v.v.aw); v.tab = 'app'; } else { v.v.aw = clone(v.v[v.tab] || v.v.aw); v.tab = 'aw'; }
    render();
  },
  tds(el) {
    const o = UI.fm.v.v[UI.fm.v.tab], k = el.dataset.k, all = k === 'join' ? TDS_JOIN : TDS_SHIP;
    o[k] = all.filter(x => x === el.value ? el.checked : o[k].includes(x));
    if (k === 'join' && el.checked && !o.inst[el.value]) o.inst[el.value] = INST_DEF.slice();
    render();
  },
  inst(el) { const o = UI.fm.v.v[UI.fm.v.tab], j = el.dataset.j, s = o.inst[j] || []; o.inst[j] = TDS_INST.filter(x => x === el.value ? el.checked : s.includes(x)); },
  lPick(el) { const m = UI.modal, i = m.sel.indexOf(el.value); if (el.checked && i < 0) m.sel.push(el.value); if (!el.checked && i >= 0) m.sel.splice(i, 1); renderModal(); },
  lAll(el) {
    // 전체 선택 : 지금 검색결과 중 이미 추가된 상품을 뺀 나머지(연관 및 유사상품은 최대 개수까지)
    const m = UI.modal, has = UI.fm.v.items, ids = loadList(m).map(x => x.id).filter(id => !has.includes(id));
    m.sel = el.checked ? [...m.sel, ...ids.filter(id => !m.sel.includes(id))] : m.sel.filter(id => !ids.includes(id));
    if (UI.fm.item === 'rel') m.sel = m.sel.slice(0, Math.max(0, REL_MAX - has.length));
    renderModal();
  },
};

/* ================= 이벤트 ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  A[el.dataset.a]?.(el, e);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.f) UI.f[el.dataset.f] = el.value;
  if (el.dataset.m && UI.modal) UI.modal.f[el.dataset.m] = el.value;
  if (el.dataset.c && C[el.dataset.c]) C[el.dataset.c](el);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.f && el.type === 'text') UI.f[el.dataset.f] = el.value;
  if (el.dataset.m && el.type === 'text' && UI.modal) UI.modal.f[el.dataset.m] = el.value;
  if (el.id === 'gNm') { UI.fm.nm = el.value; $('#gNmCnt').textContent = `${el.value.length} / 40`; }
});
document.addEventListener('keydown', e => {
  const el = e.target;
  if (e.key === 'Escape' && UI.modal) { A.close(); return; }
  if (e.key === 'Enter' && el.tagName === 'TR' && el.dataset.a) { A[el.dataset.a]?.(el); return; }
  if (e.key === 'Enter' && el.dataset.enter) { e.preventDefault(); A[el.dataset.enter]?.(el); }
});
// 노출 결과 순서 변경 : 손잡이를 끌어 다른 행 위에 놓거나, 손잡이에서 위 · 아래 화살표 키
let DRAG = -1;
document.addEventListener('dragstart', e => { const g = e.target.closest?.('.pg-grip'); if (!g) return; DRAG = +g.dataset.gi; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(DRAG)); g.closest('tr').classList.add('pg-drag'); });
document.addEventListener('dragover', e => { const tr = e.target.closest?.('tr.pg-dr'); if (DRAG < 0 || !tr) return; e.preventDefault(); document.querySelectorAll('tr.pg-over').forEach(x => x.classList.remove('pg-over')); tr.classList.add('pg-over'); });
document.addEventListener('drop', e => { const tr = e.target.closest?.('tr.pg-dr'); if (DRAG < 0 || !tr) return; e.preventDefault(); const a = UI.fm.v.items, to = +tr.dataset.i, [x] = a.splice(DRAG, 1); a.splice(to, 0, x); DRAG = -1; render(); });
document.addEventListener('dragend', () => { DRAG = -1; document.querySelectorAll('tr.pg-drag,tr.pg-over').forEach(x => x.classList.remove('pg-drag', 'pg-over')); });
document.addEventListener('keydown', e => { const g = e.target.closest?.('.pg-grip'); if (!g || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return; e.preventDefault(); const i = +g.dataset.gi, j = i + (e.key === 'ArrowUp' ? -1 : 1); if (j < 0 || j >= UI.fm.v.items.length) return; mv(UI.fm.v.items, i, j); render(); document.querySelector(`.pg-grip[data-gi="${j}"]`)?.focus(); });
// 수정 중 이탈 확인
window.addEventListener('beforeunload', e => { if (PAGE === 'form' && dirty()) { e.preventDefault(); e.returnValue = ''; } });

/* ================= 시작 ================= */
if (PAGE === 'form') initForm();
render();
try { const t = sessionStorage.getItem(TKEY); if (t) { sessionStorage.removeItem(TKEY); toast(t); } } catch { /* 토스트만 생략 */ }
