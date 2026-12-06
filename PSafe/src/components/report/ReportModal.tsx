import { useRef, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
    CATEGORY_META,
    DEFAULT_SEVERITY,
    REPORTABLE_CATEGORIES,
    SEVERITY_META,
    isIncidentActive,
} from '../../config/incidentMeta';
import { colors, radius, spacing } from '../../config/theme';
import { useAddress } from '../../hooks/useAddress';
import { useStreetValidation, type StreetCheckState } from '../../hooks/useStreetValidation';
import type {
    Coordinate,
    Incident,
    IncidentCategory,
    IncidentSeverity,
} from '../../types/incident';
import { distanceMeters } from '../../utils/geo';

const DUPLICATE_DISTANCE_M = 25;
const MAX_DESCRIPTION = 200;
const SEVERITIES: IncidentSeverity[] = ['normal', 'high', 'critical'];

export type NewReport = {
  category: IncidentCategory;
  severity: IncidentSeverity;
  description: string;
  coordinate: Coordinate; // ya ajustada al eje de la calle
  address: string | null;
  locationVerified: boolean; // false si no se pudo validar la calle
};

type Props = {
  initialCoordinate: Coordinate;
  userCoordinate: Coordinate | null;
  existingIncidents: Incident[];
  onClose: () => void;
  onSubmit: (report: NewReport) => void;
  categories?: IncidentCategory[]; // por defecto, las que puede reportar un ciudadano
  title?: string;
};

// Muestra si el punto elegido está sobre una calle
function StreetChip({
  check,
  address,
  addressLoading,
}: {
  check: StreetCheckState;
  address: string | null;
  addressLoading: boolean;
}) {
  let color: string = colors.textMuted;
  let text: string;

  if (check.status === 'checking') {
    text = 'Verificando calle…';
  } else if (check.status === 'valid') {
    color = colors.success;
    text = `✓ Calle válida${check.streetName ? `: ${check.streetName}` : ''}`;
  } else if (check.status === 'invalid') {
    color = colors.danger;
    text = `✕ ${check.message}`;
  } else {
    // No se pudo consultar el servicio: se permite enviar y el administrador valida la ubicación
    text = addressLoading ? 'Ubicando…' : address ? `📍 ${address}` : '📍 Ubicación seleccionada';
  }

  return (
    <View style={[styles.chip, { borderColor: color }]}>
      <Text
        style={[styles.chipText, { color: color === colors.textMuted ? colors.text : color }]}
        numberOfLines={2}
      >
        {text}
      </Text>
    </View>
  );
}

export function ReportModal({
  initialCoordinate,
  userCoordinate,
  existingIncidents,
  onClose,
  onSubmit,
  categories = REPORTABLE_CATEGORIES,
  title = 'Reportar problema vial',
}: Props) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);

  const [center, setCenter] = useState<Coordinate>(initialCoordinate);
  const [category, setCategory] = useState<IncidentCategory | null>(null);
  const [severity, setSeverity] = useState<IncidentSeverity>('normal');
  const [description, setDescription] = useState('');

  const check = useStreetValidation(center);
  // La dirección de respaldo solo se consulta si no se pudo validar la calle
  const { address: lookedUpAddress, loading: addressLoading } = useAddress(
    center,
    check.status === 'unverified'
  );
  const canSubmit =
    category !== null && (check.status === 'valid' || check.status === 'unverified');

  const handlePickCategory = (value: IncidentCategory) => {
    setCategory(value);
    setSeverity(DEFAULT_SEVERITY[value]);
  };

  const handleUseMyLocation = () => {
    if (!userCoordinate) return;
    mapRef.current?.animateToRegion(
      {
        latitude: userCoordinate.latitude,
        longitude: userCoordinate.longitude,
        latitudeDelta: 0.004,
        longitudeDelta: 0.004,
      },
      500
    );
  };

  const handleSubmit = () => {
    if (!category || (check.status !== 'valid' && check.status !== 'unverified')) return;

    // Con la calle validada se usa el punto ajustado; si no se pudo validar, el pin tal como se puso
    const point = check.status === 'valid' ? check.snapped : center;
    const address = check.status === 'valid' ? check.streetName : lookedUpAddress;

    const send = () =>
      onSubmit({
        category,
        severity,
        description,
        coordinate: point,
        address,
        locationVerified: check.status === 'valid',
      });

    // Evita duplicados: avisa si ya hay un reporte activo parecido muy cerca
    const similar = existingIncidents.find(
      (incident) =>
        incident.category === category &&
        isIncidentActive(incident) &&
        distanceMeters(incident.coordinate, point) <= DUPLICATE_DISTANCE_M
    );

    if (similar) {
      const meters = Math.round(distanceMeters(similar.coordinate, point));
      Alert.alert(
        'Ya existe un reporte similar',
        `Hay un reporte de "${CATEGORY_META[category].label}" a ${meters} m de este punto. ¿Quieres enviar el tuyo de todos modos?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Enviar de todos modos', onPress: send },
        ]
      );
      return;
    }

    send();
  };

  const hint = !category
    ? 'Elige el tipo de problema'
    : check.status === 'checking' || check.status === 'invalid'
      ? 'Ubica la mira sobre una calle'
      : null;

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
          <Text style={styles.headerTitle}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Cerrar">
            <Text style={styles.close}>✕</Text>
          </Pressable>
        </View>

        {/* Mapa con mira: se mueve el mapa hasta que la mira quede sobre la calle */}
        <View style={styles.mapWrap}>
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFill}
            initialRegion={{
              latitude: initialCoordinate.latitude,
              longitude: initialCoordinate.longitude,
              latitudeDelta: 0.004,
              longitudeDelta: 0.004,
            }}
            showsUserLocation
            showsMyLocationButton={false}
            showsCompass={false}
            rotateEnabled={false}
            pitchEnabled={false}
            onRegionChangeComplete={(region) =>
              setCenter({ latitude: region.latitude, longitude: region.longitude })
            }
          >
            {check.status === 'valid' && (
              <Marker coordinate={check.snapped} pinColor={colors.success} />
            )}
          </MapView>

          <View style={styles.reticleWrap} pointerEvents="none">
            <View style={styles.reticle}>
              <View style={styles.reticleDot} />
            </View>
          </View>

          <Pressable
            onPress={handleUseMyLocation}
            disabled={!userCoordinate}
            style={[styles.locate, { opacity: userCoordinate ? 1 : 0.4 }]}
            accessibilityLabel="Usar mi ubicación"
          >
            <Text style={styles.locateIcon}>◎</Text>
          </Pressable>

          <View style={styles.chipWrap} pointerEvents="none">
            <StreetChip check={check} address={lookedUpAddress} addressLoading={addressLoading} />
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.sectionTitle}>Tipo de problema</Text>
          <View style={styles.grid}>
            {categories.map((value) => {
              const meta = CATEGORY_META[value];
              const selected = category === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => handlePickCategory(value)}
                  style={[styles.category, selected && styles.categorySelected]}
                >
                  <Text style={styles.categoryEmoji}>{meta.emoji}</Text>
                  <Text style={styles.categoryLabel} numberOfLines={2}>
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionTitle}>Gravedad</Text>
          <View style={styles.severityRow}>
            {SEVERITIES.map((value) => {
              const meta = SEVERITY_META[value];
              const selected = severity === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => setSeverity(value)}
                  style={[
                    styles.severity,
                    selected && { borderColor: meta.color, backgroundColor: colors.surfaceAlt },
                  ]}
                >
                  <Text style={[styles.severityLabel, selected && { color: meta.color }]}>
                    {meta.label}
                  </Text>
                  <Text style={styles.severityHint}>{meta.hint}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionTitle}>Descripción (opcional)</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Ej. Bache grande en el carril derecho"
            placeholderTextColor={colors.textMuted}
            style={styles.textArea}
            multiline
            maxLength={MAX_DESCRIPTION}
          />
          <Text style={styles.counter}>
            {description.length}/{MAX_DESCRIPTION}
          </Text>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          {hint && <Text style={styles.hint}>{hint}</Text>}
          <Pressable
            onPress={handleSubmit}
            disabled={!canSubmit}
            style={[styles.submit, !canSubmit && styles.submitDisabled]}
          >
            <Text style={styles.submitText}>Enviar reporte</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  headerTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  close: { color: colors.textMuted, fontSize: 20 },

  mapWrap: { height: 270 },
  reticleWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticleDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  locate: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locateIcon: { color: colors.primary, fontSize: 22 },
  chipWrap: { position: 'absolute', left: spacing.md, right: 64, bottom: spacing.md },
  chip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipText: { color: colors.text, fontSize: 12, fontWeight: '600' },

  scroll: { flex: 1 },
  form: { padding: spacing.lg, gap: spacing.md },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  category: {
    flexBasis: '31%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.surface,
  },
  categorySelected: { borderColor: colors.primary, backgroundColor: colors.surfaceAlt },
  categoryEmoji: { fontSize: 24 },
  categoryLabel: { color: colors.text, fontSize: 12, textAlign: 'center' },

  severityRow: { flexDirection: 'row', gap: spacing.sm },
  severity: {
    flex: 1,
    padding: spacing.md,
    gap: 2,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.surface,
  },
  severityLabel: { color: colors.text, fontSize: 13, fontWeight: '700' },
  severityHint: { color: colors.textMuted, fontSize: 11 },

  textArea: {
    minHeight: 80,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  counter: { color: colors.textMuted, fontSize: 11, textAlign: 'right' },

  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  hint: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
  submit: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  submitDisabled: { opacity: 0.35 },
  submitText: { color: colors.background, fontSize: 16, fontWeight: '800' },
});