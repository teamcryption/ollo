import type { Metadata } from 'next';
import { Library } from '@/components/Library';

export const metadata: Metadata = {
  title: 'Pricing · ollo',
  description: 'Start free, Pro at $19 a year, or Lifetime at $99 once.',
};

export default function Page() {
  return <Library initial="/pricing" />;
}
