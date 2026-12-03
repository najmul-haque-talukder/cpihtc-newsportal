import { createRoot } from 'react-dom/client'
import App from './App'
import { api, primeCache } from './lib'
import './index.css'

if (location.pathname === '/') {
    api('/home').then(d => {
        if (!d) return
        if (d.site) {
            primeCache('/site', d.site)
            try { localStorage.setItem('tt_site', JSON.stringify(d.site)) } catch { }
            window.dispatchEvent(new Event('site-primed'))
        }
        if (d.journal) primeCache('/journal?limit=9', d.journal)
        if (d.people) primeCache('/people?limit=4', d.people)
        if (d.memories) primeCache('/memories?limit=4', d.memories)
    }).catch(() => { })
} else if (!location.pathname.startsWith('/admin')) {
    api('/site').catch(() => { })
}

createRoot(document.getElementById('root')!).render(<App />)
