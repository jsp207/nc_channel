// 결제관리 v0.4 공유 데이터. 모든 데이터는 가상값이다.
// 구조 (ref/payment-admin-prototype-v6.html, 12/1 회의 기준)
// - PG 기준정보(Pg): PG사명 · PG 코드 · 사업자 등록 번호 · 사용 여부 · 제공 결제 수단 풀셋
// - 가맹점 기준정보(Merchant): 1건 = 가맹점(MID). 계약 주체 · 계약 구분 · 정산 주체 · 입금 계좌 · 인증키 · 허용 카테고리 · 프로모션은 MID 단위,
//   수수료는 결제 수단별(MID의 결제 수단은 PG 제공 결제 수단 안에서 고른다). 대사 URL은 대사 방식 미정으로 뺐다
// - 결제 이력 · 대사 · 수수료(payment6-ops.ts)는 v0.2.3부터 쓰던 계약 › MID 구조를 그대로 읽는다.
//   그래서 D.cts는 가맹점 데이터에서 만든 읽기 전용 보기다: 가맹점 1건 = 계약 1건(no = MID), 결제 수단 1개 = Mid 1건
import CODES from "./data/epc-codes.json";

export type Use = '사용' | '미사용';
export type YN = 'Y' | 'N';
export type Mode = 'contract' | 'own';
export type FeeType = '정률' | '정액' | '혼합';
export type Recv = 'API' | '엑셀';
// recv: PG 거래 · 입금 내역을 받는 방식. 대사 화면이 쓴다. 대사 방식(API · SFTP · 수동 업로드)이 미정이라 v0.4에서는 입력 화면 없이 목업값만 둔다 (확정 필요)
// use: 'N'이면 가맹점 등록에서 고를 수 없다. 사용 중(Y)인 가맹점이 있으면 N으로 바꿀 수 없다
export interface Pg { id: string; name: string; code: string; bizNo: string; use: YN; methods: Method[]; recv: Recv; upd: string; by: string }
export const RECV_LABEL: Record<Recv, string> = { API: 'API 자동 수신', 엑셀: '엑셀 업로드' };
export interface Method { name: string; code: string }
export interface Promo {
  id: string; name: string; type: '정률' | '정액'; value: number; min: number;
  from: string; to: string; use: Use; method: string; mid: string; products: string[]; // 가맹점 프로모션은 mid = 가맹점 MID, products = [대상 카테고리 1개]
}
// 가맹점(MID) 기준정보
export interface Fee { pm: string; ft: '정률' | '정액'; fee: string; vat: '포함' | '별도'; start: string } // 결제 수단별 수수료. fee는 정률이면 %, 정액이면 원/건
export type Hist = [string, string, string, string]; // [유형, 변경 내역, 변경 일시, 처리자]
export interface Merchant {
  mid: string; pg: string; name: string; ctNo: string; owner: string; type: string; settle: string; use: YN;
  bank: string; holder: string; acct: string; key: string; pms: Fee[]; cats: string[]; promos: Promo[]; hist: Hist[]; upd: string; by: string;
}
// 결제 이력 · 대사 · 수수료 화면이 읽는 계약 › MID 보기 (D.cts)
export interface Mid {
  id: string; method: string; name: string; mid: string; products: string[];
  feeType: FeeType; rate: number; flat: number; vat: '별도' | '포함'; owner: string;
  accMode: Mode; bank: string; holder: string; account: string;
  reconMode: Mode; reconUrl: string; from: string; to: string; keyTail: string;
}
export interface Contract {
  no: string; pg: string; party: string; corpNo: string; purpose: string;
  bank: string; holder: string; account: string; reconUrl: string;
  methods: Method[]; status: Use; mids: Mid[]; promos: Promo[]; upd: string; by: string;
}
export interface Store { pgs: Pg[]; mers: Merchant[]; promoSeq: number; readonly cts: Contract[] }

export const TODAY = '2026-11-21';
export const USER = '김지훈(P123123)';
// 허용 상품(MID cats): EPC 코드표(src/data/epc-codes.json)의 LV2 · LV3로 고른다. 값은 'LV2 > LV3', LV2 전체면 'LV2 > 전체'
// ref는 BSS 기준 카테고리 팝업이다. BSS 카테고리 팝업 구성은 BSS 확인 필요 (확정 필요)
export const LV2S: string[] = CODES.lv2;
export const lv3Of = (lv2: string) => Object.entries(CODES.lv3 as Record<string, { lv2: string }>).filter(([, v]) => v.lv2 === lv2).map(([k]) => k);
export const ALL = '전체';
export const BANKS = ['신한은행', '국민은행', '하나은행', '우리은행', '농협은행', '기업은행'];
// 제공 결제 수단 기준값: 직접 입력하지 않고 체크 박스로 고른다(오타 · 표기 불일치 방지). 원천 코드는 기준값을 따른다
// 11 Pay 원천 코드(ELEVENPAY)는 임시값이다 (미확정, BSS · FO 코드 확인 필요)
export const METHOD_GROUPS: { label: string; items: [string, string][] }[] = [
  { label: '일반 결제 수단', items: [['신용카드', 'CARD'], ['휴대폰 결제', 'MOBILE'], ['계좌이체', 'BANK'], ['가상계좌', 'VBANK']] },
  { label: '간편 결제 수단', items: [['카카오페이', 'KAKAOPAY'], ['네이버페이', 'NAVERPAY'], ['토스페이', 'TOSSPAY'], ['11 Pay', 'ELEVENPAY']] },
];
export const methodGroups = () => METHOD_GROUPS;
export const methodCode = (n: string) => Object.fromEntries(METHOD_GROUPS.flatMap(g => g.items))[n] as string | undefined;
export const methodOrder = () => METHOD_GROUPS.flatMap(g => g.items.map(([n]) => n));
export const toMethods = (names: string[]) => methodOrder().filter(n => names.includes(n)).map(name => ({ name, code: methodCode(name) || '' }));
// ctr: 결제 이력 · 대사 · 수수료에서 MID를 누르면 가는 가맹점 상세 (?ct=MID)
export const URLS = { pgm: 'payment-pg6.html', pgD: 'payment-pg6-detail.html', pgForm: 'payment-pg6-form.html', mer: 'payment-mer6.html', ctr: 'payment-mer6-detail.html', merForm: 'payment-mer6-form.html',
  pay: 'payment-history6.html', payD: 'payment-history6-detail.html', recon: 'payment-recon6.html', reconD: 'payment-recon6-detail.html', fee: 'payment-fee6.html', feeD: 'payment-fee6-detail.html' };
export const KEY = 'nova-payment6-base-v3';
export const TKEY = 'nova-payment6-base-toast';

/* ================= 목업 데이터 ================= */
function seed(): Omit<Store, 'cts'> {
  // PG사 목록은 첨부 SB(PG 기준정보관리 목록) 값을 따른다. 같은 PG사명에 PG 코드가 여러 개일 수 있다
  const G = (id: string, name: string, code: string, bizNo: string, use: YN, methods: string[], recv: Recv, upd: string): Pg =>
    ({ id, name, code, bizNo, use, methods: toMethods(methods), recv, upd, by: USER });
  const pgs: Pg[] = [
    G('pg-a001', 'KG이니시스', 'PG-A001', '000-00-00001', 'Y', ['신용카드', '휴대폰 결제', '계좌이체', '카카오페이'], 'API', '2026-04-15 17:45'),
    G('pg-b002', 'KG이니시스', 'PG-B002', '000-00-00002', 'Y', ['신용카드', '계좌이체', '가상계좌'], 'API', '2026-04-14 14:20'),
    G('pg-c003', 'NHN KCP', 'PG-C003', '000-00-00003', 'N', ['신용카드', '계좌이체', '가상계좌'], '엑셀', '2026-04-12 10:35'),
    G('pg-d004', '토스페이먼츠', 'PG-D004', '000-00-00004', 'Y', ['신용카드', '네이버페이', '토스페이'], 'API', '2026-04-10 16:10'),
    G('pg-a005', '토스페이먼츠', 'PG-A005', '000-00-00005', 'N', ['신용카드'], '엑셀', '2026-04-08 09:15'),
  ];
  // v0.4 계약 › MID 목업을 가맹점(MID) 기준으로 다시 묶었다. 계약번호는 이전 계약 목업 번호를 그대로 쓴다(가상값). 같은 용도의 결제 수단별 MID는 MID 하나의 결제 수단으로 합쳤다
  const F = (pm: string, ft: '정률' | '정액', fee: string, vat: '포함' | '별도', start: string): Fee => ({ pm, ft, fee, vat, start });
  const P = (id: string, name: string, type: '정률' | '정액', value: number, min: number, from: string, to: string, method: string, mid: string, cat: string): Promo =>
    ({ id, name, type, value, min, from, to, use: '사용', method, mid, products: [cat] });
  const M = (mid: string, pg: string, name: string, ctNo: string, owner: string, type: string, settle: string, use: YN, bank: string, acct: string, key: string, pms: Fee[], cats: string[], promos: Promo[], upd: string): Merchant =>
    ({ mid, pg, name, ctNo, owner, type, settle, use, bank, holder: owner, acct, key, pms, cats, promos, hist: [['가맹점 등록', `${name} (${mid}) 등록`, upd, USER]], upd, by: USER });
  const mers: Merchant[] = [
    M('INIpayTM01', 'pg-a001', 'T멤버십 커머스', 'PGC-000001', '에스케이텔레콤(주)', 'T멤버십 커머스 결제', 'SKT', 'Y', '신한은행', '000-000-000001', 'ini_41ab7f20',
      [F('신용카드', '정률', '1.5', '포함', '2026-01-01'), F('카카오페이', '정률', '2.2', '포함', '2026-01-01')], ['제휴서비스 > 쿠폰형'],
      [P('PR-0001', '카카오페이 3% 즉시할인', '정률', 3, 30000, '2026-11-01', '2027-01-31', '카카오페이', 'INIpayTM01', '제휴서비스 > 쿠폰형')], '2026-11-03 10:00'),
    M('INIpayHP07', 'pg-a001', 'T멤버십 휴대폰 결제', 'PGC-000001', '에스케이텔레콤(주)', 'T멤버십 커머스 결제', 'SKT', 'Y', '신한은행', '000-000-000001', 'ini_0c55e913',
      [F('휴대폰 결제', '정률', '3.5', '포함', '2026-01-01')], ['제휴서비스 > 쿠폰형'], [], '2026-11-03 10:00'),
    M('INIpayTD02', 'pg-b002', 'TDS 태블릿', 'PGC-000002', '에스케이피에스앤마케팅(주)', 'TDS 태블릿 판매', 'PS&M', 'Y', '신한은행', '000-000-000002', 'ini_9e12b7c4',
      [F('신용카드', '정률', '1.9', '포함', '2026-03-01'), F('계좌이체', '정률', '1.5', '포함', '2026-03-01'), F('가상계좌', '정액', '250', '포함', '2026-03-01')], ['기기서비스 > 태블릿형'], [], '2026-09-11 10:40'),
    M('KCPacc0301', 'pg-c003', 'TDS 액세서리', 'PGC-000003', '에스케이피에스앤마케팅(주)', 'TDS 액세서리 판매', 'PS&M', 'Y', '국민은행', '000-000-000003', 'kcp_5b6c0d81',
      [F('신용카드', '정률', '2.2', '별도', '2026-07-01'), F('가상계좌', '정액', '300', '별도', '2026-07-01')], ['기기서비스 > 액세서리형'],
      [P('PR-0002', '신용카드 액세서리 2천원 할인', '정액', 2000, 20000, '2026-12-01', '2026-12-31', '신용카드', 'KCPacc0301', '기기서비스 > 액세서리형')], '2026-10-29 16:40'),
    M('KCPacc0201', 'pg-c003', 'TDS 액세서리 (구 계약)', 'PGC-000003', '에스케이피에스앤마케팅(주)', 'TDS 액세서리 판매', 'PS&M', 'N', '국민은행', '000-000-000003', 'kcp_e7f04a26',
      [F('신용카드', '정률', '2.4', '별도', '2025-07-01')], ['기기서비스 > 액세서리형'], [], '2026-07-01 09:00'),
    M('tosstu0401', 'pg-d004', 'T우주 이용권', 'PGC-000004', '에스케이엠앤서비스(주)', 'T우주 구독 정기결제', 'M&S', 'Y', '하나은행', '000-000-000004', 'tk_live_8a1f2c90',
      [F('신용카드', '정률', '2.5', '별도', '2026-02-01'), F('토스페이', '정률', '2.7', '별도', '2026-02-01')], ['범용서비스 > 앱 서비스'],
      [P('PR-0003', '신용카드 5% 즉시할인', '정률', 5, 10000, '2026-09-01', '2026-10-31', '신용카드', 'tosstu0401', '범용서비스 > 앱 서비스')], '2026-10-30 11:20'),
    M('tosstu0402', 'pg-d004', 'T우주 일반', 'PGC-000004', '에스케이엠앤서비스(주)', 'T우주 구독 정기결제', 'M&S', 'Y', '하나은행', '000-000-000004', 'tk_live_3c90d1e4',
      [F('네이버페이', '정률', '1.6', '별도', '2026-12-01')], ['범용서비스 > 앱 서비스'], [], '2026-10-30 11:20'),
    M('tosstd0402', 'pg-d004', 'TDS 휴대폰', 'PGC-000005', '에스케이피에스앤마케팅(주)', 'T다이렉트샵 단말 판매', 'PS&M', 'Y', '하나은행', '000-000-000005', 'tk_live_77d2a0b3',
      [F('신용카드', '정률', '1.8', '포함', '2026-02-01')], ['기기서비스 > 이동전화형'], [], '2026-09-18 17:05'),
  ];
  return { pgs, mers, promoSeq: 3 };
}

/* ================= 결제 이력 · 대사 · 수수료용 계약 › MID 보기 ================= */
// 가맹점 1건 = 계약 1건(no = MID). 결제 수단 1개 = Mid 1건(id = 'MID|결제 수단'). 입금 계좌 · 인증키 · 허용 카테고리는 가맹점 값을 같이 쓴다
// 대사 URL은 없지만 대사 화면이 PG 입금 내역 수신 방식(recv)을 따르도록 'PG 기준' 표시값을 넣는다
export function ctView(m: Merchant): Contract {
  return {
    no: m.mid, pg: m.pg, party: m.owner, corpNo: '', purpose: m.type, bank: m.bank, holder: m.holder, account: m.acct, reconUrl: 'PG 기준',
    methods: toMethods(m.pms.map(x => x.pm)), status: m.use === 'Y' ? '사용' : '미사용', promos: m.promos, upd: m.upd, by: m.by,
    mids: m.pms.map(x => ({ id: `${m.mid}|${x.pm}`, method: x.pm, name: m.name, mid: m.mid, products: m.cats,
      feeType: x.ft, rate: x.ft === '정률' ? Number(x.fee) : 0, flat: x.ft === '정액' ? Number(x.fee) : 0, vat: x.vat, owner: m.settle,
      accMode: 'contract', bank: '', holder: '', account: '', reconMode: 'contract', reconUrl: '', from: x.start, to: '', keyTail: m.key.slice(-4) })),
  };
}

/* ================= 저장 ================= */
function load(): Store {
  let s: Omit<Store, 'cts'> | null = null;
  try {
    const x = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (x && Array.isArray(x.pgs) && Array.isArray(x.mers)) s = x;
  } catch { /* 저장소를 못 쓰면 목업으로 시작 */ }
  const st = s || seed();
  // cts는 저장하지 않는 계산값이다 (JSON에 안 들어가도록 enumerable: false)
  Object.defineProperty(st, 'cts', { get: () => st.mers.map(ctView), enumerable: false });
  return st as Store;
}
export const D: Store = load();
export function save() { try { sessionStorage.setItem(KEY, JSON.stringify(D)); } catch { /* 저장 실패는 화면 동작에 영향 없음 */ } }

/* ================= 유틸 ================= */
export const $ = (s: string) => document.querySelector(s) as HTMLElement;
export const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);
export const pad = (n: number, l = 2) => String(n).padStart(l, '0');
export const won = (n: number) => Number(n).toLocaleString('ko-KR');
export const now = () => { const d = new Date(); return `${TODAY} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
// 목록 일시 표기: 2026.04.15 17:45 (첨부 SB 기준)
export const dotAt = (s: string) => s.replace(/-/g, '.');
export const diffDays = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const mask = (a: string) => a ? '**** ' + a.replace(/\D/g, '').slice(-4) : '-';
export const opts = (arr: (string | [string, string])[], v: string, all?: string) =>
  (all != null ? `<option value="">${esc(all)}</option>` : '') + arr.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${val === v ? 'selected' : ''}>${esc(lab)}</option>`; }).join('');
export const radios = (path: string, arr: (string | [string, string])[], v: string, extra = '') =>
  `<div class="ck-g rd">${arr.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<label><input type="radio" name="${path}" value="${esc(val)}" data-b="${path}" data-r ${extra} ${val === v ? 'checked' : ''}>${esc(lab)}</label>`; }).join('')}</div>`;
export const checks = (path: string, all: string[], on: string[], extra = '') =>
  `<div class="ck-g">${all.map(x => `<label><input type="checkbox" data-c="arr" data-p="${path}" value="${esc(x)}" ${extra} ${on.includes(x) ? 'checked' : ''}>${esc(x)}</label>`).join('')}</div>`;
export const chips = (a: string[], cls = '') => a.length ? `<span class="p5-chips">${a.map(x => `<span class="p5-chip ${cls}">${esc(x)}</span>`).join('')}</span>` : '<span class="dim-t">-</span>';
export const TONE: Record<string, string> = { 사용: 'ok', 미사용: 'gray', 유효: 'ok', '적용 예정': 'ac', '만료 임박': 'warn', 만료: 'gray', 진행중: 'ok', 예정: 'ac', 종료: 'gray', 미등록: 'warn', '개별 입력': 'ac', '계약정보 사용': '' };
export const badge = (t: string, tone?: string) => `<span class="bdg ${tone ?? TONE[t] ?? ''}">${esc(t)}</span>`;
export const crumb = (a: string[]) => `<nav class="crumb" aria-label="현재 위치">${['홈', '결제 관리', ...a].map((c, i, all) => i === all.length - 1 ? `<b>${esc(c)}</b>` : esc(c)).join('<span aria-hidden="true">›</span>')}</nav>`;
export const ph = (title: string, right = '') => `<div class="ph"><h1 class="h1">${title}</h1><div class="ph-r">${right}</div></div>`;
export const sec = (t: string, body: string, hint = '', right = '') => `<section class="sec"><div class="sec-h"><h3>${t}</h3>${hint ? `<span class="hint">${hint}</span>` : ''}${right ? `<span class="p5-r">${right}</span>` : ''}</div>${body}</section>`;
export const ft = (rows: string) => `<table class="ft"><tbody>${rows}</tbody></table>`;
export const lf = (l: string, c: string, cls = '') => `<span class="lf-g ${cls}"><label class="lf-l">${l}</label>${c}</span>`;
export const errBox = (e: string[]) => e.length ? `<div class="call bad errbox" role="alert"><div><b>저장할 수 없습니다. 아래 항목을 확인하세요.</b><ul>${e.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : '';

/* ================= 도메인 ================= */
export const pgOf = (c: { pg: string }) => D.pgs.find(p => p.id === c.pg) as Pg;
export const ctOf = (no: string | null) => D.cts.find(c => c.no === no);
export const merOf = (mid: string | null) => D.mers.find(m => m.mid === mid);
export const mersOf = (p: Pg) => D.mers.filter(m => m.pg === p.id);
export const feeTxt = (m: Mid) => m.feeType === '정률' ? `${m.rate}%` : m.feeType === '정액' ? `${won(m.flat)}원/건` : `${m.rate}% + ${won(m.flat)}원/건`;
export const feeOfPm = (x: Fee) => x.ft === '정률' ? `${x.fee}%` : `${won(Number(x.fee))}원/건`;
export const promoState = (p: Promo) => p.use === '미사용' ? '미사용' : TODAY < p.from ? '예정' : TODAY > p.to ? '종료' : '진행중';
export const promoBenefit = (p: Promo) => p.type === '정률' ? `${p.value}% 즉시할인` : `${won(p.value)}원 즉시할인`;
// 결제 이력이 있는 MID: 결제 이력 화면은 사용(Y) 가맹점의 결제 수단 적용 시작일부터 결제 건을 만든다(목업). 운영에서는 결제 이력 테이블로 확인한다
export const hasPays = (m: Merchant) => m.use === 'Y' && m.pms.some(x => x.start <= TODAY);

export function go(url: string, msg?: string) { if (msg) { try { sessionStorage.setItem(TKEY, msg); } catch { /* 토스트만 생략 */ } } location.href = url; }
export function toast(msg: string) {
  const r = $('#toast-root'); r.innerHTML = `<div class="toast" role="status"><span>${esc(msg)}</span></div>`;
  clearTimeout((toast as any).t); (toast as any).t = setTimeout(() => r.innerHTML = '', 4000);
}
