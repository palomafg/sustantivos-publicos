import { useEffect } from 'react'

export function Modal({ isOpen, onClose, title, showCloseButton = true, children }) {
  // Cerrar con tecla ESC
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-lg shadow-2xl w-full max-w-md sm:max-w-lg p-6 sm:p-8 border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {showCloseButton && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-600 hover:text-gray-900 transition-colors"
            aria-label="Cerrar"
          >
            ×
          </button>
        )}

        {title && (
          <h3 className="text-lg sm:text-xl font-extrabold tracking-tighter leading-none text-black uppercase tracking-[0.05em] mb-6 sm:mb-8">
            {title}
          </h3>
        )}

        {children}
      </div>
    </div>
  )
}
