// El histórico de ejemplo del café, inventado: ocho semanas de pedidos, hasta ayer (documentos/DATOS.md). Es igual para todos y no se guarda en la base de datos.
// Cada visita da los mismos pedidos: no hay azar. s: semana, 0 es la última · d: día, 1 es lunes · h: hora · x: total, en céntimos · aq: para tomar aquí · C: productos (f, l, c)
const HISTORICO=(()=>{
const DIA=[22,19,25,23,32,43,36],AQ=[4,4,6,5,8,14,11],SEM=[1,.93,1.01,.96,.95,.93,.95,.92];
// cuántos pedidos caen en cada hora, de 7 a 19, entre semana y en fin de semana
const LAB=[.5,5,6,5,3,1.6,3,2.2,1,1,2,.4,.3],FIN=[.2,2,4,6,5,3.4,3,2,1.2,1.1,2,.6,.5];
const PROD=[['matcha-latte',450,24,1],['matcha-fresa',550,13,1],['flat-white',320,12,1],['hojicha-latte',450,8,1],['latte',350,7,1],['matcha-solo',380,6],['americano',250,6],['matcha-coco-lima',550,5,1],['hojicha-miel-canela',550,4,1]],COME=[['banana-bread',350,5],['croissant-matcha',320,3],['tostada-aguacate',550,2]],LECHE=[['Entera',0,60],['Avena',0,20],['Semidesnatada',0,8],['Coco',0,6],['Desnatada',0,4],['Almendra',0,2]];
const az=(a,b,c)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return v-Math.floor(v)},saca=(L,r,k=2)=>{let t=r*L.reduce((a,x)=>a+x[k],0);return L.find(x=>(t-=x[k])<0)||L[0]};
const T=[];SEM.forEach((m,s)=>DIA.forEach((n0,i)=>{const d=i+1,W=(d>5?FIN:LAB).map((v,k)=>[k+7,0,d===1&&k===9?0:v]),hh=d===1?(s<4?3:1):0,n=Math.round(n0*m)-(d===1?3:0)+hh,na=Math.round(AQ[i]*m);
for(let k=0;k<n;k++){const q=s*7+i,r=j=>az(q+1,k+1,j),h=k>=n-hh?16:saca(W,(k+r(1))/(n-hh))[0],C=[];let x=0,be=0,co=0;
const pon=(L,j)=>{const [f,p,,l]=saca(L,r(j));C.push({f,c:1,l:l?saca(LECHE,r(j+20))[0]:''});x+=d===1&&s<4&&h===16&&/^matcha-(solo|latte)$/.test(f)?p*.8:p;L===COME?co++:be++};
pon(PROD,2);if(r(3)<.32)pon(PROD,4);if(r(5)<(h<13?.42:.24))pon(COME,6);
// el pack desayuno, 1 € menos hasta las 12:00
if(h<12)x-=100*Math.min(be,co);
const aq=(k*7+q)%n<na;if(aq)x+=d===1&&h>=16?0:d===6&&h>=10&&h<14?100:50;T.push({s,d,h,x:Math.round(x),aq,C})}}));return T})();
