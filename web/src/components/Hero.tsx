import { useState } from 'react'
import type { Rates } from '../api/types.ts'
import { useLang } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'
import { asset } from '../utils/asset.ts'

export function Hero({ rates }: { rates: Rates }) {
  const { t } = useLang()
  const slides = t.home.slides(rates)
  const [current, setCurrent] = useState(0)
  const go = (index: number) => setCurrent((index + slides.length) % slides.length)

  return (
    <section className="hero" aria-label={t.home.scenes}>
      <div className="hero-pictures">
        {slides.map((s, i) => (
          <img
            key={s.image}
            src={asset(`img/${s.image}.webp`)}
            srcSet={`${asset(`img/${s.image}-s.webp`)} 900w, ${asset(`img/${s.image}.webp`)} 1800w`}
            sizes="(max-width: 860px) 100vw, 800px"
            width={1800}
            height={1020}
            alt={s.alt}
            aria-hidden={i !== current}
            fetchPriority={i === 0 ? 'high' : 'low'}
          />
        ))}
      </div>
      <div className="hero-panel">
        <div className="hero-texts" aria-live="polite">
          {slides.map((s, i) => (
            <div key={s.image} inert={i !== current}>
              <h2>{s.title}</h2>
              <p>{s.text}</p>
              <A className={i === 0 ? 'button' : 'hero-link'} to={s.to}>{s.link}</A>
            </div>
          ))}
        </div>
        <div className="hero-controls">
          <div>
            {slides.map((s, i) => (
              <button key={s.image} type="button" className="dot" aria-label={t.home.scene(i + 1)} aria-current={i === current || undefined} onClick={() => go(i)} />
            ))}
          </div>
          <button type="button" className="arrow" aria-label={t.home.prev} onClick={() => go(current - 1)}><Arrow back /></button>
          <button type="button" className="arrow" aria-label={t.home.next} onClick={() => go(current + 1)}><Arrow /></button>
        </div>
      </div>
    </section>
  )
}

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
    <path d={back ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'} />
  </svg>
)
