// La carta, para las pantallas (CARTA.md). El precio que vale es el de la base de datos: si no coinciden, el pedido no se hace y la app avisa.
// f: foto · n: nombre en la ficha, en dos líneas como mucho · p: precio · g: grupo · m: lleva matcha · l: lleva leche · o: opacidad de la franja (0 = comida, sin franja)
const GRUPOS=['Matcha','De la casa','Café','Desayuno'];
const CARTA=[
{f:'matcha-solo',n:['Matcha','solo'],p:3.8,g:0,m:1,l:0,o:.5},
{f:'matcha-latte',n:['Matcha','latte'],p:4.5,g:0,m:1,l:1,o:.5},
{f:'hojicha-latte',n:['Hojicha','latte'],p:4.5,g:0,m:0,l:1,o:.5},
{f:'matcha-fresa',n:['Matcha','con fresa'],p:5.5,g:1,m:1,l:1,o:.5},
{f:'matcha-coco-lima',n:['Matcha con','coco y lima'],p:5.5,g:1,m:1,l:1,o:.5},
{f:'hojicha-miel-canela',n:['Hojicha con','miel y canela'],p:5.5,g:1,m:0,l:1,o:.5},
{f:'americano',n:['Americano'],p:2.5,g:2,m:0,l:0,o:.8},
{f:'flat-white',n:['Flat white'],p:3.2,g:2,m:0,l:1,o:.5},
{f:'latte',n:['Latte'],p:3.5,g:2,m:0,l:1,o:.5},
{f:'croissant-matcha',n:['Croissant','de matcha'],p:3.2,g:3,m:0,l:0,o:0},
{f:'banana-bread',n:['Banana','bread'],p:3.5,g:3,m:0,l:0,o:0},
{f:'tostada-aguacate',n:['Tostada de','aguacate'],p:5.5,g:3,m:0,l:0,o:0},
// nv: preparados para que el café los añada desde su panel; mientras tanto, no salen
{f:'matcha-mango',n:['Matcha','con mango'],p:5.5,g:1,m:1,l:1,o:.5,nv:1},
{f:'mocha',n:['Mocha'],p:4,g:2,m:0,l:1,o:.8,nv:1},
{f:'cookie-matcha',n:['Cookie','de matcha'],p:3.2,g:3,m:0,l:0,o:0,nv:1},
{f:'sandwich-huevo',n:['Sándwich','de huevo'],p:5.8,g:3,m:0,l:0,o:0,nv:1}];
const LECHES=['Entera','Semidesnatada','Desnatada','Avena','Almendra','Coco'];
const EXTRAS=[['Más matcha',1,1],['Espuma fría',1],['Vainilla',.5]]; // nombre, precio y si es solo para matcha
// Lo que el café cambia desde su panel (documentos/CARTA.md) se pone encima de la carta de salida: nombre (n), precio (p), fuera de la carta (q), grupo (g) y agotado hoy (x).
// Un agotado guarda el día en que se marcó: al día siguiente, en Madrid, vuelve solo
const FALTAN=new Set(),HOY=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'});
// el nombre, en una o dos líneas parecidas de largo
const lineas=t=>{const w=t.split(' ');if(w.length<2||t.length<11)return[t];let m=null;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' '),k=Math.max(a.length,b.length);if(!m||k<m.k)m={k,l:[a,b]}}return m.l};
let cartaPuesta;function ponCarta(L){const d=HOY(),k=JSON.stringify(L)+d;if(k===cartaPuesta)return;cartaPuesta=k;const de=(t,k)=>(L||[]).find(c=>c.t===t&&c.k===k)||{};
FALTAN.clear();[...LECHES.map(l=>['leche',l]),...EXTRAS.map(e=>['extra',e[0]])].forEach(([t,n])=>{if(de(t,n).ag===d)FALTAN.add(n)});
EXTRAS.forEach(e=>{e[3]??=e[1];const c=de('extra',e[0]);e[1]=c.p==null?e[3]:c.p/100});
CARTA.forEach(p=>{p.s??={n:p.n,p:p.p,g:p.g};const c=de('producto',p.f);p.n=c.n?lineas(c.n.replace(/[<>&"]/g,'')):p.s.n;p.p=c.p==null?p.s.p:c.p/100;p.q=c.q??!!p.nv;p.g=c.g?GRUPOS.indexOf(c.g):p.s.g;p.x=c.ag===d||!!p.l&&LECHES.every(l=>FALTAN.has(l))})}
// la carta de hoy, por grupos. Los que añade el café van al final del suyo
const enCarta=()=>CARTA.filter(p=>!p.q).sort((a,b)=>a.g-b.g);
// opacidad de la franja de una lata: más en las bebidas oscuras, para que se lea
const tira=f=>CARTA.find(p=>p.f===f)?.o||.5;
// el primer producto que se puede pedir de un grupo, para los enlaces a la carta
const primero=(g,f)=>{const L=CARTA.filter(p=>p.g===g&&!p.q&&!p.x);return(L.find(p=>p.f===f)||L[0]||CARTA.find(p=>p.g===g&&!p.q)).f};
// lo que descuenta la bebida gratis en un producto: la bebida y su extra más caro. Los desayunos y lo agotado, nada
const regalo=x=>{const p=CARTA.find(q=>q.f===x.f);return p&&p.o&&x.c!==0?p.p+Math.max(0,...EXTRAS.filter(e=>(x.e||[]).includes(e[0])).map(e=>e[1])):0};
// precio de hoy de una línea del carrito, con sus extras
const precio=x=>{const p=CARTA.find(q=>q.f===x.f);return p?p.p+EXTRAS.filter(e=>(x.e||[]).includes(e[0])).reduce((a,e)=>a+e[1],0):0};
// una línea del carrito, al día: nombre y precio de hoy. no: ya no se puede pedir ('agotado' o 'fuera'); falta: la leche o el extra que se ha acabado y hay que cambiar
const alDia=({no,falta,...x})=>{const p=CARTA.find(q=>q.f===x.f),m=p.q?'fuera':p.x?'agotado':'',z=m?'':[x.l,...(x.e||[])].find(n=>FALTAN.has(n));return{...x,n:p.n.join(' '),u:precio(x),...(m?{no:m}:{}),...(z?{falta:z}:{})}};
