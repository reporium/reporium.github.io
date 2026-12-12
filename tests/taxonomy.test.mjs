import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyRepository, topicGroups } from "../src/lib/taxonomy.ts";

function classify(fields = {}) {
  return classifyRepository({
    name: "example-project", topics: [], description: null, analysis: null, ...fields,
  });
}

test("every public filter has a unique URL identifier and two labels", () => {
  const topics = topicGroups.flatMap((group) => [group, ...group.children]);
  assert.equal(new Set(topics.map(({ id }) => id)).size, topics.length);
  for (const topic of topics) {
    assert.match(topic.id, /^[a-z][a-z0-9-]*$/u);
    assert.ok(topic.label.en.trim() && topic.label.ko.trim());
  }
});

test("a repository can match multiple groups and children once in display order", () => {
  assert.deepEqual(classify({ topics: ["rEd-TeAm", "blue-teaming", "claude-code-hooks", "codex-cli", "claude"] }),
    ["ai", "codex", "claude", "security", "red-team", "blue-team", "development", "cli"]);
  assert.deepEqual(classify({ name: "MyLLM", topics: ["ai-art", "local-llm", "mcp-server"] }),
    ["ai", "llm", "image", "mcp"]);
});

test("the same filter IDs follow from English or Korean project evidence", () => {
  const expected = ["ai", "llm", "image", "security", "blue-team"];
  assert.deepEqual(classify({ overview: { summary: {
    en: "Large language models and text-to-image software for a blue team.", ko: "",
  } } }), expected);
  assert.deepEqual(classify({ description: {
    ko: "블루팀에서 대규모 언어 모델과 이미지 생성에 사용하는 도구입니다.", en: "",
  } }), expected);
  assert.deepEqual(classify({ name: "example", analysis: { summary: {
    en: "", ko: "클로드와 코덱스를 위한 도구입니다.",
  } } }), ["ai", "codex", "claude"]);
});

test("ordinary images, ambiguous fragments and disavowed AI tags stay out of AI filters", () => {
  assert.deepEqual(classify({ name: "domain-mailer", topics: ["anti-ai", "images", "user-agent"],
    description: { en: "Efficient disk image compression for email.", ko: "이미지 압축 도구" } }), []);
  assert.deepEqual(classify({ name: "claudette-codexterity", topics: ["social", "retail", "paint"] }), []);
  assert.deepEqual(classify({ name: "docker-image", topics: ["docker"] }), ["infrastructure", "cloud"]);
  assert.deepEqual(classify({ topics: ["security", "vulnerability"] }), ["security"]);
});

test("classification uses project evidence, excluding owners, unverified fields and runtime language", () => {
  assert.deepEqual(classify({ owner: "openai", language: "Swift", name: "handbook", analysis: {
    summary: { en: "A reference handbook.", ko: "참고서" },
    limitations: { en: "No mobile app or CLI.", ko: "모바일 앱을 지원하지 않음." },
  } }), []);
  assert.deepEqual(classify({ topics: ["react-native", "siem", "postgresql", "e2e-testing"] }),
    ["security", "blue-team", "development", "mobile", "testing", "infrastructure", "data"]);
});

test("new subjects recognize both language descriptions and precise upstream tags", () => {
  const result = classify({ topics: ["sbom", "webauthn", "selfhosted", "lsp", "rag", "qlora", "etl", "github-actions"] });
  for (const id of ["supply-chain", "identity", "self-hosted", "editor", "rag", "training", "streaming", "automation"]) {
    assert.ok(result.includes(id), id);
  }
  assert.deepEqual(classify({ description: { ko: "검색 증강 생성과 모델 학습을 위한 도구", en: "" } }), ["ai", "rag", "training"]);
  assert.deepEqual(classify({ description: { en: "Training material for bicycle access routes.", ko: "" } }), []);
});
