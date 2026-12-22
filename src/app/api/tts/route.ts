import { GoogleGenAI, Modality } from "@google/genai";
import { NextResponse } from "next/server";

const TTS_MODEL = "gemini-2.5-flash-preview-tts";
const GEMINI_LOCATION = "global";
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-7mne6x";

function buildWavFromPcm(pcmBuffer: Buffer, sampleRate = 24000): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // Subchunk1Size (PCM)
  header.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function parseSampleRate(mimeType?: string): number {
  if (!mimeType) return 24000;
  const match = mimeType.match(/rate=(\d+)/i);
  if (match) {
    const parsed = Number.parseInt(match[1], 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 24000;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const texto = String(body?.texto ?? "")
      .replace(/[\u{1F300}-\u{1FAFF}]/gu, "")
      .trim()
      .slice(0, 2500);

    if (!texto) {
      return NextResponse.json(
        { error: "Falta el texto para generar la voz de Santa." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const tieneEntornoGCP = Boolean(
      process.env.K_SERVICE || process.env.GOOGLE_APPLICATION_CREDENTIALS
    );

    const requestPayload: Parameters<GoogleGenAI["models"]["generateContent"]>[0] = {
      model: TTS_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Lee el siguiente mensaje en español latinoamericano con voz de hombre anciano, muy profunda, grave, resonante y paternal, como un Santa Claus clásico de película, cálido y alegre:\n\n${texto}`,
            },
          ],
        },
      ],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: "Algenib",
            },
          },
        },
      },
    };

    let response:
      | Awaited<ReturnType<GoogleGenAI["models"]["generateContent"]>>
      | null = null;

    if (tieneEntornoGCP || !apiKey) {
      try {
        const vertexAi = new GoogleGenAI({
          vertexai: true,
          project: PROJECT_ID,
          location: GEMINI_LOCATION,
        });
        response = await vertexAi.models.generateContent(requestPayload);
      } catch (vertexError) {
        console.error(
          "Error en Vertex AI TTS, intentando respaldo:",
          vertexError
        );
      }
    }

    if (!response && apiKey) {
      const aiStudio = new GoogleGenAI({ apiKey });
      response = await aiStudio.models.generateContent(requestPayload);
    }

    const part = response?.candidates?.[0]?.content?.parts?.find(
      (p) => p.inlineData?.data
    );
    const inlineData = part?.inlineData;

    if (!inlineData?.data) {
      return NextResponse.json(
        { error: "No se recibió audio desde Vertex AI." },
        { status: 502 }
      );
    }

    const rawBuffer = Buffer.from(inlineData.data, "base64");
    const mimeType = inlineData.mimeType || "audio/L16;rate=24000";

    const isEncodedAudio =
      mimeType.includes("wav") ||
      mimeType.includes("mpeg") ||
      mimeType.includes("mp3") ||
      mimeType.includes("ogg");

    const outputBuffer = isEncodedAudio
      ? rawBuffer
      : buildWavFromPcm(rawBuffer, parseSampleRate(mimeType));
    const outputMime = isEncodedAudio ? mimeType : "audio/wav";

    return new NextResponse(new Uint8Array(outputBuffer), {
      status: 200,
      headers: {
        "Content-Type": outputMime,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error generando voz de Santa en /api/tts:", error);
    return NextResponse.json(
      { error: "No se pudo generar la voz de Santa en este momento." },
      { status: 502 }
    );
  }
}
