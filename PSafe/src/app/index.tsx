import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DestinationCard, type Destination } from '../components/map/DestinationCard';
import { IncidentCard } from '../components/map/IncidentCard';
import { IncidentMarker } from '../components/map/IncidentMarker';
import { ProximityBanner } from '../components/map/ProximityBanner';
import { RoutePanel } from '../components/map/RoutePanel';
import { RoutePolylines } from '../components/map/RoutePolylines';
import { ProfileMenu, type Role } from '../components/map/ProfileMenu';
import { SearchBar } from '../components/map/SearchBar';
import { AdminPanel } from '../components/admin/AdminPanel';
import { ReportModal, type NewReport } from '../components/report/ReportModal';
import { ALL_CATEGORIES, CATEGORY_META, isIncidentActive } from '../config/incidentMeta';
import { colors, radius, spacing } from '../config/theme';
import { SAMPLE_INCIDENTS } from '../data/sampleIncidents';
import { useNearbyIncident } from '../hooks/useNearbyIncident';
import { useRoutes } from '../hooks/useRoutes';
import { useUserLocation } from '../hooks/useUserLocation';
import { reversePlace } from '../services/geocoding';
import type { Coordinate, Incident } from '../types/incident';
import type { Place } from '../types/place';
import { distanceMeters, distanceToPolylineMeters } from '../utils/geo';

// Centro de Hermosillo, Sonora
const HERMOSILLO_CENTER: Coordinate = { latitude: 29.0729, longitude: -110.9559 };
const HERMOSILLO_REGION = {
  ...HERMOSILLO_CENTER,
  latitudeDelta: 0.09,
  longitudeDelta: 0.09,
};

const FALLBACK_TITLE = 'Ubicación seleccionada';
// Un reporte cuenta como "en la ruta" si está a esta distancia o menos de ella
const ROUTE_INCIDENT_DISTANCE_M = 30;

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const hasCentered = useRef(false);
  const reverseRequest = useRef<AbortController | null>(null);

  const { permission, coords, retry } = useUserLocation();
  const {
    state: routeState,
    request: requestRoutes,
    select: selectRoute,
    clear: clearRoutes,
  } = useRoutes();

  const [mapReady, setMapReady] = useState(false);
  const [following, setFollowing] = useState(true);
  // Los de "sample-" son datos de ejemplo; los "report-" los crea el usuario
  const [incidents, setIncidents] = useState<Incident[]>(SAMPLE_INCIDENTS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  // Cuenta activa: simula el inicio de sesión como conductor o administrador
  const [role, setRole] = useState<Role>('driver');

  const selected = useMemo(
    () => incidents.find((i) => i.id === selectedId) ?? null,
    [incidents, selectedId]
  );
  const nearby = useNearbyIncident(coords, incidents);

  const readyRoutes = routeState.status === 'ready' ? routeState.routes : null;

  // Reportes activos que pasan cerca de cada ruta (calculado con la geometría real)
  const incidentsByRoute = useMemo(() => {
    const result: Record<string, Incident[]> = {};
    if (!readyRoutes) return result;
    for (const route of readyRoutes) {
      result[route.id] = incidents.filter(
        (incident) =>
          isIncidentActive(incident) &&
          distanceToPolylineMeters(incident.coordinate, route.coordinates) <=
            ROUTE_INCIDENT_DISTANCE_M
      );
    }
    return result;
  }, [readyRoutes, incidents]);

  // Centra el mapa en el primer GPS y luego lo sigue mientras "following" sea true
  useEffect(() => {
    if (!mapReady || !coords || !mapRef.current) return;

    if (!hasCentered.current) {
      hasCentered.current = true;
      mapRef.current.animateToRegion(
        {
          latitude: coords.latitude,
          longitude: coords.longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        },
        700
      );
      return;
    }

    if (following) {
      mapRef.current.animateCamera(
        { center: { latitude: coords.latitude, longitude: coords.longitude } },
        { duration: 600 }
      );
    }
  }, [mapReady, coords, following]);

  // Al recibir rutas, el mapa se ajusta para mostrarlas completas
  useEffect(() => {
    if (!readyRoutes || !mapRef.current) return;
    const all = readyRoutes.flatMap((route) => route.coordinates);
    mapRef.current.fitToCoordinates(all, {
      edgePadding: { top: 150, right: 40, bottom: 360, left: 40 },
      animated: true,
    });
  }, [readyRoutes]);

  // Cancela cualquier búsqueda de dirección pendiente al salir de la pantalla
  useEffect(() => {
    return () => reverseRequest.current?.abort();
  }, []);

  const handleRecenter = useCallback(() => {
    if (!coords) return;
    setFollowing(true);
    mapRef.current?.animateToRegion(
      {
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      },
      500
    );
  }, [coords]);

  // Coloca (o mueve) el pin de destino y busca su dirección
  const placePin = useCallback(
    async (coordinate: Coordinate) => {
      reverseRequest.current?.abort();
      const controller = new AbortController();
      reverseRequest.current = controller;

      clearRoutes();
      setFollowing(false);
      setSelectedId(null);
      setDestination({
        coordinate,
        title: FALLBACK_TITLE,
        subtitle: null,
        loading: true,
      });

      try {
        const place = await reversePlace(coordinate, controller.signal);
        if (controller.signal.aborted) return;
        setDestination({
          coordinate,
          title: place?.name ?? FALLBACK_TITLE,
          subtitle: place && place.label !== place.name ? place.label : null,
          loading: false,
        });
      } catch {
        if (controller.signal.aborted) return;
        setDestination({
          coordinate,
          title: FALLBACK_TITLE,
          subtitle: 'No se pudo obtener la dirección',
          loading: false,
        });
      }
    },
    [clearRoutes]
  );

  const handleSelectPlace = useCallback(
    (place: Place) => {
      reverseRequest.current?.abort();
      clearRoutes();
      setFollowing(false);
      setSelectedId(null);
      setDestination({
        coordinate: place.coordinate,
        title: place.name,
        subtitle: place.label !== place.name ? place.label : null,
        loading: false,
      });
      mapRef.current?.animateToRegion(
        {
          latitude: place.coordinate.latitude,
          longitude: place.coordinate.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        600
      );
    },
    [clearRoutes]
  );

  const handleRemoveDestination = useCallback(() => {
    reverseRequest.current?.abort();
    clearRoutes();
    setDestination(null);
  }, [clearRoutes]);

  const handleRoutes = useCallback(() => {
    if (!destination) return;
    if (!coords) {
      Alert.alert(
        'Ubicación no disponible',
        'Espera a que la app detecte tu ubicación GPS e intenta de nuevo.'
      );
      return;
    }
    setFollowing(false);
    requestRoutes(
      { latitude: coords.latitude, longitude: coords.longitude },
      destination.coordinate
    );
  }, [coords, destination, requestRoutes]);

  // Agrega el reporte nuevo al mapa (solo en memoria: se pierde al cerrar la app)
  const handleSubmitReport = useCallback((report: NewReport) => {
    const incident: Incident = {
      id: `report-${Date.now()}`,
      category: report.category,
      title: CATEGORY_META[report.category].label,
      description: report.description.trim() || 'Sin descripción.',
      locationVerified: report.locationVerified,
      coordinate: report.coordinate,
      address: report.address,
      // Lo que registra el administrador es oficial; lo ciudadano queda pendiente de validar
      status: role === 'admin' ? 'official' : 'received',
      severity: report.severity,
      source: role === 'admin' ? 'official' : 'citizen',
      confirmations: 0,
      reportedAt: new Date().toISOString(),
    };

    setIncidents((prev) => [...prev, incident]);
    setReportOpen(false);
    setFollowing(false);
    setSelectedId(incident.id);
    mapRef.current?.animateToRegion(
      {
        latitude: incident.coordinate.latitude,
        longitude: incident.coordinate.longitude,
        latitudeDelta: 0.006,
        longitudeDelta: 0.006,
      },
      600
    );
  }, [role]);

  const handleChangeRole = useCallback(
    (next: Role) => {
      if (next === role) return;
      reverseRequest.current?.abort();
      clearRoutes();
      setDestination(null);
      setSelectedId(null);
      setReportOpen(false);
      setRole(next);
    },
    [role, clearRoutes]
  );

  // El administrador elige un reporte de la lista y el mapa se acerca a él
  const handleAdminSelect = useCallback(
    (id: string | null) => {
      setSelectedId(id);
      const incident = incidents.find((i) => i.id === id);
      if (!incident) return;
      setFollowing(false);
      mapRef.current?.animateToRegion(
        {
          latitude: incident.coordinate.latitude,
          longitude: incident.coordinate.longitude,
          latitudeDelta: 0.006,
          longitudeDelta: 0.006,
        },
        500
      );
    },
    [incidents]
  );

  const handleUpdateIncident = useCallback((id: string, patch: Partial<Incident>) => {
    setIncidents((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }, []);

  const handleDeleteIncident = useCallback((id: string) => {
    setIncidents((prev) => prev.filter((i) => i.id !== id));
    setSelectedId(null);
  }, []);

  const routeButtonStatus: 'idle' | 'loading' | 'error' =
    routeState.status === 'loading' ? 'loading' : routeState.status === 'error' ? 'error' : 'idle';

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={HERMOSILLO_REGION}
        showsUserLocation={permission === 'granted'}
        showsMyLocationButton={false}
        showsCompass={false}
        onMapReady={() => setMapReady(true)}
        onPanDrag={() => setFollowing(false)}
        onPress={() => setSelectedId(null)}
        onLongPress={(e) => {
          if (role === 'driver') placePin(e.nativeEvent.coordinate);
        }}
      >
        {routeState.status === 'ready' && (
          <RoutePolylines
            routes={routeState.routes}
            selectedId={routeState.selectedId}
            onSelect={selectRoute}
          />
        )}

        {incidents.map((incident) => (
          <IncidentMarker
            key={incident.id}
            incident={incident}
            onPress={(i) => setSelectedId(i.id)}
          />
        ))}

        {destination && (
          <Marker
            coordinate={destination.coordinate}
            pinColor={colors.primary}
            draggable
            onDragEnd={(e) => placePin(e.nativeEvent.coordinate)}
          />
        )}
      </MapView>

      {/* Parte superior: búsqueda y aviso de proximidad */}
      <View style={[styles.top, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
        {role === 'driver' ? (
          <>
            <SearchBar onSelect={handleSelectPlace} onClear={handleRemoveDestination} />
            {nearby && <ProximityBanner nearby={nearby} />}
          </>
        ) : (
          <View style={styles.adminBadge}>
            <Text style={styles.adminBadgeText}>Modo administrador</Text>
          </View>
        )}
      </View>

      {/* Esquina superior izquierda: foto de perfil y cambio de cuenta */}
      <View style={[styles.profile, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
        <ProfileMenu role={role} onChange={handleChangeRole} />
      </View>

      {/* Botones a la derecha: centrar y reportar */}
      <View style={[styles.side, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
        <Pressable
          onPress={handleRecenter}
          disabled={!coords}
          style={[styles.roundButton, { opacity: coords ? 1 : 0.4 }]}
          accessibilityLabel="Centrar en mi ubicación"
        >
          <Text style={styles.recenterIcon}>{following ? '◎' : '⌖'}</Text>
        </Pressable>
        <Pressable
          onPress={() => setReportOpen(true)}
          style={[styles.roundButton, styles.reportButton]}
          accessibilityLabel="Reportar problema vial"
        >
          <Text style={styles.reportIcon}>!</Text>
        </Pressable>
      </View>

      {/* Parte inferior: permiso, incidencia, destino o rutas */}
      <View style={styles.bottom} pointerEvents="box-none">
        {permission === 'denied' && (
          <View style={styles.permissionBox}>
            <Text style={styles.permissionTitle}>Necesitamos tu ubicación</Text>
            <Text style={styles.permissionText}>
              La usamos para mostrar tu posición en el mapa y avisarte de baches y
              cierres cercanos mientras la app está abierta.
            </Text>
            <View style={styles.permissionButtons}>
              <Pressable style={styles.buttonPrimary} onPress={retry}>
                <Text style={styles.buttonPrimaryText}>Reintentar</Text>
              </Pressable>
              <Pressable style={styles.buttonSecondary} onPress={() => Linking.openSettings()}>
                <Text style={styles.buttonSecondaryText}>Abrir ajustes</Text>
              </Pressable>
            </View>
          </View>
        )}

        {role === 'admin' && (
          <AdminPanel
            incidents={incidents}
            selectedId={selectedId}
            onSelect={handleAdminSelect}
            onUpdate={handleUpdateIncident}
            onDelete={handleDeleteIncident}
            onRegister={() => setReportOpen(true)}
          />
        )}

        {role === 'driver' && selected && (
          <IncidentCard
            incident={selected}
            distance={coords ? distanceMeters(coords, selected.coordinate) : null}
            onClose={() => setSelectedId(null)}
          />
        )}

        {destination && routeState.status === 'ready' ? (
          <RoutePanel
            title={destination.title}
            routes={routeState.routes}
            selectedId={routeState.selectedId}
            incidentsByRoute={incidentsByRoute}
            onSelect={selectRoute}
            onClose={clearRoutes}
          />
        ) : (
          destination && (
            <DestinationCard
              destination={destination}
              distance={coords ? distanceMeters(coords, destination.coordinate) : null}
              routeStatus={routeButtonStatus}
              routeError={routeState.status === 'error' ? routeState.message : null}
              onRoutes={handleRoutes}
              onRemove={handleRemoveDestination}
            />
          )
        )}
      </View>

      {reportOpen && (
        <ReportModal
          initialCoordinate={
            coords
              ? { latitude: coords.latitude, longitude: coords.longitude }
              : HERMOSILLO_CENTER
          }
          userCoordinate={
            coords ? { latitude: coords.latitude, longitude: coords.longitude } : null
          }
          existingIncidents={incidents}
          categories={role === 'admin' ? ALL_CATEGORIES : undefined}
          title={role === 'admin' ? 'Registrar inconveniente' : undefined}
          onClose={() => setReportOpen(false)}
          onSubmit={handleSubmitReport}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  top: {
    position: 'absolute',
    left: spacing.lg + 56, // deja espacio al botón de perfil
    right: 72,
    gap: spacing.sm,
  },
  profile: {
    position: 'absolute',
    left: spacing.lg,
  },
  adminBadge: {
    height: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.warning,
  },
  adminBadgeText: { color: colors.warning, fontSize: 15, fontWeight: '800' },
  side: {
    position: 'absolute',
    right: spacing.lg,
    gap: spacing.sm,
  },
  roundButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recenterIcon: { color: colors.primary, fontSize: 24 },
  reportButton: { backgroundColor: colors.warning },
  reportIcon: { color: colors.background, fontSize: 24, fontWeight: '900' },
  bottom: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    gap: spacing.md,
  },
  permissionBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  permissionTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  permissionText: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  permissionButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  buttonPrimary: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  buttonPrimaryText: { color: colors.background, fontWeight: '700' },
  buttonSecondary: {
    backgroundColor: colors.surfaceAlt,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  buttonSecondaryText: { color: colors.text, fontWeight: '600' },
});