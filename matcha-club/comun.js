// Compartido por las pantallas del cliente y el tablero del café: en qué paso va el pedido, la barra de la demo, la cápsula y el aviso de «listo».
// Los datos vienen de datos.js, que los trae de la base de datos. Aquí solo se calcula con las horas de cada paso: por eso el pedido avanza solo.
const eu=x=>x.toFixed(2).replace('.',',')+' €',esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// lata plana: se ve mientras carga la que tiene volumen (lata3d.js) y cuando el navegador no puede con ella
const lata=(f,n,o=.5,t="")=>`<svg viewBox="584 351.600 342.400 762.300" aria-hidden="true"><defs><clipPath id="c${n}"><path d="M617 402C617 374 682 358 755 358C828 358 893 374 893 402C893 412 892 420 889 429C897 452 917 464 917.500 502L914 1030C913 1060 886 1074 868 1090C845 1104 800 1109 755 1109C710 1109 665 1104 642 1090C625 1074 598 1060 597 1030L592.500 502C593 464 613 452 621 429C618 420 617 412 617 402Z"/></clipPath><linearGradient id="g${n}"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".2" stop-color="#fff" stop-opacity=".12"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs><image href="imagenes/${f}.webp" x="584" y="351.600" width="342.400" height="762.300" preserveAspectRatio="none"/><g clip-path="url(#c${n})"><g class="fr" transform="translate(756 0)"><path d="M-68 447Q0 453 68 447V1120H-68Z" fill="#F590BE" fill-opacity="${o}"/><text transform="translate(28 1020) rotate(-90)" font-family="Familjen Grotesk" font-weight="700" letter-spacing="-.04em" font-size="79" fill="#0A4924">${t?esc(t):"The Matcha Club"}</text></g><rect x="585" y="452" width="340" height="600" fill="url(#g${n})" opacity=".5"/></g></svg>`;
// Va envuelto para no chocar con los nombres de cada página: se usa como MC.repite(), MC.paso()…
const MC=(()=>{
const PASOS=['recibido','preparando','listo','entregado'],DESHACER=5000,DENTRO=self!==top,ZONA='Europe/Madrid';
// horas de Madrid, entre quien entre
const reloj=t=>new Date(t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:ZONA}),dia=t=>new Date(t).toLocaleDateString('sv-SE',{timeZone:ZONA});
// cada paso tiene la hora en que empieza; los que faltan, la prevista
const pasoDe=p=>!p?'':p.cancelado?'cancelado':PASOS.filter(x=>p.pasos[x]<=Date.now()).pop()||'recibido';
// vuelta al portfolio, a la versión en inglés si se llegó desde ella; «#volver» recupera las ventanas que había abiertas
const PORTFOLIO=(()=>{let en='';try{if(/^https:\/\/(www\.)?meryvillena\.com\/en\//.test(document.referrer))sessionStorage.setItem('matcha.en','1');en=sessionStorage.getItem('matcha.en')?'en/':''}catch{}return 'https://meryvillena.com/'+en+'#volver'})();
// en el café, «listo» sale al pulsarlo; al cliente le llega cuando pasan los segundos de «Deshacer»
const pasoCafe=p=>pasoDe(p)==='preparando'&&p.marcado?'listo':pasoDe(p);
const avance=(p,a,b)=>Math.max(0,Math.min(1,(Date.now()-p.pasos[a])/(p.pasos[b]-p.pasos[a])));
const minutos=p=>Math.max(1,Math.ceil((p.pasos.listo-Date.now())/guardado('minuto',8000)));
const reciente=()=>{const p=guardado('pedido');return p&&(enMarcha(p)||dia(p.ts)===dia(Date.now()))?p:null};
// solo hay perfil dentro de la cuenta: sin registro se pide y nada más
const conPerfil=()=>!!almacen.cuenta,nombre=()=>(guardado('datos',{}).nombre||'').trim()||(guardado('pedido')||{}).nom||'';
const enMarcha=p=>['recibido','preparando','listo'].includes(pasoDe(p));
// lo que cuesta un pedido, con la bebida gratis y la oferta ya descontadas y lo de tomar aquí
const suma=p=>Math.round((p.C.reduce((a,x)=>a+x.u*x.c,0)-(p.dto||0)-(p.ofe?.x||0)+(p.sup||0))*100)/100;
// sellos: con GRATIS, la siguiente bebida es gratis. Los de un pedido en marcha cuentan cuando se entrega
const GRATIS=9,movSellos=()=>guardado('sellos',[]).filter(m=>m.ts<=Date.now()),sellos=()=>Math.max(0,movSellos().reduce((a,m)=>a+m.x,0));
// lo que se paga en la barra: todo, o lo que faltó si los créditos no llegaron
const enBarra=p=>p.forma==='barra'?suma(p):p.resto==='barra'?p.falta:0;
// en pausa: hasta cuándo no entran pedidos para ahora; 0 si entran
const pausa=()=>{const t=guardado('pausa',0);return t>Date.now()?t:0};
// el aviso de «listo» sale una vez, y otra si el café vuelve a avisar
const toque=p=>p.id+(p.avi?'+':''),recoge=p=>p.avi?'Te sigue esperando en la barra':'Recógelo en la barra';
const faltan=p=>p.hora?'a las '+p.hora:minutos(p)+' min';
// repetir: suma el pedido a lo que ya haya en el carrito, sin perder nada y con el precio de hoy
function repite(C){const c=guardado('carro',[]),k=x=>[x.f,x.t,x.l,...[...(x.e||[])].sort()].join('|');if(!c.length)almacen.hora=almacen.aqui='';for(const z of C){const x={...z,u:precio(z)};if(!x.u)continue;const y=c.find(q=>k(q)===k(x));if(y)y.c=Math.min(9,y.c+x.c);else c.push({...x})}anota('carro',c);location.href='carrito.html'}
// cápsula: en la ficha y la lista ocupa el sitio del nombre; en el inicio va debajo de la barra y en el perfil, donde dice la página
(()=>{const pag=location.pathname.split('/').pop()||'index.html',CAP=['index.html','ficha.html','lista.html'];
if(DENTRO)document.head.insertAdjacentHTML('beforeend','<style>aside,main>h1,main>p{display:none!important}body,main{padding:0!important}.r section{max-width:none!important}.m{height:calc(100*var(--dv))!important;max-width:none!important;border:0!important;border-radius:0!important}</style>');
// barra de la demo: fija arriba y con estilo propio, para que no parezca parte del café. Lleva al negocio por dentro y vuelve a la pantalla de la que se venía; desde el negocio, abre «Cómo funciona por dentro». Estilos: componentes.css
// en el móvil solo sale en el inicio, en «Tu pedido» y en el negocio; en lo demás deja sitio al producto y el enlace va en el menú
let textoDemo=()=>{};const SIN_BARRA=!['index.html','pedido.html','tablero.html','por-dentro.html'].includes(pag);
if(!DENTRO){const tab=pag==='tablero.html',pre=pag==='por-dentro.html',viene=/^[a-z]+\.html(#[a-z-]+)?$/.test(almacen.lado||'')&&!almacen.lado.startsWith('tablero')?almacen.lado:reciente()?'pedido.html':'index.html';
document.body.insertAdjacentHTML('afterbegin',`<aside class="demo${SIN_BARRA?' oc':''}" aria-label="Demo"><b>DEMO</b><span class="dc"></span><span class="dl"></span>${tab?'<a class="cm" href="por-dentro.html">Cómo funciona<span class="dl">&nbsp;por dentro</span></a>':''}<a href="${tab?viene:'tablero.html'}">${tab?'Volver al cliente':pre?'Volver al negocio':'Ver el negocio por dentro'}</a></aside>`);
const b=document.body.firstElementChild;if(!tab&&!pre)b.querySelector('a').addEventListener('click',()=>{almacen.lado=pag+location.hash});
textoDemo=()=>{const mp=pre&&reciente(),[co,lg]=pre?(mp&&!mp.cancelado?['Con tu pedido '+mp.num,`Cómo está construida la app, con tu pedido ${mp.num} como ejemplo.`]:['Con un pedido de ejemplo','Cómo está construida la app, con un pedido de ejemplo.']):tab?['Vista del negocio','Así recibe y prepara los pedidos el negocio.']:pag==='pedido.html'&&enMarcha(guardado('pedido'))?['Tu pedido, por dentro','Tu pedido ya ha llegado al negocio. Mira cómo lo reciben.']:['Vista del cliente','Estás viendo la app como cliente.'],c=b.querySelector(".dc");if(c.textContent!==co){c.textContent=co;b.querySelector(":scope>.dl").textContent=lg}};textoDemo()}
// trae lo nuevo al abrir, al volver a la página y, con un pedido en marcha o en el tablero, cada pocos segundos. Tras diez minutos sin tocar nada, más despacio
(()=>{const tab=pag==='tablero.html';let va=false,sig=0,toque=Date.now();['pointerdown','keydown'].forEach(e=>addEventListener(e,()=>{toque=Date.now()},true));
const trae=async()=>{if(va)return;va=true;await DB.sinc(tab);va=false;const ms=Date.now()-toque>6e5?15e3:2500;sig=tab||enMarcha(guardado('pedido'))||DB.red()?Date.now()+ms:Infinity};
setInterval(()=>{if(sig===Infinity&&enMarcha(guardado('pedido')))sig=0;if(!document.hidden&&Date.now()>=sig)trae()},500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sig=0})})();
// al cambiar de lado, una lata cruza rodando sobre un telón chicle, que se recoge en la pantalla nueva. La barra de la demo no se tapa
(()=>{if(DENTRO)return;const quieto=matchMedia('(prefers-reduced-motion:reduce)'),CUR='cubic-bezier(.65,0,.25,1)';
// estilos: componentes.css
// el telón sale del botón de la barra o, si no está a la vista, del menú
const centro=x=>{const r=[x,document.querySelector('.rayas')].map(y=>y?.getBoundingClientRect()).find(y=>y?.width);return r?`${r.left+r.width/2}px 0px`:'50% 50%'},telon=()=>{const t=document.createElement('div');t.className='tel';t.setAttribute('aria-hidden','true');t.innerHTML=lata('matcha-latte','tel');document.body.append(t);return t};
const rueda=(t,de,a,easing,duration)=>t.firstChild.animate([{transform:`translateX(${de*75}vw) rotate(${de*300}deg)`},{transform:`translateX(${a*75}vw) rotate(${a*300}deg)`}],{duration,easing,fill:'both'});
let sale=false;document.addEventListener('click',e=>{const a=e.target.closest('.demo a,.menu .ne');if(!a||quieto.matches||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();if(sale)return;sale=true;
// si la lata de la llegada aún está cruzando, se cambia sin esperar
if(document.querySelector('.tel')){location.href=a.href;return}
const s=a.className!=='cm'&&['tablero.html','por-dentro.html'].includes(pag)?-1:1,t=telon(),d=centro(a);t.animate([{clipPath:`circle(0 at ${d})`},{clipPath:`circle(150% at ${d})`}],{duration:420,easing:CUR,fill:'both'});rueda(t,-s,0,'cubic-bezier(.2,.7,.3,1)',520);
almacen.cambio=JSON.stringify([s,Date.now()]);setTimeout(()=>{location.href=a.href},530)});
const [s,h]=guardado('cambio',[0,0]);if(Date.now()-h<5000&&!quieto.matches){const t=telon();document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{delete almacen.cambio;const d=centro(document.querySelector('.demo a:last-child'));rueda(t,0,s,'cubic-bezier(.6,0,.9,.5)',460);t.animate([{clipPath:`circle(150% at ${d})`},{clipPath:`circle(0 at ${d})`}],{duration:480,delay:120,easing:CUR,fill:'both'}).finished.finally(()=>t.remove())},60))}else delete almacen.cambio;
addEventListener('pageshow',e=>{sale=false;if(e.persisted)document.querySelectorAll('.tel').forEach(t=>t.remove())})})();
if(pag==='tablero.html'||pag==='por-dentro.html')return;
setInterval(textoDemo,500);
if(pag==='pedido.html')return;
// menú: en el inicio, la carta y «Quiénes somos»; además, «Entrar» o, con la cuenta abierta, tu nombre
if(['index.html','ficha.html','lista.html','club.html'].includes(pag)){// estilos: componentes.css
document.addEventListener('DOMContentLoaded',()=>{const top=document.querySelector('.m .top,.mo .top,.top');if(!top)return;
const carta=pag==='lista.html'?'lista.html':'ficha.html';
top.insertAdjacentHTML('beforeend','<button type="button" class="rayas" popovertarget="menu" aria-label="Menú"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg></button>');
document.body.insertAdjacentHTML('beforeend','<nav class="menu hoja" id="menu" popover aria-label="Menú"></nav>');
const b=top.querySelector('.rayas'),n=document.getElementById('menu');
const sitio=()=>{const r=b.getBoundingClientRect();n.style.top=r.bottom+6+'px';n.style.right=Math.max(10,document.documentElement.clientWidth-r.right)+'px'};
n.addEventListener('beforetoggle',e=>{if(e.newState!=='open')return;const si=conPerfil();
n.innerHTML=[['index.html','Inicio'],[carta,'Carta'],['club.html','Quiénes somos'],['condiciones.html','Promociones'],si?['perfil.html',esc(nombre()||'Tu perfil')]:['registro.html#entrar','Entrar'],...(SIN_BARRA?[['tablero.html','Ver el negocio por dentro']]:[]),[PORTFOLIO,'← Volver al portfolio']].map(([h,t])=>`<a href="${h}"${h==='tablero.html'?' class="ne"':h===pag?' aria-current="page"':''}>${t}</a>`).join('');sitio()});
n.onclick=e=>{if(e.target.closest('.ne'))almacen.lado=pag+location.hash;if(e.target.closest('a'))n.hidePopover()};
addEventListener('resize',()=>n.matches(':popover-open')&&sitio())})}
// estilos: componentes.css
let cap,av;const vz=document.createElement('p');vz.setAttribute('role','status');vz.style.cssText='position:absolute;top:0;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)';
function mira(){const p=guardado('pedido'),e=pasoDe(p),si=enMarcha(p);
if(CAP.includes(pag)){const top=document.querySelector('.m .top,.mo .top'),marca=top&&top.querySelector(':scope>b');
if(si&&top){if(!cap){cap=document.createElement('a');cap.href='pedido.html';if(pag==='index.html'){cap.style.cssText='position:relative;z-index:3;margin:0 18px 6px;align-self:flex-start';top.after(cap)}else{marca.hidden=true;marca.style.display='none';top.prepend(cap)}}
cap.className='cap'+(e==='listo'?' ls':'');const t=`<b>Pedido ${p.num}</b><span>· ${e==='listo'?'Listo':faltan(p)}</span>`;if(cap.dataset.t!==t){cap.innerHTML=t;cap.dataset.t=t}}
else if(cap){cap.remove();cap=null;if(marca){marca.hidden=false;marca.style.display=''}}}
const toca=e==='listo'&&almacen.avisado!==toque(p);
if(av&&toca&&av.dataset.k!==toque(p)){av.remove();av=null}
if(toca&&!av){const c=document.querySelector('.mo')||document.querySelector('.r section');if(!c)return;if(!c.classList.contains('mo'))c.style.position='relative';av=document.createElement('div');av.className='avl hoja';av.dataset.k=toque(p);const dice=p.avi?'Tu pedido te sigue esperando en la barra':'Tu pedido está listo, recógelo en la barra';av.innerHTML='<b>'+dice+'</b><a class="bt pq" href="pedido.html">Ver el pedido</a><button type="button" aria-label="Cerrar el aviso">×</button>';av.querySelector('button').onclick=()=>{almacen.avisado=toque(p);mira()};c.append(av);vz.textContent=dice+'.';if(navigator.vibrate&&navigator.userActivation?.hasBeenActive)navigator.vibrate(200)}
else if(!toca&&av){av.remove();av=null;vz.textContent=''}if(cap)cap.style.visibility=av?'hidden':''}
document.addEventListener('DOMContentLoaded',()=>{document.body.append(vz);mira();setInterval(mira,500)});addEventListener('pageshow',e=>{if(e.persisted)mira()})})();
// «leche entera», pero «leche de avena»
const leche=l=>'leche '+(/nata|entera/i.test(l)?'':'de ')+l.toLowerCase();
return{ZONA,PASOS,DESHACER,reloj,dia,leche,paso:pasoDe,pasoCafe,avance,minutos,suma,GRATIS,movSellos,sellos,enBarra,enMarcha,faltan,pausa,toque,recoge,reciente,conPerfil,nombre,repite}})();
// horas de recogida de hoy, cada cuarto de hora, desde dentro de 15 minutos, con la hora de Madrid
MC.horas=()=>{const a=[],[hh,mm]=MC.reloj(Date.now()).split(':');let m=Math.ceil((+hh*60+ +mm+15)/15)*15;const pa=MC.pausa();if(pa){if(MC.dia(pa)!==MC.dia(Date.now()))return a;const[x,y]=MC.reloj(pa).split(':');m=Math.max(m,Math.ceil((+x*60+ +y+1)/15)*15)}for(;m<1440&&a.length<24;m+=15)a.push(String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0'));return a};
// «Deshacer» del carrito: solo cuando un producto desaparece. Dura lo mismo que en el tablero
MC.quitados=R=>{let u=null,t;const pon=()=>{R.querySelector('.des')?.remove();if(u)R.insertAdjacentHTML('beforeend',`<div class="des" role="status" style="--r:${(u.t-Date.now())/1000}s"><span>Quitado: ${esc(u.p.n)}</span><button type="button" class="bt pq" data-a="des">Deshacer</button></div>`)};
return {pon,quita(C,i){u={p:C.splice(i,1)[0],i,t:Date.now()};clearTimeout(t);t=setTimeout(()=>{u=null;pon()},5000)},vuelve(C){if(!u)return -1;const i=Math.min(u.i,C.length);C.splice(i,0,u.p);u=null;clearTimeout(t);return i}}};
