'use client';
// Asks for a free account (signed out) or for Pro (a locked asset) when a copy or download is
// refused by lib/gate.ts. Rendered once by the Library shell.
import { useEffect, useRef, useState } from 'react';
import { onGate, type GateAsk } from '@/lib/gate';
import { CHECKOUT_OPEN } from '@/lib/account';
import { UiIcon } from './ui-icons';

export function GateDialog({ navigate }: { navigate: (to: string) => void }) {
  const [ask, setAsk] = useState<GateAsk | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => onGate(setAsk), []);
  useEffect(() => {
    if (!ask) return;
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setAsk(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ask]);
  if (!ask) return null;
  const close = () => setAsk(null);
  const to = (path: string) => (close(), navigate(path));
  const account = ask.need === 'account';
  return (
    <div className="scrim gate-scrim" onClick={close}>
      <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title" tabIndex={-1} ref={box} onClick={(e) => e.stopPropagation()}>
        <span className={`gate-mark${account ? '' : ' is-pro'}`} aria-hidden="true">
          <UiIcon name={account ? 'user' : 'lock'} size={22} />
        </span>
        <h2 id="gate-title">{account ? 'Create a free account to download' : 'This one is in Pro'}</h2>
        <p>
          {account
            ? `Browsing is open to everyone. To ${ask.what}, sign up free: every icon in Light and Regular and the free illustrations are yours to copy and download.`
            : `Bold, Fill, Duotone, animated exports and the full illustration set come with Pro and Lifetime. ${CHECKOUT_OPEN ? '' : 'Pro opens soon: join the list and get the launch price.'}`}
        </p>
        <div className="gate-actions">
          {account ? (
            <>
              <button className="btn btn-primary btn-md" onClick={() => to('/signup')}>
                Sign up free
              </button>
              <button className="btn btn-outline btn-md" onClick={() => to('/signin')}>
                Sign in
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-primary btn-md" onClick={() => to('/pricing')}>
                See plans
              </button>
              <button className="btn btn-outline btn-md" onClick={close}>
                Not now
              </button>
            </>
          )}
        </div>
        <button className="icon-btn icon-btn-sm gate-close" aria-label="Close" onClick={close}>
          <UiIcon name="close" size={18} />
        </button>
      </div>
    </div>
  );
}
