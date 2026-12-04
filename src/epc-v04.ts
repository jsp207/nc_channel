// @ts-nocheck
// EPC 상품 관리 v0.4 · 목록·상세 (epc-v04.html): 목록과 상세를 한 파일에서 관리하는 화면(v0.2 epc-v02.ts 복사본).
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

requireAuthentication();

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PAGE_FILE = 'epc-v04.html';
const detailHref = epc => `${PAGE_FILE}?epc=${encodeURIComponent(epc)}`;
const EPC_ID = new URLSearchParams(location.search).get('epc');
const MODE = EPC_ID ? 'detail' : 'list';

// 화면에 맞는 스타일만 불러온 뒤 그린다. 스타일이 오기 전에는 두 영역 모두 hidden이라 깨진 화면이 보이지 않는다
const STYLES = {
  list: () => Promise.all([import("./style.css"), import("./list.css"), import("./epc-list.css"), import("./list-unified.css")]),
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
  <td class="c">${esc(r.ver)}</td>
  <td title="${esc(r.name)}">${esc(r.name)}</td>
  <td>${esc(r.lv2)}</td>
  <td title="${esc(r.lv3)}">${esc(r.lv3)}</td>
  <td title="${esc(r.spec)}">${esc(r.spec)}</td>
  <td class="c"><span class="lb ${ST_CLS[r.st]}">${r.st}</span></td>
  <td class="c">${r.at}</td>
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
      : '<tr><td colspan="8" class="empty">조회 조건에 맞는 EPC 상품이 없어요. 검색 조건을 바꾸거나 초기화하세요.</td></tr>';
    $('#lCount').textContent = list.length.toLocaleString();
    $('#pager').innerHTML = pagerHtml(st.page, pages);
  }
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
// 상세 (?epc=EPC 상품ID)
// 레이아웃은 결제관리 v0.2.3 상세(payment2.css · payment4.css의 .ph · .sec · .ft · .foot)를 그대로 쓴다.
// =====================================================================
function initDetail() {
  const won = n => Number(n).toLocaleString('ko-KR');
  const USER = '김상품(P000020)';
  const LIST = PAGE_FILE;
  const KEY = 'nova-epc-deduct'; // v0.1 · v0.2 상세와 같은 키: 공제항목 반영 값을 버전 사이에 그대로 이어 쓴다
  const TONE = { 운영: 'ok', 출시: 'ac', 검증: 'ac', 가입중단: 'warn', 퇴출: 'gray' };

  const badge = (t, tone = TONE[t] ?? '') => `<span class="bdg ${tone}">${esc(t)}</span>`;
  const chips = a => a.length ? `<span class="p5-chips">${a.map(x => `<span class="p5-chip gray">${esc(x)}</span>`).join('')}</span>` : '<span class="dim-t">-</span>';
  const crumb = a => `<nav class="crumb" aria-label="현재 위치">${['홈', '상품 관리', ...a].map((c, i, all) => i === all.length - 1 ? `<b>${esc(c)}</b>` : esc(c)).join('<span aria-hidden="true">›</span>')}</nav>`;
  const ph = (title, right = '') => `<div class="ph"><h1 class="h1">${title}</h1><div class="ph-r">${right}</div></div>`;
  const sec = (t, body, hint = '') => `<section class="sec"><div class="sec-h"><h3>${t}</h3>${hint ? `<span class="hint">${hint}</span>` : ''}</div>${body}</section>`;
  const ft = rows => `<table class="ft"><colgroup><col class="k"><col><col class="k"><col></colgroup><tbody>${rows}</tbody></table>`;
  const tr2 = (k1, v1, k2, v2) => `<tr><th>${k1}</th><td>${v1}</td><th>${k2}</th><td>${v2}</td></tr>`;
  const tr1 = (k, v) => `<tr><th>${k}</th><td colspan="3">${v}</td></tr>`;
  const val = v => v == null || v === '' ? '-' : esc(v);
  const listBtn = `<a class="btn lg" href="${LIST}">목록</a>`;

  // 공제항목 반영 저장값: { [EPC 상품ID]: { on, at, by } }
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const DED = load();
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(DED)); } catch { /* 저장 실패해도 화면은 동작 */ } };

  const p = PO.find(x => x.epc === EPC_ID);

  // 탭: 상품상세(detail) · 변경이력조회(hist). URL ?tab=hist 로 바로 열 수 있다.
  const TABS = [['detail', '상품상세'], ['hist', '변경이력조회']];
  let TAB = new URLSearchParams(location.search).get('tab') === 'hist' ? 'hist' : 'detail';
  let PAGE = 1;
  const PER = 10;

  // 변경이력 목업(SB 첨부 화면 기준). 상태 · 변경사항 · 미리보기 컬럼은 이 화면에서 제외함.
  const HIST = [
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.07.28 11:24:11', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '', doneWhy: '' },
    { ver: '', req: '', reqAt: '', reqWhy: '이번 캠페인 공지입니다', apr: '', doneAt: '', doneWhy: '' },
    { ver: 'V.2', req: '김지훈 (SSP2332)', reqAt: '2026.07.25 10:10:06', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.07.25 10:10:06', doneWhy: '이미지가 깨집니다' },
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.07.25 10:10:06', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.07.25 10:10:06', doneWhy: '이미지가 깨집니다' },
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.07.23 15:22:03', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.07.23 15:22:03', doneWhy: '재업로드 예정' },
    { ver: 'V.1', req: '김지훈 (SSP2332)', reqAt: '2026.07.22 10:21:04', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.07.22 10:21:04', doneWhy: '' },
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.06.30 08:30:08', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.06.30 08:30:08', doneWhy: '이미지가 깨집니다' },
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.06.30 08:30:08', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.06.30 08:30:08', doneWhy: '' },
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.06.30 08:30:08', reqWhy: '', apr: '정지솔 (SSP12344)', doneAt: '2026.06.30 08:30:08', doneWhy: '' },
  ];

  const tabBar = () => `<div class="tabs" role="tablist" aria-label="EPC 상품 상세 탭">${TABS.map(([k, l]) =>
    `<button type="button" role="tab" data-tab="${k}" class="${TAB === k ? 'on' : ''}" aria-selected="${TAB === k}">${l}</button>`).join('')}</div>`;

  function histView() {
    const total = HIST.length, pages = Math.max(1, Math.ceil(total / PER));
    PAGE = Math.min(Math.max(1, PAGE), pages);
    const rows = HIST.slice((PAGE - 1) * PER, PAGE * PER).map((h, i) => {
      const no = total - (PAGE - 1) * PER - i;
      return `<tr><td>${no}</td><td>${val(h.ver)}</td><td>${val(h.req)}</td><td class="mid">${val(h.reqAt)}</td><td class="l">${val(h.reqWhy)}</td>
        <td>${val(h.apr)}</td><td class="mid">${val(h.doneAt)}</td><td class="l">${val(h.doneWhy)}</td></tr>`;
    }).join('');
    const nav = (a, label, aria, dis) => `<button type="button" data-pg="${a}" aria-label="${aria}" ${dis ? 'disabled' : ''}>${label}</button>`;
    const pager = `<nav class="pager" aria-label="페이지">${nav(1, '«', '처음', PAGE === 1)}${nav(PAGE - 1, '‹', '이전', PAGE === 1)}
      ${Array.from({ length: pages }, (_, i) => `<button type="button" data-pg="${i + 1}" class="${PAGE === i + 1 ? 'on' : ''}" ${PAGE === i + 1 ? 'aria-current="page"' : ''}>${i + 1}</button>`).join('')}
      ${nav(PAGE + 1, '›', '다음', PAGE === pages)}${nav(pages, '»', '마지막', PAGE === pages)}</nav>`;
    return `<section class="sec"><div class="tw"><table class="tbl"><thead><tr><th>No.</th><th>Ver.</th><th>승인 요청자</th><th>요청 일시</th><th class="l">요청 사유</th><th>승인 담당자</th><th>처리 일시</th><th class="l">처리 사유</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="8">변경 이력이 없습니다.</td></tr>'}</tbody></table></div>${pager}</section>`;
  }

  function view() {
    if (!p) return `${crumb(['EPC 상품 관리', '상세'])}<div class="emptybox">EPC 상품을 찾을 수 없습니다.</div><div class="foot">${listBtn}</div>`;
    const head = `${crumb(['EPC 상품 관리', '상세'])}${ph('EPC 상품 상세')}${tabBar()}`;
    if (TAB === 'hist') return `${head}${histView()}<div class="foot pm3h-foot">${listBtn}</div>`;
    const r = epcRow(p), x = epcOf(p), add = selPS(p).flatMap(s => s.cands.map(c => c.add));
    const d = DED[p.epc] || { on: false };
    const psRows = p.dt.map(ps => ps.req
      ? `<tr><td class="mid">${esc(ps.id)}</td><td class="l">${esc(ps.name)}</td><td>${badge('필수', 'ac')}</td><td>-</td><td class="l">${esc(ps.desc)}</td></tr>`
      : `<tr><td class="mid">${esc(ps.id)}</td><td class="l">${esc(ps.name)}</td><td>${badge('선택')}</td><td>${ps.min} ~ ${ps.max}개</td>
         <td class="l"><div class="dim-t">후보 ${ps.cands.length}개</div>${chips(ps.cands.map(c => `${c.n} (${c.add ? '+' + won(c.add) + '원' : '추가금 없음'})`))}</td></tr>`).join('');
    const mpRows = (p.mpg || []).flatMap(g => g.mps.map(m => `<tr><td class="l">${esc(g.name)} <span class="dim-t">(${g.min} ~ ${g.max}개)</span></td>
      <td class="mid">${esc(m.id)}</td><td class="l">${esc(m.name)}</td><td class="mid">${esc(m.svc)}</td><td>${m.from} ~ ${m.to}</td></tr>`)).join('');

    return `${head}
    ${sec('상품 기본 정보', ft(
      tr2('EPC 상품ID', `<span class="mid">${esc(p.epc)}</span>`, '버전', esc(p.ver))
      + tr2('EPC 상품명', esc(p.name), 'PO ID', `<span class="mid">${esc(p.id)}</span>`)
      + tr2('상품 구분', esc(p.type), '상품유형', val(p.cat))
      + tr2('EPC 상태', badge(p.st), '판매상태', esc(p.sale))
      + tr1('상품 설명', val(p.desc))
      + tr1('이미지', chips(p.img || []))
      + tr1('안내 템플릿', chips(poTpls(p).map(id => tplBy(id)?.n || id)))
      + tr1('최종등록일시', r.at)))}
    ${sec('EPC 분류', ft(
      tr2('LV1', '상품', 'LV2', esc(x.lv2))
      + tr2('LV3', esc(x.lv3), 'Product Spec ID', `<span class="mid">${r.specId}</span>`)
      + tr1('Product Spec', esc(x.spec))))}
    ${sec('계약 속성', ft(
      tr2('계약유형', val(x.contract), '회선필수', val(x.line))
      + tr2('제공주체', val(x.provider), '회선종류', val(x.lineKind))
      + tr1('회선상태', val(x.lineState))
      + tr1('기존 가입상품', val(x.exist))
      + tr2('중복가입', val(x.dup), '상품 조합', val(x.combo))))}
    ${sec('가격 정책', ft(
      tr2('기본가', `${won(p.base)}원`, '선택 추가금', add.length ? `${won(Math.min(...add))}원 ~ ${won(Math.max(...add))}원` : '-')
      + tr1('공제항목 반영', `<span class="p5-line"><button type="button" class="tgl ${d.on ? 'on' : ''}" role="switch" aria-checked="${d.on}" aria-label="공제항목 반영" data-a="deduct"></button><b>${d.on ? 'ON' : 'OFF'}</b>
        <span class="dim-t">${d.on ? '고객 화면 금액을 공제항목(할인)을 뺀 납부 예정 금액으로 노출함' : 'EPC Price policy의 정상가를 노출함'}</span></span>`)))}
    ${sec('PS 구성', `<div class="tw"><table class="tbl"><thead><tr><th>PS ID</th><th class="l">PS명</th><th>구분</th><th>선택 개수</th><th class="l">구성 · 후보(추가금)</th></tr></thead><tbody>${psRows}</tbody></table></div>`)}
    ${mpRows ? sec('요금프로그램그룹(MP)', `<div class="tw"><table class="tbl"><thead><tr><th class="l">그룹(선택 개수)</th><th>MP ID</th><th class="l">MP명</th><th>원천 서비스 코드</th><th>유효기간</th></tr></thead><tbody>${mpRows}</tbody></table></div>`) : ''}
    ${sec('처리 정보', ft(tr2('공제항목 반영 변경일시', d.at || '-', '변경자', val(d.by))))}
    <div class="foot pm3h-foot">${listBtn}</div>`;
  }

  function toast(msg) {
    const root = $('#toast-root'); root.innerHTML = `<div class="toast" role="status"><span>${esc(msg)}</span></div>`;
    clearTimeout(toast.t); toast.t = setTimeout(() => root.innerHTML = '', 4000);
  }
  function render() { $('#view').innerHTML = view(); }

  $('#view').addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]');
    if (tab) {
      if (tab.dataset.tab === TAB) return;
      TAB = tab.dataset.tab; PAGE = 1;
      const u = new URL(location.href);
      TAB === 'hist' ? u.searchParams.set('tab', 'hist') : u.searchParams.delete('tab');
      history.replaceState(null, '', u);
      render(); return;
    }
    const pg = e.target.closest('[data-pg]');
    if (pg && !pg.disabled) { PAGE = Number(pg.dataset.pg); render(); return; }
    if (!p || !e.target.closest('[data-a="deduct"]')) return;
    const on = !(DED[p.epc]?.on);
    DED[p.epc] = { on, at: nowStamp(), by: USER };
    save(); render();
    toast(`공제항목 반영을 ${on ? 'ON' : 'OFF'}으로 변경했습니다.`);
  });

  render();
}
