// Panel de la carta del café (tablero.html). Una lista por grupos: el interruptor marca lo agotado y al tocar un producto se cambian su nombre y su precio. Todo se guarda al momento.
const PANELC=(()=>{
let ab='',B=null,cola=Promise.resolve(),van=0,aviso=null,texto=null,ver=0;const pend=new Map();
const L=()=>B||guardado('carta',[]),de=(t,k)=>L().find(c=>c.t===t&&c.k===k)||{},agotado=(t,k)=>de(t,k).ag===HOY(),TOPE={producto:[50,2000],extra:[0,500]};
const num=p=>p.toFixed(2).replace('.',','),leido=v=>Math.round(parseFloat(String(v).replace(',','.').replace(/[^0-9.]/g,''))*100);
const err=id=>aviso?.id===id?`<p class="er" role="alert">${aviso.t}</p>`:'';
const inter=(t,k,n)=>`<button type="button" class="sw" role="switch" aria-checked="${!agotado(t,k)}" aria-label="Queda ${n}" data-o="ag" data-t="${t}" data-k="${k}"></button>`;
function editor(t,k,n,p){const d=`data-t="${t}" data-k="${k}"`,v=(c,x)=>texto?.id===t+k&&texto.c===c?esc(texto.v):x;
return `<div class="ce">${t==='producto'?`<label><span>Nombre</span><input type="text" maxlength="28" autocomplete="off" data-c="n" ${d} value="${v('n',n)}"></label>`:''}<div class="cl"><label for="pre">Precio</label><div class="cp2"><button type="button" data-o="me" ${d} aria-label="Bajar 10 céntimos">−</button><input id="pre" type="text" inputmode="decimal" maxlength="5" autocomplete="off" data-c="p" ${d} value="${v('p',num(p))}"><i aria-hidden="true">€</i><button type="button" data-o="ma" ${d} aria-label="Subir 10 céntimos">+</button></div></div>${t==='producto'?`<button type="button" class="en" data-o="q" ${d}>Quitar de la carta</button>`:''}</div>`}
function fila(t,k,n,p,x){const id=t+k,no=agotado(t,k);return `<div class="cf ${no||x?'off':''}"><button type="button" data-o="ed" data-t="${t}" data-k="${k}" aria-expanded="${ab===id}" aria-label="${n}, ${eu(p)}. Cambiar"><span>${n}${no?'<small>Agotado hasta mañana</small>':x?'<small>No queda ninguna leche</small>':''}</span><b class="ch">${t==='extra'?'+':''}${eu(p)}</b></button>${inter(t,k,n)}</div>${ab===id?editor(t,k,n,p):''}${err(id)}`}
const html=()=>{ponCarta(L());const f=CARTA.filter(p=>p.q);return `<div class="ofs" data-s="ofs"><p class="pi">Toca un producto para cambiarlo. Apaga lo que se haya acabado: vuelve solo mañana.</p><div class="ol">${GRUPOS.map((g,i)=>`<section class="ta of"><h2>${g}</h2>${CARTA.filter(p=>p.g===i&&!p.q).map(p=>fila('producto',p.f,p.n.join(' '),p.p,p.x&&!agotado('producto',p.f))).join('')}</section>`).join('')}
<section class="ta of"><h2>Leches</h2><p class="oe">Toca la que se haya acabado.</p><div class="op le2" role="group" aria-label="Leches que quedan">${LECHES.map(l=>`<button type="button" data-o="ag" data-t="leche" data-k="${l}" aria-pressed="${!agotado('leche',l)}">${l}</button>`).join('')}</div>${LECHES.map(l=>err('leche'+l)).join('')}</section>
<section class="ta of"><h2>Extras</h2>${EXTRAS.map(e=>fila('extra',e[0],e[0],e[1])).join('')}</section>
${f.length?`<section class="ta of"><h2>Fuera de la carta</h2>${f.map(p=>`<div class="cf"><span>${p.n.join(' ')}</span><button type="button" class="b2 pq" data-o="vu" data-t="producto" data-k="${p.f}" aria-label="Volver a poner ${p.n.join(' ')}">Volver a poner</button></div>${err('producto'+p.f)}`).join('')}</section>`:''}</div></div>`};
// el tablero repinta solo al ver que ha cambiado la huella
const E={ultimo:'Deja al menos un producto en cada grupo.',cambio:'Ese cambio no vale. Revisa el nombre y el precio.',red:'Sin conexión. No se ha guardado.'};
// se ve al momento y se guarda detrás, en orden. Si se toca varias veces seguidas, se manda una sola vez. Si algo falla, vuelve lo que hay en la base de datos y se dice
function lanza(id){const e=pend.get(id);if(!e)return;clearTimeout(e.r);pend.delete(id);cola=cola.then(()=>DB.guardaCarta(e.t,e.k,e.d)).then(()=>{if(!--van)B=null},async x=>{if(!--van)B=null;await DB.sinc(true);if(!van)B=null;aviso={id,t:E[x.clave]||'No se ha podido guardar. Prueba otra vez.'}})}
function cambia(t,k,d,espera=0){const id=t+k,l=L().map(c=>({...c}));let c=l.find(x=>x.t===t&&x.k===k);if(!c){c={t,k,n:null,p:null,q:false,ag:null};l.push(c)}Object.assign(c,d,'ag'in d?{ag:d.ag?HOY():null}:{});B=l;
let e=pend.get(id);if(e){clearTimeout(e.r);Object.assign(e.d,d)}else{e={t,k,d:{...d}};pend.set(id,e);van++}e.r=setTimeout(()=>lanza(id),espera)}
addEventListener('pagehide',()=>[...pend.keys()].forEach(lanza));
const precioDe=(t,k)=>Math.round((t==='extra'?EXTRAS.find(e=>e[0]===k)[1]:CARTA.find(p=>p.f===k).p)*100);
function precio(t,k,v,espera){const [a,b]=TOPE[t];if(!(v>=a&&v<=b)){aviso={id:t+k,t:`El precio tiene que estar entre ${eu(a/100)} y ${eu(b/100)}.`};return}if(v!==precioDe(t,k))cambia(t,k,{p:v},espera)}
function toca(b){const{o,t,k}=b.dataset,id=t+k;aviso=null;ponCarta(L());
if(o==='ed'){ab=ab===id?'':id;texto=null}
else if(o==='ag')cambia(t,k,{ag:!agotado(t,k)});
else if(o==='me'||o==='ma'){texto=null;const[a,z]=TOPE[t],p=precioDe(t,k);precio(t,k,Math.max(a,Math.min(z,o==='ma'?Math.floor(p/10+1)*10:Math.ceil(p/10-1)*10)),500)}
else if(o==='q'){const p=CARTA.find(x=>x.f===k);if(CARTA.filter(x=>x.g===p.g&&!x.q).length<2)aviso={id,t:E.ultimo};else{ab='';cambia(t,k,{q:true})}}
else if(o==='vu')cambia(t,k,{q:false})}
// lo que se está escribiendo se recuerda: el tablero puede repintarse a medias
const escribe=i=>{texto={id:i.dataset.t+i.dataset.k,c:i.dataset.c,v:i.value}};
function deja(i){const{t,k,c}=i.dataset;texto=null;aviso=null;ver++;ponCarta(L());
if(c==='p'){precio(t,k,leido(i.value));return}
const n=i.value.replace(/[<>&"]/g,'').replace(/\s+/g,' ').trim();if(n.length<2)aviso={id:t+k,t:'El nombre necesita al menos dos letras.'};else if(n!==CARTA.find(p=>p.f===k).n.join(' '))cambia(t,k,{n})}
return{html,toca,escribe,deja,huella:()=>JSON.stringify([L(),HOY(),aviso,ver])}})();
