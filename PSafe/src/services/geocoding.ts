import { HAS_ORS_KEY, ORS_API_KEY } from '../config/env';
import type { Coordinate } from '../types/incident';
import type { Place } from '../types/place';

// Proveedor principal: Pelias de OpenRouteService (usa la clave del .env).
// Respaldo automático: Photon, sin clave, para cuando no hay clave o el servicio falla.
// Los dos usan datos © colaboradores de OpenStreetMap.
const PELIAS_URL = 'https://api.heigit.org/pelias/v1';
const PHOTON_URL = 'https://photon.komoot.io';
const REQUEST_TIMEOUT_MS = 6000;

// Las búsquedas se limitan a Hermosillo y alrededores
const HERMOSILLO_CENTER: Coordinate = { latitude: 29.0729, longitude: -110.9559 };
const SEARCH_RADIUS_KM = 40;
const PHOTON_BBOX = '-111.37,28.71,-110.54,29.43'; // minLon,minLat,maxLon,maxLat

type PeliasFeature = {
  geometry: { coordinates: [number, number] };
  properties: { gid?: string; id?: string; name?: string; label?: string };
};
type PeliasResponse = { features?: PeliasFeature[] };

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
  };
};
type PhotonResponse = { features?: PhotonFeature[] };

export class GeocodingError extends Error {
  status: number;

  constructor(status: number) {
    super(`Error de geocodificación (${status})`);
    this.status = status;
  }
}

export function describeGeocodingError(error: unknown): string {
  if (error instanceof GeocodingError && error.status === 429) {
    return 'Demasiadas búsquedas seguidas. Espera un momento e intenta de nuevo.';
  }
  return 'El buscador no está disponible ahora. Puedes mantener presionado el mapa para colocar un pin.';
}

// GET con límite de tiempo, para que nunca se quede "Buscando…" para siempre
async function getJson<T>(
  url: string,
  headers: Record<string, string>,
  signal?: AbortSignal
): Promise<T> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', ...headers },
    });
    if (!response.ok) throw new GeocodingError(response.status);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

function peliasRequest(path: string, params: Record<string, string>, signal?: AbortSignal) {
  // La clave va en el encabezado y también como parámetro, por compatibilidad
  const query = new URLSearchParams({ api_key: ORS_API_KEY, ...params }).toString();
  return getJson<PeliasResponse>(
    `${PELIAS_URL}${path}?${query}`,
    { Authorization: ORS_API_KEY },
    signal
  );
}

function photonRequest(path: string, params: Record<string, string>, signal?: AbortSignal) {
  const query = new URLSearchParams(params).toString();
  return getJson<PhotonResponse>(`${PHOTON_URL}${path}?${query}`, {}, signal);
}

function peliasToPlace(feature: PeliasFeature): Place {
  const [longitude, latitude] = feature.geometry.coordinates;
  const label = feature.properties.label ?? feature.properties.name ?? 'Ubicación';
  return {
    id: feature.properties.gid ?? feature.properties.id ?? `${latitude},${longitude}`,
    name: feature.properties.name ?? label,
    label,
    coordinate: { latitude, longitude },
  };
}

function photonToPlace(feature: PhotonFeature): Place {
  const [longitude, latitude] = feature.geometry.coordinates;
  const p = feature.properties;
  const streetLine = p.street ? [p.street, p.housenumber].filter(Boolean).join(' ') : null;
  const name = p.name ?? streetLine ?? p.district ?? p.city ?? 'Ubicación';
  const parts = [name, streetLine, p.district ?? p.locality, p.city ?? p.county];
  const label = parts
    .filter((part, index): part is string => !!part && parts.indexOf(part) === index)
    .join(', ');

  return {
    id: p.osm_id ? `${p.osm_type ?? ''}${p.osm_id}` : `${latitude},${longitude}`,
    name,
    label,
    coordinate: { latitude, longitude },
  };
}

// Caché sencilla para no repetir la misma búsqueda
const searchCache = new Map<string, Place[]>();

export async function searchPlaces(text: string, signal?: AbortSignal): Promise<Place[]> {
  const key = text.trim().toLowerCase();
  const cached = searchCache.get(key);
  if (cached) return cached;

  let places: Place[] = [];
  let peliasOk = false;

  if (HAS_ORS_KEY) {
    try {
      const data = await peliasRequest(
        '/autocomplete',
        {
          text,
          size: '6',
          'boundary.circle.lon': String(HERMOSILLO_CENTER.longitude),
          'boundary.circle.lat': String(HERMOSILLO_CENTER.latitude),
          'boundary.circle.radius': String(SEARCH_RADIUS_KM),
          'focus.point.lon': String(HERMOSILLO_CENTER.longitude),
          'focus.point.lat': String(HERMOSILLO_CENTER.latitude),
        },
        signal
      );
      places = (data.features ?? []).map(peliasToPlace);
      peliasOk = true;
    } catch (error) {
      if (signal?.aborted) throw error;
    }
  }

  // Respaldo: si no hay clave, falló OpenRouteService o no encontró nada
  if (places.length === 0) {
    try {
      const data = await photonRequest(
        '/api',
        {
          q: text,
          limit: '6',
          lat: String(HERMOSILLO_CENTER.latitude),
          lon: String(HERMOSILLO_CENTER.longitude),
          bbox: PHOTON_BBOX,
        },
        signal
      );
      places = (data.features ?? []).map(photonToPlace);
    } catch (error) {
      if (signal?.aborted || !peliasOk) throw error;
    }
  }

  if (places.length > 0) searchCache.set(key, places);
  return places;
}

// Convierte coordenadas en una dirección legible
export async function reversePlace(
  coordinate: Coordinate,
  signal?: AbortSignal
): Promise<Place | null> {
  if (HAS_ORS_KEY) {
    try {
      const data = await peliasRequest(
        '/reverse',
        {
          'point.lon': String(coordinate.longitude),
          'point.lat': String(coordinate.latitude),
          size: '1',
        },
        signal
      );
      const feature = data.features?.[0];
      if (feature) return peliasToPlace(feature);
    } catch (error) {
      if (signal?.aborted) throw error;
    }
  }

  const data = await photonRequest(
    '/reverse',
    { lon: String(coordinate.longitude), lat: String(coordinate.latitude), limit: '1' },
    signal
  );
  const feature = data.features?.[0];
  return feature ? photonToPlace(feature) : null;
}
