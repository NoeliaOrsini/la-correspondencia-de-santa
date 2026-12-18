import { NextResponse } from "next/server";
import { getFirestore } from "@/lib/firestore";

export const dynamic = "force-dynamic";

function formatearFechaHoraArgentina(date: Date): string {
  return date.toLocaleString("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function GET() {
  try {
    const db = getFirestore();
    const snapshot = await db.collection("cartas").limit(50).get();

    const cartas = snapshot.docs.map((doc) => {
      const data = doc.data();
      const fechaObj: Date | null = data.createdAt?.toDate
        ? data.createdAt.toDate()
        : null;

      return {
        id: doc.id,
        nombre: data.nombre || "Anónimo",
        ciudad: data.ciudad || "",
        carta: data.carta || "",
        respuesta: data.respuesta || "",
        createdAt: fechaObj ? fechaObj.toISOString() : null,
        fecha: fechaObj ? formatearFechaHoraArgentina(fechaObj) : "Polo Norte",
      };
    });

    cartas.sort((a, b) => {
      const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tB - tA;
    });

    return NextResponse.json({ cartas: cartas.slice(0, 20) });
  } catch (error) {
    console.error("Error leyendo cartas recibidas:", error);
    return NextResponse.json(
      { error: "No pudimos abrir el buzón de cartas recibidas." },
      { status: 500 }
    );
  }
}