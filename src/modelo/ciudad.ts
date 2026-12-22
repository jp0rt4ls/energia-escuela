export type FuenteId = 'sol' | 'viento' | 'agua' | 'gas';
export type ClimaId = 'ideal' | 'nublado' | 'calmo' | 'dificil';
/** Potencia instalada de cada fuente, en MW. */
export type Plan = Record<FuenteId, number>;

export interface Fuente {
  id: FuenteId;
  nombre: string;
  /** Dólares por MWh generado. Incluye construir, operar y, en el gas, el combustible. */
  costo: number;
  /** Kilos de CO2 equivalente por MWh, contando fabricación y construcción. */
  emisiones: number;
  /** Tope del control deslizante, en MW. */
  maximo: number;
  explicacion: string;
}

// Emisiones: medianas del IPCC (2014), anexo III, tabla A.III.2.
// Costos de sol, viento y agua: promedios mundiales 2024 de IRENA.
// Costo del gas: punto medio del rango de Lazard 2026 (51 a 129 USD/MWh).
export const FUENTES: Fuente[] = [
  { id: 'sol', nombre: 'Sol', costo: 43, emisiones: 48, maximo: 300, explicacion: 'Solo genera de día. Las nubes la reducen mucho.' },
  { id: 'viento', nombre: 'Viento', costo: 34, emisiones: 11, maximo: 300, explicacion: 'Puede generar de día y de noche, pero nadie decide cuándo sopla.' },
  { id: 'agua', nombre: 'Agua', costo: 57, emisiones: 24, maximo: 60, explicacion: 'Se puede guardar para la hora justa, pero el embalse tiene un límite diario.' },
  { id: 'gas', nombre: 'Gas', costo: 90, emisiones: 490, maximo: 120, explicacion: 'Se enciende cuando hace falta. Es la que más contamina.' },
];
export const buscarFuente = (id: FuenteId) => FUENTES.find((f) => f.id === id)!;

/** Consumo de la ciudad en MW, hora por hora. Baja de madrugada y tiene su pico a las 21. */
export const DEMANDA = [58, 53, 50, 48, 48, 51, 58, 68, 75, 78, 80, 82, 83, 81, 78, 77, 79, 83, 89, 95, 99, 100, 88, 71];

export interface Clima {
  id: ClimaId;
  nombre: string;
  /** Qué parte de su potencia entrega cada fuente en cada hora, de 0 a 1. */
  sol: number[];
  viento: number[];
}

// El sol sale a las 7, llega al máximo a las 13 y se pone a las 19.
const SOL = Array.from({ length: 24 }, (_, h) => (h <= 7 || h >= 19 ? 0 : 0.85 * Math.sin(((h - 7) / 12) * Math.PI)));
const VIENTO = [0.62, 0.6, 0.58, 0.55, 0.5, 0.46, 0.42, 0.38, 0.35, 0.33, 0.32, 0.34, 0.36, 0.4, 0.44, 0.48, 0.52, 0.55, 0.56, 0.54, 0.5, 0.52, 0.57, 0.6];
const escalar = (serie: number[], factor: number) => serie.map((x) => x * factor);

export const CLIMAS: Clima[] = [
  { id: 'ideal', nombre: 'Sol y viento', sol: SOL, viento: VIENTO },
  { id: 'nublado', nombre: 'Nublado con viento', sol: escalar(SOL, 0.25), viento: VIENTO },
  { id: 'calmo', nombre: 'Sol sin viento', sol: SOL, viento: escalar(VIENTO, 0.15) },
  { id: 'dificil', nombre: 'Nublado sin viento', sol: escalar(SOL, 0.25), viento: escalar(VIENTO, 0.15) },
];
export const buscarClima = (id: ClimaId) => CLIMAS.find((c) => c.id === id)!;

/** El embalse alcanza para usar la central a pleno durante estas horas por día. */
export const HORAS_DE_AGUA = 10;

export const PLAN_INICIAL: Plan = { sol: 100, viento: 40, agua: 0, gas: 40 };
