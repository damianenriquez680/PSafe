import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  CATEGORY_META,
  SEVERITY_META,
  STATUS_META,
  isIncidentActive,
  isIncidentCritical,
} from '../../config/incidentMeta';
import { colors, radius, spacing } from '../../config/theme';
import type { Incident, IncidentStatus } from '../../types/incident';

type Props = {
  incidents: Incident[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onUpdate: (id: string, patch: Partial<Incident>) => void;
  onDelete: (id: string) => void;
  onRegister: () => void;
};

type Action = { label: string; color: string; run: () => void };

export function AdminPanel({ incidents, selectedId, onSelect, onUpdate, onDelete, onRegister }: Props) {
  const selected = incidents.find((i) => i.id === selectedId) ?? null;

  // Formulario de "Solicitar información"
  const [asking, setAsking] = useState(false);
  const [infoText, setInfoText] = useState('');
  useEffect(() => {
    setAsking(false);
    setInfoText('');
  }, [selectedId]);

  // Orden: críticos, pendientes, activos y al final los cerrados
  const sorted = useMemo(() => {
    const rank = (i: Incident) =>
      isIncidentCritical(i) ? 0 : i.status === 'received' ? 1 : isIncidentActive(i) ? 2 : 3;
    return [...incidents].sort(
      (a, b) => rank(a) - rank(b) || b.reportedAt.localeCompare(a.reportedAt)
    );
  }, [incidents]);

  const critical = incidents.filter(isIncidentCritical);
  const pending = incidents.filter((i) => i.status === 'received').length;

  const setStatus = (incident: Incident, status: IncidentStatus) =>
    onUpdate(incident.id, { status, needsInfo: false, infoRequest: undefined });

  const actionsFor = (incident: Incident): Action[] => {
    const list: Action[] = [];
    if (incident.status === 'received') {
      list.push({ label: 'Aprobar', color: colors.success, run: () => setStatus(incident, 'official') });
      list.push({ label: 'Solicitar información', color: colors.info, run: () => setAsking(true) });
      list.push({ label: 'Rechazar', color: colors.danger, run: () => setStatus(incident, 'rejected') });
    }
    if (incident.status === 'official') {
      list.push({ label: 'Pasar a reparación', color: '#FB923C', run: () => setStatus(incident, 'in_repair') });
    }
    if (incident.status === 'in_repair') {
      list.push({ label: 'Marcar reparado', color: colors.success, run: () => setStatus(incident, 'repaired') });
    }
    return list;
  };

  const confirmDelete = (incident: Incident) =>
    Alert.alert('Eliminar reporte', `¿Eliminar "${incident.title}"? Esta acción no se puede deshacer.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(incident.id) },
    ]);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Panel de administrador</Text>
        <Pressable onPress={onRegister} style={styles.registerButton}>
          <Text style={styles.registerText}>+ Registrar</Text>
        </Pressable>
      </View>

      {critical.length > 0 && !selected && (
        <Pressable onPress={() => onSelect(critical[0].id)} style={styles.alert}>
          <Text style={styles.alertText}>
            🚨 {critical.length} {critical.length === 1 ? 'reporte en estado crítico' : 'reportes en estado crítico'}
          </Text>
        </Pressable>
      )}

      {selected ? (
        <View style={styles.detail}>
          <Pressable onPress={() => onSelect(null)} hitSlop={8}>
            <Text style={styles.back}>← Lista de reportes</Text>
          </Pressable>

          <Text style={styles.detailTitle}>
            {CATEGORY_META[selected.category].emoji} {selected.title}
          </Text>
          {selected.address ? <Text style={styles.muted}>📍 {selected.address}</Text> : null}
          <Text style={styles.body}>{selected.description}</Text>

          <View style={styles.badges}>
            <View style={[styles.badge, { backgroundColor: STATUS_META[selected.status].color }]}>
              <Text style={styles.badgeText}>{STATUS_META[selected.status].label}</Text>
            </View>
            <View style={[styles.badgeOutline, { borderColor: SEVERITY_META[selected.severity].color }]}>
              <Text style={[styles.badgeOutlineText, { color: SEVERITY_META[selected.severity].color }]}>
                {SEVERITY_META[selected.severity].label}
              </Text>
            </View>
            {isIncidentCritical(selected) && (
              <View style={[styles.badgeOutline, { borderColor: colors.danger }]}>
                <Text style={[styles.badgeOutlineText, { color: colors.danger }]}>Crítico</Text>
              </View>
            )}
            {selected.locationVerified === false && (
              <View style={[styles.badgeOutline, { borderColor: colors.warning }]}>
                <Text style={[styles.badgeOutlineText, { color: colors.warning }]}>Ubicación sin validar</Text>
              </View>
            )}
            {selected.needsInfo && (
              <View style={[styles.badgeOutline, { borderColor: colors.info }]}>
                <Text style={[styles.badgeOutlineText, { color: colors.info }]}>Información solicitada</Text>
              </View>
            )}
          </View>

          <Text style={styles.muted}>
            {selected.source === 'official' ? 'Registro oficial' : 'Reporte ciudadano'} ·{' '}
            {selected.confirmations} confirmaciones
          </Text>

          {selected.infoRequest ? (
            <Text style={styles.muted}>💬 Información solicitada: {selected.infoRequest}</Text>
          ) : null}

          {selected.status === 'received' && selected.locationVerified === false && (
            <Text style={styles.muted}>
              La ubicación no se pudo validar automáticamente: revisa en el mapa que el punto esté
              sobre una calle antes de aprobar.
            </Text>
          )}

          {asking && (
            <View style={styles.askBox}>
              <Text style={styles.muted}>¿Qué información o fotos necesitas del usuario?</Text>
              <TextInput
                value={infoText}
                onChangeText={setInfoText}
                placeholder="Ej. Sube una foto del bache"
                placeholderTextColor={colors.textMuted}
                style={styles.askInput}
                multiline
                maxLength={200}
              />
              <View style={styles.actions}>
                <Pressable
                  onPress={() => {
                    onUpdate(selected.id, { needsInfo: true, infoRequest: infoText.trim() });
                    setAsking(false);
                  }}
                  disabled={infoText.trim().length === 0}
                  style={[
                    styles.action,
                    { backgroundColor: colors.info, opacity: infoText.trim().length === 0 ? 0.5 : 1 },
                  ]}
                >
                  <Text style={styles.actionText}>Enviar solicitud</Text>
                </Pressable>
                <Pressable onPress={() => setAsking(false)} style={styles.actionCancel}>
                  <Text style={styles.actionCancelText}>Cancelar</Text>
                </Pressable>
              </View>
            </View>
          )}

          <View style={[styles.actions, asking && { display: 'none' }]}>
            {actionsFor(selected).map((action) => (
              <Pressable
                key={action.label}
                onPress={action.run}
                style={[styles.action, { backgroundColor: action.color }]}
              >
                <Text style={styles.actionText}>{action.label}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => confirmDelete(selected)} style={styles.actionDelete}>
              <Text style={styles.actionDeleteText}>Eliminar</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <>
          <Text style={styles.muted}>
            {incidents.length} reportes · {pending} pendientes · {critical.length} críticos
          </Text>
          <ScrollView style={styles.list} nestedScrollEnabled>
            {sorted.map((incident) => {
              const meta = CATEGORY_META[incident.category];
              const dimmed = !isIncidentActive(incident);
              return (
                <Pressable
                  key={incident.id}
                  onPress={() => onSelect(incident.id)}
                  style={[styles.row, dimmed && { opacity: 0.55 }]}
                >
                  <Text style={styles.rowEmoji}>{meta.emoji}</Text>
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {incident.title}
                    </Text>
                    <Text style={styles.muted} numberOfLines={1}>
                      {STATUS_META[incident.status].label}
                      {incident.needsInfo ? ' · info solicitada' : ''}
                    </Text>
                  </View>
                  {isIncidentCritical(incident) && <Text style={styles.rowCritical}>Crítico</Text>}
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.text, fontSize: 16, fontWeight: '800' },
  registerButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  registerText: { color: colors.background, fontSize: 13, fontWeight: '800' },
  alert: {
    borderWidth: 1.5,
    borderColor: colors.danger,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  alertText: { color: colors.danger, fontSize: 13, fontWeight: '700' },
  muted: { color: colors.textMuted, fontSize: 12 },
  list: { maxHeight: 190 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowEmoji: { fontSize: 22 },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  rowCritical: { color: colors.danger, fontSize: 12, fontWeight: '800' },
  detail: { gap: spacing.sm },
  back: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  detailTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  body: { color: colors.text, fontSize: 14, lineHeight: 20 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  badge: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill },
  badgeText: { color: colors.background, fontSize: 12, fontWeight: '700' },
  badgeOutline: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  badgeOutlineText: { fontSize: 12, fontWeight: '700' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  action: { borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  actionText: { color: colors.background, fontSize: 13, fontWeight: '800' },
  actionDelete: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.danger,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  actionDeleteText: { color: colors.danger, fontSize: 13, fontWeight: '800' },
  actionCancel: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  actionCancelText: { color: colors.textMuted, fontSize: 13, fontWeight: '800' },
  askBox: { gap: spacing.sm },
  askInput: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    color: colors.text,
    fontSize: 14,
    minHeight: 60,
    padding: spacing.md,
    textAlignVertical: 'top',
  },
});
