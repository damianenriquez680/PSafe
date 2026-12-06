import type { Coordinate } from './incident';

export type Route = {
  id: string;
  distance: number; // metros
  duration: number; // segundos
  coordinates: Coordinate[];
};