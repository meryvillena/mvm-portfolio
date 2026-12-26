// Las condiciones de las promociones. Las de cada una se escriben solas con lo que el café pone en su panel; las generales, GENERALES, valen para todas y salen en condiciones.html.
// Cualquier botón con data-cond abre las de su oferta en una ventana
const COND=(()=>{
const GENERALES=[['Cuenta la hora de recogida,','no la hora a la que pides.'],['Una promoción cada vez.','No se suman entre sí.'],['Se puede combinar con la bebida gratis,','que ya no lleva más descuento. También puedes pagar con créditos.'],['El suplemento por tomar aquí se paga siempre.','No baja con las promociones ni con la bebida gratis.'],['El descuento se ve antes de pagar.','Si cambias la hora de recogida y ya no hay promoción, te avisamos.'],['Si cancelas,','te devolvemos lo que pagaste.'],['El café puede cambiar o retirar una promoción.','Los pedidos ya hechos no cambian.'],['Es un café ficticio.','No se cobra nada.']];
const may=s=>s[0].toUpperCase()+s.slice(1),y=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a[a.length-1];
const que=o=>{if(o.t==='pack')return `${OF.valor(o)} menos por cada bebida con algo de desayuno. ${o.g.length===3?'Vale cualquier bebida':'Valen las bebidas de '+y(GRUPOS.filter(g=>o.g.includes(g)))}.`;
if(o.g.length===4)return `${OF.valor(o)} menos en toda la carta, extras incluidos.`;
return `${OF.valor(o)} menos en ${y(GRUPOS.filter(g=>o.g.includes(g)))}${o.g.some(g=>g!=='Desayuno')?', extras incluidos':''}.`};
const cuando=o=>may(OF.dias(o))+(o.de===0&&o.a===1440?', a cualquier hora.':`, con recogida ${o.de?'desde las '+OF.h(o.de)+(o.a<1440?' y ':''):''}${o.a<1440?'antes de las '+OF.h(o.a):''}.`);
const cual=o=>o.id||o.t,busca=k=>OF.lista().find(o=>cual(o)===k);
let d;function abre(o){if(!d){d=document.createElement('dialog');d.className='cond';d.setAttribute('aria-labelledby','cot');document.body.append(d);d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-cierra]'))d.close()})}
const ini=/(^|\/)(index\.html)?$/.test(location.pathname),panel=/tablero/.test(location.pathname),f=o.t==='hora'?primero(GRUPOS.findIndex(g=>o.g.includes(g))):primero(0,'matcha-latte');
d.innerHTML=`<h2 id="cot" tabindex="-1" autofocus>${OF.NOMBRE[o.t]}</h2><p><b>${que(o)}</b></p><p>${cuando(o)}</p>${panel?'<p>Así lo lee el cliente. Se escribe solo con lo que pones en la oferta.</p>':'<a class="cog" href="condiciones.html">Condiciones de todas las promociones</a>'}${ini?`<a class="bt" href="ficha.html#${f}">Ver en la carta</a><button type="button" class="b2" data-cierra>Cerrar</button>`:'<button type="button" class="bt" data-cierra>Entendido</button>'}`;d.showModal()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cond]'),o=b&&busca(b.dataset.cond);if(o)abre(o)});
const boton=(o,t='Condiciones')=>`<button type="button" class="con" data-cond="${cual(o)}">${t}</button>`;
return{GENERALES,que,cuando,cual,boton}})();
