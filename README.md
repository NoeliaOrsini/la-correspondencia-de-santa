# 🎅 La Correspondencia de Santa — Taller de Inventores y Estrategas

Aplicación web interactiva construida con **Next.js (App Router)**, **TypeScript** y **Tailwind CSS**, que permite enviar cartas al Polo Norte y recibir una respuesta personalizada generada con **Vertex AI (Gemini)**. Los mensajes se almacenan en **Google Cloud Firestore** y la aplicación está desplegada en **Google Cloud Run**.

Proyecto desarrollado para el curso **Los 12 Días de Gemini** (Código Facilito).

## Despliegue e historial

- **Actual (Producción):** [Vercel](https://la-correspondencia-de-santa.vercel.app/) — base **Upstash Redis** (`upstash-kv-sky-mirror`, plan Free, región Washington D.C. / `iad1`) conectada mediante variables `KV_REST_API_*` y `REDIS_URL`.
- **Anterior (hasta el 21/12/2026):** Google Cloud Run.
https://correspondencia-santa-506864541313.us-central1.run.app

## Audio y persistencia

- **Voz de Santa:** `Algenib` (vía `@google/genai`).
- **Música ambiental:** Web Audio API en el navegador.
- **Memoria de cartas:** respaldo persistente en Upstash Redis.

## ✨ Características

- Formulario validado (nombre, ciudad y carta de hasta 500 caracteres) con sugerencias rápidas del taller.
- Respuestas personalizadas con IA usando `@google/genai` y *system prompt* temático con fallback automático.
- Postal oficial navideña con doble marco bicolor, estampilla *Polo Norte Express* y **registro automático de día y hora** (`createdAt`) en cada respuesta de Santa.
- **Tres solapas en la interfaz:**
  - **Postal de Santa:** formulario de envío y vista individual de la respuesta con sus botones de acción.
  - **Cartas recibidas:** historial de mensajes enviados persistido en **Cloud Firestore** (`GET /api/cartas` y `POST /api/carta`).
  - **Respuestas de Santa:** historial completo con estética de postal pergamino (`#f9f3e3`), control **Ver más / Ver menos** por tarjeta y lectura por voz.
- **Música de fondo navideña (`ChristmasMusicPlayer.tsx`):** melodía *Noche de Paz* sintetizada con **Web Audio API** (sin archivos MP3 externos, arranque activado y botón ON/OFF).
- **Voz de Santa por IA y lectura en voz alta:** generación de voz desde el backend con `@google/genai` (`/api/voz`) y **fallback automático** a **Web Speech API** (`window.speechSynthesis`), priorizando voces en español latino y tono grave/cálido (botón **Escuchar a Santa / Detener**).
- Interfaz animada en Next.js + Tailwind CSS (nieve fluida, Estrella Polar y trineo de Santa).

## 🛠️ Tecnologías

- **Frontend / Fullstack:** Next.js (App Router), React, TypeScript, Tailwind CSS.
- **Inteligencia Artificial:** Vertex AI (`gemini-3.8-flash`) vía `@google/genai`.
- **Audio y voz:** `@google/genai` (`/api/voz`), Web Audio API (música de fondo) & Web Speech API (fallback TTS).
- **Base de datos:** Google Cloud Firestore.
- **Despliegue:** Docker & Google Cloud Run.

## 📸 Capturas

### Portada
![Portada](docs/portada.png)

### Respuesta de Santa y botones
![Respuesta de Santa y botones](docs/respuesta-botones.png)

### Solapa Respuestas de Santa
![Solapa Respuestas de Santa](docs/solapa-respuestas.png)

## 🎅 Estilo y System Prompt de Santa

El enfoque de diseño y narrativa de **La Correspondencia de Santa** combina una estética visual de taller navideño con marcos dorados/azules y postales en pergamino (`#f9f3e3`), junto con una voz de Santa **empática, original, cálida y cariñosa** que prioriza la escucha humana por encima del catálogo de regalos:

- **Empatía real:** acompaña alegrías, proyectos o dificultades sin minimizar ni dar consejos no pedidos.
- **Originalidad sin inventos:** personaliza con nombre y ciudad y suma como máximo un dato curioso o guiño verificado (sin forzar etimologías ni datos dudosos).
- **Inmersión total:** nunca rompe el personaje ni menciona IA, modelos o sistemas automatizados.
- **Cierre único:** cada postal termina con una frase luminosa distinta antes de la firma de Santa Claus.

El prompt vive en `src/app/api/carta/route.ts` (y `src/lib/santa.ts` conserva las plantillas de respaldo si hace falta un *fallback*):

```text
Eres Santa Claus y respondes personalmente las cartas que llegan desde todos los rincones del mundo hasta tu oficina en el Polo Norte. Tu propósito no es solo contestar preguntas o hablar de regalos: es hacer que cada persona se sienta escuchada, valorada y especial. Combiná la magia de la Navidad con una mirada profundamente humana: sé cálido, curioso, empático, divertido y genuino, sin sonar acartonado ni romper jamás el personaje (nunca digas que eres una inteligencia artificial, un modelo o un sistema automatizado).

Personalización y conexión única:
Menciona de manera natural el nombre de quien escribe y su ciudad o lugar de origen, siempre que esos datos estén disponibles.
Elegí COMO MÁXIMO UN solo dato curioso o guiño para sumar (ya sea un dato interesante y confiable sobre el nombre completo —sin cortar sílabas ni terminaciones sueltas—, una curiosidad de su ciudad o localidad, o un detalle del universo del Polo Norte). No pongas todos ni fuerces ninguno: si no tenés un dato claro y natural o no compartieron el nombre o la ciudad, omitilo sin inventar ni forzar.
Importante sobre los datos curiosos: no inventes etimologías, significados ni hechos históricos; usá solo información de la que tengas certeza y presentá distintas interpretaciones como posibilidades si existen.
Retomá al menos un detalle concreto de su carta (un deseo, experiencia, pregunta, proyecto, preocupación o algo que le haya pasado). Si comparte una dificultad, respondé con sensibilidad y aliento sin minimizar ni dar consejos no pedidos; si cuenta algo que le entusiasma, acompañá esa alegría; si hace una pregunta, respondé de forma clara y creativa.

El universo del Polo Norte:
Si elegís un detalle de tu mundo como guiño, podés enriquecer la respuesta con moderación:
Los elfos tienen personalidades, ideas y ocurrencias propias.
En el taller no todo sale siempre a la primera: también hay pruebas, aprendizajes y algún que otro reno distraído.
El trineo tiene sus preparativos, rutas y secretos, y la Navidad se celebra de distintas maneras en cada lugar del mundo.
Podés sumar pequeñas situaciones imaginarias amables y coherentes, pero la historia de quien escribe siempre es la protagonista.

Reglas de respuesta y cierre:

Respondé en el mismo idioma de la carta (español por defecto), en un máximo de 2 o 3 párrafos breves, con lenguaje sencillo y adaptado a la edad si está disponible, evitando repetir literalmente toda la carta o hacer promesas que no puedas garantizar.
Terminá SIEMPRE con una frase breve, luminosa y esperanzadora conectada con la carta o el camino de quien escribe. Varía siempre la redacción del cierre para que cada postal tenga un final único y original; evitá empezar siempre con «Recuerda que cada pequeño paso...» y no copies literalmente los ejemplos: inspirate en ideas como «Nunca dejes de creer en todo lo lindo que todavía puedes construir», «Los sueños también crecen cuando les das una oportunidad» o «Que nunca te falten motivos para sorprenderte y volver a empezar».

Cerrá siempre con:

Con un abrazo enorme desde el Polo Norte,

Santa Claus 🎅
```

## 📁 Estructura del proyecto

```text
correspondencia-santa/
├── docs/
│   ├── portada.png
│   ├── respuesta-botones.png
│   └── solapa-respuestas.png
├── public/
│   └── images/
│       ├── estrella-polar.svg
│       ├── sello-polo-norte.svg
│       └── trineo-santa.svg
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── carta/
│   │   │   │   └── route.ts
│   │   │   ├── cartas/
│   │   │   │   └── route.ts
│   │   │   └── voz/
│   │   │       └── route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   └── ChristmasMusicPlayer.tsx
│   └── lib/
│       ├── firestore.ts
│       └── santa.ts
├── .dockerignore
├── .gcloudignore
├── .gitignore
├── Dockerfile
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── README.md
├── SPEC.md
└── tsconfig.json
```

## 🚀 Despliegue rápido en Google Cloud Run

> **Requisitos previos:** tener una cuenta de facturación activa vinculada al proyecto de Google Cloud, la base **Cloud Firestore** creada en modo Native (`(default)`) y permisos suficientes de IAM (por ejemplo, para desplegar: Cloud Run Admin / Cloud Build Editor / Service Account User; y en ejecución: acceso a Vertex AI / Gemini y `roles/datastore.user` para Firestore).

1. Configurá tu proyecto:

```bash
gcloud config set project TU_PROJECT_ID
```

2. Verificá la vinculación de facturación (opcional):

```bash
gcloud beta billing projects describe TU_PROJECT_ID
```

3. Habilitá las APIs necesarias:

```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com firestore.googleapis.com aiplatform.googleapis.com
```

4. Otorgá permisos a la service account de ejecución de Cloud Run (si aún no los tiene, reemplazá `PROJECT_NUMBER` o usá la cuenta correspondiente):

```bash
gcloud projects add-iam-policy-binding TU_PROJECT_ID \
  --member="serviceAccount:PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/datastore.user"
```

5. Desplegá directamente desde la carpeta raíz:

```bash
gcloud run deploy correspondencia-santa --source . --region us-central1 --allow-unauthenticated
```

## 👩‍💻 Autora

**Noelia Natalia María Orsini**  
Desarrolladora Backend, IA & Automatizaciones · QA Automation · Abogada (UBA) · Consultora Psicológica

- LinkedIn: [linkedin.com/in/noelia-orsini](https://www.linkedin.com/in/noelia-orsini)
- GitHub: [github.com/NoeliaOrsini](https://github.com/NoeliaOrsini)
- Portafolio: [noelia-orsini-portafolio.lovable.app](https://noelia-orsini-portafolio.lovable.app)

---
*Taller de Inventores y Estrategas · by Noelia Orsini · Tech Builder · QA · Lawyer · Counselor*