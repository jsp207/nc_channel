// @ts-nocheck
// 상품 전시 목록 v0.4.1 (product-v041.html 목록 화면 전용). 12-15 상품 전시 관리 v0.4.1에 목록을 추가하면서 v0.4 목록(display-list3.ts)을 복사했다
// 12-15 판매 중단 · 퇴출 예정 정책(src/data/epc.ts · src/epc-stop.ts, EPC 상품 관리 v0.4와 같은 규칙. 예정일 30일 전부터 가입 불가)
// - 전시명 옆 배지 : 연결 상품 가입 불가 = '가입 불가 상품 N'(빨강), 하위 PS만 가입 불가 = 'PS 가입 불가'(빨강), 예정만 = '중단 예정 N'(빨강, 12-15 배지는 모두 빨강). 배지 title에 대상 목록
// - 조회 결과 위 띠배너 : 조회 조건과 상관없이 전체 전시 기준으로 대상 전시 목록. 전시명을 누르면 그 전시 상세
// - 대상 전시도 다건 승인 요청 · 일괄 변경은 막지 않는다(12-15 결정 : 상품 전시는 안내만)
// - 복사 : 새 전시를 만드는 것이라 가입 불가 상품(PO 상품 전시의 PO, PS 상품 전시의 PS)은 연결에서 빼고 복사한다(가입 불가 상품은 새로 연결할 수 없음)
// 이전 설명 : 상품 전시 목록 v0.4 (product-v040.html 목록 화면 전용, 12-02 v0.3.1에서 버전 변경). display-list2.ts(v0.2.1~v0.3 공용)를 복사해 11-29 개선을 반영했다.
// 11-29 변경
// - 목록 행은 읽기 전용: 상태(승인) · 전시여부는 라벨로만 보이고, 전시 ON/OFF 스위치 · 노출순위 열 · 관리의 수정 · 미리보기는 뺐다(관리 = 복사만)
// - 일괄 변경 = 전시여부 · 전시기간 · 구매 후기 · 전문가 리뷰. 상태 · 전시 채널 · 노출순위 일괄 변경과 선택 삭제는 뺐다
// - 열 머리 정렬은 뺐다. 목록은 최종등록(수정)일시 최신순으로 고정한다
//   · 전시여부: '전시'로 바꿀 때 승인완료가 아닌 전시는 제외한다. '미전시'는 모두 바꾼다
//   · 구매 후기 · 전문가 리뷰: PO 상품 전시만 바꾼다(MP · PS 상품 전시는 쓰지 않는 항목이라 제외)
// - 엑셀(CSV) 일괄 등록 · 수정 · 내려받기는 v0.3과 같다(11-29 결정: 그대로 둠)
// 12-01 SB(상품 전시 목록) 반영
// - 제목 · 브레드크럼 = 상품 전시 목록. 조회 조건 2줄, 전시 유형 · 담당팀 조건 제외
// - 일괄 변경: 선택 툴바 대신 조회 결과 오른쪽 위 [일괄 변경] 버튼 → 일괄 변경 레이어 팝업(12-02 SB: 항목마다 [변경] 체크 후 한 번에 적용)
// - 열: EPC 상태 제외, 상태 → 승인 상태(배지), 전시 여부 Y/N, 담당자 이름(사번), 최종 등록(수정) 일시, 관리 → 복사
// - 하단: 다건 승인 요청 · 엑셀 다운로드(왼쪽), 페이지 번호(가운데), 등록(오른쪽). 엑셀 양식 다운로드 · 엑셀 일괄 등록 · 수정 버튼은 SB에 없어 뺐다
// 데이터는 같은 저장소(display-data.ts), 운영 상태 규칙은 display-rules.ts를 함께 쓴다.
import { isUnified, SELF } from "./unify";
import "./style.css";
import "./list.css";
import "./product-display-bulk.css";
import "./display-list2.css";
import "./display-list3.css";
import "./list-unified.css";
import "./display-list-v041.css";
import { requireAuthentication } from "./auth";
import { DISPLAYS, SVCS, CHS, TODAY, saveList, reloadList, norm, newDisplay, nameText, dispId, nextDisplayId, nowStamp, EDITOR } from "./display-data";
import { endAt, meta, opState, epcState, chText, connNames } from "./display-rules";
import { joinBlocked, poBy, psBy, psEntryStop } from "./data/epc";
import { dispStops, stopBnr, stopLine, stopTip } from "./epc-stop";

requireAuthentication();

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 버전별 목록 · 등록 통합 파일(src/unify.ts) 안에서는 같은 파일의 상세(?id=N) · 등록(?view=new)으로 간다. 단독 display-list2.html은 예전 그대로
const EDIT_URL = id => isUnified() ? `${SELF()}${id ? `?id=${id}` : '?view=new'}` : `product-v021.html${id ? `?id=${id}` : ''}`;

// ---------- 기준값 ----------
// 승인 절차: 임시저장 → 승인요청 → 승인완료 또는 반려
const APPR = { draft: '임시저장', req: '승인 요청', done: '승인 완료', reject: '승인 반려' };
// 승인 상태 배지 색: 임시저장 회색 · 승인 요청 파랑 · 승인 완료 초록 · 승인 반려 빨강
const APPR_CLS = { draft: 'off', req: 'req', done: 'ok', reject: 'bad' };
// 운영 상태 표시 이름(SB): 예정 → 전시 예정, 종료 → 전시 종료
const OP_LB = { '예정': '전시 예정', '종료': '전시 종료' };
const opLabel = v => OP_LB[v] || v;
const DISP = { Y: '전시', N: '미전시' };
const FIELD = { disp: '전시 여부', period: '전시 기간', review: '구매 후기', expert: '전문가 리뷰' };
const USE = { Y: '사용', N: '미사용' };
const APPR_KEYS = Object.keys(APPR);
const OPS = ['예정', '전시중', '종료', '미전시', '작성중'];
const METHODS = ['고정형', '선택형', '복합형'];
// 고객 선택 방식: 상품 판매(PO) 전시만 있고, 선택형은 첫 영역이 옵션 선택이면 옵션, 아니면 목록
// 12-01 SB: 선택형은 목록 · 옵션 구분 없이 '선택형'
const methodName = d => d.kind === 'ps' ? '-' : d.method === 'complex' ? '복합형' : d.method === 'fixed' ? '고정형' : '선택형';
// 전시 채널: 모든 채널이면 '전체', 아니면 첫 채널 외 N
const chLabel = x => x.channels.length && CHS.every(c => x.channels.includes(c)) ? '전체' : chText(x);
// 담당자는 이름만 보인다 (김담당(P123458) → 김담당)
const personName = s => String(s || '').replace(/\s*\(.*\)$/, '');
const pad = n => String(n).padStart(2, '0');
const clone = o => JSON.parse(JSON.stringify(o));
const dotD = s => String(s || '').replace(/-/g, '.');
const isoDay = dt => new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const addDays = (iso, n) => { const dt = new Date(iso + 'T00:00:00'); dt.setDate(dt.getDate() + n); return isoDay(dt); };

// ---------- 전시 → 목록 행 ----------
// 행은 상품 전시(DISPLAYS)를 그대로 읽고 쓰는 창이다. 전시명 · 전시 유형 · 전시 채널 · 전시여부 · 전시기간은 등록/수정 화면과 같은 값,
// 상태 · 노출순위는 목록에서 정하는 값으로 전시에 함께 저장한다. 상태를 정한 적 없는 전시는 작성중이면 임시저장, 아니면 승인완료로 본다. 운영 상태 · EPC 상태 · 담당자 등은 읽기 전용
const views = new WeakMap();
function view(d) {
  if (views.has(d)) return views.get(d);
  const p = (get, set) => ({ get, set, enumerable: true });
  const v = Object.defineProperties({}, {
    _d: { value: d },
    id: { get: () => dispId(d.id), enumerable: true },
    name: p(() => nameText(d.name), x => { if (x !== nameText(d.name)) d.name = x; }),
    area: p(() => d.svc || '', x => d.svc = x),
    ch: p(() => d.channels.slice(), x => d.channels = CHS.filter(c => x.includes(c))),
    appr: p(() => d.appr || (opState(d)[0] === '작성중' ? 'draft' : 'done'), x => d.appr = x),
    disp: p(() => d.show ? 'Y' : 'N', x => d.show = x === 'Y'),
    rank: p(() => d.rank || Math.min(999, d.id), x => d.rank = x),
    from: p(() => d.from || '', x => d.from = x),
    to: p(() => d.noEnd ? '' : d.to || '', x => { d.to = x; d.noEnd = !x; }),
    upd: { get: () => meta(d).at.slice(0, 16), enumerable: true },
    by: { get: () => meta(d).editor, enumerable: true },
    owner: { get: () => meta(d).owner, enumerable: true },
    team: { get: () => meta(d).team, enumerable: true },
    op: { get: () => opState(d)[0], enumerable: true },
    review: p(() => d.review ? 'Y' : 'N', x => d.review = x === 'Y'),
    expert: p(() => d.expert ? 'Y' : 'N', x => d.expert = x === 'Y'),
    method: { get: () => methodName(d), enumerable: true },
  });
  views.set(d, v);
  return v;
}
const rowsAll = () => DISPLAYS.map(view);
const byId = id => rowsAll().find(d => d.id === id);
// 되돌리기용 사본은 전시 전체를 남긴다(연결 상품 · 콘텐츠 등 목록에 안 보이는 값까지).
const snap = r => clone(r._d);
// 바꾼 전시는 버전을 올리고 최종등록(수정) 정보를 남긴다. 등록/수정 화면의 저장과 같은 규칙
const touch = d => { d.ver = (d.ver || 1) + 1; d.updatedAt = nowStamp(); d.editor = EDITOR; };
function commit() { if (!saveList()) toast('브라우저 저장소를 쓸 수 없어 새로고침하면 변경이 사라집니다'); }

// ---------- 상태 ----------
// 조회 기간 기본값: 최근 90일 ~ 올해 말 (등록일/수정일 기준)
const ST_DEF = () => ({ key: 'name', q: '', dateType: 'upd', from: addDays(TODAY, -90), to: TODAY.slice(0, 4) + '-12-31', op: '', ch: '', area: '', appr: '', disp: '', method: '', owner: '', team: '' });
const st = { ...ST_DEF(), sort: 'upd', dir: 'desc', page: 1, size: 10 };
const selected = new Set();

function filtered() {
  const q = st.q.toLowerCase();
  const hitQ = d => !q || (st.key !== 'id' && d.name.toLowerCase().includes(q)) || (st.key !== 'name' && d.id.includes(q));
  // 조회기간: 등록일/수정일은 최종 수정일이 기간 안, 전시 기간은 기간과 겹치는 전시
  const hitDate = d => {
    if (!st.from && !st.to) return true;
    if (st.dateType === 'upd') { const u = d.upd.slice(0, 10); return (!st.from || u >= st.from) && (!st.to || u <= st.to); }
    return (!st.to || !d.from || d.from <= st.to) && (!st.from || !endAt(d._d) || d.to >= st.from);
  };
  return rowsAll().filter(d => hitQ(d) && hitDate(d)
    && (!st.op || d.op === st.op) && (!st.area || d.area === st.area) && (!st.ch || d.ch.includes(st.ch))
    && (!st.appr || d.appr === st.appr) && (!st.disp || d.disp === st.disp)
    && (!st.method || d.method === st.method) && (!st.owner || d.owner === st.owner) && (!st.team || d.team === st.team));
}
function sorted(list) {
  const k = st.sort, m = st.dir === 'asc' ? 1 : -1;
  const v = d => k === 'appr' ? APPR_KEYS.indexOf(d.appr) : k === 'op' ? OPS.indexOf(d.op) : k === 'rank' ? d.rank : String(d[k] ?? '');
  return [...list].sort((a, b) => (v(a) > v(b) ? 1 : v(a) < v(b) ? -1 : 0) * m);
}

// ---------- 필터 ----------
const fill = (sel, list, label = x => x) => list.forEach(x => sel.appendChild(new Option(label(x), x)));

// 조회 조건은 [조회]를 눌러야 반영된다.
const FILTERS = { fKey: 'key', fQ: 'q', fDate: 'dateType', fFrom: 'from', fTo: 'to', fSt: 'op', fCh: 'ch', fAppr: 'appr', fDisp: 'disp', fMethod: 'method', fOwner: 'owner' };
function applyFilter() {
  Object.entries(FILTERS).forEach(([id, k]) => st[k] = $('#' + id).value.trim());
  if (st.from && st.to && st.from > st.to) [st.from, st.to] = [st.to, st.from];
  st.page = 1;
  // 검색 조건이 바뀌면 목록에 보이지 않는 선택은 풀어 둔다(숨은 항목이 함께 바뀌지 않도록).
  const ids = new Set(filtered().map(d => d.id));
  [...selected].forEach(id => ids.has(id) || selected.delete(id));
  render();
}
function resetFilter() {
  Object.assign(st, ST_DEF());
  Object.entries(FILTERS).forEach(([id, k]) => $('#' + id).value = st[k]);
  applyFilter();
}
$('#lFilter').addEventListener('submit', e => { e.preventDefault(); applyFilter(); });
$('#lFilter').addEventListener('reset', e => { e.preventDefault(); resetFilter(); });

// 선택 상자: 운영 상태 · 상태 · 전시여부는 항목마다 건수를 보여 준다. 담당자 · 담당팀은 지금 있는 값으로 채운다. 고른 값은 [조회] 때 반영한다.
const OPTS = {
  fSt: { k: 'op', opts: () => OPS.map(v => [v, opLabel(v)]), count: true },
  fCh: { k: 'ch', opts: () => CHS.map(v => [v, v]) },
  fAppr: { k: 'appr', opts: () => APPR_KEYS.map(k => [k, APPR[k]]), count: true },
  fDisp: { k: 'disp', opts: () => [['Y', 'Y'], ['N', 'N']], count: true },
  fMethod: { k: 'method', opts: () => METHODS.map(v => [v, v]) },
  fOwner: { k: 'owner', opts: () => [...new Set(rowsAll().map(d => d.owner))].sort().map(v => [v, v]) },
};
function renderOptions() {
  const all = rowsAll();
  Object.entries(OPTS).forEach(([id, { k, opts, count }]) => {
    const sel = $(`#${id}`), cur = sel.options.length ? sel.value : st[k];
    const n = v => count ? ` (${v ? all.filter(d => d[k] === v).length : all.length})` : '';
    sel.innerHTML = [['', '전체'], ...opts()].map(([v, l]) => `<option value="${esc(v)}">${esc(l)}${n(v)}</option>`).join('');
    sel.value = cur;
  });
}
// 12-01 SB: 페이지당 건수 선택은 뺐다(10건 고정)

// ---------- 목록 ----------
const COLS_N = 13;
function periodHtml(d) {
  if (!d.from) return '-';
  // 한 줄로 보이고, 종료 · 예약은 태그 대신 글자색으로 구분한다(마우스를 올리면 문구)
  const st = d.to && d.to < TODAY ? ['end', '종료된 기간'] : d.from > TODAY ? ['soon', '예약된 기간'] : null;
  return `<span${st ? ` class="dl-pd-${st[0]}" title="${st[1]}"` : ''}>${dotD(d.from)} ~ ${d.to ? dotD(d.to) : '기한없음'}</span>`;
}
// ---------- 12-15 판매 중단 · 퇴출 예정 ----------
/** 전시명 옆 배지 1개. 연결 단위 가입 불가 → 하위 PS 가입 불가 → 예정 순으로 하나만. 12-16 문구는 '가입 불가' · '중단 예정'만(건수 · 대상은 마우스를 올리면 보인다) */
function stopBdgOf(x) {
  const L = dispStops(x); if (!L.length) return '';
  const nc = L.filter(i => i.lv === 'conn' && i.s.block).length, np = L.filter(i => i.lv === 'ps' && i.s.block).length;
  const tip = esc(L.map(i => `${i.nm} : ${stopTip(i.s)}`).join('\n'));
  return nc ? `<span class="es-bdg blk" title="${tip}">가입 불가</span>`
    : np ? `<span class="es-bdg blk" title="${tip}">가입 불가</span>`
    : `<span class="es-bdg pln" title="${tip}">중단 예정</span>`;
}
/** 조회 결과 위 띠배너 : 전체 전시 기준(조회 조건과 상관없음) */
function renderStop() {
  const box = $('#stopBnr'); if (!box) return;
  const T = DISPLAYS.map(x => ({ x, L: dispStops(x) })).filter(t => t.L.length);
  if (!T.length) { box.innerHTML = ''; return; }
  const blk = t => t.L.some(i => i.s.block), nb = T.filter(blk).length;
  T.sort((a, b) => (blk(b) - blk(a)) || a.L[0].s.at.localeCompare(b.L[0].s.at));
  box.innerHTML = stopBnr({ tone: nb ? 'blk' : 'pln',
    title: `판매 중단 · 퇴출 예정 상품이 연결된 전시 ${T.length}건${nb ? ` (가입 불가 포함 ${nb}건)` : ''}`,
    // 12-16 상품 1개당 1줄. 같은 전시의 상품이 여러 개면 전시 ID · 전시명을 줄마다 다시 적는다
    items: T.flatMap(t => t.L.map(i => `<b><a href="${EDIT_URL(t.x.id)}">${esc(dispId(t.x.id))} ${esc(nameText(t.x.name) || '이름 없음')}</a></b> · ${stopLine(i.nm, i.s).replace(/^<b>(.*?)<\/b>/, '$1')}`)) });
}
/** 복사본에서 가입 불가 상품을 뺀다. 뺀 상품 이름 목록을 돌려준다 */
function dropBlocked(c) {
  if (c.kind === 'mp') return [];
  const out = (c.conn || []).filter(k => c.kind === 'ps' ? !!(psEntryStop(psBy(k) || {}) || {}).block : joinBlocked(poBy(k) || {}));
  if (!out.length) return [];
  const o = new Set(out);
  c.conn = c.conn.filter(k => !o.has(k));
  (c.areas || []).forEach(a => { a.pos = (a.pos || []).filter(k => !o.has(k)); Object.keys(a.map || {}).forEach(m => { if (o.has(a.map[m])) delete a.map[m]; }); });
  return out.map(k => c.kind === 'ps' ? (psBy(k) || {}).name || k : (poBy(k) || {}).name || k);
}
function rowHtml(d) {
  const on = selected.has(d.id), x = d._d, m = meta(x), [os, oc] = opState(x);
  return `<tr data-id="${d.id}" class="${on ? 'sel' : ''}">
    <td class="c"><input type="checkbox" class="rowChk" ${on ? 'checked' : ''} aria-label="${esc(d.name)} 선택"></td>
    <td><a class="lid" href="${EDIT_URL(x.id)}" title="등록/수정 화면에서 열기">${d.id}</a></td>
    <td>${m.ver}</td>
    <td class="dl-name" title="${esc(d.name)}"><span class="dl-nmc"><span class="dl-nmt">${esc(d.name) || '이름 없음'}</span>${stopBdgOf(x)}</span></td>
    <td title="${esc(d.ch.join(', '))}">${esc(chLabel(x))}</td>
    <td>${esc(d.method)}</td>
    <td class="c"><span class="lb ${oc}">${opLabel(os)}</span></td>
    <td class="c"><span class="lb ${APPR_CLS[d.appr]}">${APPR[d.appr]}</span></td>
    <td class="c">${d.disp}</td>
    <td class="c pb-period">${periodHtml(d)}</td>
    <td class="c" title="${esc(d.team)}">${esc(d.owner)}</td>
    <td class="c" title="${esc(d.by)}">${dotD(d.upd)}</td>
    <td class="c"><button class="lbtn" type="button" data-act="copy">복사</button></td>
  </tr>`;
}
// 페이지 번호는 10개까지 보이고, 넘치면 … 뒤에 마지막 페이지
const PG_IC = { first: '<path d="M7 6v12M17 6l-6 6 6 6"/>', prev: '<path d="m15 6-6 6 6 6"/>', next: '<path d="m9 6 6 6-6 6"/>', last: '<path d="M17 6v12M7 6l6 6-6 6"/>' };
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
function pagerHtml(page, pages) {
  const b = (p, label, ic, dis) => `<button type="button" data-p="${p}" aria-label="${label}" ${dis ? 'disabled' : ''}>${svg(PG_IC[ic])}</button>`;
  let nums = [];
  if (pages <= 10) nums = Array.from({ length: pages }, (_, i) => i + 1);
  else { const s = Math.max(1, Math.min(page - 4, pages - 9)); nums = Array.from({ length: 9 }, (_, i) => s + i); if (s + 9 < pages) nums.push('…'); nums.push(pages); }
  return b(1, '첫 페이지', 'first', page === 1) + b(page - 1, '이전 페이지', 'prev', page === 1)
    + nums.map(n => n === '…' ? '<button type="button" disabled aria-hidden="true">…</button>' : `<button type="button" data-p="${n}" ${n === page ? 'aria-current="page"' : ''}>${n}</button>`).join('')
    + b(page + 1, '다음 페이지', 'next', page === pages) + b(pages, '마지막 페이지', 'last', page === pages);
}
let flashIds = new Set();
function render() {
  const list = sorted(filtered());
  const pages = Math.max(1, Math.ceil(list.length / st.size));
  st.page = Math.min(st.page, pages);
  const rows = list.slice((st.page - 1) * st.size, st.page * st.size);
  $('#listTable tbody').innerHTML = rows.length ? rows.map(rowHtml).join('')
    : `<tr><td colspan="${COLS_N}" class="empty">조회 조건에 맞는 전시가 없어요. 검색 조건을 바꾸거나 초기화하세요.</td></tr>`;
  flashIds.forEach(id => $(`#listTable tr[data-id="${id}"]`)?.classList.add('flash'));
  flashIds = new Set();

  $('#pager').innerHTML = pagerHtml(st.page, pages);
  $('#lCount').textContent = list.length.toLocaleString();
  renderStop();   // 12-15

  renderOptions();
  renderSelection(rows, list);
}
$('#pager').addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (!b || b.disabled) return; st.page = +b.dataset.p; render(); });
// 등록은 상품 전시 관리 v0.2.3(EPC LV2 · LV3 조회) 화면으로 연다
$('#lNew').addEventListener('click', () => { location.href = isUnified() ? EDIT_URL() : 'product-v023.html'; });

// 등록/수정 화면(다른 탭)에서 저장하면 다시 읽는다. 지워진 전시는 선택에서 뺀다
window.addEventListener('storage', e => {
  if (!reloadList(e)) return;
  const ids = new Set(rowsAll().map(d => d.id));
  [...selected].forEach(id => ids.has(id) || selected.delete(id));
  render();
});

// ---------- 선택 ----------
function renderSelection(rows = currentRows(), list = filtered()) {
  const n = selected.size;
  const pageSel = rows.filter(d => selected.has(d.id)).length;
  const all = $('#chkAll');
  all.checked = rows.length > 0 && pageSel === rows.length;
  all.indeterminate = pageSel > 0 && pageSel < rows.length;
  // 현재 페이지를 모두 골랐을 때 검색 결과 전체 선택을 제안한다.
  const bar = $('#selAllBar');
  const allSel = list.length > 0 && list.every(d => selected.has(d.id));
  if (all.checked && list.length > rows.length && !allSel) {
    bar.innerHTML = `현재 페이지 ${rows.length}건을 선택했습니다.<button type="button" class="pb-link" data-sel="all">검색 결과 ${list.length}건 모두 선택</button>`; bar.hidden = false;
  } else if (allSel && list.length > rows.length) {
    bar.innerHTML = `검색 결과 ${list.length}건을 모두 선택했습니다.<button type="button" class="pb-link" data-sel="none">선택 해제</button>`; bar.hidden = false;
  } else bar.hidden = true;
}
function currentRows() { const ids = $$('#listTable tbody tr[data-id]').map(tr => tr.dataset.id); return ids.map(byId).filter(Boolean); }
$('#selAllBar').addEventListener('click', e => {
  const b = e.target.closest('[data-sel]'); if (!b) return;
  if (b.dataset.sel === 'all') filtered().forEach(d => selected.add(d.id)); else selected.clear();
  render();
});
$('#chkAll').addEventListener('change', e => {
  currentRows().forEach(d => e.target.checked ? selected.add(d.id) : selected.delete(d.id));
  render();
});

// ---------- 행 안의 개별 작업 ----------
const tbody = $('#listTable tbody');
tbody.addEventListener('change', e => {
  const tr = e.target.closest('tr[data-id]'); if (!tr) return;
  const d = byId(tr.dataset.id);
  if (e.target.classList.contains('rowChk')) {
    e.target.checked ? selected.add(d.id) : selected.delete(d.id);
    tr.classList.toggle('sel', e.target.checked); renderSelection(); return;
  }
});
// 11-29: 행 안에서 바로 바꾸는 상태 · 전시 스위치 · 노출순위 · 수정 · 미리보기는 뺐다. 행에서는 복사만 한다
tbody.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); const tr = e.target.closest('tr[data-id]');
  if (!b || !tr || b.disabled) return;
  const d = byId(tr.dataset.id);
  if (b.dataset.act === 'copy') {
    // 전시 전체를 복사하고 임시저장 · 미전시 · V1로 만든다. 대표 전시 지정은 가져오지 않는다
    const c = clone(d._d);
    Object.assign(c, { id: nextDisplayId(), name: d.name + ' (복사)', show: false, rep: [], ver: 1, appr: 'draft', updatedAt: nowStamp(), editor: EDITOR }); delete c.hist; // 변경/승인 이력은 복사하지 않는다
    const drop = dropBlocked(c);   // 12-15 가입 불가 상품은 연결에서 빼고 복사
    DISPLAYS.splice(DISPLAYS.indexOf(d._d) + 1, 0, c); commit();
    const cid = dispId(c.id);
    flashIds.add(cid); render();
    toast(`${cid}로 복사했습니다 (임시저장 · 미전시)${drop.length ? ` · 가입 불가 상품 ${drop.length}개(${drop.join(', ')})는 연결에서 뺐습니다` : ''}`, () => { removeDisplays(new Set([cid])); selected.delete(cid); commit(); render(); });
  }
});

// 변경을 적용하고 수정 이력·강조를 남긴 뒤 저장한다.
function update(list, fn) {
  list.forEach(d => { fn(d); touch(d._d); flashIds.add(d.id); });
  commit(); render();
}
const removeDisplays = ids => { for (let i = DISPLAYS.length - 1; i >= 0; i--) if (ids.has(dispId(DISPLAYS[i].id))) DISPLAYS.splice(i, 1); };
// 되돌리기: 변경 전 사본으로 바꿔 넣는다. 삭제된 전시는 원래 자리에 다시 넣는다.
function restore(snaps) {
  snaps.forEach(s => {
    const i = DISPLAYS.findIndex(x => x.id === s.id), at = s._idx; delete s._idx;
    if (i >= 0) DISPLAYS[i] = s; else DISPLAYS.splice(Math.min(at ?? DISPLAYS.length, DISPLAYS.length), 0, s);
    flashIds.add(dispId(s.id));
  });
  commit(); render(); toast('변경 전으로 되돌렸습니다');
}

// ---------- 일괄 변경 팝업 (12-02 SB) ----------
// 조회 결과 오른쪽 위 [일괄 변경] → 레이어 팝업. 항목마다 [변경] 체크 박스를 켠 항목만 선택한 전시에 적용한다(켜지 않은 항목은 입력이 잠긴다)
// - 전시 채널: 전체 · 통합 App · 통합 Web · T-Gate · 스마트플래너 · BSS (저장값은 CHS 그대로)
// - 채널별 설정(통합 App · Web): 채널별 재고 · 가입 유형 · 할부 개월 수(가입 유형별) · 배송 방식 · 노출 서비스(바로주문)
//   [채널별 따로 설정]을 켜면 통합 App · 통합 Web 탭이 나뉘고 탭마다 따로 정한다. 끄면 두 채널에 같은 값
//   값은 등록 화면의 채널별 노출 제어와 같은 곳(전시.chset[채널].ov)에 쓴다. PO 상품 전시이면서 통합 App · Web 채널이 있는 전시에만 적용
// - 전시 정보 > 기본 설정: 전시 여부(N · Y, Y는 승인 완료만) · 전시 기간(종료일을 비우면 상시)
const BK_CH = [['통합 APP', '통합 App'], ['통합 WEB', '통합 Web'], ['T-gate', 'T-Gate'], ['스마트플래너', '스마트플래너'], ['BSS(TBD)', 'BSS']];
const BK_APP = ['통합 APP', '통합 WEB'];
const BK_JOINS = ['번호이동', '기기변경', '신규가입'];
const BK_MONTHS = ['일시불', '6개월', '12개월', '18개월', '24개월', '30개월', '36개월', '48개월'];
const BK_SHIPS = ['바로도착', '행복배송', '일반배송', '바로픽업'];
// 등록 화면(display-create-v31.ts epcCh)의 EPC 기본값: 할부 개월 수를 바꾸지 않은 가입 유형은 이 값을 그대로 둔다
const BK_EPC_MONTHS = () => ({ 번호이동: ['일시불', '12개월', '24개월', '30개월', '36개월'], 기기변경: ['일시불', '12개월', '24개월', '30개월', '36개월'], 신규가입: ['일시불', '12개월', '24개월', '30개월', '36개월'] });
const BK_CH_ITEMS = [['stock', '채널별 재고'], ['join', '가입 유형'], ['months', '할부 개월 수'], ['ship', '배송 방식'], ['svc', '노출 서비스']];
const bkChNew = () => ({ on: {}, stock: { t: '', qty: '' }, join: [], months: { 번호이동: [], 기기변경: [], 신규가입: [] }, ship: [], order: false });
let bk;
const bkNew = () => ({ on: {}, ch: [], each: false, tab: '통합 APP', cs: { all: bkChNew(), '통합 APP': bkChNew(), '통합 WEB': bkChNew() }, disp: '', from: '', to: '' });
const bkCur = () => bk.each ? bk.cs[bk.tab] : bk.cs.all;
const bkSets = () => bk.each ? BK_APP.map(c => [c, bk.cs[c]]) : [['all', bk.cs.all]];
// 할부 개월 수 행: 같은 탭에서 가입 유형도 바꾸면 고른 가입 유형만, 아니면 세 가입 유형 모두
const bkMonthRows = s => s.on.join ? BK_JOINS.filter(j => s.join.includes(j)) : BK_JOINS;
const bkTabName = k => k === 'all' ? '통합 App · Web' : BK_CH.find(x => x[0] === k)[1];

// 켠 항목 수와 입력 오류(첫 번째)를 돌려준다
function bkCheck() {
  let n = 0; const err = [];
  if (bk.on.ch) { n++; if (!bk.ch.length) err.push('전시 채널을 1개 이상 선택하세요'); }
  bkSets().forEach(([k, s]) => {
    const pre = bk.each ? `${bkTabName(k)}: ` : '';
    if (s.on.stock) { n++; if (!s.stock.t) err.push(`${pre}채널별 재고를 선택하세요`); else if (s.stock.t === 'own' && !(+s.stock.qty > 0)) err.push(`${pre}채널 전용 재고 수량을 입력하세요`); }
    if (s.on.join) { n++; if (!s.join.length) err.push(`${pre}가입 유형을 1개 이상 선택하세요`); }
    if (s.on.months) { n++; const miss = bkMonthRows(s).filter(j => !s.months[j].length); if (!bkMonthRows(s).length) err.push(`${pre}가입 유형을 먼저 선택하세요`); else if (miss.length) err.push(`${pre}${miss.join(' · ')} 할부 개월 수를 1개 이상 선택하세요`); }
    if (s.on.ship) { n++; if (!s.ship.length) err.push(`${pre}배송 방식을 1개 이상 선택하세요`); }
    if (s.on.svc) n++;
  });
  if (bk.on.disp) { n++; if (!bk.disp) err.push('전시 여부를 선택하세요'); }
  if (bk.on.period) { n++; if (!bk.from) err.push('전시 시작일을 입력하세요'); else if (bk.to && bk.to < bk.from) err.push('전시 종료일은 시작일 이후여야 합니다'); }
  return { n, err: err[0] || '' };
}
function bkFoot() {
  const { n, err } = bkCheck();
  $('#bkMsg').textContent = err || (n ? `${n}개 항목을 선택한 상품 ${selected.size}건에 적용합니다.` : '변경할 항목을 체크하세요.');
  $('#bkMsg').classList.toggle('bad', !!err);
  $('#bkApply').disabled = !n || !!err;
}

// 표 한 줄: [변경 ☐] 항목명 | 값. 변경을 켜지 않은 줄은 입력이 잠긴다
const bkRow = (key, label, on, body, cls = '') => `<div class="bk-row ${on ? 'on' : ''} ${cls}" data-bkrow="${key}">
  <label class="bk-on"><span>변경</span><input type="checkbox" data-bon="${key}" ${on ? 'checked' : ''} aria-label="${label} 변경"></label>
  <div class="bk-k">${label}</div><div class="bk-v"><fieldset ${on ? '' : 'disabled'}>${body}</fieldset></div></div>`;
const bkCb = (attr, v, on, label) => `<label class="bk-cb"><input type="checkbox" data-${attr}="${esc(v)}" ${on ? 'checked' : ''}><span>${esc(label ?? v)}</span></label>`;
const bkRd = (name, v, cur, label) => `<label class="bk-cb"><input type="radio" name="${name}" value="${esc(v)}" ${v === cur ? 'checked' : ''}><span>${esc(label)}</span></label>`;

function bkRender() {
  const s = bkCur(), allCh = bk.ch.length === BK_CH.length;
  const tabs = bk.each
    ? BK_APP.map(c => `<button type="button" role="tab" data-btab="${c}" class="${bk.tab === c ? 'on' : ''}" aria-selected="${bk.tab === c}">${bkTabName(c)}</button>`).join('')
    : '<button type="button" role="tab" class="on" aria-selected="true">통합 App · Web</button>';
  const rows = bkMonthRows(s);
  $('#bkBody').innerHTML = `
  <section class="bk-sec"><h3 class="bk-h">대상 상품</h3>
    <p class="bk-cnt">선택한 상품 <b>${selected.size}</b>건</p>
    <p class="bk-info"><span class="bk-ic" aria-hidden="true">!</span>변경할 항목을 체크하세요. 체크한 항목만 선택한 상품에 적용됩니다.</p></section>
  <section class="bk-sec"><h3 class="bk-h">전시 채널</h3>
    <div class="bk-tbl">${bkRow('ch', '전시 채널', bk.on.ch, `<div class="bk-line">${bkCb('bchall', 'all', allCh, '전체')}${BK_CH.map(([v, l]) => bkCb('bch', v, bk.ch.includes(v), l)).join('')}</div>`)}</div>
    <h4 class="bk-sub">채널별 설정</h4>
    <div class="bk-tabs"><div class="bk-tablist" role="tablist" aria-label="채널별 설정">${tabs}</div>
      <label class="bk-cb bk-each"><input type="checkbox" id="bkEach" ${bk.each ? 'checked' : ''}><span>채널별 따로 설정</span></label></div>
    <div class="bk-tbl">
      ${bkRow('stock', '채널별 재고', s.on.stock, `<div class="bk-line">${bkRd('bkStock', 'common', s.stock.t, '공통 재고')}${bkRd('bkStock', 'own', s.stock.t, '채널 전용 재고')}
        <span class="bk-qty"><input type="number" id="bkQty" min="1" value="${esc(s.stock.qty)}" placeholder="수량을 입력하세요" aria-label="채널 전용 재고 수량" ${s.stock.t === 'own' ? '' : 'disabled'}><button type="button" class="bk-clr" data-bclr aria-label="수량 지우기">×</button></span><span class="bk-unit">개</span></div>`)}
      ${bkRow('join', '가입 유형', s.on.join, `<div class="bk-line">${BK_JOINS.map(j => bkCb('bjoin', j, s.join.includes(j))).join('')}</div>`)}
      ${bkRow('months', '할부 개월 수', s.on.months, rows.length ? rows.map(j => `<div class="bk-mrow"><span class="bk-ml">${j}</span><div class="bk-pills" role="group" aria-label="${j} 할부 개월 수">${BK_MONTHS.map(m => `<label class="bk-pill"><input type="checkbox" data-bmon="${m}" data-bmj="${j}" ${s.months[j].includes(m) ? 'checked' : ''}><span>${m}</span></label>`).join('')}</div></div>`).join('') : '<p class="bk-none">가입 유형을 먼저 선택하세요.</p>')}
      ${bkRow('ship', '배송 방식', s.on.ship, `<div class="bk-line">${BK_SHIPS.map(v => bkCb('bship', v, s.ship.includes(v))).join('')}</div>`)}
      ${bkRow('svc', '노출 서비스', s.on.svc, `<div class="bk-line">${bkCb('border', 'order', s.order, '바로주문')}</div>`)}
    </div></section>
  <section class="bk-sec"><h3 class="bk-h">전시 정보</h3>
    <h4 class="bk-sub">기본 설정</h4>
    <div class="bk-tbl">
      ${bkRow('disp', '전시 여부', bk.on.disp, `<div class="bk-line">${bkRd('bkDisp', 'N', bk.disp, 'N')}${bkRd('bkDisp', 'Y', bk.disp, 'Y')}<small class="bk-hint">Y는 승인 완료 전시에만 적용</small></div>`)}
      ${bkRow('period', '전시 기간', bk.on.period, `<div class="bk-line"><input type="date" id="bkFrom" value="${bk.from}" aria-label="전시 시작일"><span class="bk-dash">-</span><input type="date" id="bkTo" value="${bk.to}" aria-label="전시 종료일"><small class="bk-hint">종료일을 비우면 상시</small></div>`)}
    </div></section>`;
  bkFoot();
}
const BK_TOP = { ch: 1, disp: 1, period: 1 };
$('#dlgBulk').addEventListener('change', e => {
  const t = e.target, s = bkCur(), d = t.dataset;
  if (d.bon) { (BK_TOP[d.bon] ? bk.on : s.on)[d.bon] = t.checked; }
  else if (t.id === 'bkEach') {
    // 켜면 지금 값을 두 채널 탭에 복사해 따로 고치고, 끄면 지금 탭 값을 두 채널 공통 값으로 쓴다
    if (t.checked) { BK_APP.forEach(c => { bk.cs[c] = clone(bk.cs.all); }); bk.tab = BK_APP[0]; }
    else bk.cs.all = clone(bk.cs[bk.tab]);
    bk.each = t.checked;
  }
  else if (d.bchall) bk.ch = t.checked ? BK_CH.map(x => x[0]) : [];
  else if (d.bch) bk.ch = BK_CH.map(x => x[0]).filter(v => v === d.bch ? t.checked : bk.ch.includes(v));
  else if (t.name === 'bkStock') { s.stock.t = t.value; if (t.value !== 'own') s.stock.qty = ''; }
  else if (d.bjoin) s.join = BK_JOINS.filter(v => v === d.bjoin ? t.checked : s.join.includes(v));
  else if (d.bmon) s.months[d.bmj] = BK_MONTHS.filter(v => v === d.bmon ? t.checked : s.months[d.bmj].includes(v));
  else if (d.bship) s.ship = BK_SHIPS.filter(v => v === d.bship ? t.checked : s.ship.includes(v));
  else if (d.border) s.order = t.checked;
  else if (t.name === 'bkDisp') bk.disp = t.value;
  else if (t.id === 'bkQty' || t.id === 'bkFrom' || t.id === 'bkTo') return; // 입력 중 값은 input에서 반영
  else return;
  bkRender();
  if (t.name === 'bkStock' && t.value === 'own') $('#bkQty')?.focus();
});
// 글자 입력은 다시 그리지 않고 값과 하단 안내만 바꾼다(입력 중 커서 유지)
$('#dlgBulk').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'bkQty') bkCur().stock.qty = t.value;
  else if (t.id === 'bkFrom') bk.from = t.value;
  else if (t.id === 'bkTo') bk.to = t.value;
  else return;
  bkFoot();
});
$('#dlgBulk').addEventListener('click', e => {
  const tab = e.target.closest('[data-btab]');
  if (tab) { bk.tab = tab.dataset.btab; bkRender(); return; }
  if (e.target.closest('[data-bclr]')) { const q = $('#bkQty'); if (q && !q.disabled) { q.value = ''; bkCur().stock.qty = ''; bkFoot(); q.focus(); } }
});

function targets() {
  // 목록에 보이는 순서(정렬 반영)대로 변경한다.
  return sorted(rowsAll().filter(d => selected.has(d.id)));
}
const chOvOf = (x, ch) => { const s = x.chset = x.chset || {}; if (!s[ch] || !s[ch].ov) s[ch] = { ov: {} }; return s[ch].ov; };
// 전시 한 건에 켠 항목을 적용한다. 적용한 항목이 있으면 true, 뺀 항목은 사유를 skip에 남긴다
function bkApplyTo(d, skip) {
  const x = d._d; let hit = false;
  if (bk.on.ch) { x.channels = CHS.filter(c => bk.ch.includes(c)); hit = true; }
  const chOn = bkSets().some(([, s]) => Object.values(s.on).some(Boolean));
  if (chOn) {
    const chs = BK_APP.filter(c => x.channels.includes(c));
    if (x.kind !== 'po') skip.push('채널별 설정: PO 상품 전시만');
    else if (!chs.length) skip.push('채널별 설정: 통합 App · Web 채널 없음');
    else chs.forEach(c => {
      const s = bk.each ? bk.cs[c] : bk.cs.all, ov = chOvOf(x, c);
      if (s.on.stock) ov.stock = { t: s.stock.t, qty: s.stock.t === 'own' ? s.stock.qty : '' };
      if (s.on.join) ov.join = s.join.slice();
      if (s.on.months) { const mo = clone(ov.months || BK_EPC_MONTHS()); bkMonthRows(s).forEach(j => { mo[j] = s.months[j].slice(); }); ov.months = mo; }
      if (s.on.ship) ov.ship = s.ship.slice();
      if (s.on.svc) ov.svc = { ...(ov.svc || { order: 'Y', gift: 'Y', td: 'Y' }), order: s.order ? 'Y' : 'N' };
      if (Object.values(s.on).some(Boolean)) hit = true;
    });
    if (bk.each && x.kind === 'po' && chs.length > 1) x.chMode = 'each';
  }
  if (bk.on.disp) { if (bk.disp === 'Y' && d.appr !== 'done') skip.push(`전시 여부: ${APPR[d.appr]} · 승인 완료만 전시`); else { x.show = bk.disp === 'Y'; hit = true; } }
  if (bk.on.period) { x.from = bk.from; x.to = bk.to; x.noEnd = !bk.to; hit = true; }
  return hit;
}
// 12-02 SB: 조회 결과 오른쪽 위 [항목 선택 상자 + 일괄 변경]. 선택한 전시가 없거나 항목을 고르지 않으면 안내만 한다
// 고른 항목은 [변경]을 켠 채로 팝업을 열고 그 줄로 스크롤한다. '전체 항목'은 아무것도 켜지 않고 연다
$('#bulkGo').addEventListener('click', () => {
  const f = $('#bulkField').value;
  if (!selected.size) { toast('일괄 변경할 전시를 목록에서 선택하세요'); return; }
  if (!f) { toast('일괄 변경 항목을 선택하세요'); $('#bulkField').focus(); return; }
  bk = bkNew();
  if (f !== 'all') (BK_TOP[f] ? bk.on : bk.cs.all.on)[f] = true;
  bkRender(); $('#dlgBulk').showModal(); $('#dlgBulk .pb-dlg-b').scrollTop = 0;
  if (f !== 'all') { const row = $(`#dlgBulk [data-bkrow="${f}"]`); row?.scrollIntoView({ block: 'center' }); row?.querySelector('.bk-v input:not([disabled])')?.focus({ preventScroll: true }); }
});
$('#bkApply').addEventListener('click', () => {
  if (bkCheck().err) return;
  const list = targets(), before = [], changed = []; let part = 0;
  list.forEach(d => {
    const s = snap(d), skip = [];
    if (bkApplyTo(d, skip)) { before.push(s); changed.push(d); }
    if (skip.length) part++;
  });
  $('#dlgBulk').close();
  if (!changed.length) { toast(`선택한 ${list.length}건 모두 적용할 수 있는 항목이 없습니다`); return; }
  selected.clear();
  update(changed, () => {});
  toast(`${changed.length}건에 일괄 변경을 적용했습니다${part ? ` · ${part}건은 일부 항목 제외` : ''}${list.length - changed.length ? ` · ${list.length - changed.length}건 변경 없음` : ''}`, () => restore(before));
});

// ---------- 다건 승인 요청 (12-01 SB) ----------
// 선택한 전시 중 임시저장 · 승인 반려 상태만 승인 요청으로 바꾼다. 승인 요청 · 승인 완료는 제외(건수 안내)
// 상세 화면의 [승인요청]과 같이 변경/승인 이력(d.hist)에 1줄을 남긴다. 승인 담당자 · 요청 사유 문구는 시연값
const APPROVER = '정지솔(SSP12344)';
$('#btnApprReq').addEventListener('click', () => {
  if (!selected.size) { toast('승인 요청할 전시를 목록에서 선택하세요'); return; }
  const list = targets(), ok = list.filter(d => d.appr === 'draft' || d.appr === 'reject'), skip = list.length - ok.length;
  if (!ok.length) { toast(`선택한 ${list.length}건 모두 승인 요청할 수 없는 상태입니다 (임시저장 · 승인 반려만 가능)`); return; }
  const before = ok.map(snap), t = nowStamp();
  ok.forEach(d => {
    const x = d._d;
    x.hist = [{ st: '승인 요청', req: EDITOR, rd: t, rs: '전시 승인 요청입니다.', ap: APPROVER, pd: '', pr: '', ver: '' }, ...(Array.isArray(x.hist) ? x.hist : [])];
    x.appr = 'req'; x.updatedAt = t; x.editor = EDITOR; flashIds.add(d.id);
  });
  selected.clear(); commit(); render();
  toast(`${ok.length}건을 승인 요청했습니다${skip ? ` · ${skip}건 제외(승인 요청 · 승인 완료 상태)` : ''}`, () => restore(before));
});


// 팝업 공통 닫기
$$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
$$('dialog.pb-dlg').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

// ---------- 토스트 (되돌리기) ----------
let undoFn = null, toastTimer;
function toast(msg, undo) {
  const t = $('#toast');
  $('#toastMsg').textContent = msg;
  undoFn = undo || null; $('#toastUndo').hidden = !undo;
  t.classList.add('on'); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.classList.remove('on'); undoFn = null; }, undo ? 6000 : 2400);
}
$('#toastUndo').addEventListener('click', () => { const f = undoFn; undoFn = null; $('#toast').classList.remove('on'); f && f(); });

// ---------- 엑셀(CSV) ----------
const COLS = [['id', '전시ID'], ['name', '전시명'], ['area', '전시 유형'], ['ch', '전시 채널'], ['appr', '상태'], ['disp', '전시여부(Y/N)'], ['rank', '노출순위'], ['from', '전시시작일'], ['to', '전시종료일']];
const GUIDE = ['# 비우면 신규 등록 · 있으면 수정', '# 필수 · 60자 이내', `# ${SVCS.join(' / ')}`, `# 여러 개는 / 로 구분: ${CHS.join(' / ')}`, `# ${Object.values(APPR).join(' / ')}`, '# Y / N', '# 1~999', '# YYYY-MM-DD', '# 비우면 상시'];
// 목록 내려받기는 화면의 읽기 전용 열(운영 상태 · 담당자 등)도 함께 내려준다. 올릴 때는 COLS만 읽는다
const INFO_COLS = ['버전', '연결 상품', '고객 선택 방식', '운영 상태', 'EPC 상태', '담당자', '담당팀', '최종등록(수정)자', '최종등록(수정)일시'];
const csvCell = v => { const s = String(v ?? ''); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const toCsv = rows => '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const exportRow = d => { const x = d._d, m = meta(x), ep = epcState(x);
  return [d.id, d.name, d.area, d.ch.join('/'), APPR[d.appr], d.disp, d.rank, d.from, d.to, `V${m.ver}`, connNames(x).join('/'), d.method, d.op, ep ? ep[0] : '', m.owner, m.team, m.editor, m.at]; };
const stamp = () => nowStamp().replace(/[-: ]/g, '').slice(0, 12);
function downloadTemplate() {
  download('상품전시_일괄등록_양식.csv', toCsv([COLS.map(c => c[1]), GUIDE, ['', 'Galaxy S26 Edge 사전예약', '기기서비스', '통합 APP/통합 WEB', '임시저장', 'N', '1', '2026-11-01', ''], [rowsAll()[0]?.id || '000001', '(수정 예시) 빈 칸은 기존 값 유지', '', '', '승인요청', '', '', '', '']]));
  toast('엑셀 양식을 내려받았습니다. 예시 행은 지우고 작성하세요');
}
$('#btnTemplate')?.addEventListener('click', downloadTemplate);
$('#uTemplate').addEventListener('click', downloadTemplate);
$('#btnExport').addEventListener('click', () => {
  const list = selected.size ? sorted(rowsAll().filter(d => selected.has(d.id))) : sorted(filtered());
  download(`상품전시_목록_${stamp()}.csv`, toCsv([[...COLS.map(c => c[1]), ...INFO_COLS], ...list.map(exportRow)]));
  toast(`${selected.size ? '선택한' : '검색 결과'} ${list.length}건을 내려받았습니다`);
});

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
async function readText(file) {
  const buf = await file.arrayBuffer();
  // Excel 'CSV UTF-8'은 UTF-8, 그냥 'CSV'로 저장하면 한글 Windows에서 CP949(EUC-KR)로 저장된다.
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return new TextDecoder('euc-kr').decode(buf); }
}
const normDate = s => { const m = String(s).trim().match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/); return m ? `${m[1]}-${pad(m[2])}-${pad(m[3])}` : null; };
const validDate = s => { const d = new Date(s + 'T00:00:00'); return !isNaN(d) && d.toISOString().slice(0, 10) === s; };
const APPR_BY_LABEL = Object.fromEntries(Object.entries(APPR).map(([k, v]) => [v, k]));

// 파일 → 행별 검증 결과. 수정 행의 빈 칸은 기존 값을 유지한다.
function validate(text) {
  const rows = parseCsv(text);
  if (!rows.length) return { fatal: '빈 파일입니다' };
  const head = rows[0].map(h => h.trim());
  const idx = Object.fromEntries(COLS.map(([k, l]) => [k, head.indexOf(l)]));
  const missing = COLS.filter(([k]) => idx[k] < 0).map(c => c[1]);
  if (missing.length) return { fatal: `양식의 열 이름이 다릅니다. 없는 열: ${missing.join(', ')} · 엑셀 양식을 내려받아 작성하세요` };
  const body = rows.slice(1).map((r, i) => ({ r, line: i + 2 })).filter(({ r }) => r.some(c => c.trim()) && !String(r[0]).trim().startsWith('#'));
  if (body.length > 1000) return { fatal: `한 번에 1,000행까지 올릴 수 있습니다 (현재 ${body.length}행)` };
  // Excel은 000001을 1로 바꿔 저장하므로 숫자 전시ID는 6자리로 맞춘다
  const idOf = r => { const s = (r[idx.id] || '').trim(); return /^\d+$/.test(s) ? dispId(+s) : s; };
  const seen = new Map();
  body.forEach(({ r }) => { const id = idOf(r); if (id) seen.set(id, (seen.get(id) || 0) + 1); });
  const out = body.map(({ r, line }) => {
    const g = k => (r[idx[k]] ?? '').trim();
    const id = idOf(r), kind = id ? '수정' : '등록', base = id ? byId(id) : null, errs = [], v = {};
    if (id && !base) errs.push(`존재하지 않는 전시ID입니다 (${id})`);
    if (id && seen.get(id) > 1) errs.push('같은 전시ID가 파일 안에 두 번 이상 있습니다');
    const need = (k, label) => { if (!g(k) && kind === '등록') errs.push(`${label}은(는) 필수입니다`); return g(k); };
    const name = need('name', '전시명'); if (name) name.length > 60 ? errs.push('전시명은 60자 이내로 입력하세요') : v.name = name;
    const area = need('area', '전시 유형'); if (area) SVCS.includes(area) ? v.area = area : errs.push(`전시 유형 '${area}'은(는) 없는 값입니다 (${SVCS.join('/')})`);
    const ch = need('ch', '전시 채널'); if (ch) {
      const l = ch.split('/').map(x => x.trim()).filter(Boolean), bad = l.filter(x => !CHS.includes(x));
      bad.length ? errs.push(`전시 채널 '${bad.join(', ')}'은(는) 없는 값입니다 (${CHS.join('/')})`) : v.ch = l;
    }
    const appr = need('appr', '상태'); if (appr) APPR_BY_LABEL[appr] ? v.appr = APPR_BY_LABEL[appr] : errs.push(`상태 '${appr}'은(는) 없는 값입니다 (${Object.values(APPR).join('/')})`);
    const disp = need('disp', '전시여부').toUpperCase(); if (disp) ['Y', 'N'].includes(disp) ? v.disp = disp : errs.push(`전시여부는 Y 또는 N으로 입력하세요 ('${disp}')`);
    const rank = need('rank', '노출순위'); if (rank) /^\d+$/.test(rank) && +rank >= 1 && +rank <= 999 ? v.rank = +rank : errs.push(`노출순위는 1~999 사이 숫자로 입력하세요 ('${rank}')`);
    const from = need('from', '전시시작일'); if (from) { const n = normDate(from); n && validDate(n) ? v.from = n : errs.push(`전시시작일 형식이 잘못됐습니다 ('${from}' → YYYY-MM-DD)`); }
    const to = g('to'); if (to) { const n = normDate(to); n && validDate(n) ? v.to = n : errs.push(`전시종료일 형식이 잘못됐습니다 ('${to}' → YYYY-MM-DD)`); }
    const f = v.from || base?.from, t = 'to' in v ? v.to : base?.to;
    if (f && t && t < f) errs.push(`전시종료일(${t})이 시작일(${f})보다 빠릅니다`);
    return { line, kind, id, name: name || base?.name || '', v, errs, ok: !errs.length, raw: COLS.map(([k]) => r[idx[k]] ?? '') };
  });
  return { rows: out };
}

// ---------- 엑셀 업로드 팝업 ----------
let pending = null, pendingFile = '';
function resetUpload() {
  pending = null; pendingFile = ''; $('#uFile').value = '';
  $('#uDropText').innerHTML = '<b>파일을 끌어다 놓거나 눌러서 선택</b><small>CSV(.csv) · 최대 1,000행 · Excel에서 ‘CSV UTF-8’ 또는 ‘CSV’로 저장</small>';
  $('#uCheck').hidden = true; $('#uApply').disabled = true; $('#uApply').textContent = '업로드';
}
async function takeFile(file) {
  if (!file) return;
  if (!/\.csv$/i.test(file.name)) { toast('CSV(.csv) 파일만 올릴 수 있습니다. Excel에서 ‘다른 이름으로 저장 → CSV’를 선택하세요'); return; }
  pendingFile = file.name;
  $('#uDropText').innerHTML = `<b>${esc(file.name)}</b><small>${(file.size / 1024).toFixed(1)}KB · 다른 파일을 올리려면 다시 누르세요</small>`;
  const res = validate(await readText(file));
  $('#uCheck').hidden = false;
  if (res.fatal) {
    pending = null;
    $('#uCheckSum').innerHTML = `<p class="pb-check-msg" style="color:var(--bad)">${esc(res.fatal)}</p>`;
    $('#uApply').disabled = true; return;
  }
  pending = res.rows;
  const ok = pending.filter(r => r.ok), fail = pending.length - ok.length;
  $('#uCheckSum').innerHTML = `<div><b>${pending.length}</b>전체 행</div><div class="ok"><b>${ok.filter(r => r.kind === '등록').length}</b>신규 등록</div><div class="ok"><b>${ok.filter(r => r.kind === '수정').length}</b>수정</div><div class="bad"><b>${fail}</b>오류</div>
    <p class="pb-check-msg">${fail ? `오류 ${fail}건은 반영하지 않습니다. 정상 ${ok.length}건만 반영하고 결과 화면에서 오류 사유를 확인할 수 있습니다.` : '모든 행이 정상입니다.'}</p>`;
  $('#uApply').disabled = !pending.length;
  $('#uApply').textContent = ok.length ? `${ok.length}건 반영` : '결과 보기';
}
$('#btnUpload')?.addEventListener('click', () => { resetUpload(); $('#dlgUpload').showModal(); });
$('#uFile').addEventListener('change', e => takeFile(e.target.files[0]));
const drop = $('#uDrop');
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => takeFile(e.dataTransfer.files[0]));

// 업로드 반영 → 결과 화면. 신규 등록은 '작성중' 전시로 생긴다(연결 상품 등은 등록/수정 화면에서 채운다)
let lastResult = null;
$('#uApply').addEventListener('click', () => {
  if (!pending) return;
  const t = nowStamp(), applied = [];
  pending.filter(r => r.ok).forEach(r => {
    if (r.kind === '수정') { const d = byId(r.id); Object.assign(d, r.v); touch(d._d); applied.push(r.id); }
    else {
      const d = norm(Object.assign(newDisplay(), { id: nextDisplayId(), ver: 1, updatedAt: t, editor: EDITOR }));
      Object.assign(view(d), r.v); DISPLAYS.unshift(d);
      r.id = dispId(d.id); applied.push(r.id);
    }
  });
  commit();
  lastResult = { file: pendingFile, at: t.slice(0, 16), rows: pending, applied };
  $('#dlgUpload').close();
  render();
  showResult();
});

let rTab = 'all';
function showResult() {
  const { rows, file, at } = lastResult, ok = rows.filter(r => r.ok), fail = rows.filter(r => !r.ok);
  $('#rSub').innerHTML = `<b>${esc(file)}</b> · ${esc(at)} 업로드. 정상 행은 목록에 바로 반영했고, 오류 행은 반영하지 않았습니다. 오류 사유를 확인하고 실패 항목만 내려받아 고친 뒤 다시 올리세요.`;
  $('#rCards').innerHTML = `<div><span>전체</span><b>${rows.length}</b><small>빈 행·안내 행 제외</small></div>
    <div class="ok"><span>성공</span><b>${ok.length}</b><small>등록 ${ok.filter(r => r.kind === '등록').length} · 수정 ${ok.filter(r => r.kind === '수정').length}</small></div>
    <div class="bad"><span>실패</span><b>${fail.length}</b><small>오류 사유 ${fail.reduce((n, r) => n + r.errs.length, 0)}건</small></div>
    <div><span>성공률</span><b>${rows.length ? Math.round(ok.length / rows.length * 100) : 0}%</b><small>반영 완료</small></div>`;
  $('#rcAll').textContent = rows.length; $('#rcOk').textContent = ok.length; $('#rcFail').textContent = fail.length;
  $('#rFailDown').disabled = !fail.length;
  rTab = fail.length ? 'fail' : 'all';
  renderResult();
  $('#v-list').classList.remove('on'); $('#v-result').classList.add('on'); window.scrollTo(0, 0);
}
function renderResult() {
  $$('#rTabs [role=tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.r === rTab)));
  const list = lastResult.rows.filter(r => rTab === 'all' || (rTab === 'ok') === r.ok);
  $('#rGrid tbody').innerHTML = list.map(r => `<tr>
    <td>${r.line}</td><td>${r.kind === '등록' ? '<span class="chip acc">신규 등록</span>' : '<span class="chip">수정</span>'}</td>
    <td class="pb-id">${esc(r.id) || '-'}</td><td>${esc(r.name) || '<span style="color:var(--muted)">(전시명 없음)</span>'}</td>
    <td>${r.ok ? '<span class="tag ok">성공</span>' : '<span class="tag bad">실패</span>'}</td>
    <td class="pb-reason">${r.ok ? '<span style="color:var(--muted)">-</span>' : `<ul>${r.errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`}</td></tr>`).join('')
    || '<tr><td colspan="6" class="empty" style="border:0">해당하는 행이 없습니다</td></tr>';
}
$('#rTabs').addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (!b) return; rTab = b.dataset.r; renderResult(); });
$('#rFailDown').addEventListener('click', () => {
  const fail = lastResult.rows.filter(r => !r.ok);
  // 실패 행은 올린 값 그대로 + 오류 사유 열을 붙여 내려준다.
  download(`상품전시_업로드_실패_${stamp()}.csv`, toCsv([[...COLS.map(c => c[1]), '오류 사유'], ...fail.map(r => [...(r.raw || []), r.errs.join(' / ')])]));
  toast(`실패 ${fail.length}건을 내려받았습니다. 오류 사유 열을 지우고 고쳐서 다시 올리세요`);
});
$('#rBack').addEventListener('click', () => {
  $('#v-result').classList.remove('on'); $('#v-list').classList.add('on');
  // 방금 반영한 행을 선택해 두고 강조한다.
  resetFilter();
  selected.clear(); lastResult.applied.forEach(id => { selected.add(id); flashIds.add(id); });
  st.sort = 'upd'; st.dir = 'desc'; st.page = 1;
  render();
  if (lastResult.applied.length) toast(`업로드로 반영한 ${lastResult.applied.length}건을 선택해 두었습니다`);
});
$('#rRetry').addEventListener('click', () => { resetUpload(); $('#dlgUpload').showModal(); });

// ---------- 시작 ----------
renderOptions();
Object.entries(FILTERS).forEach(([id, k]) => $('#' + id).value = st[k]);
render();
// 등록/수정 화면에서 저장하고 넘어오면 그 안내를 띄운다
// 12-15 v0.4.1 등록 화면(display-create-v041.ts goList)이 남긴 안내 문구
try { const m = sessionStorage.getItem('product-v041.toast'); if (m) { sessionStorage.removeItem('product-v041.toast'); toast(m); } } catch {}
