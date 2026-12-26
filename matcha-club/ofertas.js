// Las ofertas del café: cuál vale en cada momento y cuánto descuenta (documentos/OFERTAS.md). El importe que se cobra lo decide la base de datos, con estas mismas reglas.
// t: 'hora' (happy hour, v en %) o 'pack' (bebida y desayuno, v en céntimos por pareja) · g: grupos de la carta · d: días, 1 es lunes · de y a: minutos desde medianoche · on: encendida
// Las de salida, para quien aún no tiene su copia del café. Son las mismas que pone la base de datos
const OFERTAS=[{t:'hora',v:20,g:['Matcha'],d:[1],de:960,a:1020,on:true},{t:'pack',v:100,g:['Matcha','De la casa','Café'],d:[1,2,3,4,5,6,7],de:0,a:720,on:true}];
const OF=(()=>{
const DIAS=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'],NOMBRE={hora:'Happy hour',pack:'Pack desayuno'};
const lista=()=>guardado('ofertas')||OFERTAS,cts=x=>Math.round(x*100),prod=f=>CARTA.find(q=>q.f===f);
const h=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),dinero=c=>c%100?(c/100).toFixed(2).replace('.',',')+' €':c/100+' €';
// el momento de la recogida, en Madrid: hoy, a la hora elegida o ahora mismo
function momento(hora){const d=new Date(),[a,m,q]=d.toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'}).split('-'),r=hora||d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'}),[hh,mm]=r.split(':');return{dia:new Date(Date.UTC(a,m-1,q)).getUTCDay()||7,min:+hh*60+ +mm}}
const vale=(o,x)=>o.on&&o.d.includes(x.dia)&&x.min>=o.de&&x.min<o.a,en=hora=>{const x=momento(hora);return lista().find(o=>vale(o,x))||null};
// lo siguiente que empieza hoy, para anunciarlo
const luego=()=>{const x=momento();return lista().filter(o=>o.on&&o.d.includes(x.dia)&&o.de>x.min).sort((a,b)=>a.de-b.de)[0]||null};
// lo que baja una unidad de un producto en happy hour, en céntimos: sobre su precio, u, con los extras elegidos. Sin u, el de la carta
const baja=(f,o=en(),u)=>{const p=prod(f);return p&&o&&o.t==='hora'&&o.g.includes(GRUPOS[p.g])?Math.round((u??cts(p.p))*o.v/100):0};
// la cuenta de un pedido, en euros: primero sale la bebida gratis y después la oferta, sobre lo que se paga. L: lo que queda por pagar en cada línea; falta: qué añadir para tener el pack
function cuenta(C,hora,gratis){const o=en(hora),R=C.map(regalo),dto=gratis&&C.length?Math.max(0,...R):0,gi=dto?R.indexOf(dto):-1,U=C.map((x,i)=>x.c-(i===gi)),L=C.map((x,i)=>cts(precio(x))*x.c-(i===gi?cts(dto):0));let x=0,falta='';
if(o?.t==='hora')C.forEach((l,i)=>{const b=baja(l.f,o,cts(precio(l)))*U[i];L[i]-=b;x+=b});
if(o?.t==='pack'){let b=0,k=0;C.forEach((l,i)=>{const p=prod(l.f);if(p.g===3)k+=U[i];else if(o.g.includes(GRUPOS[p.g]))b+=U[i]});x=Math.min(b,k)*o.v;if(!x&&b)falta='comida';else if(!x&&k)falta='bebida'}
return{total:(L.reduce((a,b)=>a+b,0)-(o?.t==='pack'?x:0))/100,dto,gi,L:L.map(v=>v/100),oferta:x?{n:NOMBRE[o.t],x:x/100,o}:null,falta,o}}
// en frases
const y=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a[a.length-1],valor=o=>o.t==='hora'?o.v+' %':dinero(o.v);
const grupos=o=>{const n=o.t==='hora'?4:3;return o.g.length===n?(n===4?'toda la carta':'cualquier bebida'):y(GRUPOS.filter(g=>o.g.includes(g)))};
const dias=o=>{const s=[...o.d].sort().join('');return s==='1234567'?'todos los días':s==='12345'?'de lunes a viernes':s==='67'?'fines de semana':y([...o.d].sort().map(d=>DIAS[d-1]+(d>5?'s':'')))};
// cuándo vuelve a empezar una oferta encendida que ahora no vale
const empieza=o=>{const x=momento();for(let i=0;i<8;i++){const d=(x.dia-1+i)%7+1;if(o.d.includes(d)&&(i||o.de>x.min))return (i?i===1?'mañana':'el '+DIAS[d-1]:'hoy')+' a las '+h(o.de)}return ''};
// solapes: dos encendidas no pueden coincidir en día y hora
const choca=(o,L=lista())=>L.find(z=>z!==o&&z.id!==o.id&&z.on&&z.d.some(d=>o.d.includes(d))&&z.de<o.a&&o.de<z.a)||null;
// avisa cuando cambia la oferta del momento, la carta, la pausa o el sitio: porque llega o pasa su hora, o porque el café lo ha tocado. Si f devuelve false, se vuelve a avisar. Lo que devuelve vigila se llama cuando la pantalla ya se ha puesto al día por su cuenta
const huella=()=>{ponCarta(guardado('carta',[]));return JSON.stringify([en(),luego(),cartaPuesta,guardado('pausa',0)>Date.now(),AQUI.local().n,AQUI.local().f,AQUI.precio(),AQUI.lleno()])},vigila=f=>{let v=huella();setInterval(()=>{const n=huella();if(n!==v&&f()!==false)v=n},1000);return()=>{v=huella()}};
return{NOMBRE,DIAS,lista,h,dinero,momento,vale,en,luego,baja,cuenta,valor,grupos,dias,empieza,choca,vigila}})();
// Tomar aquí: lo que cuesta a la hora de recogida, en céntimos, y si hay sitio. n: lo normal · f: franjas (v, céntimos; d, de y a, como en las ofertas) · s: hasta cuándo no hay sitio
const AQUI=(()=>{
// lo de quien aún no tiene su copia del café. Es lo mismo que pone la base de datos
const SALIDA={n:50,f:[{v:0,d:[1],de:960,a:1200},{v:100,d:[6],de:600,a:840}],s:0};
const local=()=>guardado('local')||SALIDA,franja=(hora,l=local())=>{const x=OF.momento(hora);return l.f.find(o=>OF.vale({...o,on:1},x))||null},precio=(hora,l)=>(franja(hora,l)||{v:(l||local()).n}).v;
const lleno=()=>{const s=local().s;return s>Date.now()?s:0};
// hay sitio ahora o a la hora elegida, que siempre es de hoy
const hay=hora=>{const s=lleno();return !s||!!hora&&MC.dia(s)===MC.dia(Date.now())&&hora>MC.reloj(s)};
return{local,franja,precio,lleno,hay}})();
