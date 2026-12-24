'use client';
// Sign in, sign up, onboarding, checkout and account screens, built from the approved Figma frames
// (file NqyRMhIekr7P5eCV0kvX4m, page "Website Screens", sections at x ≥ 7000) and the Design System
// board "03 Account & onboarding": Text Field, Checkbox, Divider/Or, OTP Box, Step Progress,
// Choice Card, Plan Card and Auth Showcase.
//
// Views are URL hashes (like #subscribe) so they also work on the published preview page and inside
// the Figma plugin. Account data comes from lib/account.ts (Better Auth on the ollo-web Worker + D1).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  account,
  firstName,
  initials,
  lifetimeCost,
  longDate,
  offPercent,
  onAuthNotice,
  PLAN_NAME,
  PRICE,
  SEAT_PRICE,
  SEATS,
  asSeats,
  billed,
  type Seats,
  proBatchesEnd,
  useAccount,
  useAuthReady,
  type PaidPlan,
  type Plan,
  checkoutIsTest,
  takeResume,
  useCheckoutOpen,
  rememberResume,
  type Role,
  type Use,
} from '@/lib/account';
import { PriceCards, type PlanAction } from './Pricing';
import { fmt, loadIcons, loadIllustrations, loadIllustrationTemplates, loadIndex, type IconStyle } from '@/lib/data';
import { IN_FIGMA, figmaOpen, figmaStartSignIn, figmaWaitForSignIn } from '@/lib/figma';
import { navigate, readRoute } from '@/lib/router';
import { illustrationSvg } from '@/lib/illustration';
import type { Theme } from '@/lib/hooks';
import { Logo } from './Logo';
import { PluginComingSoon } from './ComingSoon';
import { LibIcon, useLibraryIcons } from '@/lib/libraryIcons';
import { seatText } from '@/lib/plans';
import { usePayForm } from '@/lib/stripe';
import { UiIcon, type UiIconName } from './ui-icons';

import { isAccountView, type AccountView } from '@/lib/views';
export { ACCOUNT_VIEWS, isAccountView, type AccountView } from '@/lib/views';

/** Go to an account screen, the library or the landing page. */
export function go(view: AccountView | 'library' | 'home') {
  navigate(view === 'library' ? '/icons' : view === 'home' ? '/' : `/${view}`);
}
const hashParam = (k: string) => readRoute().params.get(k);

type Props = {
  view: AccountView;
  theme: Theme;
  iconCount: number;
  illustrationCount: number;
  onToast: (t: string) => void;
};

export function AccountScreens(p: Props) {
  const a = useAccount();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [p.view]);
  // Expired / other-browser email links (lib/account.ts) explain themselves with a toast.
  const toast = useRef(p.onToast);
  toast.current = p.onToast;
  useEffect(() => onAuthNotice((t) => toast.current(t)), []);
  if (IN_FIGMA && (p.view === 'signin' || p.view === 'signup')) return <PluginSignIn />;
  switch (p.view) {
    case 'signin':
      return <SignIn {...p} />;
    case 'signup':
      return <SignUp {...p} />;
    case 'verify':
      return <Verify {...p} email={a?.email} />;
    case 'forgot':
      return <Forgot {...p} />;
    case 'reset':
      return <Reset {...p} />;
    case 'welcome':
      return <Welcome {...p} />;
    case 'setup-role':
      return <SetupRole />;
    case 'setup-use':
      return <SetupUse />;
    case 'setup-plan':
      return <SetupPlan />;
    case 'checkout':
      return <Checkout {...p} />;
    case 'done':
      return <Done />;
    case 'connect-figma':
      return <FigmaPage {...p} />;
    case 'account':
      return <AccountBilling {...p} />;
  }
}

/* ------------------------------------------------------------------ DS pieces */

function Field({
  label,
  helper,
  error,
  ...input
}: { label: string; helper?: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`field${error ? ' is-error' : ''}`}>
      <span className="field-label">{label}</span>
      <input className="field-input" aria-invalid={!!error || undefined} {...input} />
      {(error || helper) && <span className="field-help">{error || helper}</span>}
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="checkbox">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="checkbox-box" aria-hidden="true">
        <UiIcon name="check" size={14} strokeWidth={2.25} />
      </span>
      {label}
    </label>
  );
}

const OrDivider = ({ label }: { label: string }) => (
  <div className="or-divider" role="separator">
    <span>{label}</span>
  </div>
);

function Steps({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="steps" aria-label={`Step ${step} of 3`}>
      <span className="steps-label">STEP {step} OF 3</span>
      <span className="steps-bars" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span key={i} className={i <= step ? 'is-done' : undefined} />
        ))}
      </span>
    </div>
  );
}

function ChoiceCard({
  title,
  desc,
  icon,
  selected,
  multi,
  onClick,
}: {
  title: string;
  desc: string;
  icon: ReactNode;
  selected: boolean;
  multi?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`choice${multi ? ' is-multi' : ''}`}
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={onClick}
    >
      <span className="choice-icon">{icon}</span>
      <span className="choice-text">
        <span className="choice-title">{title}</span>
        <span className="choice-desc">{desc}</span>
      </span>
      <span className="choice-mark" aria-hidden="true">
        {multi && selected && <UiIcon name="check" size={14} strokeWidth={2.25} />}
      </span>
    </button>
  );
}

export const GoogleMark = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
export const FigmaMark = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="-9.5 0 57 57" aria-hidden="true">
    <path d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z" fill="#1ABCFE" />
    <path d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z" fill="#0ACF83" />
    <path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z" fill="#FF7262" />
    <path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z" fill="#F24E1E" />
    <path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z" fill="#A259FF" />
  </svg>
);
const LockMark = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M6.5 10.5h11a2 2 0 0 1 2 2V18a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18v-5.5a2 2 0 0 1 2-2Z" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" />
  </svg>
);

const Tile = ({ children, brand }: { children: ReactNode; brand?: boolean }) => (
  <span className={`icon-chip${brand ? ' is-brand' : ''}`}>{children}</span>
);
const Ic = ({ name, size = 20 }: { name: UiIconName; size?: number }) => <UiIcon name={name} size={size} />;

/* ------------------------------------------------------------------ layouts */

function AuthShowcase({ theme, iconCount, illustrationCount }: Pick<Props, 'theme' | 'iconCount' | 'illustrationCount'>) {
  const cells: [string, IconStyle, string?][] = [
    ['home', 'regular'],
    ['bell', 'regular'],
    ['heart', 'regular', 'brand'],
    ['search', 'light'],
    ['user', 'regular'],
    ['mail', 'light'],
    ['lock', 'regular', 'copied'],
    ['folder', 'regular'],
    ['calendar', 'light'],
    ['chat', 'regular'],
    ['heart', 'light'],
    ['user', 'light'],
  ];
  const svgs = useLibraryIcons(cells.map(([n, s]) => [n, s]));
  const [ill, setIll] = useState('');
  useEffect(() => {
    let live = true;
    loadIllustrations().then(async (list) => {
      // only Free content before sign-up: a free illustration in its free Stroke type
      const item = list.find((i) => i.f);
      if (!item) return;
      await loadIllustrationTemplates([item.n], ['stroke']);
      if (live) setIll(illustrationSvg(item, { type: 'stroke', theme, colour: null, background: 'white' }));
    }).catch(() => {});
    return () => {
      live = false;
    };
  }, [theme]);
  return (
    <aside className="auth-showcase only-desktop" aria-hidden="true">
      <div className="mosaic">
        <span className="mosaic-ill" dangerouslySetInnerHTML={{ __html: ill }} />
        {cells.map(([n, s, mode], i) => (
          <span key={i} className={`mosaic-tile${mode ? ` is-${mode}` : ''}`}>
            <LibIcon svg={svgs[`${n}:${s}`]} />
          </span>
        ))}
        <span className="toast mosaic-toast">
          <span className="toast-ok">
            <UiIcon name="check" size={16} strokeWidth={2} />
          </span>
          SVG copied to clipboard
        </span>
      </div>
      <div className="showcase-copy">
        <h2>Every icon and illustration, one click from Figma.</h2>
        <p>
          {fmt(iconCount || 80000)}+ icons in five styles and {fmt(illustrationCount || 3240)} isometric illustrations, still
          or animated. Copy SVG, export Lottie, or drop components straight onto your canvas.
        </p>
        <div className="showcase-stats">
          {[
            [`${Math.floor((iconCount || 80000) / 1000)}k+`, 'icons'],
            [fmt(illustrationCount || 3240), 'illustrations'],
            ['5', 'icon styles'],
            ['Weekly', 'new batches'],
          ].map(([a, b]) => (
            <span key={b}>
              <b>{a}</b>
              {b}
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
}

function AuthLayout({
  children,
  switchText,
  switchLabel,
  onSwitch,
  ...show
}: { children: ReactNode; switchText?: string; switchLabel: string; onSwitch: () => void } & Pick<
  Props,
  'theme' | 'iconCount' | 'illustrationCount'
>) {
  return (
    <div className="auth">
      <div className="auth-col">
        <div className="auth-top">
          <a href="/icons" className="logo-link" aria-label="ollo home" onClick={(e) => (e.preventDefault(), go('library'))}>
            <Logo />
          </a>
          <div className="auth-switch">
            {switchText && <span className="only-wide">{switchText}</span>}
            <button className="btn btn-outline btn-sm" onClick={onSwitch}>
              {switchLabel}
            </button>
          </div>
        </div>
        <main className="auth-form" id="main">
          {children}
        </main>
        <footer className="auth-foot">
          <span>© {new Date().getFullYear()} ollo</span>
          <span className="auth-links">
            <a href="/terms">Terms</a>
            <a href="/privacy">Privacy</a>
            <a href="/licence">Licence</a>
          </span>
        </footer>
      </div>
      <AuthShowcase {...show} />
    </div>
  );
}

function FlowLayout({
  children,
  right,
  wide,
  center,
}: {
  children: ReactNode;
  right?: ReactNode;
  wide?: 'plan' | 'checkout' | 'pricing';
  center?: boolean;
}) {
  return (
    <div className="flow">
      <div className="flow-top">
        <a href="/icons" className="logo-link" aria-label="ollo home" onClick={(e) => (e.preventDefault(), go('library'))}>
          <Logo />
        </a>
        <div className="flow-actions">{right}</div>
      </div>
      <main className={`flow-body${center ? ' is-center' : ''}`} id="main">
        <div className={`flow-col${wide ? ` is-${wide}` : ''}`}>{children}</div>
      </main>
    </div>
  );
}

const Heading = ({ title, sub, center }: { title: string; sub?: ReactNode; center?: boolean }) => (
  <div className={`flow-heading${center ? ' is-center' : ''}`}>
    <h1>{title}</h1>
    {sub && <p>{sub}</p>}
  </div>
);

const Skip = () => (
  <button className="btn btn-ghost btn-sm" onClick={() => (account.finishOnboarding(), go('library'))}>
    Skip for now
  </button>
);

/* ------------------------------------------------------------------ auth */

const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Google OAuth; while it is not configured on the server it shows a toast. */
function useGoogle(onToast: Props['onToast']) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (busy) return;
    setBusy(true);
    const r = await account.google();
    // On success the page is already navigating to Google; keep the button disabled.
    if (r.error) (setBusy(false), onToast(r.error));
  };
  return [busy, run] as const;
}

function GoogleButton({ label, onToast }: { label: string; onToast: Props['onToast'] }) {
  const [busy, run] = useGoogle(onToast);
  return (
    <button type="button" className="btn btn-outline btn-lg btn-block" disabled={busy} onClick={run}>
      <GoogleMark />
      {label}
    </button>
  );
}

function SignIn(p: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keep, setKeep] = useState(true);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverErr, setServerErr] = useState<string>();
  const emailErr = tried && !validEmail(email) ? 'Enter the email you signed up with' : undefined;
  const pwErr = tried && !password ? 'Enter your password' : serverErr;
  // TODO: "Keep me signed in" is not wired yet; the session cookie lasts 30 days either way.
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    setServerErr(undefined);
    if (!validEmail(email) || !password || busy) return;
    setBusy(true);
    const r = await account.signIn(email.trim(), password);
    setBusy(false);
    if (r.unconfirmed) return go('verify');
    if (r.error) return setServerErr(r.error);
    navigate(takeResume() ?? '/icons');
    p.onToast('Signed in');
  };
  return (
    <AuthLayout {...p} switchText="New to ollo?" switchLabel="Create account" onSwitch={() => go('signup')}>
      <Heading title="Welcome back" sub="Sign in to use your plan and the Figma plugin." />
      <GoogleButton label="Continue with Google" onToast={p.onToast} />
      <OrDivider label="or sign in with email" />
      <form className="form-fields" onSubmit={submit} noValidate>
        <Field label="Email" type="email" autoComplete="email" placeholder="you@studio.com" value={email} onChange={(e) => (setEmail(e.target.value), setServerErr(undefined))} error={emailErr} />
        <Field label="Password" type="password" autoComplete="current-password" placeholder="Your password" value={password} onChange={(e) => (setPassword(e.target.value), setServerErr(undefined))} error={pwErr} />
        <div className="form-row">
          <Checkbox label="Keep me signed in" checked={keep} onChange={setKeep} />
          <a className="text-link" href="/forgot">
            Forgot password?
          </a>
        </div>
        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy}>
          Sign in
        </button>
      </form>
      <p className="form-note">Protected by email verification. We never share your data.</p>
    </AuthLayout>
  );
}

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return pw ? Math.max(1, s) : 0;
}
const STRENGTH = ['', 'Weak', 'Fair', 'Good', 'Strong'];

function SignUp(p: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [news, setNews] = useState(true);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverErr, setServerErr] = useState<{ field: 'email' | 'password'; text: string }>();
  const errs = {
    name: tried && !name.trim() ? 'Enter your name' : undefined,
    email: tried && !validEmail(email) ? 'Enter a valid email' : serverErr?.field === 'email' ? serverErr.text : undefined,
    password: tried && password.length < 8 ? 'Use at least 8 characters' : serverErr?.field === 'password' ? serverErr.text : undefined,
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    setServerErr(undefined);
    if (!name.trim() || !validEmail(email) || password.length < 8 || busy) return;
    setBusy(true);
    const r = await account.signUp(name.trim(), email.trim(), password, { news });
    setBusy(false);
    if (r.error) {
      if (/already exists|valid email/i.test(r.error)) return setServerErr({ field: 'email', text: r.error });
      if (/characters|password/i.test(r.error)) return setServerErr({ field: 'password', text: r.error });
      return p.onToast(r.error);
    }
    go('verify');
  };
  return (
    <AuthLayout {...p} switchText="Already have an account?" switchLabel="Sign in" onSwitch={() => go('signin')}>
      <Heading title="Create your free account" sub={`${fmt(p.iconCount || 80000)}+ icons and ${fmt(p.illustrationCount || 3240)} illustrations. No card needed.`} />
      <GoogleButton label="Sign up with Google" onToast={p.onToast} />
      <OrDivider label="or use your email" />
      <form className="form-fields" onSubmit={submit} noValidate>
        <Field label="Full name" autoComplete="name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} error={errs.name} />
        <Field label="Work email" type="email" autoComplete="email" placeholder="you@studio.com" value={email} onChange={(e) => (setEmail(e.target.value), setServerErr(undefined))} error={errs.email} />
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="Create a password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errs.password}
          helper="At least 8 characters, with a number or symbol."
        />
        <Checkbox label="Email me when new icon batches land (weekly)" checked={news} onChange={setNews} />
        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy}>
          Create account
        </button>
      </form>
      <p className="form-note">
        By creating an account you agree to the <a href="/terms">Terms of Service</a> and <a href="/privacy">Privacy Policy</a>.
      </p>
    </AuthLayout>
  );
}

function OtpInput({ onChange }: { onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const [digits, setDigits] = useState<string[]>(() => Array(6).fill(''));
  useEffect(() => {
    onChange(digits.join(''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digits]);
  const put = (from: number, chars: string) => {
    const ds = chars.replace(/\D/g, '').slice(0, 6 - from).split('');
    if (!ds.length) return;
    setDigits((cur) => {
      const n = [...cur];
      ds.forEach((d, k) => (n[from + k] = d));
      return n;
    });
    refs.current[Math.min(from + ds.length, 5)]?.focus();
  };
  return (
    <div className="otp" role="group" aria-label="6-digit code">
      {digits.map((v, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="otp-box"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${i + 1}`}
          autoFocus={i === 0}
          value={v}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, '');
            if (!raw) return setDigits((cur) => cur.map((x, k) => (k === i ? '' : x)));
            // A typed digit replaces this box; pasted or autofilled codes spread across the boxes.
            put(i, raw.length > 1 && raw.startsWith(v) ? raw.slice(v.length) : raw);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !v) {
              e.preventDefault();
              setDigits((cur) => cur.map((x, k) => (k === i - 1 ? '' : x)));
              refs.current[i - 1]?.focus();
            }
            if (e.key === 'ArrowLeft') refs.current[i - 1]?.focus();
            if (e.key === 'ArrowRight') refs.current[i + 1]?.focus();
          }}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}

function useCountdown(from: number) {
  const [left, setLeft] = useState(from);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, () => setLeft(from)] as const;
}

function Verify(p: Props & { email?: string }) {
  const a = useAccount();
  const [code, setCode] = useState('');
  const [left, restart] = useCountdown(45);
  const [busy, setBusy] = useState(false);
  const full = code.replace(/\s/g, '').length === 6;
  // Confirmed with the email's link (in this tab or another): the session arrives, carry on.
  // A checkout or Figma approval that was waiting for the account comes before the welcome steps.
  useEffect(() => {
    if (a?.verified) navigate(takeResume() ?? '/welcome');
  }, [a?.verified]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!full || busy) return;
    setBusy(true);
    const r = await account.verify(code);
    setBusy(false);
    if (r.error) return p.onToast(r.error);
    // the effect above moves on once the account is verified
  };
  const resend = async () => {
    restart();
    const r = await account.resend();
    p.onToast(r.error ?? 'New code sent');
  };
  return (
    <AuthLayout {...p} switchLabel="Sign out" onSwitch={() => void account.signOut().then(() => go('library'))}>
      <button className="btn btn-ghost btn-sm back-btn" onClick={() => go('signup')}>
        <UiIcon name="chevron-left" size={18} />
        Back
      </button>
      <Heading title="Check your inbox" sub={<>We sent a 6-digit code to {p.email || 'your email'}. Enter it to verify your email.</>} />
      <form className="form-fields" onSubmit={submit}>
        <OtpInput onChange={setCode} />
        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={!full || busy}>
          Verify email
        </button>
      </form>
      <p className="link-row">
        Didn’t get it?{' '}
        {left > 0 ? (
          <span className="text-link is-muted">
            Resend code in 0:{String(left).padStart(2, '0')}
          </span>
        ) : (
          <button className="text-link" onClick={resend}>
            Resend code
          </button>
        )}
      </p>
      <div className="tip">
        <UiIcon name="info" size={20} />
        Can’t find it? Check spam or promotions. The code expires in 10 minutes.
      </div>
    </AuthLayout>
  );
}

function Forgot(p: Props) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, google] = useGoogle(p.onToast);
  return (
    <AuthLayout {...p} switchText="Remembered it?" switchLabel="Sign in" onSwitch={() => go('signin')}>
      <button className="btn btn-ghost btn-sm back-btn" onClick={() => go('signin')}>
        <UiIcon name="chevron-left" size={18} />
        Back to sign in
      </button>
      <Heading
        title={sent ? 'Check your inbox' : 'Reset your password'}
        sub={
          sent
            ? `If ${email.trim()} has an ollo account, a reset link is on its way. It works for 30 minutes.`
            : 'Enter the email on your ollo account and we’ll send you a link to set a new password.'
        }
      />
      {sent ? (
        <>
          {/* The real link is in the email (it signs this browser in for recovery and opens #reset). */}
          <a
            className="btn btn-primary btn-lg btn-block"
            href="/reset"
            onClick={(e) => (e.preventDefault(), p.onToast('Open the link in the email we just sent you'))}
          >
            Open reset link
          </a>
          <p className="link-row">
            Wrong email?{' '}
            <button className="text-link" onClick={() => setSent(false)}>
              Try another
            </button>
          </p>
        </>
      ) : (
        <form
          className="form-fields"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            setTried(true);
            if (!validEmail(email) || busy) return;
            setBusy(true);
            const r = await account.forgot(email.trim());
            setBusy(false);
            if (r.error) return p.onToast(r.error);
            setSent(true);
          }}
        >
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@studio.com"
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={tried && !validEmail(email) ? 'Enter a valid email' : undefined}
          />
          <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy}>
            Send reset link
          </button>
          <p className="link-row">
            Signed up with Google?{' '}
            <button type="button" className="text-link" disabled={googleBusy} onClick={google}>
              Continue with Google
            </button>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

function Reset(p: Props) {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const s = strength(pw);
  const mismatch = confirm.length > 0 && confirm !== pw;
  const ok = pw.length >= 8 && confirm === pw;
  const [busy, setBusy] = useState(false);
  // The email's reset link signs this browser in for recovery (PASSWORD_RECOVERY) and lands here.
  return (
    <AuthLayout {...p} switchLabel="Sign in" onSwitch={() => go('signin')}>
      <Heading title="Set a new password" sub="Choose a password you don’t use anywhere else. You’ll stay signed in on this device." />
      <form
        className="form-fields"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ok || busy) return;
          setBusy(true);
          const r = await account.updatePassword(pw);
          setBusy(false);
          if (r.error) return p.onToast(r.error);
          go('library');
          p.onToast('Password updated');
        }}
      >
        <Field
          label="New password"
          type="password"
          autoComplete="new-password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          helper={pw ? `${STRENGTH[s]}: ${pw.length} characters${/\d/.test(pw) ? ', a number' : ''}${/[^A-Za-z0-9]/.test(pw) ? ', a symbol' : ''}.` : 'At least 8 characters, with a number or symbol.'}
        />
        <Field
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={mismatch ? 'Passwords don’t match yet.' : undefined}
        />
        <div className="meter" aria-hidden="true">
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className={i <= s ? 'is-on' : undefined} />
          ))}
        </div>
        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={!ok || busy}>
          Update password
        </button>
      </form>
    </AuthLayout>
  );
}

/* ------------------------------------------------------------------ onboarding */

function Welcome(p: Props) {
  const a = useAccount();
  const svgs = useLibraryIcons([
    ['home', 'light'],
    ['bell', 'regular'],
    ['heart', 'regular'],
    ['folder', 'light'],
    ['chat', 'regular'],
  ]);
  return (
    <FlowLayout
      center
      right={
        <button className="btn btn-ghost btn-sm" onClick={() => (account.signOut(), go('library'))}>
          Sign out
        </button>
      }
    >
      <div className="welcome">
        <div className="welcome-icons" aria-hidden="true">
          {(['home:light', 'bell:regular', 'heart:regular', 'folder:light', 'chat:regular'] as const).map((k) => (
            <span key={k} className={`mosaic-tile${k === 'heart:regular' ? ' is-brand' : ''}`}>
              <LibIcon svg={svgs[k]} />
            </span>
          ))}
        </div>
        <div className="welcome-head">
          <span className="eyebrow">WELCOME TO OLLO</span>
          <h1>Hi {firstName(a)}, your library is ready</h1>
          <p>
            Every one of the {fmt(p.iconCount || 80000)}+ icons in Light and Regular, plus the illustrations marked Free, is
            yours on the Free plan. Answer two quick questions and we’ll put what you need first.
          </p>
        </div>
        <ul className="feature-list" role="list">
          {[
            [<Ic key="c" name="copy" />, 'Copy or download in one click', 'SVG of every icon in Light and Regular; SVG and PNG of the Free illustrations.'],
            [<Ic key="p" name="play" />, 'Animated icons and illustrations', 'Export Lottie, .lottie and GIF with Pro.'],
            [<FigmaMark key="f" />, 'Use it inside Figma', 'Coming soon: insert components with every variant from the ollo plugin.'],
          ].map(([icon, t, d]) => (
            <li key={t as string}>
              <Tile>{icon}</Tile>
              <span>
                <b>{t}</b>
                {d}
              </span>
            </li>
          ))}
        </ul>
        <div className="welcome-actions">
          <button className="btn btn-primary btn-lg" onClick={() => go('setup-role')}>
            Set up my library
          </button>
          <button className="btn btn-ghost btn-lg" onClick={() => (account.finishOnboarding(), go('library'))}>
            Skip to the library
          </button>
        </div>
        <p className="form-note">Takes about 20 seconds. You can change answers later in Account.</p>
      </div>
    </FlowLayout>
  );
}

const ROLES: { id: Role; title: string; desc: string; icon: UiIconName }[] = [
  { id: 'designer', title: 'Product designer', desc: 'UI, UX and design systems in Figma', icon: 'palette' },
  { id: 'developer', title: 'Developer', desc: 'React, SVG sprites and CDN in code', icon: 'code' },
  { id: 'marketing', title: 'Brand and marketing', desc: 'Decks, social posts and landing pages', icon: 'sparkle' },
  { id: 'founder', title: 'Founder or product manager', desc: 'Prototypes, docs and pitch decks', icon: 'zap' },
  { id: 'student', title: 'Student or hobbyist', desc: 'Learning, side projects and portfolios', icon: 'star' },
];
const USES: { id: Use; title: string; desc: string; icon: ReactNode }[] = [
  { id: 'website', title: 'ollo website', desc: 'Browse, recolour, copy and download', icon: <Ic name="grid" /> },
  { id: 'figma', title: 'Figma plugin', desc: 'Insert components with every variant', icon: <FigmaMark /> },
  { id: 'code', title: 'React and code', desc: 'npm package, raw SVG and CDN', icon: <Ic name="code" /> },
  { id: 'slides', title: 'Slides, docs and social', desc: 'PNG, GIF and Lottie exports', icon: <Ic name="image" /> },
];

const FlowActions = ({ back, next, disabled }: { back: () => void; next: () => void; disabled?: boolean }) => (
  <div className="flow-footer">
    <button className="btn btn-ghost btn-lg" onClick={back}>
      <UiIcon name="chevron-left" size={20} />
      Back
    </button>
    <button className="btn btn-primary btn-lg" onClick={next} disabled={disabled}>
      Continue
    </button>
  </div>
);

function SetupRole() {
  const a = useAccount();
  const [role, setRole] = useState<Role | undefined>();
  useEffect(() => {
    setRole((r) => r ?? a?.role ?? 'designer');
  }, [a?.role]);
  return (
    <FlowLayout right={<Skip />}>
      <Steps step={1} />
      <Heading title="What best describes you?" sub="We’ll put the right styles and categories first. You can change this any time in Account." />
      <div className="choices" role="radiogroup" aria-label="What best describes you">
        {ROLES.map((r) => (
          <ChoiceCard key={r.id} title={r.title} desc={r.desc} icon={<Ic name={r.icon} />} selected={role === r.id} onClick={() => setRole(r.id)} />
        ))}
      </div>
      <FlowActions back={() => go('welcome')} next={() => (account.answers({ role }), go('setup-use'))} disabled={!role} />
    </FlowLayout>
  );
}

function SetupUse() {
  const a = useAccount();
  const [uses, setUses] = useState<Use[] | null>(null);
  useEffect(() => {
    setUses((u) => u ?? (a?.uses.length ? a.uses : ['website', 'figma']));
  }, [a?.uses]);
  const list = uses ?? [];
  const toggle = (id: Use) => setUses(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  return (
    <FlowLayout right={<Skip />}>
      <Steps step={2} />
      <Heading title="Where will you use ollo?" sub="Pick all that apply. We’ll show the right export options first." />
      <div className="choices" role="group" aria-label="Where will you use ollo">
        {USES.map((u) => (
          <ChoiceCard key={u.id} multi title={u.title} desc={u.desc} icon={u.icon} selected={list.includes(u.id)} onClick={() => toggle(u.id)} />
        ))}
      </div>
      <FlowActions back={() => go('setup-role')} next={() => (account.answers({ uses: list }), go('setup-plan'))} disabled={!list.length} />
    </FlowLayout>
  );
}

const money = (n: number) => `$${n.toFixed(2)}`;
const planParam = (): PaidPlan => (hashParam('plan') === 'lifetime' ? 'lifetime' : 'pro');
const seatsParam = (): Seats => asSeats(hashParam('seats'));

/** Plan step: the three seat-based cards; on phones, tabs show one card at a time. */
function SetupPlan() {
  const open = useCheckoutOpen() !== false;
  const [tab, setTab] = useState<Plan>('pro');
  const free = () => (account.finishOnboarding(), go('library'));
  const buy = (plan: PaidPlan, seats: Seats) => navigate(`/checkout?plan=${plan}&seats=${seats}`);
  const actions: Record<Plan, PlanAction> = {
    free: { label: 'Continue with Free', onClick: free },
    pro: { label: open ? 'Continue with Pro' : undefined, onClick: (s) => buy('pro', s) },
    lifetime: { label: open ? 'Continue with Lifetime' : undefined, onClick: (s) => buy('lifetime', s) },
  };
  return (
    <FlowLayout wide="pricing" right={<Skip />}>
      <Steps step={3} />
      <Heading title="Choose your plan" sub="Start free. Pro renews yearly, Lifetime is paid once. Pick 1, 5 or 15 seats; you can upgrade any time." />
      <div className="mode-switch is-full only-phone" role="tablist" aria-label="Plan">
        {(['free', 'pro', 'lifetime'] as Plan[]).map((p) => (
          <button key={p} role="tab" aria-selected={tab === p} className="seg seg-md" onClick={() => setTab(p)}>
            {PLAN_NAME[p]}
          </button>
        ))}
      </div>
      <div className="only-phone">
        <PriceCards actions={actions} only={tab} />
      </div>
      <div className="not-phone">
        <PriceCards actions={actions} />
      </div>
      <ul className="trust-row" role="list">
        {['14-day refund if you haven’t downloaded Pro files', open ? 'Secure checkout with Stripe' : 'Checkout opens soon: you’ll hear first'].map((t) => (
          <li key={t}>
            <UiIcon name="check" size={16} strokeWidth={2} />
            {t}
          </li>
        ))}
      </ul>
    </FlowLayout>
  );
}

/* ------------------------------------------------------------------ checkout */

function Checkout(p: Props) {
  const a = useAccount();
  const open = useCheckoutOpen();
  const ready = useAuthReady();
  const [plan, setPlan] = useState<PaidPlan>('pro');
  const [picked, setSeats] = useState<Seats>(1);
  // From the address, after the first render: the prerendered page does not know it.
  useEffect(() => {
    setPlan(planParam());
    setSeats(seatsParam());
  }, []);
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState(false);
  const upgrade = a?.plan === 'pro' && plan === 'lifetime';
  // an upgrade covers at least the seats they already have
  const minSeats = upgrade ? (a?.billing?.seats ?? 1) : 1;
  const seats = picked < minSeats ? minSeats : picked;
  const price = SEAT_PRICE[plan][seats];
  const list = upgrade ? price.now : price.was;
  const due = plan === 'lifetime' ? lifetimeCost(a, seats) : price.now;
  const discount = list - due;
  const owned = a?.plan === plan || a?.plan === 'lifetime';
  // Signed out: come back to this plan after signing in or signing up.
  useEffect(() => {
    if (ready && !a) rememberResume(`/checkout?plan=${plan}&seats=${seats}`);
  }, [ready, a, plan, seats]);
  // Stripe's form, inside this page. It starts over when the plan or the seats change.
  const form = usePayForm(open === true && !!a?.verified && !owned, plan, seats);
  const [problem, setProblem] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    setProblem(null);
    setCodeError(undefined);
  }, [plan, seats]);
  const offers = form.view?.discountAmounts ?? [];
  const applyCode = async (next: string | null) => {
    if (checking || busy) return;
    setChecking(true);
    setCodeError((await form.promo(next)) ?? undefined);
    setChecking(false);
    if (next === null) setCode('');
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!a || !a.verified) return go(a ? 'verify' : 'signin');
    if (owned || joined || busy || open === null) return;
    setBusy(true);
    if (open) {
      setProblem(null);
      const r = await form.pay();
      if ('paid' in r) return navigate(`/done?session_id=${encodeURIComponent(r.paid)}`);
      setBusy(false);
      return setProblem(r.error);
    }
    const r = await account.joinWaitlist(plan);
    setBusy(false);
    if (r.error) return p.onToast(r.error);
    setJoined(true);
    p.onToast(`You’re on the ${PLAN_NAME[plan]} list. We’ll email ${a.email} when it opens.`);
  };
  return (
    <FlowLayout
      wide="checkout"
      right={
        <>
          <span className="secure only-wide">
            <LockMark />
            {open === false ? 'Checkout opens soon' : 'Secure checkout'}
          </span>
          <button className="btn btn-ghost btn-sm" onClick={() => go('setup-plan')}>
            <UiIcon name="chevron-left" size={18} />
            Back to plans
          </button>
        </>
      }
    >
      <form className="checkout" onSubmit={submit}>
        <div className="checkout-main">
          <Heading title="Checkout" sub="Upgrade your ollo account. Pro renews yearly; Lifetime is paid once and kept forever." />
          <section className="card">
            <h2 className="card-title">Account</h2>
            {a ? (
              <Field label="Email" value={a.email} disabled readOnly helper={`${PLAN_NAME[plan]} is added to this account. Receipts go here too.`} />
            ) : (
              <p className="card-text">
                <a className="text-link" href="/signin">
                  Sign in
                </a>{' '}
                or{' '}
                <a className="text-link" href="/signup">
                  create a free account
                </a>{' '}
                to upgrade. We’ll bring you back here.
              </p>
            )}
          </section>
          {open === false ? (
            <section className="card">
              <h2 className="card-title">{PLAN_NAME[plan]} opens soon</h2>
              <p className="card-text">
                Payments aren’t switched on yet. Join the list and we’ll email you the moment {PLAN_NAME[plan]} opens. Nothing is
                charged today.
              </p>
            </section>
          ) : (
            <section className="card">
              <h2 className="card-title">Payment</h2>
              {owned ? (
                <p className="card-text">There is nothing to pay.</p>
              ) : !a ? (
                <p className="card-text">Your card form shows here once you’re signed in.</p>
              ) : (
                <div className={`pay-form is-${form.state}`} aria-busy={form.state === 'loading'}>
                  {form.state === 'loading' && (
                    <div className="pay-skeleton" role="status" aria-label="Loading the payment form">
                      <span />
                      <span />
                      <span />
                    </div>
                  )}
                  {form.state === 'failed' && (
                    <div className="pay-failed" role="alert">
                      <p className="card-text">{form.problem}</p>
                      <button type="button" className="btn btn-outline btn-sm" onClick={form.retry}>
                        Try again
                      </button>
                    </div>
                  )}
                  <div ref={form.host} className="pay-host" />
                </div>
              )}
              {checkoutIsTest() && (
                <p className="card-text" role="note">
                  <b>Test mode.</b> No real money moves. Card 4242 4242 4242 4242, any future date, any CVC.
                </p>
              )}
              {problem && (
                <p className="form-error" role="alert">
                  {problem}
                </p>
              )}
            </section>
          )}
          <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy || !a || owned || joined || open === null || (open && (form.state !== 'ready' || !form.view || checking))}>
            {owned
              ? `You already have ${PLAN_NAME[a!.plan]}`
              : open === false
                ? joined
                  ? 'You’re on the list'
                  : busy
                    ? 'Joining…'
                    : `Join the ${PLAN_NAME[plan]} waitlist`
                : busy
                  ? 'Paying…'
                  : `Pay ${form.view ? form.view.total.total.amount : money(due)} ${offers.length ? 'now' : billed(plan)}`}
          </button>
          {a?.plan === 'pro' && plan === 'pro' && (
            <p className="form-note">
              Need more seats? <a href="/account">Change them on your account page</a>.
            </p>
          )}
          {open !== false && (
            <p className="form-note">
              Your card goes straight to Stripe, encrypted. ollo never sees the number. By paying you agree to the{' '}
              <a href="/terms">Terms</a> and <a href="/refunds">Refund policy</a>.
            </p>
          )}
        </div>
        <aside className="checkout-side">
          <section className="card">
            <h2 className="card-title">Order summary</h2>
            <div className="product">
              <Tile brand>
                <Ic name="sparkle" />
              </Tile>
              <span className="product-text">
                <span className="product-name">
                  ollo {PLAN_NAME[plan]} <span className="badge-pro">{plan === 'lifetime' ? 'LIFETIME' : 'PRO'}</span>
                </span>
                <span>{plan === 'lifetime' ? `One-time payment · ${seatText(seats)} · every weekly batch, forever` : `Billed yearly · ${seatText(seats)} · the next 12 weekly batches`}</span>
              </span>
            </div>
            <div className="mode-switch is-full" role="radiogroup" aria-label="Plan">
              {(['pro', 'lifetime'] as PaidPlan[]).map((id) => (
                <button type="button" key={id} role="radio" aria-checked={plan === id} aria-selected={plan === id} className="seg seg-md" onClick={() => setPlan(id)}>
                  {PLAN_NAME[id]} · ${SEAT_PRICE[id][seats].now}
                </button>
              ))}
            </div>
            <div className="mode-switch is-full" role="radiogroup" aria-label="Seats">
              {SEATS.map((n) => (
                <button type="button" key={n} role="radio" aria-checked={seats === n} aria-selected={seats === n} disabled={n < minSeats} className="seg seg-md" onClick={() => setSeats(n)}>
                  {seatText(n)}
                </button>
              ))}
            </div>
            <hr />
            <dl className="lines">
              <div>
                <dt>{upgrade ? `Lifetime, ${seatText(seats)}` : `${PLAN_NAME[plan]}, ${seatText(seats)}, ${plan === 'pro' ? 'per year' : 'one-time'}`}</dt>
                <dd>{money(list)}</dd>
              </div>
              {discount > 0 && (
                <div>
                  <dt>{upgrade ? 'Paid for Pro this year' : `Launch offer, ${offPercent(plan, seats)}% off`}</dt>
                  <dd className="is-brand">−{money(discount)}</dd>
                </div>
              )}
              {offers.map((o) => (
                <div key={o.promotionCode ?? o.displayName}>
                  <dt>
                    Code {o.promotionCode ?? o.displayName}{' '}
                    <button type="button" className="text-link" disabled={busy || checking} onClick={() => void applyCode(null)}>
                      Remove
                    </button>
                  </dt>
                  <dd className="is-brand">−{o.amount}</dd>
                </div>
              ))}
            </dl>
            <hr />
            <div className="total">
              <span>Due today</span>
              <b aria-live="polite">{form.view ? form.view.total.total.amount : money(due)}</b>
            </div>
            <p className="form-note">
              {plan === 'lifetime'
                ? `Paid once. Every weekly batch is included, forever.${upgrade ? ' Your Pro renewal stops.' : ''}`
                : `Renews at ${money(price.now)} every year until you cancel. New weekly batches included until ${longDate(proBatchesEnd().toISOString().slice(0, 10))}. Upgrade to Lifetime any time.`}
            </p>
            {form.view && !upgrade && !offers.length && (
              <div className="promo-row">
                <Field
                  label="Promo code"
                  placeholder="Enter code"
                  autoComplete="off"
                  maxLength={60}
                  value={code}
                  error={codeError}
                  onChange={(e) => (setCode(e.target.value), setCodeError(undefined))}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault(); // apply the code, don't pay
                    if (code.trim()) void applyCode(code.trim());
                  }}
                />
                <button type="button" className="btn btn-outline btn-md" disabled={!code.trim() || checking || busy} onClick={() => void applyCode(code.trim())}>
                  {checking ? 'Checking…' : 'Apply'}
                </button>
              </div>
            )}
          </section>
          <div className="included">
            <span className="eyebrow is-muted">INCLUDED IN {plan === 'lifetime' ? 'LIFETIME' : 'PRO'}</span>
            <ul className="plan-points">
              {(plan === 'lifetime'
                ? ['Everything in Pro', `Licence for ${seatText(seats)}`, 'Every new icon and illustration, forever', 'Early access to new styles and packs']
                : ['Bold, Fill and Duotone icon styles', 'Animated icons: Lottie, .lottie and GIF', 'Every illustration type, still or animated', 'Commercial licence', 'Figma plugin with every variant (coming soon)']
              ).map((x) => (
                <li key={x}>
                  <UiIcon name="check" size={16} strokeWidth={2} />
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </form>
    </FlowLayout>
  );
}

/** Stripe sends people back here. The plan is shown only once the server has read the payment. */
function Done() {
  const a = useAccount();
  const ready = useAuthReady();
  const [state, setState] = useState<'checking' | 'settled' | 'pending' | 'unknown'>('checking');
  const signedIn = !!a;
  useEffect(() => {
    if (!ready) return;
    if (!signedIn) return setState('unknown');
    if (!hashParam('session_id')) return setState('settled');
    let stop = false;
    void (async () => {
      let answer: Awaited<ReturnType<typeof account.syncBilling>> = null;
      for (let i = 0; i < 6 && !stop; i++) {
        if (i) await new Promise((r) => setTimeout(r, 2000));
        answer = await account.syncBilling();
        if (answer && (answer.pending || answer.plan !== 'free')) break;
      }
      if (!stop) setState(answer?.pending ? 'pending' : answer && answer.plan !== 'free' ? 'settled' : 'unknown');
    })();
    return () => {
      stop = true;
    };
  }, [ready, signedIn]);
  const right = (
    <a className="btn btn-ghost btn-sm" href="/account">
      Account
    </a>
  );
  if (state !== 'settled' || !a || a.plan === 'free') {
    const waiting = state === 'checking';
    return (
      <FlowLayout center wide="plan" right={right}>
        <div className="done" aria-live="polite">
          {waiting ? (
            <span className="waiting">
              <span className="spinner" aria-hidden="true" />
              Confirming your payment…
            </span>
          ) : (
            <div className="welcome-head">
              <h1>{state === 'pending' ? 'Your bank is confirming the payment' : 'No finished payment yet'}</h1>
              <p>
                {state === 'pending'
                  ? 'This can take a few days with some payment methods. Your plan switches on by itself as soon as it clears; you can close this page.'
                  : a
                    ? 'We can’t see a completed payment on this account. If you did pay, it can take a minute to arrive: check your account page before paying again.'
                    : 'Sign in with the account you paid from to see your plan.'}
              </p>
              <div className="row-gap is-fill">
                <a className="btn btn-outline btn-lg" href="/icons">
                  Go to the library
                </a>
                <a className="btn btn-primary btn-lg" href={a ? '/account' : '/signin'}>
                  {a ? 'Open my account' : 'Sign in'}
                </a>
              </div>
            </div>
          )}
        </div>
      </FlowLayout>
    );
  }
  const plan = a.plan;
  const paid = a.invoices.find((i) => !i.refunded)?.amount;
  const until = plan === 'lifetime' ? 'Forever' : a.batchesUntil ? longDate(a.batchesUntil) : '3 months';
  return (
    <FlowLayout center wide="plan" right={right}>
      <div className="done">
        <span className="success-mark">
          <UiIcon name="check" size={32} strokeWidth={1.75} />
        </span>
        <div className="welcome-head">
          <span className="eyebrow">PAYMENT CONFIRMED</span>
          <h1>You’re all set, {firstName(a)}</h1>
          <p>
            {plan === 'lifetime'
              ? 'Lifetime is yours: every style, animation and Figma variant, plus every weekly batch, forever. Your receipt is on your account page.'
              : `Pro is on: every style, animation and Figma variant. New batches arrive weekly until ${until}. Your receipt is on your account page.`}
          </p>
        </div>
        <dl className="done-summary">
          <div>
            <dt>Plan</dt>
            <dd>
              {PLAN_NAME[plan]} · {a.billing ? seatText(a.billing.seats) : plan === 'pro' ? 'yearly' : 'one-time'}
            </dd>
          </div>
          {paid !== undefined && (
            <div>
              <dt>Paid</dt>
              <dd>{money(paid)}</dd>
            </div>
          )}
          <div>
            <dt>New batches until</dt>
            <dd>{until}</dd>
          </div>
        </dl>
        <div className="next-steps">
          {[
            [<Ic key="g" name="grid" />, 'Browse Pro styles', 'Bold, Fill and Duotone are now live across the library.', 'Open library', '/icons'],
            [<FigmaMark key="f" />, 'Figma plugin', 'Coming soon: your plan will work inside Figma too.', 'See what’s coming', '/connect-figma'],
          ].map(([icon, t, d, cta, href]) => (
            <div key={t as string} className="card next-card">
              <Tile>{icon}</Tile>
              <b>{t}</b>
              <p>{d}</p>
              <a className="btn btn-outline btn-sm" href={href as string}>
                {cta}
              </a>
            </div>
          ))}
        </div>
        <a className="btn btn-primary btn-lg" href="/icons">
          Go to the library
        </a>
      </div>
    </FlowLayout>
  );
}

/* ------------------------------------------------------------------ account */

function AccountBilling(p: Props) {
  const a = useAccount();
  const ready = useAuthReady();
  const [leaving, setLeaving] = useState(false);
  const signedIn = !!a;
  // Back from Stripe's billing page: show a change made there straight away.
  useEffect(() => {
    if (signedIn && hashParam('billing') === 'updated') void account.syncBilling();
  }, [signedIn]);
  useEffect(() => {
    const shown = (e: PageTransitionEvent) => e.persisted && setLeaving(false);
    window.addEventListener('pageshow', shown);
    return () => window.removeEventListener('pageshow', shown);
  }, []);
  const manage = async () => {
    setLeaving(true);
    const r = await account.manageBilling();
    if (!r.error) return;
    setLeaving(false);
    p.onToast(r.error);
  };
  // Wait for the stored session before showing "Sign in" (no flash for signed-in visitors).
  if (!ready && !a) return <main className="account-page" id="main" />;
  // Signed up but not confirmed yet: nothing to show until the email is verified.
  if (!a || !a.verified) {
    return (
      <main className="account-page" id="main">
        <div className="account-empty card">
          <h1 className="card-title">Sign in to see your account</h1>
          <p className="card-text">Your plan, invoices and Figma connection live here.</p>
          <div className="row-gap">
            <a className="btn btn-primary btn-md" href="/signin">
              Sign in
            </a>
            <a className="btn btn-outline btn-md" href="/signup">
              Create account
            </a>
          </div>
        </div>
      </main>
    );
  }
  const paid = a.plan !== 'free';
  return (
    <div className="account-shell">
      <nav className="sidebar only-desktop account-nav" aria-label="Account">
        <p className="side-label">ACCOUNT</p>
        {(
          [
            ['user', 'Profile', ''],
            ['sparkle', 'Plan and billing', PLAN_NAME[a.plan]],
            ['figma', 'Figma plugin', ''],
            ['sliders', 'Preferences', ''],
            ['heart', 'Favourites', ''],
          ] as const
        ).map(([icon, label, count], i) => (
          <button key={label} className="coll" aria-current={i === 1 ? 'true' : undefined} onClick={() => i !== 1 && p.onToast(`${label} is coming next`)}>
            {icon === 'figma' ? <FigmaMark size={18} /> : <UiIcon name={icon} size={18} />}
            <span className="coll-label">{label}</span>
            {count && <span className="coll-count">{count}</span>}
          </button>
        ))}
        <span className="side-fill" />
        <button className="btn btn-ghost btn-md account-signout" onClick={() => (account.signOut(), go('library'), p.onToast('Signed out'))}>
          Sign out
        </button>
      </nav>
      <main className="account-page" id="main">
        <div className="account-col">
          <div className="flow-heading">
            <h1>Plan and billing</h1>
            <p>Your plan, new batches, card and receipts.</p>
          </div>
          <section className="card">
            <div className="plan-row">
              <Tile brand>
                <Ic name="sparkle" size={22} />
              </Tile>
              <div className="plan-row-text">
                <span className="plan-row-name">
                  {paid ? `${PLAN_NAME[a.plan]} · ${a.billing ? seatText(a.billing.seats) : a.plan === 'pro' ? 'yearly' : 'one-time'}` : 'Free'}
                  <span className={paid ? 'badge-pro' : 'badge-neutral'}>{PLAN_NAME[a.plan].toUpperCase()}</span>
                </span>
                <span>
                  {a.plan === 'lifetime'
                    ? `Paid once${a.purchased ? ` on ${longDate(a.purchased)}` : ''}. Every style, animation and Figma variant, plus every weekly batch, forever.`
                    : a.plan === 'pro'
                      ? `${a.purchased ? `Since ${longDate(a.purchased)}. ` : ''}${a.billing?.renews ? `${a.billing.ending ? 'Ends' : 'Renews'} on ${longDate(a.billing.renews)}. ` : ''}Every style, animation and Figma variant. New weekly batches included${a.batchesUntil ? ` until ${longDate(a.batchesUntil)}` : ''}.`
                      : 'Light and Regular icons, some Stroke illustrations and the Figma plugin with Free styles.'}
                </span>
              </div>
              {(!paid || a.billing) && (
                <div className="plan-row-price">
                  <b>{paid ? `$${SEAT_PRICE[a.plan as PaidPlan][a.billing!.seats].now}` : '$0'}</b>
                  <span>{paid ? (a.plan === 'pro' ? 'per year' : 'paid once') : 'forever'}</span>
                </div>
              )}
            </div>
            {a.billing?.pastDue && (
              <p className="form-error" role="alert">
                Your last payment didn’t go through. Update your card below to keep Pro.
              </p>
            )}
            <div className="card-actions">
              {a.plan === 'lifetime' ? (
                <span className="card-text">You own everything, including every future batch.</span>
              ) : a.plan === 'pro' ? (
                <>
                  <a className="btn btn-outline btn-md" href={`/checkout?plan=lifetime&seats=${a.billing?.seats ?? 1}`}>
                    Upgrade to Lifetime · ${lifetimeCost(a, a.billing?.seats ?? 1)}
                  </a>
                  <a className="btn btn-ghost btn-md" href="/pricing">
                    Compare plans
                  </a>
                  <span className="grow" />
                  <span className="card-sub">{a.billing?.ending ? 'Won’t renew' : 'Cancel any time'}</span>
                </>
              ) : (
                <>
                  <a className="btn btn-primary btn-md" href="/setup-plan">
                    <UiIcon name="sparkle" size={20} />
                    Get Pro or Lifetime
                  </a>
                  <a className="btn btn-ghost btn-md" href="/pricing">
                    Compare plans
                  </a>
                </>
              )}
            </div>
          </section>
          <div className="card-pair">
            <section className="card">
              <h2 className="card-title">Billing</h2>
              <p className="card-text">
                {!a.billing
                  ? 'No card on file. You only add one when you upgrade.'
                  : a.plan === 'pro'
                    ? 'Change your card or seats, add a tax ID, or cancel on Stripe’s secure page.'
                    : 'Your billing details and receipts are on Stripe’s secure page.'}
              </p>
              <button className="btn btn-outline btn-sm" disabled={!a.billing || leaving} onClick={manage}>
                {leaving ? 'Opening…' : 'Manage billing'}
              </button>
            </section>
            <section className="card">
              <h2 className="card-title">Figma plugin</h2>
              <div className="product">
                <Tile>
                  <FigmaMark />
                </Tile>
                <span className="product-text">
                  <b>{a.figma ? 'Connected' : 'Coming soon'}</b>
                  <span>{a.figma ? `Since ${longDate(a.figma.connected)}` : 'Your plan will work inside Figma too.'}</span>
                </span>
              </div>
              {a.figma ? (
                <button className="btn btn-outline btn-sm" onClick={async () => p.onToast((await account.disconnectFigma()).error ?? 'Figma plugin disconnected')}>
                  Disconnect
                </button>
              ) : (
                <a className="btn btn-outline btn-sm" href="/connect-figma">
                  See what’s coming
                </a>
              )}
            </section>
          </div>
          <section className="card">
            <div className="card-head">
              <span>
                <h2 className="card-title">Invoices</h2>
                <span className="card-sub">Paid from {a.email}.</span>
              </span>
            </div>
            {a.invoices.length ? (
              <table className="invoices">
                <thead>
                  <tr>
                    <th>DATE</th>
                    <th>DESCRIPTION</th>
                    <th className="num">AMOUNT</th>
                    <th className="num">STATUS</th>
                    <th aria-label="Download" />
                  </tr>
                </thead>
                <tbody>
                  {a.invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td>{longDate(inv.date)}</td>
                      <td className="muted">{inv.label}</td>
                      <td className="num">{money(inv.amount)}</td>
                      <td className="num">
                        <span className="badge-neutral">{inv.refunded ? 'Refunded' : 'Paid'}</span>
                      </td>
                      <td className="num">
                        {inv.receipt && (
                          <a className="icon-btn icon-btn-sm" aria-label={`Receipt for ${longDate(inv.date)}`} href={`/api/billing/receipt?id=${inv.id}`} target="_blank" rel="noreferrer">
                            <UiIcon name="download" size={18} />
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="card-text">No invoices yet.</p>
            )}
          </section>
          <section className="danger">
            <span>
              <b>Delete account</b>
              Removes your favourites, collections and plugin connection. Your downloads stay yours.
            </span>
            <button
              className="btn btn-outline btn-sm is-danger"
              // TODO(accounts): deleting an auth user needs a server-side function (service role);
              // until it exists, say so instead of pretending the account is gone.
              onClick={() => p.onToast('Account deletion switches on soon. Email support to delete it now.')}
            >
              Delete account
            </button>
          </section>
        </div>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ Figma plugin connection */

const newCode = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
};
const CodeRow = ({ code }: { code: string }) => (
  <div className="code-row" aria-label={`Code ${code.slice(0, 3)} ${code.slice(3)}`}>
    {code.split('').map((c, i) => (
      <span key={i} className="code-row-item">
        {i === 3 && <span className="code-dash" aria-hidden="true" />}
        <span className="otp-box is-static">{c}</span>
      </span>
    ))}
  </div>
);
const PairMark = () => (
  <div className="pair-mark" aria-hidden="true">
    <span className="pair-tile">
      <FigmaMark size={32} />
    </span>
    <span className="pair-dots">
      <i />
      <i />
      <i />
    </span>
    <span className="pair-tile is-logo">
      <Logo />
    </span>
  </div>
);

/** Inside the Figma plugin: sign in with the browser, then the plugin uses the account's plan. */
function PluginSignIn() {
  const a = useAccount();
  const [state, setState] = useState<'start' | 'waiting' | 'connected'>(a ? 'connected' : 'start');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const pair = useRef<Awaited<ReturnType<typeof figmaStartSignIn>> | null>(null);
  const run = useRef(0);
  useEffect(() => () => void run.current++, []);
  // Pairing: get a code, open the approval page in the browser, wait for the token (worker/plugin.ts).
  const open = async () => {
    setError(null);
    const mine = ++run.current;
    try {
      const p = pair.current ?? (await figmaStartSignIn());
      if (!pair.current) pair.current = p;
      else figmaOpen(p.url);
      setCode(p.code);
      setState('waiting');
      const ok = await figmaWaitForSignIn(p, () => run.current !== mine);
      if (run.current !== mine) return;
      pair.current = null;
      if (ok) setState('connected');
      else (setState('start'), setError('The sign-in timed out. Try again.'));
    } catch (e) {
      if (run.current !== mine) return;
      pair.current = null;
      setState('start');
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    }
  };
  const cancel = () => {
    run.current++;
    pair.current = null;
    setState('start');
  };
  return (
    <div className="plugin-auth">
      <div className="plugin-auth-top">
        <a href="/icons" className="logo-link" aria-label="Back to the library" onClick={(e) => (e.preventDefault(), go('library'))}>
          <Logo />
        </a>
        <button className="btn btn-ghost btn-sm" onClick={() => go('library')}>
          {state === 'connected' ? 'Close' : 'Back'}
        </button>
      </div>
      <main className="plugin-auth-body" id="main">
        {state === 'start' && (
          <>
            <PairMark />
            <Heading center title="Sign in to ollo" sub="Connect your account to insert Pro styles, animated icons and every Figma variant. Light and Regular work without signing in." />
            {error && <p className="form-error is-center" role="alert">{error}</p>}
            <div className="stack">
              <button className="btn btn-primary btn-lg btn-block" onClick={open}>
                <UiIcon name="arrow-up-right" size={20} />
                Sign in with browser
              </button>
              <button className="btn btn-outline btn-lg btn-block" onClick={open}>
                Create a free account
              </button>
            </div>
            <button className="btn btn-ghost btn-md" onClick={() => go('library')}>
              Continue with Free styles
            </button>
          </>
        )}
        {state === 'waiting' && (
          <>
            <PairMark />
            <Heading center title="Finish signing in in your browser" sub="We opened ollo in your browser. Check that it shows this code, then select Allow." />
            <CodeRow code={code} />
            <span className="waiting">
              <span className="spinner" aria-hidden="true" />
              Waiting for approval…
            </span>
            <div className="row-gap">
              <button className="btn btn-outline btn-md" onClick={open}>
                Open browser again
              </button>
              <button className="btn btn-ghost btn-md" onClick={cancel}>
                Cancel
              </button>
            </div>
          </>
        )}
        {state === 'connected' && (
          <>
            <span className="success-mark">
              <UiIcon name="check" size={28} strokeWidth={1.75} />
            </span>
            <Heading
              center
              title="You’re connected"
              sub={`Signed in as ${a?.name ?? 'you'}. ${a && a.plan !== 'free' ? `You own ${PLAN_NAME[a.plan]}, so every style, animation and variant inserts straight into this file.` : 'You’re on Free: Light and Regular insert into this file.'}`}
            />
            <div className="who">
              <span className="avatar">{initials(a?.name ?? '')}</span>
              <span className="product-text">
                <b>{a?.name ?? 'You'}</b>
                <span>{a ? (a.plan === 'free' ? 'Free' : `${PLAN_NAME[a.plan]} · one-time`) : 'Free'}</span>
              </span>
              {a && a.plan !== 'free' && <span className="badge-pro">{PLAN_NAME[a.plan].toUpperCase()}</span>}
            </div>
            <button className="btn btn-primary btn-lg btn-block" onClick={() => go('library')}>
              Start browsing
            </button>
          </>
        )}
      </main>
    </div>
  );
}

/** /connect-figma: the Coming soon page. Only a link from the plugin (with a code) opens the approval. */
function FigmaPage(p: Props) {
  // read after the first render, so the prerendered page and the browser agree
  const [code, setCode] = useState(false);
  useEffect(() => setCode(!!hashParam('code')), []);
  return code ? <ConnectFigma {...p} /> : <PluginComingSoon />;
}

/** In the browser: approve the plugin's request. Opened by the plugin with #connect-figma?code=XXXXXX. */
function ConnectFigma(p: Props) {
  const a = useAccount();
  const ready = useAuthReady();
  const code = (hashParam('code') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const [done, setDone] = useState(false);
  const [connecting, setConnecting] = useState(false);
  // signed out: come back to this page with the same code after signing in or up (lib/account.ts)
  useEffect(() => {
    if (ready && !a && code) rememberResume(`/connect-figma?code=${code}`);
  }, [ready, a, code]);
  return (
    <FlowLayout center>
      <div className="connect card">
        {done ? (
          <>
            <span className="success-mark">
              <UiIcon name="check" size={28} strokeWidth={1.75} />
            </span>
            <Heading center title="Figma is connected" sub="Go back to Figma. The plugin is signed in and uses your plan." />
            <button className="btn btn-outline btn-lg btn-block" onClick={() => go('library')}>
              Back to the library
            </button>
          </>
        ) : (
          <>
            <PairMark />
            <Heading center title="Connect ollo for Figma" sub="The ollo plugin in Figma wants to use your account." />
            {a ? (
              <>
                <div className="who">
                  <span className="avatar">{initials(a.name)}</span>
                  <span className="product-text">
                    <b>{a.name}</b>
                    <span>{a.email}</span>
                  </span>
                  <button className="text-link" onClick={() => (account.signOut(), go('signin'))}>
                    Not you?
                  </button>
                </div>
                <div className="code-check">
                  <span>Check this code matches the one in Figma</span>
                  <CodeRow code={code} />
                </div>
                <div className="perms">
                  <span className="eyebrow is-muted">THE PLUGIN WILL BE ABLE TO</span>
                  <ul className="plan-points">
                    {['See your plan (Free or Pro)', 'Insert the icons and illustrations your plan includes', 'Stay signed in on this Figma account until you disconnect'].map((x) => (
                      <li key={x}>
                        <UiIcon name="check" size={16} strokeWidth={2} />
                        {x}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="row-gap is-fill">
                  <button className="btn btn-outline btn-lg" onClick={() => go('library')}>
                    Cancel
                  </button>
                  <button className="btn btn-primary btn-lg" disabled={connecting}
                    onClick={async () => {
                      setConnecting(true);
                      const r = code ? await account.approveFigma(code) : { error: 'Open this page from the ollo plugin in Figma.' };
                      setConnecting(false);
                      if (r.error) return p.onToast(r.error);
                      setDone(true);
                      p.onToast('Figma connected');
                    }}
                  >
                    Allow and connect
                  </button>
                </div>
                <p className="form-note is-center">You can disconnect any time in Account → Figma plugin.</p>
              </>
            ) : (
              <div className="row-gap is-fill">
                <a className="btn btn-outline btn-lg" href="/signup">
                  Create account
                </a>
                <a className="btn btn-primary btn-lg" href="/signin">
                  Sign in to continue
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </FlowLayout>
  );
}
