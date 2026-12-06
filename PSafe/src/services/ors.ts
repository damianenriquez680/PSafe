import { ORS_API_KEY } from '../config/env';

// La dirección antigua (api.openrouteservice.org) se apagó el 24-nov-2026 y responde 410.
// Ahora todo va por api.heigit.org; la misma clave sigue funcionando.
const BASE_URL = 'https://api.heigit.org/openrouteservice';

export class OrsError extends Error {
  status: number;

  constructor(status: number) {
    super(`Error de OpenRouteService (${status})`);
    this.status = status;
  }
}

export function describeOrsError(error: unknown, fallback: string): string {
  if (error instanceof OrsError) {
    if (error.status === 401 || error.status === 403) {
      return 'La clave de OpenRouteService no es válida.';
    }
    if (error.status === 429) {
      return 'Se alcanzó el límite de peticiones. Intenta más tarde.';
    }
    if (error.status === 404) {
      return 'No se encontró una ruta hasta ese punto.';
    }
    if (error.status >= 500) {
      return 'El servicio de mapas no está respondiendo. Intenta en unos minutos.';
    }
    return `OpenRouteService respondió con error ${error.status}.`;
  }
  if (error instanceof TypeError) {
    return 'No hay conexión con el servicio de mapas. Revisa tu internet.';
  }
  return fallback;
}

// Petición POST a OpenRouteService con la clave en el encabezado
export async function orsPost<T>(
  path: string,
  body: unknown,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      Authorization: ORS_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json, application/geo+json; charset=utf-8',
    },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw new OrsError(response.status);
  return (await response.json()) as T;
}