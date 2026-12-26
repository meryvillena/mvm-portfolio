// Panel de la carta del café (tablero.html). Una lista por grupos: el interruptor marca lo agotado y al tocar un producto se cambian su nombre y su precio. Todo se guarda al momento.
const PANELC=(()=>{
let sub='productos',ab='',B=null,cola=Promise.resolve(),van=0,aviso=null,texto=null,ver=0,nuevo=null;const pend=new Map();
const L=()=>B||guardado('carta',[]),de=(t,k)=>L().find(c=>c.t===t&&c.k===k)||{},agotado=(t,k)=>de(t,k).ag===HOY(),TOPE={producto:[50,2000],extra:[0,500]};
const num=p=>p.toFixed(2).replace('.',','),leido=v=>Math.round(parseFloat(String(v).replace(',','.').replace(/[^0-9.]/g,''))*100);
const err=id=>aviso?.id===id?`<p class="er" role="alert">${aviso.t}</p>`:'';
const inter=(t,k,n)=>`<button type="button" class="sw" role="switch" aria-checked="${!agotado(t,k)}" aria-label="Queda ${n}" data-o="ag" data-t="${t}" data-k="${k}"></button>`;
function editor(t,k,n,p){const d=`data-t="${t}" data-k="${k}"`,v=(c,x)=>texto?.id===t+k&&texto.c===c?esc(texto.v):x;
return `<div class="ce">${t==='producto'?`<label><span>Nombre</span><input type="text" maxlength="28" autocomplete="off" data-c="n" ${d} value="${v('n',n)}"></label>`:''}<div class="cl"><label for="pre">Precio</label><div class="cp2"><button type="button" data-o="me" ${d} aria-label="Bajar 10 céntimos">−</button><input id="pre" type="text" inputmode="decimal" maxlength="5" autocomplete="off" data-c="p" ${d} value="${v('p',num(p))}"><i aria-hidden="true">€</i><button type="button" data-o="ma" ${d} aria-label="Subir 10 céntimos">+</button></div></div>${t==='producto'?`<button type="button" class="en" data-o="q" ${d}>Quitar de la carta</button>`:''}</div>`}
function fila(t,k,n,p,x){const id=t+k,no=agotado(t,k);return `<div class="cf ${no||x?'off':''}"><button type="button" data-o="ed" data-t="${t}" data-k="${k}" aria-expanded="${ab===id}" aria-label="${n}, ${eu(p)}. Cambiar"><span>${n}${no?'<small>Agotado hasta mañana</small>':x?'<small>No queda ninguna leche</small>':''}</span><b class="ch">${t==='extra'?'+':''}${eu(p)}</b></button>${inter(t,k,n)}</div>${ab===id?editor(t,k,n,p):''}${err(id)}`}
// añadir: se elige una foto de las que quedan y ya viene con nombre, precio y grupo, que se pueden cambiar
const libres=()=>CARTA.filter(p=>p.nv&&!L().some(c=>c.t==='producto'&&c.k===p.f)),elige=p=>({f:p.f,n:p.s.n.join(' '),p:num(p.s.p),g:p.s.g});
const alta=()=>{const x=nuevo,b=CARTA.find(p=>p.f===x.f),d='data-t="nuevo" data-k=""';return `<div class="ofs" data-s="alta"><section class="ta of alta"><h2>Producto nuevo</h2><h3>Elige una foto</h3><div class="fos" role="group" aria-label="Foto">${libres().map(p=>`<button type="button" data-o="fo" data-k="${p.f}" aria-pressed="${p.f===x.f}" aria-label="${p.s.n.join(' ')}"><img src="imagenes/${p.f}.webp" alt=""></button>`).join('')}</div><div class="ce"><label><span>Nombre</span><input type="text" maxlength="28" autocomplete="off" data-c="n" ${d} value="${esc(x.n)}"></label><div class="cl"><label for="pre">Precio</label><div class="cp2"><button type="button" data-o="nme" aria-label="Bajar 10 céntimos">−</button><input id="pre" type="text" inputmode="decimal" maxlength="5" autocomplete="off" data-c="p" ${d} value="${esc(x.p)}"><i aria-hidden="true">€</i><button type="button" data-o="nma" aria-label="Subir 10 céntimos">+</button></div></div>${b.o?`<div class="op" role="group" aria-label="Dónde va">${GRUPOS.slice(0,3).map((g,i)=>`<button type="button" data-o="gr" data-k="${i}" aria-pressed="${i===x.g}">${g}</button>`).join('')}</div>`:''}</div><p class="oe">${b.o?`Se pide fría o caliente, con leche y extras. ${x.g===b.s.g?'':'Entra en las ofertas de '+GRUPOS[x.g]+'. '}Da sello.`:'Va en Desayuno y cuenta para el pack.'}</p>${err('nuevo')}<div class="ob"><button type="button" class="bt" data-o="crea">Añadir a la carta</button><button type="button" class="b2" data-o="deja">Cancelar</button></div></section></div>`};
// Carta tiene dos partes: los productos y el inventario
const sel=()=>`<div class="seg" role="group" aria-label="Qué parte de la carta">${[['productos','Productos'],['inventario','Inventario']].map(([k,t])=>`<button type="button" data-o="sub" data-k="${k}" aria-pressed="${k===sub}">${t}</button>`).join('')}</div>`;
const html=()=>{ponCarta(L());if(sub==='inventario')return PANELI.html(sel());if(nuevo&&!libres().some(p=>p.f===nuevo.f))nuevo=null;if(nuevo)return alta();const f=CARTA.filter(p=>p.q&&!libres().includes(p));return `<div class="ofs" data-s="ofs">${sel()}<p class="pi">Toca un producto para cambiarlo. Apaga lo que se haya acabado: vuelve solo mañana.</p>${libres().length?'<button type="button" class="nue" data-o="nue"><span>Añadir un producto</span><span aria-hidden="true">+</span></button>':''}<div class="ol">${PANELA.html()}${GRUPOS.map((g,i)=>`<section class="ta of"><h2>${g}</h2>${CARTA.filter(p=>p.g===i&&!p.q).map(p=>fila('producto',p.f,p.n.join(' '),p.p,p.x&&!agotado('producto',p.f))).join('')}</section>`).join('')}
<section class="ta of"><h2>Leches</h2><p class="oe">Toca la que se haya acabado.</p><div class="op le2" role="group" aria-label="Leches que quedan">${LECHES.map(l=>`<button type="button" data-o="ag" data-t="leche" data-k="${l}" aria-pressed="${!agotado('leche',l)}">${l}</button>`).join('')}</div>${LECHES.map(l=>err('leche'+l)).join('')}</section>
<section class="ta of"><h2>Extras</h2>${EXTRAS.map(e=>fila('extra',e[0],e[0],e[1])).join('')}</section>
${f.length?`<section class="ta of"><h2>Fuera de la carta</h2>${f.map(p=>`<div class="cf"><span>${p.n.join(' ')}</span><button type="button" class="b2 pq" data-o="vu" data-t="producto" data-k="${p.f}" aria-label="Volver a poner ${p.n.join(' ')}">Volver a poner</button></div>${err('producto'+p.f)}`).join('')}</section>`:''}</div></div>`};
// el tablero repinta solo al ver que ha cambiado la huella
const E={ultimo:'Deja al menos un producto en cada grupo.',cambio:'Ese cambio no vale. Revisa el nombre y el precio.',red:'Sin conexión. No se ha guardado.'};
// se ve al momento y se guarda detrás, en orden. Si se toca varias veces seguidas, se manda una sola vez. Si algo falla, vuelve lo que hay en la base de datos y se dice
function lanza(id){const e=pend.get(id);if(!e)return;clearTimeout(e.r);pend.delete(id);cola=cola.then(()=>DB.guardaCarta(e.t,e.k,e.d)).then(()=>{if(!--van)B=null},async x=>{if(!--van)B=null;await DB.sinc(true);if(!van)B=null;aviso={id,t:E[x.clave]||'No se ha podido guardar. Prueba otra vez.'}})}
function cambia(t,k,d,espera=0){const id=t+k,l=L().map(c=>({...c}));let c=l.find(x=>x.t===t&&x.k===k);if(!c){c={t,k,n:null,p:null,g:null,q:t==='producto'&&!!CARTA.find(p=>p.f===k).nv,ag:null};l.push(c)}Object.assign(c,d,'ag'in d?{ag:d.ag?HOY():null}:{});B=l;
let e=pend.get(id);if(e){clearTimeout(e.r);Object.assign(e.d,d)}else{e={t,k,d:{...d}};pend.set(id,e);van++}e.r=setTimeout(()=>lanza(id),espera)}
addEventListener('pagehide',()=>[...pend.keys()].forEach(lanza));
const precioDe=(t,k)=>Math.round((t==='extra'?EXTRAS.find(e=>e[0]===k)[1]:CARTA.find(p=>p.f===k).p)*100);
const fuera=t=>`El precio tiene que estar entre ${eu(TOPE[t][0]/100)} y ${eu(TOPE[t][1]/100)}.`,CORTO='El nombre necesita al menos dos letras.',limpio=v=>v.replace(/[<>&"]/g,'').replace(/\s+/g,' ').trim();
function precio(t,k,v,espera){const [a,b]=TOPE[t];if(!(v>=a&&v<=b)){aviso={id:t+k,t:fuera(t)};return}if(v!==precioDe(t,k))cambia(t,k,{p:v},espera)}
function toca(b){const{o,t,k}=b.dataset,id=t+k;if(o==='sub'){sub=k;aviso=null;PANELI.entra();return}if(sub==='inventario'){PANELI.toca(b);return}aviso=null;ponCarta(L());
if(o==='nue')nuevo=elige(libres()[0]);
else if(o==='deja')nuevo=null;
else if(o==='fo')nuevo=elige(CARTA.find(p=>p.f===k));
else if(o==='gr')nuevo.g=+k;
else if(o==='nme'||o==='nma'){const p=leido(nuevo.p)||0;nuevo.p=num(Math.max(50,Math.min(2000,p+(o==='nma'?10:-10)))/100)}
else if(o==='crea'){const n=limpio(nuevo.n),p=leido(nuevo.p),f=nuevo.f;if(n.length<2)aviso={id:'nuevo',t:CORTO};else if(!(p>=50&&p<=2000))aviso={id:'nuevo',t:fuera('producto')};
else{cambia('producto',f,{n,p,q:false,...(CARTA.find(x=>x.f===f).o?{g:GRUPOS[nuevo.g]}:{})});nuevo=null;ab='';setTimeout(()=>document.querySelector(`.cf [data-k="${f}"]`)?.closest('.cf').scrollIntoView({block:'center'}))}}
else if(o==='ed'){ab=ab===id?'':id;texto=null}
else if(o==='ag')cambia(t,k,{ag:!agotado(t,k)});
else if(o==='me'||o==='ma'){texto=null;const[a,z]=TOPE[t],p=precioDe(t,k);precio(t,k,Math.max(a,Math.min(z,o==='ma'?Math.floor(p/10+1)*10:Math.ceil(p/10-1)*10)),500)}
else if(o==='q'){const p=CARTA.find(x=>x.f===k);if(CARTA.filter(x=>x.g===p.g&&!x.q).length<2)aviso={id,t:E.ultimo};else{ab='';cambia(t,k,{q:true})}}
else if(o==='vu')cambia(t,k,{q:false})}
// lo que se está escribiendo se recuerda: el tablero puede repintarse a medias
const escribe=i=>{if(i.dataset.t==='nuevo')nuevo[i.dataset.c]=i.value;else texto={id:i.dataset.t+i.dataset.k,c:i.dataset.c,v:i.value}};
function deja(i){const{t,k,c}=i.dataset;if(t==='nuevo')return;texto=null;aviso=null;ver++;ponCarta(L());
if(c==='p'){precio(t,k,leido(i.value));return}
const n=limpio(i.value);if(n.length<2)aviso={id:t+k,t:CORTO};else if(n!==CARTA.find(p=>p.f===k).n.join(' '))cambia(t,k,{n})}
return{html,toca,escribe,deja,agotado,ver(k){sub=k},agota:(X,v)=>X.forEach(([t,k])=>{if(agotado(t,k)!==v)cambia(t,k,{ag:v})}),fallo:()=>aviso?.t||'',calla(){aviso=null},huella:()=>JSON.stringify([L(),HOY(),aviso,ver,sub])+(sub==='inventario'?PANELI.huella():PANELA.huella())}})();
