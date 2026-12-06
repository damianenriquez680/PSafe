import { useEffect, useState } from 'react';

import { describeGeocodingError, searchPlaces } from '../services/geocoding';
import type { Place } from '../types/place';

const MIN_CHARS = 3;
const DEBOUNCE_MS = 500;

// Busca lugares mientras el usuario escribe, esperando a que haga una pausa
export function usePlaceSearch(query: string, enabled: boolean) {
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const text = query.trim();

    if (!enabled || text.length < MIN_CHARS) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const places = await searchPlaces(text, controller.signal);
        setResults(places);
        setError(null);
      } catch (e) {
        if (controller.signal.aborted) return;
        setResults([]);
        setError(describeGeocodingError(e));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, enabled]);

  return { results, loading, error };
}