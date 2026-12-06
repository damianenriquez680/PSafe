import { useEffect, useState } from 'react';

import { HAS_ORS_KEY } from '../config/env';
import { OrsError } from '../services/ors';
import { MAX_STREET_DISTANCE_M, snapToStreet } from '../services/streets';
import type { Coordinate } from '../types/incident';

export type StreetCheckState =
  | { status: 'checking' }
  | { status: 'valid'; snapped: Coordinate; streetName: string | null; distance: number }
  // El servicio respondió y el punto NO está sobre una calle: bloquea el reporte
  | { status: 'invalid'; message: string }
  // No hay clave o el servicio no responde: se permite enviar y lo valida el administrador
  | { status: 'unverified' };

const REQUEST_TIMEOUT_MS = 6000;

// Si el servicio responde 410 (ya no existe), no se vuelve a intentar en esta sesión
let snapUnavailable = false;

// Comprueba (con una pequeña pausa) si el punto está sobre una calle.
// Un fallo del servicio nunca deja la validación pendiente ni bloquea el reporte.
export function useStreetValidation(coordinate: Coordinate): StreetCheckState {
  const key = `${coordinate.latitude.toFixed(6)},${coordinate.longitude.toFixed(6)}`;
  const [result, setResult] = useState<{ key: string; state: StreetCheckState } | null>(null);

  useEffect(() => {
    if (!HAS_ORS_KEY || snapUnavailable) {
      setResult({ key, state: { status: 'unverified' } });
      return;
    }

    const controller = new AbortController();
    let timedOut = false;

    const timer = setTimeout(async () => {
      const timeout = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, REQUEST_TIMEOUT_MS);

      try {
        const check = await snapToStreet(coordinate, controller.signal);
        if (controller.signal.aborted) return;

        if (check.valid) {
          setResult({
            key,
            state: {
              status: 'valid',
              snapped: check.snapped,
              streetName: check.streetName,
              distance: check.distance,
            },
          });
        } else {
          const message =
            check.distance === null
              ? 'Aquí no hay una calle. Mueve el mapa hasta que la mira quede sobre una calle.'
              : `La calle más cercana está a ${Math.round(check.distance)} m. La mira debe quedar a menos de ${MAX_STREET_DISTANCE_M} m, sobre la calle.`;
          setResult({ key, state: { status: 'invalid', message } });
        }
      } catch (error) {
        // Cancelado porque el usuario movió el mapa: no hay nada que mostrar
        if (controller.signal.aborted && !timedOut) return;
        if (error instanceof OrsError && error.status === 410) snapUnavailable = true;
        setResult({ key, state: { status: 'unverified' } });
      } finally {
        clearTimeout(timeout);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [coordinate.latitude, coordinate.longitude]);

  // Mientras no haya resultado para ESTE punto, se considera "verificando"
  if (result && result.key === key) return result.state;
  return { status: 'checking' };
}
