import { useCallback, useEffect, useRef, useState } from 'react';

import { HAS_ORS_KEY } from '../config/env';
import { describeOrsError } from '../services/ors';
import { fetchRoutes } from '../services/routing';
import type { Coordinate } from '../types/incident';
import type { Route } from '../types/route';

export type RouteState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; routes: Route[]; selectedId: string };

export function useRoutes() {
  const [state, setState] = useState<RouteState>({ status: 'idle' });
  const controllerRef = useRef<AbortController | null>(null);

  const request = useCallback(async (origin: Coordinate, destination: Coordinate) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    if (!HAS_ORS_KEY) {
      setState({
        status: 'error',
        message: 'Falta configurar la clave de OpenRouteService en el archivo .env',
      });
      return;
    }

    setState({ status: 'loading' });
    try {
      const routes = await fetchRoutes(origin, destination, controller.signal);
      if (controller.signal.aborted) return;

      if (routes.length === 0) {
        setState({ status: 'error', message: 'No se encontró una ruta hasta ese punto.' });
        return;
      }
      // Se preselecciona la ruta más rápida
      const fastest = routes.reduce((a, b) => (b.duration < a.duration ? b : a));
      setState({ status: 'ready', routes, selectedId: fastest.id });
    } catch (error) {
      if (controller.signal.aborted) return;
      setState({
        status: 'error',
        message: describeOrsError(error, 'No se pudieron calcular las rutas. Revisa tu conexión.'),
      });
    }
  }, []);

  const select = useCallback((id: string) => {
    setState((prev) => (prev.status === 'ready' ? { ...prev, selectedId: id } : prev));
  }, []);

  const clear = useCallback(() => {
    controllerRef.current?.abort();
    setState({ status: 'idle' });
  }, []);

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  return { state, request, select, clear };
}