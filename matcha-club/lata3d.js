// Lata con volumen, compartida por la ficha, el registro, el código y tu pedido: proyecta la foto y la franja sobre un cilindro (WebGL) y las gira.
// La luz y la tapa se quedan quietas. Solo hay foto de la parte de delante: la de atrás es su reflejo.
// Devuelve null si el navegador no tiene WebGL; entonces cada página enseña su lata plana (SVG).
function lata3d(alPerder){
  const lz=document.createElement('canvas'),c=lz.getContext('webgl',{premultipliedAlpha:true,antialias:false});if(!c)return null;
  lz.width=Math.min(600,Math.round((innerWidth<1000?240:320)*Math.min(3,devicePixelRatio||1)));lz.height=Math.round(lz.width*762.3/342.4);
  const pr=c.createProgram(),sh=(t,x)=>{const o=c.createShader(t);c.shaderSource(o,x);c.compileShader(o);c.attachShader(pr,o)};
  sh(c.VERTEX_SHADER,'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}');
  sh(c.FRAGMENT_SHADER,`precision highp float;varying vec2 p;uniform sampler2D foto,foto2,franja;uniform float G,M;
float radio(float y){return y<502.?mix(134.,163.,smoothstep(440.,502.,y)):y<1030.?163.-(y-502.)*.009:mix(158.,112.,smoothstep(1030.,1112.,y));}
vec4 ver(vec2 q){vec2 u=vec2((q.x-584.)/342.4,(q.y-351.6)/762.3);return mix(texture2D(foto,u),texture2D(foto2,u),M);}
void main(){vec2 q=vec2(584.+342.4*p.x,351.6+762.3*p.y);vec4 f=ver(q);float R=radio(q.y),n=clamp((q.x-755.)/R,-1.,1.),fi=asin(n),al=fi-G,m=smoothstep(0.,.3,1.-cos(G));
float y=q.y+9.*(abs(cos(al))-cos(fi))*m;vec4 v=ver(vec2(755.+R*mix(1.,.8,m)*sin(al),y));v.rgb/=max(v.a,.01);
float cu=smoothstep(438.,456.,q.y)*(1.-smoothstep(1060.,1100.,q.y));vec3 base=f.rgb/max(f.a,.01),c=mix(base,v.rgb*mix(1.,.5+.5*sqrt(max(0.,1.-n*n)),m*.8),cu);
float w=mod(al+3.14159265,6.2831853)-3.14159265;vec4 z=texture2D(franja,vec2(.5+w/.88,(q.y-9.*cos(fi)+9.-351.6)/762.3));float den=step(abs(w),.44)*step(447.+6.*cos(fi),q.y);c=mix(c,z.rgb/max(z.a,.01),z.a*den);
float luz=exp(-pow((fi+.62)/.13,2.))*.2+exp(-pow((fi-.95)/.1,2.))*.1,som=smoothstep(.72,1.,abs(n))*.28;c=c*(1.-som*cu)+luz*cu;
gl_FragColor=vec4(min(c,1.)*f.a,f.a);}`);
  c.linkProgram(pr);if(!c.getProgramParameter(pr,c.LINK_STATUS))return null;c.useProgram(pr);
  c.bindBuffer(c.ARRAY_BUFFER,c.createBuffer());c.bufferData(c.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),c.STATIC_DRAW);const a=c.getAttribLocation(pr,'a');c.enableVertexAttribArray(a);c.vertexAttribPointer(a,2,c.FLOAT,false,0,0);
  c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);c.viewport(0,0,lz.width,lz.height);
  const U=n=>c.getUniformLocation(pr,n),uG=U('G'),uM=U('M');['foto','foto2','franja'].forEach((n,i)=>c.uniform1i(U(n),i));
  const sube=(t,x)=>{c.activeTexture(c.TEXTURE3);c.bindTexture(c.TEXTURE_2D,t);c.texImage2D(c.TEXTURE_2D,0,c.RGBA,c.RGBA,c.UNSIGNED_BYTE,x);for(const [k,v] of [[c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE],[c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE],[c.TEXTURE_MIN_FILTER,c.LINEAR],[c.TEXTURE_MAG_FILTER,c.LINEAR]])c.texParameteri(c.TEXTURE_2D,k,v)};
  const pon=(i,t)=>{c.activeTexture(c.TEXTURE0+i);c.bindTexture(c.TEXTURE_2D,t)},fotos={};
  const yo={viva:true,ancho:lz.width,alto:lz.height,
    // foto por nombre de archivo; .t es null hasta que carga
    foto(f){if(!fotos[f]){const o=fotos[f]={t:null},i=new Image();i.onload=()=>{const t=c.createTexture();sube(t,i);o.t=t};i.src=`imagenes/${f}.webp`}return fotos[f]},
    // franja chicle con un texto; pasa la anterior para reutilizarla
    franja(txt,tam,op,t=c.createTexture()){const j=document.createElement('canvas'),z=j.getContext('2d');j.width=300;j.height=1525;z.scale(2,2);z.fillStyle=`rgba(245,144,190,${op})`;z.fillRect(0,95,150,670);z.translate(75+tam*.34,683);z.rotate(-Math.PI/2);z.font=`700 ${tam}px "Familjen Grotesk"`;if('letterSpacing' in z)z.letterSpacing=-.04*tam+'px';z.fillStyle='#0A4924';z.fillText(txt,0,0,600);sube(t,j);return t},
    // dibuja en un lienzo 2D de yo.ancho × yo.alto; giro en radianes, mezcla de 0 (foto a) a 1 (foto b)
    dibuja(z,a,b,mezcla,franja,giro){pon(0,a.t);pon(1,b&&b.t||a.t);pon(2,franja);c.uniform1f(uM,b&&b.t?mezcla:0);c.uniform1f(uG,giro);c.drawArrays(c.TRIANGLE_STRIP,0,4);z.clearRect(0,0,lz.width,lz.height);z.drawImage(lz,0,0)}};
  lz.addEventListener('webglcontextlost',()=>{yo.viva=false;alPerder&&alPerder()});return yo}
