import type { Metadata } from 'next';
import { Library } from '@/components/Library';
import { META } from '@/lib/seo';

export const metadata: Metadata = { ...META.pricing, alternates: { canonical: '/pricing' } };

export default function Page() {
  return <Library initial="/pricing" />;
}
