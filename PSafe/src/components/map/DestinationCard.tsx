import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../../config/theme';
import { formatDistance } from '../../utils/geo';

export type Destination = {
  coordinate: { latitude: number; longitude: number };
  title: string;
  subtitle: string | null;
  loading: boolean;
};

type Props = {
  destination: Destination;
  distance: number | null; // en línea recta, no es la distancia de la ruta
  routeStatus: 'idle' | 'loading' | 'error';
  routeError: string | null;
  onRoutes: () => void;
  onRemove: () => void;
};

export function DestinationCard({
  destination,
  distance,
  routeStatus,
  routeError,
  onRoutes,
  onRemove,
}: Props) {
  const busy = destination.loading || routeStatus === 'loading';

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.pin}>📍</Text>
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={2}>
            {destination.loading ? 'Buscando dirección…' : destination.title}
          </Text>
          {!destination.loading && destination.subtitle && (
            <Text style={styles.subtitle} numberOfLines={2}>
              {destination.subtitle}
            </Text>
          )}
          {distance !== null && (
            <Text style={styles.distance}>A {formatDistance(distance)} en línea recta</Text>
          )}
        </View>
        <Pressable onPress={onRemove} hitSlop={12} accessibilityLabel="Quitar destino">
          <Text style={styles.close}>✕</Text>
        </Pressable>
      </View>

      {routeStatus === 'error' && routeError && <Text style={styles.error}>{routeError}</Text>}

      <Pressable
        onPress={onRoutes}
        disabled={busy}
        style={[styles.button, busy && styles.buttonDisabled]}
      >
        <Text style={styles.buttonText}>
          {routeStatus === 'loading'
            ? 'Calculando rutas…'
            : routeStatus === 'error'
              ? 'Reintentar'
              : 'Cómo llegar'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pin: { fontSize: 26 },
  text: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' },
  subtitle: { color: colors.textMuted, fontSize: 13 },
  distance: { color: colors.primary, fontSize: 12, marginTop: 2 },
  close: { color: colors.textMuted, fontSize: 18 },
  error: { color: colors.danger, fontSize: 13 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: colors.background, fontSize: 15, fontWeight: '800' },
});