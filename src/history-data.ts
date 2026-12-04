// 히스토리 원본 데이터: 메뉴 › 버전 › 화면 파일 한 곳에서 관리합니다.
// - menu: LNB(src/lnb.ts MENU)의 메뉴 label과 똑같이 씁니다. LNB에 없는 메뉴는 LEGACY_MENUS에 적습니다.
// - 같은 버전에 화면(목록·상세·등록 …)이 여러 개면 파일마다 한 줄씩 씁니다.
// - 제목은 `${menu} v${ver} · ${screen}`로 자동으로 만들고, 각 HTML의 <title>도 같은 문자열로 맞춥니다
//   (node scripts/check-history.mjs 로 확인, --fix 로 <title> 일괄 수정).
// - Latest는 직접 적지 않습니다. LNB 메뉴 href 파일의 버전과 같은 버전의 화면·정책이 자동으로 Latest가 됩니다.

export type Tab = 'prod' | 'order' | 'pay' | 'common';

export interface Screen {
  menu: string;
  ver: string;      // '0.3', '0.2.4' (앞의 v는 빼고 씁니다)
  screen: string;   // 목록, 상세, 등록, 목록·등록 …
  file: string;
  date: string;     // 처음 만든 날
  note?: string;
}

export interface Policy {
  name: string;     // 정책서 이름(버전 제외)
  ver: string;      // 정책서 자체 버전
  file: string;
  date: string;
  for: { menu: string; ver: string }[]; // 이 정책서가 기준이 되는 화면 버전(공통 정책서는 비워 둡니다)
  note?: string;
  seg?: string;     // 공통 탭 서브탭(COMMON_SEGS 중 하나). 공통 탭에만 씁니다
}

export const TABS: { key: Tab; label: string; group: string }[] = [
  { key: 'prod', label: '상품', group: '상품관리' },
  { key: 'order', label: '주문', group: '주문관리' },
  { key: 'pay', label: '결제', group: '결제관리' },
  { key: 'common', label: '공통', group: '' }, // 상품 · 주문 · 결제 공통 자료(정책서 · 구조도 · 학습자료)
];

// 공통 탭의 서브탭. 순서대로 보여 주며, POLICIES.common 항목의 seg에 이 중 하나를 적습니다.
export const COMMON_SEGS = ['공통정책', '구조도', 'EPC'];

// LNB에 없는(메뉴에서 빠진) 메뉴. 히스토리에서는 탭 뒤쪽에 '메뉴 없음'으로 보여 줍니다.
export const LEGACY_MENUS: Record<Tab, string[]> = {
  prod: ['번들 관리', '상품 목록'],
  order: ['주문 코너 그룹 관리'],
  pay: [],
  common: [],
};

export const SCREENS: Screen[] = [
  // ── 상품 ──────────────────────────────────────────
  { menu: 'EPC 상품조회', ver: '0.2', screen: '목록·상세', file: 'epc-v02.html', date: '2026-12-02', note: '목록 · 상세를 한 파일로 통합(상세는 ?epc=EPC 상품ID), 공제항목 반영 ON/OFF · 변경이력조회 탭' },
  { menu: 'EPC 상품조회', ver: '0.1', screen: '목록·상세', file: 'epc-list.html', date: '2026-10-31', note: '상세를 목록 파일로 통합(상세는 ?epc=EPC 상품ID)' },

  { menu: '상품 전시 관리', ver: '0.3.2', screen: '등록', file: 'product-v032.html', date: '2026-11-19', note: '공통 속성 BSS Override, 채널별 노출 제어(가입유형 · 할부 · 기프트/티다팩)' },
  { menu: '상품 전시 관리', ver: '0.3.1', screen: '등록', file: 'product-v031.html', date: '2026-11-18', note: '공통 · 통합 앱 전용 영역 구분, 채널 관리 항목 노출 체크' },
  { menu: '상품 전시 관리', ver: '0.3', screen: '등록', file: 'product-v030.html', date: '2026-11-11', note: '연관 및 유사 상품 수급 방식' },
  { menu: '상품 전시 관리', ver: '0.3', screen: '목록', file: 'display-list2.html', date: '2026-10-27', note: '전시 목록 + 일괄 관리 통합' },
  { menu: '상품 전시 관리', ver: '0.2.4', screen: '등록', file: 'product-v024.html', date: '2026-11-03', note: '주문 프로세스 연동' },
  { menu: '상품 전시 관리', ver: '0.2.3', screen: '등록', file: 'product-v023.html', date: '2026-11-02' },
  { menu: '상품 전시 관리', ver: '0.2.2', screen: '등록', file: 'product-v022.html', date: '2026-10-27' },
  { menu: '상품 전시 관리', ver: '0.2.1', screen: '목록·등록', file: 'product-v021.html', date: '2026-10-17' },
  { menu: '상품 전시 관리', ver: '0.2', screen: '일괄 목록', file: 'product-display-bulk.html', date: '2026-10-26' },
  { menu: '상품 전시 관리', ver: '0.2', screen: '목록·등록', file: 'product-v020.html', date: '2026-10-10', note: '1차 개발리뷰' },
  { menu: '상품 전시 관리', ver: '0.1.3', screen: '등록', file: 'product-v013.html', date: '2026-10-03' },
  { menu: '상품 전시 관리', ver: '0.1.2', screen: '등록', file: 'product-v012.html', date: '2026-10-02' },
  { menu: '상품 전시 관리', ver: '0.1.1', screen: '등록', file: 'product-v011.html', date: '2026-09-29' },
  { menu: '상품 전시 관리', ver: '0.1', screen: '목록', file: 'display-list.html', date: '2026-09-27' },
  { menu: '상품 전시 관리', ver: '0.1', screen: '등록', file: 'display-create.html', date: '2026-09-27' },

  { menu: '상품 콘텐츠 관리', ver: '0.2', screen: '변경이력조회', file: 'product-content-v02-history.html', date: '2026-11-18', note: '템플릿 상세 변경이력 탭' },
  { menu: '상품 콘텐츠 관리', ver: '0.2', screen: '목록·상세', file: 'product-content-v02.html', date: '2026-11-17', note: '안내 템플릿 적용 상품유형' },
  { menu: '상품 콘텐츠 관리', ver: '0.1', screen: '목록·상세', file: 'product-content.html', date: '2026-10-26' },

  { menu: '번들 관리', ver: '0.1.4', screen: '등록', file: 'bundle-create4.html', date: '2026-09-29' },
  { menu: '번들 관리', ver: '0.1.3', screen: '등록', file: 'bundle-create3.html', date: '2026-09-28' },
  { menu: '번들 관리', ver: '0.1.2', screen: '등록', file: 'bundle-create2.html', date: '2026-09-27' },
  { menu: '번들 관리', ver: '0.1.1', screen: '등록', file: 'bundle-create.html', date: '2026-09-27' },
  { menu: '번들 관리', ver: '0.1', screen: '목록', file: 'bundle-list.html', date: '2026-09-27' },

  { menu: '상품 목록', ver: '0.1', screen: '목록', file: 'product-list.html', date: '2026-09-29' },

  // ── 주문 ──────────────────────────────────────────
  { menu: '주문 프로세스 관리', ver: '0.3.1', screen: '목록·등록', file: 'order8-create.html', date: '2026-11-30', note: '목록 · 등록 화면 · 코너 추가 팝업 SB 기준 정리' },
  { menu: '주문 프로세스 관리', ver: '0.3', screen: '목록·등록', file: 'order7-create.html', date: '2026-11-09' },
  { menu: '주문 프로세스 관리', ver: '0.2.4', screen: '목록·등록', file: 'order6-create.html', date: '2026-11-05' },
  { menu: '주문 프로세스 관리', ver: '0.2.3', screen: '목록·등록', file: 'order5-create.html', date: '2026-11-02' },
  { menu: '주문 프로세스 관리', ver: '0.2.2', screen: '목록·등록', file: 'order4-create.html', date: '2026-10-26' },
  { menu: '주문 프로세스 관리', ver: '0.2.1', screen: '상세', file: 'order3-create.html', date: '2026-10-17' },
  { menu: '주문 프로세스 관리', ver: '0.2', screen: '상세', file: 'order2-create.html', date: '2026-10-13', note: '주문 컨테이너 관리 2차' },
  { menu: '주문 프로세스 관리', ver: '0.2', screen: '화면 시안 A/B/C', file: 'order_container_layout.html', date: '2026-10-13' },
  { menu: '주문 프로세스 관리', ver: '0.1', screen: '목록', file: 'order1.html', date: '2026-10-12', note: '주문 템플릿 관리 1차' },
  { menu: '주문 프로세스 관리', ver: '0.1', screen: '등록', file: 'order1-create.html', date: '2026-10-12', note: '주문 템플릿 관리 1차' },

  { menu: '주문 코너 관리', ver: '0.3', screen: '목록·등록', file: 'order-corner-v30.html', date: '2026-11-09' },
  { menu: '주문 코너 관리', ver: '0.2.2', screen: '목록·등록', file: 'order-corner-v22.html', date: '2026-11-03' },
  { menu: '주문 코너 관리', ver: '0.2.1', screen: '목록·등록', file: 'order-corner-v21.html', date: '2026-10-30' },
  { menu: '주문 코너 관리', ver: '0.1', screen: '목록·등록', file: 'order-corner-create.html', date: '2026-10-20' },

  { menu: '주문 코너 유형 관리', ver: '0.3', screen: '목록·등록', file: 'order-corner-type-v30.html', date: '2026-11-10' },

  { menu: '주문 코너 그룹 관리', ver: '0.3', screen: '목록·등록', file: 'order-corner-group-v30.html', date: '2026-11-09' },
  { menu: '주문 코너 그룹 관리', ver: '0.2.3', screen: '목록·등록', file: 'order-corner-group-v23.html', date: '2026-11-05' },
  { menu: '주문 코너 그룹 관리', ver: '0.2.2', screen: '목록·등록', file: 'order-corner-group-v22.html', date: '2026-11-04' },

  // ── 결제 ──────────────────────────────────────────
  { menu: '결제수단 기준정보 관리', ver: '0.2.3', screen: '목록', file: 'payment-method5.html', date: '2026-11-20', note: 'PG사 × 결제수단 목록으로 재구성' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.3', screen: '상세', file: 'payment-method5-detail.html', date: '2026-11-20', note: '기준정보 · 가맹점(MID)과 적용 수수료 · 프로모션' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.3', screen: '등록', file: 'payment-method5-create.html', date: '2026-11-20', note: 'MID 복수 등록, MID 옆 적용 수수료' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.2', screen: '목록', file: 'payment-method4.html', date: '2026-11-03' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.2', screen: '결제수단 상세', file: 'payment-method4-detail.html', date: '2026-11-03' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.2', screen: '가맹점 상세', file: 'payment-method4-merchant.html', date: '2026-11-03' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.2', screen: '등록', file: 'payment-method4-create.html', date: '2026-11-03' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.1', screen: '목록', file: 'payment-method3.html', date: '2026-11-01' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.1', screen: '등록', file: 'payment-method3-create.html', date: '2026-11-01' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.1', screen: '계약 상세', file: 'payment-method3-detail.html', date: '2026-11-01' },
  { menu: '결제수단 기준정보 관리', ver: '0.2', screen: '목록', file: 'payment-method2.html', date: '2026-10-13' },
  { menu: '결제수단 기준정보 관리', ver: '0.2', screen: '등록', file: 'payment-method2-create.html', date: '2026-10-13' },
  { menu: '결제수단 기준정보 관리', ver: '0.1', screen: '통합 시안', file: 'payment1.html', date: '2026-10-04', note: '결제 1차' },
  { menu: '결제수단 기준정보 관리', ver: '0.1', screen: '가맹점 정보', file: 'payment-merchant.html', date: '2026-10-04' },
  { menu: '결제수단 기준정보 관리', ver: '0.1', screen: '가맹점 상품', file: 'payment-merchant-product.html', date: '2026-10-04' },
  { menu: '결제수단 기준정보 관리', ver: '0.1', screen: '노출 우선순위', file: 'payment-exposure.html', date: '2026-10-04' },

  { menu: '결제 이력 관리', ver: '0.2.2', screen: '목록', file: 'payment-history4.html', date: '2026-11-03' },
  { menu: '결제 이력 관리', ver: '0.2.2', screen: '상세', file: 'payment-history4-detail.html', date: '2026-11-03' },
  { menu: '결제 이력 관리', ver: '0.2.1', screen: '목록', file: 'payment-history3.html', date: '2026-11-01' },
  { menu: '결제 이력 관리', ver: '0.2.1', screen: '상세', file: 'payment-history3-detail.html', date: '2026-11-01' },
  { menu: '결제 이력 관리', ver: '0.2', screen: '목록', file: 'payment-history2.html', date: '2026-10-13' },
  { menu: '결제 이력 관리', ver: '0.1', screen: '목록', file: 'payment-history.html', date: '2026-10-04' },

  { menu: '결제 거래내역 대사관리', ver: '0.2.2', screen: '승인대사·입금대사', file: 'payment-recon4.html', date: '2026-11-03' },
  { menu: '결제 거래내역 대사관리', ver: '0.2.1', screen: '목록', file: 'payment-recon3.html', date: '2026-11-03' },
  { menu: '결제 거래내역 대사관리', ver: '0.2.1', screen: '상세', file: 'payment-recon3-detail.html', date: '2026-11-03' },
  { menu: '결제 거래내역 대사관리', ver: '0.2', screen: '수수료·정산 대사', file: 'payment-reconciliation2.html', date: '2026-10-13' },

  { menu: 'PG 수수료 조회', ver: '0.2.2', screen: '목록', file: 'payment-fee4.html', date: '2026-11-03' },
  { menu: 'PG 수수료 조회', ver: '0.2.2', screen: '상세', file: 'payment-fee4-detail.html', date: '2026-11-09' },
  { menu: 'PG 수수료 조회', ver: '0.1', screen: '수수료·정산 관리', file: 'payment-settlement.html', date: '2026-10-04' },

  { menu: 'PG 관리', ver: '0.2.3', screen: '목록', file: 'payment-pg5.html', date: '2026-11-20', note: '결제수단 기준정보 v0.2.3과 데이터 공유' },
  { menu: 'PG 관리', ver: '0.2.3', screen: '상세', file: 'payment-pg5-detail.html', date: '2026-11-20', note: '제공 결제수단별 기준정보 연결 상태, 변경이력 탭' },
  { menu: 'PG 관리', ver: '0.2.3', screen: '등록·수정', file: 'payment-pg5-form.html', date: '2026-11-20', note: '인증키는 MID 단위로 이동' },
  { menu: 'PG 관리', ver: '0.2.2', screen: '목록', file: 'payment-pg4.html', date: '2026-11-03' },
  { menu: 'PG 관리', ver: '0.2.2', screen: '상세', file: 'payment-pg4-detail.html', date: '2026-11-09' },
  { menu: 'PG 관리', ver: '0.2.2', screen: '등록·수정', file: 'payment-pg4-form.html', date: '2026-11-03' },
];

export const POLICIES: Record<Tab, Policy[]> = {
  prod: [
    { name: '상품 기준·정책', ver: '0.1', file: 'policy.html', date: '2026-09-23',
      for: [{ menu: '상품 전시 관리', ver: '0.1' }, { menu: '번들 관리', ver: '0.1' }] },
  ],
  order: [
    { name: '주문 코너 그룹 관리 정책서', ver: '0.2.1', file: 'order-corner-group-policy-v021.html', date: '2026-11-06', note: '프로세스 조건 허용',
      for: [{ menu: '주문 코너 그룹 관리', ver: '0.2.3' }, { menu: '주문 프로세스 관리', ver: '0.2.4' }] },
    { name: '주문 코너 그룹 관리 정책서', ver: '0.2', file: 'order-corner-group-policy-v02.html', date: '2026-11-05',
      for: [{ menu: '주문 코너 그룹 관리', ver: '0.2.3' }, { menu: '주문 프로세스 관리', ver: '0.2.4' }] },
    { name: '주문 코너 그룹 관리 정책서', ver: '0.1', file: 'order-corner-group-policy.html', date: '2026-11-04',
      for: [{ menu: '주문 코너 그룹 관리', ver: '0.2.2' }] },
  ],
  pay: [
    { name: '결제관리 정책서 / IA', ver: '0.2.2', file: 'payment-policy4.html', date: '2026-11-03',
      for: ['결제수단 기준정보 관리', '결제 이력 관리', '결제 거래내역 대사관리', 'PG 수수료 조회', 'PG 관리'].map(menu => ({ menu, ver: '0.2.2' })) },
    { name: '결제 정책', ver: '0.1', file: 'payment-policy.html', date: '2026-10-04',
      for: ['결제수단 기준정보 관리', '결제 이력 관리', 'PG 수수료 조회'].map(menu => ({ menu, ver: '0.1' })) },
  ],
  common: [
    { name: '구조도', ver: '0.5', seg: '구조도', file: 'bo-intro-v05.html', date: '2026-11-26', note: 'Overview 탭 신설, BSS · EPC 연동 경계 보완, 주문 관리 구성도 최신본 반영(v0.3 · v0.4 이력 포함), 원본 ref/BO_structural_diagram_20261126.html', for: [] },
    { name: '구조도', ver: '0.2', seg: '구조도', file: 'bo-intro.html', date: '2026-10-21', note: 'BO 개발 리뷰 Intro 원본(구조도 · IA · 거버넌스 탭), 원본 ref/BO_Intro_20261014.html', for: [] },
    // 12-03 숨김: 히스토리 목록에서 뺐다(파일은 남김)
    // { name: 'EPC 학습자료', ver: '0.1', seg: 'EPC', file: 'epc-study.html', date: '2026-12-02', note: 'EPC 상품구성(PO/MP 구성 · 분류체계 · 채번규칙) 온보딩, 원본 ref/EPC_study_261201.html', for: [] },
    { name: '공통 정책서', ver: '0.1', seg: '공통정책', file: 'common-policy.html', date: '2026-11-23', note: '상품 · 주문 · 결제 공통 케이스', for: [] },
  ],
};

export const screenTitle = (s: Screen) => `${s.menu} v${s.ver} · ${s.screen}`;
export const policyTitle = (p: Policy) => `${p.name} v${p.ver}`;

// 버전 비교: '0.2.4' < '0.3'
export function cmpVer(a: string, b: string) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
}

// 메뉴별 현재(Latest) 버전: LNB 메뉴 href 파일의 버전. hrefs는 { 메뉴 label: href }
export function latestVersions(hrefs: Record<string, string>) {
  const out: Record<string, string> = {};
  for (const [menu, href] of Object.entries(hrefs)) {
    const s = href && SCREENS.find(r => r.menu === menu && r.file === href);
    if (s) out[menu] = s.ver;
  }
  return out;
}
