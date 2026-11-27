import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

/**
 * THE OUTERMOST LAYOUT — the typefaces, and nothing else. The public pages
 * get their header and footer from src/app/(site)/layout.tsx; the staff pages
 * get theirs from src/app/office/layout.tsx.
 *
 * TYPEFACES, all self-hosted (the files are in src/app/fonts), so no
 * visitor's browser asks a third party for anything and the build depends on
 * nobody else being up:
 *   IBM Plex Sans   everything a visitor reads or presses. Precise, with an
 *                   unmistakable 1 / l / I and 0 / O, and easy at 18px.
 *   IBM Plex Mono   codes read character by character: voucher codes,
 *                   references, the radio channel.
 *   Newsreader      page titles and band headings only, never below 1.5rem.
 */
const plexSans = localFont({
  src: './fonts/ibm-plex-sans-latin-wght-normal.woff2',
  // Variable font: the whole 400–700 range from one 45 KB file.
  weight: '100 700',
  display: 'swap',
  variable: '--font-sans',
  // Keeps layout stable while the font loads, so nothing jumps (CLS).
  adjustFontFallback: 'Arial',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
});

const plexMono = localFont({
  src: [
    { path: './fonts/ibm-plex-mono-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/ibm-plex-mono-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-mono',
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
});

const display = localFont({
  src: [
    { path: './fonts/newsreader-latin-display-normal.woff2', weight: '560', style: 'normal' },
    { path: './fonts/newsreader-latin-display-italic.woff2', weight: '470', style: 'italic' },
  ],
  display: 'swap',
  variable: '--font-display',
  adjustFontFallback: 'Times New Roman',
  fallback: ['Georgia', 'Times New Roman', 'serif'],
});

export const metadata: Metadata = {
  title: {
    default: 'Derbyshire & Lancashire Gliding Club',
    template: '%s · Derbyshire & Lancashire Gliding Club',
  },
  description: 'Gliding at Camphill in the Peak District since 1935. Fly a glider with an instructor, learn to fly, or visit with your own.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Never block zoom — WCAG 1.4.4.
  maximumScale: 5,
  themeColor: '#0C2D49',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${plexSans.variable} ${plexMono.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
