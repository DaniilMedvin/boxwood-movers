// Открытая коробка: створки начинаются за углами и сходятся внутри. Буквы — те же тонкие линии
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 176 40" role="img" aria-label="Boxwood Movers" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M8 13h22v20H8zM2 7.5l17 15.5 17-15.5" />
      <path d="M52 15v16h6.6a4.3 4.3 0 0 0 0-8.6H52h5.6a3.7 3.7 0 0 0 0-7.4H51" />
      <circle cx="76" cy="23" r="8" />
      <path d="m87 15 12 16m0-16L87 31" />
      <path strokeLinejoin="bevel" d="m102 15 5 16 5-16 5 16 5-16" />
      <circle cx="133" cy="23" r="8" />
      <circle cx="152" cy="23" r="8" />
      <path d="M164 15v16h2.6a8 8 0 0 0 0-16z" />
    </svg>
  )
}
