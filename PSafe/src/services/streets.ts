import type { Coordinate } from '../types/incident';
import { distanceMeters } from '../utils/geo';
import { orsPost } from './ors';

// Distancia máxima entre el punto elegido y el eje de la calle más cercana
export const MAX_STREET_DISTANCE_M = 12;
const SNAP_SEARCH_RADIUS_M = 40;

type SnapResponse = {
  locations?: ({ location: [number, number]; name?: string } | null)[];
};

export type StreetCheck =
  | { valid: true; snapped: Coordinate; streetName: string | null; distance: number }
  | { valid: false; distance: number | null };

// Ajusta el punto a la calle transitable más cercana y comprueba que esté cerca
export async function snapToStreet(
  coordinate: Coordinate,
  signal?: AbortSignal
): Promise<StreetCheck> {
  const data = await orsPost<SnapResponse>(
    '/v2/snap/driving-car',
    {
      locations: [[coordinate.longitude, coordinate.latitude]],
      radius: SNAP_SEARCH_RADIUS_M,
    },
    signal
  );

  const found = data.locations?.[0];
  if (!found) return { valid: false, distance: null };

  const [longitude, latitude] = found.location;
  const snapped: Coordinate = { latitude, longitude };
  const distance = distanceMeters(coordinate, snapped);

  if (distance > MAX_STREET_DISTANCE_M) return { valid: false, distance };

  const name = found.name?.trim();
  return { valid: true, snapped, streetName: name ? name : null, distance };
}
