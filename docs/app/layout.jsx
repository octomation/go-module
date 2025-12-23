import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import '../kit/styles/index.css'
import { Chrome } from '../kit/chrome.jsx'
import { paletteIndex } from '../kit/content.mjs'
import { site } from '../site.config.mjs'
import { siteUrl } from '../site.mjs'

const base = process.env.BASE_PATH || ''

export const metadata = {
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.description,
  metadataBase: new URL(siteUrl),
  icons: { icon: `${base}/icon.svg` },
}

export const viewport = { themeColor: '#0b0d12', colorScheme: 'dark' }

// Runs before the first paint: marks that the scripts are on, and raises the
// plate for a visitor who comes from a sibling site (#from=<slug>). If the page
// never comes alive, the marks are taken back so that nothing stays hidden.
const boot = `(function(){var d=document.documentElement;d.classList.add('js');try{var m=/[#&]from=([a-z-]+)/.exec(location.hash);if(m){d.dataset.from=m[1];d.dataset.handoff='arrive';history.replaceState(null,'',location.pathname+location.search)}}catch(e){}setTimeout(function(){if(!('live' in d.dataset)){d.classList.remove('js');delete d.dataset.handoff}},6000)})()`

export default async function RootLayout({ children }) {
  return (
    <html lang="en" dir="ltr" data-site={site.kind} style={{ '--accent': site.accent, '--hue': site.hue, '--art': `url(${base}/art/${site.kind}.webp)` }} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <link rel="describedby" type="text/plain" href={`${siteUrl}llms.txt`} />
      </head>
      <body>
        <Chrome site={site} index={await paletteIndex()}>
          {children}
        </Chrome>
      </body>
    </html>
  )
}
