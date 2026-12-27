import {installImpact} from './impact-view.js';
import {installHybrid} from './hybrid-view.js';
import {installOutlook} from './outlook.js';
import {cropTypes,settings,names,weather,layout,season} from './agriculture.mjs';
import {plan} from './mission.mjs';
import {defaults} from './engineering.mjs';
const $=id=>document.getElementById(id),num=id=>+$(id).value;
const groups=[
 ['Weather and soil',[
 ['rain','Season rain','mm',0,1000,10],['storms','Rain days','days',1,60,1],['weather','Weather seed','',1,100,1],
 ['storage','Available capacity','mm',40,250,5],['initial','Initial fill','%',0,100,5],
 ['runoff','Rain runoff fraction','%',0,80,5],['capture','Runoff delivered','%',0,100,5]]],
 ['Crop and nutrients',[
 ['potential','Potential yield','t/ha',1,12,.25],['et','Season water demand','mm',300,850,10],
 ['fertility','Nutrient sufficiency','%',0,100,5],['boost','Compost benefit','pts',0,60,5],
 ['strip','Contour pitch','m',1.5,5,.25],['loss','Harvest loss','%',0,35,1],['robotLoss','Precision loss','%',0,35,1]]],
 ['Prices and costs',[
 ['price','Grain price','$/t',50,650,5],['seedCost','Crop inputs','$/planted ha',0,750,10],
 ['compost','Compost applied','$/planted ha',0,650,10],['passCost','Tractor operations','$/field',0,500,5],
 ['basinCost','Basin operations','$/field',0,500,5],['robotCost','Precision operations','$/field',0,750,5],
 ['contourCost','Build contour strips','$/field',0,750,10],['years','Earthwork lifetime','seasons',1,15,1]]]
];
export function installHarvest(pause){
 let active=false,m,p,days,series,csvText,chosen=2,t=68,running=false,ticket,then,background,chart,signature;
 const canvas=$('crops'),c=canvas.getContext('2d',{willReadFrequently:true}),line=(k,v)=>'<div class="line">'+k+'<b>'+v+'</b></div>';
 const money=x=>(x<0?'−':'')+'$'+Math.abs(x).toFixed(0),mm=x=>x.toFixed(1)+' mm';
 $('method').innerHTML=names.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('');
 $('agOptions').innerHTML=groups.map(([title,items],i)=>'<details '+(i===0?'open':'')+'><summary>'+title+'</summary>'+items.map(([id,name,u,min,max,step])=>
  '<label>'+name+'<output id="aO'+id+'"></output><input type="range" id="aI'+id+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</details>').join('');
 function params(){
  const data={};for(const k of Object.keys(defaults))data[k]=num($('v-'+k)?'v-'+k:k);
  for(const k of ['seed','relief','travel','turn','barriers','slope'])data[k]=num(k);
  return data
 }
 function preset(all){
  const crop=cropTypes[$('grain').value];
  for(const [,items] of groups)for(const [k] of items)if(all||k in crop)$('aI'+k).value=crop[k]??settings[k]
 }
 function recalculate(){
  stop();p={crop:$('grain').value,relief:m.p.relief};days=cropTypes[p.crop].days;
  for(const [,items] of groups)for(const [id,,unit] of items){
   p[id]=num('aI'+id);$('aO'+id).textContent=p[id]+' '+unit
  }
  const rain=weather(p),layouts=[layout(m,p,0),layout(m,p,1),layout(m,p,2)];
  series=names.map((_,i)=>season(m,p,i,rain,layouts[[0,1,2,1,2][i]]));
  const data=['crop,method,planted_ha,placements,season_mm,root_runon_mm,evap_mm,transp_mm,drainage_mm,final_storage_mm,nutrient_fraction,t_per_planted_ha,field_kg,revenue_USD,inputs_USD,operations_USD,earthworks_USD,margin_USD',
    ...series.map(s=>{const d=s.days.at(-1);return [p.crop,names[s.type],s.geometry.area.toFixed(7),s.geometry.points.length,p.rain,d.runon,d.evap,d.transp,d.drain,d.moisture,s.nutrient,s.yieldT,s.tonnes*1000,s.revenue,s.inputs,s.operations,s.valid?s.earth:'',s.valid?s.profit:''].join(',')})];
  csvText=data.join('\n');
  $('season').max=days+10;t=Math.min(t,days+10);
  $('lastDay').textContent='Day '+days;
  $('agRows').innerHTML=series.map((s,i)=>'<tr><td><button data-id="'+i+'">'+names[i]+'</button></td>'+
   [ (s.geometry.area*100).toFixed(1)+'%',s.yieldT.toFixed(2),Math.round(s.tonnes*1000),money(s.revenue),s.valid?money(s.cost):'—',s.valid?money(s.profit):'—' ].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
  const best=series.filter(s=>s.valid).sort((a,b)=>b.profit-a.profit)[0],grain=series.slice().sort((a,b)=>b.tonnes-a.tonnes)[0];
  $('finding').textContent=grain.tonnes===0?'No grain harvested under these assumptions.':
   'Highest modeled harvest • '+names[grain.type]+' ('+Math.round(grain.tonnes*1000)+' kg). Highest estimated margin • '+names[best.type]+' ('+money(best.profit)+').'+(best.profit<0?' All budgeted systems lose money.':'');
  $('agBasis').textContent=m.sites.length+' reachable half-moons · '+m.p.slope+'% grade · '+m.p.R+' m radius · '+p.strip+' m contour pitch. Select a system name to view it. '+(m.mech.issues.length?'Basin construction exceeds the equipment limits.':'');
  select(chosen)
 }
 function select(i){
  stop();chosen=i;$('method').value=i;
  [...$('agRows').children].forEach((tr,k)=>tr.classList.toggle('selected',i===k));
  const s=series[i],g=s.geometry;
  $('harvest').innerHTML=line('Planted',(100*g.area).toFixed(1)+'%')+line('Grain',Math.round(s.tonnes*1000)+' kg')+line('Revenue',money(s.revenue))+line('Margin',s.valid?money(s.profit):'—');
  $('methodInfo').textContent=[
   'Tractor planter and combine on straight dryland rows.',
   'Compact planter and cutter inside the reachable half-moons.',
   'Tractor and combine follow paired rows beside runoff strips.',
   'Compost adds an assumed nutrient benefit to the basin system.',
   'A compact robot follows the same contour rows. Change its cost and harvest loss to test its value.'][i];
  background=document.createElement('canvas');background.width=background.height=900;
  const b=background.getContext('2d',{willReadFrequently:true});b.scale(9,9);
  const grad=b.createLinearGradient(0,0,10,100);grad.addColorStop(0,'#e6c792');grad.addColorStop(1,'#bea16d');
  b.fillStyle=grad;b.fillRect(0,0,100,100);
  b.fillStyle='#78573012';for(let n=1;n<14000;n++)b.fillRect(50+50*Math.sin(n*41.19),50+50*Math.cos(n*98.4),.2,.18);
  b.strokeStyle='#fff6d990';b.lineWidth=.16;b.strokeRect(5,5,90,90);
  if(g.moon)for(const q of m.sites){
   for(const [r,w,color] of [[m.p.R+.65,.7,'#b37c41'],[m.p.R,.65,'#814e2c']]){
    b.beginPath();b.arc(q.x,q.y,r,q.a,q.a+Math.PI);b.strokeStyle=color;b.lineWidth=w;b.stroke()
   }
  }
  for(const band of g.bands){
   b.beginPath();for(const pt of band)b.lineTo(pt.x,pt.y);
   b.strokeStyle=g.contour?'#ae7242':'#b98b58';b.lineWidth=g.contour?1.3:.98;b.stroke()
  }
  for(const q of m.obstacles){b.fillStyle=q.tree?'#265343':'#62574c';b.beginPath();b.arc(q.x,q.y,q.r,0,Math.PI*2);b.fill()}
  chart=document.createElement('canvas');chart.width=1000;chart.height=168;
  const h=chart.getContext('2d');
  h.fillStyle='#f1f5f3';h.fillRect(0,0,1000,168);
  const peak=Math.max(p.storage,...s.days.map(d=>d.rain));
  h.strokeStyle='#145649';h.lineWidth=3;h.beginPath();
  s.days.forEach((d,j)=>{
   const x=j/days*996+2;h.fillStyle='#75b6d5';h.fillRect(x-2,166,4,-160*d.rain/peak);
   h.lineTo(x,165-160*d.moisture/peak)
  });h.stroke();
  paint()
 }
 function equipment(pt,harvesting,compact){
  c.save();c.translate(pt.x,pt.y);c.rotate(pt.a);
  c.beginPath();c.arc(0,0,3.8,0,Math.PI*2);c.lineWidth=.35;c.strokeStyle='#fff8db';c.stroke();
  c.scale(1.4,1.4);
  if(compact)c.scale(.52,.52);
  c.fillStyle='#2c3e34';c.fillRect(-2,-1.5,1.6,3);c.fillRect(.9,-1.3,.95,2.6);
  c.fillStyle=harvesting?'#f5ae24':compact?'#f6f3e4':'#087164';c.fillRect(-1.7,-1,3.7,2);
  c.fillStyle='#203d42';c.fillRect(-1,-.85,1.35,1.7);
  c.fillStyle='#fff6c4';c.fillRect(-1,-1,.8,2);
  c.fillStyle='#403530';c.fillRect(harvesting?2:-2.6,-1.9,.6,3.8);
  c.restore()
 }
 function paint(){
  const s=series[chosen],g=s.geometry,day=Math.floor(Math.min(days,Math.max(0,t))),d=s.days[day];
  const sow=t<0,reap=t>days,frac=sow?(t+10)/10:reap?(t-days)/10:1;
  const n=Math.floor(frac*g.points.length),mature=day/days;
  if(!sow&&!reap&&running&&canvas.dataset.drawn===String(day))return;
  canvas.dataset.drawn=String(day);
  c.setTransform(1,0,0,1,0,0);c.drawImage(background,0,0);c.scale(9,9);
  const size=.095+.23*Math.min(1,mature*2.4)*Math.sqrt(s.nutrient)*Math.min(1,d.transp/(day*.8||1));
  c.fillStyle='#603213';
  for(let j=0;j<(sow?n:g.points.length);j++){const q=g.points[j];c.fillRect(q.x-.11,q.y-.14,.22,.28)}
  if(day>2&&d.transp>0&&s.nutrient>0){
   c.fillStyle=mature>.84?'#cc952c':mature>.72?'#8b9035':d.moisture<p.storage*.12?'#788340':'#277344';
   for(let j=reap?n:0;j<g.points.length;j++){
    const q=g.points[j];c.fillRect(q.x-size*.6,q.y-size,size*1.2,size*2)
   }
   if(mature>.58){
    c.fillStyle=p.crop==='maize'?'#ffe88c':'#a14523';
    for(let j=reap?n:0;j<g.points.length;j+=2){const q=g.points[j];c.fillRect(q.x-.07,q.y-.12,.14,.16)}
   }
  }
  if(reap){c.fillStyle='#eaca79';for(let j=0;j<n;j++){const q=g.points[j];c.fillRect(q.x-.08,q.y-.08,.16,.16)}}
  if((sow||reap)&&n<g.points.length)equipment(g.points[n],reap,g.moon||chosen===4);
  if(d.rain>0&&!reap){c.fillStyle='#d1effeaa';for(let j=0;j<350;j++)c.fillRect((j*63.73)%100,(j*18.7+t*16)%100,.12,.9)}
  $('stage').textContent=sow?'Planting':reap?'Harvest':mature<.15?'Establishment':mature<.5?'Vegetative':mature<.68?'Flowering':mature<.9?'Grain fill':'Maturity';
  $('dayText').textContent=sow||reap?Math.round(frac*100)+'% complete':'Day '+day+' / '+days;
  $('today').innerHTML=line('Root zone',mm(d.moisture))+line('Rain today',mm(d.rain))+line('Evap. to date',mm(d.evap))+line('Crop use',mm(d.transp));
  const h=$('profile').getContext('2d');h.drawImage(chart,0,0);h.fillStyle='#b34b15';h.fillRect(1+day/days*996,0,3,168);
  $('season').value=t;
 }
 function stop(){running=false;cancelAnimationFrame(ticket);$('grow').textContent=t>=days+10?'Replay':'Run season'}
 function tick(now){
  if(!running)return;
  t=Math.min(days+10,t+Math.min(.15,(now-then)/1000)*(t<0||t>=days?2:7));then=now;paint();
  if(t>=days+10)stop();else ticket=requestAnimationFrame(tick)
 }
 function run(at){stop();canvas.dataset.drawn="";t=at;then=performance.now();running=true;$('grow').textContent='Pause';ticket=requestAnimationFrame(tick)}
 $('sow').onclick=()=>run(-10);$('reap').onclick=()=>run(days);
 $('grow').onclick=()=>running?stop():run(t>=days+10||t===68?-10:t);
 $('season').oninput=()=>{stop();t=num('season');paint()};
 $('method').onchange=()=>select(num('method'));
 $('agRows').onclick=e=>{if(e.target.dataset.id!==undefined){select(+e.target.dataset.id);$('agPane').scrollIntoView()}};
 $('agOptions').oninput=recalculate;$('grain').onchange=()=>{preset(false);recalculate()};
 $('agReset').onclick=()=>{$('grain').value='sorghum';preset(true);t=68;chosen=2;recalculate()};
 $('downloadAg').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csvText],{type:'text/csv'}));a.download='TerraScoop-'+p.crop+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 };
 for(const id of ['exc','wet','eng','farm'])$(id).addEventListener('click',()=>{
  if(!active)return;active=false;stop();$('agPane').hidden=true;$('ag').classList.remove('active');
  if(id==='exc'){document.querySelector('main').hidden=document.querySelector('footer').hidden=false;$('exc').classList.add('active')}
  window.scrollTo(0,0)
 });
 $('ag').onclick=()=>{
  if(active)return;
  $('exc').click();pause();active=true;document.querySelector('main').hidden=document.querySelector('footer').hidden=true;
  $('agPane').hidden=false;$('exc').classList.remove('active');$('ag').classList.add('active');
  const par=params(),next=JSON.stringify(par);if(signature!==next){m=plan(par);signature=next;recalculate()}
  window.scrollTo(0,0)
 };
 preset(true);if(location.hash==='#agriculture')$('ag').click()
 const outlook=installOutlook(()=>{stop();return {m,p,geoms:series.map(s=>s.geometry)}});
 installHybrid(()=>({m,p,...outlook(p)}));
 installImpact();
}
