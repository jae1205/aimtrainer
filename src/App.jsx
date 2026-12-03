import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, matchPath, Navigate, Routes, Route, useLocation } from 'react-router-dom'
import { LanguageProvider, useLanguage } from './contexts/LanguageContext'
import Home from './pages/Home'
import Shop from './pages/Shop'
import DrillList from './pages/DrillList'
import { preloadTest1 } from './routes/preloaders'
import { scheduleAdsenseLoad } from './utils/adsense'
import { releaseTrainingPointerLock } from './utils/trainingEntry'

const Test1 = lazy(preloadTest1)

function RouteFallback() {
  const { lang } = useLanguage()
  return (
    <div className="af-route-loading" role="status">
      {lang === 'kr' ? '사격장 불러오는 중' : 'Loading the range'}
    </div>
  )
}

function TrainingPointerCleanup() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (matchPath('/test1', pathname)) return
    const release = () => {
      if (!matchPath('/test1', window.location.pathname)) releaseTrainingPointerLock()
    }
    release()
    document.addEventListener('pointerlockchange', release)
    return () => document.removeEventListener('pointerlockchange', release)
  }, [pathname])
  return null
}

function App() {
  useEffect(() => {
    scheduleAdsenseLoad()
  }, [])

  return (
    <LanguageProvider>
      <BrowserRouter>
        <TrainingPointerCleanup />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/drills" element={<DrillList />} />
            <Route path="/test1" element={<Test1 />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </LanguageProvider>
  )
}

export default App
