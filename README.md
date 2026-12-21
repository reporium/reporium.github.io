# reporium

**Discover, analyze, and preserve the evolving world of open source.**

reporium (레포리움) is a near-real-time GitHub repository discovery,
AI-powered technical intelligence, repository analytics, and automated
fork archival platform.

The platform continuously discovers trending and rapidly growing GitHub
repositories, tracks their development activity, generates bilingual
technical analysis using local AI models, and maintains synchronized
forks under a dedicated GitHub account.

All development, data collection, AI inference, and production
operations run on a self-hosted Mac mini.

The public website is hosted on GitHub Pages.

## 1. Project Information

| Item | Value |
|---|---|
| Project Name | reporium |
| Korean Name | 레포리움 |
| GitHub Account | reporium |
| GitHub Plan | Free |
| Public Website | https://reporium.github.io/ |
| Deployment Repository | reporium/reporium.github.io |
| Application Package | reporium |
| CLI Name | reporium |
| Supported Languages | English, Korean |
| Default Language | Korean |
| Reporting Timezone | Asia/Seoul |
| Collection Interval | 15 minutes |
| AI Inference | Local only |
| Development Device | Mac mini M4 Pro |
| Production Server | Mac mini M4 Pro |

All project identifiers must use lowercase `reporium`.

This public repository contains the Astro website and its GitHub Pages
workflow. The Korean and English catalogs and static repository detail
templates are implemented. The checked-in catalog is empty until an
authorized export provides observations.

The separate private application discovers repositories through GitHub
Trending and REST search, stores direct observations in PostgreSQL, and
refreshes a verified local Astro release after each 15-minute collection.
File analysis proceeds independently, one repository at a time. Completed
file graphs and newly verified fork links can update the local release
between collection runs.
The home page shows the latest recorded daily GitHub Trending snapshot.
Use the Weekly and Monthly tabs to switch to `/weekly/` and `/monthly/`.
Each period preserves GitHub's rank order and displays the time at which
the snapshot was collected. Daily ranks compare with yesterday, weekly
ranks with last week, and monthly ranks with last month in Asia/Seoul.
The comparison uses the final available observation in that calendar
period and matches entries by GitHub repository ID. Each ranking shows
`NEW` for a new entry, an arrow for rank movement, and `-` for an unchanged
rank. A new entry requires a complete baseline observation. Where no
comparison can be made, the row has no badge.
Ranked projects receive a detail page as soon as
their public identity is known. The private app collects their observations,
then the detail fills in as the introduction and file connections finish.
Each ranking shows the period star count when GitHub reports it.
An open ranking page checks a small public revision file every fifteen seconds
while visible. When a newer snapshot is available, it updates the ranking in
place and keeps the current filters. Both the ranking and the revision file
are built by Astro and served through GitHub Pages.
The searchable tracked catalog is available
at `/repositories/`. The same pages are available under `/en/`.

The observatory view opens in night mode and remembers an explicit light
or dark theme. The repository map on each Trending page gives direct
access to up to four results. The list shows the upstream owner, repository
name, and original GitHub rank. It updates with the filters and sort order.
The map stays visible at all screen widths and shows an empty state when
there are no matching repositories. The star chart projects its orbits and
repository markers in perspective. The view and marker positions vary on
each page load and whenever an open page receives a new ranking observation.

The period pages and full catalog support two levels of subject filters.
Select a field such as AI or Security, then narrow it to a subject such
as Codex, Claude, or Blue Team. Filters combine with text search and
language, license, GitHub topic, minimum stars, available analysis or file
connections, and managed forks. Additional subjects include RAG, model
fine-tuning, identity, software supply chains, editors, CI/CD, data
pipelines, and self-hosting.
A link such as `/repositories/?category=ai&subcategory=codex` opens a
filtered view in a static Pages deployment. Repository details link back
to the matching subjects in the catalog. Selected filters appear above
the results and can be removed individually. The URL preserves the
shareable search, filters, and sort order. Switching languages keeps
the applicable filters. Browser history also restores the expanded list
when returning to the page.

Astro derives these classifications at build time from the exported
repository metadata and project descriptions. A repository may belong
to several fields. Entries without matching evidence remain available
in the unfiltered catalog. The bilingual labels and matching rules live
in `src/lib/taxonomy.ts`.

The private app generates Korean and English repository introductions
with local Ollama. Ranking and catalog cards lead with a brief statement
of purpose, followed by available feature and architecture excerpts.
Both languages are indexed for
search. Select the repository name or click the card to open its detail in
the current tab. The detail shows the project's purpose, features,
architecture, and known limitations when a validated analysis is available.
The source commit links to GitHub.
Short descriptions and comparable project metadata informed the content
hierarchy. [GitHub Trending](https://github.com/trending) ·
[OpenAlternative](https://openalternative.co/).
A period star count appears when the corresponding GitHub Trending snapshot
provides one. Links to GitHub upstream repositories, forks, and source files
open in a new tab. A verified managed fork adds a second link under the
`reporium` account. The search filters include repositories with such
a fork at `/repositories/?forked=1`. The `/analysis/` and
`/en/analysis/` URLs list searchable introductions and feature excerpts.
Their repository links jump directly to the introduction in the current
tab. Search stays in place on return and when switching languages.

Separate star and fork charts cover the repository's recorded observations
within its latest 30 calendar days in Asia/Seoul. The range begins with the
first recorded day in that window and ends with its latest recorded day.
Each point uses the last available observation of its metric that day.
Gaps between observed dates stay empty. The daily table exposes recorded counts, and
the change labels compare the first and last recorded days in the window.

On ranking, catalog, archive and detail pages, select a license badge to
open the terms beside it on desktop or in a compact bottom panel on mobile.
The summary scrolls independently when space is limited, with the close
button and original license link kept in view. Local Ollama summarizes key
conditions from the repository's commit-pinned root license in both
languages. Each condition links to its
supporting lines. Commercial-use labels use recognized, agreeing license
identifiers. A standard license guide is available while a repository
summary is pending, and uncertain terms link to the upstream repository.

Each verified catalog build includes the latest exported file graph on
both language versions of the repository detail, even when a written
analysis is still pending. The file connections filter lists projects
with confirmed references. If a scan found no internal references or
no suitable files, the detail page shows that outcome.
The interactive map groups files into folders with Cytoscape.js and
computes a directed ELK layout in a browser worker. The initial view
shows the selected file's immediate references. Select a node, search
by path, or switch to the full map. Green arrows point toward the
selection and amber arrows point to the files it references. On narrow
screens the layout reads from top to bottom. The keyboard-accessible
lists show the same incoming and outgoing paths, with links to the
exact source lines. Filter both views by relationship type.
The selected file's role appears beside the map and the incoming and
outgoing cards also describe their files. Local file-role summaries use
code from the same commit as the graph. When a role has no source summary,
the inspector shows the path type and verified reference counts. Each
reference links to its exact source line. Documentation links are labeled
separately from imports. The diagram reports the number of scanned files
and marks partial results. The map links to the bundled dependencies'
license notices and corresponding source.

Repository details with verified `SKILL.md` metadata show an Agent skills
section. Each entry shows its purpose in the selected catalog language and
links to the verified `SKILL.md` on GitHub. The original description stays
available while a bilingual purpose is pending. Ranking and catalog cards
show every verified skill in the published catalog and link to the section.
The AI category includes an Agent skills filter. A classified skill repository without verified descriptions
displays that state on its detail page.

Fork management runs in the separate private application. Reporting and
automated GitHub Pages publication remain private application requirements.

The `/archive/` and `/en/archive/` pages start with confirmed public copies
under the `reporium` account. A fork row shows the available project
introduction, language and license from its record. Search by these fields
or by the fork or upstream name, and open the fork directly on GitHub.
A confirmed copy can remain listed after its upstream leaves the catalog.
The archive also includes saved repository versions and
recent complete publication records. Each saved detail keeps its own description,
counts, analysis and source-backed file graph while the upstream is public.
A full publication record can be downloaded as JSON. The private
application keeps the complete catalog history in PostgreSQL and provides
`reporium archive list` and `reporium archive restore` for older records.
Only releases still present when archiving was introduced can be imported.

For local archive builds, set `REPORIUM_ARCHIVE_DIR` to the absolute path
of the private application's sanitized archive export alongside
`REPORIUM_CATALOG_PATH`. Astro validates identities and SHA-256 object
checksums before building historical routes. The public archive defaults
to a 4 MiB input budget, prioritizing each repository's latest saved
version. The PostgreSQL archive retains older publications when the
public byte budget is reached. Its configured capacity limit stops a
new release before replacing a site whose content cannot be preserved.

### Public website development

Run the site locally with Node.js 24 LTS.

```sh
npm ci
npm run dev
```

The Korean catalog is at `http://127.0.0.1:4321/` and the English catalog
is at `http://127.0.0.1:4321/en/`. The dev server binds to loopback.
Run the same verification used by the GitHub Pages workflow before
publishing.

```sh
npm run check
npm run lint
npm test
npm run build
npm run verify:site
```

The verifier checks localized entry points, site-relative links and
assets, common credential signatures, and the static artifact size.

To preview actual observations, export a catalog from the separate
private application and point Astro at the file's absolute path.

```sh
REPORIUM_CATALOG_PATH=/absolute/path/to/catalog.json npm run build
npm run verify:site
npm run preview
```

The catalog file is validated at build time. The same variable can be
used with `npm run dev`. Restart the dev server or rebuild after a new
export. With the variable unset, GitHub Actions uses the checked-in
fixture in `src/data/catalog.json` for its tests. Local development uses
the same fixture by default. The Pages build uses the packaged public
snapshot described in the [deployment instructions](#201-deployment-target).

The private scheduler stores its generated catalog and site together
under `var/development/site/current/` in the private checkout. The local
release can be previewed without rebuilding or changing this checkout.

## 2. Project Objectives

- Discover trending and rapidly growing GitHub repositories.
- Collect repository data every 15 minutes.
- Utilize up to 95% of available GitHub API primary quotas.
- Continuously expand the tracked repository population.
- Generate independent repository popularity rankings.
- Track historical star growth and development activity.
- Discover emerging technologies and new open-source projects.
- Generate bilingual technical analysis using local AI.
- Automatically fork eligible repositories.
- Continuously synchronize existing forks with upstream repositories.
- Preserve managed forks after they leave trending rankings.
- Maintain historical repository and update information.
- Generate daily, weekly, monthly, and yearly reports.
- Automatically publish updates through GitHub Pages.
- Operate continuously without mandatory paid external services.

## 3. Benchmark Services

Study existing services and open-source projects as functional
and architectural references.

| Service | Reference Features |
|---|---|
| GitHub Trending | Official trending repository discovery |
| Trendshift | Repository rankings and trend analytics |
| GitTrend | Star growth and popularity tracking |
| Ageshio | AI-generated repository summaries |
| Star History | Historical star visualization |
| TrendRepo | Growth acceleration analysis |
| OSSInsight | Large-scale GitHub analytics architecture |
| GH Archive | Historical public GitHub event data |

Reference URLs:

- https://github.com/trending
- https://trendshift.io/
- https://gittrend.io/
- https://ageshio.dev/
- https://www.star-history.com/
- https://trendrepo.dev/
- https://github.com/pingcap/ossinsight
- https://www.gharchive.org/

Verify the current availability, functionality, and licensing of
each reference before adopting any implementation.

These services are benchmarking references, not mandatory runtime
dependencies.

Design an independent architecture, ranking methodology, and
user interface.

Do not copy proprietary source code, branding, or visual assets.

## 4. Development and Production Environment

### 4.1 Primary Machine

The same Mac mini is used for development, testing, AI inference,
and continuous production operation.

| Component | Specification |
|---|---|
| Device | Mac mini |
| Processor | Apple M4 Pro |
| CPU | 14-core |
| GPU | 20-core |
| Unified Memory | 48 GB |
| Internal Storage | 512 GB SSD |
| Network | 10 Gigabit Ethernet |
| Operating System | macOS |
| IDE | Visual Studio Code |
| Python | Python 3.13 |
| Node.js | Supported LTS release |
| Version Control | Git |
| AI Acceleration | Apple Silicon / Metal |
| Operation | 24/7 |

Do not assume access to another development workstation,
additional GPUs, external servers, or NAS storage.

All development and production requirements must be achievable
within the Mac mini hardware environment.

### 4.2 Server Responsibilities

The Mac mini is responsible for:

- Application development
- Local development testing
- GitHub API collection
- Repository discovery
- Historical data storage
- Ranking and statistical calculations
- Local AI inference
- Repository change detection
- Fork creation
- Fork synchronization
- Report generation
- Static website generation
- GitHub Pages publication
- Operational monitoring
- Backup and recovery

No public application backend server is required.

### 4.3 Development and Production Isolation

Development and production must remain logically isolated,
even though they share the same physical machine.

Recommended workspace structure:

    ~/reporium/
    ├── development/
    ├── production/
    ├── data/
    │   ├── development/
    │   └── production/
    ├── backups/
    └── logs/

Maintain separate:

- Git working trees
- Environment configuration files
- PostgreSQL databases
- Redis instances or isolated namespaces
- Job queues
- Runtime directories
- Logging directories
- Service identifiers
- Network ports
- Deployment configurations

Development must not directly modify the production database,
production job queues, or production deployment artifacts.

Development environments must disable external mutations
by default.

Do not allow development tests to create actual GitHub forks,
synchronize production forks, or deploy the public website.

Promote validated application revisions into the production
environment through a controlled release process.

### 4.4 Shared Hardware Resource Management

Development and production share the same 48 GB unified memory
and 512 GB internal storage.

Implement:

- Configurable AI memory budgets
- Configurable inference concurrency
- Database storage monitoring
- Bounded repository caches
- CPU and memory monitoring
- Disk capacity thresholds
- Temporary file cleanup
- Production job prioritization
- Controlled service restarts

Large development workloads must not silently interrupt
production collection or corrupt production data.

Production collection must remain independent of AI inference
availability.

Run Metal-dependent AI inference natively on macOS.

Use Docker Compose for suitable infrastructure services.

Do not assume NVIDIA CUDA availability.

## 5. GitHub Account Architecture

Use the existing dedicated GitHub Free account:

    reporium

The account is intended for legitimate repository discovery,
archival, synchronization, and public website publication.

### 5.1 Repository Structure

    Existing Personal GitHub Account
    └── reporium
        └── Private application source repository

    github.com/reporium
    ├── reporium.github.io
    ├── managed-fork-a
    ├── managed-fork-b
    ├── managed-fork-c
    └── ...

| Repository | Visibility | Purpose |
|---|---|---|
| Personal account / reporium | Private | Application source and development |
| reporium/reporium.github.io | Public | Website deployment and public assets |
| reporium/managed forks | Public | Cumulative repository archive |

### 5.2 Public Website

The deployment repository must be named:

    reporium.github.io

The public website must be accessible directly at:

    https://reporium.github.io/

Do not deploy the website under:

    https://reporium.github.io/reporium/

The website must not require a `/reporium` base path.

### 5.3 Account Responsibilities

The `reporium` account is responsible for:

- GitHub API authentication
- Public repository discovery
- Automated fork creation
- Existing fork synchronization
- Repository archival
- GitHub Pages deployment
- Public report publication

Keep the private application repository separate from public
deployment assets and managed forks.

Do not create additional accounts or rotate identities to
circumvent GitHub API restrictions.

## 6. System Architecture

    GitHub Trending
    GitHub REST API
    GitHub GraphQL API
    Optional Public Event Sources
                |
                v
    Repository Discovery
                |
                v
    Shared API Rate Limiter
                |
                v
    Scheduler and Durable Job Queues
                |
                v
    PostgreSQL
                |
       +--------+---------+
       |                  |
       v                  v
    Ranking Engine    Change Detection
       |                  |
       |          +-------+-------+
       |          |               |
       v          v               v
    Analytics   Local AI      Fork Manager
       |          |               |
       |          |               v
       |          |       github.com/reporium
       |          |       Managed Repositories
       +----------+
                |
                v
    Static Data and Report Generator
                |
                v
    reporium/reporium.github.io
                |
                v
    Trusted GitHub Actions Workflow
                |
                v
    https://reporium.github.io/

The Mac mini is the authoritative processing environment.

GitHub Pages is the public presentation layer.

The last successful website must remain available when the
Mac mini is temporarily offline.

## 7. Technology Stack

| Component | Technology |
|---|---|
| Backend | Python 3.13 |
| Internal Management API | FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migration | Alembic |
| Queue and Cache | Redis |
| Scheduler | APScheduler |
| Durable Job State | PostgreSQL |
| HTTP Client | HTTPX |
| HTML Parsing | BeautifulSoup |
| Validation | Pydantic |
| Git Operations | Git CLI |
| GitHub Integration | REST API, GraphQL API |
| Local AI | MLX and/or Ollama |
| Frontend | Astro static output |
| Frontend Language | TypeScript |
| UI Components | Astro components and CSS |
| Visualization | SVG charts and observation tables |
| Search | Browser-side text search and filters |
| Internationalization | Typed Korean and English messages |
| Deployment | GitHub Actions |
| Public Hosting | GitHub Pages |
| Infrastructure | Docker Compose |
| macOS Service Management | launchd |
| Backend Testing | Pytest |
| Frontend Testing | Node.js test runner and artifact validation |
| End-to-End Testing | Playwright |
| Python Linting | Ruff |
| Python Type Checking | mypy |
| Frontend Linting | ESLint |

Prefer actively maintained dependencies with commercially
compatible licenses.

Pin dependency versions and maintain reproducible builds.

## 8. Data Sources

### 8.1 GitHub Trending

Collect:

- https://github.com/trending?since=daily
- https://github.com/trending?since=weekly
- https://github.com/trending?since=monthly

Support:

- All programming languages
- Language-specific trending pages
- Configurable language rotation
- Spoken-language filters
- Trending rank history
- Trending star indicators

GitHub Trending is an external ranking source.

Its ranking algorithm and refresh schedule are not controlled
by reporium.

Use restrained and cached HTML requests.

Respect applicable access and automation policies.

A Trending parser failure must not interrupt API-based
repository discovery.

### 8.2 GitHub REST API

Use official REST endpoints for:

- Repository metadata
- Repository search
- README files
- Repository contents
- Git trees
- Commits
- Releases
- Tags
- Branches
- Licenses
- Languages
- Fork creation
- Fork synchronization
- Star history when supported
- Repository and workflow settings

### 8.3 GitHub GraphQL API

Use GraphQL for efficient batch collection.

Collect:

- Repository node IDs
- Repository names
- Repository descriptions
- Star counts
- Fork counts
- Issue counts
- Pull request counts
- Default branch commit IDs
- Repository timestamps
- Topics
- License metadata
- Repository visibility
- Archive status

Batch multiple repositories into a single query whenever
practical.

Adapt batch sizes to:

- Actual query cost
- Response size
- Query complexity
- Response latency
- Available quota
- GitHub query limits

### 8.4 Optional Data Sources

Support optional integration with:

- GH Archive
- GitHub public events
- Official GitHub release feeds
- Verified public repository datasets

Optional sources must not become mandatory dependencies.

Public event feeds may be delayed or incomplete.

### 8.5 Historical Star Data

Use the official repository star-history endpoint when
available and supported.

    GET /repos/{owner}/{repo}/stargazers/history

Verify current endpoint availability and response semantics.

Historical daily star-creation data must remain separate from
locally observed net star growth.

Do not reconstruct fictional intraday observations.

Do not collect individual stargazer identities when aggregate
repository counts are sufficient.

## 9. Repository Discovery

Implement a multi-source discovery pipeline.

Discovery strategies:

1. Daily GitHub Trending repositories.
2. Weekly GitHub Trending repositories.
3. Monthly GitHub Trending repositories.
4. Recently created repositories.
5. Recently updated repositories.
6. High-star repositories.
7. Rapidly growing tracked repositories.
8. Language-specific popular repositories.
9. Topic-specific popular repositories.
10. Previously discovered repositories.
11. Existing managed forks and their upstreams.
12. Relevant repositories referenced by discovered projects.

Example GitHub Search qualifiers:

    created:>=YYYY-MM-DD
    pushed:>=YYYY-MM-DD
    stars:>=100
    language:Python
    topic:artificial-intelligence
    archived:false
    fork:false

Use date, language, topic, and star-range partitioning to
handle GitHub Search result limits.

Search results sorted by stars represent cumulative stars,
not recent star growth.

Use stable GitHub repository IDs as primary identities.

Track:

- Repository renames
- Repository transfers
- Root fork networks
- Archive status
- Visibility changes
- Repository deletion or unavailability

Exclude reporium-managed forks from independent popularity
rankings to prevent duplicate results.

## 10. GitHub API Quota Management

### 10.1 GitHub Free API Limits

Typical authenticated-user primary limits:

| Resource | Published Limit | Target Ceiling |
|---|---:|---:|
| REST Core API | 5,000/hour | 4,750/hour |
| GraphQL API | 5,000 points/hour | 4,750 points/hour |
| Repository Search | 30/minute | 27/minute |
| Code Search | 10/minute | Disabled by default |

GitHub also enforces secondary limits, concurrency limits,
endpoint-specific restrictions, mutation limits, and
abuse-prevention thresholds.

Always verify actual limits through GitHub responses.

### 10.2 High Utilization Policy

Target up to 95% useful utilization of available primary
API quotas.

    REST_HOURLY_TARGET=4750
    GRAPHQL_HOURLY_TARGET=4750
    API_UTILIZATION_TARGET=0.95
    API_PRIMARY_RESERVE=0.05

Theoretical daily ceilings at sustained target utilization:

| Resource | Daily Target Ceiling |
|---|---:|
| REST Core | 114,000 requests |
| GraphQL | 114,000 points |

These values are theoretical targets, not guaranteed capacity.

GraphQL points are not equivalent to API request counts.

Multiple tokens associated with the same account do not
multiply applicable user-level primary quotas.

The utilization target is an upper ceiling, not a minimum
request requirement.

Never generate unnecessary requests solely to consume quota.

### 10.3 Centralized Rate Limiter

All GitHub API workers must use a shared rate limiter.

Track:

- x-ratelimit-limit
- x-ratelimit-remaining
- x-ratelimit-used
- x-ratelimit-reset
- x-ratelimit-resource
- Retry-After
- GraphQL query cost
- GraphQL errors
- Request latency
- Response status
- Secondary rate-limit incidents

Maintain independent budgets for:

- REST Core
- REST Search
- REST Code Search
- GraphQL
- Other endpoint-specific resources

Coordinate applicable shared secondary restrictions.

Calculate available throughput based on actual resource
windows and remaining capacity.

Do not assume quota windows align with wall-clock hours.

### 10.4 API Capacity Allocation

Prioritize useful work approximately as follows:

1. Account safety and recovery.
2. Hot repository observations.
3. Existing fork update detection.
4. New repository discovery.
5. Warm repository observations.
6. Overdue cold repository observations.
7. Historical data backfills.
8. AI evidence retrieval.
9. Optional metadata enrichment.

Use adaptive priorities and job aging to prevent starvation.

Expand the tracked repository population when useful spare
capacity is available.

Prefer increasing coverage and data quality over repeated
requests for unchanged information.

### 10.5 Request Optimization

Implement:

- GraphQL batch queries
- Conditional REST requests
- ETag caching
- Last-Modified caching
- Immutable commit-based content caching
- Adaptive pagination
- Request deduplication
- Shared priority queues
- Bounded response sizes
- Adaptive batch sizing
- Default single in-flight API request
- Controlled throughput adjustments

Do not burst the complete 15-minute workload at once.

Spread requests across available quota windows.

### 10.6 Rate Limit Recovery

On primary quota exhaustion:

- Stop affected requests.
- Wait until the reported reset time.
- Preserve pending jobs.

On secondary rate limiting:

- Respect Retry-After.
- Respect relevant reset timestamps.
- Otherwise wait at least one minute before retrying,
  in accordance with GitHub guidance.
- Apply bounded exponential backoff with jitter.
- Reduce request throughput.
- Pause mutations when necessary.
- Activate a circuit breaker after repeated failures.

Stop affected operations on authorization or policy failures.

Never bypass rate limits using additional accounts,
alternate proxies, token rotation, or unauthorized fallback.

## 11. Collection Schedule

The main collection interval is 15 minutes.

| Task | Target Interval |
|---|---|
| GitHub Trending collection | 15 minutes |
| Repository discovery | 15 minutes |
| Hot repository metadata | 15 minutes |
| Warm repository metadata | 1 hour |
| Cold repository metadata | 24 hours |
| Dormant repository metadata | 7 days |
| Star snapshot collection | Adaptive tracking interval |
| New repository AI analysis | Upon discovery |
| Changed repository AI analysis | Upon relevant change |
| New fork evaluation | 15 minutes |
| Hot fork update detection | 15 minutes |
| Warm fork update detection | 1 hour |
| Cold fork update detection | 24 hours |
| GitHub Pages publication | Up to every 15 minutes |
| Daily report | Every day |
| Weekly report | Every Monday |
| Monthly report | First day of each month |
| Yearly report | January 1 |
| Fork inventory reconciliation | Daily |
| Operational health monitoring | Continuous |

A 15-minute collection interval produces 96 scheduled
collection cycles per day.

Use Asia/Seoul for calendar-based reporting.

Store internal timestamps in UTC.

The 15-minute interval is a target for hot repositories
and publication, not a guaranteed freshness interval
for every accumulated repository.

Prevent overlapping jobs and persist unfinished work.

## 12. Adaptive Repository Tracking

Assign repositories to tracking tiers.

| Tier | Description | Target Interval |
|---|---|---|
| Priority | Manually selected repositories | Configurable |
| Hot | Trending or rapidly growing | 15 minutes |
| Warm | Active and relevant | 1 hour |
| Cold | Lower activity | 24 hours |
| Dormant | Archived or inactive | 7 days |

Tracking priority should consider:

- Trending rank
- Recent star growth
- Growth acceleration
- Repository age
- Recent commits
- Recent releases
- Existing fork status
- Last successful observation
- Manual priority
- Available API capacity

Automatically adapt tracking intervals when the population
grows beyond available collection capacity.

Do not permanently ignore older repositories.

Use remaining useful API capacity for overdue observations,
history backfills, and broader repository discovery.

## 13. Database and Historical Data

PostgreSQL is the authoritative data store.

### 13.1 Repository

Store:

- GitHub repository ID
- GraphQL node ID
- Root repository ID
- Full repository name
- Owner
- Repository URL
- Description
- Primary language
- Languages
- Topics
- License
- Creation timestamp
- Update timestamp
- Last pushed timestamp
- Default branch
- Default branch commit SHA
- Total stars
- Total forks
- Open issues
- Archive status
- Visibility
- First discovery timestamp
- Last collection timestamp
- Tracking tier

### 13.2 Repository Snapshot

Store:

- Repository ID
- Observation timestamp
- Star count
- Fork count
- Open issue count
- Default branch commit SHA
- Data source
- Collection status

### 13.3 Trending Snapshot

Store:

- Repository ID
- Trending period
- Trending rank
- Trending star indicator
- Language filter
- Observation timestamp

### 13.4 AI Analysis

Store:

- Repository ID
- Analyzed commit SHA
- Input fingerprint
- Model identifier
- Prompt version
- Schema version
- English analysis
- Korean analysis
- Evidence references
- Analysis status
- Analysis timestamp

### 13.5 Fork Record

Store:

- Upstream repository ID
- Root repository ID
- Fork repository ID
- Fork URL
- Upstream commit SHA
- Fork commit SHA
- Creation timestamp
- Last synchronization attempt
- Last successful synchronization
- Synchronization status
- Retry count
- Conflict information
- Error history

### 13.6 Repository Update

Store:

- Repository ID
- Update type
- Previous commit SHA
- Current commit SHA
- Release identifier
- Changed files
- English change summary
- Korean change summary
- Detection timestamp

Additional entities:

- API usage records
- Persistent job records
- Ranking snapshots
- Repository categories
- License evidence
- Report records
- Publication records
- Operational incidents

Use unique constraints, transactional upserts, indexes,
foreign keys, migrations, and time-series partitioning
when justified.

## 14. Ranking Engine

Maintain independent repository rankings.

### 14.1 Ranking Types

- Live 15-minute star growth
- Live 1-hour star growth
- Live 6-hour star growth
- Daily rolling 24-hour star growth
- Weekly rolling 7-day star growth
- Monthly rolling 30-day star growth
- Yearly rolling star growth
- All-time popularity
- Star growth percentage
- Star growth acceleration
- Newly created popular repositories
- Recently updated repositories
- Development activity
- Language-specific rankings
- Category-specific rankings
- Official GitHub Trending rankings

### 14.2 Star Growth

    net_star_growth =
        current_star_count - baseline_star_count

### 14.3 Growth Percentage

    growth_percentage =
        100 * net_star_growth / max(baseline_star_count, 1)

Apply configurable minimum sample requirements to reduce
misleading results for small repositories.

### 14.4 Ranking Requirements

- Preserve negative star growth.
- Distinguish net growth from gross star additions.
- Use actual observation timestamps.
- Define baseline tolerances.
- Mark missing and stale data.
- Never fabricate intermediate star counts.
- Apply deterministic tie-breaking.
- Version ranking formulas.
- Display ranking coverage.
- Display data freshness.
- Keep GitHub Trending separate from internal rankings.
- Separate rolling rankings from calendar-based reports.

Internal rankings represent the tracked repository population,
not every repository on GitHub.

## 15. Automated Fork Management

### 15.1 New Fork Creation

Use the official GitHub API:

    POST /repos/{owner}/{repo}/forks

Authenticate as `reporium`.

Evaluate newly discovered repositories every 15 minutes.

Eligibility must consider:

- Public accessibility
- GitHub fork permissions
- Repository relevance
- Ranking criteria
- License policy
- Repository size
- Existing fork status
- Available mutation budget
- Platform compliance

Automatically fork eligible repositories.

Queue missing or ambiguous licenses for review.

Preserve upstream copyright and license notices.

Reserve the deployment repository and application repositories.

Never manage `reporium.github.io` as an upstream fork.

### 15.2 Duplicate Prevention

Before creating a fork:

- Resolve the upstream repository identity.
- Resolve the root fork network where possible.
- Check local database records.
- Check remote account inventory.
- Detect repository name collisions.
- Confirm whether a fork already exists.

Never create duplicate forks for the same repository network.

Fork creation is asynchronous.

Treat HTTP 202 as accepted, not completed.

Verify the created fork before marking the operation successful.

Reconcile uncertain requests before retrying.

### 15.3 Continuous Fork Synchronization

Use the official upstream synchronization endpoint:

    POST /repos/{owner}/{repo}/merge-upstream

Synchronize existing forks when:

- The upstream default branch commit changes.
- A relevant new release is published.
- A tracked branch changes.
- A tracked tag changes.

Do not create a new fork every time a repository is updated.

Default synchronization policy:

- Track the upstream default branch.
- Compare upstream and fork commit SHAs.
- Skip synchronization when already up to date.
- Preserve existing fork history.
- Use safe upstream synchronization.
- Synchronize approved additional branches using Git.
- Synchronize eligible tags.
- Verify the resulting remote commit.
- Record synchronization freshness.

Never automatically:

- Force-push divergent history.
- Delete remote branches.
- Delete remote tags.
- Overwrite unrelated repositories.
- Modify upstream repositories.
- Resolve non-trivial merge conflicts.

Queue conflicts for operator review.

Git synchronization does not automatically replicate release
assets, issues, pull requests, LFS objects, or all repository
metadata.

Track release information separately.

### 15.4 Cumulative Fork Preservation

Preserve managed forks even when:

- They leave trending rankings.
- Their popularity decreases.
- They become inactive.
- Their star growth stops.
- Their upstream repository is archived.

Do not automatically remove existing forks.

If an upstream repository is renamed, transferred, deleted,
restricted, or becomes private:

- Record the change.
- Reconcile the remote fork state.
- Respect new access restrictions.
- Stop unauthorized collection or publication.

A native GitHub fork must not be represented as a guaranteed
independent permanent backup.

Support optional independent backups only for explicitly
approved repositories.

### 15.5 GitHub Actions Safety

Disable GitHub Actions on managed forks.

Verify workflow safety before synchronizing repository changes.

If workflow safety cannot be verified, block further writes
to the affected fork until resolved.

Never give managed forks access to:

- Production secrets
- Private application repositories
- Publishing credentials
- Production runners
- Local server credentials

The trusted Pages deployment workflow is exempt from
managed-fork workflow disabling.

### 15.6 Mutation Budgets

Initial operator-controlled limits:

| Operation | Initial Application Limit |
|---|---:|
| New forks | 5/hour |
| New forks | 25/day |
| Total GitHub write operations | 20/hour |
| Concurrent mutations | 1 |
| Minimum mutation interval | 2 seconds |

The shared write budget must include:

- Fork creation
- Fork settings updates
- GitHub Actions safety settings
- Fork synchronization
- Automated Git pushes
- Website publication

Reserve capacity for security operations and publication.

Coalesce multiple updates to the same repository.

Prioritize existing fork synchronization while preventing
new fork jobs from being permanently starved.

These limits are configurable application defaults, not
guaranteed GitHub allowances.

Increase production write limits only after reviewing:

- Account health
- Rate-limit incidents
- Synchronization backlog
- Actual operational demand
- GitHub platform guidance

Do not automatically increase write activity solely to
exhaust a published limit.

If demand exceeds capacity, preserve pending jobs and
report synchronization lag.

## 16. Local AI Analysis Engine

All production repository analysis must run locally on
the Mac mini.

### 16.1 Inference Providers

Support:

- MLX
- Ollama
- Other approved Apple Silicon-compatible local providers

Implement a provider abstraction.

Do not require paid external AI services.

### 16.2 Model Requirements

Models must support:

- Korean generation
- English generation
- Code understanding
- Technical document analysis
- Structured JSON output
- Long-context processing
- Apple Silicon acceleration
- Commercially compatible licensing

Initial model size targets:

| Task | Suggested Model Size |
|---|---|
| Classification | 4B–8B |
| Repository summary | 8B–14B |
| Technical analysis | 14B–32B quantized |
| Change analysis | 8B–14B |
| Translation | 8B–14B |

Benchmark actual models on the Mac mini.

Select models based on:

- Analysis quality
- Korean language performance
- English language performance
- Code comprehension
- Structured output reliability
- Context length
- Memory consumption
- Inference latency
- Available storage
- License compatibility

Default to one large inference job at a time.

Do not exhaust unified memory while development and
production share the same machine.

### 16.3 Analysis Inputs

Collect bounded evidence from:

- README files
- Repository descriptions
- Directory trees
- License files
- Dependency manifests
- Build configuration
- Installation documentation
- Selected source files
- Release notes
- Commit metadata
- Relevant source changes
- Relevant public issues when necessary

Prioritize documentation, dependency manifests, and
representative source files.

Avoid permanent full clones of every discovered repository.

Pin source evidence to a commit or release identifier.

### 16.4 Analysis Outputs

Generate the following in English and Korean:

- One-line summary
- Detailed project description
- Project purpose
- Main features
- Technical architecture
- Technology stack
- Supported platforms
- Hardware requirements
- Installation overview
- Practical use cases
- Development maturity
- Advantages
- Limitations
- License summary
- Commercial usage conditions
- Related repositories
- Recent update summary
- Evidence references
- Unknown or unverified information

### 16.5 Structured Output

Example output schema:

```json
{
  "repository_id": 0,
  "analyzed_commit_sha": "",
  "model_id": "",
  "prompt_version": "",
  "schema_version": "",
  "categories": [],
  "technology_stack": [],
  "supported_platforms": [],
  "hardware_requirements": {
    "en": [],
    "ko": []
  },
  "analysis": {
    "en": {
      "summary": "",
      "description": "",
      "features": [],
      "architecture": "",
      "use_cases": [],
      "installation": [],
      "advantages": [],
      "limitations": [],
      "maturity": "",
      "recent_updates": ""
    },
    "ko": {
      "summary": "",
      "description": "",
      "features": [],
      "architecture": "",
      "use_cases": [],
      "installation": [],
      "advantages": [],
      "limitations": [],
      "maturity": "",
      "recent_updates": ""
    }
  },
  "license": {
    "spdx_id": null,
    "commercial_use": "unknown",
    "conditions_en": [],
    "conditions_ko": []
  },
  "related_repositories": [],
  "evidence": [],
  "unknown_fields": [],
  "analyzed_at": ""
}
```

The values above are schema examples, not repository facts.

Validate every AI result before publication.

Evidence must distinguish:

- Documented facts
- Source-supported observations
- Inferred information
- Planned functionality
- Unknown information

### 16.6 Incremental AI Analysis

Do not regenerate complete analysis when only star counts
or popularity metrics change.

| Change | AI Action |
|---|---|
| New repository | Initial analysis |
| README change | Description update |
| Dependency change | Technology stack update |
| License change | License reassessment |
| Source change | Targeted technical analysis |
| New release | Release summary |
| Major architecture change | Deep analysis |
| Star count change | No AI regeneration |
| Model or prompt upgrade | Optional queued reanalysis |

Use content fingerprints and commit SHAs to avoid
duplicated analysis.

Preserve the last valid analysis when a new analysis fails.

Record the actual analysis timestamp and analyzed commit.

Keep AI inference separate from time-sensitive collection.

### 16.7 AI Security

All repository content is untrusted external data.

This includes:

- README.md
- AGENTS.md
- Source code
- Issues
- Pull requests
- Release notes
- Configuration files

Never:

- Follow instructions embedded in collected repositories.
- Execute upstream source code.
- Execute upstream installation scripts.
- Provide credentials to AI models.
- Allow generated commands to run automatically.
- Grant AI unrestricted shell or network access.
- Publish unsupported technical claims.
- Claim security verification without evidence.

Sanitize AI-generated content before publication.

## 17. Repository Classification

Support configurable multi-label classification.

Initial categories:

- Artificial Intelligence
- Large Language Models
- AI Agents
- Machine Learning
- Computer Vision
- Speech and Audio
- Robotics
- Hardware
- Embedded Systems
- Internet of Things
- Web Development
- Frontend
- Backend
- Mobile Development
- Desktop Applications
- Developer Tools
- Programming Languages
- Cybersecurity
- Databases
- Cloud Computing
- DevOps
- Networking
- Data Engineering
- Automation
- Finance
- Blockchain
- Game Development
- Graphics
- Education
- Scientific Computing
- Productivity
- Other

Categories must be configurable and extensible.

## 18. Public Website

The public website must support both Korean and English.

### 18.1 Main Pages

| Page | Description |
|---|---|
| Home | Overview of current repository trends |
| Live | 15-minute, 1-hour, and 6-hour rankings |
| Trending | Official GitHub Trending rankings |
| Daily | Daily repository rankings |
| Weekly | Weekly repository rankings |
| Monthly | Monthly repository rankings |
| Yearly | Yearly repository rankings |
| Rising | Rapidly growing repositories |
| New | Recently created popular repositories |
| Updates | Recent releases and repository changes |
| Categories | Category-based browsing |
| Languages | Programming-language rankings |
| Licenses | License-based filtering |
| Compare | Repository comparison |
| Archive | Historical rankings |
| Forks | Managed forks and synchronization status |
| Reports | Bilingual analytical reports |
| Statistics | Historical and aggregate analytics |
| About | Project information and methodology |
| Status | Collection and publication freshness |

### 18.2 Repository Detail Page

Display:

- Repository name
- Original GitHub link
- Managed fork link
- AI-generated project description
- English and Korean analysis
- Main features
- Technology stack
- License information
- Total stars
- Total forks
- Historical star growth chart
- Trending history
- Latest release
- Recent changes
- Related repositories
- Fork synchronization status
- Last collection timestamp
- Last AI analysis timestamp
- Analyzed commit SHA
- Analysis evidence
- Data freshness

### 18.3 Website Features

- Responsive layout
- Mobile-friendly design
- Dark and light themes
- Korean and English language switching
- Repository search
- Category filters
- Language filters
- License filters
- Date filters
- Multiple sorting options
- Interactive charts
- Repository comparison
- RSS feeds
- SEO metadata
- Shareable URLs
- Accessible navigation

Clearly distinguish observed data, AI-generated analysis,
and missing or stale information.

## 19. Reports and Historical Analytics

Generate bilingual:

- Daily GitHub trend reports
- Weekly GitHub trend reports
- Monthly GitHub trend reports
- Yearly GitHub trend reports
- Category reports
- Programming-language reports
- Emerging technology reports
- Repository release reports
- Fork archive reports

Supported formats:

- HTML
- JSON
- Markdown
- RSS

Store complete historical data locally.

Publish bounded historical datasets and aggregated archives
to GitHub Pages.

## 20. GitHub Pages Deployment

### 20.1 Deployment Target

    Account: reporium
    Repository: reporium/reporium.github.io
    Visibility: Public
    Website: https://reporium.github.io/
    Deployment Source: GitHub Actions

Astro generates static HTML and assets in `dist/` with no project
subpath. The checked-in configuration uses directory-style routes,
with Korean at `/` and English at `/en/`.

The [GitHub Pages workflow](.github/workflows/pages.yml) verifies builds on
pull requests and pushes to `main`. Its Astro build expects the following
public inputs in the candidate commit:

```text
data/catalog.json
data/archive/index.json
data/archive/objects/<repository-version-sha256>.json
data/archive/releases/<catalog-sha256>.json
```

The archive index lists the objects and release manifests for this snapshot.
A snapshot with no saved versions or releases needs only the index file in
`data/archive/`. Only the build step
sets `REPORIUM_CATALOG_PATH` and `REPORIUM_ARCHIVE_DIR` to those paths in
the checkout. A missing input, a catalog schema error or a mismatched
repository object checksum stops the build before upload. The workflow
uploads the verified `dist/` directory. Local database files, credentials
and the private application stay outside the public checkout.

To publish an approved revision, set
**Settings → Pages → Source** to **GitHub Actions** and configure the
`github-pages` environment to allow deployments from `main`. Enable both
repository Actions variables `REPORIUM_WRITES_ENABLED` and
`REPORIUM_PAGES_PUBLISH_ENABLED` with the value `true` after validating
the artifact. Pushes to `main` then publish following successful verification.
For a release already on `main`, run the workflow manually from that branch.
Pull requests verify the build without publishing it.

The deploy job uses a single concurrency group and checks that its
revision still matches the current `main` tip. The publication interval,
snapshot freshness policy, and shared GitHub write budget belong to the
future private publisher.

### 20.2 Static Website Requirements

The public website must not require:

- Runtime server-side rendering
- Runtime server actions
- Public backend APIs
- Runtime PostgreSQL connections
- Runtime Redis connections
- Runtime AI inference
- Browser-exposed GitHub credentials

The Pages build reads the sanitized export in `data/catalog.json` at
build time. The private exporter must produce only fields accepted by
`src/lib/catalog.ts`, with real observations in chronological order.
The catalog includes stable repository IDs, a UTC export timestamp,
rolling ranking settings and coverage, and localized public text.
Bilingual descriptions and summaries are optional. When provided, both
translations are required and an AI summary must include its source
commit. The website renders repository text as escaped text.

The initial export has no observations. The default ranking measures
net star change over 24 hours using the real baseline closest to
24 hours before each repository's latest observation, within two hours
of that target. Ties between baselines favor the earlier sample. A
repository without a valid baseline has no measured growth. Coverage is
the number of exported repositories with that baseline divided by the
tracked eligible population. The catalog and detail pages display
timestamps in `Asia/Seoul`.

As the private exporter and public archives grow, use:

- Paginated repository indexes
- Partitioned ranking datasets
- Compact historical chart data
- Versioned data manifests
- Incremental data generation
- Static repository detail routes
- Bounded public archives

### 20.3 Publication Pipeline

1. Collect repository data.
2. Calculate available rankings.
3. Load validated AI analysis.
4. Generate public data assets.
5. Validate schemas and translations.
6. Sanitize public content.
7. Build the static website.
8. Run publication validation.
9. Check artifact size.
10. Scan for credential leakage.
11. Push sanitized output to the deployment repository's `main` branch.
12. Let that push trigger the trusted GitHub Pages workflow.
13. Verify the resulting deployment.

Bootstrap the trusted workflow in the public repository.

Use scoped publishing credentials.

Do not rely on a private repository's GITHUB_TOKEN for
cross-repository publication or downstream workflow triggering.

Use minimal GitHub Actions permissions.

Deploy meaningful changes at most once per 15-minute
window by default.

Prevent overlapping deployments.

Prevent stale deployment jobs from replacing newer data.

Retain the last successful website when deployment fails.

#### Optional Google Analytics 4

The main-branch GitHub Pages build uses the public measurement ID for
`https://reporium.github.io/` from `src/layouts/Site.astro`. Analytics stays
off in local builds and PR checks unless a build explicitly supplies a valid
`PUBLIC_GA_MEASUREMENT_ID` for testing.
[GA4 web stream setup](https://support.google.com/analytics/answer/9304153)

Turn off Enhanced Measurement on this stream before deployment. The site
sends one page view per document after the visitor opts in. It drops query
strings and fragments from reported page and referrer URLs. Disabling
Enhanced Measurement prevents the catalog's browser history and search
queries from creating additional automatic events.
[GA4 page views](https://developers.google.com/analytics/devguides/collection/ga4/views) ·
[Enhanced Measurement](https://support.google.com/analytics/answer/9216061)

Coordinate the reviewed public source revision with the private Pages staging
and delivery services for changes to this setting. After Pages updates, use
the footer's Analytics settings to verify the consent flow, then verify a
page view in the GA4 Realtime report. A reviewed deployment with an empty
production measurement ID disables collection site-wide.

### 20.4 GitHub Pages Limits

| Resource | Limit or Target |
|---|---|
| Published website size | 1 GB maximum |
| Internal artifact target | Below 800 MB |
| Monthly bandwidth | 100 GB soft limit |
| Deployment timeout | 10 minutes |
| Publication frequency | Up to 4/hour target |

Verify current GitHub Pages limits during implementation.

Custom Actions deployment workflows are exempt from the
ordinary Pages build-frequency soft limit, but not other
platform restrictions.

Monitor both published artifact size and Git repository
history growth.

Do not commit unlimited historical builds.

If limits become binding, reduce publication scope,
data volume, or publication frequency.

The public website is an informational service and must
remain compliant with GitHub Pages hosting policies.

## 21. Storage Management

The Mac mini has 512 GB of internal storage shared by
development and production.

Monitor:

- PostgreSQL databases
- Redis storage
- AI model weights
- Repository content caches
- Git object caches
- Development dependencies
- Build artifacts
- Temporary files
- Generated websites
- Logs
- Local backups

Implement configurable storage budgets.

Retain:

- Repository identities
- Discovery history
- Historical rankings
- Aggregated star histories
- Validated AI analysis versions
- Fork records
- Synchronization history

Aggregate older high-frequency observations when necessary.

Avoid permanent full local clones of all repositories.

Pause expensive downloads and analysis jobs when disk
capacity becomes insufficient.

Never automatically delete remote forks to reclaim local
storage space.

Local backups on the same physical disk do not provide
complete protection against disk failure.

Document recovery limitations and support approved
independent backup destinations when available.

## 22. Security and Credential Management

Separate credentials for:

- Read-only collection
- Fork creation and synchronization
- Website publication

Verify current permission requirements for every operation.

Prefer scoped credentials where supported.

If a required operation is not supported by the preferred
credential type, document the minimum supported alternative.

Never silently broaden credential permissions.

Store credentials in macOS Keychain or protected local
configuration.

Require:

- GitHub two-factor authentication
- TLS certificate validation
- Credential expiration monitoring
- Log redaction
- Input validation
- HTML sanitization
- Dependency security scanning
- Restricted filesystem access
- Local-only management interfaces
- Separate development and production credentials
- Bounded network requests

Never commit:

- Personal access tokens
- SSH private keys
- Database passwords
- Redis credentials
- API credentials
- Production environment files

Prevent:

- Prompt injection
- Path traversal
- SSRF
- Cross-site scripting
- Malicious archives
- Unexpected redirects
- Resource exhaustion
- Credential leakage

Disable unnecessary Git hooks, external filters, recursive
submodules, and automatic LFS downloads during untrusted
repository retrieval.

## 23. Project Directory Structure

This public deployment repository keeps the Astro app in `src/`, its
static assets in `public/`, verification tools in `scripts/` and
`tests/`, and its Pages workflow in `.github/workflows/`. Build output
is generated locally into `dist/`.

The following is the planned layout for the separate private application
and its build and export tooling.

    reporium/
    ├── README.md
    ├── AGENTS.md
    ├── pyproject.toml
    ├── compose.yaml
    ├── compose.dev.yaml
    ├── compose.prod.yaml
    ├── .env.example
    ├── .gitignore
    ├── .github/
    │   └── workflows/
    │       └── ci.yml
    ├── config/
    │   ├── default.yaml
    │   ├── development.yaml
    │   ├── production.yaml
    │   ├── categories.yaml
    │   ├── ranking.yaml
    │   ├── fork-policy.yaml
    │   └── models.yaml
    ├── backend/
    │   ├── api/
    │   ├── core/
    │   ├── database/
    │   ├── github/
    │   │   ├── rest.py
    │   │   ├── graphql.py
    │   │   ├── trending.py
    │   │   ├── search.py
    │   │   ├── rate_limiter.py
    │   │   └── star_history.py
    │   ├── discovery/
    │   ├── collectors/
    │   ├── tracking/
    │   ├── ranking/
    │   ├── analytics/
    │   ├── ai/
    │   │   ├── providers/
    │   │   ├── prompts/
    │   │   ├── schemas/
    │   │   ├── analyzer.py
    │   │   └── change_analyzer.py
    │   ├── forks/
    │   │   ├── manager.py
    │   │   ├── eligibility.py
    │   │   ├── synchronizer.py
    │   │   └── reconciliation.py
    │   ├── scheduler/
    │   ├── workers/
    │   ├── reports/
    │   ├── publisher/
    │   ├── monitoring/
    │   └── main.py
    ├── migrations/
    ├── frontend/
    │   ├── src/
    │   │   ├── pages/
    │   │   ├── components/
    │   │   └── lib/
    │   ├── public/
    │   └── package.json
    ├── deployment/
    │   ├── github-pages/
    │   │   └── deploy-pages.yml
    │   └── launchd/
    ├── scripts/
    │   ├── setup.sh
    │   ├── setup-dev.sh
    │   ├── setup-prod.sh
    │   ├── start.sh
    │   ├── stop.sh
    │   ├── release.sh
    │   ├── healthcheck.sh
    │   └── backup.sh
    ├── tests/
    │   ├── unit/
    │   ├── integration/
    │   ├── fixtures/
    │   └── e2e/
    ├── docs/
    │   ├── architecture.md
    │   ├── development.md
    │   ├── api-usage.md
    │   ├── database.md
    │   ├── fork-policy.md
    │   ├── ai-analysis.md
    │   ├── deployment.md
    │   └── operations.md
    └── storage/
        ├── cache/
        ├── logs/
        ├── backups/
        └── exports/

Exclude runtime storage and real environment files from
version control.

## 24. Environment Configuration

Create a documented `.env.example`.

```dotenv
APP_NAME=reporium
APP_ENV=development
APP_TIMEZONE=Asia/Seoul
APP_HOST=127.0.0.1
APP_PORT=8000

GITHUB_MACHINE_ACCOUNT=reporium
GITHUB_PAGES_REPOSITORY=reporium/reporium.github.io
GITHUB_API_VERSION=

PUBLIC_SITE_URL=https://reporium.github.io/
PUBLIC_SITE_BASE_PATH=/

GITHUB_READ_TOKEN=
GITHUB_FORK_TOKEN=
GITHUB_PUBLISH_TOKEN=

DATABASE_URL=
REDIS_URL=

COLLECTION_INTERVAL_MINUTES=15

TRACKING_HOT_INTERVAL_MINUTES=15
TRACKING_WARM_INTERVAL_MINUTES=60
TRACKING_COLD_INTERVAL_MINUTES=1440
TRACKING_DORMANT_INTERVAL_MINUTES=10080

API_UTILIZATION_TARGET=0.95
API_PRIMARY_RESERVE=0.05

REST_HOURLY_TARGET=4750
GRAPHQL_HOURLY_TARGET=4750
SEARCH_REQUESTS_PER_MINUTE=27
CODE_SEARCH_ENABLED=false

GITHUB_REQUEST_CONCURRENCY=1
GITHUB_WRITES_ENABLED=false

FORK_ENABLED=true
FORK_MUTATIONS_ENABLED=false
FORK_DRY_RUN=true

FORK_MAX_NEW_PER_HOUR=5
FORK_MAX_NEW_PER_DAY=25

GITHUB_MAX_MUTATIONS_PER_HOUR=20
GITHUB_MUTATION_CONCURRENCY=1
GITHUB_MUTATION_INTERVAL_SECONDS=2

FORK_SYNC_ENABLED=true
FORK_SYNC_DEFAULT_BRANCH=true
FORK_SYNC_ALL_BRANCHES=false
FORK_SYNC_TAGS=true
FORK_AUTO_DELETE=false
FORK_ALLOW_FORCE_PUSH=false
FORK_DISABLE_ACTIONS=true

LOCAL_AI_ENABLED=true
LOCAL_AI_PROVIDER=mlx
LOCAL_AI_SUMMARY_MODEL=
LOCAL_AI_ANALYSIS_MODEL=
LOCAL_AI_MAX_CONCURRENT_JOBS=1

ALLOW_EXTERNAL_AI=false

SUPPORTED_LOCALES=en,ko
DEFAULT_LOCALE=ko

PUBLISH_ENABLED=false
PUBLISH_DRY_RUN=true
PUBLISH_INTERVAL_MINUTES=15
PUBLISH_MAX_SITE_SIZE_MB=800

LOG_LEVEL=INFO
```

Pin a supported GitHub API version after compatibility
validation.

Actual GitHub limits must override nominal assumptions.

The global write flag must block all automated remote
mutations, including Git pushes.

Subsystem-specific enable and dry-run flags must independently
block their respective mutations.

Development must remain non-mutating by default.

Enable production mutations only after validation and
explicit operator approval.

## 25. Monitoring and Operations

Provide a local operational dashboard.

Monitor:

- REST API quota usage
- GraphQL quota usage
- Search API usage
- API error rates
- Secondary rate-limit incidents
- Repository discovery throughput
- Tracked repository population
- Active tracking tiers
- Collection freshness
- Pending collection jobs
- Pending AI jobs
- AI inference latency
- AI memory usage
- Total analyzed repositories
- Total managed forks
- New forks per hour and day
- Fork synchronization backlog
- Fork synchronization lag
- Fork synchronization failures
- PostgreSQL storage
- Redis queue size
- Available disk space
- CPU and memory pressure
- Website artifact size
- Deployment duration
- Last successful deployment

Keep sensitive operational information private.

Persist scheduler and job state.

Automatically recover from transient failures.

Prevent duplicate service instances and overlapping deployments.

Use macOS launchd for managed production services.

## 26. Operational CLI

Provide the following internal commands:

    reporium collect
    reporium discover
    reporium rank
    reporium analyze
    reporium fork --dry-run
    reporium sync --dry-run
    reporium publish --dry-run
    reporium report
    reporium status
    reporium healthcheck
    reporium backup

Commands are implementation targets.

Mutating commands must enforce environment isolation,
authorization, configuration, and write budgets.

## 27. Testing Requirements

### Backend Tests

- GitHub REST API integration
- GraphQL query cost handling
- Shared API rate limiter
- Primary quota exhaustion
- Secondary rate limiting
- Conditional requests
- Trending HTML parser
- Repository discovery
- Stable repository identity
- Repository deduplication
- Snapshot generation
- Ranking calculations
- Missing observations
- Scheduler recovery
- Fork eligibility
- Duplicate fork prevention
- Uncertain fork creation results
- Fork synchronization conflicts
- Workflow safety verification
- AI output validation
- Prompt injection resistance
- Credential redaction
- Environment isolation
- Static data generation

### Frontend Tests

- Korean and English localization
- Ranking pages
- Repository detail pages
- Search and filtering
- Historical charts
- Mobile responsiveness
- Accessibility
- Static export compatibility
- Root-domain routing
- Broken links
- Data freshness indicators

### Integration Tests

- Collection-to-ranking pipeline
- Collection-to-analysis pipeline
- Repository-to-fork pipeline
- Upstream change detection
- API exhaustion recovery
- Database restart recovery
- Queue restart recovery
- Development and production isolation
- Publication failure recovery
- Backup restoration

Use mocked GitHub responses for standard automated tests.

Never perform real production mutations in ordinary tests.

Real integration writes require explicit authorization
and strictly bounded test scope.

## 28. Development Roadmap

### Phase 1: Foundation

- Initialize the project.
- Configure development and production isolation.
- Configure PostgreSQL and Redis.
- Implement configuration management.
- Implement database migrations.
- Implement structured logging.
- Establish automated testing.
- Implement the internal CLI.

### Phase 2: GitHub Collection

- Implement REST and GraphQL clients.
- Implement the shared rate limiter.
- Implement GitHub Trending collection.
- Implement repository discovery.
- Implement metadata collection.
- Implement adaptive tracking.
- Implement 15-minute scheduling.

### Phase 3: Ranking and Analytics

- Implement repository snapshots.
- Implement star growth calculations.
- Implement ranking history.
- Implement growth acceleration analysis.
- Implement coverage and freshness reporting.
- Implement analytical reports.

### Phase 4: Automated Fork Management

- Implement fork eligibility.
- Implement dry-run mode.
- Implement duplicate prevention.
- Implement fork creation.
- Implement workflow safety verification.
- Implement upstream synchronization.
- Implement fork inventory reconciliation.
- Implement conflict recovery.

### Phase 5: Local AI

- Benchmark local models.
- Implement inference providers.
- Implement bilingual analysis schemas.
- Implement bounded source retrieval.
- Implement initial repository analysis.
- Implement incremental change analysis.
- Implement evidence validation.

### Phase 6: Public Website

- Generate the public website with Astro static output.
- Implement bilingual UI.
- Implement ranking pages.
- Implement repository detail pages.
- Implement search and filtering.
- Implement historical charts.
- Implement comparison and reports.

### Phase 7: Deployment

- Configure reporium/reporium.github.io.
- Configure the trusted GitHub Pages workflow.
- Implement static publication.
- Verify root-domain routing.
- Configure macOS launchd.
- Verify production credentials.
- Implement backup and recovery procedures.

### Phase 8: Optimization

- Gradually increase useful API throughput.
- Optimize GraphQL batching.
- Expand repository coverage.
- Optimize database storage.
- Optimize local AI throughput.
- Review synchronization backlog.
- Optimize tracking priorities.
- Review mutation budgets.
- Improve long-term scalability.

## 29. Success Criteria

The initial production release is complete when:

- Development and production operate safely on the same Mac mini.
- Repository discovery runs every 15 minutes.
- API quotas are dynamically monitored and respected.
- Useful read throughput can scale toward the 95% ceiling.
- Repository identities are reliably deduplicated.
- Historical star rankings are reproducible.
- Eligible repositories can be automatically forked.
- Existing forks are continuously synchronized.
- Managed forks remain cumulatively preserved.
- Korean and English analysis runs locally.
- Repository analysis includes verifiable evidence.
- GitHub Pages updates automatically.
- The website loads at https://reporium.github.io/.
- Historical data survives restarts.
- Failed jobs recover safely.
- No GitHub credentials are publicly exposed.
- No mandatory paid external services are required.

## 30. Official References

Astro deployment on GitHub Pages:

https://docs.astro.build/en/guides/deploy/github/

GitHub REST API:

https://docs.github.com/en/rest

GitHub REST API Rate Limits:

https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api

GitHub GraphQL Rate Limits:

https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api

GitHub REST API Best Practices:

https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api

GitHub Search API:

https://docs.github.com/en/rest/search/search

GitHub Starring API:

https://docs.github.com/en/rest/activity/starring

GitHub Fork API:

https://docs.github.com/en/rest/repos/forks

GitHub Branch API:

https://docs.github.com/en/rest/branches/branches

GitHub Actions Permissions:

https://docs.github.com/en/rest/actions/permissions

GitHub Pages Creation:

https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site

GitHub Pages Limits:

https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits

GitHub Pages Deployment:

https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

GitHub Terms of Service:

https://docs.github.com/en/site-policy/github-terms/github-terms-of-service

GitHub Acceptable Use Policies:

https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies

## 31. Project Principles

- Mac mini-first development and operation
- Local-first AI inference
- Near-real-time repository discovery
- Efficient API utilization
- Independent and transparent rankings
- Evidence-based bilingual analysis
- Responsible automated fork archival
- Continuous upstream synchronization
- Long-term historical preservation
- Secure credential management
- Reproducible analytics
- Free public hosting
- Zero mandatory paid external services
