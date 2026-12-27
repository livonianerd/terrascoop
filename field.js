import {defaults} from './engineering.mjs';
import {plan,position,fieldStorm,side,index} from './mission.mjs';
import {makeView} from './field3d.js';
export function installField(pause,tractor){
 const flux=[new Float32Array(side*side),new Float32Array(side*side)];
 let view,mode='chase',waterDepth=null,seconds=-1;

 const $=id=>document.getElementById(id),v=id=>+$(id).value;
 const canvas=$('map'),ctx=canvas.getContext('2d'),base=document.createElement('canvas');
 base.width=base.height=1100;
 const options=['seed','relief','fPitch','fRows','travel','turn','barriers'];
 let m,key,time=0,playing=false,previous=0,frame,water=null,task=0,active=false;
 const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
 const row=(k,val)=>'<div class="line">'+k+'<b>'+val+'</b></div>';
 const clock=seconds=>Math.floor(seconds/3600)+'h '+String(Math.floor(seconds/60)%60).padStart(2,'0')+'m';
 function params(){
  const p={};
  for(const k of Object.keys(defaults))p[k]=v($('v-'+k)?'v-'+k:k);
  for(const k of [...options,'rate','duration','capacity','slope'])p[k]=v(k);
  return p
 }
 function terrain(){
  const g=base.getContext('2d');g.setTransform(10,0,0,10,50,50);
  g.fillStyle='#f1eddf';g.fillRect(-5,-5,110,110);
  for(let x=0;x<100;x+=.5){
   const grad=g.createLinearGradient(0,m.offset(x),0,100+m.offset(x));
   grad.addColorStop(0,'#efcf92');grad.addColorStop(.48,'#d2d6a4');grad.addColorStop(1,'#86b39c');
   g.fillStyle=m.p.slope?grad:'#d2d6a4';g.fillRect(x,0,.51,100)
  }
  g.save();g.beginPath();g.rect(0,0,100,100);g.clip();
  for(const {level} of m.rows){
   g.beginPath();for(let x=0;x<=100;x+=.5)g.lineTo(x,level+m.offset(x));
   g.lineWidth=.15;g.strokeStyle='#46655092';g.stroke()
  }
  if($('route').checked){
   g.beginPath();for(const leg of m.legs)for(const q of leg.path?.points||[])g.lineTo(q.ax,q.ay);
   g.strokeStyle='#fffef4';g.lineWidth=.42;g.stroke();
   g.setLineDash([.7,.5]);g.lineWidth=.18;g.strokeStyle='#315047';g.stroke()
  }
  for(const o of m.obstacles){
   g.beginPath();g.arc(o.x,o.y,o.r+4.7,0,2*Math.PI);g.fillStyle='#b441151a';g.fill();
   g.beginPath();g.arc(o.x,o.y,o.r,0,2*Math.PI);g.fillStyle=o.tree?'#245331':'#665649';g.fill()
  }
  g.restore();g.fillStyle='#294f43';g.font='bold 1.9px monospace';
  g.fillText(m.p.slope?'HIGH EDGE  ·  '+m.p.slope+'% GRADE':'FLAT GROUND',0,-1.5);
  g.fillText('LOWER OUTLET  ↓',0,103.3);
  g.fillText('20 m',92,103.3);g.fillRect(70,102.3,20,.35);
  g.fillText('SEED '+m.p.seed,88,-1.5);
  for(let y=0;y<=100;y+=20){g.fillText(String(y),-4.6,y+.6)}
 }
 function draw(){
  const q=position(m,time);
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(base,0,0);ctx.setTransform(10,0,0,10,50,50);
  const arc=(r,part,w,color)=>{
   if(part<=0)return;
   ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*part);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
  };
  m.sites.forEach((s,i)=>{
   ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a);
   const part=i<q.done?1:i===q.done?q.fraction:0;
   if(part<1)arc(m.p.R,1,.22,'#40594eb0');
   arc(m.p.R+m.width/2+.4,part,.76,'#c38247');arc(m.p.R,part,m.width,'#72412c');
   ctx.restore()
  });
  if(water)ctx.drawImage(water,0,0,100,100);
  if(q.done<m.sites.length){
   ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);
   ctx.strokeStyle='#fff';ctx.lineWidth=.25;ctx.beginPath();ctx.arc(0,0,3.7,0,2*Math.PI);ctx.stroke();
   ctx.fillStyle='#223c35';for(const s of [-1,1])ctx.fillRect(s*1.1-.4,-3.3,.8,3);
   ctx.fillStyle='#ffb52e';ctx.fillRect(-1,-4,2,4);ctx.fillStyle='#21504a';ctx.fillRect(-.75,-2,1.5,1.4);
   if(q.state==='Cut'){
    ctx.rotate(Math.PI*q.fraction);ctx.fillStyle='#293a36';ctx.fillRect(0,-.2,m.p.R,.4);
    ctx.fillStyle='#ffbd39';ctx.fillRect(m.p.R-.35,-.6,.7,1.2)
   }
   ctx.restore()
  }
  if(active&&mode!=='map'){
   if(!view)view=makeView($('hillside'),tractor);
   view.draw(m,q,waterDepth,seconds,$('route').checked,flux)
  }
  $('mapStatus').textContent=waterDepth?(seconds<m.p.duration*60?'Rain':'Drainage')+' · '+(seconds/60).toFixed(1)+' min':q.state+' · '+q.done+'/'+m.sites.length+' · '+clock(time*100/m.p.util);
  $('scrub').value=10000*time/m.seconds;
 }
 function stop(){playing=false;cancelAnimationFrame(frame);$('go').textContent=time>=m.seconds?'Replay':time?'Resume':'Run mission'}
 function clearStorm(){
  task++;water=null;waterDepth=null;seconds=-1;$('simulate').disabled=false;$('simulate').textContent='Run field storm';
  $('farmTable').innerHTML='';$('farmSummary').textContent='Run the storm to compare untreated ground with the complete plan.'
 }
 function refresh(){
  const p=params(),next=JSON.stringify(p);
  if(next===key){draw();return}
  key=next;m=plan(p);time=0;stop();clearStorm();
  options.forEach((k,i)=>$(k+'Val').textContent=p[k]+['',' m',' m',' m',' m/s',' m',''][i]);
  const valid=!m.mech.issues.length;
  $('totals').innerHTML=row('Sites / rows',m.sites.length+' / '+m.rows.length)+row('Route',fmt(m.distance)+' m')+
    row('Work time',valid?clock(m.hours*3600):'—')+row('Fuel',valid?fmt(m.fuel)+' L':'—')+row('Field cost',valid?'$'+fmt(m.cost):'—');
  $('limits').textContent=(valid?'':('Over limit · '+m.mech.issues.join(', ')+'. Preview only. '))+m.rejected+' candidates excluded for clearance. '+m.skipped+' more skipped without a clear turning path.';
  $('farmShape').textContent=p.R+' m radius · '+Math.round(p.D*100)+' cm depth · '+p.slope+'% slope';
  $('weather').textContent=p.rate+' mm/h for '+p.duration+' min · '+p.capacity+' mm/h infiltration · 15 min drainage';
  terrain();draw()
 }
 function tick(now){
  if(!playing)return;
  time=Math.min(m.seconds,time+Math.min(.25,(now-previous)/1000)*v('pace')*m.p.util/100);
  previous=now;draw();if(time>=m.seconds)stop();else frame=requestAnimationFrame(tick)
 }
 function seek(target){time=target;stop();clearStorm();draw()}
 $('go').onclick=()=>{
  if(playing){stop();return}
  if(time>=m.seconds)seek(0);
  playing=true;$('go').textContent='Pause';previous=performance.now();frame=requestAnimationFrame(tick)
 };
 $('scrub').oninput=()=>seek(m.seconds*v('scrub')/10000);
 $('complete').onclick=()=>seek(m.seconds);$('rewind').onclick=()=>seek(0);
 $('route').onchange=()=>{terrain();draw()};
 $('newLand').onclick=()=>{$('seed').value=v('seed')%100+1;refresh()};
 for(const k of options)$(k).oninput=()=>{
  $('v-pitch').value=v('fPitch');$('v-rows').value=v('fRows');refresh()
 };
 function changeMode(next){
  mode=next;$('mapBox').hidden=next!=='map';$('hillside').hidden=next==='map';
  for(const id of ['mapView','chase','drone'])$(id).classList.toggle('active',(id==='mapView'?'map':id)===next);
  draw();if(next!=='map')view.set(next)
 }
 $('mapView').onclick=()=>changeMode('map');$('chase').onclick=()=>changeMode('chase');$('drone').onclick=()=>changeMode('drone');
 $('simulate').onclick=()=>{
  if(mode==='chase')changeMode('drone');
  seek(m.seconds);const token=task,{p}=m,plots=fieldStorm(m),end=(p.duration+15)*60;
  $('simulate').disabled=true;$('farmSummary').textContent='Routing water across both fields…';
  let lastPaint=0,painted=-Infinity;
  water=document.createElement('canvas');water.width=water.height=side;
  const g=water.getContext('2d'),pixels=g.createImageData(side,side);
  function updateWater(){
   waterDepth=plots[1].water;seconds=plots[1].seconds;
   for(let x=0;x<side;x++)for(let y=0;y<side;y++){
    const i=4*(y*side+x),d=waterDepth[index(x,y)];
    pixels.data[i]=15;pixels.data[i+1]=111;pixels.data[i+2]=171;pixels.data[i+3]=Math.min(235,d*14000)
   }
   g.putImageData(pixels,0,0);draw()
  }
  function chunk(){
   if(token!==task)return;
   const deadline=performance.now()+16;
   do{
    plots[0].step(p.rate,p.capacity,p.duration);
    plots[1].step(p.rate,p.capacity,p.duration,plots[0].seconds%12===0||plots[0].seconds===end?flux:null)
   }while(plots[0].seconds<end&&performance.now()<deadline);
   $('simulate').textContent=Math.floor(plots[0].seconds/end*100)+'%';
   if(plots[0].seconds<end){
    if(active&&performance.now()-lastPaint>110&&plots[0].seconds-painted>=end/48){
     painted=plots[0].seconds;
     lastPaint=performance.now();updateWater();
     $('farmSummary').textContent=(seconds<p.duration*60?'Raining':'Draining')+' · '+(seconds/60).toFixed(1)+' min · '+fmt(plots[1].stats().out/1000)+' m³ runoff from treated field'
    }
    setTimeout(chunk,0);return
   }
   const totals=plots.map(p=>p.stats());
   $('farmTable').innerHTML=[['rain','Rainfall'],['soaked','Infiltrated'],['stored','On surface'],['out','Runoff']].map(([k,name])=>
    '<tr><td>'+name+'</td>'+totals.map(t=>'<td>'+(t[k]/1000).toFixed(2)+'</td>').join('')+'</tr>').join('');
   const diff=(totals[0].out-totals[1].out)/1000;
   $('farmSummary').textContent=(Math.abs(diff)<.005?'No measurable runoff difference.':Math.abs(diff).toFixed(2)+' m³ '+(diff>0?'less':'more')+' runoff after excavation.')+' Blue shows surface water after drainage.';
   updateWater();$('simulate').disabled=false;$('simulate').textContent='Run again'
  }
  requestAnimationFrame(chunk)
 };
 $('exportPlan').onclick=()=>{
  const data=['simulation_site,row,east_m,south_m,height_m,elapsed_min',...m.legs.map(({b,end},i)=>
   [i+1,b.row+1,b.x.toFixed(3),b.y.toFixed(3),m.height(b.x,b.y).toFixed(3),(end*100/m.p.util/60).toFixed(2)].join(','))];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data.join('\n')],{type:'text/csv'}));a.download='TerraScoop-simulation.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 };
 for(const id of ['exc','wet','eng'])$(id).addEventListener('click',()=>{
  if(!active)return;active=false;stop();$('farmPane').hidden=true;$('farm').classList.remove('active');
  if(id==='exc'){document.querySelector('main').hidden=document.querySelector('footer').hidden=false;$('exc').classList.add('active')}
  window.scrollTo(0,0)
 });
 $('farm').onclick=()=>{
  if(active)return;
  $('exc').click();pause();active=true;document.querySelector('main').hidden=document.querySelector('footer').hidden=true;
  $('farmPane').hidden=false;$('exc').classList.remove('active');$('farm').classList.add('active');
  $('fPitch').value=v('v-pitch');$('fRows').value=v('v-rows');refresh();window.scrollTo(0,0)
 };
 if(location.hash==='#field')$('farm').click()
}
