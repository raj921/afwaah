import type { Metadata } from 'next'
import { Anek_Bangla, Anek_Devanagari, Anek_Gujarati, Anek_Gurmukhi, Anek_Kannada, Anek_Latin, Anek_Malayalam, Anek_Odia, Anek_Tamil, Anek_Telugu } from 'next/font/google'
import './globals.css'

const latin = Anek_Latin({ variable: '--font-latin', subsets: ['latin'], axes: ['wdth'] })
const deva = Anek_Devanagari({ variable: '--font-deva', subsets: ['devanagari'], axes: ['wdth'], preload: false })
const beng = Anek_Bangla({ variable: '--font-beng', subsets: ['bengali'], axes: ['wdth'], preload: false })
const taml = Anek_Tamil({ variable: '--font-taml', subsets: ['tamil'], axes: ['wdth'], preload: false })
const telu = Anek_Telugu({ variable: '--font-telu', subsets: ['telugu'], axes: ['wdth'], preload: false })
const knda = Anek_Kannada({ variable: '--font-knda', subsets: ['kannada'], axes: ['wdth'], preload: false })
const orya = Anek_Odia({ variable: '--font-orya', subsets: ['oriya'], axes: ['wdth'], preload: false })
const mlym = Anek_Malayalam({ variable: '--font-mlym', subsets: ['malayalam'], axes: ['wdth'], preload: false })
const gujr = Anek_Gujarati({ variable: '--font-gujr', subsets: ['gujarati'], axes: ['wdth'], preload: false })
const guru = Anek_Gurmukhi({ variable: '--font-guru', subsets: ['gurmukhi'], axes: ['wdth'], preload: false })

const TITLE = 'Afwaah: nobody lied, everyone changed one word'
const DESCRIPTION = 'Follow one harmless line through six people, each speaking a different Indian language, until a whole toy country believes it.'

export const metadata: Metadata = {
  metadataBase: new URL('https://afwaah.vercel.app'),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: 'Afwaah',
    title: TITLE,
    description: DESCRIPTION,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

// Night is the default because the story happens at night; a saved choice wins.
const theme = `try{if(localStorage.getItem('theme')==='light')document.documentElement.classList.remove('dark')}catch(e){}`

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" suppressHydrationWarning className={`dark ${[latin, deva, beng, taml, telu, knda, orya, mlym, gujr, guru].map((f) => f.variable).join(' ')} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
