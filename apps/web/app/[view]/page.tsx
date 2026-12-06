import type { Metadata } from 'next';
import { Library } from '@/components/Library';
import { ACCOUNT_VIEWS, LEGAL_TITLE, LEGAL_VIEWS, isLegalView } from '@/lib/views';

// One static page per account screen (/signin, /signup, /account …) and legal page (/terms …).
export const dynamicParams = false;
export function generateStaticParams() {
  return [...ACCOUNT_VIEWS, ...LEGAL_VIEWS].map((view) => ({ view }));
}

const ACCOUNT_TITLE: Record<string, string> = {
  signin: 'Sign in',
  signup: 'Create your account',
  verify: 'Confirm your email',
  forgot: 'Reset your password',
  reset: 'Choose a new password',
  account: 'Your account',
  checkout: 'Checkout',
};

export async function generateMetadata({ params }: { params: Promise<{ view: string }> }): Promise<Metadata> {
  const { view } = await params;
  const title = isLegalView(view) ? LEGAL_TITLE[view] : (ACCOUNT_TITLE[view] ?? 'ollo');
  // account screens are private to the visitor: keep them out of search results
  return { title: `${title} · ollo`, ...(isLegalView(view) ? {} : { robots: { index: false } }) };
}

export default async function Page({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  return <Library initial={`/${view}`} />;
}
