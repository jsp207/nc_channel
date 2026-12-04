// @ts-nocheck
// 주문 프로세스 관리 v0.3.1 (order7-create.html v0.3 복사본, 2026-11-30) · 이전 기록 : 주문 프로세스 관리 v0.3 (order6-create.html v0.2.4 복사본, 2026-11-09). 화면 로직 대부분은 페이지 안 인라인 스크립트에 있고,
// 이 모듈은 코너 상세의 '문구'와 '노출 규칙' 영역을 채운다: 코너 관리 기본값 중 허용된 항목만 '이 프로세스에서 변경'으로 덮어쓴다.
// 코너 상세 순서는 문구 → 노출 목록(인라인 스크립트) → 노출 규칙이다 (인라인 스크립트의 전역 함수를 감싼다).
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
const coreDetail = W.renderDetail;
W.renderDetail = function () {
  coreDetail.apply(this, arguments);
  const c = W.sel, d = $('#detail'); BOST = null;
  if (c && d && !d.querySelector('.pre-sec')) drawPre(d, c);
  if (!c || !d || c.nv) return;
  const sp = boSpec(c.id); if (!sp || !sp.has) return;
  BOST = boState(c);
  ensureSlots(d);
  drawBo();
};
// #detail은 컨테이너를 펼칠 때마다 다른 칸으로 옮겨지지만 같은 요소라 한 번만 묶는다
boBind($('#detail'), () => BOST, drawBo, () => { if (W.dirty) W.dirty(); });

// 모듈은 인라인 스크립트보다 늦게 읽히므로, 이미 열린 화면이 있으면 한 번 다시 그린다
if (W.sel) W.renderDetail();

// 상품 전시 관리 v0.2.4(product-v024.html)의 주문 구성안 목록으로 쓰도록 프로세스 목록을 저장소에 남긴다. 열 때 한 번, 저장할 때마다 다시 남긴다
const publish = () => { if (Array.isArray(W.DATA)) publishProcs(W.DATA, W.NOW || ''); };
const coreSave = W.doSave;
if (typeof coreSave === 'function') W.doSave = function () { const r = coreSave.apply(this, arguments); publish(); return r; };
publish();

// 상품 전시 관리 v0.3.1(product-v031.html)의 [주문 프로세스에서 확인 ↗]: ?id=프로세스 ID로 열면 그 프로세스 상세로 바로 들어간다
{
  const id = new URLSearchParams(location.search).get('id');
  const t = id && typeof W.tById === 'function' ? W.tById(id) : null;
  if (t && typeof W.openForm === 'function') W.openForm('detail', t);
}
