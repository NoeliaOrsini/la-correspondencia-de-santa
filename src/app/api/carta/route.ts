import { GoogleGenAI } from "@google/genai";
import { FieldValue } from "@google-cloud/firestore";
import { NextResponse } from "next/server";
import { getFirestore } from "@/lib/firestore";
import { guardarCartaEnRedis, hasRedisConfig } from "@/lib/redis";

const VERTEX_MODEL = "gemini-3.8-flash";
const AI_STUDIO_MODELS = Array.from(
  new Set(
    [
      process.env.GEMINI_MODEL?.trim(),
      "gemini-3.8-flash",
      "gemini-flash-latest",
      "gemini-2.5-flash",
    ].filter((m): m is string => Boolean(m))
  )
);
const GEMINI_LOCATION = "global";
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-7mne6x";

const SANTA_SYSTEM_PROMPT = `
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
`;

export interface CartaRegistrada {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
  fecha: string;
}

function formatearFechaHoraArgentina(date: Date = new Date()): string {
  return date.toLocaleString("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function construirFallback(nombre: string, ciudad: string): string {
  return `¡Hola ${nombre} desde ${ciudad}! Qué alegría recibir tu carta aquí en el Polo Norte. Gracias por compartir lo que sentís y lo que estás construyendo; cada paso que das importa y nos inspira.\n\nQue nunca te falten motivos para sorprenderte y volver a empezar.\n\nCon un abrazo enorme desde el Polo Norte,\nSanta Claus 🎅`;
}

async function generarRespuestaSanta(
  nombre: string,
  ciudad: string,
  carta: string
): Promise<string> {
  const promptUsuario = `Nombre: ${nombre}\nCiudad: ${ciudad}\nCarta:\n${carta}`;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const tieneEntornoGCP = Boolean(
    process.env.K_SERVICE || process.env.GOOGLE_APPLICATION_CREDENTIALS
  );

  if (tieneEntornoGCP || !apiKey) {
    try {
      const vertexAi = new GoogleGenAI({
        vertexai: true,
        project: PROJECT_ID,
        location: GEMINI_LOCATION,
      });

      const response = await vertexAi.models.generateContent({
        model: VERTEX_MODEL,
        contents: promptUsuario,
        config: {
          systemInstruction: SANTA_SYSTEM_PROMPT,
          maxOutputTokens: 2500,
        },
      });

      const texto = response.text?.trim();
      if (texto) {
        return texto;
      }
    } catch (error) {
      console.error(
        "Error al consultar Vertex AI, intentando respaldo:",
        error
      );
    }
  }

  if (apiKey) {
    const aiStudio = new GoogleGenAI({ apiKey });
    for (const model of AI_STUDIO_MODELS) {
      try {
        const response = await aiStudio.models.generateContent({
          model,
          contents: promptUsuario,
          config: {
            systemInstruction: SANTA_SYSTEM_PROMPT,
            maxOutputTokens: 2500,
          },
        });

        const texto = response.text?.trim();
        if (texto) {
          return texto;
        }
      } catch (error) {
        console.error(
          `Error al consultar Google AI Studio (${model}):`,
          error
        );
      }
    }
  }

  return construirFallback(nombre, ciudad);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const nombre = String(body?.nombre ?? "").trim().slice(0, 80);
    const ciudad = String(body?.ciudad ?? "").trim().slice(0, 80);
    const carta = String(body?.carta ?? "").trim().slice(0, 500);

    if (!nombre || !ciudad || !carta) {
      return NextResponse.json(
        { error: "Por favor completá tu nombre, tu ciudad y tu carta para Santa." },
        { status: 400 }
      );
    }

    if (carta.length > 500) {
      return NextResponse.json(
        { error: "La carta no puede superar los 500 caracteres." },
        { status: 400 }
      );
    }

    const respuesta = await generarRespuestaSanta(nombre, ciudad, carta);
    const ahora = new Date();
    const ahoraArg = formatearFechaHoraArgentina(ahora);
    const tieneEntornoGCP = Boolean(
      process.env.K_SERVICE || process.env.GOOGLE_APPLICATION_CREDENTIALS
    );

    let docId = `${Date.now()}`;
    let guardadoEnFirestore = false;

    if (tieneEntornoGCP || !hasRedisConfig()) {
      try {
        const db = getFirestore();
        const docRef = await db.collection("cartas").add({
          nombre,
          ciudad,
          carta,
          respuesta,
          createdAt: FieldValue.serverTimestamp(),
        });
        docId = docRef.id;
        guardadoEnFirestore = true;
      } catch (dbError) {
        console.error("No se pudo guardar la carta en Firestore:", dbError);
      }
    }

    const nuevaCarta: CartaRegistrada = {
      id: docId,
      nombre,
      ciudad,
      carta,
      respuesta,
      fecha: ahoraArg,
    };

    if (!guardadoEnFirestore && hasRedisConfig()) {
      try {
        await guardarCartaEnRedis({
          ...nuevaCarta,
          createdAt: ahora.toISOString(),
        });
      } catch (redisError) {
        console.error("No se pudo guardar la carta en Upstash Redis:", redisError);
      }
    }

    return NextResponse.json({ registro: nuevaCarta }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo procesar la correspondencia en este momento." },
      { status: 500 }
    );
  }
}