/* ============================================================
   PUTI DI MADRE — LOS PEDIDOS QUE ENTRAN POR LA WEB
   ------------------------------------------------------------
   Confirmabas un pedido, saltabas al panel y no estaba: allí solo
   había pedidos inventados. Este es el sitio común (2/01/2027).

   La web ESCRIBE el pedido al confirmarlo; el panel lo lee, lo mueve
   de columna, y el ticket del cliente avanza con él.

   HAY UN SOLO ESTADO, con el vocabulario de `Horno.ESTADOS_PEDIDO`.
   El panel junta «masa» y «horno» en EN PREPARACIÓN y lo traduce él.

   Vive en localStorage, como `negocio.js`: la demo no envía nada a
   ningún sitio. Por eso NO se guarda el teléfono: nadie lo necesita.

   Un pedido pertenece a SU noche —día y semilla—. Si la demo cambia
   de noche, deja de verse, pero no se borra.
   ============================================================ */
(function () {
'use strict';

const H = window.Horno;
const LLAVE = 'pdm-pedidos';

function leer() {
  try {
    const l = JSON.parse(localStorage.getItem(LLAVE) || '[]');
    return Array.isArray(l) ? l : [];
  } catch (e) { return []; }
}
function escribir(lista) {
  try { localStorage.setItem(LLAVE, JSON.stringify(lista)); } catch (e) { /* modo privado */ }
}

const deLaNoche = (dia, semilla) =>
  leer().filter((p) => p.dia === dia && p.semilla === semilla);

/* Empiezan en 101 para no confundirse con los simulados (PDM-0xx). */
function siguienteRef() {
  return 'PDM-' + (leer().reduce((n, p) => Math.max(n, +p.ref.slice(4) || 0), 100) + 1);
}

function crear(datos) {
  const p = { ...datos, ref: siguienteRef(), estado: 'confirmado', desde: null,
              avisado: false, abierto: true };
  escribir([...leer(), p]);
  return p;
}

function cambiar(ref, cambios) {
  escribir(leer().map((p) => (p.ref === ref ? { ...p, ...cambios } : p)));
}

/* El reloj solo empuja hacia delante: primero se monta, luego se
   hornea y luego está. Quien la empieza es siempre una persona. */
function madurar(ahora) {
  const { minutosDeMontaje: m, minutosDePedido: t } = H.HORNO;
  let toca = false;
  const lista = leer().map((p) => {
    if (p.desde == null || !['masa', 'horno'].includes(p.estado)) return p;
    const estado = ahora >= p.desde + t ? 'listo' : ahora >= p.desde + m ? 'horno' : p.estado;
    if (estado === p.estado) return p;
    toca = true;
    return { ...p, estado };
  });
  if (toca) escribir(lista);
}

/* Lo que estos pedidos ocupan en una franja. */
const ocupan = (dia, semilla, inicio) => deLaNoche(dia, semilla)
  .filter((p) => p.franja === inicio).reduce((t, p) => t + p.coste, 0);

/* El que el cliente está siguiendo ahora: el último sin cerrar. */
const abierto = (dia, semilla) =>
  deLaNoche(dia, semilla).filter((p) => p.abierto).pop() || null;

function vaciar() { try { localStorage.removeItem(LLAVE); } catch (e) { /* nada */ } }

window.Pedidos = { LLAVE, deLaNoche, crear, cambiar, madurar, ocupan, abierto, vaciar };

})();
