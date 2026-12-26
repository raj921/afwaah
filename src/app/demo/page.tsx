import type { Metadata } from 'next'
import { Afwaah } from '@/components/afwaah'
import { type Row, scores } from '@/lib/scores'
import results from '../../../stress/results.json'

export const metadata: Metadata = {
  title: 'Afwaah: the demo in 83 seconds',
  description: 'How one harmless line becomes a rumour in six Indian languages. The narrator speaks English or Hindi.',
}

export default function Page() {
  return <Afwaah start="demo" scores={scores(results as Row[])} />
}
