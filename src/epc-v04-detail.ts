// @ts-nocheck
// EPC 상품 관리 v0.4 상세 (epc-v04.html?epc=EPC 상품ID)
// 12-05 BSS EPC 조회 SB(피그마 'BSS EPC 화면, TOBE BO EPC 조회') 반영 + 같은 날 피드백 반영:
//  - 상품 상세정보 영역의 표는 모두 같은 격자(세로선 포함) · 속성 칸 176px 고정 · 같은 탭 안에서는 같은 단 수(가입 4단, 관계 · 가격 · ITEM 3단)로 열 폭을 맞춘다
//  - 레이아웃 · 표는 결제관리 v0.4 상세(payment-pg6-detail.html 등)와 같은 마크업을 쓴다: .ph · .tabs · .sec/.sec-h · .ft(항목 표) · .tbl(목록 표) · .foot
//  - 연결된 전시 상품: 이 EPC 상품을 연결한 전시 목록 + 대표 전시 상품 지정(EPC 상품별 1개). 첨부 시안('연결된 전시 상품') 기준
//  - 상품 상세정보 탭: 관리정보 / Product spec / 가입 Policy / 계약 Policy / 관계 Policy / 가격 Policy (하위 영역 · 다단 표, 12-05 아코디언 제거)
//  - 상단 오른쪽 [상품 전시 만들기]: 상품 전시 관리 등록(12-15부터 v0.4.1 product-v041.html?view=new&po=PO ID)으로 이동하고, 이 EPC 상품을 연결 상품으로 넣어 연다
//  - EPC 상품 데이터(src/data/epc-products.json · epc-codes.json)에 없는 값(Line up · 마케팅 키워드 · 담당자 · 영문명 · 정책 표 대부분)은 SB 구성을 보여 주기 위한 샘플이거나 '-'다
//  - 구매하기 버튼(SB 1-2)은 FO 가입 화면 이동이라 BO에서는 뺐다. 페이지 제목은 11-23 결정대로 'EPC 상품 상세'
// 12-07 레퍼런스(ref/product-admin-prototype-v4-B.html, EPC 상품 상세 BO-SHP-ETC-PG011) 기능 반영. 스타일은 v0.4 그대로 둔다:
//  - 상품 기본정보: 레퍼런스 항목 구성(EPC 상품 ID · 버전 · EPC 상품명(국문/영문) · 노출 상품명 · PO ID · 출시일 · LV2/LV3 · EPC 상태 · 판매 상태 ·
//    Line up · 판매방식 · 마케팅 키워드 · 전시정보 · 회사 · 노출채널 · 상품 설명 · 이미지 · 안내 템플릿 · 담당자 · 최종 등록(수정) 일시)
//  - 기본정보 수정: 노출 상품명 설정(EPC 상품명 사용 / 공통 노출 상품명 설정 / 채널별 노출 상품명 설정) + 노출 ON/OFF(EPC 상품명 · 영문 · 노출 상품명 설정 · 노출 상품명 행 · 상품 설명만. 12-08 확인). EPC 원천값은 바뀌지 않는다.
//    항목 값의 BO 수정(입력)은 노출 상품명만 둔다. EPC 버전 정책 v0.1대로 버전 단위 저장 · 승계 · 'EPC 변경 확인 필요'를 그대로 따른다
//  - 가격 정책(이동전화 요금제형만): 기본가 · 선택 추가금 · 공제항목 미노출(ON = 정상가 노출, OFF 기본 = 공제항목을 뺀 납부 예정 금액 노출) · 공제항목 변경 일시.
//    v0.2까지의 '공제항목 반영'(가격 Policy 탭의 BO 설정)과 ON/OFF 의미가 반대라 저장 키를 따로 쓴다(nova-epc-v04-dedhide)
//  - 상품 상세정보 탭(관리정보 · Product spec · 각 Policy)은 EPC 원천값 조회만 한다. 영역별 [수정] 버튼을 없앴다
//  - 연결된 전시 상품 · 대표 전시 지정은 그대로 둔다
//  - 12-08 수정 방식: 영역별 [수정] 대신 상세 하단 [수정] 하나. 누르면 상품 기본정보 · 가격 정책 · 연결된 전시 상품(대표 지정)만 수정 가능해지고 하단 [취소] [저장]으로 한 번에 처리. 그 밖의 영역은 항상 읽기 전용
//  - 상품 기본정보 머리줄 버전 선택 옆 [AS-IS / TO-BE N]: 고른 버전에서 EPC 원천값과 BO 적용값이 다른 항목을 팝업으로 비교(노출 상품명 · 항목 노출 · EPC 변경 확인 필요 · 공제항목 미노출)
import { epcOf, selPS, EPC_ALL } from "./data/epc";
import { poTpls, tplBy, nowStamp, ONCE } from "./display-data";
import { methodLabel, status } from "./display-rules";
import { epcRow } from "./epc-export";
import { esc, dispsOf, dispCountHtml, openDispModal, openModal, chsOf, CH_ID, boLoad, boSave, boState, NM_CHS, enName } from "./epc-v04-shared";
// 12-15 판매 중단 · 퇴출 예정 : 상단 띠배너 · 기본정보 '판매 중단 예정' 행 · ITEM 배지. 가입 불가면 [수정] · [상품 전시 만들기] · [EPC 상품명 사용으로 복원]을 막는다
import { stopOf, joinBlocked, psStops, dLabel } from "./data/epc";
import { stopBdg, stopBnr, stopLine, STOP_RULE } from "./epc-stop";

export function initDetail({ EPC_ID, PAGE_FILE }) {
  const $ = s => document.querySelector(s);
  const won = n => Number(n).toLocaleString('ko-KR');
  const USER = '박재성';
  const HKEY = 'nova-epc-v04-dedhide'; // 공제항목 미노출 { [EPC 상품ID]: { on, at, by } }
  const RKEY = 'nova-epc-v04-rep';     // 대표 전시 상품 { [EPC 상품ID]: { id, at, by } }
  const TONE = { 운영: 'ok', 출시: 'ac', 검증: 'ac', 가입중단: 'warn', 퇴출: 'gray' };
  const badge = (t, tone = TONE[t] ?? '') => `<span class="bdg ${tone}">${esc(t)}</span>`;
  const crumb = a => `<nav class="crumb" aria-label="현재 위치">${['홈', '상품 관리', ...a].map((c, i, all) => i === all.length - 1 ? `<b>${esc(c)}</b>` : esc(c)).join('<span aria-hidden="true">›</span>')}</nav>`;
  const val = v => v == null || v === '' ? '-' : esc(v);
  // 12-05: 화면의 버전 표기는 앞의 v를 뺀다(v1.2 → 1.2). 저장 키 · 비교는 EPC 값(v1.2) 그대로 쓴다
  const fv = v => String(v ?? '').replace(/^v/i, '');
  const ld = k => { try { return JSON.parse(sessionStorage.getItem(k)) || {}; } catch { return {}; } };
  const sv = (k, o) => { try { sessionStorage.setItem(k, JSON.stringify(o)); } catch { /* 저장 실패해도 화면은 동작 */ } };

  const DEDH = ld(HKEY), REP = ld(RKEY);
  const p = EPC_ALL.find(x => x.epc === EPC_ID);
  // BO 설정(EPC 버전 정책 v0.1): EPC 상품ID + 버전 단위. 지금 버전은 열 때 이전 버전 설정을 승계한다(boState)
  const BO = boLoad();
  if (p) boState(p, BO);
  const emptySt = () => ({ off: {}, ov: {}, chk: {}, log: [] });
  const stOf = ver => (BO[p.epc] && BO[p.epc][ver]) || emptySt();
  /** 지금 버전의 저장 위치(없으면 만든다) */
  const stCur = () => { const all = BO[p.epc] = BO[p.epc] || {}; return all[p.ver] = all[p.ver] || emptySt(); };
  const isPlan = () => p.lv3 === '이동전화 요금제형';   // 레퍼런스와 같이 가격 정책 영역은 이동전화 요금제형만

  // ---------- 화면 상태 ----------
  const TABS = [['detail', '상품상세'], ['hist', '변경이력조회']];
  let TAB = new URLSearchParams(location.search).get('tab') === 'hist' ? 'hist' : 'detail';
  const DTABS = [['mng', '관리정보'], ['spec', 'Product spec'], ['join', '가입 Policy'], ['cont', '계약 Policy'], ['rel', '관계 Policy'], ['price', '가격 Policy']];
  let DTAB = 'mng';
  let VIEWVER = p ? p.ver : '';  // 버전 선택: 이전 버전은 그 버전의 BO 설정을 읽기 전용으로 본다(정책 §7)
  const isCurVer = () => VIEWVER === p.ver;
  let EDIT = null;      // 12-08: 하단 [수정]을 누르면 'page'. 상품 기본정보 · 가격 정책 · 연결된 전시 상품이 함께 편집 상태가 된다
  let DRAFT = null;     // 편집 중인 값(저장 전) { mode, ov, chk, touched, ded, rep }
  let PAGE = 1; const PER = 10;

  // ---------- 노출 상품명 (레퍼런스 nameRows) ----------
  const NM_MODES = [['as', 'EPC 상품명 사용'], ['all', '공통 노출 상품명 설정'], ['ch', '채널별 노출 상품명 설정']];
  const NM_HINT = { as: 'EPC 상품명을 그대로 노출함', all: '입력한 노출 상품명을 모든 채널에 같게 노출함', ch: '채널마다 노출 상품명을 다르게 정함. 비워 두면 EPC 상품명으로 노출함' };
  const modeLabel = m => (NM_MODES.find(x => x[0] === m) || NM_MODES[0])[1];
  const SRC = () => ({ n: p.name, en: enName(p) });
  const srcOf = f => { const v = SRC()[f]; return v === '-' ? '' : v; };
  const nmKey = (scope, f) => `nm.${scope}.${f}`;
  const nmLabel = k => { const [, scope, f] = k.split('.'); return `노출 상품명${f === 'en' ? ' (영문)' : ''} · ${scope === 'all' ? '공통' : scope}`; };
  const nmState = () => !!EDIT ? DRAFT : stOf(VIEWVER);
  const modeOf = s => s.mode || s.nmMode || 'as';
  /** 노출 상품명 칸. 편집 중: 입력칸(확인 필요 항목은 이전 BO 수정값을 채움). 그 밖: BO 수정값 + 배지, 확인 필요면 새 EPC 값 + 배지 */
  function nmCell(scope, f) {
    const k = nmKey(scope, f), org = srcOf(f), s = nmState(), o = s.ov[k], ck = s.chk && s.chk[k];
    const what = `${f === 'en' ? '영문 ' : ''}노출 상품명${scope === 'all' ? '' : ` (${scope})`}`;
    if (!!EDIT) {
      const v = o ? o.v : (ck && !DRAFT.touched[k]) ? ck.v : org;
      return `<span class="ied"><input class="inp" data-nm="${esc(k)}" value="${esc(v)}" placeholder="${esc(org || '-')}" maxlength="60" aria-label="${esc(what)}">${o ? `<button type="button" class="btn sm" data-a="nmReset" data-k="${esc(k)}" title="EPC 값: ${esc(org || '-')}">EPC 값으로</button>` : ''}</span>${ck ? `<span class="itag chk" title="이전 BO 수정값: ${esc(ck.v)} / 저장 당시 EPC 값: ${esc(ck.base || '-')}">EPC 변경 확인 필요</span>` : ''}`;
    }
    if (ck) return `${val(org)}<span class="itag chk" title="BO 수정값: ${esc(ck.v)} / 저장 당시 EPC 값: ${esc(ck.base || '-')}">EPC 변경 확인 필요</span>`;
    if (o) return `<span class="ival-mod">${esc(o.v)}</span><span class="itag mod" title="EPC 값: ${esc(org || '-')}">BO 수정</span>`;
    return scope === 'all' ? val(org) : `<span class="dim-t">${val(org)}</span>`;
  }
  /** 기본정보 표에 끼우는 노출 상품명 행 */
  function nameRows() {
    const md = modeOf(nmState()), ed = !!EDIT, rows = [];
    const modeHtml = ed
      ? `<span class="p5-line ev-nmmode" role="radiogroup" aria-label="노출 상품명 설정">${NM_MODES.map(([k, l]) => `<label class="ck"><input type="radio" name="nmMode" value="${k}" data-a="nmMode" ${md === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</span><span class="dim-t ev-nmhint">${NM_HINT[md]}. EPC 원천값은 바뀌지 않음</span>`
      : `${esc(modeLabel(md))} <span class="dim-t">${NM_HINT[md]}</span>`;
    rows.push(['nm.mode', '노출 상품명 설정', '', { html: modeHtml, full: true }]);
    if (md === 'as') rows.push(['nm.n', '노출 상품명', '', { html: val(srcOf('n')) }], ['nm.en', '노출 상품명 (영문)', '', { html: val(srcOf('en')) }]);
    else if (md === 'all') rows.push(['nm.n', '노출 상품명', '', { html: nmCell('all', 'n') }], ['nm.en', '노출 상품명 (영문)', '', { html: nmCell('all', 'en') }]);
    else {
      const mx = `<div class="tw ev-nmx"><table class="tbl"><colgroup><col class="ev-nmx-k">${'<col>'.repeat(NM_CHS.length)}</colgroup><thead><tr><th></th>${NM_CHS.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>
        ${[['n', '국문'], ['en', '영문']].map(([f, l]) => `<tr><th scope="row">${l}</th>${NM_CHS.map(c => `<td class="l">${nmCell(c, f)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        ${ed ? '<div class="ev-nmx-a"><button type="button" class="btn sm" data-a="nmCopy">통합 APP 값을 모든 채널에 복사</button></div>' : ''}`;
      rows.push(['nm.ch', '노출 상품명 (채널별)', '', { html: mx, full: true }]);
    }
    return rows;
  }

  // 12-08: 영역별 [수정]을 없애고 상세 하단 [수정] 하나로 편집 모드에 들어간다. 편집 대상은 상품 기본정보(노출 상품명) · 가격 정책(공제항목 미노출) · 연결된 전시 상품(대표 전시 지정)뿐이고
  //  나머지 영역은 계속 읽기 전용이다. 이전 버전 조회 중에는 [수정]이 없다
  const edArea = () => EDIT ? ' ev-edit' : '';

  // 결제관리 상세와 같은 섹션 · 항목 표(.ft)
  const sec = (t, body, right = '', cls = '') => `<section class="sec ${cls}"><div class="sec-h"><h3>${t}</h3>${right ? `<span class="sec-r">${right}</span>` : ''}</div>${body}</section>`;
  const sub = (t, body, right = '') => `<div class="ev-sub"><div class="ev-sub-h"><h4>${t}</h4>${right ? `<span class="sec-r">${right}</span>` : ''}</div>${body}</div>`;
  // 12-08: 상품 기본정보 항목 노출 ON/OFF 토글은 쓰지 않음(전부 제거)
  /** 2열 항목 표. it = [키, 항목명, 값, { html, full }] */
  function ft(items) {
    const rows = []; let row = [];
    items.forEach(it => { const o = it[3] || {};
      if (o.full) { if (row.length) { rows.push(row); row = []; } rows.push([it]); return; }
      row.push(it); if (row.length === 2) { rows.push(row); row = []; } });
    if (row.length) rows.push(row);
    const pair = ([, label, v, o = {}], span) => `<th>${esc(label)}</th><td${span ? ' colspan="3"' : ''}>${o.html ?? val(v)}</td>`;
    return `<table class="ft"><colgroup><col class="k"><col><col class="k"><col></colgroup><tbody>${rows.map(r => `<tr>${r.map(it => pair(it, (it[3] || {}).full || r.length === 1)).join('')}</tr>`).join('')}</tbody></table>`;
  }
  /**
   * 다단 표(SB Level 1~3 · 구성요소 표, 읽기 전용)를 결제관리 목록 표(.tbl) 모양으로 그린다. rows = [{ k, p: [경로 라벨…], v: [값…] }]
   * 같은 앞 경로는 rowspan으로 묶고, 경로가 짧은 행은 마지막 라벨이 남은 칸을 채운다
   */
  function mtbl({ head, depth, cols, rows }) {
    const D = depth || Math.max(...rows.map(r => r.p.length));
    const same = (a, b, d) => a.p.length > d && b.p.length > d && a.p.slice(0, d + 1).join('\u0001') === b.p.slice(0, d + 1).join('\u0001');
    const body = rows.map((r, i) => {
      const tds = r.v.map(v => `<td>${val(v)}</td>`).join('');
      const cells = r.p.map((lab, d) => {
        if (i > 0 && same(r, rows[i - 1], d)) return '';
        let n = 1; while (rows[i + n] && same(r, rows[i + n], d)) n++;
        const cs = d === r.p.length - 1 ? D - d : 1;
        return `<th scope="row"${n > 1 ? ` rowspan="${n}"` : ''}${cs > 1 ? ` colspan="${cs}"` : ''}>${esc(lab)}</th>`;
      }).join('');
      return `<tr>${cells}${tds}</tr>`;
    }).join('');
    const hd = Array.isArray(head)
      ? head.map((h, i) => `<th${i === head.length - 1 && D > head.length ? ` colspan="${D - head.length + 1}"` : ''}>${esc(h)}</th>`).join('')
      : `<th colspan="${D}">${esc(head)}</th>`;
    const cg = `<colgroup>${'<col class="c-k">'.repeat(D)}${'<col>'.repeat(cols.length)}</colgroup>`;
    return `<div class="tw"><table class="tbl mtbl">${cg}<thead><tr>${hd}${cols.map(c => `<th>${esc(c).replace(/\n/g, '<br>')}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
  }
  // 12-05: 아코디언(접고 펴기)을 없앴다. 예전 아코디언 자리는 항상 펼친 하위 영역(제목)으로 그린다. 12-07: [수정] 없음(읽기 전용)
  const acc = (id, title, body) => sub(esc(title), body);
  const L = (...a) => a;
  const R = (k, path, ...v) => ({ k, p: path, v });

  // ---------- EPC 값(샘플 포함) ----------
  function info() {
    const r = epcRow(p), x = epcOf(p), once = ONCE.has(p.type);
    const rel = r.at.slice(0, 10).replace(/\./g, '-');            // 출시일: 최종등록일시의 날짜(샘플)
    const minor = Number((p.ver.match(/\.(\d+)/) || [0, 0])[1]);
    const day = (s, n) => { const d = new Date(s); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    const vers = Array.from({ length: minor + 1 }, (_, i) => ({ v: `v1.${i}`, from: day(rel, -(minor - i) * 45) }));
    vers.forEach((v, i) => v.to = vers[i + 1] ? day(vers[i + 1].from, -1) : '');
    return { r, x, once, rel, vers, chs: chsOf(p), add: selPS(p).flatMap(s => s.cands.map(c => c.add)),
      family: once ? p.name.replace(/\s\d+(GB|TB|mm)\b.*$/, '') : p.name,
      lineupId: `LU${p.epc.padStart(8, '0')}`, keywords: x.lv3 ? `#${x.lv2}, #${x.lv3.replace(/형$/, '')}` : `#${x.lv2}`,
      company: x.provider === '자사' ? 'SKT' : (x.provider || '-'), manager: '홍길동' };
  }

  // ---------- 상품 기본정보 (레퍼런스 항목 구성) ----------
  function basicSec(I) {
    const { x } = I;
    const verSel = `<select class="sel ev-ver" data-a="ver" aria-label="버전 선택">${I.vers.slice().reverse().map(v => `<option value="${v.v}" ${v.v === VIEWVER ? 'selected' : ''}>${fv(v.v)}(${v.from} ~ ${v.to})${v.v === p.ver ? ' · 현재' : ''}</option>`).join('')}</select>`;
    const tpls = poTpls(p).map(id => tplBy(id)).filter(Boolean);
    const img = (p.img || [])[0];
    return sec(`상품 기본정보${EDIT ? ' <span class="ev-edtag">수정 중</span>' : ''}`, ft([
      ['b.id', 'EPC 상품 ID', p.epc, { html: `<span class="mid">${esc(p.epc)}</span>` }],
      ['b.ver', '버전', p.ver, { html: `${esc(fv(p.ver))} <button type="button" class="btn sm ev-inl" data-a="verHist">버전 이력</button>` }],
      ['b.name', 'EPC 상품명', p.name],
      ['b.en', 'EPC 상품명 (영문)', enName(p)],
      ...nameRows(),
      ['b.po', 'PO ID', p.id],
      ['b.rel', '출시일', I.rel],
      // 12-08 상품분류체계: LV1 추가. LV3가 없는 마케팅 프로그램은 '해당 없음'
      //  Product Spec 유형 = Spec이 가진 LV2/LV3 유형 코드 1개(P.O는 하위 Spec 유형을 상속). 하위 Spec 유형이 2개 이상이면 복합 상품이고 대표 유형을 둔다(EPC 원천값, 읽기 전용)
      ['b.lv1', '상품유형(LV1)', x.lv1],
      ['b.lv2', '상품유형(LV2)', x.lv2],
      ['b.lv3', '상품유형(LV3)', x.lv3, { html: x.lv3 ? esc(x.lv3) : '<span class="ev-na">해당 없음</span>' }],
      ['b.specType', 'Product Spec 유형', '', { html: x.lv3 ? (x.specTypes.length > 1 ? x.specTypes.map(esc).join(', ') : esc(x.specType)) : `${esc(p.mktSpec || '-')} <span class="dim-t">(마케팅 프로그램 공통 Spec 세트)</span>` }],
      ['b.multi', '복합 상품', x.specTypes.length > 1 ? `Y (하위 Spec 유형 ${x.specTypes.length}개)` : 'N'],
      ['b.rep', '대표 유형', x.rep || '-'],
      ['b.st', 'EPC 상태', p.st, { html: badge(p.st) }],
      ['b.sale', '판매 상태', p.sale],
      // 12-15 판매 중단 · 퇴출 예정(EPC 원천값, 읽기 전용). PO 예정 + 하위 PS 예정을 한 행에
      ['b.stop', '판매 중단 예정', '', { full: true, html: stopCell() }],
      ['b.luId', 'Line up ID', I.lineupId],
      ['b.luName', 'Line up 명', I.family],
      ['b.saleWay', '판매방식', I.once ? '판매' : '계약'],
      ['b.kw', '마케팅 키워드', I.keywords],
      ['b.disp', '전시정보', '', { html: dispCountHtml(p) }],
      ['b.co', '회사', I.company],
      ['b.chId', '노출채널 ID', I.chs.map(c => CH_ID[c] || c).join(', ')],
      ['b.chName', '노출채널명', I.chs.join(', ')],
      ['b.desc', '상품 설명', p.desc, { full: true }],
      ['b.img', '이미지', '', { full: true, html: img ? `<span class="ev-img"><span class="ev-img-box" aria-hidden="true">IMG</span><span><b>EPC 상품 대표 이미지</b><span class="dim-t">업로드 된 파일명 : ${esc(img)}</span></span></span>` : '-' }],
      ['b.tpl', '안내 템플릿', tpls.map(t => t.n).join(', '), { full: true }],
      ['b.mgr', '담당자', I.manager],
      ['b.at', '최종 등록(수정) 일시', I.r.at],
    ]), `${verSel}${diffBtn()}`, edArea());
  }

  // ---------- EPC · BO 비교 (AS-IS / TO-BE) ----------
  // 12-07: 고른 버전에서 BO 설정이 EPC 원천값과 다른 항목을 모아 팝업으로 보여 준다(AS-IS = EPC 원천값, TO-BE = BO 적용값)
  function diffRows() {
    const st = stOf(VIEWVER), md = modeOf(st), rows = [];
    if (md !== 'as') rows.push(['노출 상품명', '노출 상품명 설정', modeLabel('as'), modeLabel(md)]);
    Object.entries(st.ov || {}).forEach(([k, o]) => { if (!k.startsWith('nm.')) return; const sc = k.split('.')[1];
      if (md === 'as' || (md === 'all') !== (sc === 'all')) return;   // 지금 설정 방식에 쓰이는 값만
      rows.push(['노출 상품명', nmLabel(k), srcOf(k.split('.').pop()) || '-', o.v]); });
    Object.entries(st.chk || {}).forEach(([k, ck]) => rows.push(['EPC 변경 확인 필요', nmLabel(k), `${srcOf(k.split('.').pop()) || '-'} (새 EPC 값)`, `${ck.v} (적용 보류)`]));
    if (isCurVer() && isPlan() && (DEDH[p.epc] || {}).on) rows.push(['가격 정책', '공제항목 미노출', 'OFF · 공제항목을 뺀 납부 예정 금액 노출', 'ON · 정상가 노출']);
    return rows;
  }
  const diffBtn = () => { const n = diffRows().length;
    return `<button type="button" class="btn sm ev-diff" data-a="diff" ${!n || EDIT ? 'disabled' : ''} title="${n ? 'EPC 원천값과 BO 적용값이 다른 항목 보기' : 'EPC 원천값과 다른 항목이 없음'}">변경사항<b>${n}</b></button>`; };   // 12-08: 버튼명 AS-IS / TO-BE → 변경사항
  function openDiff() {
    // 12-08: 제목 '변경사항', 부제(버전 · 건수 · 최종 저장) · No. · 구분 열 제거, 팝업 높이 고정(.ev-mdl-diff)
    const rows = diffRows();
    openModal('변경사항', '',
      `<div class="ev-tw"><table class="ev-tbl ev-dtbl"><colgroup><col style="width:220px"><col><col></colgroup>
      <thead><tr><th class="l">항목</th><th class="l">AS-IS (EPC 원천값)</th><th class="l">TO-BE (BO 적용값)</th></tr></thead>
      <tbody>${rows.map(([, item, as, to]) => `<tr><td class="l">${esc(item)}</td><td class="l">${esc(as)}</td><td class="l ev-tobe">${esc(to)}</td></tr>`).join('')
      || '<tr><td colspan="3">EPC 원천값과 다른 항목이 없습니다.</td></tr>'}</tbody></table></div>`);
    document.getElementById('evMdl')?.classList.add('ev-mdl-diff');
  }

  // ---------- 가격 정책 (이동전화 요금제형) ----------
  function priceSec(I) {
    if (!isPlan()) return '';
    const d = DEDH[p.epc] || { on: false }, on = EDIT ? DRAFT.ded : !!d.on;
    const ded = `<span class="p5-line"><button type="button" class="tgl ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="공제항목 미노출" data-a="dedTgl" ${EDIT ? '' : 'disabled'}></button><b>${on ? 'ON' : 'OFF'}</b>
      <span class="dim-t">${on ? 'EPC Price policy의 정상가를 노출함' : '공제항목(할인)을 뺀 납부 예정 금액을 노출함'}</span></span>`;
    return sec(`가격 정책${EDIT ? ' <span class="ev-edtag">수정 중</span>' : ''}`, ft([
      ['pp.base', '기본가', `${won(p.base)}원`],
      ['pp.add', '선택 추가금', I.add.length ? `${won(Math.min(...I.add))}원 ~ ${won(Math.max(...I.add))}원` : '-'],
      ['pp.ded', '공제항목 미노출', '', { html: ded }],
      ['pp.dedAt', '공제항목 변경 일시', d.at ? `${d.at} · ${d.by}` : '-'],
    ]), '', edArea());
  }

  // ---------- 연결된 전시 상품 · 대표 전시 지정 ----------
  function dispSec() {
    // 12-08: 대표 지정 · 해제는 하단 [수정] 후에만 할 수 있고 [저장]해야 반영된다. 조회 중에는 대표 배지만 보인다
    const L0 = dispsOf(p), rep = EDIT ? DRAFT.rep : REP[p.epc], repD = rep && L0.find(d => d.id === rep.id), nChk = Object.keys(stOf(p.ver).chk || {}).length;
    const method = d => methodLabel(d).replace(/<[^>]+>/g, '');
    const rows = L0.map(d => { const [t, c] = status(d), on = repD && repD.id === d.id;
      return `<tr class="${on ? 'is-rep' : ''}"><td class="l"><a class="ev-dn" href="product-v041.html?id=${d.id}" target="_blank" rel="noopener">${esc(String(d.name || '').replace(/<br\s*\/?>/gi, ' ')) || '-'}</a><div class="dim-t">${String(d.id).padStart(6, '0')}</div></td>
        <td class="l">${(d.channels || []).map(esc).join('<br>') || '-'}</td><td>${esc(method(d))}</td><td><span class="ev-st ${c}">${t}</span></td>
        <td>${d.from ? `${esc(d.from)} ${esc(d.fromTime || '')}${d.noEnd || !d.to ? ' ~ 상시' : `<br>~ ${esc(d.to)} ${esc(d.toTime || '')}`}` : '상시'}</td>
        <td>${nChk ? `<span class="ev-st warn" title="EPC ${esc(fv(p.ver))} 반영으로 BO 수정값 ${nChk}건이 확인 필요">EPC 변경 확인 필요</span>` : `<span class="dim-t">${esc(fv(p.ver))} 기준</span>`}</td>
        <td>${EDIT ? (on ? `${badge('대표', 'ac')} <button type="button" class="btn sm" data-a="repOff">해제</button>` : `<button type="button" class="btn sm" data-a="repOn" data-id="${d.id}">대표로 지정</button>`) : (on ? badge('대표', 'ac') : '<span class="dim-t">-</span>')}</td></tr>`; }).join('');
    const repBox = `<div class="rep-box"><span class="rep-k">대표 전시 상품</span>${repD
      ? `<b>${esc(String(repD.name || '').replace(/<br\s*\/?>/gi, ' '))}</b><span class="dim-t">${String(repD.id).padStart(6, '0')}${rep.at ? ` · ${esc(rep.at)} ${esc(rep.by)} 지정` : ' · 저장 전'}</span>`
      : '<b class="rep-none">미지정</b>'}<span class="dim-t rep-h">연결된 전시 상품 중 EPC 상품별 1개를 지정함</span></div>`;
    return sec(`연결된 전시 상품 <span class="ev-cnt">${L0.length}</span>${EDIT ? ' <span class="ev-edtag">수정 중</span>' : ''}`, `${repBox}<div class="tw"><table class="tbl ev-disp"><thead><tr><th class="l">전시명 / 전시 코드</th><th class="l">전시 채널</th><th>상품 선택 방식</th><th>전시 여부</th><th>전시 기간</th><th>EPC 확인</th><th>대표 전시</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="7" class="empty">연결한 상품 전시가 없습니다.</td></tr>'}</tbody></table></div>`, '', edArea());
  }

  // ---------- 상품 상세정보 탭 (읽기 전용) ----------
  function mngTab(I) {
    const tpls = poTpls(p).map(id => tplBy(id)).filter(Boolean);
    return `${sub('관리정보', ft([['m.period', '운영기간', `${I.rel} ~`], ['m.ticket', '이용권 대상여부', 'N'], ['m.promo', '프로모션대상여부', (p.mpg || []).length ? 'Y' : 'N']]))}
    ${sub('상품설명', ft([['m.desc', '상품설명', p.desc, { full: true }]]))}
    ${sub('승인정보', mtbl({ head: '구분', depth: 1, cols: ['내용'], rows: [R('m.apr.v', L('버전'), fv(p.ver)), R('m.apr.p', L('기획자'), '홍길동/기획팀'), R('m.apr.a', L('승인자'), '이순신/기획팀')] }))}
    ${sub('상품 매뉴얼', mtbl({ head: '항목', depth: 1, cols: ['내용'], rows: [
      R('m.man.ov', L('상품개요'), p.desc),
      R('m.man.fee', L('이용요금 및 혜택사항'), I.once ? `판매가 ${won(p.base)}원` : `월 ${won(p.base)}원`),
      ...tpls.map(t => R(`m.man.${t.id}`, L(t.t || '안내'), t.n)),
    ] }))}`;
  }
  function specTab(I) {
    const cols = ['필수여부', '반복여부', '도메인여부', '도메인값', '사용자변경\n가능여부', '기본값', p.name];
    const itemRows = ps => ps.req
      ? [R(`s.${ps.id}.c`, L(ps.name, '구성', ps.desc), 'Y', '', '', '', '', '', 'Y')]
      : [R(`s.${ps.id}.n`, L(ps.name, '선택 개수', `${ps.min} ~ ${ps.max}개`), 'Y', '', 'Y', `${ps.min}~${ps.max}`, 'Y', '', ''),
        ...ps.cands.map((c, i) => R(`s.${ps.id}.${i}`, L(ps.name, '후보', c.n), 'N', '', 'Y', c.add ? `+${won(c.add)}원` : '추가금 없음', 'Y', i === 0 ? '기본' : '', ''))];
    return `${sub('Product spec', ft([['s.name', 'Product spec 명', I.x.spec], ['s.id', 'Product spec ID', I.r.specId],
      ['s.st', '상태', p.st, { html: badge(p.st) }], ['s.plan', '기획가능기간', `${I.rel} ~`], ['s.desc', '설명', `${I.x.spec} (${I.x.lv3 || I.x.lv2})`, { full: true }]]))}
    ${sub('기획자정보', mtbl({ head: '구분', depth: 1, cols: ['내용'], rows: [R('s.plr', L('기획자'), '홍길동/기획팀'), R('s.mgr', L('상품관리자'), '김관리/기획팀'), R('s.note', L('비고'), '')] }))}
    ${p.dt.map(ps => sub(`${esc(`ITEM · ${ps.name} (${ps.id} · ${ps.req ? '필수' : '선택'})`)}${stopBdg(stopOf(ps))}`, mtbl({ head: ['속성1', '속성2', '속성3'], depth: 3, cols, rows: itemRows(ps) }))).join('')}`;   // 12-15 PS 예정 배지
  }
  function joinTab(I) {
    const x = I.x, C = ['가능', '불가능'], H = ['Level 1', 'Level 2', 'Level 3'];
    const work = [
      R('j.ch1', L('채널조건', '채널유형', '채널유형선택', '채널(대분류)'), '-', '-'),
      R('j.ch2', L('채널조건', '채널유형', '채널유형선택', '조직유형'), '-', '-'),
      R('j.ch3', L('채널조건', '채널유형', '채널유형선택', '판매채널유형'), '-', '-'),
      R('j.m1', L('회원조건', '회원유형', '회원유형'), '개인', '-'),
      R('j.m2', L('회원조건', '연령', '선택', '년기준'), '-', '-'),
      R('j.m3', L('회원조건', '실명여부', '선택', '명의자'), '실명', '-'),
      R('j.l1', L('회선조건', '회선필수', '여부'), x.line === 'Y' ? '회선 필수' : '-', x.line === 'Y' ? '-' : '회선 없이 가입'),
      R('j.l2', L('회선조건', '회선종류'), x.lineKind || '-', '-'),
      R('j.l3', L('회선조건', '회선상태'), x.lineState || '-', '-'),
      R('j.c1', L('계약조건', '기존 가입상품'), x.exist || '-', '-'),
      R('j.c2', L('계약조건', '중복가입'), '-', x.dup || '-'),
      R('j.u1', L('미납조건', '계약기준미납여부', '미납여부'), '-', '미납 회선 불가'),
      R('j.v1', L('수집항목조건', '항목별 Validation 체크'), '-', '-'),
    ];
    const grp = [
      R('j.g1', L('구성원기준', '구성원단위', '계약 또는 고객'), '-', '-'),
      R('j.g2', L('구성원기준', '구성원수', '최대/최소'), '-', '-'),
      R('j.g3', L('구성원기준', '구성원조합', '무선/유선 등'), '-', '-'),
      R('j.g4', L('가입년수'), '-', '-'),
      R('j.g5', L('상품조건', '대표상품'), '-', '-'),
      R('j.g6', L('상품조건', '구성원상품'), '-', '-'),
      R('j.g7', L('약정조건'), '-', '-'),
      R('j.g8', L('관계조건'), x.combo || '-', '-'),
    ];
    return `${acc('work', '업무 조건', mtbl({ head: H, depth: 4, cols: C, rows: work }))}${acc('grp', '그룹 조건', mtbl({ head: H, depth: 4, cols: C, rows: grp }))}`;
  }
  function contTab(I) {
    const x = I.x;
    const rows = [
      R('c.t1', L('계약유형', '선택', '계약형'), I.once ? '' : 'Y'), R('c.t2', L('계약유형', '선택', '옵션형'), x.contract === '부가' ? 'Y' : ''), R('c.t3', L('계약유형', '선택', '판매형'), I.once ? 'Y' : ''),
      R('c.p1', L('제공유형', '선택', '임대형'), ''), R('c.p2', L('제공유형', '선택', '소유형'), I.once ? 'Y' : ''),
      R('c.pv', L('제공주체'), x.provider || '-'), R('c.per', L('계약기간(가입기간)'), '가입기간~99991231(해지시)'), R('c.sts', L('계약상태관리'), ''),
      R('c.col1', L('수집정보', '계약 기준'), ''), R('c.col2', L('수집정보', 'Product Spec 기준'), '주민등록번호'), R('c.col3', L('수집정보', 'Item 기준'), ''),
      R('c.w1', L('업무처리', '상품진행단계(구매후 풀필먼트단계)'), ''),
      R('c.j1', L('업무방식', '가입방식', '수동가입'), '고객요청'), R('c.j2', L('업무방식', '가입방식', '자동가입'), ''),
      R('c.x1', L('업무방식', '해지방식', '수동해지'), '고객요청'), R('c.x2', L('업무방식', '해지방식', '자동해지'), ''),
      R('c.a1', L('업무방식', '적용방식', '시점'), '즉시'),
    ];
    return sub('계약 Policy', mtbl({ head: '구분', depth: 3, cols: ['값'], rows }));
  }
  function relTab(I) {
    const C = ['자동가입', '자동해지'], mps = p.mpg || [];
    const bnf = mps.length ? mps.flatMap(g => [
      R(`r.${g.id}.n`, L('혜택정보', '마케팅프로그램명', g.name), g.mps.map(m => m.name).join(', '), '-'),
      R(`r.${g.id}.m`, L('혜택정보', '혜택제공방식', g.max > 1 ? '선택제공' : '모두제공'), '-', '-'),
      R(`r.${g.id}.c`, L('선택제공 상세', '선택가능 수'), `${g.min} ~ ${g.max}개`, '-'),
    ]) : [R('r.none', L('혜택정보', '마케팅프로그램명'), '-', '-'), R('r.none2', L('선택제공 상세', '선택가능 수'), '-', '-')];
    const prd = [
      R('r.b1', L('혜택과의 관계', '가입 시', '자동가입/해지 혜택'), '-', '-'), R('r.b2', L('혜택과의 관계', '해지 시', '자동가입/해지 혜택'), '-', '-'),
      R('r.p1', L('상품과의 관계', '가입 시', '자동가입/해지 혜택'), I.x.combo || '-', '-'), R('r.p2', L('상품과의 관계', '해지 시', '자동가입/해지 혜택'), '-', '-'),
    ];
    return `${acc('bnf', '상품/혜택관계', mtbl({ head: '구성요소', depth: 3, cols: C, rows: bnf }))}${acc('prd', '상품 관계', mtbl({ head: '구성요소', depth: 3, cols: C, rows: prd }))}`;
  }
  function priceTab(I) {
    const dash = (k, ...path) => R(k, path, '-');
    const G = { head: '구분', cols: ['값'] };
    const base = [R('p.f.amt', L('정액', '금액'), I.once ? '-' : `${won(p.base)}원`), dash('p.f.d', '정액', '차감요율', '데이터'), dash('p.f.v', '정액', '차감요율', '음성'), dash('p.f.s', '정액', '차감요율', '문자'),
      dash('p.u.d', '종량', '요율', '데이터'), dash('p.u.v', '종량', '요율', '음성'), dash('p.u.m', '종량', '최대한도금액'), dash('p.r.b', '정률', '기준금액'), dash('p.r.r', '정률', '비율'),
      dash('p.mix', '혼합형(정액+종량 혼합)'), dash('p.free', '비과금'), R('p.sale', L('판매가', '금액'), I.once ? `${won(p.base)}원` : '-')];
    const extra = [dash('p.e.per', '위약금', '약정기간'), dash('p.e.fix', '위약금', '정액'), dash('p.e.calc', '위약금', '계산식'), dash('p.e.rent', '임대', '금액'),
      R('p.e.ps', L('선택 PS 추가금'), I.add.length ? `${won(Math.min(...I.add))}원 ~ ${won(Math.max(...I.add))}원` : '-')];
    const bill = [R('p.b.m', L('방식', '일시불, 정기결제, 분할납부'), I.once ? '일시불' : '정기결제'), R('p.b.c', L('주기', '월주기, 연주기, 일주기'), I.once ? '-' : '월주기'), R('p.b.p', L('납부방식', '선불, 후불, 당월'), I.once ? '선불' : '후불')];
    const calc = [R('p.c.stop', L('계산고려조건', '정지 시 과금방식'), I.once ? '-' : '이동전화 후불형'), dash('p.c.auto', '계산고려조건', '자동납부 할인 대상 여부'),
      R('p.c.day', L('계산방식', '일할계산, 월괄계산'), I.once ? '-' : '일할계산'), R('p.c.base', L('계산방식', '기산일'), I.once ? '-' : '계약일')];
    const mng = [dash('p.m.s1', '매출 정보', '매출항목코드'), dash('p.m.s2', '매출 정보', '매출항목명'), dash('p.m.s3', '매출 정보', '부가세 대상 여부'),
      dash('p.m.c1', '청구 정보', '청구항목코드'), dash('p.m.c2', '청구 정보', '청구항목명'), dash('p.m.c3', '청구 정보', '비과금 여부'), dash('p.m.b1', '청구서 정보', '청구서 항목코드'), dash('p.m.b2', '청구서 정보', '청구서 항목명')];
    const A = [['base', '기본납부금액', base], ['extra', '추가납부금액', extra], ['bill', '청구납부방식', bill], ['calc', '요금계산조건', calc],
      ['inst', '분할납부정보', [dash('p.i.n', '분할납부개월수/일수/주수'), dash('p.i.r', '이자')]], ['dep', '보증방식', [dash('p.g.d', '보증금'), dash('p.g.i', '보증보험')]], ['mng', '관리정보', mng]];
    // 12-07: 'BO 설정 · 공제항목 반영'은 위쪽 가격 정책 영역의 '공제항목 미노출'로 옮겼다
    return A.map(([id, t, rows]) => acc(id, t, mtbl({ ...G, depth: 3, rows }))).join('');
  }
  function detailSec(I) {
    const body = { mng: mngTab, spec: specTab, join: joinTab, cont: contTab, rel: relTab, price: priceTab }[DTAB](I);
    return sec('상품 상세정보', `<div class="tabs small dtabs" role="tablist" aria-label="상품 상세정보 탭">${DTABS.map(([k, l]) => `<button type="button" role="tab" data-dtab="${k}" class="${DTAB === k ? 'on' : ''}" aria-selected="${DTAB === k}">${l}</button>`).join('')}</div>
      <div class="dtab-b">${body}</div>`);
  }
  function procSec() {
    const d = DEDH[p.epc] || {}, st = stOf(p.ver), r = REP[p.epc] || {};
    const nMod = Object.keys(st.ov || {}).filter(k => k.startsWith('nm.')).length, nChk = Object.keys(st.chk || {}).length;
    const log = (st.log || []).slice().reverse().slice(0, 8);
    const nm = `노출 상품명 ${esc(modeLabel(modeOf(st)))}${nChk ? ` · 확인 필요 ${nChk}건` : ''}${nMod + nChk && !BLOCK() ? ' <button type="button" class="btn sm ev-inl" data-a="nmResetAll">EPC 상품명 사용으로 복원</button>' : ''}`;   // 12-15 가입 불가면 복원(수정)도 막는다
    return sec('처리 정보', `<table class="ft"><colgroup><col class="k"><col><col class="k"><col></colgroup><tbody>
      <tr><th>BO 설정 (${esc(fv(p.ver))})</th><td>${nm}</td><th>BO 설정 변경</th><td>${st.at ? `${esc(st.at)} · ${esc(st.by)}` : '-'}</td></tr>
      <tr><th>공제항목 미노출 변경</th><td>${isPlan() ? (d.at ? `${esc(d.at)} · ${esc(d.by)}` : '-') : '해당 없음(이동전화 요금제형만)'}</td><th>대표 전시 지정</th><td>${r.at ? `${esc(r.at)} · ${esc(r.by)}` : '-'}</td></tr></tbody></table>
      ${log.length ? `<div class="ev-sub"><div class="ev-sub-h"><h4>BO 설정 변경 기록</h4><span class="sec-r"><span class="hint">최근 8건 · EPC 버전 정책 §9</span></span></div><div class="tw"><table class="tbl ev-log"><thead><tr><th>일시</th><th>처리자</th><th>버전</th><th class="l">항목</th><th class="l">처리</th><th class="l">변경 전</th><th class="l">변경 후</th></tr></thead><tbody>
        ${log.map(l => `<tr><td class="mid">${esc(l.at)}</td><td>${esc(l.by)}</td><td>${esc(fv(l.ver))}</td><td class="l">${esc(l.label || l.k || '-')}</td><td class="l">${esc(l.act)}</td><td class="l">${val(l.from)}</td><td class="l">${val(l.to)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`);
  }
  // ---------- 판매 중단 · 퇴출 예정 (12-15) ----------
  const BLOCK = () => !!p && joinBlocked(p);
  const LOCK_TIP = '가입 불가 상품은 콘텐츠를 수정할 수 없습니다';
  const CONTENT = '콘텐츠(노출 상품명 · 공제항목 미노출 · 대표 전시)';
  function stopCell() {
    const s = stopOf(p), L = psStops(p);
    if (!s && !L.length) return '-';
    const line = (nm, x) => `${nm ? `${esc(nm)} · ` : ''}${esc(x.type)} 예정일 ${x.at}${stopBdg(x)} <span class="dim-t">${x.block ? `${x.from}부터 가입 불가` : `${x.from}부터 가입 불가 예정`}</span>`;
    return [s ? line('', s) : '', ...L.map(x => line(`PS ${x.ps.name}(${x.ps.id})`, x.s))].filter(Boolean).join('<br>');
  }
  /** 상단 띠배너 : 조회 · 수정 모두 노출. PO 예정이 있으면 PO 기준, PS만 있으면 PS 기준 */
  function stopNotice() {
    const s = stopOf(p), L = psStops(p).filter(() => !BLOCK());
    if (!s && !L.length) return '';
    const items = L.map(x => stopLine(`PS ${x.ps.name}(${x.ps.id})`, x.s));
    if (s) return stopBnr({ tone: s.block ? 'blk' : 'pln', cls: 'ev-stop',
      title: s.block ? `가입 불가 · ${s.at} ${s.type} 예정 (${dLabel(s)})` : `${s.type} 예정 · ${s.at} (${dLabel(s)})`,
      text: s.block ? `${STOP_RULE} 이 상품은 ${s.from}부터 가입 불가 상태로, ${CONTENT}를 수정할 수 없고 새 상품 전시에 연결할 수 없습니다.`
        : `${s.from}부터 신규가입이 불가하며, 그날부터 ${CONTENT} 수정과 상품 전시 연결이 제한됩니다.${EDIT ? ` 지금은 수정할 수 있습니다.` : ''}`,
      items });
    const nb = L.filter(x => x.s.block).length;
    return stopBnr({ tone: nb ? 'blk' : 'pln', cls: 'ev-stop',
      title: nb ? `하위 PS 가입 불가 ${nb}건` : `하위 PS 중단 예정 ${L.length}건`,
      text: `${STOP_RULE} 가입 불가 PS는 신규가입이 되지 않습니다. 이 상품은 상품 전시에 연결할 수 있으며, 연결 상품 목록과 상품 조회 목록에 PS 배지로 표시됩니다.`, items });
  }
  /** 상품상세 위 안내: 이전 버전 조회 중(읽기 전용) · 버전 승계 · EPC 변경 확인 필요 */
  function verNotice() {
    if (!isCurVer()) { const st = stOf(VIEWVER);
      return `<div class="call ev-call"><b>${esc(fv(VIEWVER))} 조회 중 · 읽기 전용</b><span>그 버전의 BO 설정(노출 상품명 ${esc(modeLabel(modeOf(st)))})을 보여 줍니다. EPC 값은 프로토타입에서 현재 버전 값으로 표시합니다.</span><button type="button" class="btn sm" data-a="verCur">현재 버전(${esc(fv(p.ver))})으로</button></div>`; }
    const st = stOf(p.ver), n = Object.keys(st.chk || {}).length;
    if (!n && !st.from) return '';
    return `<div class="call ${n ? 'warn' : ''} ev-call"><b>${n ? `EPC 변경 확인 필요 ${n}건` : `${esc(fv(st.from))} BO 설정 승계`}</b><span>${st.from ? `EPC 새 버전(${esc(fv(p.ver))})이 업데이트되어 ${esc(fv(st.from))}의 BO 설정(노출 상품명)이 승계되었습니다. ` : ''}${n ? 'EPC 상품명이 바뀐 항목은 BO 노출 상품명 적용을 멈추고 새 EPC 상품명을 노출합니다. 하단 [수정]에서 노출 상품명을 확인하고 저장하세요.' : '바뀐 EPC 값이 없어 노출 상품명 설정을 그대로 씁니다.'}</span></div>`;
  }

  // ---------- 변경이력조회 (v0.2 그대로) ----------
  const HIST = [
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.07.28 11:24:11', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '', doneWhy: '' },
    { ver: '', req: '', reqAt: '', reqWhy: '이번 캠페인 공지입니다', apr: '', doneAt: '', doneWhy: '' },
    { ver: 'V.2', req: '김지훈 (SSP2332)', reqAt: '2026.07.25 10:10:06', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.07.25 10:10:06', doneWhy: '이미지가 깨집니다' },
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.07.25 10:10:06', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.07.25 10:10:06', doneWhy: '이미지가 깨집니다' },
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.07.23 15:22:03', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.07.23 15:22:03', doneWhy: '재업로드 예정' },
    { ver: 'V.1', req: '김지훈 (SSP2332)', reqAt: '2026.07.22 10:21:04', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.07.22 10:21:04', doneWhy: '' },
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.06.30 08:30:08', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.06.30 08:30:08', doneWhy: '이미지가 깨집니다' },
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.06.30 08:30:08', reqWhy: '이번 캠페인 공지입니다', apr: '정지솔 (SSP12344)', doneAt: '2026.06.30 08:30:08', doneWhy: '' },
    { ver: '', req: '김지훈 (SSP2332)', reqAt: '2026.06.30 08:30:08', reqWhy: '', apr: '정지솔 (SSP12344)', doneAt: '2026.06.30 08:30:08', doneWhy: '' },
  ];
  function histView() {
    const total = HIST.length, pages = Math.max(1, Math.ceil(total / PER));
    PAGE = Math.min(Math.max(1, PAGE), pages);
    const rows = HIST.slice((PAGE - 1) * PER, PAGE * PER).map((h, i) => `<tr><td>${total - (PAGE - 1) * PER - i}</td><td>${val(h.ver)}</td><td>${val(h.req)}</td><td class="mid">${val(h.reqAt)}</td><td class="l">${val(h.reqWhy)}</td>
        <td>${val(h.apr)}</td><td class="mid">${val(h.doneAt)}</td><td class="l">${val(h.doneWhy)}</td></tr>`).join('');
    const nav = (a, label, aria, dis) => `<button type="button" data-pg="${a}" aria-label="${aria}" ${dis ? 'disabled' : ''}>${label}</button>`;
    const pager = `<nav class="pager" aria-label="페이지">${nav(1, '|‹', '처음', PAGE === 1)}${nav(PAGE - 1, '‹', '이전', PAGE === 1)}
      ${Array.from({ length: pages }, (_, i) => `<button type="button" data-pg="${i + 1}" class="${PAGE === i + 1 ? 'on' : ''}" ${PAGE === i + 1 ? 'aria-current="page"' : ''}>${i + 1}</button>`).join('')}
      ${nav(PAGE + 1, '›', '다음', PAGE === pages)}${nav(pages, '›|', '마지막', PAGE === pages)}</nav>`;
    return `<section class="sec"><div class="tw"><table class="tbl"><thead><tr><th>No.</th><th>Ver.</th><th>승인 요청자</th><th>요청 일시</th><th class="l">요청 사유</th><th>승인 담당자</th><th>처리 일시</th><th class="l">처리 사유</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="8" class="empty">변경 이력이 없습니다.</td></tr>'}</tbody></table></div>${pager}</section>`;
  }

  // ---------- 그리기 ----------
  const listBtn = `<a class="btn lg" href="${PAGE_FILE}">목록</a>`;
  function view() {
    if (!p) return `${crumb(['EPC 상품 관리', '상세'])}<div class="emptybox">EPC 상품을 찾을 수 없습니다.</div><div class="foot">${listBtn}</div>`;
    // 12-08: 마케팅 프로그램(LV3 없음)은 연결 상품(LV1 상품 고정)으로 쓸 수 없어 [상품 전시 만들기]를 두지 않는다
    // 12-15 가입 불가 상품은 상품 전시에 새로 연결할 수 없어 [상품 전시 만들기]를 비활성으로 둔다
    const mk = BLOCK() ? '<button type="button" class="btn pri" disabled title="가입 불가 상품은 상품 전시에 연결할 수 없습니다">상품 전시 만들기</button>'
      : `<a class="btn pri" href="product-v041.html?view=new&po=${encodeURIComponent(p.id)}" title="이 EPC 상품을 연결 상품으로 넣은 새 전시를 만듭니다">상품 전시 만들기</a>`;
    const ph = `<div class="ph"><h1 class="h1">EPC 상품 상세</h1>${p.lv3 ? `<div class="ph-r">${mk}</div>` : ''}</div>`;
    const tabs = `<div class="tabs" role="tablist" aria-label="EPC 상품 상세 탭">${TABS.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" class="${TAB === k ? 'on' : ''}" aria-selected="${TAB === k}">${l}</button>`).join('')}</div>`;
    const head = `${crumb(['EPC 상품 관리', '상세'])}${ph}${tabs}`;
    if (TAB === 'hist') return `${head}${histView()}<div class="foot pm3h-foot">${listBtn}</div>`;
    const I = info();
    // 12-08 하단: 왼쪽 [목록], 오른쪽 [수정] (결제관리 v0.4 상세 .p6-foot와 같은 배치). 수정 중에는 [취소] [저장]
    const right = EDIT ? '<span class="ev-foot-r"><button type="button" class="btn lg" data-a="edCancel">취소</button><button type="button" class="btn lg pri" data-a="edSave">저장</button></span>'
      : isCurVer() ? (BLOCK() ? `<button type="button" class="btn lg pri" disabled title="${LOCK_TIP}">수정</button>` : '<button type="button" class="btn lg pri" data-a="edOpen" title="상품 기본정보 · 가격 정책 · 연결된 전시 상품을 수정합니다">수정</button>') : '';
    // 12-15 판매 중단 · 퇴출 예정 띠배너는 탭 바로 아래, 버전 안내보다 위
    return `${head}${stopNotice()}${verNotice()}${basicSec(I)}${dispSec()}${priceSec(I)}${detailSec(I)}${procSec()}<div class="foot pm3h-foot ev-foot">${EDIT ? '<span></span>' : listBtn}${right}</div>`;
  }
  function toast(msg) {
    const root = $('#toast-root'); root.innerHTML = `<div class="toast" role="status"><span>${esc(msg)}</span></div>`;
    clearTimeout(toast.t); toast.t = setTimeout(() => root.innerHTML = '', 3000);
  }
  function render(focusSel) {
    $('#view').innerHTML = view();
    if (focusSel) $(focusSel)?.focus();
  }
  const leaveEdit = () => { if (!EDIT) return true; if (!confirm('수정 중인 내용이 있습니다. 저장하지 않고 이동할까요?')) return false; EDIT = null; DRAFT = null; return true; };

  // ---------- 저장 ----------
  /** 노출 상품명 저장: 지금 설정 방식의 입력칸만 BO 수정값으로 남기고(EPC 값과 같거나 비우면 EPC 값 사용), 다른 방식의 값과 확인 필요 표시는 지운다 */
  function saveName() {
    const s0 = stCur(), at = nowStamp(), log = [], m0 = modeOf(s0), m1 = DRAFT.mode;
    const nov = {}, nchk = {};
    Object.entries(s0.ov || {}).forEach(([k, v]) => { if (!k.startsWith('nm.')) nov[k] = v; });
    Object.entries(s0.chk || {}).forEach(([k, v]) => { if (!k.startsWith('nm.')) nchk[k] = v; });
    if (m1 !== 'as') document.querySelectorAll('#view [data-nm]').forEach(i => { const k = i.dataset.nm, base = srcOf(k.split('.').pop()), v = i.value.trim();
      if (v && v !== base) nov[k] = { v, base }; });
    const add = (k, act, from, to) => log.push({ at, by: USER, ver: p.ver, k, label: k ? nmLabel(k) : '노출 상품명 설정', act, from, to });
    if (m0 !== m1) add('', '노출 상품명 설정 변경', modeLabel(m0), modeLabel(m1));
    const keys = new Set([...Object.keys(s0.ov || {}), ...Object.keys(nov), ...Object.keys(s0.chk || {})].filter(k => k.startsWith('nm.')));
    keys.forEach(k => { const o0 = (s0.ov || {})[k], o1 = nov[k], ck = (s0.chk || {})[k], base = srcOf(k.split('.').pop()) || '-';
      if (ck) { add(k, o1 ? 'EPC 변경 확인 · BO 수정값 적용' : 'EPC 변경 확인 · EPC 값 사용', ck.v, o1 ? o1.v : base); return; }
      if ((o0 && o0.v) !== (o1 && o1.v)) add(k, o1 ? 'BO 수정' : 'EPC 값으로 복원', o0 ? o0.v : base, o1 ? o1.v : base); });
    if (log.length) { s0.off = {}; s0.ov = nov; s0.chk = nchk; s0.nmMode = m1; s0.at = at; s0.by = USER; s0.log = [...(s0.log || []), ...log]; boSave(BO); }
    return log.length;
  }
  function saveDed() {
    const d0 = !!(DEDH[p.epc] || {}).on, on = DRAFT.ded;
    if (!isPlan() || d0 === on) return 0;
    const at = nowStamp(), s0 = stCur();
    DEDH[p.epc] = { on, at, by: USER }; sv(HKEY, DEDH);
    s0.log = [...(s0.log || []), { at, by: USER, ver: p.ver, k: 'pp.ded', label: '공제항목 미노출', act: `공제항목 미노출 ${on ? 'ON' : 'OFF'}`, from: d0 ? 'ON' : 'OFF', to: on ? 'ON' : 'OFF' }]; boSave(BO);
    return 1;
  }
  /** 대표 전시 지정 저장: 편집 중 고른 대표(DRAFT.rep)가 저장된 값과 다르면 반영 */
  function saveRep() {
    const r0 = REP[p.epc], r1 = DRAFT.rep;
    if ((r0?.id ?? null) === (r1?.id ?? null)) return 0;
    const at = nowStamp(), s0 = stCur(), nm = id => { const d = dispsOf(p).find(x => x.id === id); return d ? String(d.name || '').replace(/<br\s*\/?>/gi, ' ') : '-'; };
    if (r1) REP[p.epc] = { id: r1.id, at, by: USER }; else delete REP[p.epc];
    sv(RKEY, REP);
    s0.log = [...(s0.log || []), { at, by: USER, ver: p.ver, k: 'rep', label: '대표 전시 상품', act: r1 ? (r0 ? '대표 전시 변경' : '대표 전시 지정') : '대표 전시 해제', from: r0 ? nm(r0.id) : '미지정', to: r1 ? nm(r1.id) : '미지정' }]; boSave(BO);
    return 1;
  }

  // ---------- 동작 ----------
  $('#view').addEventListener('click', e => {
    const t = e.target.closest('[data-tab],[data-dtab],[data-pg],[data-a]'); if (!t || t.disabled) return;
    if (t.dataset.tab) { if (t.dataset.tab === TAB || !leaveEdit()) return;
      TAB = t.dataset.tab; PAGE = 1;
      const u = new URL(location.href); TAB === 'hist' ? u.searchParams.set('tab', 'hist') : u.searchParams.delete('tab');
      history.replaceState(null, '', u); render(); return; }
    if (t.dataset.dtab) { if (t.dataset.dtab === DTAB) return; DTAB = t.dataset.dtab; render(); return; }
    if (t.dataset.pg) { PAGE = Number(t.dataset.pg); render(); return; }
    const a = t.dataset.a, k = t.dataset.k;
    if (a === 'edOpen') { if (!isCurVer() || BLOCK()) return; EDIT = 'page'; const s = stOf(p.ver);
      DRAFT = { mode: modeOf(s), ov: JSON.parse(JSON.stringify(s.ov || {})), chk: { ...(s.chk || {}) }, touched: {}, ded: !!(DEDH[p.epc] || {}).on, rep: REP[p.epc] ? { ...REP[p.epc] } : null };
      render('[data-a="nmMode"]:checked'); $('#view .sec')?.scrollIntoView({ block: 'start' }); }
    else if (a === 'edCancel') { EDIT = null; DRAFT = null; render(); toast('수정을 취소했습니다.'); }
    else if (a === 'edSave') { const n = saveName() + saveDed() + saveRep();
      EDIT = null; DRAFT = null; render();
      toast(n ? `${n}건을 저장했습니다. EPC 원천값은 바뀌지 않습니다.` : '바뀐 내용이 없습니다.'); }
    else if (a === 'nmMode') { if (!DRAFT || t.value === DRAFT.mode) return; DRAFT.mode = t.value; render(`[data-a="nmMode"][value="${t.value}"]`); }
    else if (a === 'nmReset') { delete DRAFT.ov[k]; DRAFT.touched[k] = true; render(`[data-nm="${CSS.escape(k)}"]`); }
    else if (a === 'nmCopy') {
      ['n', 'en'].forEach(f => { const src = $(`#view [data-nm="${CSS.escape(nmKey(NM_CHS[0], f))}"]`), v = src ? src.value.trim() : '', base = srcOf(f);
        NM_CHS.forEach(c => { const kk = nmKey(c, f); DRAFT.touched[kk] = true; if (v && v !== base) DRAFT.ov[kk] = { v, base }; else delete DRAFT.ov[kk]; }); });
      render(); toast(`${NM_CHS[0]} 값을 모든 채널에 복사했습니다.`); }
    else if (a === 'dedTgl') { if (!EDIT) return; DRAFT.ded = !DRAFT.ded; render('[data-a="dedTgl"]'); }
    else if (a === 'nmResetAll') { if (BLOCK()) return; if (!confirm(`이 상품 ${fv(p.ver)}의 노출 상품명(BO 수정값 · 확인 필요)을 모두 지우고 EPC 상품명 사용으로 되돌릴까요?`)) return;
      const s0 = stCur(), at = nowStamp(), n = Object.keys(s0.ov || {}).length + Object.keys(s0.chk || {}).length;
      s0.log = [...(s0.log || []), { at, by: USER, ver: p.ver, k: '', label: '노출 상품명 설정', act: 'EPC 상품명 사용으로 복원', from: `${modeLabel(modeOf(s0))} · ${n}건`, to: 'EPC 상품명 사용' }];
      s0.ov = {}; s0.chk = {}; s0.nmMode = 'as'; s0.at = at; s0.by = USER; boSave(BO); render(); toast('노출 상품명을 EPC 상품명 사용으로 되돌렸습니다.'); }
    else if (a === 'verCur') { VIEWVER = p.ver; render(); }
    else if (a === 'repOn') { if (!EDIT) return; DRAFT.rep = { id: +t.dataset.id }; render(); }
    else if (a === 'repOff') { if (!EDIT) return; DRAFT.rep = null; render(); }
    else if (a === 'disp') openDispModal(p);
    else if (a === 'diff') openDiff();
    else if (a === 'verHist') { const I = info();
      openModal('버전 이력', `${p.name} (EPC 상품ID ${p.epc})`, `<div class="ev-tw"><table class="ev-tbl"><thead><tr><th>버전</th><th>운영기간</th><th>구분</th></tr></thead><tbody>${I.vers.slice().reverse().map(v => `<tr><td>${fv(v.v)}</td><td>${v.from} ~ ${v.to || ''}</td><td>${v.v === p.ver ? '현재 버전' : '이전 버전'}</td></tr>`).join('')}</tbody></table></div><p class="ev-note">BSS SB의 버전 이력 상세(S0000005)에 해당. 버전별 운영기간은 화면 확인용 샘플 값임</p>`); }
  });
  // 노출 상품명 입력값은 저장 전까지 DRAFT에만 둔다. EPC 값과 같거나 비우면 수정값에서 뺀다
  $('#view').addEventListener('input', e => { const i = e.target.closest('[data-nm]'); if (!i || !DRAFT) return;
    const k = i.dataset.nm, v = i.value.trim(), base = srcOf(k.split('.').pop()); DRAFT.touched[k] = true;
    if (!v || v === base) delete DRAFT.ov[k]; else DRAFT.ov[k] = { v, base }; });
  $('#view').addEventListener('change', e => { if (!e.target.matches('[data-a="ver"]')) return; if (!leaveEdit()) { e.target.value = VIEWVER; return; } VIEWVER = e.target.value; render(); });
  $('#view').addEventListener('keydown', e => { if (!e.target.closest('input[data-nm]')) return;
    if (e.key === 'Enter') { e.preventDefault(); $('[data-a="edSave"]')?.click(); } else if (e.key === 'Escape') $('[data-a="edCancel"]')?.click(); });
  window.addEventListener('beforeunload', e => { if (EDIT) { e.preventDefault(); e.returnValue = ''; } });

  render();
}
