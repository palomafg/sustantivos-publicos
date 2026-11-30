import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Leer ruta guardada por el 404.html de GitHub Pages
const params = new URLSearchParams(window.location.search)
const savedPath = params.get('__path')
if (savedPath) {
  const base = '/sustantivos-publicos/'
  const cleanUrl = base + (savedPath.startsWith('/') ? savedPath.slice(1) : savedPath)
  window.history.replaceState({}, '', cleanUrl)
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
