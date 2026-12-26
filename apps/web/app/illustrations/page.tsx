import type { Metadata } from 'next';
import { Library } from '@/components/Library';
import { META } from '@/lib/seo';

export const metadata: Metadata = META.illustrations;

// Also serves /illustrations/<name> (the Worker maps it here: worker/pages.ts).
export default function Page() {
  return <Library initial="/illustrations" />;
}
