import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Coordinate } from '../types/incident';

export type LocationPermission = 'checking' | 'granted' | 'denied';

export type UserCoords = Coordinate & {
  speed: number | null;
  heading: number | null;
};

const toCoords = (loc: Location.LocationObject): UserCoords => ({
  latitude: loc.coords.latitude,
  longitude: loc.coords.longitude,
  speed: loc.coords.speed,
  heading: loc.coords.heading,
});

export function useUserLocation() {
  const [permission, setPermission] = useState<LocationPermission>('checking');
  const [coords, setCoords] = useState<UserCoords | null>(null);
  const subscription = useRef<Location.LocationSubscription | null>(null);
  const mounted = useRef(true);

  const start = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (!mounted.current) return;

    if (status !== 'granted') {
      setPermission('denied');
      return;
    }
    setPermission('granted');

    // Posición rápida mientras llega el primer GPS preciso
    const last = await Location.getLastKnownPositionAsync();
    if (last && mounted.current) setCoords(toCoords(last));

    subscription.current?.remove();
    const sub = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 10, // solo avisa si te moviste al menos 10 m
        timeInterval: 3000,
      },
      (loc) => {
        if (mounted.current) setCoords(toCoords(loc));
      }
    );

    if (!mounted.current) {
      sub.remove();
      return;
    }
    subscription.current = sub;
  }, []);

  useEffect(() => {
    mounted.current = true;
    start();
    return () => {
      mounted.current = false;
      subscription.current?.remove();
      subscription.current = null;
    };
  }, [start]);

  return { permission, coords, retry: start };
}