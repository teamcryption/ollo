// Screen names shared by the pages (server) and the client components. No 'use client' here, so
// app/[view]/page.tsx can read the real lists at build time.
export const ACCOUNT_VIEWS = [
  'signin',
  'signup',
  'verify',
  'forgot',
  'reset',
  'welcome',
  'setup-role',
  'setup-use',
  'setup-plan',
  'checkout',
  'done',
  'account',
  'connect-figma',
] as const;
export type AccountView = (typeof ACCOUNT_VIEWS)[number];
export const isAccountView = (h: string): h is AccountView => (ACCOUNT_VIEWS as readonly string[]).includes(h);

export const LEGAL_VIEWS = ['licence', 'terms', 'privacy', 'refunds'] as const;
export type LegalView = (typeof LEGAL_VIEWS)[number];
export const isLegalView = (v: string): v is LegalView => (LEGAL_VIEWS as readonly string[]).includes(v);
export const LEGAL_TITLE: Record<LegalView, string> = {
  licence: 'Licence',
  terms: 'Terms of Service',
  privacy: 'Privacy Policy',
  refunds: 'Refund Policy',
};

/** Page titles of the account screens (prerendered metadata and client navigation). */
export const ACCOUNT_TITLE: Record<string, string> = {
  signin: 'Sign in',
  signup: 'Create your account',
  verify: 'Confirm your email',
  forgot: 'Reset your password',
  reset: 'Choose a new password',
  account: 'Your account',
  checkout: 'Checkout',
  'connect-figma': 'Figma plugin, coming soon',
};
