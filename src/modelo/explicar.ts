import type { Clima, Plan } from './ciudad.ts';
import { SOLO_GAS, type Resultado } from './simulacion.ts';

/** Convierte horas sueltas en tramos: [0,1,2,20] pasa a "de 0 a 3 h y de 20 a 21 h". */
export function textoHoras(horas: number[]): string {
  const tramos: [number, number][] = [];
  for (const h of horas) {
    const ultimo = tramos.at(-1);
    if (ultimo && ultimo[1] === h) ultimo[1] = h + 1;
    else tramos.push([h, h + 1]);
  }
  const textos = tramos.map(([a, b]) => `de ${a} a ${b} h`);
  return textos.length < 2 ? (textos[0] ?? '') : `${textos.slice(0, -1).join(', ')} y ${textos.at(-1)}`;
}

/** Explica el resultado con palabras y da una pista, sin decir la respuesta. */
export function explicar(plan: Plan, clima: Clima, r: Resultado): { titulo: string; detalle: string } {
  if (r.falta > 0) {
    const deNoche = r.horasSinLuz.filter((h) => h <= 7 || h >= 19).length;
    const pista =
      deNoche > r.horasSinLuz.length / 2
        ? 'La mayoría de esas horas son sin sol, así que agregar paneles no las resuelve. ¿Qué fuentes funcionan de noche?'
        : 'Pasa sobre todo de día. Fijate cuánto rinde cada fuente con este clima.';
    return { titulo: `Falta luz ${textoHoras(r.horasSinLuz)}`, detalle: pista };
  }
  const mitad = SOLO_GAS.emisiones / 2;
  if (r.emisiones >= mitad) {
    return {
      titulo: 'Hay luz todo el día, pero el plan contamina bastante',
      detalle: 'Casi todas las emisiones vienen del gas. Probá que trabaje menos horas, sin que falte luz.',
    };
  }
  if (r.costo >= SOLO_GAS.costo) {
    return {
      titulo: 'Hay luz y contamina poco, pero cuesta más que usar solo gas',
      detalle:
        r.sobra > 200
          ? 'Mirá cuánta energía se pierde: los paneles y molinos que sobran también se pagan.'
          : 'Compará el costo de cada fuente y buscá un reemplazo más barato.',
    };
  }
  if (plan.gas + plan.agua < 60 && clima.id === 'ideal') {
    return { titulo: 'Hoy funciona muy bien', detalle: '¿Y si mañana está nublado y sin viento? Cambiá el clima y fijate.' };
  }
  return {
    titulo: 'Hay luz todo el día, contamina poco y cuesta menos que solo gas',
    detalle: 'Probá los otros climas. Un buen plan también tiene que servir en los días difíciles.',
  };
}
