export type IncidentCategory =
  | 'pothole'
  | 'damaged_road'
  | 'open_manhole'
  | 'flooding'
  | 'obstacle'
  | 'traffic_light'
  | 'signage'
  | 'accident'
  | 'road_closure'
  | 'roadworks'
  | 'checkpoint'
  | 'protest'
  | 'other';

// Ciclo de vida del PDF: Recibido -> Oficializado -> En reparación -> Reparado
export type IncidentStatus =
  | 'received'
  | 'official'
  | 'in_repair'
  | 'repaired'
  | 'rejected';

// normal = molesta, high = peligrosa (prioridad alta), critical = bloquea el paso
export type IncidentSeverity = 'normal' | 'high' | 'critical';

// Quién registró la incidencia: personal de gobierno o un ciudadano
export type IncidentSource = 'official' | 'citizen';

export type Coordinate = {
  latitude: number;
  longitude: number;
};

export type Incident = {
  id: string;
  category: IncidentCategory;
  title: string;
  description: string;
  coordinate: Coordinate;
  address?: string | null; // nombre de la calle, si se conoce
  status: IncidentStatus;
  severity: IncidentSeverity;
  source: IncidentSource;
  confirmations: number;
  reportedAt: string; // fecha ISO
  needsInfo?: boolean; // el administrador pidió más información al usuario
  infoRequest?: string; // texto de lo que el administrador pidió al usuario
  locationVerified?: boolean; // false si no se pudo comprobar que el punto esté sobre una calle
};