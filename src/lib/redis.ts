export interface CartaPersistida {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
  fecha: string;
  createdAt?: string | null;
}

const CARTAS_KEY = "correspondencia:cartas";

function getRedisConfig(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ""
  ).trim();

  if (!url || !token) return null;
  return { url, token };
}

export function hasRedisConfig(): boolean {
  return getRedisConfig() !== null;
}

export async function guardarCartaEnRedis(
  carta: CartaPersistida
): Promise<boolean> {
  const config = getRedisConfig();
  if (!config) return false;

  const res = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["LPUSH", CARTAS_KEY, JSON.stringify(carta)],
      ["LTRIM", CARTAS_KEY, 0, 49],
    ]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Upstash Redis error (${res.status})`);
  }

  return true;
}

export async function leerCartasDeRedis(
  limite = 20
): Promise<CartaPersistida[]> {
  const config = getRedisConfig();
  if (!config) return [];

  const res = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["LRANGE", CARTAS_KEY, 0, Math.max(limite - 1, 0)]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Upstash Redis error (${res.status})`);
  }

  const data = (await res.json()) as { result?: unknown };
  if (!Array.isArray(data.result)) return [];

  const cartas: CartaPersistida[] = [];
  for (const item of data.result) {
    if (typeof item !== "string") continue;
    try {
      const parsed = JSON.parse(item) as Partial<CartaPersistida>;
      if (!parsed || typeof parsed !== "object") continue;
      cartas.push({
        id: String(parsed.id || `${Date.now()}-${cartas.length}`),
        nombre: String(parsed.nombre || "Anónimo"),
        ciudad: String(parsed.ciudad || ""),
        carta: String(parsed.carta || ""),
        respuesta: String(parsed.respuesta || ""),
        fecha: String(parsed.fecha || "Polo Norte"),
        createdAt: parsed.createdAt ?? null,
      });
    } catch {
      // Ignora entradas malformadas
    }
  }

  return cartas;
}
