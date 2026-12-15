// @ts-nocheck
// EPC 상품 데이터 공용 진입점. 모든 메뉴(상품 전시 등록 · EPC 상품 조회 · 다운로드 등)는 EPC 상품을 이 파일에서 가져다 쓴다.
//
// 데이터는 아래 두 JSON 파일에서 관리한다. 상품을 추가하거나 고칠 때는 JSON만 고치면 모든 메뉴에 반영된다.
//  - epc-products.json : EPC 상품(PO) 목록. 상품 하나 = { } 한 덩어리
//  - epc-codes.json    : 코드표. LV2 목록 · LV3 속성(계약유형 · 회선 · 제공주체 등) · 상품 구분 · EPC 상태 → 판매상태
//
// epc-products.json 항목
//  epc   EPC 상품ID(6자리, 겹치면 안 됨)     id    PO ID(겹치면 안 됨)        name  EPC 상품명
//  ver   버전                               st    EPC 상태(출시 · 검증 · 운영 · 가입중단 · 퇴출)
//  type  상품 구분(codes.types 중 하나)      cat   상품유형(선택. 태블릿 · 웨어러블)
//  lv3   LV3 서비스유형(codes.lv3 이름)       provider  제공주체(선택. LV3 기본값과 다를 때만)
//  base  기본가(원)                         desc  상품 설명               img   이미지 파일명 목록
//  dt    PS 목록. 필수 PS = {id, name, req:true, desc}
//        선택 PS = {id, name, req:false, min, max, cands:[{n:후보명, add:추가금}]}
//  mpg   요금프로그램그룹(선택). PO에 따로 붙는 혜택(MP) 묶음 = {id, name, min, max, mps:[MP]}
//        MP = {id, name, svc:원천 서비스 코드, desc, from:유효 시작일, to:유효 종료일}. 고르면 가격이 그대로인 쪽이 MP다
//  specKind  Product Spec 구분(선택. 로밍 요금제의 I/B 로밍 · O/B 로밍)
//  specTypes 하위 Spec 유형 목록(선택. 복합 상품만)   rep  복합 상품의 대표 유형(LV3)
//  lv1 · lv2 · mktSpec  마케팅 프로그램(LV3 없음)만 적는다. lv3는 ''
// 판매상태(sale)는 st로 정해지므로 적지 않는다.
//  stopAt · stopType  판매 중단 · 퇴출 예정일(YYYY-MM-DD)과 구분(가입중단 · 퇴출). 선택. PO와 PS(dt 항목) 모두에 둘 수 있다(12-15)
//
// 12-15 v0.4 판매 중단 · 퇴출 예정 상품 처리. 예정일 30일 전부터 신규가입 불가(가입 불가)
//  - 전제(미확정): EPC가 예정일 · 구분을 PO · PS 단위로 내려 준다고 보고 필드명을 stopAt · stopType으로 둔다. EPC 인터페이스가 정해지면 이 두 필드만 바꾼다
//  - 샘플은 2026-12-15 기준 D-day로 골랐다(DEV-003 · ADD-001 · SUB-002 가입 불가, PLN-022 예정, PLN-005 PS2 가입 불가, PLN-004 PS2 예정)
//  - 화면 처리: EPC 상품 관리 목록 · 상세(배지 · 띠배너 · 상세 [수정] · [상품 전시 만들기] 막음), 상품 전시 v0.4.1(연결 상품 · 조회 팝업 배지 · 띠배너, 가입 불가 상품 선택 막음)
//
// 12-08 상품분류체계 반영. 출처: Confluence NOVA_통합기획 > (1) 상품분류체계 (2026-08-10 작성, 2026-12-08 조회)
//  LV1 상품 > LV2 6개 > LV3, LV1 마케팅 프로그램 > LV2 6개(LV3 없음)
//  미확정(tbd) : SKB기업솔루션, 기술서비스 LV3. 셀렉트 박스에 '미확정' 뱃지를 붙여 보여 주되 고를 수 없다
import PRODUCTS from "./epc-products.json";
import CODES from "./epc-codes.json";

export const LV1S = Object.keys(CODES.lv1);
export const LV2INFO = CODES.lv2Info;
export const MKT_SPECS = CODES.mktSpecs;
export const LV2S = CODES.lv2;
export const LV3S = CODES.lv3;
export const TYPES = CODES.types;
// st = EPC 상품상태, sale = 전시 화면에 보이는 판매상태
export const ST_SALE = CODES.status;

// PO: 판매 단위. dt = Delivery type(PS 목록), base = Price policy 기본가, 후보 add = 추가금
// 12-08: EPC_ALL = 전체 EPC 상품(LV1 상품 + 마케팅 프로그램). EPC 상품관리(v0.4)만 EPC_ALL을 쓴다
//  PO = LV1 상품만. 상품 전시 · 연결 상품 조회 · 주문 등 다른 메뉴는 PO를 쓴다(연결 상품은 LV1 상품 고정)
export const EPC_ALL = PRODUCTS.map(p => ({ ...p, sale: ST_SALE[p.st] }));
export const PO = EPC_ALL.filter(p => !!p.lv3);
export const poBy = id => EPC_ALL.find(p => p.id === id);
export const selPS = po => po.dt.filter(p => !p.req);
export const hasSel = po => selPS(po).length > 0;

// PS 개별 전시용: PO의 PS를 펼친 목록
// 12-15: ps = 원본 PS(dt 항목). 판매 중단 · 퇴출 예정(stopAt)을 PS 단위로 읽는다
export const PSLIST = PO.flatMap(po => po.dt.flatMap(ps => ps.req
  ? [{ key: po.id + '|' + ps.id, name: ps.name, desc: ps.desc, po, ps, kind: '필수 PS' }]
  : ps.cands.map((c, ci) => ({ key: po.id + '|' + ps.id + '|' + ci, name: c.n, desc: `${ps.name} 후보 · ${c.add ? '+' + c.add.toLocaleString() + '원' : '추가금 없음'}`, po, ps, kind: '선택 PS 후보' }))));
export const psBy = k => PSLIST.find(x => x.key === k);

// ---------- 판매 중단 · 퇴출 예정 (12-15) ----------
//  stopOf(x) : PO 또는 PS(dt 항목)의 예정 정보. 없으면 null
//    { at:예정일, type:가입중단|퇴출, from:가입 불가 시작일(예정일-30일), d:예정일까지 남은 일수, block:오늘이 from 이후(가입 불가) }
//  PS의 가입 불가 여부는 PS 자신 또는 소속 PO 중 하나라도 가입 불가면 가입 불가(psEntryStop)
export const STOP_DAYS = 30;
const ymd = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const STOP_TODAY = ymd(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
export const stopOf = x => {
  if (!x || !x.stopAt) return null;
  const from = addDays(x.stopAt, -STOP_DAYS), d = Math.round((new Date(x.stopAt + 'T00:00:00') - new Date(STOP_TODAY + 'T00:00:00')) / 864e5);
  return { at: x.stopAt, type: x.stopType || '가입중단', from, d, block: STOP_TODAY >= from };
};
export const dLabel = s => s.d > 0 ? `D-${s.d}` : s.d === 0 ? 'D-Day' : `D+${-s.d}`;
/** PO가 가입 불가(예정일 30일 전 이후)인지 */
export const joinBlocked = p => !!(stopOf(p) || {}).block;
/** PO 하위 PS 중 예정 정보가 있는 것 [{ ps, s }] */
export const psStops = po => ((po && po.dt) || []).map(ps => ({ ps, s: stopOf(ps) })).filter(x => x.s);
/** PSLIST 항목(PS 상품 전시 단위)의 예정 정보: PS 자신 → 소속 PO 순. PO가 가입 불가면 PO 값을 쓴다 */
export const psEntryStop = e => { const a = stopOf(e && e.ps), b = stopOf(e && e.po); return b && b.block && !(a && a.block) ? b : a || b; };

// MP 고정 전시용: PO의 요금프로그램그룹(mpg) 안 MP를 펼친 목록. key = 'PO id|MP id'
export const MPLIST = PO.flatMap(po => (po.mpg || []).flatMap(g => g.mps.map(m => ({ ...m, key: po.id + '|' + m.id, po, group: g }))));
export const mpBy = k => MPLIST.find(x => x.key === k);
export const mpsOf = po => MPLIST.filter(x => x.po === po);

// 상품의 EPC 분류 · 계약 속성: LV3 속성표 + 상품별 값(제공주체 · Product Spec)
// 12-08: lv1 추가. 마케팅 프로그램(LV3 없음)은 LV2 기준으로 채우고 Product Spec은 공통 세트(mktSpec) 중 하나
//  specType = 이 상품의 Product Spec 유형(LV3, 마케팅 프로그램은 LV2) 1개. specTypes가 2개 이상이면 복합 상품이고 rep가 대표 유형
export const epcOf = p => {
  if (!p.lv3) {
    const lv2 = p.lv2 || '';
    return { lv1: (LV2INFO[lv2] || {}).lv1 || '마케팅 프로그램', lv2, lv3: '', contract: '옵션', line: 'N', provider: p.provider || '자사', spec: `${p.mktSpec || p.name} Product Spec`,
      specType: lv2, specTypes: [lv2], rep: '' };
  }
  const s = LV3S[p.lv3] || {};
  const specTypes = p.specTypes && p.specTypes.length ? p.specTypes : [p.lv3];
  return { ...s, lv1: (LV2INFO[s.lv2] || {}).lv1 || '상품', lv3: p.lv3, provider: p.provider || s.provider, spec: s.spec || `${p.name} Product Spec`,
    specType: p.lv3 + (p.specKind ? ` (${p.specKind})` : ''), specKind: p.specKind || '', specTypes, rep: specTypes.length > 1 ? (p.rep || p.lv3) : '' };
};
export const lv1Of = p => epcOf(p).lv1;

// ---------- LV1 > LV2 > LV3 종속 셀렉트 박스 (12-08) ----------
//  lv2sOf(lv1) : LV1에 속한 LV2(lv1이 비면 전체). lv3sOf(lv2, lv1) : LV2에 속한 LV3(lv2가 비면 LV1 범위 전체)
//  noLv3(lv2) : LV3가 없는 LV2(마케팅 프로그램 전체) → LV3 셀렉트 박스를 '해당 없음'으로 비활성화
//  lv3Tbd(lv2) : LV3가 미확정인 LV2(기술서비스) → 옵션에 '미확정' 항목만 보여 주고 고를 수 없음
export const lv2sOf = lv1 => lv1 ? CODES.lv1[lv1] || [] : LV2S;
export const lv3sOf = (lv2, lv1 = '') => Object.keys(LV3S).filter(k => lv2 ? LV3S[k].lv2 === lv2 : lv2sOf(lv1).includes(LV3S[k].lv2));
export const noLv3 = lv2 => !!(LV2INFO[lv2] || {}).noLv3;
export const lv3Tbd = lv2 => !!(LV2INFO[lv2] || {}).lv3Tbd;
export const isTbd = lv3 => !!(LV3S[lv3] || {}).tbd;
// <option> HTML. all = 첫 옵션 문구(예: '전체'), 값은 ''. 미확정 LV3는 '(미확정)'을 붙여 disabled
//  (<option> 안에는 HTML 뱃지를 넣을 수 없어 문구로 표시한다. 옆에 .lv-tbd 뱃지를 따로 둘 수 있다)
const oEsc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const lvOpts = (list, cur, all = '전체') => [`<option value="">${oEsc(all)}</option>`, ...list.map(v => `<option value="${oEsc(v)}"${v === cur ? ' selected' : ''}>${oEsc(v)}</option>`)].join('');
export const lv3Opts = (lv2, lv1, cur, all = '전체') => {
  if (noLv3(lv2)) return '<option value="">해당 없음</option>';
  const tbd = lv3Tbd(lv2) ? ['<option value="" disabled>LV3 (미확정)</option>'] : [];
  return [`<option value="">${oEsc(all)}</option>`, ...lv3sOf(lv2, lv1).map(v => `<option value="${oEsc(v)}"${isTbd(v) ? ' disabled' : ''}${v === cur ? ' selected' : ''}>${oEsc(v)}${isTbd(v) ? ' (미확정)' : ''}</option>`), ...tbd].join('');
};
/** 상품이 LV1/LV2/LV3 조건에 맞는지 */
export const lvHit = (p, f) => { const x = epcOf(p); return (!f.lv1 || x.lv1 === f.lv1) && (!f.lv2 || x.lv2 === f.lv2) && (!f.lv3 || x.lv3 === f.lv3); };

// 채널에서만 관리하는 항목(가입 유형 · 할부 유형 · 배송 유형). codes.chItems
//  CH_GROUPS = [{k, n:이름, corner:주문 코너 ID, vals:채널의 값 순서}], chItemsOf(p) = 그 상품(LV3)이 가진 값 {join:[], inst:[], ship:[]}
export const CH_GROUPS = CODES.chItems.groups;
export const chItemsOf = p => CODES.chItems.lv3[p.lv3] || {};

// 데이터 점검: 잘못 적힌 값이 있으면 개발자 도구 콘솔에 알려 준다
(() => {
  const dup = k => EPC_ALL.map(p => p[k]).filter((v, i, a) => a.indexOf(v) !== i);
  const errs = [
    ...dup('epc').map(v => `EPC 상품ID ${v}가 겹쳐요`),
    ...dup('id').map(v => `PO ID ${v}가 겹쳐요`),
    ...EPC_ALL.filter(p => p.lv3 ? !LV3S[p.lv3] : !noLv3(p.lv2)).map(p => `${p.id}: LV3 '${p.lv3}' (LV2 '${p.lv2 || ''}')가 epc-codes.json에 없어요`),
    ...EPC_ALL.filter(p => p.lv3 && isTbd(p.lv3)).map(p => `${p.id}: 미확정 LV3 '${p.lv3}'에는 상품을 둘 수 없어요`),
    ...EPC_ALL.filter(p => !(p.st in ST_SALE)).map(p => `${p.id}: EPC 상태 '${p.st}'가 epc-codes.json에 없어요`),
    ...EPC_ALL.filter(p => !TYPES.includes(p.type)).map(p => `${p.id}: 상품 구분 '${p.type}'가 epc-codes.json에 없어요`),
    ...MPLIST.map(m => m.key).filter((v, i, a) => a.indexOf(v) !== i).map(v => `MP ${v}가 겹쳐요`),
    ...MPLIST.filter(m => !m.from || !m.to || m.from > m.to).map(m => `${m.key}: MP 유효기간(from · to)을 확인하세요`),
    ...EPC_ALL.flatMap(p => [p, ...p.dt.map(ps => ({ ...ps, id: `${p.id} ${ps.id}` }))]).filter(x => x.stopAt && (!/^\d{4}-\d{2}-\d{2}$/.test(x.stopAt) || !['가입중단', '퇴출'].includes(x.stopType)))
      .map(x => `${x.id}: 판매 중단 예정(stopAt '${x.stopAt}' · stopType '${x.stopType}')을 확인하세요. stopAt = YYYY-MM-DD, stopType = 가입중단 · 퇴출`),
    ...Object.entries(CODES.chItems.lv3).flatMap(([lv3, g]) => [
      ...(LV3S[lv3] ? [] : [`chItems: LV3 '${lv3}'가 lv3 코드표에 없어요`]),
      ...Object.entries(g).flatMap(([k, vals]) => { const G = CH_GROUPS.find(x => x.k === k); return !G ? [`chItems ${lv3}: 항목 '${k}'가 groups에 없어요`] : vals.filter(v => !G.vals.includes(v)).map(v => `chItems ${lv3}: ${G.n} 값 '${v}'가 groups에 없어요`); }),
    ]),
  ];
  if (errs.length) console.warn('[EPC 데이터 점검]\n' + errs.join('\n'));
})();
