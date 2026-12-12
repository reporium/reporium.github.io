const toggle = document.querySelector<HTMLButtonElement>('.theme-toggle');
if (toggle) {
  const root = document.documentElement;
  const isDark = () => root.dataset.theme !== 'light';
  const updateToggle = () => toggle.setAttribute('aria-pressed', String(isDark()));

  updateToggle();
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const theme = isDark() ? 'light' : 'dark';
    root.dataset.theme = theme;
    updateToggle();
    try {
      localStorage.setItem('reporium-theme', theme);
    } catch {
      // The current document still retains the selected theme.
    }
  });
}
