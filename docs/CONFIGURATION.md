# SiteScanner 설정 레퍼런스

이 문서는 **SiteScanner**에서 사용자가 수정할 수 있는 모든 설정의 **의미·기본값·허용 범위**를 정리한다.

## 1. 패시브 스캔 설정

`새 스캔` 화면 또는 CLI `crawl`에서 설정한다.

### 크롤 제한

| 설정 | 기본값 | 허용 범위 | 설명 |
|---|---:|---|---|
| `maxDepth` | `3` | 0 이상 | seed로부터 최대 링크 깊이 |
| `maxPages` | `100` | 1 이상 | 최대 수집 페이지 수 |
| `concurrency` | `4` | 1 이상 | 동시 HTTP 요청 수 |
| `rateLimitMs` | `100` | 0 이상 | 같은 호스트 요청 최소 간격 |
| `timeoutMs` | `10000` | 1 이상 | 요청 타임아웃 |
| `maxRedirects` | `5` | 0 이상 | URL당 최대 리다이렉트 수 |
| `maxBodyBytes` | `2097152` (2MiB) | 1 이상 | 응답 본문 최대 크기 |
| `maxQueryVariantsPerPath` | `5` | 1 이상 | 경로별 쿼리 변형 최대 개수 |

### 분석 항목 (`recon`)

| 설정 | 기본값 | 설명 |
|---|---:|---|
| `respectRobotsTxt` | `true` | robots.txt `Disallow` 준수 |
| `useSitemap` | `true` | robots/sitemap에서 URL 탐색 |
| `probeStandardPaths` | `true` | `robots.txt`, `sitemap.xml`, `.well-known/security.txt` |
| `analyzeJs` | `true` | 같은 스코프의 JS 정적 분석 |
| `analyzeSecurityHeaders` | `true` | CSP/HSTS/CORS/보안 헤더 분석 |
| `analyzeCookies` | `true` | 쿠키 속성·접두사 분석 |
| `analyzeHtml` | `true` | 혼합 콘텐츠·SRI·폼·iframe 등 HTML 보안 감사 |
| `analyzeQuality` | `true` | 메타·SEO·리다이렉트·품질 점검 |
| `fingerprintTechnologies` | `true` | 서버·프레임워크·CDN 탐지 |
| `extractContent` | `true` | 본문/Markdown·SHA-256 추출 |
| `checkExternalLinks` | `false` | 외부 링크 상태 점검 |
| `includeSubdomains` | `false` | seed의 등록 도메인 기준 서브도메인 포함 |
| `captureRawData` | `true` | 전체 응답 본문·스크립트 원문을 SQLite에 저장 |

### CLI `crawl`

```text
node dist/app/cli.js crawl <url>
  --allow-private                 # 기본 false
  --allowed-hosts a.com,b.com     # 추가 크롤 호스트
  --max-depth 3                   # 기본 3
  --max-pages 100                 # 기본 100
  --concurrency 4                 # 기본 4
  --rate-limit 100                # 기본 100ms
  --timeout 10000                 # 기본 10000ms
  --max-redirects 5               # 기본 5
  --max-body-bytes 2097152        # 기본 2MiB
  --max-query-variants 5          # 기본 5
  --no-robots / --no-sitemap
  --no-js / --no-headers / --no-cookies / --no-html
  --no-quality / --no-technologies / --no-content
  --include-subdomains
  --no-raw-data
  --db site-scanner.db
  --report-dir reports
  --formats json,md,html,sarif,csv
  --archive-dir content
```

## 2. 공격 스캔 설정

`공격 스캔` 화면 또는 CLI `attack`에서 설정한다.

| 설정 | 기본값 | 허용 범위 | 설명 |
|---|---:|---|---|
| `intensity` | `normal` | `light` / `normal` / `aggressive` | 프로브 기본 세트와 예산 |
| `maxRequests` | light `80`, normal `500`, aggressive `1200` | 1 이상 | 전체 요청 하드 예산 |
| `rateLimitMs` | `150` | 0 이상 | 호스트별 요청 간격 |
| `concurrency` | `4` | 1 이상 | 동시 요청 수 |
| `timeoutMs` | `10000` | 1 이상 | 요청 타임아웃 |
| `maxBodyBytes` | `2097152` (2MiB) | 1 이상 | 응답 본문 제한 |
| `allowPrivateHosts` | `false` | `true`/`false` | 로컬/사설 IP 허용 |
| `portScan` | `true` | `true`/`false` | 포트/서비스 스캔 |
| `ports` | 강도별 프로필 | 1~65535 | 직접 지정할 TCP 포트 목록 |
| `hiddenPages` | `true` | `true`/`false` | 숨겨진 디렉터리 탐색 |
| `destructive` | `false` | `true`/`false` | `PUT`/`DELETE`/`PATCH` 활성화 |
| `probes` | 강도별 프로필 | 등록된 19개 프로브 이름 | 선택한 프로브만 실행 |

## 3. UI 서버 및 저장 위치

| CLI 옵션 | 기본값 | 설명 |
|---|---:|---|
| `--host` | `127.0.0.1` | 바인딩 주소 |
| `--port` | `4173` | HTTP 포트 |
| `--db` | `site-scanner.db` | SQLite DB 경로 |
| `--open` | `false` | 기본 브라우저 자동 열기 |
| `--static-dir` | `dist/web` | 빌드된 웹 자산 경로 |
