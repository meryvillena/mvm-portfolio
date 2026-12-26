(()=>{
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
document.documentElement.classList.add('mov');
const $=s=>document.querySelector(s),S='cubic-bezier(.16,1,.3,1)';
const cl=v=>Math.min(1,Math.max(0,v)),su=(p,a,b)=>{const t=cl((p-a)/(b-a));return t*t*(3-2*t)};
const qu=$('.qu'),et=$('.et'),pz=$('.pz'),pista=$('.pista'),tres=$('.tres'),P=n=>$(`.tres .${n} img`),i1=P('index'),i2=P('tienda'),i3=P('visita');
const r=qu.getBoundingClientRect(),d=innerWidth>=900?r.left-innerWidth:r.left+r.width;
if(scrollY<innerHeight/2){
  const o={duration:1500,easing:S,fill:'backwards'};
  qu.animate([{transform:`translateX(${-d}px)`},{transform:'none'}],o);
  et.animate([{rotate:`${-d/(r.width*.246)}rad`},{rotate:'0rad'}],o);
  pz.animate([{transform:'translateX(-24%)'},{transform:'none'}],{duration:900,delay:750,easing:S,fill:'backwards'});
}

let pe=0;
const pinta=()=>{pe=0;const vh=innerHeight;
  if(scrollY<vh*1.2)et.style.transform=`rotate(${scrollY*.12}deg)`; // al bajar, sigue girando
  const q=pista.getBoundingClientRect();if(q.top>vh||q.bottom<0)return;
  const p=cl(-q.top/(q.height-vh)),a=su(p,.14,.42),b=su(p,.58,.86);
  tres.style.transform=`scale(${.84+.16*su(vh-q.top,vh*.2,vh)})`;
  i1.style.transform=`translateY(${-a*22}%)`;i2.style.transform=`translateY(${(1-a)*100-b*22}%)`;i3.style.transform=`translateY(${(1-b)*100}%)`;
};
const pide=()=>{pe||(pe=requestAnimationFrame(pinta))};
i2.style.transform=i3.style.transform='translateY(100%)';
addEventListener('scroll',pide,{passive:true});addEventListener('resize',pide);addEventListener('load',pide);pinta();
})();
