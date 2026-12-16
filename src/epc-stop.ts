// @ts-nocheck
// 12-15 v0.4 판매 중단 · 퇴출 예정 상품 : 배지 · 띠배너 공용 (EPC 상품 관리 목록 · 상세, 상품 전시 관리 v0.4.1)
//  - 판정은 src/data/epc.ts(stopOf · joinBlocked · psStops · psEntryStop). 예정일 30일 전부터 가입 불가
//  - 배지 : 가입 불가(es-bdg blk) · 예정(es-bdg pln) 모두 빨강(12-15). 클래스는 구분해 둔다
//  - 띠배너 : 영역 위 한 줄 안내 + 대상 목록. 가입 불가가 하나라도 있으면 빨강, 아니면 주황
import "./epc-stop.css";
import { STOP_DAYS, stopOf, dLabel, joinBlocked, psStops, poBy, psBy, psEntryStop } from "./data/epc";

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const STOP_RULE = `판매 중단 · 퇴출 예정일 ${STOP_DAYS}일 전부터 신규가입이 불가합니다.`;
/** 배지 title 문구 */
export const stopTip = s => `${s.type} 예정일 ${s.at} (${dLabel(s)}) · ${s.block ? `${s.from}부터 가입 불가` : `${s.from}부터 가입 불가 예정`}`;
/** 예정 정보 1건 배지. 가입 불가면 '가입 불가 D-n', 아니면 '가입중단 예정 D-n' · '퇴출 예정 D-n' */
export const stopBdg = s => !s ? '' : `<span class="es-bdg ${s.block ? 'blk' : 'pln'}" title="${esc(stopTip(s))}">${s.block ? '가입 불가' : `${esc(s.type)} 예정`} ${dLabel(s)}</span>`;
/** PO 하위 PS 배지. 가입 불가 PS가 있으면 'PS 가입 불가 N', 예정만 있으면 'PS 중단 예정 N' */
export function psBdg(po) {
  const L = psStops(po); if (!L.length) return '';
  const nb = L.filter(x => x.s.block).length, tip = L.map(x => `${x.ps.name}(${x.ps.id}) : ${stopTip(x.s)}`).join('\n');
  return `<span class="es-bdg ${nb ? 'blk' : 'pln'}" title="${esc(tip)}">${nb ? `PS 가입 불가 ${nb}` : `PS 중단 예정 ${L.length}`}</span>`;
}
/** PO 배지 묶음 : PO 자신의 예정 배지 + (PO가 가입 불가가 아니면) 하위 PS 배지 */
export const poStopBdgs = po => `${stopBdg(stopOf(po))}${joinBlocked(po) ? '' : psBdg(po)}`;
/**
 * 12-16 목록용 짧은 배지(EPC 상품 목록 · EPC 상품 조회 팝업). 문구만 짧게 : 가입 불가 → '가입 불가', 하위 PS 예정 → '중단 예정', 자신 예정 → '{가입중단|퇴출} 예정'
 *  D-n · 건수는 마우스를 올리면 보인다. 상세(EPC 상세)는 stopBdg · psBdg(D-n · 건수 포함) 그대로
 */
export const stopBdgS = s => !s ? '' : `<span class="es-bdg ${s.block ? 'blk' : 'pln'}" title="${esc(stopTip(s))}">${s.block ? '가입 불가' : `${esc(s.type)} 예정`}</span>`;
export function psBdgS(po) {
  const L = psStops(po); if (!L.length) return '';
  const nb = L.filter(x => x.s.block).length, tip = L.map(x => `${x.ps.name}(${x.ps.id}) : ${stopTip(x.s)}`).join('\n');
  return `<span class="es-bdg ${nb ? 'blk' : 'pln'}" title="${esc(tip)}">${nb ? '가입 불가' : '중단 예정'}</span>`;
}
export const poStopBdgsS = po => `${stopBdgS(stopOf(po))}${joinBlocked(po) ? '' : psBdgS(po)}`;
/**
 * 12-16 상품 전시 '연결한 상품' 표 전용 배지. '선택 PS' 칩(chip acc)과 같은 모양(chip)에 색만 다르게(12-15 가입 불가 · 예정 모두 빨강 chip bad2)
 *  문구 : 가입 불가 → '가입 불가'(PO · PS 공통, D-n 없음), 하위 PS 예정 → '중단 예정', PO · PS 자신 예정 → '{가입중단|퇴출} 예정'. 건수 · 예정일은 마우스를 올리면 보인다
 */
export const stopChip = s => !s ? '' : ` <span class="chip bad2" title="${esc(stopTip(s))}">${s.block ? '가입 불가' : `${esc(s.type)} 예정`}</span>`;
export function psChip(po) {
  const L = psStops(po); if (!L.length) return '';
  const nb = L.filter(x => x.s.block).length, tip = L.map(x => `${x.ps.name}(${x.ps.id}) : ${stopTip(x.s)}`).join('\n');
  return ` <span class="chip bad2" title="${esc(tip)}">${nb ? '가입 불가' : '중단 예정'}</span>`;
}
export const poStopChips = po => `${stopChip(stopOf(po))}${joinBlocked(po) ? '' : psChip(po)}`;
/**
 * 상품 전시 1건(d)에 연결된 판매 중단 · 퇴출 예정 대상. 가입 불가 먼저, 그다음 예정일 순
 *  [{ nm, s, lv }] lv = 'conn'(연결한 단위 자체 : PO 상품 전시의 PO, PS 상품 전시의 PS) · 'ps'(연결한 PO의 하위 PS)
 *  MP 상품 전시는 마케팅 프로그램 기준이라 보지 않는다. 상품 전시 등록(display-create-v041.ts) · 목록(display-list-v041.ts)이 함께 쓴다
 */
export function dispStops(d) {
  if (!d || d.kind === 'mp') return [];
  const L = d.kind === 'ps'
    ? (d.conn || []).flatMap(k => { const x = psBy(k), s = x && psEntryStop(x); return s ? [{ nm: x.name, s, lv: 'conn' }] : []; })
    : (d.conn || []).flatMap(id => { const p = poBy(id); if (!p) return []; const s = stopOf(p);
      return [...(s ? [{ nm: p.name, s, lv: 'conn' }] : []), ...(joinBlocked(p) ? [] : psStops(p).map(x => ({ nm: `${p.name} > PS ${x.ps.name}`, s: x.s, lv: 'ps' })))]; });
  return L.sort((a, b) => (b.s.block - a.s.block) || a.s.at.localeCompare(b.s.at));
}
/** 띠배너 대상 1줄 : 상품명 · {가입중단|퇴출} 예정일 YYYY-MM-DD (D-n). 12-16 끝의 '가입 불가' · '…부터 가입 불가'는 모든 띠배너에서 뺐다 */
export const stopLine = (name, s) => `<b>${esc(name)}</b> · ${esc(s.type)} 예정일 ${s.at} (${dLabel(s)})`;
/**
 * 띠배너. o = { tone:'blk'|'pln', title, text, items:[html], cls }
 * items는 이미 escape된 html(stopLine 등)
 */
export function stopBnr(o) {
  const items = (o.items || []).filter(Boolean);
  const ic = '<svg class="es-ic" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.25"/><path d="M10 5.8v5.2M10 13.6v.6"/></svg>';
  // 12-16 o.more = { href, label } : 대상 목록 아래 [더보기] 링크(상품 전시 목록 → EPC 상품 관리)
  const more = o.more ? `<a class="es-more" href="${esc(o.more.href)}">${esc(o.more.label || '더보기')}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></a>` : '';
  const body = `${o.text ? `<p>${o.text}</p>` : ''}${items.length ? `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>` : ''}${more}`;
  // 12-16 o.fold = 접기 상태를 기억할 키. 주면 제목 줄만 보이는 접힌 띠배너(기본 접힘). 제목 줄을 누르면 대상 목록을 펼치고 접는다(12-16 오른쪽은 화살표만, '펼치기 · 접기' 글자 없음)
  //  화면을 다시 그려도(조회 · 연결 변경) 사용자가 펼친 상태는 FOLD_OPEN에 남아 그대로 유지된다(새로고침하면 다시 접힘)
  //  12-16 o.open = true면 처음에 펼친 상태(사용자가 접으면 접힌 상태를 기억)
  if (o.fold && body) return `<details class="es-bnr es-fold ${o.tone === 'blk' ? 'blk' : 'pln'} ${o.cls || ''}" data-fold="${esc(o.fold)}" role="status"${(FOLD_OPEN.has(o.fold) ? FOLD_OPEN.get(o.fold) : !!o.open) ? ' open' : ''}>
    <summary>${ic}<b class="es-t">${esc(o.title)}</b><span class="es-tg" aria-hidden="true"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></span></summary>
    <div class="es-bd">${body}</div></details>`;
  return `<div class="es-bnr ${o.tone === 'blk' ? 'blk' : 'pln'} ${o.cls || ''}" role="status">
    ${ic}
    <div class="es-bd"><b class="es-t">${esc(o.title)}</b>${body}</div></div>`;
}
const FOLD_OPEN = new Map();   // 키 → 사용자가 마지막으로 둔 상태(true 펼침 · false 접힘). 없으면 o.open 기본값
document.addEventListener('toggle', e => { const d = e.target; if (!(d instanceof HTMLElement) || !d.matches('details.es-fold')) return; FOLD_OPEN.set(d.dataset.fold, d.open); }, true);
