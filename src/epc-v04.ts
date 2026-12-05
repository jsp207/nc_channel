// @ts-nocheck
// EPC 상품 관리 v0.4 · 목록·상세 (epc-v04.html): 목록과 상세를 한 파일에서 관리하는 화면(v0.2 epc-v02.ts 복사본).
// 12-05 BSS EPC 조회 SB 반영: 목록에 전시정보(N건 → 팝업) 열 추가, 상세는 SB 구성 + 항목별 노출 ON/OFF · 수정(src/epc-v04-detail.ts)
// 12-04 v0.4: 메뉴명을 EPC 상품조회에서 EPC 상품 관리로 바꿨다(LNB · 목록 제목 · 경로). 화면 구성은 v0.2와 같다.
//   epc-v04.html          → 목록. EPC 상품을 조회 조건으로 찾는 읽기 전용 목록, 조회 결과 JSON · CSV 다운로드
//   epc-v04.html?epc=ID   → 상세. EPC에서 받은 값을 보여 주는 읽기 전용 상세, ?tab=hist 이면 변경이력조회 탭
// 목록과 상세는 쓰는 스타일 세트가 달라서(목록: style.css · list.css, 상세: admin-shell.css · payment2/4.css) 화면에 맞는 것만 불러온다.
// 상세에서 수정할 수 있는 값은 공제항목 반영 ON/OFF 하나뿐이다. 기본 OFF, 바꾸면 바로 저장하고 처리 정보를 남긴다(sessionStorage).
// EPC 상품 데이터는 src/data/epc.ts(epc-products.json · epc-codes.json)에서 가져온다.
import { requireAuthentication } from "./auth";
import { PO, poBy, LV2S, LV3S, epcOf, selPS } from "./data/epc";
import { poTpls, tplBy, nowStamp } from "./display-data";
import { ST_LIST, epcRow, epcExport, epcCsv } from "./epc-export";
import { initDetail as initDetailV04 } from "./epc-v04-detail";
import { dispCountHtml, openDispModal, boChkCount } from "./epc-v04-shared";

requireAuthentication();

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PAGE_FILE = 'epc-v04.html';
const detailHref = epc => `${PAGE_FILE}?epc=${encodeURIComponent(epc)}`;
const EPC_ID = new URLSearchParams(location.search).get('epc');
const MODE = EPC_ID ? 'detail' : 'list';

// 화면에 맞는 스타일만 불러온 뒤 그린다. 스타일이 오기 전에는 두 영역 모두 hidden이라 깨진 화면이 보이지 않는다
const STYLES = {
  list: () => Promise.all([import("./style.css"), import("./list.css"), import("./epc-list.css"), import("./list-unified.css"), import("./epc-v04.css")]),
  detail: () => Promise.all([import("./admin-shell.css"), import("./payment2.css"), import("./payment4.css"), import("./list-unified.css"), import("./epc-v04.css")]),
};
document.body.classList.add(MODE === 'detail' ? 'p4d' : 'ul');
$(MODE === 'detail' ? '#epc-list' : '#epc-detail').remove();
STYLES[MODE]().then(() => {
  MODE === 'detail' ? initDetail() : initList();
  $(MODE === 'detail' ? '#epc-detail' : '#epc-list').hidden = false;
});

// =====================================================================
// 목록
// =====================================================================
function initList() {
  const SIZE = 10;
  const ST_CLS = { 출시: 'wait', 검증: 'chk', 운영: 'ok', 가입중단: 'stop', 퇴출: 'off' };
  // 첫 페이지는 상태별 행을 한 번에 볼 수 있는 순서로 둔다
  const HEAD_PO = ['PLN-020', 'PLN-021', 'PLN-022', 'DEV-001', 'DEV-002', 'DEV-003', 'ADD-001', 'DEV-030', 'PLN-023', 'ADD-008'];
  const ROWS = [...HEAD_PO.map(poBy), ...PO.filter(p => !HEAD_PO.includes(p.id))].map(epcRow);

  // ---------- 조회 조건 ----------
  // 조회 조건은 [조회]를 눌러야 반영된다. LV3 목록은 고른 LV2에 속한 것만 보인다
  const FILTERS = { fKey: 'key', fQ: 'q', fLv2: 'lv2', fLv3: 'lv3', fSt: 'st' };
  const ST_DEF = () => ({ key: 'all', q: '', lv2: '', lv3: '', st: '' });
  const st = { ...ST_DEF(), page: 1 };
  const fill = (id, list) => { $(`#${id}`).innerHTML = ['', ...list].map(v => `<option value="${esc(v)}">${esc(v || '전체')}</option>`).join(''); };
  const lv3Of = lv2 => Object.keys(LV3S).filter(k => !lv2 || LV3S[k].lv2 === lv2);
  fill('fLv2', LV2S.filter(v => ROWS.some(r => r.lv2 === v))); fill('fLv3', lv3Of('')); fill('fSt', ST_LIST);
  $('#fLv2').addEventListener('change', e => fill('fLv3', lv3Of(e.target.value)));

  function filtered() {
    const q = st.q.toLowerCase();
    const has = v => v.toLowerCase().includes(q);
    const hitQ = r => !q || (st.key === 'name' ? has(r.name) : st.key === 'epc' ? has(r.epc) : st.key === 'spec' ? has(r.spec) || has(r.specId) : has(r.name) || has(r.epc) || has(r.spec) || has(r.specId) || has(r.po));
    return ROWS.filter(r => hitQ(r) && (!st.lv2 || r.lv2 === st.lv2) && (!st.lv3 || r.lv3 === st.lv3) && (!st.st || r.st === st.st));
  }
  function applyFilter() {
    Object.entries(FILTERS).forEach(([id, k]) => st[k] = $('#' + id).value.trim());
    st.page = 1;
    render();
  }
  $('#lFilter').addEventListener('submit', e => { e.preventDefault(); applyFilter(); });
  $('#lFilter').addEventListener('reset', e => {
    e.preventDefault();
    const def = ST_DEF();
    fill('fLv3', lv3Of(''));
    Object.entries(FILTERS).forEach(([id, k]) => $('#' + id).value = def[k]);
    applyFilter();
  });

  // ---------- 목록 ----------
  // EPC 상품ID를 누르면 같은 파일의 상세(epc-v04.html?epc=ID)로 이동
  const rowHtml = r => `<tr>
  <td><a class="lid" href="${detailHref(r.epc)}">${esc(r.epc)}</a></td>
  <td class="c">${esc(String(r.ver).replace(/^v/i, ''))}</td>
  <td title="${esc(r.name)}">${esc(r.name)}${(n => n ? ` <span class="ev-chk" title="EPC 새 버전 반영으로 BO 수정값 ${n}건 확인 필요(EPC 버전 정책 §6)">확인 필요</span>` : '')(boChkCount(r.p))}</td>
  <td>${esc(r.lv2)}</td>
  <td title="${esc(r.lv3)}">${esc(r.lv3)}</td>
  <td title="${esc(r.spec)}">${esc(r.spec)}</td>
  <td class="c"><span class="lb ${ST_CLS[r.st]}">${r.st}</span></td>
  <td class="c">${r.at}</td>
  <td class="c">${dispCountHtml(r.p)}</td>
</tr>`;
  // 페이지 번호는 9개까지 보이고, 넘치면 … 뒤에 마지막 페이지
  const PG_IC = { first: '<path d="M7 6v12M17 6l-6 6 6 6"/>', prev: '<path d="m15 6-6 6 6 6"/>', next: '<path d="m9 6 6 6-6 6"/>', last: '<path d="M17 6v12M7 6l6 6-6 6"/>' };
  function pagerHtml(page, pages) {
    const b = (p, label, ic, dis) => `<button type="button" data-p="${p}" aria-label="${label}" ${dis ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${PG_IC[ic]}</svg></button>`;
    let nums;
    if (pages <= 9) nums = Array.from({ length: pages }, (_, i) => i + 1);
    else { const s = Math.max(1, Math.min(page - 4, pages - 9)); nums = [...Array.from({ length: 9 }, (_, i) => s + i), '…', pages]; }
    return b(1, '첫 페이지', 'first', page === 1) + b(page - 1, '이전 페이지', 'prev', page === 1)
      + nums.map(n => n === '…' ? '<button type="button" disabled aria-hidden="true">…</button>' : `<button type="button" data-p="${n}" ${n === page ? 'aria-current="page"' : ''}>${n}</button>`).join('')
      + b(page + 1, '다음 페이지', 'next', page === pages) + b(pages, '마지막 페이지', 'last', page === pages);
  }
  function render() {
    const list = filtered(), pages = Math.max(1, Math.ceil(list.length / SIZE));
    st.page = Math.min(st.page, pages);
    const from = (st.page - 1) * SIZE, rows = list.slice(from, from + SIZE);
    $('#listTable tbody').innerHTML = rows.length ? rows.map(rowHtml).join('')
      : '<tr><td colspan="9" class="empty">조회 조건에 맞는 EPC 상품이 없어요. 검색 조건을 바꾸거나 초기화하세요.</td></tr>';
    $('#lCount').textContent = list.length.toLocaleString();
    $('#pager').innerHTML = pagerHtml(st.page, pages);
  }
  // 12-05 전시정보 N건을 누르면 이 상품을 연결한 전시 목록 팝업
  $('#listTable').addEventListener('click', e => { const b = e.target.closest('[data-a="disp"]'); if (b) openDispModal(poBy(b.dataset.po)); });
  $('#pager').addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (!b || b.disabled) return; st.page = +b.dataset.p; render(); });

  // ---------- 다운로드 ----------
  // 마지막으로 [조회]한 조건의 결과 전체(모든 페이지)를 내려받는다. JSON = 상세 구조 그대로, CSV = 상품 한 줄(엑셀로 열 수 있음)
  function download(fmt) {
    const list = filtered();
    if (!list.length) { alert('내려받을 EPC 상품이 없어요. 조회 조건을 바꿔 주세요.'); return; }
    const { page, ...cond } = st;
    const filter = Object.values(cond).some(v => v && v !== 'all') ? cond : null;
    const [body, type] = fmt === 'csv'
      ? ['﻿' + epcCsv(list), 'text/csv;charset=utf-8'] // BOM: 엑셀에서 한글이 깨지지 않게
      : [JSON.stringify(epcExport(list, filter), null, 2) + '\n', 'application/json'];
    const blob = new Blob([body], { type });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `EPC상품_조회결과_${nowStamp().replace(/[-: ]/g, '').slice(0, 12)}.${fmt}` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 0);
  }
  $('#btnDownJson').addEventListener('click', () => download('json'));
  $('#btnDownCsv').addEventListener('click', () => download('csv'));

  render();
}

// =====================================================================
// 상세 (?epc=EPC 상품ID): 12-05 BSS EPC 조회 SB 반영 구성은 src/epc-v04-detail.ts
// =====================================================================
function initDetail() { initDetailV04({ EPC_ID, PAGE_FILE }); }
