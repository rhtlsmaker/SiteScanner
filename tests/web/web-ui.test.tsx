import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ScanDetailResponse, ScanListResponse } from '../../src/types/ui.js';
import { App } from '../../web/src/App.js';
import { fetchScanDetail, getReportDownloadUrl, openScanEvents } from '../../web/src/api/client.js';
import { ExplorerView, type ExplorerTab } from '../../web/src/components/ExplorerView.js';
import { HistoryView } from '../../web/src/components/HistoryView.js';

const session = {
  scanId: 'scan-test-01',
  targetUrl: 'https://example.test',
  status: 'completed' as const,
  startedAt: '2026-03-01T10:00:00.000Z',
  finishedAt: '2026-03-01T10:00:04.000Z',
  configJson: '{}',
  pagesCrawled: 1,
  errorCount: 0,
};

const page = {
  url: 'https://example.test/',
  normalizedUrl: 'https://example.test/',
  finalUrl: 'https://example.test/',
  depth: 0,
  statusCode: 200,
  contentType: 'text/html',
  durationMs: 42,
  bodyBytes: 1200,
  fetchedAt: '2026-03-01T10:00:01.000Z',
  redirectChain: [],
  links: [],
  assets: [],
  cookieIssues: [],
  findings: [],
  jsResults: [{
    sourceUrl: 'https://example.test/app.js',
    endpoints: [{ endpoint: '/api/v1/items', sourceUrl: 'https://example.test/app.js', kind: 'api-path' as const }],
    secretCandidates: [{ type: 'token', sourceUrl: 'https://example.test/app.js', redactedMatch: 'pk_live_••••••', entropy: 3.7 }],
  }],
  technologies: [],
  content: {
    title: 'Example page',
    text: 'Example text',
    markdown: '# Example page\n<script>alert(1)</script>',
    wordCount: 2,
    contentHash: 'a1b2c3',
  },
};

const detail: ScanDetailResponse = {
  active: false,
  result: {
    session,
    summary: {
      scanId: session.scanId,
      targetUrl: session.targetUrl,
      status: session.status,
      startedAt: session.startedAt,
      finishedAt: session.finishedAt,
      totalPages: 1,
      okPages: 1,
      errorPages: 0,
      brokenLinksCount: 1,
      redirectPagesCount: 0,
      avgDurationMs: 42,
      findingsBySeverity: { critical: 0, high: 1, medium: 0, low: 0, info: 0 },
      uniqueEndpointsCount: 1,
      technologies: ['React'],
    },
    pages: [{
      ...page,
      findings: [{
        id: 'finding-1',
        category: 'js-secret',
        severity: 'high',
        title: 'Potential token',
        description: 'A redacted token candidate was detected.',
        url: page.url,
        evidence: '<script>alert(1)</script>',
      }],
    }],
    findings: [{
      id: 'finding-1',
      category: 'js-secret',
      severity: 'high',
      title: 'Potential token',
      description: 'A redacted token candidate was detected.',
      url: page.url,
      evidence: '<script>alert(1)</script>',
    }],
    brokenLinks: [{
      sourceUrl: page.url,
      targetUrl: 'https://example.test/missing',
      text: 'Missing page',
      isInternal: true,
      statusCode: 404,
      broken: true,
    }],
    endpoints: [{ endpoint: '/api/v1/items', sourceUrl: 'https://example.test/app.js', kind: 'api-path' }],
    technologies: [{ name: 'React', category: 'framework', evidence: 'Detected in the page markup' }],
  },
};

const scans: ScanListResponse['scans'] = [{
  ...session,
  status: 'paused',
  active: false,
}];

function render(node: React.ReactNode): string {
  return renderToStaticMarkup(node);
}

export function registerWebUiTests() {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('SiteScanner web UI', () => {
    it('renders the scanner-only UIBowl shell without monitoring navigation', () => {
      const markup = render(createElement(App));
      expect(markup).toContain('새 스캔');
      expect(markup).toContain('공격 스캔');
      expect(markup).toContain('스캔 기록');
      expect(markup).toContain('분석 탐색기');
      expect(markup).toContain('대상 URL');
      expect(markup).toContain('로컬 / 사설 IP 허용');
      expect(markup).not.toContain('URL 모니터링');
      expect(markup).not.toContain('라이브 화면');
    });

    it('renders the history table and paused resume action', () => {
      const markup = render(createElement(HistoryView, { scans }));
      expect(markup).toContain('스캔 기록 및 재개');
      expect(markup).toContain('일시정지');
      expect(markup).toContain('분석 결과 보기');
      expect(markup).toContain('이어서 스캔');
      expect(markup).toContain('example.test');
    });

    it('exposes all six core analysis tabs and renders the selected view', () => {
      const views: Array<[ExplorerTab, string, string]> = [
        ['Pages', '페이지', '수집 페이지 및 리다이렉트'],
        ['Findings', '보안·품질 이슈', '보안 및 품질 점검 이슈'],
        ['Broken Links', '깨진 링크', '깨진 링크'],
        ['Endpoints', 'JS 엔드포인트', 'JavaScript API 엔드포인트'],
        ['Content', '추출 본문', '추출된 본문 콘텐츠'],
        ['Technologies', '기술 스택', '감지된 기술 스택'],
      ];
      for (const [tab, , expected] of views) {
        const markup = render(createElement(ExplorerView, { scanId: session.scanId, initialDetail: detail, initialTab: tab }));
        expect(markup).toContain(expected);
        for (const [, label] of views) expect(markup).toContain(`>${label}<`);
      }
    });

    it('renders untrusted evidence as text and displays only the redacted secret', () => {
      const findingsMarkup = render(createElement(ExplorerView, { scanId: session.scanId, initialDetail: detail, initialTab: 'Findings' }));
      expect(findingsMarkup).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(findingsMarkup).not.toContain('<script>alert(1)</script>');
      const endpointsMarkup = render(createElement(ExplorerView, { scanId: session.scanId, initialDetail: detail, initialTab: 'Endpoints' }));
      expect(endpointsMarkup).toContain('pk_live_••••••');
    });

    it('renders report download URLs for all supported formats', () => {
      const markup = render(createElement(ExplorerView, { scanId: session.scanId, initialDetail: detail }));
      expect(markup).toContain('/api/scans/scan-test-01/report?format=json');
      expect(markup).toContain('/api/scans/scan-test-01/report?format=md');
      expect(markup).toContain('/api/scans/scan-test-01/report?format=html');
      expect(getReportDownloadUrl('scan / one', 'json')).toBe('/api/scans/scan%20%2F%20one/report?format=json');
    });

    it('uses encoded scan IDs and surfaces API errors', async () => {
      const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Scan not found', code: 'NOT_FOUND' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      }));
      vi.stubGlobal('fetch', fetchMock);
      await expect(fetchScanDetail('scan / one')).rejects.toThrow('Scan not found');
      expect(fetchMock).toHaveBeenCalledWith('/api/scans/scan%20%2F%20one', expect.objectContaining({ headers: expect.objectContaining({ Accept: 'application/json' }) }));
    });

    it('closes an SSE source when the listener is disposed', () => {
      const source = {
        onmessage: null as ((event: MessageEvent<string>) => void) | null,
        onerror: null as (() => void) | null,
        close: vi.fn(),
      };
      vi.stubGlobal('EventSource', vi.fn(() => source));
      const dispose = openScanEvents('scan / one', vi.fn());
      expect(EventSource).toHaveBeenCalledWith('/api/scans/scan%20%2F%20one/events');
      dispose();
      expect(source.close).toHaveBeenCalledOnce();
    });
  });
}
