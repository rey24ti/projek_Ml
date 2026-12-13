import { useEffect, useState } from 'react'
import Beranda from './pages/Beranda'
import Eksplorasi from './pages/Eksplorasi'
import Preprocessing from './pages/Preprocessing'
import Performa from './pages/Performa'
import Prediksi from './pages/Prediksi'
import data from './data/dashboard.json'

const MENU = [
  { id: 'beranda', label: 'Beranda', icon: IconHome, page: Beranda },
  { id: 'eksplorasi', label: 'Eksplorasi Data', icon: IconChart, page: Eksplorasi },
  { id: 'preprocessing', label: 'Preprocessing', icon: IconFlow, page: Preprocessing },
  { id: 'performa', label: 'Performa Model', icon: IconTarget, page: Performa },
  { id: 'prediksi', label: 'Prediksi', icon: IconSpark, page: Prediksi },
]

const fromHash = () => {
  const h = window.location.hash.replace('#', '')
  return MENU.some((m) => m.id === h) ? h : 'beranda'
}

export default function App() {
  const [page, setPage] = useState(fromHash)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onHash = () => setPage(fromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (id) => {
    window.location.hash = id
    setPage(id)
    setOpen(false)
    window.scrollTo({ top: 0 })
  }

  const Page = MENU.find((m) => m.id === page).page

  return (
    <div className="app">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-logo">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            </svg>
          </div>
          <div>
            <div className="brand-name">SleepSense</div>
            <div className="brand-sub">Sleep Disorder Classifier</div>
          </div>
        </div>

        <nav className="nav">
          {MENU.map((m) => (
            <button key={m.id} className={`nav-item ${page === m.id ? 'active' : ''}`} onClick={() => go(m.id)}>
              <m.icon />
              {m.label}
            </button>
          ))}
        </nav>

        <div className="side-info">
          <div className="si-row">
            <span>Model</span>
            <b>Random Forest (Tuned)</b>
          </div>
          <div className="si-row">
            <span>Dataset</span>
            <b>Sleep Health & Lifestyle</b>
          </div>
          <div className="si-row">
            <span>Akurasi</span>
            <b>{(data.model.metrics.accuracy * 100).toFixed(2)}%</b>
          </div>
        </div>
        <div className="side-foot">Individual Project · Machine Learning</div>
      </aside>

      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <main className="main">
        <div className="topbar">
          <button className="menu-btn" onClick={() => setOpen(true)} aria-label="Buka menu">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="brand-name">SleepSense</span>
        </div>
        <div className="content">
          <Page go={go} />
        </div>
      </main>
    </div>
  )
}

function Svg({ children }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}
function IconHome() {
  return <Svg><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></Svg>
}
function IconChart() {
  return <Svg><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></Svg>
}
function IconFlow() {
  return <Svg><rect x="3" y="3" width="7" height="6" rx="1.5" /><rect x="14" y="15" width="7" height="6" rx="1.5" /><path d="M6.5 9v3.5a2 2 0 0 0 2 2h9" /></Svg>
}
function IconTarget() {
  return <Svg><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></Svg>
}
function IconSpark() {
  return <Svg><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></Svg>
}
