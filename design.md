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
- **Barrio**: 24 barrios de CABA ordenados alfabéticamente. Sin opción "Otro" (el usuario solo selecciona de la lista cerrada). Desplegable buscable con filtro en tiempo real. Se cierra al seleccionar un barrio o al hacer clic fuera del contenedor. Se eliminó el botón "Usar mi ubicación actual" por ser poco fiable sin API de reverse geocoding.
- **Categoría visual**: chips predefinidos (estencil, luminoso, manuscrito, imprenta mayúscula, cursiva, sobre vidrio, relieve) + chip "otro" con input de texto libre. Las opciones se derivan dinámicamente de `mockWords.js` con `new Set(mockWords.map(w => w.categoriaVisual)).sort()`.
- **Validación**: mensajes en español bajo cada campo con `role="alert"`, `aria-invalid` en inputs con error, `htmlFor` asociado a cada `<label>`. Email opcional (solo se valida formato si se escribe). Campos obligatorios marcados con `*` rojo. Placeholders: sustantivo "Ej: casa", nombre "Ej: Julian F.", email "ejemplo@correo.com".
- **Navbar**: se reutiliza el componente `Navbar` principal (`bg-white/95 backdrop-blur border-b z-50`). El `<main>` lleva `pt-20 sm:pt-24` para que el Navbar fijo (altura `h-14 sm:h-16`) no tape el formulario.
- **Espaciado**: separación aumentada entre "← Volver al archivo" y el título (`mb-6 sm:mb-8`). Título con margen superior mayor.
- **Ancho en desktop**: `max-w-md sm:max-w-xl lg:max-w-2xl`, padding interno `p-4 sm:p-6 lg:p-8`.
- **Pantalla de éxito**: título "¡Gracias!" (sin "Aporte registrado"). Texto: "Tu aporte quedó registrado y está pendiente de aprobación. Pronto será parte del archivo colectivo." Botón "Aportar otra palabra" usa `window.location.href` para recargar completamente la página (no `navigate`, ya que `navigate('/aportar')` no recarga si ya estás en esa ruta). Botón "Ver el archivo" navega a `/`. Botones con `px-4 sm:px-6 lg:px-8` y separación `gap-4 sm:gap-6 lg:gap-8` en desktop para que el texto no quede pegado a los bordes.
- **Accesibilidad**: todos los `<label>` usan `htmlFor` asociado al `id` del input; inputs con error tienen `aria-invalid`; mensajes de error tienen `role="alert"` y `aria-describedby`; inputs de archivo tienen `aria-label`.
