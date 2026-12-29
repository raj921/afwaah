import type { Metadata } from 'next'
import { Afwaah } from '@/components/afwaah'
import { type Row, scores } from '@/lib/scores'
import results from '../../../stress/results.json'

const TITLE = 'Afwaah: the demo in two and a half minutes'
const DESCRIPTION = 'How one harmless line becomes a rumour in six Indian languages. The narrator speaks English or Hindi.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: 'Afwaah',
    title: TITLE,
    description: DESCRIPTION,
    url: '/demo',
    images: [{ url: '/demo/en.jpg', width: 1280, height: 720, alt: 'Afwaah demo video' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ['/demo/en.jpg'],
  },
}

export default function Page() {
  return <Afwaah start="demo" scores={scores(results as Row[])} />
}
