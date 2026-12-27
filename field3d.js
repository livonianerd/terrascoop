import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {fieldBeds,index,side,cell} from './mission.mjs';
import {base} from './steering.mjs';
const pi=Math.PI,V=T.Vector3,up=new V(0,1,0);
export function makeView(host,buildRig){
 const renderer=new T.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));host.append(renderer.domElement);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.12,550);
 scene.background=new T.Color(0xcce3ea);scene.fog=new T.Fog(0xdce6dc,95,300);
 const controls=new OrbitControls(cam,renderer.domElement);controls.maxPolarAngle=pi*.47;controls.maxDistance=245;controls.minDistance=4;
 scene.add(new T.HemisphereLight(0xf3fcff,0xf7ddbf,1.9));
 const sun=new T.DirectionalLight(0xffefd6,2.2);sun.position.set(-34,45,16);scene.add(sun);
 const {rig,animate}=buildRig();scene.add(rig);
 const ground=new T.PlaneGeometry(100-cell,100-cell,side-1,side-1);ground.rotateX(-pi/2);ground.translate(50,0,50);
 const pos=ground.attributes.position,colors=new T.BufferAttribute(new Float32Array(side*side*3),3);ground.setAttribute('color',colors);
 const mesh=new T.Mesh(ground,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));scene.add(mesh);
 const halo=new T.Mesh(new T.RingGeometry(3.9,4.18,50),new T.MeshBasicMaterial({color:0xffed80,side:T.DoubleSide}));
 halo.rotation.x=-pi/2;halo.position.y=.15;rig.add(halo);
 const shadow=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x251c13,transparent:true,opacity:.25}));
 shadow.rotation.x=-pi/2;shadow.scale.set(2.8,1.4,1);shadow.position.set(2,.045,0);rig.add(shadow);
 const flowGeo=new T.BufferGeometry(),stream=new T.BufferAttribute(new Float32Array(10000*6),3);
 flowGeo.setAttribute('position',stream);
 const flowLines=new T.LineSegments(flowGeo,new T.LineBasicMaterial({color:0x176fbe,transparent:true,opacity:.86}));
 flowLines.frustumCulled=false;scene.add(flowLines);
 const rainGeo=new T.BufferGeometry(),drops=new T.BufferAttribute(new Float32Array(6000*6),3);
 rainGeo.setAttribute('position',drops);
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0x70bdf0,transparent:true,opacity:.6}));rain.frustumCulled=false;scene.add(rain);
 let width=0,height=0;
 let m,q,beds,owner,phase,staticGroup,route,key='',camera='chase',target;
 const earth=new T.Color(),low=new T.Color(0x91ae68),high=new T.Color(0xe1c384),wet=new T.Color(0x168ac0);
 function render(){if(!host.clientWidth||!m||!q)return;renderer.render(scene,cam)}
 controls.addEventListener('change',render);
 function resize(){
  if(!host.clientWidth)return;
  if(width===host.clientWidth&&height===host.clientHeight)return;
  width=host.clientWidth;height=host.clientHeight;
  cam.aspect=width/height;cam.updateProjectionMatrix();
  renderer.setSize(width,height,false);render()
 }
 new ResizeObserver(resize).observe(host);
 function reset(plan){
  m=plan;key='';beds=fieldBeds(m);owner=new Int32Array(side*side).fill(-1);phase=new Float32Array(side*side);
  if(staticGroup){scene.remove(staticGroup);staticGroup.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
  staticGroup=new T.Group();scene.add(staticGroup);
  const lines=[],arcs=[],boundary=[];
  function point(x,y,h=.07){return new V(x,m.height(x,y)+h,y)}
  function line(points,color,opacity=1){
   const obj=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,opacity,transparent:true}));
   staticGroup.add(obj);return obj
  }
  for(const leg of m.legs){
   const pts=leg.path?.points||[];
   for(let i=1;i<pts.length;i++)lines.push(point(pts[i-1].ax,pts[i-1].ay),point(pts[i].ax,pts[i].ay))
  }
  route=line(lines,0xfff9d5,.5);
  for(let z=0;z<100;z++)boundary.push(point(z,0),point(z+1,0),point(z,100),point(z+1,100),point(0,z),point(0,z+1),point(100,z),point(100,z+1));
  line(boundary,0x58432e);
  m.sites.forEach((s,k)=>{
   for(let j=0;j<32;j+=2)for(const a of [j,j+1]){
    const th=s.a+a*pi/32;arcs.push(point(s.x+m.p.R*Math.cos(th),s.y+m.p.R*Math.sin(th),.025))
   }
   for(let x=Math.floor((s.x-m.outer-.4)/cell);x<=(s.x+m.outer+.4)/cell;x++)
    for(let y=Math.floor((s.y-m.outer-.4)/cell);y<=(s.y+m.outer+.4)/cell;y++){
     const dx=(x+.5)*cell-s.x,dy=(y+.5)*cell-s.y;
     if(Math.hypot(dx,dy)>m.outer+.3)continue;
     const n=y*side+x;
     owner[n]=k;phase[n]=Math.min(1,Math.max(0,Math.atan2(dy*Math.cos(s.a)-dx*Math.sin(s.a),dx*Math.cos(s.a)+dy*Math.sin(s.a))/pi))
    }
  });
  line(arcs,0x674326);
  for(const o of m.obstacles){
   function add(geo,col,h){const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,flatShading:true}));obj.position.copy(point(o.x,o.y,h));staticGroup.add(obj);return obj}
   if(o.tree){
    add(new T.CylinderGeometry(.17,.35,3.5,8),0x754735,1.6);
    add(new T.IcosahedronGeometry(1.65,1),0x386440,3.6).scale.y=1.4;
    add(new T.IcosahedronGeometry(1.22,1),0x56763d,3.2).position.x+=.7
   }else add(new T.DodecahedronGeometry(o.r),0x746c61,.55).scale.y=.78;
   add(new T.RingGeometry(o.r+.15,o.r+.27,48),0xd66b2d,.1).rotation.x=-pi/2
  }
  const skirt=new T.PlaneGeometry(450,450,100,100);skirt.rotateX(-pi/2);skirt.translate(50,0,50);
  const a=skirt.attributes.position;
  for(let i=0;i<a.count;i++)a.setY(i,m.height(a.getX(i),a.getZ(i))-.5);
  skirt.computeVertexNormals();staticGroup.add(new T.Mesh(skirt,new T.MeshStandardMaterial({color:0xb2b07c})));
 }
 function soil(water,sec){
  const hash=[q.done,Math.round(q.fraction*50),sec].join();
  if(key===hash)return;key=hash;
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   const k=index(x,y),i=y*side+x,b=beds[0][k],n=owner[i];
   const dh=(n>=0&&(n<q.done||n===q.done&&q.fraction>0&&phase[i]<=q.fraction))?beds[1][k]-b:0;
   const depth=water?.[k]||0;pos.setY(i,b+dh+depth);
   earth.copy(high).lerp(low,y/side);
   if(dh)earth.lerp(dh<0?cut:fill,Math.min(1,Math.abs(dh)*24));
   earth.multiplyScalar(.95+.08*(Math.sin(i*137.5)**2));
   if(depth>0)earth.lerp(wet,Math.min(.98,Math.sqrt(depth/.002)));
   colors.setXYZ(i,earth.r,earth.g,earth.b)
  }
  pos.needsUpdate=colors.needsUpdate=true;ground.computeVertexNormals();
 }
 const cut=new T.Color(0x80482a),fill=new T.Color(0xb57538);
 function look(){
  if(!q)return;
  halo.visible=camera==='drone';controls.enabled=camera==='drone';
  if(camera==='chase'){
   const back=new V(-8.5,5.6,5.6).applyQuaternion(rig.quaternion);
   cam.position.copy(rig.position).add(back);cam.lookAt(rig.position.clone().add(new V(0,.6,0)))
  }else if(!target){
   target=new V(50,m.height(50,50),50);controls.target.copy(target);
   cam.position.copy(target).add(new V(0,115,72).multiplyScalar(Math.max(1,1.16/cam.aspect)));controls.update()
  }
 }
 function streams(flux,water,sec){
  flowLines.visible=!!flux&&!!water;
  if(!flowLines.visible)return;
  let n=0;
  // Sample actual net transfers through opposing faces. Streak length is symbolic.
  for(let x=3;x<side-2;x+=4)for(let y=3;y<side-2;y+=4){
   const k=index(x,y),dx=flux[0][k]+flux[0][k-side],dy=-flux[1][k]-flux[1][k-1];
   const norm=Math.hypot(dx,dy);if(norm<.00004)continue;
   const t=((sec/113+x*.371+y*.275)%1)-.5;
   const X=(x+.5)*cell,Z=(y+.5)*cell,H=pos.getY(y*side+x)+.095;
   stream.setXYZ(n++,X+dx*t/norm,H,Z+dy*t/norm);
   stream.setXYZ(n++,X+dx*(t+.55)/norm,H,Z+dy*(t+.55)/norm)
  }
  flowGeo.setDrawRange(0,n);stream.needsUpdate=true
 }
 function draw(plan,state,water,sec,show,flux){
  if(m!==plan){reset(plan);target=null}
  q=state;route.visible=show;soil(water,sec);streams(flux,water,sec);
  const {x,y,a}=q;
  const normal=new V(m.height(x-.5,y)-m.height(x+.5,y),1,m.height(x,y-.5)-m.height(x,y+.5)).normalize();
  rig.position.set(x,m.height(x,y),y);
  rig.quaternion.setFromUnitVectors(up,normal).multiply(new T.Quaternion().setFromAxisAngle(up,pi/2-a));
  animate(q,m.p,base);
  rain.visible=!!water&&sec<m.p.duration*60&&m.p.rate>0;
  if(rain.visible){
   const count=50*m.p.rate;rainGeo.setDrawRange(0,count*2);
   for(let i=0;i<count;i++){
    const X=100*((i*.618034)%1),Z=100*((i*.414214)%1),Y=m.height(X,Z)+10*((i*.173+1-(sec*.0137)%1)%1);
    drops.setXYZ(i*2,X,Y,Z);drops.setXYZ(i*2+1,X,Y+.7,Z)
   }
   drops.needsUpdate=true
  }
  resize();look();render()
 }
 return {draw,set(mode){camera=mode;target=null;resize();look();render()}}
}
