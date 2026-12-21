import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  compareByGrowth,
  githubUrl,
  netStarGrowth,
  parseCatalog,
  repositoryHistory,
  starHistory,
} from "../src/lib/catalog.ts";
import { plotStars } from "../src/lib/star-chart.ts";

const sourceCatalog = JSON.parse(readFileSync(new URL("../src/data/catalog.json", import.meta.url), "utf8"));
const observedAt = "2026-12-09T12:00:00Z";

function repository(overrides = {}) {
  return {
    id: "123456",
    owner: "test-owner",
    name: "test-repo",
    description: { ko: "테스트 저장소", en: "Test repository" },
    language: "TypeScript",
    license: "MIT",
    topics: ["testing"],
    stars: 10,
    forks: 2,
    observedAt,
    history: [{ at: "2026-12-08T12:00:00Z", stars: 12 }],
    analysis: {
      summary: { ko: "테스트 분석", en: "Test analysis" },
      sourceCommit: "a".repeat(40),
    },
    ...overrides,
  };
}

function catalog(repositories, ranking = {}) {
  return {
    schemaVersion: 1,
    generatedAt: "2026-12-09T12:15:00Z",
    ranking: {
      formulaVersion: 1,
      windowHours: 24,
      baselineToleranceHours: 2,
      eligible: repositories.length,
      observed: repositories.length,
      ...ranking,
    },
    repositories,
  };
}

test("the checked-in catalog implements the public contract", () => {
  assert.deepEqual(parseCatalog(sourceCatalog), sourceCatalog);
});

test("accepts verified skill descriptions on either language's file map", () => {
  const skill = { name: "formatter", path: ".agents/skills/formatter/SKILL.md", description: "Formats source before review." };
  const fileGraph = { sourceCommit: "a".repeat(40), filesScanned: 1, partial: true, edges: [], skills: [skill] };
  assert.deepEqual(parseCatalog(catalog([repository({ fileGraph })])).repositories[0].fileGraph.skills, [skill]);
  const curated = { ...skill, path: "skills/.curated/formatter/SKILL.md" };
  assert.deepEqual(parseCatalog(catalog([repository({ fileGraph: { ...fileGraph, skills: [curated] } })])).repositories[0].fileGraph.skills, [curated]);
  for (const skills of [
    [skill, skill],
    [{ ...skill, path: ".env/skills/formatter/SKILL.md" }],
    [{ ...skill, path: "skills/.env/formatter/SKILL.md" }],
    [{ ...skill, path: "skills/other/SKILL.md" }],
    [{ ...skill, description: "<script>content</script>" }],
  ]) {
    assert.throws(() => parseCatalog(catalog([repository({ fileGraph: { ...fileGraph, skills } })])), /skills/u);
  }
});

test("accepts a partial export with truthful coverage and builds the canonical GitHub URL", () => {
  const input = catalog([repository()], { eligible: 12 });
  const parsed = parseCatalog(input);
  assert.deepEqual(parsed, input);
  assert.equal(githubUrl(parsed.repositories[0]), "https://github.com/test-owner/test-repo");
});

test("rejects missing translations, noncanonical dates and unexpected private fields", () => {
  assert.throws(() => parseCatalog(catalog([repository({ description: { ko: "테스트" } })])), /description/);
  assert.throws(() => parseCatalog(catalog([repository({ latestToken: "test-value" })])), /only these optional fields/);
  assert.throws(() => parseCatalog(catalog([repository({ observedAt: "2026-11-31T12:00:00Z" })])), /calendar date/);
  assert.throws(() => parseCatalog(catalog([repository({ observedAt: "2026-12-09T21:00:00+09:00" })])), /UTC timestamp/);
  assert.throws(() => parseCatalog(catalog([repository({ observedAt: "2026-12-09T12:16:00Z" })])), /through generatedAt/);
  assert.throws(() => parseCatalog({ ...catalog([repository()]), generatedAt: null }), /generation timestamp/);
});

test("rejects identifiers unsafe for GitHub route segments and duplicate identities", () => {
  assert.throws(() => parseCatalog(catalog([repository({ name: ".." })])), /repository name/);
  assert.throws(() => parseCatalog(catalog([repository({ owner: "test/owner" })])), /identifier/);
  assert.throws(() => parseCatalog(catalog([repository({ name: "K" })])), /identifier/);
  assert.throws(() => parseCatalog(catalog([repository(), repository({ name: "second" })])), /unique repository ID/);
  assert.throws(() => parseCatalog(catalog([repository(), repository({ id: "2", owner: "TEST-OWNER" })])), /unique GitHub owner\/name/);
});

test("accepts only a distinct managed fork with a safe name and stable ID", () => {
  const expected = { name: "test-repo", id: "234567" };
  assert.deepEqual(parseCatalog(catalog([repository({ managedFork: expected })])).repositories[0].managedFork, expected);
  for (const fork of [
    { ...expected, name: ".." }, { ...expected, name: "other/name" },
    { ...expected, id: "123456" },
    { ...expected, id: "0" }, { ...expected, href: "https://example.org" },
  ]) {
    assert.throws(() => parseCatalog(catalog([repository({ managedFork: fork })])), /managedFork/);
  }
});

test("rejects protected account repository names as fork destinations in any case", () => {
  for (const name of [".GitHub", "Reporium", "reporium-PRIVATE", "REPORIUM.GitHub.io"]) {
    const managedFork = { id: "234567", name };
    assert.throws(() => parseCatalog(catalog([repository({ managedFork })])), /managedFork\.name/);
  }
});

test("rejects inconsistent star observations and reported coverage", () => {
  assert.throws(() => parseCatalog(catalog([repository({ stars: -1 })])), /nonnegative safe integer/);
  assert.throws(() => parseCatalog(catalog([repository({ history: [{ at: observedAt, stars: 9 }] })])), /current star count/);
  assert.throws(() => parseCatalog(catalog([repository({ history: [{ at: "2026-12-09T12:05:00Z", stars: 10 }] })])), /through observedAt/);
  assert.throws(() => parseCatalog(catalog([repository({ history: [] })])), /usable baseline/);
  assert.throws(() => parseCatalog(catalog([repository()], { eligible: 0, observed: 0 })), /covering all exported repositories/);
});

test("selects the nearest real baseline, resolves ties with the earlier sample and preserves negative growth", () => {
  const history = [
    { at: "2026-12-08T10:00:00Z", stars: 14 },
    { at: "2026-12-08T11:00:00Z", stars: 12 },
    { at: "2026-12-08T13:00:00Z", stars: 11 },
    { at: "2026-12-08T14:00:00Z", stars: 13 },
  ];
  assert.equal(netStarGrowth(repository({ history }), 24, 2), -2);
  assert.equal(netStarGrowth(repository({ history: history.slice(2) }), 24, 2), -1);
  assert.equal(netStarGrowth(repository({ history }), 24, 0.5), null);
  assert.equal(netStarGrowth(repository({ history: [] }), 24, 2), null);
});

test("includes the latest observation exactly once in chart data", () => {
  const current = { at: observedAt, stars: 10 };
  assert.deepEqual(starHistory(repository({ history: [] })), [current]);
  const stored = [{ at: "2026-12-09T12:00:00.000Z", stars: 10 }];
  assert.deepEqual(starHistory(repository({ history: stored })), stored);
});

test("accepts mixed star and fork history without synthesizing missing historical fork counts", () => {
  const history = [
    { at: "2026-12-08T11:00:00Z", stars: 9, forks: 0 },
    { at: "2026-12-08T12:00:00Z", stars: 12 },
  ];
  const parsed = parseCatalog(catalog([repository({ history })])).repositories[0];
  const current = { at: observedAt, stars: 10, forks: 2 };
  assert.deepEqual(parsed.history, history);
  assert.deepEqual(repositoryHistory(parsed), [...history, current]);
  for (const stored of [current, { at: observedAt, stars: 10 }]) {
    const withCurrent = parseCatalog(catalog([repository({ history: [...history, stored] })])).repositories[0];
    assert.deepEqual(repositoryHistory(withCurrent), [...history, current]);
  }
  assert.throws(() => parseCatalog(catalog([repository({ history: [{ ...history[0], forks: -1 }, history[1]] })])), /history\[0\]\.forks/);
  assert.throws(() => parseCatalog(catalog([repository({ history: [...history, { ...current, forks: 3 }] })])), /current fork count/);
});

test("plots recorded timestamps and keeps a flat history distinct from missing history", () => {
  const frame = { left: 0, right: 100, top: 0, bottom: 24 };
  const observations = [
    { at: "2026-12-09T10:00:00Z", stars: 10 },
    { at: "2026-12-09T10:30:00Z", stars: 12 },
    { at: observedAt, stars: 11 },
  ];
  assert.equal(plotStars(observations.slice(-1), frame), null);
  assert.equal(plotStars(observations, frame).line, "0.0,24.0 25.0,0.0 100.0,12.0");
  assert.equal(plotStars(observations.map((point) => ({ ...point, stars: 10 })), frame).line,
    "0.0,12.0 25.0,12.0 100.0,12.0");
});

test("validates previous Trending ranks and distinguishes absent from unknown", () => {
  const previousObservedAt = "2026-12-09T11:00:00Z";
  const entries = [
    { id: "123456", position: 1, previousPosition: 4 },
    { id: "42", position: 2, owner: "test-owner", name: "ran-before", previousPosition: null },
    { id: "43", position: 3, owner: "test-owner", name: "uncertain" },
  ];
  const parse = (overrides = {}) => parseCatalog({
    ...catalog([repository()]),
    trending: { daily: { observedAt, previousObservedAt, entries, ...overrides } },
  }).trending.daily;
  assert.deepEqual(parse().entries, entries);
  assert.equal(parse().previousObservedAt, previousObservedAt);
  assert.throws(() => parse({ previousObservedAt: observedAt }), /before observedAt/);
  assert.throws(() => parse({ entries: [{ ...entries[0], previousPosition: 0 }] }), /positive position/);
  assert.throws(() => parse({ entries: [entries[0], { ...entries[1], previousPosition: 4 }] }), /unique positive position/);
  assert.throws(() => parseCatalog({ ...catalog([repository()]), trending: { daily: { observedAt, entries } } }), /associated previousObservedAt/);
});

test("validates calendar and previous-sample Trending positions independently", () => {
  const previousObservedAt = "2026-12-08T11:00:00Z";
  const previousSampleObservedAt = "2026-12-09T11:45:00Z";
  const entries = [
    { id: "123456", position: 1, previousPosition: 1, previousSamplePosition: 4 },
    { id: "42", position: 2, owner: "test-owner", name: "recently-ranked", previousSamplePosition: null },
    { id: "43", position: 3, owner: "test-owner", name: "still-unknown" },
  ];
  const parse = (snapshot) => parseCatalog({ ...catalog([repository()]), trending: { daily: snapshot } }).trending.daily;
  const snapshot = { comparisonBasis: "calendar", observedAt, previousObservedAt, previousSampleObservedAt, entries };
  assert.deepEqual(parse(snapshot), snapshot);
  assert.deepEqual(parse({
    comparisonBasis: "calendar", observedAt, previousSampleObservedAt, entries: entries.slice(1),
  }).entries, entries.slice(1));
  assert.throws(() => parse({ ...snapshot, comparisonBasis: "rolling" }), /comparisonBasis/);
  assert.throws(() => parse({ ...snapshot, previousSampleObservedAt: observedAt }), /before observedAt/);
  assert.throws(() => parse({ comparisonBasis: "calendar", observedAt, previousObservedAt, entries }), /associated previousSampleObservedAt/);
  assert.throws(() => parse({ ...snapshot, entries: [entries[0], { ...entries[1], previousSamplePosition: 4 }] }), /unique positive position/);
});

test("validates bilingual roles against the exact set of analyzed files", () => {
  const entry = repository();
  const evidence = ["README.md", "src/index.ts"];
  const roles = evidence.map((path) => ({ path, role: { ko: "파일 설명.", en: "File description." } }));
  const parse = (fileRoles, paths = evidence) =>
    parseCatalog(catalog([{ ...entry, analysis: { ...entry.analysis, evidence: paths, fileRoles } }]));
  assert.deepEqual(parse(roles).repositories[0].analysis.fileRoles, roles);
  for (const invalid of [
    [],
    roles.slice(0, 1),
    [roles[0], roles[0]],
    [roles[0], { ...roles[1], path: "../index.ts" }],
    [roles[0], { ...roles[1], path: "never-read.ts" }],
    [roles[0], { ...roles[1], role: { en: "English only." } }],
    [roles[0], { ...roles[1], role: { ko: "설".repeat(361), en: "File." } }],
  ]) {
    assert.throws(() => parse(invalid), /fileRoles/);
  }
  assert.throws(() => parse(roles, []), /fileRoles/);
});

test("validates commit-pinned file graphs independently of the introduction and rejects unsafe evidence", () => {
  const edge = { source: "src/start.ts", target: "lib/parser.ts", kind: "import", line: 6 };
  const graph = { sourceCommit: "b".repeat(40), filesScanned: 1, partial: true, edges: [edge] };
  const parse = (fileGraph) => parseCatalog(catalog([repository({ analysis: null, fileGraph })])).repositories[0].fileGraph;
  assert.deepEqual(parse(graph), graph);
  assert.deepEqual(parse({ ...graph, filesScanned: 0, edges: [] }).edges, []);
  for (const fields of [
    { sourceCommit: "HEAD" }, { filesScanned: 0 }, { filesScanned: 33 },
    { partial: 1 }, { edges: Array(33).fill(edge) }, { edges: [edge, { ...edge, line: 7 }] },
    { edges: [{ ...edge, target: edge.source }] }, { edges: [{ ...edge, line: 0 }] },
    { edges: [{ ...edge, line: 1_000_001 }] }, { edges: [{ ...edge, kind: "runs" }] },
    { rawSource: "private" },
  ]) assert.throws(() => parse({ ...graph, ...fields }), /fileGraph/);
  for (const known of [".gitlab-ci.yml", ".github/CONTRIBUTING.md", ".github/workflows/release.v2.yaml", ".vscode/tasks.json"]) {
    assert.equal(parse({ ...graph, edges: [{ ...edge, source: "README.md", target: known, kind: "link" }] }).edges[0].target, known);
  }
  for (const bad of [
    ".github/workflows/../ship.yml", ".github/workflows/local/ship.yml", "pkg/.github/workflows/ship.yml",
    ".github/workflows/secrets-prod.yml", ".github/workflows/deploy-private_key.yaml", ".github/workflows/.hidden.yaml",
    ".github/workflows/secrets.env", ".github/workflows/ship.yml%2Fignored", ".gitlab-ci.local.yml",
    ".vscode/credentials.json", ".vscode/tasks.json/subfile", ".github/private.yml", ".ssh/id_rsa", ".git/config",
    "/outside.py", "x/../y.py", "x/%2e/y.py", ".env", "x#L1", "a/b/c/d/e/f/g/h/i.js", "ghp_" + "x".repeat(36)]) {
    assert.throws(() => parse({ ...graph, edges: [{ ...edge, target: bad }] }), /source path/);
  }
});

test("accepts bilingual analysis sections and rejects unsafe evidence file paths", () => {
  const entry = repository();
  const analysis = {
    ...entry.analysis,
    features: { ko: "문서 생성", en: "Generates documentation" },
    architecture: { ko: "정적 생성기", en: "Static generator" },
    limitations: { ko: "호환성 범위는 미확인", en: "Compatibility remains unverified" },
    evidence: ["README.md", "packages/example/package.json"],
  };
  assert.deepEqual(parseCatalog(catalog([{ ...entry, analysis }])).repositories[0].analysis, analysis);
  for (const unsafe of [
    "/README.md", "docs/../README.md", "docs//README.md", "docs/./README.md", "docs/README.md#edit",
    "https://example.com", "docs/%2e%2e/README.md", "src\\README.md", "docs\n/README.md",
  ]) {
    assert.throws(() => parseCatalog(catalog([{ ...entry, analysis: { ...analysis, evidence: [unsafe] } }])),
      /repository-relative file path/);
  }
  assert.throws(() => parseCatalog(catalog([{ ...entry, analysis: { ...analysis, evidence: ["README.md", "README.md"] } }])),
    /unique paths/);
  assert.throws(() => parseCatalog(catalog([{ ...entry, analysis: { ...analysis, architecture: { en: "In English only" } } }])),
    /architecture/);
  assert.throws(() => parseCatalog(catalog([{ ...entry, analysis: { ...analysis, rawEvidence: "README body" } }])),
    /only these optional fields/);
});

test("sorts measured growth ahead of missing data and breaks ties by total stars then name", () => {
  const entries = [
    repository({ name: "missing", history: [], stars: 100 }),
    repository({ name: "second" }),
    repository({ name: "first" }),
    repository({ name: "more-stars", stars: 20, history: [{ at: "2026-12-08T12:00:00Z", stars: 22 }] }),
    repository({ name: "zero", stars: 12 }),
  ];
  entries.sort((left, right) => compareByGrowth(left, right, catalog([]).ranking));
  assert.deepEqual(entries.map(({ name }) => name), ["zero", "more-stars", "first", "second", "missing"]);
});

test("accepts period snapshots with independent positions and truthful partial coverage", () => {
  const input = catalog([repository(), repository({ id: "other-repo", name: "other" })]);
  const daily = {
    observedAt: "2026-12-09T12:10:00Z",
    entries: [{ id: "other-repo", position: 1, stars: null }, { id: "123456", position: 3, stars: 52 }],
    sourceCount: 4,
    incomplete: true,
  };
  const monthly = { observedAt, entries: [{ id: "123456", position: 1 }] };
  const trending = { daily, monthly };
  assert.deepEqual(parseCatalog({ ...input, trending }).trending, trending);
  const parseDaily = (overrides) => parseCatalog({ ...input, trending: { daily: { ...daily, ...overrides } } });
  assert.throws(() => parseDaily({ observedAt: "2026-12-09T12:16:00Z" }), /ranking observation through generatedAt/);
  assert.throws(() => parseDaily({ entries: [{ id: "missing", position: 1 }] }), /exported repository ID/);
  assert.throws(() => parseDaily({ entries: [{ id: "123456", position: 0 }] }), /strictly increasing/);
  assert.throws(() => parseDaily({ entries: daily.entries.toReversed() }), /strictly increasing/);
  assert.throws(() => parseDaily({ entries: [...daily.entries, { id: "123456", position: 4 }] }), /unique repository ID/);
  assert.throws(() => parseDaily({ sourceCount: 1 }), /count covering/);
  assert.throws(() => parseDaily({ incomplete: 1 }), /boolean/);
  const ranked = { id: "999", position: 4, stars: 60, owner: "example", name: "new-library" };
  assert.deepEqual(parseDaily({ entries: [...daily.entries, ranked] }).trending.daily.entries.at(-1), ranked);
  assert.throws(() => parseDaily({ entries: [{ ...ranked, name: "../private" }] }), /entries\[0\]\.name/);
  assert.throws(() => parseDaily({ entries: [{ ...ranked, owner: "Reporium" }] }), /public upstream/);
  assert.throws(() => parseDaily({ entries: [{ id: ranked.id, position: 1, owner: ranked.owner }] }), /name/);
});

test("validates evidence dates and both languages for a short repository overview", () => {
  const overview = { summary: { ko: "짧은 소개입니다.", en: "A short repository overview." }, observedAt };
  const parseOverview = (value) => parseCatalog(catalog([repository({ overview: value })])).repositories[0].overview;
  assert.deepEqual(parseOverview(overview), overview);
  assert.throws(() => parseOverview({ ...overview, observedAt: "2026-12-09T12:01:00Z" }), /through repository\.observedAt/);
  assert.throws(() => parseOverview({ ...overview, summary: { en: overview.summary.en } }), /overview\.summary/);
});
