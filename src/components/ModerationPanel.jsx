import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from './Navbar'
import { supabase } from '../lib/supabase'

export function ModerationPanel() {
  const navigate = useNavigate()
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('todos') // 'todos' | 'pending' | 'approved' | 'rejected'
  const [imageModal, setImageModal] = useState(null) // { url, alt } | null
  const [deleteModal, setDeleteModal] = useState(null) // id del registro a eliminar | null

  // Verificar sesión de administrador al montar
  useEffect(() => {
    checkSession()
  }, [navigate])

  const checkSession = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      navigate('/login')
    }
    setSessionLoading(false)
  }

  // Cargar todos los aportes
  useEffect(() => {
    if (sessionLoading) return
    fetchSubmissions()
  }, [sessionLoading])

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
      alert('Error al cambiar estado: ' + error.message)
      return
    }
    fetchSubmissions()
  }

  const rejectWithReason = async (id) => {
    const motivo = prompt('Motivo del rechazo:')
    if (motivo !== null) {
      await updateStatus(id, 'rejected', motivo)
    }
  }

  const deleteSubmission = async (id) => {
    const { error } = await supabase
      .from('submissions')
      .delete()
      .eq('id', id)

    if (error) {
      alert('Error al eliminar: ' + error.message)
      return
    }
    setDeleteModal(null)
    fetchSubmissions()
  }

  const logout = async () => {
    await supabase.auth.signOut()
    navigate('/todos')
  }

  // Filtrar según el estado seleccionado
  const filtered = filterStatus === 'todos'
    ? submissions
    : submissions.filter((s) => s.status === filterStatus)

  const pendingCount = submissions.filter((s) => s.status === 'pending').length
  const approvedCount = submissions.filter((s) => s.status === 'approved').length
  const rejectedCount = submissions.filter((s) => s.status === 'rejected').length

  if (sessionLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-20 sm:pt-24">
        <p className="text-gray-600">Verificando sesión…</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-20 sm:pt-24">
        <p className="text-gray-600">Cargando envíos…</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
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
                ? 'border-2 border-yellow-500 bg-yellow-200 shadow-[0_0_0_1px_rgba(234,179,8,1)]'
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
                ? 'border-2 border-green-500 bg-green-200 shadow-[0_0_0_1px_rgba(74,222,128,1)]'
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
                ? 'border-2 border-red-500 bg-red-200 shadow-[0_0_0_1px_rgba(248,113,113,1)]'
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

        {filtered.length === 0 && (
          <div className="bg-white p-8 sm:p-12 rounded-lg border border-gray-200 shadow-sm text-center">
            <p className="text-gray-500 text-sm sm:text-base">
              No hay envíos {filterStatus !== 'todos' ? 'con este estado' : 'todavía'}.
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
                  <th className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider">
                    Palabra
                  </th>
                  <th className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider hidden sm:table-cell">
                    Barrio
                  </th>
                  <th className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider hidden sm:table-cell">
                    Categoría
                  </th>
                  <th className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider">
                    Autor
                  </th>
                  <th className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider hidden sm:table-cell">
                    Email
                  </th>
                  <th className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wider text-center w-16 sm:w-20">
                    Eliminar
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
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
                    <td className="px-4 py-3 sm:px-6 sm:py-4 text-sm sm:text-base font-medium text-gray-900">
                      {s.sustantivo}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 text-sm text-gray-600 hidden sm:table-cell">
                      {s.barrio}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 text-sm text-gray-600 hidden sm:table-cell">
                      {s.categoria_visual}
                      {s.categoria_otra && ` (${s.categoria_otra})`}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 text-sm text-gray-600">
                      {s.nombre}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 text-sm text-gray-600 hidden sm:table-cell">
                      {s.email || '—'}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      <select
                        value={s.status}
                        onChange={(e) =>
                          updateStatus(s.id, e.target.value, s.motivo_rechazo)
                        }
                        className="px-2 py-1 text-xs sm:text-sm rounded border border-gray-300 bg-white focus:ring-2 focus:ring-black focus:border-black outline-none cursor-pointer"
                      >
                        <option value="pending">Pendiente</option>
                        <option value="approved">Aprobado</option>
                        <option value="rejected">Rechazado</option>
                      </select>
                      {s.status === 'rejected' && s.motivo_rechazo && (
                        <span className="text-xs text-red-600 block mt-1">
                          {s.motivo_rechazo}
                        </span>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <footer className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-gray-200 text-gray-500 text-xs sm:text-sm">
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
    </div>
  )
}