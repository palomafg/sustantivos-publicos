import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Navbar } from './Navbar'
import { SkipLink } from './SkipLink'
import { Modal } from './Modal'
import { supabase } from '../lib/supabase'

/* ------------------------------------------------------------------ */
/*  Datos de referencia                                               */
/* ------------------------------------------------------------------ */

const BARRIOS_CABA = [
  'Almagro',
  'Balvanera',
  'Barracas',
  'Belgrano',
  'Boedo',
  'Caballito',
  'Centro',
  'Congreso',
  'Floresta',
  'La Boca',
  'Liniers',
  'Mataderos',
  'Montserrat',
  'Núñez',
  'Palermo',
  'Parque Patricios',
  'Recoleta',
  'Saavedra',
  'San Telmo',
  'Villa Crespo',
  'Villa del Parque',
  'Villa General Mitre',
  'Villa Pueyrredón',
  'Villa Urquiza',
]

/* Tipos MIME permitidos y tamaño máximo para la foto */
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

/* Límite máximo de caracteres para el sustantivo */
const MAX_SUSTANTIVO_CHARS = 50

/* Configuración de compresión de imágenes (lado del cliente) */
const MAX_IMAGE_DIMENSION = 1600 // ancho/alto máximo en píxeles
const IMAGE_QUALITY = 0.7 // calidad JPEG (0 a 1)

/* ------------------------------------------------------------------ */
/*  Compresión de imágenes del lado del cliente                       */
/* ------------------------------------------------------------------ */

/**
 * Comprime una imagen escalándola a un tamaño máximo y convirtiéndola a JPEG
 * con la calidad indicada. Devuelve un File comprimido.
 */
const comprimirImagen = (
  file,
  maxWidth = MAX_IMAGE_DIMENSION,
  maxHeight = MAX_IMAGE_DIMENSION,
  quality = IMAGE_QUALITY
) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = (event) => {
      const img = new Image()
      img.src = event.target.result
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height

        // Escalar manteniendo proporción si supera el máximo
        if (width > maxWidth) {
          height = Math.round(height * (maxWidth / width))
          width = maxWidth
        }
        if (height > maxHeight) {
          width = Math.round(width * (maxHeight / height))
          height = maxHeight
        }

        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('No se pudo comprimir la imagen'))
              return
            }
            const compressedFile = new File([blob], file.name, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            })
            resolve(compressedFile)
          },
          'image/jpeg',
          quality
        )
      }
      img.onerror = () => reject(new Error('Error al leer la imagen'))
    }
    reader.onerror = () => reject(new Error('Error al leer el archivo'))
  })
}

/* ------------------------------------------------------------------ */
/*  Pantalla de éxito                                                 */
/* ------------------------------------------------------------------ */

function SuccessState({ navigate }) {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center py-10 px-4 text-center">
      <div className="bg-green-50 border border-green-100 rounded-xl p-8 sm:p-12 max-w-md w-full">
        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-green-600 font-bold text-lg">✓</span>
        </div>
        <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight mb-2">
          ¡Gracias!
        </h3>
        <p className="text-gray-600 text-sm sm:text-base mb-6 leading-relaxed">
          Tu aporte quedó registrado y está pendiente de aprobación. Pronto será
          parte del archivo colectivo.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 lg:gap-8 justify-center">
          <button
            onClick={() => {
              window.location.reload()
            }}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gray-100 text-gray-900 font-medium py-3 sm:py-4 rounded-lg hover:bg-gray-200 transition-colors text-sm sm:text-base px-4 sm:px-6 lg:px-8"
          >
            Aportar otra palabra
          </button>
          <button
            onClick={() => navigate('/')}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-black text-white font-medium py-3 sm:py-4 rounded-lg hover:bg-gray-800 transition-colors text-sm sm:text-base px-4 sm:px-6 lg:px-8"
          >
            Ver el archivo
          </button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/  Formulario público de carga                                        */
/* ------------------------------------------------------------------ */

export function UploadForm() {
  const navigate = useNavigate()
  const fileInputGalleryRef = useRef(null)
  const fileInputCameraRef = useRef(null)
  const barrioInputRef = useRef(null)

  const [form, setForm] = useState({
    sustantivo: '',
    barrio: '',
    categoriaVisual: '',
    categoriaOtra: '',
    nombre: '',
    email: '',
  })
  const [preview, setPreview] = useState(null)
  const [previewFile, setPreviewFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState({})
  const [errorModal, setErrorModal] = useState(null) // { title, message } | null

  /* Estado de categorías visuales (cargado desde Supabase) */
  const [categoriasDisponibles, setCategoriasDisponibles] = useState([])
  const [categoriasLoading, setCategoriasLoading] = useState(true)

  /* Estado del selector de barrio */
  const [barrioSearch, setBarrioSearch] = useState('')
  const [filteredBarrios, setFilteredBarrios] = useState(BARRIOS_CABA)
  const [barrioDropdownOpen, setBarrioDropdownOpen] = useState(false)
  const [barrioFocusedIndex, setBarrioFocusedIndex] = useState(-1)
  const barrioContainerRef = useRef(null)

  /* ------------------------------------------------------------------ */
  /*  Validación                                                        */
  /* ------------------------------------------------------------------ */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!previewFile) {
      newErrors.foto = 'Seleccioná una foto de la palabra'
    }

    const sustantivoTrim = form.sustantivo.trim()

    if (!sustantivoTrim) {
      newErrors.sustantivo = 'Ingresá el sustantivo'
    } else if (sustantivoTrim.length > MAX_SUSTANTIVO_CHARS) {
      newErrors.sustantivo = `Máximo ${MAX_SUSTANTIVO_CHARS} caracteres`
    }

    if (!form.barrio) {
      newErrors.barrio = 'Seleccioná un barrio'
    } else if (!BARRIOS_CABA.includes(form.barrio)) {
      newErrors.barrio = 'Seleccioná un barrio de la lista'
    }

    if (!form.categoriaVisual) {
      newErrors.categoriaVisual = 'Seleccioná una categoría visual'
    } else if (form.categoriaVisual === 'otro' && !form.categoriaOtra.trim()) {
      newErrors.categoriaVisual = 'Escribí la categoría'
    }

    if (!form.nombre.trim()) {
      newErrors.nombre = 'Ingresá tu nombre'
    }

    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      newErrors.email = 'Ingresá un email válido'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [form, previewFile])

  const clearError = (field) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Barrio: acciones                                                  */
  /* ------------------------------------------------------------------ */

  const selectBarrio = (barrio) => {
    setForm({ ...form, barrio })
    setBarrioSearch(barrio)
    setFilteredBarrios(BARRIOS_CABA)
    setBarrioDropdownOpen(false)
    setBarrioFocusedIndex(-1)
    clearError('barrio')
  }

  const handleBarrioBlur = () => {
    const val = barrioSearch.trim()
    if (BARRIOS_CABA.includes(val)) {
      // Si lo escrito coincide exactamente con un barrio de la lista, lo confirma
      setForm({ ...form, barrio: val })
      clearError('barrio')
    } else if (val && !form.barrio) {
      // Si escribió algo que no está en la lista y no hay barrio seleccionado, limpia
      setBarrioSearch('')
      setForm({ ...form, barrio: '' })
    }
  }

  const handleBarrioKeyDown = (e) => {
    if (!barrioDropdownOpen || filteredBarrios.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setBarrioFocusedIndex((prev) =>
        prev >= filteredBarrios.length - 1 ? 0 : prev + 1
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setBarrioFocusedIndex((prev) =>
        prev <= 0 ? filteredBarrios.length - 1 : prev - 1
      )
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (barrioFocusedIndex >= 0) {
        selectBarrio(filteredBarrios[barrioFocusedIndex])
      }
    } else if (e.key === 'Escape') {
      setBarrioDropdownOpen(false)
      setBarrioFocusedIndex(-1)
    }
  }

  const handleBarrioItemFocus = (index) => {
    setBarrioFocusedIndex(index)
  }

  const handleBarrioItemBlur = () => {
    setBarrioFocusedIndex(-1)
  }

  const handleBarrioSearchChange = (e) => {
    const val = e.target.value
    setBarrioSearch(val)
    setFilteredBarrios(
      BARRIOS_CABA.filter((b) => b.toLowerCase().includes(val.toLowerCase())),
    )
    setBarrioDropdownOpen(true)
    setBarrioFocusedIndex(-1)
    clearError('barrio')
  }

  /* Cerrar desplegable al hacer clic fuera del contenedor de barrio */
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (barrioContainerRef.current && !barrioContainerRef.current.contains(e.target)) {
        setBarrioDropdownOpen(false)
        setBarrioFocusedIndex(-1)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  /* Cargar categorías visuales desde palabras aprobadas en Supabase */
  useEffect(() => {
    const fetchCategorias = async () => {
      try {
        const { data, error } = await supabase
          .from('submissions')
          .select('categoria_visual')
          .eq('status', 'approved')

        if (error) throw error

        const categoriasUnicas = Array.from(
          new Set((data || []).map((s) => s.categoria_visual).filter(Boolean)),
        ).sort()
        setCategoriasDisponibles(categoriasUnicas)
      } catch (err) {
        console.error('Error al cargar categorías:', err)
        setCategoriasDisponibles([])
      } finally {
        setCategoriasLoading(false)
      }
    }

    fetchCategorias()
  }, [])

  /* ------------------------------------------------------------------ */
  /*  Archivo                                                           */
  /* ------------------------------------------------------------------ */

  const handleFileChange = async (e) => {
    const f = e.target.files[0]
    if (f) {
      if (!ALLOWED_IMAGE_TYPES.includes(f.type)) {
        setErrors((prev) => ({
          ...prev,
          foto: 'El archivo debe ser una imagen (JPG, PNG, WEBP o GIF)',
        }))
        return
      }
      if (f.size > MAX_FILE_SIZE) {
        setErrors((prev) => ({
          ...prev,
          foto: 'La imagen no debe superar los 5 MB',
        }))
        return
      }

      // Comprimir la imagen del lado del cliente antes de guardar
      try {
        const compressedFile = await comprimirImagen(f)
        setPreview(URL.createObjectURL(compressedFile))
        setPreviewFile(compressedFile)
        clearError('foto')
      } catch (err) {
        console.error('Error al comprimir imagen:', err)
        setErrors((prev) => ({
          ...prev,
          foto: 'Error al procesar la imagen. Intentalo de nuevo.',
        }))
      }
    }
  }

  const handleRemoveFile = () => {
    if (preview) URL.revokeObjectURL(preview)
    setPreview(null)
    setPreviewFile(null)
    setErrors((prev) => ({ ...prev, foto: 'Seleccioná una foto de la palabra' }))
  }

  /* ------------------------------------------------------------------ */
  /*  Envío                                                             */
  /* ------------------------------------------------------------------ */

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)

    try {
      // 1. Subir la foto a Supabase Storage
      const fileExt = previewFile.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`
      const filePath = `fotos/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('fotos-palabras')
        .upload(filePath, previewFile)

      if (uploadError) throw uploadError

      const { data: urlData } = supabase.storage
        .from('fotos-palabras')
        .getPublicUrl(filePath)

      const fotoUrl = urlData.publicUrl

      // 2. Determinar categoría efectiva
      const categoriaEfectiva =
        form.categoriaVisual === 'otro' ? form.categoriaOtra : form.categoriaVisual

      // 3. Insertar el aporte en la base de datos (estado pending)
      const { error: dbError } = await supabase.from('submissions').insert({
        sustantivo: form.sustantivo.trim(),
        barrio: form.barrio,
        categoria_visual: categoriaEfectiva,
        categoria_otra: form.categoriaVisual === 'otro' ? form.categoriaOtra : null,
        foto_url: fotoUrl,
        nombre: form.nombre.trim(),
        email: form.email.trim() || null,
        status: 'pending',
      })

      if (dbError) throw dbError

      setSubmitting(false)
      setSubmitted(true)
      window.scrollTo(0, 0)
    } catch (error) {
      console.error('Error al enviar:', error)
      setErrorModal({
        title: 'Error al enviar',
        message: 'Hubo un error al enviar tu aporte. Intentalo de nuevo.',
      })
      setSubmitting(false)
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Render                                                            */
  /* ------------------------------------------------------------------ */

  if (submitted) {
    return <SuccessState navigate={navigate} />
  }



  return (
    <div className="min-h-screen bg-white">
      <SkipLink />
      <Navbar />

      <main id="main-content" className="max-w-md sm:max-w-xl lg:max-w-2xl mx-auto pt-20 sm:pt-24 pb-8 sm:pb-12 px-3 sm:px-4 lg:px-8">
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 sm:p-6 lg:p-8">
          <div className="mb-8 sm:mb-12">
            <Link
              to="/todos"
              className="inline-flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900 mb-6 sm:mb-8"
            >
              ← Volver al archivo
            </Link>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2 text-center">
              Aportá una palabra
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            {/* ---------- 1. Foto ---------- */}
            <div>
              <label
                htmlFor="foto-input"
                className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2 flex items-center gap-1"
              >
                Foto de la palabra
                <span className="text-red-500" aria-hidden="true">
                  *
                </span>
              </label>
              <div className="flex flex-col gap-2 sm:gap-3">
                <div className="flex flex-row gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputGalleryRef.current?.click()}
                    className="flex-1 flex flex-col items-center justify-center gap-2 border border-dashed border-gray-300 rounded-lg px-3 sm:px-4 py-4 sm:py-5 text-sm sm:text-base text-gray-600 hover:border-black hover:text-black transition-colors"
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-gray-600 hover:text-black transition-colors"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                    <span>Desde la galería</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputCameraRef.current?.click()}
                    className="lg:hidden flex-1 flex flex-col items-center justify-center gap-2 border border-dashed border-gray-300 rounded-lg px-3 sm:px-4 py-4 sm:py-5 text-sm sm:text-base text-gray-600 hover:border-black hover:text-black transition-colors"
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-gray-600 hover:text-black transition-colors"
                    >
                      <rect x="5" y="7" width="14" height="10" rx="2" ry="2" />
                      <circle cx="12" cy="12" r="2" />
                    </svg>
                    <span>Tomar foto</span>
                  </button>
                </div>
                <input
                  ref={fileInputGalleryRef}
                  id="foto-input-gallery"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Foto desde la galería"
                  aria-invalid={!!errors.foto}
                />
                <input
                  ref={fileInputCameraRef}
                  id="foto-input-camera"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Foto con la cámara"
                  aria-invalid={!!errors.foto}
                />
                {preview && (
                  <div className="flex justify-center mt-2 sm:mt-3 relative inline-block">
                    <img
                      src={preview}
                      alt="Vista previa de la foto"
                      className="w-40 h-40 sm:w-48 sm:h-48 object-cover rounded-lg border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="absolute top-0 right-0 -mt-2 -mr-2 w-6 h-6 bg-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-md hover:bg-red-700 transition-colors z-10"
                      aria-label="Quitar foto"
                    >
                      ×
                    </button>
                  </div>
                )}
                {errors.foto && (
                  <p className="text-xs text-red-500 mt-1" role="alert">
                    {errors.foto}
                  </p>
                )}
              </div>
            </div>

            {/* ---------- 2. Sustantivo ---------- */}
            <div>
              <label
                htmlFor="sustantivo"
                className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2 flex items-center gap-1"
              >
                Sustantivo
                <span className="text-red-500" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                id="sustantivo"
                type="text"
                value={form.sustantivo}
                onChange={(e) => {
                  setForm({ ...form, sustantivo: e.target.value })
                  clearError('sustantivo')
                }}
                placeholder="Ej: casa"
                maxLength={MAX_SUSTANTIVO_CHARS}
                className={`w-full border rounded-lg px-3 sm:px-4 py-2 sm:py-3 text-sm focus:ring-2 focus:ring-black focus:border-black outline-none ${
                  errors.sustantivo
                    ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                    : 'border-gray-300'
                }`}
                required
                aria-invalid={!!errors.sustantivo}
                aria-describedby={errors.sustantivo ? 'error-sustantivo' : undefined}
              />
              <p className="text-xs text-gray-400 text-right mt-1">
                {form.sustantivo.length} / {MAX_SUSTANTIVO_CHARS}
              </p>
              {errors.sustantivo && (
                <p id="error-sustantivo" className="text-xs text-red-500 mt-1" role="alert">
                  {errors.sustantivo}
                </p>
              )}
            </div>

            {/* ---------- 3. Barrio ---------- */}
            <div>
              <label
                htmlFor="barrio-selector"
                className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2 flex items-center gap-1"
              >
                Barrio
                <span className="text-red-500" aria-hidden="true">
                  *
                </span>
              </label>

              {/* Campo de búsqueda / selección */}
              <div className="relative" ref={barrioContainerRef}>
                <input
                  ref={barrioInputRef}
                  id="barrio-selector"
                  type="text"
                  value={barrioSearch}
                  onChange={handleBarrioSearchChange}
                  onBlur={handleBarrioBlur}
                  onFocus={() => {
                    setBarrioDropdownOpen(true)
                    setBarrioFocusedIndex(-1)
                  }}
                  onKeyDown={handleBarrioKeyDown}
                  onClick={(e) => {
                    e.stopPropagation()
                    setBarrioDropdownOpen(true)
                    setBarrioFocusedIndex(-1)
                  }}
                  placeholder="Buscar barrio…"
                  className="w-full border rounded-lg px-3 sm:px-4 py-2 sm:py-3 text-sm focus:ring-2 focus:ring-black focus:border-black outline-none cursor-pointer"
                  aria-invalid={!!errors.barrio}
                  aria-expanded={barrioDropdownOpen}
                  aria-controls="barrio-dropdown"
                />

                {/* Desplegable de barrios */}
                {barrioDropdownOpen && filteredBarrios.length > 0 && (
                  <div
                    id="barrio-dropdown"
                    role="listbox"
                    aria-label="Barrios de CABA"
                    className="absolute z-50 w-full bg-white border border-gray-200 rounded-lg shadow-xl mt-1 max-h-64 overflow-y-auto"
                  >
                    {filteredBarrios.map((b, index) => (
                      <button
                        key={b}
                        type="button"
                        role="option"
                        aria-selected={barrioFocusedIndex === index}
                        tabIndex={barrioFocusedIndex === index ? 0 : -1}
                        onClick={() => selectBarrio(b)}
                        onFocus={() => handleBarrioItemFocus(index)}
                        onBlur={handleBarrioItemBlur}
                        className={`w-full text-left px-3 py-2.5 text-sm border-b border-gray-50 last:border-b-0 ${
                          barrioFocusedIndex === index
                            ? 'bg-gray-100 text-black font-medium'
                            : 'hover:bg-gray-50'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                )}

                {errors.barrio && (
                  <p className="text-xs text-red-500 mt-1" role="alert">
                    {errors.barrio}
                  </p>
                )}
              </div>
            </div>

            {/* ---------- 4. Categoría visual ---------- */}
            <div>
              <label
                htmlFor="categoria-visual"
                className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2 flex items-center gap-1"
              >
                Categoría visual
                <span className="text-red-500" aria-hidden="true">
                  *
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                {categoriasLoading ? (
                  <span className="text-xs text-black font-extrabold tracking-tighter uppercase tracking-[0.05em]">
                    Cargando categorías…
                  </span>
                ) : categoriasDisponibles.length === 0 ? (
                  <span className="text-xs text-gray-600">No hay categorías disponibles.</span>
                ) : (
                  <>
                    {categoriasDisponibles.map((cat) => {
                      const selected = form.categoriaVisual === cat
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            clearError('categoriaVisual')
                            setForm({
                              ...form,
                              categoriaVisual: cat,
                              categoriaOtra: '',
                            })
                          }}
                          className={`px-3 py-1.5 text-xs sm:text-sm rounded-full border transition-colors ${
                            selected
                              ? 'bg-black text-white border-black'
                              : 'bg-white text-gray-600 border-gray-300 hover:border-gray-500'
                          }`}
                        >
                          {cat}
                        </button>
                      )
                    })}
                    {/* Chip "otro" para agregar categoría libre */}
                    <button
                      key="otro"
                      type="button"
                      onClick={() => {
                        clearError('categoriaVisual')
                        setForm({
                          ...form,
                          categoriaVisual: 'otro',
                          categoriaOtra: '',
                        })
                      }}
                      className={`px-3 py-1.5 text-xs sm:text-sm rounded-full border transition-colors ${
                        form.categoriaVisual === 'otro'
                          ? 'bg-black text-white border-black'
                          : 'bg-white text-gray-600 border-gray-300 hover:border-gray-500'
                      }`}
                    >
                      otro
                    </button>
                  </>
                )}
              </div>

              {form.categoriaVisual === 'otro' && (
                <>
                  <input
                    type="text"
                    value={form.categoriaOtra}
                    onChange={(e) => {
                      setForm({ ...form, categoriaOtra: e.target.value })
                      clearError('categoriaVisual')
                    }}
                    placeholder="Escribí la categoría"
                    className={`mt-2 sm:mt-3 w-full border rounded-lg px-3 sm:px-4 py-2 sm:py-3 text-sm focus:ring-2 focus:ring-black focus:border-black outline-none ${errors.categoriaVisual ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-gray-300'}`}
                    aria-invalid={!!errors.categoriaVisual}
                    aria-describedby={errors.categoriaVisual ? 'error-categoria-visual' : undefined}
                  />
                  {errors.categoriaVisual && (
                    <p
                      id="error-categoria-visual"
                      className="text-xs text-red-500 mt-1"
                      role="alert"
                    >
                      {errors.categoriaVisual}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* ---------- 5. Nombre y 6. Email ---------- */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label
                  htmlFor="nombre"
                  className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2 flex items-center gap-1"
                >
                  Tu nombre (público)
                  <span className="text-red-500" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="nombre"
                  type="text"
                  value={form.nombre}
                  onChange={(e) => {
                    setForm({ ...form, nombre: e.target.value })
                    clearError('nombre')
                  }}
                  placeholder="Ej: Julian F."
                  className={`w-full border rounded-lg px-3 sm:px-4 py-2 sm:py-3 text-sm focus:ring-2 focus:ring-black focus:border-black outline-none ${
                    errors.nombre
                      ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                      : 'border-gray-300'
                  }`}
                  required
                  aria-invalid={!!errors.nombre}
                />
                {errors.nombre && (
                  <p className="text-xs text-red-500 mt-1" role="alert">
                    {errors.nombre}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2"
                >
                  Email <span className="text-gray-600 text-xs">(opcional)</span>
                </label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value })
                    clearError('email')
                  }}
                  placeholder="ejemplo@correo.com"
                  className={`w-full border rounded-lg px-3 sm:px-4 py-2 sm:py-3 text-sm focus:ring-2 focus:ring-black focus:border-black outline-none ${
                    errors.email
                      ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                      : 'border-gray-300'
                  }`}
                  aria-invalid={!!errors.email}
                />
                {errors.email && (
                  <p className="text-xs text-red-500 mt-1" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            {/* ---------- Botón enviar ---------- */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 bg-black text-white font-medium py-3 sm:py-4 rounded-lg hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm sm:text-base"
            >
              {submitting ? 'Enviando…' : 'Enviar aporte'}
            </button>
          </form>
        </div>
      </main>

        {/* Modal de error */}
        {errorModal && (
          <Modal
            isOpen={!!errorModal}
            onClose={() => setErrorModal(null)}
            title={errorModal.title}
          >
            <p className="text-gray-600 text-sm sm:text-base mb-6">
              {errorModal.message}
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => setErrorModal(null)}
                className="px-4 sm:px-6 py-2 sm:py-3 bg-black text-white font-medium rounded hover:bg-gray-800 transition-colors"
              >
                Aceptar
              </button>
            </div>
          </Modal>
        )}
      </div>
  )
}
