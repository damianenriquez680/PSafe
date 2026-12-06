import { useEffect, useState } from 'react';

import { reversePlace } from '../services/geocoding';
import type { Coordinate } from '../types/incident';

// Busca el nombre de la calle del punto elegido. Es solo informativo:
// si el servicio falla no se muestra ningún error ni se bloquea el reporte.
// Con enabled=false no hace ninguna petición.
export function useAddress(
  coordinate: Coordinate,
  enabled = true
): { address: string | null; loading: boolean } {
  const key = `${coordinate.latitude.toFixed(6)},${coordinate.longitude.toFixed(6)}`;
  const [result, setResult] = useState<{ key: string; address: string | null } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const place = await reversePlace(coordinate, controller.signal);
        if (controller.signal.aborted) return;
        setResult({ key, address: place?.name ?? null });
      } catch {
        if (controller.signal.aborted) return;
        setResult({ key, address: null });
      }
    }, 600);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [coordinate.latitude, coordinate.longitude, enabled]);

  if (!enabled) return { address: null, loading: false };
  if (result && result.key === key) return { address: result.address, loading: false };
  return { address: null, loading: true };
}
