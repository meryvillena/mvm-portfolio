// Los datos del mes del cliente: los usan la tarjeta «Tu mes», en el perfil, y su pantalla, mes.html. Salen de los pedidos de la cuenta. Cómo se cuenta: documentos/DATOS.md
const MES=(()=>{
const DIAS=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'],de=t=>MC.dia(t).slice(0,7),dow=d=>(new Date(d+'T12:00Z').getUTCDay()+6)%7,cent=x=>Math.round(x*100);
const y=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a.at(-1),pedidos=()=>[guardado('pedido'),...guardado('historial',[])].filter(p=>p&&!p.cancelado);
// los meses con pedidos, del último al primero: si este no tiene ninguno, se empieza por el anterior
const meses=()=>[...new Set(pedidos().map(p=>de(p.ts)))].sort().reverse();
// el año solo se dice si no es el del mes más reciente
const nombre=(k,M=meses())=>new Date(k+'-15T12:00Z').toLocaleDateString('es-ES',{month:'long'})+(M[0]&&M[0].slice(0,4)!==k.slice(0,4)?' '+k.slice(0,4):'');
// lo que sale de tu bolsillo, en céntimos: 20 € de créditos cuestan 19 €, así que cada euro pagado con ellos son 95 céntimos
const pagado=p=>{const t=cent(MC.suma(p));return t-(p.forma==='club'?Math.round((t-cent(p.falta||0))*.05):0)},carta=p=>p.C.reduce((a,x)=>a+cent(x.u)*x.c,0)+cent(p.sup||0);
function datos(k){const L=pedidos().filter(p=>de(p.ts)===k),pend=L.filter(p=>MC.enBarra(p)&&MC.paso(p)!=='entregado'),P=L.filter(p=>!pend.includes(p)),sum=(f,l)=>l.reduce((a,p)=>a+f(p),0),ga=sum(pagado,P);
const dias=[...new Set(L.map(p=>MC.dia(p.ts)))].sort(),W=DIAS.map((_,i)=>dias.filter(d=>dow(d)===i).length),van=DIAS.filter((_,i)=>W[i]),mas=DIAS.filter((_,i)=>W[i]>Math.max(...W)/2);
// la favorita: desde 3 pedidos y sin empate. «ult» es cómo la pediste la última vez
const F={};L.forEach(p=>p.C.forEach(x=>{if(!x.k)F[x.f]=(F[x.f]||0)+x.c}));const o=Object.entries(F).sort((a,b)=>b[1]-a[1]),si=L.length>2&&o.length&&(o.length<2||o[0][1]>o[1][1]),con=si?L.filter(p=>p.C.some(x=>x.f===o[0][0])).sort((a,b)=>b.ts-a.ts):[];
return{n:L.length,gastado:ga/100,ahorrado:(sum(carta,P)-ga)/100,pend:pend.length,dias,tuyos:new Set(L.filter(p=>p.origen==='visitante').map(p=>MC.dia(p.ts))),
frase:L.length<3?'':van.length<4?`Vienes los ${y(van)}`:mas.length<4?`Vienes sobre todo los ${y(mas)}`:'Vienes cualquier día',fav:si?{ult:{...con[0].C.find(x=>x.f===o[0][0]),c:1},en:con.length}:null}}
return{DIAS,dow,y,meses,nombre,datos}})();
