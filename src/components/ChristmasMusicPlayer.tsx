"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface NoteEvent {
  freq: number;
  beats: number;
  bass?: number;
}

// Frecuencias musicales (Hz)
const N = {
  REST: 0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
  C3: 130.81,
  F3: 174.61,
  G3: 196.0,
};

// Melodía navideña suave estilo cajita de música ("Noche de Paz" / "Silent Night" + cierre festivo)
const MELODY: NoteEvent[] = [
  // "Noche de paz, noche de amor"
  { freq: N.G4, beats: 1.5, bass: N.C3 },
  { freq: N.A4, beats: 0.5 },
  { freq: N.G4, beats: 1.0 },
  { freq: N.E4, beats: 3.0, bass: N.C3 },

  { freq: N.G4, beats: 1.5, bass: N.C3 },
  { freq: N.A4, beats: 0.5 },
  { freq: N.G4, beats: 1.0 },
  { freq: N.E4, beats: 3.0, bass: N.C3 },

  // "Todo duerme en derredor"
  { freq: N.D5, beats: 2.0, bass: N.G3 },
  { freq: N.D5, beats: 1.0 },
  { freq: N.B4, beats: 3.0, bass: N.G3 },

  { freq: N.C5, beats: 2.0, bass: N.C3 },
  { freq: N.C5, beats: 1.0 },
  { freq: N.G4, beats: 3.0, bass: N.C3 },

  // "Entre los astros que esparcen su luz"
  { freq: N.A4, beats: 2.0, bass: N.F3 },
  { freq: N.A4, beats: 1.0 },
  { freq: N.C5, beats: 1.5, bass: N.F3 },
  { freq: N.B4, beats: 0.5 },
  { freq: N.A4, beats: 1.0 },

  { freq: N.G4, beats: 1.5, bass: N.C3 },
  { freq: N.A4, beats: 0.5 },
  { freq: N.G4, beats: 1.0 },
  { freq: N.E4, beats: 3.0, bass: N.C3 },

  // "Brilla la estrella de paz"
  { freq: N.D5, beats: 2.0, bass: N.G3 },
  { freq: N.D5, beats: 1.0 },
  { freq: N.F5, beats: 1.5, bass: N.G3 },
  { freq: N.D5, beats: 0.5 },
  { freq: N.B4, beats: 1.0 },
  { freq: N.C5, beats: 3.0, bass: N.C3 },
  { freq: N.E5, beats: 3.0, bass: N.C3 },

  // Cierre suave
  { freq: N.C5, beats: 1.5, bass: N.G3 },
  { freq: N.G4, beats: 0.5 },
  { freq: N.E4, beats: 1.0 },
  { freq: N.G4, beats: 1.5, bass: N.G3 },
  { freq: N.F4, beats: 0.5 },
  { freq: N.D4, beats: 1.0 },
  { freq: N.C4, beats: 3.0, bass: N.C3 },
  { freq: N.REST, beats: 1.5 },
];

const BEAT_SECONDS = 0.42;

export default function ChristmasMusicPlayer() {
  const [enabled, setEnabled] = useState(true);
  const [waitingGesture, setWaitingGesture] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const noteIndexRef = useRef(0);
  const nextNoteTimeRef = useRef(0);
  const enabledRef = useRef(true);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const stopScheduler = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === "undefined") return null;

    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(ctx.destination);

      audioCtxRef.current = ctx;
      masterGainRef.current = masterGain;
    }

    return audioCtxRef.current;
  }, []);

  const playNote = useCallback(
    (ctx: AudioContext, masterGain: GainNode, freq: number, startTime: number, duration: number, isBass = false) => {
      if (freq <= 0) return;

      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const noteGain = ctx.createGain();

      // Timbre de cajita de música / celesta
      osc.type = isBass ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, startTime);

      overtone.type = "sine";
      overtone.frequency.setValueAtTime(freq * 2, startTime);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(isBass ? 0.05 : 0.22, startTime);

      const peak = isBass ? 0.09 : 0.16;
      noteGain.gain.setValueAtTime(0.0001, startTime);
      noteGain.gain.linearRampToValueAtTime(peak, startTime + 0.025);
      noteGain.gain.exponentialRampToValueAtTime(
        0.0008,
        startTime + Math.max(duration * 0.95, 0.25)
      );

      osc.connect(noteGain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(startTime);
      overtone.start(startTime);

      const stopAt = startTime + duration + 0.05;
      osc.stop(stopAt);
      overtone.stop(stopAt);
    },
    []
  );

  const startScheduler = useCallback(() => {
    const ctx = ensureAudioContext();
    const masterGain = masterGainRef.current;
    if (!ctx || !masterGain) return;

    stopScheduler();

    // Fade in suave
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
    masterGain.gain.linearRampToValueAtTime(0.75, now + 0.45);

    nextNoteTimeRef.current = now + 0.05;

    const scheduleAheadTime = 0.25;

    timerRef.current = window.setInterval(() => {
      if (!enabledRef.current || ctx.state !== "running") return;

      while (nextNoteTimeRef.current < ctx.currentTime + scheduleAheadTime) {
        const event = MELODY[noteIndexRef.current];
        const duration = event.beats * BEAT_SECONDS;

        if (event.freq > 0) {
          playNote(ctx, masterGain, event.freq, nextNoteTimeRef.current, duration, false);
        }
        if (event.bass) {
          playNote(ctx, masterGain, event.bass, nextNoteTimeRef.current, duration * 1.4, true);
        }

        nextNoteTimeRef.current += duration;
        noteIndexRef.current = (noteIndexRef.current + 1) % MELODY.length;
      }
    }, 80);
  }, [ensureAudioContext, playNote, stopScheduler]);

  const tryStartMusic = useCallback(async () => {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // El navegador requiere interacción del usuario
      }
    }

    if (ctx.state === "running" && enabledRef.current) {
      setWaitingGesture(false);
      startScheduler();
    } else if (enabledRef.current) {
      setWaitingGesture(true);
    }
  }, [ensureAudioContext, startScheduler]);

  // Intenta arrancar al cargar y escucha la primera interacción si el navegador bloqueó el autoplay
  useEffect(() => {
    if (!enabled) return;

    tryStartMusic();

    const handleFirstInteraction = (e: Event) => {
      if (!enabledRef.current) return;
      if (e.target instanceof Node && buttonRef.current?.contains(e.target)) {
        return;
      }
      if (audioCtxRef.current?.state === "running" && timerRef.current !== null) {
        return;
      }
      tryStartMusic();
    };

    window.addEventListener("pointerdown", handleFirstInteraction, { passive: true });
    window.addEventListener("keydown", handleFirstInteraction, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
    };
  }, [enabled, tryStartMusic]);

  // Limpieza al desmontar
  useEffect(() => {
    return () => {
      stopScheduler();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => { });
        audioCtxRef.current = null;
      }
    };
  }, [stopScheduler]);

  const toggleMusic = async () => {
    if (enabled && waitingGesture) {
      await tryStartMusic();
      return;
    }

    const next = !enabled;
    enabledRef.current = next;
    setEnabled(next);

    if (!next) {
      setWaitingGesture(false);
      stopScheduler();
      const ctx = audioCtxRef.current;
      const masterGain = masterGainRef.current;
      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
        masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.2);
      }
    } else {
      await tryStartMusic();
    }
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggleMusic}
      aria-pressed={enabled}
      title={
        enabled
          ? "Apagar música navideña"
          : "Encender música navideña"
      }
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-mono transition cursor-pointer ${enabled
          ? "border-amber-400/55 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25 shadow-[0_0_14px_rgba(251,191,36,0.22)]"
          : "border-slate-700 bg-slate-900/70 text-slate-400 hover:border-slate-500 hover:text-slate-200"
        }`}
    >
      <span aria-hidden="true" className="text-sm leading-none">
        {enabled ? "🎵" : "🔇"}
      </span>
      <span>
        {enabled
          ? waitingGesture
            ? "Música: Lista"
            : "Música: ON"
          : "Música: OFF"}
      </span>
    </button>
  );
}
