import { useMemo, useState } from 'react';

/* ───────── 오피스텔 계약 조건 + 원하는 세대 찾기 (오피스텔 첫 화면, 히어로 바로 아래) ─────────
   바로가기 주소: https://elife-gosaek84.com/#terms
   - 계약 조건 3단계 (글은 짧게)
   - 원하는 세대 찾기: 타입·층·향을 누르면 배치도에서 그 조건의 남은 세대가 있는 라인이 반짝이고,
     라인을 누르면 그 라인에 남은 층이 보임 (분양가·혜택 금액은 보여 주지 않음)
   세대가 팔리면 AVAIL 에서 그 층 숫자만 지우면 됩니다. 라인 위치·타입·향은 LINES.
   ※ LINES 의 향: 배치도 나침반과 코어(엘리베이터) 위치, 타입별 평면도의 거실 방향으로 읽은 값.
     101동 84A는 북(북동)향, 101동 84B는 남향, 코너 84C는 남서·남동이라 '남향'으로 묶음. 현장 확인 필요. */

const AS_OF = '2026년 12월 기준';
const BADGES = ['시행사 보유분 한정', '입주율 85% 이상'];

// 계약금과 중도금은 한 단계로 묶어 합계로 보여 줌 (30일 안에 4,000만 원)
const TERMS = [
  { when: '계약 후 30일 안에', what: '', amount: '4,000만 원', sub: '계약금 3,000만 원 + 중도금 1,000만 원' },
  { when: '계약금 후 3개월 안에', what: '잔금', amount: '', sub: '' },
];

const LOAN = '대출 60~70% 상담 가능 · 금리 4.5~5%';
// 문의하면 알려 드리는 것
const GETS = ['세대별 분양가', '내 자금에 맞춘 실투자금', '계약 혜택'];
// 문자 문의: 휴대폰 문자 창이 열리고 고른 조건이 미리 적혀 있음 (상담 신청 폼은 그대로 Formspree로)
const SMS_TO = '01033708602';
const smsHref = (text: string) => `sms:${SMS_TO}?&body=${encodeURIComponent(text)}`;

const PLAN = { src: '/photos/officetel/siteplan.jpg', w: 1009, h: 712 };
// 배치도에서 단지 부분만 크게 보여 줌 (그림 기준 px). 휴대폰에서도 라인을 누르기 쉽게
const CROP = { x: 215, y: 150, w: 540, h: 400 };

type Face = '남향' | '동향' | '서향' | '북향';
type Type = '84A' | '84B' | '84C' | '84D';
// 배치도 위 라인 위치 (x, y = 그림 기준 px)
const LINES: { dong: number; line: number; x: number; y: number; type: Type; face: Face }[] = [
  { dong: 101, line: 1, x: 283, y: 215, type: '84A', face: '북향' },
  { dong: 101, line: 2, x: 318, y: 228, type: '84A', face: '북향' },
  { dong: 101, line: 3, x: 287, y: 268, type: '84B', face: '남향' },
  { dong: 101, line: 4, x: 355, y: 238, type: '84A', face: '북향' },
  { dong: 101, line: 5, x: 390, y: 248, type: '84A', face: '북향' },
  { dong: 101, line: 6, x: 348, y: 290, type: '84B', face: '남향' },
  { dong: 101, line: 7, x: 425, y: 258, type: '84A', face: '북향' },
  { dong: 101, line: 8, x: 461, y: 270, type: '84A', face: '북향' },
  { dong: 101, line: 9, x: 430, y: 312, type: '84B', face: '남향' },
  { dong: 101, line: 10, x: 495, y: 282, type: '84A', face: '북향' },
  { dong: 101, line: 11, x: 533, y: 293, type: '84A', face: '북향' },
  { dong: 101, line: 12, x: 500, y: 333, type: '84B', face: '남향' },
  { dong: 101, line: 13, x: 568, y: 302, type: '84A', face: '북향' },
  { dong: 101, line: 14, x: 604, y: 316, type: '84A', face: '북향' },
  { dong: 101, line: 15, x: 572, y: 353, type: '84B', face: '남향' },
  { dong: 102, line: 1, x: 466, y: 500, type: '84A', face: '남향' },
  { dong: 102, line: 2, x: 427, y: 500, type: '84A', face: '남향' },
  { dong: 102, line: 3, x: 437, y: 451, type: '84B', face: '북향' },
  { dong: 102, line: 4, x: 391, y: 500, type: '84A', face: '남향' },
  { dong: 102, line: 5, x: 354, y: 500, type: '84A', face: '남향' },
  { dong: 102, line: 6, x: 386, y: 451, type: '84B', face: '북향' },
  { dong: 102, line: 7, x: 316, y: 500, type: '84A', face: '남향' },
  { dong: 102, line: 8, x: 270, y: 500, type: '84C', face: '남향' },
  { dong: 102, line: 9, x: 275, y: 451, type: '84A', face: '서향' },
  { dong: 102, line: 10, x: 275, y: 413, type: '84A', face: '서향' },
  { dong: 102, line: 11, x: 275, y: 377, type: '84A', face: '서향' },
  { dong: 102, line: 12, x: 322, y: 395, type: '84D', face: '동향' },
  { dong: 103, line: 1, x: 665, y: 375, type: '84A', face: '동향' },
  { dong: 103, line: 2, x: 665, y: 414, type: '84A', face: '동향' },
  { dong: 103, line: 3, x: 665, y: 451, type: '84A', face: '동향' },
  { dong: 103, line: 4, x: 663, y: 500, type: '84C', face: '남향' },
  { dong: 103, line: 5, x: 624, y: 500, type: '84A', face: '남향' },
  { dong: 103, line: 6, x: 589, y: 500, type: '84A', face: '남향' },
  { dong: 103, line: 7, x: 552, y: 500, type: '84A', face: '남향' },
];

// 남은 세대: '동-라인' → 남은 층 (시행사 보유분 목록 2026-12-15 기준 38세대, 103동 1107호 판매로 제외. 호수 끝 두 자리 = 라인, 앞자리 = 층)
const AVAIL: Record<string, number[]> = {
  '101-1': [7, 14],
  '101-3': [8],
  '101-9': [14],
  '101-10': [14],
  '101-11': [11],
  '101-12': [12],
  '101-13': [11, 13],
  '101-15': [7, 11, 14],
  '102-1': [11],
  '102-2': [12],
  '102-4': [3, 14],
  '102-6': [3],
  '102-7': [14],
  '102-8': [4],
  '102-9': [6],
  '102-11': [11, 13],
  '102-12': [8],
  '103-2': [6],
  '103-3': [2, 9, 10, 14],
  '103-4': [3, 4, 10, 11],
  '103-5': [9, 11],
  '103-6': [10],
  '103-7': [8, 9, 14],
};

const FLOORS = [
  { label: '저층', sub: '2~5층', min: 2, max: 5 },
  { label: '중층', sub: '6~10층', min: 6, max: 10 },
  { label: '고층', sub: '11~14층', min: 11, max: 14 },
];
const TYPES: Type[] = ['84A', '84B', '84C', '84D'];
const FACES: Face[] = ['남향', '동향', '서향', '북향'];
const TYPE_COLOR: Record<Type, string> = { '84A': '#F0954A', '84B': '#1FB5C1', '84C': '#9A7CC4', '84D': '#E8549B' };

export default function OfficetelTerms() {
  const [type, setType] = useState<Type | ''>('');
  const [floor, setFloor] = useState('');
  const [face, setFace] = useState<Face | ''>('');
  const [sel, setSel] = useState<number[]>([]); // 고른 층 (여러 개)

  const band = FLOORS.find((f) => f.label === floor);
  // 타입·층·향을 모두 골라야 배치도가 반짝임 (한꺼번에 너무 많이 보이지 않게)
  const left = [type, floor, face].filter((v) => !v).length;
  const hits = useMemo(() => {
    const out: Record<string, number[]> = {};
    if (!type || !floor || !face) return out;
    for (const l of LINES) {
      const key = `${l.dong}-${l.line}`;
      if ((type && l.type !== type) || (face && l.face !== face)) continue;
      const fl = (AVAIL[key] || []).filter((n) => !band || (n >= band.min && n <= band.max));
      if (fl.length) out[key] = fl;
    }
    return out;
  }, [type, face, band]);
  const count = Object.values(hits).reduce((a: number, b: number[]) => a + b.length, 0);
  const picked = [type, floor, face].filter(Boolean).join(' · ');
  // 조건에 맞는 세대를 층으로 묶음 (낮은 층부터). 같은 층이 두 곳이면 한 덩어리로. 동·라인은 화면에 보여 주지 않음
  const byFloor = new Map<number, string[]>();
  for (const [key, fl] of Object.entries(hits)) for (const n of fl as number[]) byFloor.set(n, [...(byFloor.get(n) || []), key]);
  const units = [...byFloor.entries()].sort((a, b) => a[0] - b[0]).map(([floor, keys]) => ({ floor, keys }));
  const selKeys = new Set(units.filter((u) => sel.includes(u.floor)).flatMap((u) => u.keys));
  const toggleUnit = (floor: number) => setSel((p) => (p.includes(floor) ? p.filter((x) => x !== floor) : [...p, floor]));
  // 배치도 점을 누르면 그 자리에 남은 층을 한꺼번에 고르기/풀기
  const toggleLine = (key: string) => {
    const fl = hits[key] || [];
    setSel((p) => (fl.every((n) => p.includes(n)) ? p.filter((x) => !fl.includes(x)) : [...new Set([...p, ...fl])]));
  };

  const pick = <T,>(cur: T, v: T, set: (x: T) => void, empty: T) => { set(cur === v ? empty : v); setSel([]); };

  // 상담 예약: 아래 상담 신청 칸으로 내려가면서 관심 항목을 '오피스텔'로 미리 골라 둠 (폼·저장 항목은 그대로)
  // 고른 세대가 있으면 상담 칸의 메모(희망 시간 옆 글칸)에 "관심 84A·북향 7·9층"처럼 미리 적어 둠. 손님이 지우거나 고칠 수 있음
  const toForm = (note = '') => {
    try { sessionStorage.setItem('storeAskRoom', '오피스텔-기타'); } catch { /* 무시 */ }
    window.dispatchEvent(new CustomEvent('store-ask', { detail: { room: '오피스텔-기타' } }));
    if (note) {
      try { sessionStorage.setItem('officetelAskNote', note); } catch { /* 무시 */ }
      window.dispatchEvent(new CustomEvent('officetel-ask', { detail: { note } }));
    }
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const chosenFloors = units.map((u) => u.floor).filter((n) => sel.includes(n));
  const note = chosenFloors.length ? `관심 ${type}·${face} ${chosenFloors.join('·')}층` : '';
  const smsText = `[e편한세상 시티 고색 오피스텔] ${
    chosenFloors.length ? `${type}·${face} ${chosenFloors.join('·')}층 세대` : [type, floor, face].filter(Boolean).length ? `${[type, floor, face].filter(Boolean).join('·')} 세대` : '84㎡ 3룸'
  } 혜택과 상담 받고 싶어요.`;

  const chips = <T extends string>(items: { v: T; t: string; c?: string }[], cur: T | '', set: (x: T | '') => void, track: string) => (
    <div className="ot-chips">
      {items.map((it) => (
        <button key={it.v} type="button" aria-pressed={cur === it.v} className={`ot-chip ${cur === it.v ? 'on' : ''}`}
          data-track="officetel_pick" data-track-id={`${track}:${it.v}`} onClick={() => pick(cur, it.v, set, '' as T | '')}>
          {it.c && <i style={{ background: it.c }} aria-hidden="true" />}
          {it.t}
        </button>
      ))}
    </div>
  );

  return (
    <section id="terms" className="ot-terms" aria-labelledby="ot-terms-h">
      <style>{CSS}</style>
      <div className="ot-in">
        <div className="ot-head">
          <h2 id="ot-terms-h" className="ot-h">계약 조건</h2>
          <span className="ot-asof">{AS_OF}</span>
          <ul className="ot-badges">{BADGES.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>

        <ol className="ot-steps">
          {TERMS.map((t, i) => (
            <li key={t.when} className="ot-step">
              <span className="ot-no" aria-hidden="true">{i + 1}</span>
              <span className="ot-when">{t.when}</span>
              <span className="ot-what">{t.what}{t.amount && <b>{t.amount}</b>}</span>
              {t.sub && <span className="ot-sub">{t.sub}</span>}
            </li>
          ))}
        </ol>
        <p className="ot-loan">{LOAN}</p>

        {/* 원하는 세대 찾기 ("남은 세대"라는 말은 쓰지 않음) */}
        <div className="ot-find">
          <div className="ot-ctrl">
            <p className="ot-k">원하는 조건으로 세대 찾기</p>
            <div className="ot-row"><span className="ot-rl">타입</span>{chips(TYPES.map((v) => ({ v, t: v, c: TYPE_COLOR[v] })), type, setType, 'type')}</div>
            <div className="ot-row"><span className="ot-rl">층</span>{chips(FLOORS.map((f) => ({ v: f.label, t: f.label })), floor, setFloor, 'floor')}</div>
            <div className="ot-row"><span className="ot-rl">향</span>{chips(FACES.map((v) => ({ v, t: v })), face, setFace as (x: string) => void, 'face')}</div>
            {/* 남은 세대 수는 보여 주지 않음 (타입별 재고가 드러나지 않게). 반짝이는 라인만 */}
            <p className="ot-hint" aria-live="polite">
              {left === 3 ? '타입·층·향을 모두 고르면 배치도에 맞는 세대가 반짝여요'
                : left ? `${left}개만 더 골라 주세요`
                : count ? '원하는 세대를 골라 주세요 (여러 개 가능)' : '이 조건은 지금 없어요. 비슷한 세대를 찾아 드릴게요'}
            </p>
          </div>

          <div className="ot-plan">
            <div className="ot-map" style={{ paddingBottom: `${(CROP.h / CROP.w) * 100}%` }}>
              <img src={PLAN.src} alt="e편한세상 시티 고색 단지 배치도" decoding="async"
                style={{ width: `${(PLAN.w / CROP.w) * 100}%`, left: `${(-CROP.x / CROP.w) * 100}%`, top: `${(-CROP.y / CROP.h) * 100}%` }} />
              {LINES.map((l) => {
                const key = `${l.dong}-${l.line}`;
                const on = !!hits[key];
                return (
                  <button key={key} type="button" disabled={!on}
                    className={`ot-dot ${on ? 'on' : ''} ${selKeys.has(key) ? 'sel' : ''}`}
                    style={{ left: `${((l.x - CROP.x) / CROP.w) * 100}%`, top: `${((l.y - CROP.y) / CROP.h) * 100}%` }}
                    aria-label={on ? `${l.type} ${l.face} ${hits[key].map((n) => `${n}층`).join(' ')} 보기` : undefined}
                    data-track="officetel_line" data-track-id={key}
                    onClick={() => toggleLine(key)} />
                );
              })}
            </div>
          </div>

          {/* 고른 세대 (PC: 왼쪽 아래 / 휴대폰: 배치도 아래) */}
          <div className="ot-res">
            {units.length ? (
              <div className="ot-card" role="group" aria-label="조건에 맞는 세대">
                {/* 동·라인은 보여 주지 않고 타입·층·향으로만. 눌러서 여러 개 고르기 */}
                <div className="ot-fl">
                  {units.map((u) => {
                    const on = sel.includes(u.floor);
                    return (
                      <button key={u.floor} type="button" aria-pressed={on} className={`ot-u ${on ? 'on' : ''}`}
                        data-track="officetel_unit" data-track-id={`${type}-${u.floor}-${face}`} onClick={() => toggleUnit(u.floor)}>
                        {on && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
                        {type} · {u.floor}층 · {face}
                      </button>
                    );
                  })}
                </div>
                <div className="ot-acts">
                  <a className="ot-sms" href={smsHref(smsText)} data-track="officetel_sms" data-track-id={`units:${sel.length}`}>문자로 바로 문의</a>
                  <button type="button" className="ot-ask" onClick={() => toForm(note)}
                    data-track="officetel_consult" data-track-id={`units:${sel.length}`}>
                    {sel.length ? '고른 세대로 상담 예약 →' : '이 조건으로 상담 예약 →'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="ot-card ot-empty">{left ? '고른 세대가 여기 나와요' : '비슷한 조건의 세대를 상담 때 찾아 드려요'}</div>
            )}
            <p className="ot-cap">향은 거실 기준이며, 정확한 향은 상담 때 안내해 드려요</p>
          </div>
        </div>

        <div className="ot-foot">
          <p className="ot-note">
            {picked ? <><b>{picked}</b> 세대, 문의하시면 바로 알려 드려요</> : '문의하시면 바로 알려 드려요'}
          </p>
          {/* 문의하면 받는 것 3가지 (금액은 홈페이지에 쓰지 않고 상담 때 세대별로) */}
          <ul className="ot-gets">
            {GETS.map((g) => (
              <li key={g}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
                {g}
              </li>
            ))}
          </ul>
          <div className="ot-btns">
            <a href="tel:031-293-1073" data-track-area="officetel_terms" className="ot-call" aria-label="방문 예약 전화 031)293-1073">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></svg>
              <span>전화로 방문 예약</span>
              <b>031)293-1073</b>
            </a>
            <button type="button" className="ot-form" data-track="officetel_consult" data-track-id="terms" onClick={toForm}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
              상담 예약 남기기
            </button>
            <a className="ot-form ot-sms-foot" href={smsHref(smsText)} data-track="officetel_sms" data-track-id="foot">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z" /></svg>
              문자로 문의하기
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

const CSS = `
.ot-terms{background:#fff;border-top:1px solid #E7E5E4;border-bottom:1px solid #E7E5E4;scroll-margin-top:72px}
.ot-in{max-width:1280px;margin:0 auto;padding:36px 40px}
.ot-head{display:flex;align-items:baseline;flex-wrap:wrap;gap:8px 12px}
.ot-h{margin:0;font-size:24px;font-weight:800;letter-spacing:-.6px;color:#0F1C3A}
.ot-asof{font-size:13px;color:#71717A}
.ot-badges{list-style:none;margin:0 0 0 auto;padding:0;display:flex;flex-wrap:wrap;gap:6px;align-self:center}
.ot-badges li{font-size:13px;font-weight:700;color:#D24A0E;background:#FFF1E8;border:1px solid #FFD2BA;border-radius:999px;padding:5px 11px}
.ot-steps{list-style:none;margin:20px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,1fr);max-width:560px;border-top:2px solid #FF671D} /* 선은 짧게: 두 단계만 */
.ot-step{position:relative;display:flex;flex-direction:column;gap:6px;padding:18px 20px 4px 0}
.ot-step+.ot-step{padding:18px 0 4px;align-items:flex-end;text-align:right} /* 2단계(잔금)는 선 끝에 */
.ot-no{position:absolute;top:-13px;left:0;width:24px;height:24px;border-radius:50%;background:#FF671D;color:#fff;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center}
.ot-step+.ot-step .ot-no{left:auto;right:0}
.ot-when{font-size:14px;font-weight:600;color:#71717A}
.ot-what{display:flex;align-items:baseline;gap:8px;font-size:18px;font-weight:700;color:#0F1C3A}
.ot-what b{font-size:28px;font-weight:800;letter-spacing:-.6px;color:#0F1C3A}
.ot-sub{font-size:14px;font-weight:600;color:#71717A}
.ot-loan{margin:14px 0 0;font-size:14px;font-weight:600;color:#3F3F46}

/* 원하는 세대 찾기 */
.ot-find{display:grid;grid-template-columns:1fr minmax(0,520px);grid-template-areas:"ctrl plan" "res plan";grid-template-rows:auto 1fr;gap:16px 28px;margin-top:24px;padding:24px;border-radius:6px;background:#F6F4EF}
.ot-ctrl{grid-area:ctrl}
.ot-plan{grid-area:plan}
.ot-res{grid-area:res;display:flex;flex-direction:column;justify-content:flex-end;gap:8px}
.ot-empty{justify-content:center;min-height:58px;font-size:14px;font-weight:600;color:#A8A29E;background:transparent;border:1.5px dashed #D6D3D1}
.ot-ctrl{display:flex;flex-direction:column;gap:12px}
.ot-k{margin:0;font-size:17px;font-weight:800;color:#0F1C3A}
.ot-row{display:flex;align-items:center;gap:12px}
.ot-rl{flex:none;width:30px;font-size:13px;font-weight:700;color:#71717A}
.ot-chips{display:flex;flex-wrap:wrap;gap:6px}
.ot-chip{display:inline-flex;align-items:center;gap:6px;font-family:inherit;font-size:14px;font-weight:700;color:#0F1C3A;background:#fff;border:1.5px solid #E7E5E4;border-radius:999px;padding:7px 12px;cursor:pointer;transition:background .15s,border-color .15s,color .15s}
.ot-chip i{width:9px;height:9px;border-radius:2px}
.ot-chip:hover{border-color:#0F1C3A}
.ot-chip.on{background:#0F1C3A;border-color:#0F1C3A;color:#fff}
.ot-chip:focus-visible{outline:3px solid #FF671D;outline-offset:2px}
.ot-hint{margin:6px 0 0;font-size:15px;font-weight:600;color:#3F3F46}

.ot-plan{display:flex;flex-direction:column;gap:10px;min-width:0}
.ot-map{position:relative;width:100%;height:0;border-radius:6px;overflow:hidden;background:#1a1d24}
.ot-map img{position:absolute;max-width:none;height:auto;filter:saturate(.9) contrast(1.03)}
.ot-dot{position:absolute;width:5.6%;aspect-ratio:1;min-width:18px;transform:translate(-50%,-50%);border-radius:50%;border:0;padding:0;background:transparent;pointer-events:none}
.ot-dot.on{pointer-events:auto;cursor:pointer;background:rgba(255,103,29,.35);box-shadow:0 0 0 2px #FF671D,0 0 14px 4px rgba(255,170,90,.9);animation:otGlow 1.4s ease-in-out infinite}
.ot-dot.sel{background:#FF671D;box-shadow:0 0 0 3px #fff,0 0 18px 6px rgba(255,170,90,1);animation:none}
@keyframes otGlow{0%,100%{box-shadow:0 0 0 2px #FF671D,0 0 6px 1px rgba(255,170,90,.6)}50%{box-shadow:0 0 0 2px #FF671D,0 0 18px 7px rgba(255,170,90,1)}}
.ot-dot:focus-visible{outline:3px solid #fff;outline-offset:2px}
.ot-card{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;padding:12px 14px;border-radius:6px;background:#fff;border:1px solid #E7E5E4}
.ot-fl{margin:0;display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:13px;color:#71717A}
.ot-fl{width:100%}
.ot-u{display:inline-flex;align-items:center;gap:5px;font-family:inherit;font-size:15px;font-weight:800;color:#0F1C3A;background:#FFF1E8;border:1.5px solid #FFD2BA;border-radius:999px;padding:7px 13px;cursor:pointer;transition:background .15s,border-color .15s,color .15s}
.ot-u:hover{border-color:#FF671D}
.ot-u.on{background:#FF671D;border-color:#FF671D;color:#fff}
.ot-u:focus-visible{outline:3px solid #0F1C3A;outline-offset:2px}
.ot-acts{display:flex;align-items:center;gap:16px;margin-left:auto}
.ot-sms{display:none;font-size:14px;font-weight:800;color:#D24A0E;text-decoration:underline;text-underline-offset:4px}
.ot-sms-foot{display:none}
.ot-ask{border:0;background:none;font-family:inherit;font-size:14px;font-weight:800;color:#0F1C3A;cursor:pointer;padding:4px 0;text-decoration:underline;text-underline-offset:4px}
.ot-cap{margin:0;font-size:12px;color:#A8A29E}

.ot-foot{display:flex;flex-direction:column;align-items:center;gap:18px;margin-top:40px;text-align:center}
.ot-note{margin:0;font-size:16px;color:#3F3F46}
.ot-note b{color:#0F1C3A;font-weight:800}
.ot-gets{list-style:none;margin:-4px 0 4px;padding:0;display:flex;flex-wrap:wrap;justify-content:center;gap:8px 20px}
.ot-gets li{display:inline-flex;align-items:center;gap:6px;font-size:16px;font-weight:800;color:#0F1C3A}
.ot-gets svg{color:#FF671D}
.ot-btns{display:flex;flex-direction:column;align-items:center;gap:10px}
.ot-call{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-width:360px;padding:16px 28px;border-radius:999px;background:#FF671D;color:#fff;text-decoration:none;box-shadow:0 10px 20px -12px rgba(232,90,18,.8)}
.ot-call span{font-size:14px;font-weight:700}
.ot-call b{font-size:18px;font-weight:800;letter-spacing:-.3px}
.ot-call:hover{background:#E85A12}
.ot-call:focus-visible{outline:3px solid #0F1C3A;outline-offset:3px}
.ot-form{display:inline-flex;align-items:center;gap:6px;border:0;background:none;padding:4px 8px;font-family:inherit;font-size:14px;font-weight:700;color:#3F3F46;cursor:pointer;text-decoration:underline;text-underline-offset:4px;text-decoration-color:#D6D3D1}
.ot-form:hover{color:#0F1C3A;text-decoration-color:#0F1C3A}
.ot-form:focus-visible{outline:3px solid #FF671D;outline-offset:2px;border-radius:4px}

@media (max-width:1023px){.ot-find{grid-template-columns:1fr;grid-template-areas:"ctrl" "plan" "res";grid-template-rows:auto}}
@media (max-width:767px){
  .ot-in{padding:28px 20px}
  .ot-h{font-size:21px}
  .ot-badges{margin:4px 0 0;width:100%}
  .ot-steps{max-width:none;grid-template-columns:1fr;border-top:0;border-left:2px solid #FF671D;margin-left:11px}
  .ot-step,.ot-step+.ot-step{padding:0 0 18px 24px;border-left:0;align-items:flex-start;text-align:left}
  .ot-step:last-child{padding-bottom:0}
  .ot-no,.ot-step+.ot-step .ot-no{top:-2px;left:-13px;right:auto}
  .ot-what b{font-size:22px}
  .ot-find{margin:20px -20px 0;padding:20px;border-radius:0}
  .ot-dot{min-width:22px}
  .ot-foot{align-items:stretch;margin-top:28px;gap:14px}
  .ot-btns{align-items:stretch}
  .ot-call{min-width:0}
  .ot-form{align-self:center}
  /* 문자 문의는 휴대폰에서만 (PC는 문자 앱이 없어서) */
  .ot-sms{display:inline}
  .ot-sms-foot{display:inline-flex}
  .ot-btns{flex-direction:column}
  .ot-gets{flex-direction:column;align-items:flex-start;gap:8px;margin:0 0 4px}
  .ot-note{text-align:left}
  .ot-acts{width:100%;justify-content:space-between}
}
@media (prefers-reduced-motion:reduce){.ot-dot.on{animation:none}.ot-chip{transition:none}}
`;
