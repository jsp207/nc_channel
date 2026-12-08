// @ts-nocheck
// 주문 프로세스 관리 v0.4 (order-v040.html, 2026-12-02: v0.3.1을 v0.4로 변경) · 이전: 주문 프로세스 관리 v0.3.1 (order-v030.html v0.3 복사본, 2026-11-30) · 이전 기록 : 주문 프로세스 관리 v0.3 (order-v024.html v0.2.4 복사본, 2026-11-09). 화면 로직 대부분은 페이지 안 인라인 스크립트에 있고,
// 12-02 : 코너 상세는 코너 정보 속성 표(코너 ID · 유형 · 타이틀 · 서브 타이틀 · 선행 코너 + [상세 보기])만 보인다(cornerInfoHtml).
// 예전 문구 덮어쓰기(boSpec · drawBo) · 선행 코너 배치 상태(drawPre) 영역은 화면에서 빠졌고, 함수와 저장 값은 남겨 둔다.
//
// 상품은 이 화면에서 지정하지 않는다. 상품 전시에서 상품별로 이 프로세스를 불러와 매핑하고 값을 덮어쓴다(상품 전시 화면에서 작업 예정).
// 상품 전시에서는 기본적으로 모든 항목을 고칠 수 있다(항목별 상품 수정 허용은 두지 않는다).
// 상속 정책(확정, 화면에서 고르지 않음):
//  - 원 프로세스를 고치면: 승인된 새 버전을 매핑된 상품 전시에 자동 반영한다
//  - 상품에서 덮어쓴 값: 새 버전에서도 유지한다
//  - 파생 상품 전시: 모 상품 전시 ID를 따른다(매핑과 덮어쓴 값을 그대로 이어받고, 파생 전시에서는 바꿀 수 없다)
import "./list-unified.css";
import { requireAuthentication } from "./auth";
import { boSpec, boGet, boHtml, boBind } from "./corner-bo";
import { publishProcs } from "./order-process-data";
// 코너 구성 목록 공통 모듈 : 인라인 스크립트가 window.PCL 로 쓴다 (상품 전시 관리와 같은 목록)
import "./process-corner-list";
import { placeableGroups, groupOnlyIds } from "./order-corner-groups";
import { CORNERS } from "./order-corner-v22-data";
// 코너 상세 '유형' : 주문 코너 관리 v0.3과 같은 코너 유형 · 배열 기준(src/order-corner-create-v30.ts taOf)
import { TYPES as OLD_TYPES, UI2V } from "./order-corner-types";

requireAuthentication();

// 코너 그룹 배치(인라인 스크립트 v47)가 쓰는 그룹 목록 : 주문 코너 그룹 관리와 같은 원본에서 운영 중인 그룹만
window.ORDER_GROUPS = placeableGroups();
// 그룹 전용 코너 : 코너 추가하기 팝업에서 단독으로 고를 수 없다
window.ORDER_GROUP_ONLY = groupOnlyIds();
// 코너 관리 기본값 : 설정 권한(perm) · 노출 목록(olist). 프로세스 코너 상세의 노출 목록이 이 값을 기본값으로 쓴다
// v0.3.1 코너 추가 팝업 : 타이틀(q) 등 코너 원본 값을 코너 ID로 찾는다
window.ORDER_CORNER_SRC = Object.fromEntries(CORNERS.map(c => [c.id, { q: c.q || '', n: c.n }]));
window.ORDER_CORNER_DEF = Object.fromEntries(CORNERS.map(c => [c.id, { perm: c.perm || 'edit', olist: c.olist || null, pre: c.pre || [], scr: c.scr || (c.screens ? c.screens.map((n, i) => ({ n, form: i ? 'sheet' : 'base', from: '' })) : null) }]));
// 연결 화면 단계 : 주문 코너 관리 값(scr)만 쓴다. 프로세스에 저장된 예전 단계 값은 무시하고 코너 관리 값으로 맞춘다 (프로세스에서는 바꿀 수 없다)
function applyScr(c) {
  if (!c || !c.id) return c;
  const d = window.ORDER_CORNER_DEF[c.id], a = d && d.scr && d.scr.length > 1 ? d.scr : null;
  if (a) { c.screens = a.map(x => x.n); c.scr = a.map(x => ({ ...x })); } else { delete c.screens; delete c.scr; }
  c.p = c.screens ? Math.max(0, Math.min(c.p || 0, c.screens.length - 1)) : 0;
  return c;
}
{
  const W0 = window;
  // 새로 만드는 코너(C) · 다시 맞추는 코너(permSync : 화면 전체 · 상세를 그릴 때마다)에 적용
  const coreC = W0.C; if (coreC) W0.C = function () { return applyScr(coreC.apply(this, arguments)); };
  const corePs = W0.permSync; if (corePs) W0.permSync = function (c) { applyScr(c); return corePs.apply(this, arguments); };
  (W0.POOL || []).forEach(applyScr);
  (W0.stages || []).forEach(st => (st.corners || []).forEach(applyScr));
  // 모듈은 인라인 스크립트보다 늦게 읽히므로, 이미 그려진 코너 구성 · 미리보기가 있으면 다시 그린다
  if ((W0.stages || []).length && typeof W0.renderPreview === 'function') { if (typeof W0.renderLeft === 'function') W0.renderLeft(); W0.renderPreview(false); }
}

const W = window;

// ---------- 선행 코너 (주문 코너 관리에서 지정) ----------
// 코너마다 앞에 반드시 있어야 하는 코너(pre). 바로 앞일 필요는 없고 프로세스 전체 순서에서 앞쪽 어디에든 있으면 된다
const preIds = c => ((W.ORDER_CORNER_DEF[c.id] || {}).pre || []).filter(id => id !== c.id);
const preName = id => { const x = W.byId && W.byId(id); if (x) return x.c.n; const d = CORNERS.find(k => k.id === id); return d ? d.n : id; };
// 선행 코너 상태 : ok(앞에 있음) · after(뒤에 있음) · none(프로세스에 없음)
function preState(c) {
  const f = W.flat(), me = f.findIndex(x => x.c === c);
  return preIds(c).map(id => { const p = W.posOf(id); return { id, n: preName(id), s: p < 0 ? 'none' : p > me ? 'after' : 'ok' }; });
}
{
  // 구성 검증 : 없거나 뒤에 있으면 오류
  const coreRv = W.runVerify;
  W.runVerify = function () {
    coreRv.apply(this, arguments);
    const add = [];
    W.flat().forEach(x => preState(x.c).forEach(p => {
      if (p.s !== 'ok') add.push({ t: 'err', m: '[선행 코너] \'' + x.c.n + '\' 코너보다 앞에 \'' + p.n + '\' 코너가 있어야 합니다. ' + (p.s === 'none' ? '\'' + p.n + '\' 코너를 앞쪽에 추가해주세요.' : '지금은 뒤에 배치되어 있습니다.') });
    }));
    if (!add.length) return;
    W.vissues = add.concat(W.vissues || []);
    W.vstate = 'fail';
    W.renderVerify(true); if (W.updVBadge) W.updVBadge();
  };
  // 순서 변경 : 선행 코너가 뒤로 가는 이동은 막는다 (없는 경우는 검증에서 안내)
  const coreOv = W.orderViolation;
  W.orderViolation = function () {
    const v = coreOv.apply(this, arguments); if (v) return v;
    const f = W.flat();
    for (const x of f) { const p = preState(x.c).find(q => q.s === 'after'); if (p) return { c: x.c, srcN: p.n }; }
    return null;
  };
}
// 코너 상세 : 선행 코너와 배치 상태 (머리줄 바로 아래)
function drawPre(d, c) {
  const L = preState(c); if (!L.length) return;
  const tag = s => s === 'ok' ? '<span class="pill p-green">앞에 있음</span>' : s === 'after' ? '<span class="pill p-orange">뒤에 있음</span>' : '<span class="pill p-orange">없음</span>';
  const el = document.createElement('div'); el.className = 'dsec pre-sec';
  el.innerHTML = '<h4>선행 코너</h4><div class="pre-l">' + L.map(p => '<div class="pre-r"><b>' + W.esc(p.n) + '</b><span class="pre-id">' + p.id + '</span>' + tag(p.s) + '</div>').join('') + '</div><p class="ol-cap">주문 코너 관리에서 지정한 코너로, 이 코너보다 앞쪽 어디에든 있어야 합니다. 이 화면에서는 바꿀 수 없습니다.</p>';
  const at = d.querySelector('.dhd');   // 머리줄 바로 아래
  if (at) at.after(el); else d.prepend(el);
}
const $ = s => document.querySelector(s);

// 코너 객체(c)에 이 프로세스 값을 담는다: c.bo = { ov: 덮어쓴 항목 값 }
// 컨테이너 구성은 저장할 때 JSON으로 통째로 남으므로(snap) c.bo도 함께 저장된다
// 노출 규칙은 일단 뺐다(코너 관리에는 남아 있지만 프로세스에서는 쓰지 않는다)
const SLOTS = [['slotTxt', 'txt']];
const LABELS = {};
let BOST = null;
function boState(c) {
  const cfg = boGet(c.id);
  if (!c.bo) c.bo = { ov: {} };
  delete c.bo.ov.rule;
  // 코너 관리에서 허용을 끈 항목은 덮어쓴 값을 쓰지 않는다
  Object.keys(c.bo.ov).forEach(k => { if (!cfg.allow[k]) delete c.bo.ov[k]; });
  return { id: c.id, mode: 'proc', cfg, ov: c.bo.ov, ro: !!W.RO, noSrc: true, bare: true, labels: LABELS, noStat: true, ovLabel: '현 프로세스에서만 변경하기' };
}
// 조회 화면(renderDetailRO)에는 칸이 없어 만들어 넣는다: 문구는 머리줄 바로 아래
function ensureSlots(d) {
  if (d.querySelector('#slotTxt')) return;
  const mk = id => { const x = document.createElement('div'); x.className = 'dsec bo-slot'; x.id = id; x.hidden = true; return x; };
  const head = d.querySelector('.dhd');
  head ? head.after(mk('slotTxt')) : d.prepend(mk('slotTxt'));
}
function drawBo() {
  if (!BOST) return;
  const sp = boSpec(BOST.id);
  SLOTS.forEach(([id, k]) => {
    const el = $('#' + id); if (!el) return;
    const on = sp.items.includes(k);
    el.hidden = !on;
    el.innerHTML = on ? `<div class="bo flat">${boHtml(sp, { ...BOST, only: [k] })}</div>` : '';
  });
}
// ---------- 코너 상세 : 코너 정보 속성 표 (12-02 SB 기준) ----------
// 컨테이너 안 코너를 고르면 머리줄(순서 · 코너명) + 코너 정보 표(코너 ID · 유형 · 타이틀 · 서브 타이틀 · 선행 코너)만 보인다. 등록 · 수정 · 조회 화면 모두 같다.
// 예전 영역(문구 덮어쓰기 · 노출 목록 · 연결 화면 · 선행 코너 배치 상태)은 화면에서 뺐다. 저장된 값(c.bo · c.oelse …)과 구성 검증(선행 코너 포함)은 그대로 둔다.
// [상세 보기] : 주문 코너 관리 v0.3 상세를 새 탭으로 연다(order-corner-v30.html?id=). 코너 관리에 없는 코너(상품 기본 정보)는 버튼을 두지 않는다
const masterOf = id => CORNERS.find(k => k.id === id) || null;
// 주문 코너 관리 v0.3 taOf와 같은 규칙 (코너 관리에서 저장한 값(form.m2)이 있으면 그 값)
function famOf(c) {
  const k = c.spec && c.spec.mode ? null : (c.ui === 'card' && c.sel === '복수 선택' ? 'check' : UI2V[c.ui]);
  for (const t of OLD_TYPES) for (const l of t.ls) for (const v of l.vs) if ((k && v.k === k) || (!k && c.spec && v.n === c.spec.mode && l.n === c.spec.form)) return v.fam;
  return '';
}
function taOf(c) {
  const f = famOf(c), price = (c.opts || []).some(o => o.p);
  if (f === 'offer') return ['혜택·오퍼형', '세로형'];
  if (['thumb', 'pcard', 'compare'].includes(f)) return ['상품형', '가로형'];
  if (f === 'chip') return ['업무 진입형', '카테고리형'];
  if (['input', 'auth', 'date', 'query', 'addr', 'reg', 'hist', 'file'].includes(f)) return ['업무 진입형', '입력형'];
  if (['table', 'amount', 'prod', 'result'].includes(f)) return ['업무 진입형', '상태 안내형'];
  if (f === 'text' || f === 'html') return ['콘텐츠 안내형', '텍스트형'];
  if (f === 'accordion') return ['콘텐츠 안내형', '아코디언형'];
  if (f === 'step') return ['콘텐츠 안내형', '스텝형'];
  if (f === 'banner') return ['배너형', '단일형'];
  return price ? ['상품형', '세로형'] : ['업무 진입형', '리스트형'];
}
function typeOf(c) {
  if (c.ty) return c.ty;   // 12-05 프로세스 데이터에 유형을 적은 코너(TP-ORD-012 SB)
  if (c.fix) return '상품형';   // 상품 기본 정보 : 코너 관리에 없는 고정 코너라 배열 · 레이아웃은 미확정
  const m = masterOf(c.id); if (!m) return '-';
  const ta = m.form && m.form.m2 ? [m.form.t, m.form.a] : taOf(m);
  return ta.filter(Boolean).join(' · ') || '-';
}
function cornerInfoHtml(c) {
  const m = masterOf(c.id) || {}, ov = (c.bo && c.bo.ov) || {}, e = W.esc, idx = (W.cs ? W.cs().indexOf(c) : -1) + 1;
  const title = c.fix ? '상품 전시에서 연결한 상품명' : (ov.q || ('q' in c ? c.q : (m.q || '')));
  const sub = c.fix ? '' : (ov.sub || m.sub || '');
  const pre = preIds(c).map(id => id + '(' + preName(id) + ')').join(', ');
  const row = (k, v) => '<tr><th scope="row">' + k + '</th><td>' + (v ? e(v) : '-') + '</td></tr>';
  return '<div class="ci-hd">' + (idx > 0 ? '<span class="ci-no">' + idx + '</span>' : '') + '<b>' + e(c.n) + '</b></div>'
    + '<div class="ci-sec"><div class="ci-h"><h4>코너 정보</h4>' + (masterOf(c.id) ? '<button type="button" class="ci-more" data-ci-more="' + e(c.id) + '">상세 보기</button>' : '') + '</div>'
    + '<table class="ci-tb"><tbody>' + row('코너 ID', c.id) + row('유형', typeOf(c)) + row('타이틀', title) + row('서브 타이틀', sub) + row('선행 코너', pre) + '</tbody></table></div>';
}
const coreDetail = W.renderDetail;
W.renderDetail = function () {
  const c = W.sel, d = $('#detail'); BOST = null;
  if (!c || !d) return coreDetail.apply(this, arguments);   // 코너를 고르지 않았을 때 안내는 기존 그대로
  d.innerHTML = cornerInfoHtml(c);
};
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ci-more]'); if (!b) return;
  window.open('/order-corner-v30.html?id=' + encodeURIComponent(b.getAttribute('data-ci-more')), '_blank');
});
// #detail은 컨테이너를 펼칠 때마다 다른 칸으로 옮겨지지만 같은 요소라 한 번만 묶는다
boBind($('#detail'), () => BOST, drawBo, () => { if (W.dirty) W.dirty(); });

// 모듈은 인라인 스크립트보다 늦게 읽히므로, 이미 열린 화면이 있으면 한 번 다시 그린다
if (W.sel) W.renderDetail();

// 상품 전시 관리 v0.2.4(product-v024.html)의 주문 구성안 목록으로 쓰도록 프로세스 목록을 저장소에 남긴다. 열 때 한 번, 저장할 때마다 다시 남긴다
const publish = () => { if (Array.isArray(W.DATA)) publishProcs(W.DATA, W.NOW || ''); };
const coreSave = W.doSave;
if (typeof coreSave === 'function') W.doSave = function () { const r = coreSave.apply(this, arguments); publish(); return r; };
publish();

// ---------- 주문 유형 '이동전화형' : 상품 기본 정보 코너 자동 추가 (12-02) ----------
// 등록 · 수정에서 주문 유형을 이동전화형이 들어간 유형(이동전화형 · 이동전화형 + 이동전화 요금제형 · … + base 옵션형)으로 고르면
// 첫 번째 컨테이너 첫 번째 코너로 '상품 기본 정보'(고정)를 넣는다. 이미 있으면 그대로 둔다.
// 이동전화형이 아닌 유형으로 바꾸면 이 방식으로 자동으로 넣은 코너만 뺀다(저장된 프로세스에 원래 있던 코너는 두고 구성 검증에서 안내).
// 구성 불러오기로 컨테이너가 바뀐 뒤에도 같은 규칙을 다시 적용한다
{
  const isPhone = () => /이동전화형/.test(String((document.getElementById('fCat') || {}).value || ''));
  const infoSrc = () => (W.POOL || []).find(c => c.fix);
  function ensureInfo(say) {
    if (W.RO || !Array.isArray(W.stages)) return;
    const all = W.stages.flatMap(st => st.corners);
    if (isPhone()) {
      if (all.some(c => c.fix) || !W.stages[0] || !infoSrc()) return;
      const n = W.cl(infoSrc()); if (typeof W.resetCond === 'function') W.resetCond(n); n.auto = true;
      W.stages[0].corners.unshift(n);
      W.dirty(); W.all(false);
      if (say) W.toast("주문 유형이 이동전화형이라 첫 번째 컨테이너 맨 앞에 '상품 기본 정보' 코너를 넣었어요.");
    } else if (all.some(c => c.fix && c.auto)) {
      W.stages.forEach(st => { st.corners = st.corners.filter(c => !(c.fix && c.auto)); });
      if (W.sel && W.sel.fix) W.sel = null;
      W.dirty(); W.all(false);
      if (say) W.toast("이동전화형이 아니어서 자동으로 넣은 '상품 기본 정보' 코너를 뺐어요.");
    }
  }
  const coreApplyCat = W.applyCat;
  W.applyCat = function () { const r = coreApplyCat.apply(this, arguments); ensureInfo(true); return r; };
  const coreApplyCopy = W.applyCopy;
  if (typeof coreApplyCopy === 'function') W.applyCopy = function () { const r = coreApplyCopy.apply(this, arguments); ensureInfo(true); return r; };
}

// ---------- 드래그 이동 정책 (12-02 시연) ----------
// 등록 · 수정 화면에서 코너나 컨테이너를 끌기 시작하면 옮길 수 없는 자리를 흐리게(이동 불가) 표시하고, 마우스를 떼면 원래대로 되돌린다.
// 정책 (놓을 때의 구성 검증 orderViolation · 선행 코너 검사와 같은 기준)
//  1. 고정 : 상품 기본 정보(첫 번째 컨테이너 첫 번째 코너)와 첫 번째 · 마지막 컨테이너는 움직일 수 없고, 그 앞(첫 번째) · 뒤(마지막)로 놓을 수 없다
//  2. 선행 관계 : 코너는 자기 선행 코너(주문 코너 관리 지정)와 조건 기준 코너(노출 조건이 참조하는 코너)보다 뒤에,
//     자기를 선행 · 조건 기준으로 쓰는 코너보다 앞에 있어야 한다
//  3. 코너는 같은 컨테이너 안에서만 옮긴다(다른 컨테이너는 전체 이동 불가)
//  4. 컨테이너는 안에 든 코너의 선행 관계를 깨는 자리로 옮길 수 없다(선행 코너가 든 컨테이너보다 앞, 후행 코너가 든 컨테이너보다 뒤 불가)
{
  const depIds = c => [...new Set([...preIds(c), ...(typeof W.allConds === 'function' ? W.allConds(c) : []).map(cd => cd.src).filter(Boolean)])].filter(id => id !== c.id);
  const stName = st => (st && st.name) || '컨테이너명';
  const cByU = u => { for (const st of W.stages || []) { const c = st.corners.find(x => x.u === +u); if (c) return c; } return null; };
  // 코너 c를 si 컨테이너의 k번째(c를 뺀 뒤 기준)에 넣었을 때 막히는 이유. 없으면 ''
  function cornerWhy(c, si, k) {
    const arr = W.stages[si].corners.filter(x => x !== c); arr.splice(k, 0, c);
    if (arr.slice(k + 1).some(x => W.isFix(x))) return '고정 코너 위로는 놓을 수 없어요';
    const order = []; W.stages.forEach((st, i) => (i === si ? arr : st.corners).forEach(x => order.push(x)));
    const me = order.indexOf(c), at = id => order.findIndex(x => x.id === id);
    for (const d of depIds(c)) if (at(d) > me) return `'${preName(d)}' 뒤에 있어야 해요`;
    for (const x of order) if (x !== c && order.indexOf(x) < me && depIds(x).includes(c.id)) return `'${x.n}'보다 앞에 있어야 해요`;
    return '';
  }
  // 코너 c를 대상 코너 t 앞(aft=false) · 뒤(aft=true)에 놓을 때
  function cornerSideWhy(c, si, t, aft) {
    if (!aft && W.isFix(t)) return '고정 코너 위로는 놓을 수 없어요';
    const base = W.stages[si].corners.filter(x => x !== c), k = base.indexOf(t) + (aft || W.isFix(t) ? 1 : 0);
    return cornerWhy(c, si, k);
  }
  // 컨테이너 di를 대상 컨테이너 ti 앞 · 뒤에 놓을 때 (놓는 위치 계산은 인라인 drop과 같다)
  function stageSideWhy(di, ti, aft) {
    const ts = W.fixedSide(ti);
    if (ts === 'last' && aft) return '마지막 컨테이너 뒤로는 놓을 수 없어요';
    if (ts === 'first' && !aft) return '첫 번째 컨테이너 앞으로는 놓을 수 없어요';
    const arr = W.stages.slice(), so = arr[di], to = arr[ti];
    arr.splice(arr.indexOf(so), 1); arr.splice(arr.indexOf(to) + (ts === 'first' || (aft && ts !== 'last') ? 1 : 0), 0, so);
    const ni = arr.indexOf(so), sIdx = id => arr.findIndex(st => st.corners.some(x => x.id === id));
    for (const c of so.corners) for (const d of depIds(c)) { const p = sIdx(d); if (p > ni) return `'${preName(d)}'(${stName(arr[p])}) 뒤에 있어야 해요`; }
    for (let i = 0; i < ni; i++) for (const x of arr[i].corners) if (depIds(x).some(id => so.corners.some(c => c.id === id))) return `'${x.n}'(${stName(arr[i])})보다 앞에 있어야 해요`;
    return '';
  }
  const lc = $('#leftCard');
  const hint = document.createElement('div'); hint.className = 'mv-hint'; hint.hidden = true;
  hint.textContent = '흐리게 표시된 자리로는 옮길 수 없어요 · 선행 코너 · 고정 정책'; document.body.appendChild(hint);
  const mark = (el, why) => { el.classList.add('mv-off'); el.setAttribute('data-why', why); };
  const clearMarks = () => { document.querySelectorAll('.mv-off').forEach(el => { el.classList.remove('mv-off'); el.removeAttribute('data-why'); }); hint.hidden = true; document.body.classList.remove('mv-drag'); };
  let D = null;
  lc.addEventListener('dragstart', e => {
    clearMarks(); D = null;
    if (W.RO) return;
    const r = e.target.closest && e.target.closest('.crow[draggable="true"]'), h = !r && e.target.closest && e.target.closest('.tph[draggable="true"]');
    if (r) {
      const c = cByU(r.getAttribute('data-u')), si = +r.getAttribute('data-s'); if (!c) return;
      D = { kind: 'c', c, si };
      setTimeout(() => {
        lc.querySelectorAll('.tpl[data-s]').forEach(tp => { if (+tp.getAttribute('data-s') !== si) mark(tp, '다른 컨테이너로는 옮길 수 없어요'); });
        lc.querySelectorAll('.crow[data-u]').forEach(row => {
          if (+row.getAttribute('data-s') !== si) return;
          const t = cByU(row.getAttribute('data-u')); if (!t || t === c) return;
          const a = cornerSideWhy(c, si, t, false), b = cornerSideWhy(c, si, t, true);
          if (a && b) mark(row, b.includes('고정') ? a : b);
        });
        hint.hidden = false; document.body.classList.add('mv-drag');
      }, 0);
    } else if (h) {
      const di = +h.getAttribute('data-s'); D = { kind: 's', di };
      setTimeout(() => {
        lc.querySelectorAll('.tpl[data-s]').forEach(tp => {
          const ti = +tp.getAttribute('data-s'); if (ti === di) return;
          const a = stageSideWhy(di, ti, false), b = stageSideWhy(di, ti, true);
          if (a && b) mark(tp, /첫 번째|마지막/.test(b) ? a : b);
        });
        hint.hidden = false; document.body.classList.add('mv-drag');
      }, 0);
    }
  });
  // 흐린 자리 위에서는 놓기 표시를 하지 않고(금지 커서) 떨어뜨려도 옮기지 않는다. 한쪽(위 · 아래)만 막힌 코너는 막힌 쪽 절반에서만 금지
  const blocked = e => {
    if (!D || !e.target.closest) return false;
    if (e.target.closest('.mv-off')) return true;
    if (D.kind === 'c') {
      const r = e.target.closest('.crow[data-u]'); if (!r || +r.getAttribute('data-s') !== D.si) return false;
      const t = cByU(r.getAttribute('data-u')); if (!t || t === D.c) return false;
      const rc = r.getBoundingClientRect(); return !!cornerSideWhy(D.c, D.si, t, e.clientY > rc.top + rc.height / 2);
    }
    const hd = e.target.closest('.tph[data-s]'); if (!hd) return false;
    const ti = +hd.getAttribute('data-s'); if (ti === D.di) return false;
    const hc = hd.getBoundingClientRect(), fs = W.fixedSide(ti), aft = fs === 'first' ? true : fs === 'last' ? false : e.clientY > hc.top + hc.height / 2;
    return !!stageSideWhy(D.di, ti, aft);
  };
  lc.addEventListener('dragover', e => {
    if (!blocked(e)) return;
    e.stopImmediatePropagation(); e.dataTransfer.dropEffect = 'none';
    lc.querySelectorAll('.dropa,.dropb').forEach(x => x.classList.remove('dropa', 'dropb'));
  }, true);
  lc.addEventListener('drop', e => { if (blocked(e)) { e.preventDefault(); e.stopImmediatePropagation(); clearMarks(); D = null; } }, true);
  // 마우스를 떼면(놓기 · 취소 모두) 원래대로
  document.addEventListener('dragend', () => { clearMarks(); D = null; }, true);
}

// ---------- 브라우저 뒤로 가기 (12-02) ----------
// 목록 · 상세 · 등록 · 수정은 한 페이지 안에서 바뀌어 예전에는 history에 남지 않았다. 그래서 상세에서 뒤로 가기를 누르면
// 이 페이지 전에 보던 화면(예 : 주문 코너 관리 목록)으로 나갔다. 이제 화면마다 주소와 history를 남긴다.
//   목록 = order-v040.html · 상세 = ?id=프로세스 ID · 수정 = ?id=…&mode=edit · 등록 = ?view=new
// 등록 · 수정 중 뒤로 가기 : [취소]와 같은 확인을 띄우고, 확인을 누를 때만 이전 화면으로 간다.
// 저장 · 취소로 등록 · 수정을 마치면 들어오기 전 화면으로 history를 한 칸 되돌린다(같은 화면이 두 번 쌓이지 않게)
// 상품 전시 관리 v0.4(product-v040.html)의 [주문 프로세스에서 확인 ↗](?id=)도 이 규칙으로 상세가 바로 열린다
{
  const isForm = m => m === 'reg' || m === 'edit';
  const urlOf = (v, id) => {
    const q = new URLSearchParams();
    if (v === 'reg') q.set('view', 'new');
    else if (id && (v === 'detail' || v === 'edit')) { q.set('id', id); if (v === 'edit') q.set('mode', 'edit'); }
    const s = q.toString(); return location.pathname + (s ? '?' + s : '');
  };
  const same = (a, b) => !!a && !!b && a.v === b.v && (a.id || null) === (b.id || null);
  let restoring = false, skipPop = false, leaving = false;
  function record(st, prev) {
    if (restoring) return;
    const cur = history.state;
    if (isForm(prev) && cur && same(cur.back, st)) { skipPop = true; history.back(); return; }   // 저장 · 취소 : 들어오기 전 화면으로
    if (!cur || same(cur, st)) { history.replaceState(st, '', urlOf(st.v, st.id)); return; }
    if (isForm(prev)) { history.replaceState(st, '', urlOf(st.v, st.id)); return; }
    history.pushState(isForm(st.v) ? { ...st, back: { v: cur.v, id: cur.id || null } } : st, '', urlOf(st.v, st.id));
  }
  const coreForm = W.openForm, coreList = W.openList;
  W.openForm = function (mode, t0) {
    const prev = W.MODE, r = coreForm.apply(this, arguments);
    record({ v: mode, id: (t0 && t0.id) || null }, prev);
    return r;
  };
  W.openList = function () {
    const prev = W.MODE, r = coreList.apply(this, arguments);
    record({ v: 'list', id: null }, prev);
    return r;
  };
  function route() {
    const q = new URLSearchParams(location.search), id = q.get('id');
    const t = id && typeof W.tById === 'function' ? W.tById(id) : null;
    if (q.get('view') === 'new') W.openForm('reg');
    else if (t) W.openForm(q.get('mode') === 'edit' ? 'edit' : 'detail', t);
    else W.openList();
  }
  addEventListener('popstate', e => {
    if (skipPop) { skipPop = false; return; }
    if (isForm(W.MODE) && !leaving) {
      // 작성 중 : 이 화면 기록을 다시 넣어 그대로 두고, 확인을 누르면 실제로 뒤로 간다
      const st = { v: W.MODE, id: (W.curT && W.curT.id) || null, back: e.state ? { v: e.state.v, id: e.state.id || null } : null };
      history.pushState(st, '', urlOf(st.v, st.id));
      W.showAlert({ title: '취소하시겠습니까?', body: W.MODE === 'edit' ? '수정한 내용은 저장되지 않습니다. 이전 화면으로 이동하시겠습니까?' : '입력한 내용은 저장되지 않습니다. 이전 화면으로 이동하시겠습니까?', cancel: true, onOk: () => { leaving = true; history.back(); } });
      return;
    }
    leaving = false; restoring = true;
    try { route(); } finally { restoring = false; }
  });
  // 처음 열 때 : 주소대로 화면을 열고 지금 기록을 그 화면으로 맞춘다
  route();
}

// ---------- 미리보기 뒤로 가기 (12-05) ----------
// 미리보기 상단 < 버튼 : 이전 컨테이너를 펼치고 미리보기도 그 컨테이너 화면으로 돌아간다(컨테이너 머리줄을 누른 것과 같다)
document.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest && (e.target as HTMLElement).closest('[data-pv-back]') as HTMLButtonElement;
  if (!b || b.disabled) return;
  const i = (W.cur || 0) - 1; if (i < 0 || !W.stages || !W.stages[i]) return;
  W.stages.forEach(x => { x.open = false; }); W.stages[i].open = true;
  const sw = W.setCur(i); W.all(sw);
});
