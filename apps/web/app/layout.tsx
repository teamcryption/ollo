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

export const metadata: Metadata = {
  title: 'ollo · Icons & Illustrations',
  description: 'Original icons and illustrations, static and animated. Copy SVG in one click.',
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
// Only the product (library, account) can be dark; the landing page and other pages are always light.
const themeScript = `try{var t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('ollo-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var p=location.pathname,h=location.hash;if(!(/^\\/(icons|illustrations|account)(\\/|$)/.test(p)||/^#\\/?(icons|illustrations|account)?(\\/|$|\\?)/.test(h)&&!/^#\\/?home/.test(h)))t='light';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${figtree.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
