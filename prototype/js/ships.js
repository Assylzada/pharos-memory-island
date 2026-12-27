// Pharos: корабли-воспоминания в море и новые места на острове (этапы 2–3 брифа).
// Корабль стоит по дате записи: новые ближе к маяку, старые дальше. Записи не меняются.
// Старые записи, к которым не возвращались, рисуются бледными парусами: «корабли в тумане».
window.P = window.P || {};
P.buildShips = W => {
const{Group,Mesh,MeshStandardMaterial:MS,BoxGeometry,ConeGeometry,CylinderGeometry,PlaneGeometry,SphereGeometry}=THREE,{scene,height:H}=W;
const LOW=-.42,DAY=864e5,T=Math.PI*2;
const seed=s=>{let x=7;for(const c of String(s))x=(x*31+c.charCodeAt(0))>>>0;return x};
const SAIL={happy:0xf2c94c,laugh:0xf2a02c,think:0x9fb7d9,sad:0x6d7fa3,angry:0xd9695f};
const wood=new MS({color:0x7a4f2e,roughness:.8}),plank=new MS({color:0x9c6b3f,roughness:.85}),grn=new MS({color:0x4f8a4f,roughness:.9}),bark=new MS({color:0x6b4a2e,roughness:.9}),white=new MS({color:0xfbf5ea,roughness:.7});
const FLOWER=[0xf07c8c,0xf6c445,0xffffff,0xb49ef0].map(c=>new MS({color:c,roughness:.6}));
const mesh=(geo,mat,x=0,y=0,z=0,f)=>{const m=new Mesh(geo,mat);m.position.set(x,y,z);f&&f(m);return m};

// ---------- Корабль ----------
const boat=(sail,faded)=>{const g=new Group,cloth=new MS({color:faded?0x9aa3b0:sail,roughness:.9,side:THREE.DoubleSide,transparent:faded,opacity:faded?.55:1});
  g.add(mesh(new BoxGeometry(1.5,.36,.6),wood,0,.1));
  g.add(mesh(new ConeGeometry(.3,.5,4),wood,.95,.1,0,m=>{m.rotation.z=-Math.PI/2;m.scale.set(1,1,.7)}));
  g.add(mesh(new CylinderGeometry(.03,.03,1.6,6),wood,0,.9,0));
  g.add(mesh(new PlaneGeometry(.85,1),cloth,-.05,1,0));
  g.scale.setScalar(1.2);return g};

// ---------- Место в море: ближе к маяку — новее, дальше — старше ----------
const place=(id,days)=>{const a=seed(id)%628/100,r=46+Math.min(150,days*6);for(let k=0;k<50;k++){const rr=r+(k%2?1:-1)*Math.ceil(k/2)*2.5,x=Math.cos(a)*rr,z=Math.sin(a)*rr;if(H(x,z)<-.6)return[x,z,a]}return[Math.cos(a)*r,Math.sin(a)*r,a]};
const ships=W.ships=new Map;
W.syncShips=list=>{const now=Date.now(),ids=new Set(list.map(m=>m.id));
  for(const[id,s]of ships)if(!ids.has(id)){scene.remove(s.g);ships.delete(id)}
  for(const m of list){const days=Math.max(0,(now-m.at)/DAY),old=days>30&&!m.recall;let s=ships.get(m.id);
    if(!s||s.old!==old){if(s)scene.remove(s.g);s={g:boat(SAIL[m.mood]||0xfbf5ea,old),old,o:seed(m.id)%9,id:m.id};scene.add(s.g);ships.set(m.id,s)}
    const[x,z,a]=place(m.id,days);s.g.position.set(x,LOW,z);s.g.rotation.y=-a+Math.PI/2}};
W.fx.push((dt,t)=>{for(const s of ships.values()){s.g.position.y=LOW+Math.sin(t*.9+s.o)*.07;s.g.rotation.z=Math.sin(t*.7+s.o)*.04}});

// ---------- Новые места на острове (этап 3). Появляются по записям, мягко, ничего не обязательно ----------
const used=[],slots=W.slots||[];
const spot=(ok,r0,r1,gap)=>{for(let k=0;k<1200;k++){const a=k*2.39996,r=r0+((k*37)%100)/100*(r1-r0),x=Math.cos(a)*r,z=Math.sin(a)*r,hh=H(x,z);if(!ok(hh))continue;if(used.some(u=>Math.hypot(u[0]-x,u[1]-z)<gap))continue;if(slots.some(s=>Math.hypot(s[0]-x,s[1]-z)<3.5))continue;used.push([x,z]);return[x,z,hh]}return[0,0,0]};
const zones={};
const mk=(k,ok,r0,r1,build)=>{const p=spot(ok,r0,r1,5),g=new Group;build(g);g.position.set(p[0],Math.max(0,p[2]),p[1]);g.visible=false;scene.add(g);zones[k]=g};
// Сад воспоминаний: цветы по кругу и травяная полянка
mk('garden',hh=>hh>1.1,6,22,g=>{g.add(mesh(new CylinderGeometry(1.4,1.5,.05,16),grn,0,.03,0));for(let i=0;i<10;i++){const a=i/10*T,r=.9+(i%2)*.3;g.add(mesh(new SphereGeometry(.12,8,6),FLOWER[i%4],Math.cos(a)*r,.2,Math.sin(a)*r))}});
// Лес забытых историй: несколько деревьев
mk('forest',hh=>hh>1.1,8,24,g=>{for(const[x,z,s]of[[0,0,1],[.9,.6,.8],[-.7,.8,.9]]){g.add(mesh(new CylinderGeometry(.12,.16,.9,6),bark,x,.45*s,z));g.add(mesh(new ConeGeometry(.6*s,1.6*s,8),grn,x,1.5*s,z))}});
// Библиотека эха: павильон с колоннами
mk('library',hh=>hh>1.1,6,22,g=>{g.add(mesh(new BoxGeometry(2.4,.2,2.4),white,0,.1,0));for(const x of[-.9,.9])for(const z of[-.9,.9])g.add(mesh(new CylinderGeometry(.12,.12,1.4,8),white,x,.9,z));g.add(mesh(new ConeGeometry(1.9,.9,4),wood,0,1.85,0,m=>m.rotation.y=Math.PI/4))});
// Гавань важных встреч: причал и лодка у берега
mk('harbor',hh=>hh>.05&&hh<.9,16,30,g=>{g.add(mesh(new BoxGeometry(2.2,.15,.7),plank,0,.1,0));const b=boat(0xf2c94c,false);b.position.set(.3,-.02,1.3);g.add(b)});
W.setZones=on=>{for(const k in zones)zones[k].visible=!!on[k]};
};
