import type { Metadata } from 'next'
import { Afwaah } from '@/components/afwaah'
import { type Row, scores } from '@/lib/scores'
import results from '../../../stress/results.json'

export const metadata: Metadata = {
  title: 'Afwaah: which voice survives the crowd?',
  description: 'Type a line, pick one of ten Indian languages, and see which words of each Bulbul voice still get through a noisy crowd.',
}

export default function Page() {
  return <Afwaah start="test" scores={scores(results as Row[])} />
}
