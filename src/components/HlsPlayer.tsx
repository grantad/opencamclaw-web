'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface HlsPlayerProps {
  src: string;
  muted?: boolean;
  className?: string;
  poster?: string;
  onError?: (msg: string) => void;
}

export default function HlsPlayer({ src, muted = true, className, poster, onError }: HlsPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    let hls: any = null;
    setLoading(true);
    setError(null);

    async function init() {
      // Native HLS (Safari)
      if (video!.canPlayType('application/vnd.apple.mpegurl')) {
        video!.src = src;
        video!.addEventListener('loadeddata', () => setLoading(false));
        video!.play().catch(() => {});
        return;
      }

      // hls.js for other browsers
      const Hls = (await import('hls.js')).default;
      if (!Hls.isSupported()) {
        const msg = 'HLS not supported in this browser';
        setError(msg);
        onError?.(msg);
        return;
      }

      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 6,
      });

      hls.loadSource(src);
      hls.attachMedia(video!);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false);
        video!.play().catch(() => {});
      });

      hls.on(Hls.Events.ERROR, (_: any, data: any) => {
        if (data.fatal) {
          const msg = `Stream error: ${data.type}`;
          setError(msg);
          onError?.(msg);
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            setTimeout(() => hls?.startLoad(), 3000);
          } else {
            hls?.destroy();
          }
        }
      });
    }

    init();

    return () => {
      hls?.destroy();
    };
  }, [src, onError]);

  return (
    <div className={cn('relative bg-surface-900 overflow-hidden', className)}>
      <video
        ref={videoRef}
        muted={muted}
        playsInline
        autoPlay
        poster={poster}
        className="w-full h-full object-cover"
      />
      {loading && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-900/80">
          <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-900/90">
          <p className="text-sm text-status-error/80">{error}</p>
        </div>
      )}
    </div>
  );
}
