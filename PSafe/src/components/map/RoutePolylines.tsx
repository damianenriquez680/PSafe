import { Polyline } from 'react-native-maps';

import { colors } from '../../config/theme';
import type { Route } from '../../types/route';

type Props = {
  routes: Route[];
  selectedId: string;
  onSelect: (id: string) => void;
};

// La ruta seleccionada se dibuja al final para quedar encima de las demás
export function RoutePolylines({ routes, selectedId, onSelect }: Props) {
  const ordered = [
    ...routes.filter((r) => r.id !== selectedId),
    ...routes.filter((r) => r.id === selectedId),
  ];

  return (
    <>
      {ordered.map((route) => {
        const selected = route.id === selectedId;
        return (
          <Polyline
            key={route.id}
            coordinates={route.coordinates}
            strokeColor={selected ? colors.primary : '#8AA0B5'}
            strokeWidth={selected ? 7 : 5}
            tappable
            onPress={() => onSelect(route.id)}
          />
        );
      })}
    </>
  );
}