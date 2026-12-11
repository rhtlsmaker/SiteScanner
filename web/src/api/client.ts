import type {
  ActiveJobInfo,
  ApiErrorResponse,
  AttackDetailResponse,
  AttackJobInfo,
  AttackProgressEvent,
  AttackStartRequest,
  ResumeScanRequest,
  ScanDetailResponse,
  ScanListResponse,
  ScanProgressEvent,
  StartScanRequest,
} from '../../../src/types/ui.js';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as Partial<ApiErrorResponse>;
      if (typeof body.error === 'string' && body.error.length > 0) message = body.error;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function fetchScans(): Promise<ScanListResponse> {
  return requestJson<ScanListResponse>('/api/scans');
}

export function startScan(req: StartScanRequest): Promise<ActiveJobInfo> {
  return requestJson<ActiveJobInfo>('/api/scans', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

export function fetchScanDetail(scanId: string): Promise<ScanDetailResponse> {
  return requestJson<ScanDetailResponse>(`/api/scans/${encodeURIComponent(scanId)}`);
}

export async function cancelScan(scanId: string): Promise<void> {
  const response = await fetch(`/api/scans/${encodeURIComponent(scanId)}/cancel`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });
  if (response.ok) return;

  let message = `Request failed (${response.status})`;
  try {
    const body = (await response.json()) as Partial<ApiErrorResponse>;
    if (typeof body.error === 'string' && body.error.length > 0) message = body.error;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  throw new Error(message);
}

export function resumeScan(scanId: string, req?: ResumeScanRequest): Promise<ActiveJobInfo> {
  return requestJson<ActiveJobInfo>(`/api/scans/${encodeURIComponent(scanId)}/resume`, {
    method: 'POST',
    body: JSON.stringify(req ?? {}),
  });
}

export function openScanEvents(
  scanId: string,
  onEvent: (event: ScanProgressEvent) => void,
  onError?: () => void,
): () => void {
  const source = new EventSource(`/api/scans/${encodeURIComponent(scanId)}/events`);
  source.onmessage = (message) => {
    try {
      onEvent(JSON.parse(message.data) as ScanProgressEvent);
    } catch {
      onError?.();
    }
  };
  source.onerror = () => onError?.();
  return () => source.close();
}

export function getReportDownloadUrl(
  scanId: string,
  format: 'json' | 'md' | 'html' | 'sarif' | 'csv',
): string {
  return `/api/scans/${encodeURIComponent(scanId)}/report?format=${format}`;
}

export function startAttack(req: AttackStartRequest): Promise<AttackJobInfo> {
  return requestJson<AttackJobInfo>('/api/attacks', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

export function fetchAttackDetail(attackId: string): Promise<AttackDetailResponse> {
  return requestJson<AttackDetailResponse>(`/api/attacks/${encodeURIComponent(attackId)}`);
}

export function fetchAttacks(): Promise<{ attacks: AttackJobInfo[] }> {
  return requestJson<{ attacks: AttackJobInfo[] }>('/api/attacks');
}

export async function cancelAttack(attackId: string): Promise<void> {
  await requestJson<AttackJobInfo>(`/api/attacks/${encodeURIComponent(attackId)}/cancel`, {
    method: 'POST',
  });
}

export function openAttackEvents(
  attackId: string,
  onEvent: (event: AttackProgressEvent) => void,
  onError?: () => void,
): () => void {
  const source = new EventSource(`/api/attacks/${encodeURIComponent(attackId)}/events`);
  source.onmessage = (message) => {
    try {
      onEvent(JSON.parse(message.data) as AttackProgressEvent);
    } catch {
      onError?.();
    }
  };
  source.onerror = () => onError?.();
  return () => source.close();
}

export function getAttackReportDownloadUrl(
  attackId: string,
  format: 'json' | 'md' | 'html',
): string {
  return `/api/attacks/${encodeURIComponent(attackId)}/report?format=${format}`;
}
