import Layout from '../components/Layout'
import { useLanguage } from '../contexts/LanguageContext'
import './Shop.css'
import { useRef, useState } from 'react'
import WeaponPreview from '../components/WeaponPreview'
import { WEAPON_SKINS, getEquippedWeapon } from '../data/weaponSkins'

const COPY = {
  kr: {
    title: '무기 스킨 상점',
    subtitle: '사용할 무기를 선택하세요.',
    count: `${WEAPON_SKINS.length}종`,
  },
  en: {
    title: 'WEAPON SKIN STORE',
    subtitle: 'Choose your weapon.',
    count: `${WEAPON_SKINS.length} WEAPONS`,
  },
}

export default function Shop() {
  const { lang } = useLanguage()
  const c = COPY[lang] || COPY.kr
  const [equipped, setEquipped] = useState(() => getEquippedWeapon().id)
  const pointerStart = useRef(null)
  const equipSkin = (id) => {
    if (equipped === id) return
    localStorage.setItem('weaponSkin', id)
    setEquipped(id)
  }

  return <Layout isLobby>
    <main className="af-store">
      <div className="af-store-world" aria-hidden="true" />
      <div className="af-store-shade" aria-hidden="true" />
      <section className="af-store-shell" aria-labelledby="store-title">
        <header className="af-store-heading">
          <div>
            <h1 id="store-title">{c.title}</h1>
            <p>{c.subtitle}</p>
          </div>
          <span className="af-store-count">{c.count}</span>
        </header>

        <section className="af-store-catalog" aria-label={c.title}>
          <div className="af-skin-grid">
            {WEAPON_SKINS.map(skin => <article
              className={`af-skin-card ${equipped === skin.id ? 'is-equipped' : ''}`}
              key={skin.id}
              role="button"
              tabIndex={0}
              aria-pressed={equipped === skin.id}
              aria-label={`${skin.name[lang] || skin.name.kr} ${equipped === skin.id ? (lang === 'kr' ? '장착 중' : 'equipped') : (lang === 'kr' ? '장착' : 'equip')}`}
              onPointerDown={event => {
                if (event.button === 0) pointerStart.current = { id: skin.id, x: event.clientX, y: event.clientY }
              }}
              onPointerCancel={() => { pointerStart.current = null }}
              onClick={event => {
                const start = pointerStart.current
                pointerStart.current = null
                if (start?.id === skin.id && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return
                equipSkin(skin.id)
              }}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  equipSkin(skin.id)
                }
              }}
            >
              <div className="af-skin-preview" aria-label={`${skin.name[lang] || skin.name.kr} 3D ${lang === 'kr' ? '미리보기' : 'preview'}`}>
                <WeaponPreview src={skin.preview} zoomMultiplier={skin.previewZoom || 1} rotationY={skin.previewRotationY || 0} />
              </div>
              <div className="af-skin-details">
                <span>{skin.collection}</span>
                <h2>{skin.name[lang] || skin.name.kr}</h2>
              </div>
            </article>)}
          </div>
        </section>
      </section>
    </main>
  </Layout>
}
