/**
 * OpenCamClaw API client.
 * Handles all REST calls to the server.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/api/v1${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${body}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// --- Types ---

export type CameraProtocol = 'onvif' | 'rtsp' | 'rtmp' | 'usb';
export type CameraStatus = 'offline' | 'online' | 'streaming' | 'recording' | 'error';
export type StreamStatus = 'stopped' | 'starting' | 'running' | 'error';

export interface Camera {
  id: string;
  name: string;
  protocol: CameraProtocol;
  url: string | null;
  device_path: string | null;
  username: string | null;
  onvif_host: string | null;
  onvif_port: number;
  status: CameraStatus;
  stream_status: StreamStatus;
  resolution: string | null;
  fps: number | null;
  codec: string | null;
  tags: string[];
  created_at: string;
  last_seen: string | null;
  error_message: string | null;
}

export interface CameraCreate {
  name: string;
  protocol: CameraProtocol;
  url?: string;
  device_path?: string;
  username?: string;
  password?: string;
  onvif_host?: string;
  onvif_port?: number;
  tags?: string[];
}

export interface CameraUpdate {
  name?: string;
  url?: string;
  username?: string;
  password?: string;
  tags?: string[];
}

export interface DiscoveredCamera {
  protocol: CameraProtocol;
  name: string;
  host: string;
  port: number;
  url: string | null;
  device_path: string | null;
  manufacturer: string | null;
  model: string | null;
  hardware_id: string | null;
  already_added: boolean;
}

export interface StreamInfo {
  camera_id: string;
  hls_url: string;
  started_at: string;
  pid: number | null;
  status: StreamStatus;
}

export interface Recording {
  id: string;
  camera_id: string;
  camera_name: string;
  file_path: string;
  file_size_bytes: number;
  duration_seconds: number;
  started_at: string;
  ended_at: string | null;
  format: string;
}

export interface ServerStatus {
  version: string;
  uptime_seconds: number;
  cameras_total: number;
  cameras_streaming: number;
  cameras_recording: number;
  platform: string;
  ffmpeg_available: boolean;
}

export interface CameraEvent {
  id: string;
  type: string;
  severity: 'info' | 'warning' | 'error';
  timestamp: string;
  camera_id: string | null;
  camera_name: string | null;
  data: Record<string, unknown>;
  message: string;
}

// --- Camera API ---

export const cameras = {
  list: () => apiFetch<Camera[]>('/cameras'),
  get: (id: string) => apiFetch<Camera>(`/cameras/${id}`),
  create: (data: CameraCreate) =>
    apiFetch<Camera>('/cameras', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: CameraUpdate) =>
    apiFetch<Camera>(`/cameras/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: string) =>
    apiFetch<void>(`/cameras/${id}`, { method: 'DELETE' }),
  startStream: (id: string, record = true) =>
    apiFetch<StreamInfo>(`/cameras/${id}/start?record=${record}`, { method: 'POST' }),
  stopStream: (id: string) =>
    apiFetch<{ stopped: boolean }>(`/cameras/${id}/stop`, { method: 'POST' }),
};

// --- Discovery API ---

export const discovery = {
  all: (rtspScan = false) =>
    apiFetch<DiscoveredCamera[]>(`/discovery/all?rtsp_scan=${rtspScan}`),
  onvif: () => apiFetch<DiscoveredCamera[]>('/discovery/onvif'),
  rtsp: (subnets?: string) =>
    apiFetch<DiscoveredCamera[]>(`/discovery/rtsp${subnets ? `?subnets=${subnets}` : ''}`),
  usb: () => apiFetch<DiscoveredCamera[]>('/discovery/usb'),
  rtmpStatus: () => apiFetch<{ running: boolean; port: number; ingest_url: string; active_streams: string[] }>('/discovery/rtmp/status'),
  rtmpStart: () => apiFetch<{ status: string }>('/discovery/rtmp/start', { method: 'POST' }),
  rtmpStop: () => apiFetch<{ status: string }>('/discovery/rtmp/stop', { method: 'POST' }),
};

// --- Recordings API ---

export const recordings = {
  list: (cameraId?: string, limit = 50) => {
    const params = new URLSearchParams();
    if (cameraId) params.set('camera_id', cameraId);
    params.set('limit', String(limit));
    return apiFetch<Recording[]>(`/recordings?${params}`);
  },
  downloadUrl: (id: string) => `${API_BASE}/api/v1/recordings/${id}/download`,
};

// --- Events API ---

export const events = {
  list: (opts?: { limit?: number; camera_id?: string; types?: string; since?: string }) => {
    const params = new URLSearchParams();
    if (opts?.limit) params.set('limit', String(opts.limit));
    if (opts?.camera_id) params.set('camera_id', opts.camera_id);
    if (opts?.types) params.set('types', opts.types);
    if (opts?.since) params.set('since', opts.since);
    return apiFetch<CameraEvent[]>(`/events?${params}`);
  },
  types: () => apiFetch<{ types: { value: string; name: string }[] }>('/events/types'),
  stats: () => apiFetch<{ total_events_emitted: number; active_subscribers: number }>('/events/stats'),
};

// --- Server Status ---

export const server = {
  status: () => apiFetch<ServerStatus>('/status'),
};

// --- HLS URL helper ---

export function hlsUrl(cameraId: string): string {
  return `${API_BASE}/api/v1/streams/${cameraId}/live.m3u8`;
}
