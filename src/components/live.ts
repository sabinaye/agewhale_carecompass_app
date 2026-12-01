// Polite live-region announcements for state changes that are not otherwise spoken.
export function announce(text: string) {
  const el = document.getElementById('live-region');
  if (!el) return;
  el.textContent = '';
  window.setTimeout(() => { el.textContent = text; }, 50);
}

/** Scroll the page or, in the desktop phone frame, the frame itself. */
export function scrollToTop() {
  window.scrollTo(0, 0);
  document.querySelector('.app')?.scrollTo?.(0, 0);
}
