// Las variables EXPO_PUBLIC_* se incluyen dentro de la app al compilarla.
// Es aceptable ahora con una clave gratuita; en la Fase 4 se moverá al servidor.
export const ORS_API_KEY: string = process.env.EXPO_PUBLIC_ORS_API_KEY ?? '';

export const HAS_ORS_KEY: boolean = ORS_API_KEY.length > 0;