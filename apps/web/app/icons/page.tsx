import type { Metadata } from 'next';
import { Library } from '@/components/Library';
import { META } from '@/lib/seo';

export const metadata: Metadata = META.icons;

// Also serves /icons/animated and /icons/<name> (the Worker maps them here: worker/pages.ts).
export default function Page() {
  return <Library initial="/icons" />;
}
