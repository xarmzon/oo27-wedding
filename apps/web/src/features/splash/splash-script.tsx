import { ScriptOnce } from '@tanstack/react-router';

/**
 * Shows the splash on a first visit. The envelope, a link to a section, a browser that blocks
 * storage and a wish for less motion all skip it. The splash isn't on the page yet, so this listens for it.
 *
 * It also marks a guest who already signed up, so they never see the empty form (join-card.tsx).
 */
const decide = `(() => {
  const root = document.documentElement;
  try {
    if (localStorage.getItem('oo27-guests')) root.dataset.joined = '';
    if (/^\\/invite\\/?$/.test(location.pathname)) localStorage.setItem('oo27-welcomed', '1');
    if (location.pathname !== '/' || location.hash || localStorage.getItem('oo27-welcomed')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    localStorage.setItem('oo27-welcomed', '1');
  } catch { return; }
  const hide = () => { delete root.dataset.splash; };
  root.dataset.splash = '';
  document.addEventListener('click', (event) => { if (event.target.closest('#splash')) hide(); });
  document.addEventListener('animationend', (event) => { if (event.target.id === 'splash') hide(); });
})()`;

/**
 * Goes first in the head. In the body it either lets the page flash before the splash, or makes the
 * browser paint before it reaches the photo.
 */
export const SplashScript = () => <ScriptOnce>{decide}</ScriptOnce>;
