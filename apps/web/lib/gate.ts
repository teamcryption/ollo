'use client';
// What a visitor may take from the library (the server decides what it sends; this decides what
// the buttons do):
//   everyone          copy and download the free assets (Light / Regular / Bold icons, the free
//                     animated icons, the illustrations marked Free), with no account
//   Pro / Lifetime    everything their plan opens; buying a plan is what needs an account
// A locked asset is one the API sent as a raster preview (isPreviewSvg).
import type { Account } from './account';

export type GateAsk = { what: string };

const listeners = new Set<(a: GateAsk) => void>();
export function onGate(f: (a: GateAsk) => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}

export const isPaidPlan = (a: Account | null) => !!a && (a.plan === 'pro' || a.plan === 'lifetime');

/** True when the action may go ahead; a locked asset shows the Pro dialog and returns false. */
export function allow(locked: boolean, what: string): boolean {
  if (!locked) return true;
  listeners.forEach((f) => f({ what }));
  return false;
}
