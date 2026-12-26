import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Plot,terrain,N,dx,size} from './hydrology.mjs';
export function mountStorm(snapshot){
 const $=id=>document.getElementById(id),v=id=>+$(id).value,field=$('field');
 let renderer,controls,scenes,plots,active=false,running=false,elapsed=0,last=0,shape,sample;
 const camera=new T.OrthographicCamera(-5,5,5,-5,.1,80);
 const keys=['rate','duration','slope','capacity'];
 const total=()=>v('duration')+15;
 const sand=new T.Color(0xdec49a),cut=new T.Color(0x98582f),berm=new T.Color(0xcd8238);
 const shallow=new T.Color(0x76c8dc),deep=new T.Color(0x126da3),tone=new T.Color(),blue=new T.Color();
 function panel(){
  const scene=new T.Scene();
  scene.add(new T.HemisphereLight(0xffffff,0xffdfb5,1.64));
  const light=new T.DirectionalLight(0xfff9ef,2);light.position.set(-3,6,5);scene.add(light);
  const mesh=new T.PlaneGeometry(8-dx,8-dx,N-1,N-1);mesh.rotateX(-Math.PI/2);
  mesh.setAttribute('color',new T.BufferAttribute(new Float32Array(size*3),3));
  const ground=new T.Mesh(mesh,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));scene.add(ground);
  const drops=new T.BufferGeometry();
  drops.setAttribute('position',new T.BufferAttribute(new Float32Array(6*360),3));
  const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0x196588,opacity:.46,transparent:true}));
  rain.frustumCulled=false;scene.add(rain);
  return {scene,mesh,rain}
 }
 function init(){
  renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  field.append(renderer.domElement);renderer.setClearColor(0xeeeade);
  scenes=[panel(),panel(),panel()];controls=new OrbitControls(camera,renderer.domElement);
  controls.enablePan=false;controls.minZoom=.75;controls.maxZoom=4;controls.maxPolarAngle=Math.PI*.47;
  controls.addEventListener('change',draw);
  new ResizeObserver(resize).observe(field)
 }
 function resize(){
  if(!active||!field.clientWidth)return;
  const w=field.clientWidth,h=field.clientHeight,a=w/3/h;
  renderer.setSize(w,h,false);
  const r=Math.max(4.8,5.5/a);
  Object.assign(camera,{left:-r*a,right:r*a,top:r,bottom:-r});
  camera.updateProjectionMatrix();draw()
 }
 function orient(top){
  camera.position.set(-13,top?800:12,top?0:4);if(top)camera.position.normalize().multiplyScalar(18);
  camera.zoom=1;controls.update();draw()
 }
 function draw(){
  if(!active||!plots)return;
  const w=field.clientWidth/3,h=field.clientHeight;
  $('down').hidden=Math.abs(camera.position.z)>.1||camera.position.x>=0;
  renderer.setScissorTest(true);
  scenes.forEach(({scene},i)=>{
   renderer.setViewport(i*w,0,w,h);renderer.setScissor(i*w,0,w,h);renderer.render(scene,camera)
  })
 }
 function paint(){
  scenes.forEach(({mesh,rain},k)=>{
   const {position,color}=mesh.attributes,{bed,water}=plots[k];
   for(let i=0;i<size;i++){
    const diff=bed[i]-plots[0].bed[i],d=water[i];
    position.setY(i,2*(bed[i]+d));
    tone.copy(sand).lerp(diff<0?cut:berm,Math.min(1,Math.abs(diff)*20));
    blue.copy(shallow).lerp(deep,Math.min(1,d/.02));
    tone.lerp(blue,Math.min(1,Math.sqrt(d/.003)));
    color.setXYZ(i,tone.r,tone.g,tone.b)
   }
   position.needsUpdate=color.needsUpdate=true;mesh.computeVertexNormals();
   rain.visible=elapsed>0&&elapsed<v('duration')*60&&v('rate')>0;
   const points=rain.geometry.attributes.position;
   const count=3*v('rate');rain.geometry.setDrawRange(0,2*count);
   for(let i=0;i<count;i++){
    const x=(i*.61803399%1)*7.8-3.9,z=(i*.41421356%1)*7.8-3.9,y=2*x*v('slope')/100+3*(1-(i*.137+elapsed/45)%1);
    points.setXYZ(i*2,x,y,z);points.setXYZ(i*2+1,x,y-.19,z)
   }
  points.needsUpdate=true
  });
  const stats=plots.map(p=>p.stats()),litres=n=>n.toFixed(1)+' L';
  $('numbers').innerHTML=[['rain','Rainfall'],['soaked','Infiltrated'],['stored','On surface'],['out','Runoff']].map(([key,name])=>
   '<tr><td>'+name+'</td>'+stats.map(s=>'<td>'+s[key].toFixed(1)+'</td>').join('')+'</tr>').join('');
  const comparison=stats.slice(1).map((s,i)=>{
   const delta=stats[0].out-s.out;
   return (i?'Swale':'Half-moon')+' '+(Math.abs(delta)<.05?'matches untreated runoff':litres(Math.abs(delta))+(delta>0?' less':' more')+' runoff');
  });
  $('saving').textContent=elapsed===0?'Start the storm or skip to the end to compare runoff.':'Compared with untreated ground • '+comparison.join(' · ');
  $('elapsed').textContent=(elapsed/60).toFixed(1)+' / '+total()+' min';
  $('event').textContent=elapsed===0?'Ready':elapsed>=total()*60?'Complete':elapsed>=v('duration')*60?'After rain':v('rate')?'Raining':'Dry';
  $('minute').value=elapsed/60;draw()
 }
 function resetModel(){
  plots=[undefined,...sample].map(fn=>new Plot(terrain(v('slope'),fn)));elapsed=0;
  keys.forEach((id,j)=>$(id+'Val').textContent=v(id)+[' mm/h',' min','%',' mm/h'][j]);
  $('minute').max=total();
  $('forecast').textContent=(v('rate')*v('duration')/60).toFixed(1)+' mm of rain · '+(64*v('rate')*v('duration')/60).toFixed(1)+' L per plot'
 }
 function advance(target){
  if(target<elapsed)resetModel();
  const r=v('rate'),c=v('capacity'),d=v('duration');
  while(elapsed+2<=target){for(const plot of plots)plot.step(r,c,d);elapsed+=2}
  if(elapsed>=total()*60)playStorm(false);
  paint()
 }
 function playStorm(on){
  running=on;
  $('rainPlay').textContent=running?'Pause':elapsed===0?'Start storm':elapsed>=total()*60?'Replay':'Resume';
  cancelAnimationFrame(ticket);if(on){last=performance.now();ticket=requestAnimationFrame(tick)}
 }
 let carry=0,ticket=0;
 function tick(now){
  if(!running||!active)return;
  carry+=Math.min(250,now-last)*.12;last=now;
  if(carry>=2){const dt=2*Math.floor(carry/2);carry-=dt;advance(Math.min(total()*60,elapsed+dt))}
  if(running)ticket=requestAnimationFrame(tick)
 }
 function change(open){
  if(open===active)return;
  active=open;
  if(open){
   const next=['R','D','B','length'].map(v).join();

   if(shape!==next){sample=snapshot();shape=next;resetModel();playStorm(false)}
   $('geometry').textContent=v('R')+' m radius · '+v('length')+' m swale · '+Math.round(v('D')*100)+' cm depth · '+v('B')+'° blade'
  }else playStorm(false);
  document.querySelector('main').hidden=document.querySelector('footer').hidden=open;
  $('stormPane').hidden=!open;
  $('exc').classList.toggle('active',!open);$('wet').classList.toggle('active',open);
  window.scrollTo(0,0);if(open){if(!renderer){init();orient(false)}resize();paint()}
 }
 $('wet').onclick=()=>change(true);$('exc').onclick=$('edit').onclick=()=>change(false);
 $('overhead').onclick=()=>orient(true);$('angle').onclick=()=>orient(false);
 $('rainPlay').onclick=()=>{if(elapsed>=total()*60)resetModel();playStorm(!running)};
 $('dry').onclick=()=>{resetModel();playStorm(false);paint()};
 $('end').onclick=()=>advance(total()*60);
 $('minute').oninput=()=>{advance(v('minute')*60);playStorm(false)};
 for(const id of keys)$(id).oninput=()=>{const at=Math.min(elapsed,total()*60);resetModel();advance(at);playStorm(false)};
 if(location.hash==='#storm')change(true)
}
