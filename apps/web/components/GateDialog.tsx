'use client';
// Offers Pro when a copy or download of a locked asset is refused by lib/gate.ts (free assets need
// no account). Signed out, it also lets someone with a plan sign in. Rendered once by the Library shell.
import { useEffect, useRef, useState } from 'react';
import { onGate, type GateAsk } from '@/lib/gate';
import { useAccount, useCheckoutOpen } from '@/lib/account';
import { UiIcon } from './ui-icons';

export function GateDialog({ navigate }: { navigate: (to: string) => void }) {
  const [ask, setAsk] = useState<GateAsk | null>(null);
  const acct = useAccount();
  const open = useCheckoutOpen();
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
  return (
    <div className="scrim gate-scrim" onClick={close}>
      <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title" tabIndex={-1} ref={box} onClick={(e) => e.stopPropagation()}>
        <span className="gate-mark is-pro" aria-hidden="true">
          <UiIcon name="lock" size={22} />
        </span>
        <h2 id="gate-title">This one is in Pro</h2>
        <p>
          {`Fill and Duotone icons, every animated icon and the full illustration set come with Pro and Lifetime.${open !== false ? '' : ' Pro opens soon: join the list and we’ll email you.'}`}
        </p>
        <div className="gate-actions">
          <button className="btn btn-primary btn-md" onClick={() => to('/pricing')}>
            See plans
          </button>
          {acct ? (
            <button className="btn btn-outline btn-md" onClick={close}>
              Not now
            </button>
          ) : (
            <button className="btn btn-outline btn-md" onClick={() => to('/signin')}>
              Sign in
            </button>
          )}
        </div>
        <button className="icon-btn icon-btn-sm gate-close" aria-label="Close" onClick={close}>
          <UiIcon name="close" size={18} />
        </button>
      </div>
    </div>
  );
}
