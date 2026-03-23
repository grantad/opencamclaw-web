'use client';

import { useState } from 'react';
import { discovery, cameras as camerasApi, type DiscoveredCamera, type CameraCreate } from '@/lib/api';
import { cn, protocolLabel } from '@/lib/utils';
import {
  Search, Wifi, Usb, Radio, Loader2, Plus, Check, RefreshCw,
  Antenna, Monitor,
} from 'lucide-react';

type ScanMethod = 'all' | 'onvif' | 'rtsp' | 'usb';

export default function DiscoveryPage() {
  const [results, setResults] = useState<DiscoveredCamera[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanMethod, setScanMethod] = useState<ScanMethod>('all');
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [addingId, setAddingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scan = async () => {
    setScanning(true);
    setError(null);
    setResults([]);
    try {
      let data: DiscoveredCamera[];
      switch (scanMethod) {
        case 'onvif': data = await discovery.onvif(); break;
        case 'rtsp': data = await discovery.rtsp(); break;
        case 'usb': data = await discovery.usb(); break;
        default: data = await discovery.all(scanMethod === 'all');
      }
      setResults(data);
    } catch (e: any) {
      setError(e.message || 'Scan failed');
    } finally {
      setScanning(false);
    }
  };

  const addCamera = async (cam: DiscoveredCamera) => {
    const key = cam.hardware_id || cam.url || cam.device_path || cam.host;
    setAddingId(key);
    try {
      const payload: CameraCreate = {
        name: cam.name,
        protocol: cam.protocol,
        url: cam.url ?? undefined,
        device_path: cam.device_path ?? undefined,
        onvif_host: cam.protocol === 'onvif' ? cam.host : undefined,
        onvif_port: cam.port,
      };
      await camerasApi.create(payload);
      setAddedIds((prev) => new Set(prev).add(key!));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setAddingId(null);
    }
  };

  const METHODS: { id: ScanMethod; label: string; icon: typeof Wifi; desc: string }[] = [
    { id: 'all', label: 'Full Scan', icon: RefreshCw, desc: 'ONVIF + USB' },
    { id: 'onvif', label: 'ONVIF', icon: Wifi, desc: 'WS-Discovery' },
    { id: 'rtsp', label: 'RTSP', icon: Antenna, desc: 'Port scan' },
    { id: 'usb', label: 'USB', icon: Usb, desc: 'Local devices' },
  ];

  return (
    <div className="p-4 lg:p-6 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Discovery
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
          Scan your network for cameras and add them to OpenCamClaw.
        </p>
      </div>

      {/* Scan Method Selector */}
      <div className="flex flex-wrap gap-2">
        {METHODS.map(({ id, label, icon: Icon, desc }) => (
          <button
            key={id}
            onClick={() => setScanMethod(id)}
            className={cn(
              'card flex items-center gap-2.5 px-4 py-2.5 cursor-pointer transition-all',
              scanMethod === id
                ? 'ring-2 ring-accent/50 border-accent/30'
                : 'hover:border-accent/20',
            )}
          >
            <Icon className={cn('w-4 h-4', scanMethod === id ? 'text-accent' : '')}
              style={scanMethod !== id ? { color: 'var(--text-muted)' } : undefined}
            />
            <div className="text-left">
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</p>
              <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Scan Button */}
      <button onClick={scan} disabled={scanning} className="btn-primary">
        {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        {scanning ? 'Scanning...' : 'Start Scan'}
      </button>

      {error && (
        <div className="card border-status-error/30 bg-status-error/5 p-3 text-sm text-status-error">
          {error}
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div>
          <h2 className="text-sm font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>
            Found {results.length} camera{results.length !== 1 ? 's' : ''}
          </h2>
          <div className="space-y-2">
            {results.map((cam, i) => {
              const key = cam.hardware_id || cam.url || cam.device_path || cam.host;
              const added = cam.already_added || addedIds.has(key!);
              const adding = addingId === key;

              return (
                <div
                  key={`${key}-${i}`}
                  className="card p-4 flex items-center justify-between gap-4 animate-slide-up"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="badge bg-accent/10 text-accent text-[10px]">
                        {protocolLabel(cam.protocol)}
                      </span>
                      <h3 className="text-sm font-medium truncate"
                        style={{ color: 'var(--text-primary)' }}>
                        {cam.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-xs"
                      style={{ color: 'var(--text-muted)' }}>
                      <span>{cam.host}:{cam.port}</span>
                      {cam.manufacturer && <span>{cam.manufacturer}</span>}
                      {cam.model && <span>{cam.model}</span>}
                      {cam.url && (
                        <span className="truncate max-w-[200px] font-mono text-[10px]">{cam.url}</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => addCamera(cam)}
                    disabled={added || adding}
                    className={cn(
                      'btn shrink-0 text-xs py-1.5 px-3',
                      added
                        ? 'bg-status-live/10 text-status-live cursor-default'
                        : 'btn-primary',
                    )}
                  >
                    {added ? (
                      <><Check className="w-3 h-3" /> Added</>
                    ) : adding ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <><Plus className="w-3 h-3" /> Add</>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!scanning && results.length === 0 && (
        <div className="text-center py-16">
          <Monitor className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Select a scan method and click &ldquo;Start Scan&rdquo; to discover cameras on your network.
          </p>
        </div>
      )}
    </div>
  );
}
