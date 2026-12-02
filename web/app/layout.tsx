import type { Metadata, Viewport } from 'next'
import { Fraunces, Figtree } from 'next/font/google'
import { SiteHeader } from '@/components/site-header'
import { ClimateProvider } from '@/components/climate/climate-context'
import { SiteFooter } from '@/components/site-footer'
import './globals.css'

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  axes: ['SOFT', 'opsz'],
})
const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree' })

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`) } : {}),
  title: {
    default: 'Samen-Datenbank',
    template: '%s · Samen-Datenbank',
  },
  description:
    'Sammlung von Saatgut-Tüten mit Anbauinformationen: Aussaat, Ernte, Abstände, Keimung und Kalender für Gemüse, Kräuter und Blumen.',
  icons: {
    icon: [
      { url: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/samen-icon.svg?v=2`, type: 'image/svg+xml' },
      { url: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/samen-icon-32.png?v=2`, type: 'image/png', sizes: '32x32' },
    ],
    apple: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/samen-apple-icon.png?v=2`,
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f6f0e1',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de" className={`${fraunces.variable} ${figtree.variable} bg-background`}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <ClimateProvider>
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
        </ClimateProvider>
      </body>
    </html>
  )
}
