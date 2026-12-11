# SiteScanner 설정 레퍼런스

이 문서는 **SiteScanner**에서 사용자가 수정할 수 있는 모든 설정(패시브 스캔, 액티브 공격 스캔, 리포트, UI 서버, CLI)의 **의미·기본값·허용 범위**를 정리합니다.

---

## 1. 패시브 스캔 설정 (`새 스캔` / CLI `crawl`)

### 크롤 제한 (`limits`)

| 설정 | CLI 플래그 | 기본값 | 허용 범위 | 설명 |
|---|---|---:|---|---|
| `maxDepth` | `--max-depth` | `3` | 0 이상 | seed URL로부터 최대 링크 깊이 |
| `maxPages` | `--max-pages` | `100` | 1 이상 | 최대 수집 페이지 수 |
| `concurrency` | `--concurrency` | `4` | 1 이상 | 동시 HTTP 요청 수 |
| `rateLimitMs` | `--rate-limit` | `100` | 0 이상 | 같은 호스트 요청 최소 간격(ms) |
| `timeoutMs` | `--timeout` | `10000` | 1 이상 | 단일 요청 타임아웃(ms) |
| `maxRedirects` | `--max-redirects` | `5` | 0 이상 | URL당 최대 리다이렉트 추적 횟수 |
| `maxBodyBytes` | `--max-body-bytes` | `2097152` (2MiB) | 1 이상 | 응답 본문 최대 읽기 크기 |
| `maxQueryVariantsPerPath` | `--max-query-variants` | `5` | 1 이상 | 동일 경로당 쿼리 변형 최대 개수(크롤러 트랩 방지) |

### 스코프 및 보안 옵션

| 설정 | CLI 플래그 | 기본값 | 설명 |
|---|---|---:|---|
| `allowPrivateHosts` | `--allow-private` | `false` | `localhost` 및 사설 IP 대역 스캔 허용 여부 |
| `allowedHosts` | `--allowed-hosts a.com,b.com` | seed 호스트 | 크롤을 허용할 추가 호스트 목록 |
| `includeSubdomains` | `--include-subdomains` | `false` | seed 등록 도메인의 하위 서브도메인 포함 |

### 분석 항목 (`recon`)

| 설정 | 비활성화 CLI 플래그 | 기본값 | 설명 |
|---|---|---:|---|
| `respectRobotsTxt` | `--no-robots` | `true` | `robots.txt`의 `Disallow` 규칙 준수 |
| `useSitemap` | `--no-sitemap` | `true` | `sitemap.xml` 및 `robots.txt` Sitemap URL 탐색 |
| `probeStandardPaths` | *(UI 설정)* | `true` | `robots.txt`, `sitemap.xml`, `.well-known/security.txt` 탐색 |
| `analyzeJs` | `--no-js` | `true` | 같은 스코프 JS 정적 분석(엔드포인트·시크릿·위험 sink) |
| `analyzeSecurityHeaders` | `--no-headers` | `true` | CSP·HSTS·CORS 등 보안 헤더 분석 |
| `analyzeCookies` | `--no-cookies` | `true` | `Secure`/`HttpOnly`/`SameSite` 및 접두사 분석 |
| `analyzeHtml` | `--no-html` | `true` | 혼합 콘텐츠·SRI·`target=_blank`·iframe·form 보안 감사 |
| `analyzeQuality` | `--no-quality` | `true` | 메타/SEO·제목·H1·리다이렉트·오류 페이지 점검 |
| `fingerprintTechnologies` | `--no-technologies` | `true` | 서버·CDN·프레임워크·CMS 시그니처 탐지 |
| `extractContent` | `--no-content` | `true` | 본문 텍스트/Markdown 추출 및 `SHA-256` 해시 생성 |
| `checkExternalLinks` | *(UI 설정)* | `false` | 외부 링크 깨짐 여부 점검 |
| `captureRawData` | `--no-raw-data` | `true` | 전체 응답 본문·스크립트 원문을 SQLite에 저장 |

---

## 2. 액티브 공격 스캔 설정 (`공격 스캔` / CLI `attack`)

| 설정 | CLI 플래그 | 기본값 | 허용 범위 | 설명 |
|---|---|---:|---|---|
| `intensity` | `--intensity` | `normal` | `light` / `normal` / `aggressive` | 프로브 기본 세트 및 기본 요청 예산 |
| `maxRequests` | `--max-requests` | light `80` / normal `500` / aggressive `1200` | 1 이상 | 전체 요청 하드 예산 (초과 시 즉시 중단) |
| `rateLimitMs` | `--rate-limit` | `150` | 0 이상 | 호스트별 요청 최소 간격(ms) |
| `concurrency` | `--concurrency` | `4` | 1 이상 | 동시 프로브 요청 수 |
| `timeoutMs` | `--timeout` | `10000` | 1 이상 | 요청 타임아웃(ms) |
| `allowPrivateHosts` | `--allow-private-hosts` | `false` | `true`/`false` | 로컬/사설 IP 대상 허용 여부 |
| `portScan` | `--no-port-scan` | `true` | `true`/`false` | TCP 포트/서비스 배너 식별 활성화 |
| `ports` | `--ports 80,443,8080` | 강도별 프로필 | `1~65535` | 직접 지정할 TCP 포트 목록 |
| `hiddenPages` | `--no-hidden-pages` | `true` | `true`/`false` | 숨겨진 디렉터리 탐색 활성화 |
| `probes` | `--probes <목록>` | 강도별 프로필 | 등록된 19개 이름 | 지정한 프로브만 선택 실행 |
| `destructive` | `--destructive` | `false` | `true`/`false` | 상태 변경 메서드(`PUT`/`DELETE`/`PATCH`) 허용 |
| `reportDir` | `--report-dir` | `./reports` | 경로 | JSON/Markdown/HTML 리포트 저장 폴더 |

### 등록된 19개 프로브 이름 (`--probes`)

```text
http-methods, cors, open-redirect, reflected-xss, sql-injection,
path-traversal, sensitive-paths, hidden-pages, api-docs-graphql,
jwt-analysis, tls-certificate, waf-fingerprint, port-scan,
host-header-injection, crlf-injection, directory-listing,
debug-exposure, source-map-exposure, login-admin-surface
```

---

## 3. 리포트 & 아카이브 설정

| 항목 | CLI 플래그 | 기본값 | 허용값 |
|---|---|---:|---|
| 패시브 리포트 형식 | `--formats` | `json,md,html` | `json`, `md`, `html`, `sarif`, `csv` |
| 패시브 리포트 폴더 | `--report-dir` | 미지정 시 생성 안 함 (`report` 명령은 `reports`) | 디렉터리 경로 |
| 본문 Markdown 아카이브 | `--archive-dir` | 미지정 시 생성 안 함 | 디렉터리 경로 |
| 액티브 리포트 형식 | 고정 | `json,md,html` | `json`, `md`, `html` |

---

## 4. UI 서버 옵션 (`site-scanner ui`)

| CLI 옵션 | 기본값 | 설명 |
|---|---:|---|
| `--host <host>` | `127.0.0.1` | HTTP 바인딩 주소 (로컬 전용 기본값) |
| `--port <n>` | `4173` | HTTP 포트 (사용 중이면 빈 포트 자동 할당) |
| `--db <path>` | `site-scanner.db` | SQLite DB 경로 |
| `--open` | `false` | 기본 브라우저 자동 열기 |
| `--static-dir <dir>` | `dist/web` | 빌드된 웹 자산 디렉터리 |

---

## 5. 자주 쓰는 CLI 명령어 예시

```powershell
# 1. 웹 GUI 실행
node dist/app/cli.js ui --open

# 2. 패시브 크롤링 + 5종 리포트 + 본문 아카이브
node dist/app/cli.js crawl https://example.com --max-depth 3 --max-pages 100 --formats json,md,html,sarif,csv --report-dir ./reports --archive-dir ./archive

# 3. 특정 프로브만 선택해 액티브 공격 스캔
node dist/app/cli.js attack https://example.com --intensity normal --probes cors,tls-certificate,port-scan --ports 80,443,8080 --report-dir ./reports

# 4. 일시정지된 스캔 이어서 실행 / 두 스캔 비교
node dist/app/cli.js resume <scanId> --max-pages 200
node dist/app/cli.js diff <baseScanId> <targetScanId>
```
