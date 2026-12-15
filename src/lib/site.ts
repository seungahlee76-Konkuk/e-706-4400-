/* ───────── 주소 두 개, 사이트 하나 ─────────
   상가:     https://elife-gosaek.com      (/store, /store/location, /store/overview)
   오피스텔: https://elife-gosaek84.com    (/, /units, /overview, /people)

   사이트 안에서는 예전처럼 '/officetel/units' 같은 주소로 생각하고,
   손님 주소창에 보이는 주소만 아래 함수로 바꿔 줍니다.
   - 오피스텔 주소(elife-gosaek84.com)에서는 '/officetel' 을 떼고 보여 줌
   - 상가 주소에서 오피스텔로 가면 오피스텔 주소로, 오피스텔 주소에서 상가로 가면 상가 주소로 이동
   - 미리보기(AI Studio, *.netlify.app, localhost)에서는 지금처럼 한 주소 안에서 움직임 */

export const STORE_ORIGIN = 'https://elife-gosaek.com';
export const OT_ORIGIN = 'https://elife-gosaek84.com';

const host = () => (typeof window === 'undefined' ? '' : window.location.hostname.toLowerCase());

/** 지금 오피스텔 주소(elife-gosaek84.com)로 들어와 있는지 */
export const isOtHost = () => /(^|\.)elife-gosaek84\.com$/.test(host());
/** 지금 상가 주소(elife-gosaek.com)로 들어와 있는지 */
export const isStoreHost = () => /(^|\.)elife-gosaek\.com$/.test(host());

const SHARED = ['/privacy'];

function split(to: string) {
  const i = to.search(/[?#]/);
  return i < 0 ? { p: to, rest: '' } : { p: to.slice(0, i), rest: to.slice(i) };
}

/** 사이트 안 주소('/officetel/units#x')를 손님에게 보일 주소로 바꿈 */
export function toUrl(to: string): { href: string; external: boolean } {
  const { p, rest } = split(to);
  const isOt = p === '/officetel' || p.startsWith('/officetel/');
  const otPath = isOt ? p.replace(/^\/officetel/, '') || '/' : p;
  if (isOtHost()) {
    if (isOt) return { href: otPath + rest, external: false };
    if (SHARED.includes(p) || p === '') return { href: to, external: false };
    return { href: STORE_ORIGIN + p + rest, external: true };
  }
  if (isStoreHost() && isOt) return { href: OT_ORIGIN + otPath + rest, external: true };
  return { href: to, external: false };
}

/** 주소창 주소를 사이트 안 주소로 바꿈 (오피스텔 주소에서만 '/officetel' 을 붙임) */
export function fromUrl(pathname: string): string {
  if (!isOtHost() || SHARED.includes(pathname) || pathname.startsWith('/officetel')) return pathname;
  return pathname === '/' ? '/officetel' : `/officetel${pathname}`;
}
