'use client';
// Stripe's payment fields inside ollo's own checkout page. The fields are Stripe's (iframes), so card
// details go from the browser to Stripe and never reach ollo. Stripe.js must come from js.stripe.com
// itself (card security rules); it is loaded only when the form is shown.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { account, type PaidPlan } from './account';

/** The parts of Stripe's checkout session the page shows. */
export type PayView = {
  id: string;
  total: { total: { amount: string; minorUnitsAmount: number } };
  discountAmounts?: { amount: string; promotionCode?: string; displayName?: string }[] | null;
};
type Outcome = { type: 'success'; session: PayView } | { type: 'error'; error: { message?: string } };
type Actions = {
  getSession(): PayView;
  confirm(o: { redirect: 'if_required' }): Promise<Outcome>;
  applyPromotionCode(code: string): Promise<Outcome>;
  removePromotionCode(): Promise<Outcome>;
};
type Element = { mount(el: HTMLElement): void; destroy(): void; on(e: 'ready' | 'loaderror', f: () => void): void };
type CheckoutSdk = {
  changeAppearance?(o: object): void;
  createPaymentElement(o?: object): Element;
  on(e: 'change', f: (s: PayView) => void): void;
  loadActions(): Promise<{ type: 'success'; actions: Actions } | { type: 'error'; error: { message?: string } }>;
};
type StripeJs = { initCheckoutElementsSdk(o: object): CheckoutSdk };
type Factory = (key: string) => StripeJs;

/** Same release as the server's checkout call (CHECKOUT_VERSION in worker/billing.ts). */
const SCRIPT = 'https://js.stripe.com/endive/stripe.js';
const factory = () => (window as unknown as { Stripe?: Factory }).Stripe;
let loading: Promise<Factory> | null = null;
let made: { key: string; stripe: StripeJs } | null = null;

/** Starts fetching Stripe.js; safe to call any number of times. */
function script(): Promise<Factory> {
  loading ??= new Promise<Factory>((resolve, reject) => {
    const done = () => {
      const f = factory();
      if (f) resolve(f);
      else reject(new Error('Stripe.js did not start'));
    };
    if (factory()) return done();
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.onload = done;
    s.onerror = () => (s.remove(), reject(new Error('Stripe.js did not load')));
    document.head.appendChild(s);
  }).catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

async function loadStripe(key: string): Promise<StripeJs> {
  const create = await script();
  if (made?.key !== key) made = { key, stripe: create(key) };
  return made.stripe;
}

/** ollo's colours and shapes (app/tokens.css) for the fields Stripe draws. */
function look(host: HTMLElement) {
  const css = getComputedStyle(host);
  const t = (name: string) => css.getPropertyValue(`--${name}`).trim();
  return {
    theme: 'stripe',
    variables: {
      fontFamily: 'Figtree, system-ui, sans-serif',
      fontSizeBase: '14px',
      colorPrimary: t('color-brand-primary'),
      colorBackground: t('color-bg-surface'),
      colorText: t('color-text-primary'),
      colorTextSecondary: t('color-text-secondary'),
      colorTextPlaceholder: t('color-text-tertiary'),
      colorDanger: t('color-status-error'),
      borderRadius: t('radius-md'),
      gridRowSpacing: '16px',
      gridColumnSpacing: '16px',
    },
    rules: {
      '.Label': { fontSize: '13px', fontWeight: '500', color: t('color-text-primary'), marginBottom: '6px' },
      '.Input': { border: `1px solid ${t('color-border-default')}`, boxShadow: 'none', padding: '11px 12px' },
      '.Input:focus': { borderColor: t('color-border-focus'), boxShadow: `0 0 0 3px ${t('color-effect-focus-ring')}` },
      '.Input--invalid': { borderColor: t('color-status-error'), boxShadow: 'none' },
      '.Tab': { border: `1px solid ${t('color-border-default')}`, boxShadow: 'none' },
      '.Tab--selected': { borderColor: t('color-border-focus'), boxShadow: `0 0 0 1px ${t('color-border-focus')}` },
    },
  };
}

// One checkout is started at a time: each start closes the account's earlier open one, so two at once
// could close each other.
let starting: Promise<unknown> = Promise.resolve();
function startInTurn(plan: PaidPlan, wanted: () => boolean) {
  const mine = starting.then(() => (wanted() ? account.startPayment(plan) : null));
  starting = mine.catch(() => null);
  return mine;
}

export type PayForm = {
  host: RefObject<HTMLDivElement | null>;
  state: 'loading' | 'ready' | 'failed';
  /** Why it failed, in words for the page. */
  problem: string | null;
  /** What Stripe will charge; null until it has loaded. */
  view: PayView | null;
  retry: () => void;
  /** An error message, or null when paid (the id of the finished checkout is in `paid`). */
  pay: () => Promise<{ paid: string } | { error: string }>;
  promo: (code: string | null) => Promise<string | null>;
};

/** The payment form for a plan. Starts over when the plan changes. */
export function usePayForm(enabled: boolean, plan: PaidPlan): PayForm {
  const host = useRef<HTMLDivElement>(null);
  const actions = useRef<Actions | null>(null);
  const [state, setState] = useState<PayForm['state']>('loading');
  const [problem, setProblem] = useState<string | null>(null);
  const [view, setView] = useState<PayView | null>(null);
  const [attempt, setAttempt] = useState(0);
  const started = useRef(false);
  // Stripe's script comes down while the account loads and the checkout starts, not after them.
  useEffect(() => void script().catch(() => {}), []);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    let element: Element | null = null;
    let recolour: MutationObserver | null = null;
    actions.current = null;
    setState('loading');
    setProblem(null);
    setView(null);
    const fail = (why: string) => {
      if (!live) return;
      setProblem(why);
      setState('failed');
    };
    // The first checkout starts at once; after that a short wait, so switching plans back and forth starts one, not five.
    const wait = started.current ? 300 : 0;
    const timer = setTimeout(async () => {
      started.current = true;
      const start = await startInTurn(plan, () => live);
      if (!live || !start) return;
      if ('error' in start) return fail(start.error);
      try {
        const stripe = await loadStripe(start.publishableKey);
        if (!live || !host.current) return;
        const checkout = stripe.initCheckoutElementsSdk({
          clientSecret: start.clientSecret,
          elementsOptions: {
            appearance: look(host.current),
            fonts: [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&display=swap' }],
          },
        });
        checkout.on('change', (s) => live && setView(s));
        // light and dark can switch while the form is open (useTheme in lib/hooks.ts)
        recolour = new MutationObserver(() => host.current && checkout.changeAppearance?.(look(host.current)));
        recolour.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        element = checkout.createPaymentElement({ layout: 'tabs' });
        element.on('ready', () => live && setState('ready'));
        element.on('loaderror', () => fail('The payment form didn’t load. Try again.'));
        element.mount(host.current);
        const loaded = await checkout.loadActions();
        if (!live) return;
        if (loaded.type === 'error') return fail(loaded.error.message || 'The payment form didn’t load. Try again.');
        actions.current = loaded.actions;
        setView(loaded.actions.getSession());
      } catch {
        fail('The payment form didn’t load. Check your connection, or turn off a blocker for this page, then try again.');
      }
    }, wait);
    return () => {
      live = false;
      clearTimeout(timer);
      actions.current = null;
      recolour?.disconnect();
      element?.destroy();
    };
  }, [enabled, plan, attempt]);

  return {
    host,
    state,
    problem,
    view,
    retry: () => setAttempt((n) => n + 1),
    async pay() {
      if (!actions.current) return { error: 'The payment form is still loading. Try again in a moment.' };
      try {
        const r = await actions.current.confirm({ redirect: 'if_required' });
        return r.type === 'success' ? { paid: r.session.id } : { error: r.error.message || 'The payment didn’t go through. Try again or use another card.' };
      } catch {
        return { error: 'The payment didn’t go through. Check your connection and try again.' };
      }
    },
    async promo(code) {
      if (!actions.current) return 'The payment form is still loading. Try again in a moment.';
      try {
        const r = code === null ? await actions.current.removePromotionCode() : await actions.current.applyPromotionCode(code);
        if (r.type === 'error') return r.error.message || 'That code can’t be used here.';
        setView(r.session);
        return null;
      } catch {
        return 'That code can’t be used here.';
      }
    },
  };
}
