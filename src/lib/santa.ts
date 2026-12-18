export interface DatosCarta {
  nombre: string;
  ciudad: string;
  carta: string;
}

export async function generarRespuesta({
  nombre,
  ciudad,
  carta,
}: DatosCarta): Promise<string> {
  const fragmento =
    carta.length > 90 ? `${carta.slice(0, 90).trim()}...` : carta.trim();

  const plantillas = [
    `Querido/a ${nombre} en ${ciudad}: ¡Ho, ho, ho! Tu pergamino acaba de aterrizar en mi escritorio del Polo Norte escoltado por los elfos cartógrafos. Leí con enorme alegría tu mensaje ("${fragmento}") y ya lo anoté en el Libro Dorado de Inventores y Estrategas. Rodolfo está lustrando su nariz roja y preparando el trineo para pasar sobre ${ciudad} bajo la luz de la Estrella Polar.`,
    `¡Saludos mágicos hasta ${ciudad}, estimado/a ${nombre}! Los elfos del Taller de Innovación Postal hicieron sonar las campanas apenas llegó tu carta. Me encantó leer lo que compartiste ("${fragmento}"). Ya ajustamos las rutas del trineo y guardamos un lugar especial en nuestro saco de proyectos brillantes para esta Nochebuena.`,
    `Mi querido/a ${nombre}, desde las tierras nevadas del Polo Norte hasta ${ciudad} te envío un cálido abrazo navideño. Rodolfo y todo el equipo de elfos quedaron fascinados con tus palabras ("${fragmento}"). Seguí creando con ese ingenio y corazón: la Estrella Polar ya marcó ${ciudad} en nuestra brújula mágica para la gran noche.`,
  ];

  const indice = (nombre.length + ciudad.length + carta.length) % plantillas.length;
  return plantillas[indice];
}
