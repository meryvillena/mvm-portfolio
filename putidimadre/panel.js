/* ============================================================
   PUTI DI MADRE — Panel del turno (MVP)
   ------------------------------------------------------------
   La otra mitad del sistema. La web del cliente promete cosas
   ("el equipo puede pausar", "la cuota web es del 50 % en punta")
   que hasta ahora no vivían en ninguna parte. Viven aquí.

   Reutiliza horno.js SIN TOCARLO: mismas unidades, mismas cuotas,
   mismos estados. Si mañana el horno da para 7 en vez de 6, se
   cambia en un sitio y cambian la web y el panel a la vez.

   Nota de diseño: lleva la letra y los colores de la marca, pero al
   servicio del turno. Lo lee alguien con harina en las manos, de
   reojo, a metro y medio, un viernes a las nueve y media. Sin fotos ni
   adornos; el coral señala el botón que toca y el rojo solo avisa.
   ============================================================ */

/* Encapsulado: al ser scripts planos, sin esto los nombres internos
   (guardar, render, mulberry32…) chocan entre archivos. */
(function () {
'use strict';
const H = window.Horno;
const $ = (s) => document.querySelector(s);
const eur = (n) => n.toFixed(2).replace('.', ',') + ' €';
/* EN EL PANEL SE CUENTA EN UNIDADES, y es correcto: aquí sí hay una
   contabilidad y quien la lee es quien la lleva. La web del cliente
   dice «huecos» y lo escribe con palabras (ver `uds()` en app.js); son
   dos interfaces distintas a propósito, como las dos hojas de estilo. */
const uds = (n) => (n % 1 === 0 ? n : n.toFixed(1).replace('.', ','));
/* Y concordando, que «1 libres» canta. */
const libre = (n) => uds(n) + (n === 1 ? ' libre' : ' libres');

const P = {
  /* El mundo simulado sale de `demo.js`, que es el mismo estado que usa
     la web del cliente: saltar de una pantalla a la otra no reinicia el
     escenario ni adelanta el reloj. Su punto de partida es `Horno.DEMO`,
     donde está explicado por qué esa hora y no otra. */
  ...window.Demo.estado(),
  agotados: [],
  franjas: [],
  pedidos: [],
  cuotas: [],     // los huecos que mandan ahora, tramo a tramo
  elegido: null,      // qué se está cambiando en Horario: un día, un descuento o el horno
  hojaHorario: false, // si la hoja abierta es la de Horario
  avisoHorario: null, // por qué no se ha podido guardar una hora o un descuento
  pulsando: false,    // hay un dedo o un botón del ratón pulsado ahora mismo
  avisoComision: null, // en qué plataforma se ha escrito una comisión que no vale
  canalGuardado: false, // se acaba de escribir una comisión: toca repintarla
  avisoCarta: null,   // en qué línea de la carta se ha escrito un número que no vale
  entregadosAbierto: false,  // si la lista de entregados está desplegada
  ultimo: null,       // el último cambio hecho a mano, para poder deshacerlo
};

/* ---------- PRNG con semilla (mismo criterio que horno.js) ---------- */

function mulberry32(semilla) {
  let a = semilla >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- pedidos simulados del turno ---------- */

const NOMBRES = ['Marta', 'Kike', 'Nuria', 'Dani', 'Bea', 'Álvaro', 'Sofía',
                 'Iván', 'Lucía', 'Omar', 'Paula', 'Hugo', 'Elena', 'Samir'];

/* Solo lo que pasa por el horno: es lo que define un pedido. Bebidas y
   postres se añaden después, como acompañamiento.

   El filtro era `COSTE_HORNO[tipo] > 0` y dejó de significar eso: esa
   tabla mide trabajo, no cocción, y desde que una bebida cuesta 0,25 el
   catálogo admitía pedidos de solo postre o solo refresco. Ahora
   pregunta lo que de verdad quiere saber. */
function productosDeHorno() {
  return CARTA.categorias.flatMap((c) => c.productos)
    .filter((p) => H.PASA_POR_HORNO.includes(p.tipo));
}

function generarPedidos() {
  const rnd = mulberry32(P.semilla * 31);
  const catalogo = productosDeHorno();
  const pedidos = [];
  let n = 40;

  P.franjas.forEach((f) => {
    // Cada unidad ocupada de la franja viene de un pedido real.
    let restante = f.sembradas;
    let intentos = 0;
    while (restante > 0 && intentos++ < 8) {
      const items = [];
      let coste = 0;
      const cuantas = restante >= 2 ? (rnd() < 0.45 ? 2 : 1) : 1;
      for (let i = 0; i < cuantas; i++) {
        const p = catalogo[Math.floor(rnd() * catalogo.length)];
        const c = H.COSTE_HORNO[p.tipo];
        if (coste + c > restante) continue;
        items.push({ nombre: p.nombre, tipo: p.tipo, cantidad: 1, precio: p.precio });
        coste += c;
      }
      // Un pedido sin nada que hornear no es un pedido de pizzería:
      // si en esta franja ya no cabe ni el producto más pequeño, se corta.
      if (!items.length || coste === 0) break;
      // una bebida de propina en la mitad de los pedidos
      if (rnd() < 0.5) {
        const b = CARTA.categorias.find((c) => c.id === 'bebidas').productos;
        const beb = b[Math.floor(rnd() * b.length)];
        items.push({ nombre: beb.nombre, tipo: 'bebida', cantidad: 1, precio: beb.precio });
      }
      /* Agrupar va DESPUÉS de la bebida de propina, no antes. Cuando las
         bebidas pasaron a ocupar 0,25 (21/08) entraron en el catálogo
         principal —que filtra por coste > 0—, así que un refresco podía
         salir sorteado arriba y volver a caer aquí de propina: dos líneas
         del mismo producto en el mismo pedido. Agrupando al final, el
         refresco repetido sale como una línea con cantidad 2, que es lo
         que el pizzero necesita leer de un vistazo. */
      const agrupados = [];
      items.forEach((it) => {
        const ya = agrupados.find((x) => x.nombre === it.nombre);
        if (ya) ya.cantidad += it.cantidad; else agrupados.push({ ...it });
      });
      items.length = 0; items.push(...agrupados);
      restante -= coste;
      pedidos.push({
        ref: 'PDM-0' + (n++),
        nombre: NOMBRES[Math.floor(rnd() * NOMBRES.length)],
        telefono: '6' + String(Math.floor(rnd() * 90000000) + 10000000),
        items, coste,
        total: items.reduce((t, i) => t + i.precio * i.cantidad, 0),
        franja: f.inicio,
        estado: null,   // se calcula abajo según la hora simulada
      });
    }
  });
  return pedidos;
}

/* El estado por defecto se deduce de la hora: los de franjas pasadas
   están entregados, el de la franja en curso está en el horno, etc.
   Así el tablero siempre se abre en una situación creíble. */
function estadoPorDefecto(pedido) {
  const falta = pedido.franja - P.ahora;
  if (falta <= -H.HORNO.granularidadMin) return 'entregado';
  if (falta <= 0) return 'listo';
  if (falta <= H.HORNO.minutosDePedido) return 'preparando';
  return 'confirmado';
}

/* Colocar un pedido es decir dos cosas, no una: en qué estado está y,
   si se está preparando, a qué hora se empezó. Sin lo segundo el
   tablero no sabe cuándo estará, y "preparando" vuelve a ser un botón. */
function recolocar(pedido) {
  pedido.estado = estadoPorDefecto(pedido);
  pedido.desde = pedido.estado === 'preparando'
    ? pedido.franja - H.HORNO.minutosDePedido : null;
  return pedido;
}

/* UN PEDIDO ES ENTERO Y TARDA LO QUE TARDA (12/10/2026, de dos cosas
   seguidas que vio Mery).

   Primero: el tablero tenía cuatro botones en fila y los cuatro hacían
   lo mismo, pasar al siguiente. Metías la pizza al horno y con el clic
   siguiente —el mismo segundo— estaba lista. Un horno al que hay que
   preguntarle si ha terminado no es un horno, es una lista de tareas.

   Y después, lo que de verdad lo arregla: «un pedido es entero, es la
   pizza, es el vino, es el refresco». Había DOS columnas de cocina
   —masa y horno— para una cosa que el pizzero vive como una sola:
   esto lo estoy preparando. El horno es asunto suyo, no un estado del
   pedido. Las dos se juntan en EN PREPARACIÓN, que dura lo que dura:
   lo que cuece la pizza más lo que cuesta montar el pedido.

   El reparto queda como en la cocina: el pizzero manda en cuándo
   empieza y el tiempo manda en cuándo está. Lo único que le queda
   encima es decir que ya está antes de hora, porque a veces ya está.

   Corre con el reloj de la barra de arriba. No hay un segundo reloj
   escondido: mueve la hora y los pedidos se terminan solos.

   (La web del cliente SÍ sigue enseñando «manos a la masa» y «en el
   horno», y no es una incoherencia: el cliente quiere mirar y el
   pizzero quiere trabajar. A uno le entretiene ver la cocina por
   dentro; al otro, lo que le sirve es que no le pidan contarla.) */
function madurar() {
  P.pedidos.forEach((p) => {
    if (p.estado === 'preparando' && p.desde != null
        && P.ahora >= p.desde + H.HORNO.minutosDePedido) p.estado = 'listo';
  });
}

// Cuánto futuro se enseña en la columna de nuevos. Más allá de esto,
// el pedido existe pero no estorba: se cuenta aparte. Un pizzero a las
// nueve y cuarto no necesita ver el pedido de medianoche.
const HORIZONTE_MIN = 45;

const SIGUIENTE = { confirmado: 'preparando', preparando: 'listo', listo: 'entregado' };

/* EL BOTÓN NOMBRA LO QUE HACES, NO EL ESTADO AL QUE VA (12/10/2026).
   «Entregado» al lado de «Avisar» parecía contradecirse: si pone
   entregado, ¿a quién aviso? */
const ETIQUETA = { confirmado: 'Empezar', preparando: 'Ya está lista',
                   listo: 'Se la ha llevado' };
/* Y cómo se cuenta después, para poder deshacerlo. */
const HECHO = { preparando: 'empezado', listo: 'ya está listo',
                entregado: 'se lo ha llevado', confirmado: 'por empezar' };
const DESHACER = { preparando: 'confirmado', listo: 'preparando', entregado: 'listo' };

/* ---------- cuota editable ---------- */

/* Cambia cuánto horno hay para la web SIN tocar los pedidos: los ya
   aceptados siguen en pie, y lo que el pizzero ha movido, donde lo dejó. */
function releerCuotas() {
  P.cuotas = H.cuotas();
  P.franjas.forEach((f) => {
    f.cuota = P.cuotas.find((t) => f.inicio >= t.desde && f.inicio < t.hasta).unidades;
  });
}

function regenerar() {
  P.cuotas = H.cuotas();
  P.franjas = H.generarFranjas(P.dia, P.semilla);
  P.ultimo = null;
  P.pedidos = generarPedidos().map((p) => recolocar({ ...p }));
  traerDeLaWeb();
}

/* LOS PEDIDOS DE VERDAD —los que haces tú en la web— entran en el mismo
   tablero que los simulados. Se traen aparte y no con `regenerar()`
   porque eso volvería a colocar los que el pizzero ya ha movido. */
const DE_WEB = { confirmado: 'confirmado', masa: 'preparando', horno: 'preparando',
                 listo: 'listo', recogida: 'entregado' };
const A_WEB = { confirmado: 'confirmado', preparando: 'masa',
                listo: 'listo', entregado: 'recogida' };

function traerDeLaWeb() {
  window.Pedidos.madurar(P.ahora);
  const web = window.Pedidos.deLaNoche(P.dia, P.semilla).map((p) => ({
    ...p, estado: DE_WEB[p.estado] || 'confirmado', web: true, aMano: true }));
  P.pedidos = P.pedidos.filter((p) => !p.web).concat(web);
  P.franjas.forEach((f) => {
    f.ocupadas = Math.min(f.cuota, f.sembradas
      + window.Pedidos.ocupan(P.dia, P.semilla, f.inicio));
  });
}

/* ============================================================
   RENDER
   ============================================================ */

function render() {
  traerDeLaWeb();
  madurar();
  pintarPreparacion();
  pintarEstado();
  pintarTablero();
  pintarHorario();
  pintarCarta();
  pintarCanal();
  /* La línea de abajo del panel de demo la escribe cada pantalla: la
     web cuenta franjas ofrecibles y aquí se cuentan pedidos. */
  window.Demo.decirEstado($('#demo-caja'),
    `${P.pedidos.length} pedidos simulados · semilla ${P.semilla} · `
    + `${P.franjas.length} franjas. Mismo día y misma semilla, mismo turno.`);
}

/* La nota del tablero dice los minutos, pero no los escribe: los lee
   del motor. Si mañana el local cambia de horno, cambia sola. */
function pintarPreparacion() {
  const { minutosDeHorno: h, minutosDeMontaje: m, minutosDePedido: t } = H.HORNO;
  $('#p-prep').textContent = `${t} minutos (${h} de horno + ${m} de montarlo)`;
}

function pintarEstado() {
  $('#p-hora').textContent = H.formatoHora(P.ahora);
  $('#c-pausa').textContent = P.pausado ? 'Reanudar web' : 'Pausar web';
  $('#p-estado').textContent = P.pausado
    ? 'Web en pausa: no entran pedidos nuevos. Los confirmados siguen en pie.' : '';
}

/* Qué sección se ve. Manda la dirección, no una variable: así recargar
   o usar «atrás» hace lo que se espera. */
const VISTAS = ['pedidos', 'carta', 'horario', 'resultados'];
function pintarVista() {
  const pedida = location.hash.slice(1);
  const vista = VISTAS.includes(pedida) ? pedida : 'pedidos';
  document.querySelectorAll('[data-vista]').forEach((x) => { x.hidden = x.dataset.vista !== vista; });
  document.querySelectorAll('.cab__nav [data-ir]').forEach((a) => {
    if (a.dataset.ir === vista) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

/* 2 · PEDIDOS · «Lo que toca» (propuesta elegida por Mery, 2/01/2027).

   Quien está en el horno tiene una sola pregunta: ¿cuál empiezo ahora?
   La contesta el bloque de arriba. Los demás van en cola por hora; al
   lado, lo que está en marcha y lo que espera en el mostrador. */
const empezarA = (p) => p.franja - H.HORNO.minutosDePedido;
const minutos = (n) => `${n} min`;

function pintarTablero() {
  const en = (estado) => P.pedidos.filter((p) => p.estado === estado)
    .sort((a, b) => a.franja - b.franja);
  const todos = en('confirmado');
  /* El que acaba de entrar por la web se ve siempre, sea para la hora
     que sea: es justo lo que se viene a comprobar aquí. */
  const nuevos = todos.filter((p) => p.web || p.franja <= P.ahora + HORIZONTE_MIN);
  const masTarde = todos.length - nuevos.length;
  const marcha = en('preparando');
  // Primero a quien no se ha avisado: es lo que falta por hacer.
  const listos = en('listo').sort((a, b) => !!a.avisado - !!b.avisado);
  const [toca, ...cola] = nuevos;

  const foco = focoEn($('#p-tablero'));
  $('#p-tablero').innerHTML = `
    <nav class="resumen" aria-label="Ir a">
      <button type="button" data-salto="z-marcha"><b>${marcha.length}</b> en marcha</button>
      <button type="button" data-salto="z-listos"><b>${listos.length}</b> ${listos.length === 1 ? 'listo' : 'listos'}</button>
      <button type="button" data-salto="z-cola"><b>${cola.length}</b> después</button>
    </nav>
    <div class="turno">
      <div class="turno__toca">${bloqueToca(toca, masTarde)}${bloqueUltimo()}</div>
      <div class="turno__lado">
        <section class="zona" id="z-marcha"><h2>En marcha <span>${marcha.length}</span></h2>
          ${marcha.map(filaMarcha).join('') || '<p class="zona__nada">Nada en marcha.</p>'}</section>
        <section class="zona" id="z-listos"><h2>En el mostrador <span>${listos.length}</span></h2>
          ${listos.map(filaListo).join('') || '<p class="zona__nada">Nadie por recoger.</p>'}</section>
      </div>
      <section class="zona turno__cola" id="z-cola"><h2>Después <span>${cola.length}</span></h2>
        ${bloqueCola(cola)}
        ${masTarde ? `<p class="zona__mas">Más tarde: <strong>${masTarde} ${masTarde === 1
          ? 'pedido' : 'pedidos'}</strong>. ${masTarde === 1 ? 'Aparece' : 'Aparecen'} ${HORIZONTE_MIN} minutos antes de su hora.</p>` : ''}
      </section>
    </div>` + bloqueEntregados();
  devolverFoco($('#p-tablero'), foco);

  /* QUE NO SE CIERRE EN LA CARA (12/10/2026, lo vio Mery). Cada clic
     repinta el tablero, y un `<details>` recién pintado nace cerrado. */
  const lista = document.querySelector('.entregados');
  if (lista) lista.addEventListener('toggle', () => { P.entregadosAbierto = lista.open; });

  const alPulsar = (dato, hacer) => document.querySelectorAll(`#p-tablero [data-${dato}]`)
    .forEach((b) => b.addEventListener('click', () => hacer(b.dataset[dato])));
  alPulsar('avanzar', (ref) => mover(ref, SIGUIENTE));
  alPulsar('avisar', avisar);
  alPulsar('deshacer', (ref) => mover(ref, DESHACER));
  alPulsar('ultimo', deshacerUltimo);
  alPulsar('salto', (id) => document.getElementById(id).scrollIntoView());
}

/* Repintar destruye el botón que se acaba de pulsar, y con teclado eso
   te manda al principio de la página. Se vuelve al mismo botón; si el
   pedido ha cambiado de sitio, al bloque de lo que toca. Por eso se mira
   también lo que dice el botón: tras «Empezar», el mismo pedido tiene otro
   que dice «Ya está lista», y pulsar Intro dos veces lo terminaría. */
function focoEn(caja) {
  const a = document.activeElement;
  if (!a || !caja.contains(a)) return null;
  const d = ['avanzar', 'avisar', 'deshacer', 'salto', 'precio', 'agotar', 'mas', 'promo', 'promoValor']
    .find((x) => a.dataset[x]);
  const linea = a.closest('.linea');
  return { donde: d ? `[data-${d.replace('V', '-v')}="${a.dataset[d]}"]` : '',
    dice: a.dataset.avanzar && a.textContent, linea: linea && linea.id };
}
function devolverFoco(caja, foco) {
  if (!foco) return;
  const mismo = foco.donde && [...caja.querySelectorAll(foco.donde)].find((x) => x.offsetWidth);
  const b = mismo && (!foco.dice || mismo.textContent === foco.dice) ? mismo
    // «Deshacer» y «Devolver» desaparecen al pulsarse: se queda en su línea.
    : foco.linea ? caja.querySelector(`#${foco.linea} .precio`) : caja.querySelector('.toca h2');
  if (b) b.focus({ preventScroll: true });
}

const lineas = (p) => p.items.map((i) => {
  const cambios = cambiosDe(i);
  return (i.cantidad > 1 ? i.cantidad + '× ' : '') + textoSeguro(i.nombre)
    + (cambios ? ` <strong class="cambio">${textoSeguro(cambios)}</strong>` : '');
});
const notaDe = (p) => (p.nota ? `<p class="aviso-nota"><strong>Nota:</strong> ${textoSeguro(p.nota)}</p>` : '');
const sello = (p) => (p.web ? '<span class="sello">Recién pedido en la web</span>' : '');
const boton = (p, clase = '') => `<button type="button" class="bt ${clase}" data-avanzar="${p.ref}"
  aria-label="${ETIQUETA[p.estado]}: pedido de ${textoSeguro(p.nombre)}">${ETIQUETA[p.estado]}</button>`;

function bloqueToca(p, masTarde) {
  if (!p) {
    return `<section class="toca toca--nada"><h2 tabindex="-1">Nada por empezar</h2>
      <p>${masTarde ? 'Los siguientes aparecen ' + HORIZONTE_MIN + ' minutos antes de su hora.'
        : 'No quedan pedidos esta noche.'}</p></section>`;
  }
  /* El coral es del botón que TOCA. Si aún no es la hora, el pedido se
     enseña igual de grande pero el botón no mete prisa. */
  const tarde = P.ahora - empezarA(p);
  return `<section class="toca${p.web ? ' pedido--web' : ''}">
    <div class="toca__cab"><h2 tabindex="-1">${tarde >= 0 ? 'Ahora toca' : 'Lo siguiente'}</h2>
      ${tarde > 0 ? `<span class="tarde">${minutos(tarde)} tarde</span>` : ''}
      ${tarde < 0 ? `<span>Empezar a las ${H.formatoHora(empezarA(p))}, en ${minutos(-tarde)}</span>` : ''}
      ${sello(p)}</div>
    <strong class="toca__hora">${H.formatoHora(p.franja)}</strong>
    <div class="toca__que"><ul>${lineas(p).map((l) => `<li>${l}</li>`).join('')}</ul>
      <p>${textoSeguro(p.nombre)} · ${p.ref}</p>${notaDe(p)}</div>
    ${boton(p, tarde >= 0 ? 'bt--toca' : '')}
  </section>`;
}

/* La cola, agrupada por hora de recogida. Los cuadros son los huecos de
   horno de la web en esa franja; un calzone llena uno y medio. */
function bloqueCola(cola) {
  if (!cola.length) return '<p class="zona__nada">No hay más en cola.</p>';
  return [...new Set(cola.map((p) => p.franja))].map((hora) => {
    const f = P.franjas.find((x) => x.inicio === hora);
    const cuadros = f ? `<span class="huecos" role="img" aria-label="${uds(f.ocupadas)} de ${f.cuota} huecos de horno">${
      Array.from({ length: f.cuota }, (_, k) =>
        `<i style="--l:${Math.round(Math.max(0, Math.min(1, f.ocupadas - k)) * 100)}%"></i>`).join('')}</span>` : '';
    return `<div class="tanda">
      <div class="tanda__hora"><strong>${H.formatoHora(hora)}</strong>${cuadros}
        <span>Empezar a<br>las ${H.formatoHora(hora - H.HORNO.minutosDePedido)}</span></div>
      <div>${cola.filter((p) => p.franja === hora).map((p) => `
        <div class="espera${p.web ? ' pedido--web' : ''}">
          <div><strong>${textoSeguro(p.nombre)}</strong> <span class="nota">${p.ref}</span> ${sello(p)}
            <p>${lineas(p).join(' + ')}</p>${notaDe(p)}</div>
          ${boton(p)}</div>`).join('')}</div>
    </div>`;
  }).join('');
}

function filaMarcha(p) {
  const total = H.HORNO.minutosDePedido;
  const quedan = Math.min(total, Math.max(0, (p.desde == null ? P.ahora : p.desde) + total - P.ahora));
  return `<div class="ficha${p.web ? ' pedido--web' : ''}">
    <div class="ficha__cab"><strong>${textoSeguro(p.nombre)}</strong>
      <span class="nota">${p.ref} · recoge a las ${H.formatoHora(p.franja)}</span>
      <span class="ficha__num">${quedan} <small>min</small></span></div>
    <p>${lineas(p).join(' + ')}</p>${notaDe(p)}
    <div class="avance" aria-hidden="true"><i style="width:${Math.round((1 - quedan / total) * 100)}%"></i></div>
    <p class="nota">Estará a las ${H.formatoHora(P.ahora + quedan)}</p>
    ${boton(p)}
  </div>`;
}

function filaListo(p) {
  const espera = P.ahora - p.franja;
  const hace = Math.max(0, P.ahora - p.avisado);
  return `<div class="ficha${p.web ? ' pedido--web' : ''}">
    <div class="ficha__cab"><strong>${textoSeguro(p.nombre)}</strong>
      <span class="nota">${p.ref} · ${!p.avisado ? 'sin avisar'
        : hace ? `avisado hace ${minutos(hace)}` : 'avisado ahora'}</span>
      <span class="ficha__num"><small>A cobrar</small> ${eur(p.total)}</span></div>
    <p>${lineas(p).join(' + ')}</p>
    ${espera > H.HORNO.umbralRetrasoMin ? `<p><span class="tarde">Lleva ${minutos(espera)} esperando</span></p>` : ''}
    ${p.avisado ? `<p class="pedido__aviso" role="status"><strong>WhatsApp · simulado, no se envía</strong><br>
      Hola ${textoSeguro(p.nombre)}, tu pedido ${p.ref} ya está listo. Te esperamos. — Puti Di Madre</p>` : ''}
    <div class="ficha__dos">
      <button type="button" class="bt ${p.avisado ? '' : 'bt--toca'}" data-avisar="${p.ref}"
        aria-label="${p.avisado ? 'Avisar otra vez' : 'Avisar por WhatsApp'} a ${textoSeguro(p.nombre)}">${
        p.avisado ? 'Avisar otra vez' : 'Avisar'}</button>
      ${boton(p)}</div>
  </div>`;
}

/* DESHACER LO ÚLTIMO, arriba y siempre en el mismo sitio. Con prisa y
   los dedos sucios se pulsa el de al lado, y buscar dónde ha ido a parar
   el pedido es justo lo que no hay tiempo de hacer. */
function bloqueUltimo() {
  const u = P.ultimo;
  const p = u && P.pedidos.find((x) => x.ref === u.ref);
  if (!p || p.estado !== u.a) return '';   // ya lo ha movido el reloj o el cliente
  return `<p class="ultimo" role="status">Pedido de ${textoSeguro(p.nombre)}: ${HECHO[u.a]}.
    <button type="button" data-ultimo="${p.ref}">Deshacer</button></p>`;
}
function deshacerUltimo() {
  const u = P.ultimo;
  const p = P.pedidos.find((x) => x.ref === u.ref);
  P.ultimo = null;
  if (p) {
    Object.assign(p, { estado: u.de, desde: u.desde, aMano: u.aMano });
    if (p.web) window.Pedidos.cambiar(p.ref, { estado: A_WEB[u.de], desde: u.desde });
  }
  render();
}

/* EL AVISO SE ENSEÑA, NO SE ENVÍA (2/01/2027). Abría un chat de WhatsApp
   de verdad con un teléfono inventado, que podía ser el de alguien. En
   la demo se lee el mensaje que recibiría el cliente y ya está. */
function avisar(ref) {
  const p = P.pedidos.find((x) => x.ref === ref);
  // Se guarda la hora, no un sí: hace falta saber cuánto hace.
  if (p) { p.avisado = P.ahora; if (p.web) window.Pedidos.cambiar(ref, { avisado: P.ahora }); }
  render();
}

/* Lo que el cliente le ha cambiado a la pizza y lo que ha escrito. Es lo
   que cocina necesita leer, y los simulados no lo llevan. */
const textoSeguro = (t) => String(t).replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function cambiosDe(i) {
  return [...Object.values(i.opciones || {}),
          ...(i.sin || []).map((x) => 'sin ' + x.toLowerCase()),
          ...(i.extras || []).map((e) => '+ ' + e.nombre.toLowerCase())].join(' · ');
}

/* Un solo sitio donde un pedido cambia de estado a mano, porque las dos
   direcciones tienen que hacer lo mismo con el reloj del horno: al
   entrar se sella la hora, y al volver atrás se sella otra vez. Sin
   esto, deshacer «ya está lista» la devolvería a una preparación que
   ya cumplió su tiempo y `madurar()` la terminaría en el mismo render:
   el botón no haría nada visible. */
function mover(ref, mapa) {
  const p = P.pedidos.find((x) => x.ref === ref);
  if (p) {
    const { estado: de, desde, aMano } = p;
    p.estado = mapa[de] || de;
    P.ultimo = { ref, de, a: p.estado, desde, aMano };
    if (p.estado === 'preparando') p.desde = P.ahora;
    p.aMano = true;
    if (p.web) {
      window.Pedidos.cambiar(ref, { estado: A_WEB[p.estado],
        desde: p.estado === 'preparando' ? p.desde : null });
    }
  }
  render();
}

/* LOS ENTREGADOS NO SE EVAPORAN (12/10/2026). Al marcar «se la ha
   llevado» la tarjeta desaparecía del tablero y no había forma de
   comprobar si aquel pedido salió ni de deshacer un clic equivocado,
   que en una barra llena pasa.

   Van en un desplegable CERRADO: durante el turno lo que importa son
   las tres columnas, y una lista de treinta pedidos cumplidos las
   taparía. Está ahí para cuando hace falta, no delante todo el rato.

   Y el botón se llama «Pedido no recogido» desde el 12/10/2026. Pasó
   por dos nombres hasta dar con el bueno:

     «No se la ha llevado»  → un hecho suelto, y encima uno que
                              contradecía el título de la lista.
     «Devolver a listos»    → nombra la acción, sí, pero con MI palabra:
                              «listos» no es algo que exista en la
                              tienda.
     «Pedido no recogido»   → el de Mery, y es el que gana.

   Esta lista es un REGISTRO, y en un registro no se dan órdenes: se
   corrige lo que quedó mal apuntado. El pizzero no piensa «devuélvelo
   a listos», piensa «este no lo recogieron». El botón dice eso, y el
   pedido vuelve donde estaba. */
function bloqueEntregados() {
  const hechos = P.pedidos.filter((p) => p.estado === 'entregado')
    .sort((a, b) => b.franja - a.franja);
  if (!hechos.length) return '';
  return `<details class="entregados"${P.entregadosAbierto ? ' open' : ''}>
    <summary>Entregados hoy <span class="badge">${hechos.length}</span></summary>
    <div class="entregados__lista">
    ${hechos.map((p) => `<div class="fila">
      <div><strong>${H.formatoHora(p.franja)}</strong>
        <span class="nota">${p.ref} · ${textoSeguro(p.nombre)} · ${eur(p.total)}</span></div>
      <div class="fila__acc">
        <button type="button" data-deshacer="${p.ref}"
          aria-label="Pedido no recogido: ${textoSeguro(p.nombre)}, ${p.ref}">Pedido no recogido</button></div>
    </div>`).join('')}
    </div>
  </details>`;
}

/* 3 · HORARIO · «La semana» (propuesta elegida por Mery, 2/01/2027).

   Todo sobre la misma línea de horas: cuándo se abre, cuándo se descuenta
   y cuánto horno se da. Se toca un día, un descuento o el horno, y se
   cambia en su ficha: al lado en el ordenador, en la hoja en el móvil.

   Lo que se elige se guarda en Negocio, y `horno.js` lo lee por encima de
   su tabla de fábrica: arrastra las franjas, la tabla del local, la
   pregunta frecuente y la ficha de las IA sin que nadie los toque.

   LA LÍNEA EMPIEZA Y ACABA DONDE HAY CUOTA DE HORNO, y las horas que se
   pueden elegir también. Ofrecer una hora sin cuota es ofrecer un hueco
   que no existe: pasó al abrir el mediodía. */
const ANCHO = window.matchMedia('(min-width: 901px)');
const PASO = H.HORNO.granularidadMin;
const EJE = { desde: H.HORNO.cuotaWeb[0].desde, hasta: H.HORNO.cuotaWeb[H.HORNO.cuotaWeb.length - 1].hasta };
const enEje = (t) => ((t - EJE.desde) / (EJE.hasta - EJE.desde)) * 100;
const tramoEje = (a, b) => `left:${enEje(a)}%;width:${enEje(b) - enEje(a)}%`;
const deA = (a, b) => `${H.formatoHora(a)} – ${H.formatoHora(b)}`;
const laHora = (t) => (H.formatoHora(t).startsWith('01') || H.formatoHora(t).startsWith('13') ? 'la ' : 'las ') + H.formatoHora(t);
const enPlural = (clave) => { const n = H.etiquetaDe(clave).toLowerCase(); return n.endsWith('s') ? n : n + 's'; };
const descuentos = () => window.Promos.promosVigentes().filter((p) => p.tipo === 'porcentaje');
const elegido = () => {
  const s = P.elegido;
  // El descuento que se acaba de borrar ya no se puede enseñar.
  return !s || (s.que === 'desc' && !descuentos().some((d) => d.id === s.id)) ? { que: 'dia', id: P.dia } : s;
};

function estadoDelDia() {
  const cfg = H.dias()[P.dia];
  const recibe = cfg && !P.pausado && P.ahora + H.HORNO.antelacionMinimaMin <= cfg.ultimaFranja;
  const titulo = !cfg ? 'Hoy cerrado'
    : P.ahora < cfg.abre ? `Hoy se abre a ${laHora(cfg.abre)}`
      : P.ahora < cfg.ultimaFranja + PASO ? `Abierto hasta ${laHora(cfg.ultimaFranja + PASO)}` : 'Cerrado por hoy';
  return { titulo, web: P.pausado ? 'La web está en pausa.' : recibe ? 'La web recibe pedidos.' : 'La web ya no recibe pedidos hoy.' };
}

function filaDia(clave, sel) {
  const cfg = H.dias()[clave], nombre = H.etiquetaDe(clave), hoy = clave === P.dia;
  const fin = cfg && cfg.ultimaFranja + PASO, horas = cfg && deA(cfg.abre, fin);
  // Un tramo corto no da para su texto: la hora se escribe al lado.
  const corto = cfg && fin - cfg.abre < 240;
  const ahora = hoy && P.ahora >= EJE.desde && P.ahora <= EJE.hasta;
  return `<button type="button" class="dia" id="h-dia-${clave}" data-elige="dia" data-id="${clave}"
      aria-pressed="${sel.que === 'dia' && sel.id === clave}" aria-label="${nombre}${hoy ? ', hoy' : ''}: ${cfg ? 'de ' + horas.replace('–', 'a') : 'cerrado'}">
    <span class="dia__n"><b>${nombre.slice(0, 3)}</b><i>${nombre.slice(3)}</i></span>
    <span class="pista">${cfg
      ? `<span class="tramo" style="${tramoEje(cfg.abre, fin)}">${corto ? '' : horas}</span>
        ${corto ? `<span class="tramo__fuera" style="${enEje(fin) > 60 ? `right:${100 - enEje(cfg.abre)}%` : `left:${enEje(fin)}%`}">${horas}</span>` : ''}`
      : '<span class="tramo tramo--no">Cerrado</span>'}
      ${ahora ? `<span class="ahora" style="left:${enEje(P.ahora)}%"></span>` : ''}</span>
  </button>`;
}

function filaDescuentos(sel) {
  const todos = descuentos().sort((a, b) => a.ventana.desde - b.ventana.desde);
  const puesto = (d) => `data-elige="desc" data-id="${d.id}" aria-pressed="${sel.que === 'desc' && sel.id === d.id}"`;
  /* Encendidos no se pisan nunca; apagados sí pueden. Por eso la línea
     lleva solo los encendidos. En el móvil 30 minutos son 12 px, que no
     hay dedo que los acierte: se toca la lista de debajo. */
  const cabe = (d) => ANCHO.matches && d.activa && d.ventana.hasta - d.ventana.desde >= 30;
  return `<div class="alin"><strong class="alin__n">Descuentos</strong><div>
      <div class="pista">${todos.filter((d) => d.activa).map((d) => (cabe(d)
        ? `<button type="button" class="tramo tramo--desc" id="h-desc-${d.id}" ${puesto(d)} style="${tramoEje(d.ventana.desde, d.ventana.hasta)}"
            aria-label="Descuento del ${d.valor} %, de ${deA(d.ventana.desde, d.ventana.hasta).replace('–', 'a')}">−${d.valor}%</button>`
        : `<span class="tramo tramo--desc" style="${tramoEje(d.ventana.desde, d.ventana.hasta)}"></span>`)).join('')}</div>
      <div class="descs">${todos.filter((d) => !cabe(d)).map((d) => `<button type="button" class="desc${d.activa ? '' : ' desc--no'}"
          id="h-desc-${d.id}" ${puesto(d)}><strong>−${d.valor} %</strong> ${deA(d.ventana.desde, d.ventana.hasta)}${d.activa ? '' : ' · Apagado'}</button>`).join('')}
        <button type="button" class="enlace" id="promo-add">+ Añadir descuento</button></div>
    </div></div>`;
}

function filaHorno(sel) {
  const total = H.HORNO.capacidadFisicaPorFranja;
  return `<div class="alin"><strong class="alin__n">Horno para la web</strong><div>
      <button type="button" class="pista pista--horno" id="h-horno" data-elige="horno" aria-pressed="${sel.que === 'horno'}"
        aria-label="Horno para la web: cambiar los huecos de cada tramo">${P.cuotas.map((t) => `
        <span class="tramo" style="${tramoEje(t.desde, t.hasta)}"><span>${t.unidades}<small> de ${total}</small></span>
          <span class="huecos">${Array.from({ length: total }, (_, i) => `<i style="--l:${i < t.unidades ? 100 : 0}%"></i>`).join('')}</span></span>`).join('')}
      </button>
      <p class="nota">Huecos para la web, de ${total}. El resto queda para quien entra por la puerta.</p>
    </div></div>`;
}

/* ---------- la ficha: lo que se está cambiando ---------- */

const listaHoras = (sel, desde, hasta) => {
  let o = '';
  for (let t = desde; t <= hasta; t += PASO) o += `<option value="${t}"${t === sel ? ' selected' : ''}>${H.formatoHora(t)}</option>`;
  return o;
};
const elMal = () => `<p class="hoja__mal" role="alert">${P.avisoHorario || ''}</p>`;

function fichaDia(clave) {
  const cfg = H.dias()[clave], nombre = H.etiquetaDe(clave);
  return [nombre, `${cfg ? `<div class="hoja__dos hoja__dos--igual">
      <label>Abre <select id="h-abre" data-abre="${clave}">${listaHoras(cfg.abre, EJE.desde, EJE.hasta - PASO)}</select></label>
      <label>Cierra <select id="h-cierra" data-cierra="${clave}">${listaHoras(cfg.ultimaFranja + PASO, EJE.desde + PASO, EJE.hasta)}</select></label>
    </div>${elMal()}
    <p class="nota">La última recogida es a ${laHora(cfg.ultimaFranja)}. Se guarda al momento.</p>`
    : '<p class="nota">Cerrado. La web no ofrece ninguna hora este día.</p>'}
    <button type="button" class="bt" id="h-cerrar" data-cerrar-dia="${clave}">${cfg ? 'Cerrar' : 'Abrir'} los ${enPlural(clave)}</button>
    ${window.Negocio.horario() ? `<button type="button" class="bt" id="h-reset">Volver al horario de siempre</button>
      <p class="nota">Vuelve la semana entera, no solo este día.</p>` : ''}`];
}

function fichaDescuento(id) {
  const d = descuentos().find((x) => x.id === id), ojo = window.Promos.avisoDeCriterio(d);
  return [`Descuento del ${d.valor} %`, `<div class="hoja__dos hoja__dos--igual">
      <label>Desde <select id="h-desde" data-desde="${id}">${listaHoras(d.ventana.desde, EJE.desde, EJE.hasta - PASO)}</select></label>
      <label>Hasta <select id="h-hasta" data-hasta="${id}">${listaHoras(d.ventana.hasta, EJE.desde + PASO, EJE.hasta)}</select></label>
    </div>
    <label>Descuento <select id="h-valor" data-promo-valor="${id}">${window.Promos.VALORES_DESCUENTO
      .map((v) => `<option value="${v}"${v === d.valor ? ' selected' : ''}>−${v} %</option>`).join('')}</select></label>
    ${elMal()}
    ${ojo ? `<p class="aviso-nota">${ojo}</p>` : ''}
    <p class="nota">${d.activa ? 'Encendido: la web lo enseña en esas horas, todos los días.' : 'Apagado: la web no lo enseña.'}</p>
    <button type="button" class="bt" id="h-enciende" data-promo="${id}">${d.activa ? 'Apagar' : 'Encender'}</button>
    ${d.delLocal ? `<button type="button" class="bt" id="h-borra" data-promo-borrar="${id}">Borrar</button>` : ''}`];
}

function fichaHorno() {
  const total = H.HORNO.capacidadFisicaPorFranja;
  return ['Horno para la web', `<p class="nota">Igual todos los días. Huecos cada ${PASO} minutos, de ${total}; el resto, para la puerta. La web lo ofrece al momento.</p>
    <div>${P.cuotas.map((t, i) => { const h = deA(t.desde, t.hasta); return `<div class="cuota"><span>${h}</span>
      <span class="paso"><button type="button" id="h-menos-${i}" data-cuota="${i}" data-d="-1" aria-label="Un hueco menos, ${h}">−</button>
        <b aria-live="polite">${t.unidades}</b>
        <button type="button" id="h-mas-${i}" data-cuota="${i}" data-d="1" aria-label="Un hueco más, ${h}">+</button></span></div>`; }).join('')}</div>
    <p class="nota">Bajarlos no borra ningún pedido ya hecho.</p>
    ${Object.keys(window.Negocio.cuotas()).length ? '<button type="button" class="bt" id="h-horno-reset">Volver a los huecos de siempre</button>' : ''}`];
}

function ficha(enHoja) {
  const s = elegido();
  const [titulo, cuerpo] = s.que === 'desc' ? fichaDescuento(s.id) : s.que === 'horno' ? fichaHorno() : fichaDia(s.id);
  return `<h2 id="${enHoja ? 'hoja-titulo' : 'h-titulo'}" tabindex="-1">${titulo}</h2>${cuerpo}
    ${enHoja ? '<button type="button" class="bt" data-cerrar>Listo</button>' : ''}`;
}

function pintarHorario() {
  const a = document.activeElement, caja = $('#p-horario'), hoja = $('#p-hoja');
  const dentro = a && (caja.contains(a) || (P.hojaHorario && hoja.contains(a)));
  const foco = dentro && a.id;
  const s = elegido(), e = estadoDelDia();
  const marcas = [];
  for (let t = EJE.desde; t <= EJE.hasta; t += 120) marcas.push(`<span style="left:${enEje(t)}%">${H.formatoHora(t)}</span>`);

  caja.innerHTML = `
    <div class="semana__cab"><h2>${e.titulo}</h2><p>${e.web} Toca un día o un tramo para cambiarlo.</p></div>
    <div class="semana">
      <div class="semana__lin">
        <div class="eje" aria-hidden="true">${marcas.join('')}</div>
        ${H.SEMANA.map((k) => filaDia(k, s)).join('')}
        <h2 class="semana__todos">Igual todos los días</h2>
        ${filaDescuentos(s)}
        ${filaHorno(s)}
        <p class="semana__web"><strong>Así lo cuenta la web:</strong> ${H.fraseHorario()}</p>
      </div>
      ${ANCHO.matches ? `<aside class="hoja detalle" aria-labelledby="h-titulo"><form>${ficha(false)}</form></aside>` : ''}
    </div>`;
  if (P.hojaHorario) hoja.querySelector('form').innerHTML = ficha(true);

  if (!dentro) return;
  // El botón pulsado puede haber desaparecido («Borrar»): se va al título.
  const vuelve = (foco && document.getElementById(foco)) || $(P.hojaHorario ? '#hoja-titulo' : '#h-titulo');
  if (vuelve) vuelve.focus({ preventScroll: true });
}

function elegirEnHorario(que, id) {
  P.elegido = { que, id }; P.avisoHorario = null;
  pintarHorario();
  if (ANCHO.matches) return;
  abrirHoja(ficha(true));
  P.hojaHorario = true;
  $('#p-hoja').addEventListener('close', () => {
    P.hojaHorario = false; P.avisoHorario = null;
    pintarHorario();
    // Lo que se tocó se ha repintado: el foco vuelve a su sitio nuevo.
    const s = elegido(), b = document.getElementById(s.que === 'horno' ? 'h-horno' : `h-${s.que}-${s.id}`);
    if (b) b.focus({ preventScroll: true });
  }, { once: true });
}

/* Se escucha en las dos cajas y una sola vez: lo de dentro se repinta. */
function conectarHorario() {
  const N = window.Negocio, Pr = window.Promos;
  const valor = (s) => +document.querySelector(s).value;
  // Fuera del ciclo del evento: el nodo que lo lanza se repinta.
  const repintar = () => setTimeout(render, 0);

  const alCambiar = (ev) => {
    const d = ev.target.dataset;
    const dia = d.abre || d.cierra, desc = d.desde || d.hasta;
    /* Se mandan las dos horas aunque solo se toque una: comprobar que
       cierra después de abrir, o que dos descuentos no se pisan, necesita
       la ventana entera. */
    if (dia) {
      const a = valor(`[data-abre="${dia}"]`), c = valor(`[data-cierra="${dia}"]`);
      P.avisoHorario = c > a ? null : 'No se ha guardado: la hora de cerrar tiene que ser posterior a la de abrir.';
      if (c > a) { N.fijarHorario(dia, { abre: a, ultimaFranja: c - PASO }); regenerar(); }
    } else if (desc) {
      const r = Pr.fijarVentana(desc, valor(`[data-desde="${desc}"]`), valor(`[data-hasta="${desc}"]`));
      P.avisoHorario = r.ok ? null : 'No se ha guardado. ' + r.motivo;
    } else if (d.promoValor) { Pr.fijarValor(d.promoValor, +ev.target.value); P.avisoHorario = null; } else return;
    repintar();
  };

  const alPulsar = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    // «Listo» se repinta con la ficha: el aviso que le puso abrirHoja() se pierde.
    if ('cerrar' in d && P.hojaHorario) { $('#p-hoja').close(); return; }
    if (d.elige) { elegirEnHorario(d.elige, d.id); return; }
    if (b.id === 'promo-add') { elegirEnHorario('desc', Pr.anadirDescuento()); return; }
    if (d.cerrarDia) {
      const k = d.cerrarDia;
      /* Un día cerrado abre con su horario de fábrica; si nunca lo tuvo,
         con el tramo entero que tiene cuota. */
      const base = H.DIAS[k] || { abre: EJE.desde, ultimaFranja: EJE.hasta - PASO };
      N.fijarHorario(k, H.dias()[k] ? null : { abre: base.abre, ultimaFranja: base.ultimaFranja });
      regenerar();
    } else if (b.id === 'h-reset') { N.restablecerHorario(); regenerar();
    } else if (d.cuota) {
      const t = P.cuotas[+d.cuota];
      N.fijarCuota(t.desde, t.unidades + (+d.d));
      releerCuotas();
    } else if (b.id === 'h-horno-reset') { N.restablecerCuotas(); releerCuotas();
    } else if (d.promo) {
      const r = Pr.alternar(d.promo);
      P.avisoHorario = r.error || null;
      repintar(); return;
    } else if (d.promoBorrar) {
      Pr.borrarDescuento(d.promoBorrar);
      if (P.hojaHorario) $('#p-hoja').close();
    } else return;
    P.avisoHorario = null;
    repintar();
  };

  [$('#p-horario'), $('#p-hoja')].forEach((caja) => {
    caja.addEventListener('change', alCambiar);
    caja.addEventListener('click', alPulsar);
  });
  // De móvil a ordenador la ficha cambia de sitio: no puede estar en los dos.
  ANCHO.addEventListener('change', () => { if (P.hojaHorario) $('#p-hoja').close(); pintarHorario(); });
}

/* 4 · CARTA · «La lista» (propuesta elegida por Mery, 2/01/2027).

   Una línea por producto, con las dos cosas que cambian durante el turno
   a la vista: lo que cuesta y si queda. Lo que se toca de uvas a peras
   —el nombre, quitarlo— está detrás de los tres puntos; en el móvil,
   al tocar el nombre.

   QUITAR NO ES BORRAR: el producto sale de la carta y vuelve con un
   toque, con su foto y sus alérgenos. Solo se borra lo que añadió el
   local. Y AGOTADO NO ES QUITAR: sigue en la web, con su sello. */
const conComa = (n) => n.toFixed(2).replace('.', ',');
/* «11,90», «11.90» y «11,9 €» son el mismo precio. Lo que no se entiende
   no se guarda: devuelve null y la línea lo dice. */
function leerPrecio(texto) {
  const t = String(texto).replace(/[€\s]/g, '').replace(',', '.');
  const n = /^\d+(\.\d+)?$/.test(t) ? Math.round(+t * 100) / 100 : 0;
  return n > 0 && n < 1000 ? n : null;
}
const enFrase = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]);

/* Dos opciones a la vista en el ordenador; en el móvil, solo la que está
   puesta. Es UN botón para que con el teclado o el lector sea un gesto. */
const conmutador = (dato, id, nombre, si, no, estaSi) =>
  `<button type="button" class="conm" ${dato}="${id}" role="switch" aria-checked="${estaSi}"
    aria-label="${nombre}: ${si}"><i class="${estaSi ? 'on' : ''}">${si}</i><i class="${estaSi ? '' : 'on'}">${no}</i></button>`;
/* Con las dos a la vista, pulsar la que ya está puesta no hace nada:
   quien pulsa «Hay» quiere que haya, no cambiar lo contrario. */
const yaEstaba = (e) => {
  const i = e.target.closest('i.on');
  return !!i && [...i.parentNode.children].every((x) => x.offsetWidth > 0);
};

function lineaCarta(p) {
  const nombre = textoSeguro(p.nombre);
  const clases = ['linea', p.oculto || p.agotado ? 'linea--no' : '', p.agotado ? 'linea--agotado' : '',
    p.precio !== p.precioOriginal ? 'linea--cambiada' : ''].join(' ');
  return `<div class="${clases}" id="l-${p.id}">
    <button type="button" class="linea__n" data-mas="${p.id}" aria-haspopup="dialog">${nombre}</button>
    <input type="text" inputmode="decimal" class="precio" value="${conComa(p.precio)}"
      data-precio="${p.id}" aria-label="Precio de ${nombre}, en euros" autocomplete="off">
    ${p.oculto
      ? `<button type="button" class="bt linea__dev" data-oculto="${p.id}" aria-label="Devolver ${nombre} a la carta">Devolver</button>`
      : conmutador('data-agotar', p.id, nombre, 'Hay', 'Agotado', !p.agotado)}
    <button type="button" class="linea__mas" data-mas="${p.id}" aria-haspopup="dialog" aria-label="Más opciones de ${nombre}">⋯</button>
    ${P.avisoCarta === p.id ? '<p class="linea__d" role="alert"><strong>No se ha guardado.</strong> Escribe un precio, por ejemplo 12,50.</p>' : ''}
    ${p.precio !== p.precioOriginal ? `<p class="linea__d">Antes ${eur(p.precioOriginal)} ·
      <button type="button" class="enlace" data-reset="${p.id}" aria-label="Deshacer el precio de ${nombre}">Deshacer</button></p>` : ''}
    ${p.nombre !== p.nombreOriginal && !p.anadido ? `<p class="linea__d">Antes «${textoSeguro(p.nombreOriginal)}» ·
      <button type="button" class="enlace" data-nombre-reset="${p.id}" aria-label="Deshacer el nombre de ${nombre}">Deshacer</button></p>` : ''}
    ${p.oculto ? '<p class="linea__d">Fuera de la carta</p>' : ''}
    ${p.anadido ? '<p class="linea__d">Añadido por ti</p>' : ''}
  </div>`;
}

/* REGALOS Y OFERTAS: las promos que no van por horas. Las que sí van en
   Horario. Cada una tiene un número y un sí o no. */
const TOPES = { regalo: [1, 200], fidelidad: [2, 12], precioFijo: [0.5, 200] };
function lineaPromo(p) {
  const prod = p.tipo === 'precioFijo' ? window.Promos.productoDe(p) : null;
  const [nombre, para, antes, valor] = {
    regalo: () => ['Aceite picante', 'Gratis con un pedido grande', 'Desde', eur(p.valor).replace(',00', '')],
    fidelidad: () => ['Bolsa de tela', 'Cartilla de cartón: un sello por pedido', 'Al pedido', p.valor],
    precioFijo: () => [prod ? prod.nombre : p.nombre, 'A precio especial, para dar salida a un producto', 'A', eur(p.valor)],
  }[p.tipo]();
  const n = textoSeguro(nombre);
  const nada = prod && p.valor >= prod.precio;
  return `<div class="oferta">
    <p class="oferta__n"><strong>${n}</strong>${para}</p>
    <label>${antes} <input type="text" inputmode="decimal" class="precio" value="${valor}" autocomplete="off"
      data-promo-valor="${p.id}" aria-label="${n}: ${antes.toLowerCase()}"></label>
    ${conmutador('data-promo', p.id, n, 'Sí', 'No', p.activa)}
    ${P.avisoCarta === p.id ? `<p class="linea__d" role="alert"><strong>No se ha guardado.</strong> Escribe un número entre ${
      TOPES[p.tipo].map((x) => String(x).replace('.', ',')).join(' y ')}.</p>` : ''}
    ${nada ? `<p class="linea__d"><strong>No rebaja nada:</strong> en la carta ya cuesta ${eur(prod.precio)}.</p>` : ''}
  </div>`;
}

function pintarCarta(ya) {
  const caja = $('#p-precios');
  /* Si alguien está escribiendo un precio y entra un pedido, no se le
     borra lo que lleva: se repinta cuando termine. */
  const a = document.activeElement;
  if (!ya && a && caja.contains(a) && a.tagName === 'INPUT' && a.value !== a.defaultValue) return;

  const carta = window.Negocio.cartaCompleta();
  const grupos = [...carta.categorias, { id: 'tienda', nombre: 'La tienda', productos: carta.tienda }]
    .filter((c) => c.productos.length);
  const todos = grupos.flatMap((c) => c.productos);
  const agotados = todos.filter((p) => p.agotado && !p.oculto);
  const fuera = todos.filter((p) => p.oculto).length;
  const nombres = agotados.map((p) => textoSeguro(p.nombre));
  if (nombres.length > 4) nombres.splice(3, 99, `${agotados.length - 3} más`);
  const ofertas = window.Promos.promosVigentes().filter((p) => p.tipo !== 'porcentaje');

  const foco = focoEn(caja);
  const saltos = caja.querySelector('.saltos');
  const porDonde = saltos ? saltos.scrollLeft : 0;
  caja.innerHTML = `
    <div class="carta__cab">
      <p role="status">${agotados.length ? `<strong>${agotados.length} ${agotados.length === 1 ? 'agotado' : 'agotados'}:</strong> ${enFrase(nombres)}`
        : 'Hay de todo'}${fuera ? ` · <strong>${fuera} fuera de la carta</strong>` : ''}</p>
      <button type="button" class="bt bt--toca" id="c-nuevo" aria-haspopup="dialog">+ Añadir producto</button>
    </div>
    <nav class="saltos" aria-label="Ir a una parte de la carta">
      ${grupos.map((c) => `<button type="button" data-salto="g-${c.id}">${c.nombre.replace(/^Las? /, '')}</button>`).join('')}
      <button type="button" data-salto="g-ofertas">Regalos y ofertas</button>
    </nav>
    <div class="lista">${grupos.map((c) => `<section class="zona" id="g-${c.id}">
      <h2>${c.nombre} <span>${c.productos.length}</span></h2>${c.productos.map(lineaCarta).join('')}</section>`).join('')}</div>
    <p class="nota">Lo agotado sigue en la web, con su sello y sin poder pedirse. Todo se guarda al momento.</p>
    <section class="zona" id="g-ofertas"><h2>Regalos y ofertas <span>${ofertas.length}</span></h2>
      <div class="ofertas">${ofertas.map(lineaPromo).join('')}</div></section>`;
  caja.querySelector('.saltos').scrollLeft = porDonde;
  devolverFoco(caja, foco);

  /* `setTimeout`: el manejador está colgado del nodo que el repintado
     destruye, y el foco aún no ha llegado a su sitio nuevo.
     Y SI HAY UN DEDO PULSANDO, SE ESPERA A QUE LEVANTE: al escribir un
     precio y pulsar «Agotado» en otra línea, el precio se guarda al bajar
     el dedo; repintar ahí cambiaría el botón por otro y el toque se
     perdería. */
  const repintar = () => {
    const ya = () => setTimeout(() => { pintarCarta(true); render(); }, 0);
    if (!P.pulsando) { ya(); return; }
    const suelta = new AbortController();
    ['pointerup', 'pointercancel'].forEach((x) =>
      document.addEventListener(x, () => { suelta.abort(); ya(); }, { signal: suelta.signal }));
  };
  const cada = (sel, evento, hacer) => caja.querySelectorAll(sel).forEach((x) => x.addEventListener(evento, (e) => hacer(x, e)));
  const N = window.Negocio;

  cada('input', 'focus', (i) => i.select());
  cada('input', 'keydown', (i, e) => { if (e.key === 'Enter') i.blur(); });
  cada('[data-precio]', 'change', (i) => {
    const id = i.dataset.precio, v = leerPrecio(i.value);
    P.avisoCarta = v === null ? id : null;
    if (v !== null) {
      if (v === todos.find((p) => p.id === id).precioOriginal) N.restablecerPrecio(id);
      else N.fijarPrecio(id, v);
    }
    repintar();
  });
  cada('[data-agotar]', 'click', (b, e) => { if (!yaEstaba(e)) { N.alternarAgotado(b.dataset.agotar); repintar(); } });
  cada('[data-oculto]', 'click', (b) => { N.alternarOculto(b.dataset.oculto); repintar(); });
  cada('[data-reset]', 'click', (b) => { N.restablecerPrecio(b.dataset.reset); repintar(); });
  cada('[data-nombre-reset]', 'click', (b) => { N.restablecerNombre(b.dataset.nombreReset); repintar(); });
  cada('[data-mas]', 'click', (b) => hojaProducto(todos.find((p) => p.id === b.dataset.mas)));
  cada('[data-salto]', 'click', (b) => document.getElementById(b.dataset.salto).scrollIntoView());
  cada('[data-promo]', 'click', (b, e) => { if (!yaEstaba(e)) { window.Promos.alternar(b.dataset.promo); repintar(); } });
  cada('[data-promo-valor]', 'change', (i) => {
    const p = ofertas.find((x) => x.id === i.dataset.promoValor), [min, max] = TOPES[p.tipo];
    const v = leerPrecio(i.value);
    const vale = v !== null && v >= min && v <= max && (p.tipo !== 'fidelidad' || v % 1 === 0);
    P.avisoCarta = vale ? null : p.id;
    if (vale) window.Promos.fijarValor(p.id, v);
    repintar();
  });
  $('#c-nuevo').addEventListener('click', () => hojaNuevo(carta.categorias));
}

/* ---------- la hoja: editar o añadir ---------- */

function abrirHoja(html) {
  const h = $('#p-hoja');
  h.innerHTML = `<form method="dialog" novalidate>${html}</form>`;
  h.querySelector('[data-cerrar]').addEventListener('click', () => h.close());
  // Pulsar fuera también cierra: el fondo es el propio <dialog>.
  h.onclick = (e) => { if (e.target === h) h.close(); };
  h.showModal();
  return h;
}
/* Cierra, repinta y deja el foco en la línea tocada, no al principio. */
function terminarHoja(id) {
  $('#p-hoja').close();
  pintarCarta(true);
  render();
  const l = id && document.getElementById('l-' + id);
  if (!l) return;
  l.scrollIntoView({ block: 'nearest' });
  [...l.querySelectorAll('[data-mas]')].find((b) => b.offsetWidth).focus({ preventScroll: true });
}

function hojaProducto(p) {
  const N = window.Negocio;
  const h = abrirHoja(`
    <h2 id="hoja-titulo">${textoSeguro(p.nombre)}</h2>
    <label>Nombre <input type="text" id="e-nombre" value="${textoSeguro(p.nombre)}" maxlength="60" autocomplete="off"></label>
    <p class="hoja__mal" role="alert" id="e-mal"></p>
    <button type="submit" class="bt bt--toca">Guardar</button>
    ${p.anadido ? '<button type="button" class="bt" id="e-borrar">Borrar</button>'
      : `<button type="button" class="bt" id="e-quitar">${p.oculto ? 'Devolver a la carta' : 'Quitar de la carta'}</button>`}
    <button type="button" class="bt" data-cerrar>Cancelar</button>
    <p class="nota">${p.anadido ? 'Este producto lo has añadido tú: si lo borras, no se puede recuperar.'
      : 'Quitar no borra: vuelve con un toque, con su foto y sus alérgenos.'}</p>`);
  h.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nombre = $('#e-nombre').value.trim();
    if (!nombre) { $('#e-mal').textContent = 'Escribe un nombre.'; $('#e-nombre').focus(); return; }
    if (!p.anadido && nombre === p.nombreOriginal) N.restablecerNombre(p.id);
    else if (nombre !== p.nombre) N.fijarNombre(p.id, nombre);
    terminarHoja(p.id);
  });
  if (p.anadido) {
    /* Es lo único de esta pantalla que no se puede deshacer: dos toques. */
    $('#e-borrar').addEventListener('click', (e) => {
      if (e.target.dataset.seguro) { N.borrarProducto(p.id); terminarHoja(); return; }
      e.target.dataset.seguro = '1';
      e.target.textContent = 'Sí, borrar para siempre';
      e.target.classList.add('bt--peligro');
    });
  } else {
    $('#e-quitar').addEventListener('click', () => { N.alternarOculto(p.id); terminarHoja(p.id); });
  }
}

function hojaNuevo(categorias) {
  const h = abrirHoja(`
    <h2 id="hoja-titulo">Añadir producto</h2>
    <label>Nombre <input type="text" id="n-nombre" maxlength="60" autocomplete="off"></label>
    <label>Ingredientes <input type="text" id="n-ingr" maxlength="140" autocomplete="off"></label>
    <div class="hoja__dos">
      <label>Va en <select id="n-cat">${categorias.map((c) => `<option value="${c.id}">${c.nombre}</option>`).join('')}</select></label>
      <label>Precio <input type="text" inputmode="decimal" id="n-precio" placeholder="12,00" autocomplete="off"></label>
    </div>
    <p class="nota" id="n-horno"></p>
    <p class="hoja__mal" role="alert" id="n-mal"></p>
    <button type="submit" class="bt bt--toca" id="n-add">Añadir a la carta</button>
    <button type="button" class="bt" data-cerrar>Cancelar</button>`);
  /* La categoría decide cuánto horno ocupa: se dice, no se pregunta. */
  const horno = () => {
    const c = H.COSTE_HORNO[window.Negocio.TIPO_POR_CATEGORIA[$('#n-cat').value]] || 0;
    $('#n-horno').textContent = 'Sale sin foto. ' + (c ? `Ocupa ${uds(c)} ${c === 1 ? 'hueco' : 'huecos'} de horno.` : 'No ocupa horno.');
  };
  $('#n-cat').addEventListener('change', horno);
  horno();
  h.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nombre = $('#n-nombre').value.trim(), precio = leerPrecio($('#n-precio').value);
    if (!nombre || precio === null) {
      $('#n-mal').textContent = !nombre ? 'Falta el nombre.' : 'Falta el precio, por ejemplo 12,50.';
      $(!nombre ? '#n-nombre' : '#n-precio').focus();
      return;
    }
    const estado = window.Negocio.anadirProducto({ categoria: $('#n-cat').value, nombre, precio,
      ingredientes: $('#n-ingr').value });
    terminarHoja(estado.nuevos[estado.nuevos.length - 1].id);
  });
}

/* 5 · RESULTADOS · «Lo que te queda» (propuesta elegida por Mery, 2/01/2027).

   Una pregunta y su respuesta: cuánto queda si se vende por la web o por
   una plataforma. Aquí es donde el proyecto se justifica solo.

   LAS PLATAFORMAS SON ALTERNATIVAS Y NO SE SUMAN: cada línea supone que
   todo lo de hoy se vende por ahí. Y no hay cifra «al mes»: multiplicaba
   un viernes por todas las noches.

   La comisión es la estimación del local, una por plataforma: no cobran
   lo mismo. Que se pueda editar no la convierte en una factura. */
function pintarCanal() {
  const caja = $('#p-canal'), a = document.activeElement;
  const foco = a && caja.contains(a) && a.id;
  // A medio escribir no se repinta: se perdería el número.
  if (foco && a.tagName === 'INPUT' && a.value !== a.defaultValue && !P.canalGuardado) return;
  P.canalGuardado = false;

  const pedidos = P.pedidos.filter((p) => p.estado !== null);
  const vendido = Math.round(pedidos.reduce((t, p) => t + p.total, 0) * 100) / 100;
  const n = pedidos.length;

  caja.innerHTML = `
    <div class="vendido"><strong class="vendido__n">${eur(vendido)}</strong>
      <div><h2>Vendido hoy por tu web, en ${n} ${n === 1 ? 'pedido' : 'pedidos'}</h2>
        <p class="nota">${n ? 'Cuenta también lo que falta por recoger y cobrar.' : 'Todavía no ha entrado ninguno.'}</p></div></div>
    <div class="canal">
      <section class="zona"><h2>Lo que te queda, según por dónde vendas</h2>
        <div class="via"><strong>Con tu web</strong><div class="via__barra"><span class="via__queda" style="width:100%">${eur(vendido)}</span></div></div>
        ${window.Negocio.agregadores().map((x) => lineaVia(x, vendido)).join('')}
        <p class="nota">Cada línea supone que todo lo de hoy se vende por ahí. Es una estimación, no una factura.</p>
      </section>
      ${bloqueSalidas()}
    </div>`;
  const vuelve = foco && document.getElementById(foco);
  if (vuelve) vuelve.focus({ preventScroll: true });
}

function lineaVia(x, vendido) {
  const pct = window.Negocio.comision(x.id);
  const comision = Math.round(vendido * pct) / 100, queda = eur(vendido - comision), menos = '−' + eur(comision);
  /* Un trozo estrecho no da para su cifra: se escribe debajo, junto a la
     comisión, en vez de salir cortada. */
  const cabeQueda = pct <= 70, cabeMenos = pct >= 22;
  const mal = P.avisoComision === x.id;
  return `<div class="via"><strong>Con ${x.nombre}</strong>
    <div class="via__barra"><span class="via__queda" style="width:${100 - pct}%">${cabeQueda ? queda : ''}</span>
      <span class="via__menos">${cabeMenos ? menos : ''}</span></div>
    <div class="via__pie"><label for="c-${x.id}">Comisión que calculas</label>
      <input type="text" inputmode="numeric" class="precio" id="c-${x.id}" data-comision="${x.id}" value="${pct} %" autocomplete="off"
        aria-label="Comisión que calculas para ${x.nombre}, en por ciento"${mal ? ` aria-invalid="true" aria-describedby="c-mal-${x.id}"` : ''}>
      ${cabeMenos ? '' : `<span>${menos}</span>`}${cabeQueda ? '' : `<span>Te quedan ${queda}</span>`}</div>
    ${mal ? `<p class="hoja__mal" role="alert" id="c-mal-${x.id}">No se ha guardado: pon un número del 0 al 100.</p>` : ''}
  </div>`;
}

/* Cuántos se han ido a una plataforma desde la web, y por qué. Si la
   mayoría se va por falta de hueco, no es que prefieran la app: es que
   les faltó sitio en el horno, y eso se arregla en Horario. */
const POR_QUE = { 'sin-franjas': 'No quedaban huecos', cerrado: 'Estaba cerrado',
                  pausado: 'Los pedidos estaban en pausa', barrio: 'Desde «El local»' };
function bloqueSalidas() {
  const motivos = {};
  let total = 0;
  Object.entries(window.Negocio.salidas()).forEach(([clave, n]) => {
    const [app, desde] = clave.split('|');
    const m = motivos[desde] || (motivos[desde] = { n: 0, apps: [] });
    const x = window.Negocio.agregadores().find((y) => y.id === app);
    m.n += n; total += n; m.apps.push(`${n} ${x ? x.nombre : textoSeguro(app)}`);
  });
  const filas = Object.entries(motivos).sort((x, y) => y[1].n - x[1].n);
  const faltaHueco = motivos['sin-franjas'] && motivos['sin-franjas'].n * 2 > total;
  return `<section class="zona"><h2>Se fueron a una plataforma <span>${total}</span></h2>
    ${total ? filas.map(([d, m]) => `<div class="ida"><b>${m.n}</b><strong>${POR_QUE[d] || textoSeguro(d)}</strong>
        <span class="nota">${m.apps.join(', ')}</span></div>`).join('')
      + '<p class="nota">Se cuenta desde el primer día, no solo hoy.</p>'
      : '<p class="zona__nada">Nadie todavía. Aquí se cuenta quién se va a Just Eat o Uber Eats desde tu web, y por qué.</p>'}
    ${faltaHueco ? '<p class="semana__web">La mayoría se fue por falta de hueco. <a href="#horario" id="mas-horno">Dar más horno a la web</a></p>' : ''}
  </section>`;
}

function conectarCanal() {
  const caja = $('#p-canal');
  caja.addEventListener('change', (e) => {
    const id = e.target.dataset.comision;
    if (!id) return;
    const t = e.target.value.replace(/[%\s]/g, '').replace(',', '.');
    const bien = /^\d+(\.\d+)?$/.test(t) && +t <= 100;
    // Sin esta comprobación, un campo vacío se guardaba como un 0 %.
    P.avisoComision = bien ? null : id;
    if (bien) window.Negocio.fijarComision(id, t);
    P.canalGuardado = true;
    setTimeout(render, 0);   // fuera del ciclo del evento: el nodo se repinta
  });
  caja.addEventListener('click', (e) => {
    if (!e.target.closest('#mas-horno')) return;
    e.preventDefault();
    location.hash = 'horario';
    pintarVista();
    elegirEnHorario('horno');
    if (ANCHO.matches) $('#h-horno').focus({ preventScroll: true });
  });
}

/* ---------- demo ---------- */

function conectar() {
  /* LA PAUSA ES UNA SOLA. Este botón es producto —el local corta los
     pedidos web— y en la web del cliente había otro, de demo, haciendo
     lo mismo por su cuenta: podías tener la cocina en pausa y la web
     ofreciendo franjas tan tranquila. Pasa por `Demo`, que es el estado
     compartido, y la web obedece. */
  $('#c-pausa').addEventListener('click', () =>
    window.Demo.fijar({ pausado: !P.pausado }));
  const pulsa = (si) => () => { P.pulsando = si; };
  document.addEventListener('pointerdown', pulsa(true), true);
  ['pointerup', 'pointercancel'].forEach((x) => document.addEventListener(x, pulsa(false), true));
  window.addEventListener('hashchange', () => { pintarVista(); window.scrollTo(0, 0); });

  /* EL PANEL DE DEMO ES EL MISMO QUE EL DE LA WEB (13/10/2026, lo vio
     Mery saltando de una pantalla a otra). Antes había dos: dos trozos
     de HTML, dos juegos de estilos y —lo peor— dos mundos simulados.
     Movías la hora aquí y la web seguía en la suya.

     Ahora los mandos los pinta `demo.js` y el estado es uno solo. En
     la cocina no hay extras: lo que se simula es el mundo, no el
     carrito de nadie. */
  window.Demo.montar($('#demo-caja'), {
    alPintar: (d) => {
      const cambiaElReparto = d.dia !== P.dia || d.semilla !== P.semilla;
      P.dia = d.dia; P.ahora = d.ahora; P.semilla = d.semilla; P.pausado = d.pausado;
      if (cambiaElReparto) { regenerar(); }
      /* Al mover el reloj, los pedidos que NO ha tocado el pizzero se
         recolocan solos; los que sí, se quedan donde los dejó. */
      P.pedidos.forEach((p) => { if (!p.aMano) recolocar(p); });
      render();
    },
  });
}

regenerar();
pintarVista();
conectar();
conectarHorario();
conectarCanal();
// Alguien acaba de pedir en la otra pestaña: entra sin recargar.
window.addEventListener('storage', (e) => { if (e.key === window.Pedidos.LLAVE) render(); });
render();

window.Panel = { P, regenerar, estadoPorDefecto, recolocar, madurar };

})();
