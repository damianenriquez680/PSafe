import type { Coordinate } from './incident';

export type Place = {
  id: string;
  name: string;
  label: string;
  coordinate: Coordinate;
};