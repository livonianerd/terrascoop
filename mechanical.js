import {estimate,defaults} from './engineering.mjs';
const $=id=>document.getElementById(id);
const groups=[
 ['Soil and attachment',[
 ['draft','Specific draft','kPa',10,300,5],['factor','Load multiplier','×',1,3,.1],
 ['vertical','Downward force / draft','%',0,100,5],['mass','Equivalent tip mass','kg',50,800,25]]],
 ['Tractor and hydraulics',[
 ['hp','Available engine power','hp',15,250,5],['pull','Available drawbar pull','kN',5,100,1],
 ['bar','Available pressure','bar',80,350,5],['flow','Available flow','L/min',10,220,5],
 ['bore','Cylinder bore','mm',50,160,5],['rod','Rod diameter','mm',20,100,5],
 ['cc','Slew motor displacement','cm³/rev',50,600,10],['ratio','Reduction ratio',':1',10,120,5]]],
 ['Field and operating cost',[
 ['pitch','Pass spacing along row','m',4,20,.5],['rows','Row spacing','m',4,30,.5],
 ['move','Reposition per pass','s',0,120,2],['util','Additional field efficiency','%',30,100,5],
 ['burn','Average diesel use','L/h',1,40,.5],['diesel','Diesel price','USD/L',.25,4,.05],
 ['hourly','Machine + operator, no fuel','USD/h',0,250,5]]]
];
const rows=[
 ['Cut and boom loads'],
 ['distance','Path length','m'],['area','Worked section','m²',3],['nominal','Steady draft','kN'],['force','Factored draft','kN'],
 ['torque','Slew torque','kN·m'],['pitchMoment','Boom pitch moment','kN·m'],['roll','Boom torsion','kN·m'],
 ['Hydraulic demand'],
 ['lever','Lift lever arm','m',3],['ram','Lift cylinder force','kN'],['stroke','Pin travel','mm',1],
 ['minBore','Min. bore at selected rod','mm',1],['liftBar','Lift pressure','bar',1],['motorBar','Slew pressure','bar',1],
 ['liftFlow','Lift flow','L/min',1],['lowerFlow','Lowering flow','L/min',1],['slewFlow','Cutting motor flow','L/min',1],
 ['peakFlow','Highest phase flow¹','L/min',1],['hp','Peak modeled engine load','hp',1],
 ['Field productivity'],
 ['speed','Cut speed','m/s'],['cycle','Adjusted cycle','s',1],['passes','Passes per hectare','',1],['capacity','Area per hour','ha/h',3],
 ['hours','Time per hectare','h/ha'],['litres','Diesel per hectare','L/ha'],['cost','Operating cost','USD/ha']
];
export function installEngineering(pause){
 const tab=$('eng'),pane=$('engineeringPane');
 const clean=n=>String(+n.toFixed(2));
 $('variables').innerHTML=groups.map(([title,items],i)=>'<details '+(!i?'open':'')+'><summary>'+title+'</summary>'+items.map(([key,name,unit,min,max,step])=>
  '<label>'+name+'<output id="out-'+key+'"></output><input id="v-'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+defaults[key]+'"></label>').join('')+'</details>').join('');
 function update(){
  const p={};
  for(const key of ['D','R','B','length'])p[key]=+$(key).value;
  $('v-rod').max=Math.min(100,+$('v-bore').value-5);
  for(const [,items] of groups)for(const [key,,unit] of items){
   p[key]=+$('v-'+key).value;$('out-'+key).textContent=clean(p[key])+' '+unit
  }
  $('engShape').textContent=p.R+' m radius · '+p.length+' m swale · '+Math.round(p.D*100)+' cm depth · '+p.B+'° blade';
  const results=[estimate(p,false),estimate(p,true)];
  $('layoutWarning').textContent=p.pitch<Math.max(p.length,2*p.R+.88*Math.cos(p.B*Math.PI/180)+1.6)?'Check pass spacing. Adjacent earthworks may overlap.':'';
  $('cards').innerHTML=results.map((r,i)=>{
   const limited=r.issues.length>0;
   const gauges=[['Pressure',r.pressure,p.bar,'bar'],['Target flow',r.peakFlow,p.flow,'L/min'],['Power',r.hp,p.hp,'hp']];
   if(i)gauges.push(['Pull',r.force,p.pull,'kN']);
   return '<div class="score"><small>'+(i?'Swale':'Half-moon')+'</small><h2>'+(limited?'Over limit':'$'+r.cost.toFixed(0)+' / ha')+'</h2><p>'+(limited?'Exceeded '+r.issues.join(', '):r.peakFlow>p.flow?'Slower cycle at selected flow':'Within modeled limits')+'</p>'+
   gauges.map(([name,a,b,u])=>'<div class="line">'+name+' <b>'+a.toFixed(1)+' / '+b+' '+u+'</b></div><div class="meter"><div style="width:'+Math.min(100,100*a/b)+'%;background:'+(a>b?'#b85422':'#277467')+'"></div></div>').join('')+'</div>'
  }).join('');
  let field=false;
  $('loads').innerHTML=rows.map(([key,label,unit,digits=2])=>{
   if(!label){field=key==='Field productivity';return '<tr><th colspan="3">'+key+'</th></tr>'}
   return '<tr><td>'+label+(unit?' ('+unit+')':'')+'</td>'+results.map((r,i)=>'<td>'+((field&&r.issues.length)||(i&&['torque','roll','motorBar','slewFlow'].includes(key))?'—':r[key].toFixed(digits))+'</td>').join('')+'</tr>'
  }).join('');
 }
 $('variables').oninput=update;
 $('restore').onclick=()=>{$('v-rod').max=100;for(const key of Object.keys(defaults))if($('v-'+key))$('v-'+key).value=defaults[key];update()};
 const close=()=>{pane.hidden=true;tab.classList.remove('active')};
 for(const key of ['exc','wet'])$(key).addEventListener('click',()=>{
  if(!pane.hidden){close();document.querySelector('main').hidden=document.querySelector('footer').hidden=key==='wet';$('exc').classList.toggle('active',key==='exc');window.scrollTo(0,0)}
 });
 tab.onclick=()=>{
  $('exc').click();pause();document.querySelector('main').hidden=document.querySelector('footer').hidden=true;
  $('exc').classList.remove('active');tab.classList.add('active');pane.hidden=false;update();window.scrollTo(0,0)
 };
 $('editShape').onclick=()=>$('exc').click();
 if(location.hash==='#engineering')tab.click()
}
