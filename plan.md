# Plan de Desarrollo — Sustantivos Públicos

## 1. Descripción de la solución
Plataforma web interactiva y participativa que convierte un archivo personal de palabras encontradas en la vía pública en un archivo colectivo. Permite a cualquier persona fotografiar y subir palabras halladas en el espacio público, moderadas antes de publicarse, y explorar el archivo mediante visualizaciones de "hiper-imágenes" agrupadas por distintos criterios.

## 2. Decisiones técnicas

### Stack
- **Frontend**: React 18 + Vite + Tailwind CSS.
- **Backend**: Serverless (Supabase) para formularios y moderación.
- **Base de datos**: PostgreSQL (Supabase) con tabla `submissions`.
- **Almacenamiento de imágenes**: Supabase Storage (bucket público `fotos-palabras`).
- **Autenticación**: Supabase Auth (email + contraseña).
- **Despliegue**: GitHub Pages para el frontend, backend en Supabase.

### Variables de entorno (`.env`)
El archivo `.env` NO se sube a GitHub. Crearlo en la raíz del proyecto:
```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

### Estructura de datos (implementada)
Tabla `submissions` en Supabase:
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

Políticas de seguridad (RLS):
- `SELECT` público donde `status = 'approved'`.
- `INSERT` público con `status = 'pending'`.
- `ALL` para usuarios autenticados.

### Arquitectura de vistas
1. **Vista pública del archivo** (home): palabras flotantes sin orden, selector de criterio, formación de grupos e hiper-imágenes.
2. **Formulario público de carga**: foto, sustantivo, barrio, categoría visual, nombre y email (en ese orden).
3. **Panel de moderación** (privado): listar pendientes, aprobar/descartar/eliminar.
4. **Vista de detalle de palabra** (modal): se abre como superposición sobre `Archivo` o `BarrioView`, sin recargar ni cambiar la URL. Muestra imagen, título, barrio, categoría visual y quién la subió. Cierre con × o clic fuera del recuadro.

### Rutas del archivo
- `/` → Home
- `/todos` → Archivo con criterio "Todos"
- `/ubicacion` → Archivo con criterio "Ubicación"
- `/ubicacion/:barrio` → Vista de palabras de un barrio
- `/a-z` → Archivo con criterio "A-Z"
- `/a-z/:letra` → Vista de palabras de una letra
- `/aspecto` → Archivo con criterio "Aspecto"
- `/aspecto/:categoria` → Vista de palabras de una categoría visual
- `/aportar` → Formulario público de carga (antes `/cargar`)
- `/moderar` → Panel de moderación (requiere autenticación)
- `/login` → Inicio de sesión de administrador
- `/acercade` → Página "Acerca del archivo"
- `*` → Redirect a `/todos`

### Criterios del selector y su ruta correspondiente
| Criterio | Valor en selector | Ruta |
|----------|-------------------|------|
| Todos | `todos` | `/todos` |
| Ubicación | `barrio` | `/ubicacion` |
| A-Z | `alfabeto` | `/a-z` |
| Aspecto | `visual` | `/aspecto` |

### Detalle de palabra como modal (no ruta independiente)
- `WordDetail` se invoca como componente embebido en `Archivo.jsx` y `BarrioView.jsx` mediante props `word`, `words` y `onClose`.
- Al cerrar, `onClose` establece `selectedWordId = null` y la página subyacente permanece intacta.
- El `WordCloud` siempre se renderiza; el `WordDetail` se superpone con `position: fixed` y `z-index` superior cuando hay una palabra seleccionada.

### Decisiones de diseño
- Mobile-first (QR en la calle).
- Hiper-imágenes generadas en el navegador (Canvas/CSS) para evitar carga de servidor; actualizar con cada palabra aprobada.
- Animaciones con CSS transforms; limitar número de elementos simultáneos en móvil (lazy render).
- Ubicación como lista de barrios (extensible) + dirección opcional.
- Estilo Suizo / Editorial.

### Decisiones de despliegue y persistencia
- **Orden aleatorio persistente para "Todos"**: en `WordCloud.jsx` el orden aleatorio de la grilla "Todos" se genera una sola vez y se guarda en `localStorage` bajo la clave `sustantivos-orden-todos`. Persiste hasta que el usuario borre la memoria del navegador. Al montar `Archivo.jsx` se limpia este `localStorage` para regenerar el orden con datos actuales de Supabase.
- **Rutas profundas en GitHub Pages**: se agregó `docs/404.html` como copia de `docs/index.html` y un script `postbuild` en `package.json` que lo regenera tras cada `npm run build`. Esto permite acceder directo a rutas como `/todos`, `/ubicacion`, `/ubicacion/:barrio`, `/a-z`, `/a-z/:letra`, `/aspecto`, `/aspecto/:categoria` sin error 404.
- **Despliegue**: GitHub Pages para el frontend, backend en Supabase.

### Optimizaciones móviles aplicadas (rendimiento en celular)
Se detectó que el navegador crasheaba en mobile al cargar `/ubicacion` y la Home por exceso de imágenes en el DOM y animaciones simultáneas. Se aplicaron:

1. **Límite de 15 palabras por barrio** en `/ubicacion` (hiper-imagen).
2. **Rotación una a la vez**: cada 5s se reemplaza solo una palabra por barrio/slot, no todas a la vez.
3. **Slots fijos**: claves estables (`slot-${barrio}-${index}`, `home-slot-${id}`) para evitar remounts y salto a blanco.
4. **Crossfade 500ms**: fade-out de la actual + fade-in de la entrante al rotar.
5. **Precarga de imagen**: `new Image()` antes de mostrar para evitar parpadeo blanco.
6. **`LazyImage` estable**: nunca deja `src` en `undefined`.
7. **Sin subrayado en nombres de barrio**: clase `no-underline` en `WordCloud.jsx`.

## 3. Estrategia de implementación
1. ✅ Consolidar el frontend existente (React/Vite) y definir rutas.
2. ✅ Integrar backend y base de datos (Supabase).
3. ✅ Implementar formulario público y moderación.
4. ✅ Implementar visualización con flotación, agrupamiento e hiper-imágenes.
5. ✅ Optimizar rendimiento móvil.
6. ✅ Despliegue y pruebas en campo. (□ Difusión con QR pendiente, ver Fase 5)

## 4. Organización de tareas

### Fase 1 — Fundamentos (1-2 semanas) — COMPLETADA
- [x] Definir esquema de BD y crear proyecto Supabase.
- [x] Configurar autenticación para panel de moderación (admin).
- [x] Estructurar rutas en React: `/`, `/aportar`, `/moderar`, `/login`, `/acercade`.
- [x] Migrar datos iniciales (200 palabras) a la BD (opcional, se puede empezar vacío).

### Fase 2 — Formulario y moderación (1 semana) — COMPLETADA
- [x] Formulario público con carga de foto (mobile).
- [x] Endpoint de envío (status pending) conectado a Supabase.
- [x] Panel admin: listado, aprobar/rechazar/eliminar.
- [x] Autenticación de administrador con Supabase Auth.

### Fase 3 — Visualización del archivo (2 semanas) — COMPLETADA
- [x] Pantalla inicial con palabras flotantes superpuestas y opacidad variable.
- [x] Selector de criterio (Ubicación, Alfabético, Visual, Todos).
- [x] Animación de rotación hacia grupos con nombre.
- [x] Hiper-imagen por grupo (superposición con opacidades).
- [x] Vista de grupo: desplegar palabras y detalle individual.

### Fase 4 — Optimización y difusión (1 semana) — COMPLETADA
- [x] Lazy loading y límite de elementos en móvil.
- [ ] Generación de QR para difusión (pendiente, ver Fase 5).
- [x] Pruebas de usabilidad en celular.
- [x] Despliegue en GitHub Pages + backend en Supabase.

### Fase 5 — Investigación abierta
- [ ] Decidir si se aceptan frases/pintadas además de sustantivos.
- [ ] Definir cómo se carga y muestra la ubicación.
- [ ] Decidir si hiper-imágenes se generan en cliente o servidor.
- [ ] Establecer tamaño/formato de fotos.
- [ ] Incentivo de navegación (formulario obligatorio tras tiempo).
- [ ] Notificaciones por email al aprobar/rechazar (opcional, requiere Edge Function o función serverless).

## 5. Riesgos y mitigaciones
- **Rendimiento en móvil con cientos de imágenes**: usar virtualización, limitar simultáneos, WebP. **Mitigación aplicada**: limitar a 15 palabras por barrio, rotar una a la vez cada 5s, slots fijos, crossfade con precarga, `LazyImage` sin src undefined.
- **Moderación manual**: puede escalar; considerar filtros automáticos básicos.
- **Almacenamiento de fotos**: definir cuotas y compresión. Supabase plan gratuito incluye 500 MB de storage.

## 7. Decisiones de sesión — Agrupamiento por letra y categoría visual

### Criterio "A-Z" (`/a-z`)
- Las palabras se agrupan por letra inicial del sustantivo (ej: todas las que empiezan con A, todas con B, etc.).
- Slots fijos: máximo 15 palabras por letra, rotación una a la vez cada 5 segundos (mismo patrón que `/ubicacion`).
- Cada grupo de letra es clickeable y navega a `/a-z/:letra`.
- Página `LetraView.jsx`: muestra todas las palabras de una letra específica, con botón "← Volver" y título fijos arriba.

### Criterio "Aspecto" (`/aspecto`)
- Las palabras se agrupan por `categoriaVisual` (ej: estencil, luminoso, manuscrito, etc.).
- Slots fijos: máximo 15 palabras por categoría, rotación una a la vez cada 5 segundos.
- Cada grupo de categoría es clickeable y navega a `/aspecto/:categoria`.
- Página `CategoriaView.jsx`: muestra todas las palabras de una categoría específica, con botón "← Volver" y título fijos arriba.

### Ruta `/visitantes` eliminada
- Se eliminó completamente la ruta `/visitantes`, su entrada en `CriterionSelector.jsx` y todas las referencias en el código.

### Comportamiento de scroll
- Al entrar a una vista interna (`/ubicacion/:barrio`, `/a-z/:letra`, `/aspecto/:categoria`) se guarda `window.scrollY` en `sessionStorage` desde `WordCloud.jsx`.
- Al volver con el botón "← Volver", `Archivo.jsx` restaura el scroll guardado desde `sessionStorage`.
- Al hacer click en el `CriterionSelector` (cualquier criterio, incluso el mismo activo), se hace `window.scrollTo(0, 0)` para mostrar la grilla desde arriba.

### Header fijo en vistas internas
- Las vistas internas (`BarrioView`, `LetraView`, `CategoriaView`) tienen un header fijo con `position: fixed` que contiene: `CriterionSelector` + botón "← Volver" + título del grupo.
- El orden visual es: Navbar → CriterionSelector → Volver + título → grilla de palabras.
- No hay separación visual entre el CriterionSelector y el header de volver+título (quedó pegado).
- padding-top del `<main>` en vistas internas: `pt-52` (mobile), `sm:pt-72` (desktop).
- padding-top del `<main>` en `Archivo.jsx`: `pt-32 sm:pt-40` (sin cambios).

### Bordes eliminados
- Se quitó el borde `border border-gray-100` del contenedor principal de `WordCloud.jsx`.
- El footer de `Archivo.jsx` y el `CriterionSelector` conservan sus bordes originales (`border-t border-b border-gray-200`).

## 8. Próximos pasos inmediatos — COMPLETADOS
1. ✅ Crear proyecto Supabase y esquema inicial (SQL proporcionado en AGENTS.md).
2. ✅ Configurar variables de entorno en `.env` y en la plataforma de despliegue.
3. ✅ Crear usuario administrador en Supabase Authentication.
4. ✅ Desplegar en GitHub Pages.
5. ✅ Probar formulario de carga y panel de moderación.

## 9. Decisiones de sesión — Formulario público de carga (`/aportar`)
- **Ruta**: `/aportar` → `UploadForm.jsx`. Formulario público para que los visitantes aporten sustantivos encontrados en las calles de CABA.
- **Título**: "Aportá una palabra" (con tilde, centrado). Se eliminó el subtítulo.
- **Orden de campos**: 1. Foto, 2. Sustantivo, 3. Barrio, 4. Categoría visual, 5. Nombre, 6. Email.
- **Foto**: dos botones horizontales ("Desde la galería" y "Tomar foto") con iconos SVG minimalistas estilo editorial (trazo 1.5px, gris-600, hover negro). `capture="environment"` para cámara trasera en móvil. Los inputs de archivo usan `sr-only` en lugar de `hidden`. Vista previa centrada con botón "Quitar foto" (X roja en círculo rojo, esquina superior derecha tocando la esquina de la foto).
- **Validación de imagen**: antes de aceptar el archivo se verifica que el tipo MIME sea `image/jpeg`, `image/png`, `image/webp` o `image/gif`, y que el tamaño no supere los 5 MB. Mensajes de error en español bajo el campo.
- **Barrio**: 24 barrios de CABA ordenados alfabéticamente (Almagro, Balvanera, Barracas, Belgrano, Boedo, Caballito, Centro, Congreso, Floresta, La Boca, Liniers, Mataderos, Montserrat, Núñez, Palermo, Parque Patricios, Recoleta, Saavedra, San Telmo, Villa Crespo, Villa del Parque, Villa General Mitre, Villa Pueyrredón, Villa Urquiza). Sin opción "Otro". Desplegable buscable con filtro en tiempo real. Se cierra al seleccionar un barrio o al hacer clic fuera. Se eliminó el botón "Usar mi ubicación actual".
  - **Validación de barrio**: solo se aceptan barrios de la lista cerrada. Al escribir texto que no coincide con ningún barrio de la lista y salir del campo, se limpia la selección. El envío rechaza barrios que no estén en la lista.
  - **Navegación por teclado**: el desplegable de barrio soporta flechas arriba/abajo para navegar, Enter para seleccionar y Escape para cerrar. Estados ARIA (`role="listbox"`, `role="option"`, `aria-selected`, `tabIndex`) para accesibilidad.
- **Categoría visual**: chips cargados dinámicamente desde Supabase (categorías únicas de palabras con `status = 'approved'`, ordenadas alfabéticamente) + chip "otro" con input de texto libre para agregar una categoría nueva. La categoría es obligatoria: si se elige "otro" se requiere escribir el texto libre.
- **Validación**: mensajes en español bajo cada campo con `role="alert"`, `aria-invalid` en inputs con error, `htmlFor` asociado a cada input. Email opcional. Campos obligatorios marcados con `*`.
- **Feedback de error**: al fallar el envío (error de Supabase o red) se muestra el componente `Modal` propio del proyecto en lugar de `alert()` del navegador.
- **Nombre**: placeholder "Ej: Julian F.". Email placeholder: "Ejemplo@correo.com".
- **Navbar**: se reutiliza el componente `Navbar` principal. El `<main>` lleva `pt-20 sm:pt-24` para que el Navbar fijo no tape el formulario.
- **Espaciado**: separación entre "← Volver al archivo" y el título (`mb-6 sm:mb-8`). Título con mayor margen superior.
- **Ancho en desktop**: `max-w-md sm:max-w-xl lg:max-w-2xl`, padding interno `p-4 sm:p-6 lg:p-8`.
- **Pantalla de éxito**: título "¡Gracias!". Botón "Aportar otra palabra" usa `window.location.reload()` para recargar completamente la página (funciona en cualquier despliegue sin depender del basename de Vite). Botón "Ver el archivo" navega a `/`. Botones con `px-4 sm:px-6 lg:px-8` y separación `gap-4 sm:gap-6 lg:gap-8` en desktop.
- **Accesibilidad**: `htmlFor` en labels, `aria-invalid` en inputs con error, `role="alert"` en mensajes, `aria-label` en inputs de archivo; desplegable de barrio con navegación por teclado y estados ARIA.

## 10. Nueva página `/acercade` (Acerca del archivo)

### Descripción
Página informativa que explica el porqué y las motivaciones de la web Sustantivos Públicos. Contiene el texto completo del proyecto cedido por el autor (Paloma González).

### Rutas
- `/acercade` → `src/pages/Proyecto.jsx`

### Cambios en componentes existentes
- `src/components/Navbar.jsx`: se agregó el enlace "Acerca del archivo" como tercer ítem del menú (orden: Archivo → Aportá una palabra → Acerca del archivo → Moderar).
- `src/App.jsx`: se agregó la ruta `<Route path="/acercade" element={<Proyecto />} />`.

### Contenido
- Título de la página: "Acerca del archivo".
- Texto: archivo abierto sobre la información escrita en la vía pública; pregunta de origen; recorridos por Buenos Aires; sustantivos como categorías que moldean la vida en sociedad; comunicación unidireccional; materialidad tipográfica; órdenes del archivo (barrio, letra, rasgos visuales, criterio abierto); hiper-imágenes; archivo colectivo con QR y moderación; crédito a Paloma González, Licenciatura en Artes Electrónicas, UNTREF 2026.

### Estado
- Implementado y verificado: `npm run build` compila correctamente (51 módulos, sin errores).

## Decisiones de sesión — Mejoras del panel de moderación (`/moderar`)

Se implementaron las siguientes mejoras al panel de moderación (ver AGENTS.md para detalle técnico completo):

### ✅ UX / Feedback — Modales propios
- Se creó `src/components/Modal.jsx` con estilo suizo/editorial.
- Se eliminaron `alert()` y `prompt()` del navegador.
- Modal de error para errores de Supabase.
- Modal de rechazo con textarea para motivo de rechazo.

### ✅ Búsqueda de envíos
- Input que filtra por sustantivo, barrio, categoría, autor, email y motivo de rechazo.
- Combina con filtro de estado.
- Botón "Limpiar búsqueda".

### ✅ Ordenamiento de columnas
- Encabezados clickeables con ciclo asc → desc → sin orden.
- Indicadores visuales ▲ / ▼.
- Orden por defecto: pendientes primero (por fecha de aportado), luego resto (por fecha de revisión).

### ✅ Paginación
- Opciones: 10, 20, 50 por página.
- Controles Anterior / Siguiente con contador de páginas.
- Reset a página 1 al cambiar filtros.

### ✅ Metadatos de revisión
- Nueva columna "Aportado" (fecha `created_at`).
- Columna "Revisado" con `reviewed_at` y "(tú)" para el usuario autenticado.
- Se guarda `reviewed_by` al cambiar estado.

### ✅ Estado visual
- Dropdown de estado cambia de color (pendiente=amarillo, aprobado=verde, rechazado=rojo).
- Motivo de rechazo centrado debajo del select.

### ✅ Edición de campos de aporte
- Las celdas de Palabra, Barrio y Categoría son editables directamente en la tabla.
- Los cambios se persisten en Supabase al guardar.
- Soporte para cancelar con Escape o botón "Cancelar".

### ✅ Correcciones de bugs
- Encabezado "Aportado" ordena por `created_at` (no por `status`).
- Categoría no se duplica cuando `categoria_otra` == `categoria_visual`.
- CSS personalizado en `src/index.css` para tarjetas de estadísticas seleccionadas (evita que Tailwind PurgeCSS elimine clases dinámicas).

### Estado del build
- `npm run build` compila correctamente (97 módulos, sin errores).

## 11. Estado final del proyecto (diciembre 2026)
- **Código**: completo y funcional. Todas las rutas y componentes implementados según `plan.md`.
- **Build**: `npm run build` compila sin errores y genera la carpeta `docs/` con `404.html` para rutas profundas.
- **Despliegue**: publicado en **GitHub Pages** (origen: carpeta `/docs`).
- **Backend**: Supabase conectado (tabla `submissions`, bucket público `fotos-palabras`, Auth con administrador activo).
- **Variables de entorno**: `.env` configurado localmente y en la plataforma de despliegue.
- **Pruebas verificadas**: formulario público de carga (`/aportar`) y panel de moderación (`/moderar`) probados y funcionando correctamente.
- **Pendiente opcional (Fase 5)**: difusión con QR y decisiones de investigación abierta (frases/pintadas, formato de fotos, notificaciones por email, etc.).