// @ts-nocheck
// EPC 상품 관리 v0.4 목록 · 상세 공용 (12-05, BSS EPC 조회 SB 반영)
//  - 전시정보: 이 EPC 상품(PO)을 연결 상품으로 쓰는 상품 전시 건수와 목록 팝업(BSS SB의 S0000002 전시정보 상세 팝업에 해당)
//  - 팝업(.ev-mdl): 목록(body.ul) · 상세(body.p4d) 어느 스타일 세트에서도 같은 모양이 나오도록 epc-v04.css에 따로 둔다
import { psBy } from "./data/epc";
import { DISPLAYS, CHS } from "./display-data";
import { status } from "./display-rules";

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 상품 전시 관리 v0.4(product-v040.html) 상세로 연결한다
const DISP_URL = id => `product-v040.html?id=${id}`;
const KIND = { po: 'PO 상품 전시', ps: 'PS 상품 전시', mp: 'MP 상품 전시' };

/** 이 PO를 연결 상품으로 쓰는 전시. MP 상품 전시는 EPC PO가 아닌 MP 기준이라 세지 않는다 */
export const dispsOf = p => DISPLAYS.filter(d => d.kind !== 'mp' && (d.kind === 'ps'
  ? (d.conn || []).some(k => psBy(k)?.po?.id === p.id)
  : (d.conn || []).includes(p.id)));

// 노출채널 ID: BO 채널 코드가 아직 정해지지 않아 화면 확인용 샘플 코드로 둔다(미확정)
export const CH_ID = { '통합 APP': 'UAPP', '통합 WEB': 'UWEB', 'T-gate': 'TGATE', '스마트플래너': 'SPLN', 'BSS(TBD)': 'BSS' };
/** 이 PO가 연결된 전시들의 노출 채널(중복 제거, CHS 순서) */
export const chsOf = p => { const s = new Set(dispsOf(p).flatMap(d => d.channels || [])); return CHS.filter(c => s.has(c)); };

/** 전시정보 N건: 1건 이상이면 팝업을 여는 링크, 0건이면 글자만 */
export const dispCountHtml = p => { const n = dispsOf(p).length;
  return n ? `<button type="button" class="ev-lnk" data-a="disp" data-po="${esc(p.id)}" title="전시정보 팝업 열기">${n}건</button>` : '<span class="ev-dim">0건</span>'; };

// ---------- 팝업 ----------
export function openModal(title, sub, body) {
  closeModal();
  const m = document.createElement('div');
  m.className = 'ev-mdl'; m.id = 'evMdl';
  m.innerHTML = `<div class="ev-mdl-box" role="dialog" aria-modal="true" aria-labelledby="evMdlT" tabindex="-1">
    <div class="ev-mdl-h"><h2 id="evMdlT">${esc(title)}</h2>${sub ? `<span>${esc(sub)}</span>` : ''}<button type="button" class="ev-mdl-x" data-a="mdlClose" aria-label="닫기">✕</button></div>
    <div class="ev-mdl-b">${body}</div>
    <div class="ev-mdl-f"><button type="button" class="ev-btn" data-a="mdlClose">닫기</button></div></div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-a="mdlClose"]')) closeModal(); });
  document.addEventListener('keydown', escClose);
  document.body.append(m);
  m.querySelector('.ev-mdl-box').focus();
}
function escClose(e) { if (e.key === 'Escape') closeModal(); }
export function closeModal() { document.getElementById('evMdl')?.remove(); document.removeEventListener('keydown', escClose); }

/** 전시정보 팝업: 이 PO를 연결한 전시 목록. 전시ID를 누르면 상품 전시 관리 상세를 새 탭으로 연다 */
export function openDispModal(p) {
  const L = dispsOf(p);
  const rows = L.map(d => { const [t, c] = status(d);
    const period = `${d.from || '-'} ~ ${d.noEnd || !d.to ? '상시' : d.to}`;
    return `<tr><td><a class="ev-lnk" href="${DISP_URL(d.id)}" target="_blank" rel="noopener">${String(d.id).padStart(6, '0')}</a></td>
      <td class="l">${esc(String(d.name || '').replace(/<br\s*\/?>/gi, ' ')) || '-'}</td><td>${KIND[d.kind] || '-'}</td>
      <td class="l">${esc((d.channels || []).join(', ')) || '-'}</td><td>${esc(period)}</td><td><span class="ev-st ${c}">${t}</span></td></tr>`; }).join('');
  openModal('전시정보', `${p.name} (EPC 상품ID ${p.epc})`,
    `<p class="ev-mdl-cnt">전체 <b>${L.length}</b>건</p><div class="ev-tw"><table class="ev-tbl"><thead><tr><th>전시ID</th><th class="l">전시명</th><th>전시 유형</th><th class="l">노출 채널</th><th>전시 기간</th><th>상태</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="6">이 EPC 상품을 연결한 전시가 없습니다.</td></tr>'}</tbody></table></div>`);
}

// =====================================================================
// EPC 버전 정책 v0.1 (epc-version-policy.html) 적용: BO 설정(노출 ON/OFF · BO 수정값)
// =====================================================================
import { epcOf as _epcOf } from "./data/epc";
import { ONCE as _ONCE, poTpls as _poTpls, tplBy as _tplBy, nowStamp as _now } from "./display-data";

/** 항목 분류: text = 표시용 문구(노출 + 수정), id = 식별 값(노출 · 수정 불가), 그 밖 = 기준 값(노출만) */
const TEXT_RE = /^(b\.name|b\.luName|b\.kw|m\.desc|m\.man\..+|s\.desc)$/;
const ID_RE = /^(b\.id|b\.ver|b\.luId|b\.disp|s\.id)$/;
export const itemCls = k => { const b = String(k).replace(/#\d+$/, ''); return ID_RE.test(b) ? 'id' : TEXT_RE.test(b) ? 'text' : 'base'; };
export const CLS_LABEL = { text: '표시용 문구', base: '기준 값', id: '식별 값' };

/** 표시용 문구 항목의 지금 EPC 값(BO 수정값의 기준값과 비교해 EPC 변경 여부를 판단) */
export function boTextVals(p) {
  const x = _epcOf(p), once = _ONCE.has(p.type);
  const v = {
    'b.name': p.name, 'b.luName': once ? p.name.replace(/\s\d+(GB|TB|mm)\b.*$/, '') : p.name, 'b.kw': `#${x.lv2}, #${x.lv3.replace(/형$/, '')}`,
    'm.desc': p.desc, 'm.man.ov#0': p.desc, 'm.man.fee#0': once ? `판매가 ${Number(p.base).toLocaleString('ko-KR')}원` : `월 ${Number(p.base).toLocaleString('ko-KR')}원`,
    's.desc': `${x.spec} (${x.lv3})`,
  };
  _poTpls(p).map(_tplBy).filter(Boolean).forEach(t => v[`m.man.${t.id}#0`] = t.n);
  return v;
}

// 저장: { [EPC 상품ID]: { [버전]: { off:{키:true}, ov:{키:{v, base}}, chk:{키:{v, base, cur}}, from, at, by, log:[…] } } }
export const BO_KEY = 'nova-epc-v04-bo';
export const verNum = v => (String(v).match(/\d+/g) || []).map(Number);
export const cmpV = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
export const boLoad = () => { try { return JSON.parse(sessionStorage.getItem(BO_KEY)) || {}; } catch { return {}; } };
export const boSave = o => { try { sessionStorage.setItem(BO_KEY, JSON.stringify(o)); } catch { /* 저장 실패해도 화면은 동작 */ } };
const empty = () => ({ off: {}, ov: {}, chk: {}, log: [] });

// 화면 확인용 샘플: 5G 프리미엄(EPC 상품ID 003456, 현재 v1.2)에 이전 버전 v1.1에서 저장한 BO 설정이 있다고 가정한다.
// v1.2에서 상품명 EPC 값이 바뀌어 상품명 BO 수정값은 '확인 필요'로, 상품설명 BO 수정값 · 마케팅 키워드 미노출은 그대로 승계된다
function seed(all, p) {
  if (p.epc !== '003456' || all[p.epc]) return;
  all[p.epc] = { 'v1.1': { off: { 'b.kw': true }, chk: {}, log: [], at: '2026-12-01 10:12:40', by: '김상품(P000020)',
    ov: { 'b.name': { v: '5G 프리미엄 (청년 특가)', base: '5G 프리미엄 요금제' }, 'm.desc': { v: '청년 고객 전용 5G 무제한 요금제', base: p.desc } } } };
}
/**
 * 지금 버전의 BO 설정. 지금 버전 설정이 없고 이전 버전 설정이 있으면 정책 §5대로 승계해 저장한다
 *  - 노출 ON/OFF: 그대로 승계
 *  - BO 수정값: 기준값(저장할 때의 EPC 값)이 지금 EPC 값과 같으면 승계, 다르면 '확인 필요'(chk)로 옮기고 고객 화면에는 새 EPC 값을 노출
 *  - 새 버전에 없는 항목: 승계하지 않고 승계 기록(log)에만 남김
 */
export function boState(p, all = boLoad()) {
  seed(all, p);
  const byV = all[p.epc] = all[p.epc] || {};
  if (byV[p.ver]) return byV[p.ver];
  const prev = Object.keys(byV).filter(v => cmpV(v, p.ver) < 0).sort(cmpV).pop();
  if (!prev) return empty();
  const P = byV[prev], cur = boTextVals(p), st = empty();
  st.from = prev; st.at = _now(); st.by = '시스템(버전 승계)';
  st.off = { ...P.off };
  Object.entries(P.ov || {}).forEach(([k, o]) => {
    if (!(k in cur)) { st.log.push({ at: st.at, by: st.by, ver: p.ver, k, act: '승계 제외(새 버전에 없는 항목)', from: o.v, to: '' }); return; }
    if (o.base === cur[k]) st.ov[k] = { ...o };
    else st.chk[k] = { v: o.v, base: o.base, cur: cur[k] };
  });
  st.log.push({ at: st.at, by: st.by, ver: p.ver, k: '', act: `${prev} BO 설정 승계 (노출 ${Object.keys(st.off).length}건 · 수정값 ${Object.keys(st.ov).length}건 · 확인 필요 ${Object.keys(st.chk).length}건)`, from: '', to: '' });
  byV[p.ver] = st; boSave(all);
  return st;
}
/** 목록 · 연결 전시에 띄우는 'EPC 변경 확인 필요' 건수 */
export const boChkCount = p => Object.keys(boState(p).chk || {}).length;
