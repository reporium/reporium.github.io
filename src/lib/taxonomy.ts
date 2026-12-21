import type { LocalizedText, Repository } from "./catalog.ts";

export type Topic = { id: string; label: LocalizedText };
export type TopicGroup = Topic & { children: readonly Topic[] };
type Rule = Topic & { terms: RegExp; tags: ReadonlySet<string> };

function normalize(value: string): string {
  return value.normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// Phrase matches respect word boundaries. Common Korean particles may attach to the last word.
// Short or ambiguous signals in the last argument match whole upstream topic tags only.
function rule(id: string, ko: string, en: string, phrases: string[], tags: string[] = []): Rule {
  const alternatives = phrases.map((phrase) => {
    const words = normalize(phrase);
    return /[가-힣]$/u.test(words) ? words + "(?:에서|으로|에게|와|과|의|을|를|은|는|이|가|에|로|용)?" : words;
  });
  return {
    id,
    label: { ko, en },
    terms: new RegExp(`(?:^| )(?:${alternatives.join("|")})(?= |$)`, "mu"),
    tags: new Set(tags.map(normalize)),
  };
}

const rules = [
  {
    ...rule("ai", "AI", "AI",
      ["AI", "artificial intelligence", "machine learning", "deep learning", "inference engine",
        "인공지능", "머신 러닝", "머신러닝", "딥러닝", "추론 엔진"],
      ["openai", "ai-tools", "local-ai", "generative-ai", "edge-ai"]),
    children: [
      rule("agent-skills", "에이전트 스킬", "Agent skills", [
        "agent skills", "agent skill", "codex skills", "claude skills", "에이전트 스킬",
      ], ["agent-skills", "agent-skill", "claude-code-skill", "claude-code-skills", "codex-skills", "skill-library"]),
      rule("codex", "Codex", "Codex", ["Codex", "코덱스"]),
      rule("claude", "Claude", "Claude", ["Claude", "클로드"]),
      rule("llm", "LLM · 언어 모델", "LLMs", [
        "LLM", "LLMs", "large language model", "large language models", "language model inference",
        "llama.cpp", "ollama", "대규모 언어 모델", "거대 언어 모델", "대형 언어 모델",
      ], ["llama", "gguf", "local-llm", "llm-inference", "llm-serving"]),
      rule("image", "이미지 생성 · 비전", "Image & vision", [
        "image generation", "image synthesis", "AI generated images", "AI image generator",
        "text to image", "image to image", "computer vision",
        "stable diffusion", "vision model", "vision models", "이미지 생성", "컴퓨터 비전", "비전 모델",
      ], ["ai-image", "ai-art", "image-generation", "diffusion-models"]),
      rule("agents", "AI 에이전트", "AI agents", [
        "AI agent", "AI agents", "agentic", "agent skill", "agent skills", "agent harness",
        "agent framework", "agent memory", "multi agent", "coding agent", "coding agents", "AI 에이전트", "코딩 에이전트",
      ], ["aiagentframework", "agent-orchestration", "agent-teams", "agent-workspace"]),
      rule("rag", "RAG · 문서 검색", "RAG & retrieval", [
        "retrieval augmented generation", "retrieval augmented language model", "검색 증강 생성",
      ], ["rag", "rag-pipeline", "graphrag", "document-retrieval"]),
      rule("training", "모델 학습 · 튜닝", "Training & fine-tuning", [
        "fine tuning", "finetuning", "model training", "모델 학습", "파인튜닝", "미세 조정",
      ], ["lora", "qlora", "peft", "model-training"]),
      rule("mcp", "MCP", "MCP", ["MCP", "model context protocol", "모델 컨텍스트 프로토콜"]),
      rule("speech", "음성 AI", "Speech AI", [
        "speech recognition", "speech synthesis", "text to speech", "speech to text",
        "voice cloning", "음성 인식", "음성 합성",
      ], ["asr", "tts", "whisper", "faster-whisper"]),
    ],
  },
  {
    ...rule("security", "보안", "Security", [
      "cybersecurity", "cyber security", "information security", "security tools", "사이버 보안", "정보 보안", "보안",
    ], ["security", "ai-security", "agent-security", "devsecops"]),
    children: [
      rule("red-team", "레드팀", "Red Team", [
        "red team", "red teaming", "redteam", "offensive security", "penetration testing", "pentesting",
        "레드팀", "레드 팀", "모의 침투", "모의 해킹", "모의해킹",
      ], ["pentest"]),
      rule("blue-team", "블루팀", "Blue Team", [
        "blue team", "blue teaming", "blueteam", "defensive security", "incident response",
        "detection engineering", "threat hunting", "security operations center",
        "security information and event management", "블루팀", "블루 팀", "침해 사고 대응", "위협 탐지", "보안 관제",
      ], ["siem", "edr", "digital-forensics"]),
      rule("appsec", "애플리케이션 보안", "AppSec", [
        "appsec", "application security", "web security", "API security", "static application security testing",
        "software composition analysis", "취약점 검사", "애플리케이션 보안", "웹 보안",
      ], ["owasp", "sast", "dast", "vulnerability-scanners"]),
      rule("identity", "인증 · 접근 제어", "Identity & access", [
        "access control", "identity provider", "single sign on", "접근 제어", "통합 인증",
      ], ["authentication", "authorization", "oauth2", "openid-connect", "webauthn", "rbac"]),
      rule("supply-chain", "소프트웨어 공급망", "Software supply chain", [
        "software supply chain", "software bill of materials", "소프트웨어 공급망",
      ], ["sbom", "sigstore", "slsa", "dependency-scanning"]),
      rule("privacy", "프라이버시", "Privacy", [
        "data privacy", "privacy protection", "data protection", "privacy focused", "개인정보 보호", "프라이버시",
      ], ["privacy", "privacy-tools", "gdpr", "data-deletion"]),
    ],
  },
  {
    ...rule("development", "개발 도구", "Development", [
      "developer tools", "development tools", "개발 도구", "개발자 도구",
    ], ["devtools", "developer-tooling"]),
    children: [
      rule("web", "웹 개발", "Web", [
        "web development", "web framework", "web application framework", "frontend framework", "static site generator",
        "design system", "웹 개발", "웹 프레임워크", "디자인 시스템",
      ], ["react", "nextjs", "vue", "angular", "astro", "rails", "ruby-on-rails", "web-components", "frontend", "backend", "css"]),
      rule("mobile", "모바일", "Mobile", [
        "Android", "iOS", "iPadOS", "mobile app", "mobile apps", "모바일 앱", "안드로이드",
      ], ["react-native", "jetpack-compose", "flutter", "android-tv"]),
      rule("cli", "CLI · 터미널", "CLI & terminal", [
        "CLI", "command line", "terminal emulator", "terminal UI", "명령줄", "커맨드 라인",
      ], ["terminal", "tui", "commandline"]),
      rule("editor", "편집기 · IDE", "Editors & IDEs", [
        "code editor", "language server", "editor extension", "코드 편집기", "언어 서버",
      ], ["neovim", "vscode-extension", "jetbrains-plugin", "lsp"]),
      rule("automation", "빌드 · CI/CD", "Build & CI/CD", [
        "build system", "continuous integration", "continuous delivery", "ci cd", "빌드 시스템", "지속적 통합",
      ], ["github-actions", "build-tool", "cicd", "ci-cd"]),
      rule("testing", "테스트", "Testing", [
        "test automation", "end to end testing", "testing framework", "테스트 자동화",
      ], ["testing", "e2e-testing", "unit-testing", "property-testing", "code-coverage", "test-coverage"]),
    ],
  },
  {
    ...rule("infrastructure", "인프라 · 데이터", "Infrastructure & data", [
      "devops", "infrastructure as code", "data engineering", "데브옵스", "데이터 엔지니어링",
    ], ["gitops"]),
    children: [
      rule("cloud", "클라우드 · 컨테이너", "Cloud & containers", [
        "Kubernetes", "Docker", "Terraform", "container orchestration", "cloud computing",
        "쿠버네티스", "컨테이너 오케스트레이션", "클라우드 컴퓨팅",
      ], ["cloud", "cloudnative", "aws", "azure", "gcp"]),
      rule("data", "데이터베이스 · 검색", "Databases & search", [
        "database", "databases", "search engine", "vector search", "데이터베이스", "검색 엔진", "벡터 검색",
      ], ["postgresql", "mysql", "sqlite", "elasticsearch", "redis", "vector-database"]),
      rule("self-hosted", "셀프 호스팅", "Self-hosting", [
        "self hosted", "self hosting", "셀프 호스팅", "자체 호스팅",
      ], ["selfhosted", "homelab"]),
      rule("streaming", "데이터 파이프라인", "Data pipelines", [
        "data pipeline", "data pipelines", "stream processing", "데이터 파이프라인", "스트림 처리",
      ], ["etl", "apache-kafka", "data-streaming"]),
      rule("observability", "모니터링", "Observability", [
        "observability", "application monitoring", "distributed tracing", "network monitoring",
        "분산 추적", "네트워크 모니터링", "애플리케이션 모니터링",
      ], ["logging", "opentelemetry", "prometheus", "grafana"]),
    ],
  },
];

export const topicGroups: readonly TopicGroup[] = rules.map(({ id, label, children }) => ({
  id, label, children: children.map(({ id, label }) => ({ id, label })),
}));

type ClassificationInput = Pick<Repository, "name" | "topics" | "description" | "overview" | "analysis" | "fileGraph">;

export function classifyRepository(repository: ClassificationInput): string[] {
  const tags = repository.topics.map(normalize);
  const summary = repository.analysis?.summary ?? repository.overview?.summary;
  const splitName = repository.name.replace(/([a-z\d])([A-Z])/gu, "$1 $2");
  const text = [...tags, repository.name, splitName, repository.description?.en, repository.description?.ko, summary?.en, summary?.ko]
    .filter((value): value is string => Boolean(value))
    .map((value) => normalize(value).replace(/\b(?:anti ai|ai free|no ai)\b/gu, ""))
    .join("\n");
  const matches = (entry: Rule) => (entry.id === "agent-skills" && Boolean(repository.fileGraph?.skills?.length))
    || tags.some((tag) => entry.tags.has(tag)) || entry.terms.test(text);
  const result: string[] = [];
  for (const group of rules) {
    const children = group.children.filter(matches);
    if (children.length || matches(group)) result.push(group.id, ...children.map(({ id }) => id));
  }
  return result;
}
