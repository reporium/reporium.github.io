export function normalizeSearch(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('en-US');
}

export function searchTerms(query: string): string[] {
  const value = normalizeSearch(query).trim();
  return value ? value.split(/\s+/u) : [];
}
