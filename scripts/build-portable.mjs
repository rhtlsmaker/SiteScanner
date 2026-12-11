import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(rootDir, 'release', 'SiteScanner-Portable');
const runtimeDir = join(outDir, 'runtime');
const appDir = join(outDir, 'app');
const webDir = join(outDir, 'web');

console.log('[1/4] Building web UI (vite build)...');
execFileSync(
  process.platform === 'win32' ? 'cmd.exe' : 'npm',
  process.platform === 'win32' ? ['/c', 'npm', 'run', 'build:web'] : ['run', 'build:web'],
  { cwd: rootDir, stdio: 'inherit' },
);

console.log('[2/4] Preparing portable output directory...');
rmSync(outDir, { recursive: true, force: true });
mkdirSync(runtimeDir, { recursive: true });
mkdirSync(appDir, { recursive: true });

console.log('[3/4] Bundling backend into a single file (no node_modules needed)...');
await build({
  entryPoints: [join(rootDir, 'src', 'app', 'cli.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outfile: join(appDir, 'sitescanner.mjs'),
  banner: {
    js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);",
  },
  external: ['node:*'],
  minify: true,
});

console.log('[4/4] Copying signed official node.exe, web assets, and launcher...');
const nodeBinName = process.platform === 'win32' ? 'node.exe' : 'node';
copyFileSync(process.execPath, join(runtimeDir, nodeBinName));
cpSync(join(rootDir, 'dist', 'web'), webDir, { recursive: true });

const portableBat = `@echo off
cd /d "%~dp0"
echo Starting SiteScanner Portable...
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name='node.exe'\\" | Where-Object { $_.CommandLine -like '*sitescanner.mjs*ui*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
"%~dp0runtime\\node.exe" "%~dp0app\\sitescanner.mjs" ui --open --static-dir "%~dp0web" --db "%~dp0site-scanner.db"
pause
`;
writeFileSync(join(outDir, 'SiteScanner.bat'), portableBat.replace(/\r?\n/g, '\r\n'), 'ascii');

const portableReadme = `SiteScanner 포터블 패키지 (무설치 · 무다운로드)
==================================================

1. 실행 방법
   - 이 폴더 전체를 원하는 PC에 복사한 뒤 SiteScanner.bat 파일을 더블클릭하세요.
   - Node.js 설치, npm install, 외부 파일 다운로드가 전혀 필요 없습니다.
   - runtime\\node.exe는 OpenJS 공식 디지털 서명 원본이므로
     미서명 .exe와 달리 백신/방화벽 오탐 없이 실행됩니다.
   - 브라우저가 http://127.0.0.1:4173 으로 자동 실행됩니다.

2. 주요 기능
   - 새 스캔 (패시브): 크롤링, 보안 헤더/쿠키/HTML/SEO 감사, JS 정적 분석,
     기술 스택, 본문 추출, 일시정지/재개, JSON/MD/HTML/SARIF/CSV 리포트
   - 공격 스캔 (액티브): 19개 프로브(CORS/XSS/SQLi/Traversal/민감 경로/포트 등),
     강도 프로필(Light/Normal/Aggressive), 스코프 고정 및 파괴적 메서드 분리
   * 반드시 점검 권한이 있는 대상에만 실행하세요.

3. 데이터 저장 위치
   - 모든 패시브 스캔 세션, 체크포인트, 분석 결과는 이 폴더의 site-scanner.db에 저장됩니다.

4. 종료 방법
   - 함께 열린 SiteScanner.bat 콘솔 창을 닫거나 Ctrl+C를 누르세요.
`;
writeFileSync(join(outDir, 'README.txt'), portableReadme.replace(/\r?\n/g, '\r\n'), 'utf8');

console.log(`Portable bundle ready at: ${outDir}`);
