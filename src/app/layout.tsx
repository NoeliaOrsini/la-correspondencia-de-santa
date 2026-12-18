import type { Metadata } from "next";
import type { CSSProperties } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "La Correspondencia de Santa | Noelia Orsini",
  description:
    "Taller de Inventores y Estrategas · Arquitectura lista para Next.js & Google Cloud Run",
};

const fontVariables = {
  "--font-cinzel": '"Cinzel", Georgia, "Times New Roman", serif',
  "--font-lora": '"Lora", Georgia, Cambria, "Times New Roman", serif',
  "--font-mono": '"JetBrains Mono", Consolas, "Courier New", monospace',
} as CSSProperties;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" style={fontVariables}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=JetBrains+Mono:wght@400;600&family=Lora:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#070d19] text-slate-100 antialiased selection:bg-amber-400 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}