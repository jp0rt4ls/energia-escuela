# Energía para un día · simulador para el aula

Simulador para secundaria. Los estudiantes abastecen de electricidad a una ciudad inventada durante un día. Eligen cuánta potencia instalar de sol, viento, agua y gas, y ven hora por hora:

- si alcanza para el consumo;
- cuánto cuesta;
- cuánto contamina.

Es un proyecto propio y nuevo, pensado para el aula, sin datos de nadie.

**Demo:** https://energia-escuela-jp0rt4ls.vercel.app · **Guía docente:** [docs/guia-docente.md](docs/guia-docente.md)

![El simulador con un plan que deja luz todo el día](docs/simulador.jpg)

## Qué se aprende

- La diferencia entre **potencia** (lo que se instala) y **energía** (lo que se genera en el tiempo).
- Por qué el **sol** no sirve de noche y el **viento** no se puede programar.
- Por qué el **agua embalsada** y el **gas** se pueden usar en la hora justa, y qué límites tienen.
- El equilibrio entre **costo**, **emisiones** y **no dejar a nadie sin luz**.

## Cómo funciona

- **Plan:** cada fuente tiene un control deslizante con su costo por MWh y sus emisiones.
- **Clima:** hay cuatro climas del día: sol y viento, nublado, sin viento, y nublado sin viento.
- **Gráfico hora por hora:**
  - una barra por hora con lo que aporta cada fuente;
  - la línea negra es el consumo de la ciudad;
  - lo rayado en rojo es la electricidad que falta.
- **Detalle y accesibilidad:** al pasar el mouse por una barra se ve el detalle de esa hora. Hay una vista de tabla para lectores de pantalla y para quien distingue mal los colores. Los colores pasan una validación para daltonismo.
- **Pistas sin respuestas:** el simulador explica qué pasó y da una pista, sin decir cuál es el plan correcto.
- **Cuatro desafíos:**
  - que no falte luz;
  - contaminar menos de la mitad que usando solo gas;
  - gastar menos que solo gas;
  - que el plan aguante todos los climas.

### El modelo

Todo se calcula en el navegador (`src/modelo/`). No hay servidor ni claves.

- **Orden de uso de las fuentes:** primero sol y viento, porque si no se usan se pierden. Después agua y por último gas.
- **El agua del embalse:** alcanza para 10 horas a pleno por día. Se reparte "cortando" los picos de necesidad a la misma altura, y esa altura se busca por bisección.
- **Lo que sobra se paga igual:** el sol y el viento que se generan y nadie usa se pagan igual. Por eso instalar de más sube el costo.

### Fuentes de los números

- **Costos:** promedios mundiales 2024 de IRENA para sol (43 USD/MWh), viento (34) y agua (57). Para el gas, el punto medio del rango del informe de Lazard 2026 (51 a 129 USD/MWh).
- **Emisiones:** medianas del ciclo de vida del IPCC (2014), anexo III: sol 48, viento 11, agua 24 y gas 490 kg de CO₂ por MWh.
- **La ciudad:** su consumo hora por hora y los climas son inventados, con formas parecidas a las reales.

## Cómo correrlo

Requisitos: Node 22.18 o más nuevo.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 9 pruebas del modelo
npm run build    # revisa los tipos y arma la versión para publicar
```

Hecho con React, TypeScript y Vite. El gráfico está dibujado a mano en SVG, sin librerías.
