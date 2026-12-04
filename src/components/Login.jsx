import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Navbar } from './Navbar'
import { SkipLink } from './SkipLink'
import { supabase } from '../lib/supabase'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    setLoading(false)

    if (authError) {
      setError(authError.message)
    } else {
      navigate('/moderar')
    }
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4 sm:p-8">
      <SkipLink />
      <div id="main-content" className="max-w-md w-full bg-white rounded-lg shadow-lg border border-gray-200 p-6 sm:p-8">
        <Navbar />

        <div className="text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tighter leading-none text-black uppercase tracking-[0.05em]">
            Iniciar sesión
          </h1>
          <p className="text-gray-600 text-sm sm:text-base mt-2">
            Acceso al panel de moderación
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm sm:text-base font-medium text-gray-700 mb-1 sm:mb-2"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 sm:px-4 py-2 sm:py-3 text-sm focus:ring-2 focus:ring-black focus:border-black outline-none"
              placeholder="tu@correo.com"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm sm:text-base font-medium text-gray-700 mb-1 sm:mb-2"
            >
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 sm:px-4 py-2 sm:py-3 text-sm focus:ring-2 focus:ring-black focus:border-black outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white font-medium py-3 sm:py-4 rounded-lg hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm sm:text-base"
          >
            {loading ? 'Iniciando…' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="mt-6 text-center text-gray-600 text-sm sm:text-base">
          ¿No tenés cuenta? Contactá al administrador del sitio.
        </p>
      </div>
    </div>
  )
}