import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CATEGORY_META, SEVERITY_META, STATUS_META } from '../../config/incidentMeta';
import { colors, radius, spacing } from '../../config/theme';
import type { Incident } from '../../types/incident';
import { formatDistance } from '../../utils/geo';

type Props = {
  incident: Incident;
  distance: number | null;
  onClose: () => void;
};

export function IncidentCard({ incident, distance, onClose }: Props) {
  const category = CATEGORY_META[incident.category];
  const status = STATUS_META[incident.status];
  const severity = SEVERITY_META[incident.severity];
  const isSample = incident.id.startsWith('sample-');
  const date = new Date(incident.reportedAt).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.emoji}>{category.emoji}</Text>
        <View style={styles.headerText}>
          <Text style={styles.title}>{incident.title}</Text>
          <Text style={styles.subtitle}>
            {category.label} · {incident.source === 'official' ? 'Oficial' : 'Ciudadano'}
          </Text>
        </View>
        <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Cerrar">
          <Text style={styles.close}>✕</Text>
        </Pressable>
      </View>

      {incident.address ? <Text style={styles.address}>📍 {incident.address}</Text> : null}
      <Text style={styles.description}>{incident.description}</Text>

      <View style={styles.badges}>
        <View style={[styles.badge, { backgroundColor: status.color }]}>
          <Text style={styles.badgeText}>{status.label}</Text>
        </View>
        <View style={[styles.badgeOutline, { borderColor: severity.color }]}>
          <Text style={[styles.badgeOutlineText, { color: severity.color }]}>
            {severity.label}
          </Text>
        </View>
        {isSample && (
          <View style={[styles.badgeOutline, { borderColor: colors.textMuted }]}>
            <Text style={[styles.badgeOutlineText, { color: colors.textMuted }]}>
              Dato de ejemplo
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.meta}>
        {date}
        {distance !== null ? ` · a ${formatDistance(distance)}` : ''}
        {incident.confirmations > 0 ? ` · ${incident.confirmations} confirmaciones` : ''}
      </Text>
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
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  emoji: { fontSize: 28 },
  headerText: { flex: 1 },
  title: { color: colors.text, fontSize: 17, fontWeight: '700' },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  close: { color: colors.textMuted, fontSize: 18 },
  address: { color: colors.text, fontSize: 13 },
  description: { color: colors.text, fontSize: 14, lineHeight: 20 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  badgeText: { color: '#0B1B2B', fontSize: 12, fontWeight: '700' },
  badgeOutline: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  badgeOutlineText: { fontSize: 12, fontWeight: '700' },
  meta: { color: colors.textMuted, fontSize: 12 },
});