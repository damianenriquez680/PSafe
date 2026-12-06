import type { Coordinate } from '../types/incident';
import type { Route } from '../types/route';
import { OrsError, orsPost } from './ors';

const DIRECTIONS_PATH = '/v2/directions/driving-car/geojson';

type DirectionsFeature = {
  properties: { summary: { distance: number; duration: number } };
  geometry: { coordinates: [number, number][] };
};

type DirectionsResponse = { features?: DirectionsFeature[] };

// Pide la ruta principal y hasta 2 alternativas entre dos puntos
export async function fetchRoutes(
  origin: Coordinate,
  destination: Coordinate,
  signal?: AbortSignal
): Promise<Route[]> {
  const coordinates = [
    [origin.longitude, origin.latitude],
    [destination.longitude, destination.latitude],
  ];
  const send = (body: object) => orsPost<DirectionsResponse>(DIRECTIONS_PATH, body, signal);

  let data: DirectionsResponse | null = null;
  try {
    data = await send({
      coordinates,
      instructions: false,
      alternative_routes: { target_count: 3, share_factor: 0.6, weight_factor: 1.6 },
    });
  } catch (error) {
    // Las alternativas solo se permiten en trayectos cortos: se reintenta sin ellas
    if (!(error instanceof OrsError && error.status === 400)) throw error;
  }
  if (!data) {
    data = await send({ coordinates, instructions: false });
  }

  return (data.features ?? []).map((feature, index) => ({
    id: `route-${index}`,
    distance: feature.properties.summary.distance,
    duration: feature.properties.summary.duration,
    coordinates: feature.geometry.coordinates.map(([longitude, latitude]) => ({
      latitude,
      longitude,
    })),
  }));
}