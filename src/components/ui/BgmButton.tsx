import { useEffect, useState } from 'react';
import { VolumeX } from 'lucide-react';

/* 배경음악 켜기·끄기 버튼
   - 브라우저 정책상 소리 있는 자동재생은 방문자가 화면을 한 번 누르거나 키를 누른 뒤에 시작됩니다.
   - 켜지면 10초 동안 버튼이 반짝이고 "음악 끄기" 안내가 보입니다.
   - 끄면 이 기기에서는 다음 방문 때도 꺼진 상태로 유지됩니다.
   - 놀라지 않게 아주 작게 시작해 10초쯤에 걸쳐 천천히 커집니다.
     (아이폰은 사이트에서 음량을 못 바꿔서, 음악 파일 자체에도 앞 6초 서서히 커지는 효과를 넣었습니다) */

const SRC = '/audio/elife-bgm.mp3';
const VOLUME = 0.2;     // 최종 음량
const SOFT = 0.04;      // 시작 음량 (아주 작게)
const KEY_OFF = 'bgm-off';
const HINT_MS = 10000;

type BgmState = { on: boolean; playing: boolean; hint: boolean };

let audio: HTMLAudioElement | null = null;
let state: BgmState = { on: true, playing: false, hint: false };
let started = false;
let hinted = false;
let resumeOnShow = false;
let fadeTimer: number | undefined;
let removeKick: () => void = () => {};
const subs = new Set<(s: BgmState) => void>();

const emit = (patch: Partial<BgmState>) => {
  state = { ...state, ...patch };
  subs.forEach((f) => f(state));
};
const readKey = (k: string) => {
  try { return localStorage.getItem(k); } catch { return null; }
};
const writeKey = (k: string, v: string) => {
  try { localStorage.setItem(k, v); } catch { /* 저장 안 되는 브라우저는 무시 */ }
};

function getAudio() {
  if (!audio) {
    audio = new Audio(SRC);
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0;
    audio.addEventListener('playing', () => emit({ playing: true }));
    audio.addEventListener('pause', () => emit({ playing: false }));
  }
  return audio;
}

function fadeTo(target: number, ms: number, done?: () => void) {
  const a = getAudio();
  window.clearInterval(fadeTimer);
  const steps = Math.max(1, Math.round(ms / 50));
  const from = a.volume;
  let i = 0;
  fadeTimer = window.setInterval(() => {
    i += 1;
    a.volume = Math.min(1, Math.max(0, from + (target - from) * (i / steps)));
    if (i >= steps) {
      window.clearInterval(fadeTimer);
      done?.();
    }
  }, 50);
}

function play() {
  const a = getAudio();
  a.play()
    .then(() => {
      removeKick();
      fadeTo(SOFT, 1500, () => fadeTo(VOLUME, 9000)); // 작게 시작 → 천천히 커짐
      if (!hinted) {
        hinted = true;
        emit({ hint: true });
        window.setTimeout(() => emit({ hint: false }), HINT_MS);
      }
    })
    .catch(() => { /* 아직 화면을 누르기 전이면 막힘: 첫 터치 때 다시 시도 */ });
}

function stop() {
  fadeTo(0, 400, () => getAudio().pause());
}

function init() {
  if (started) return;
  started = true;
  if (readKey(KEY_OFF) === '1') {
    emit({ on: false });
    return;
  }
  // 첫 터치·클릭·키 입력 때 재생 시도. 재생에 성공할 때까지 계속 기다림
  const events = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;
  const kick = () => {
    if (state.on && !state.playing) play();
  };
  removeKick = () => events.forEach((e) => window.removeEventListener(e, kick, true));
  events.forEach((e) => window.addEventListener(e, kick, true));
  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    if (document.hidden) {
      resumeOnShow = !audio.paused;
      audio.pause();
    } else if (resumeOnShow && state.on) {
      audio.play().catch(() => {});
    }
  });
  play(); // 자동재생을 허용하는 브라우저는 바로 시작
}

function toggle() {
  emit({ hint: false });
  if (state.on) {
    writeKey(KEY_OFF, '1');
    emit({ on: false });
    stop();
  } else {
    writeKey(KEY_OFF, '0');
    emit({ on: true });
    play();
  }
}

const CSS = `
.bgm-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;flex:none;border-radius:50%;border:1px solid #E7E5E4;background:#fff;color:#0F1C3A;cursor:pointer;padding:0;transition:border-color .2s}
.bgm-btn:hover{border-color:#FF671D}
.bgm-eq{display:flex;align-items:flex-end;gap:2px;height:14px}
.bgm-eq i{display:block;width:3px;border-radius:2px;background:#FF671D;animation:bgmEq .9s ease-in-out infinite}
.bgm-eq i:nth-child(1){height:6px}
.bgm-eq i:nth-child(2){height:14px;animation-delay:.2s}
.bgm-eq i:nth-child(3){height:9px;animation-delay:.4s}
@keyframes bgmEq{0%,100%{transform:scaleY(.45)}50%{transform:scaleY(1)}}
.bgm-eq i{transform-origin:bottom}
.bgm-hint{border-color:#FF671D;animation:bgmRing 1.2s ease-out infinite}
@keyframes bgmRing{0%{box-shadow:0 0 0 0 rgba(255,103,29,.55)}100%{box-shadow:0 0 0 12px rgba(255,103,29,0)}}
.bgm-tip{position:absolute;top:calc(100% + 8px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#0F1C3A;color:#fff;font-size:12px;font-weight:700;line-height:1;padding:7px 10px;border-radius:6px;pointer-events:none;animation:bgmTip .3s ease-out}
.bgm-tip::before{content:"";position:absolute;top:-4px;left:50%;width:8px;height:8px;background:#0F1C3A;transform:translateX(-50%) rotate(45deg)}
@keyframes bgmTip{from{opacity:0;transform:translate(-50%,-4px)}to{opacity:1;transform:translate(-50%,0)}}
@media (prefers-reduced-motion:reduce){.bgm-eq i,.bgm-hint{animation:none}}
`;

export default function BgmButton() {
  const [s, setS] = useState<BgmState>(state);
  useEffect(() => {
    subs.add(setS);
    setS(state);
    init();
    return () => { subs.delete(setS); };
  }, []);
  const active = s.on && s.playing;
  return (
    <button
      type="button"
      onClick={toggle}
      data-track="bgm"
      data-track-id={active ? 'off' : 'on'}
      aria-pressed={active}
      aria-label={active ? '배경음악 끄기' : '배경음악 켜기'}
      title={active ? '배경음악 끄기' : '배경음악 켜기'}
      className={`bgm-btn${s.hint && active ? ' bgm-hint' : ''}`}
    >
      <style>{CSS}</style>
      {active ? (
        <span className="bgm-eq" aria-hidden="true"><i /><i /><i /></span>
      ) : (
        <VolumeX className="h-[17px] w-[17px]" aria-hidden="true" />
      )}
      {s.hint && active && <span className="bgm-tip">음악 끄기</span>}
    </button>
  );
}
