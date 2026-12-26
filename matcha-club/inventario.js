// El almacén del café: qué se cuenta, cuánto gasta cada producto y cuánto queda. Reglas y recetas en documentos/INVENTARIO.md. Es una demo: las cantidades son inventadas.
// Lo que queda no se guarda, se calcula: lo de salida, más lo repuesto (lo único que va a la base de datos), menos lo que han gastado los pedidos ya empezados
const INV=(()=>{
const MATCHA=3,MAS=2,CAFE=18,LECHE=200;   // g, g, g y ml por bebida
// k: clave · n: nombre · u: lo que gasta una unidad · s: con lo que empieza · p: lo que trae un paquete · b: cómo se llama el paquete · t: la cantidad de un paquete, escrita · en: unidad (g, ml o nada si son piezas)
const BASE=[{k:'matcha',n:'Matcha',u:MATCHA,s:103,p:100,b:'bolsa',t:'100 g',en:'g'},{k:'hojicha',n:'Hojicha',u:MATCHA,s:110,p:100,b:'bolsa',t:'100 g',en:'g'},{k:'cafe',n:'Café en grano',u:CAFE,s:3200,p:1000,b:'bolsa',t:'1 kg',en:'g'},{k:'lata',n:'Latas',u:1,s:210,p:50,b:'caja',t:'50',en:''}];
const LITROS={Entera:22000,Semidesnatada:5000,Desnatada:4200,Avena:5400,Almendra:2200,Coco:5000},PIEZAS={'croissant-matcha':21,'banana-bread':34,'tostada-aguacate':16,'cookie-matcha':12,'sandwich-huevo':10};
const COSAS=()=>[...BASE,...LECHES.map(l=>({k:l,n:'Leche '+(/^(Avena|Almendra|Coco)$/.test(l)?'de ':'')+l.toLowerCase(),u:LECHE,s:LITROS[l],p:6000,b:'caja',t:'6 l',en:'ml',l:1})),...CARTA.filter(p=>!p.o&&!p.q).map(p=>({k:p.f,n:p.n.join(' '),u:1,s:PIEZAS[p.f],p:10,b:'bandeja',t:'10',en:'',z:1}))];
// de qué es cada bebida
const DE=f=>{const p=CARTA.find(q=>q.f===f);return !p||!p.o?null:p.m?'matcha':/^hojicha/.test(f)?'hojicha':'cafe'};
// lo que gastan unas líneas de pedido: {clave: cantidad}
function gasto(C,G={}){const mas=(k,v)=>{G[k]=(G[k]||0)+v};C.forEach(x=>{const d=DE(x.f);if(!d){mas(x.f,x.c);return}mas(d,(d==='cafe'?CAFE:MATCHA)*x.c);if((x.e||[]).includes('Más matcha'))mas('matcha',MAS*x.c);if(x.l)mas(x.l,LECHE*x.c);mas('lata',x.c)});return G}
// se gasta al empezar el pedido. Los de ejemplo que ya estaban empezados cuentan igual: lo de salida lo tiene en cuenta
const empezado=p=>!p.cancelado&&['preparando','listo','entregado'].some(e=>p.pasos[e]<=Date.now());
const mios=()=>[guardado('pedido'),...guardado('historial',[])].filter(p=>p&&p.origen==='visitante'&&empezado(p));
// lo que se vende cada día de la semana, de media en las últimas 4 semanas: [clave][día, 1 es lunes]
let M;const media=()=>M??=HISTORICO.filter(o=>o.s<4).reduce((a,o)=>{Object.entries(gasto(o.C)).forEach(([k,v])=>{(a[k]??=Array(8).fill(0))[o.d]+=v/4});return a},{});
// días enteros que cubre una cantidad, desde mañana; 7 es una semana o más
function dias(k,q,hoy){const g=media()[k];if(!g)return q>0?7:0;let n=0;while(n<7&&(q-=g[(hoy+n)%7+1])>=0)n++;return n}
// todo, con lo que queda (q), para cuántas unidades da (para) y para cuántos días (d)
function lista(R=guardado('almacen',{}),hoy=OF.momento().dia){const G=gasto([...mios(),...guardado('tablero',[]).filter(empezado)].flatMap(p=>p.C));return COSAS().map(c=>{const r=R[c.k]||0,q=Math.max(0,c.s+r*c.p-(G[c.k]||0));return{...c,r,q,para:Math.floor(q/c.u),d:dias(c.k,q,hoy)}})}
return{lista,gasto,mios,DE}})();
