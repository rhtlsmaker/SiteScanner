import * as React from 'react';
import { useEffect, useState } from 'react';
import type { ActiveJobInfo, ResumeScanRequest, ScanProgressEvent } from '../../src/types/ui.js';
import { cancelScan, openScanEvents, resumeScan } from './api/client.js';
import { AttackScanView } from './components/AttackScanView.js';
import { ExplorerView } from './components/ExplorerView.js';
import { HistoryView } from './components/HistoryView.js';
import { NewScanView } from './components/NewScanView.js';

type MainView = 'New Scan' | 'Attack Scan' | 'History' | 'Explorer';

const viewLabels: Record<MainView, string> = {
  'New Scan': '새 스캔',
  'Attack Scan': '공격 스캔',
  History: '스캔 기록',
  Explorer: '분석 탐색기',
};

const viewDescriptions: Record<MainView, string> = {
  'New Scan': '패시브 크롤링 · 보안 헤더 · JS 정적 분석 · 품질 감사',
  'Attack Scan': '19개 액티브 프로브 기반 증거 중심 취약점 검증',
  History: '로컬 SQLite에 저장된 스캔 이력 조회 및 이어서 스캔',
  Explorer: '8개 분석 탭과 JSON · MD · HTML · SARIF · CSV 리포트',
};

function readInitialRoute(): { view: MainView; attackId: string } {
  if (typeof window === 'undefined') return { view: 'New Scan', attackId: '' };
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
  if (rawView === 'attack') return { view: 'Attack Scan', attackId: params.get('attack') ?? '' };
  if (rawView === 'history') return { view: 'History', attackId: '' };
  if (rawView === 'explorer') return { view: 'Explorer', attackId: '' };
  return { view: 'New Scan', attackId: '' };
}

export function App() {
  const initialRoute = readInitialRoute();
  const [view, setView] = useState<MainView>(initialRoute.view);
  const [attackTargetId, setAttackTargetId] = useState(initialRoute.attackId);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeJob, setActiveJob] = useState<ActiveJobInfo | null>(null);
  const [events, setEvents] = useState<ScanProgressEvent[]>([]);
  const [streamError, setStreamError] = useState('');
  const [historyVersion, setHistoryVersion] = useState(0);
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!activeJob?.active) return undefined;
    setStreamError('');
    return openScanEvents(
      activeJob.scanId,
      (event) => {
        setEvents((current) => [...current.slice(-99), event]);
        if (event.type === 'completed' || event.type === 'paused' || event.type === 'failed') {
          const status: ActiveJobInfo['status'] = event.type === 'completed'
            ? 'completed'
            : event.type === 'paused' ? 'paused' : 'failed';
          setActiveJob((current) => (current?.scanId === event.scanId
            ? {
                ...current,
                active: false,
                status,
                pagesCrawled: event.pagesCrawled,
                errorCount: event.errorCount,
              }
            : current));
          setHistoryVersion((current) => current + 1);
          if (event.type === 'completed') {
            setSelectedScanId(event.scanId);
            setView('Explorer');
          }
        }
      },
      () => setStreamError('실시간 스트림 연결이 끊어졌습니다. 스캔 기록에서 최신 상태를 확인하세요.'),
    );
  }, [activeJob?.active, activeJob?.scanId]);

  function handleStarted(job: ActiveJobInfo) {
    setEvents([]);
    setStreamError('');
    setActiveJob(job);
    setSelectedScanId(job.scanId);
    setHistoryVersion((current) => current + 1);
  }

  async function handleResume(scanId: string, request: ResumeScanRequest) {
    const job = await resumeScan(scanId, request);
    setEvents([]);
    setStreamError('');
    setActiveJob(job);
    setSelectedScanId(scanId);
    setHistoryVersion((current) => current + 1);
    setView('New Scan');
  }

  async function handleStop() {
    if (!activeJob) return;
    await cancelScan(activeJob.scanId);
  }

  function handleExplore(scanId: string) {
    setSelectedScanId(scanId);
    setView('Explorer');
  }

  function handleOpenAttack(attackId: string) {
    setAttackTargetId(attackId);
    setView('Attack Scan');
  }

  return (
    <div className={`ub-app ${sidebarOpen ? '' : 'is-sidebar-collapsed'}`}>
      <header className="ub-header">
        <div className="ub-header-left">
          <button
            type="button"
            className="ub-collapse-circle"
            title={sidebarOpen ? '사이드바 접기' : '사이드바 펼치기'}
            aria-label={sidebarOpen ? '사이드바 접기' : '사이드바 펼치기'}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? '◧' : '◨'}
          </button>
          <a
            className="ub-wordmark"
            href="#"
            onClick={(event) => {
              event.preventDefault();
              setView('New Scan');
            }}
          >
            <span className="ub-wordmark-dot" aria-hidden="true" />
            <span>site <strong>scanner</strong></span>
          </a>
          <nav className="ub-top-nav" aria-label="주 메뉴">
            <button
              type="button"
              className={`ub-top-link ${view === 'New Scan' ? 'is-active' : ''}`}
              onClick={() => setView('New Scan')}
            >
              새 스캔
            </button>
            <button
              type="button"
              className={`ub-top-link ${view === 'Attack Scan' ? 'is-active' : ''}`}
              onClick={() => setView('Attack Scan')}
            >
              공격 스캔
              <span className="ub-neon-dot" aria-hidden="true" />
            </button>
            <span className="ub-nav-sep" aria-hidden="true" />
            <button
              type="button"
              className={`ub-top-link ${view === 'History' ? 'is-active' : ''}`}
              onClick={() => setView('History')}
            >
              스캔 기록
            </button>
            <button
              type="button"
              className={`ub-top-link ${view === 'Explorer' ? 'is-active' : ''}`}
              onClick={() => setView('Explorer')}
            >
              분석 탐색기
            </button>
          </nav>
        </div>

        <div className="ub-header-right">
          <span className="ub-status-pill" title="로컬 SQLite(site-scanner.db) 전용 엔진">
            <span>LOCAL</span>
            <span className="ub-neon-dot" aria-hidden="true" />
          </span>
          <button
            type="button"
            className="ub-ghost-btn"
            aria-label={`${theme === 'dark' ? '라이트' : '다크'} 테마로 전환`}
            onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
          >
            <span>{theme === 'dark' ? '☼' : '☾'}</span>
            <span>{theme === 'dark' ? '다크' : '라이트'}</span>
          </button>
          <button
            type="button"
            className="ub-primary-pill"
            onClick={() => setView(view === 'Attack Scan' ? 'New Scan' : 'Attack Scan')}
          >
            {view === 'Attack Scan' ? '패시브 스캔' : '공격 스캔 시작'}
          </button>
        </div>
      </header>

      <div className="ub-body">
        <aside className={`ub-sidebar ${sidebarOpen ? '' : 'is-collapsed'}`} aria-label="스캐너 워크스페이스">
          <div className="ub-sidebar-head">
            <div className="ub-sidebar-title-group">
              <h2>스캔 워크스페이스</h2>
              <p>패시브 감사와 액티브 프로브를 한 곳에서 탐색해보세요.</p>
            </div>
          </div>

          <div className="ub-sidebar-section">
            <div className="ub-section-label">
              <span>스캐너 메뉴</span>
              <span className="ub-badge-count">4</span>
            </div>
            <div className="ub-filter-list">
              {(
                [
                  ['New Scan', '⌕', '새 스캔', 'Passive'],
                  ['Attack Scan', '⚔', '공격 스캔', '19 Probes'],
                  ['History', '◷', '스캔 기록', 'SQLite'],
                  ['Explorer', '▦', '분석 탐색기', '8 Tabs'],
                ] as const
              ).map(([key, icon, label, tag]) => (
                <button
                  key={key}
                  type="button"
                  className={`ub-check-row ${view === key ? 'is-checked' : ''}`}
                  onClick={() => setView(key)}
                >
                  <span className={`ub-nav-badge ${view === key ? 'is-checked' : ''}`} aria-hidden="true">{icon}</span>
                  <span className="ub-check-label">{label}</span>
                  <span className="ub-check-count">{tag}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="ub-sidebar-widget">
            <div className="ub-widget-title">
              <span aria-hidden="true">⚡</span>
              <strong>현재 작업 상태</strong>
            </div>
            {activeJob ? (
              <div className="ub-job-mini">
                <div className="ub-job-mini-row">
                  <span>상태</span>
                  <strong>{activeJob.active ? '진행 중' : activeJob.status}</strong>
                </div>
                <div className="ub-job-mini-row">
                  <span>수집 페이지</span>
                  <strong>{activeJob.pagesCrawled} / {activeJob.maxPages}</strong>
                </div>
                <p className="ub-job-mini-url mono">{activeJob.targetUrl}</p>
              </div>
            ) : (
              <p className="ub-widget-empty">{viewDescriptions[view]}</p>
            )}
          </div>

          <div className="ub-sidebar-footer-card">
            <strong>로컬 전용 보안 분석</strong>
            <p>모든 스캔 세션과 리포트 데이터는 외부 전송 없이 이 PC의 <code>site-scanner.db</code>에만 저장돼요.</p>
          </div>
        </aside>

        <main className="ub-main">
          <div className="ub-content">
            <div className="ub-page-bar">
              <span className="ub-breadcrumb">SiteScanner / <strong>{viewLabels[view]}</strong></span>
              <span className="ub-page-desc">{viewDescriptions[view]}</span>
            </div>
            {view === 'New Scan' && (
              <NewScanView
                activeJob={activeJob}
                events={events}
                eventError={streamError}
                onStarted={handleStarted}
                onStop={handleStop}
                onOpenExplorer={handleExplore}
              />
            )}
            {view === 'Attack Scan' && <AttackScanView key={attackTargetId || 'attack'} initialAttackId={attackTargetId || undefined} />}
            {view === 'History' && <HistoryView refreshToken={historyVersion} onResume={handleResume} onExplore={handleExplore} onOpenAttack={handleOpenAttack} />}
            {view === 'Explorer' && <ExplorerView key={selectedScanId ?? 'no-scan'} scanId={selectedScanId} />}
          </div>
        </main>
      </div>
    </div>
  );
}
