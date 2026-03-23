'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  cameras as camerasApi, recordings as recApi, hlsUrl,
  type Camera, type Recording, type CameraUpdate,
} from '@/lib/api';
import { useEvents } from '@/hooks/useEvents';
import { cn, timeAgo, protocolLabel, formatDuration, formatBytes } from '@/lib/utils';
import HlsPlayer from '@/components/HlsPlayer';
import {
  ArrowLeft, Play, Square, Trash2, Save, Activity, Film,
  Settings, Radio, AlertCircle, Pencil, X, Clock, Tag,
} from 'lucide-react';

export default function CameraDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [camera, setCamera] = useState<Camera | null>(null);
  const [recs, setRecs] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'stream' | 'events' | 'recordings' | 'settings'>('stream');

  const { events: cameraEvents } = useEvents({ cameraId: id, maxEvents: 50 });

  const load = async () => {
    try {
      const [cam, recordings] = await Promise.all([
        camerasApi.get(id),
        recApi.list(id, 20),
      ]);
      setCamera(cam);
      setRecs(recordings);
      setEditName(cam.name);
      setEditUrl(cam.url || '');
    } catch {
      // not found
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  // Auto-refresh camera status
  useEffect(() => {
    const iv = setInterval(async () => {
      try {
        const cam = await camerasApi.get(id);
        setCamera(cam);
      } catch {}
    }, 4000);
    return () => clearInterval(iv);
  }, [id]);

  const startStream = async () => {
    await camerasApi.startStream(id);
    load();
  };

  const stopStream = async () => {
    await camerasApi.stopStream(id);
    load();
  };

  const saveChanges = async () => {
    setSaving(true);
    try {
      const update: CameraUpdate = {};
      if (editName !== camera?.name) update.name = editName;
      if (editUrl !== (camera?.url || '')) update.url = editUrl || undefined;
      await camerasApi.update(id, update);
      setEditing(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const deleteCamera = async () => {
    if (!confirm(`Delete camera "${camera?.name}"? This cannot be undone.`)) return;
    await camerasApi.delete(id);
    router.push('/');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      </div>
    );
  }

  if (!camera) {
    return (
      <div className="p-6 text-center">
        <p style={{ color: 'var(--text-muted)' }}>Camera not found.</p>
        <button onClick={() => router.push('/')} className="btn-secondary mt-4">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
      </div>
    );
  }

  const isStreaming = camera.stream_status === 'running';
  const isError = camera.status === 'error';

  const TABS = [
    { id: 'stream' as const, label: 'Stream', icon: Radio },
    { id: 'events' as const, label: 'Events', icon: Activity, count: cameraEvents.length },
    { id: 'recordings' as const, label: 'Recordings', icon: Film, count: recs.length },
    { id: 'settings' as const, label: 'Settings', icon: Settings },
  ];

  return (
    <div className="p-4 lg:p-6 space-y-6 animate-fade-in">
      {/* Back + Header */}
      <div className="flex items-start justify-between">
        <div>
          <button onClick={() => router.push('/')}
            className="flex items-center gap-1 text-xs mb-2 hover:underline"
            style={{ color: 'var(--text-muted)' }}>
            <ArrowLeft className="w-3 h-3" /> Back to Live
          </button>
          <div className="flex items-center gap-3">
            {editing ? (
              <input value={editName} onChange={(e) => setEditName(e.target.value)}
                className="input text-xl font-semibold py-1 px-2 max-w-xs" autoFocus />
            ) : (
              <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                {camera.name}
              </h1>
            )}
            {!editing && (
              <button onClick={() => setEditing(true)}
                className="p-1 rounded hover:bg-[var(--bg-card-hover)]"
                style={{ color: 'var(--text-muted)' }}>
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            <span className={cn('badge text-[10px]',
              isStreaming ? 'badge-live' : isError ? 'badge-error' : 'badge-offline')}>
              {isStreaming && <span className="live-dot" />}
              {camera.status}
            </span>
            <span className="badge bg-accent/10 text-accent text-[10px]">
              {protocolLabel(camera.protocol)}
            </span>
            {camera.resolution && (
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {camera.resolution}
              </span>
            )}
            {camera.last_seen && (
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                · seen {timeAgo(camera.last_seen)}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {editing && (
            <>
              <button onClick={() => setEditing(false)} className="btn-secondary py-1.5 text-xs">
                <X className="w-3 h-3" /> Cancel
              </button>
              <button onClick={saveChanges} disabled={saving} className="btn-primary py-1.5 text-xs">
                <Save className="w-3 h-3" /> Save
              </button>
            </>
          )}
          {!editing && (
            isStreaming ? (
              <button onClick={stopStream} className="btn-danger py-1.5 text-xs">
                <Square className="w-3 h-3" /> Stop
              </button>
            ) : (
              <button onClick={startStream} disabled={isError} className="btn-primary py-1.5 text-xs">
                <Play className="w-3 h-3" /> Start Stream
              </button>
            )
          )}
        </div>
      </div>

      {/* Error Banner */}
      {isError && camera.error_message && (
        <div className="card border-status-error/30 bg-status-error/5 p-3 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-status-error shrink-0 mt-0.5" />
          <p className="text-sm text-status-error">{camera.error_message}</p>
        </div>
      )}

      {/* Video Player */}
      {isStreaming && (
        <div className="video-tile max-h-[55vh]" style={{ aspectRatio: '16/9' }}>
          <HlsPlayer src={hlsUrl(camera.id)} className="w-full h-full" />
          <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/60 rounded-full px-2.5 py-1">
            <span className="rec-dot" />
            <span className="text-[10px] font-medium text-white uppercase">Live</span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
        {TABS.map(({ id: tabId, label, icon: Icon, count }) => (
          <button
            key={tabId}
            onClick={() => setTab(tabId)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 transition-colors -mb-px',
              tab === tabId
                ? 'border-accent text-accent'
                : 'border-transparent hover:border-accent/20',
            )}
            style={tab !== tabId ? { color: 'var(--text-muted)' } : undefined}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
            {count !== undefined && count > 0 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent/10 text-accent">
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'stream' && (
        <div className="card p-4 space-y-3">
          <h3 className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            Stream Details
          </h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <InfoRow label="Protocol" value={protocolLabel(camera.protocol)} />
            <InfoRow label="Status" value={camera.status} />
            <InfoRow label="Stream URL" value={camera.url || '—'} mono />
            {camera.device_path && <InfoRow label="Device" value={camera.device_path} mono />}
            <InfoRow label="Resolution" value={camera.resolution || 'Unknown'} />
            <InfoRow label="FPS" value={camera.fps ? String(camera.fps) : 'Unknown'} />
            <InfoRow label="Codec" value={camera.codec || 'Unknown'} />
            <InfoRow label="Created" value={new Date(camera.created_at).toLocaleString()} />
          </div>
          {camera.tags.length > 0 && (
            <div className="flex items-center gap-2 pt-2">
              <Tag className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
              {camera.tags.map((t) => (
                <span key={t} className="badge bg-accent/10 text-accent text-[10px]">{t}</span>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'events' && (
        <div className="space-y-1">
          {cameraEvents.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
              No events for this camera yet.
            </p>
          ) : (
            cameraEvents.map((evt) => (
              <div key={evt.id} className="flex items-start gap-3 px-3 py-2 rounded-lg hover:bg-[var(--bg-card-hover)]">
                <div className={cn('p-1 rounded mt-0.5',
                  evt.severity === 'error' ? 'bg-status-error/10' :
                  evt.severity === 'warning' ? 'bg-status-warning/10' : 'bg-accent/10')}>
                  <Activity className={cn('w-3 h-3',
                    evt.severity === 'error' ? 'text-status-error' :
                    evt.severity === 'warning' ? 'text-status-warning' : 'text-accent')} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm" style={{ color: 'var(--text-primary)' }}>{evt.message}</p>
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{timeAgo(evt.timestamp)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'recordings' && (
        <div className="space-y-2">
          {recs.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
              No recordings for this camera.
            </p>
          ) : (
            recs.map((rec) => (
              <div key={rec.id} className="card p-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <Film className="w-4 h-4 text-status-recording" />
                  <span style={{ color: 'var(--text-primary)' }}>
                    {new Date(rec.started_at).toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <Clock className="w-3 h-3" /> {formatDuration(rec.duration_seconds)}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {formatBytes(rec.file_size_bytes)}
                  </span>
                </div>
                <a href={recApi.downloadUrl(rec.id)} download className="btn-secondary py-1 px-2 text-xs">
                  Download
                </a>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div className="space-y-4">
          <div className="card p-4 space-y-4">
            <h3 className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              Camera Configuration
            </h3>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                Stream URL
              </label>
              <input value={editUrl} onChange={(e) => setEditUrl(e.target.value)} className="input text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                Name
              </label>
              <input value={editName} onChange={(e) => setEditName(e.target.value)} className="input text-sm" />
            </div>
            <div className="flex gap-2">
              <button onClick={saveChanges} disabled={saving} className="btn-primary text-sm">
                <Save className="w-3.5 h-3.5" /> Save Changes
              </button>
            </div>
          </div>

          {/* Danger zone */}
          <div className="card border-status-error/20 p-4">
            <h3 className="text-sm font-medium text-status-error mb-2">Danger Zone</h3>
            <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
              Permanently remove this camera and all its data.
            </p>
            <button onClick={deleteCamera} className="btn-danger text-xs">
              <Trash2 className="w-3 h-3" /> Delete Camera
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider mb-0.5"
        style={{ color: 'var(--text-muted)' }}>{label}</p>
      <p className={cn('text-sm truncate', mono && 'font-mono text-xs')}
        style={{ color: 'var(--text-primary)' }}>{value}</p>
    </div>
  );
}
