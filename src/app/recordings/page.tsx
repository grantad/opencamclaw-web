'use client';

import { useEffect, useState } from 'react';
import { recordings as recApi, cameras as camerasApi, type Recording, type Camera } from '@/lib/api';
import { cn, formatDuration, formatBytes, timeAgo } from '@/lib/utils';
import { Film, Download, Calendar, HardDrive, Clock, Filter } from 'lucide-react';

export default function RecordingsPage() {
  const [recs, setRecs] = useState<Recording[]>([]);
  const [cams, setCams] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(true);
  const [cameraFilter, setCameraFilter] = useState<string>('');

  useEffect(() => {
    async function load() {
      try {
        const [r, c] = await Promise.all([
          recApi.list(cameraFilter || undefined, 100),
          camerasApi.list(),
        ]);
        setRecs(r);
        setCams(c);
      } catch {
        // server unreachable
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [cameraFilter]);

  const totalSize = recs.reduce((sum, r) => sum + r.file_size_bytes, 0);
  const totalDuration = recs.reduce((sum, r) => sum + r.duration_seconds, 0);

  return (
    <div className="p-4 lg:p-6 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Recordings
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {recs.length} recording{recs.length !== 1 ? 's' : ''}
          {totalSize > 0 && ` · ${formatBytes(totalSize)}`}
          {totalDuration > 0 && ` · ${formatDuration(totalDuration)} total`}
        </p>
      </div>

      {/* Camera filter */}
      <div className="flex items-center gap-2">
        <Filter className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
        <select
          value={cameraFilter}
          onChange={(e) => setCameraFilter(e.target.value)}
          className="input py-1.5 text-xs max-w-[200px]"
        >
          <option value="">All cameras</option>
          {cams.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        </div>
      )}

      {/* Recording list */}
      {!loading && recs.length > 0 && (
        <div className="space-y-2">
          {recs.map((rec, i) => (
            <div
              key={rec.id}
              className="card p-4 flex items-center justify-between gap-4 animate-slide-up"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-status-recording/10 shrink-0">
                  <Film className="w-4 h-4 text-status-recording" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate"
                    style={{ color: 'var(--text-primary)' }}>
                    {rec.camera_name}
                  </p>
                  <div className="flex items-center gap-3 mt-1 text-xs"
                    style={{ color: 'var(--text-muted)' }}>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(rec.started_at).toLocaleDateString()} {new Date(rec.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDuration(rec.duration_seconds)}
                    </span>
                    <span className="flex items-center gap-1">
                      <HardDrive className="w-3 h-3" />
                      {formatBytes(rec.file_size_bytes)}
                    </span>
                  </div>
                </div>
              </div>
              <a
                href={recApi.downloadUrl(rec.id)}
                download
                className="btn-secondary py-1.5 px-3 text-xs shrink-0"
              >
                <Download className="w-3 h-3" />
                <span className="hidden sm:inline">Download</span>
              </a>
            </div>
          ))}
        </div>
      )}

      {!loading && recs.length === 0 && (
        <div className="text-center py-16">
          <Film className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            No recordings yet. Start streaming a camera with recording enabled.
          </p>
        </div>
      )}
    </div>
  );
}
