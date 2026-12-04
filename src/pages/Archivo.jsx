import { useState, useEffect } from 'react'
import { Navbar } from '../components/Navbar'
import { CriterionSelector } from '../components/CriterionSelector'
import { SkipLink } from '../components/SkipLink'
import { WordDetail } from '../components/WordDetail'
import { WordCloud } from '../components/WordCloud'
import { supabase } from '../lib/supabase'

export default function Archivo({ initialCriterion = 'todos' }) {
  const [selectedWordId, setSelectedWordId] = useState(null)
  const [criterion, setCriterion] = useState(initialCriterion)
  const [words, setWords] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Limpiar orden guardado en localStorage para forzar regeneración con datos de Supabase
    try {
      localStorage.removeItem('sustantivos-orden-todos')
    } catch {
      // Ignorar errores
    }
    fetchWords()
  }, [])

  const fetchWords = async () => {
    try {
      const { data, error } = await supabase
        .from('submissions')
        .select('*')
        .eq('status', 'approved')
      if (error) {
        console.error('Error al cargar palabras:', error)
      } else if (data) {
        const mapped = data.map(w => ({
          id: w.id,
          sustantivo: w.sustantivo,
          barrio: w.barrio,
          categoriaVisual: w.categoria_visual,
          fotoUrl: w.foto_url,
          nombreQuienSube: w.nombre,
          aprobado: true,
        }))
        setWords(mapped)
      }
    } catch (err) {
      console.error('Error al conectar con Supabase:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <p className="text-black font-extrabold tracking-tighter uppercase tracking-[0.05em] text-sm sm:text-base">
        Cargando archivo…
      </p>
    </div>
  )

  const selectedWord = words.find(w => w.id === selectedWordId) || null

  return (
    <div className="min-h-screen relative overflow-hidden">
      <SkipLink />
      <Navbar />

      <main id="main-content" className="relative pt-32 sm:pt-40 pb-8 sm:pb-12 px-3 sm:px-4 lg:px-6 w-full max-w-none">
        {/* Selector de criterio flotante debajo del Navbar */}
        <div className="fixed top-[66px] sm:top-[74px] left-0 right-0 z-[60] bg-white/95 backdrop-blur border-t border-b border-gray-200 px-3 sm:px-4 py-2 sm:py-3 justify-center items-center">
          <CriterionSelector
            current={criterion}
            onChange={setCriterion}
          />
        </div>

        <div className="mt-0.5 sm:mt-1 relative w-full min-h-[60vh] sm:min-h-[75vh] overflow-hidden">
          <div className="relative w-full">
            <WordCloud
              words={words}
              criterion={criterion}
              onSelect={setSelectedWordId}
            />
          </div>
          {selectedWord && (
            <WordDetail
              word={selectedWord}
              words={words}
              onClose={() => setSelectedWordId(null)}
            />
          )}
        </div>

        <footer className="mt-10 sm:mt-16 pt-6 sm:pt-8 border-t border-gray-200 text-gray-600 text-xs sm:text-sm">
          <p>Archivo colectivo de palabras encontradas en la Ciudad Autónoma de Buenos Aires</p>
          <p className="mt-1 text-[10px] sm:text-xs">Paloma González — 2026</p>
        </footer>
      </main>
    </div>
  )
}
