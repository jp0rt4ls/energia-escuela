import { CLIMAS, DEMANDA, FUENTES, HORAS_DE_AGUA, type Clima, type FuenteId, type Plan } from './ciudad.ts';

export interface Hora {
  hora: number;
  demanda: number;
  /** MW que aporta cada fuente a la ciudad. */
  aporte: Record<FuenteId, number>;
  falta: number;
  /** Sol y viento que se podían generar pero nadie usó. */
  sobra: number;
}

export interface Resultado {
  horas: Hora[];
  energia: Record<FuenteId, number>;
  horasSinLuz: number[];
  falta: number;
  sobra: number;
  /** Dólares por día. */
  costo: number;
  /** Toneladas de CO2 equivalente por día. */
  emisiones: number;
}

const sumar = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
/** Por debajo de esto la falta es solo redondeo de la computadora. */
const MINIMO = 0.001;

/**
 * Reparte el agua del día donde más falta hace: baja los picos como si los cortara
 * todos a la misma altura. Esa altura se busca probando por mitades.
 */
export function repartirAgua(necesidad: number[], potencia: number): number[] {
  const reserva = potencia * HORAS_DE_AGUA;
  const usoCon = (altura: number) => necesidad.map((n) => Math.min(potencia, Math.max(0, n - altura)));
  if (sumar(usoCon(0)) <= reserva) return usoCon(0);
  let bajo = 0;
  let alto = Math.max(...necesidad);
  for (let i = 0; i < 40; i++) {
    const medio = (bajo + alto) / 2;
    if (sumar(usoCon(medio)) > reserva) bajo = medio;
    else alto = medio;
  }
  return usoCon(alto);
}

/** Orden de uso: primero sol y viento (si no se usan, se pierden), después agua y al final gas. */
export function simular(plan: Plan, clima: Clima): Resultado {
  const disponible = DEMANDA.map((_, h) => ({ sol: plan.sol * clima.sol[h]!, viento: plan.viento * clima.viento[h]! }));
  const necesidad = DEMANDA.map((d, h) => Math.max(0, d - disponible[h]!.sol - disponible[h]!.viento));
  const agua = repartirAgua(necesidad, plan.agua);

  const horas = DEMANDA.map((demanda, h): Hora => {
    const { sol, viento } = disponible[h]!;
    const total = sol + viento;
    // Si sobra, se recorta parejo: cada una aporta en proporción a lo que podía dar.
    const usado = total > demanda ? demanda / total : 1;
    const gas = Math.min(plan.gas, Math.max(0, necesidad[h]! - agua[h]!));
    const falta = necesidad[h]! - agua[h]! - gas;
    return {
      hora: h,
      demanda,
      aporte: { sol: sol * usado, viento: viento * usado, agua: agua[h]!, gas },
      falta: falta < MINIMO ? 0 : falta,
      sobra: Math.max(0, total - demanda),
    };
  });

  const energia = Object.fromEntries(FUENTES.map((f) => [f.id, sumar(horas.map((h) => h.aporte[f.id]))])) as Resultado['energia'];
  // Un panel o un molino cuestan lo mismo se use o no su energía: se cuenta todo lo que podían generar.
  const generada = { ...energia, sol: sumar(disponible.map((d) => d.sol)), viento: sumar(disponible.map((d) => d.viento)) };
  return {
    horas,
    energia,
    horasSinLuz: horas.filter((h) => h.falta > 0).map((h) => h.hora),
    falta: sumar(horas.map((h) => h.falta)),
    sobra: sumar(horas.map((h) => h.sobra)),
    costo: sumar(FUENTES.map((f) => generada[f.id] * f.costo)),
    emisiones: sumar(FUENTES.map((f) => generada[f.id] * f.emisiones)) / 1000,
  };
}

/** Punto de comparación: la misma ciudad abastecida solo con gas. */
export const SOLO_GAS = simular({ sol: 0, viento: 0, agua: 0, gas: 120 }, CLIMAS[0]!);

export interface Desafio {
  id: string;
  texto: string;
  logrado: boolean;
}

export function revisarDesafios(plan: Plan, resultado: Resultado): Desafio[] {
  const conLuz = resultado.falta === 0;
  return [
    { id: 'luz', texto: 'Que no falte luz en todo el día', logrado: conLuz },
    { id: 'aire', texto: 'Contaminar menos de la mitad que usando solo gas', logrado: conLuz && resultado.emisiones < SOLO_GAS.emisiones / 2 },
    { id: 'costo', texto: 'Gastar menos que usando solo gas', logrado: conLuz && resultado.costo < SOLO_GAS.costo },
    { id: 'clima', texto: 'Que el plan aguante los cuatro climas', logrado: CLIMAS.every((c) => simular(plan, c).falta === 0) },
  ];
}
