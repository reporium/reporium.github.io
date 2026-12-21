export const repositoriesPerPage = 20;
export const catalogHistoryKey = 'reporiumCatalogView';

interface CatalogViewState {
  visibleLimit: number;
  filtersExpanded: boolean;
}

const filterParameters = [
  'q', 'language', 'license', 'topic', 'minStars', 'insight', 'sort', 'forked', 'category', 'subcategory',
];

export function catalogDestination(href: string, source: URLSearchParams): URL {
  const destination = new URL(href);
  for (const key of filterParameters) {
    const value = source.get(key);
    if (value) destination.searchParams.set(key, value);
    else destination.searchParams.delete(key);
  }
  return destination;
}

export function restoreCatalogView(
  historyState: unknown, repositoryCount: number,
): CatalogViewState {
  const saved = typeof historyState === 'object' && historyState !== null && catalogHistoryKey in historyState
    ? historyState[catalogHistoryKey]
    : undefined;
  const view = typeof saved === 'object' && saved !== null ? saved as Partial<CatalogViewState> : {};
  const maximum = Math.max(repositoriesPerPage, Math.ceil(repositoryCount / repositoriesPerPage) * repositoriesPerPage);
  return {
    visibleLimit: Number.isInteger(view.visibleLimit)
      ? Math.min(maximum, Math.max(repositoriesPerPage, view.visibleLimit ?? repositoriesPerPage))
      : repositoriesPerPage,
    filtersExpanded: view.filtersExpanded === true,
  };
}
