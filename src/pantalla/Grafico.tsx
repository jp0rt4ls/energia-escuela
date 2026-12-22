import { useState } from 'react';
import { FUENTES, type FuenteId } from '../modelo/ciudad.ts';
import type { Hora } from '../modelo/simulacion.ts';

// Colores fijos por fuente (paleta validada para daltonismo en este orden de apilado).
export const COLOR: Record<FuenteId, string> = { sol: '#f2a600', viento: '#00b894', agua: '#257de0', gas: '#f47230' };
const FALTA = '#dc3c3d';
const ORDEN: FuenteId[] = ['sol', 'viento', 'agua', 'gas'];

const ANCHO = 760;
const ALTO = 300;
const M = { arriba: 16, derecha: 12, abajo: 34, izquierda: 44 };
const TOPE = 120; // MW: la escala queda fija para comparar planes sin que el eje "salte"

export function Grafico({ horas }: { horas: Hora[] }) {
  const [activa, setActiva] = useState<number | null>(null);
  const anchoUtil = ANCHO - M.izquierda - M.derecha;
  const altoUtil = ALTO - M.arriba - M.abajo;
  const paso = anchoUtil / 24;
  const barra = paso - 4; // 2 px de aire a cada lado entre barras
  const y = (mw: number) => M.arriba + altoUtil - (mw / TOPE) * altoUtil;
  const x = (h: number) => M.izquierda + h * paso + 2;
  const lineaDemanda = horas.map((h, i) => `${i === 0 ? 'M' : 'L'}${x(h.hora)},${y(h.demanda)} H${x(h.hora) + barra}`).join(' ');
  const h = activa === null ? null : horas[activa]!;

  return (
    <figure className="grafico">
      <figcaption className="leyenda">
        {ORDEN.map((id) => (
          <span key={id}>
            <i style={{ background: COLOR[id] }} /> {FUENTES.find((f) => f.id === id)!.nombre}
          </span>
        ))}
        <span>
          <i className="rayado" /> Falta luz
        </span>
        <span>
          <i className="linea" /> Consumo de la ciudad
        </span>
      </figcaption>
      <div className="lienzo">
        <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label="Gráfico hora por hora: de dónde sale la electricidad y cuánto consume la ciudad">
          <defs>
            <pattern id="rayas" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="#fdecec" />
              <line x1="0" y1="0" x2="0" y2="6" stroke={FALTA} strokeWidth="3" />
            </pattern>
          </defs>
          {[0, 30, 60, 90, 120].map((v) => (
            <g key={v}>
              <line x1={M.izquierda} x2={ANCHO - M.derecha} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#c2c2c2' : '#e7e7e7'} />
              <text x={M.izquierda - 8} y={y(v) + 4} textAnchor="end" className="eje">{v}</text>
            </g>
          ))}
          <text x={12} y={M.arriba + altoUtil / 2} className="eje" transform={`rotate(-90 12 ${M.arriba + altoUtil / 2})`} textAnchor="middle">MW</text>
          {horas.map((hora) => {
            let base = 0;
            const partes = ORDEN.map((id) => {
              const v = hora.aporte[id];
              const r = v > 0.05 ? <rect key={id} x={x(hora.hora)} width={barra} y={y(base + v)} height={y(base) - y(base + v)} fill={COLOR[id]} stroke="#fff" strokeWidth={hora.aporte[id] > 1 ? 1 : 0} /> : null;
              base += v;
              return r;
            });
            return (
              <g key={hora.hora} onMouseEnter={() => setActiva(hora.hora)} onMouseLeave={() => setActiva(null)} onFocus={() => setActiva(hora.hora)} onBlur={() => setActiva(null)} tabIndex={0} aria-label={`${hora.hora} h`}>
                {/* zona invisible más grande que la barra, para que el mouse la encuentre fácil */}
                <rect x={x(hora.hora) - 2} width={paso} y={M.arriba} height={altoUtil} fill={activa === hora.hora ? 'rgba(0,0,0,.04)' : 'transparent'} />
                {partes}
                {hora.falta > 0 && <rect x={x(hora.hora)} width={barra} y={y(base + hora.falta)} height={y(base) - y(base + hora.falta)} fill="url(#rayas)" stroke={FALTA} strokeWidth={1} />}
                {hora.hora % 3 === 0 && <text x={x(hora.hora) + barra / 2} y={ALTO - M.abajo + 18} textAnchor="middle" className="eje">{hora.hora} h</text>}
              </g>
            );
          })}
          <path d={lineaDemanda} fill="none" stroke="#191919" strokeWidth={2} />
        </svg>
        {h && (
          <div className="globo" style={{ left: `${((x(h.hora) + barra / 2) / ANCHO) * 100}%` }}>
            <b>{h.hora} a {h.hora + 1} h</b>
            <span>Consumo: {Math.round(h.demanda)} MW</span>
            {ORDEN.filter((id) => h.aporte[id] > 0.05).map((id) => (
              <span key={id}><i style={{ background: COLOR[id] }} /> {FUENTES.find((f) => f.id === id)!.nombre}: {Math.round(h.aporte[id])} MW</span>
            ))}
            {h.falta > 0 && <span className="rojo"><i className="rayado" /> Falta: {Math.round(h.falta)} MW</span>}
            {h.sobra > 0.5 && <span className="suave">Se pierde: {Math.round(h.sobra)} MW de sol y viento</span>}
          </div>
        )}
      </div>
    </figure>
  );
}

/** La misma información en una tabla, para quien no ve bien los colores o usa lector de pantalla. */
export function Tabla({ horas }: { horas: Hora[] }) {
  return (
    <div className="tabla-envoltura">
      <table>
        <caption>Electricidad hora por hora, en MW</caption>
        <thead>
          <tr>
            <th scope="col">Hora</th>
            <th scope="col">Consumo</th>
            {ORDEN.map((id) => <th key={id} scope="col">{FUENTES.find((f) => f.id === id)!.nombre}</th>)}
            <th scope="col">Falta</th>
            <th scope="col">Se pierde</th>
          </tr>
        </thead>
        <tbody>
          {horas.map((h) => (
            <tr key={h.hora} className={h.falta > 0 ? 'fila-falta' : ''}>
              <th scope="row">{h.hora} h</th>
              <td>{Math.round(h.demanda)}</td>
              {ORDEN.map((id) => <td key={id}>{Math.round(h.aporte[id])}</td>)}
              <td>{h.falta > 0 ? Math.round(h.falta) : '—'}</td>
              <td>{h.sobra > 0.5 ? Math.round(h.sobra) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
