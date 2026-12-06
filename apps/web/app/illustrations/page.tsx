import type { Metadata } from 'next';
import { Library } from '@/components/Library';

export const metadata: Metadata = {
  title: 'Isometric illustrations · ollo',
  description: 'Isometric illustrations in Stroke, Fill and Duotone, still, animated and live.',
};

// Also serves /illustrations/<name> (the Worker maps it here: worker/pages.ts).
export default function Page() {
  return <Library initial="/illustrations" />;
}
