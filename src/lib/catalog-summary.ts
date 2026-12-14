import type { FileGraph, Repository } from './catalog';
import type { Locale } from './i18n';

const koreanOpening = /^(?:(?:이|본|해당)\s*(?:프로젝트|저장소|리포지토리|레포지토리|도구|라이브러리|프레임워크|애플리케이션|소프트웨어|코드베이스)|프로젝트|저장소)(?:는|은)\s+/u;
const englishSubject = /^(?:this|the)\s+(?:project|repository|repo|tool|library|framework|application|app|software|codebase)\s+/iu;
const englishAction = /^(?:builds|combines|contains|converts|displays|exposes|implements|includes|manages|offers|parses|provides|relies|runs|supports|uses)\s/iu;

export function normalizeDescriptionOpening(text: string, locale: Locale): string {
  const content = text.trim();
  if (locale === 'ko') return content.replace(koreanOpening, '');

  const predicate = content.replace(englishSubject, '');
  if (predicate === content) return content;

  const nounPhrase = predicate.replace(/^is\s+/iu, '');
  if (nounPhrase !== predicate) {
    return nounPhrase.replace(/^(?:a|an|the)(?=\s)/iu, article => article[0].toUpperCase() + article.slice(1));
  }
  if (englishAction.test(predicate)) return predicate[0].toUpperCase() + predicate.slice(1);
  return content;
}

function excerpt(text: string, locale: Locale, limit: number): string {
  const content = text.trim();
  const listMarker = /^(?:[0-9]+[.)]|[-*•])\s+/u;
  const firstBlock = listMarker.test(content)
    ? content.split(/\r?\n[ \t]*(?=(?:[0-9]+[.)]|[-*•])\s)/u, 1)[0].replace(listMarker, '')
    : content;
  const normalized = normalizeDescriptionOpening(firstBlock.replace(/\s+/g, ' '), locale);
  const sentences = new Intl.Segmenter(locale, { granularity: 'sentence' }).segment(normalized);
  const firstSentence = sentences.containing(0)?.segment.trim() ?? normalized;
  // The segmenter can join a Korean sentence to a following lowercase identifier.
  const introduction = locale === 'ko' ? firstSentence.split(/(?<=[가-힣][.!?])\s+/u, 1)[0] : firstSentence;
  const characters = Array.from(introduction);
  if (characters.length <= limit) return introduction;
  let shortened = characters.slice(0, limit - 1).join('');
  const boundary = shortened.lastIndexOf(' ');
  if (boundary > limit * 0.6) shortened = shortened.slice(0, boundary);
  return shortened.trimEnd() + '…';
}

export function catalogSummary(repository: Pick<Repository, 'overview' | 'analysis' | 'description'>, locale: Locale): string | undefined {
  const candidates = [repository.analysis?.summary[locale], repository.overview?.summary[locale], repository.description?.[locale]];
  const text = candidates.find(candidate => candidate?.trim());
  return text ? excerpt(text, locale, locale === 'ko' ? 150 : 230) : undefined;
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
