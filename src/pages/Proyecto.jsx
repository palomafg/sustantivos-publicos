import { Link } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { SkipLink } from '../components/SkipLink'
import { useEffect } from 'react'

export default function Proyecto() {
  return (
    <div className="min-h-screen relative overflow-hidden">
      <SkipLink />
      <Navbar />

      <main id="main-content" className="relative pt-32 sm:pt-40 pb-12 sm:pb-16 px-3 sm:px-4 lg:px-6 w-full max-w-none">
        <div className="mx-auto max-w-3xl sm:max-w-4xl px-3 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-6 sm:mb-8 text-black uppercase tracking-[0.05em]">
            Acerca del archivo
          </h2>

          <p className="text-gray-700 leading-relaxed mb-6 sm:mb-8 text-base sm:text-lg">
            Sustantivos Públicos es un archivo abierto sobre la información escrita en la vía pública. Nace de una pregunta: ¿qué palabras habitan nuestras calles y cómo puede un archivo colectivo hacer visible la urbanidad?
          </p>

          <p className="text-gray-700 leading-relaxed mb-6 sm:mb-8 text-base sm:text-lg">
            El proyecto empezó con mis recorridos cotidianos por Buenos Aires. Durante un mes fotografié los sustantivos que aparecían en carteles comerciales, señalética, graffitis, ploteos y letreros luminosos. Me interesaban los sustantivos por lo que hacen: identifican y clasifican nuestro entorno, y las palabras impresas en muros y letreros funcionan como categorías que moldean la vida en sociedad. Esa comunicación es unidireccional, porque quien lee no puede responder. Al aislar cada palabra de su contexto, deja de ser un mensaje y pasa a ser una imagen que se puede mirar, comparar y transformar. Cada una conserva además su materialidad: la tipografía, el color, la superficie y las marcas de desgaste urbano.
          </p>

          <p className="text-gray-700 leading-relaxed mb-6 sm:mb-8 text-base sm:text-lg">
            El archivo se puede ordenar de varias maneras: por el barrio donde se encontró cada palabra, por su letra inicial o por sus rasgos visuales (manuscritas, luminosas, sobre vidrio, con relieve, enredadas, cursivas, stencil, de imprenta). También hay un cuarto criterio, abierto a quienes visitan el sitio, que pueden proponer categorías nuevas. Pero cada orden abre nuevas subdivisiones y ninguno logra ser definitivo. Ese intento de imponer un orden sobre el caos habla de cómo la ciudad intenta clasificarnos, y también de cómo podemos reclasificarla.
          </p>

          <p className="text-gray-700 leading-relaxed mb-6 sm:mb-8 text-base sm:text-lg">
            Al superponer con distintas opacidades todas las imágenes de un grupo, aparecen las hiper-imágenes: composiciones donde las palabras se entremezclan y ya no se leen con precisión, como la escritura urbana vista en capas. Las imágenes originales funcionan como hipotexto, y la hiper-imagen no podría existir sin ellas. Es una forma de volver a sentir la saturación de mensajes que nos rodea cuando caminamos.
          </p>

          <p className="text-gray-700 leading-relaxed mb-6 sm:mb-8 text-base sm:text-lg">
            Lo que empezó como una práctica individual, con más de 200 palabras reunidas, hoy es un archivo colectivo. Cualquier persona puede fotografiar una palabra en la calle y subirla, normalmente a través de un código QR pegado en el espacio público. Cada aporte pasa por una moderación antes de sumarse a los grupos y a las hiper-imágenes. Con cada palabra nueva el archivo cambia y, con él, la ciudad que muestra. No construye una única imagen de Buenos Aires, sino muchas, hechas de lo que cada persona decide mirar.
          </p>

          <p className="text-gray-700 leading-relaxed mb-6 sm:mb-8 text-base sm:text-lg">
            Sustantivos Públicos es un proyecto de Paloma González, desarrollado en el marco de la Licenciatura en Artes Electrónicas de la Universidad Nacional de Tres de Febrero (2026).
          </p>
        </div>

        <footer className="mt-12 sm:mt-16 pt-8 sm:pt-10 border-t border-gray-200 text-gray-600 text-xs sm:text-sm">
          <p>Archivo colectivo de palabras encontradas en la Ciudad Autónoma de Buenos Aires</p>
          <p className="mt-1 text-[10px] sm:text-xs">Paloma González — 2026</p>
        </footer>
      </main>
    </div>
  )
}
