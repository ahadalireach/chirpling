// Shared by every page: the light/dark button in the header.
export function wireTheme(): void {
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
