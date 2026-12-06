import { memo, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { CATEGORY_META } from '../../config/incidentMeta';
import { colors } from '../../config/theme';
import type { Incident } from '../../types/incident';

type Props = {
  incident: Incident;
  onPress: (incident: Incident) => void;
};

function IncidentMarkerBase({ incident, onPress }: Props) {
  const meta = CATEGORY_META[incident.category];
  const [tracksChanges, setTracksChanges] = useState(true);

  // Se deja de redibujar el marcador tras el primer render (mejora el rendimiento)
  useEffect(() => {
    const timer = setTimeout(() => setTracksChanges(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const dimmed = incident.status === 'repaired' || incident.status === 'rejected';

  return (
    <Marker
      coordinate={incident.coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksChanges}
      onPress={(e) => {
        e.stopPropagation();
        onPress(incident);
      }}
    >
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: meta.color,
            borderColor:
              incident.severity === 'critical'
                ? colors.danger
                : incident.severity === 'high'
                  ? colors.warning
                  : '#FFFFFF',            opacity: dimmed ? 0.5 : 1,
          },
        ]}
      >
        <Text style={styles.emoji}>{meta.emoji}</Text>
      </View>
    </Marker>
  );
}

export const IncidentMarker = memo(IncidentMarkerBase);

const styles = StyleSheet.create({
  bubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 18 },
});