import type { Metadata } from 'next';
import { Library } from '@/components/Library';

export const metadata: Metadata = {
  title: 'Pricing · ollo',
  description: 'Free, Pro yearly, or Lifetime paid once. For 1, 5 or 15 seats.',
};

export default function Page() {
  return <Library initial="/pricing" />;
}
