import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { setSoundVolume, getSoundVolume } from '../utils/sounds'
import { CROSSHAIR_OPTIONS } from './Crosshair'
import { useLanguage } from '../contexts/LanguageContext'

function Layout({ children, isTestPage = false, isLobby = false }) {
  const { lang, t, setLang } = useLanguage()

  /* ── Theme ───────────────────────────────────────────────────── */
  const [themeMode] = useState(() => {
    const saved = localStorage.getItem('themeMode')
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
    return 'system'
  })

  useEffect(() => {
    localStorage.setItem('themeMode', themeMode)
    window.dispatchEvent(new CustomEvent('theme-change', { detail: themeMode }))
  }, [themeMode])

  const resolveTheme = (mode) => {
    if (mode === 'system') {
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return mode
  }
  const theme = resolveTheme(themeMode)
  /* ── Test fullscreen ─────────────────────────────────────────── */
  const [testActive, setTestActive] = useState(false)
  const [pointerLocked, setPointerLocked] = useState(false)

  useEffect(() => {
    const onStart = () => setTestActive(true)
    const onEnd = () => { setTestActive(false); setPointerLocked(false) }
    window.addEventListener('test-start', onStart)
    window.addEventListener('test-end', onEnd)
    return () => {
      window.removeEventListener('test-start', onStart)
      window.removeEventListener('test-end', onEnd)
    }
  }, [])

  useEffect(() => {
    if (!isTestPage) return
    const handler = () => setPointerLocked(!!document.pointerLockElement)
    handler()
    document.addEventListener('pointerlockchange', handler)
    return () => document.removeEventListener('pointerlockchange', handler)
  }, [isTestPage])

  /* ── Volume ──────────────────────────────────────────────────── */
  const [volume, setVolumeState] = useState(() => getSoundVolume())

  useEffect(() => {
    setSoundVolume(volume)
    localStorage.setItem('soundVolume', volume.toString())
  }, [volume])

  /* ── Crosshair ───────────────────────────────────────────────── */
  const [crosshair, setCrosshair] = useState(
    () => localStorage.getItem('crosshairType') || 'classic'
  )

  useEffect(() => {
    localStorage.setItem('crosshairType', crosshair)
    window.dispatchEvent(new CustomEvent('crosshair-change', { detail: crosshair }))
  }, [crosshair])

  /* ── Settings panel ──────────────────────────────────────────── */
  const [settingsOpen, setSettingsOpen] = useState(false)
  const settingsRef = useRef(null)
  const settingsCloseRef = useRef(null)

  const uiHidden = isTestPage && testActive && pointerLocked
  const showHeader = !uiHidden || settingsOpen
  const showFooter = !uiHidden

  useEffect(() => {
    const dialog = settingsRef.current
    if (!dialog) return
    if (!settingsOpen) {
      if (dialog.open) dialog.close()
      return
    }

    if (document.pointerLockElement) document.exitPointerLock()
    if (!dialog.open) dialog.showModal()
    settingsCloseRef.current?.focus({ preventScroll: true })
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [settingsOpen])

  return (
    <div className="af-layout" data-theme={theme} data-page={isTestPage ? 'training' : undefined}>
      {/* Navbar */}
      <header
        className={`af-header${isTestPage ? ' is-training' : isLobby ? ' is-overlay' : ''}`}
        style={{
          ...(uiHidden ? {
            transform: showHeader ? 'translateY(0)' : 'translateY(-100%)',
            opacity: showHeader ? 1 : 0,
          } : {}),
        }}
      >
        <div className="af-topbar">

          {/* Logo + Program buttons */}
          <div className="af-brand-position">
            <Link to="/" aria-label="AimForge home" className="af-logo">
              <svg className="af-logo-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="m3 27 11-22h6l-5 10h8l-3 6h-8l-3 6H3Z" fill="currentColor"/><path d="m23 13 6 14h-7l-3-7z" fill="currentColor"/></svg><span>AIMFORGE</span>
            </Link>
          </div>

          {/* Settings button */}
          <div className="af-settings-position">
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              aria-label={lang === 'kr' ? '설정' : 'Settings'}
              aria-expanded={settingsOpen}
              aria-haspopup="dialog"
              aria-controls="game-settings"
              className="af-icon-control"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
            </button>

            {/* Unified settings panel */}
            <dialog
              ref={settingsRef}
              id="game-settings"
              aria-labelledby="game-settings-title"
              className="af-settings-dialog"
              onClose={() => setSettingsOpen(false)}
              onClick={(event) => {
                if (event.target !== event.currentTarget) return
                const bounds = event.currentTarget.getBoundingClientRect()
                if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
                  setSettingsOpen(false)
                }
              }}
            >

              <div className="af-game-settings-title">
                <span id="game-settings-title">{lang === 'kr' ? '게임 설정' : 'Game settings'}</span>
                <button
                  ref={settingsCloseRef}
                  type="button"
                  className="af-icon-control is-close"
                  aria-label={lang === 'kr' ? '설정 닫기' : 'Close settings'}
                  onClick={() => setSettingsOpen(false)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="m6 6 12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>

              <div className="af-settings-divider" />

              {/* ① 언어 */}
              <p className="af-settings-label">{lang === 'kr' ? '언어' : 'Language'}</p>
              <div className="flex gap-2">
                {['kr', 'en'].map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    aria-pressed={lang === l}
                    className="af-settings-option"
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>

              <div className="af-settings-divider" />

              {/* ② 조준선 */}
              <p className="af-settings-label">{t.crosshairLabel}</p>
              <div className="flex gap-2">
                {CROSSHAIR_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setCrosshair(opt.key)}
                    title={opt.label}
                    aria-label={opt.label}
                    aria-pressed={crosshair === opt.key}
                    className="af-settings-option is-preview"
                  >
                    <span>
                      {opt.preview}
                    </span>
                  </button>
                ))}
              </div>

              <div className="af-settings-divider" />

              {/* ③ 효과음 */}
              <p className="af-settings-label">{t.soundLabel}</p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setVolumeState(volume === 0 ? 0.7 : 0)}
                  aria-label={lang === 'kr' ? '효과음 음소거' : 'Mute sound effects'}
                  aria-pressed={volume === 0}
                  className="af-icon-control"
                >
                  {volume === 0 ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                      <line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>
                    </svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                    </svg>
                  )}
                </button>

                <input
                  type="range" min="0" max="1" step="0.01" value={volume}
                  aria-label={t.soundLabel}
                  onChange={(e) => setVolumeState(parseFloat(e.target.value))}
                  className="af-settings-volume"
                />

                <span className="af-settings-percent">
                  {volume === 0 ? 'OFF' : `${Math.round(volume * 100)}%`}
                </span>
              </div>

            </dialog>
          </div>

        </div>
      </header>

      {/* Main */}
      <main className="flex-1 w-full flex flex-col">
        {isTestPage ? (
          <div className="flex-1 flex items-stretch overflow-hidden">{children}</div>
        ) : (
          <div className="w-full">{children}</div>
        )}
      </main>

      {/* Footer */}
      {!isLobby && <footer
        className={`af-layout-footer transition-[transform,opacity] duration-300 ease-in-out ${
          isTestPage ? 'fixed bottom-0 left-0 right-0 z-40' : ''
        }`}
        style={{
          ...(uiHidden ? {
            transform: showFooter ? 'translateY(0)' : 'translateY(100%)',
            opacity: showFooter ? 1 : 0,
          } : {}),
        }}
      >
        <div className="max-w-6xl mx-auto px-5 h-12 flex items-center justify-center">
          <span className="text-xs">© 2026 AimForge</span>
        </div>
      </footer>}
    </div>
  )
}

export default Layout
