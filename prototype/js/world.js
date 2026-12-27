// Pharos: 3D-мир. Небо, море, рельеф, маяк, свет и плавная смена окружения.
window.P = window.P || {};
P.buildWorld=canvas=>{
const{Vector3:V3,Color,Mesh,Group}=THREE;
const W=P.world={time:0,fx:[]};
const renderer=W.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=W.scene=new THREE.Scene(),camera=W.camera=new THREE.PerspectiveCamera(46,1,.5,5000);
scene.fog=new THREE.Fog(0xffffff,40,400);
const mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
let seed=7;const rnd=W.rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
Object.assign(W,{mix,clamp,sm,reseed:s=>seed=s});

// Бесшовный шум: R,G = наклон волны, B = высота, A = второй шум
const NS=256,noiseH=(()=>{const g={};const lat=(n,s)=>g[n+'_'+s]??=Float32Array.from({length:n*n},()=>rnd());
  const vn=(x,y,n,s)=>{x*=n;y*=n;const i=Math.floor(x),j=Math.floor(y),f=x-i,h=y-j,u=f*f*(3-2*f),v=h*h*(3-2*h),L=lat(n,s),a=(p,q)=>L[((p%n)+n)%n+(((q%n)+n)%n)*n];
    return mix(mix(a(i,j),a(i+1,j),u),mix(a(i,j+1),a(i+1,j+1),u),v)};
  return(x,y,s=0)=>vn(x,y,4,s)*.45+vn(x,y,8,s)*.26+vn(x,y,16,s)*.15+vn(x,y,32,s)*.09+vn(x,y,64,s)*.05})();
const nd=new Uint8Array(NS*NS*4);{const h=new Float32Array(NS*NS);for(let j=0;j<NS;j++)for(let i=0;i<NS;i++)h[j*NS+i]=noiseH(i/NS,j/NS);
  for(let j=0;j<NS;j++)for(let i=0;i<NS;i++){const k=(j*NS+i)*4,a=h[j*NS+i],dx=h[j*NS+(i+1)%NS]-h[j*NS+(i+NS-1)%NS],dy=h[((j+1)%NS)*NS+i]-h[((j+NS-1)%NS)*NS+i];
    nd[k]=clamp(.5+dx*9)*255;nd[k+1]=clamp(.5+dy*9)*255;nd[k+2]=clamp((a-.2)/.6)*255;nd[k+3]=clamp((noiseH(i/NS,j/NS,1)-.2)/.6)*255}}
const noise=W.noise=new THREE.DataTexture(nd,NS,NS);noise.wrapS=noise.wrapT=THREE.RepeatWrapping;noise.magFilter=THREE.LinearFilter;noise.minFilter=THREE.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.anisotropy=4;noise.needsUpdate=true;

// Острова: x, z, радиус, высота. Формула берега одна и та же в JS и в шейдере воды.
const ISL=W.isl=[[0,0,62,5.5],[215,-150,44,4],[-250,-175,50,13],[40,-420,80,74],[-395,150,48,8]];
const LH=W.lh=new V3(17,0,-15);
const shore=(i,x,z)=>{const I=ISL[i],dx=x-I[0],dz=z-I[1],a=Math.atan2(dz,dx),r=Math.hypot(dx,dz);
  return 1-r/(I[2]*(1+.13*Math.sin(2*a+1+i)+.08*Math.sin(3*a+2.2+i*2)+.04*Math.sin(5*a+i)))};
const n2=(x,z,s)=>noiseH(((x/s)%1+1)%1,((z/s)%1+1)%1)-.5;
const hIsl=(i,x,z)=>{const t=shore(i,x,z);if(t<-.6)return-9;const H=ISL[i][3];
  if(t<0)return Math.max(-9,t*(i?30:26));
  let h=sm(0,.2,t)*1.5+t*1.2+sm(.14,.55,t)*H*(i==3?.22:.75);
  if(i==0){h+=n2(x,z,90)*4*sm(.12,.4,t);const d=Math.hypot(x-LH.x,z-LH.z);h=mix(h,9.2,1-sm(6,24,d));const c=Math.hypot(x+9,z-11);h=mix(h,3.4,1-sm(9,19,c))}
  else if(i==3)h+=Math.pow(sm(.18,1,t),1.35)*H*(.78+.5*n2(x,z,110))+Math.abs(n2(x,z,46))*16*sm(.2,.6,t);
  else h+=n2(x,z,60)*(i==2?13:4)*sm(.15,.5,t);
  return h};
const H=W.height=(x,z)=>{let b=-9;for(let i=0;i<ISL.length;i++){const I=ISL[i];if(Math.hypot(x-I[0],z-I[1])<I[2]*2)b=Math.max(b,hIsl(i,x,z))}return b};
W.shore=shore;

// Состояние окружения. Цвета неба, моря и тумана в sRGB, чтобы экран показывал ровно их.
const hx=h=>{const n=parseInt(h,16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
const TIMES={
 dawn:{top:hx('5d86b8'),mid:hx('c9b6c8'),hor:hx('f6cdb0'),sun:hx('ffd9b0'),sunI:2.5,hemi:hx('b9c4e0'),hemiI:1.15,el:.13,az:-.55,stars:.1,beam:.42,deep:hx('1f4a66'),shal:hx('5aa7a8'),exp:1.0},
 day:{top:hx('2f7fcb'),mid:hx('7db9e6'),hor:hx('d3e9f2'),sun:hx('fff3dc'),sunI:3.3,hemi:hx('bcdcff'),hemiI:1.35,el:.72,az:.75,stars:0,beam:.1,deep:hx('0e4f7a'),shal:hx('3fc0bd'),exp:1.0},
 sunset:{top:hx('35477f'),mid:hx('b9788f'),hor:hx('ffb174'),sun:hx('ffb06a'),sunI:2.9,hemi:hx('c3b0cf'),hemiI:1.45,el:.085,az:-.42,stars:.18,beam:.85,deep:hx('1b3557'),shal:hx('4f8f9c'),exp:1.05},
 night:{top:hx('060d24'),mid:hx('12234a'),hor:hx('2b4470'),sun:hx('b9cdf5'),sunI:1.35,hemi:hx('7f9ad8'),hemiI:1.35,el:.5,az:-.5,stars:1,beam:1,deep:hx('071a33'),shal:hx('1f5670'),exp:1.12}};
const WEA={clear:{cl:.34,gray:0,fog:1,sf:1,wave:1,rain:0,snow:0},cloudy:{cl:.66,gray:.42,fog:.85,sf:.5,wave:1.25,rain:0,snow:0},rain:{cl:.85,gray:.62,fog:.5,sf:.22,wave:1.6,rain:1,snow:0},snow:{cl:.72,gray:.45,fog:.45,sf:.42,wave:.8,rain:0,snow:1},fog:{cl:.6,gray:.5,fog:.22,sf:.35,wave:.6,rain:0,snow:0}};
const G0={sand:hx('cdb283'),grass:hx('5d7f3c'),grass2:hx('87994a'),sandLine:2.0,snowC:0,ice:0,grassN:1};
const BIO=W.bio={coast:{},beach:{sand:hx('ead3a2'),sandLine:4.3,grass:hx('6f9a45'),shal:hx('4fd6cb'),grassN:.5},sail:{shal:hx('3fb9c4')},forest:{grass:hx('3f6a30'),grass2:hx('5f8540'),sandLine:1.4},autumn:{grass:hx('8a7a35'),grass2:hx('b07a34'),sandLine:1.5},
 winter:{snowC:1,ice:.75,grassN:.12,sand:hx('c9c4bb')},mountain:{grass:hx('56783f'),grass2:hx('7d9457'),sandLine:1.5,sand:hx('a9a291')},city:{grass:hx('4f7040')},home:{grass:hx('6a8f3d'),grass2:hx('a3a350')},garden:{grass:hx('669a45'),grass2:hx('9dbb5a'),sandLine:1.5},
 party:{},camp:{grass:hx('4c7038'),sandLine:1.5},school:{grass:hx('679243')},road:{grass:hx('7c9145'),grass2:hx('b2a455')}};
W.level=0;W.clear=false;
const REACH=[150,200,400,420,520,540,560,800,840,880,1050,1150];
W.reach=()=>REACH[Math.min(W.level,REACH.length-1)];
W.env={biome:'coast',time:'sunset',weather:'clear'};
function target(e){
  const t=TIMES[e.time],w=WEA[e.weather],b={...G0,...BIO[e.biome]},lum=c=>c[0]*.3+c[1]*.55+c[2]*.15,gr=(c,k,f=1)=>{const l=lum(c)*f;return c.map(v=>mix(v,l,k))},dk=e.time==='night'?.8:.88;
  const far=(W.clear?1500:W.reach()*1.25)*w.fog;
  const o={...t,...w,...b,top:gr(t.top,w.gray,dk),mid:gr(t.mid,w.gray,dk),hor:gr(t.hor,w.gray,.95),sunI:t.sunI*w.sf,hemiI:t.hemiI*(1+w.gray*.35),far,stars:t.stars*(1-w.gray*1.5),disc:1-sm(.3,.6,w.gray)};
  o.shal=e.time==='day'||e.time==='dawn'?(b.shal||t.shal):t.shal;if(b.snowC&&e.time==='day')o.top=o.top.map((v,i)=>mix(v,hx('b9cfe4')[i],.35));
  o.beam=Math.max(t.beam,w.gray*.8)*(.6+.4*Math.min(1,W.level/8));o.snowC=b.snowC?1:e.weather==='snow'?.55:0;
  return o}
let cur=target(W.env),tgt=cur;
W.setEnv=(e,now)=>{W.env={...e};tgt=target(e);if(now)cur=target(e)};
W.refresh=()=>{tgt=target(W.env)};W.cur=()=>cur;
const U=W.U={uT:{value:0},uTop:{value:new V3},uMid:{value:new V3},uHor:{value:new V3},uSun:{value:new V3},uSunDir:{value:new V3(0,1,0)},uCl:{value:.4},uDisc:{value:1},uDay:{value:1},uNoise:{value:noise},uFar:{value:400},uNear:{value:40},uDeep:{value:new V3},uShal:{value:new V3},uWave:{value:1},uIce:{value:0},uMir:{value:null},uMirM:{value:new THREE.Matrix4},uMirOn:{value:1},uIsl:{value:ISL.map(i=>new THREE.Vector4(...i))},
 uSand:{value:new Color},uGrass:{value:new Color},uGrass2:{value:new Color},uLine:{value:2},uSnow:{value:0},uLit:{value:1},uFlash:{value:0},uBeamDir:{value:new THREE.Vector2(1,0)},uBeamI:{value:0}};
const SKY=`uniform vec3 uTop,uMid,uHor,uSun,uSunDir;uniform float uT,uCl,uDisc,uDay;uniform sampler2D uNoise;
vec3 sky0(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uMid,smoothstep(0.,.22,y));c=mix(c,uTop,smoothstep(.12,.75,y));
 float s=max(dot(d,uSunDir),0.);c+=uSun*(pow(s,6.)*.16+pow(s,48.)*.22)*uDisc*mix(.55,1.,uDay);return c;}
float cl(vec2 p){return texture2D(uNoise,p).b*.62+texture2D(uNoise,p*2.7+vec2(.3,.1)).a*.26+texture2D(uNoise,p*7.3).b*.12;}
vec3 sky1(vec3 d,vec3 c){float y=max(d.y,0.);vec2 p=d.xz/(y+.16)*.085+vec2(uT*.0011,uT*.0004);
 float n=cl(p),k=mix(.66,.36,uCl),a=smoothstep(k,k+.2,n)*smoothstep(.015,.2,y);
 float l=clamp((n-cl(p+normalize(uSunDir.xz+vec2(.001))*.018))*3.2+.62,0.,1.2);
 vec3 lit=mix(uHor,uSun,.5)*mix(.5,1.08,uDay),dark=mix(uMid,uTop,.45)*mix(.75,.92,uDay);
 return mix(c,mix(dark,lit,l),a*.88);}
`;
// Небо
const sky=new Mesh(new THREE.SphereGeometry(4000,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,
 vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:SKY+`varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=sky0(d);float s=dot(d,uSunDir);
 float r=mix(.99955,.99985,uDay);c=mix(c,mix(vec3(.93,.95,1.),vec3(1.,.97,.88),uDay),smoothstep(r-.00012,r+.00005,s)*uDisc);
 c+=uSun*pow(max(s,0.),900.)*.35*uDisc;c=sky1(d,c);gl_FragColor=vec4(c,1.);}`}));
sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
// Звёзды
const sg=new THREE.BufferGeometry,sp=[],ss=[];for(let i=0;i<1700;i++){const y=rnd()*.98+.02,a=rnd()*6.283,r=Math.sqrt(1-y*y);sp.push(r*Math.cos(a)*3000,y*3000,r*Math.sin(a)*3000);ss.push(Math.pow(rnd(),5)*3.4+1)}
sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));sg.setAttribute('s',new THREE.Float32BufferAttribute(ss,1));
const stars=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:U.uT,a:{value:0}},
 vertexShader:'attribute float s;uniform float uT;varying float v;void main(){v=.65+.35*sin(uT*1.7+position.x);vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_PointSize=s*1.5;}',
 fragmentShader:'uniform float a;varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.86,.92,1.),a*v*smoothstep(.5,.05,d));}'}));
stars.frustumCulled=false;stars.renderOrder=-9;scene.add(stars);

// Свет
const hemi=new THREE.HemisphereLight(0xffffff,0x6b6250,1),sun=new THREE.DirectionalLight(0xffffff,3);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:10,far:400});sun.shadow.bias=-.0006;sun.shadow.normalBias=.25;
scene.add(hemi,sun,sun.target);

// Рельеф
const terr=W.terr=[];
const tmat=new THREE.MeshLambertMaterial;tmat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uNoise:U.uNoise,uSand:U.uSand,uGrass:U.uGrass,uGrass2:U.uGrass2,uLine:U.uLine,uSnow:U.uSnow,uIce:U.uIce});
 s.vertexShader='varying vec3 vP,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;vN=normal;');
 s.fragmentShader='varying vec3 vP,vN;uniform sampler2D uNoise;uniform vec3 uSand,uGrass,uGrass2;uniform float uLine,uSnow,uIce;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 float a=texture2D(uNoise,vP.xz*.013).b,b=texture2D(uNoise,vP.xz*.11).a,f=texture2D(uNoise,vP.xz*.55).b,up=normalize(vN).y;
 vec3 sand=uSand*(.82+.3*b)*(.9+.2*f);sand*=mix(.55,1.,smoothstep(.15,1.1,vP.y+b*.5));
 vec3 gr=mix(uGrass,uGrass2,smoothstep(.35,.75,a*.6+b*.5))*(.62+.62*f);
 float st=texture2D(uNoise,vec2(vP.x+vP.z,vP.y*3.)*.035).b;vec3 rock=mix(vec3(.13,.12,.115),vec3(.36,.33,.3),st*.7+f*.3);
 vec3 c=mix(sand,gr,smoothstep(uLine-.35,uLine+.5,vP.y+(b-.5)*1.6));
 c=mix(rock,c,smoothstep(.68,.84,up+(b-.5)*.16));
 float hi=smoothstep(24.,34.,vP.y+(a-.5)*18.)*smoothstep(.5,.72,up);
 float sn=max(hi,uSnow*smoothstep(.55,.8,up+(b-.5)*.2)*smoothstep(.2,1.3,vP.y+b*.6-(uIce*.8)));
 c=mix(c,vec3(.83,.88,.95)*(.9+.14*f),sn);diffuseColor.rgb=c;`)};
ISL.forEach((I,i)=>{const n=i?(i==3?110:72):150,sz=I[2]*2.9,g=new THREE.PlaneGeometry(sz,sz,n,n);g.rotateX(-Math.PI/2);const p=g.attributes.position;
 for(let k=0;k<p.count;k++)p.setY(k,hIsl(i,p.getX(k)+I[0],p.getZ(k)+I[1]));g.computeVertexNormals();
 const m=new Mesh(g,tmat);m.position.set(I[0],0,I[1]);m.receiveShadow=true;m.castShadow=!i;m.userData.isl=i;scene.add(m);terr.push(m)});

// Море: отражение сцены, отражение неба, глубина, пена у берега, лёд
const mirror=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType});U.uMir.value=mirror.texture;
const wg=new THREE.CircleGeometry(3800,64);wg.rotateX(-Math.PI/2);
const water=W.water=new Mesh(wg,new THREE.ShaderMaterial({uniforms:U,vertexShader:'uniform mat4 uMirM;varying vec3 vW;varying vec4 vM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vM=uMirM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:SKY+`uniform vec3 uDeep,uShal;uniform float uWave,uIce,uFar,uNear,uMirOn,uFlash,uBeamI;uniform vec2 uBeamDir;uniform sampler2D uMir;uniform vec4 uIsl[5];varying vec3 vW;varying vec4 vM;
 vec3 aces(vec3 x){x*=.62;return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 p=vW.xz;vec3 E=cameraPosition-vW;float D=length(E);E/=D;
 vec2 n=(texture2D(uNoise,p*.011+uT*vec2(.006,.004)).rg+texture2D(uNoise,p*.027-uT*vec2(.009,.005)).rg+texture2D(uNoise,p*.083+uT*vec2(.012,-.016)).rg+texture2D(uNoise,p*.0031+uT*.002).rg)-2.;
 float at=mix(1.,.28,smoothstep(40.,900.,D))*uWave*(1.-uIce*.93);vec3 N=normalize(vec3(-n.x*.46*at,1.,-n.y*.46*at));
 int best=0;float bd=9.;for(int i=0;i<5;i++){float q=length(p-uIsl[i].xy)/uIsl[i].z;if(q<bd){bd=q;best=i;}}
 float t=-1.,R=62.;if(bd<2.2){for(int i=0;i<5;i++)if(i==best){vec2 q=p-uIsl[i].xy;float a=atan(q.y,q.x),k=float(i);R=uIsl[i].z;t=1.-length(q)/(R*(1.+.13*sin(2.*a+1.+k)+.08*sin(3.*a+2.2+k*2.)+.04*sin(5.*a+k)));}}
 float m=-t*R;// метры до берега
 float nz=texture2D(uNoise,p*.03+uT*.006).b,fz=texture2D(uNoise,p*.12-uT*.01).a;
 float dep=1.-exp(-max(m,0.)*.075*(.8+.4*nz));
 vec3 base=mix(uShal,uDeep,dep);base*=.86+.28*nz;
 vec3 r=reflect(-E,N);r.y=abs(r.y)+.015;r=normalize(r);vec3 S=sky1(r,sky0(r));
 if(uMirOn>.5){vec2 uv=vM.xy/vM.w+N.xz*vec2(.05,.11)*(1.+10./D);vec4 M=texture2D(uMir,uv);S=mix(S,pow(aces(M.rgb/max(M.a,.001)),vec3(.4545)),clamp(M.a,0.,1.)*.92);}
 float F=.035+.965*pow(1.-max(dot(E,N),0.),4.6);F=mix(F,F*.5+.08,uIce);
 vec3 c=mix(base,S,clamp(F,0.,.94));
 float sp=pow(max(dot(r,uSunDir),0.),mix(420.,900.,uDay))+.12*pow(max(dot(r,uSunDir),0.),60.);c+=uSun*sp*1.5*uDisc*(1.-uIce*.6);
 float w=.5+.5*sin(m*.95+uT*.75+nz*7.);float foam=smoothstep(.72,.98,w)*smoothstep(8.5,.5,m)*smoothstep(.36,.62,fz);foam=max(foam,smoothstep(1.5,.1,m+(fz-.5)*2.2));
 foam*=step(0.,m+1.5)*(1.-uIce);foam=max(foam,smoothstep(.735,.86,nz*.6+fz*.5)*.35*smoothstep(1.,1.6,uWave)*(1.-uIce));
 c=mix(c,mix(uHor,vec3(1.),.45)*mix(.42,1.,uDay),foam*.85);
 float fl=texture2D(uNoise,p*.016).b,cr=smoothstep(.035,.0,abs(texture2D(uNoise,p*.021+.3).a-.5));vec3 ice=mix(mix(uHor,uMid,.5),vec3(.86,.93,.97),.45)*mix(.42,1.,uDay);
 float im=uIce*smoothstep(.36,.43,fl+smoothstep(60.,0.,m)*.3-uIce*.02+.02);c=mix(c,ice*(.8+.22*fz)+cr*.1+S*.1,im*.9);
 vec2 bv=normalize(p-vec2(17.,-15.));float bm=max(pow(max(dot(bv,uBeamDir),0.),220.),pow(max(dot(bv,-uBeamDir),0.),220.));c+=vec3(1.,.87,.6)*bm*uBeamI*.2*smoothstep(330.,40.,length(p));
 c=mix(c,sky0(normalize(vec3(-E.x,.012,-E.z))),smoothstep(uNear,uFar,D));gl_FragColor=vec4(c,1.);}`}));
scene.add(water);
const mc=new THREE.PerspectiveCamera,mirHide=W.mirHide=[sky,stars];
const bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),clip=new THREE.Plane(new V3(0,1,0),.05);
function renderMirror(){
  mc.copy(camera,false);mc.position.y=-camera.position.y;const d=new V3;camera.getWorldDirection(d);d.y=-d.y;mc.up.set(0,1,0);mc.lookAt(d.add(mc.position));mc.updateMatrixWorld();
  U.uMirM.value.copy(bias).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
  const vis=mirHide.map(o=>o.visible);mirHide.forEach(o=>o.visible=false);water.visible=false;
  const a=renderer.getClearAlpha(),sh=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.clippingPlanes=[clip];
  const fh=scene.fog.color.clone();renderer.setRenderTarget(mirror);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,mc);renderer.setRenderTarget(null);
  renderer.clippingPlanes=[];renderer.shadowMap.autoUpdate=sh;renderer.setClearAlpha(a);scene.fog.color.copy(fh);mirHide.forEach((o,i)=>o.visible=vis[i]);water.visible=true}

// Маяк
const L=W.lighthouse=new Group;L.position.set(LH.x,9.0,LH.z);scene.add(L);
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};W.tex=tex;
const wall=tex(512,1024,(c,w,h)=>{c.fillStyle='#efe9dd';c.fillRect(0,0,w,h);
  c.fillStyle='#a8382c';[[.2,.36],[.56,.72]].forEach(([a,b])=>c.fillRect(0,a*h,w,(b-a)*h));
  for(let y=0;y<h;y+=16)for(let x=(y/16%2)*16;x<w;x+=32){c.fillStyle=`rgba(${rnd()<.5?'40,25,20':'255,250,240'},${rnd()*.09})`;c.fillRect(x,y,31,15);c.fillStyle='rgba(60,45,40,.07)';c.fillRect(x,y+15,32,1);c.fillRect(x+31,y,1,16)}
  for(let i=0;i<150;i++){const x=rnd()*w,y=rnd()*h,l=40+rnd()*190,g=c.createLinearGradient(0,y,0,y+l);g.addColorStop(0,`rgba(80,60,45,${.05+rnd()*.12})`);g.addColorStop(1,'rgba(80,60,45,0)');c.fillStyle=g;c.fillRect(x,y,1+rnd()*5,l)}
  const g=c.createLinearGradient(0,h*.82,0,h);g.addColorStop(0,'rgba(70,75,55,0)');g.addColorStop(1,'rgba(70,75,55,.45)');c.fillStyle=g;c.fillRect(0,h*.82,w,h*.18)});
wall.wrapS=THREE.RepeatWrapping;
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.85,...o});W.M=M;
const add=W.add=(g,geo,mat,x=0,y=0,z=0,f)=>{const m=new Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;f&&f(m);g.add(m);return m};
const cyl=W.cyl=(a,b,h,n=24,o=false)=>new THREE.CylinderGeometry(a,b,h,n,1,o),box=W.box=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
const dark=M(0x24282e,{metalness:.5,roughness:.5}),stone=M(0x8b857b),red=M(0x9c3226,{roughness:.55,metalness:.15}),white=M(0xe9e4d8),glow=W.winMat=new THREE.MeshStandardMaterial({color:0x2b2418,emissive:0xffb85c,emissiveIntensity:1,roughness:.4});
add(L,cyl(4.6,5.3,1.7,32),stone,0,.4);add(L,cyl(4.15,4.35,.4,32),white,0,1.4);
{const pts=[];for(let i=0;i<=20;i++){const t=i/20;pts.push(new THREE.Vector2(mix(3.35,2.05,Math.pow(t,.8)),t*19))}add(L,new THREE.LatheGeometry(pts,40),new THREE.MeshStandardMaterial({map:wall,roughness:.82}),0,1.5)}
add(L,cyl(2.75,2.15,.9,32),white,0,20.8);add(L,cyl(3.15,3.15,.22,32),dark,0,21.35);
for(const[r,y,n]of[[3.0,21.4,20]]){for(let i=0;i<n;i++){const a=i/n*6.283;add(L,cyl(.035,.035,1.1,5),dark,Math.cos(a)*r,y+.55,Math.sin(a)*r)}for(const h of[.4,.75,1.1])add(L,new THREE.TorusGeometry(r,.04,5,40),dark,0,y+h,0,m=>m.rotation.x=Math.PI/2)}
add(L,cyl(1.75,1.75,.8,24),white,0,21.8);
const glass=new THREE.MeshStandardMaterial({color:0xcfe6ee,transparent:true,opacity:.2,roughness:.05,metalness:.2,depthWrite:false,side:THREE.DoubleSide});
add(L,cyl(1.62,1.62,2.3,16,true),glass,0,23.3,0,m=>m.castShadow=false);for(let i=0;i<8;i++){const a=i/8*6.283;add(L,cyl(.055,.055,2.3,6),dark,Math.cos(a)*1.64,23.3,Math.sin(a)*1.64)}
add(L,cyl(1.85,1.85,.18,24),dark,0,24.5);add(L,new THREE.SphereGeometry(1.8,28,12,0,6.283,0,1.5708),red,0,24.55,0,m=>m.scale.y=.85);add(L,new THREE.SphereGeometry(.26,12,10),dark,0,26.2);add(L,cyl(.03,.05,1.5,6),dark,0,26.9);
for(const[a,y]of[[1.1,6],[1.1,11.5],[1.1,17],[-.4,8.8],[-.4,14.2]]){const r=mix(3.35,2.05,Math.pow((y-1.5)/19,.8));const f=new Group;f.position.set(Math.sin(a)*r,y,Math.cos(a)*r);f.rotation.y=a;L.add(f);add(f,box(.95,1.45,.3),white);add(f,box(.62,1.1,.34),glow);add(f,box(.06,1.1,.38),dark);add(f,box(.62,.06,.38),dark)}
{const d=new Group;d.rotation.y=.35;L.add(d);add(d,box(1.9,2.9,.7),white,0,2.9,3.1);add(d,box(1.25,2.35,.74),M(0x2b4a63,{roughness:.6}),0,2.72,3.14);add(d,new THREE.SphereGeometry(.08,8,8),M(0xc9a24a,{metalness:.8,roughness:.3}),.42,2.7,3.54);for(let i=0;i<4;i++)add(d,box(2.6,.35,.7),stone,0,1.25-i*.35,3.7+i*.6)}
// домик смотрителя
{const h=new Group;h.position.set(-8.3,-.4,1.2);h.rotation.y=.5;L.add(h);add(h,box(5.4,3,4),white,0,1.4);const rs=new THREE.Shape([new THREE.Vector2(-2.5,0),new THREE.Vector2(0,2),new THREE.Vector2(2.5,0)]);
 const rg=new THREE.ExtrudeGeometry(rs,{depth:5.9,bevelEnabled:false});add(h,rg,red,-2.95,2.85,0,m=>m.rotation.y=Math.PI/2);add(h,box(.7,1.6,.7),stone,1.5,4.4,-.4);
 for(const x of[-1.6,1.6]){add(h,box(1.15,1.25,.15),white,x,1.6,2.02);add(h,box(.95,1.05,.2),glow,x,1.6,2.03);add(h,box(.06,1.05,.25),white,x,1.6,2.04)}add(h,box(1,2,.2),M(0x2b4a63),0,1,2.03)}
// фонарь и лучи
const LY=23.3,lamp=W.lamp=new Group;lamp.position.y=LY;L.add(lamp);
const lens=new Mesh(new THREE.SphereGeometry(.62,16,12),new THREE.MeshBasicMaterial({color:0xfff0c8,fog:false}));lamp.add(lens);
const beamM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{i:{value:1},L:{value:200}},
 vertexShader:'varying vec3 n,v;varying float l;void main(){l=position.z;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform float i,L;varying vec3 n,v;varying float l;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.6);float f=exp(-l/(L*.42))*smoothstep(0.,2.,l)*smoothstep(L*1.6,L*.8,l);gl_FragColor=vec4(vec3(1.,.88,.62)*e*f*i,1.);}'});
for(const s of[0,Math.PI]){const g=new THREE.CylinderGeometry(17,.55,320,72,14,true);g.rotateX(Math.PI/2);g.translate(0,0,160);const m=new Mesh(g,beamM);m.rotation.y=s;m.rotation.x=.0;m.frustumCulled=false;lamp.add(m);mirHide.push(m)}
const gt=W.glowTex=tex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.16,'rgba(255,255,255,.6)');g.addColorStop(.42,'rgba(255,255,255,.15)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
W.glowSprite=(c,s,o=1)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:c,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:o,fog:false}));m.scale.setScalar(s);return m};
const flare=W.glowSprite(0xffdf9e,15);flare.position.copy(L.position).add(new V3(0,LY,0));scene.add(flare);
const spot=new THREE.SpotLight(0xffe2a8,0,190,.16,.7,1.1);spot.position.copy(flare.position);scene.add(spot,spot.target);
const lampL=new THREE.PointLight(0xffd79a,0,38,1.4);lampL.position.copy(flare.position);scene.add(lampL);

// Камни у воды
W.reseed(31);{const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position,v=new V3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=.78+.5*noiseH((v.x*.13+.5)%1,(v.y*.13+v.z*.17+.5)%1);v.multiplyScalar(n*(1+.12*Math.sin(v.y*5+v.x*3)));p.setXYZ(i,v.x,v.y*.75,v.z)}g.computeVertexNormals();
 const im=W.rocks=new THREE.InstancedMesh(g,tmat,150),o=new THREE.Object3D;const rk=M(0x6f6a62,{roughness:.95});rk.onBeforeCompile=tmat.onBeforeCompile&&null;im.material=new THREE.MeshStandardMaterial({color:0x77716a,roughness:.95,flatShading:true});
 for(let i=0;i<150;i++){let x,z,t,k,g=0;do{k=i<90?0:1+Math.floor((i-90)/15);const I=ISL[k],a=rnd()*6.283,r=I[2]*(.75+rnd()*.5);x=I[0]+Math.cos(a)*r;z=I[1]+Math.sin(a)*r;t=shore(k,x,z)}while((t<-.09||t>.07||(k==0&&Math.atan2(z,x)>.6&&Math.atan2(z,x)<2.4))&&g++<60);
  o.position.set(x,H(x,z)+.1,z);const s=.5+Math.pow(rnd(),3)*2.7;o.scale.set(s*(.8+rnd()*.5),s*(.6+rnd()*.5),s);o.rotation.set(rnd()*.5,rnd()*6,rnd()*.5);o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.castShadow=im.receiveShadow=true;im.frustumCulled=false;scene.add(im)}

// Закрытые острова скрыты целиком, пока до них не достал луч
W.showIsl=on=>{let n=0;ISL.forEach((I,i)=>{const v=!i||!!on[i];terr[i].visible=v;U.uIsl.value[i].z=v?I[2]:.001;if(i&&v)n++});W.rocks.count=90+15*n;if(W.gate)W.gate.visible=!!on[4]};

// Трава
W.reseed(77);const GN=W.grassN=innerWidth<700?16000:34000,gg=new THREE.BufferGeometry;gg.setAttribute('position',new THREE.Float32BufferAttribute([-.05,0,0,.05,0,0,-.035,.3,.05,.035,.3,.05,0,.72,.24],3));gg.setIndex([0,1,2,1,3,2,2,3,4]);gg.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0],3));
const gm=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});gm.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.uT,uGrass:U.uGrass,uGrass2:U.uGrass2,uSnow:U.uSnow,uLine:U.uLine,uGN:W.uGN});
 s.vertexShader='uniform float uT,uGN,uLine;varying float vy,vr;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);vy=position.y;vr=fract(o.x*7.31+o.z*3.17);
 transformed.y*=step(vr,uGN)*smoothstep(uLine,uLine+.8,o.y);float w=sin(uT*1.6+o.x*.22+o.z*.17)*.5+sin(uT*3.1+o.x*.7)*.18;transformed.x+=w*.3*vy*vy;`);
 s.fragmentShader='uniform vec3 uGrass,uGrass2;uniform float uSnow;varying float vy,vr;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <color_fragment>','diffuseColor.rgb=mix(mix(uGrass,uGrass2,fract(vr*5.))*(.72+.75*vy),vec3(.85,.9,.95),uSnow*.6*vy);')};
W.uGN={value:1};const grass=W.grass=new THREE.InstancedMesh(gg,gm,GN);{const o=new THREE.Object3D;let i=0;while(i<GN){const a=rnd()*6.283,r=Math.sqrt(rnd())*62,x=Math.cos(a)*r,z=Math.sin(a)*r,y=H(x,z);if(y<1.3||Math.hypot(x-LH.x,z-LH.z)<5.2||Math.hypot(x-LH.x+8.3,z-LH.z-1.2)<3.6)continue;if(noiseH((x/50%1+1)%1,(z/50%1+1)%1)<.4&&rnd()<.75)continue;
 o.position.set(x,y-.05,z);o.rotation.y=rnd()*6.3;const s=.5+rnd()*.7;o.scale.set(s*1.5,s,s);o.updateMatrix();grass.setMatrixAt(i++,o.matrix)}}grass.receiveShadow=true;grass.frustumCulled=false;scene.add(grass);mirHide.push(grass);

// Осадки и летучие частицы вокруг камеры
const PN=1400,pg=new THREE.BufferGeometry,pp=new Float32Array(PN*3);for(let i=0;i<PN*3;i++)pp[i]=rnd();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
const part=(frag,size,vel,opt={})=>{const u={uT:U.uT,a:{value:0},c:{value:new Color(opt.c||0xffffff)},pr:{value:1},ct:{value:new V3}};const m=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:opt.add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:u,
 vertexShader:`uniform float uT,pr;uniform vec3 ct;varying float r;void main(){r=fract(position.x*91.7+position.y*37.);vec3 B=vec3(${opt.b||'70.,46.,70.'});vec3 q=position*B+uT*vec3(${vel})*(.7+.6*r)+vec3(sin(uT*.9+r*40.),${opt.add?'sin(uT*.7+r*70.)':'0.'},cos(uT*.7+r*30.))*${opt.w||'0.'};
 q=mod(q-ct+B*.5,B)-B*.5+ct;${opt.add?'q.y=max(q.y,.6);':''}vec4 p=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(${size}.*pr/max(-p.z,1.5),46.*pr);}`,
 fragmentShader:`uniform vec3 c;uniform float a,uT;varying float r;void main(){vec2 p=gl_PointCoord-.5;${frag}}`}));m.frustumCulled=false;m.visible=false;m.renderOrder=5;scene.add(m);mirHide.push(m);m.U=u;m.to=0;return m};
W.parts={rain:part('float k=smoothstep(.06,.0,abs(p.x+p.y*.06))*smoothstep(.5,.1,abs(p.y));gl_FragColor=vec4(c,a*k*.5);',260,'1.5,-34.,0.',{c:0xc4d6ea}),
 snow:part('gl_FragColor=vec4(c,a*smoothstep(.5,.15,length(p))*.9);',150,'.8,-2.6,.4',{w:'1.2'}),
 petals:part('float g=uT*(1.+r)+r*9.;p=mat2(cos(g),-sin(g),sin(g),cos(g))*p;p.y*=1.4+.8*sin(g*1.3);if(length(p)>.42||r>.42)discard;gl_FragColor=vec4(c*(.82+.3*r),a);',210,'1.6,-1.5,.5',{c:0xf6b8cb,w:'1.6'}),
 flies:part('if(r>.16)discard;float b=.5+.5*sin(uT*2.+r*400.);gl_FragColor=vec4(c*b,a*smoothstep(.5,.0,length(p)));',330,'.15,0.,.1',{c:0xd8f07a,add:1,w:'2.2',b:'64.,9.,64.'})};

W.resize=(w,h,off=0)=>{W.w=w;W.h=h;renderer.setPixelRatio(W.pr);renderer.setSize(w,h,false);camera.aspect=w/h;W.off=off};
W.pr=Math.min(devicePixelRatio||1,1.75);W.mirrorOn=true;W.shift=0;W.shiftT=0;
const lerpA=(a,b,k)=>{for(let i=0;i<3;i++)a[i]+=(b[i]-a[i])*k},sd=new V3,bd2=new V3;let frame=0;
W.step=dt=>{W.time+=dt;U.uT.value=W.time;const k=1-Math.exp(-dt*1.7);
  for(const q in tgt){if(Array.isArray(tgt[q])){if(!cur[q]||cur[q]===tgt[q])cur[q]=[...(cur[q]||tgt[q])];lerpA(cur[q],tgt[q],k)}else if(q==='far')cur.far*=Math.pow(tgt.far/cur.far,k);else cur[q]=mix(cur[q]??tgt[q],tgt[q],k)}
  const c=cur;U.uTop.value.fromArray(c.top);U.uMid.value.fromArray(c.mid);U.uHor.value.fromArray(c.hor);U.uSun.value.fromArray(c.sun);U.uDeep.value.fromArray(c.deep);U.uShal.value.fromArray(c.shal);
  const az=c.az,el=c.el;sd.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));U.uSunDir.value.copy(sd);
  const day=W.day=1-clamp(c.stars*1.2-.2);U.uDay.value=day;U.uCl.value=c.cl;U.uDisc.value=c.disc;U.uWave.value=c.wave;U.uIce.value=c.ice;U.uSnow.value=c.snowC;U.uLine.value=c.sandLine;W.uGN.value=c.grassN;
  for(const[n,u]of[['sand','uSand'],['grass','uGrass'],['grass2','uGrass2']])U[u].value.setRGB(...c[n],THREE.SRGBColorSpace);
  scene.fog.color.setRGB(...c.hor,THREE.SRGBColorSpace);scene.fog.far=U.uFar.value=c.far;scene.fog.near=U.uNear.value=c.far*.3;
  hemi.color.setRGB(...c.hemi,THREE.SRGBColorSpace);hemi.intensity=c.hemiI;sun.color.setRGB(...c.sun,THREE.SRGBColorSpace);sun.intensity=c.sunI*sm(0,.06,el);
  sd.y=Math.max(sd.y,.2);sd.normalize();sun.position.copy(sd).multiplyScalar(190);sun.target.position.set(0,2,0);
  renderer.toneMappingExposure=c.exp;stars.material.uniforms.a.value=c.stars;stars.visible=c.stars>.02;
  const ba=W.time*.42;lamp.rotation.y=ba;U.uBeamDir.value.set(Math.sin(ba),Math.cos(ba));U.uBeamI.value=c.beam;beamM.uniforms.i.value=c.beam*(W.dim?.12:.5);
  bd2.copy(camera.position).sub(flare.position).normalize();const fa=Math.pow(Math.abs(bd2.x*Math.sin(ba)+bd2.z*Math.cos(ba)),24);
  flare.material.opacity=clamp(c.beam*(.5+.9*fa));flare.scale.setScalar(9+c.beam*8+fa*34*c.beam);
  spot.target.position.set(flare.position.x+Math.sin(ba)*60,4,flare.position.z+Math.cos(ba)*60);spot.intensity=c.beam*420;lampL.intensity=c.beam*55;
  glow.emissiveIntensity=mix(2.2,.12,sm(.25,.95,day*(1-.4*(c.gray||0)))*(el>.3?1:.35));
  water.position.y=Math.sin(W.time*.75)*.07*(1-c.ice);
  const P_=W.parts,set=(m,v)=>{m.to=v;const a=m.U.a;a.value=mix(a.value,v,k);m.visible=a.value>.02;m.U.ct.value.copy(camera.position);m.U.pr.value=W.pr*W.h/900};
  set(P_.rain,c.rain>.5?1:0);set(P_.snow,c.snow>.5?1:0);set(P_.petals,W.petals||0);set(P_.flies,W.flies&&day<.7?1:0);
  for(const f of W.fx)f(dt,W.time)};
W.render=()=>{W.shift+=(W.shiftT-W.shift)*.12;camera.setViewOffset(W.w,W.h,(W.shiftX||0)*W.w,W.shift*W.h,W.w,W.h);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  U.uMirOn.value=W.mirrorOn?1:0;if(W.mirrorOn)renderMirror();renderer.render(scene,camera);frame++};
return W};
