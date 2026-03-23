import type { Metadata } from 'next';
import { ThemeProvider } from '@/lib/theme';
import Shell from '@/components/Shell';
import './globals.css';

export const metadata: Metadata = {
  title: 'OpenCamClaw',
  description: 'Multi-protocol camera management',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{
          __html: `try{const t=localStorage.getItem('occ-theme');const d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}`
        }} />
      </head>
      <body
        className="font-sans antialiased"
        style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
      >
        <ThemeProvider>
          <Shell>{children}</Shell>
        </ThemeProvider>
      </body>
    </html>
  );
}
