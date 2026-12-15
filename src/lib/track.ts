/* Google Analytics 이벤트 보내기
   - 개인정보(이름·전화번호)는 절대 보내지 않습니다. 호실·버튼 위치 같은 정보만 보냅니다.
   - 사이트 전체에서 한 번만 클릭을 지켜봅니다:
     1) 전화번호(tel:) 링크를 누르면 → click_call (어디서 눌렀는지 click_location)
     2) data-track 이름표가 붙은 것을 누르면 → select_content (content_type = 종류, content_id = 무엇)
   - 상담 신청 저장에 성공하면 → trackLead() 로 generate_lead */

type Gtag = (...args: unknown[]) => void;

export function track(event: string, params: Record<string, string> = {}) {
  try {
    const g = (window as unknown as { gtag?: Gtag }).gtag;
    if (typeof g === 'function') g('event', event, { ...params, transport_type: 'beacon' });
  } catch {
    /* GA가 막혀 있어도 사이트는 그대로 동작 */
  }
}

// 상담 신청 완료 (formLocation: 'contact_section' | 'bottom_bar')
export function trackLead(formLocation: string, interest: string) {
  track('generate_lead', { form_location: formLocation, lead_interest: interest.slice(0, 64) });
}

// 전화번호를 어디서 눌렀는지 찾기
function areaOf(el: Element): string {
  const tagged = el.closest('[data-track-area]')?.getAttribute('data-track-area');
  if (tagged) return tagged;
  if (el.closest('nav, header')) return 'header';
  if (el.closest('footer')) return 'footer';
  const sec = el.closest('section[id]')?.id;
  if (sec) return sec;
  return 'page';
}

let started = false;

export function initClickTracking() {
  if (started || typeof document === 'undefined') return;
  started = true;
  document.addEventListener(
    'click',
    (e) => {
      const t = e.target as Element | null;
      if (!t || !t.closest) return;

      const tel = t.closest('a[href^="tel:"]');
      if (tel) {
        track('click_call', { click_location: areaOf(tel) });
        return;
      }

      const item = t.closest('[data-track]');
      if (item) {
        const type = item.getAttribute('data-track') || '';
        const id = (item.getAttribute('data-track-id') || '').trim().slice(0, 64);
        if (type) track('select_content', { content_type: type, content_id: id });
      }
    },
    true,
  );
}
