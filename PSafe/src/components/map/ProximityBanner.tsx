import { StyleSheet, Text, View } from 'react-native';

import { CATEGORY_META } from '../../config/incidentMeta';
import { colors, radius, spacing } from '../../config/theme';
import type { NearbyIncident } from '../../hooks/useNearbyIncident';
import { formatDistance } from '../../utils/geo';

export function ProximityBanner({ nearby }: { nearby: NearbyIncident }) {
  const { incident, distance } = nearby;
  const meta = CATEGORY_META[incident.category];
  const critical = incident.severity !== 'normal';
  return (
    <View
      style={[
        styles.banner,
        { borderColor: critical ? colors.danger : colors.warning },
      ]}
    >
      <Text style={styles.emoji}>{meta.emoji}</Text>
      <View style={styles.text}>
        <Text style={styles.title}>
          {critical ? 'Precaución: ' : ''}
          {incident.title} a {formatDistance(distance)}
        </Text>
        <Text style={styles.subtitle}>{meta.label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 2,
    padding: spacing.md,
  },
  emoji: { fontSize: 26 },
  text: { flex: 1 },
  title: { color: colors.text, fontSize: 15, fontWeight: '700' },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});