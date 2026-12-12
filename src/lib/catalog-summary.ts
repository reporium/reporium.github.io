import type { FileGraph, Repository } from './catalog';
import type { Locale } from './i18n';

function excerpt(text: string, locale: Locale, limit: number, maxSentences = 1): string {
  const content = text.trim();
  const listMarker = /^(?:[0-9]+[.)]|[-*•])\s+/u;
  const firstBlock = listMarker.test(content)
    ? content.split(/\r?\n[ \t]*(?=(?:[0-9]+[.)]|[-*•])\s)/u, 1)[0].replace(listMarker, '')
    : content;
  const normalized = firstBlock.replace(/\s+/g, ' ').trim();
  const sentences = new Intl.Segmenter(locale, { granularity: 'sentence' }).segment(normalized);
  const selected: string[] = [];
  let length = 0;
  for (const { segment } of sentences) {
    const sentence = segment.trim();
    if (!sentence) continue;
    const nextLength = length + Array.from(sentence).length + Number(selected.length > 0);
    if (selected.length >= maxSentences || (selected.length > 0 && nextLength > limit)) break;
    selected.push(sentence);
    length = nextLength;
  }
  const introduction = selected.join(' ');
  if (length <= limit) return introduction;
  const characters = Array.from(introduction);
  let shortened = characters.slice(0, limit - 1).join('');
  const boundary = shortened.lastIndexOf(' ');
  if (boundary > limit * 0.6) shortened = shortened.slice(0, boundary);
  return shortened.trimEnd() + '…';
}

export function catalogSummary(repository: Pick<Repository, 'overview' | 'analysis' | 'description'>, locale: Locale): string | undefined {
  const analysis = repository.analysis?.summary[locale];
  const text = analysis ?? repository.overview?.summary[locale] ?? repository.description?.[locale];
  return text ? excerpt(text, locale, locale === 'ko' ? 220 : 310, analysis ? 2 : Infinity) : undefined;
}

const analysisFields = ['features', 'architecture'] as const;

export function catalogHighlights(analysis: Repository['analysis'], locale: Locale, summary?: string) {
  const comparison = (text: string) => text.toLocaleLowerCase(locale).replace(/[\p{P}\s]+$/gu, '');
  const limit = locale === 'ko' ? 104 : 160;
  const introduction = new Intl.Segmenter(locale, { granularity: 'sentence' }).segment(summary ?? '');
  const rendered = new Set(Array.from(introduction, ({ segment }) => comparison(excerpt(segment, locale, limit))));
  return analysisFields.flatMap((field) => {
    const content = analysis?.[field]?.[locale];
    if (!content) return [];

    const text = excerpt(content, locale, limit);
    const key = comparison(text);
    if (rendered.has(key)) return [];
    rendered.add(key);
    return [{ field, text }];
  });
}

export function catalogFileSearchPaths(graph: FileGraph | undefined): string[] {
  const edge = graph?.edges.find(({ kind }) => kind === 'import' || kind === 'reexport' || kind === 'include')
    ?? graph?.edges[0];
  return edge ? [edge.source, edge.target] : [];
}
