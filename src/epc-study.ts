// @ts-nocheck
// EPC 학습자료(epc-study.html): 원본 ref/EPC_study_261201.html의 표·탭·퀴즈 데이터와 동작을 옮겼습니다.
import "./style.css";
import { requireAuthentication } from "./auth";

requireAuthentication();

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ── 좌측 목차 ─────────────────────────────────────
const TOC = [
  ['시작', [['guide', '읽는 순서'], ['terms', '용어']]],
  ['PART 1 상품 구성', [['structure', '상품 구조'], ['spec', 'APS/CPS'], ['delivery', 'Delivery형태'], ['policy', 'Policy 5종'], ['manage', '관리정보'], ['instance', '구성 예시']]],
  ['PART 2 분류 체계', [['class', 'LV1~LV4'], ['rules', '분류 규칙'], ['examples', '예시 탐색']]],
  ['PART 3 채번', [['numbering', '채번 원칙']]],
  ['마무리', [['confusing', '헷갈리는 점'], ['quiz', '퀴즈'], ['open', '확인 필요']]],
];
$('esToc').innerHTML = TOC.map(([g, items]) =>
  `<p>${g}</p><ol>${items.map(([id, t]) => `<li><a href="#${id}" data-n="${id}">${t}</a></li>`).join('')}</ol>`).join('');

// ── 용어 ──────────────────────────────────────────
const GLOSS = [
  ['PO', 'Product Offering. 고객에게 판매·제공되는 계약 단위 상품', 'p.4'],
  ['MP', '마케팅프로그램. 할인·혜택 등. PO와 동일 레벨로 같은 구조를 가짐', 'p.4'],
  ['PS', 'Product Spec. 상품의 서비스 제공 최소 단위', 'p.4'],
  ['APS', 'Atomic Product Spec. 원자 단위 PS. 단독으로 PO 구성 가능', 'p.5'],
  ['CPS', 'Composite Product Spec. N개 APS 조합. 계층 제약 없음', 'p.5'],
  ['Policy', '업무정책. 가격, 계약, 관계정보, 가입, 적용의 5종', 'p.4, 7~10'],
  ['관리정보', 'ID, 상품명, 승인, 버전, 운영상태 등 식별·운영 기준정보', 'p.11'],
  ['Delivery형태', 'PO/MP에 소속된 PS를 어떻게 선택·제공할지 정의(필수가입 PS, 선택그룹)', 'p.6'],
  ['선택그룹', '소속 PS가 2개 이상이고 선택적으로 제공할 때 정의. 선택가능수 최대/최소 보유', 'p.6'],
  ['LV1~LV4', '상품 성격, 서비스 도메인, 서비스 유형, Product Spec의 4단계 분류', 'p.15'],
  ['계약유형', '메인(기본형, 단독 메인계약) 또는 옵션(부가형, 종속 옵션계약). PO 기준', 'p.8, 17'],
  ['회선필수', '회선 가입이 전제되는지 여부(Y/N). 분류 레벨이 아니라 속성', 'p.17, 18'],
  ['제공주체', '자사, 타사, 제휴사 등 서비스를 제공하는 주체. 속성', 'p.17, 18'],
  ['Swing', '현행 시스템으로 보임(추정). 상품관계·Rule 기준의 원천으로 언급됨', 'p.9, 10'],
];
$('glossCount').textContent = GLOSS.length;
$('gloss').innerHTML = GLOSS.map(r => `<tr><td class="es-nw"><b>${r[0]}</b></td><td>${r[1]}</td><td class="es-nw">${r[2]}</td></tr>`).join('');

// ── Policy 탭 ─────────────────────────────────────
const POL = {
  'ⓐ 가격': { d: '상품의 가격정보, 청구방식, 매출관리를 정의. 청구/납부방식은 Product Offering 단위로 정함.', src: 'p.7',
    cells: [['① 기본납부금액', ['정액(금액·차감요율)', '종량(요율·기본료·한도)', '정률 / 혼합형 / 비과금', '판매가(일시불)']], ['② 추가납부금액', ['위약금(약정·정액·정률)', '보증금', '임대 변상금·자기소유전환금']], ['③ 청구/납부방식', ['방식: 일시불·정기·분납', '주기: 월·연·일', '납부: 선불·후불·당월']], ['④ 요금계산조건', ['정지·철회/취소 시 과금', '자동납부 할인', '계산방식·기산일·할인우선순위']], ['⑤ 분할납부정보', ['분납 개월·일·주수', '이자']], ['⑥ 충전정보', ['정액(충전량·금액)', '종량(요율)']], ['⑦ 보증방식', ['보증금', '보증보험']], ['⑧ 관리정보(청구·매출·회계)', ['매출·청구·청구서 코드', '부가세·대손·가산금', '수납 우선순위']]],
    key: '청구·매출·회계 항목이 매핑되어 전표·계정까지 연결됨. 옵션상품은 메인상품의 청구/납부방식을 승계함.' },
  'ⓑ 계약': { d: '상품을 구매할 때 체결하는 계약의 형태를 정의.', src: 'p.8',
    cells: [['계약유형', ['기본형(단독 메인계약)', '부가형(종속 옵션계약)', '예: 표준요금제 / FLO앤데이터']], ['제공유형', ['상품: 판매·임대·가입(구독)', '일시불·구매·소유형', 'MP: 기본제공·임대·소유형']], ['계약기간', ['계약기간(가입기간)', '연장정보(연장횟수·연장기간)', '만기 시 만기해지 처리']], ['계약상태관리', ['사용중 · 정지', '해지예약 · 해지']], ['수집정보', ['계약 / Spec / Item 기준', '계약 시 필수 수집 항목']], ['업무방식', ['가입 · 해지 · 적용', '수동 / 자동 / 일괄', '자동해지 후속업무 정의']]],
    key: '계약유형은 Product Offering 기준, 제공유형은 Product Spec 기준. 둘의 기준 단위가 다르다는 점을 기억할 것.' },
  'ⓒ 관계정보': { d: '① 상품과 마케팅프로그램 간의 혜택관계, ② 상품과 상품 간의 관계를 정의.', src: 'p.9',
    cells: [['상품 / 혜택 관계', ['혜택정보: 마케팅프로그램명(1개 이상)', '제공방식: 모두제공 / 선택제공', '상품기준 혜택 가입·적용 기간']], ['상품 간 관계', ['가입 시: 선가입 / 자동가입 상품', '해지 시: 선해지 / 자동해지 상품', 'Swing 상품관계·상품유형간관계 기준 준용']], ['선택제공 상세', ['선택가능 수', '선택가능 혜택 간 배타조건']], ['가입 / 해지 방식', ['수동 / 자동(조건) / 일괄', '업무방식의 가입·해지 방식과 Align']]],
    key: '프로모션프로그램도 요금프로그램처럼 전시·노출·선택제공으로 구성 가능.' },
  'ⓓ 가입': { d: '상품에 대한 가입·유지·해지 조건을 정의. 현재 Swing Rule 영역이며 기획자가 Config로 설정.', src: 'p.10',
    conds: ['채널', '회원', '이력', '구매횟수', '단말', '상품', '기간', '계약', '미납', '수집항목', '가입자수(선착순)', '그룹'],
    cells: [['당첨정책(프로모션)', ['당첨방법: 무조건 / 추첨, 당첨일·당첨자수', '당첨조건: 우선순위, 조건별 당첨자수']], ['업무방식', ['가입: 수동 / 자동 / 일괄', '해지: 수동 / 자동(+후처리 업무) / 일괄', '적용: 수동 / 자동 / 일괄']]],
    key: '조건 조합 규칙: 서로 다른 Level2 조건끼리는 AND, 동일 조건 안에서 3Level 값이 여러 개면 OR. 예: 0청년 요금제 가입 시 연령 18세 이하 체크.' },
  'ⓔ 적용': { d: '마케팅프로그램의 Product Spec 적용조건·방식. 마케팅프로그램에 한해 추가로 정의함.', src: 'p.4, p.8', cells: [], warn: true,
    key: '적용 Policy의 상세 항목은 첨부된 페이지에 없어 미확인. 원본 전체본에서 확인 필요.' },
};
const pt = $('ptabs'), pp = $('ppanel'), ks = Object.keys(POL);
pt.innerHTML = ks.map((k, i) => `<button role="tab" type="button" id="pt${i}" aria-selected="${i ? 'false' : 'true'}" data-k="${i}">${k}</button>`).join('');
const showP = i => {
  const p = POL[ks[i]];
  pt.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.k === i)));
  pp.innerHTML = `<p>${p.d}</p>`
    + (p.conds ? `<h3 style="margin-top:4px">가입 업무조건 ${p.conds.length}종(조건 만족 시 가입/해지/변경)</h3><div class="es-conds">${p.conds.map(c => `<span class="es-chip">${c}</span>`).join('')}</div>` : '')
    + (p.cells.length ? `<div class="es-grid">${p.cells.map(c => `<div class="es-cell"><h4>${c[0]}</h4><ul>${c[1].map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>` : '')
    + `<div class="es-key${p.warn ? ' w' : ''}">${p.key}</div><p class="es-src">원본 ${p.src}</p>`;
};
pt.addEventListener('click', e => { const b = e.target.closest('button'); if (b) showP(+b.dataset.k); });
pt.addEventListener('keydown', e => {
  const c = +document.activeElement.dataset.k; if (isNaN(c)) return;
  let n = e.key === 'ArrowRight' ? c + 1 : e.key === 'ArrowLeft' ? c - 1 : null; if (n === null) return;
  n = (n + ks.length) % ks.length; showP(n); $('pt' + n).focus();
});
showP(0);

// ── 관리정보 ──────────────────────────────────────
const MG = [['식별', ['상품 ID(자동 채번·가독성)', '상품명(중복 시 알림)']], ['운영상태(버전별)', ['기획·기획중단·검토·개발·검증·출시', '운영·운영중단·가입중단·퇴출']], ['분류·마케팅', ['상품 라인업', '마케팅 키워드(N개·중복 가능)', '상품유형 · 상품설명']], ['승인·버전·기간', ['기획자·승인자·승인일시·Comment', '상품 버전', '상품 운영기간']], ['고객 필수안내·수집', ['필수 수집 데이터', '필수 안내 내용(고객·판매조직)']], ['고객 알림', ['알림수단', '알림메시지(메시지·Callback)', '알림계획(업무·시점)']]];
$('mgrid').innerHTML = MG.map(c => `<div class="es-cell"><h4 style="color:var(--mgm)">${c[0]}</h4><ul>${c[1].map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('');

// ── 분류 체계 ─────────────────────────────────────
const LV = [['LV1', '상품 성격', '상품 / 마케팅프로그램', 'n-po'], ['LV2', '서비스 도메인', '이동전화 · 제휴 · 기기 · 범용 · 기술 · 인터넷 · TV · 전화 · 기업데이터 …', 'n-cps'], ['LV3', '서비스 유형', '요금제형 · 옵션형 · 로밍형 · 제휴/보험/클럽/플랫폼 · 인터넷 요금제_IP · TV요금제 POP …', 'n-mp'], ['LV4', 'Product Spec', 'LV3에 속하는 개별 Spec(계약기준 상속·오버라이드)', 'n-aps']];
$('lvbox').innerHTML = LV.map((l, i) => `<div style="display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;align-items:center;${i ? 'margin-top:10px' : ''}"><div class="es-node ${l[3]}">${l[0]}</div><div><b style="font-size:13px">${l[1]}</b><div class="es-muted">${l[2]}</div></div></div>`).join('');

const LV3 = [['이동전화', '요금제형 · 로밍형 · 옵션형', '계약유형(메인/옵션) · override(Cat.M1·M2M) = 속성'], ['제휴', '제휴연계 · 보험 · 클럽 · 플랫폼형', '회선필수=N · 제공주체 · 계약유형 = 속성'], ['기기', '(device 속성 기반)', '휴대폰/태블릿/IoT/Wearable · device 속성 확정 후'], ['범용', '앱서비스형 · 계약base 범용형', '제공주체 = 자사/타사'], ['인터넷', '인터넷 · 인터넷 부가', '계약유형 메인/옵션'], ['TV', 'TV요금제_IPTV · TV요금제_8VSB', '계약유형 메인/옵션'], ['마케팅프로그램', '프로그램 유형(요금제·고객·멤버십 …)', '구조: PO ▸ PS ▸ APS/CPS']];
$('lv3').innerHTML = LV3.map(r => `<tr><td class="es-nw"><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');

// ── 적용 예시 탐색기 ──────────────────────────────
const EX = [['5GX 플래티넘', '이동전화', '이동전화 요금제형', '이동전화 Product spec', '메인', 'Y', '자사'], ['LTE-M (원본 표기 LLTE-M)', '이동전화', '이동전화 요금제형', 'M2M Product spec', '메인', 'Y', '자사'], ['데이터 충전+13GB', '이동전화', '이동전화 base 옵션형', '데이터 Product spec', '옵션', 'Y', '자사'], ['컬러링', '제휴', '이동전화 base 제휴형', '컬러링 Product spec', '옵션', 'Y', '자사 + 제휴사(VAS)'], ['안심문자', '제휴', '이동전화 base 제휴형', '안심문자 Product spec', '옵션', 'Y', '자사 + 제휴사(VAS)'], ['아이폰16 AI클럽', '제휴', '클럽형', '클럽 Product spec', '메인/옵션', 'N', '자사 + 보험사 + SKP'], ['T우주 베스킨라빈스', '제휴', '플랫폼형', '제휴-플랫폼-쿠폰 Product spec', '메인/옵션', 'N', '제휴사(다수)'], ['baro 요금제', '이동전화', '로밍형', 'OB로밍서비스 Product spec', '메인/옵션', 'Y', '자사'], ['에이닷(자사)', '범용', '앱서비스형', '에이닷(자사) Product spec', '메인', 'Y', '자사'], ['에이닷(타사)', '범용', '앱서비스형', '에이닷(타사) Product spec', '메인', 'N', '타사'], ['법인실사용자 상품', '범용', '계약base형', '법인실사용자 Product spec', '메인', 'N', '자사']];
const tb = $('extb'), trail = $('trailbox');
tb.innerHTML = EX.map((r, i) => `<tr tabindex="0" data-i="${i}"><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td class="c">${r[4]}</td><td class="c">${r[5]}</td><td>${r[6]}</td></tr>`).join('');
const showE = i => {
  const r = EX[i];
  tb.querySelectorAll('tr').forEach(t => t.classList.toggle('on', +t.dataset.i === i));
  const msg = r[4] === '메인/옵션' ? '계약유형이 상품이 아니라 Product Spec/계약 속성으로 결정되는 케이스.'
    : r[5] === 'N' ? '회선 없이 가입 가능한 상품. 회선필수는 레벨이 아니라 속성으로 구분.'
    : '레벨 경로와 별개로 계약유형·회선필수·제공주체가 속성으로 붙음.';
  trail.innerHTML = `<b style="font-size:15px">${esc(r[0])}</b>
    <div class="es-trail"><span class="lv"><i>LV1</i>상품</span><span class="ar">▸</span><span class="lv"><i>LV2</i>${esc(r[1])}</span><span class="ar">▸</span><span class="lv"><i>LV3</i>${esc(r[2])}</span><span class="ar">▸</span><span class="lv"><i>LV4</i>${esc(r[3])}</span></div>
    <div><span class="es-chip">계약유형 ${esc(r[4])}</span><span class="es-chip mgm">회선필수 ${esc(r[5])}</span><span class="es-chip cps">제공주체 ${esc(r[6])}</span></div>
    <p class="es-muted" style="margin:8px 0 0">${msg}</p>`;
};
tb.addEventListener('click', e => { const t = e.target.closest('tr'); if (t) showE(+t.dataset.i); });
tb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const t = e.target.closest('tr'); if (t) { e.preventDefault(); showE(+t.dataset.i); } } });
showE(3);

// ── 헷갈리는 기준 ─────────────────────────────────
const FAQ = [['계약유형과 제공유형은 어디에 붙나?', '계약유형(메인/옵션)은 PO 기준, 제공유형(판매·임대·가입 등)은 PS 기준', 'p.8'], ['청구/납부방식은 어느 단위에서 정하나?', 'PO 단위. 옵션상품은 메인상품의 청구·납부방식을 승계', 'p.7'], ['APS만으로 PO를 만들 수 있나?', '가능. 이동전화 요금제가 대표적인 APS 단독 PO', 'p.5, 12'], ['MP가 특정 PO에 안 묶여 있으면 선택혜택은 어떻게 관리하나?', 'MP 하나에서 혜택을 구성할 때도 Delivery형태로 선택 정책을 관리', 'p.6'], ['가입 조건이 여러 개면 AND인가 OR인가?', '서로 다른 조건(Level2) 간은 AND, 같은 조건 안의 3Level 값 복수는 OR', 'p.10'], ['LV3는 누가 정하나?', '기획자가 고른 Product Spec에 따라 자동 분류(상향식). 복합이면 대표 Spec으로 귀속', 'p.16'], ['상품 유형이 바뀌면 ID도 바꾸나?', '바꾸지 않음. 변경은 속성으로 관리하고, 퇴출 ID도 재사용하지 않음', 'p.20']];
$('faqCount').textContent = FAQ.length;
$('faq').innerHTML = FAQ.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td class="es-nw">${r[2]}</td></tr>`).join('');

// ── 원본 확인 필요 ────────────────────────────────
const OPEN = [['p.6', '"PS 단독 기획 불가 · PO 또는 PS 단위로 기획" 문구가 앞뒤로 모순됨', '"PO 또는 MP 단위로 기획"의 오기인지 확인(추정)'], ['p.18', '상품 예시 "LLTE-M"', 'LTE-M 오기로 보임. 확인 필요'], ['p.17 vs p.18', 'LV3 명칭 불일치: "옵션형" vs "이동전화 base 옵션형", "요금제형" vs "이동전화 요금제형", "계약base 범용형" vs "계약base형"', 'p.18이 AS-IS 명칭인지, 개선안 적용 후 명칭인지 확인'], ['p.17 vs p.18', '컬러링·안심문자의 LV3 "이동전화 base 제휴형"이 p.17 제휴 LV3 목록(제휴연계·보험·클럽·플랫폼형)에 없음', '개선안에서 어느 LV3로 매핑되는지 확인'], ['p.15 vs p.17', '마케팅프로그램이 p.15에서는 LV1, p.17에서는 LV2 행으로 등장. LV2 중 기술·전화·기업데이터는 p.17 표에 없음', 'MP의 레벨 위치와 누락 도메인의 LV3 정의 확인'], ['p.15 vs p.17', 'TV LV3: p.15 "TV요금제 POP" vs p.17 "TV요금제_IPTV · TV요금제_8VSB"', '최종 명칭 확인'], ['p.12, 13', 'ID 접두어 NA, APS, OC, DC, PR 혼재. p.13에서 PO와 APS가 같은 ID(PR00000589)', '현행 ID인지 TO-BE 채번 결과인지, PO와 PS가 ID 체계를 공유하는지 확인'], ['p.1, 3, 14, 19', '첨부되지 않은 페이지', 'EPC 정의, AS-IS 분류, PO/Spec 코드 구조 내용 확인']];
$('opentb').innerHTML = OPEN.map(r => `<tr><td class="es-nw"><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');

// ── 퀴즈 ──────────────────────────────────────────
const QS = [
  ['PO/MP를 구성하는 세 요소로 맞는 것은?', ['Product Spec + Policy + 관리정보', 'Product Spec + 분류체계 + 채번', 'APS + CPS + Delivery형태'], 0, 'PO/MP = Product Spec + Policy(업무정책) + 관리정보 (p.4)'],
  ['APS 하나만으로 PO를 구성할 수 있나?', ['불가능, 항상 CPS가 필요', '가능', 'MP일 때만 가능'], 1, 'APS는 단독으로 PO를 구성할 수 있음. 예: 5GX 플래티넘 (p.5, 12)'],
  ['계약유형(메인/옵션)의 기준 단위는?', ['Product Spec', 'Product Offering', 'LV3'], 1, '계약유형은 PO 기준, 제공유형은 PS 기준 (p.8)'],
  ['옵션상품의 청구/납부방식은?', ['옵션상품이 별도로 정의', '메인상품의 방식을 승계', '항상 일시불'], 1, '옵션상품은 메인상품의 청구·납부방식을 승계 (p.7)'],
  ['0히어로 할인제도에서 선택가능수 최대 1·최소 1의 의미는?', ['추가혜택을 안 골라도 됨', '추가혜택 3개 중 정확히 1개를 골라야 함', '3개 모두 제공'], 1, '최소 1이므로 반드시 고르고, 최대 1이므로 1개만 받음 (p.6)'],
  ['가입조건에서 "채널" 조건과 "회원" 조건을 함께 걸면?', ['AND', 'OR', '우선순위 높은 쪽만 적용'], 0, '서로 다른 Level2 간은 AND. 동일 조건의 3Level 복수 값은 OR (p.10)'],
  ['LV3는 어떻게 정해지나?', ['기획자가 직접 입력', '사용한 Product Spec에 따라 자동 분류', '채번 시 랜덤 배정'], 1, 'Spec → LV3 자동분류, 상향식 (p.16)'],
  ['복합으로 N개 Spec을 고른 PO의 분류는?', ['N개 유형에 중복 분류', '대표 Spec을 지정해 단일 유형에 귀속', '분류하지 않음'], 1, '복합 → 대표 Spec 귀속 (p.16)'],
  ['개선 분류체계에서 "회선필수"는 무엇으로 관리하나?', ['LV2', 'LV3', '레벨이 아닌 속성'], 2, '한 레벨 = 한 분류 축. 계약유형·회선필수·제공주체 등은 속성 (p.17)'],
  ['판매중지된 상품의 ID는?', ['회수 후 신규 상품에 재사용', '재사용하지 않음', '유형 변경 시 새 ID로 교체'], 1, '재사용 금지. 유형 재분류 등에도 ID는 불변 (p.20)'],
];
$('quizCount').textContent = QS.length;
const qb = $('qbox'), sc = $('score');
let ans = {};
const renderQ = () => {
  ans = {};
  qb.innerHTML = QS.map((q, i) => `<div class="es-q" data-q="${i}"><p>${i + 1}. ${q[0]}</p><div class="opts">${q[1].map((o, j) => `<button type="button" data-o="${j}">${o}</button>`).join('')}</div><div class="fb">${q[3]}</div></div>`).join('');
  sc.textContent = '';
};
qb.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const box = b.closest('.es-q'), i = +box.dataset.q; if (i in ans) return;
  const j = +b.dataset.o; ans[i] = j === QS[i][2];
  box.classList.add('done');
  box.querySelectorAll('button').forEach(x => { if (+x.dataset.o === QS[i][2]) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
  const n = Object.keys(ans).length, r = Object.values(ans).filter(Boolean).length;
  sc.textContent = `${n}문항 중 ${r}문항 정답` + (n === QS.length ? (r === QS.length ? ' · 모두 맞혔습니다' : ' · 틀린 문항의 해설과 원본 페이지를 다시 보세요') : '');
});
$('qreset').addEventListener('click', renderQ);
renderQ();

// ── 읽음 표시(이 브라우저에만 저장) ───────────────
const READ_KEY = 'epc-study-read';
let read = {};
try { read = JSON.parse(localStorage.getItem(READ_KEY) || '{}'); } catch (e) { /* 저장소 사용 불가 */ }
const mark = () => document.querySelectorAll('#esToc a').forEach(a => a.classList.toggle('done', !!read[a.dataset.n]));
document.querySelectorAll('[data-read]').forEach(c => {
  c.checked = !!read[c.dataset.read];
  c.addEventListener('change', () => {
    read[c.dataset.read] = c.checked;
    try { localStorage.setItem(READ_KEY, JSON.stringify(read)); } catch (e) { /* 저장소 사용 불가 */ }
    mark();
  });
});
mark();
