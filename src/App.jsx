import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Home } from './components/Home'
import Archivo from './pages/Archivo'
import BarrioView from './pages/BarrioView'
import LetraView from './pages/LetraView'
import CategoriaView from './pages/CategoriaView'
import { UploadForm } from './components/UploadForm'
import { ModerationPanel } from './components/ModerationPanel'
import Login from './components/Login'
import Proyecto from './pages/Proyecto'

// Componente interno que escucha los cambios de ruta y actualiza document.title.
// Debe estar dentro de <BrowserRouter> para poder usar useLocation().
function PageTitle() {
  const location = useLocation()

  // Título de la página según la ruta actual
  useEffect(() => {
    const path = location.pathname.replace('/sustantivos-publicos/', '/')
    const titulos = {
      '/': 'Sustantivos Públicos',
      '/todos': 'Sustantivos Públicos - Todos',
      '/ubicacion': 'Sustantivos Públicos - Ubicacion',
      '/a-z': 'Sustantivos Públicos - A-Z',
      '/aspecto': 'Sustantivos Públicos - Aspecto',
      '/aportar': 'Sustantivos Públicos - Aportá una palabra',
      '/moderar': 'Sustantivos Públicos - Panel de moderación',
      '/login': 'Sustantivos Públicos - Iniciar sesión',
      '/acercade': 'Sustantivos Públicos - Acerca del archivo',
    }

    // Rutas dinámicas con parámetros
    if (path.startsWith('/ubicacion/')) {
      const barrio = path.split('/ubicacion/')[1]
      document.title = `Sustantivos Públicos - ${barrio.charAt(0).toUpperCase() + barrio.slice(1)}`
    } else if (path.startsWith('/a-z/')) {
      const letra = path.split('/a-z/')[1]
      document.title = `Sustantivos Públicos - Letra ${letra.toUpperCase()}`
    } else if (path.startsWith('/aspecto/')) {
      const categoria = path.split('/aspecto/')[1]
      document.title = `Sustantivos Públicos - ${categoria.charAt(0).toUpperCase() + categoria.slice(1)}`
    } else {
      document.title = titulos[path] || titulos['/']
    }
  }, [location.pathname])

  return null
}

export default function App() {
  return (
    <BrowserRouter basename="/sustantivos-publicos/">
      <PageTitle />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/todos" element={<Archivo initialCriterion="todos" />} />
        <Route path="/ubicacion" element={<Archivo initialCriterion="barrio" />} />
        <Route path="/a-z" element={<Archivo initialCriterion="alfabeto" />} />
        <Route path="/a-z/:letra" element={<LetraView />} />
        <Route path="/aspecto" element={<Archivo initialCriterion="visual" />} />
        <Route path="/aspecto/:categoria" element={<CategoriaView />} />
        <Route path="/aportar" element={<UploadForm />} />
        <Route path="/moderar" element={<ModerationPanel />} />
        <Route path="/login" element={<Login />} />
        <Route path="/acercade" element={<Proyecto />} />
        <Route path="/ubicacion/:barrio" element={<BarrioView />} />
        <Route path="*" element={<Navigate to="/todos" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
