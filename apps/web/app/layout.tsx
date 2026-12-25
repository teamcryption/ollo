import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Figtree, JetBrains_Mono } from 'next/font/google';
import './tokens.css';
import './globals.css';
import './modal.css';
import './subscribe.css';
import './account.css';
import './landing.css';
import './motion.css';
import './landing-phone.css';

const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', display: 'swap' });
const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

// The card a shared link shows. public/share.png is made by tools/share/make.mjs. The Worker adds each
// data page's own og:title, og:description and og:url (worker/pages.ts); the picture is the same everywhere.
const SHARE = { url: 'https://ollolibrary.com/share.png', width: 1200, height: 630, alt: 'ollo: hand-drawn icons and isometric illustrations' };
export const metadata: Metadata = {
  metadataBase: new URL('https://ollolibrary.com'),
  title: 'ollo · Icons & Illustrations',
  description: 'Original icons and illustrations, static and animated. Copy SVG in one click.',
  openGraph: { siteName: 'ollo', type: 'website', images: [SHARE] },
  twitter: { card: 'summary_large_image', images: [SHARE] },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#141416' },
  ],
};

// Sets data-theme before first paint: ?theme= in the URL, else the saved choice, else the OS setting.
// Also hides the landing's batch bar for 7 days after it was closed (BAR_HIDE_KEY in components/Landing.tsx).
// Only the product (library, account) can be dark; the landing page and other pages are always light.
const themeScript = `try{var t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('ollo-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var p=location.pathname,h=location.hash;if(!(/^\\/(icons|illustrations|account|connect-figma)(\\/|$)/.test(p)||/^#\\/?(icons|illustrations|account|connect-figma)?(\\/|$|\\?)/.test(h)&&!/^#\\/?home/.test(h)))t='light';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}try{if(Date.now()-(+localStorage.getItem('ollo-bar-closed')||0)<6048e5)document.documentElement.dataset.barHidden=''}catch(e){}`;
// After a deploy, a page opened earlier may ask for script files that no longer exist (ChunkLoadError).
// Reload once to pick up the new build; the timestamp guard stops a reload loop if something else is wrong.
const reloadOnStaleScript = `(function(){function stale(e){var s=e&&e.target,r=e&&e.reason,m=String(e&&(e.message||r&&(r.name+' '+r.message)||r||''));var gone=s&&s.tagName==='SCRIPT'&&s.src&&s.src.indexOf('/_next/static/')>-1;if(!gone&&!/ChunkLoadError|Loading chunk|Failed to load chunk/.test(m))return;try{var k='ollo-reloaded',t=+sessionStorage.getItem(k)||0;if(Date.now()-t<30000)return;sessionStorage.setItem(k,String(Date.now()))}catch(_){}location.reload()}addEventListener('error',stale,true);addEventListener('unhandledrejection',stale)})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${figtree.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: reloadOnStaleScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
