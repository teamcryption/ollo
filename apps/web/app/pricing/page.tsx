import type { Metadata } from 'next';
import { Library } from '@/components/Library';

export const metadata: Metadata = {
  title: 'Pricing · ollo',
  description: 'Free, Pro and Lifetime. Pay once, keep it forever.',
};

export default function Page() {
  return <Library initial="/pricing" />;
}
