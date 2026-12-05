# AGENTS.md — Sustantivos Públicos

## Contexto del proyecto
Plataforma web interactiva y participativa para archivar palabras encontradas en la vía pública (Ciudad Autónoma de Buenos Aires). Archivo colectivo con moderación manual. Diseño mobile-first para difusión por QR en las calles.

## Stack
- **Frontend**: React 18 + Vite + Tailwind CSS.
- **Backend/BD**: Supabase (PostgreSQL + Storage + Auth).
- **Despliegue frontend**: Netlify (recomendado) o GitHub Pages.
- **Librería Supabase**: `@supabase/supabase-js`.

## Variables de entorno (`.env`)
El archivo `.env` NO se sube a GitHub. Crearlo en la raíz del proyecto con:
```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

## Convenciones
- Código en español para textos de UI; variables/funciones en inglés.
- Commits descriptivos en español.
- No publicar sin aprobación de moderación.

## Optimizaciones móviles aplicadas
El proyecto crasheaba en mobile al cargar `/ubicacion` y la Home por exceso de imágenes en el DOM. Se aplicaron las siguientes correcciones:

1. **Límite de palabras por barrio en `/ubicacion`**: máximo 15 palabras por barrio en la vista de hiper-imagen.
2. **Rotación sutil una a la vez**: cada 5 segundos se reemplaza solo una palabra por barrio (o por slot en Home), no todas a la vez.
3. **Slots fijos**: los componentes mantienen clave estable (`slot-${barrio}-${index}` o `home-slot-${id}`) para que React no desmonte/remonte los `LazyImage` ni cause salto a blanco.
4. **Crossfade suave**: al cambiar una palabra, la actual hace fade-out mientras la entrante hace fade-in (500ms).
5. **Precarga de imagen**: antes del crossfade se descarga la imagen entrante con `new Image()` para evitar parpadeo blanco.
6. **`LazyImage.jsx`**: nunca deja el `src` en `undefined`; siempre expone la URL y usa `loading="lazy"` nativo.
7. **Quitar subrayado de nombres de barrio**: clase `no-underline` en los spans de barrio en `WordCloud.jsx`.

## Conexión al backend (Supabase) — Sesión actual

### Base de datos
Tabla `submissions` creada en Supabase con las siguientes columnas:
- `id` (uuid, primary key)
- `sustantivo` (text, not null)
- `barrio` (text, not null)
- `categoria_visual` (text, not null)
- `categoria_otra` (text, nullable)
- `foto_url` (text, not null)
- `nombre` (text, not null)
- `email` (text, nullable)
- `status` (text, default 'pending', check: pending/approved/rejected)
- `motivo_rechazo` (text, nullable)
- `created_at` (timestamp with time zone, default now())
- `reviewed_at` (timestamp with time zone, nullable)
- `reviewed_by` (uuid, references auth.users, nullable)

### Políticas de seguridad (RLS)
- `submissions` tiene RLS habilitado.
- **Public can read approved submissions**: `SELECT` donde `status = 'approved'`.
- **Public can insert pending submissions**: `INSERT` con `status = 'pending'`.
- **Authenticated users can manage all submissions**: `ALL` para usuarios autenticados.

### Storage
- Bucket público `fotos-palabras` para almacenar imágenes de los aportes.
- Política de lectura pública: `SELECT` donde `bucket_id = 'fotos-palabras'`.
- Política de subida autenticada: `INSERT` donde `bucket_id = 'fotos-palabras'`.

### Autenticación
- Supabase Auth con email + contraseña.
- Solo un usuario administrador puede acceder al panel `/moderar`.
- El panel verifica sesión con `supabase.auth.getSession()` y redirige a `/login` si no hay sesión.

## Archivos clave
- `src/` — componentes React.
- `src/lib/supabase.js` — cliente de Supabase configurado con variables de entorno.
- `src/components/WordSlot.jsx` — slot con crossfade para vista de barrio (`/ubicacion`) y grupos por letra/categoría.
- `src/components/HomeSlot.jsx` — slot con crossfade para la Home (`/`).
- `src/components/LazyImage.jsx` — imagen lazy que nunca deja src en undefined.
- `src/components/Modal.jsx` — modal reutilizable con estilo suizo/editorial (overlay oscuro, cierre con ×, clic fuera y tecla ESC).
- `src/components/Navbar.jsx` — navegación principal con enlaces: Archivo, Aportá una palabra, Acerca del archivo, Moderar.
- `src/components/CriterionSelector.jsx` — selector de criterio (Todos, Ubicación, A-Z, Aspecto).
- `src/components/UploadForm.jsx` — formulario público de carga (`/aportar`). Conectado a Supabase Storage y tabla `submissions`.
- `src/components/ModerationPanel.jsx` — panel de administración (`/moderar`). Lista, aprueba, rechaza y elimina aportes. Incluye login (`Login.jsx`).
- `src/components/Login.jsx` — pantalla de inicio de sesión para administrador.
- `src/pages/Archivo.jsx` — vista pública del archivo. Lee palabras aprobadas de Supabase.
- `src/pages/BarrioView.jsx` — vista de palabras de un barrio (`/ubicacion/:barrio`). Conectado a Supabase.
- `src/pages/LetraView.jsx` — vista de palabras de una letra (`/a-z/:letra`). Conectado a Supabase.
- `src/pages/CategoriaView.jsx` — vista de palabras de una categoría visual (`/aspecto/:categoria`). Conectado a Supabase.
- `src/pages/Proyecto.jsx` — página "Acerca del archivo".
- `src/pages/WordDetail.jsx` — detalle de palabra como modal.
- `plan.md` — plan de desarrollo.
- `design.md` — decisiones de diseño visual y UX.

## Decisiones de sesión — WordDetail como modal sobre la misma página
- **WordDetail solo como modal**: se eliminó la ruta `/palabra/:id` y su uso como página independiente. `WordDetail` siempre se abre como superposición sobre la misma vista (`Archivo`, `BarrioView`, `LetraView` o `CategoriaView`), sin recargar ni cambiar la URL. Al cerrar, solo se pone `selectedWordId = null`.
- **Eliminado fallback de navegación**: se quitó `useParams`, `useNavigate` y `mockWords` de `WordDetail.jsx`. También se eliminó el `navigate('/palabra/${word.id}')` que quedaba como fallback en `WordItem.jsx` cuando no se pasa `onSelect`.
- **Página base siempre renderizada**: en `Archivo.jsx`, `BarrioView.jsx`, `LetraView.jsx` y `CategoriaView.jsx` se eliminaron los condicionales `{!selectedWord && ...}` alrededor de `Navbar`, `CriterionSelector`, `WordCloud` y `footer`. Todos siguen visibles detrás del modal.
- **Overlay del modal**: `bg-black/30 backdrop-blur-sm` con `z-[99]`, sobre el contenido de página base pero debajo del recuadro blanco (`z-[100]`). Hacer clic fuera del recuadro cierra el modal.
- **CriterionSelector flotante**: se mueve dentro de un `<div fixed>` debajo del `Navbar`, con bordes gris claro arriba/abajo (`border-t border-b border-gray-200`), fondo blanco semi-transparente (`bg-white/95 backdrop-blur`) y centrado verticalmente (`items-center`).
- **Espaciado selector ↔ WordCloud**: `mt-0.5 sm:mt-1` en `Archivo.jsx`.
- **Orden aleatorio persistente para "Todos"**: en `WordCloud.jsx` el orden aleatorio de la grilla "Todos" se genera una sola vez y se guarda en `localStorage` bajo la clave `sustantivos-orden-todos`. Persiste hasta que el usuario borre la memoria del navegador. Al montar `Archivo.jsx` se limpia este `localStorage` para regenerar el orden con datos actuales de Supabase.
- **Rutas profundas en GitHub Pages**: se agregó `docs/404.html` como copia de `docs/index.html` y un script `postbuild` en `package.json` que lo regenera tras cada `npm run build`. Esto permite acceder directo a rutas como `/todos`, `/ubicacion`, `/ubicacion/:barrio`, `/a-z`, `/a-z/:letra`, `/aspecto`, `/aspecto/:categoria` sin error 404.
- **Link "archivo colectivo" en WordDetail**: lleva a la home (`/`).
- **Nuevas rutas del archivo**:
  - `/` → Home
  - `/todos` → Archivo con criterio "Todos"
  - `/ubicacion` → Archivo con criterio "Ubicación"
  - `/ubicacion/:barrio` → Vista de barrio
  - `/a-z` → Archivo con criterio "A-Z"
  - `/a-z/:letra` → Vista de palabras de una letra
  - `/aspecto` → Archivo con criterio "Aspecto"
  - `/aspecto/:categoria` → Vista de palabras de una categoría visual
  - `/aportar` → Formulario público de carga (antes `/cargar`)
  - `/moderar` → Panel de moderación (requiere autenticación)
  - `/login` → Inicio de sesión de administrador
  - `/acercade` → Acerca del archivo
  - `*` → redirect a `/todos`
  - (Ruta `/visitantes` eliminada completamente)

## Decisiones de sesión — Vistas internas (barrio, letra, categoría)
- **Header fijo en vistas internas**: `BarrioView`, `LetraView` y `CategoriaView` tienen un header con `position: fixed` que contiene: `CriterionSelector` + botón "← Volver" + título del grupo, pegados sin separación.
- **Orden visual**: Navbar → CriterionSelector → Volver + título → grilla de palabras.
- **padding-top del `<main>` en vistas internas**: `pt-52` (mobile), `sm:pt-72` (desktop).
- **padding-top del `<main>` en `Archivo.jsx`**: `pt-32 sm:pt-40` (sin cambios).
- **Scroll al cambiar de grupo**: `window.scrollTo(0, 0)` al cambiar de barrio/letra/categoría en las vistas internas.
- **Scroll al hacer click en CriterionSelector**: `window.scrollTo(0, 0)` en `handleChange` de `CriterionSelector.jsx` (incluye click en el mismo criterio activo).
- **Restauración de scroll al volver**: `WordCloud.jsx` guarda `window.scrollY` en `sessionStorage` antes de navegar a una vista interna. `Archivo.jsx` lo restaura al montar mediante `useEffect`.
- **CriterionSelector en vistas internas**: se usa sin `onChange` (solo navegación interna del componente), ya que no hay estado de criterio que mantener en esas vistas.
- **Filtro de barrio case-insensitive**: `BarrioView.jsx` usa `.ilike('barrio', barrio)` en Supabase para que `almagro` en la URL coincida con `Almagro` en la BD.

## Decisiones de sesión — Bordes y espaciado
- Se quitó el borde `border border-gray-100` del contenedor principal de `WordCloud.jsx` (sin borde gris alrededor del grid).
- El footer de `Archivo.jsx` y el `CriterionSelector` conservan sus bordes originales (`border-t border-b border-gray-200`).
- No hay margen extra entre el CriterionSelector y el header de volver+título en vistas internas (quedó pegado).

## Decisiones de sesión — Formulario público de carga (`/aportar`)
- **Ruta**: `/aportar` → `UploadForm.jsx`. Formulario público para que los visitantes aporten sustantivos encontrados en las calles de CABA.
- **Título**: "Aportá una palabra" (con tilde, centrado). Se eliminó el subtítulo.
- **Orden de campos**: 1. Foto, 2. Sustantivo, 3. Barrio, 4. Categoría visual, 5. Nombre, 6. Email.
- **Foto**: dos botones horizontales ("Desde la galería" y "Tomar foto") con iconos SVG minimalistas estilo editorial (trazo 1.5px, gris-600, hover negro). `capture="environment"` para cámara trasera en móvil. Los inputs de archivo usan `sr-only` en lugar de `hidden` para que el navegador pueda activarlos. Vista previa centrada con botón "Quitar foto" (X roja en círculo rojo, esquina superior derecha tocando la esquina de la foto).
- **Validación de imagen**: antes de aceptar el archivo se verifica que el tipo MIME sea `image/jpeg`, `image/png`, `image/webp` o `image/gif`, y que el tamaño no supere los 5 MB. Mensajes de error en español bajo el campo.
- **Barrio**: 24 barrios de CABA ordenados alfabéticamente (Almagro, Balvanera, Barracas, Belgrano, Boedo, Caballito, Centro, Congreso, Floresta, La Boca, Liniers, Mataderos, Montserrat, Núñez, Palermo, Parque Patricios, Recoleta, Saavedra, San Telmo, Villa Crespo, Villa del Parque, Villa General Mitre, Villa Pueyrredón, Villa Urquiza). Sin opción "Otro". Desplegable buscable con filtro en tiempo real. Se cierra al seleccionar un barrio o al hacer clic fuera. Se eliminó el botón "Usar mi ubicación actual".
  - **Validación de barrio**: solo se aceptan barrios de la lista cerrada. Al escribir texto que no coincide con ningún barrio de la lista y salir del campo, se limpia la selección. El envío rechaza barrios que no estén en la lista.
  - **Navegación por teclado**: el desplegable de barrio soporta flechas arriba/abajo para navegar, Enter para seleccionar y Escape para cerrar. Estados ARIA (`role="listbox"`, `role="option"`, `aria-selected`, `tabIndex`) para accesibilidad.
- **Categoría visual**: chips cargados dinámicamente desde Supabase (categorías únicas de palabras con `status = 'approved'`, ordenadas alfabéticamente) + chip "otro" con input de texto libre para agregar una categoría nueva. La categoría es obligatoria: si se elige "otro" se requiere escribir el texto libre.
- **Validación**: mensajes en español bajo cada campo con `role="alert"`, `aria-invalid` en inputs con error, `htmlFor` asociado a cada input. Email opcional. Campos obligatorios marcados con `*`.
- **Feedback de error**: al fallar el envío (error de Supabase o red) se muestra el componente `Modal` propio del proyecto (overlay oscuro, cierre con ×, clic fuera y tecla ESC) en lugar de `alert()` del navegador.
- **Nombre**: placeholder "Ej: Julian F.". Email placeholder: "Ejemplo@correo.com".
- **Navbar**: se reutiliza el componente `Navbar` principal (estilo `bg-white/95 backdrop-blur border-b z-50`). El `<main>` lleva `pt-20 sm:pt-24` para que el Navbar fijo no tape el formulario.
- **Espaciado**: separación aumentada entre "← Volver al archivo" y el título (`mb-6 sm:mb-8`). Título centrado con mayor margen superior.
- **Ancho en desktop**: `max-w-md sm:max-w-xl lg:max-w-2xl`, padding interno `p-4 sm:p-6 lg:p-8`.
- **Pantalla de éxito**: título "¡Gracias!" (sin "Aporte registrado"). Texto: "Tu aporte quedó registrado y está pendiente de aprobación. Pronto será parte del archivo colectivo." Botón "Aportar otra palabra" usa `window.location.reload()` (recarga completa de la página para limpiar el estado del formulario, funciona en cualquier despliegue sin depender del basename de Vite). Botón "Ver el archivo" navega a `/`. Botones con `px-4 sm:px-6 lg:px-8` y separación `gap-4 sm:gap-6 lg:gap-8` en desktop para que el texto no quede pegado a los bordes.

## Decisiones de sesión — Panel de moderación (`/moderar`)
- **Ruta**: `/moderar` → `ModerationPanel.jsx`. Solo accesible tras iniciar sesión como administrador en `/login`.
- **Estadísticas**: tres contenedores (Pendientes, Aprobados, Rechazados) en una fila de 3 columnas, distribuidos a lo ancho de la pantalla. Cada uno muestra el número centrado vertical y horizontalmente. Al hacer clic se filtra la lista por ese estado.
- **Tabla de envíos**: columnas Foto, Palabra, Barrio, Categoría, Autor, Email, Estado, Eliminar.
  - **Estado**: dropdown (select) para cambiar directamente entre Pendiente / Aprobado / Rechazado. Al cambiar, se actualiza en Supabase.
  - **Eliminar**: botón X roja circular que abre un modal de confirmación. Al confirmar, elimina el registro permanentemente de Supabase.
- **Header del panel**: Navbar fijo arriba. Debajo, línea con "← Volver al archivo" (izquierda) y "Cerrar sesión" (derecha). Título "Panel de moderación" centrado en la segunda línea.
- **Modal de foto grande**: al hacer clic en la foto de una fila se abre un modal oscuro con la imagen a tamaño completo y una X para cerrar.
- **Login**: `/login` → `Login.jsx`. Inicio de sesión con email y contraseña de Supabase Auth. Redirige a `/moderar` tras autenticarse.

## Decisiones de sesión — Nueva página `/acercade` (Acerca del archivo)
- **Ruta**: `/acercade` → `src/pages/Proyecto.jsx`. Página informativa que explica el porqué y las motivaciones de la web Sustantivos Públicos.
- **Enlace en Navbar**: "Acerca del archivo" como tercer ítem del menú, entre "Aportá una palabra" y "Moderar". Orden final del navbar: Archivo → Aportá una palabra → Acerca del archivo → Moderar.
- **Contenido de la página**: Título "Acerca del archivo" seguido del texto completo del proyecto (archivo abierto sobre información escrita en la vía pública, pregunta de origen, recorridos por Buenos Aires, sustantivos como categorías, comunicación unidireccional, materialidad tipográfica, órdenes del archivo, hiper-imágenes, archivo colectivo con QR y moderación, crédito a Paloma González, Licenciatura en Artes Electrónicas, UNTREF 2026).
- **Estilo visual**: mismo diseño suizo/editorial del resto de la web (fuente Inter, negro, mayúsculas con tracking, footer idéntico).
- **Build**: compila correctamente con `npm run build` (97 módulos transformados, sin errores).

## Decisiones de sesión — Mejoras del panel de moderación (`/moderar`)

Se aplicaron las siguientes mejoras al `ModerationPanel.jsx`:

### 1. UX / Feedback (modales propios del proyecto)
- Se creó `src/components/Modal.jsx`, un componente reutilizable con estilo suizo/editorial (overlay oscuro `bg-black/80 backdrop-blur-sm`, contenedor blanco con borde y sombra, cierre con ×, clic fuera y tecla ESC).
- Se eliminaron `alert()` y `prompt()` del navegador. En su lugar se usan modales propios:
  - **Modal de error**: muestra título y mensaje con botón "Aceptar" (para errores al cambiar estado o eliminar).
  - **Modal de rechazo**: al seleccionar "Rechazado" en el dropdown, se abre un modal con textarea para escribir el motivo. Botones "Cancelar" y "Rechazar".

### 2. Búsqueda de envíos
- Input de búsqueda sobre la tabla que filtra por: sustantivo, barrio, categoría, autor, email y motivo de rechazo.
- Combina con el filtro de estado (Pendientes / Aprobados / Rechazados / Todos).
- Botón "Limpiar búsqueda" que aparece solo cuando hay texto escrito.

### 3. Ordenamiento de columnas
- Los encabezados de columna son clickeables (Palabra, Barrio, Categoría, Autor, Email, Estado, Aportado, Revisado).
- Cada clic cicla entre: ascendente (▲) → descendente (▼) → sin orden (vuelve al orden por defecto).
- **Orden por defecto**: las pendientes aparecen primero (ordenadas por fecha de aportado, más recientes primero), luego el resto ordenado por fecha de revisión.

### 4. Paginación
- Select de "Por página" con opciones: 10, 20, 50.
- Botones "Anterior" / "Siguiente" con indicador "Página X de Y".
- Al cambiar filtros o búsqueda, se resetea a la página 1.

### 5. Metadatos de revisión
- Nueva columna **"Aportado"** (fecha `created_at`, formateada en español).
- La columna **"Revisado"** muestra `reviewed_at` formateado y "(tú)" si el revisado es el usuario autenticado.
- Al cambiar estado, se guarda `reviewed_at` y `reviewed_by` (usuario autenticado).

### 6. Estado visual en dropdown
- El dropdown de estado cambia de color según el valor seleccionado:
  - Pendiente: `bg-yellow-100 border-yellow-300 text-yellow-800`
  - Aprobado: `bg-green-100 border-green-300 text-green-800`
  - Rechazado: `bg-red-100 border-red-300 text-red-800`
- El motivo de rechazo se muestra centrado debajo del select.

### 7. Correcciones de bugs
- El encabezado "Aportado" ahora ordena por `created_at` (antes ordenaba por `status` por error).
- La celda de Categoría no duplica el nombre si `categoria_otra` es igual a `categoria_visual`.
- Se agregó `safelist` en `tailwind.config.js` y clases CSS personalizadas (`stat-selected-pending`, `stat-selected-approved`, `stat-selected-rejected`) en `src/index.css` para evitar que Tailwind PurgeCSS elimine las clases de fondo de las tarjetas de estadísticas.

### 8. Edición de campos de aporte (Palabra, Barrio, Categoría)
- Las celdas de **Palabra**, **Barrio** y **Categoría** en la tabla son ahora clickeables para editar su valor.
- Al hacer clic en una celda, se muestra un `<input>` con el valor actual para editar.
- Se pueden editar varios campos de un mismo registro antes de guardar.
- Al presionar **Enter** o hacer clic en el botón "Guardar", los cambios se persisten en Supabase.
- Al presionar **Escape** o hacer clic en "Cancelar", se descartan los cambios.
- Se agregó una columna "Editar" al final de la tabla con los botones "Guardar" y "Cancelar" que aparecen solo cuando se está editando un registro.