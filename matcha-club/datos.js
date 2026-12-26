// Lo que la app guarda en el navegador y cómo habla con la base de datos (Supabase).
// Las pantallas leen siempre de «almacen», que tiene la última copia: así se pintan al momento. DB trae los cambios y la actualiza.

// localStorage con prefijo propio, para no mezclarse con el resto de meryvillena.com. Si el navegador lo bloquea, dura lo que dure la página
const almacen=(()=>{const X='matcha.';let s;try{s=localStorage;s.setItem(X+'x','1');s.removeItem(X+'x')}catch{const m={};s={getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}}
return new Proxy({},{get:(_,k)=>s.getItem(X+String(k))??undefined,set:(_,k,v)=>{s.setItem(X+k,v);return true},deleteProperty:(_,k)=>{s.removeItem(X+k);return true},has:(_,k)=>s.getItem(X+String(k))!==null})})();
const guardado=(k,v=null)=>{try{return JSON.parse(almacen[k]||JSON.stringify(v))}catch{return v}},anota=(k,v)=>{almacen[k]=JSON.stringify(v)};

const DB=(()=>{
const DE_SESION=['sesion','version','cuenta','ejemplo','datos','pedido','historial','saldo','movs','sellos','ofertas','carta','almacen','pausa','local','vistos','tablero','avisado','nuevo','compra'];
const olvida=()=>{DE_SESION.forEach(k=>delete almacen[k]);ponCarta([])};
ponCarta(guardado('carta',[]));
// en la wifi de casa (http) el navegador no ofrece randomUUID ni locks
const uuid=()=>{const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.replace(/^(.{8})(.{4})(.{4})(.{4})/,'$1-$2-$3-$4-')};
const turno=f=>navigator.locks?navigator.locks.request('matcha.sesion',f):f();
class Fallo extends Error{constructor(clave,estado=0){super(clave);this.clave=clave;this.estado=estado}}
async function pide(ruta,cuerpo,{token,metodo='POST'}={}){let r,d=null;
try{r=await fetch(CONFIG.url+ruta,{method:metodo,headers:{'Content-Type':'application/json',apikey:CONFIG.clave,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(cuerpo||{}),signal:AbortSignal.timeout(12000)});const t=await r.text();d=t?JSON.parse(t):null}catch{throw new Fallo('red')}
if(!r.ok)throw new Fallo(r.status>=500?'red':d?.error_code||(d?.code==='P0001'?d.message:'')||'otro',r.status);return d}
function abre(d){anota('sesion',{a:d.access_token,r:d.refresh_token,t:Date.now()+d.expires_in*1000,u:d.user.id})}
// la llave de la sesión dura una hora y se renueva sola. Si la sesión ya no existe, se vuelve a empezar
const vale=(crear,forzar)=>turno(async()=>{const s=guardado('sesion');if(s&&!forzar&&s.t-Date.now()>6e4)return s.a;
if(s)try{abre(await pide('/auth/v1/token?grant_type=refresh_token',{refresh_token:s.r}));return guardado('sesion').a}catch(e){if(e.estado<400||e.estado===429)throw e;pierde()}
if(!crear)return null;abre(await pide('/auth/v1/signup',{data:{}}));return guardado('sesion').a});
// si la sesión caduca, el nombre se queda: solo está en este navegador
function pierde(){const n=almacen.datos;olvida();if(n)almacen.datos=n}
// copia en el navegador lo que responde la base de datos. Las horas se pasan al reloj de este aparato, que puede ir adelantado o atrasado
let desfase=null;
function recibe(d){if(!d||d.version===undefined||+almacen.version>d.version)return;const x=Date.now()-d.ahora;if(desfase===null||Math.abs(x-desfase)>1500)desfase=x;
const pasa=p=>({...p,ts:p.ts+desfase,avi:p.avi?p.avi+desfase:0,falta:(p.falta||0)/100,sup:(p.sup||0)/100,dto:(p.dto||0)/100,ofe:p.ofe?{...p.ofe,x:p.ofe.x/100}:null,pasos:Object.fromEntries(Object.entries(p.pasos).map(([k,v])=>[k,v+desfase])),cancelado:!!p.pasos.cancelado,C:p.C.map(l=>({...l,u:l.u/100}))});
// el nombre del visitante no está en la base de datos: se pone aquí
const yo=(guardado('datos',{}).nombre||'').trim(),P=d.pedidos.map(p=>({...pasa(p),nom:yo||p.nom})),i=P.findIndex(p=>p.origen==='visitante');
anota('pedido',i<0?null:P[i]);anota('historial',P.filter((_,k)=>k!==i));anota('tablero',d.ejemplos.map(pasa));
if(d.tipo==='invitada')delete almacen.cuenta;else almacen.cuenta='1';if(d.tipo==='prueba'){almacen.ejemplo='1';anota('saldo',d.saldo/100);anota('movs',(d.movs||[]).map(m=>({...m,x:m.x/100,ts:m.ts+desfase})));anota('sellos',(d.sellos||[]).map(m=>({...m,ts:m.ts+desfase})))}else{delete almacen.ejemplo;delete almacen.saldo;delete almacen.movs;delete almacen.sellos}
anota('ofertas',d.ofertas||null);anota('carta',d.carta||[]);ponCarta(d.carta||[]);anota('almacen',d.almacen||{});anota('pausa',d.pausa?d.pausa+desfase:0);anota('local',d.local?{...d.local,s:d.local.s?d.local.s+desfase:0}:null);anota('minuto',d.minuto);almacen.version=d.version}
let fallos=0,ultima=Date.now();
async function llama(fn,args={},crear=true){let t,de,d;const va=()=>pide('/rest/v1/rpc/'+fn,args,{token:t});
try{t=await vale(crear);if(!t)return null;de=guardado('sesion')?.u;try{d=await va()}catch(e){if(e.estado!==401)throw e;t=await vale(crear,true);if(!t)return null;d=await va()}}catch(e){if(e.clave==='sin_sesion')pierde();if(e.clave==='red')fallos+=fn==='mi_cafe'?1:2;throw e}
fallos=0;ultima=Date.now();
if(guardado('sesion')?.u===de)recibe(d);return d}
// trae lo nuevo. Con dos fallos seguidos, o uno al cambiar algo, se da por perdida la conexión; red() dice desde cuándo
let hecho=false;
async function sinc(tablero=false){try{const v=almacen.version;await llama('mi_cafe',{p_version:v?+v:null,p_tablero:tablero},tablero);hecho=true;return true}catch{return false}}
return{llama,sinc,olvida,uuid,red:()=>fallos>1?ultima:0,listo:()=>hecho,
// hace el pedido, sin el nombre del visitante. La clave viaja con él: si se corta la conexión y se vuelve a enviar, no sale dos veces
async pedir(C,hora,forma,{resto,recarga,gratis,aqui}={}){const total=Math.round(OF.cuenta(C,hora,gratis).total*100)+(aqui?AQUI.precio(hora):0),k=JSON.stringify([C,hora,forma,resto,recarga,gratis,aqui]);let i=guardado('intento');if(!i||i.k!==k){i={k,id:uuid()};anota('intento',i)}
await llama('hacer_pedido',{p_nombre:'Visitante',p_lineas:C.map(({f,t,l,e,c})=>({f,t,l,e:e||[],c})),p_hora:hora||'',p_forma:forma,p_total:total,p_clave:i.id,...(resto?{p_resto:resto}:{}),...(recarga?{p_recarga:true}:{}),...(gratis?{p_gratis:true}:{}),...(aqui?{p_aqui:true}:{})});delete almacen.intento},
// el café: añade (sin id) o cambia una oferta, y la borra
guardaOferta:({id,...o})=>llama('guardar_oferta',{p_id:id||null,p_datos:o}),borraOferta:id=>llama('borrar_oferta',{p_id:id}),
// y cambia algo de la carta: solo se manda lo que cambia
guardaCarta:(t,k,d)=>llama('guardar_carta',{p_tipo:t,p_clave:k,p_datos:d}),
// añade un paquete de algo al almacén; con -1, lo deshace
repone:(k,n)=>llama('reponer',{p_cosa:k,p_paquetes:n}),
mueve:(id,paso,deshacer=false)=>llama('mover_pedido',{p_pedido:id,p_paso:paso,p_deshacer:deshacer}),
// deja de recibir pedidos para ahora; con 0, abre ya. Y vuelve a avisar a quien no recoge
pausa:m=>llama('pausar',{p_minutos:m}),avisa:id=>llama('avisar_pedido',{p_pedido:id}),
// lo que cuesta tomar aquí, lo normal y las franjas; y cuánto rato no hay sitio, con 0 para volver ya
guardaAqui:({n,f})=>llama('guardar_suplementos',{p_normal:n,p_franjas:f}),sinSitio:m=>llama('sin_sitio',{p_minutos:m}),
cancela:id=>llama('cancelar_pedido',{p_pedido:id}),quita:id=>llama('quitar_pedido',{p_pedido:id}),
// la cuenta de ejemplo: la base de datos prepara una copia para este visitante
ejemplo:()=>llama('entrar_ejemplo'),
// 20 € de saldo por 19 €, simulado. La clave se guarda hasta que responde: si se corta la conexión, no se compra dos veces
async compra(){almacen.compra=almacen.compra||uuid();try{await llama('comprar_creditos',{p_clave:almacen.compra});delete almacen.compra}catch(e){if(e.clave!=='red')delete almacen.compra;throw e}},
// al salir de la cuenta de ejemplo se borra su copia
async sal(){try{await llama('borrar_cuenta',{},false)}catch{}olvida()}}})();
