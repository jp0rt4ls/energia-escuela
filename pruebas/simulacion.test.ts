import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLIMAS, DEMANDA, HORAS_DE_AGUA, buscarClima } from '../src/modelo/ciudad.ts';
import { explicar, textoHoras } from '../src/modelo/explicar.ts';
import { SOLO_GAS, repartirAgua, revisarDesafios, simular } from '../src/modelo/simulacion.ts';

const ideal = buscarClima('ideal');
const sumar = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

test('cada hora se cubre exactamente el consumo: aportes + falta = demanda', () => {
  for (const clima of CLIMAS) {
    const r = simular({ sol: 150, viento: 80, agua: 30, gas: 40 }, clima);
    for (const h of r.horas) {
      const total = h.aporte.sol + h.aporte.viento + h.aporte.agua + h.aporte.gas + h.falta;
      assert.ok(Math.abs(total - h.demanda) < 0.01, `hora ${h.hora} con ${clima.id}: ${total} ≠ ${h.demanda}`);
    }
  }
});

test('el sol no genera de noche', () => {
  const r = simular({ sol: 300, viento: 0, agua: 0, gas: 0 }, ideal);
  for (const h of r.horas.filter((x) => x.hora <= 7 || x.hora >= 19)) assert.equal(h.aporte.sol, 0);
  assert.ok(r.horasSinLuz.includes(21), 'sin otra fuente, a las 21 falta luz');
});

test('solo con gas alcanza y nunca falta luz', () => {
  assert.equal(SOLO_GAS.falta, 0);
  assert.equal(SOLO_GAS.horasSinLuz.length, 0);
  assert.ok(Math.abs(SOLO_GAS.energia.gas - sumar(DEMANDA)) < 0.01);
});

test('el agua no supera la reserva del embalse y va a las horas de más necesidad', () => {
  const necesidad = DEMANDA;
  const agua = repartirAgua(necesidad, 40);
  assert.ok(sumar(agua) <= 40 * HORAS_DE_AGUA + 0.01);
  assert.ok(agua.every((a) => a <= 40));
  const pico = necesidad.indexOf(Math.max(...necesidad));
  const valle = necesidad.indexOf(Math.min(...necesidad));
  assert.ok(agua[pico]! >= agua[valle]!, 'el pico recibe al menos tanta agua como el valle');
});

test('si el agua alcanza para todo, cubre toda la necesidad', () => {
  const agua = repartirAgua([5, 5, 5], 60);
  assert.deepEqual(agua, [5, 5, 5]);
});

test('el sol y el viento que sobran se pagan igual', () => {
  const chico = simular({ sol: 50, viento: 0, agua: 0, gas: 120 }, ideal);
  const grande = simular({ sol: 300, viento: 0, agua: 0, gas: 120 }, ideal);
  assert.ok(grande.sobra > 0);
  assert.ok(grande.costo > chico.costo - 1, 'instalar más paneles no puede salir gratis');
});

test('los desafíos se cumplen con un plan equilibrado y fallan con uno que deja sin luz', () => {
  const bueno = { sol: 120, viento: 100, agua: 40, gas: 30 };
  const d = revisarDesafios(bueno, simular(bueno, ideal));
  assert.equal(d.find((x) => x.id === 'luz')!.logrado, true);
  const malo = { sol: 100, viento: 0, agua: 0, gas: 0 };
  assert.ok(revisarDesafios(malo, simular(malo, ideal)).every((x) => !x.logrado));
});

test('la explicación da una pista sobre la noche cuando falta luz sin sol', () => {
  const plan = { sol: 300, viento: 0, agua: 0, gas: 0 };
  const e = explicar(plan, ideal, simular(plan, ideal));
  assert.match(e.titulo, /Falta luz/);
  assert.match(e.detalle, /noche/);
});

test('las horas se agrupan en tramos legibles', () => {
  assert.equal(textoHoras([0, 1, 2, 20]), 'de 0 a 3 h y de 20 a 21 h');
  assert.equal(textoHoras([5]), 'de 5 a 6 h');
  assert.equal(textoHoras([]), '');
});
