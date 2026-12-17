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
  prod: ['번들 관리'],
  order: ['주문 코너 관리', '주문 코너 그룹 관리', '주문 코너 유형 관리'], // 주문 코너 관리는 12-02 메뉴에서 뺐다
  pay: ['결제수단 기준정보 관리', 'PG 관리'], // v0.4에서 메뉴명 변경(가맹점 기준정보관리 · PG 기준정보관리). v0.2.3 이전 화면은 예전 메뉴명으로 남긴다
  common: [],
};

export const SCREENS: Screen[] = [
  // ── 상품 ──────────────────────────────────────────
  // 12-04: 메뉴명 EPC 상품조회를 없애고 v0.2 · v0.1도 EPC 상품 관리 아래에 둔다
  { menu: 'EPC 상품 관리', ver: '0.4', screen: '목록·상세', file: 'epc-v04.html', date: '2026-12-04', note: 'EPC 상품조회에서 메뉴명 변경, 목록 · 상세 한 파일(상세는 ?epc=EPC 상품ID). 12-05 BSS EPC 조회 SB 반영: 목록 전시정보 열, 상세 기본정보 · 연결된 전시 상품(대표 전시 지정) · 상세정보 6개 탭, 영역별 노출 ON/OFF · 수정, 상품 전시 생성 버튼, 결제관리 상세 스타일 적용' },
  { menu: 'EPC 상품 관리', ver: '0.2', screen: '목록·상세', file: 'epc-v02.html', date: '2026-12-02', note: '목록 · 상세를 한 파일로 통합(상세는 ?epc=EPC 상품ID), 공제항목 반영 ON/OFF · 변경이력조회 탭' },
  { menu: 'EPC 상품 관리', ver: '0.1', screen: '목록·상세', file: 'epc-list.html', date: '2026-10-31', note: '상세(epc-detail.html, 2026-11-23)를 목록 파일로 통합(상세는 ?epc=EPC 상품ID)' },

  { menu: '상품 전시 관리', ver: '0.4.1', screen: '목록·등록', file: 'product-v041.html', date: '2026-12-07', note: 'v0.4-B(product-v040b.html) 복사본. 시연용으로 목록 화면 없이 등록 화면으로 바로 진입(12-15 목록 추가 · 판매 중단 · 퇴출 예정 정책 반영). 12-08 ref v41 반영: 전시 채널 레이아웃(리스트 · 검색 노출 여부 · 노출 카테고리를 채널 공통으로 이동), 상품 그룹 관리 연동(설정 방식 · 상품 그룹 기본값으로 복원). 12-09: 연결 상품 유형에 따라 주문 프로세스 자동 설정(이동전화형 TP-ORD-012, 이동전화 요금제형 TP-ORD-001), 통합 App · Web 단말기 설정을 연결 주문 프로세스 안 카드로 이동(단말기 연결 시 항상 노출), 요금제 · T기프트 · 티다팩 그룹 띠 제거 및 [상품 그룹 변경] 팝업 추가, 상품 그룹 관리 목록 상품 유형 검색 제거, 연결한 상품 표에 상품 영문명 열 추가(연결한 주문 프로세스 표와 열 위치 맞춤), EPC 상품 조회 팝업 LV1 조회 조건 제거(PO 상품 전시 = LV1 상품만, MP 상품 전시 = LV1 마케팅 프로그램만), 이 전시에서 수정할 수 있는 항목 카드 접기 애니메이션, [상품 그룹 변경] → [상품 그룹 설정], 단말기 설정 → 가입·할부 설정(전체 적용 탭 · 모든 채널 동일 적용 · 모상품 그룹명 제거) + 배송 설정 카드 분리, 가입 / 전체 리스트 · 검색 노출 · 노출 카테고리를 전시 기간 아래로 이동, 연관 및 유사상품 CVM 연동 라디오 제거, 가입·할부 · 배송 설정을 상품 그룹(단말기 설정) 값 읽기 전용 표시로 변경(할부개월수 한 칸 표시, [상품 그룹 설정] 팝업으로 그룹 선택), 노출 카테고리 채널별 선택(카테고리 선택 팝업, 목록은 샘플 · 미확정), 전시 채널 체크 박스 행 · 채널별 전시 설정 소제목 제거(기본 채널 탭 전체 노출, 모든 채널 동일 적용 체크 시 전체 적용 탭), 가입·할부 · 배송 설정에 사용 여부(N이면 티다팩과 같이 하위 숨김) · 설정 방식(상품 그룹 설정 읽기 전용 / 운영자 설정 체크 박스) 추가, 연관 및 유사상품 상품 그룹 설정에 [상품 그룹 설정] 버튼(그룹 선택 팝업) 추가. 12-15 요금제 · T기프트·사은품 · 티다팩 · 가입·할부 설정 · 배송 설정의 사용 여부(Y/N) 행 삭제(항상 사용), 섹션 제목 옆 상태 배지(완료 · 미작성) 삭제(필수 배지만 유지), 상세 화면 읽기 전용(라디오 · 체크 박스 · 입력칸 · 버튼 대신 고른 값만 노출, 탭은 눌러서 확인, [수정]으로 수정 화면 전환)' },
  { menu: '상품 전시 관리', ver: '0.4-B', screen: '목록·등록', file: 'product-v040b.html', date: '2026-12-07', note: 'v0.4(product-v040.html) 복사본, 별도 검토안 B. 시연용으로 목록 화면 없이 등록 화면으로 바로 진입' },
  { menu: '상품 전시 관리', ver: '0.4-A', screen: '목록·등록', file: 'product-v040a.html', date: '2026-12-07', note: 'v0.4(product-v040.html) 복사본, 별도 검토안 A. 시연용으로 목록 화면 없이 등록 화면으로 바로 진입' },
  { menu: '상품 전시 관리', ver: '0.4', screen: '목록·등록', file: 'product-v040.html', date: '2026-12-02', note: 'v0.3.1 최종(product-v031.html, 2026-11-25)을 v0.4로 변경' },
  { menu: '상품 전시 관리', ver: '0.3', screen: '목록·등록', file: 'product-v030.html', date: '2026-11-11' },
  { menu: '상품 전시 관리', ver: '0.2.4', screen: '목록·등록', file: 'product-v024.html', date: '2026-11-03' },
  { menu: '상품 전시 관리', ver: '0.2.3', screen: '목록·등록', file: 'product-v023.html', date: '2026-11-02' },
  { menu: '상품 전시 관리', ver: '0.2.2', screen: '목록·등록', file: 'product-v022.html', date: '2026-10-27' },
  { menu: '상품 전시 관리', ver: '0.2.1', screen: '목록·등록', file: 'product-v021.html', date: '2026-10-17' },
  { menu: '상품 전시 관리', ver: '0.2', screen: '일괄 목록', file: 'product-display-bulk.html', date: '2026-10-26' },
  { menu: '상품 전시 관리', ver: '0.2', screen: '목록·등록', file: 'product-v020.html', date: '2026-10-10' },
  { menu: '상품 전시 관리', ver: '0.1.3', screen: '목록·등록', file: 'product-v013.html', date: '2026-10-03' },
  { menu: '상품 전시 관리', ver: '0.1.2', screen: '목록·등록', file: 'product-v012.html', date: '2026-10-02' },
  { menu: '상품 전시 관리', ver: '0.1.1', screen: '목록·등록', file: 'product-v011.html', date: '2026-09-29' },
  { menu: '상품 전시 관리', ver: '0.1', screen: '목록·등록', file: 'display-create.html', date: '2026-09-27' },

  // 12-08 상품 그룹 관리 메뉴 신설(ref/product-admin-prototype-v41.html). 상품 전시 등록 v0.4.1의 설정 방식(상품 그룹 정책 사용)과 연동
  { menu: '상품 그룹 관리', ver: '0.1', screen: '목록', file: 'product-group.html', date: '2026-12-08', note: '그룹 1개 = 설정 항목 1개(요금제 · T기프트 · 사은품 · 티다팩 · 단말기 설정 · 연관 및 유사상품). 검색어 · 설정 항목 · 상품 유형 · 사용 여부' },
  { menu: '상품 그룹 관리', ver: '0.1', screen: '상세', file: 'product-group-detail.html', date: '2026-12-08', note: '상세 정보 · 변경 이력 탭. 적용 전시 수 [적용 전시 상품] 팝업' },
  { menu: '상품 그룹 관리', ver: '0.1', screen: '등록', file: 'product-group-form.html', date: '2026-12-08', note: '등록 · 수정. EPC 상품 불러오기 팝업. 적용 대상 영역은 숨김(새 그룹은 공통 적용)' },

  { menu: '상품 콘텐츠 관리', ver: '0.4.1', screen: '목록·등록', file: 'product-content-v041.html', date: '2026-12-17', note: '12-17 시안 반영. 목록 · 등록 · 상세 한 파일(파라미터 없음 = 목록, ?view=new = 등록, ?id=콘텐츠 ID = 상세, 상품 전시 관리 v0.4.1과 같은 규칙). 목록: 조회 조건(콘텐츠명 / 콘텐츠 ID) · 검색어 · 분류 · 상품 유형, 조회 결과(No. · 콘텐츠 ID · 콘텐츠명 · 분류 · 상품 유형 · 적용 상품 수 · 최종 수정자 · 최종 수정 일시). 등록: 상품 콘텐츠 · 상품정보고시(TBD) 탭, 콘텐츠명 · 상품 유형(LV3) · 본문 에디터, [불러오기] 팝업(기존 콘텐츠 본문 복사, 동작은 전제 · 미확정), [취소] [저장]. 12-17 상세 추가: 목록 콘텐츠 ID를 누르면 상세(읽기 전용, 결제관리 상세 모양 : 기본 정보 · 본문 · 처리 정보, [목록]). 적용 상품 수를 상품 그룹 관리 적용 전시 수와 같은 방식으로 변경(상품 전시 중 연결 상품 LV3 = 콘텐츠 상품 유형인 전시 수, 상세 [적용 전시 상품] 팝업)' },
  { menu: '상품 콘텐츠 관리', ver: '0.2', screen: '변경이력조회', file: 'product-content-v02-history.html', date: '2026-11-18' },
  { menu: '상품 콘텐츠 관리', ver: '0.2', screen: '목록·상세', file: 'product-content-v02.html', date: '2026-11-17' },
  { menu: '상품 콘텐츠 관리', ver: '0.1', screen: '목록·상세', file: 'product-content.html', date: '2026-10-26' },

  { menu: '번들 관리', ver: '0.1.4', screen: '등록', file: 'bundle-create4.html', date: '2026-09-29' },
  { menu: '번들 관리', ver: '0.1.3', screen: '등록', file: 'bundle-create3.html', date: '2026-09-28' },
  { menu: '번들 관리', ver: '0.1.2', screen: '등록', file: 'bundle-create2.html', date: '2026-09-27' },
  { menu: '번들 관리', ver: '0.1.1', screen: '등록', file: 'bundle-create.html', date: '2026-09-27' },
  { menu: '번들 관리', ver: '0.1', screen: '목록', file: 'bundle-list.html', date: '2026-09-27' },


  // ── 주문 ──────────────────────────────────────────
  { menu: '주문 프로세스 관리', ver: '0.4', screen: '목록·등록', file: 'order-v040.html', date: '2026-12-02', note: 'v0.3.1(order8-create.html, 2026-11-30)을 v0.4로 변경, 파일명을 버전 형식(order-v0xx.html)으로 정리. v0.3.1 내용 : 목록 · 등록 화면 · 코너 추가 팝업 SB 기준 정리. 12-09 EPC 상품분류체계 정책 반영: 주문 유형에 태블릿형 · Wearable형 · IoT형 · 보험형 · 클럽형 · 앱 서비스 · SKT기업솔루션(단독 유형) 추가, 목록 주문 유형을 축약 없이 주문 유형명 그대로 표기' },
  { menu: '주문 프로세스 관리', ver: '0.3', screen: '목록·등록', file: 'order-v030.html', date: '2026-11-09' },
  { menu: '주문 프로세스 관리', ver: '0.2.4', screen: '목록·등록', file: 'order-v024.html', date: '2026-11-05' },
  { menu: '주문 프로세스 관리', ver: '0.2.3', screen: '목록·등록', file: 'order-v023.html', date: '2026-11-02' },
  { menu: '주문 프로세스 관리', ver: '0.2.2', screen: '목록·등록', file: 'order-v022.html', date: '2026-10-26' },
  { menu: '주문 프로세스 관리', ver: '0.2.1', screen: '상세', file: 'order-v021.html', date: '2026-10-17' },
  { menu: '주문 프로세스 관리', ver: '0.2', screen: '상세', file: 'order-v020.html', date: '2026-10-13' },
  { menu: '주문 프로세스 관리', ver: '0.2', screen: '화면 시안 A/B/C', file: 'order-v020-layout.html', date: '2026-10-13' },
  { menu: '주문 프로세스 관리', ver: '0.1', screen: '목록', file: 'order-v010.html', date: '2026-10-12' },
  { menu: '주문 프로세스 관리', ver: '0.1', screen: '등록', file: 'order-v010-create.html', date: '2026-10-12' },

  { menu: '주문 코너 관리', ver: '0.3', screen: '목록·등록', file: 'order-corner-v30.html', date: '2026-11-09' },
  { menu: '주문 코너 관리', ver: '0.2.2', screen: '목록·등록', file: 'order-corner-v22.html', date: '2026-11-03' },
  { menu: '주문 코너 관리', ver: '0.2.1', screen: '목록·등록', file: 'order-corner-v21.html', date: '2026-10-30' },
  { menu: '주문 코너 관리', ver: '0.1', screen: '목록·등록', file: 'order-corner-create.html', date: '2026-10-20' },

  { menu: '주문 코너 유형 관리', ver: '0.3', screen: '목록·등록', file: 'order-corner-type-v30.html', date: '2026-11-10' },

  { menu: '주문 코너 그룹 관리', ver: '0.3', screen: '목록·등록', file: 'order-corner-group-v30.html', date: '2026-11-09' },
  { menu: '주문 코너 그룹 관리', ver: '0.2.3', screen: '목록·등록', file: 'order-corner-group-v23.html', date: '2026-11-05' },
  { menu: '주문 코너 그룹 관리', ver: '0.2.2', screen: '목록·등록', file: 'order-corner-group-v22.html', date: '2026-11-04' },

  // ── 결제 ──────────────────────────────────────────
  { menu: '가맹점 기준정보관리', ver: '0.4', screen: '목록', file: 'payment-mer6.html', date: '2026-12-01', note: '결제수단 기준정보 관리에서 메뉴명 변경, 1행 = 가맹점(MID) (ref v6)' },
  { menu: '가맹점 기준정보관리', ver: '0.4', screen: '상세', file: 'payment-mer6-detail.html', date: '2026-12-01', note: '상세 정보 · 변경 이력 탭, 기본 정보에 계약번호 추가, 허용 상품 · 결제 수단 영역, 인증 정보 제외' },
  { menu: '가맹점 기준정보관리', ver: '0.4', screen: '등록·수정', file: 'payment-mer6-form.html', date: '2026-12-01', note: '허용 상품 LV2 · LV3 셀렉트 추가, 프로모션 등록 팝업' },

  { menu: '결제수단 기준정보 관리', ver: '0.2.3', screen: '목록', file: 'payment-method5.html', date: '2026-11-21' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.3', screen: '상세', file: 'payment-method5-detail.html', date: '2026-11-21' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.2', screen: '목록', file: 'payment-method4.html', date: '2026-11-03' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.2', screen: '결제수단 상세', file: 'payment-method4-detail.html', date: '2026-11-03' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.2', screen: '가맹점 상세', file: 'payment-method4-merchant.html', date: '2026-11-03' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.2', screen: '등록', file: 'payment-method4-create.html', date: '2026-11-03' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.1', screen: '목록', file: 'payment-method3.html', date: '2026-11-01' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.1', screen: '등록', file: 'payment-method3-create.html', date: '2026-11-01' },
  { menu: '결제수단 기준정보 관리', ver: '0.2.1', screen: '계약 상세', file: 'payment-method3-detail.html', date: '2026-11-01' },
  { menu: '결제수단 기준정보 관리', ver: '0.2', screen: '목록', file: 'payment-method2.html', date: '2026-10-13' },
  { menu: '결제수단 기준정보 관리', ver: '0.2', screen: '등록', file: 'payment-method2-create.html', date: '2026-10-13' },
  { menu: '결제수단 기준정보 관리', ver: '0.1', screen: '통합 시안', file: 'payment1.html', date: '2026-10-04' },
  { menu: '결제수단 기준정보 관리', ver: '0.1', screen: '가맹점 정보', file: 'payment-merchant.html', date: '2026-10-04' },
  { menu: '결제수단 기준정보 관리', ver: '0.1', screen: '가맹점 상품', file: 'payment-merchant-product.html', date: '2026-10-04' },
  { menu: '결제수단 기준정보 관리', ver: '0.1', screen: '노출 우선순위', file: 'payment-exposure.html', date: '2026-10-04' },

  { menu: '결제 이력 관리', ver: '0.4', screen: '목록', file: 'payment-history6.html', date: '2026-12-01', note: '가맹점(MID) 데이터 연결, 계약번호 칸을 계약 주체로 변경' },
  { menu: '결제 이력 관리', ver: '0.4', screen: '상세', file: 'payment-history6-detail.html', date: '2026-12-01' },
  { menu: '결제 이력 관리', ver: '0.2.3', screen: '목록', file: 'payment-history5.html', date: '2026-11-21' },
  { menu: '결제 이력 관리', ver: '0.2.3', screen: '상세', file: 'payment-history5-detail.html', date: '2026-11-21' },
  { menu: '결제 이력 관리', ver: '0.2.2', screen: '목록', file: 'payment-history4.html', date: '2026-11-03' },
  { menu: '결제 이력 관리', ver: '0.2.2', screen: '상세', file: 'payment-history4-detail.html', date: '2026-11-03' },
  { menu: '결제 이력 관리', ver: '0.2.1', screen: '목록', file: 'payment-history3.html', date: '2026-11-01' },
  { menu: '결제 이력 관리', ver: '0.2.1', screen: '상세', file: 'payment-history3-detail.html', date: '2026-11-01' },
  { menu: '결제 이력 관리', ver: '0.2', screen: '목록', file: 'payment-history2.html', date: '2026-10-13' },
  { menu: '결제 이력 관리', ver: '0.1', screen: '목록', file: 'payment-history.html', date: '2026-10-04' },

  { menu: '결제 거래내역 대사관리', ver: '0.4', screen: '목록', file: 'payment-recon6.html', date: '2026-12-01', note: '가맹점(MID) 데이터 연결, 계약번호 칸을 계약 주체로 변경' },
  { menu: '결제 거래내역 대사관리', ver: '0.4', screen: '상세', file: 'payment-recon6-detail.html', date: '2026-12-01' },
  { menu: '결제 거래내역 대사관리', ver: '0.2.3', screen: '목록', file: 'payment-recon5.html', date: '2026-11-21' },
  { menu: '결제 거래내역 대사관리', ver: '0.2.3', screen: '상세', file: 'payment-recon5-detail.html', date: '2026-11-23' },
  { menu: '결제 거래내역 대사관리', ver: '0.2.2', screen: '승인대사·입금대사', file: 'payment-recon4.html', date: '2026-11-03' },
  { menu: '결제 거래내역 대사관리', ver: '0.2.1', screen: '목록', file: 'payment-recon3.html', date: '2026-11-03' },
  { menu: '결제 거래내역 대사관리', ver: '0.2.1', screen: '상세', file: 'payment-recon3-detail.html', date: '2026-11-03' },
  { menu: '결제 거래내역 대사관리', ver: '0.2', screen: '수수료·정산 대사', file: 'payment-reconciliation2.html', date: '2026-10-13' },

  { menu: 'PG 수수료 조회', ver: '0.4', screen: '목록', file: 'payment-fee6.html', date: '2026-12-01', note: '가맹점(MID) 데이터 연결, 계약번호 칸을 계약 주체로 변경' },
  { menu: 'PG 수수료 조회', ver: '0.4', screen: '상세', file: 'payment-fee6-detail.html', date: '2026-12-01' },
  { menu: 'PG 수수료 조회', ver: '0.2.3', screen: '목록', file: 'payment-fee5.html', date: '2026-11-21' },
  { menu: 'PG 수수료 조회', ver: '0.2.3', screen: '상세', file: 'payment-fee5-detail.html', date: '2026-11-21' },
  { menu: 'PG 수수료 조회', ver: '0.2.2', screen: '목록', file: 'payment-fee4.html', date: '2026-11-03' },
  { menu: 'PG 수수료 조회', ver: '0.2.2', screen: '상세', file: 'payment-fee4-detail.html', date: '2026-11-09' },
  { menu: 'PG 수수료 조회', ver: '0.1', screen: '수수료·정산 관리', file: 'payment-settlement.html', date: '2026-10-04' },

  { menu: 'PG 기준정보관리', ver: '0.4', screen: '목록', file: 'payment-pg6.html', date: '2026-12-01', note: 'PG 관리에서 메뉴명 변경, PG사 단위 목록(SB 기준)' },
  { menu: 'PG 기준정보관리', ver: '0.4', screen: '상세', file: 'payment-pg6-detail.html', date: '2026-12-01', note: 'PG사 정보 · 제공 결제 수단(등록 MID · 진행 프로모션) · 처리 정보(SB 기준)' },
  { menu: 'PG 기준정보관리', ver: '0.4', screen: '등록·수정', file: 'payment-pg6-form.html', date: '2026-12-01', note: '기본 정보 · 제공 결제 수단만 등록(SB 기준)' },

  { menu: 'PG 관리', ver: '0.2.3', screen: '목록', file: 'payment-pg5.html', date: '2026-11-21' },
  { menu: 'PG 관리', ver: '0.2.3', screen: '상세', file: 'payment-pg5-detail.html', date: '2026-11-21' },
  { menu: 'PG 관리', ver: '0.2.3', screen: '등록·수정', file: 'payment-pg5-form.html', date: '2026-11-21' },
  { menu: 'PG 관리', ver: '0.2.2', screen: '목록', file: 'payment-pg4.html', date: '2026-11-03' },
  { menu: 'PG 관리', ver: '0.2.2', screen: '상세', file: 'payment-pg4-detail.html', date: '2026-11-09' },
  { menu: 'PG 관리', ver: '0.2.2', screen: '등록·수정', file: 'payment-pg4-form.html', date: '2026-11-03' },
];

export const POLICIES: Record<Tab, Policy[]> = {
  prod: [
    { name: 'EPC 상품분류체계 정책', ver: '0.1', file: 'epc-category-policy.html', date: '2026-12-09', note: 'LV1 · LV2 · LV3 분류 기준(Confluence NOVA_통합기획 > (1) 상품분류체계, 2026-12-08 조회), 마케팅 프로그램 · Product Spec 유형 · 종속 셀렉트 박스 규칙 · 이전 분류 대응',
      for: [{ menu: 'EPC 상품 관리', ver: '0.4' }, ...['0.4.1', '0.4-B', '0.4-A', '0.4'].map(ver => ({ menu: '상품 전시 관리', ver })), { menu: '상품 콘텐츠 관리', ver: '0.4.1' }] },
    { name: 'EPC 버전 정책', ver: '0.1', file: 'epc-version-policy.html', date: '2026-12-05', note: 'BO 설정(노출 ON/OFF · BO 수정값)의 항목 분류 · 버전 단위 저장 · 새 버전 승계 · EPC 변경 확인 필요 · 이전 버전 조회 규칙',
      for: [{ menu: 'EPC 상품 관리', ver: '0.4' }] },
    { name: '상품 기준·정책', ver: '0.1', file: 'policy.html', date: '2026-09-23',
      for: [{ menu: '상품 전시 관리', ver: '0.1' }, { menu: '번들 관리', ver: '0.1' }] },
  ],
  order: [
    { name: '주문 코너 그룹 관리 정책서', ver: '0.2.1', file: 'order-corner-group-policy-v021.html', date: '2026-11-06',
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
    { name: '공통 정책서', ver: '0.1', seg: '공통정책', file: 'common-policy.html', date: '2026-11-23', for: [] },
  ],
};

export const screenTitle = (s: Screen) => `${s.menu} v${s.ver} · ${s.screen}`;
export const policyTitle = (p: Policy) => `${p.name} v${p.ver}`;

// 버전 비교: '0.2.4' < '0.3'
export function cmpVer(a: string, b: string) {
  // '0.4-A'처럼 뒤에 붙은 시안 표기(-A, -B)는 숫자 버전이 같을 때 본 버전 < A < B 순으로 비교합니다
  const [an, as = ''] = a.split('-'), [bn, bs = ''] = b.split('-');
  const x = an.split('.').map(Number), y = bn.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return as.localeCompare(bs);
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
