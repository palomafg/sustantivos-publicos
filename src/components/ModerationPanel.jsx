import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from './Navbar'
import { SkipLink } from './SkipLink'
import { Modal } from './Modal'
import { supabase } from '../lib/supabase'

export function ModerationPanel() {
  const navigate = useNavigate()
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('todos') // 'todos' | 'pending' | 'approved' | 'rejected'

  const [imageModal, setImageModal] = useState(null) // { url, alt } | null
  const [deleteModal, setDeleteModal] = useState(null) // id del registro a eliminar | null
  const [errorModal, setErrorModal] = useState(null) // { title, message } | null
  const [rejectReason, setRejectReason] = useState('')
  const [rejectingId, setRejectingId] = useState(null) // id del registro que se está rechazando
  const [selectValues, setSelectValues] = useState({}) // id -> status (estado visual pendiente de confirmar)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortField, setSortField] = useState('created_at') // campo por el que se ordena
  const [sortDir, setSortDir] = useState(null) // 'asc' | 'desc' | null (null = orden por defecto: pendientes primero, luego resto por fecha de revisión)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10) // 10, 20 o 50
  const [currentUser, setCurrentUser] = useState(null) // usuario autenticado (para mostrar quién revisó)
  const [editingId, setEditingId] = useState(null) // id del registro que se está editando
  const [editingField, setEditingField] = useState(null) // campo que se está editando
  const [editValues, setEditValues] = useState({}) // id -> { sustantivo, barrio, categoria_visual, categoria_otra }
  const [savingEdit, setSavingEdit] = useState(null) // id del registro que se está guardando

  // Verificar sesión de administrador al montar
  useEffect(() => {
    checkSession()
  }, [navigate])

  const checkSession = async () => {
    const { data: { session }, error } = await supabase.auth.getSession()
    if (!session || error) {
      navigate('/login')
      return
    }
    const { data: { user } } = await supabase.auth.getUser()
    setCurrentUser(user)
    setSessionLoading(false)
  }

  // Cargar todos los aportes
  useEffect(() => {
    if (sessionLoading) return
    fetchSubmissions()
  }, [sessionLoading])

  // Resetear a la primera página al cambiar filtros o búsqueda
  useEffect(() => {
    setCurrentPage(1)
  }, [filterStatus, searchTerm])

  const fetchSubmissions = async () => {
    const { data, error } = await supabase
      .from('submissions')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error && data) {
      setSubmissions(data)
    }
    setLoading(false)
  }

  const updateStatus = async (id, newStatus, motivoRechazo = null) => {
    const updates = {
      status: newStatus,
      reviewed_at: new Date().toISOString(),
      reviewed_by: currentUser ? currentUser.id : null,
    }
    if (newStatus === 'rejected' && motivoRechazo) {
      updates.motivo_rechazo = motivoRechazo
    } else if (newStatus !== 'rejected') {
      updates.motivo_rechazo = null
    }

    const { error } = await supabase
      .from('submissions')
      .update(updates)
      .eq('id', id)

    if (error) {
      setErrorModal({ title: 'Error al cambiar estado', message: error.message })
      return
    }
    fetchSubmissions()
  }

  // Guardar cambios de edición de campos (palabra, barrio, categoría)
  const saveEdit = async (id) => {
    const values = editValues[id]
    if (!values) return

    setSavingEdit(id)

    const updates = {}
    if (values.sustantivo != null) updates.sustantivo = values.sustantivo.trim()
    if (values.barrio != null) updates.barrio = values.barrio.trim()
    if (values.categoria_visual != null) {
      updates.categoria_visual = values.categoria_visual.trim()
      // Al cambiar la categoría principal, limpiar categoria_otra para evitar duplicación
      updates.categoria_otra = null
    }

    const { error } = await supabase
      .from('submissions')
      .update(updates)
      .eq('id', id)

    setSavingEdit(null)

    if (error) {
      setErrorModal({ title: 'Error al guardar cambios', message: error.message })
      return
    }

    setEditingId(null)
    setEditingField(null)
    setEditValues((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    fetchSubmissions()
  }

  // Formatear fecha en español (ej: "12/05/2026 14:30")
  const formatDate = (isoString) => {
    if (!isoString) return null
    const d = new Date(isoString)
    return d.toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const confirmReject = async () => {
    if (!rejectReason.trim()) {
      setErrorModal({ title: 'Motivo requerido', message: 'Por favor, escribí un motivo para rechazar la palabra.' })
      return
    }
    const id = rejectingId
    setSelectValues((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    setRejectingId(null)
    setRejectReason('')
    await updateStatus(id, 'rejected', rejectReason.trim())
  }

  const deleteSubmission = async (id) => {
    const { error } = await supabase
      .from('submissions')
      .delete()
      .eq('id', id)

    if (error) {
      setErrorModal({ title: 'Error al eliminar', message: error.message })
      return
    }
    setDeleteModal(null)
    fetchSubmissions()
  }

  const logout = async () => {
    await supabase.auth.signOut()
    navigate('/todos')
  }

  const toggleSort = (field) => {
    if (sortField === field) {
      if (sortDir === 'asc') {
        setSortDir('desc')
      } else if (sortDir === 'desc') {
        setSortDir(null) // salir del ordenamiento
      } else {
        setSortDir('asc')
      }
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  // Filtrar según el estado seleccionado y el término de búsqueda
  const search = searchTerm.toLowerCase().trim()
  const filtered = submissions.filter((s) => {
    const matchesStatus = filterStatus === 'todos' || s.status === filterStatus
    const matchesSearch =
      !search ||
      s.sustantivo.toLowerCase().includes(search) ||
      s.barrio.toLowerCase().includes(search) ||
      s.nombre.toLowerCase().includes(search) ||
      (s.email || '').toLowerCase().includes(search) ||
      (s.categoria_visual || '').toLowerCase().includes(search) ||
      (s.categoria_otra || '').toLowerCase().includes(search) ||
      (s.motivo_rechazo || '').toLowerCase().includes(search)
    return matchesStatus && matchesSearch
  })

  // Ordenar resultados filtrados
  const sorted = [...filtered].sort((a, b) => {
    // Orden por defecto: pendientes primero (por fecha de aportado),
    // luego el resto (por fecha de revisión o aportado si no hay revisión)
    if (sortDir === null) {
      const aPending = a.status === 'pending'
      const bPending = b.status === 'pending'
      if (aPending && !bPending) return -1
      if (!aPending && bPending) return 1
      const aDate = aPending ? a.created_at : (a.reviewed_at || a.created_at)
      const bDate = bPending ? b.created_at : (b.reviewed_at || b.created_at)
      return new Date(bDate) - new Date(aDate) // más recientes primero
    }

    // Orden manual por columna seleccionada
    let va = a[sortField]
    let vb = b[sortField]
    if (va == null) va = ''
    if (vb == null) vb = ''
    if (typeof va === 'string') va = va.toLowerCase()
    if (typeof vb === 'string') vb = vb.toLowerCase()
    if (va < vb) return sortDir === 'asc' ? -1 : 1
    if (va > vb) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  // Paginación
  const totalPages = Math.ceil(sorted.length / pageSize) || 1
  if (currentPage > totalPages) setCurrentPage(totalPages)
  const paginated = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const pendingCount = submissions.filter((s) => s.status === 'pending').length
  const approvedCount = submissions.filter((s) => s.status === 'approved').length
  const rejectedCount = submissions.filter((s) => s.status === 'rejected').length

  if (sessionLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center pt-20 sm:pt-24">
        <p className="text-black font-extrabold tracking-tighter uppercase tracking-[0.05em] text-sm sm:text-base">
          Verificando sesión…
        </p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center pt-20 sm:pt-24">
        <p className="text-black font-extrabold tracking-tighter uppercase tracking-[0.05em] text-sm sm:text-base">
          Cargando envíos…
        </p>
      </div>
    )
  }

  return (
    <div id="main-content" className="min-h-screen bg-gray-50 flex flex-col">
      <SkipLink />
      <Navbar />

      <header className="pt-16 sm:pt-20 pb-4 sm:pb-6 border-b border-gray-200 bg-white">
        <div className="w-full px-3 sm:px-4 lg:px-6">
          <div className="flex items-center justify-between h-10 sm:h-12 pt-0 sm:pt-0">
            <button
              onClick={() => navigate('/todos')}
              className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              ← Volver al archivo
            </button>
            <button
              onClick={logout}
              className="text-xs sm:text-sm font-medium text-red-600 hover:text-red-800"
            >
              Cerrar sesión
            </button>
          </div>
          <h2 className="text-center text-xl sm:text-3xl font-extrabold tracking-tighter leading-none text-black uppercase tracking-[0.05em] mt-4 sm:mt-6 mb-4 sm:mb-8">
            Panel de moderación
          </h2>
        </div>
      </header>

      <main className="flex-1 p-3 sm:p-6 lg:p-8">
        {/* Estadísticas con filtro */}
        <div className="grid grid-cols-3 gap-4 mb-6 sm:gap-6 sm:mb-8">
          {/* Pendientes */}
          <div
            className={`relative bg-white rounded-lg border p-4 min-h-[150px] cursor-pointer hover:border-black transition-all duration-200 ${
              filterStatus === 'pending'
                ? 'stat-selected-pending'
                : 'border-gray-200 shadow-sm'
            }`}
            onClick={() =>
              setFilterStatus(filterStatus === 'pending' ? 'todos' : 'pending')
            }
          >
            <div className="flex flex-col items-center justify-center h-full">
              <p className="text-center text-xs sm:text-sm text-yellow-600 uppercase tracking-wider font-semibold mb-2">
                Pendientes
              </p>
              <p className="text-center text-2xl sm:text-4xl font-extrabold text-yellow-800">
                {pendingCount}
              </p>
            </div>
          </div>
          {/* Aprobados */}
          <div
            className={`relative bg-white rounded-lg border p-4 min-h-[150px] cursor-pointer hover:border-black transition-all duration-200 ${
              filterStatus === 'approved'
                ? 'stat-selected-approved'
                : 'border-gray-200 shadow-sm'
            }`}
            onClick={() =>
              setFilterStatus(filterStatus === 'approved' ? 'todos' : 'approved')
            }
          >
            <div className="flex flex-col items-center justify-center h-full">
              <p className="text-center text-xs sm:text-sm text-green-600 uppercase tracking-wider font-semibold mb-2">
                Aprobados
              </p>
              <p className="text-center text-2xl sm:text-4xl font-extrabold text-green-800">
                {approvedCount}
              </p>
            </div>
          </div>
          {/* Rechazados */}
          <div
            className={`relative bg-white rounded-lg border p-4 min-h-[150px] cursor-pointer hover:border-black transition-all duration-200 ${
              filterStatus === 'rejected'
                ? 'stat-selected-rejected'
                : 'border-gray-200 shadow-sm'
            }`}
            onClick={() =>
              setFilterStatus(filterStatus === 'rejected' ? 'todos' : 'rejected')
            }
          >
            <div className="flex flex-col items-center justify-center h-full">
              <p className="text-center text-xs sm:text-sm text-red-600 uppercase tracking-wider font-semibold mb-2">
                Rechazados
              </p>
              <p className="text-center text-2xl sm:text-4xl font-extrabold text-red-800">
                {rejectedCount}
              </p>
            </div>
          </div>
        </div>

        {/* Barra de búsqueda */}
        <div className="mb-6 sm:mb-8">
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar palabra, barrio, autor, email o categoría…"
              className="w-full border border-gray-300 rounded-lg px-3 sm:px-4 py-2 sm:py-3 text-sm focus:ring-2 focus:ring-black focus:border-black outline-none pl-8"
            />
          </div>
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="mt-2 sm:mt-3 text-xs sm:text-sm text-gray-600 hover:text-gray-900 underline underline-offset-4"
            >
              Limpiar búsqueda
            </button>
          )}
        </div>

        {filtered.length === 0 && (
          <div className="bg-white p-8 sm:p-12 rounded-lg border border-gray-200 shadow-sm text-center">
            <p className="text-gray-600 text-sm sm:text-base">
              {searchTerm
                ? `No se encontraron envíos que coincidan con "${searchTerm}".`
                : filterStatus !== 'todos'
                  ? `No hay envíos con este estado.`
                  : 'No hay envíos todavía.'}
            </p>
          </div>
        )}

        {/* Tabla de envíos */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider w-16">
                    Foto
                  </th>
                  <th
                    onClick={() => toggleSort('sustantivo')}
                    className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider cursor-pointer select-none hover:bg-gray-100"
                  >
                    Palabra
                    {sortField === 'sustantivo' && sortDir === 'asc' ? ' ▲' : sortField === 'sustantivo' && sortDir === 'desc' ? ' ▼' : ''}
                  </th>
                  <th
                    onClick={() => toggleSort('barrio')}
                    className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider hidden sm:table-cell cursor-pointer select-none hover:bg-gray-100"
                  >
                    Barrio
                    {sortField === 'barrio' && sortDir === 'asc' ? ' ▲' : sortField === 'barrio' && sortDir === 'desc' ? ' ▼' : ''}
                  </th>
                  <th
                    onClick={() => toggleSort('categoria_visual')}
                    className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider hidden sm:table-cell cursor-pointer select-none hover:bg-gray-100"
                  >
                    Categoría
                    {sortField === 'categoria_visual' && sortDir === 'asc' ? ' ▲' : sortField === 'categoria_visual' && sortDir === 'desc' ? ' ▼' : ''}
                  </th>
                  <th
                    onClick={() => toggleSort('nombre')}
                    className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider cursor-pointer select-none hover:bg-gray-100"
                  >
                    Autor
                    {sortField === 'nombre' && sortDir === 'asc' ? ' ▲' : sortField === 'nombre' && sortDir === 'desc' ? ' ▼' : ''}
                  </th>
                  <th
                    onClick={() => toggleSort('email')}
                    className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider hidden sm:table-cell cursor-pointer select-none hover:bg-gray-100"
                  >
                    Email
                    {sortField === 'email' && sortDir === 'asc' ? ' ▲' : sortField === 'email' && sortDir === 'desc' ? ' ▼' : ''}
                  </th>
                  <th
                    onClick={() => toggleSort('created_at')}
                    className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider hidden sm:table-cell cursor-pointer select-none hover:bg-gray-100"
                  >
                    Aportado
                    {sortField === 'created_at' && sortDir === 'asc' ? ' ▲' : sortField === 'created_at' && sortDir === 'desc' ? ' ▼' : ''}
                  </th>
                  <th
                    onClick={() => toggleSort('status')}
                    className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider cursor-pointer select-none hover:bg-gray-100"
                  >
                    Estado
                    {sortField === 'status' && sortDir === 'asc' ? ' ▲' : sortField === 'status' && sortDir === 'desc' ? ' ▼' : ''}
                  </th>
                  <th
                    onClick={() => toggleSort('reviewed_at')}
                    className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider hidden sm:table-cell cursor-pointer select-none hover:bg-gray-100"
                  >
                    Revisado
                    {sortField === 'reviewed_at' && sortDir === 'asc' ? ' ▲' : sortField === 'reviewed_at' && sortDir === 'desc' ? ' ▼' : ''}
                  </th>
                  <th className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider text-center w-16 sm:w-20">
                    Eliminar
                  </th>
                  <th className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider text-center w-24 sm:w-28 hidden sm:table-cell">
                    Editar
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-3 sm:px-6 sm:py-4 cursor-pointer">
                      <img
                        src={s.foto_url}
                        alt={s.sustantivo}
                        className="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded border border-gray-200"
                        onClick={() =>
                          setImageModal({ url: s.foto_url, alt: s.sustantivo })
                        }
                      />
                    </td>
                    {editingId === s.id && editingField === 'sustantivo' ? (
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <input
                          autoFocus
                          value={editValues[s.id]?.sustantivo ?? s.sustantivo}
                          onChange={(e) => {
                            setEditValues((prev) => ({
                              ...prev,
                              [s.id]: {
                                ...(prev[s.id] || {}),
                                sustantivo: e.target.value,
                              },
                            }))
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEdit(s.id)
                            if (e.key === 'Escape') {
                              setEditingId(null)
                              setEditingField(null)
                              setEditValues((prev) => {
                                const next = { ...prev }
                                delete next[s.id]
                                return next
                              })
                            }
                          }}
                          className="w-full border border-gray-300 rounded px-2 py-1 text-sm sm:text-base font-medium text-gray-900 text-center focus:ring-2 focus:ring-black focus:border-black outline-none bg-white"
                        />
                      </td>
                    ) : (
                      <td
                        className="px-4 py-3 sm:px-6 sm:py-4 text-sm sm:text-base font-medium text-gray-900 text-center cursor-pointer hover:bg-gray-50"
                        onClick={() => {
                          setEditingId(s.id)
                          setEditingField('sustantivo')
                          setEditValues((prev) => ({
                            ...prev,
                            [s.id]: { ...(prev[s.id] || {}), sustantivo: s.sustantivo },
                          }))
                        }}
                      >
                        {s.sustantivo}
                      </td>
                    )}
                    {editingId === s.id && editingField === 'barrio' ? (
                      <td className="px-4 py-3 sm:px-6 sm:py-4 hidden sm:table-cell">
                        <input
                          autoFocus
                          value={editValues[s.id]?.barrio ?? s.barrio}
                          onChange={(e) => {
                            setEditValues((prev) => ({
                              ...prev,
                              [s.id]: {
                                ...(prev[s.id] || {}),
                                barrio: e.target.value,
                              },
                            }))
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEdit(s.id)
                            if (e.key === 'Escape') {
                              setEditingId(null)
                              setEditingField(null)
                              setEditValues((prev) => {
                                const next = { ...prev }
                                delete next[s.id]
                                return next
                              })
                            }
                          }}
                          className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-gray-600 text-center focus:ring-2 focus:ring-black focus:border-black outline-none bg-white"
                        />
                      </td>
                    ) : (
                      <td
                        className="px-4 py-3 sm:px-6 sm:py-4 text-sm text-gray-600 text-center hidden sm:table-cell cursor-pointer hover:bg-gray-50"
                        onClick={() => {
                          setEditingId(s.id)
                          setEditingField('barrio')
                          setEditValues((prev) => ({
                            ...prev,
                            [s.id]: { ...(prev[s.id] || {}), barrio: s.barrio },
                          }))
                        }}
                      >
                        {s.barrio}
                      </td>
                    )}
                    {editingId === s.id && editingField === 'categoria_visual' ? (
                      <td className="px-4 py-3 sm:px-6 sm:py-4 hidden sm:table-cell">
                        <input
                          autoFocus
                          value={editValues[s.id]?.categoria_visual ?? s.categoria_visual}
                          onChange={(e) => {
                            setEditValues((prev) => ({
                              ...prev,
                              [s.id]: {
                                ...(prev[s.id] || {}),
                                categoria_visual: e.target.value,
                              },
                            }))
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEdit(s.id)
                            if (e.key === 'Escape') {
                              setEditingId(null)
                              setEditingField(null)
                              setEditValues((prev) => {
                                const next = { ...prev }
                                delete next[s.id]
                                return next
                              })
                            }
                          }}
                          className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-gray-600 text-center focus:ring-2 focus:ring-black focus:border-black outline-none bg-white"
                        />
                      </td>
                    ) : (
                      <td
                        className="px-4 py-3 sm:px-6 sm:py-4 text-sm text-gray-600 text-center hidden sm:table-cell cursor-pointer hover:bg-gray-50"
                        onClick={() => {
                          setEditingId(s.id)
                          setEditingField('categoria_visual')
                          setEditValues((prev) => ({
                            ...prev,
                            [s.id]: { ...(prev[s.id] || {}), categoria_visual: s.categoria_visual },
                          }))
                        }}
                      >
                        {s.categoria_visual}
                        {s.categoria_otra && s.categoria_otra !== s.categoria_visual && ` (${s.categoria_otra})`}
                      </td>
                    )}
                    <td className="px-4 py-3 sm:px-6 sm:py-4 text-sm text-gray-600">
                      {s.nombre}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 text-sm text-gray-600 hidden sm:table-cell">
                      {s.email || '—'}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 text-sm text-gray-600 hidden sm:table-cell">
                      {formatDate(s.created_at)}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      <select
                        value={selectValues[s.id] ?? s.status}
                        onChange={(e) => {
                          const newStatus = e.target.value
                          if (newStatus === 'rejected') {
                            setRejectingId(s.id)
                            setRejectReason(s.motivo_rechazo || '')
                          } else {
                            setSelectValues({ ...selectValues, [s.id]: newStatus })
                            updateStatus(s.id, newStatus, s.motivo_rechazo)
                          }
                        }}
                        className={`px-2 py-1 text-xs sm:text-sm rounded-full border focus:ring-2 focus:border-black outline-none cursor-pointer text-center ${
                          s.status === 'pending'
                            ? 'bg-yellow-100 border-yellow-300 text-yellow-800 focus:ring-yellow-400'
                            : s.status === 'approved'
                              ? 'bg-green-100 border-green-300 text-green-800 focus:ring-green-400'
                              : 'bg-red-100 border-red-300 text-red-800 focus:ring-red-400'
                        }`}
                      >
                        <option value="pending">Pendiente</option>
                        <option value="approved">Aprobado</option>
                        <option value="rejected">Rechazado</option>
                      </select>
                      {s.status === 'rejected' && s.motivo_rechazo && (
                        <span className="text-xs text-red-600 block mt-1 text-center">
                          {s.motivo_rechazo}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 text-sm text-gray-600 hidden sm:table-cell">
                      {s.reviewed_at ? (
                        <span title={s.reviewed_by || '—'}>
                          {formatDate(s.reviewed_at)}
                          {s.reviewed_by && currentUser && s.reviewed_by === currentUser.id && ' (tú)'}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 text-center w-16 sm:w-20">
                      <button
                        onClick={() => setDeleteModal(s.id)}
                        className="w-8 h-8 sm:w-10 sm:h-10 bg-red-100 hover:bg-red-200 text-red-600 hover:text-red-800 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold transition-colors mx-auto"
                      >
                        ×
                      </button>
                    </td>
                    {editingId === s.id && (
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-center w-24 sm:w-28">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => saveEdit(s.id)}
                            disabled={savingEdit === s.id}
                            className={`px-3 sm:px-4 py-1.5 sm:py-2 bg-black text-white text-xs sm:text-sm font-medium rounded hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                              savingEdit === s.id ? 'bg-gray-400 cursor-not-allowed' : ''
                            }`}
                          >
                            {savingEdit === s.id ? 'Guardando…' : 'Guardar'}
                          </button>
                          <button
                            onClick={() => {
                              setEditingId(null)
                              setEditingField(null)
                              setEditValues((prev) => {
                                const next = { ...prev }
                                delete next[s.id]
                                return next
                              })
                            }}
                            className="px-3 sm:px-4 py-1.5 sm:py-2 text-gray-600 font-medium rounded hover:bg-gray-100 transition-colors"
                          >
                            Cancelar
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Controles de paginación */}
        {filtered.length > 0 && (
          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs sm:text-sm text-gray-600">
              Mostrando <strong>{(currentPage - 1) * pageSize + 1}</strong> a{' '}
              <strong>{Math.min(currentPage * pageSize, filtered.length)}</strong> de{' '}
              <strong>{filtered.length}</strong> envíos
            </div>
            <div className="flex items-center gap-4">
              <label className="text-xs sm:text-sm text-gray-600">Por página:</label>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value))
                  setCurrentPage(1)
                }}
                className="text-xs sm:text-sm border border-gray-300 rounded px-2 py-1 focus:ring-2 focus:ring-black focus:border-black outline-none"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed focus:ring-2 focus:ring-black focus:border-black outline-none transition-colors"
              >
                Anterior
              </button>
              <span className="text-xs sm:text-sm text-gray-600">
                Página {currentPage} de {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed focus:ring-2 focus:ring-black focus:border-black outline-none transition-colors"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}

        <footer className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-gray-200 text-gray-600 text-xs sm:text-sm">
          <p>Sustantivos Públicos — Panel de moderación</p>
        </footer>
      </main>

      {/* Modal para ver foto grande */}
      {imageModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center"
          onClick={() => setImageModal(null)}
        >
          <div
            className="relative max-w-2xl w-full p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setImageModal(null)}
              className="absolute top-0 right-0 z-10 text-white hover:text-gray-300 transition-colors"
            >
              ×
            </button>
            <img
              src={imageModal.url}
              alt={imageModal.alt}
              className="w-full h-auto rounded-lg shadow-2xl border border-gray-700"
            />
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {deleteModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center"
          onClick={() => setDeleteModal(null)}
        >
          <div
            className="relative bg-white rounded-lg shadow-2xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg sm:text-xl font-extrabold tracking-tighter leading-none text-black uppercase tracking-[0.05em] mb-4">
              Eliminar palabra
            </h3>
            <p className="text-gray-600 text-sm sm:text-base mb-6">
              ¿Estás seguro de que querés eliminar este registro permanentemente?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteModal(null)}
                className="px-4 sm:px-6 py-2 sm:py-3 text-gray-600 font-medium rounded hover:bg-gray-100 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => deleteSubmission(deleteModal)}
                className="px-4 sm:px-6 py-2 sm:py-3 bg-red-600 text-white font-medium rounded hover:bg-red-700 transition-colors"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* Modal de motivo de rechazo */}
      {rejectingId && (
        <Modal
          isOpen
          onClose={() => {
            setSelectValues((prev) => {
              const next = { ...prev }
              delete next[rejectingId]
              return next
            })
            setRejectingId(null)
          }}
          title="Rechazar palabra"
        >
          <p className="text-gray-600 text-sm sm:text-base mb-6">
            Ingresá el motivo por el cual se rechaza esta palabra.
          </p>
          <div className="mb-6">
            <label
              htmlFor="reject-reason"
              className="block text-sm sm:text-base font-medium text-gray-700 mb-2"
            >
              Motivo
            </label>
            <textarea
              id="reject-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 sm:px-4 py-2 sm:py-3 text-sm focus:ring-2 focus:ring-black focus:border-black outline-none"
              rows={3}
              placeholder="Ej: no es un sustantivo válido, foto ilegible…"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setRejectingId(null)}
              className="px-4 sm:px-6 py-2 sm:py-3 text-gray-600 font-medium rounded hover:bg-gray-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={confirmReject}
              className="px-4 sm:px-6 py-2 sm:py-3 bg-red-600 text-white font-medium rounded hover:bg-red-700 transition-colors"
            >
              Rechazar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}