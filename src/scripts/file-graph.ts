const prefix = '#graph-file-';

function enableFileExplorer(board: HTMLElement) {
  const panels = new Map([...board.querySelectorAll<HTMLElement>('[data-panel]')]
    .map((panel) => [panel.dataset.panel!, panel]));
  const scopes = [...board.querySelectorAll<HTMLAnchorElement>('[data-scope]')];
  const filter = board.querySelector<HTMLSelectElement>('[data-kind-filter]');
  const search = board.querySelector<HTMLInputElement>('[role="combobox"]')!;
  const popup = board.querySelector<HTMLElement>('.graph-search-popup')!;
  const options = [...popup.querySelectorAll<HTMLElement>('[data-option]')];
  const noMatches = popup.querySelector<HTMLElement>('[data-no-matches]')!;
  const number = new Intl.NumberFormat(document.documentElement.lang);
  let selected = board.dataset.default!;
  let matches: HTMLElement[] = [];
  let active = -1;
  let updateNetwork: ((id: string, kind: string) => void) | undefined;
  const context = board.querySelector<HTMLElement>('[data-network-file-context]')!;

  function syncNetwork() {
    updateNetwork?.(selected, filter?.value ?? '');
  }

  function filterReferences(panel: HTMLElement) {
    for (const section of panel.querySelectorAll<HTMLElement>('[data-direction]')) {
      let total = 0;
      for (const neighbor of section.querySelectorAll<HTMLElement>('[data-neighbor]')) {
        let count = 0;
        for (const reference of neighbor.querySelectorAll<HTMLElement>('[data-kind]')) {
          reference.hidden = Boolean(filter?.value && reference.dataset.kind !== filter.value);
          if (!reference.hidden) count += Number(reference.dataset.referenceCount ?? 1);
        }
        total += count;
        neighbor.hidden = count === 0;
      }
      section.querySelector<HTMLElement>('[data-direction-count]')!.textContent = number.format(total);
      section.querySelector<HTMLElement>('[data-neighbors]')!.hidden = total === 0;
      section.querySelector<HTMLElement>('[data-no-connections]')!.hidden = total > 0;
    }
  }

  function choosePanel(id: string, moveFocus = false, writeFragment = moveFocus) {
    const next = panels.get(id);
    if (!next) return;
    panels.get(selected)?.removeAttribute('data-selected');
    selected = id;
    next.setAttribute('data-selected', '');
    for (const scope of scopes) {
      if (scope.dataset.scope === next.dataset.panelScope) {
        scope.setAttribute('aria-current', 'true');
        scope.dataset.inspect = id;
        scope.href = prefix + id;
      } else {
        scope.removeAttribute('aria-current');
      }
    }
    filterReferences(next);
    const role = next.querySelector<HTMLElement>('[data-graph-role]');
    context.hidden = !role;
    if (role) {
      context.querySelector<HTMLElement>('[data-network-file-path]')!.textContent =
        next.querySelector('h3')?.textContent?.trim() ?? '';
      context.querySelector<HTMLElement>('[data-network-file-role]')!.textContent = role.textContent;
    }
    for (const label of board.querySelectorAll<HTMLElement>('[data-network-direction]')) {
      label.textContent = next.dataset.panelScope === 'folder' ? label.dataset.folder! : label.dataset.file!;
    }
    syncNetwork();
    if (writeFragment) history.replaceState(history.state, '', prefix + id);
    if (moveFocus) next.querySelector<HTMLElement>('h3')?.focus();
  }

  function closeSearch() {
    popup.hidden = true;
    search.setAttribute('aria-expanded', 'false');
    search.removeAttribute('aria-activedescendant');
  }

  function updateMatches() {
    const query = search.value.trim().toLowerCase();
    matches = options.filter((option) => {
      option.hidden = !option.dataset.name!.toLowerCase().includes(query);
      option.setAttribute('aria-selected', 'false');
      return !option.hidden;
    });
    active = -1;
    search.removeAttribute('aria-activedescendant');
    noMatches.hidden = matches.length > 0;
    popup.hidden = false;
    search.setAttribute('aria-expanded', 'true');
  }

  function chooseOption(option: HTMLElement) {
    search.value = '';
    closeSearch();
    choosePanel(option.dataset.option!, true);
  }

  board.addEventListener('click', (event) => {
    if (event.button !== 0 || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('[data-inspect]') : null;
    if (!link) return;
    event.preventDefault();
    choosePanel(link.dataset.inspect!, true);
  });
  filter?.addEventListener('change', () => {
    filterReferences(panels.get(selected)!);
    syncNetwork();
  });
  search.addEventListener('input', updateMatches);
  search.addEventListener('focus', updateMatches);
  search.addEventListener('click', () => { if (popup.hidden) updateMatches(); });
  search.addEventListener('blur', closeSearch);
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !popup.hidden) {
      event.preventDefault();
      closeSearch();
    } else if (event.key === 'Enter' && !popup.hidden) {
      event.preventDefault();
      const option = matches[Math.max(0, active)];
      if (option) chooseOption(option);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (popup.hidden) updateMatches();
      if (!matches.length) return;
      matches[active]?.setAttribute('aria-selected', 'false');
      active = event.key === 'ArrowDown' ? (active + 1) % matches.length
        : (active <= 0 ? matches.length - 1 : active - 1);
      const option = matches[active];
      option.setAttribute('aria-selected', 'true');
      search.setAttribute('aria-activedescendant', option.id);
      option.scrollIntoView({ block: 'nearest' });
    }
  });
  popup.addEventListener('mousedown', (event) => event.preventDefault());
  popup.addEventListener('click', (event) => {
    const option = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-option]') : null;
    if (option) chooseOption(option);
  });

  function followFragment() {
    if (location.hash.startsWith(prefix)) choosePanel(location.hash.slice(prefix.length));
  }

  board.dataset.enhanced = '';
  board.querySelector<HTMLElement>('[data-search]')!.hidden = false;
  if (filter) filter.closest<HTMLElement>('[data-kind-control]')!.hidden = false;
  choosePanel(selected);
  followFragment();
  window.addEventListener('hashchange', followFragment);

  function loadNetwork() {
    void import('./file-network').then(({ enableNetwork }) => {
      updateNetwork = enableNetwork(board, id => choosePanel(id, false, true));
      syncNetwork();
    }).catch(() => { board.querySelector<HTMLElement>('[data-file-network]')!.hidden = true; });
  }
  if (typeof IntersectionObserver === 'undefined') loadNetwork();
  else {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      loadNetwork();
    }, { rootMargin: '240px' });
    observer.observe(board);
  }
}

for (const board of document.querySelectorAll<HTMLElement>('[data-file-explorer]')) enableFileExplorer(board);
