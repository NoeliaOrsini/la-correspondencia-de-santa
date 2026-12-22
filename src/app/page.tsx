"use client";

import { useEffect, useRef, useState } from "react";
import ChristmasMusicPlayer from "@/components/ChristmasMusicPlayer";

interface CartaItem {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
  fecha: string;
}

const SUGERENCIAS = [
  "Quiero crear agentes de IA éticos y seguros",
  "Deseo dominar QA Automation y Cloud Run",
  "Pido sabiduría para unir Derecho y Tecnología",
  "Quiero un trineo impulsado por código limpio",
];

const COPOS = [
  { left: "5%", delay: "0s", duration: "7.5s", size: "w-1.5 h-1.5" },
  { left: "12%", delay: "-2s", duration: "9s", size: "w-1 h-1" },
  { left: "19%", delay: "-4.5s", duration: "6.5s", size: "w-1.5 h-1.5" },
  { left: "26%", delay: "-1s", duration: "8.5s", size: "w-1 h-1" },
  { left: "34%", delay: "-3.5s", duration: "7s", size: "w-2 h-2" },
  { left: "42%", delay: "-5s", duration: "9.5s", size: "w-1 h-1" },
  { left: "49%", delay: "-1.5s", duration: "6.8s", size: "w-1.5 h-1.5" },
  { left: "57%", delay: "-3s", duration: "8s", size: "w-1 h-1" },
  { left: "65%", delay: "-4s", duration: "7.2s", size: "w-1.5 h-1.5" },
  { left: "73%", delay: "-0.8s", duration: "9s", size: "w-1 h-1" },
  { left: "81%", delay: "-2.8s", duration: "6.5s", size: "w-1.5 h-1.5" },
  { left: "88%", delay: "-4.2s", duration: "8.2s", size: "w-1 h-1" },
  { left: "94%", delay: "-1.8s", duration: "7.8s", size: "w-1.5 h-1.5" },
];

export default function HomePage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");
  const [tab, setTab] = useState<"postal" | "recientes" | "respuestas">("postal");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [postalActual, setPostalActual] = useState<CartaItem | null>(null);
  const [recientes, setRecientes] = useState<CartaItem[]>([]);
  const [expandidas, setExpandidas] = useState<Record<string, boolean>>({});
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [panelHeight, setPanelHeight] = useState<number | null>(null);
  const leftPanelRef = useRef<HTMLElement | null>(null);
  const cartaInputRef = useRef<HTMLTextAreaElement | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const ttsRequestIdRef = useRef(0);

  const cargarRecientes = async () => {
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRecientes(data.cartas ?? []);
      }
    } catch {
      // Silencioso en carga inicial
    }
  };

  useEffect(() => {
    cargarRecientes();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const media = window.matchMedia("(min-width: 1024px)");
    const actualizarAltura = () => {
      if (!media.matches || !leftPanelRef.current) {
        setPanelHeight(null);
        return;
      }
      const nextHeight = Math.round(
        leftPanelRef.current.getBoundingClientRect().height
      );
      if (nextHeight > 0) {
        setPanelHeight(nextHeight);
      }
    };

    actualizarAltura();

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(actualizarAltura)
        : null;

    if (observer && leftPanelRef.current) {
      observer.observe(leftPanelRef.current);
    }

    media.addEventListener("change", actualizarAltura);
    window.addEventListener("resize", actualizarAltura);

    return () => {
      observer?.disconnect();
      media.removeEventListener("change", actualizarAltura);
      window.removeEventListener("resize", actualizarAltura);
    };
  }, []);

  useEffect(() => {
    const cache = audioCacheRef.current;

    if (typeof window === "undefined") {
      return;
    }

    const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
    const actualizarVoces = () => {
      if (!synth) return;
      const disponibles = synth.getVoices();
      if (disponibles.length > 0) {
        voicesRef.current = disponibles;
      }
    };

    if (synth) {
      actualizarVoces();
      synth.addEventListener("voiceschanged", actualizarVoces);
    }

    return () => {
      if (synth) {
        synth.removeEventListener("voiceschanged", actualizarVoces);
        synth.cancel();
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  const seleccionarVozSanta = (
    voices: SpeechSynthesisVoice[]
  ): SpeechSynthesisVoice | null => {
    const vocesEs = voices.filter((v) =>
      v.lang.toLowerCase().startsWith("es")
    );
    if (vocesEs.length === 0) return null;

    const esLatam = (v: SpeechSynthesisVoice) => {
      const lang = v.lang.toLowerCase();
      return (
        ["es-ar", "es-mx", "es-us", "es-419"].includes(lang) ||
        (lang.startsWith("es-") && lang !== "es-es")
      );
    };

    const patronesMasculinos = [
      "tomas",
      "tomás",
      "diego",
      "jorge",
      "raul",
      "raúl",
      "alvaro",
      "álvaro",
      "pablo",
      "carlos",
      "miguel",
      "andres",
      "andrés",
      "alonso",
      "emilio",
      "rodrigo",
      "juan",
      "mateo",
      "sebastian",
      "sebastián",
      "ramon",
      "ramón",
      "fernando",
      "javier",
      "grandpa",
      "eddy",
      "reed",
      "rocko",
      "male",
      "masculin",
    ];

    const patronesFemeninos = [
      "elena",
      "sabina",
      "helena",
      "laura",
      "paulina",
      "monica",
      "mónica",
      "luciana",
      "camila",
      "sofia",
      "sofía",
      "valentina",
      "dalia",
      "paloma",
      "salome",
      "salomé",
      "ximena",
      "catalina",
      "andrea",
      "female",
      "femenin",
      "google español",
    ];

    const esMasculina = (v: SpeechSynthesisVoice) => {
      const nombre = v.name.toLowerCase();
      return patronesMasculinos.some((p) => nombre.includes(p));
    };

    const esFemenina = (v: SpeechSynthesisVoice) => {
      const nombre = v.name.toLowerCase();
      return patronesFemeninos.some((p) => nombre.includes(p));
    };

    return (
      vocesEs.find((v) => esLatam(v) && esMasculina(v)) ||
      vocesEs.find((v) => esMasculina(v)) ||
      vocesEs.find((v) => esLatam(v) && !esFemenina(v)) ||
      vocesEs.find((v) => !esFemenina(v)) ||
      vocesEs.find((v) => esLatam(v) && v.localService) ||
      vocesEs.find((v) => v.localService) ||
      vocesEs.find((v) =>
        ["es-ar", "es-mx", "es-us", "es-419"].includes(v.lang.toLowerCase())
      ) ||
      vocesEs.find((v) => esLatam(v)) ||
      vocesEs[0]
    );
  };

  const toggleExpandida = (id: string) => {
    setExpandidas((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const descargarPostalTxtFallback = (postal: CartaItem) => {
    const destinatario = postal.ciudad
      ? `${postal.nombre} (${postal.ciudad})`
      : postal.nombre;
    const contenido = [
      "CORREO OFICIAL DEL POLO NORTE",
      `Para: ${destinatario}`,
      postal.fecha ? `Fecha: ${postal.fecha}` : "",
      "",
      postal.respuesta,
      "",
      "— Santa Claus, Polo Norte",
    ]
      .filter((linea, idx, arr) => linea !== "" || (idx > 0 && arr[idx - 1] !== ""))
      .join("\n");

    const blob = new Blob([contenido], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (postal.nombre || "postal")
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `postal-santa-${slug || "recuerdo"}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const descargarPostal = (postal: CartaItem) => {
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        descargarPostalTxtFallback(postal);
        return;
      }

      const width = 1000;
      const outerPad = 14;
      const midPad = 14;
      const innerPad = 42;
      const contentLeft = outerPad + midPad + innerPad;
      const contentWidth = width - contentLeft * 2;

      const textFont =
        'italic 24px Georgia, "Times New Roman", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", serif';
      const emojiFont =
        '23px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      const titleFont =
        'bold 30px Georgia, "Times New Roman", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", serif';
      const labelFont =
        'bold 14px "Courier New", Consolas, monospace';
      const metaFont =
        '16px Georgia, "Times New Roman", serif';
      const sigFont =
        'bold 20px Georgia, "Times New Roman", serif';

      const emojiRegex =
        /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu;

      const medirSegmentos = (linea: string) => {
        const partes = linea.split(emojiRegex).filter(Boolean);
        return partes.map((texto) => {
          const esEmoji = emojiRegex.test(texto);
          emojiRegex.lastIndex = 0;
          ctx.font = esEmoji ? emojiFont : textFont;
          return {
            texto,
            esEmoji,
            ancho: ctx.measureText(texto).width,
          };
        });
      };

      const envolverTexto = (texto: string, maxW: number, font: string): string[] => {
        ctx.font = font;
        const parrafos = texto.split(/\r?\n/);
        const resultado: string[] = [];

        for (const parrafo of parrafos) {
          if (!parrafo.trim()) {
            resultado.push("");
            continue;
          }
          const palabras = parrafo.split(/\s+/);
          let lineaActual = "";

          for (const palabra of palabras) {
            const prueba = lineaActual ? `${lineaActual} ${palabra}` : palabra;
            if (ctx.measureText(prueba).width <= maxW) {
              lineaActual = prueba;
            } else {
              if (lineaActual) {
                resultado.push(lineaActual);
                lineaActual = palabra;
              } else {
                resultado.push(palabra);
                lineaActual = "";
              }
            }
          }
          if (lineaActual) {
            resultado.push(lineaActual);
          }
        }
        return resultado;
      };

      const destinatario = postal.ciudad
        ? `Para: ${postal.nombre} (${postal.ciudad})`
        : `Para: ${postal.nombre}`;
      const lineasTitulo = envolverTexto(destinatario, contentWidth - 130, titleFont);
      const textoRespuesta = `“${postal.respuesta}”`;
      const lineasCuerpo = envolverTexto(textoRespuesta, contentWidth, textFont);

      const headerHeight = Math.max(106, 36 + lineasTitulo.length * 38);
      const bodyLineHeight = 36;
      const bodyHeight = lineasCuerpo.reduce(
        (acc, l) => acc + (l === "" ? 18 : bodyLineHeight),
        0
      );
      const footerHeight = 68;
      const totalHeight =
        outerPad * 2 +
        midPad * 2 +
        innerPad * 2 +
        headerHeight +
        24 +
        bodyHeight +
        28 +
        footerHeight;

      canvas.width = width;
      canvas.height = totalHeight;

      const drawRoundedRect = (
        x: number,
        y: number,
        w: number,
        h: number,
        r: number
      ) => {
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(x, y, w, h, r);
        } else {
          ctx.rect(x, y, w, h);
        }
      };

      // Marco exterior degradado navideño
      const grad = ctx.createLinearGradient(0, 0, width, totalHeight);
      grad.addColorStop(0, "#991b1b");
      grad.addColorStop(0.5, "#f59e0b");
      grad.addColorStop(1, "#065f46");
      drawRoundedRect(0, 0, width, totalHeight, 20);
      ctx.fillStyle = grad;
      ctx.fill();

      // Fondo pergamino con borde sólido
      const midX = outerPad;
      const midY = outerPad;
      const midW = width - outerPad * 2;
      const midH = totalHeight - outerPad * 2;
      drawRoundedRect(midX, midY, midW, midH, 14);
      ctx.fillStyle = "#f9f3e3";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(127, 29, 29, 0.5)";
      ctx.stroke();

      // Marco punteado interno
      const dashX = outerPad + midPad;
      const dashY = outerPad + midPad;
      const dashW = width - (outerPad + midPad) * 2;
      const dashH = totalHeight - (outerPad + midPad) * 2;
      ctx.save();
      ctx.setLineDash([9, 7]);
      drawRoundedRect(dashX, dashY, dashW, dashH, 10);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(127, 29, 29, 0.45)";
      ctx.stroke();
      ctx.restore();

      // Encabezado
      let cursorY = dashY + innerPad;
      ctx.font = labelFont;
      ctx.fillStyle = "#991b1b";
      ctx.textBaseline = "top";
      ctx.fillText("CORREO OFICIAL DEL POLO NORTE", contentLeft, cursorY);

      let titleY = cursorY + 26;
      ctx.font = titleFont;
      ctx.fillStyle = "#0f172a";
      for (const linea of lineasTitulo) {
        ctx.fillText(linea, contentLeft, titleY);
        titleY += 38;
      }

      // Sello POLO NORTE EXPRESS dibujado en Canvas (sin SVG/CORS)
      ctx.save();
      const stampX = width - contentLeft - 46;
      const stampY = cursorY + 46;
      ctx.translate(stampX, stampY);
      ctx.rotate((5 * Math.PI) / 180);
      ctx.fillStyle = "#efe1da";
      ctx.strokeStyle = "#9e3b3b";
      ctx.lineWidth = 2;
      drawRoundedRect(-44, -50, 88, 100, 4);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#9e3b3b";
      ctx.font = 'bold 11px "Courier New", Consolas, monospace';
      ctx.fillText("POLO", 0, -40);
      ctx.fillText("NORTE", 0, -25);
      ctx.fillStyle = "#111111";
      ctx.font = "bold 16px Georgia, serif";
      ctx.fillText("★", 0, -4);
      ctx.fillStyle = "#2d6a4f";
      ctx.font = 'bold 10px "Courier New", Consolas, monospace';
      ctx.fillText("EXPRESS", 0, 26);
      ctx.restore();

      // Línea divisoria superior
      const divTopY = cursorY + headerHeight;
      ctx.beginPath();
      ctx.moveTo(contentLeft, divTopY);
      ctx.lineTo(width - contentLeft, divTopY);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(120, 53, 15, 0.2)";
      ctx.stroke();

      // Cuerpo en dos pasadas (texto principal + emojis)
      let bodyY = divTopY + 24;
      const emojiDraws: Array<{ texto: string; x: number; y: number }> = [];

      ctx.textAlign = "left";
      ctx.fillStyle = "#1e293b";
      for (const linea of lineasCuerpo) {
        if (linea === "") {
          bodyY += 18;
          continue;
        }
        const segmentos = medirSegmentos(linea);
        let segX = contentLeft;
        ctx.font = textFont;
        for (const seg of segmentos) {
          if (seg.esEmoji) {
            emojiDraws.push({ texto: seg.texto, x: segX, y: bodyY });
          } else {
            ctx.fillText(seg.texto, segX, bodyY);
          }
          segX += seg.ancho;
        }
        bodyY += bodyLineHeight;
      }

      // Segunda pasada: emojis
      if (emojiDraws.length > 0) {
        ctx.font = emojiFont;
        for (const item of emojiDraws) {
          ctx.fillText(item.texto, item.x, item.y);
        }
      }

      // Línea divisoria inferior y firma
      const divBotY = bodyY + 18;
      ctx.beginPath();
      ctx.moveTo(contentLeft, divBotY);
      ctx.lineTo(width - contentLeft, divBotY);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(120, 53, 15, 0.18)";
      ctx.stroke();

      const footerY = divBotY + 22;
      if (postal.fecha) {
        ctx.font = metaFont;
        ctx.fillStyle = "#475569";
        ctx.textAlign = "left";
        ctx.fillText(`Respondida el ${postal.fecha}`, contentLeft, footerY);
      }

      ctx.font = sigFont;
      ctx.fillStyle = "#7f1d1d";
      ctx.textAlign = "right";
      ctx.fillText("Santa Claus, Polo Norte", width - contentLeft, footerY);

      const slug = (postal.nombre || "postal")
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "");
      const filename = `postal-santa-${slug || "recuerdo"}.png`;

      if (typeof canvas.toBlob === "function") {
        canvas.toBlob((blob) => {
          if (!blob) {
            descargarPostalTxtFallback(postal);
            return;
          }
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        }, "image/png");
      } else {
        const dataUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch {
      descargarPostalTxtFallback(postal);
    }
  };

  const detenerReproduccion = () => {
    ttsRequestIdRef.current += 1;
    setLoadingAudioId(null);
    setSpeakingId(null);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const reproducirConSpeechSynthesis = (id: string, texto: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const hablarConVoces = (voices: SpeechSynthesisVoice[]) => {
      const utterance = new SpeechSynthesisUtterance(texto);
      const vozPreferida = seleccionarVozSanta(voices);

      if (vozPreferida) {
        utterance.voice = vozPreferida;
        utterance.lang = vozPreferida.lang;
      } else {
        utterance.lang = "es-AR";
      }

      const nombreVoz = vozPreferida?.name.toLowerCase() ?? "";
      const esVozMasculina = [
        "tomas",
        "tomás",
        "diego",
        "jorge",
        "raul",
        "raúl",
        "alvaro",
        "álvaro",
        "pablo",
        "carlos",
        "miguel",
        "andres",
        "andrés",
        "alonso",
        "emilio",
        "rodrigo",
        "juan",
        "grandpa",
        "eddy",
        "reed",
        "male",
        "masculin",
      ].some((p) => nombreVoz.includes(p));

      utterance.pitch = esVozMasculina ? 0.72 : 0.55;
      utterance.rate = 1.04;

      utterance.onend = () => {
        setSpeakingId((prev) => (prev === id ? null : prev));
      };
      utterance.onerror = () => {
        setSpeakingId((prev) => (prev === id ? null : prev));
      };

      setSpeakingId(id);
      synth.speak(utterance);
    };

    const actuales = synth.getVoices();
    const disponibles = actuales.length > 0 ? actuales : voicesRef.current;

    if (disponibles.length > 0) {
      voicesRef.current = disponibles;
      hablarConVoces(disponibles);
      return;
    }

    let resuelto = false;
    const alCargarVoces = () => {
      if (resuelto) return;
      resuelto = true;
      window.clearTimeout(fallbackTimer);
      synth.removeEventListener("voiceschanged", alCargarVoces);
      const cargadas = synth.getVoices();
      if (cargadas.length > 0) {
        voicesRef.current = cargadas;
      }
      hablarConVoces(cargadas);
    };

    const fallbackTimer = window.setTimeout(() => {
      if (resuelto) return;
      resuelto = true;
      synth.removeEventListener("voiceschanged", alCargarVoces);
      hablarConVoces(synth.getVoices());
    }, 150);

    synth.addEventListener("voiceschanged", alCargarVoces, { once: true });
  };

  const reproducirUrlAudio = async (id: string, url: string) => {
    const audio = new Audio(url);
    if ("preservesPitch" in audio) {
      audio.preservesPitch = false;
    }
    audio.playbackRate = 0.92;
    audioRef.current = audio;

    audio.onended = () => {
      setSpeakingId((prev) => (prev === id ? null : prev));
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
    };
    audio.onerror = () => {
      setSpeakingId((prev) => (prev === id ? null : prev));
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
    };

    setSpeakingId(id);
    await audio.play();
  };

  const toggleEscucharSanta = async (id: string, texto: string) => {
    if (typeof window === "undefined") return;

    if (speakingId === id || loadingAudioId === id) {
      detenerReproduccion();
      return;
    }

    detenerReproduccion();

    const cachedUrl = audioCacheRef.current.get(id);
    if (cachedUrl) {
      try {
        await reproducirUrlAudio(id, cachedUrl);
        return;
      } catch {
        audioCacheRef.current.delete(id);
      }
    }

    const requestId = ttsRequestIdRef.current;
    setLoadingAudioId(id);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto }),
      });

      if (ttsRequestIdRef.current !== requestId) {
        return;
      }

      if (!res.ok) {
        throw new Error("TTS API no disponible");
      }

      const blob = await res.blob();
      if (ttsRequestIdRef.current !== requestId) {
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      audioCacheRef.current.set(id, objectUrl);
      setLoadingAudioId((prev) => (prev === id ? null : prev));
      await reproducirUrlAudio(id, objectUrl);
    } catch {
      if (ttsRequestIdRef.current !== requestId) {
        return;
      }
      setLoadingAudioId((prev) => (prev === id ? null : prev));
      reproducirConSpeechSynthesis(id, texto);
    }
  };

  const prepararNuevaCarta = (limpiarDatosRemitente = false) => {
    setError("");
    setCarta("");
    setPostalActual(null);
    setTab("postal");
    if (limpiarDatosRemitente) {
      setNombre("");
      setCiudad("");
    }
    setTimeout(() => {
      cartaInputRef.current?.focus();
    }, 50);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setEnviando(true);
    setTab("postal");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, ciudad, carta }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Error al enviar la carta.");
      } else {
        setPostalActual(data.registro);
        setCarta("");
        await cargarRecientes();
      }
    } catch {
      setError("No se pudo conectar con el Polo Norte.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col justify-between bg-[radial-gradient(ellipse_at_top,_#13264a_0%,_#091122_55%,_#050914_100%)]">
      {/* Nieve fluida en el fondo sin bloquear clics */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {COPOS.map((copo, idx) => (
          <span
            key={idx}
            style={{
              left: copo.left,
              animationDelay: copo.delay,
              animationDuration: copo.duration,
            }}
            className={`absolute -top-4 ${copo.size} rounded-full bg-amber-100/60 shadow-[0_0_8px_rgba(253,230,138,0.75)] animate-snowfall`}
          />
        ))}
      </div>

      {/* Cielo superior con Estrella Polar y Trineo de Papá Noel */}
      <header className="relative z-10 overflow-hidden border-b border-amber-500/25 bg-[#081020]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 pt-5 pb-7 relative">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3 px-2">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-mono text-sky-300/90">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>RED POSTAL ÁRTICA · ACTIVA</span>
              </div>
              <ChristmasMusicPlayer />
            </div>

            <div className="flex items-center gap-4">
              <img
                src="/images/trineo-santa.svg"
                alt="Trineo de Papá Noel y renos"
                className="w-44 h-12 animate-sleigh drop-shadow-[0_0_10px_rgba(251,191,36,0.55)]"
              />
              <div className="animate-polar-star flex items-center justify-center w-10 h-10 rounded-full bg-amber-400/10 border border-amber-300/40 shadow-[0_0_20px_rgba(251,191,36,0.65)]">
                <img
                  src="/images/estrella-polar.svg"
                  alt="Estrella Polar"
                  className="w-6 h-6"
                />
              </div>
            </div>
          </div>

          <div className="text-center max-w-2xl mx-auto">
            <p className="font-mono text-xs tracking-[0.22em] uppercase text-sky-400 mb-1">
              Taller de Inventores y Estrategas · Edición Navideña
            </p>
            <h1
              style={{ fontFamily: "var(--font-cinzel)" }}
              className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-200 drop-shadow-[0_2px_12px_rgba(245,158,11,0.35)]"
            >
              La Correspondencia de Santa
            </h1>
            <p className="mt-3 text-sm text-slate-300/90 leading-relaxed">
              Escribí tu carta desde cualquier lugar del mundo. Nuestros elfos
              mensajeros y el trineo guiado por Rodolfo llevarán tu mensaje
              hasta el Gran Taller.
            </p>
          </div>
        </div>
      </header>

      {/* Cuerpo principal en dos paneles */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* Panel Izquierdo: Formulario */}
        <section
          ref={leftPanelRef}
          className="lg:col-span-5 lg:self-start rounded-2xl border-2 border-amber-400/70 bg-[#0c162c]/85 backdrop-blur-md p-2 shadow-[0_12px_40px_rgba(0,0,0,0.55)]"
        >
          <div className="rounded-xl border border-sky-400/45 p-5">
            <div className="flex items-center justify-between border-b border-amber-500/20 pb-3 mb-5">
              <h2
                style={{ fontFamily: "var(--font-cinzel)" }}
                className="text-lg font-semibold text-amber-300"
              >
                Tu carta para Santa
              </h2>
              <div className="flex items-center gap-3">
                {(nombre || ciudad || carta || postalActual) && (
                  <button
                    type="button"
                    onClick={() => prepararNuevaCarta(false)}
                    className="text-[11px] font-mono text-amber-300/90 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
                  >
                    Nueva carta
                  </button>
                )}
                <span className="font-mono text-xs text-sky-400">
                  {carta.length}/500
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-sky-300 mb-1.5">
                  Tu nombre
                </label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Noelia"
                  className="w-full rounded-lg border border-slate-700 bg-[#070e1d] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-sky-300 mb-1.5">
                  Tu ciudad
                </label>
                <input
                  type="text"
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder="Ej. Lobos, Buenos Aires"
                  className="w-full rounded-lg border border-slate-700 bg-[#070e1d] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-sky-300 mb-1.5">
                  Tu carta para Santa
                </label>
                <textarea
                  ref={cartaInputRef}
                  rows={4}
                  maxLength={500}
                  value={carta}
                  onChange={(e) => setCarta(e.target.value)}
                  placeholder="Escribí tus deseos, proyectos o sueños para esta Navidad..."
                  className="w-full rounded-lg border border-slate-700 bg-[#070e1d] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none resize-none"
                  required
                />
              </div>

              <div>
                <p className="text-[11px] font-mono text-slate-400 mb-2">
                  Sugerencias rápidas del taller:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGERENCIAS.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => setCarta(sug)}
                      className="text-left text-xs rounded-full border border-sky-500/30 bg-sky-950/50 hover:bg-sky-900/70 hover:border-amber-400/50 text-sky-200 px-3 py-1 transition"
                    >
                      + {sug}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="w-full rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-semibold text-sm py-3 px-4 shadow-[0_0_20px_rgba(245,158,11,0.35)] transition disabled:opacity-60 cursor-pointer"
              >
                {enviando
                  ? "Los elfos están entregando tu carta..."
                  : "Enviar carta al Polo Norte"}
              </button>
            </form>
          </div>
        </section>

        {/* Panel Derecho: Buzón Postal Navideño */}
        <section
          style={panelHeight ? { height: `${panelHeight}px` } : undefined}
          className="lg:col-span-7 rounded-2xl border-2 border-amber-400/70 bg-[#0c162c]/85 backdrop-blur-md p-2 shadow-[0_12px_40px_rgba(0,0,0,0.55)] flex flex-col"
        >
          <div className="flex-1 min-h-0 rounded-xl border-2 border-sky-400/70 p-5 flex flex-col">
            <div className="shrink-0 flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 border-b border-slate-700/80 pb-3 mb-5">
              <button
                type="button"
                onClick={() => setTab("postal")}
                className={`whitespace-nowrap px-3 py-2 rounded-lg text-[11px] sm:text-xs font-mono uppercase tracking-wider transition cursor-pointer ${tab === "postal"
                  ? "bg-amber-400/20 text-amber-300 border border-amber-400/50"
                  : "text-slate-400 hover:text-slate-200"
                  }`}
              >
                Postal de Santa
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("recientes");
                  cargarRecientes();
                }}
                className={`whitespace-nowrap px-3 py-2 rounded-lg text-[11px] sm:text-xs font-mono uppercase tracking-wider transition cursor-pointer ${tab === "recientes"
                  ? "bg-sky-400/20 text-sky-300 border border-sky-400/50"
                  : "text-slate-400 hover:text-slate-200"
                  }`}
              >
                Cartas recibidas ({recientes.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("respuestas");
                  cargarRecientes();
                }}
                className={`whitespace-nowrap px-3 py-2 rounded-lg text-[11px] sm:text-xs font-mono uppercase tracking-wider transition cursor-pointer ${tab === "respuestas"
                  ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/50"
                  : "text-slate-400 hover:text-slate-200"
                  }`}
              >
                Respuestas de Santa ({recientes.length})
              </button>
            </div>

            {tab === "postal" && (
              <div className="flex-1 min-h-0 flex flex-col">
                {enviando ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3">
                    <div className="w-10 h-10 mx-auto rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
                    <p className="text-amber-300 font-medium">
                      Los elfos están entregando tu carta...
                    </p>
                    <p className="text-xs font-mono text-sky-300">
                      Cruzando la aurora boreal hacia el Polo Norte
                    </p>
                  </div>
                ) : postalActual ? (
                  <div className="flex-1 min-h-0 w-full flex flex-col justify-between gap-3">
                    <div className="flex-1 min-h-0 overflow-y-auto pr-1">
                      {/* Doble recuadro: marco exterior degradado + borde crema con recuadro punteado interno */}
                      <article className="w-full rounded-xl p-2 bg-gradient-to-br from-red-800 via-amber-500 to-emerald-800 shadow-2xl">
                      <div className="rounded-lg bg-[#f9f3e3] p-2 border-2 border-red-900/50">
                        <div
                          style={{ fontFamily: "var(--font-lora)" }}
                          className="rounded-md bg-[#f9f3e3] text-slate-900 p-6 md:p-7 border-2 border-dashed border-red-900/45 relative"
                        >
                          <div className="flex items-start justify-between gap-4 border-b border-amber-900/20 pb-3 mb-4">
                            <div>
                              <span className="text-[11px] font-mono uppercase tracking-widest text-red-800 font-semibold">
                                Correo Oficial del Polo Norte
                              </span>
                              <h3
                                style={{ fontFamily: "var(--font-cinzel)" }}
                                className="text-lg font-bold text-slate-900"
                              >
                                Para: {postalActual.nombre} ({postalActual.ciudad})
                              </h3>
                            </div>

                            {/* Estampilla rectangular POLO NORTE EXPRESS con fondo y colores de alto contraste */}
                            <div
                              aria-label="Sello Polo Norte Express"
                              className="shrink-0 w-[68px] h-[76px] rounded-[3px] border border-[#9e3b3b] bg-[#efe1da] px-1.5 py-1 flex flex-col items-center justify-between shadow-sm rotate-[5deg] select-none"
                            >
                              <span className="text-[8.5px] font-mono font-extrabold tracking-[0.14em] leading-tight text-center text-[#9e3b3b]">
                                POLO
                                <br />
                                NORTE
                              </span>
                              <span className="text-xs font-bold leading-none text-[#111111]">★</span>
                              <span className="text-[7.5px] font-mono font-extrabold tracking-[0.16em] leading-none uppercase text-[#2d6a4f]">
                                EXPRESS
                              </span>
                            </div>
                          </div>

                          <p className="whitespace-pre-line text-base leading-relaxed text-slate-800 italic mb-5">
                            “{postalActual.respuesta}”
                          </p>

                          <div className="flex items-center justify-between pt-3 border-t border-amber-900/15">
                            <span className="text-xs text-slate-600">
                              Respondida el {postalActual.fecha}
                            </span>
                            <span
                              style={{ fontFamily: "var(--font-cinzel)" }}
                              className="text-sm font-bold text-red-900"
                            >
                              Santa Claus, Polo Norte
                            </span>
                          </div>
                        </div>
                      </div>
                      </article>
                    </div>

                    <div className="shrink-0 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap lg:flex-nowrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => prepararNuevaCarta(false)}
                          className="whitespace-nowrap rounded-lg border border-amber-400/45 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 text-xs font-mono uppercase tracking-wider px-3 py-2 transition cursor-pointer"
                        >
                          Escribir otra carta
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            toggleEscucharSanta(
                              `postal-${postalActual.id}`,
                              postalActual.respuesta
                            )
                          }
                          className="whitespace-nowrap rounded-lg border border-emerald-400/45 bg-emerald-400/15 hover:bg-emerald-400/25 text-emerald-200 text-xs font-mono px-3 py-2 transition cursor-pointer"
                        >
                          {loadingAudioId === `postal-${postalActual.id}`
                            ? "⏳ Preparando voz..."
                            : speakingId === `postal-${postalActual.id}`
                              ? "⏹ Detener"
                              : "🔊 Escuchar a Santa"}
                        </button>
                        <button
                          type="button"
                          onClick={() => descargarPostal(postalActual)}
                          className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-400/15 hover:bg-sky-400/25 text-sky-200 text-xs font-mono px-3 py-2 transition cursor-pointer"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="w-3.5 h-3.5 shrink-0"
                          >
                            <path d="M12 4v12" />
                            <path d="m7 11 5 5 5-5" />
                            <path d="M5 20h14" />
                          </svg>
                          <span>Descargar</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => prepararNuevaCarta(true)}
                        title="Limpiar nombre y ciudad"
                        className="whitespace-nowrap rounded-lg border border-slate-600/70 bg-slate-800/60 hover:bg-slate-800 text-slate-300 text-xs font-mono px-3 py-2 transition cursor-pointer"
                      >
                        Limpiar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 w-full rounded-xl border border-slate-700/80 bg-[#070e1d]/90 py-14 px-6 text-center flex flex-col items-center justify-center space-y-4 shadow-inner">
                    <img
                      src="/images/sello-polo-norte.svg"
                      alt="Sello Oficial del Polo Norte"
                      className="w-16 h-16 mx-auto object-contain drop-shadow-[0_0_16px_rgba(239,68,68,0.45)]"
                    />
                    <div className="space-y-2 max-w-md mx-auto">
                      <p
                        style={{ fontFamily: "var(--font-cinzel)" }}
                        className="text-amber-300 text-lg uppercase tracking-wide"
                      >
                        El sello espera tu correspondencia
                      </p>
                      <p className="text-sm text-slate-300">
                        Completa tu carta en el panel izquierdo o elige una
                        sugerencia del taller para recibir una respuesta oficial
                        desde el Polo Norte.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === "recientes" && (
              <div className="flex-1 min-h-0 space-y-2.5 max-h-[420px] lg:max-h-none overflow-y-auto pr-1">
                {recientes.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-amber-500/20 bg-[#080f1f]/90 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-amber-300 font-semibold">
                        {item.nombre} · {item.ciudad}
                      </span>
                      <span className="text-slate-400">{item.fecha}</span>
                    </div>
                    <p className="text-sm text-slate-200">“{item.carta}”</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "respuestas" && (
              <div className="flex-1 min-h-0 space-y-5 max-h-[520px] lg:max-h-none overflow-y-auto pr-1">
                {recientes.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-8">
                    Todavía no hay respuestas de Santa registradas.
                  </p>
                ) : (
                  recientes.map((item) => {
                    const respuestaTexto =
                      item.respuesta || "Sin respuesta registrada.";
                    const necesitaExpandir =
                      respuestaTexto.length > 220 ||
                      respuestaTexto.split("\n").length > 4;
                    const estaExpandida = Boolean(expandidas[item.id]);
                    const ttsId = `resp-${item.id}`;
                    const estaHablando = speakingId === ttsId;

                    return (
                      <article
                        key={item.id}
                        className="w-full rounded-xl p-1.5 bg-gradient-to-br from-red-800 via-amber-500 to-emerald-800 shadow-xl"
                      >
                        <div className="rounded-lg bg-[#f9f3e3] p-1.5 border-2 border-red-900/50">
                          <div
                            style={{ fontFamily: "var(--font-lora)" }}
                            className="rounded-md bg-[#f9f3e3] text-slate-900 p-5 border-2 border-dashed border-red-900/45"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-amber-900/20 pb-2.5 mb-3">
                              <div>
                                <span className="text-[10px] font-mono uppercase tracking-widest text-red-800 font-semibold">
                                  Correo Oficial del Polo Norte
                                </span>
                                <h3
                                  style={{ fontFamily: "var(--font-cinzel)" }}
                                  className="text-base font-bold text-slate-900"
                                >
                                  Para: {item.nombre}
                                  {item.ciudad ? ` (${item.ciudad})` : ""}
                                </h3>
                              </div>
                              <span className="text-xs font-mono text-slate-600">
                                {item.fecha}
                              </span>
                            </div>

                            <p
                              className={`whitespace-pre-line text-sm md:text-base leading-relaxed text-slate-800 italic ${!estaExpandida && necesitaExpandir
                                  ? "line-clamp-4"
                                  : ""
                                }`}
                            >
                              “{respuestaTexto}”
                            </p>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-amber-900/15">
                              <div className="flex flex-wrap items-center gap-2">
                                {necesitaExpandir && (
                                  <button
                                    type="button"
                                    onClick={() => toggleExpandida(item.id)}
                                    className="text-xs font-mono font-semibold text-red-900 hover:text-red-700 underline underline-offset-2 cursor-pointer"
                                  >
                                    {estaExpandida ? "Ver menos" : "Ver más"}
                                  </button>
                                )}
                                {item.respuesta && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleEscucharSanta(ttsId, item.respuesta)
                                    }
                                    className="rounded-md border border-emerald-800/35 bg-emerald-900/10 hover:bg-emerald-900/20 text-emerald-900 text-xs font-mono px-2.5 py-1 transition cursor-pointer"
                                  >
                                    {loadingAudioId === ttsId
                                      ? "⏳ Preparando voz..."
                                      : estaHablando
                                        ? "⏹ Detener"
                                        : "🔊 Escuchar a Santa"}
                                  </button>
                                )}
                              </div>
                              <span
                                style={{ fontFamily: "var(--font-cinzel)" }}
                                className="text-xs font-bold text-red-900"
                              >
                                Santa Claus, Polo Norte
                              </span>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer institucional */}
      <footer className="relative z-10 border-t border-amber-500/20 bg-[#060b16]/90 py-5 px-4 text-center space-y-1">
        <p className="text-xs font-mono text-sky-300/90">
          Taller de Inventores y Estrategas · Arquitectura lista para Next.js &amp; Google Cloud Run
        </p>
        <p className="text-xs text-amber-300/90 font-medium">
          by Noelia Orsini · Tech Builder · QA · Lawyer · Counselor
        </p>
      </footer>
    </div>
  );
}
