import type { Metadata } from 'next';
import { Library } from '@/components/Library';
import { ACCOUNT_TITLE, ACCOUNT_VIEWS, LEGAL_TITLE, LEGAL_VIEWS, isLegalView } from '@/lib/views';
import { LEGAL_DESCRIPTION } from '@/lib/seo';

// One static page per account screen (/signin, /signup, /account …) and legal page (/terms …).
export const dynamicParams = false;
export function generateStaticParams() {
  return [...ACCOUNT_VIEWS, ...LEGAL_VIEWS].map((view) => ({ view }));
}


export async function generateMetadata({ params }: { params: Promise<{ view: string }> }): Promise<Metadata> {
  const { view } = await params;
  const title = isLegalView(view) ? LEGAL_TITLE[view] : (ACCOUNT_TITLE[view] ?? 'ollo');
  // account screens are private to the visitor: keep them out of search results
  return { title: `${title} · ollo`, ...(isLegalView(view) ? { description: LEGAL_DESCRIPTION[view], alternates: { canonical: `/${view}` } } : { robots: { index: false } }) };
}

export default async function Page({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  return <Library initial={`/${view}`} />;
}
