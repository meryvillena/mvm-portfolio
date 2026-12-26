// Panel de ofertas del café (tablero.html). Cada oferta se lee como una frase: se toca lo que está en rosa y se cambia. Todo se guarda al momento.
const PANEL=(()=>{
let ab=null,B=null,cola=Promise.resolve(),van=0,aviso=null,borra=null,nueva='';const clave=o=>JSON.stringify([o.t,o.de,o.a,[...o.d].sort()]);
const L=()=>B||OF.lista(),VAL={hora:[10,15,20,25,30,50],pack:[50,100,150,200]},HORAS=Array.from({length:49},(_,i)=>i*30),LET=['L','M','X','J','V','S','D'];
const estado=o=>!o.on?'Apagada. No se anuncia ni se aplica':OF.vale(o,OF.momento())?'Encendida. Ahora se aplica':'Encendida. Empieza '+OF.empieza(o);
const chip=(i,c,t,n)=>`<button type="button" class="ch" data-o="cam" data-i="${i}" data-c="${c}" data-n="${n||c}" aria-expanded="${ab?.i===i&&ab.c===c}">${t}</button>`;
const frase=(o,i)=>{const s=OF.dias(o),los=/^(todos|de )/.test(s)?'':'los ',horas=o.de===0&&o.a===1440?chip(i,'h','todo el día'):o.de?`de ${chip(i,'h',OF.h(o.de),'h1')} a ${chip(i,'h',OF.h(o.a),'h2')}`:`hasta las ${chip(i,'h',OF.h(o.a))}`;
return `${chip(i,'v',OF.valor(o))} menos ${o.t==='hora'?`en ${chip(i,'g',OF.grupos(o))}`:`por ${chip(i,'g',OF.grupos(o))} y desayuno`} ${los}${chip(i,'d',s)} ${horas}`};
const bot=(i,c,v,si,t,l)=>`<button type="button" data-o="pon" data-i="${i}" data-c="${c}" data-v="${v}" aria-pressed="${si}" ${l?`aria-label="${l}"`:''}>${t}</button>`;
function editor(o,i){const c=ab.c,g=(n,h,k='')=>`<div class="op ${k}" role="group" aria-label="${n}">${h}</div>`;
if(c==='v')return g('Descuento',VAL[o.t].map(v=>bot(i,c,v,v===o.v,OF.valor({t:o.t,v}))).join(''));
if(c==='g')return g(o.t==='hora'?'En qué':'Qué bebidas',GRUPOS.slice(0,o.t==='hora'?4:3).map(v=>bot(i,c,v,o.g.includes(v),v)).join(''));
if(c==='d')return g('Días',LET.map((t,k)=>bot(i,c,k+1,o.d.includes(k+1),t,OF.DIAS[k])).join(''),'sem');
const s=(k,n,v,f)=>`<label>${n}<select data-i="${i}" data-c="${k}">${HORAS.filter(f).map(m=>`<option value="${m}" ${m===v?'selected':''}>${OF.h(m)}</option>`).join('')}</select></label>`;
return `<div class="op hs">${s('de','De',o.de,m=>m<1440)}${s('a','A',o.a,m=>m>o.de)}</div>`}
const tarjeta=(o,i)=>`<article class="ta of ${o.on?'':'off'}"><div class="oh"><h2 id="o${i}">${OF.NOMBRE[o.t]}</h2><button type="button" class="sw" role="switch" aria-checked="${o.on}" aria-labelledby="o${i}" data-o="on" data-i="${i}"></button></div><p class="oe">${!o.on&&nueva===clave(o)?'<b>Preparada desde Datos.</b> Revísala y enciéndela':estado(o)}</p><p class="fr">${frase(o,i)}</p>${ab?.i===i?editor(o,i):''}${aviso?.i===i?`<p class="er" role="alert">${aviso.t}</p>`:''}<div class="ob">${borra===i?`<span>¿Borrar esta oferta?</span><button type="button" class="bt pq" data-o="si" data-i="${i}">Borrar</button><button type="button" class="b2 pq" data-o="no" data-i="${i}">No</button>`:`<button type="button" class="en" data-o="bor" data-i="${i}">Borrar</button>${o.id?COND.boton(o,'Ver condiciones'):''}`}</div></article>`;
const html=()=>{const l=L(),hay=l.some(o=>OF.vale(o,OF.momento()));return `<div class="ofs" data-s="ofs">${aviso?.i===-1?`<p class="er" role="alert">${aviso.t}</p>`:''}${hay?'':`<p class="pi">${l.length?'Ahora no hay ninguna en marcha. Para verla en la app, pon en una el día de hoy y una hora que incluya este momento.':'No hay ofertas. Añade una y mira cómo sale en la app.'}</p>`}<div class="ol">${l.map(tarjeta).join('')}</div>${l.length<6?`<div class="on" role="group" aria-label="Añadir oferta"><span>Añadir oferta:</span><button type="button" class="b2 pq" data-o="mas" data-t="hora">Happy hour</button><button type="button" class="b2 pq" data-o="mas" data-t="pack">Pack desayuno</button></div>`:''}</div>`};
const E={coincide:'Coincide con otra oferta encendida. Cambia el día o la hora.',tope:'Seis ofertas es el máximo. Borra una para añadir otra.',red:'Sin conexión. No se ha guardado.'};
// se ve al momento y se guarda detrás, en orden. Si algo falla, vuelve lo que hay en la base de datos y se dice
function manda(f,i,n){B=n;van++;aviso=null;cola=cola.then(f).then(()=>{if(!--van){B=null;pinta()}},async e=>{van--;B=null;ab=null;await DB.sinc(true);aviso={i,t:E[e.clave]||'No se ha podido guardar. Prueba otra vez.'};pinta()})}
function cambia(i,x){const l=L().map(o=>({...o})),o=Object.assign(l[i],x),z=o.on&&OF.choca(o,l);
if(z){aviso={i,t:`Coincide con ${OF.NOMBRE[z.t]}: ${/^(todos|de )/.test(OF.dias(z))?'':'los '}${OF.dias(z)}, de ${OF.h(z.de)} a ${OF.h(z.a)}. Solo puede haber una oferta a la vez.`};return}
// las de salida no tienen identidad hasta que el café tiene su copia: el tablero la pide al abrirse
if(!o.id){aviso={i,t:E.red};return}manda(()=>DB.guardaOferta(o),i,l)}
function toca(b){const{o:a,i:q,c,v,t}=b.dataset,i=+q,o=L()[i];aviso=null;if(a!=='bor')borra=null;
if(a==='cam')ab=ab?.i===i&&ab.c===c?null:{i,c};
else if(a==='on')cambia(i,{on:!o.on});
else if(a==='pon'){if(c==='v')cambia(i,{v:+v});else{const w=c==='d'?+v:v,s=o[c].includes(w)?o[c].filter(z=>z!==w):[...o[c],w];if(s.length)cambia(i,{[c]:s});else aviso={i,t:c==='d'?'Tiene que quedar al menos un día.':'Tiene que quedar al menos uno.'}}}
else if(a==='bor')borra=i;
else if(a==='si'){const l=L().filter((_,k)=>k!==i);ab=null;manda(()=>DB.borraOferta(o.id),-1,l)}
else if(a==='mas'){const n={...OFERTAS.find(z=>z.t===t),on:false};ab=null;manda(()=>DB.guardaOferta(n),-1,[...L(),n])}}
// desde Datos: una happy hour con ese día y esas horas, apagada hasta que el café la revisa. Si ya hay una igual, se enseña esa. Devuelve cuál es
function propone(x){const l=L(),n={...OFERTAS[0],...x,on:false},i=l.findIndex(o=>clave(o)===clave(n));aviso=ab=borra=null;if(i>=0){nueva=clave(n);return i}if(l.length>5){aviso={i:-1,t:E.tope};return 0}nueva=clave(n);manda(()=>DB.guardaOferta(n),-1,[...l,n]);return l.length}
// al mover el principio, el final se mueve con él para que dure lo mismo
function hora(s){const i=+s.dataset.i,o=L()[i],v=+s.value;aviso=null;cambia(i,s.dataset.c==='a'?{a:v}:{de:v,a:v<o.a&&o.de===0?o.a:Math.min(1440,v+o.a-o.de)})}
return{html,toca,hora,propone,huella:()=>JSON.stringify([L(),L().map(estado),aviso])}})();
