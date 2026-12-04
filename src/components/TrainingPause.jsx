import { useEffect, useId, useRef } from 'react'

const COPY = {
  kr: {
    paused: '일시정지',
    capture: '마우스 잠금',
    failed: '브라우저에서 마우스 잠금을 허용하지 않았습니다.',
    resume: '계속하기',
    lock: '마우스 잠그기',
  },
  en: {
    paused: 'Paused',
    capture: 'Mouse Capture',
    failed: 'The browser did not allow mouse capture.',
    resume: 'Resume',
    lock: 'Capture Mouse',
  },
}

export default function TrainingPause({ lang, hadPointerLock, captureFailed, onResume }) {
  const titleId = useId()
  const resumeRef = useRef(null)
  const copy = COPY[lang] || COPY.kr

  useEffect(() => {
    resumeRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <div className="af-game-overlay af-pointer-overlay">
      <section className="af-pointer-prompt" aria-labelledby={titleId}>
        <h2 id={titleId}>{hadPointerLock ? copy.paused : copy.capture}</h2>
        {captureFailed && <p className="af-pointer-note" role="status">{copy.failed}</p>}
        <button ref={resumeRef} className="af-pause-resume" type="button" onClick={onResume}>
          {hadPointerLock ? copy.resume : copy.lock}
        </button>
      </section>
    </div>
  )
}
