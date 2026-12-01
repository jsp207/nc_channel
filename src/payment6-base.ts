// 결제관리 v0.4 · PG 기준정보관리 + 가맹점 기준정보관리. 모든 데이터는 가상값이다.
// PG 기준정보관리: 메뉴명 PG 관리 → PG 기준정보관리. 목록 · 상세 · 등록은 첨부 SB 기준이다. PG사 한 건(PG사명 + PG 코드)이 한 행이며
//   행을 누르면 상세(읽기 전용)로 가고, 상세의 [수정]으로 수정 화면에 간다
// 가맹점 기준정보관리: 메뉴명 결제수단 기준정보 관리 → 가맹점 기준정보관리. ref/payment-admin-prototype-v6.html(12/1 회의) 기준
//   - 1행 = 가맹점(MID). MID 아래에 결제 수단이 여러 개 붙고 수수료는 결제 수단별, 계약번호 · 계약 주체 · 계약 구분 · 정산 주체 · 입금 계좌 · 허용 상품 · 프로모션은 MID 단위
//   - 상세 화면 타이틀은 '가맹점 기준 정보 관리 상세'. 결제 수단 · 수수료 → 결제 수단, 허용 카테고리 → 허용 상품(LV2 · LV3 셀렉트로 추가). 인증 정보 영역은 뺐다
//   - 결제 수단은 고른 PG사의 제공 결제 수단 안에서 고른다. 가맹점에서 쓰는 결제 수단은 PG 기준정보에서 해제할 수 없다
//   - 상세는 [상세 정보] · [변경 이력] 탭. 저장할 때 바뀐 항목을 변경 이력에 남긴다
//   - 대사 URL 등 대사 정보 입력란은 대사 방식 미정으로 뺐다 (확정 필요)
// 데이터 · 공통 함수는 payment6-store.ts. 결제 이력 · 대사 · 수수료(payment6-ops.ts)도 같은 데이터를 쓴다
import "./admin-shell.css";
import "./payment2.css";
import "./payment4.css";
import "./payment6.css";
import "./list-unified.css";
import { requireAuthentication } from "./auth";
import type { YN, Pg, Merchant, Fee, Promo, Hist } from "./payment6-store";
import {
  TODAY, USER, TKEY, LV2S, lv3Of, ALL, BANKS, METHOD_GROUPS, methodOrder, toMethods, URLS, D, save, $, esc,
  pad, now, dotAt, opts, radios, badge, crumb, ph, sec, ft, lf, errBox, pgOf, merOf, mersOf, feeOfPm,
  promoState, promoBenefit, hasPays, go, toast
} from "./payment6-store";

requireAuthentication();

/* ================= 화면 상태 ================= */
interface PgFilter { name: string; m: string; use: '' | YN; qt: 'code' | 'bizNo'; q: string }
interface MerFilter { pg: string; owner: string; m: string; use: '' | YN; q: string }
interface PgForm { isNew: boolean; id: string; name: string; code: string; bizNo: string; use: YN; sel: string[] }
interface PromoDraft { name: string; method: string; cat: string; type: '정률' | '정액'; value: string; min: string; from: string; to: string }
type Modal =
  | { type: 'promo'; d: PromoDraft; err: string[] }
  | { type: 'confirm'; title: string; body: string; ok: string; run: () => void };
const emptyPgF = (): PgFilter => ({ name: '', m: '', use: '', qt: 'code', q: '' });
const emptyMerF = (): MerFilter => ({ pg: '', owner: '', m: '', use: '', q: '' });
const PAGE = document.body.dataset.page || 'pgm';
const emptyF = () => PAGE === 'pgm' ? emptyPgF() : emptyMerF();
// dr: 가맹점 등록 · 수정 중인 값(원본 복사본). lv2 · lv3: 허용 상품 셀렉트 값. log: 저장 전 모아 두는 변경 이력(허용 상품 · 프로모션)
const UI: { f: any; fA: any; page: number; tab: 'info' | 'hist'; pgForm: PgForm | null; dr: Merchant | null; isNew: boolean; lv2: string; lv3: string; log: [string, string][]; err: string[]; modal: Modal | null } = {
  f: emptyF(), fA: emptyF(), page: 1, tab: 'info', pgForm: null, dr: null, isNew: false, lv2: '', lv3: ALL, log: [], err: [], modal: null,
};

function setPath(o: any, path: string, v: unknown) { const ks = path.split('.'); const last = ks.pop() as string; ks.forEach(k => o = o[k]); o[last] = v; }
function getPath(o: any, path: string) { return path.split('.').reduce((a, k) => a?.[k], o); }

const QP = new URLSearchParams(location.search);
const pgLabel = (p: Pg) => `${p.name} (${p.code})`;
// 가맹점 상세는 ?mid=MID. 결제 이력 · 대사 · 수수료에서 오면 ?ct=MID(&id=MID|결제 수단)로 온다
const curMer = () => merOf(QP.get('mid') || QP.get('ct') || (QP.get('id') || '').split('|')[0]) || D.mers[0];
const SIZE = 10;
// 페이지 번호: 첨부 SB처럼 한 페이지여도 보여 준다
function pager(total: number) {
  const tot = Math.max(1, Math.ceil(total / SIZE)), cur = Math.min(UI.page, tot);
  const B = (p: number, l: string, lab: string, dis: boolean) => `<button type="button" data-a="pg" data-p="${p}" ${dis ? 'disabled' : ''} aria-label="${lab}">${l}</button>`;
  let h = `<nav class="pager" aria-label="페이지">${B(1, '|‹', '처음', cur <= 1)}${B(cur - 1, '‹', '이전', cur <= 1)}`;
  for (let i = 1; i <= tot; i++) h += `<button type="button" class="pg${i === cur ? ' on' : ''}" data-a="pg" data-p="${i}" ${i === cur ? 'aria-current="page"' : ''}>${i}</button>`;
  return h + `${B(cur + 1, '›', '다음', cur >= tot)}${B(tot, '›|', '마지막', cur >= tot)}</nav>`;
}
const slice = <T>(rows: T[]) => { UI.page = Math.min(UI.page, Math.max(1, Math.ceil(rows.length / SIZE))); return rows.slice((UI.page - 1) * SIZE, UI.page * SIZE); };
const acts = `<span class="lf-acts"><button type="button" class="btn dark" data-a="reset">초기화</button><button type="button" class="btn pri" data-a="search">조회</button></span>`;
const tbl = (head: string, body: string, cls = '') => `<div class="tw"><table class="tbl ${cls}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
const empty = (n: number, t: string) => `<tr><td colspan="${n}" class="empty">${t}</td></tr>`;

/* ================= PG 기준정보관리 · 목록 ================= */
function pgRows() {
  const f = UI.fA as PgFilter, q = f.q.trim().toLowerCase();
  return D.pgs.filter(p => (!f.name || p.name === f.name) && (!f.m || p.methods.some(m => m.name === f.m)) && (!f.use || p.use === f.use)
    && (!q || (f.qt === 'code' ? p.code : p.bizNo.replace(/\D/g, '')).toLowerCase().includes(f.qt === 'code' ? q : q.replace(/\D/g, ''))))
    .sort((a, b) => b.upd.localeCompare(a.upd));
}
function vPgm() {
  const f = UI.f as PgFilter, rows = pgRows();
  const names = [...new Set(D.pgs.map(p => p.name))];
  return `${crumb(['PG 기준정보관리'])}<h1 class="lst-title">PG 기준정보관리</h1>
  <form class="lst-filter" autocomplete="off" onsubmit="return false"><div class="lf-row">
   ${lf('PG사', `<select data-b="f.name">${opts(names, f.name, '전체')}</select>`)}${lf('결제 수단', `<select data-b="f.m">${opts(methodOrder(), f.m, '전체')}</select>`)}
   ${lf('사용 여부', radios('f.use', [['', '전체'], ['Y', 'Y'], ['N', 'N']], f.use))}
   ${lf('검색어', `<select data-b="f.qt" aria-label="검색 구분">${opts([['code', 'PG 코드'], ['bizNo', '사업자 등록 번호']], f.qt)}</select><input type="text" data-b="f.q" data-enter="search" value="${esc(f.q)}" placeholder="검색어를 입력하세요" aria-label="검색어">`, 'p6-q')}
   ${acts}</div></form>
  <div class="pm3-bar"><h2 class="lst-count">조회 결과 <span>조회 <b>${rows.length}</b>건</span></h2></div>
  <div class="tw"><table class="tbl lst-table p6-pg"><thead><tr><th class="l">PG사</th><th class="l">PG 코드</th><th class="l">결제수단</th><th>사용 여부</th><th>최근 등록 일시</th><th>최근 등록자</th></tr></thead><tbody>
  ${slice(rows).map(p => `<tr class="click" data-a="pgOpen" data-id="${p.id}" tabindex="0" title="상세 화면으로 이동"><td class="l">${esc(p.name)}</td><td class="l">${esc(p.code)}</td>
   <td class="l" title="${esc(p.methods.map(m => m.name).join(', '))}">${p.methods.length}건</td><td>${p.use}</td><td class="num">${dotAt(p.upd)}</td><td>${esc(p.by)}</td></tr>`).join('')
   || empty(6, '조건에 맞는 PG사가 없습니다.')}</tbody></table></div>
  <div class="lst-bottom">${pager(rows.length)}<div class="lst-foot"><a class="btn pri lg" href="${URLS.pgForm}">PG 기준정보 등록</a></div></div>`;
}

/* ================= PG 기준정보관리 · 상세 (읽기 전용, 첨부 SB 기준) ================= */
// 등록 MID: 이 결제 수단을 쓰는 가맹점(MID) 수. 진행 프로모션: 그 가맹점들의 이 결제 수단 진행중 프로모션 수
function vPgD() {
  const p = D.pgs.find(x => x.id === QP.get('pg')) || D.pgs[0];
  if (!p) return `${crumb(['PG 기준정보관리', 'PG 기준정보 상세'])}<div class="emptybox">등록된 PG사가 없습니다.</div><div class="foot"><a class="btn lg" href="${URLS.pgm}">목록</a></div>`;
  const ms = mersOf(p);
  const rows = p.methods.map(m => {
    const n = ms.filter(x => x.pms.some(y => y.pm === m.name)).length;
    const lp = ms.reduce((a, x) => a + x.promos.filter(y => y.method === m.name && promoState(y) === '진행중').length, 0);
    return `<tr><td class="l">${esc(m.name)}</td><td class="l">${esc(m.code || '-')}</td><td>${n ? badge(`${n}건`, 'ac') : badge('미등록')}</td><td class="l">${lp || '-'}</td></tr>`;
  }).join('');
  return `${crumb(['PG 기준정보관리', 'PG 기준정보 상세'])}${ph('PG 기준정보 상세')}
  ${sec('PG사 정보', ft(`<tr><th>PG사명</th><td>${esc(p.name)}</td><th>PG 코드</th><td>${esc(p.code)}</td></tr>
   <tr><th>사업자 등록 번호</th><td>${esc(p.bizNo || '-')}</td><th>사용 여부</th><td>${p.use}</td></tr>`), ms.length ? `이 PG사로 등록된 가맹점(MID) ${ms.length}건` : '')}
  ${sec('제공 결제 수단', tbl('<th>결제 수단명</th><th>원천 코드</th><th>등록 MID</th><th>진행 프로모션</th>', rows || empty(4, '제공 결제 수단이 없습니다.'), 'p6-pgd'))}
  ${sec('처리 정보', ft(`<tr><th>최근 수정일</th><td>${dotAt(p.upd)}</td><th>최근 수정자</th><td>${esc(p.by)}</td></tr>`))}
  <div class="foot p6-foot"><span class="p6-l"><a class="btn lg" href="${URLS.pgm}">목록</a><button class="btn lg dng" data-a="pgDel">삭제</button></span><a class="btn lg pri" href="${URLS.pgForm}?pg=${p.id}">수정</a></div>`;
}

/* ================= PG 기준정보관리 · 등록 · 수정 ================= */
function initPgForm(): PgForm {
  const p = D.pgs.find(x => x.id === QP.get('pg'));
  if (p) return { isNew: false, id: p.id, name: p.name, code: p.code, bizNo: p.bizNo, use: p.use, sel: p.methods.map(m => m.name) };
  return { isNew: true, id: '', name: '', code: '', bizNo: '', use: 'Y', sel: [] };
}
function vPgForm() {
  const d = UI.pgForm as PgForm, p = D.pgs.find(x => x.id === d.id);
  const title = d.isNew ? 'PG 기준정보 등록' : 'PG 기준정보 수정';
  const inp = (k: keyof PgForm, ph: string) => `<input class="inp p5-full" data-b="pgForm.${k}" value="${esc(d[k] as string)}" placeholder="${ph}">`;
  // 가맹점(MID)에서 쓰는 결제 수단은 해제할 수 없다 (가맹점 수정에서 먼저 빼야 한다)
  const usedBy = (n: string) => p ? mersOf(p).filter(m => m.pms.some(x => x.pm === n)).length : 0;
  const box = (n: string) => { const u = usedBy(n);
    return `<label${u ? ' title="가맹점(MID)에서 사용 중이라 해제할 수 없습니다"' : ''}><input type="checkbox" data-c="arr" data-p="pgForm.sel" value="${esc(n)}" ${d.sel.includes(n) ? 'checked' : ''} ${u ? 'disabled' : ''}>${esc(n)}${u ? ` <span class="dim-t p6-s">(가맹점 ${u}건)</span>` : ''}</label>`; };
  const n = p ? mersOf(p).length : 0;
  return `${crumb(['PG 기준정보관리', title])}${ph(title)}
  ${sec('기본 정보', ft(`<tr><th class="req">PG사명</th><td>${inp('name', 'PG사명을 입력하세요')}</td><th class="req">PG 코드</th><td>${inp('code', 'PG 코드를 입력하세요')}</td></tr>
   <tr><th class="req">사업자 등록 번호</th><td>${inp('bizNo', '사업자 등록 번호를 입력하세요')}</td><th>사용 여부</th><td>${radios('pgForm.use', ['Y', 'N'], d.use)}</td></tr>`),
    n ? `이 PG사로 등록된 가맹점(MID) ${n}건` : '')}
  ${sec('제공 결제 수단', ft(METHOD_GROUPS.map(g => `<tr><th class="req">${g.label}</th><td><div class="ck-g">${g.items.map(([n]) => box(n)).join('')}</div></td></tr>`).join('')),
    '일반 · 간편 결제 수단 중 1개 이상 선택')}
  ${errBox(UI.err)}
  <div class="foot p6-foot"><a class="btn lg" href="${d.isNew ? URLS.pgm : `${URLS.pgD}?pg=${d.id}`}">취소</a><button class="btn lg pri" data-a="pgSave">저장</button></div>`;
}
function pgErrors(d: PgForm) {
  const e: string[] = [], t = (s: string) => s.trim();
  if (!t(d.name) || !t(d.code) || !t(d.bizNo)) e.push('PG사명, PG 코드, 사업자 등록 번호를 입력하세요.');
  if (t(d.bizNo) && !/^(\d{10}|\d{3}-\d{2}-\d{5})$/.test(t(d.bizNo))) e.push('사업자 등록 번호는 숫자 10자리(예: 123-45-67890)로 입력하세요.');
  if (!d.sel.length) e.push('제공 결제 수단을 1개 이상 고르세요.');
  const dup = D.pgs.find(p => p.id !== d.id && p.code.toLowerCase() === t(d.code).toLowerCase());
  if (dup) e.push(`이미 등록된 PG 코드입니다 (${pgLabel(dup)}).`);
  // ref v6: 사용 중(Y)인 가맹점이 있는 PG사는 N으로 바꿀 수 없다
  const p = D.pgs.find(x => x.id === d.id);
  if (p && p.use === 'Y' && d.use === 'N' && mersOf(p).some(m => m.use === 'Y')) e.push('사용 중인 가맹점(MID)이 있는 PG사는 사용 여부를 N으로 바꿀 수 없습니다.');
  return e;
}
function pgApply(d: PgForm) {
  const t = (s: string) => s.trim();
  const v = { name: t(d.name), code: t(d.code).toUpperCase(), bizNo: t(d.bizNo), use: d.use, methods: toMethods(d.sel), upd: now(), by: USER };
  const p = D.pgs.find(x => x.id === d.id);
  const id = p ? p.id : 'pg-' + Date.now().toString(36);
  if (p) Object.assign(p, v); else D.pgs.push({ id, recv: 'API', ...v });
  save();
  go(`${URLS.pgD}?pg=${id}`, d.isNew ? `${v.name} (${v.code})를 등록했습니다.` : `${v.name} (${v.code})를 수정했습니다.`);
}

/* ================= 가맹점 기준정보관리 · 목록: 1행 = 가맹점(MID) ================= */
function merRows() {
  const f = UI.fA as MerFilter, q = f.q.trim().toLowerCase();
  return D.mers.filter(m => (!f.pg || m.pg === f.pg) && (!f.owner || m.owner === f.owner) && (!f.m || m.pms.some(x => x.pm === f.m)) && (!f.use || m.use === f.use)
    && (!q || m.mid.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)))
    .sort((a, b) => b.upd.localeCompare(a.upd));
}
function vMer() {
  const f = UI.f as MerFilter, rows = merRows();
  const owners = [...new Set(D.mers.map(m => m.owner))];
  return `${crumb(['가맹점 기준정보관리'])}<h1 class="lst-title">가맹점 기준정보관리</h1>
  <form class="lst-filter" autocomplete="off" onsubmit="return false">
   <div class="lf-row">${lf('PG사', `<select data-b="f.pg">${opts(D.pgs.map(p => [p.id, pgLabel(p)] as [string, string]), f.pg, '전체')}</select>`)}${lf('계약 주체', `<select data-b="f.owner">${opts(owners, f.owner, '전체')}</select>`)}
    ${lf('결제 수단', `<select data-b="f.m">${opts(methodOrder(), f.m, '전체')}</select>`)}${lf('사용 여부', radios('f.use', [['', '전체'], ['Y', 'Y'], ['N', 'N']], f.use))}</div>
   <div class="lf-row">${lf('검색어', `<input type="text" data-b="f.q" data-enter="search" value="${esc(f.q)}" placeholder="MID, 가맹점명을 입력하세요" aria-label="검색어">`, 'p6-q')}${acts}</div></form>
  <p class="pm4-help">PG사와 PG사가 제공하는 결제 수단 전체는 PG 기준정보관리에서 등록합니다. 여기서는 가맹점(MID)별 계약 정보, 결제 수단 · 수수료, 입금 계좌, 허용 상품, 프로모션을 관리합니다. <a class="lk" href="${URLS.pgm}">PG 기준정보관리로 이동</a></p>
  <div class="pm3-bar"><h2 class="lst-count">조회 결과 <span>조회 <b>${rows.length}</b>건</span></h2></div>
  <div class="tw"><table class="tbl lst-table"><thead><tr><th>계약번호</th><th>PG사</th><th>계약 주체</th><th class="l">계약 구분</th><th>가맹점(MID)</th><th class="l">결제 수단</th><th>사용 여부</th><th>최근 수정일</th><th>최근 수정자</th></tr></thead><tbody>
  ${slice(rows).map(m => `<tr class="click ${m.use === 'N' ? 'off' : ''}" data-a="merOpen" data-id="${esc(m.mid)}" tabindex="0" title="상세 화면으로 이동"><td class="num">${esc(m.ctNo || '-')}</td><td>${esc(pgOf(m).name)}</td><td>${esc(m.owner)}</td><td class="l">${esc(m.type || '-')}</td>
   <td class="mid">${esc(m.mid)}</td><td class="l">${esc(m.pms.map(x => x.pm).join(', '))}</td><td>${m.use}</td><td class="num">${dotAt(m.upd)}</td><td>${esc(m.by)}</td></tr>`).join('')
   || empty(9, '조건에 맞는 가맹점이 없습니다.')}</tbody></table></div>
  <div class="lst-bottom">${pager(rows.length)}<div class="lst-foot"><a class="btn pri lg" href="${URLS.merForm}">가맹점 등록</a></div></div>`;
}

/* ================= 가맹점 기준정보관리 · 상세 · 등록 · 수정 (같은 구성, 상세는 읽기 전용) ================= */
const catRows = (cats: string[], ed: boolean) => cats.map((c, i) => { const [a, b] = c.split(' > ');
  return `<tr><td class="l">${esc(a)}</td><td class="l">${esc(b)}</td>${ed ? `<td><button class="btn sm dng" data-a="catDel" data-i="${i}">삭제</button></td>` : ''}</tr>`; }).join('');
const promoRows = (ps: Promo[], ed: boolean) => ps.map((p, i) => `<tr class="${['종료', '미사용'].includes(promoState(p)) ? 'off' : ''}"><td class="l">${esc(p.name)}</td><td class="l">${promoBenefit(p)}</td><td>${esc(p.method)}</td>
  <td class="l">${esc(p.products.join(', '))}</td><td>${p.from} ~ ${p.to}</td><td>${badge(promoState(p))}</td>${ed ? `<td><button class="btn sm dng" data-a="promoDel" data-i="${i}">삭제</button></td>` : ''}</tr>`).join('');

function vMerD() {
  const m = curMer();
  if (!m) return `${crumb(['가맹점 기준정보관리', '가맹점 기준 정보 관리 상세'])}<div class="emptybox">등록된 가맹점이 없습니다.</div><div class="foot"><a class="btn lg" href="${URLS.mer}">목록</a></div>`;
  const p = pgOf(m);
  const tabs = `<div class="tabs p6-tabs" role="tablist">${([['info', '상세 정보'], ['hist', '변경 이력']] as const).map(([k, l]) => `<button type="button" role="tab" aria-selected="${UI.tab === k}" class="${UI.tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${l}</button>`).join('')}</div>`;
  const head = `${crumb(['가맹점 기준정보관리', '가맹점 기준 정보 관리 상세'])}${ph('가맹점 기준 정보 관리 상세', `<a class="btn sm" href="${URLS.pgD}?pg=${p.id}">PG 기준정보 보기</a>`)}${tabs}`;
  if (UI.tab === 'hist') {
    const h = [...m.hist].reverse();
    return `${head}${sec(`변경 이력 <span class="p6-cnt">총 ${h.length}건</span>`, tbl('<th>No.</th><th>유형</th><th class="l">변경 내역</th><th>변경 일시</th><th>처리자</th>',
      h.map((x, i) => `<tr><td>${h.length - i}</td><td>${esc(x[0])}</td><td class="l">${esc(x[1])}</td><td class="num">${dotAt(x[2])}</td><td>${esc(x[3])}</td></tr>`).join('') || empty(5, '변경 이력이 없습니다.')))}
    <div class="foot p6-foot"><a class="btn lg" href="${URLS.mer}">목록</a></div>`;
  }
  return `${head}
  ${sec('기본 정보', ft(`<tr><th>PG사</th><td colspan="3">${esc(pgLabel(p))}</td></tr>
   <tr><th>가맹점명</th><td>${esc(m.name)}</td><th>MID</th><td class="mid">${esc(m.mid)}</td></tr>
   <tr><th>계약번호</th><td>${esc(m.ctNo || '-')}</td><th>계약 주체</th><td>${esc(m.owner)}</td></tr>
   <tr><th>계약 구분</th><td>${esc(m.type || '-')}</td><th>정산 주체</th><td>${esc(m.settle)}</td></tr>
   <tr><th>사용 여부</th><td colspan="3">${m.use}</td></tr>`))}
  ${sec('결제 수단', tbl('<th class="l">결제 수단</th><th>수수료 구분</th><th>수수료</th><th>VAT 기준</th><th>적용 시작일</th>',
    m.pms.map(x => `<tr><td class="l">${esc(x.pm)}</td><td>${x.ft}</td><td>${feeOfPm(x)}</td><td>${x.vat}</td><td class="num">${dotAt(x.start)}</td></tr>`).join('') || empty(5, '결제 수단이 없습니다.')))}
  ${sec('입금 계좌', ft(`<tr><th>입금 은행</th><td>${esc(m.bank)}</td><th>예금주</th><td>${esc(m.holder)}</td></tr>
   <tr><th>계좌번호</th><td colspan="3">${esc(m.acct)}</td></tr>`))}
  ${sec('허용 상품', tbl('<th class="l">LV2</th><th class="l">LV3</th>', catRows(m.cats, false) || empty(2, '추가한 상품이 없습니다.')))}
  ${sec('프로모션', tbl('<th class="l">프로모션명</th><th class="l">혜택</th><th>결제 수단</th><th class="l">대상 카테고리</th><th>적용 기간</th><th>상태</th>', promoRows(m.promos, false) || empty(6, '등록된 프로모션이 없습니다.')))}
  ${sec('처리 정보', ft(`<tr><th>최근 수정일</th><td>${dotAt(m.upd)}</td><th>최근 수정자</th><td>${esc(m.by)}</td></tr>`))}
  <div class="foot p6-foot"><span class="p6-l"><a class="btn lg" href="${URLS.mer}">목록</a><button class="btn lg dng" data-a="merDel">삭제</button></span><a class="btn lg pri" href="${URLS.merForm}?mid=${encodeURIComponent(m.mid)}">수정</a></div>`;
}

function initMerForm() {
  const m = merOf(QP.get('mid'));
  UI.isNew = !m;
  UI.dr = m ? JSON.parse(JSON.stringify({ ...m, ctNo: m.ctNo || '' })) as Merchant
    : { mid: '', pg: '', name: '', ctNo: '', owner: '', type: '', settle: '', use: 'Y', bank: '', holder: '', acct: '', key: '', pms: [], cats: [], promos: [], hist: [], upd: '', by: USER };
}
function vMerForm() {
  const d = UI.dr as Merchant, isNew = UI.isNew, p = D.pgs.find(x => x.id === d.pg), title = isNew ? '가맹점 등록' : '가맹점 수정';
  const inp = (k: keyof Merchant, ph: string, extra = '') => `<input class="inp p5-full" data-b="dr.${k}" value="${esc(d[k] as string)}" placeholder="${ph}" ${extra}>`;
  const usable = D.pgs.filter(x => x.use === 'Y');
  const pmBox = p ? `<div class="ck-g">${p.methods.map(x => `<label><input type="checkbox" data-c="merPm" value="${esc(x.name)}" ${d.pms.some(y => y.pm === x.name) ? 'checked' : ''}>${esc(x.name)}</label>`).join('')}</div>`
    : '<span class="dim-t">PG사를 선택하면 PG 기준정보에 등록된 제공 결제 수단이 나옵니다.</span>';
  const feeRows = d.pms.map((x, i) => `<tr><td class="l">${esc(x.pm)}</td>
    <td><select class="sel" data-b="dr.pms.${i}.ft" data-r aria-label="${esc(x.pm)} 수수료 구분">${opts(['정률', '정액'], x.ft)}</select></td>
    <td><span class="p5-unit"><input class="inp num" type="number" min="0" step="${x.ft === '정률' ? '0.01' : '1'}" data-b="dr.pms.${i}.fee" value="${esc(x.fee)}" aria-label="${esc(x.pm)} 수수료">${x.ft === '정률' ? '%' : '원/건'}</span></td>
    <td><select class="sel" data-b="dr.pms.${i}.vat" aria-label="${esc(x.pm)} VAT 기준">${opts(['포함', '별도'], x.vat)}</select></td>
    <td><input class="inp" type="date" data-b="dr.pms.${i}.start" value="${esc(x.start)}" aria-label="${esc(x.pm)} 적용 시작일"></td></tr>`).join('');
  return `${crumb(['가맹점 기준정보관리', title])}${ph(title)}
  ${sec('기본 정보', ft(`<tr><th class="req">PG사</th><td colspan="3">${isNew ? `<select class="sel w200" data-b="dr.pg" data-c="merPg">${opts(usable.map(x => [x.id, pgLabel(x)] as [string, string]), d.pg, '선택하세요')}</select>` : esc(p ? pgLabel(p) : '-')}</td></tr>
   <tr><th class="req">가맹점명</th><td>${inp('name', '가맹점명(용도)을 입력하세요', 'maxlength="50"')}</td><th class="req">MID</th><td>${isNew ? inp('mid', 'PG사가 발급한 MID를 입력하세요', 'maxlength="40"') : `<span class="mid">${esc(d.mid)}</span>`}</td></tr>
   <tr><th>계약번호</th><td>${inp('ctNo', '계약번호를 입력하세요', 'maxlength="40"')}</td><th class="req">계약 주체</th><td>${inp('owner', '계약 주체를 입력하세요')}</td></tr>
   <tr><th>계약 구분</th><td>${inp('type', '계약 구분을 입력하세요')}</td><th class="req">정산 주체</th><td>${inp('settle', '정산 주체를 입력하세요')}</td></tr>
   <tr><th class="req">사용 여부</th><td colspan="3">${radios('dr.use', ['Y', 'N'], d.use)}</td></tr>`), isNew ? '사용 여부가 Y인 PG사만 고를 수 있습니다. MID는 등록 후 바꿀 수 없습니다' : 'PG사 · MID는 바꿀 수 없습니다')}
  ${sec('결제 수단', `${ft(`<tr><th class="req">결제 수단</th><td>${pmBox}</td></tr>`)}<div style="margin-top:8px">${tbl('<th class="l">결제 수단</th><th>수수료 구분</th><th>수수료</th><th>VAT 기준</th><th>적용 시작일</th>', feeRows || empty(5, '결제 수단을 선택하세요.'))}</div>`,
    '체크한 결제 수단마다 수수료와 적용 시작일을 입력합니다')}
  ${sec('입금 계좌', ft(`<tr><th class="req">입금 은행</th><td><select class="sel w200" data-b="dr.bank">${opts(BANKS, d.bank, '선택하세요')}</select></td><th class="req">예금주</th><td>${inp('holder', '예금주를 입력하세요')}</td></tr>
   <tr><th class="req">계좌번호</th><td colspan="3">${inp('acct', '계좌번호를 입력하세요')}</td></tr>`), '결제 수단과 관계없이 MID에 하나만 둡니다')}
  ${sec('허용 상품', `${ft(`<tr><th class="req">상품 선택</th><td><div class="p5-line"><select class="sel" data-b="lv2" data-c="prodLv2" aria-label="LV2">${opts(LV2S, UI.lv2, 'LV2 선택')}</select><select class="sel" data-b="lv3" aria-label="LV3" ${UI.lv2 ? '' : 'disabled'}>${opts([[ALL, 'LV3 전체'] as [string, string], ...lv3Of(UI.lv2)], UI.lv3)}</select><button class="btn sm" data-a="prodAdd" ${UI.lv2 ? '' : 'disabled'}>추가</button></div></td></tr>`)}
   <div style="margin-top:8px">${tbl('<th class="l">LV2</th><th class="l">LV3</th><th>관리</th>', catRows(d.cats, true) || empty(3, '추가한 상품이 없습니다.'))}</div>`, '같은 MID의 결제 수단은 같은 허용 상품을 씁니다. LV3 전체를 고르면 그 LV2 전체를 허용합니다')}
  ${sec('프로모션', tbl('<th class="l">프로모션명</th><th class="l">혜택</th><th>결제 수단</th><th class="l">대상 카테고리</th><th>적용 기간</th><th>상태</th><th>관리</th>', promoRows(d.promos, true) || empty(7, '등록된 프로모션이 없습니다.')),
    '이 MID의 결제 수단 · 허용 상품 안에서 설정합니다', `<button class="btn sm pri" data-a="promoNew" ${d.pms.length && d.cats.length ? '' : 'disabled title="결제 수단과 허용 상품을 먼저 고르세요"'}>프로모션 등록</button>`)}
  ${errBox(UI.err)}
  <div class="foot p6-foot"><button class="btn lg" data-a="merCancel">취소</button><button class="btn lg pri" data-a="merSave">저장</button></div>`;
}
function merErrors(d: Merchant) {
  const e: string[] = [], t = (s: string) => s.trim();
  if (!d.pg || !t(d.mid) || !t(d.name) || !t(d.owner) || !t(d.settle) || !d.bank || !t(d.holder) || !t(d.acct)) e.push('필수 입력 또는 선택 항목을 확인하세요.');
  if (UI.isNew && t(d.mid) && !/^[A-Za-z0-9_-]+$/.test(t(d.mid))) e.push('MID는 영문, 숫자, 하이픈(-), 밑줄(_)만 입력할 수 있습니다.');
  if (UI.isNew && D.mers.some(m => m.mid === t(d.mid))) e.push('이미 등록된 MID입니다.');
  if (d.pg && !d.pms.length) e.push('결제 수단을 1개 이상 선택하세요.');
  if (d.pms.some(x => x.fee === '' || !(Number(x.fee) >= 0) || (x.ft === '정률' && Number(x.fee) > 100) || !x.start)) e.push('결제 수단별 수수료와 적용 시작일을 확인하세요. 정률 수수료는 0~100%입니다.');
  if (!d.cats.length) e.push('허용 상품을 1개 이상 추가하세요.');
  return e;
}
// 저장할 때 바뀐 항목을 변경 이력에 남긴다 (ref v6 merSave와 같은 기준)
const MER_L: [keyof Merchant, string][] = [['name', '가맹점명'], ['ctNo', '계약번호'], ['owner', '계약 주체'], ['type', '계약 구분'], ['settle', '정산 주체'], ['use', '사용 여부'], ['bank', '입금 은행'], ['holder', '예금주'], ['acct', '계좌번호']];
function merApply(d: Merchant) {
  const t = (s: string) => s.trim(), at = now();
  MER_L.forEach(([k]) => { if (typeof d[k] === 'string') (d as any)[k] = t(d[k] as string); });
  const logs: Hist[] = UI.log.map(([a, b]) => [a, b, at, USER]);
  if (UI.isNew) {
    d.mid = t(d.mid);
    d.promos.forEach(p => { p.mid = d.mid; }); // MID 입력 전에 추가한 프로모션도 이 MID로 맞춘다
    Object.assign(d, { hist: [['가맹점 등록', `${d.name} (${d.mid}) 등록`, at, USER], ...logs], upd: at, by: USER });
    D.mers.push(d); save(); go(`${URLS.ctr}?mid=${encodeURIComponent(d.mid)}`, `${d.mid} 가맹점을 등록했습니다.`); return;
  }
  const o = merOf(d.mid) as Merchant;
  MER_L.forEach(([k, l]) => { if ((o[k] || '') !== (d[k] || '')) logs.push(['기본 정보 수정', `${l} : ${o[k] || '-'} → ${d[k] || '-'}`, at, USER]); });
  const ft = (x: Fee) => `${feeOfPm(x)} (VAT ${x.vat})`;
  d.pms.forEach(x => { const y = o.pms.find(z => z.pm === x.pm);
    if (!y) logs.push(['결제 수단 추가', `${x.pm} · ${ft(x)} · ${dotAt(x.start)}부터`, at, USER]);
    else if (y.fee !== x.fee || y.ft !== x.ft || y.vat !== x.vat || y.start !== x.start) logs.push(['수수료 변경', `${x.pm} : ${ft(y)} → ${ft(x)} · ${dotAt(x.start)}부터`, at, USER]); });
  o.pms.forEach(y => { if (!d.pms.some(x => x.pm === y.pm)) logs.push(['결제 수단 해제', y.pm, at, USER]); });
  Object.assign(o, { ...d, key: o.key, hist: [...o.hist, ...logs], upd: at, by: USER });
  save(); go(`${URLS.ctr}?mid=${encodeURIComponent(o.mid)}`, logs.length ? `${o.mid} 가맹점을 수정했습니다.` : '변경한 내용이 없습니다.');
}

/* ================= 모달: 프로모션 등록 ================= */
function mPromo(md: Extract<Modal, { type: 'promo' }>) {
  const d = md.d, m = UI.dr as Merchant;
  return { t: '프로모션 등록', b: `${errBox(md.err)}${ft(`<tr><th class="req">프로모션명</th><td colspan="3"><input class="inp" data-b="modal.d.name" value="${esc(d.name)}" maxlength="80" placeholder="프로모션명을 입력하세요"></td></tr>
    <tr><th>적용 MID</th><td colspan="3">${esc(m.name || '-')} (${esc(m.mid || 'MID 미입력')})</td></tr>
    <tr><th class="req">결제 수단</th><td><select class="sel" data-b="modal.d.method">${opts(m.pms.map(x => x.pm), d.method)}</select></td><th class="req">대상 카테고리</th><td><select class="sel" data-b="modal.d.cat">${opts(m.cats, d.cat)}</select></td></tr>
    <tr><th class="req">혜택</th><td colspan="3"><div class="p5-line">${radios('modal.d.type', [['정률', '정률 할인'], ['정액', '정액 할인']], d.type)}<span class="p5-unit"><input class="inp num" type="number" min="0" step="${d.type === '정률' ? '0.01' : '1'}" data-b="modal.d.value" value="${esc(d.value)}" placeholder="${d.type === '정률' ? '0.00' : '0'}" aria-label="혜택값">${d.type === '정률' ? '%' : '원'}</span></div></td></tr>
    <tr><th>최소 결제금액</th><td colspan="3"><span class="p5-unit"><input class="inp num" type="number" min="0" step="1" data-b="modal.d.min" value="${esc(d.min)}" aria-label="최소 결제금액">원</span></td></tr>
    <tr><th class="req">적용 기간</th><td colspan="3"><span class="p5-unit"><input class="inp" type="date" data-b="modal.d.from" value="${d.from}" aria-label="적용 시작일">~<input class="inp" type="date" data-b="modal.d.to" value="${d.to}" aria-label="적용 종료일"></span></td></tr>`)}
    <p class="p5-note">표에 추가한 프로모션은 하단 [저장]을 눌러야 저장됩니다.</p>`,
    f: `<button class="btn" data-a="close">취소</button><button class="btn pri" data-a="promoSave">추가</button>` };
}
function promoErrors(d: PromoDraft) {
  const e: string[] = [], v = Number(d.value);
  if (!d.name.trim() || !d.method || !d.cat) e.push('프로모션명, 결제 수단, 대상 카테고리를 입력하세요.');
  if (d.value === '' || !(v > 0) || (d.type === '정률' && v > 100)) e.push('혜택값을 확인하세요. 정률 할인은 0% 초과 100% 이하입니다.');
  if (!(Number(d.min || 0) >= 0)) e.push('최소 결제금액은 0원 이상으로 입력하세요.');
  if (!d.from || !d.to) e.push('적용 시작일과 종료일을 모두 입력하세요.');
  else if (d.to < d.from) e.push('적용 종료일은 시작일보다 빠를 수 없습니다.');
  return e;
}

/* ================= 모달 그리기 ================= */
function renderModal() {
  const r = $('#modal-root'), md = UI.modal;
  if (!md) { r.innerHTML = ''; return; }
  const f = md.type === 'promo' ? mPromo(md)
    : { t: md.title, b: `<p style="margin:4px 0 8px;line-height:1.7;white-space:pre-line">${esc(md.body)}</p>`, f: `<button class="btn" data-a="close">취소</button><button class="btn pri" data-a="confirmOk">${esc(md.ok)}</button>` };
  const sc = r.querySelector('.mdl-b')?.scrollTop || 0;
  r.innerHTML = `<div class="dimbg" data-a="dim"><div class="mdl ${md.type === 'confirm' ? 'w5' : 'w9'}" role="dialog" aria-modal="true" aria-labelledby="mdl-t"><div class="mdl-h"><h2 id="mdl-t">${f.t}</h2><button class="x" data-a="close" aria-label="닫기">×</button></div><div class="mdl-b">${f.b}</div><div class="mdl-f">${f.f}</div></div></div>`;
  const b = r.querySelector('.mdl-b'); if (b) b.scrollTop = sc;
}
const confirmBox = (title: string, body: string, ok: string, run: () => void) => { UI.modal = { type: 'confirm', title, body, ok, run }; renderModal(); };
const alertBox = (title: string, body: string) => confirmBox(title, body, '확인', () => { UI.modal = null; render(); });

/* ================= 렌더 ================= */
// 상세 · 등록 화면의 4칸 정보 표는 라벨 칸 폭을 고정한다 (payment4.ts와 같음)
function ftCols(root: HTMLElement) {
  if (!document.body.classList.contains('p4d')) return;
  root.querySelectorAll('table.ft').forEach(t => {
    const tb = t as HTMLTableElement;
    const n = Math.max(0, ...[...tb.rows].map(r => [...r.cells].reduce((a, c) => a + c.colSpan, 0)));
    if (n === 4 && !tb.querySelector('colgroup')) tb.insertAdjacentHTML('afterbegin', '<colgroup><col class="k"><col><col class="k"><col></colgroup>');
  });
}
function render() {
  const v = PAGE === 'pgm' ? vPgm() : PAGE === 'pgD' ? vPgD() : PAGE === 'pgForm' ? vPgForm() : PAGE === 'mer' ? vMer() : PAGE === 'merForm' ? vMerForm() : vMerD();
  $('#view').innerHTML = v; ftCols($('#view'));
  renderModal(); ftCols($('#modal-root'));
}

/* ================= 액션 ================= */
const A: Record<string, (el: HTMLElement) => void> = {
  search() { UI.fA = { ...UI.f }; UI.page = 1; render(); },
  reset() { UI.f = emptyF(); UI.fA = emptyF(); UI.page = 1; render(); },
  pg(el) { UI.page = Number(el.dataset.p); render(); window.scrollTo(0, 0); },
  tab(el) { UI.tab = el.dataset.v as 'info' | 'hist'; render(); },
  // PG 기준정보
  pgOpen(el) { location.href = `${URLS.pgD}?pg=${el.dataset.id}`; },
  pgSave() {
    const d = UI.pgForm!; UI.err = pgErrors(d);
    if (UI.err.length) { render(); window.scrollTo(0, document.body.scrollHeight); return; }
    pgApply(d);
  },
  // 가맹점(MID)이 남아 있으면 삭제할 수 없다. 가맹점 기준정보관리에서 가맹점을 먼저 삭제한다
  pgDel() {
    const p = D.pgs.find(x => x.id === QP.get('pg')) || D.pgs[0], n = mersOf(p).length;
    if (n) { alertBox('삭제 불가 안내', `이 PG사로 등록된 가맹점(MID) ${n}건이 있어 삭제할 수 없습니다.\n가맹점 기준정보관리에서 가맹점을 먼저 삭제하세요.`); return; }
    confirmBox('PG 기준정보 삭제', `${pgLabel(p)}를 삭제합니다.`, '삭제', () => { D.pgs = D.pgs.filter(x => x !== p); save(); go(URLS.pgm, `${pgLabel(p)}를 삭제했습니다.`); });
  },
  // 가맹점
  merOpen(el) { location.href = `${URLS.ctr}?mid=${encodeURIComponent(el.dataset.id as string)}`; },
  merPg() { const d = UI.dr!; d.pms = []; d.promos = []; render(); },
  merPm(el) {
    const d = UI.dr!, x = (el as HTMLInputElement).value;
    if ((el as HTMLInputElement).checked) d.pms.push({ pm: x, ft: '정률', fee: '', vat: '포함', start: TODAY });
    else {
      if (d.promos.some(p => p.method === x)) { (el as HTMLInputElement).checked = true; alertBox('결제 수단 해제 불가', '이 결제 수단에 연결된 프로모션이 있어 해제할 수 없습니다.\n프로모션을 먼저 삭제하세요.'); return; }
      d.pms = d.pms.filter(p => p.pm !== x);
    }
    const ord = methodOrder(); d.pms.sort((a, b) => ord.indexOf(a.pm) - ord.indexOf(b.pm));
    render();
  },
  prodLv2() { UI.lv3 = ALL; render(); },
  // LV2 전체를 넣으면 같은 LV2의 LV3 항목은 겹치므로 뺀다 (v0.2.3 MID 허용 상품과 같은 방식)
  prodAdd() {
    const d = UI.dr!; if (!UI.lv2) return;
    const whole = `${UI.lv2} > ${ALL}`, v = `${UI.lv2} > ${UI.lv3 || ALL}`;
    if (d.cats.includes(whole) || d.cats.includes(v)) { toast(`이미 추가한 상품입니다 (${d.cats.includes(whole) ? whole : v}).`); return; }
    const gone = UI.lv3 === ALL ? d.cats.filter(x => x.startsWith(UI.lv2 + ' > ')) : [];
    if (gone.some(c => d.promos.some(p => p.products.includes(c)))) { alertBox('상품 추가 불가', `${UI.lv2}의 LV3 중 프로모션 대상 상품이 있어 LV3 전체로 바꿀 수 없습니다.\n프로모션을 먼저 삭제하세요.`); return; }
    d.cats = [...d.cats.filter(x => !gone.includes(x)), v];
    UI.log.push(['허용 상품 변경', `추가 : ${v}${gone.length ? ` (삭제 : ${gone.join(', ')})` : ''}`]);
    render();
  },
  catDel(el) {
    const d = UI.dr!, c = d.cats[Number(el.dataset.i)];
    if (d.promos.some(p => p.products.includes(c))) { alertBox('상품 삭제 불가', `${c}는 프로모션 대상 상품입니다.\n프로모션을 먼저 삭제하세요.`); return; }
    d.cats = d.cats.filter(x => x !== c); UI.log.push(['허용 상품 변경', `삭제 : ${c}`]); render();
  },
  promoNew() { const d = UI.dr!; UI.modal = { type: 'promo', err: [], d: { name: '', method: d.pms[0]?.pm || '', cat: d.cats[0] || '', type: '정률', value: '', min: '0', from: TODAY, to: '' } }; render(); },
  promoSave() {
    const md = UI.modal; if (md?.type !== 'promo') return;
    const x = md.d; md.err = promoErrors(x); if (md.err.length) { render(); return; }
    const d = UI.dr!, p: Promo = { id: 'PR-' + pad(++D.promoSeq, 4), name: x.name.trim(), type: x.type, value: Number(x.value), min: Number(x.min || 0), from: x.from, to: x.to, use: '사용', method: x.method, mid: d.mid, products: [x.cat] };
    d.promos.push(p); UI.log.push(['프로모션 등록', `${p.name} 추가 · ${p.method} · ${x.cat}`]);
    UI.modal = null; render(); toast('프로모션을 표에 추가했습니다. 하단 [저장]을 눌러야 저장됩니다.');
  },
  promoDel(el) { const d = UI.dr!, p = d.promos[Number(el.dataset.i)]; d.promos = d.promos.filter(x => x !== p); UI.log.push(['프로모션 삭제', `${p.name} 삭제`]); render(); },
  merCancel() {
    const back = UI.isNew ? URLS.mer : `${URLS.ctr}?mid=${encodeURIComponent(UI.dr!.mid)}`;
    confirmBox(UI.isNew ? '등록 취소' : '수정 취소', '입력한 내용은 저장되지 않습니다.\n취소할까요?', '확인', () => { location.href = back; });
  },
  merSave() {
    const d = UI.dr!; UI.err = merErrors(d);
    if (UI.err.length) { render(); window.scrollTo(0, document.body.scrollHeight); return; }
    merApply(d);
  },
  merDel() {
    const m = curMer() as Merchant;
    if (m.promos.some(p => promoState(p) === '진행중')) { alertBox('삭제 불가 안내', '진행 중인 프로모션이 있어 삭제할 수 없습니다.'); return; }
    if (hasPays(m)) { alertBox('삭제 불가 안내', '결제 이력이 있는 MID는 삭제할 수 없습니다.\n사용 여부를 N으로 바꿔 주세요.'); return; }
    confirmBox('가맹점 삭제', `${m.name} (${m.mid})을 삭제합니다.\n결제 수단 · 수수료 · 허용 상품 · 프로모션 정보가 함께 삭제됩니다.`, '삭제', () => {
      D.mers = D.mers.filter(x => x !== m); save(); go(URLS.mer, `${m.mid} 가맹점을 삭제했습니다.`);
    });
  },
  confirmOk() { if (UI.modal?.type === 'confirm') UI.modal.run(); },
  close() { UI.modal = null; render(); },
  dim() { /* 바깥 클릭으로는 닫지 않는다 (입력 중 실수 방지) */ },
  arr(el) { const path = el.dataset.p as string, v = (el as HTMLInputElement).value, a = getPath(UI, path) as string[]; setPath(UI, path, (el as HTMLInputElement).checked ? [...a, v] : a.filter(x => x !== v)); },
};

/* ================= 이벤트 ================= */
document.addEventListener('click', e => {
  const el = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null;
  if (!el || (el as HTMLButtonElement).disabled) return;
  if (el.dataset.a === 'dim' && e.target !== el) return;
  A[el.dataset.a as string]?.(el);
});
document.addEventListener('change', e => {
  const el = e.target as HTMLInputElement;
  if (el.dataset.b) setPath(UI, el.dataset.b, el.value);
  if (el.dataset.c && A[el.dataset.c]) { A[el.dataset.c](el); return; }
  if (el.dataset.r !== undefined) render();
});
document.addEventListener('input', e => { const el = e.target as HTMLInputElement; if (el.dataset.b && el.type !== 'radio' && el.type !== 'checkbox' && el.tagName !== 'SELECT') setPath(UI, el.dataset.b, el.value); });
document.addEventListener('keydown', e => {
  const el = e.target as HTMLInputElement;
  if (e.key === 'Escape' && UI.modal) { UI.modal = null; render(); return; }
  if (e.key === 'Enter' && el.tagName === 'TR' && el.dataset.a) { A[el.dataset.a]?.(el); return; }
  if (e.key === 'Enter' && el.dataset.enter) { if (el.dataset.b) setPath(UI, el.dataset.b, el.value); A[el.dataset.enter]?.(el); }
});

/* ================= 시작 ================= */
if (PAGE === 'pgForm') UI.pgForm = initPgForm();
if (PAGE === 'merForm') initMerForm();
if (PAGE === 'merD') {
  const m = curMer();
  if (m && QP.get('mid') !== m.mid) history.replaceState(null, '', `${location.pathname}?mid=${encodeURIComponent(m.mid)}`);
}
render();
try { const t = sessionStorage.getItem(TKEY); if (t) { sessionStorage.removeItem(TKEY); toast(t); } } catch { /* 토스트만 생략 */ }
