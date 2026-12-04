import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { useLanguage } from '../contexts/LanguageContext'
import { preloadSkeetTracking, preloadTest1 } from '../routes/preloaders'
import { readTrainingSetup, requestTrainingPointerLock } from '../utils/trainingEntry'
import { getTurnDistance } from '../utils/lookInput'
import './Home.css'

const COPY = {
  kr: {
    rangeTitle: '사격장', rangeSubtitle: '60초 동안 최대한 많은 타겟을 처치하세요.',
    solo: '솔로 사격', round: '60초 훈련', shop: '상점', shopSubtitle: '장비와 스타일을 준비하세요.', preview: '스킨', actions: '사격장 및 상점',
    setup: '감도 설정', dpi: '마우스 DPI', sens: '인게임 감도', close: '닫기', confirm: '저장',
    trainingSelect: '훈련 선택', skeet: '스키트', gridshot: '그리드', tracking: '랜덤 트래킹', smoothTracking: '규칙 트래킹', switching: '동적 스위칭', staticSwitching: '정적 스위칭', dynamicClicking: '동적 클리킹', staticClicking: '정적 클리킹',
    skeetDescription: '움직이는 타겟을 끝까지 추적하세요.', gridshotDescription: '나타나는 3개의 타겟을 빠르게 처치하세요.', trackingDescription: '랜덤하게 움직이는 공을 최대한 오래 따라가세요.', smoothTrackingDescription: '부채꼴로 이동하는 세로 타겟을 따라가세요.', switchingDescription: '움직이는 타겟의 머리를 한 발로 맞추고 빠르게 전환하세요.', staticSwitchingDescription: '고정된 타겟 4개를 한 발씩 맞히고 빠르게 전환하세요.', dynamicClickingDescription: '움직이는 작은 타겟 5개를 정확히 맞히세요.', staticClickingDescription: '고정된 작은 타겟 6개를 빠르게 맞히세요.',
  },
  en: {
    rangeTitle: 'FIRING RANGE', rangeSubtitle: 'Eliminate as many targets as possible in 60 seconds.',
    solo: 'Solo range', round: '60-second drills', shop: 'STORE', shopSubtitle: 'Prepare your gear and style.', preview: 'Skins', actions: 'Range and store',
    setup: 'Sensitivity', dpi: 'MOUSE DPI', sens: 'IN-GAME SENSITIVITY', close: 'Close', confirm: 'Save Settings',
    trainingSelect: 'SELECT TRAINING', skeet: 'SKEET', gridshot: 'GRID', tracking: 'RANDOM TRACKING', smoothTracking: 'SMOOTH TRACKING', switching: 'DYNAMIC SWITCHING', staticSwitching: 'STATIC SWITCHING', dynamicClicking: 'DYNAMIC CLICKING', staticClicking: 'STATIC CLICKING',
    skeetDescription: 'Track moving targets through their full path.', gridshotDescription: 'Eliminate three targets as quickly as possible.', trackingDescription: 'Stay on the randomly moving target for as long as possible.', smoothTrackingDescription: 'Follow a tall target across a sweeping arc.', switchingDescription: 'Land one headshot on a moving target, then switch quickly.', staticSwitchingDescription: 'One-shot four stationary targets and switch quickly.', dynamicClickingDescription: 'Hit five small moving targets precisely.', staticClickingDescription: 'Hit six small stationary targets quickly.',
  },
}

function SetupModal({ copy, onClose, onConfirm }) {
  const { t } = useLanguage()
  const dialogRef = useRef(null)
  const [setup, setSetup] = useState(readTrainingSetup)
  const valid = setup.dpi >= 100 && setup.dpi <= 32000 && setup.valorantSens >= 0.01 && setup.valorantSens <= 10
  const eDPI = valid ? Math.round(setup.dpi * setup.valorantSens) : '—'
  const sens = Number(setup.valorantSens)
  const sensLevel = sens <= 0.10 ? 0 : sens <= 0.25 ? 1 : sens <= 0.30 ? 2 : sens <= 0.35 ? 3 : sens <= 0.40 ? 4 : 5
  const stepSens = (delta) => setSetup({ ...setup, valorantSens: Math.min(10, Math.max(0.01, Number(((sens || 0.5) + delta).toFixed(3)))) })
  useEffect(() => { dialogRef.current.showModal() }, [])
  return <dialog ref={dialogRef} className="af-setup" aria-labelledby="setup-title" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <form onSubmit={e => { e.preventDefault(); if (valid) onConfirm({ dpi: Number(setup.dpi), valorantSens: Number(setup.valorantSens), eDPI }) }}>
      <div className="af-setup-heading">
        <div><span id="setup-title">{copy.setup}</span></div>
        <button type="button" aria-label={copy.close} onClick={onClose}>×</button>
      </div>
      <div className="af-setting-block">
        <div className="af-setting-label"><label htmlFor="player-dpi">{copy.dpi}</label></div>
        <div className="af-presets">{[400, 800, 1600, 3200].map(dpi => <button key={dpi} type="button" aria-pressed={Number(setup.dpi) === dpi} onClick={() => setSetup({ ...setup, dpi })}>{dpi}</button>)}</div>
        <div className="af-number-input"><input id="player-dpi" type="number" min="100" max="32000" required value={setup.dpi} onChange={e => setSetup({ ...setup, dpi: e.target.value })} /><span>DPI</span></div>
      </div>
      <div className="af-setting-block">
        <div className="af-setting-label"><label htmlFor="player-sens">{copy.sens}</label></div>
        <div className="af-sens-input"><button type="button" aria-label={`${copy.sens} −0.01`} onClick={() => stepSens(-0.01)}>−</button><input id="player-sens" type="number" min="0.01" max="10" step="0.001" required value={setup.valorantSens} onChange={e => setSetup({ ...setup, valorantSens: e.target.value })} /><button type="button" aria-label={`${copy.sens} +0.01`} onClick={() => stepSens(0.01)}>+</button></div>
      </div>
      <div className="af-sensitivity"><span>eDPI <strong>{eDPI}</strong></span><span>cm/360° <strong>{valid ? getTurnDistance(setup.dpi, sens).toFixed(1) : '—'}</strong></span><span>{t.level}<strong className="af-sens-level">{valid ? t.sensLevels[sensLevel] : '—'}</strong></span></div>
      <button className="af-button" type="submit" disabled={!valid}>{copy.confirm}</button>
    </form>
  </dialog>
}

function TrainingSelectModal({ copy, onClose, onSelect, onSetup }) {
  const dialogRef = useRef(null)
  useEffect(() => { dialogRef.current.showModal() }, [])
  const trainings = [
    {
      id: 'skeet',
      title: copy.skeet,
      time: '60 SEC',
      description: copy.skeetDescription,
    },
    {
      id: 'gridshot',
      title: copy.gridshot,
      time: '60 SEC',
      description: copy.gridshotDescription,
    },
    {
      id: 'tracking',
      title: copy.tracking,
      time: '60 SEC',
      description: copy.trackingDescription,
    },
    {
      id: 'smoothTracking',
      title: copy.smoothTracking,
      time: '60 SEC',
      description: copy.smoothTrackingDescription,
    },
    {
      id: 'switching',
      title: copy.switching,
      time: '60 SEC',
      description: copy.switchingDescription,
    },
    {
      id: 'staticSwitching',
      title: copy.staticSwitching,
      time: '60 SEC',
      description: copy.staticSwitchingDescription,
    },
    {
      id: 'dynamicClicking',
      title: copy.dynamicClicking,
      time: '60 SEC',
      description: copy.dynamicClickingDescription,
    },
    {
      id: 'staticClicking',
      title: copy.staticClicking,
      time: '60 SEC',
      description: copy.staticClickingDescription,
    },
  ]

  return <dialog ref={dialogRef} className="af-training-select" aria-labelledby="training-select-title"
    onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="af-training-select-panel">
      <div className="af-training-select-heading">
        <h2 id="training-select-title">{copy.trainingSelect}</h2>
        <div className="af-training-select-actions">
          <button type="button" className="af-training-setup-button" onClick={onSetup}>{copy.setup}</button>
          <button type="button" className="af-training-close" aria-label={copy.close} onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </button>
        </div>
      </div>
      <div className="af-training-grid">
        {trainings.map((training) => <button key={training.id} type="button" onClick={() => {
          dialogRef.current.close()
          onSelect(training.id)
        }}>
          <span className="af-training-card-copy"><strong>{training.title}</strong><small>{training.description}</small></span>
          <span className="af-training-time">{training.time}</span>
          <span className="af-training-enter" aria-hidden="true">→</span>
        </button>)}
      </div>
    </div>
  </dialog>
}

function LobbyIcon({ shop = false }) {
  return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    {shop
      ? <><path d="M8 17h32l-2 25H10Z"/><path d="M17 19v-5a7 7 0 0 1 14 0v5"/></>
      : <><circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="5"/><path d="M24 3v12m0 18v12M3 24h12m18 0h12"/></>}
  </svg>
}

export default function Home() {
  const { lang } = useLanguage()
  const c = COPY[lang] || COPY.kr
  const navigate = useNavigate()
  const [showSetup, setShowSetup] = useState(false)
  const [showTrainingSelect, setShowTrainingSelect] = useState(false)
  const [shopPreview, setShopPreview] = useState(false)
  const enterRange = () => {
    setShopPreview(false)
    preloadTest1().catch(() => {})
    preloadSkeetTracking().catch(() => {})
    setShowTrainingSelect(true)
  }
  const handleTrainingSelect = (training) => {
    localStorage.setItem('selectedTraining', training)
    setShowTrainingSelect(false)
    navigate('/test1')
    requestTrainingPointerLock()
  }
  const handleConfirm = (setup) => {
    localStorage.setItem('userSetup', JSON.stringify(setup))
    localStorage.setItem('userSensitivity', (setup.eDPI / 400).toString())
    setShowSetup(false)
  }
  return <Layout isLobby>
    <div className="af-lobby">
      {showTrainingSelect && <TrainingSelectModal copy={c} onClose={() => setShowTrainingSelect(false)} onSelect={handleTrainingSelect} onSetup={() => setShowSetup(true)} />}
      {showSetup && <SetupModal copy={c} onClose={() => setShowSetup(false)} onConfirm={handleConfirm} />}
      <div className="af-world" aria-hidden="true">
        <div className="af-world-image af-world-range" />
        <div className={`af-world-image af-world-shop ${shopPreview ? 'is-visible' : ''}`} />
        <div className="af-world-shade" />
      </div>
      <section className="af-game-stage" aria-labelledby="lobby-title">
        <div className="af-stage-heading">
          <h1 id="lobby-title">{shopPreview ? c.shop : c.rangeTitle}</h1>
          <p className="af-stage-subtitle">{shopPreview ? c.shopSubtitle : c.rangeSubtitle}</p>
        </div>
        <div className="af-lobby-actions" role="group" aria-label={c.actions}>
          <button className="af-lobby-action" type="button"
            onMouseEnter={() => setShopPreview(false)}
            onFocus={() => setShopPreview(false)}
            onClick={enterRange}>
            <LobbyIcon />
            <span className="af-lobby-action-copy"><strong>{c.solo}</strong><span>{c.round}</span></span>
            <span className="af-lobby-action-arrow" aria-hidden="true">→</span>
          </button>
          <button className="af-lobby-action" type="button"
            onMouseEnter={() => setShopPreview(true)}
            onFocus={() => setShopPreview(true)}
            onClick={() => navigate('/shop')}>
            <LobbyIcon shop />
            <span className="af-lobby-action-copy"><strong>{c.shop}</strong><span>{c.preview}</span></span>
            <span className="af-lobby-action-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </section>
    </div>
  </Layout>
}
