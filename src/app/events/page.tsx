'use client';

import { useState } from 'react';
import { useEvents } from '@/hooks/useEvents';
import { cn, timeAgo } from '@/lib/utils';
import {
  Activity, Wifi, WifiOff, Trash2, Filter, AlertTriangle,
  Info, AlertCircle, Radio, Camera, Play, Square, Search,
} from 'lucide-react';

const SEVERITY_CONFIG = {
  info: { icon: Info, color: 'text-accent', bg: 'bg-accent/10' },
  warning: { icon: AlertTriangle, color: 'text-status-warning', bg: 'bg-status-warning/10' },
  error: { icon: AlertCircle, color: 'text-status-error', bg: 'bg-status-error/10' },
};

const TYPE_ICONS: Record<string, typeof Camera> = {
  'camera.added': Camera,
  'camera.removed': Camera,
  'camera.updated': Camera,
  'camera.online': Radio,
  'camera.offline': WifiOff,
  'camera.error': AlertCircle,
  'stream.starting': Play,
  'stream.started': Play,
  'stream.stopped': Square,
  'stream.error': AlertCircle,
  'discovery.started': Search,
  'discovery.complete': Search,
};

export default function EventsPage() {
  const { events, connected, clearEvents } = useEvents({ maxEvents: 300 });
  const [filter, setFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string | null>(null);

  const filtered = events.filter((e) => {
    if (severityFilter && e.severity !== severityFilter) return false;
    if (filter) {
      const q = filter.toLowerCase();
      return (
        e.message.toLowerCase().includes(q) ||
        e.type.toLowerCase().includes(q) ||
        (e.camera_name?.toLowerCase().includes(q) ?? false)
      );
    }
    return true;
  });

  return (
    <div className="p-4 lg:p-6 space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            Events
          </h1>
          <div className="flex items-center gap-2 mt-0.5">
            {connected
              ? <span className="flex items-center gap-1.5 text-xs text-status-live"><span className="live-dot" /> Live</span>
              : <span className="flex items-center gap-1.5 text-xs text-status-error"><WifiOff className="w-3 h-3" /> Disconnected</span>
            }
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              · {events.length} events
            </span>
          </div>
        </div>
        <button onClick={clearEvents} className="btn-secondary text-xs py-1.5">
          <Trash2 className="w-3 h-3" /> Clear
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-xs">
          <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5"
            style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Filter events..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="input pl-8 py-1.5 text-xs"
          />
        </div>
        <div className="flex gap-1">
          {(['info', 'warning', 'error'] as const).map((sev) => {
            const { icon: Icon, color } = SEVERITY_CONFIG[sev];
            const active = severityFilter === sev;
            return (
              <button
                key={sev}
                onClick={() => setSeverityFilter(active ? null : sev)}
                className={cn(
                  'p-1.5 rounded-md transition-colors',
                  active ? 'bg-[var(--bg-card)]' : 'hover:bg-[var(--bg-card-hover)]',
                )}
                title={sev}
              >
                <Icon className={cn('w-3.5 h-3.5', active ? color : '')}
                  style={!active ? { color: 'var(--text-muted)' } : undefined} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Event Stream */}
      <div className="space-y-1">
        {filtered.map((evt, i) => {
          const { icon: SevIcon, color: sevColor, bg: sevBg } = SEVERITY_CONFIG[evt.severity] || SEVERITY_CONFIG.info;
          const TypeIcon = TYPE_ICONS[evt.type] || Activity;

          return (
            <div
              key={evt.id}
              className={cn(
                'flex items-start gap-3 px-3 py-2.5 rounded-lg transition-colors hover:bg-[var(--bg-card-hover)]',
                i === 0 && 'animate-slide-in-right',
              )}
            >
              <div className={cn('p-1.5 rounded-md shrink-0 mt-0.5', sevBg)}>
                <TypeIcon className={cn('w-3 h-3', sevColor)} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm" style={{ color: 'var(--text-primary)' }}>
                  {evt.message}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] font-mono"
                    style={{ color: 'var(--text-muted)' }}>
                    {evt.type}
                  </span>
                  {evt.camera_name && (
                    <span className="text-[10px]"
                      style={{ color: 'var(--text-muted)' }}>
                      · {evt.camera_name}
                    </span>
                  )}
                </div>
              </div>
              <span className="text-[10px] shrink-0 pt-0.5"
                style={{ color: 'var(--text-muted)' }}>
                {timeAgo(evt.timestamp)}
              </span>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <Activity className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {events.length === 0
              ? 'No events yet. Events will appear here in real-time.'
              : 'No events match your filter.'}
          </p>
        </div>
      )}
    </div>
  );
}
