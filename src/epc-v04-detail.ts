// @ts-nocheck
// EPC 상품 관리 v0.4 상세 (epc-v04.html?epc=EPC 상품ID)
// 12-05 BSS EPC 조회 SB(피그마 'BSS EPC 화면, TOBE BO EPC 조회') 반영 + 같은 날 피드백 반영:
//  - 상품 상세정보 영역의 표는 모두 같은 격자(세로선 포함) · 속성 칸 176px 고정 · 같은 탭 안에서는 같은 단 수(가입 4단, 관계 · 가격 · ITEM 3단)로 열 폭을 맞춘다
//  - 레이아웃 · 표는 결제관리 v0.4 상세(payment-pg6-detail.html 등)와 같은 마크업을 쓴다: .ph · .tabs · .sec/.sec-h · .ft(항목 표) · .tbl(목록 표) · .foot
//  - 상품 기본정보: SB S0000003 기본정보 영역과 같은 항목(2열 항목 표), 버전 선택 · 버전 이력 · 전시정보(N건 → 팝업)
//  - 연결된 전시 상품: 이 EPC 상품을 연결한 전시 목록 + 대표 전시 상품 지정(EPC 상품별 1개). 첨부 시안('연결된 전시 상품') 기준
//  - 상품 상세정보 탭: 관리정보 / Product spec / 가입 Policy / 계약 Policy / 관계 Policy / 가격 Policy (하위 영역 · 다단 표, 12-05 아코디언 제거)
//  - EPC 버전 정책 v0.1(epc-version-policy.html) 적용: 항목 분류(표시용 문구만 수정, 기준 값은 노출만, 식별 값은 고정) · 버전 단위 저장 · 새 버전 승계 · 'EPC 변경 확인 필요' · 이전 버전 읽기 전용 조회 · 변경 기록
//  - 항목 노출 ON/OFF · 수정: 화면 전체를 한 번에 켜는 토글 대신 영역(섹션 · 글 상자 · 아코디언)마다 [수정]을 눌러 그 영역만 편집하고 [저장] · [취소]한다.
//    한 번에 한 영역만 편집한다. 수정값은 BO에만 저장하고 EPC로 올리지 않는다(sessionStorage 'nova-epc-v04-items'). 미노출 · BO 수정 항목은 태그로 보인다
//  - 상단 오른쪽 [상품 전시 만들기]: 상품 전시 관리 v0.4 등록(product-v040.html?view=new&po=PO ID)으로 이동하고, 이 EPC 상품을 연결 상품으로 넣어 연다
//  - EPC 상품 데이터(src/data/epc-products.json · epc-codes.json)에 없는 값(Line up · 마케팅 키워드 · 담당자 · 정책 표 대부분)은 SB 구성을 보여 주기 위한 샘플이거나 '-'다
//  - 구매하기 버튼(SB 1-2)은 FO 가입 화면 이동이라 BO에서는 뺐다. 페이지 제목은 11-23 결정대로 'EPC 상품 상세'
import { epcOf, selPS, PO } from "./data/epc";
import { poTpls, tplBy, nowStamp, ONCE } from "./display-data";
import { methodLabel, status } from "./display-rules";
import { epcRow } from "./epc-export";
import { esc, dispsOf, dispCountHtml, openDispModal, openModal, chsOf, CH_ID, itemCls, CLS_LABEL, boLoad, boSave, boState, cmpV } from "./epc-v04-shared";

export function initDetail({ EPC_ID, PAGE_FILE }) {
  const $ = s => document.querySelector(s);
  const won = n => Number(n).toLocaleString('ko-KR');
  const USER = '박재성';
  const DKEY = 'nova-epc-deduct';      // v0.1 · v0.2 상세와 같은 키
  const RKEY = 'nova-epc-v04-rep';     // 대표 전시 상품 { [EPC 상품ID]: { id, at, by } }
  const TONE = { 운영: 'ok', 출시: 'ac', 검증: 'ac', 가입중단: 'warn', 퇴출: 'gray' };
  const badge = (t, tone = TONE[t] ?? '') => `<span class="bdg ${tone}">${esc(t)}</span>`;
  const crumb = a => `<nav class="crumb" aria-label="현재 위치">${['홈', '상품 관리', ...a].map((c, i, all) => i === all.length - 1 ? `<b>${esc(c)}</b>` : esc(c)).join('<span aria-hidden="true">›</span>')}</nav>`;
  const val = v => v == null || v === '' ? '-' : esc(v);
  // 12-05: 화면의 버전 표기는 앞의 v를 뺀다(v1.2 → 1.2). 저장 키 · 비교는 EPC 값(v1.2) 그대로 쓴다
  const $$chk = () => [...document.querySelectorAll('#view [data-chk]')];
  const fv = v => String(v ?? '').replace(/^v/i, '');
  const ld = k => { try { return JSON.parse(sessionStorage.getItem(k)) || {}; } catch { return {}; } };
  const sv = (k, o) => { try { sessionStorage.setItem(k, JSON.stringify(o)); } catch { /* 저장 실패해도 화면은 동작 */ } };

  const DED = ld(DKEY), REP = ld(RKEY);
  const p = PO.find(x => x.epc === EPC_ID);
  // BO 설정(EPC 버전 정책 v0.1): EPC 상품ID + 버전 + 항목 단위. 지금 버전은 열 때 이전 버전 설정을 승계한다(boState)
  const BO = boLoad();
  if (p) boState(p, BO);
  const emptySt = () => ({ off: {}, ov: {}, chk: {}, log: [] });
  const stOf = ver => (BO[p.epc] && BO[p.epc][ver]) || emptySt();

  // ---------- 화면 상태 ----------
  const TABS = [['detail', '상품상세'], ['hist', '변경이력조회']];
  let TAB = new URLSearchParams(location.search).get('tab') === 'hist' ? 'hist' : 'detail';
  const DTABS = [['mng', '관리정보'], ['spec', 'Product spec'], ['join', '가입 Policy'], ['cont', '계약 Policy'], ['rel', '관계 Policy'], ['price', '가격 Policy']];
  let DTAB = 'mng';
  let VIEWVER = p ? p.ver : '';  // 버전 선택: 이전 버전은 그 버전의 BO 설정을 읽기 전용으로 본다(정책 §7)
  const isCurVer = () => VIEWVER === p.ver;
  let EDIT = null;      // 편집 중인 영역 id (한 번에 하나)
  let DRAFT = null;     // 편집 중인 값 { off, ov, chk } (저장 전)
  let PAGE = 1; const PER = 10;
  const EPCV = {};      // 렌더할 때 모은 항목별 지금 EPC 값
  const LABEL = {};     // 항목별 이름(변경 기록용)

  // ---------- 항목 노출 · 수정 (정책 §3 항목 분류) ----------
  // text = 표시용 문구(노출 + 수정), base = 기준 값(노출만), id = 식별 값(노출 · 수정 불가)
  const cur = sid => EDIT === sid ? DRAFT : stOf(VIEWVER);
  const rowKey = k => String(k).replace(/#\d+$/, '');
  const offOf = (sid, k) => !!cur(sid).off[k];
  // 12-05 피드백(2차): 노출 토글은 속성명 칸(항목명 앞), 배지(미노출 · BO 수정 · EPC 변경 확인 필요)는 값 옆. 수정 불가 배지는 쓰지 않는다
  //  [수정] · [취소] [저장]은 영역 오른쪽 아래(상품 전시 등록 v0.4 .cn-foot와 같은 배치)
  // 미노출 · BO 수정 · EPC 변경 확인 필요 배지: 편집 중인 영역에서는 숨기고(토글 · 입력칸으로 상태를 봄), 저장한 뒤 보여 준다
  const offTag = (sid, rk) => EDIT !== sid && cur(sid).off[rk] ? '<span class="itag off">미노출</span>' : '';
  const cellTags = (sid, k) => { const c = cur(sid), ck = c.chk && c.chk[k];
    return `${EDIT !== sid && c.ov[k] && itemCls(k) === 'text' ? `<span class="itag mod" title="EPC 값: ${esc(EPCV[k] ?? '-')}">BO 수정</span>` : ''}${EDIT !== sid && ck ? `<span class="itag chk" title="BO 수정값: ${esc(ck.v)} / 저장 당시 EPC 값: ${esc(ck.base)}">EPC 변경 확인 필요</span>` : ''}`; };
  /** 속성명 칸: 편집 중이면 노출 토글 + 항목명 */
  const thLabel = (sid, rk, label, text = label) => EDIT === sid ? `<span class="ith">${sw(sid, rk, label)}<span>${esc(text)}</span></span>` : esc(text);
  const sw = (sid, k, label) => itemCls(k) === 'id' ? '<span class="isw-none" title="식별 값은 숨길 수 없음"></span>'
    : `<button type="button" class="isw ${offOf(sid, k) ? '' : 'on'}" role="switch" aria-checked="${!offOf(sid, k)}" aria-label="${esc(label)} 노출" title="노출 ON/OFF" data-a="iTgl" data-k="${esc(k)}"></button>`;
  /** 값 칸 내용. 편집 중: 표시용 문구만 입력칸, 확인 필요 항목은 [BO 값 다시 적용] · [EPC 값 사용]. 그 밖: BO 수정값 또는 EPC 값 */
  function vCell(sid, k, epcVal, { html = null, label = '', area = false } = {}) {
    EPCV[k] = epcVal == null || epcVal === '' ? '-' : String(epcVal); LABEL[k] = label;
    const c = cur(sid), o = c.ov[k], ck = c.chk && c.chk[k], cls = itemCls(k);
    if (EDIT === sid) {
      // EPC 변경 확인 필요 항목: 윗줄 EPC 값, 아랫줄 BO 수정값(제목 없음). BO 수정값은 이전 값을 채운 입력칸이고, [저장]하면 확인한 것으로 본다(정책 §6)
      if (ck) return `<div class="chk-ed"><span class="chk-v">${html ?? val(epcVal)}</span>
        <span class="chk-v"><input class="inp" data-iv="${esc(k)}" data-chk="1" value="${esc(o ? o.v : ck.v)}" aria-label="${esc(label)} BO 수정값"></span></div>`;
      if (cls === 'text') {
        const v = o ? o.v : (epcVal ?? '');
        const inp = area ? `<textarea class="inp" rows="3" data-iv="${esc(k)}" aria-label="${esc(label)}">${esc(v)}</textarea>` : `<input class="inp" data-iv="${esc(k)}" value="${esc(v)}" aria-label="${esc(label)}">`;
        return `<span class="ied">${inp}${o ? `<button type="button" class="btn sm" data-a="iReset" data-k="${esc(k)}" title="EPC 값: ${esc(EPCV[k])}">EPC 값으로</button>` : ''}</span>`;
      }
      return html ?? val(epcVal);
    }
    return o && cls === 'text' ? `<span class="ival-mod">${val(o.v)}</span>` : (html ?? val(epcVal));
  }
  /** 영역 오른쪽 아래 버튼: 편집 전 [수정], 편집 중 [취소] [저장]. 이전 버전 조회 중이면 없음, 다른 영역 편집 중이면 [수정]을 막는다 */
  const edFoot = sid => !isCurVer() ? '' : `<div class="cn-foot ed-foot">${EDIT === sid
    ? '<button type="button" class="btn" data-a="edCancel">취소</button><button type="button" class="btn pri" data-a="edSave">저장</button>'
    : `<button type="button" class="btn" data-a="edOpen" data-sid="${esc(sid)}" ${EDIT ? 'disabled title="다른 영역을 수정 중입니다. 저장하거나 취소한 뒤 수정하세요"' : ''}>수정</button>`}</div>`;

  // 결제관리 상세와 같은 섹션 · 항목 표(.ft)
  const sec = (t, body, right = '', cls = '') => `<section class="sec ${cls}"><div class="sec-h"><h3>${t}</h3>${right ? `<span class="sec-r">${right}</span>` : ''}</div>${body}</section>`;
  const sub = (t, body, right = '', foot = '') => `<div class="ev-sub"><div class="ev-sub-h"><h4>${t}</h4>${right ? `<span class="sec-r">${right}</span>` : ''}</div>${body}${foot}</div>`;
  /** 2열 항목 표. it = [키, 항목명, EPC 값, { html, full, area }]. 속성명 칸 = 토글 + 항목명, 값 칸 = 값 + 배지 */
  function ft(sid, items) {
    const rows = []; let row = [];
    items.forEach(it => { const [, , , o = {}] = it;
      if (o.full) { if (row.length) { rows.push(row); row = []; } rows.push([it]); return; }
      row.push(it); if (row.length === 2) { rows.push(row); row = []; } });
    if (row.length) rows.push(row);
    const pair = ([k, label, v, o = {}], span) => { const td = `<td${span ? ' colspan="3"' : ''} class="${offOf(sid, k) ? 'is-off' : ''}">${vCell(sid, k, v, { ...o, label })}${offTag(sid, k)}${cellTags(sid, k)}</td>`;
      return `<th class="${offOf(sid, k) ? 'is-off' : ''}">${thLabel(sid, k, label)}</th>${td}`; };
    return `<table class="ft"><colgroup><col class="k"><col><col class="k"><col></colgroup><tbody>${rows.map(r => `<tr>${r.map(it => pair(it, (it[3] || {}).full || r.length === 1)).join('')}</tr>`).join('')}</tbody></table>`;
  }
  /**
   * 다단 표(SB Level 1~3 · 구성요소 표)를 결제관리 목록 표(.tbl) 모양으로 그린다. rows = [{ k, p: [경로 라벨…], v: [값…] }]
   * 같은 앞 경로는 rowspan으로 묶고, 경로가 짧은 행은 마지막 라벨이 남은 칸을 채운다.
   * 노출 토글은 행 단위로 마지막 경로(속성명) 칸, 배지는 값 옆, 수정은 값 칸 단위
   */
  function mtbl(sid, { head, depth, cols, rows }) {
    const D = depth || Math.max(...rows.map(r => r.p.length));
    const same = (a, b, d) => a.p.length > d && b.p.length > d && a.p.slice(0, d + 1).join('\u0001') === b.p.slice(0, d + 1).join('\u0001');
    const body = rows.map((r, i) => {
      const label = r.p.filter(Boolean).join(' > '), ck = r.v.map((_, j) => `${r.k}#${j}`);
      const tds = r.v.map((v, j) => `<td>${vCell(sid, ck[j], v, { label: `${label} ${cols[j] || ''}`.trim() })}${j === 0 ? offTag(sid, r.k) : ''}${cellTags(sid, ck[j])}</td>`).join('');
      const cells = r.p.map((lab, d) => {
        if (i > 0 && same(r, rows[i - 1], d)) return '';
        let n = 1; while (rows[i + n] && same(r, rows[i + n], d)) n++;
        const last = d === r.p.length - 1, cs = last ? D - d : 1;
        return `<th scope="row"${n > 1 ? ` rowspan="${n}"` : ''}${cs > 1 ? ` colspan="${cs}"` : ''}>${last ? thLabel(sid, r.k, label, lab) : esc(lab)}</th>`;
      }).join('');
      return `<tr class="${offOf(sid, r.k) ? 'is-off' : ''}">${cells}${tds}</tr>`;
    }).join('');
    const hd = Array.isArray(head)
      ? head.map((h, i) => `<th${i === head.length - 1 && D > head.length ? ` colspan="${D - head.length + 1}"` : ''}>${esc(h)}</th>`).join('')
      : `<th colspan="${D}">${esc(head)}</th>`;
    const cg = `<colgroup>${'<col class="c-k">'.repeat(D)}${'<col>'.repeat(cols.length)}</colgroup>`;
    return `<div class="tw"><table class="tbl mtbl">${cg}<thead><tr>${hd}${cols.map(c => `<th>${esc(c).replace(/\n/g, '<br>')}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
  }
  // 12-05: 아코디언(접고 펴기)을 없앴다. 예전 아코디언 자리는 항상 펼친 하위 영역(제목 + 오른쪽 아래 [수정])으로 그린다
  const acc = (id, title, body) => sub(esc(title), body, '', edFoot(`${DTAB}.${id}`));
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
      lineupId: `LU${p.epc.padStart(8, '0')}`, keywords: `#${x.lv2}, #${x.lv3.replace(/형$/, '')}`,
      company: x.provider === '자사' ? 'SKT' : (x.provider || '-'), manager: '홍길동' };
  }

  // ---------- 상품 기본정보 ----------
  function basicSec(I) {
    const { x } = I, sid = 'basic';
    const verSel = `<select class="sel ev-ver" data-a="ver" aria-label="버전 선택">${I.vers.slice().reverse().map(v => `<option value="${v.v}" ${v.v === VIEWVER ? 'selected' : ''}>${fv(v.v)}(${v.from} ~ ${v.to})${v.v === p.ver ? ' · 현재' : ''}</option>`).join('')}</select>`;
    return sec('상품 기본정보', ft(sid, [
      ['b.id', 'Product offering ID', p.epc, { edit: false, html: `<span class="mid">${esc(p.epc)}</span>` }],
      ['b.name', 'Product offering 명', p.name],
      ['b.st', '운영단계', p.st, { edit: false, html: badge(p.st), full: true }],
      ['b.rel', '출시일', I.rel],
      ['b.ver', '버전', p.ver, { edit: false, html: `${esc(fv(p.ver))} <button type="button" class="btn sm ev-inl" data-a="verHist">버전 이력</button>` }],
      ['b.lv2', '유형', x.lv2],
      ['b.lv3', '상세유형', x.lv3],
      ['b.luId', 'Line up ID', I.lineupId, { edit: false }],
      ['b.luName', 'Line up 명', I.family],
      ['b.kw', '마케팅 키워드', I.keywords],
      ['b.sale', '판매방식', I.once ? '판매' : '계약'],
      ['b.fix', '정액료', I.once ? '-' : `${won(p.base)}원`],
      ['b.use', '종량료', '-'],
      ['b.disp', '전시정보', '', { edit: false, html: dispCountHtml(p), full: true }],
      ['b.chId', '노출채널 ID', I.chs.map(c => CH_ID[c] || c).join(', ')],
      ['b.chName', '노출채널명', I.chs.join(', ')],
      ['b.co', '회사', I.company],
      ['b.mgr', '담당자', I.manager],
    ]) + edFoot(sid), verSel);
  }

  // ---------- 연결된 전시 상품 · 대표 전시 지정 ----------
  function dispSec() {
    const L0 = dispsOf(p), rep = REP[p.epc], repD = rep && L0.find(d => d.id === rep.id), nChk = Object.keys(stOf(p.ver).chk || {}).length;
    const method = d => methodLabel(d).replace(/<[^>]+>/g, '');
    const rows = L0.map(d => { const [t, c] = status(d), on = repD && repD.id === d.id;
      return `<tr class="${on ? 'is-rep' : ''}"><td class="l"><a class="ev-dn" href="product-v040.html?id=${d.id}" target="_blank" rel="noopener">${esc(String(d.name || '').replace(/<br\s*\/?>/gi, ' ')) || '-'}</a><div class="dim-t">${String(d.id).padStart(6, '0')}</div></td>
        <td class="l">${(d.channels || []).map(esc).join('<br>') || '-'}</td><td>${esc(method(d))}</td><td><span class="ev-st ${c}">${t}</span></td>
        <td>${d.from ? `${esc(d.from)} ${esc(d.fromTime || '')}${d.noEnd || !d.to ? ' ~ 상시' : `<br>~ ${esc(d.to)} ${esc(d.toTime || '')}`}` : '상시'}</td>
        <td>${nChk ? `<span class="ev-st warn" title="EPC ${esc(fv(p.ver))} 반영으로 BO 수정값 ${nChk}건이 확인 필요">EPC 변경 확인 필요</span>` : `<span class="dim-t">${esc(fv(p.ver))} 기준</span>`}</td>
        <td>${on ? `${badge('대표', 'ac')} <button type="button" class="btn sm" data-a="repOff">해제</button>` : `<button type="button" class="btn sm" data-a="repOn" data-id="${d.id}">대표로 지정</button>`}</td></tr>`; }).join('');
    const repBox = `<div class="rep-box"><span class="rep-k">대표 전시 상품</span>${repD
      ? `<b>${esc(String(repD.name || '').replace(/<br\s*\/?>/gi, ' '))}</b><span class="dim-t">${String(repD.id).padStart(6, '0')} · ${esc(rep.at)} ${esc(rep.by)} 지정</span>`
      : '<b class="rep-none">미지정</b>'}<span class="dim-t rep-h">연결된 전시 상품 중 EPC 상품별 1개를 지정함</span></div>`;
    return sec(`연결된 전시 상품 <span class="ev-cnt">${L0.length}</span>`, `${repBox}<div class="tw"><table class="tbl ev-disp"><thead><tr><th class="l">전시명 / 전시 코드</th><th class="l">전시 채널</th><th>상품 선택 방식</th><th>전시 여부</th><th>전시 기간</th><th>EPC 확인</th><th>대표 전시</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="7" class="empty">연결한 상품 전시가 없습니다.</td></tr>'}</tbody></table></div>`);
  }

  // ---------- 상품 상세정보 탭 ----------
  function mngTab(I) {
    const tpls = poTpls(p).map(id => tplBy(id)).filter(Boolean);
    return `${sub('관리정보', ft('mng.info', [['m.period', '운영기간', `${I.rel} ~`], ['m.ticket', '이용권 대상여부', 'N'], ['m.promo', '프로모션대상여부', (p.mpg || []).length ? 'Y' : 'N']]), '', edFoot('mng.info'))}
    ${sub('상품설명', ft('mng.desc', [['m.desc', '상품설명', p.desc, { full: true, area: true }]]), '', edFoot('mng.desc'))}
    ${sub('승인정보', mtbl('mng.apr', { head: '구분', depth: 1, cols: ['내용'], rows: [R('m.apr.v', L('버전'), fv(p.ver)), R('m.apr.p', L('기획자'), '홍길동/기획팀'), R('m.apr.a', L('승인자'), '이순신/기획팀')] }), '', edFoot('mng.apr'))}
    ${sub('상품 매뉴얼', `${mtbl('mng.man', { head: '항목', depth: 1, cols: ['내용'], rows: [
      R('m.man.ov', L('상품개요'), p.desc),
      R('m.man.fee', L('이용요금 및 혜택사항'), I.once ? `판매가 ${won(p.base)}원` : `월 ${won(p.base)}원`),
      ...tpls.map(t => R(`m.man.${t.id}`, L(t.t || '안내'), t.n)),
    ] })}`, '', edFoot('mng.man'))}`;
  }
  function specTab(I) {
    const cols = ['필수여부', '반복여부', '도메인여부', '도메인값', '사용자변경\n가능여부', '기본값', p.name];
    const itemRows = ps => ps.req
      ? [R(`s.${ps.id}.c`, L(ps.name, '구성', ps.desc), 'Y', '', '', '', '', '', 'Y')]
      : [R(`s.${ps.id}.n`, L(ps.name, '선택 개수', `${ps.min} ~ ${ps.max}개`), 'Y', '', 'Y', `${ps.min}~${ps.max}`, 'Y', '', ''),
        ...ps.cands.map((c, i) => R(`s.${ps.id}.${i}`, L(ps.name, '후보', c.n), 'N', '', 'Y', c.add ? `+${won(c.add)}원` : '추가금 없음', 'Y', i === 0 ? '기본' : '', ''))];
    return `${sub('Product spec', ft('spec.info', [['s.name', 'Product spec 명', I.x.spec], ['s.id', 'Product spec ID', I.r.specId, { edit: false }],
      ['s.st', '상태', p.st, { edit: false, html: badge(p.st) }], ['s.plan', '기획가능기간', `${I.rel} ~`], ['s.desc', '설명', `${I.x.spec} (${I.x.lv3})`, { full: true, area: true }]]), '', edFoot('spec.info'))}
    ${sub('기획자정보', mtbl('spec.plr', { head: '구분', depth: 1, cols: ['내용'], rows: [R('s.plr', L('기획자'), '홍길동/기획팀'), R('s.mgr', L('상품관리자'), '김관리/기획팀'), R('s.note', L('비고'), '')] }), '', edFoot('spec.plr'))}
    ${p.dt.map(ps => acc(ps.id, `ITEM · ${ps.name} (${ps.id} · ${ps.req ? '필수' : '선택'})`, mtbl(`spec.${ps.id}`, { head: ['속성1', '속성2', '속성3'], depth: 3, cols, rows: itemRows(ps) }))).join('')}`;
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
    return `${acc('work', '업무 조건', mtbl('join.work', { head: H, depth: 4, cols: C, rows: work }))}${acc('grp', '그룹 조건', mtbl('join.grp', { head: H, depth: 4, cols: C, rows: grp }))}`;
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
    return sub('계약 Policy', mtbl('cont', { head: '구분', depth: 3, cols: ['값'], rows }), '', edFoot('cont'));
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
    return `${acc('bnf', '상품/혜택관계', mtbl('rel.bnf', { head: '구성요소', depth: 3, cols: C, rows: bnf }))}${acc('prd', '상품 관계', mtbl('rel.prd', { head: '구성요소', depth: 3, cols: C, rows: prd }))}`;
  }
  function priceTab(I) {
    const d = DED[p.epc] || { on: false };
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
    const A = [['base', '기본납부금액', base, 3], ['extra', '추가납부금액', extra, 2], ['bill', '청구납부방식', bill, 2], ['calc', '요금계산조건', calc, 2],
      ['inst', '분할납부정보', [dash('p.i.n', '분할납부개월수/일수/주수'), dash('p.i.r', '이자')], 1], ['dep', '보증방식', [dash('p.g.d', '보증금'), dash('p.g.i', '보증보험')], 1], ['mng', '관리정보', mng, 2]];
    // 공제항목 반영: v0.2부터 쓰던 BO 설정. 바꾸면 바로 저장한다
    const ded = `<table class="ft"><colgroup><col class="k"><col></colgroup><tbody><tr><th>공제항목 반영</th><td><span class="p5-line"><button type="button" class="tgl ${d.on ? 'on' : ''}" role="switch" aria-checked="${d.on}" aria-label="공제항목 반영" data-a="deduct"></button><b>${d.on ? 'ON' : 'OFF'}</b>
      <span class="dim-t">${d.on ? '고객 화면 금액을 공제항목(할인)을 뺀 납부 예정 금액으로 노출함' : 'EPC Price policy의 정상가를 노출함'}</span></span></td></tr></tbody></table>`;
    return `${sub('BO 설정', ded, '<span class="hint">바꾸면 바로 저장됨</span>')}
    ${A.map(([id, t, rows]) => acc(id, t, mtbl(`price.${id}`, { ...G, depth: 3, rows }))).join('')}`;
  }
  function detailSec(I) {
    const body = { mng: mngTab, spec: specTab, join: joinTab, cont: contTab, rel: relTab, price: priceTab }[DTAB](I);
    return sec('상품 상세정보', `<div class="tabs small dtabs" role="tablist" aria-label="상품 상세정보 탭">${DTABS.map(([k, l]) => `<button type="button" role="tab" data-dtab="${k}" class="${DTAB === k ? 'on' : ''}" aria-selected="${DTAB === k}">${l}</button>`).join('')}</div>
      <div class="dtab-b">${body}</div>`);
  }
  function procSec() {
    const d = DED[p.epc] || {}, st = stOf(p.ver), r = REP[p.epc] || {};
    const nOff = Object.keys(st.off || {}).length, nMod = Object.keys(st.ov || {}).length, nChk = Object.keys(st.chk || {}).length;
    const log = (st.log || []).slice().reverse().slice(0, 8);
    return sec('처리 정보', `<table class="ft"><colgroup><col class="k"><col><col class="k"><col></colgroup><tbody>
      <tr><th>BO 설정 (${esc(fv(p.ver))})</th><td>미노출 ${nOff}건 · BO 수정 ${nMod}건 · 확인 필요 ${nChk}건${nOff + nMod + nChk ? ' <button type="button" class="btn sm ev-inl" data-a="iResetAll">전체 EPC 값으로 복원</button>' : ''}</td><th>BO 설정 변경</th><td>${st.at ? `${esc(st.at)} · ${esc(st.by)}` : '-'}</td></tr>
      <tr><th>공제항목 반영 변경</th><td>${d.at ? `${esc(d.at)} · ${esc(d.by)}` : '-'}</td><th>대표 전시 지정</th><td>${r.at ? `${esc(r.at)} · ${esc(r.by)}` : '-'}</td></tr></tbody></table>
      ${log.length ? `<div class="ev-sub"><div class="ev-sub-h"><h4>BO 설정 변경 기록</h4><span class="sec-r"><span class="hint">최근 8건 · EPC 버전 정책 §9</span></span></div><div class="tw"><table class="tbl ev-log"><thead><tr><th>일시</th><th>처리자</th><th>버전</th><th class="l">항목</th><th class="l">처리</th><th class="l">변경 전</th><th class="l">변경 후</th></tr></thead><tbody>
        ${log.map(l => `<tr><td class="mid">${esc(l.at)}</td><td>${esc(l.by)}</td><td>${esc(fv(l.ver))}</td><td class="l">${esc(l.label || l.k || '-')}</td><td class="l">${esc(l.act)}</td><td class="l">${val(l.from)}</td><td class="l">${val(l.to)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`);
  }
  /** 상품상세 위 안내: 이전 버전 조회 중(읽기 전용) · 버전 승계 · EPC 변경 확인 필요 */
  function verNotice() {
    if (!isCurVer()) { const st = stOf(VIEWVER);
      return `<div class="call ev-call"><b>${esc(fv(VIEWVER))} 조회 중 · 읽기 전용</b><span>그 버전의 BO 설정(미노출 ${Object.keys(st.off).length}건 · BO 수정 ${Object.keys(st.ov).length}건)을 보여 줍니다. EPC 값은 프로토타입에서 현재 버전 값으로 표시합니다.</span><button type="button" class="btn sm" data-a="verCur">현재 버전(${esc(fv(p.ver))})으로</button></div>`; }
    const st = stOf(p.ver), n = Object.keys(st.chk || {}).length;
    if (!n && !st.from) return '';
    return `<div class="call ${n ? 'warn' : ''} ev-call"><b>${n ? `EPC 변경 확인 필요 ${n}건` : `${esc(fv(st.from))} BO 설정 승계`}</b><span>${st.from ? `EPC 새 버전(${esc(fv(p.ver))})이 업데이트되어 ${esc(fv(st.from))}의 BO 설정이 승계되었습니다. ` : ''}${n ? 'EPC 값이 바뀐 항목의 BO 수정값은 적용을 멈추고 새 EPC 값을 노출합니다. 해당 영역의 [수정]에서 BO 수정값을 확인하고 저장하세요.' : '바뀐 EPC 값이 없어 BO 설정을 그대로 씁니다.'}</span></div>`;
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
    const ph = `<div class="ph"><h1 class="h1">EPC 상품 상세</h1><div class="ph-r"><a class="btn pri" href="product-v040.html?view=new&po=${encodeURIComponent(p.id)}" title="이 EPC 상품을 연결 상품으로 넣은 새 전시를 만듭니다">상품 전시 만들기</a></div></div>`;
    const tabs = `<div class="tabs" role="tablist" aria-label="EPC 상품 상세 탭">${TABS.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" class="${TAB === k ? 'on' : ''}" aria-selected="${TAB === k}">${l}</button>`).join('')}</div>`;
    const head = `${crumb(['EPC 상품 관리', '상세'])}${ph}${tabs}`;
    if (TAB === 'hist') return `${head}${histView()}<div class="foot pm3h-foot">${listBtn}</div>`;
    const I = info();
    return `${head}${verNotice()}${basicSec(I)}${dispSec()}${detailSec(I)}${procSec()}<div class="foot pm3h-foot">${listBtn}</div>`;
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

  // ---------- 동작 ----------
  $('#view').addEventListener('click', e => {
    const t = e.target.closest('[data-tab],[data-dtab],[data-pg],[data-a]'); if (!t || t.disabled) return;
    // 아코디언 머리줄의 버튼은 펼침/접힘과 따로 동작한다
    if (t.closest('summary') && t.matches('button')) e.preventDefault();
    if (t.dataset.tab) { if (t.dataset.tab === TAB || !leaveEdit()) return;
      TAB = t.dataset.tab; PAGE = 1;
      const u = new URL(location.href); TAB === 'hist' ? u.searchParams.set('tab', 'hist') : u.searchParams.delete('tab');
      history.replaceState(null, '', u); render(); return; }
    if (t.dataset.dtab) { if (t.dataset.dtab === DTAB || !leaveEdit()) return; DTAB = t.dataset.dtab; render(); return; }
    if (t.dataset.pg) { PAGE = Number(t.dataset.pg); render(); return; }
    const a = t.dataset.a, k = t.dataset.k;
    if (a === 'edOpen') { EDIT = t.dataset.sid; const s = stOf(p.ver); DRAFT = { off: { ...s.off }, ov: JSON.parse(JSON.stringify(s.ov || {})), chk: { ...(s.chk || {}) } }; render(`[data-iv]`); }
    else if (a === 'edCancel') { EDIT = null; DRAFT = null; render(); toast('수정을 취소했습니다.'); }
    else if (a === 'edSave') {
      const all = BO[p.epc] = BO[p.epc] || {}, s0 = all[p.ver] = all[p.ver] || emptySt(), log = [];
      // 이 영역의 EPC 변경 확인 필요 항목: 입력칸 값이 EPC 값과 다르면 BO 수정값으로 적용, 같거나 비우면 EPC 값 사용. 둘 다 확인 필요 해제
      $$chk().forEach(i => { const k = i.dataset.iv, v = i.value.trim(), base = EPCV[k] === '-' ? '' : EPCV[k];
        if (v && v !== base) DRAFT.ov[k] = { v, base }; else delete DRAFT.ov[k]; delete DRAFT.chk[k]; });
      const at = nowStamp(), keys = new Set([...Object.keys(s0.off), ...Object.keys(DRAFT.off), ...Object.keys(s0.ov), ...Object.keys(DRAFT.ov), ...Object.keys(s0.chk || {})]);
      keys.forEach(k => { const lb = LABEL[k] || LABEL[`${k}#0`] || k;
        if (!!s0.off[k] !== !!DRAFT.off[k]) log.push({ at, by: USER, ver: p.ver, k, label: lb, act: DRAFT.off[k] ? '노출 OFF' : '노출 ON', from: s0.off[k] ? 'OFF' : 'ON', to: DRAFT.off[k] ? 'OFF' : 'ON' });
        const o0 = s0.ov[k], o1 = DRAFT.ov[k];
        if ((o0 && o0.v) !== (o1 && o1.v)) log.push({ at, by: USER, ver: p.ver, k, label: lb, act: o1 ? (s0.chk && s0.chk[k] ? 'EPC 변경 확인 · BO 수정값 적용' : 'BO 수정') : 'EPC 값으로 복원', from: o0 ? o0.v : EPCV[k], to: o1 ? o1.v : EPCV[k] });
        if (s0.chk && s0.chk[k] && !DRAFT.chk[k] && !o1) log.push({ at, by: USER, ver: p.ver, k, label: lb, act: 'EPC 변경 확인 · EPC 값 사용', from: s0.chk[k].v, to: EPCV[k] }); });
      if (log.length) { s0.off = DRAFT.off; s0.ov = DRAFT.ov; s0.chk = DRAFT.chk; s0.at = at; s0.by = USER; s0.log = [...(s0.log || []), ...log]; boSave(BO); }
      EDIT = null; DRAFT = null; render(); toast(log.length ? `${log.length}건을 저장했습니다. 미노출 항목은 고객 화면에서 빠지고, BO 수정값이 노출됩니다.` : '바뀐 내용이 없습니다.');
    }
    else if (a === 'verCur') { VIEWVER = p.ver; render(); }
    else if (a === 'iTgl') { DRAFT.off[k] ? delete DRAFT.off[k] : DRAFT.off[k] = true; render(`[data-a="iTgl"][data-k="${CSS.escape(k)}"]`); }
    else if (a === 'iReset') { delete DRAFT.ov[k]; render(`[data-iv="${CSS.escape(k)}"]`); }
    else if (a === 'iResetAll') { if (!confirm(`이 상품 ${fv(p.ver)}의 미노출 · BO 수정값 · 확인 필요 항목을 모두 지우고 EPC 값으로 되돌릴까요?`)) return;
      const all = BO[p.epc] = BO[p.epc] || {}, s0 = all[p.ver] || emptySt(), at = nowStamp();
      all[p.ver] = { off: {}, ov: {}, chk: {}, from: s0.from, at, by: USER, log: [...(s0.log || []), { at, by: USER, ver: p.ver, k: '', label: '전체', act: '전체 EPC 값으로 복원', from: `미노출 ${Object.keys(s0.off).length} · 수정 ${Object.keys(s0.ov).length} · 확인 필요 ${Object.keys(s0.chk || {}).length}`, to: '' }] };
      boSave(BO); render(); toast('모든 항목을 EPC 값으로 복원했습니다.'); }
    else if (a === 'deduct') { const on = !(DED[p.epc]?.on); DED[p.epc] = { on, at: nowStamp(), by: USER }; sv(DKEY, DED); render(); toast(`공제항목 반영을 ${on ? 'ON' : 'OFF'}으로 변경했습니다.`); }
    else if (a === 'repOn') { const d = dispsOf(p).find(x => x.id === +t.dataset.id); const had = !!REP[p.epc];
      REP[p.epc] = { id: d.id, at: nowStamp(), by: USER }; sv(RKEY, REP); render(); toast(`'${String(d.name).replace(/<br\s*\/?>/gi, ' ')}'을(를) 대표 전시 상품으로 ${had ? '변경' : '지정'}했습니다.`); }
    else if (a === 'repOff') { delete REP[p.epc]; sv(RKEY, REP); render(); toast('대표 전시 상품 지정을 해제했습니다.'); }
    else if (a === 'disp') openDispModal(p);
    else if (a === 'verHist') { const I = info();
      openModal('버전 이력', `${p.name} (EPC 상품ID ${p.epc})`, `<div class="ev-tw"><table class="ev-tbl"><thead><tr><th>버전</th><th>운영기간</th><th>구분</th></tr></thead><tbody>${I.vers.slice().reverse().map(v => `<tr><td>${fv(v.v)}</td><td>${v.from} ~ ${v.to || ''}</td><td>${v.v === p.ver ? '현재 버전' : '이전 버전'}</td></tr>`).join('')}</tbody></table></div><p class="ev-note">BSS SB의 버전 이력 상세(S0000005)에 해당. 버전별 운영기간은 화면 확인용 샘플 값임</p>`); }
  });
  // 입력값은 저장 전까지 DRAFT에만 둔다. EPC 값과 같아지면 수정값에서 뺀다
  $('#view').addEventListener('input', e => { const i = e.target.closest('[data-iv]'); if (!i || !DRAFT) return;
    const k = i.dataset.iv, v = i.value.trim(), base = EPCV[k] === '-' ? '' : EPCV[k];
    if (v === base) delete DRAFT.ov[k]; else DRAFT.ov[k] = { v, base }; });
  $('#view').addEventListener('change', e => { if (!e.target.matches('[data-a="ver"]')) return; if (!leaveEdit()) { e.target.value = VIEWVER; return; } VIEWVER = e.target.value; render(); });
  $('#view').addEventListener('keydown', e => { if (!e.target.closest('input[data-iv]')) return;
    if (e.key === 'Enter') { e.preventDefault(); $('[data-a="edSave"]')?.click(); } else if (e.key === 'Escape') $('[data-a="edCancel"]')?.click(); });
  window.addEventListener('beforeunload', e => { if (EDIT) { e.preventDefault(); e.returnValue = ''; } });

  render();
}
