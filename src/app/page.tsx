'use client';

import { useEffect, useState } from 'react';
import { cameras as camerasApi, hlsUrl, type Camera } from '@/lib/api';
import { cn, timeAgo, protocolLabel } from '@/lib/utils';
import HlsPlayer from '@/components/HlsPlayer';
import Link from 'next/link';
import { Play, Square, LayoutGrid, Maximize2, Radio, AlertCircle } from 'lucide-react';

export default function LivePage() {
  const [cams, setCams] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(true);
  const [cols, setCols] = useState(2);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchCameras = async () => {
    try {
      const data = await camerasApi.list();
      setCams(data);
    } catch {
      // server unreachable
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCameras();
    const iv = setInterval(fetchCameras, 5000);
    return () => clearInterval(iv);
  }, []);

  const startStream = async (id: string) => {
    try {
      await camerasApi.startStream(id);
      fetchCameras();
    } catch (e: any) {
      console.error(e);
    }
  };

  const stopStream = async (id: string) => {
    try {
      await camerasApi.stopStream(id);
      fetchCameras();
    } catch (e: any) {
      console.error(e);
    }
  };

  const streaming = cams.filter((c) => c.stream_status === 'running');
  const idle = cams.filter((c) => c.stream_status !== 'running');

  return (
    <div className="p-4 lg:p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            Live View
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {streaming.length} streaming · {cams.length} total cameras
          </p>
        </div>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              onClick={() => setCols(n)}
              className={cn(
                'p-1.5 rounded-md transition-colors',
                cols === n ? 'bg-accent/15 text-accent' : 'hover:bg-[var(--bg-card-hover)]',
              )}
              style={cols !== n ? { color: 'var(--text-muted)' } : undefined}
              title={`${n} column${n > 1 ? 's' : ''}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        </div>
      )}

      {/* Expanded single view */}
      {expandedId && (
        <div className="animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              {cams.find((c) => c.id === expandedId)?.name}
            </h2>
            <button onClick={() => setExpandedId(null)} className="btn-secondary text-xs py-1 px-2.5">
              Back to grid
            </button>
          </div>
          <div className="video-tile max-h-[70vh]" style={{ aspectRatio: '16/9' }}>
            <HlsPlayer src={hlsUrl(expandedId)} className="w-full h-full" />
          </div>
        </div>
      )}

      {/* Camera Grid */}
      {!expandedId && (
        <>
          {streaming.length > 0 && (
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
            >
              {streaming.map((cam) => (
                <CameraTile
                  key={cam.id}
                  camera={cam}
                  onStop={() => stopStream(cam.id)}
                  onExpand={() => setExpandedId(cam.id)}
                />
              ))}
            </div>
          )}

          {/* Idle cameras */}
          {idle.length > 0 && (
            <div>
              <h2 className="text-sm font-medium mb-3" style={{ color: 'var(--text-muted)' }}>
                Idle Cameras
              </h2>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {idle.map((cam) => (
                  <IdleCameraCard
                    key={cam.id}
                    camera={cam}
                    onStart={() => startStream(cam.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {!loading && cams.length === 0 && (
            <div className="text-center py-20">
              <Radio className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No cameras registered.</p>
              <Link href="/discovery" className="btn-primary mt-4 inline-flex">
                Discover cameras
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CameraTile({ camera, onStop, onExpand }: {
  camera: Camera;
  onStop: () => void;
  onExpand: () => void;
}) {
  return (
    <div className="video-tile group animate-slide-up">
      <HlsPlayer src={hlsUrl(camera.id)} className="w-full h-full" />
      {/* Overlay */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3 pt-8">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="live-dot" />
              <span className="text-xs font-medium text-white/90 uppercase tracking-wide">Live</span>
            </div>
            <Link href={`/cameras/${camera.id}`} className="text-sm font-medium text-white hover:underline">
              {camera.name}
            </Link>
            <p className="text-xs text-white/50 mt-0.5">{protocolLabel(camera.protocol)}</p>
          </div>
          <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={onExpand} className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white transition">
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={onStop} className="p-1.5 rounded-md bg-status-error/80 hover:bg-status-error text-white transition">
              <Square className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function IdleCameraCard({ camera, onStart }: { camera: Camera; onStart: () => void }) {
  const isError = camera.status === 'error';
  return (
    <div className="card p-3 flex items-center justify-between gap-3 animate-slide-up">
      <div className="min-w-0">
        <Link
          href={`/cameras/${camera.id}`}
          className="text-sm font-medium truncate block hover:underline"
          style={{ color: 'var(--text-primary)' }}
        >
          {camera.name}
        </Link>
        <div className="flex items-center gap-2 mt-1">
          <span className={cn(
            'badge text-[10px]',
            isError ? 'badge-error' : camera.status === 'online' ? 'badge-live' : 'badge-offline',
          )}>
            {isError && <AlertCircle className="w-2.5 h-2.5" />}
            {camera.status}
          </span>
          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {protocolLabel(camera.protocol)}
          </span>
        </div>
        {isError && camera.error_message && (
          <p className="text-[10px] text-status-error/70 mt-1 truncate">{camera.error_message}</p>
        )}
      </div>
      <button
        onClick={onStart}
        disabled={isError}
        className={cn('btn-primary py-1.5 px-3 text-xs shrink-0', isError && 'opacity-40 cursor-not-allowed')}
      >
        <Play className="w-3 h-3" />
        <span className="hidden sm:inline">Start</span>
      </button>
    </div>
  );
}
