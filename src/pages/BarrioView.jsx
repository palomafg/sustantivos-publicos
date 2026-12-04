import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { CriterionSelector } from '../components/CriterionSelector'
import { WordItem } from '../components/WordItem'
import { SkipLink } from '../components/SkipLink'
import { WordDetail } from '../components/WordDetail'
import { supabase } from '../lib/supabase'

export default function BarrioView() {
  const { barrio } = useParams()
  const navigate = useNavigate()
  const [selectedWordId, setSelectedWordId] = useState(null)

  const [barrioWords, setBarrioWords] = useState([])
  const [barrioLoading, setBarrioLoading] = useState(true)

  const selectedWord = barrioWords.find((w) => w.id === selectedWordId) || null

  // Scroll al top al cambiar de barrio
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [barrio])

  // Scroll al top al cambiar de barrio
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [barrio])

  useEffect(() => {
    fetchBarrioWords()
  }, [barrio])

  const fetchBarrioWords = async () => {
    const { data, error } = await supabase
      .from('submissions')
      .select('*')
      .eq('status', 'approved')
      .ilike('barrio', barrio)
    if (!error && data) {
      const mapped = data.map(w => ({
        id: w.id,
        sustantivo: w.sustantivo,
        barrio: w.barrio,
        categoriaVisual: w.categoria_visual,
        fotoUrl: w.foto_url,
        nombreQuienSube: w.nombre,
        aprobado: true,
      }))
      mapped.sort((a, b) => a.sustantivo.localeCompare(b.sustantivo))
      setBarrioWords(mapped)
    }
    setBarrioLoading(false)
  }

  if (barrioLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <p className="text-black font-extrabold tracking-tighter uppercase tracking-[0.05em] text-sm sm:text-base">
        Cargando…
      </p>
    </div>
  )

  return (
    <div className="min-h-screen relative overflow-hidden">
      <SkipLink />
      <Navbar />

      <main id="main-content" className="relative pt-60 sm:pt-72 pb-8 sm:pb-12 px-3 sm:px-4 lg:px-6 w-full max-w-none overflow-y-auto">
        {/* CriterionSelector + Header de volver y titulo, pegados uno debajo del otro */}
        <div className="fixed top-[66px] sm:top-[74px] left-0 right-0 z-[60] bg-white px-3 sm:px-4 lg:px-6 w-full">
          {/* CriterionSelector */}
          <div className="border-t border-b border-gray-200 px-3 sm:px-4 py-2 sm:py-3 justify-center items-center">
            <CriterionSelector
              current="barrio"
            />
          </div>

          {/* Botón volver arriba izquierda */}
          <div className="mt-2 sm:mt-3 mb-[30px]">
            <button
              onClick={() => navigate('/ubicacion')}
              className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              ← Volver
            </button>
          </div>

          {/* Título centrado */}
          <div className="text-center mb-4 sm:mb-6">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tighter leading-none text-black uppercase tracking-[0.05em]">
              {barrio}
            </h2>
          </div>
        </div>

        <div className="relative w-full">
          {barrioWords.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[50vh] text-center">
              <p className="text-gray-600 text-sm sm:text-base">
                No hay palabras en <span className="font-medium">{barrio}</span> todavía.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-1 p-1 w-full">
              {barrioWords.map((word) => (
                <WordItem
                  key={word.id}
                  word={word}
                  style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
                  className='word-item relative select-none group cursor-pointer opacity-pulse'
                  onSelect={setSelectedWordId}
                />
              ))}
            </div>
          )}
        </div>

        {selectedWord && (
          <WordDetail
            word={selectedWord}
            words={barrioWords}
            onClose={() => setSelectedWordId(null)}
          />
        )}

        <footer className="mt-10 sm:mt-16 pt-6 sm:pt-8 border-t border-gray-200 text-gray-600 text-xs sm:text-sm">
          <p>Archivo colectivo de la Ciudad Autónoma de Buenos Aires</p>
          <p className="mt-1 text-[10px] sm:text-xs">Paloma González — 2026</p>
        </footer>
      </main>
    </div>
  )
}
