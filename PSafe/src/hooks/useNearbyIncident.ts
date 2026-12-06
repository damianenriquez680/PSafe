import { useMemo } from 'react';

import { isIncidentActive } from '../config/incidentMeta';
import type { Coordinate, Incident } from '../types/incident';
import { distanceMeters } from '../utils/geo';

export type NearbyIncident = { incident: Incident; distance: number };

// Devuelve la incidencia activa más cercana dentro del radio (alertas pasivas)
export function useNearbyIncident(
  coords: Coordinate | null,
  incidents: Incident[],
  radiusMeters = 300
): NearbyIncident | null {
  return useMemo(() => {
    if (!coords) return null;

    let best: NearbyIncident | null = null;
    for (const incident of incidents) {
      if (!isIncidentActive(incident)) continue;
      const distance = distanceMeters(coords, incident.coordinate);
      if (distance <= radiusMeters && (!best || distance < best.distance)) {
        best = { incident, distance };
      }
    }
    return best;
  }, [coords?.latitude, coords?.longitude, incidents, radiusMeters]);
}