import type {
    Incident,
    IncidentCategory,
    IncidentSeverity,
    IncidentStatus,
} from '../types/incident';
import { colors } from './theme';
  
  export const CATEGORY_META: Record<
    IncidentCategory,
    { label: string; emoji: string; color: string }
  > = {
    pothole: { label: 'Bache', emoji: '🕳️', color: '#FACC15' },
    damaged_road: { label: 'Calle dañada', emoji: '🚧', color: '#FB923C' },
    open_manhole: { label: 'Alcantarilla abierta', emoji: '⚠️', color: '#F87171' },
    flooding: { label: 'Inundación', emoji: '🌊', color: '#60A5FA' },
    obstacle: { label: 'Obstáculo', emoji: '🪨', color: '#A78BFA' },
    traffic_light: { label: 'Semáforo descompuesto', emoji: '🚦', color: '#F87171' },
    signage: { label: 'Señalización dañada', emoji: '🪧', color: '#FB923C' },
    accident: { label: 'Accidente', emoji: '🚨', color: '#F87171' },
    road_closure: { label: 'Calle cerrada', emoji: '⛔', color: '#F87171' },
    roadworks: { label: 'Obras', emoji: '🏗️', color: '#FACC15' },
    checkpoint: { label: 'Retén', emoji: '🛂', color: '#60A5FA' },
    protest: { label: 'Marcha', emoji: '📢', color: '#A78BFA' },
    other: { label: 'Otro problema', emoji: '❗', color: '#94A3B8' },
  };
  
  // Categorías que un ciudadano puede reportar desde el formulario
  // (retenes y marchas los registra el personal de gobierno)
  export const REPORTABLE_CATEGORIES: IncidentCategory[] = [
    'pothole',
    'flooding',
    'open_manhole',
    'damaged_road',
    'obstacle',
    'traffic_light',
    'signage',
    'accident',
    'road_closure',
    'roadworks',
    'other',
  ];
  
  export const SEVERITY_META: Record<
    IncidentSeverity,
    { label: string; hint: string; color: string }
  > = {
    normal: { label: 'Molesta', hint: 'Conviene evitarla', color: colors.info },
    high: { label: 'Peligrosa', hint: 'Prioridad alta', color: colors.warning },
    critical: { label: 'Bloquea el paso', hint: 'Evitar siempre', color: colors.danger },
  };
  
  // Gravedad sugerida al elegir categoría (el usuario puede cambiarla)
  export const DEFAULT_SEVERITY: Record<IncidentCategory, IncidentSeverity> = {
    pothole: 'normal',
    damaged_road: 'normal',
    open_manhole: 'high',
    flooding: 'high',
    obstacle: 'high',
    traffic_light: 'high',
    signage: 'normal',
    accident: 'high',
    road_closure: 'critical',
    roadworks: 'normal',
    checkpoint: 'normal',
    protest: 'normal',
    other: 'normal',
  };
  
  export const STATUS_META: Record<
    IncidentStatus,
    { label: string; color: string }
  > = {
    received: { label: 'Recibido', color: colors.info },
    official: { label: 'Denuncia oficializada', color: colors.warning },
    in_repair: { label: 'En reparación', color: '#FB923C' },
    repaired: { label: 'Reparado', color: colors.success },
    rejected: { label: 'Rechazado', color: colors.textMuted },
  };
  
  // Una incidencia está activa mientras no esté reparada ni rechazada
  export function isIncidentActive(incident: Incident): boolean {
    return incident.status !== 'repaired' && incident.status !== 'rejected';
  }
  // Un reporte se considera crítico si bloquea el paso o acumula muchas confirmaciones
  export const CRITICAL_CONFIRMATIONS = 10;

  export function isIncidentCritical(incident: Incident): boolean {
    return (
      isIncidentActive(incident) &&
      (incident.severity === 'critical' || incident.confirmations >= CRITICAL_CONFIRMATIONS)
    );
  }

  // Categorías que puede registrar el administrador (todas, incluidos retenes y marchas)
  export const ALL_CATEGORIES = Object.keys(CATEGORY_META) as IncidentCategory[];
