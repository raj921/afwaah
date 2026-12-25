import type { Metadata } from 'next'
import { Anek_Bangla, Anek_Devanagari, Anek_Kannada, Anek_Latin, Anek_Tamil, Anek_Telugu } from 'next/font/google'
import './globals.css'

const latin = Anek_Latin({ variable: '--font-latin', subsets: ['latin'], axes: ['wdth'] })
const deva = Anek_Devanagari({ variable: '--font-deva', subsets: ['devanagari'], axes: ['wdth'], preload: false })
const beng = Anek_Bangla({ variable: '--font-beng', subsets: ['bengali'], axes: ['wdth'], preload: false })
const taml = Anek_Tamil({ variable: '--font-taml', subsets: ['tamil'], axes: ['wdth'], preload: false })
const telu = Anek_Telugu({ variable: '--font-telu', subsets: ['telugu'], axes: ['wdth'], preload: false })
const knda = Anek_Kannada({ variable: '--font-knda', subsets: ['kannada'], axes: ['wdth'], preload: false })

export const metadata: Metadata = {
  title: 'Afwaah: nobody lied, everyone changed one word',
  description: 'Follow one harmless line through six people and six Indian languages until a whole toy country believes it.',
}

// Night is the default because the story happens at night; a saved choice wins.
const theme = `try{if(localStorage.getItem('theme')==='light')document.documentElement.classList.remove('dark')}catch(e){}`

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" suppressHydrationWarning className={`dark ${[latin, deva, beng, taml, telu, knda].map((f) => f.variable).join(' ')} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
