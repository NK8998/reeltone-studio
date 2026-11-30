import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import '@/styles/tokens.css';
import '@/styles/globals.css';
import '@/styles/workspace.css';
import '@/styles/editors.css';

export const metadata: Metadata = {
  title: { default: 'ReelTone Studio', template: '%s | ReelTone Studio' },
  description: 'The editorial and media workspace for ReelTone Stream.',
  robots: { index: false, follow: false },
  icons: {
    icon: [
      '/brand/favicon.ico',
      { url: '/brand/favicon-16x16.png', sizes: '16x16' },
      { url: '/brand/favicon-32x32.png', sizes: '32x32' },
      { url: '/brand/android-chrome-192x192.png', sizes: '192x192' },
      { url: '/brand/android-chrome-512x512.png', sizes: '512x512' },
    ],
    apple: '/brand/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
