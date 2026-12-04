import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { CriterionSelector } from '../components/CriterionSelector'
import { WordItem } from '../components/WordItem'
import { SkipLink } from '../components/SkipLink'
import { WordDetail } from '../components/WordDetail'
import { supabase } from '../lib/supabase'

export default function CategoriaView() {
  const { categoria } = useParams()
  const navigate = useNavigate()
  const [selectedWordId, setSelectedWordId] = useState(null)

  const [categoriaWords, setCategoriaWords] = useState([])
  const [categoriaLoading, setCategoriaLoading] = useState(true)

  const selectedWord = categoriaWords.find((w) => w.id === selectedWordId) || null

  // Scroll al top al cambiar de categoria
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [categoria])

  // Scroll al top al cambiar de categoria
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [categoria])

  useEffect(() => {
    fetchCategoriaWords()
  }, [categoria])

  const fetchCategoriaWords = async () => {
    const { data, error } = await supabase
      .from('submissions')
      .select('*')
      .eq('status', 'approved')
    if (!error && data) {
      const mapped = data.filter(w => (w.categoria_visual || 'Sin categoría').toLowerCase() === categoria.toLowerCase())
        .map(w => ({
          id: w.id,
          sustantivo: w.sustantivo,
          barrio: w.barrio,
          categoriaVisual: w.categoria_visual,
          fotoUrl: w.foto_url,
          nombreQuienSube: w.nombre,
          aprobado: true,
        }))
      mapped.sort((a, b) => a.sustantivo.localeCompare(b.sustantivo))
      setCategoriaWords(mapped)
    }
    setCategoriaLoading(false)
  }

  if (categoriaLoading) return (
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
              current="visual"
            />
          </div>

          {/* Botón volver arriba izquierda */}
          <div className="mt-2 sm:mt-3 mb-[30px]">
            <button
              onClick={() => navigate('/aspecto')}
              className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              ← Volver
            </button>
          </div>

          {/* Título centrado */}
          <div className="text-center mb-4 sm:mb-6">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tighter leading-none text-black uppercase tracking-[0.05em]">
              {categoria}
            </h2>
          </div>
        </div>

        <div className="relative w-full">
          {categoriaWords.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[50vh] text-center">
              <p className="text-gray-600 text-sm sm:text-base">
                No hay palabras en la categoría <span className="font-medium uppercase">{categoria}</span> todavía.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-1 p-1 w-full">
              {categoriaWords.map((word) => (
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
            words={categoriaWords}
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
