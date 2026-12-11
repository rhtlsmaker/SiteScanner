# SiteScanner

로컬 환경에서 동작하는 **웹사이트 패시브 크롤링 · 품질/SEO/보안 감사 · 액티브 공격 프로브 스캐너 · 콘텐츠 아카이버** 전용 도구입니다.  
모든 스캔 세션과 분석 데이터는 외부 서버 전송 없이 이 PC의 **SQLite DB(`site-scanner.db`)**에만 저장됩니다.

> 자세한 사용 방법과 화면별 안내는 [사용자 가이드 (docs/GUIDE.md)](./docs/GUIDE.md)를 참고하세요.  
> 모든 설정의 기본값·허용 범위는 [설정 레퍼런스 (docs/CONFIGURATION.md)](./docs/CONFIGURATION.md)에 정리되어 있습니다.  
> 두 스캐너의 구조·분류·결과 표시 방식은 [스캐너 아키텍처 (docs/SCANNER_ARCHITECTURE.md)](./docs/SCANNER_ARCHITECTURE.md)에 정리되어 있습니다.

---

## 주요 기능

### 1. 일반 스캐너 (패시브 크롤링 · 품질 · 보안 감사)
- **새 스캔**: 깊이, 최대 페이지 수, 동시성, rate limit, 타임아웃을 설정하고 실시간 SSE 진행률·일시정지(체크포인트)·이어서 스캔을 지원합니다.
- **분석 항목 선택**: 보안 헤더·CORS, 쿠키, HTML 보안 감사, 품질·SEO, 기술 스택, JS 정적 분석, 본문 추출을 각각 켜고 끌 수 있습니다. `robots.txt`/sitemap/표준 경로 탐색도 개별 선택합니다.
- **연관 URL 수집**: 정적 링크뿐 아니라 리다이렉트 체인, JavaScript 추출 엔드포인트/URL, `sitemap.xml`·`robots.txt` 경로를 크롤 큐에 추가합니다. `서브도메인 포함` 또는 추가 허용 호스트도 지원합니다.
- **정확한 텍스트 디코딩**: BOM → 응답 `Content-Type` charset → HTML `<meta charset>` → UTF-8 순서로 디코딩하며 `euc-kr`/`cp949`, `shift_jis`, `gb18030`, `windows-1252` 등을 지원합니다.
- **분석 탐색기 (8개 분석 탭 + 리포트 다운로드)**:
  - **페이지**, **보안·품질 이슈**, **깨진 링크**, **JS 스크립트**, **JS 엔드포인트**, **원본 응답**, **추출 본문**, **기술 스택**
  - **보안 등급 (A~F)** 및 **`JSON`, `Markdown`, 오프라인 `HTML`, `SARIF 2.1.0`, `CSV`** 리포트 내보내기

### 2. 공격 스캐너 (액티브 · 증거 기반 검증)
- **별도 엔진**: 패시브 파이프라인과 분리된 `src/active/**` 엔진. `공격 스캔` 화면 또는 CLI `attack` 명령으로 실행합니다.
- **19개 프로브**:
  - HTTP 메서드, CORS, 오픈 리다이렉트, 반사 XSS, SQL 인젝션(에러/Boolean/시간 기반), 경로 traversal/LFI
  - 민감 경로 discovery, 숨겨진 디렉터리 탐색, 포트/서비스 스캔
  - API 문서/GraphQL introspection, JWT 분석, TLS 인증서, WAF fingerprint, Host header/CRLF
  - 디렉터리 리스팅, 디버그/스택트레이스, 소스맵 노출, 로그인/관리자 surface
- **강도 프로필 & 예산**: `light`(80 요청) / `normal`(500 요청) / `aggressive`(1,200 요청). 그룹별 개별 프로브 선택과 하드 요청 예산을 강제합니다.
- **스코프 고정 & 파괴적 프로브 분리**: seed 호스트/`allowedHosts` 밖 요청 및 리다이렉트를 차단하며 `PUT`/`DELETE`/`PATCH`는 `destructive` 옵션 명시 시에만 전송합니다.
- **리포트**: `JSON`, `Markdown`, 오프라인 `HTML` 다운로드 지원.

---

## 빠른 실행 (Windows)

### 요구 사항
- **Node.js 22.5+** (내장 `node:sqlite` 사용 — 별도 C++ 빌드 도구 불필요)

### 실행
1. **무설치 포터블 버전 (권장 · 오프라인/폐쇄망)**:
   - [GitHub Releases](https://github.com/rhtlsmaker/SiteScanner/releases/latest)에서 **`SiteScanner-Portable-win-x64.zip`**을 내려받아 압축을 풀고 **`SiteScanner.bat`**을 더블클릭하면 Node.js 설치 없이 바로 실행됩니다.
2. **소스에서 직접 실행**:
   - 폴더 안의 **`SiteScanner.bat`**을 더블클릭합니다. 최초 실행 시 `npm install`과 `npm run build:all`을 자동 처리한 뒤 `http://127.0.0.1:4173` 대시보드를 엽니다.
3. **직접 포터블 패키지 생성 (`npm run build:portable`)**:
   - `release/SiteScanner-Portable/` 폴더가 생성되며 OpenJS 공식 디지털 서명 `node.exe`와 단일 번들 JS(`sitescanner.mjs`)만 포함됩니다.

---

## CLI 명령어

```powershell
# 웹 GUI 실행 (기본 포트 4173)
node dist/app/cli.js ui --open

# 사이트 크롤링 및 패시브 보안/품질 분석 + 리포트 생성
node dist/app/cli.js crawl https://example.com --max-pages 100 --report-dir ./reports

# 액티브 공격 스캔 + 리포트 생성
node dist/app/cli.js attack https://example.com --intensity normal --report-dir ./reports

# 일시정지된 스캔 이어서 실행
node dist/app/cli.js resume <scanId> --max-pages 200

# 두 스캔 결과 비교 (Diff)
node dist/app/cli.js diff <baseScanId> <targetScanId>

# 저장된 스캔 세션 목록 조회
node dist/app/cli.js list

# 기존 스캔 결과에서 리포트 다시 생성
node dist/app/cli.js report <scanId> --formats json,md,html,sarif,csv --report-dir ./reports
```

---

## 개발 및 테스트

```powershell
npm run typecheck      # 백엔드 TypeScript 검사
npm run typecheck:web  # 프론트엔드 TypeScript 검사
npm run build:all      # 백엔드(tsc) + 웹 GUI(vite build)
npm test               # 전체 단위·통합·액티브·UI 테스트 (Vitest)
```

---

## 보안 설계
- **로컬 바인딩 기본값**: 웹 UI 서버는 `127.0.0.1:4173`에만 바인딩되며 `Origin` 검증으로 CSRF 요청을 차단합니다.
- **SSRF 방어**: 기본적으로 `localhost` 및 사설 IP 대역 접근을 차단하며, 명시적으로 허용 옵션을 켠 경우에만 접근합니다.
- **액티브 스캔 스코프**: seed 호스트/`allowedHosts`와 DNS 결과를 매 요청 전에 검사하고, 파괴적 메서드는 별도 옵션 없이는 전송하지 않습니다.
