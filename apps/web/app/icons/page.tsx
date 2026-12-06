import type { Metadata } from 'next';
import { Library } from '@/components/Library';

export const metadata: Metadata = {
  title: 'Icons · ollo',
  description: 'Original icons in Light, Regular, Bold, Fill and Duotone, still or animated. Copy SVG in one click.',
};

// Also serves /icons/animated and /icons/<name> (the Worker maps them here: worker/pages.ts).
export default function Page() {
  return <Library initial="/icons" />;
}
