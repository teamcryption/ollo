'use client';
// What a visitor may take from the library (the server decides what it sends; this decides what
// the buttons do):
//   signed out        browse everything; copying or downloading asks for a free account
//   Free              copy and download the free assets (Light / Regular icons, free illustrations)
//   Pro / Lifetime    everything their plan opens
// A locked asset is one the API sent as a raster preview (isPreviewSvg).
import { getAccount, type Account } from './account';

export type GateNeed = 'account' | 'pro';
export type GateAsk = { need: GateNeed; what: string };

const listeners = new Set<(a: GateAsk) => void>();
export function onGate(f: (a: GateAsk) => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}

export const isPaidPlan = (a: Account | null) => !!a && (a.plan === 'pro' || a.plan === 'lifetime');

/** True when the action may go ahead; otherwise asks for an account or for Pro, and returns false. */
export function allow(locked: boolean, what: string): boolean {
  const a = getAccount();
  const need: GateNeed | null = !a || !a.verified ? 'account' : locked ? 'pro' : null;
  if (!need) return true;
  listeners.forEach((f) => f({ need, what }));
  return false;
}
