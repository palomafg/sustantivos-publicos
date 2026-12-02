# Design.md — Sustantivos Públicos

Decisiones de diseño visual y UX tomadas durante el desarrollo.

## 1. Estructura de vistas

### Vistas de listado (Archivo)
- `/todos`, `/ubicacion`, `/a-z`, `/aspecto` usan el componente `Archivo.jsx`.
- Contienen: `Navbar` (fijo arriba), `CriterionSelector` (flotante debajo del Navbar), `WordCloud` (grilla/grupos) y `footer`.
- El `WordCloud` renderiza 3 modos según el criterio:
  - `todos`: grilla aleatoria persistente en `localStorage`.
  - `barrio`: grupos por barrio, slots fijos (15 por barrio, rotación 1 cada 5s).
  - `alfabeto`: grupos por letra inicial, slots fijos (15 por letra, rotación 1 cada 5s).
  - `visual`: grupos por categoría visual, slots fijos (15 por categoría, rotación 1 cada 5s).

### Vistas internas (detalle de grupo)
- `/ubicacion/:barrio`, `/a-z/:letra`, `/aspecto/:categoria` usan `BarrioView.jsx`, `LetraView.jsx` y `CategoriaView.jsx` respectivamente.
- Contienen: `Navbar` (fijo arriba), `CriterionSelector` (fijo debajo del Navbar), header de "← Volver + título" (fijo debajo del CriterionSelector), grilla de `WordItem` y `footer`.
- El `WordDetail` se abre como modal sobre la misma vista, sin cambiar la URL.

## 2. Header fijo en vistas internas

El header de las vistas internas usa `position: fixed` con 3 capas apiladas verticalmente:

```
┌─────────────────────────┐
│       Navbar            │  (z-50, fijo en top-0)
├─────────────────────────┤
│   CriterionSelector     │  (z-60, fijo debajo del Navbar)
├─────────────────────────┤
│  ← Volver    Título     │  (z-20, fijo debajo del CriterionSelector)
├─────────────────────────┤
│                         │
│   Grilla de palabras    │  (scroll libre debajo del header fijo)
│                         │
└─────────────────────────┘
```

- No hay separación visual entre el CriterionSelector y el header de volver+título (quedó pegado, sin gap ni margen).
- El `<main>` lleva `padding-top` para que el contenido no quede oculto debajo del header fijo:
  - Vistas internas: `pt-52` (mobile), `sm:pt-72` (desktop).
  - `Archivo.jsx`: `pt-32 sm:pt-40`.

## 3. Bordes y espaciado

| Elemento | Bordes |
|----------|--------|
| `WordCloud` contenedor principal | Sin borde (se quitó `border border-gray-100`) |
| `CriterionSelector` | `border-t border-b border-gray-200` (conservado) |
| Footer de `Archivo.jsx` | `border-t border-gray-200` (conservado) |
| Separación CriterionSelector ↔ Volver+título | Ninguna (pegados) |

## 4. Comportamiento de scroll

| Acción | Scroll |
|--------|--------|
| Click en cualquier criterio del `CriterionSelector` | `window.scrollTo(0, 0)` — va al principio |
| Click en el mismo criterio activo | `window.scrollTo(0, 0)` — va al principio (mismo comportamiento) |
| Click en un grupo (barrio/letra/categoría) en WordCloud | Guarda `window.scrollY` en `sessionStorage` antes de navegar |
| Click en "← Volver" desde vista interna | Restaura el scroll guardado desde `sessionStorage` |
| Cambio de barrio/letra/categoría dentro de vista interna | `window.scrollTo(0, 0)` — va al principio |

## 5. Navegación de criterios

El `CriterionSelector` en vistas internas (`BarrioView`, `LetraView`, `CategoriaView`) se usa **sin `onChange`**, ya que no hay estado de criterio que mantener. Solo utiliza la navegación interna del componente hacia las rutas base (`/todos`, `/ubicacion`, `/a-z`, `/aspecto`).

El `current` se fija según la vista:
- `BarrioView`: `current="barrio"`
- `LetraView`: `current="alfabeto"`
- `CategoriaView`: `current="visual"`

## 6. Ruta eliminada

- `/visitantes` fue eliminado completamente: ruta en `App.jsx`, entrada en `criterioARuta` y botón en `criteria` de `CriterionSelector.jsx`.

## 7. Paleta y tipografía

- Fuente: `Inter` (Google Fonts), pesos 400, 700, 900.
- Títulos: `font-extrabold`, `tracking-tighter`, `leading-none`, mayúsculas con `tracking-[0.05em]`.
- Colores: fondo blanco, texto negro/gray-900, acentos negro para estados activos.
- Estilo: Suizo / Editorial, mobile-first (difusión por QR en la calle).

## 8. Optimizaciones móviles (mantenidas)

- Límite de 15 palabras por grupo (barrio/letra/categoría).
- Rotación una a la vez cada 5 segundos.
- Slots fijos con claves estables para evitar remounts.
- Crossfade con precarga de imagen (`new Image()`).
- `LazyImage` estable (nunca `src` en `undefined`).
- Clase `no-underline` en nombres de grupo en `WordCloud.jsx`.

## 9. Formulario público de carga (`/aportar`)

- La ruta del formulario público es `/aportar` (renombrada de `/cargar`).
- Se accede desde el `Navbar` mediante el enlace "Aportá una palabra".
- **Título**: "Aportá una palabra" (con tilde, centrado, `font-extrabold tracking-tight`). Se eliminó el subtítulo explicativo para reducir ruido visual.
- **Orden de campos**: 1. Foto, 2. Sustantivo, 3. Barrio, 4. Categoría visual, 5. Nombre, 6. Email.
- **Foto**: dos botones horizontales uno al lado del otro (`flex-1`) con iconos SVG minimalistas estilo editorial (trazo 1.5px, `stroke-linecap-round stroke-linejoin-round`, gris-600 → negro en hover). Botón "Desde la galería" (icono de carpeta con foto) y botón "Tomar foto" (icono de cámara con lente central). Los inputs de archivo usan `sr-only` en lugar de `hidden` para que el navegador pueda activarlos (`capture="environment"` para cámara trasera en móvil). Vista previa centrada (`flex justify-center`) con botón "Quitar foto" (X roja en círculo rojo `bg-red-600 hover:bg-red-700`, esquina superior derecha tocando la esquina de la foto con `top-0 right-0 -mt-2 -mr-2`).
- **Validación de imagen**: antes de aceptar el archivo se verifica que el tipo MIME sea `image/jpeg`, `image/png`, `image/webp` o `image/gif`, y que el tamaño no supere los 5 MB. Mensajes de error en español bajo el campo.
- **Barrio**: 24 barrios de CABA ordenados alfabéticamente. Sin opción "Otro" (el usuario solo selecciona de la lista cerrada). Desplegable buscable con filtro en tiempo real. Se cierra al seleccionar un barrio o al hacer clic fuera del contenedor. Se eliminó el botón "Usar mi ubicación actual" por ser poco fiable sin API de reverse geocoding.
  - **Validación de barrio**: solo se aceptan barrios de la lista cerrada. Al escribir texto que no coincide con ningún barrio de la lista y salir del campo, se limpia la selección. El envío rechaza barrios que no estén en la lista.
  - **Navegación por teclado**: el desplegable de barrio soporta flechas arriba/abajo para navegar, Enter para seleccionar y Escape para cerrar. Estados ARIA (`role="listbox"`, `role="option"`, `aria-selected`, `tabIndex`) para accesibilidad.
- **Categoría visual**: chips cargados dinámicamente desde Supabase (categorías únicas de palabras con `status = 'approved'`, ordenadas alfabéticamente) + chip "otro" con input de texto libre para agregar una categoría nueva. La categoría es obligatoria: si se elige "otro" se requiere escribir el texto libre.
- **Validación**: mensajes en español bajo cada campo con `role="alert"`, `aria-invalid` en inputs con error, `htmlFor` asociado a cada `<label>`. Email opcional (solo se valida formato si se escribe). Campos obligatorios marcados con `*` rojo. Placeholders: sustantivo "Ej: casa", nombre "Ej: Julian F.", email "ejemplo@correo.com".
- **Feedback de error**: al fallar el envío (error de Supabase o red) se muestra el componente `Modal` propio del proyecto en lugar de `alert()` del navegador.
- **Navbar**: se reutiliza el componente `Navbar` principal (`bg-white/95 backdrop-blur border-b z-50`). El `<main>` lleva `pt-20 sm:pt-24` para que el Navbar fijo (altura `h-14 sm:h-16`) no tape el formulario.
- **Espaciado**: separación aumentada entre "← Volver al archivo" y el título (`mb-6 sm:mb-8`). Título con margen superior mayor.
- **Ancho en desktop**: `max-w-md sm:max-w-xl lg:max-w-2xl`, padding interno `p-4 sm:p-6 lg:p-8`.
- **Pantalla de éxito**: título "¡Gracias!" (sin "Aporte registrado"). Texto: "Tu aporte quedó registrado y está pendiente de aprobación. Pronto será parte del archivo colectivo." Botón "Aportar otra palabra" usa `window.location.reload()` para recargar completamente la página (funciona en cualquier despliegue sin depender del basename de Vite). Botón "Ver el archivo" navega a `/`. Botones con `px-4 sm:px-6 lg:px-8` y separación `gap-4 sm:gap-6 lg:gap-8` en desktop para que el texto no quede pegado a los bordes.
- **Accesibilidad**: todos los `<label>` usan `htmlFor` asociado al `id` del input; inputs con error tienen `aria-invalid`; mensajes de error tienen `role="alert"` y `aria-describedby`; inputs de archivo tienen `aria-label`; desplegable de barrio con navegación por teclado y estados ARIA.

## 10. Nueva página `/acercade` (Acerca del archivo)

### Estructura de la vista
- Ruta: `/acercade` → `src/pages/Proyecto.jsx`.
- Contiene: `Navbar` (fijo arriba), título "Acerca del archivo", y el texto completo del proyecto en párrafos (`text-gray-700 leading-relaxed`).
- Footer idéntico al de las demás vistas (`Archivo colectivo de palabras encontradas en la Ciudad Autónoma de Buenos Aires` — `Paloma González — 2026`).

### Decisiones de diseño visual y UX
- Título: `font-extrabold tracking-tight mb-6 sm:mb-8 text-black uppercase tracking-[0.05em]`, tamaño `text-2xl sm:text-3xl`.
- Párrafos: `text-base sm:text-lg`, `leading-relaxed`, `mb-6 sm:mb-8`, color `text-gray-700`.
- Layout: `max-w-3xl sm:max-w-4xl`, centrado con `mx-auto`, padding `px-3 sm:px-6`.
- Espaciado del `<main>`: `pt-32 sm:pt-40 pb-12 sm:pb-16` (coherente con `Archivo.jsx`).
- No contiene secciones adicionales (solo el texto del proyecto), por decisión del autor.
- Enlace en Navbar: "Acerca del archivo", tercer ítem del menú (entre "Aportá una palabra" y "Moderar").

## 11. Panel de moderación (`/moderar`)

### Estructura de la vista
- Ruta: `/moderar` → `src/components/ModerationPanel.jsx`.
- Requiere autenticación: si no hay sesión, redirige a `/login`.
- Ruta de login: `/login` → `src/components/Login.jsx`.
- Componente modal reutilizable: `src/components/Modal.jsx` (overlay oscuro, cierre con ×, clic fuera y tecla ESC).

### Header del panel
- Línea 1: botón "← Volver al archivo" (izquierda) y botón "Cerrar sesión" (derecha).
- Línea 2: título "Panel de moderación" centrado.
- Estilo editorial suizo: título `text-xl sm:text-3xl font-extrabold tracking-tighter leading-none text-black uppercase tracking-[0.05em]`.
- Espaciado: línea 1 con altura reducida (`h-10 sm:h-12`), línea 2 con `mt-4 sm:mt-6 mb-4 sm:mb-8`.

### Estadísticas con filtro
- Tres contenedores en una fila de 3 columnas (`grid-cols-3`), distribuidos a lo ancho de la pantalla.
- Cada contenedor: fondo blanco, borde gris, radio redondeado, altura mínima `min-h-[150px]`, padding `p-4`.
- Texto de la etiqueta: centrado, arriba, en mayúsculas, color según estado (amarillo/verde/rojo).
- Número: centrado vertical y horizontalmente, en grande (`text-2xl sm:text-4xl font-extrabold`), color según estado.
- Al hacer clic en un contenedor, se filtra la tabla por ese estado (Pendientes / Aprobados / Rechazados).
- Al hacer clic nuevamente, se quita el filtro y se muestra "todos".
- El contenedor activo se resalta con fondo coloreado (`bg-yellow-200`, `bg-green-200`, `bg-red-200`), borde de color más intenso (`border-2`) y anillo de color (`ring-2`).

### Barra de búsqueda
- Input de texto sobre la tabla con placeholder "Buscar palabra, barrio, autor, email o categoría…".
- Filtra por: sustantivo, barrio, categoría, categoría otra, autor, email y motivo de rechazo.
- Combina con el filtro de estado activo.
- Botón "Limpiar búsqueda" aparece solo cuando hay texto escrito.

### Tabla de envíos
- Columnas: Foto, Palabra, Barrio, Categoría, Autor, Email, Aportado, Estado, Revisado, Eliminar, Editar.
- Foto: miniatura `w-12 h-12 sm:w-16 sm:h-16`, clickeable para abrir modal de foto grande.
- **Palabra, Barrio, Categoría**: celdas clickeables que se convierten en `<input>` para editar el valor. Los cambios se guardan en Supabase al presionar Enter o el botón "Guardar". Se pueden cancelar con Escape o el botón "Cancelar".
- **Aportado**: fecha `created_at` formateada en español (ej: `12/05/2026 14:30`).
- **Estado**: dropdown (`<select>`) que cambia de color según el valor:
  - Pendiente: fondo amarillo, texto amarillo-800.
  - Aprobado: fondo verde, texto verde-800.
  - Rechazado: fondo rojo, texto rojo-800.
  - Si el estado es Rechazado y hay motivo, se muestra el motivo centrado debajo del select.
- **Revisado**: fecha `reviewed_at` formateada. Muestra "(tú)" si el revisado es el usuario autenticado.
- Ordenamiento: los encabezados de columna son clickeables (ciclo asc → desc → sin orden).
- Eliminar: botón X roja circular que abre un modal de confirmación.
- Modal de eliminación: fondo oscuro `bg-black/80 backdrop-blur-sm`, recuadro blanco centrado con título, mensaje de confirmación, botón Cancelar y botón Eliminar (rojo).
- Columna "Editar": muestra botones "Guardar" y "Cancelar" solo cuando se está editando un registro.

### Paginación
- Select de "Por página" con opciones: 10, 20, 50.
- Botones "Anterior" / "Siguiente" con indicador "Página X de Y".
- Al cambiar filtros o búsqueda, se resetea a la página 1.
- Orden por defecto: las pendientes aparecen primero (ordenadas por fecha de aportado), luego el resto ordenado por fecha de revisión.

### Modal de foto grande
- Al hacer clic en la foto de una fila se abre un modal oscuro (`bg-black/90 backdrop-blur-sm`).
- Imagen a tamaño completo con bordes redondeados y sombra.
- Botón X en la esquina superior derecha para cerrar.
- Clic fuera del recuadro también cierra el modal.

### Modales de feedback (reemplazan alert() y prompt())
- **Modal de error**: muestra título y mensaje con botón "Aceptar". Se usa para errores al cambiar estado o eliminar.
- **Modal de rechazo**: al seleccionar "Rechazado" en el dropdown, se abre un modal con textarea para escribir el motivo. Botones "Cancelar" y "Rechazar".

### Pantalla de login (`/login`)
- Centrada en pantalla, sobre fondo blanco.
- Título "Iniciar sesión" con estilo editorial suizo.
- Campos: Email y Contraseña (ambos obligatorios).
- Botón "Iniciar sesión" en negro.
- Mensaje de error si las credenciales son inválidas.

## 12. Build y despliegue

- **Build**: compila correctamente con `npm run build` (51 módulos transformados, sin errores).
- **Vite config**: `base: '/sustantivos-publicos/'`, `outDir: 'docs'`.
- **Postbuild**: copia `public/404.html` a `docs/404.html` para rutas profundas en GitHub Pages.
- **Despliegue recomendado**: Netlify con variables de entorno `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` configuradas en Site settings → Environment variables.
- **Directorio de publicación**: `docs`.