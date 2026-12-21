type JsonObject = Record<string, unknown>;

export type LocalizedText = { ko: string; en: string };
export type Observation = { at: string; stars: number };
export type RepositoryObservation = Observation & { forks?: number };
export type ManagedFork = { id: string; name: string };
export type ManagedForkRecord = ManagedFork & { upstreamId: string };

export type RepositoryAnalysis = {
  summary: LocalizedText;
  sourceCommit: string;
  features?: LocalizedText;
  architecture?: LocalizedText;
  limitations?: LocalizedText;
  evidence?: string[];
  fileRoles?: { path: string; role: LocalizedText }[];
};

export type RepositoryOverview = { summary: LocalizedText; observedAt: string };

const relationKinds = ["import", "reexport", "include", "module", "link", "config"] as const;
export type FileRelationKind = (typeof relationKinds)[number];
export type FileRelation = { source: string; target: string; kind: FileRelationKind; line: number };
export type AgentSkill = { name: string; path: string; description: string; summary?: LocalizedText };
export type FileRole = { path: string; role: LocalizedText };
export type FileGraph = { sourceCommit: string; filesScanned: number; partial: boolean; edges: FileRelation[]; skills?: AgentSkill[]; fileRoles?: FileRole[] };
const commercialScopes = ["conditions", "restricted", "review"] as const;
export type LicenseReview = {
  sourceCommit: string;
  path: string;
  commercial: (typeof commercialScopes)[number];
  clauses: { start: number; end: number; text: LocalizedText }[];
};

export type Repository = {
  id: string;
  owner: string;
  name: string;
  description: LocalizedText | null;
  language: string | null;
  license: string | null;
  topics: string[];
  stars: number;
  forks: number;
  observedAt: string;
  history: RepositoryObservation[];
  analysis: RepositoryAnalysis | null;
  overview?: RepositoryOverview;
  fileGraph?: FileGraph;
  licenseReview?: LicenseReview;
  managedFork?: ManagedFork;
};

export type Ranking = {
  formulaVersion: 1;
  windowHours: number;
  baselineToleranceHours: number;
  /** Tracked repositories in scope, including those omitted from this export. */
  eligible: number;
  /** Exported repositories with a usable baseline. */
  observed: number;
};

export const trendingPeriods = ["daily", "weekly", "monthly"] as const;
export type TrendingPeriod = (typeof trendingPeriods)[number];

export type TrendingEntry = {
  id: string;
  position: number;
  stars?: number | null;
  owner?: string;
  name?: string;
  previousPosition?: number | null;
  previousSamplePosition?: number | null;
};

export type TrendingSnapshot = {
  observedAt: string;
  comparisonBasis?: "calendar";
  previousObservedAt?: string;
  previousSampleObservedAt?: string;
  entries: TrendingEntry[];
  sourceCount?: number;
  incomplete?: boolean;
};

export type Catalog = {
  schemaVersion: 1;
  generatedAt: string | null;
  ranking: Ranking;
  repositories: Repository[];
  managedForks?: ManagedForkRecord[];
  trending?: Partial<Record<TrendingPeriod, TrendingSnapshot>>;
};

const HOUR_MS = 60 * 60 * 1000;
const MAX_REPOSITORIES = 10_000;
const MAX_HISTORY_POINTS = 3_660;
const MAX_TOPICS = 32;
const MAX_EVIDENCE_FILES = 8;
const MAX_FILE_ROLE_CHARACTERS = 360;
const MAX_EVIDENCE_SEGMENTS = 8;
const MAX_ANALYSIS_TEXT = 2_000;
const MAX_WINDOW_HOURS = 24 * 366;
const UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/u;
const GITHUB_OWNER = /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/u;
const GITHUB_REPOSITORY = /^[A-Za-z0-9_.-]+$/u;
const RESERVED_FORK_NAMES = new Set([".github", "reporium", "reporium-private", "reporium.github.io"]);
const REPOSITORY_ID = /^[A-Za-z0-9][A-Za-z0-9_-]*={0,2}$/u;
const COMMIT_SHA = /^[a-f0-9]{40}$/u;
const UNSAFE_EVIDENCE_SEGMENT = /[^A-Za-z0-9_.-]/u;
const PUBLIC_DOTFILES = new Set([
  ".gitlab-ci.yml", ".github/README.md", ".github/CODE_OF_CONDUCT.md", ".github/CONTRIBUTING.md",
  ".github/PULL_REQUEST_TEMPLATE.md", ".github/SECURITY.md", ".github/SUPPORT.md",
  ".vscode/extensions.json", ".vscode/launch.json", ".vscode/settings.json", ".vscode/tasks.json",
]);
const PUBLIC_WORKFLOW = /^\.github\/workflows\/([A-Za-z0-9_-][A-Za-z0-9_.-]*)\.ya?ml$/u;
const SKILL_ROOTS = new Set([".agents", ".claude", ".codex", ".cursor", ".github"]);
const SKILL_GROUPS = new Set([".curated", ".experimental", ".system"]);
const SKILL_SEGMENT = /^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/u;
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const SENSITIVE_WORKFLOW = /(?:^|[_.-])(?:secrets?|credentials?|passwords?|tokens?|private[-_]?keys?|id_rsa|id_ed25519)(?:$|[_.-])/iu;
const CREDENTIAL_IN_PATH = /\b(?:gh[pousr]_[a-z0-9]{36,}|github_pat_[a-z0-9_]{22,}|(?:AKIA|ASIA)[A-Z0-9]{16}|sk-(?:proj-)?[a-z0-9_-]{20,}|xox[baprs]-[a-z0-9-]{10,})\b/iu;
const UNSAFE_TEXT = /(?![\t\n])[\p{Cc}\p{Bidi_Control}]/u;
const ANALYSIS_SECTIONS = ["features", "architecture", "limitations"] as const;

function invalid(path: string, expected: string): never {
  throw new Error(`Invalid catalog at ${path}: expected ${expected}`);
}

function object(value: unknown, path: string, keys: readonly string[], optional: readonly string[] = []): JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return invalid(path, "an object");
  }
  const record = value as JsonObject;
  const allowed = [...keys, ...optional];
  if (keys.some((key) => !Object.hasOwn(record, key)) || Object.keys(record).some((key) => !allowed.includes(key))) {
    const expected = optional.length
      ? `required fields (${keys.join(", ")}) and only these optional fields (${optional.join(", ")})`
      : `exactly these fields (${keys.join(", ")})`;
    return invalid(path, expected);
  }
  return record;
}

function array(value: unknown, path: string, maxLength: number): unknown[] {
  if (!Array.isArray(value) || value.length > maxLength) {
    return invalid(path, `an array of up to ${maxLength} items`);
  }
  return value;
}

function count(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return invalid(path, "a nonnegative safe integer");
  }
  return value;
}

function plainText(value: unknown, path: string, maxLength: number): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > maxLength || UNSAFE_TEXT.test(value)) {
    return invalid(path, `nonempty text of up to ${maxLength} characters`);
  }
  return value;
}

function identifier(value: unknown, path: string, maxLength: number, pattern: RegExp): string {
  const result = plainText(value, path, maxLength);
  if (result !== result.trim() || !pattern.test(result)) {
    return invalid(path, "a valid identifier");
  }
  return result;
}

function timestamp(value: unknown, path: string): string {
  if (typeof value !== "string" || !UTC_TIMESTAMP.test(value) || value !== value.trim()) {
    return invalid(path, "a UTC timestamp (YYYY-MM-DDTHH:mm:ss[.sss]Z)");
  }
  const time = Date.parse(value);
  const canonical = value.length === 20 ? value.replace(/Z$/u, ".000Z") : value;
  if (!Number.isFinite(time) || new Date(time).toISOString() !== canonical) {
    return invalid(path, "a valid calendar date and time");
  }
  return value;
}

function localizedText(value: unknown, path: string, maxLength: number): LocalizedText {
  const fields = object(value, path, ["ko", "en"]);
  return {
    ko: plainText(fields.ko, `${path}.ko`, maxLength),
    en: plainText(fields.en, `${path}.en`, maxLength),
  };
}

function parseAnalysis(value: unknown, path: string): RepositoryAnalysis | null {
  if (value === null) return null;
  const fields = object(value, path, ["summary", "sourceCommit"], [...ANALYSIS_SECTIONS, "evidence", "fileRoles"]);
  const analysis: RepositoryAnalysis = {
    summary: localizedText(fields.summary, `${path}.summary`, MAX_ANALYSIS_TEXT),
    sourceCommit: identifier(fields.sourceCommit, `${path}.sourceCommit`, 40, COMMIT_SHA),
  };
  for (const section of ANALYSIS_SECTIONS) {
    if (Object.hasOwn(fields, section)) {
      analysis[section] = localizedText(fields[section], `${path}.${section}`, MAX_ANALYSIS_TEXT);
    }
  }
  if (Object.hasOwn(fields, "evidence")) {
    const evidence = array(fields.evidence, `${path}.evidence`, MAX_EVIDENCE_FILES).map((item, index) => {
      const key = `${path}.evidence[${index}]`;
      const filename = plainText(item, key, 256);
      const segments = filename.split("/");
      if (segments.length > MAX_EVIDENCE_SEGMENTS || segments.some((part) =>
        !part || UNSAFE_EVIDENCE_SEGMENT.test(part) || part === "." || part === "..")) {
        return invalid(key, "a safe repository-relative file path");
      }
      return filename;
    });
    if (new Set(evidence).size !== evidence.length) return invalid(`${path}.evidence`, "unique paths");
    analysis.evidence = evidence;
  }
  if (Object.hasOwn(fields, "fileRoles")) {
    const key = `${path}.fileRoles`;
    const remaining = new Set(analysis.evidence);
    const entries = array(fields.fileRoles, key, MAX_EVIDENCE_FILES);
    if (!remaining.size || entries.length !== remaining.size) {
      return invalid(key, "one file role per evidence path");
    }
    analysis.fileRoles = entries.map((item, index) => {
      const entryPath = `${key}[${index}]`;
      const entry = object(item, entryPath, ["path", "role"]);
      const filename = plainText(entry.path, `${entryPath}.path`, 256);
      if (!remaining.delete(filename)) return invalid(`${entryPath}.path`, "a unique path from evidence");
      // The local model schema measures Unicode code points. JS string length measures UTF-16 units.
      const role = localizedText(entry.role, `${entryPath}.role`, MAX_FILE_ROLE_CHARACTERS * 2);
      if ([...role.ko].length > MAX_FILE_ROLE_CHARACTERS || [...role.en].length > MAX_FILE_ROLE_CHARACTERS) {
        return invalid(`${entryPath}.role`, `up to ${MAX_FILE_ROLE_CHARACTERS} characters per language`);
      }
      return { path: filename, role };
    });
  }
  return analysis;
}

function repositoryIdentifier(value: unknown, path: string): string {
  const name = identifier(value, path, 100, GITHUB_REPOSITORY);
  if (name === "." || name === "..") return invalid(path, "a GitHub repository name");
  return name;
}

function managedForkName(value: unknown, path: string): string {
  const name = repositoryIdentifier(value, path);
  if (RESERVED_FORK_NAMES.has(name.toLowerCase()) || CREDENTIAL_IN_PATH.test(name)) {
    return invalid(path, "a repository name available for managed forks");
  }
  return name;
}

function managedForkId(value: unknown, path: string): string {
  const id = identifier(value, path, 19, /^[1-9][0-9]*$/u);
  if (BigInt(id) >= 2n ** 63n) return invalid(path, "a numeric GitHub repository ID");
  return id;
}

function publicSkillPath(filename: string): boolean {
  let parts = filename.split("/");
  if (parts.at(-1) !== "SKILL.md") return false;
  if (SKILL_ROOTS.has(parts[0])) {
    if (parts.length < 4 || parts[1] !== "skills") return false;
    parts = parts.slice(1);
  }
  if (parts.length >= 4 && parts[0] === "skills" && SKILL_GROUPS.has(parts[1])) {
    parts = parts.slice(2);
  }
  return parts.every((part) => SKILL_SEGMENT.test(part));
}

function graphPath(value: unknown, path: string): string {
  const filename = plainText(value, path, 255);
  const segments = filename.split("/");
  const workflow = PUBLIC_WORKFLOW.exec(filename);
  const allowedDotfile = PUBLIC_DOTFILES.has(filename) || publicSkillPath(filename) || (workflow && !SENSITIVE_WORKFLOW.test(workflow[1]));
  if (CREDENTIAL_IN_PATH.test(filename) || segments.length > 8 || segments.some((part) =>
    !part || UNSAFE_EVIDENCE_SEGMENT.test(part) || (part.startsWith(".") && !allowedDotfile))) {
    return invalid(path, "a safe repository-relative source path");
  }
  return filename;
}

function parseFileGraph(value: unknown, path: string): FileGraph {
  const fields = object(value, path, ["sourceCommit", "filesScanned", "partial", "edges"], ["skills", "fileRoles"]);
  const sourceCommit = identifier(fields.sourceCommit, `${path}.sourceCommit`, 40, COMMIT_SHA);
  const filesScanned = count(fields.filesScanned, `${path}.filesScanned`);
  if (filesScanned > 32) return invalid(`${path}.filesScanned`, "at most 32 scanned files");
  if (typeof fields.partial !== "boolean") return invalid(`${path}.partial`, "a boolean");
  const sources = new Set<string>();
  const seen = new Set<string>();
  const edges = array(fields.edges, `${path}.edges`, 32).map((item, index) => {
    const key = `${path}.edges[${index}]`;
    const entry = object(item, key, ["source", "target", "kind", "line"]);
    const source = graphPath(entry.source, `${key}.source`);
    const target = graphPath(entry.target, `${key}.target`);
    if (source === target) return invalid(key, "a relationship between distinct files");
    const kind = relationKinds.find((name) => name === entry.kind);
    if (!kind) return invalid(`${key}.kind`, "a supported relationship kind");
    const line = count(entry.line, `${key}.line`);
    if (line < 1 || line > 1_000_000) return invalid(`${key}.line`, "a source line between 1 and 1000000");
    const identity = `${source}:${target}:${kind}`;
    if (seen.has(identity)) return invalid(key, "a unique relationship");
    seen.add(identity);
    sources.add(source);
    return { source, target, kind, line };
  });
  if (sources.size > filesScanned) return invalid(`${path}.filesScanned`, "a count covering all source files");
  const graph: FileGraph = { sourceCommit, filesScanned, partial: fields.partial, edges };
  if (Object.hasOwn(fields, "fileRoles")) {
    const endpoints = new Set(edges.flatMap(edge => [edge.source, edge.target]));
    graph.fileRoles = array(fields.fileRoles, `${path}.fileRoles`, 64).map((item, index) => {
      const key = `${path}.fileRoles[${index}]`;
      const role = object(item, key, ["path", "role"]);
      const file = graphPath(role.path, `${key}.path`);
      if (!endpoints.delete(file)) return invalid(key, "a unique graph endpoint");
      return { path: file, role: localizedText(role.role, `${key}.role`, 300) };
    });
  }
  if (Object.hasOwn(fields, "skills")) {
    const paths = new Set<string>();
    graph.skills = array(fields.skills, `${path}.skills`, 3).map((item, index) => {
      const key = `${path}.skills[${index}]`;
      const entry = object(item, key, ["path", "name", "description"], ["summary"]);
      const name = identifier(entry.name, `${key}.name`, 64, SKILL_NAME);
      const file = graphPath(entry.path, `${key}.path`);
      const description = plainText(entry.description, `${key}.description`, 1000);
      if (!publicSkillPath(file) || paths.has(file) || CREDENTIAL_IN_PATH.test(name)
        || (file.includes("/") && file.split("/").at(-2) !== name)) {
        return invalid(key, "a unique SKILL.md with a matching skill name");
      }
      if (!description.trim() || Array.from(description).length > 500 || CREDENTIAL_IN_PATH.test(description)
        || /[<>\p{Cc}\p{Cf}\p{Cs}]|:\/\/|```|-----BEGIN [A-Z -]*PRIVATE KEY-----/u.test(description)) {
        return invalid(`${key}.description`, "a safe plain-text skill description");
      }
      paths.add(file);
      const skill: AgentSkill = { path: file, name, description };
      if (Object.hasOwn(entry, "summary")) {
        skill.summary = localizedText(entry.summary, `${key}.summary`, 300);
      }
      return skill;
    });
  }
  return graph;
}

export function parseRepository(value: unknown, path = 'repository'): Repository {
  const fields = object(value, path, [
    "id", "owner", "name", "description", "language", "license", "topics",
    "stars", "forks", "observedAt", "history", "analysis",
  ], ["overview", "managedFork", "fileGraph", "licenseReview"]);
  const name = repositoryIdentifier(fields.name, `${path}.name`);
  const observedAt = timestamp(fields.observedAt, `${path}.observedAt`);
  const stars = count(fields.stars, `${path}.stars`);
  const forks = count(fields.forks, `${path}.forks`);
  const latestTime = Date.parse(observedAt);
  let previousTime = Number.NEGATIVE_INFINITY;
  const history = array(fields.history, `${path}.history`, MAX_HISTORY_POINTS).map((point, index): RepositoryObservation => {
    const pointPath = `${path}.history[${index}]`;
    const entry = object(point, pointPath, ["at", "stars"], ["forks"]);
    const at = timestamp(entry.at, `${pointPath}.at`);
    const pointStars = count(entry.stars, `${pointPath}.stars`);
    const time = Date.parse(at);
    if (time <= previousTime || time > latestTime) {
      return invalid(`${pointPath}.at`, "a unique chronological observation through observedAt");
    }
    if (time === latestTime && pointStars !== stars) {
      return invalid(`${pointPath}.stars`, "the current star count at observedAt");
    }
    previousTime = time;
    const observation: RepositoryObservation = { at, stars: pointStars };
    if (Object.hasOwn(entry, "forks")) {
      observation.forks = count(entry.forks, `${pointPath}.forks`);
      if (time === latestTime && observation.forks !== forks) {
        return invalid(`${pointPath}.forks`, "the current fork count at observedAt");
      }
    }
    return observation;
  });

  const repository: Repository = {
    id: identifier(fields.id, `${path}.id`, 128, REPOSITORY_ID),
    owner: identifier(fields.owner, `${path}.owner`, 39, GITHUB_OWNER),
    name,
    description: fields.description === null ? null : localizedText(fields.description, `${path}.description`, 600),
    language: fields.language === null ? null : plainText(fields.language, `${path}.language`, 100),
    license: fields.license === null ? null : plainText(fields.license, `${path}.license`, 100),
    topics: array(fields.topics, `${path}.topics`, MAX_TOPICS).map((topic, index) =>
      plainText(topic, `${path}.topics[${index}]`, 100),
    ),
    stars,
    forks,
    observedAt,
    history,
    analysis: parseAnalysis(fields.analysis, `${path}.analysis`),
  };
  if (Object.hasOwn(fields, "overview")) {
    const overviewPath = `${path}.overview`;
    const overview = object(fields.overview, overviewPath, ["summary", "observedAt"]);
    const evidenceAt = timestamp(overview.observedAt, `${overviewPath}.observedAt`);
    if (Date.parse(evidenceAt) > Date.parse(observedAt)) {
      return invalid(`${overviewPath}.observedAt`, "an evidence timestamp through repository.observedAt");
    }
    repository.overview = {
      summary: localizedText(overview.summary, `${overviewPath}.summary`, MAX_ANALYSIS_TEXT),
      observedAt: evidenceAt,
    };
  }
  if (Object.hasOwn(fields, "fileGraph")) repository.fileGraph = parseFileGraph(fields.fileGraph, `${path}.fileGraph`);
  if (Object.hasOwn(fields, "licenseReview")) {
    const key = `${path}.licenseReview`;
    const review = object(fields.licenseReview, key, ["sourceCommit", "path", "commercial", "clauses"]);
    const sourceCommit = identifier(review.sourceCommit, `${key}.sourceCommit`, 40, COMMIT_SHA);
    if (sourceCommit !== repository.fileGraph?.sourceCommit) return invalid(key, "license evidence at the graph commit");
    const licensePath = graphPath(review.path, `${key}.path`);
    if (!/^(?:LICENSE|LICENCE|COPYING)(?:[-_.][A-Za-z0-9][A-Za-z0-9._-]{0,50})?$/iu.test(licensePath)) {
      return invalid(`${key}.path`, "a root license document");
    }
    const commercial = commercialScopes.find(scope => scope === review.commercial);
    if (!commercial) return invalid(`${key}.commercial`, "a supported commercial-use status");
    const lines = new Set<number>();
    const clauses = array(review.clauses, `${key}.clauses`, 3).map((value, index) => {
      const clauseKey = `${key}.clauses[${index}]`;
      const clause = object(value, clauseKey, ["start", "end", "text"]);
      const start = count(clause.start, `${clauseKey}.start`);
      const end = count(clause.end, `${clauseKey}.end`);
      if (start < 1 || end < start || end > 50_000 || lines.has(start)) {
        return invalid(clauseKey, "a unique license line range");
      }
      lines.add(start);
      return { start, end, text: localizedText(clause.text, `${clauseKey}.text`, 300) };
    });
    if (!clauses.length) return invalid(`${key}.clauses`, "at least one confirmed clause");
    repository.licenseReview = { sourceCommit, path: licensePath, commercial, clauses };
  }
  if (Object.hasOwn(fields, "managedFork")) {
    const forkPath = `${path}.managedFork`;
    const fork = object(fields.managedFork, forkPath, ["id", "name"]);
    const name = managedForkName(fork.name, `${forkPath}.name`);
    const id = managedForkId(fork.id, `${forkPath}.id`);
    if (id === repository.id || repository.owner.toLowerCase() === "reporium") {
      return invalid(forkPath, "a managed fork of a distinct upstream repository");
    }
    repository.managedFork = { id, name };
  }
  return repository;
}

function parseRanking(value: unknown): Ranking {
  const fields = object(value, "ranking", ["formulaVersion", "windowHours", "baselineToleranceHours", "eligible", "observed"]);
  if (fields.formulaVersion !== 1) return invalid("ranking.formulaVersion", "1");
  const { windowHours, baselineToleranceHours } = fields;
  if (typeof windowHours !== "number" || !Number.isFinite(windowHours) || windowHours <= 0 || windowHours > MAX_WINDOW_HOURS) {
    return invalid("ranking.windowHours", `a positive number up to ${MAX_WINDOW_HOURS}`);
  }
  if (typeof baselineToleranceHours !== "number" || !Number.isFinite(baselineToleranceHours)
    || baselineToleranceHours < 0 || baselineToleranceHours >= windowHours) {
    return invalid("ranking.baselineToleranceHours", "a nonnegative number smaller than windowHours");
  }
  const eligible = count(fields.eligible, "ranking.eligible");
  const observed = count(fields.observed, "ranking.observed");
  if (observed > eligible) return invalid("ranking.observed", "a count at or below ranking.eligible");
  return { formulaVersion: 1, windowHours, baselineToleranceHours, eligible, observed };
}

function parseTrending(value: unknown, ids: ReadonlySet<string>, generatedTime: number): NonNullable<Catalog["trending"]> {
  const fields = object(value, "trending", [], trendingPeriods);
  const trending: NonNullable<Catalog["trending"]> = {};
  const baselineFields = [
    ["previousObservedAt", "previousPosition"],
    ["previousSampleObservedAt", "previousSamplePosition"],
  ] as const;
  for (const period of trendingPeriods) {
    if (!Object.hasOwn(fields, period)) continue;
    const path = `trending.${period}`;
    const snapshot = object(fields[period], path, ["observedAt", "entries"], [
      "sourceCount", "incomplete", "comparisonBasis", ...baselineFields.map(([observed]) => observed),
    ]);
    const observedAt = timestamp(snapshot.observedAt, `${path}.observedAt`);
    if (Date.parse(observedAt) > generatedTime) {
      return invalid(`${path}.observedAt`, "a ranking observation through generatedAt");
    }
    const parsed: TrendingSnapshot = { observedAt, entries: [] };
    if (Object.hasOwn(snapshot, "comparisonBasis")) {
      if (snapshot.comparisonBasis !== "calendar") return invalid(`${path}.comparisonBasis`, "calendar");
      parsed.comparisonBasis = snapshot.comparisonBasis;
    }
    const baselines = baselineFields.map(([observed, rank]) => {
      if (Object.hasOwn(snapshot, observed)) {
        const baselineAt = timestamp(snapshot[observed], `${path}.${observed}`);
        if (Date.parse(baselineAt) >= Date.parse(observedAt)) {
          return invalid(`${path}.${observed}`, "a ranking observation before observedAt");
        }
        parsed[observed] = baselineAt;
      }
      return { observed, rank, positions: new Set<number>() };
    });
    const seen = new Set<string>();
    let previousPosition = 0;
    parsed.entries = array(snapshot.entries, `${path}.entries`, MAX_REPOSITORIES).map((value, index) => {
      const item = `${path}.entries[${index}]`;
      const fields = object(value, item, ["id", "position"], ["stars", "owner", "name", ...baselineFields.map(([, rank]) => rank)]);
      const id = identifier(fields.id, `${item}.id`, 128, REPOSITORY_ID);
      if (seen.has(id)) return invalid(`${item}.id`, "a unique repository ID in this ranking");
      const position = count(fields.position, `${item}.position`);
      if (position <= previousPosition) return invalid(`${item}.position`, "a strictly increasing positive position");
      seen.add(id);
      previousPosition = position;
      const entry: TrendingEntry = { id, position };
      if (Object.hasOwn(fields, "stars")) entry.stars = fields.stars === null ? null : count(fields.stars, `${item}.stars`);
      for (const { observed, rank, positions } of baselines) {
        if (!Object.hasOwn(fields, rank)) continue;
        if (parsed[observed] === undefined) return invalid(`${item}.${rank}`, `an associated ${observed}`);
        const previous = fields[rank] === null ? null : count(fields[rank], `${item}.${rank}`);
        if (previous !== null) {
          if (previous === 0 || positions.has(previous)) {
            return invalid(`${item}.${rank}`, "a unique positive position in the previous ranking");
          }
          positions.add(previous);
        }
        entry[rank] = previous;
      }
      if (Object.hasOwn(fields, "owner") || Object.hasOwn(fields, "name")) {
        const owner = identifier(fields.owner, `${item}.owner`, 39, GITHUB_OWNER);
        const name = repositoryIdentifier(fields.name, `${item}.name`);
        if (owner.toLowerCase() === "reporium" || CREDENTIAL_IN_PATH.test(`${owner}/${name}`)) {
          return invalid(item, "a public upstream repository name");
        }
        Object.assign(entry, { owner, name });
      } else if (!ids.has(id)) {
        return invalid(`${item}.id`, "an exported repository ID or an upstream owner and name");
      }
      return entry;
    });
    if (Object.hasOwn(snapshot, "sourceCount")) {
      const sourceCount = count(snapshot.sourceCount, `${path}.sourceCount`);
      if (sourceCount < parsed.entries.length) return invalid(`${path}.sourceCount`, "a count covering the displayed entries");
      parsed.sourceCount = sourceCount;
    }
    if (Object.hasOwn(snapshot, "incomplete")) {
      if (typeof snapshot.incomplete !== "boolean") return invalid(`${path}.incomplete`, "a boolean");
      parsed.incomplete = snapshot.incomplete;
    }
    trending[period] = parsed;
  }
  return trending;
}

function parseManagedForks(input: unknown): ManagedForkRecord[] {
  const upstreams = new Set<string>();
  const ids = new Set<string>();
  const names = new Set<string>();
  const forks = array(input, "managedForks", MAX_REPOSITORIES).map((value, index) => {
    const path = `managedForks[${index}]`;
    const fields = object(value, path, ["id", "name", "upstreamId"]);
    const id = managedForkId(fields.id, `${path}.id`);
    const upstreamId = managedForkId(fields.upstreamId, `${path}.upstreamId`);
    const name = managedForkName(fields.name, `${path}.name`);
    if (upstreams.has(upstreamId) || ids.has(id) || names.has(name.toLowerCase())) {
      return invalid(path, "a unique managed fork identity");
    }
    upstreams.add(upstreamId);
    ids.add(id);
    names.add(name.toLowerCase());
    return { id, upstreamId, name };
  });
  if ([...upstreams].some((id) => ids.has(id))) {
    return invalid("managedForks", "upstream and fork IDs that do not overlap");
  }
  return forks;
}

export function parseCatalog(input: unknown): Catalog {
  const fields = object(input, "catalog", ["schemaVersion", "generatedAt", "ranking", "repositories"], ["trending", "managedForks"]);
  if (fields.schemaVersion !== 1) return invalid("schemaVersion", "1");
  const generatedAt = fields.generatedAt === null ? null : timestamp(fields.generatedAt, "generatedAt");
  const repositories = array(fields.repositories, "repositories", MAX_REPOSITORIES);
  const ranking = parseRanking(fields.ranking);
  if (generatedAt === null && (repositories.length > 0 || ranking.eligible > 0)) {
    return invalid("generatedAt", "a generation timestamp for published data");
  }
  if (ranking.eligible < repositories.length) {
    return invalid("ranking.eligible", "a count covering all exported repositories");
  }

  const generatedTime = generatedAt === null ? Number.NEGATIVE_INFINITY : Date.parse(generatedAt);
  const ids = new Set<string>();
  const names = new Set<string>();
  let observed = 0;
  const parsed = repositories.map((entry, index) => {
    const path = `repositories[${index}]`;
    const repository = parseRepository(entry, path);
    const qualifiedName = repositoryName(repository);
    if (ids.has(repository.id)) return invalid(`${path}.id`, "a unique repository ID");
    if (names.has(qualifiedName)) return invalid(`${path}.name`, "a unique GitHub owner/name pair");
    if (Date.parse(repository.observedAt) > generatedTime) {
      return invalid(`${path}.observedAt`, "an observation through generatedAt");
    }
    ids.add(repository.id);
    names.add(qualifiedName);
    if (netStarGrowth(repository, ranking.windowHours, ranking.baselineToleranceHours) !== null) observed++;
    return repository;
  });
  if (ranking.observed !== observed) return invalid("ranking.observed", "the count of exported repositories with a usable baseline");
  const catalog: Catalog = { schemaVersion: 1, generatedAt, ranking, repositories: parsed };
  if (Object.hasOwn(fields, "trending")) catalog.trending = parseTrending(fields.trending, ids, generatedTime);
  if (Object.hasOwn(fields, "managedForks")) {
    catalog.managedForks = parseManagedForks(fields.managedForks);
    if (generatedAt === null && catalog.managedForks.length) {
      return invalid("generatedAt", "a generation timestamp for published forks");
    }
  }
  return catalog;
}

function repositoryName({ owner, name }: Repository): string {
  return `${owner}/${name}`.toLowerCase();
}

export function githubUrl({ owner, name }: Pick<Repository, "owner" | "name">): string {
  return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
}

export function starHistory(repository: Repository): Observation[] {
  const { history, observedAt, stars } = repository;
  const last = history.at(-1);
  if (last && Date.parse(last.at) === Date.parse(observedAt)) return history;
  return [...history, { at: observedAt, stars }];
}

export function repositoryHistory(repository: Repository): RepositoryObservation[] {
  const observations: RepositoryObservation[] = starHistory(repository);
  const latest = observations.at(-1);
  if (!latest || latest.forks !== undefined) return observations;
  return [...observations.slice(0, -1), { ...latest, forks: repository.forks }];
}

export function netStarGrowth(repository: Repository, windowHours: number, baselineToleranceHours: number): number | null {
  const target = Date.parse(repository.observedAt) - windowHours * HOUR_MS;
  const { history } = repository;
  let start = 0;
  let end = history.length;

  while (start < end) {
    const middle = Math.floor((start + end) / 2);
    if (Date.parse(history[middle].at) < target) start = middle + 1;
    else end = middle;
  }

  const earlier = start === 0 ? undefined : history[start - 1];
  const later = history[start];
  const earlierDistance = earlier ? target - Date.parse(earlier.at) : Infinity;
  const laterDistance = later ? Date.parse(later.at) - target : Infinity;
  const distance = Math.min(earlierDistance, laterDistance);
  // A tie uses the observation at or before the target window boundary.
  const baseline = earlierDistance <= laterDistance ? earlier : later;
  if (baseline === undefined || distance > baselineToleranceHours * HOUR_MS) return null;
  return repository.stars - baseline.stars;
}

export function compareByGrowth(left: Repository, right: Repository, ranking: Ranking): number {
  const leftGrowth = netStarGrowth(left, ranking.windowHours, ranking.baselineToleranceHours);
  const rightGrowth = netStarGrowth(right, ranking.windowHours, ranking.baselineToleranceHours);
  if (leftGrowth !== rightGrowth) {
    if (leftGrowth === null) return 1;
    if (rightGrowth === null) return -1;
    return rightGrowth - leftGrowth;
  }
  if (left.stars !== right.stars) return right.stars - left.stars;
  const leftName = repositoryName(left);
  const rightName = repositoryName(right);
  if (leftName === rightName) return 0;
  return leftName < rightName ? -1 : 1;
}
