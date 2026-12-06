import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../../config/theme';
import type { Incident } from '../../types/incident';
import type { Route } from '../../types/route';
import { formatDistance, formatDuration } from '../../utils/geo';

type Props = {
  title: string;
  routes: Route[];
  selectedId: string;
  incidentsByRoute: Record<string, Incident[]>;
  onSelect: (id: string) => void;
  onClose: () => void;
};

export function RoutePanel({
  title,
  routes,
  selectedId,
  incidentsByRoute,
  onSelect,
  onClose,
}: Props) {
  const fastest = routes.reduce((a, b) => (b.duration < a.duration ? b : a));

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Rutas a {title}
        </Text>
        <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Cerrar rutas">
          <Text style={styles.close}>✕</Text>
        </Pressable>
      </View>

      {routes.map((route, index) => {
        const selected = route.id === selectedId;
        const reports = incidentsByRoute[route.id] ?? [];
        return (
          <Pressable
            key={route.id}
            onPress={() => onSelect(route.id)}
            style={[styles.row, selected && styles.rowSelected]}
          >
            <View style={styles.rowMain}>
              <Text style={styles.time}>{formatDuration(route.duration)}</Text>
              <Text style={styles.meta}>
                {formatDistance(route.distance)} · Ruta {index + 1}
                {route.id === fastest.id ? ' · Más rápida' : ''}
              </Text>
              {reports.length > 0 ? (
                <Text style={styles.warning}>
                  ⚠ {reports.length} {reports.length === 1 ? 'reporte activo' : 'reportes activos'} a
                  menos de 30 m de esta ruta
                </Text>
              ) : (
                <Text style={styles.ok}>Sin reportes activos cerca de esta ruta</Text>
              )}
            </View>
            <Text style={[styles.radio, selected && styles.radioSelected]}>
              {selected ? '●' : '○'}
            </Text>
          </Pressable>
        );
      })}

      <Text style={styles.note}>
        Los tiempos son estimados sin tráfico en tiempo real.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerTitle: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '700' },
  close: { color: colors.textMuted, fontSize: 18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceAlt,
  },
  rowSelected: { borderColor: colors.primary },
  rowMain: { flex: 1, gap: 2 },
  time: { color: colors.text, fontSize: 20, fontWeight: '800' },
  meta: { color: colors.textMuted, fontSize: 13 },
  warning: { color: colors.warning, fontSize: 12, marginTop: 2 },
  ok: { color: colors.success, fontSize: 12, marginTop: 2 },
  radio: { color: colors.textMuted, fontSize: 20, marginLeft: spacing.md },
  radioSelected: { color: colors.primary },
  note: { color: colors.textMuted, fontSize: 11, marginTop: spacing.xs },
});