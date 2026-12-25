'use client';
// "Figma plugin · Coming soon" (Figma 412:14739 light, 412:14854 dark): where every plugin link on
// the site goes until the plugin is approved. The drawings are the frame's own exports, with their
// colours tied to the theme. One 6 s loop (app/account.css): the
// cursor drags the scene onto the canvas, its lines draw, the parcels drop in, the size tag pops.
import type { ReactNode } from 'react';
import { Logo } from './Logo';
import { UiIcon } from './ui-icons';

const HEART = 'M12 19C11.6 19 4 14.8 4 9.6C4 7.3 5.8 5.5 8.1 5.5C9.7 5.5 11.1 6.4 12 7.7C12.9 6.4 14.3 5.5 15.9 5.5C18.2 5.5 20 7.3 20 9.6C20 14.8 12.4 19 12 19Z';
const GLINT = 'M7 9.2C7.2 8.5 7.7 8 8.4 7.8';
const HEART_FILL =
  'M15.9004 5.5C18.2001 5.5002 19.9998 7.29993 20 9.59961C20 14.7996 12.4 19 12 19C11.6 19 4 14.7996 4 9.59961C4.0002 7.29993 5.79993 5.5002 8.09961 5.5C9.69961 5.5 11.1 6.4002 12 7.7002C12.9 6.4002 14.3004 5.5 15.9004 5.5ZM8.22168 7.1748C7.3058 7.43648 6.63673 8.10564 6.375 9.02148C6.27654 9.36656 6.47624 9.72657 6.82129 9.8252C7.16646 9.92382 7.52638 9.7231 7.625 9.37793C7.76337 8.89432 8.09448 8.56312 8.57812 8.4248C8.92327 8.32616 9.12401 7.96625 9.02539 7.62109C8.92671 7.27614 8.5667 7.07639 8.22168 7.1748Z';
const BELL =
  'M8.66667 20.6667V14.6667C8.66667 10.6133 11.9467 7.33333 16 7.33333C20.0533 7.33333 23.3333 10.6133 23.3333 14.6667V20.6667L24.8 22.4C25.3333 23.0667 24.9333 24 24 24H8C7.06667 24 6.66667 23.0667 7.2 22.4L8.66667 20.6667Z';
const CHAT =
  'M16 6C21.8933 6 26.6667 10.1733 26.6667 15.3333C26.6667 20.4933 21.8933 24.6667 16 24.6667C14.6667 24.6667 13.4667 24.4667 12.2667 24.0667L8.26667 25.7333C7.73333 25.9333 7.2 25.4667 7.33333 24.9333L8.26667 21.6C6.46667 19.9333 5.33333 17.7333 5.33333 15.3333C5.33333 10.1733 10.1067 6 16 6Z';
const MAIL =
  'M23.3333 7.33333C25.5467 7.33333 27.3333 9.12 27.3333 11.3333V20.6667C27.3333 22.88 25.5467 24.6667 23.3333 24.6667H8.66667C6.45333 24.6667 4.66667 22.88 4.66667 20.6667V11.3333C4.66667 9.12 6.45333 7.33333 8.66667 7.33333H23.3333ZM22.7005 12.1576C22.4191 11.7705 21.878 11.6848 21.4909 11.9661L17.0898 15.1654C16.46 15.611 15.54 15.611 14.9102 15.1654L10.5091 11.9661C10.122 11.6848 9.58095 11.7705 9.29948 12.1576C9.01816 12.5446 9.10386 13.0857 9.49089 13.3672L13.8906 16.5677L13.8958 16.5716C15.1305 17.4535 16.8695 17.4535 18.1042 16.5716L18.1094 16.5677L22.5091 13.3672C22.8961 13.0857 22.9818 12.5446 22.7005 12.1576Z';

/** One icon: stroked lines, an optional 25% duotone tone and an optional solid shape. */
const Glyph = ({ box, w = 1, tone, solid, lines = [] }: { box: 24 | 32; w?: number; tone?: string; solid?: string; lines?: string[] }) => (
  <svg width={box} height={box} viewBox={`0 0 ${box} ${box}`} fill="none" aria-hidden="true">
    {tone && <path d={tone} fill="currentColor" fillOpacity={0.25} />}
    {solid && <path d={solid} fill="currentColor" fillRule="evenodd" clipRule="evenodd" />}
    {lines.map((d) => (
      <path pathLength={1} key={d} d={d} stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    ))}
  </svg>
);

const STYLES: [string, ReactNode][] = [
  ['Light', <Glyph key="l" box={24} w={0.75} lines={[HEART, GLINT]} />],
  ['Regular', <Glyph key="r" box={24} lines={[HEART, GLINT]} />],
  ['Bold', <Glyph key="b" box={24} w={1.5} lines={[HEART, GLINT]} />],
  ['Duotone', <Glyph key="d" box={24} tone={HEART} lines={[HEART, GLINT]} />],
  ['Fill', <Glyph key="f" box={24} solid={HEART_FILL} />],
];

const W = 4 / 3; // a 1px line on the 24 grid, drawn at 32
const TILES: [string, ReactNode][] = [
  ['home', <Glyph key="h" box={32} w={W} lines={['M6.66667 14.1333C6.66667 13.2 7.06667 12.4 7.86667 11.8667L14.4 6.93333C15.3333 6.26667 16.6667 6.26667 17.6 6.93333L24.1333 11.8667C24.9333 12.4 25.3333 13.2 25.3333 14.1333V23.3333C25.3333 25.2 23.8667 26.6667 22 26.6667H10C8.13333 26.6667 6.66667 25.2 6.66667 23.3333V14.1333Z', 'M16 20.6667V23.3333']} />],
  ['bell', <Glyph key="b" box={32} w={W} tone={BELL} lines={[BELL, 'M14 26.9333H18', 'M16 4.66667V5.6']} />],
  ['mail', <Glyph key="m" box={32} solid={MAIL} />],
  ['calendar', <Glyph key="c" box={32} w={W} lines={['M9.33333 7.33333H22.6667C24.88 7.33333 26.6667 9.12 26.6667 11.3333V22.6667C26.6667 24.88 24.88 26.6667 22.6667 26.6667H9.33333C7.12 26.6667 5.33333 24.88 5.33333 22.6667V11.3333C5.33333 9.12 7.12 7.33333 9.33333 7.33333Z', 'M11.3333 4.66667V9.33333', 'M20.6667 4.66667V9.33333', 'M10.6667 14.6667H21.3333', 'M10.6667 20H14.6667']} />],
  ['search', <Glyph key="s" box={32} w={2} lines={['M14.6667 6.66667C19.08 6.66667 22.6667 10.2533 22.6667 14.6667C22.6667 19.08 19.08 22.6667 14.6667 22.6667C10.2533 22.6667 6.66667 19.08 6.66667 14.6667C6.66667 10.2533 10.2533 6.66667 14.6667 6.66667Z', 'M22.1333 22.1333L26 26', 'M11.0667 13.3333C11.4667 12.1333 12.4 11.2 13.6 10.8']} />],
  ['chat', <Glyph key="t" box={32} w={W} tone={CHAT} lines={[CHAT, 'M12 13.3333H20', 'M12 17.3333H16.6667']} />],
];

/** The Delivery scene on its 260 card; each group keeps the offset it has in the frame. */
const Delivery = () => (
  <svg className="soon-scene" width="260" height="260" viewBox="0 0 260 260" aria-hidden="true">
    <g transform="translate(31.4 76.78)">
      <path pathLength={1} d="M98.6 0.6L196.6 57.18L98.6 113.76L0.6 57.18L98.6 0.6Z" />
      <path pathLength={1} d="M196.6 66.232L98.6 122.822V113.762L196.6 57.182V66.232Z" />
      <path pathLength={1} d="M0.6 66.232L98.6 122.822V113.762L0.6 57.182V66.232Z" />
    </g>
    <g transform="translate(62.76 74.51)">
      <path pathLength={1} d="M39.8 0.6L79 23.23L39.8 45.87L0.6 23.23L39.8 0.6Z" />
      <path pathLength={1} d="M79 57.1828L39.8 79.8128V45.8628L79 23.2328V57.1828Z" />
      <path pathLength={1} d="M0.6 57.1828L39.8 79.8128V45.8628L0.6 23.2328V57.1828Z" />
      <path pathLength={1} className="is-line" d="M59.3999 11.9164L20.1999 34.5464V68.4964" />
    </g>
    <g transform="translate(76.49 59.8)">
      <g className="soon-drop">
        <path pathLength={1} d="M26.08 0.6L51.56 15.31L26.08 30.02L0.6 15.31L26.08 0.6Z" />
        <path pathLength={1} d="M51.56 37.9409L26.08 52.6509V30.0209L51.56 15.3109V37.9409Z" />
        <path pathLength={1} d="M0.6 37.9409L26.08 52.6509V30.0209L0.6 15.3109V37.9409Z" />
        <path pathLength={1} className="is-line" d="M38.82 7.95547L13.34 22.6655V45.2955" />
      </g>
    </g>
    <g transform="translate(141.15 94.87)">
      <g className="soon-slide">
        <path pathLength={1} d="M31.96 0.6L59.4 16.44L28.04 34.55L0.6 18.71L31.96 0.6Z" />
        <path pathLength={1} d="M59.3999 41.3433L28.0399 59.4433V34.5533L59.3999 16.4433V41.3433Z" />
        <path pathLength={1} d="M0.6 43.6064L28.04 59.4464V34.5464L0.6 18.7064V43.6064Z" />
        <path pathLength={1} className="is-line" d="M45.68 8.52139L14.32 26.6314" />
        <path pathLength={1} className="is-line" d="M43.7199 25.496V50.396" />
      </g>
    </g>
  </svg>
);

export function PluginComingSoon() {
  return (
    <div className="soon">
      <header className="soon-top">
        <a href="/" className="logo-link" aria-label="ollo home">
          <Logo />
        </a>
        <a className="btn btn-ghost btn-sm" href="/#faq">
          Help
        </a>
      </header>
      <main className="soon-main" id="main">
        <div className="soon-canvas" aria-hidden="true">
          <div className="soon-styles">
            {STYLES.map(([name, icon], i) => (
              <span key={name} style={{ ['--i' as string]: i }}>
                {icon}
                {name}
              </span>
            ))}
          </div>
          <div className="soon-pick">
            <span className="soon-ghost" />
            <span className="soon-name">Delivery</span>
            <Delivery />
            <i /><i /><i /><i />
            <span className="soon-tag is-size">260 × 260</span>
            <svg className="soon-cursor" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4.5 3.6L20 9.4C20.9 9.7 20.8 11 19.9 11.2L13.6 12.9C13.4326 12.9459 13.28 13.0346 13.1573 13.1573C13.0346 13.28 12.9459 13.4326 12.9 13.6L11.2 19.9C11 20.8 9.7 20.9 9.4 20L3.3 4.8C3 4 3.7 3.3 4.5 3.6Z" />
            </svg>
            <span className="soon-tag is-user">ollo</span>
          </div>
          <div className="soon-tiles">
            {TILES.map(([name, icon], i) => (
              <span key={name} className={`is-${name}`} style={{ ['--i' as string]: i }}>
                {icon}
              </span>
            ))}
          </div>
        </div>
        <div className="soon-body">
          <div className="soon-copy">
            <h1>Coming soon to Figma</h1>
            <p>We’re still building the ollo plugin. Soon you’ll drop icons in 5 styles and animated illustrations straight onto your canvas.</p>
          </div>
          <div className="soon-actions">
            <a className="btn btn-primary btn-lg" href="/icons">
              <UiIcon name="arrow-up-right" size={20} />
              Use ollo on the web
            </a>
            <small>Enjoy free icons and illustrations</small>
          </div>
        </div>
      </main>
    </div>
  );
}
