import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Layout from '../components/Layout'
import { useLanguage } from '../contexts/LanguageContext'
import { preloadTest1 } from '../routes/preloaders'
import { requestTrainingPointerLock } from '../utils/trainingEntry'

const DRILLS = [
  {
    id: 1,
    trainingMode: 'skeet',
    path: '/test1',
    title: { kr: '스키트 트래킹', en: 'Skeet Tracking' },
    desc: {
      kr: '호를 그리며 날아가는 타겟을 60초간 추적해 트래킹 정확도를 측정합니다.',
      en: 'Track arcing targets for 60 seconds to measure tracking accuracy.',
    },
    tag: 'Tracking',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 19 Q8 8 19 5" /><circle cx="19" cy="5" r="2" /><circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
]

function DrillCard({ drill, lang }) {
  return (
    <Link
      to={drill.path}
      onClick={event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        localStorage.setItem('selectedTraining', drill.trainingMode)
        requestTrainingPointerLock()
      }}
      className="af-drill-card block w-full text-left border p-6"
    >
      <div className="flex items-start gap-4">
        <div
          className="af-drill-icon flex-shrink-0 w-12 h-12 flex items-center justify-center"
        >
          {drill.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-base font-bold">{drill.title[lang]}</span>
            <span className="af-drill-tag text-xs px-2 py-0.5 rounded-full font-medium">
              {drill.tag}
            </span>
          </div>
          <p className="af-drill-desc text-sm leading-relaxed">{drill.desc[lang]}</p>
        </div>
        <svg
          width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          className="af-drill-arrow flex-shrink-0 mt-1"
          aria-hidden="true"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </div>
    </Link>
  )
}

function DrillList() {
  const { lang } = useLanguage()
  useEffect(() => {
    preloadTest1().catch(() => {})
  }, [])

  return (
    <Layout>
      <div className="af-drills">
        <div className="max-w-2xl mx-auto px-5 py-16">
          <div className="mb-10">
            <h1 className="text-3xl font-black mb-3">
              {lang === 'kr' ? '사격 모드' : 'Shooting Modes'}
            </h1>
            <p className="af-drill-desc text-sm">
              {lang === 'kr' ? '사격 모드를 선택하고 나만의 기록에 도전하세요.' : 'Choose a shooting mode and challenge your own score.'}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {DRILLS.map((drill) => (
              <DrillCard
                key={drill.id}
                drill={drill}
                lang={lang}
              />
            ))}
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default DrillList
