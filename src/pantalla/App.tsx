import { useMemo, useState } from 'react';
import { CLIMAS, FUENTES, HORAS_DE_AGUA, PLAN_INICIAL, buscarClima, type ClimaId, type FuenteId, type Plan } from '../modelo/ciudad.ts';
import { explicar } from '../modelo/explicar.ts';
import { SOLO_GAS, revisarDesafios, simular } from '../modelo/simulacion.ts';
import { COLOR, Grafico, Tabla } from './Grafico.tsx';

const miles = (n: number) => Math.round(n).toLocaleString('es-AR');
const porcentaje = (a: number, b: number) => Math.round((a / b) * 100);

export function App() {
  const [plan, setPlan] = useState<Plan>(PLAN_INICIAL);
  const [climaId, setClimaId] = useState<ClimaId>('ideal');
  const [verTabla, setVerTabla] = useState(false);
  const clima = buscarClima(climaId);
  const r = useMemo(() => simular(plan, clima), [plan, clima]);
  const explicacion = explicar(plan, clima, r);
  const desafios = revisarDesafios(plan, r);
  const cambiar = (id: FuenteId, valor: number) => setPlan((p) => ({ ...p, [id]: valor }));

  return (
    <div className="pagina">
      <header className="encabezado">
        <h1>Energía para un día</h1>
        <p>
          Villa Ejemplo es una ciudad inventada que necesita electricidad las 24 horas. Elegí cuánta potencia instalar de cada fuente
          y mirá qué pasa hora por hora: si alcanza, cuánto cuesta y cuánto contamina.
        </p>
      </header>

      <main className="cuerpo">
        <section className="controles" aria-labelledby="tPlan">
          <h2 id="tPlan">Tu plan</h2>
          {FUENTES.map((f) => (
            <div className="fuente" key={f.id}>
              <label htmlFor={`f-${f.id}`}>
                <i style={{ background: COLOR[f.id] }} aria-hidden="true" /> {f.nombre}
                <b>{plan[f.id]} MW</b>
              </label>
              <input id={`f-${f.id}`} type="range" min={0} max={f.maximo} step={f.id === 'agua' ? 5 : 10} value={plan[f.id]} onChange={(e) => cambiar(f.id, Number(e.target.value))} style={{ accentColor: COLOR[f.id] }} />
              <small>
                {f.explicacion}
                {f.id === 'agua' && ` El embalse alcanza para ${HORAS_DE_AGUA} horas a pleno.`} Cuesta {f.costo} USD por MWh y emite {f.emisiones} kg de CO₂ por MWh.
              </small>
            </div>
          ))}

          <fieldset className="climas">
            <legend>Clima del día</legend>
            {CLIMAS.map((c) => (
              <label key={c.id} className={c.id === climaId ? 'elegido' : ''}>
                <input type="radio" name="clima" value={c.id} checked={c.id === climaId} onChange={() => setClimaId(c.id)} /> {c.nombre}
              </label>
            ))}
          </fieldset>

          <button type="button" className="secundario" onClick={() => { setPlan(PLAN_INICIAL); setClimaId('ideal'); }}>Volver a empezar</button>
        </section>

        <section className="resultado" aria-labelledby="tRes" aria-live="polite">
          <h2 id="tRes" className="oculto">Resultado</h2>
          <div className={`explicacion ${r.falta > 0 ? 'mal' : 'bien'}`}>
            <span className="icono" aria-hidden="true">{r.falta > 0 ? '⚠' : '✓'}</span>
            <div>
              <b>{explicacion.titulo}</b>
              <p>{explicacion.detalle}</p>
            </div>
          </div>

          <div className="tarjetas">
            <div className="tarjeta">
              <span>Horas sin luz</span>
              <b className={r.horasSinLuz.length ? 'rojo' : ''}>{r.horasSinLuz.length}</b>
              <small>de 24</small>
            </div>
            <div className="tarjeta">
              <span>Costo del día</span>
              <b>{miles(r.costo)} USD</b>
              <small>{porcentaje(r.costo, SOLO_GAS.costo)} % de lo que costaría solo con gas</small>
            </div>
            <div className="tarjeta">
              <span>Emisiones</span>
              <b>{r.emisiones.toLocaleString('es-AR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} t CO₂</b>
              <small>{porcentaje(r.emisiones, SOLO_GAS.emisiones)} % de lo que emitiría solo con gas</small>
            </div>
            <div className="tarjeta">
              <span>Sol y viento perdidos</span>
              <b>{miles(r.sobra)} MWh</b>
              <small>se generaron y nadie los usó</small>
            </div>
          </div>

          <div className="cabecera-grafico">
            <h3>Hora por hora · {clima.nombre.toLowerCase()}</h3>
            <button type="button" className="secundario chico" onClick={() => setVerTabla((v) => !v)} aria-pressed={verTabla}>
              {verTabla ? 'Ver gráfico' : 'Ver como tabla'}
            </button>
          </div>
          {verTabla ? <Tabla horas={r.horas} /> : <Grafico horas={r.horas} />}

          <section className="desafios" aria-labelledby="tDes">
            <h3 id="tDes">Desafíos</h3>
            <ul>
              {desafios.map((d) => (
                <li key={d.id} className={d.logrado ? 'logrado' : ''}>
                  <span aria-hidden="true">{d.logrado ? '✓' : '○'}</span> {d.texto}
                  <span className="oculto">{d.logrado ? ' (logrado)' : ' (pendiente)'}</span>
                </li>
              ))}
            </ul>
          </section>
        </section>
      </main>

      <footer className="pie">
        <p>
          Simulación simplificada para el aula: la ciudad y su consumo son inventados. Costos por MWh: promedios mundiales de IRENA (2024)
          para sol, viento y agua, y punto medio del rango de Lazard para gas. Emisiones: medianas del IPCC (2014), contando fabricación
          y construcción. <a href="https://github.com/jp0rt4ls/energia-escuela">Código y guía docente</a>.
        </p>
      </footer>
    </div>
  );
}
