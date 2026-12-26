import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id), val=id=>+$(id).value, pi=Math.PI,V=T.Vector3;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.04,130),view=$('view');
let gl;
try{gl=new T.WebGLRenderer({antialias:true})}catch(e){view.innerHTML='<p>WebGL 2 is required. Try opening this file in a browser with graphics acceleration enabled.</p>';throw e}
view.append(gl.domElement);gl.setPixelRatio(Math.min(2,devicePixelRatio));
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
const orbit=new OrbitControls(cam,gl.domElement);orbit.maxPolarAngle=pi*.495;orbit.minDistance=1;orbit.maxDistance=25;
scene.background=new T.Color(0xece6d7);scene.fog=new T.Fog(0xece6d7,12,32);
scene.add(new T.HemisphereLight(0xfffaff,0xe5caa0,1.8));
const sun=new T.DirectionalLight(0xfff3da,2.35);sun.position.set(-4,9,5);scene.add(sun);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.012;
const iron=0x334146,black=0x222a2c,green=0x197460,gold=0xf09825,metal=0xb9c6c8,white=0xf7e9c5;
function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
function part(p,geometry,color,x,y,z){
 let m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.68}));p.add(m);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m
}
function box(p,c,x,y,z,w,h,d){return part(p,new T.BoxGeometry(w,h,d),c,x,y,z)}
function cyl(p,c,x,y,z,r,h,side=false){let m=part(p,new T.CylinderGeometry(r,r,h,36),c,x,y,z);if(side)m.rotation.x=pi/2;return m}
function link(p,c,r){
 const m=cyl(p,c,0,0,0,r,1);
 return (a,b)=>{let v=b.clone().sub(a);m.scale.y=v.length();m.position.lerpVectors(a,b,.5);m.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize())}
}
const floor=box(scene,0xd4be98,0,-.061,0,100,.12,100);floor.castShadow=false;
const grid=new T.GridHelper(32,32,0x927c57,0x927c57);grid.material.transparent=true;grid.material.opacity=.25;scene.add(grid);
// Tractor, tires, raised tread blocks and wheel hubs
const tractor=group(scene);
box(tractor,iron,2.48,.76,0,3.55,.48,.83);
box(tractor,green,3.28,1.31,0,1.99,.83,1.06);
box(tractor,green,3.3,1.78,0,1.94,.13,1.1);
box(tractor,black,4.29,1.38,0,.06,.65,.94);
box(tractor,iron,4.44,.72,0,.45,.35,1.27);
for(let j=-4;j<=4;j++)box(tractor,iron,4.33,1.36,j*.09,.035,.46,.034);
for(const s of [-1,1]){
 for(const [x,r,w] of [[1.46,.91,.49],[3.78,.61,.39]]){
  const g=group(tractor,x,r,s*.9);
  cyl(g,black,0,0,0,r-.05,w,true);
  for(let i=0;i<28;i++){
   const t=group(g);t.rotation.z=i*pi/14;
   for(let k of [-1,1])box(t,0x303638,0,r-.052,w*k*.24,r*.123,.1,w*.54).rotation.y=k*.41;
  }
  cyl(g,white,0,0,s*w*.5,r*.55,.05,true);cyl(g,green,0,0,s*(w*.5+.03),r*.42,.06,true);
  cyl(g,iron,0,0,s*(w*.5+.06),r*.19,.11,true);
  for(let j=0;j<8;j++)cyl(g,metal,r*.29*Math.cos(j*pi/4),r*.29*Math.sin(j*pi/4),s*(w*.5+.07),.024,.04,true)
 }
 box(tractor,green,1.47,1.91,s*.91,1.49,.1,.62);
 box(tractor,0xc3432c,.73,1.91,s*.93,.04,.13,.24);
 box(tractor,white,4.34,1.61,s*.36,.055,.16,.18);
 for(let j=0;j<3;j++)box(tractor,iron,2.56,.49+.24*j,s*.81,.5,.055,.33);
 for(let j=0;j<6;j++)box(tractor,iron,3.46+j*.1,1.51,s*.54,.055,.29,.025);
 for(let x of [1,2.46])box(tractor,iron,x,2.22,s*.63,.088,1.53,.087);
 box(tractor,iron,2.47,2.63,s*.88,.07,.07,.52);
 box(tractor,black,2.47,2.59,s*1.14,.16,.34,.09);
}
box(tractor,green,1.74,1.4,0,1.68,.48,1.36);
const glass=box(tractor,0x6496a4,1.73,2.26,0,1.46,1.24,1.24);
Object.assign(glass.material,{transparent:true,opacity:.53,depthWrite:false});
box(tractor,black,1.48,1.87,0,.6,.15,.58);box(tractor,black,1.21,2.09,0,.16,.59,.58);
cyl(tractor,iron,2.14,1.87,0,.04,.52);cyl(tractor,black,2.14,2.13,0,.22,.04);
box(tractor,green,1.73,2.96,0,1.82,.15,1.58);cyl(tractor,gold,1.13,3.13,.54,.092,.19);
cyl(tractor,black,2.9,2.08,-.44,.07,1.14);
// Hitch and stabilizers
box(scene,iron,.28,.61,0,.33,.24,2.76);
const feet=[];
for(let s of [-1,1]){
 link(scene,iron,.073)(new V(.16,.57,s*.57),new V(1,.51,s*.41));
 cyl(scene,gold,.28,.81,s*1.32,.115,.72);
 let foot=group(scene,.28,0,s*1.32);feet.push(foot);
 cyl(foot,metal,0,.33,0,.075,.61);box(foot,iron,0,.044,0,.38,.088,.38)
}
link(scene,iron,.07)(new V(.12,.74,0),new V(.91,1.25,0));
cyl(scene,iron,0,.67,0,.35,.21);cyl(scene,gold,0,.82,0,.31,.13);
const turret=group(scene,0,.98),arm=group(turret),wrist=group(turret),blade=group(wrist,0,-.98);
box(turret,gold,0,.21,0,.32,.74,.38);
cyl(turret,black,0,0,0,.11,.49,true);
box(arm,gold,-.73,0,0,1.46,.23,.29);
box(arm,iron,-1.41,0,0,.12,.26,.33);
const inner=box(arm,iron,0,0,0,1,.165,.2);
const barrel=link(turret,gold,.079),rod=link(turret,metal,.044);
cyl(turret,iron,0,.52,0,.074,.46,true);cyl(arm,iron,-1.23,.12,0,.072,.37,true);
cyl(wrist,gold,0,0,0,.16,.34,true);cyl(wrist,iron,0,0,0,.08,.38,true);
box(wrist,iron,0,-.335,0,.15,.67,.16);
cyl(wrist,gold,0,-.56,0,.145,.14);
for(let j=0;j<12;j++){
 let a=(j-5.5)*.114;
 box(blade,gold,0,.27+.4*Math.sin(a),.4*(1-Math.cos(a)),.84,.052,.065).rotation.x=a
}
box(blade,iron,0,.035,.08,.88,.07,.09);
for(let j=-3;j<=3;j++)cyl(blade,metal,j*.115,.045,.132,.014,.023,true);
// Swept strip and illustrative spoil ridge
let track=group(scene);
function trace(radius,fraction){
 while(track.children.length){let o=track.children[0];track.remove(o);o.geometry.dispose();o.material.dispose()}
 const pt=(r,a,h)=>new V(-r*Math.cos(a),h,r*Math.sin(a));
 let points=Array.from({length:121},(_,i)=>pt(radius,pi*(i/120-.5),.018));
 let line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineDashedMaterial({color:0x564832,dashSize:.13,gapSize:.08}));
 line.computeLineDistances();track.add(line);
 if(!fraction)return;
 for(const [offset,width,h,c] of [[0,.31,.009,0x87512e],[.42,.16,.105,0xbb7d48]]){
  const vertices=[],index=[];
  for(let j=0;j<=100;j++){
   let a=pi*(fraction*j/100-.5);
   for(let k=-1;k<=1;k++)vertices.push(...pt(radius+offset+width*k,a,k===0?h:.006).toArray());
   if(j)for(let k=0;k<2;k++){let n=3*j+k;index.push(n-3,n,n+1,n-3,n+1,n-2)}
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(index);geo.computeVertexNormals();
  part(track,geo,c,0,0,0).material.side=T.DoubleSide
 }
}
let t=0,manual=false,playing=false,mode=0,dirty=true;
const ramp=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
function pose(){
 let R=val('R'),D=val('D'),B=val('B'),f=manual?0:ramp(4,14);
 let A=manual?val('A'):-90*ramp(1,3)+180*f-90*ramp(16,19);
 let H=manual?val('H'):.32-(.32+D)*(ramp(3,4)-ramp(14,16));
 $('A').value=A;$('H').value=H;
 $('phase').textContent=manual?'Manual':t===0?'Ready':t<1?'Brace':t<3?'Position':t<4?'Lower':t<14?'Cut':t<16?'Lift':t<19?'Return':t<20?'Retract':'Complete';
 $('clock').textContent=manual?'—':t.toFixed(1)+' / 20 s';
 $('time').value=t;
 for(let foot of feet)foot.position.y=manual?0:.3*(1-ramp(0,1)+ramp(19,20));
 turret.rotation.y=A*pi/180;arm.rotation.z=-Math.atan2(H,R);
 inner.scale.x=Math.hypot(R,H)-1.35;inner.position.x=-1.35-inner.scale.x/2;
 wrist.position.set(-R,H,0);blade.rotation.y=-B*pi/180;
 const u=new V(0,.52,0),v=new V(-1.23,.12,0).applyQuaternion(arm.quaternion);
 barrel(u,u.clone().lerp(v,.72/u.distanceTo(v)));rod(u,v);
 $('ram').textContent=u.distanceTo(v).toFixed(3)+' m';
 $('arc').textContent=(pi*R*f).toFixed(2)+' m';
 $('Rout').textContent=R.toFixed(2)+' m';$('Dout').textContent=Math.round(D*100)+' cm';
 $('Aout').textContent=A.toFixed(1)+'°';$('Bout').textContent=B+'°';$('Hout').textContent=Math.round(H*100)+' cm';
 trace(R,f);dirty=true;
 if(mode===3)focusBlade()
}
function focusBlade(){
 const pos=blade.getWorldPosition(new V());cam.position.add(pos.clone().sub(orbit.target));orbit.target.copy(pos);orbit.target.y+=.38;cam.position.y+=.38;orbit.update()
}
function camera(i){
 mode=i;document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('active',i===j));
 const scale=Math.max(1,1.25/cam.aspect);
 orbit.target.set(.73,.95,0);
 cam.position.set(...[[-6.1,4.8,8],[0,11,.003],[0,1.35,11],[-2,1.3,1.8]][i]).multiplyScalar(scale).add(orbit.target);
 if(i===3)focusBlade();orbit.update();dirty=true
}
document.querySelectorAll('nav button').forEach((b,j)=>b.onclick=()=>camera(j));
function play(on){playing=on;$('run').textContent=on?'Pause':manual||!t?'Run cycle':t>=20?'Replay':'Resume'}
$('run').onclick=()=>{if(manual||t>=20)t=0;manual=false;play(!playing);pose()};
$('reset').onclick=()=>{manual=false;t=0;play(false);pose()};
$('time').oninput=()=>{manual=false;t=val('time');play(false);pose()};
for(let id of ['A','H','B','R','D'])$(id).oninput=()=>{if(id==='A'||id==='H'){manual=true;t=0;play(false)}pose()};
orbit.addEventListener('change',()=>dirty=true);
new ResizeObserver(()=>{let w=view.clientWidth,h=view.clientHeight;gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();camera(mode)}).observe(view);
pose();camera(0);
let last=performance.now();
function frame(now){
 if(playing){t=Math.min(20,t+Math.min(.25,(now-last)/1000)*val('speed'));if(t===20)play(false);pose()}
 last=now;if(dirty){gl.render(scene,cam);dirty=false}requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
