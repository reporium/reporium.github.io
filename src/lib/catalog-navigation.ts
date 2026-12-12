export const repositoriesPerPage = 20;
export const comparisonLimit = 3;
export const catalogHistoryKey = 'reporiumCatalogView';

interface CatalogViewState {
  visibleLimit: number;
  filtersExpanded: boolean;
  compared: string[];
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
  historyState: unknown, repositoryCount: number, comparable: ReadonlySet<string>,
): CatalogViewState {
  const saved = typeof historyState === 'object' && historyState !== null && catalogHistoryKey in historyState
    ? historyState[catalogHistoryKey]
    : undefined;
  const view = typeof saved === 'object' && saved !== null ? saved as Partial<CatalogViewState> : {};
  const maximum = Math.max(repositoriesPerPage, Math.ceil(repositoryCount / repositoriesPerPage) * repositoriesPerPage);
  const compared = Array.isArray(view.compared)
    ? [...new Set(view.compared.filter((id) => typeof id === 'string' && comparable.has(id)))]
    : [];
  return {
    visibleLimit: Number.isInteger(view.visibleLimit)
      ? Math.min(maximum, Math.max(repositoriesPerPage, view.visibleLimit ?? repositoriesPerPage))
      : repositoriesPerPage,
    filtersExpanded: view.filtersExpanded === true,
    compared: compared.slice(0, comparisonLimit),
  };
}
