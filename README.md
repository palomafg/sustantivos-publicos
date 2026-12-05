# Sustantivos Públicos

Plataforma web interactiva y participativa para archivar palabras encontradas en la vía pública (Ciudad Autónoma de Buenos Aires). Archivo colectivo con moderación manual. Diseño mobile-first para difusión por QR en las calles.

Proyecto desarrollado por Paloma González, Licenciatura en Artes Electrónicas, UNTREF 2026.

---

## 📋 Tabla de contenidos

- [🚀 Comenzando](#-comenzando)
- [🛠 Stack tecnológico](#-stack-tecnológico)
- [⚙️ Configuración del backend (Supabase)](#️-configuración-del-backend-supabase)
- [🗂 Estructura del proyecto](#-estructura-del-proyecto)
- [🗺 Rutas de la aplicación](#-rutas-de-la-aplicación)
- [👤 Panel de moderación](#-panel-de-moderación)
- [🎨 Diseño y UX](#-diseño-y-ux)
- [📦 Despliegue](#-despliegue)
- [📄 Documentación técnica](#-documentación-técnica)

---

## 🚀 Comenzando

### Requisitos previos

- Node.js instalado (versión 18 o superior)
- Una cuenta en [Supabase](https://supabase.com)
- Una cuenta en GitHub (para despliegue en GitHub Pages)

### Instalación local

1. Cloná o descargá este repositorio.
2. Entrá a la carpeta del proyecto:

```bash
cd sustantivos-publicos
```

3. Instalá las dependencias:

```bash
npm install
```

4. Creá un archivo `.env` en la raíz del proyecto con tus credenciales de Supabase:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

> ⚠️ **Importante**: El archivo `.env` no se sube a GitHub. Configurá las variables de entorno en la plataforma de despliegue para el despliegue en producción.

5. Ejecutá el servidor de desarrollo:

```bash
npm run dev
```

6. Abrí tu navegador en `http://localhost:5173/sustantivos-publicos/`

---

## 🛠 Stack tecnológico

| Capa | Tecnología |
|------|------------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend / Base de datos | Supabase (PostgreSQL) |
| Almacenamiento de imágenes | Supabase Storage |
| Autenticación | Supabase Auth (email + contraseña) |
| Ruteo | React Router DOM |
| Despliegue | GitHub Pages |

---

## ⚙️ Configuración del backend (Supabase)

### 1. Crear proyecto en Supabase

1. Ve a [supabase.com](https://supabase.com) y creá tu cuenta.
2. Hacé clic en **"New Project"**.
3. Elegí un nombre (ej: `sustantivos-publicos`), una contraseña para la base de datos y una región cercana.
4. Esperá a que se provisione.

### 2. Obtener credenciales

1. En el dashboard de Supabase, ve a **Settings → API**.
2. Copiá:
   - **Project URL**: algo como `https://xxxxxxxxxxxxxxxx.supabase.co`
   - **Project API keys → anon public**: clave larga que empieza con `eyJ...`

### 3. Crear la tabla y políticas

En **SQL Editor → New query**, pegá y ejecutá:

```sql
-- Tabla de aportes (pendientes, aprobados y rechazados)
create table submissions (
  id uuid default gen_random_uuid() primary key,
  sustantivo text not null,
  barrio text not null,
  categoria_visual text not null,
  categoria_otra text,
  foto_url text not null,
  nombre text not null,
  email text,
  status text default 'pending' check (status in ('pending', 'approved', 'rejected')),
  motivo_rechazo text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  reviewed_at timestamp with time zone,
  reviewed_by uuid references auth.users
);

alter table submissions enable row level security;

create policy "Public can read approved submissions"
  on submissions for select
  using (status = 'approved');

create policy "Public can insert pending submissions"
  on submissions for insert
  with check (status = 'pending');

create policy "Authenticated users can manage all submissions"
  on submissions for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create index idx_submissions_status on submissions(status);
create index idx_submissions_barrio on submissions(barrio);
create index idx_submissions_categoria on submissions(categoria_visual);
```

### 4. Crear el bucket de Storage

1. En **Storage → New bucket**.
2. Nombre: `fotos-palabras`
3. Público: **Sí**
4. En **Policies**, agregá:
   - `Public read access`: `SELECT` donde `bucket_id = 'fotos-palabras'`
   - `Authenticated upload access`: `INSERT` donde `bucket_id = 'fotos-palabras'`

### 5. Crear tu usuario de administrador

1. En **Authentication → Users → Add user**.
2. Rellená email y contraseña.
3. En **Email confirm**: seleccioná "Confirm email".

---

## 🗂 Estructura del proyecto

```
sustantivos-publicos/
├── public/
│   └── imagenes/          # Imágenes .webp de las palabras iniciales
├── src/
│   ├── lib/
│   │   └── supabase.js    # Cliente de Supabase
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── CriterionSelector.jsx
│   │   ├── UploadForm.jsx     # Formulario público de carga
│   │   ├── Login.jsx          # Login de administrador
│   │   ├── Modal.jsx          # Modal reutilizable con estilo suizo/editorial
│   │   ├── ModerationPanel.jsx # Panel de moderación
│   │   ├── WordDetail.jsx     # Detalle de palabra (modal)
│   │   ├── WordCloud.jsx
│   │   ├── WordItem.jsx
│   │   ├── WordSlot.jsx
│   │   ├── Home.jsx
│   │   ├── HomeSlot.jsx
│   │   └── LazyImage.jsx
│   ├── pages/
│   │   ├── Archivo.jsx
│   │   ├── BarrioView.jsx
│   │   ├── LetraView.jsx
│   │   ├── CategoriaView.jsx
│   │   └── Proyecto.jsx
│   ├── data/
│   │   └── mockWords.js   # Datos iniciales (ya no se usa en producción)
│   ├── hooks/
│   │   └── useOnScreen.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env                   # Variables de entorno (NO subir a GitHub)
├── .env.example           # Ejemplo de variables de entorno
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── AGENTS.md              # Contexto para agentes de IA
├── design.md              # Decisiones de diseño visual y UX
├── plan.md                # Plan de desarrollo
└── README.md
```

---

## 🗺 Rutas de la aplicación

| Ruta | Descripción |
|------|-------------|
| `/` | Home con rotación de palabras |
| `/todos` | Archivo con todos los criterios |
| `/ubicacion` | Archivo filtrado por barrio |
| `/ubicacion/:barrio` | Palabras de un barrio específico |
| `/a-z` | Archivo filtrado por letra inicial |
| `/a-z/:letra` | Palabras de una letra específica |
| `/aspecto` | Archivo filtrado por categoría visual |
| `/aspecto/:categoria` | Palabras de una categoría específica |
| `/aportar` | Formulario público de carga |
| `/moderar` | Panel de moderación (solo admin) |
| `/login` | Inicio de sesión de administrador |
| `/acercade` | Página informativa del proyecto |
| `*` | Redirección a `/todos` |

---

## 👤 Panel de moderación

El panel `/moderar` permite al administrador:

- **Ver estadísticas**: cantidad de aportes pendientes, aprobados y rechazados (tarjetas clickeables con filtro).
- **Buscar**: input de búsqueda por palabra, barrio, categoría, autor, email o motivo de rechazo.
- **Filtrar**: hacer clic en una estadística para filtrar la tabla por ese estado.
- **Ordenar**: hacer clic en los encabezados de columna para ordenar asc/desc/sin orden.
- **Cambiar estado**: dropdown en cada fila que cambia de color según el estado (pendiente=amarillo, aprobado=verde, rechazado=rojo).
- **Rechazar con motivo**: al seleccionar "Rechazado", se abre un modal para escribir el motivo.
- **Paginar**: controles de paginación (10, 20 o 50 por página, Anterior/Siguiente).
- **Editar campos**: hacer clic en Palabra, Barrio o Categoría para editar el valor directamente en la tabla. Guardar con Enter o botón "Guardar".
- **Ver metadatos**: columnas "Aportado" (fecha de creación) y "Revisado" (fecha y usuario que revisó).
- **Eliminar**: botón X roja que abre un modal de confirmación para borrar permanentemente.
- **Ver foto grande**: hacer clic en la miniatura para ver la imagen a tamaño completo.
- **Cerrar sesión**: botón en el header.

### Acceso al panel

El panel está protegido por autenticación. Solo el usuario administrador creado en Supabase puede acceder.

1. Ve a `/moderar`.
2. Si no hay sesión, se redirige a `/login`.
3. Ingresá tu email y contraseña de administrador.
4. Se te redirigirá al panel de moderación.

---

## 🎨 Diseño y UX

- **Estilo**: Suizo / Editorial, mobile-first.
- **Fuente**: Inter (Google Fonts), pesos 400, 700, 900.
- **Colores**: fondo blanco, texto negro/gray-900, acentos en negro para estados activos.
- **Optimizaciones móviles**:
  - Límite de 15 palabras por grupo.
  - Rotación una a la vez cada 5 segundos.
  - Slots fijos con claves estables.
  - Crossfade suave de 500ms con precarga de imagen.

- **Formulario público de carga (`/aportar`)**:
  - Las categorías visuales se cargan dinámicamente desde Supabase (categorías únicas de palabras aprobadas) + opción "otro" para escribir una categoría nueva.
  - El barrio debe ser de la lista cerrada de los 24 barrios de CABA (validación al escribir y al enviar).
  - Validación de imagen: tipo MIME (JPG, PNG, WEBP, GIF) y tamaño máximo de 5 MB.
  - Feedback de error mediante el componente `Modal` propio del proyecto (sin `alert()` del navegador).
  - El desplegable de barrio soporta navegación por teclado (flechas, Enter, Escape) con estados ARIA.

---

## 📦 Despliegue

### Despliegue en GitHub Pages

El proyecto está configurado para desplegarse en GitHub Pages utilizando la carpeta `/docs` como origen de publicación.

1. Subí tu código a GitHub.
2. En la configuración del repositorio, ve a **Pages**.
3. Seleccioná la carpeta `/docs` como origen de despliegue.
4. Guardá y esperá el despliegue.
5. En **Settings → Secrets and variables → Actions** (o en la configuración de Pages), agregá las variables de entorno:
   - `VITE_SUPABASE_URL` = tu URL de Supabase
   - `VITE_SUPABASE_ANON_KEY` = tu anon key

El proyecto ya incluye `docs/404.html` como copia de `docs/index.html` y un script `postbuild` en `package.json` que lo regenera tras cada `npm run build`. Esto permite acceder directo a rutas profundas como `/todos`, `/ubicacion`, `/ubicacion/:barrio`, `/a-z`, `/a-z/:letra`, `/aspecto`, `/aspecto/:categoria` sin error 404.

---

## 📄 Documentación técnica

| Archivo | Descripción |
|---------|-------------|
| `AGENTS.md` | Contexto del proyecto, stack, convenciones, archivos clave, decisiones de sesión, conexión a Supabase |
| `design.md` | Decisiones de diseño visual y UX, estructura de vistas, paleta, tipografía, panel de moderación |
| `plan.md` | Plan de desarrollo, estrategia de implementación, organización de tareas, riesgos, próximos pasos |

---

## 📊 Estado del proyecto

- ✅ **Código completo y funcional**: todas las rutas y componentes implementados.
- ✅ **Build exitoso**: `npm run build` compila sin errores (carpeta `docs/`).
- ✅ **Desplegado en GitHub Pages**: origen de publicación = carpeta `/docs`.
- ✅ **Supabase conectado**: backend, base de datos, storage y autenticación operativos.
- ✅ **Probado**: formulario de carga (`/aportar`) y panel de moderación (`/moderar`) verificados.

---

## 📄 Licencia

Este proyecto es parte del TP Final de Tecnologías Hipermediales, UNTREF 2026.

---

**Autor**: Paloma González — Licenciatura en Artes Electrónicas, UNTREF 2026