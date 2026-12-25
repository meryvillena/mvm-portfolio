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
{f:'tostada-aguacate',n:['Tostada de','aguacate'],p:5.5,g:3,m:0,l:0,o:0}];
const LECHES=['Entera','Semidesnatada','Desnatada','Avena','Almendra','Coco'];
const EXTRAS=[['Más matcha',1,1],['Espuma fría',1],['Vainilla',.5]]; // nombre, precio y si es solo para matcha
// precio de hoy de una línea del carrito, con sus extras
// lo que descuenta la bebida gratis en un producto: la bebida y su extra más caro. Los desayunos, nada
const regalo=x=>{const p=CARTA.find(q=>q.f===x.f);return p&&p.o?p.p+Math.max(0,...EXTRAS.filter(e=>(x.e||[]).includes(e[0])).map(e=>e[1])):0};
const precio=x=>{const p=CARTA.find(q=>q.f===x.f);return p?p.p+EXTRAS.filter(e=>(x.e||[]).includes(e[0])).reduce((a,e)=>a+e[1],0):0};
