import type { Coordinate } from '../types/incident';

const EARTH_RADIUS_METERS = 6371000;

const toRad = (degrees: number) => (degrees * Math.PI) / 180;

// Distancia en metros entre dos coordenadas (fórmula de Haversine)
export function distanceMeters(a: Coordinate, b: Coordinate): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) *
      Math.cos(toRad(b.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}
export function formatDuration(seconds: number): string {
    const totalMinutes = Math.max(1, Math.round(seconds / 60));
    if (totalMinutes < 60) return `${totalMinutes} min`;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
  }
  
  // Distancia mínima en metros entre un punto y una línea (lista de coordenadas)
  export function distanceToPolylineMeters(point: Coordinate, line: Coordinate[]): number {
    if (line.length === 0) return Infinity;
  
    const metersPerDegree = (Math.PI / 180) * EARTH_RADIUS_METERS;
    const cosLat = Math.cos(toRad(point.latitude));
    // El punto queda en el origen (0, 0) y se mide en metros
    const toXY = (c: Coordinate) => ({
      x: (c.longitude - point.longitude) * metersPerDegree * cosLat,
      y: (c.latitude - point.latitude) * metersPerDegree,
    });
  
    let prev = toXY(line[0]);
    let min = Math.hypot(prev.x, prev.y);
  
    for (let i = 1; i < line.length; i++) {
      const cur = toXY(line[i]);
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const lengthSquared = dx * dx + dy * dy;
      let t = lengthSquared === 0 ? 0 : -(prev.x * dx + prev.y * dy) / lengthSquared;
      t = Math.max(0, Math.min(1, t));
      const distance = Math.hypot(prev.x + t * dx, prev.y + t * dy);
      if (distance < min) min = distance;
      prev = cur;
    }
    return min;
  }