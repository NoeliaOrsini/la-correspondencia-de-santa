# SPEC.md — La Correspondencia de Santa

## 1. Objetivo
Construir y desplegar la aplicación web **"La Correspondencia de Santa — Taller de Inventores y Estrategas"**, una experiencia epistolar navideña de fantasía épica y estética high-tech donde los usuarios envían cartas al Polo Norte y reciben una postal personalizada de respuesta, desplegada en Google Cloud Run.

## 2. Stack técnico
- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Estilos:** Tailwind CSS + diseño personalizado (dorado medieval, azul tecnológico, pergamino antiguo, cielo estrellado con trineo de Papá Noel y estrella polar)
- **Backend:** Next.js Route Handlers (`/api/carta`)
- **Contenedor y despliegue:** Docker multi-stage (`output: 'standalone'`, puerto `8080`, host `0.0.0.0`) sobre Google Cloud Run (`us-central1`)

## 3. Funcionalidades
- **Formulario de envío (Panel izquierdo):**
  - 3 campos validados: `nombre`, `ciudad` y `carta` (límite de 500 caracteres).
  - Chips de sugerencias rápidas con temáticas de tecnología, derecho, calidad e inventos.
  - Estado de carga animado: *"Los elfos están entregando tu carta..."*.
- **Buzón Postal del Polo Norte (Panel derecho):**
  - **Pestaña "Postal de Santa":** Muestra la respuesta festiva personalizada en formato postal con borde de sello postal, remitente, ciudad y firma *"Santa Claus, Polo Norte"*.
  - **Pestaña "Cartas recientes":** Lista las últimas cartas recibidas en la sesión actual del servidor mediante `GET /api/carta`.
- **Firma institucional (Footer):**
  - `Taller de Inventores y Estrategas · Arquitectura lista para Next.js & Google Cloud Run`
  - `by Noelia Orsini · Tech Builder · QA · Lawyer · Counselor`

## 4. Estructura de archivos
- `SPEC.md`: Especificación funcional y técnica del proyecto.
- `README.md`: Guía rápida de ejecución local y despliegue en Cloud Run.
- `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`: Configuración base y `output: 'standalone'`.
- `Dockerfile`, `.dockerignore`, `.gcloudignore`, `.gitignore`: Empaquetado seguro para Cloud Run.
- `public/images/`: Recursos gráficos SVG optimizados (`trineo-santa.svg`, `estrella-polar.svg`, `sello-polo-norte.svg`).
- `src/lib/santa.ts`: Función pura `generarRespuesta({ nombre, ciudad, carta })` aislada y lista para reemplazar por Gemini en Vertex AI.
- `src/app/api/carta/route.ts`: Endpoints `POST` (validación, registro en memoria y respuesta) y `GET` (listado de cartas recientes).
- `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`: Interfaz completa de dos paneles con escena superior navideña.

## 5. Cómo correr en local
```bash
npm install
npm run dev
```
Abrir `http://localhost:3000`.

## 6. Cómo desplegar en Google Cloud Run
```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
gcloud run deploy correspondencia-santa --source . --region us-central1 --allow-unauthenticated
```

## 7. Decisiones tomadas
- **Respuestas prediseñadas aisladas:** En esta primera etapa, `generarRespuesta` utiliza plantillas festivas en español sin consumir API keys ni modelos generativos.
- **Almacenamiento en memoria del servidor:** Las cartas recientes se mantienen en memoria de ejecución (se reinician al desplegar una nueva revisión o escalar a cero).
- **Cero API keys expuestas:** Preparado para autenticación IAM/ADC en la siguiente fase.

## 8. Pendientes (Próximas iteraciones)
- Conectar `generarRespuesta` en `src/lib/santa.ts` con Gemini vía `@google/genai` y Vertex AI (Clase 2 / Día 8).
- Persistir las cartas de forma permanente en Cloud Firestore (Clase 3 / Día 10).
- Crear versión estática opcional con GitHub Actions + GitHub Pages para portafolio permanente.
