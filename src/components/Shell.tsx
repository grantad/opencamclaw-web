'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useTheme } from '@/lib/theme';
import { useEvents } from '@/hooks/useEvents';
import {
  LayoutGrid, Search, Activity, Film, Settings, Sun, Moon, Monitor,
  Wifi, WifiOff, Camera,
} from 'lucide-react';

const NAV = [
  { href: '/', label: 'Live', icon: LayoutGrid },
  { href: '/discovery', label: 'Discovery', icon: Search },
  { href: '/events', label: 'Events', icon: Activity },
  { href: '/recordings', label: 'Recordings', icon: Film },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { theme, setTheme, resolved } = useTheme();
  const { connected } = useEvents({ maxEvents: 1 });

  const cycleTheme = () => {
    const next: Record<string, 'light' | 'dark' | 'system'> = {
      system: 'light',
      light: 'dark',
      dark: 'system',
    };
    setTheme(next[theme]);
  };

  const ThemeIcon = theme === 'system' ? Monitor : resolved === 'dark' ? Moon : Sun;

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="flex flex-col w-16 lg:w-56 shrink-0 border-r"
        style={{ background: 'var(--bg-secondary)' }}>
        {/* Logo */}
        <div className="flex items-center gap-3 h-14 px-3 lg:px-4 border-b">
          <div className="w-8 h-8 rounded-lg bg-accent/15 flex items-center justify-center">
            <Camera className="w-4 h-4 text-accent" />
          </div>
          <span className="hidden lg:block font-semibold text-sm tracking-tight"
            style={{ color: 'var(--text-primary)' }}>
            OpenCamClaw
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 space-y-0.5 px-2">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? path === '/' : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors',
                  active
                    ? 'bg-accent/10 text-accent'
                    : 'hover:bg-[var(--bg-card-hover)]',
                )}
                style={active ? undefined : { color: 'var(--text-secondary)' }}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" />
                <span className="hidden lg:block">{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom controls */}
        <div className="border-t px-2 py-3 space-y-1">
          {/* Connection status */}
          <div className="flex items-center gap-2 px-2.5 py-1.5 text-xs"
            style={{ color: 'var(--text-muted)' }}>
            {connected
              ? <><Wifi className="w-3.5 h-3.5 text-status-live" /><span className="hidden lg:block">Connected</span></>
              : <><WifiOff className="w-3.5 h-3.5 text-status-error" /><span className="hidden lg:block">Disconnected</span></>
            }
          </div>

          {/* Theme toggle */}
          <button
            onClick={cycleTheme}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs w-full hover:bg-[var(--bg-card-hover)] transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            <ThemeIcon className="w-3.5 h-3.5" />
            <span className="hidden lg:block capitalize">{theme}</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
