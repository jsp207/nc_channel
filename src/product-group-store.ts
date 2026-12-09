// @ts-nocheck
// 상품 그룹 관리 v0.1 공용 데이터 (12-08, ref/product-admin-prototype-v41.html '상품 관리 › 상품 그룹 관리' 반영)
// 상품 그룹 관리 화면(product-group*.html, src/product-group.ts)과 상품 전시 등록 v0.4.1(src/display-create-v041.ts)이 함께 쓴다.
//
// 규칙
// - 그룹 1개 = 설정 항목 1개 : 요금제(plan) · T기프트 · 사은품(gift) · 티다팩(tdp) · 단말기 설정(tds) · 연관 및 유사상품(rel)
//   (ref 이력 : 가중치 설정은 설정 항목에서 뺐다)
// - 적용 범위(mode) 3단계 : 공통(com, 전체 상품) / 상품 유형별(all, LV2 · LV3) / 특정 전시(dir, 직접 지정)
//   같은 설정 항목 그룹이 한 전시에 여러 개 걸리면 우선순위 특정 전시 › 상품 유형별 › 공통으로 1개만 적용한다
//   제외(exc)에 든 전시에는 적용하지 않는다
// - ref 기준으로 적용 대상(적용 범위 · 상품 유형 · 특정 전시) 입력 영역은 화면에서 숨긴다(HIDE_SCOPE).
//   새로 등록한 그룹은 공통(com)으로 저장하고, 적용 전시는 [적용 전시 상품] 팝업에서 제외 / 지정 해제 / 제외 취소만 한다
// - 사용 여부 N인 그룹은 어느 전시에도 적용하지 않는다(적용 기간 없이 사용 여부로만 운영)
// - 상품 전시 쪽 설정 방식이 '상품 그룹 설정'인 전시에만 그룹 값이 반영된다. '운영자 설정'인 전시는 전시에 저장한 값을 쓴다
//
// [전제] 상품 유형은 연결 상품 첫 번째 PO의 EPC LV2 · LV3로 판정한다(복합형 전시도 첫 번째 연결 상품 기준). 확정 필요
// [전제] 저장소는 이 브라우저 localStorage(GROUP_KEY). 시연용 가상 데이터이며 담당자명 · 일시도 가상값이다
import CODES from "./data/epc-codes.json";
import { PO, poBy, epcOf, GIFT, TDP, DISPLAYS, dispId, nameText, reloadList, TODAY } from "./display-data";
import { meta, opState } from "./display-rules";

export const GROUP_KEY = 'nova.product-group.v1';
export const HIDE_SCOPE = true;
export const USER = '박재성(P000001)';

export const ITEMS = [['plan', '요금제'], ['gift', 'T기프트 · 사은품'], ['tdp', '티다팩'], ['tds', '단말기 설정'], ['rel', '연관 및 유사상품']];
export const itN = k => (ITEMS.find(x => x[0] === k) || ['', ''])[1];
export const setTitle = k => ({ plan: '요금제 그룹 설정', gift: 'T기프트 · 사은품 그룹 설정', tdp: '티다팩 그룹 설정', tds: '단말기 그룹 설정', rel: '연관 및 유사상품 그룹 설정' }[k] || '그룹 설정');
export const REL_MAX = 10;

// 단말기 설정 값 목록 : 채널 관리 항목(epc-codes.json chItems) 순서를 따른다. 할부는 일시불 → 개월 수 순
const CHG = CODES.chItems.groups;
export const TDS_JOIN = ['번호이동', '기기변경', '신규가입'];
export const TDS_INST = ['일시불', ...CHG.find(g => g.k === 'inst').vals.filter(v => v !== '일시불').sort((a, b) => parseInt(a) - parseInt(b))];
export const TDS_SHIP = CHG.find(g => g.k === 'ship').vals.slice();
export const INST_DEF = ['일시불', '12개월', '24개월', '30개월', '36개월'];
export const tdsBlank = () => ({ join: TDS_JOIN.slice(), inst: Object.fromEntries(TDS_JOIN.map(j => [j, INST_DEF.slice()])), ship: TDS_SHIP.slice() });
// 단말기 그룹은 통합 App · Web 단위. split = false면 전체 적용(aw) 하나, true면 통합 App · 통합 Web 탭을 따로
export const TDS_TAB = { aw: '전체 적용', app: '통합 App', web: '통합 Web' };
export const defVal = k => k === 'tds' ? { split: false, tab: 'aw', v: { aw: tdsBlank(), app: tdsBlank(), web: tdsBlank() } } : { items: [] };

// 상품 유형 : LV2 서비스 도메인 › LV3 서비스 유형 (결제 관리 허용 상품과 같은 체계, LV3가 있는 LV2만)
export const LV = {};
Object.entries(CODES.lv3).forEach(([l3, a]) => { (LV[a.lv2] = LV[a.lv2] || []).push(l3); });
export const tyTx = L => L && L.length ? L.map(r => `${r[0]} › ${r[1]}`).join(', ') : '';

// ---------- 설정 항목별 상품 풀 (EPC 상품 불러오기) ----------
// 요금제 = 이동전화 요금제형 PO, T기프트 = GIFT, 티다팩 = TDP, 연관 및 유사상품 = 전체 PO(LV1 상품)
export const planPool = () => PO.filter(p => p.lv3 === '이동전화 요금제형');
export const poolOf = k => k === 'plan' ? planPool() : k === 'gift' ? GIFT : k === 'tdp' ? TDP : k === 'rel' ? PO : [];
export const itemBy = (k, id) => poolOf(k).find(x => x.id === id);
export const itemName = (k, x) => !x ? '-' : k === 'gift' ? x.n : k === 'tdp' ? x.brand : x.name;
export const itemCode = (k, x) => !x ? '-' : k === 'plan' || k === 'rel' ? x.epc : x.id;
const dot = d => String(d || '').replace(/-/g, '.');
export const bfPeriod = g => g && g.from ? `${dot(g.from)}~${dot(g.to)}` : '-';
export const bfCond = g => { const c = []; if (g && g.cond && g.cond.model) c.push(g.cond.model); if (g && g.cond && g.cond.pos) c.push(g.cond.pos.map(id => (poBy(id) || { name: id }).name).join(', ')); if (g && g.cond && g.cond.join) c.push(g.cond.join.join('·') + ' 가입'); return c.join(' · ') || '-'; };
export const won = n => Number(n || 0).toLocaleString('ko-KR');
// 요금제 혜택 축약 (상품 전시 등록의 planBnf와 같은 규칙)
export const planBnf = p => { const t = String(p && p.desc || '').trim(); if (!t) return '-'; let m = t.match(/^(.+?)에 (.+?)[을를] 기본으로 주고/); if (m) return `${m[1]} + ${m[2]}`; m = t.match(/^(.+?)에 (.+?) 하나를 고르/); if (m) return `${m[1]} + ${m[2]} 1개 선택`; return t.split(/\.\s/)[0].replace(/\s*\([^)]*\)/g, '').replace(/[을를] 쓰는.*$/, '').trim() || '-'; };
// 표 열 : 그룹 상세 · 등록의 노출 결과 표와 EPC 상품 불러오기 팝업이 함께 쓴다
export const ITEM_COLS = {
  plan: { nm: '요금제명', head: ['혜택', '월정액', 'EPC 상태'], cells: x => [planBnf(x), `${won(x.base)}원`, x.st || '-'] },
  gift: { nm: 'T기프트 · 사은품명', head: ['지급 방식', '조건', '기간'], cells: x => [x.mode || '-', bfCond(x), bfPeriod(x)] },
  tdp: { nm: '상품명', head: ['혜택', '기간'], cells: x => [x.benefit || '-', bfPeriod(x)] },
  rel: { nm: '상품명', head: ['LV3', '가격'], cells: x => [epcOf(x).lv3 || '-', `${won(x.base)}원`] },
};

// ---------- 샘플 그룹 (ref 샘플 5건을 이 저장소의 EPC · 전시 샘플로 옮김) ----------
// ref의 상품 유형 '기기 › 휴대폰형'은 이 저장소의 '기기서비스 › 이동전화형'으로 옮겼다
function G(id, item, nm, mode, tys, add, exc, use, upd, by, v, hist) {
  const g = { id, item, nm, mode, tys, add, exc, use, upd, by, reg: hist[0][2], regBy: hist[0][3], v: Object.assign(defVal(item), v || {}), hist };
  return g;
}
function seed() {
  const tds = tdsBlank(); tds.join = ['번호이동', '기기변경']; tds.inst = { 번호이동: ['일시불', '12개월', '24개월', '36개월'], 기기변경: ['일시불', '24개월', '36개월'] }; tds.ship = ['일반배송', '바로도착'];
  return [
    ...EXTRA(),
    G('PGR-0006', 'rel', '휴대폰 연관 및 유사상품', 'all', [['기기서비스', '이동전화형']], [], [], 'Y', '2026-12-08 11:50', '박재성(P000001)', { items: ['DEV-010', 'DEV-011', 'DEV-012', 'DEV-009'] },
      [['등록', '그룹 등록 · 연관 및 유사상품', '2026-12-08 11:50', '박재성(P000001)']]),
    G('PGR-0005', 'plan', '갤럭시 단말기 가입 요금제', 'all', [['기기서비스', '이동전화형']], [], [], 'Y', '2026-12-08 11:30', '박재성(P000001)', { items: ['PLN-001', 'PLN-002', 'PLN-004', 'PLN-005'] },
      [['등록', '그룹 등록 · 요금제', '2026-12-08 11:30', '박재성(P000001)'], ['수정', `그룹명 · ${OLD_0005} → 갤럭시 단말기 가입 요금제`, '2026-12-08 11:30', '박재성(P000001)']]),
    G('PGR-0004', 'gift', 'iPhone 18 Pro 출시 사은품', 'dir', [['기기서비스', '이동전화형']], [3], [], 'Y', '2026-12-08 10:20', '박재성(P000001)', { items: ['GFT-0101', 'GFT-0102', 'GFT-0201'] },
      [['등록', '그룹 등록 · T기프트 · 사은품', '2026-12-03 15:12', '박재성(P000001)'], ['수정', '적용 전시 · 추가 1건 / 제외 0건', '2026-12-05 10:41', '박재성(P000001)'], ['수정', '그룹 설정 · T기프트 · 사은품 값 변경', '2026-12-08 10:20', '박재성(P000001)']]),
    G('PGR-0002', 'tds', '휴대폰 기본 할부 · 배송', 'all', [['기기서비스', '이동전화형'], ['기기서비스', '태블릿형']], [], [], 'Y', '2026-12-05 14:02', '박재성(P000001)', { split: false, tab: 'aw', v: { aw: tds, app: tdsBlank(), web: tdsBlank() } },
      [['등록', '그룹 등록 · 단말기 설정', '2026-11-28 16:20', '박재성(P000001)'], ['수정', '그룹 설정 · 단말기 설정 값 변경', '2026-12-05 14:02', '박재성(P000001)']]),
    G('PGR-0001', 'tdp', '5GX 요금제 티다팩', 'all', [['이동전화', '이동전화 요금제형']], [], [], 'N', '2026-12-01 09:00', '박재성(P000001)', { items: ['TDP-0001', 'TDP-0002', 'TDP-0003', 'TDP-0004'] },
      [['등록', '그룹 등록 · 티다팩', '2026-09-25 13:30', '박재성(P000001)'], ['수정', '사용 여부 · Y → N', '2026-12-01 09:00', '박재성(P000001)']]),
  ];
}
// 12-09 상품 전시 등록 [상품 그룹 변경] 시연용 그룹 : 설정 항목(요금제 · T기프트 · 사은품 · 티다팩)마다 고를 수 있는 그룹을 하나씩 더 둔다.
//  적용 범위는 특정 전시(지정 전시 없음)라 자동으로 걸리지 않고, 상품 전시에서 [상품 그룹 변경]으로 골랐을 때만 쓴다
const EXTRA = () => [
  // 12-09 상품 전시 연관 및 유사상품의 [상품 그룹 설정] 팝업 시연용 그룹(직접 지정형, 적용 전시 없음)
  G('PGR-0011', 'rel', '워치 · 태블릿 함께 보기', 'dir', [], [], [], 'Y', '2026-12-09 16:00', '박재성(P000001)', { items: ['DEV-012', 'DEV-027', 'DEV-013', 'DEV-025', 'DEV-026'] },
    [['등록', '그룹 등록 · 연관 및 유사상품', '2026-12-09 16:00', '박재성(P000001)']]),
  // 12-09 상품 전시 가입·할부 · 배송 설정의 [상품 그룹 설정] 팝업 시연용 단말기 설정 그룹(직접 지정형, 적용 전시 없음)
  G('PGR-0010', 'tds', '휴대폰 신규가입 · 매장 픽업', 'dir', [], [], [], 'Y', '2026-12-09 15:00', '박재성(P000001)',
    { split: false, tab: 'aw', v: { aw: { join: ['신규가입', '번호이동', '기기변경'], inst: { 신규가입: ['일시불', '24개월'], 번호이동: ['일시불', '12개월', '24개월', '36개월', '48개월'], 기기변경: ['일시불', '24개월', '36개월', '48개월'] }, ship: ['바로픽업', '일반배송'] }, app: tdsBlank(), web: tdsBlank() } },
    [['등록', '그룹 등록 · 단말기 설정', '2026-12-09 15:00', '박재성(P000001)']]),
  G('PGR-0009', 'tdp', '5GX 요금제 티다팩 (12월)', 'dir', [], [], [], 'Y', '2026-12-09 10:10', '박재성(P000001)', { items: ['TDP-0002', 'TDP-0004', 'TDP-0005', 'TDP-0006'] },
    [['등록', '그룹 등록 · 티다팩', '2026-12-09 10:10', '박재성(P000001)']]),
  G('PGR-0008', 'gift', '갤럭시 S26 구매 사은품', 'dir', [], [], [], 'Y', '2026-12-09 10:05', '박재성(P000001)', { items: ['GFT-0103', 'GFT-0104', 'GFT-0202'] },
    [['등록', '그룹 등록 · T기프트 · 사은품', '2026-12-09 10:05', '박재성(P000001)']]),
  G('PGR-0007', 'plan', '아이폰 단말기 가입 요금제', 'dir', [], [], [], 'Y', '2026-12-09 10:00', '박재성(P000001)', { items: ['PLN-020', 'PLN-021', 'PLN-022', 'PLN-023'] },
    [['등록', '그룹 등록 · 요금제', '2026-12-09 10:00', '박재성(P000001)']]),
];
// 12-08 PGR-0005 그룹명 변경 : 휴대폰 가입 요금제 → 갤럭시 단말기 가입 요금제. 이미 브라우저에 저장된 그룹도 이전 이름이면 바꾸고 변경 이력을 남긴다
const OLD_0005 = '휴대폰 가입 요금제', NEW_0005 = '갤럭시 단말기 가입 요금제';
function migrate(L) {
  // 12-09 시연 그룹(EXTRA)이 없는 예전 저장소에는 앞에 붙인다(이미 있거나 지운 뒤 다시 만든 같은 ID는 그대로)
  const add = EXTRA().filter(x => !L.some(y => y.id === x.id));
  if (add.length) { L.unshift(...add); try { localStorage.setItem(GROUP_KEY, JSON.stringify(L)); } catch { /* 화면 값만 바꾼다 */ } }
  const g = L.find(x => x.id === 'PGR-0005');
  if (g && g.nm === OLD_0005) { g.nm = NEW_0005; g.hist = [...(g.hist || []), ['수정', `그룹명 · ${OLD_0005} → ${NEW_0005}`, g.upd, g.by]]; try { localStorage.setItem(GROUP_KEY, JSON.stringify(L)); } catch { /* 화면 값만 바꾼다 */ } }
  // 12-09 등록자 · 수정자 · 변경 이력 담당자를 모두 박재성(P000001)으로 통일. 이미 브라우저에 저장된 그룹도 바꾼다
  const NM = /^[가-힣]{2,4}\(P\d{6}\)$/;
  let ch = false;
  L.forEach(x => { ['by', 'regBy'].forEach(k => { if (NM.test(x[k] || '') && x[k] !== USER) { x[k] = USER; ch = true; } }); (x.hist || []).forEach(h => { if (NM.test(h[3] || '') && h[3] !== USER) { h[3] = USER; ch = true; } }); });
  if (ch) { try { localStorage.setItem(GROUP_KEY, JSON.stringify(L)); } catch { /* 화면 값만 바꾼다 */ } }
  return L;
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(GROUP_KEY) || 'null'); if (Array.isArray(s)) return migrate(s); } catch { /* 저장소를 못 쓰면 샘플로 시작 */ }
  return seed();
}
export const GRS = load();
export function saveGroups() { try { localStorage.setItem(GROUP_KEY, JSON.stringify(GRS)); return true; } catch { return false; } }
// 다른 탭(상품 그룹 관리)에서 저장하면 다시 읽는다
export function reloadGroups(e) { if (e && e.key !== GROUP_KEY) return false; GRS.splice(0, GRS.length, ...load()); return true; }
export const byId = id => GRS.find(g => g.id === id);
export const nextId = () => 'PGR-' + String(GRS.reduce((a, x) => Math.max(a, +x.id.slice(-4)), 0) + 1).padStart(4, '0');
export const nowTs = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${TODAY} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
export const dotAt = s => String(s || '').replace(/-/g, '.');

// ---------- 전시 · 적용 판정 ----------
// 전시 채널 표기는 상품 그룹 관리 표기(통합 App · 통합 Web …)를 쓴다
const CHN = { '통합 APP': '통합 App', '통합 WEB': '통합 Web', 'T-gate': 'T-Gate', '스마트플래너': '스마트플래너', 'BSS(TBD)': 'BSS(TBD)' };
export const chName = c => CHN[c] || c;
// 상품 유형 : 연결 상품 첫 번째 PO의 LV2 · LV3 ([전제] 위 참고)
export const typeOf = conn => { const p = (conn || []).map(poBy).find(Boolean); if (!p) return null; const e = epcOf(p); return e.lv3 ? { l2: e.lv2, ty: e.lv3 } : null; };
export const tyHit = (tys, d) => !!d && tys.some(t => t[0] === d.l2 && (t[1] === '전체' || t[1] === d.ty));
export const dispRows = () => DISPLAYS.map(d => ({ id: d.id, code: dispId(d.id), v: meta(d).ver, n: nameText(d.name) || '이름 없음', ch: d.channels || [], st: opState(d)[0], stc: opState(d)[1], kind: d.kind, conn: d.conn || [] }));
const rowOf = id => dispRows().find(r => r.id === id);
// 적용 전시 : [{r, how}] how = 'dir'(직접 지정) · 'ty'(상품 유형 · 공통)
export function applied(g) {
  const R = dispRows();
  if (g.mode === 'dir') return g.add.map(rowOf).filter(Boolean).map(r => ({ r, how: 'dir' }));
  return R.filter(r => r.kind !== 'ps' && (g.mode === 'com' || tyHit(g.tys, typeOf(r.conn))) && !g.exc.includes(r.id)).map(r => ({ r, how: 'ty' }));
}
export const excluded = g => g.mode === 'dir' ? [] : g.exc.map(rowOf).filter(Boolean).map(r => ({ r, how: 'exc' }));
// 전시 1건에 이 그룹이 걸리는지. id가 없으면(새 전시) 직접 지정 그룹은 걸리지 않는다
export function grpHit(g, id, d) {
  if (g.mode === 'dir') return id != null && g.add.includes(id);
  if (id != null && g.exc.includes(id)) return false;
  return g.mode === 'com' || tyHit(g.tys, d);
}
const RANK = { dir: 3, all: 2, com: 1 };
// 전시에 적용할 그룹 1개 : 사용 Y · 같은 설정 항목 · 걸리는 그룹 중 우선순위가 가장 높은 것(같은 순위면 최근 수정)
export function pick(item, id, d) {
  return GRS.filter(g => g.item === item && g.use === 'Y' && grpHit(g, id, d))
    .sort((a, b) => (RANK[b.mode] || 0) - (RANK[a.mode] || 0) || String(b.upd).localeCompare(String(a.upd)))[0] || null;
}
export const modeTx = g => g.mode === 'dir' ? `특정 전시 · ${g.add.length}건` : g.mode === 'com' ? '공통 (전체 상품)' : '상품 유형별';
// 저장할 때 변경 이력 문구
export function diff(o, g) {
  const L = [];
  if (o.nm !== g.nm) L.push(`그룹명 · ${o.nm} → ${g.nm}`);
  if (o.use !== g.use) L.push(`사용 여부 · ${o.use} → ${g.use}`);
  if (o.add.join() !== g.add.join() || o.exc.join() !== g.exc.join()) L.push(`적용 전시 · 추가 ${g.add.length}건 / 제외 ${g.exc.length}건`);
  const vk = v => { const c = JSON.parse(JSON.stringify(v)); delete c.tab; return JSON.stringify(c); };
  if (vk(o.v) !== vk(g.v)) L.push(`그룹 설정 · ${itN(g.item)} 값 변경`);
  return L.length ? L : ['변경 없음 · 저장'];
}
export { reloadList };
