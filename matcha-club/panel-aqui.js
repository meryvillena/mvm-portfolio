// Lo que cuesta tomar aquí, en la pestaña Carta del panel (tablero.html). Se lee como una frase, igual que las ofertas: se toca lo que está en rosa y se cambia. Todo se guarda al momento.
const PANELA=(()=>{
let ab=null,B=null,cola=Promise.resolve(),van=0,aviso=null;
const L=()=>B||AQUI.local(),VAL=[0,25,50,75,100,150,200],HORAS=Array.from({length:49},(_,i)=>i*30),LET=['L','M','X','J','V','S','D'],pone=v=>v?OF.dinero(v):'Gratis';
const estado=l=>{const s=AQUI.lleno(),v=AQUI.precio('',l);return s?`Ahora no hay sitio, hasta las ${MC.reloj(s)}`:v?`Ahora cuesta ${OF.dinero(v)}`:'Ahora es gratis'};
// i: la franja; -1, lo normal
const chip=(i,c,t,n)=>`<button type="button" class="ch" data-o="cam" data-i="${i}" data-c="${c}" data-n="${n||c}" aria-expanded="${ab?.i===i&&ab.c===c}">${t}</button>`;
const frase=(o,i)=>{const s=OF.dias(o),los=/^(todos|de )/.test(s)?'':'los ';return `${chip(i,'v',pone(o.v))} ${los}${chip(i,'d',s)} ${o.de===0&&o.a===1440?chip(i,'h','todo el día'):`<span class="ju">de ${chip(i,'h',OF.h(o.de),'h1')}</span> <span class="ju">a ${chip(i,'h',OF.h(o.a),'h2')}</span>`}`};
function editor(o,i){if(ab?.i!==i)return '';const c=ab.c,bot=(v,si,t,l)=>`<button type="button" data-o="pon" data-i="${i}" data-c="${c}" data-v="${v}" aria-pressed="${si}" ${l?`aria-label="${l}"`:''}>${t}</button>`;
if(c==='v')return `<div class="op" role="group" aria-label="Cuánto cuesta">${VAL.map(v=>bot(v,v===o.v,pone(v))).join('')}</div>`;
if(c==='d')return `<div class="op sem" role="group" aria-label="Días">${LET.map((t,k)=>bot(k+1,o.d.includes(k+1),t,OF.DIAS[k])).join('')}</div>`;
const s=(k,n,v,f)=>`<label>${n}<select data-i="${i}" data-c="${k}">${HORAS.filter(f).map(m=>`<option value="${m}" ${m===v?'selected':''}>${OF.h(m)}</option>`).join('')}</select></label>`;
return `<div class="op hs">${s('de','De',o.de,m=>m<1440)}${s('a','A',o.a,m=>m>o.de)}</div>`}
const error=i=>aviso?.i===i?`<p class="er" role="alert">${aviso.t}</p>`:'';
const html=()=>{const l=L();return `<section class="ta of" id="taq"><h2>Tomar aquí</h2><p class="oe">${estado(l)}</p><p class="fr">Lo normal es ${chip(-1,'v',l.n?pone(l.n):'gratis')}</p>${editor({v:l.n},-1)}${error(-1)}${l.f.map((o,i)=>`<div class="fj"><p class="fr">${frase(o,i)}</p>${editor(o,i)}${error(i)}<button type="button" class="en" data-o="bor" data-i="${i}" aria-label="Borrar: ${pone(o.v)}, ${OF.dias(o)}">Borrar</button></div>`).join('')}${l.f.length<6?'<button type="button" class="b2 pq mas" data-o="mas">Añadir horas</button>':''}</section>`};
const E={coincide:'Coincide con otras horas. Cambia el día o la hora.',red:'Sin conexión. No se ha guardado.'};
// se ve al momento y se guarda detrás, en orden. Si algo falla, vuelve lo que hay en la base de datos y se dice
function manda(i,l){B=l;van++;aviso=null;cola=cola.then(()=>DB.guardaAqui(l)).then(()=>{if(!--van){B=null;pinta()}},async e=>{van--;B=null;ab=null;await DB.sinc(true);aviso={i:-1,t:E[e.clave]||'No se ha podido guardar. Prueba otra vez.'};pinta()})}
const copia=()=>{const l=L();return{...l,f:l.f.map(o=>({...o}))}},choca=(o,F)=>F.find(z=>z!==o&&z.d.some(d=>o.d.includes(d))&&z.de<o.a&&o.de<z.a);
function cambia(i,x){const l=copia();if(i<0){l.n=x.v;manda(i,l);return}const o=Object.assign(l.f[i],x),z=choca(o,l.f);
if(z){aviso={i,t:`Coincide con otras horas: ${/^(todos|de )/.test(OF.dias(z))?'':'los '}${OF.dias(z)}, de ${OF.h(z.de)} a ${OF.h(z.a)}.`};return}manda(i,l)}
// una franja nueva sale en un hueco libre, de cuatro horas, y con los días a la vista para elegirlos
function hueco(F){for(const d of [2,3,4,5,7,1,6])for(const de of [960,600,480,1200,0]){const o={v:0,d:[d],de,a:Math.min(1440,de+240)};if(!choca(o,F))return o}return null}
function toca(b){const{o:a,i:q,c,v}=b.dataset,i=+q;aviso=null;
if(a==='cam')ab=ab?.i===i&&ab.c===c?null:{i,c};
else if(a==='pon'){if(c==='v')cambia(i,{v:+v});else{const d=L().f[i].d,s=d.includes(+v)?d.filter(z=>z!==+v):[...d,+v].sort();if(s.length)cambia(i,{d:s});else aviso={i,t:'Tiene que quedar al menos un día.'}}}
else if(a==='bor'){const l=copia();l.f.splice(i,1);ab=null;manda(-1,l)}
else if(a==='mas'){const l=copia(),o=hueco(l.f);if(!o){aviso={i:-1,t:'No quedan horas libres. Borra o acorta alguna.'};return}l.f.push(o);ab={i:l.f.length-1,c:'d'};manda(-1,l)}}
// desde Datos: abre el precio de las horas de ese día. Si no tiene, le pone unas con el precio normal, así nada cambia hasta que se toca
function dia(d){const F=L().f;aviso=null;let i=F.findIndex(o=>o.d.includes(d));if(i<0&&F.length<6){const l=copia();i=l.f.push({v:l.n,d:[d],de:600,a:840})-1;manda(-1,l)}ab={i,c:'v'}}
// al mover el principio, el final se mueve con él para que dure lo mismo
function hora(s){const i=+s.dataset.i,o=L().f[i],v=+s.value;aviso=null;cambia(i,s.dataset.c==='a'?{a:v}:{de:v,a:Math.min(1440,v+o.a-o.de)})}
return{html,toca,hora,dia,huella:()=>JSON.stringify([L().n,L().f,estado(L()),aviso])}})();
