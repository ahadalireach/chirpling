// Shared by every page: the header (light/dark button, phone menu, the link for the part of the page in view).

export function wireHeader(): void {
  wireTheme();
  wireNav();
  warmLinks();
}

/**
 * Pages open without a wait: browsers that read the speculation rules in the page head get the next page
 * ready while the pointer rests on a link. Others get it fetched ahead the same way.
 */
function warmLinks(): void {
  const S = HTMLScriptElement as typeof HTMLScriptElement & { supports?: (type: string) => boolean };
  if (S.supports?.('speculationrules')) return;
  const done = new Set<string>([location.pathname]);
  const warm = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a || a.origin !== location.origin || a.hasAttribute('download')) return;
    if (done.has(a.pathname) || a.pathname.startsWith('/api/')) return;
    done.add(a.pathname);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = a.pathname;
    document.head.append(link);
  };
  document.addEventListener('pointerover', warm, { passive: true });
  document.addEventListener('touchstart', warm, { passive: true });
  document.addEventListener('focusin', warm);
}

function wireTheme(): void {
  const button = document.getElementById('theme');
  if (!button) return;
  button.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    if (dark) document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
    const meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]');
    if (meta) meta.content = dark ? '#1b1a17' : '#f2f1ed';
    try {
      if (dark) localStorage.theme = 'dark';
      else localStorage.removeItem('theme');
    } catch {
      /* private mode: the choice just isn't kept */
    }
  });
}

function wireNav(): void {
  const nav = document.getElementById('site-nav');
  if (!nav) return;
  // On phones the links sit in a menu; close it once a link is chosen.
  nav.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('a')) return;
    try {
      if (nav.matches(':popover-open')) nav.hidePopover();
    } catch {
      /* no popover support: the links are always shown */
    }
  });
  // On the home page, mark Builder or Docs while that part is on screen.
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')].filter((a) => a.pathname === location.pathname);
  const parts = links.map((a) => document.getElementById(a.hash.slice(1))).filter((el): el is HTMLElement => el !== null);
  if (!parts.length || typeof IntersectionObserver === 'undefined') return;
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const link = links.find((a) => a.hash === `#${e.target.id}`);
        if (!link) continue;
        if (e.isIntersecting) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    },
    { rootMargin: '-40% 0px -55% 0px' },
  );
  for (const el of parts) seen.observe(el);
}
