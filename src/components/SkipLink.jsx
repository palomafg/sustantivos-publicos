import { useRef } from 'react'

export function SkipLink({ targetId = 'main-content' }) {
  const targetRef = useRef(null)

  return (
    <>
      <a
        href={`#${targetId}`}
        className="sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 focus:z-[100] focus:bg-white focus:text-black focus:px-4 focus:py-2 focus:font-extrabold focus:text-sm focus:border-black focus:border-2 focus:shadow-lg"
      >
        Saltar al contenido
      </a>
      <div ref={targetRef} id={targetId} tabIndex={-1} />
    </>
  )
}
