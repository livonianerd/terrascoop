import {names,cropTypes} from './agriculture.mjs';
import {project,summarize,assumptions} from './lifetime.mjs';
const $=id=>document.getElementById(id),v=id=>+$(id).value;
const money=n=>(n<0?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const pct=n=>(100*n).toFixed(0)+'%';
const groups=[
 ['Construction and upkeep',[
 ['moonLife','Half-moon service life','yr',1,15,1],['rowLife','Contour service life','yr',1,15,1],
 ['sediment','Sediment per 350 mm','%',0,30,1],['damage','Storm damage rate','%',0,30,1],
 ['repair','Repair effectiveness','%',0,100,5],['repairCost','Repair cost / build','%',0,50,1]]],
 ['Rain and soil history',[
 ['spread','Rainfall variation (CV)','%',0,80,5],['carry','Water carried over','%',0,100,5],
 ['depletion','Net nutrient loss','pts/t/ha',0,5,.25],['residual','Compost carryover','pts/yr',0,5,.5],
 ['storageGain','Annual storage gain','mm',0,5,.5]]],
 ['Economics',[['discount','Real discount rate','%',0,15,1]]]
];
export function installOutlook(read){
 let lifeKey,active=false,state,token=0,runs=[],a,config;
 const pane=$('futurePane'),button=$('future');
 $('controls10').innerHTML=groups.map(([title,items],i)=>'<details '+(i?'':'open')+'><summary>'+title+'</summary>'+items.map(([key,name,u,min,max,step])=>'<label>'+name+'<output id="n'+key+'"></output><input type="range" id="s'+key+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</details>').join('');
 $('follow10').innerHTML=names.map((n,i)=>i?'<option value="'+i+'">'+n+'</option>':'').join('');
 $('trial10').innerHTML=Array.from({length:100},(_,i)=>'<option value="'+i+'">Weather '+(i+1)+'</option>').join('');
 function reset(){
  for(const k in assumptions)$('s'+k).value=assumptions[k];
  $('smoonLife').value=$('srowLife').value=state.p.years;
  $('year10').value=15;$('trial10').value=0;$('follow10').value=2
 }
 function trial(i){return runs[i]??(runs[i]=project(state.m,state.p,a,state.geoms,i))}
 const cells=values=>values.map(x=>'<td>'+x+'</td>').join('');
 function table(id,values){
  $(id).innerHTML=names.map((name,i)=>'<tr class="'+(i===v('follow10')?'chosen':'')+'">'+cells([name,...values(i)])+'</tr>').join('')
 }
 function graph(s,base,yr){
  const canvas=$('graph10'),g=canvas.getContext('2d'),width=canvas.clientWidth||650,height=width<520?230:280;
  canvas.width=width*2;canvas.height=height*2;canvas.style.height=height+'px';g.scale(2,2);
  const lines=[base,s].filter(x=>x.valid).map(x=>[0,...x.years.map(y=>y.total)]);
  const min=Math.floor(Math.min(0,...lines.flat())),max=Math.ceil(Math.max(0,...lines.flat())),step=Math.max(1,(max-min)/4);
  const x=i=>64+(width-82)*i/15,y=n=>14+(height-45)*(1-(n-min)/(step*4));
  g.font='11px system-ui';g.textAlign='right';
  for(let j=0;j<=4;j++){
   const n=min+j*step,Y=y(n);g.fillStyle='#546862';g.fillText(money(n),59,Y+4);
   g.fillStyle='#dfe8e2';g.fillRect(64,Y,width-82,1)
  }
  g.fillStyle='#899d98';g.fillRect(64,y(0),width-82,1);
  g.textAlign='center';for(const j of [0,5,10,15])g.fillText(j?'Y'+j:'Start',x(j),height-8);
  g.fillStyle='#708c85';g.fillRect(x(yr),10,1,height-40);
  lines.forEach((values,i)=>{
   g.strokeStyle=g.fillStyle=i?'#157664':'#b75d25';g.lineWidth=2.5;g.beginPath();
   values.forEach((n,k)=>g.lineTo(x(k),y(n)));g.stroke();g.beginPath();g.arc(x(yr),y(values[yr]),4,0,2*Math.PI);g.fill()
  })
 }
 function show(){
  if(!active)return;
  const res=trial(v('trial10')),s=res[v('follow10')],yr=v('year10'),r=s.years[yr-1],b=res[0].years[yr-1];
  $('yearOut').textContent=yr+' / 15';$('key10').textContent=s.name+(s.valid?'':' · over limit');
  graph(s,res[0],yr);
  const row=(label,value)=>'<div class="line">'+label+'<b>'+value+'</b></div>';
  const cash=x=>s.valid?money(x):'—';
  $('ledger10').innerHTML='<div><small>Year '+yr+' · '+r.action+'</small>'+row('Rainfall',Math.round(r.rain)+' mm')+
   row('Capture performance',pct(r.condition))+row('End sediment index',pct(r.silt))+row('Nutrients at planting',r.nutrients.toFixed(1)+'%')+row('Root-zone capacity',r.capacity.toFixed(1)+' mm')+row('Harvest',Math.round(r.grain)+' kg')+'</div>'+
   '<div><small>Year '+yr+' · field budget</small>'+row('Construction',cash(r.construction))+row('Maintenance',cash(r.maintenance))+row('Operations + inputs',cash(r.operations+r.inputs))+row('Revenue',cash(r.revenue))+row('Year margin',cash(r.margin))+row('Cumulative margin',cash(r.total))+'</div>';
  const diff=r.total-b.total;
  $('insight10').textContent=s.valid?'Through year '+yr+', '+s.name.toLowerCase()+' earned '+money(Math.abs(diff))+(diff<0?' less':' more')+' than dryland rows. Build and repair spending totaled '+money(r.capital+r.upkeep)+'.':'Half-moon construction exceeds the selected equipment limits. Adjust the Engineering inputs to restore its budget.';
  $('annual10').innerHTML=s.years.map(z=>'<tr class="'+(z.year===yr?'chosen':'')+'">'+cells([z.year,Math.round(z.rain),z.action,cash(z.construction),cash(z.maintenance),pct(z.condition),z.nutrients.toFixed(1)+'%',Math.round(z.grain),cash(z.margin)])+'</tr>').join('');
  table('budget10',i=>{
   const t=res[i];return [t.tonnes.toFixed(2),t.valid?money(t.capital):'—',t.valid?money(t.upkeep):'—',t.failures,t.valid?money(t.total):'—',t.valid&&t.roi!=null?t.roi.toFixed(1)+'%':'—',t.valid?money(t.npv):'—']
  });
  const life=s.type===1||s.type===3?'moonLife':'rowLife',id=[token,s.type,v('trial10')].join();
  if(lifeKey!==id){
   lifeKey=id;
   $('lifeCaption').textContent=s.name+' · same weather, prices and upkeep rules for every row. Longer life means fewer rebuilds and more years exposed to sediment and damage.';
   $('sensitivity').innerHTML=[...new Set([1,3,5,10,15,a[life]])].sort((a,b)=>a-b).map(n=>{
    const z=project(state.m,state.p,{...a,[life]:n},state.geoms,v('trial10'))[s.type];
    return '<tr class="'+(n===a[life]?'chosen':'')+'">'+cells([n+' yr',Math.ceil(15/n),cash(z.upkeep),z.tonnes.toFixed(2),cash(z.total),cash(z.total-res[0].total)])+'</tr>'
   }).join('')
  }
  if(!$('scenarios10').disabled)risk()
 }
 function risk(){
  const stats=summarize(runs);
  table('risk10',i=>{
   const s=stats[i];return runs[0][i].valid?[money(s.low),money(s.median),money(s.high),pct(s.positive),i?pct(s.beat):'—']:Array(5).fill('—')
  })
 }
 function calculate(){
  const id=++token;runs=[];a={};
  for(const [,items] of groups)for(const [k,,unit] of items){
   a[k]=v('s'+k);$('n'+k).textContent=a[k]+' '+unit
  }
  $('scenarios10').disabled=true;$('progress10').textContent='Simulating 100 weather sequences…';$('risk10').innerHTML='';
  show();let i=0;
  function chunk(){
   if(id!==token)return;
   const end=performance.now()+22;
   do{trial(i++)}while(i<100&&performance.now()<end);
   if(i<100){setTimeout(chunk,0);return}
   $('scenarios10').disabled=false;risk();
   $('progress10').textContent='100 simulated weather sequences · 15 seasons each. All systems share the same rain within each sequence.'
  }
  setTimeout(chunk,60)
 }
 function download(all){
  const keys=all?['tonnes','capital','upkeep','failures','spent','total','npv','roi']:Object.keys(trial(0)[0].years[0]);
  const rows=[['weather_trial','crop','system','budget_valid',...keys].join(',')];
  const push=(i,s,r)=>rows.push([i+1,state.p.crop,s.name,s.valid,...keys.map(k=>!s.valid&&['construction','maintenance','revenue','operations','inputs','cost','margin','total','spent','npv','capital','upkeep','roi'].includes(k)?'':r[k])].join(','));
  if(all)runs.forEach((run,i)=>run.forEach(s=>push(i,s,s)));else trial(v('trial10')).forEach(s=>s.years.forEach(r=>push(v('trial10'),s,r)));
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));link.download='TerraScoop-'+(all?'weather-trials':'annual-ledger')+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1200)
 }
 $('csv10').onclick=()=>download(false);$('scenarios10').onclick=()=>download(true);
 $('reset10').onclick=()=>{reset();calculate()};
 $('controls10').oninput=calculate;$('follow10').onchange=$('trial10').onchange=$('year10').oninput=show;
 $('return10').onclick=()=>$('ag').click();
 let resize;window.addEventListener('resize',()=>{clearTimeout(resize);if(active)resize=setTimeout(show,80)});
 for(const id of ['exc','wet','eng','farm','ag'])$(id).addEventListener('click',()=>{
  if(!active)return;
  active=false;pane.hidden=true;button.classList.remove('active');
  if(id==='ag'){$('agPane').hidden=false;$('ag').classList.add('active')}
  window.scrollTo(0,0)
 });
 button.onclick=()=>{
  if(active)return;
  $('ag').click();state=read();active=true;$('agPane').hidden=true;$('ag').classList.remove('active');
  pane.hidden=false;button.classList.add('active');window.scrollTo(0,0);
  const {p,m}=state;
  $('basis10').textContent=cropTypes[p.crop].name+' · '+p.rain+' mm mean seasonal rain · '+p.storms+' rain days · '+money(p.price)+'/t · '+m.sites.length+' half-moons';
  if(!config)reset();
  else if(config!==p.years)$('smoonLife').value=$('srowLife').value=p.years;
  config=p.years;calculate()
 };
 if(location.hash==='#outlook')button.click()
 return p=>({a:config?{...a,moonLife:config===p.years?a.moonLife:p.years}:{...assumptions,moonLife:p.years},trial:v("trial10")})
}
