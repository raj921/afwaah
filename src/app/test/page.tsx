import type { Metadata } from 'next'
import { Afwaah } from '@/components/afwaah'
import { type Row, scores } from '@/lib/scores'
import auditions from '../../../stress/auditions.json'
import bus from '../../../stress/bus.json'
import pace from '../../../stress/pace.json'
import results from '../../../stress/results.json'

const TITLE = 'Afwaah: which voice survives the crowd?'
const DESCRIPTION = 'Type a line, pick one of ten Indian languages, and see which words of each Bulbul voice still get through a noisy crowd.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: 'Afwaah',
    title: TITLE,
    description: DESCRIPTION,
    url: '/test',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

export default function Page() {
  return <Afwaah start="test" scores={scores(results as Row[])} auditions={auditions} pace={pace.runs} bus={bus.runs} />
}
