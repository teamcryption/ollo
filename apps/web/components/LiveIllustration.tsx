'use client';
// One live (Hairline) illustration, in any style and theme, running animated, interactive or on scroll.
// Used by the grid tiles, the download popup and the landing page.
//   `still`   shown until the figure is drawn (and if it can't be), so a tile is never empty
//   `locked`  the visitor's plan doesn't include it: a recorded video plays instead of the figure
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { liveStyle, mountLive, type LiveMode, type LiveStyle } from '@/lib/hairline';
import { THEME_INK, type IllTheme } from '@/lib/illustration';
import { API, STATIC_DATA } from '@/lib/data';

export function LiveIllustration({
  name,
  mode,
  style,
  theme,
  colour,
  fill,
  ground,
  root,
  tags = true,
  still,
  locked = false,
}: {
  name: string;
  mode: LiveMode;
  style: LiveStyle;
  theme: IllTheme;
  colour: string | null;
  /** strength of the faces, 0–1 */
  fill?: number;
  /** the card behind the drawing (default: the theme's) */
  ground?: string | null;
  /** scroll box for scroll mode (default: the window) */
  root?: HTMLElement | null;
  tags?: boolean;
  still?: ReactNode;
  locked?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [read, setRead] = useState('rest');
  const [drawn, setDrawn] = useState(false);
  // the API sent no figure: this visitor's plan doesn't open it
  const [missing, setMissing] = useState(false);
  const film = locked || missing;
  useEffect(() => {
    setDrawn(false);
    if (film) return;
    let undo: (() => void) | null = null, gone = false;
    mountLive(ref.current!, name, mode, setRead, root).then(
      (u) => {
        if (gone) return u?.();
        if (!u) return setMissing(true);
        undo = u;
        setDrawn(true);
      },
      () => {}, // the still stays
    );
    return () => { gone = true; undo?.(); };
  }, [name, mode, root, film]);
  return (
    <span className="ill-live" style={liveStyle(style, theme, colour, fill, ground)}>
      {tags && <span className="ill-tag kind">{film || mode === 'animated' ? 'ANIMATED' : mode === 'interactive' ? 'LIVE' : 'SCROLL'}</span>}
      {tags && !film && <span className="ill-tag read" aria-live="polite">{read}</span>}
      {still && <span className={`ill-live-still${drawn ? ' is-off' : ''}`}>{still}</span>}
      {film ? (
        <Film name={name} style={style} theme={theme} colour={colour} onPlay={() => setDrawn(true)} />
      ) : (
        <div ref={ref} data-hairline-theme={theme} />
      )}
    </span>
  );
}

/** The recorded lap of a figure (tools/previews): black on white, tinted here to any colour and theme. */
function Film({ name, style, theme, colour, onPlay }: { name: string; style: LiveStyle; theme: IllTheme; colour: string | null; onPlay: () => void }) {
  const [on, setOn] = useState(false);
  const [calm, setCalm] = useState(true);
  useEffect(() => setCalm(matchMedia('(prefers-reduced-motion: reduce)').matches), []);
  if (calm || STATIC_DATA) return null;
  return (
    <span className={`ill-film is-${theme}${on ? ' is-on' : ''}`} aria-hidden="true">
      <video
        key={`${style}/${name}`}
        src={`${API}/v1/hairline/preview/${style}/${name}.mp4`}
        autoPlay
        loop
        muted
        playsInline
        disablePictureInPicture
        onPlaying={() => {
          if (on) return;
          setOn(true);
          onPlay();
        }}
      />
      <i style={{ background: colour ?? THEME_INK[theme] }} />
    </span>
  );
}
