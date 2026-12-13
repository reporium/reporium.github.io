import { normalizeSearch, searchTerms } from '../lib/search';
import { catalogDestination, catalogHistoryKey, comparisonLimit, repositoriesPerPage, restoreCatalogView } from '../lib/catalog-navigation';
import { isRankingPeriod, isRankingRevision, watchRanking } from '../lib/catalog-live';

function initializeCatalog(root: HTMLElement, signal: AbortSignal) {
  const form = root.querySelector<HTMLFormElement>('form');
  const list = root.querySelector<HTMLElement>('[data-catalog-list]');
  const result = root.querySelector<HTMLElement>('[data-result-count]');
  const suffix = root.querySelector<HTMLElement>('[data-result-suffix]');
  const noResults = root.querySelector<HTMLElement>('[data-no-results]');
  const reset = root.querySelector<HTMLButtonElement>('[data-reset]');
  const comparison = root.querySelector<HTMLElement>('[data-comparison]');
  const rows = root.querySelector<HTMLTableSectionElement>('[data-comparison-rows]');
  const clear = root.querySelector<HTMLButtonElement>('[data-clear-comparison]');
  const jumpToComparison = root.querySelector<HTMLButtonElement>('[data-jump-to-comparison]');
  const destinations = document.querySelectorAll<HTMLAnchorElement>(
    '[data-language-switch], [data-trending-period], [data-catalog-destination]',
  );
  const loadMore = root.querySelector<HTMLButtonElement>('[data-load-more]');
  const sort = root.querySelector<HTMLSelectElement>('[data-sort-select]');
  const chart = root.querySelector<HTMLElement>('[data-sky-chart]');
  const map = chart?.closest('details');
  if (map && window.matchMedia('(max-width: 46rem)').matches) map.open = false;
  const skyPoints = Array.from(chart?.querySelectorAll<HTMLAnchorElement>('[data-sky-point]') ?? []);

  if (list) {
    list.dataset.cardClick = '';
    list.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target;
      if (!(target instanceof Element) || target.closest('a, button, input, select, textarea, label, summary')) return;
      const card = target.closest('[data-repository]');
      const selection = window.getSelection();
      if (!card || (selection && !selection.isCollapsed
        && (card.contains(selection.anchorNode) || card.contains(selection.focusNode)))) return;
      const link = card.querySelector<HTMLAnchorElement>('.repository-link');
      link?.focus({ preventScroll: true });
      link?.click();
    });
  }

  function updateDestinations(search: URLSearchParams) {
    for (const link of destinations) {
      link.href = catalogDestination(link.href, search).href;
    }
  }

  // Empty period snapshots still have working links to the other periods and language.
  updateDestinations(new URLSearchParams(location.search));
  if (form && list && result && suffix && noResults && reset && comparison && rows && clear && loadMore && sort) {
    const query = form.querySelector<HTMLInputElement>('[name=q]');
    const language = form.querySelector<HTMLSelectElement>('[name=language]');
    const license = form.querySelector<HTMLSelectElement>('[name=license]');
    const topic = form.querySelector<HTMLSelectElement>('[name=topic]');
    const minStars = form.querySelector<HTMLSelectElement>('[name=minStars]');
    const insight = form.querySelector<HTMLSelectElement>('[name=insight]');
    const forked = form.querySelector<HTMLInputElement>('[name=forked]');
    const filterCount = form.querySelector<HTMLElement>('[data-active-filters]');
    const toggleFilters = form.querySelector<HTMLButtonElement>('[aria-controls="filter-fields"]');
    const filterFields = form.querySelector<HTMLFieldSetElement>('#filter-fields');
    const subjectFilters = form.querySelector<HTMLElement>('[data-subject-filters]');
    const subcategoryField = form.querySelector<HTMLFieldSetElement>('[data-subcategory-field]');
    if (query && language && license && topic && minStars && insight && forked && filterCount && toggleFilters && filterFields && subjectFilters && subcategoryField) {
      const categories = Array.from(subjectFilters.querySelectorAll<HTMLInputElement>('[name=category]'));
      const subcategories = Array.from(subcategoryField.querySelectorAll<HTMLInputElement>('[name=subcategory]'));
      const counters = subjectFilters.querySelectorAll<HTMLElement>('[data-subject-count]');
      const childOptions = Array.from(subcategoryField.querySelectorAll<HTMLLabelElement>('[data-parent-category]'));
      const selectedValue = (options: HTMLInputElement[]) => options.find((option) => option.checked)?.value ?? '';
      const applied = root.querySelector<HTMLElement>('[data-applied-filters]');
      const chips = Array.from(applied?.querySelectorAll<HTMLButtonElement>('[data-remove-filter]') ?? []);

      const showSubcategories = (category: string) => {
        let hasChildren = false;
        for (const option of childOptions) {
          const available = option.dataset.parentCategory === category;
          hasChildren ||= available;
          option.hidden = !available;
          const radio = option.control;
          if (radio instanceof HTMLInputElement) radio.disabled = !available;
        }
        subcategoryField.hidden = !hasChildren;
        subcategoryField.disabled = !hasChildren;
      };
      toggleFilters.disabled = false;
      const setFiltersExpanded = (expanded: boolean) => {
        filterFields.hidden = !expanded;
        toggleFilters.setAttribute('aria-expanded', String(expanded));
      };
      const fields = { q: query, language, license, topic, minStars, insight, sort };
      const defaultSort = sort.options[0].value;
      const cards = Array.from(list.querySelectorAll<HTMLElement>('[data-repository]'), (node) => ({
        node,
        id: node.dataset.repository ?? '',
        search: normalizeSearch(node.dataset.search ?? ''),
        language: node.dataset.language,
        license: node.dataset.license,
        topics: JSON.parse(node.dataset.topics ?? '[]') as string[],
        subjects: node.dataset.subjects?.split(' ').filter(Boolean) ?? [],
        stars: node.dataset.stars === undefined ? -Infinity : Number(node.dataset.stars),
        observed: node.dataset.observed === undefined ? -Infinity : Date.parse(node.dataset.observed),
        rank: Number(node.dataset.rank),
        button: node.querySelector<HTMLButtonElement>('[data-compare]'),
        template: node.querySelector<HTMLTemplateElement>('template'),
      }));
      const formatter = new Intl.NumberFormat(document.documentElement.lang);
      const comparable = new Set(cards.filter(({ button, template }) => button && template).map(({ id }) => id));
      const selected = new Set<(typeof cards)[number]>();
      let visibleLimit = repositoriesPerPage;
      let savedSearch: string | undefined;

      const readFilters = (params: URLSearchParams) => {
        forked.checked = params.get('forked') === '1';
        query.value = (params.get('q') ?? '').slice(0, query.maxLength);
        const child = subcategories.find(({ value }) => value === params.get('subcategory'));
        const parentId = child?.closest<HTMLLabelElement>('[data-parent-category]')?.dataset.parentCategory;
        const category = categories.find(({ value }) => value === (params.get('category') || parentId)) ?? categories[0];
        category.checked = true;
        showSubcategories(category.value);
        (child && parentId === category.value ? child : subcategories[0]).checked = true;
        for (const key of ['language', 'license', 'topic', 'minStars', 'insight', 'sort'] as const) {
          const element = fields[key];
          const value = params.get(key);
          element.value = Array.from(element.options).some((option) => option.value === value)
            ? value ?? ''
            : element.options[0].value;
        }
      };

      const updateResults = () => {
        const terms = searchTerms(fields.q.value);
        const order = fields.sort.value;
        const ordered = [...cards].sort((left, right) => {
          if (order === 'stars') return right.stars - left.stars || left.rank - right.rank;
          if (order === 'recent') return right.observed - left.observed || left.rank - right.rank;
          return left.rank - right.rank;
        });
        const qualifying = ordered.filter((card) =>
          terms.every((term) => card.search.includes(term))
            && (!minStars.value || card.stars >= Number(minStars.value))
            && (insight.value !== 'analysis' || card.node.dataset.analysis === 'true')
            && (insight.value !== 'connections' || card.node.dataset.connections === 'true')
            && (!forked.checked || card.node.dataset.forked === 'true')
            && (!language.value || language.value === card.language)
            && (!license.value || license.value === card.license)
            && (!topic.value || card.topics.includes(topic.value)));
        const category = selectedValue(categories);
        const subcategory = selectedValue(subcategories);
        const counts = new Map<string, number>([['', qualifying.length]]);
        for (const card of qualifying) {
          for (const id of card.subjects) counts.set(id, (counts.get(id) ?? 0) + 1);
        }
        for (const counter of counters) counter.textContent = formatter.format(counts.get(counter.dataset.subjectCount ?? '') ?? 0);
        const selectedSubject = subcategory || category;
        const matching = selectedSubject ? qualifying.filter((card) => card.subjects.includes(selectedSubject)) : qualifying;
        if (chart) {
          chart.hidden = matching.length === 0;
          if (map) map.hidden = chart.hidden;
          skyPoints.forEach((point, index) => {
            const card = matching[index]?.node;
            const link = card?.querySelector<HTMLAnchorElement>('.repository-link');
            const project = link?.textContent.trim();
            const rank = card?.dataset.sourceRank;
            point.hidden = !project || !rank;
            if (link && project && rank) {
              const rankLabel = `#${formatter.format(Number(rank))}`;
              const label = `${rankLabel} · ${project}`;
              const separator = project.lastIndexOf('/');
              point.href = link.href;
              for (const attribute of ['target', 'rel', 'aria-describedby']) {
                const value = link.getAttribute(attribute);
                if (value === null) point.removeAttribute(attribute);
                else point.setAttribute(attribute, value);
              }
              point.toggleAttribute('data-sky-leader', rank === '1');
              point.title = label;
              point.setAttribute('aria-label', label);
              point.querySelector<HTMLElement>('[data-sky-rank]')!.textContent = rankLabel;
              point.querySelector<HTMLElement>('[data-sky-owner]')!.textContent = project.slice(0, separator);
              point.querySelector<HTMLElement>('[data-sky-name]')!.textContent = project.slice(separator + 1);
            }
          });
        }
        const shown = new Set(matching.slice(0, visibleLimit));
        for (const card of ordered) card.node.hidden = !shown.has(card);
        if (list.dataset.sort !== order) {
          list.append(...ordered.map(({ node }) => node));
          list.dataset.sort = order;
        }
        result.textContent = formatter.format(matching.length);
        suffix.textContent = (matching.length === 1 ? suffix.dataset.one : suffix.dataset.many) ?? '';
        noResults.hidden = matching.length > 0;
        loadMore.hidden = matching.length <= visibleLimit;
        return matching;
      };

      const saveView = (url: URL, push = false) => {
        const existing: unknown = history.state;
        const state = {
          ...(typeof existing === 'object' && existing !== null ? existing : {}),
          [catalogHistoryKey]: {
            visibleLimit,
            filtersExpanded: !filterFields.hidden,
            compared: Array.from(selected, ({ id }) => id),
          },
        };
        const changed = url.href !== location.href;
        if (push && changed) history.pushState(state, '', url);
        else history.replaceState(state, '', url);
        savedSearch = url.search;
        return changed;
      };

      const syncUrl = (push: boolean, resetResults = false) => {
        const url = new URL(location.href);
        for (const [key, field] of Object.entries(fields)) {
          const value = key === 'q' ? field.value.trim() : field.value;
          if (value && !(key === 'sort' && value === defaultSort)) url.searchParams.set(key, value);
          else url.searchParams.delete(key);
        }
        if (forked.checked) url.searchParams.set('forked', '1');
        else url.searchParams.delete('forked');
        const category = selectedValue(categories);
        const subcategory = selectedValue(subcategories);
        if (category) url.searchParams.set('category', category);
        else url.searchParams.delete('category');
        if (subcategory) url.searchParams.set('subcategory', subcategory);
        else url.searchParams.delete('subcategory');
        const activeFilters = [language.value, license.value, topic.value, minStars.value, insight.value, forked.checked].filter(Boolean).length;
        const radioLabel = (options: HTMLInputElement[]) => options.find(option => option.checked && option.value)?.dataset.label;
        const chipValues: Record<string, string | undefined> = {
          q: query.value.trim(), category: radioLabel(categories), subcategory: radioLabel(subcategories),
          language: language.value, license: license.value, topic: topic.value,
          minStars: minStars.value && minStars.selectedOptions[0].text,
          insight: insight.value && insight.selectedOptions[0].text,
          forked: forked.checked ? forked.name : undefined,
        };
        for (const chip of chips) {
          const key = chip.dataset.removeFilter ?? '';
          const value = chipValues[key];
          chip.hidden = !value;
          if (!value) continue;
          const label = chip.dataset.fieldLabel ?? '';
          const name = key === 'forked' ? label : `${label} · ${value}`;
          chip.querySelector<HTMLElement>('[data-filter-value]')!.textContent =
            key === 'forked' || key === 'minStars' ? name : value;
          chip.setAttribute('aria-label', (applied?.dataset.removeLabel ?? '{filter}').replace('{filter}', name));
        }
        if (applied) applied.hidden = chips.every(chip => chip.hidden);
        filterCount.hidden = activeFilters === 0;
        filterCount.textContent = formatter.format(activeFilters);
        reset.hidden = !query.value.trim() && !activeFilters && !category && sort.value === defaultSort;
        if (resetResults && url.href !== location.href) visibleLimit = repositoriesPerPage;
        const changed = saveView(url, push);
        updateDestinations(url.searchParams);
        return changed;
      };

      const updateComparison = () => {
        comparison.hidden = selected.size === 0;
        if (jumpToComparison) jumpToComparison.hidden = comparison.hidden;
        for (const card of cards) {
          if (!card.button) continue;
          const active = selected.has(card);
          card.button.setAttribute('aria-pressed', String(active));
          card.button.disabled = !active && selected.size >= comparisonLimit;
        }
        rows.replaceChildren();
        for (const { template } of selected) {
          if (template) rows.append(template.content.cloneNode(true));
        }
      };

      forked.disabled = false;
      for (const field of Object.values(fields)) field.disabled = false;
      toggleFilters.addEventListener('click', () => {
        setFiltersExpanded(filterFields.hasAttribute('hidden'));
        saveView(new URL(location.href));
      });
      jumpToComparison?.addEventListener('click', () => {
        document.getElementById(jumpToComparison.getAttribute('aria-controls') ?? '')?.focus();
      });
      for (const card of cards) {
        if (!card.button || !comparable.has(card.id)) continue;
        card.button.hidden = false;
        card.button.addEventListener('click', () => {
          if (selected.has(card)) selected.delete(card);
          else if (selected.size < comparisonLimit) selected.add(card);
          updateComparison();
          saveView(new URL(location.href));
        });
      }
      clear.addEventListener('click', () => {
        const firstSelection = selected.values().next().value;
        selected.clear();
        updateComparison();
        saveView(new URL(location.href));
        if (firstSelection && !firstSelection.node.hidden) firstSelection.button?.focus();
        else query.focus();
      });
      let editingQuery = false;
      const refresh = (push = false) => {
        const changed = syncUrl(push, true);
        updateResults();
        return changed;
      };
      reset.addEventListener('click', () => {
        form.reset();
        showSubcategories('');
        refresh(true);
        query.focus();
      });
      for (const chip of chips) {
        chip.addEventListener('click', () => {
          const key = chip.dataset.removeFilter;
          if (!key) return;
          const url = new URL(location.href);
          url.searchParams.delete(key);
          if (key === 'category') url.searchParams.delete('subcategory');
          readFilters(url.searchParams);
          refresh(true);
          (chips.find(button => !button.hidden) ?? query).focus();
        });
      }
      loadMore.addEventListener('click', () => {
        const firstNew = visibleLimit;
        visibleLimit += repositoriesPerPage;
        updateResults()[firstNew]?.node.querySelector<HTMLAnchorElement>('.repository-link')?.focus();
        saveView(new URL(location.href));
      });
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        list.querySelector<HTMLAnchorElement>('[data-repository]:not([hidden]) .repository-link')?.focus();
      });
      query.addEventListener('input', () => {
        editingQuery = refresh(!editingQuery) || editingQuery;
      });
      query.addEventListener('blur', () => { editingQuery = false; });
      form.addEventListener('change', ({ target }) => {
        if (target === query) return;
        if (target instanceof HTMLInputElement && target.name === 'category') {
          subcategories[0].checked = true;
          showSubcategories(target.value);
        }
        refresh(true);
      });
      sort.addEventListener('change', () => refresh(true));
      const restoreView = () => {
        editingQuery = false;
        const url = new URL(location.href);
        // Native fragment navigation creates a history entry without catalog state.
        if (history.state === null && url.search === savedSearch) {
          saveView(url);
          return;
        }
        readFilters(url.searchParams);
        const view = restoreCatalogView(history.state, cards.length, comparable);
        visibleLimit = view.visibleLimit;
        setFiltersExpanded(view.filtersExpanded);
        selected.clear();
        for (const id of view.compared) {
          const card = cards.find((entry) => entry.id === id);
          if (card) selected.add(card);
        }
        updateComparison();
        updateResults();
        syncUrl(false);
      };
      window.addEventListener('popstate', restoreView, { signal });
      restoreView();
      subjectFilters.hidden = false;
    }
  }
}

const stableFocusAttributes = [
  'id', 'name', 'data-remove-filter', 'data-compare', 'data-load-more',
  'data-reset', 'data-clear-comparison', 'data-jump-to-comparison', 'aria-controls',
];

function restoreFocus(previous: HTMLElement, replacement: HTMLElement, focused: HTMLElement): void {
  const repository = focused.closest<HTMLElement>('[data-repository]')?.dataset.repository;
  const inMap = focused.closest('[data-sky-chart]') !== null;
  const scope = repository
    ? replacement.querySelector(`[data-repository="${CSS.escape(repository)}"]`)
    : inMap ? replacement.querySelector('[data-sky-chart]') : replacement;
  const key = stableFocusAttributes.find(attribute => focused.hasAttribute(attribute));
  let target: HTMLElement | undefined;
  if (key) {
    const matches = scope?.querySelectorAll<HTMLElement>(`${focused.localName}[${key}]`) ?? [];
    target = Array.from(matches).find(element =>
      element.getAttribute(key) === focused.getAttribute(key)
        && (!(focused instanceof HTMLInputElement) || focused.type !== 'radio'
          || (element instanceof HTMLInputElement && element.value === focused.value)));
  } else if (focused instanceof HTMLAnchorElement) {
    target = Array.from(scope?.querySelectorAll<HTMLAnchorElement>('a') ?? [])
      .find(link => link.href === focused.href);
  } else if (focused === previous.querySelector('.sky-map > summary')) {
    target = replacement.querySelector<HTMLElement>('.sky-map > summary') ?? undefined;
  }
  if (!target || target.closest('[hidden]') || target.matches(':disabled')) {
    target = replacement.querySelector<HTMLInputElement>('input[name=q]') ?? undefined;
    if (!target) {
      target = replacement.querySelector<HTMLElement>('#catalog-heading') ?? undefined;
      target?.setAttribute('tabindex', '-1');
    }
  }
  target?.focus({ preventScroll: true });
  if (target instanceof HTMLInputElement && focused instanceof HTMLInputElement
    && focused.selectionStart !== null && focused.selectionEnd !== null) {
    target.setSelectionRange(focused.selectionStart, focused.selectionEnd, focused.selectionDirection ?? undefined);
  }
}

function keepSelectedOptions(previous: HTMLElement, replacement: HTMLElement): void {
  for (const field of previous.querySelectorAll<HTMLSelectElement>('form select[name]')) {
    const selected = field.selectedOptions[0];
    if (!selected?.value) continue;
    const next = replacement.querySelector<HTMLSelectElement>(`form select[name="${CSS.escape(field.name)}"]`);
    if (next && !Array.from(next.options).some(option => option.value === selected.value)) {
      next.append(new Option(selected.text, selected.value));
    }
  }
}

function safeRankingContent(root: ParentNode): boolean {
  if (root.querySelector('script, iframe, frame, object, embed, base, meta, link, [srcdoc], [formaction], [srcset], form[action]')) {
    return false;
  }
  for (const element of root.querySelectorAll('*')) {
    for (const { name, value } of Array.from(element.attributes)) {
      if (name.startsWith('on')) return false;
      if (['href', 'src', 'xlink:href'].includes(name)) {
        const url = new URL(value, location.origin);
        if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password
          || (url.origin !== location.origin && (name !== 'href' || url.origin !== 'https://github.com'))) return false;
      }
    }
    if (element instanceof HTMLTemplateElement && !safeRankingContent(element.content)) return false;
  }
  return true;
}

const rankingSection = document.querySelector<HTMLElement>('[data-catalog]');
if (rankingSection) {
  let current = rankingSection;
  let listeners = new AbortController();
  initializeCatalog(current, listeners.signal);

  const view = current.dataset.view;
  const firstRevision = current.dataset.liveRevision;
  if (isRankingPeriod(view) && isRankingRevision(firstRevision)) {
    const seen = new Set([firstRevision]);
    let composing = false;
    const status = document.querySelector<HTMLElement>('[data-live-status]');
    document.addEventListener('compositionstart', event => { composing = current.contains(event.target as Node); });
    document.addEventListener('compositionend', () => { composing = false; });
    watchRanking(
      () => ({ period: view, revision: current.dataset.liveRevision ?? firstRevision, url: new URL(location.href) }),
      ({ revision, html }) => {
        if (seen.has(revision) || composing) return;
        const nextDocument = new DOMParser().parseFromString(html, 'text/html');
        const next = nextDocument.querySelector<HTMLElement>('[data-catalog]');
        if (!next || nextDocument.documentElement.lang !== document.documentElement.lang
          || next.dataset.view !== view || next.dataset.liveRevision !== revision
          || !safeRankingContent(next)) return;
        const nextTime = next.querySelector<HTMLTimeElement>('.sky-epoch time');
        const observed = Date.parse(current.querySelector<HTMLTimeElement>('.sky-epoch time')?.dateTime ?? '');
        if (Number.isFinite(observed) && !(Date.parse(nextTime?.dateTime ?? '') >= observed)) return;

        const replacement = document.importNode(next, true);
        const focused = document.activeElement;
        const restore = focused instanceof HTMLElement && current.contains(focused);
        const mapOpen = current.querySelector<HTMLDetailsElement>('.sky-map')?.open;
        const scroll = { left: window.scrollX, top: window.scrollY, behavior: 'instant' } as const;
        keepSelectedOptions(current, replacement);
        listeners.abort();
        const previous = current;
        current.replaceWith(replacement);
        listeners = new AbortController();
        current = replacement;
        initializeCatalog(current, listeners.signal);
        const newMap = current.querySelector<HTMLDetailsElement>('.sky-map');
        if (newMap && mapOpen !== undefined) newMap.open = mapOpen;
        if (restore) restoreFocus(previous, current, focused);
        window.scrollTo(scroll);

        seen.add(revision);
        if (seen.size > 16) {
          const oldest = seen.values().next().value;
          if (oldest !== undefined) seen.delete(oldest);
        }
        if (status && current.dataset.liveUpdated) {
          status.textContent = [current.dataset.liveUpdated, nextTime?.textContent.trim()].filter(Boolean).join(' ');
        }
      },
    );
  }
}
