import {mali} from './mali.mjs';
import {compare,terrain,nation,defaults16} from './impact.mjs';
const $=id=>document.getElementById(id),fmt=(x,n=0)=>Number(x).toLocaleString('en-US',{maximumFractionDigits:n}),money=x=>(x<0?'−':'')+'$'+fmt(Math.abs(x));
const groups=[
 ['Ridges and economics',[
 ['spacing','Ridge spacing · m',6,24,6],['foot','Protected strip · m',.2,1.5,.1],['capture','Capture at 12 m · %',0,100,5],['build','Build at 12 m · $/ha',0,300,5],['life','Rebuild interval · yr',1,15,1],['repair','Maintenance · %',0,20,1],['price','Grain price · $/t',100,500,5],['discount','Discount rate · %',0,12,1]]],
 ['Soil and carbon',[
 ['erosion','Base soil loss · t/ha/yr',0,20,.5],['carbon','Initial carbon · %',.2,3,.1],['returnC','Residue C · t/t grown',0,.4,.01],['care','Added ridge C · t/ha/yr',0,1,.05],['gain','Capacity · mm/t C per ha',0,5,.25],['save','Depletion avoided · %',0,100,5],['extra','Ridge care · $/ha/yr',0,100,1]]],
 ['Machinery and scale',[
 ['size','Farm size · ha',10,1000,10],['head','Headland · m',6,30,1],['header','Header · m',3,12,3],['planter','Planter · m',2,6,1],['km','Pass cost · $/km',0,100,1],['turn','Turn cost · $',0,10,.25]]],
 ['National adoption',[
 ['eligible','Eligible area · %',0,100,5],['adopt','Adoption · %',0,100,5],['transfer','Local effect applied · %',0,100,5],['delivery','Delivery fraction · %',0,100,5]]],
 ['Rain and drought',[
 ['stress','Drought rain loss · %',0,100,5],['frequency','Drought every N years',1,10,1],['rain','Synthetic mean · mm',0,950,10]]]
];
const names=['12 · Ridges','13 · Soil','14 · Scale','15 · Food supply','16 · Mali data'];
const mean=(a,k)=>a.reduce((s,x)=>s+x[k],0)/a.length;
const table=(head,rows,sel=-1)=>'<div class="agScroll"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr class="'+(sel===i?'chosen':'')+'">'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
function chart(a,b,unit,labels){
 const min=Math.min(...a,...b,0),max=Math.max(...a,...b,0),range=max-min||1;
 const y=n=>160-140*(n-min)/range;
 return '<svg viewBox="0 0 590 196" role="img" aria-label="'+unit+' over 15 seasons" font-size="13" fill="#435e54">'+
 [0,.5,1].map(f=>'<text x="75" text-anchor="end" y="'+(165-140*f)+'">'+fmt(min+range*f,1)+'</text><path d="M80 '+(160-140*f)+'h490" stroke="#d8e1da"/>').join('')+
 [a,b].map((s,j)=>'<polyline points="'+s.map((n,i)=>(80+i*35)+','+y(n)).join(' ')+'" fill="none" stroke="'+(j?'#087463':'#bf6427')+'" stroke-width="3"/>').join('')+
 [0,4,9,14].map(i=>'<text x="'+(80+i*35)+'" text-anchor="middle" y="185">Y'+(i+1)+'</text>').join('')+'</svg><p><b style="color:#bf6427">'+labels[0]+'</b> &nbsp; <b style="color:#087463">'+labels[1]+'</b> · '+unit+'</p>'
}
function schematic(r){
 const step=140/4;
 let lines='';
 for(let j=0;j<4;j++){
  const y=14+j*step;
  lines+='<path d="M40 '+y+'q120 -12 240 0t240 0" stroke="#8b502f" stroke-width="5"/>';
  for(let i=1;i<=r.w/3;i++)lines+='<path d="M40 '+(y+i*step/(r.w/3+1))+'q120 -12 240 0t240 0" stroke="#688647" stroke-width="1.7"/>'
 }
 return '<svg viewBox="0 0 560 174" role="img" aria-label="Four schematic contour bands with a tractor pulling a ridger"><rect width="560" height="174" rx="9" fill="#ecd8ac"/><rect x="40" width="480" height="174" fill="#d4dcaa"/><g fill="none">'+lines+'</g><g id="tool16" transform="translate(270 83)"><rect x="-15" y="-10" width="29" height="20" rx="4" fill="#db712d"/><rect x="-7" y="-6" width="12" height="12" fill="#233c37"/><path d="M-15 -10h11m-11 20h11M7 -10h7M7 10h7M-15 0h-9m0 -10v20" stroke="#263934" stroke-width="4"/><path d="M-30 -9l7 9 -7 9" fill="none" stroke="#8b502f" stroke-width="3"/></g></svg><label>Move tractor along the ridge<input type="range" id="toolPos16" min="0" max="100" value="50"></label><p>Brown ridges follow the contour. Green lines represent crops. This four-band sketch illustrates the attachment path only.</p>'
}
export function installImpact(){
 const pane=$('impactPane'),btn=$('impact'),view=$('view16'),controls=$('controls16'),weather=$('weather16');
 let v={...defaults16},tab=0,timer,raw=[],cached='',plans;
 $('tabs16').innerHTML=names.map((t,i)=>'<button data-i="'+i+'">'+t+'</button>').join('');
 function fields(){
  controls.innerHTML=groups.map(([label,items],i)=>'<details '+(i===tab?'open':'')+'><summary>'+label+'</summary>'+items.map(([k,l,min,max,step])=>'<label>'+l+'<output id="out16'+k+'">'+v[k]+'</output><input type="range" id="i16'+k+'" data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v[k]+'"></label>').join('')+'</details>').join('');
  weather.value=v.mode;
  for(const [k] of groups[4][1])$('i16'+k).disabled=v.mode!==(k==='rain'?'synthetic':'drought');
  Array.from($('tabs16').children).forEach((b,i)=>b.classList.toggle('active',i===tab))
 }
 function render(){
  if(pane.hidden)return;
  const key=JSON.stringify(v);
  if(cached!==key){plans=compare(v,[6,12,18,24]);cached=key}
  const d=plans[0],valid=plans.filter(Boolean),r=valid.find(a=>a.w===v.spacing);
  const metric=items=>$('metric16').innerHTML=items.map(([k,n])=>'<div><small>'+k+'</small><b>'+n+'</b></div>').join('');
  $('csv16').disabled=!r;
  if(!r){
   metric([]);view.innerHTML='<h2>Pass widths do not fit</h2><p>Use a planter that divides the header and a header that divides the ridge spacing. Try a 3 m planter with a 6 m header.</p><button id="fit16">Use 3 m / 6 m</button>';
   $('fit16').onclick=()=>{v.header=6;v.planter=3;fields();render()};$('annual16').innerHTML='';return
  }
  const f=nation(v,d,r),t=terrain(v),best=valid.reduce((a,b)=>a.npv>=b.npv?a:b),title=tab===0?'Cumulative discounted margin':tab===1?'Soil organic carbon':tab===2?'Field size and machine access':tab===3?'Domestic sorghum supply gap':'Koutiala · elevation and rainfall';
  const pair=(k,unit)=>chart(d.years.map(y=>y[k]),r.years.map(y=>y[k]),unit,['Dryland',r.w+' m ridges']);
  const perf=rows=>table(['Layout','Planted','kg/ha/yr','15 yr $/ha','NPV/ha','vs. dryland'],rows.map(x=>[x.w?'<button data-w="'+x.w+'">'+x.w+' m</button>':'Dryland',fmt(x.coverage*100,1)+'%',fmt(x.annual*1000),money(x.total),money(x.npv),money(x.npv-d.npv)]),rows.indexOf(r));
  const last=r.years.at(-1),label=v.mode==='synthetic'?'100 weather sequences · means':v.mode==='history'?'2009–2023 · historical rain':'2009–2023 · drought stress';
  let html='<small>'+label+' · '+v.size+' ha · '+r.w+' m</small><h2>'+title+'</h2>',head,rows;
  const date=i=>v.mode==='synthetic'?i+1:i+2009;
  const Y=r.years;
  metric([['NPV gain / ha',money(r.npv-d.npv)],['Ridge NPV / ha',money(r.npv)],['Grain Δ kg/ha/yr',fmt((r.annual-d.annual)*1000)],['Break-even / t',r.breakEven===null?'—':money(r.breakEven)]]);
  if(tab===0){
   html+=pair('npv','USD per gross hectare')+'<p class="tip">Highest NPV among compatible layouts at these settings is '+(best.w?best.w+' m':'dryland')+' at '+money(best.npv)+'/ha. '+(best.npv<0?'All options lose money. ':'')+(r.runs>1?'Selected ridges beat dryland in '+r.wins+' of 100 trials and also had positive NPV in '+r.both+'.':'A single replay cannot establish a probability.')+'</p>'+perf(valid)+'<p>Choose a spacing to inspect it. Comparisons include the build, repair, machine and crop costs. Cash flows are simulated.</p>'+schematic(r)
  }
  if(tab===1){
   metric([['Final C · t/ha',fmt(last.stock,2)],['C vs. dryland',fmt(last.stock-d.years.at(-1).stock,2)],['Soil saved · t/ha',fmt((mean(d.years,'erosion')-mean(Y,'erosion'))*15,1)],['Y15 water · mm',fmt(last.capacity,1)]]);
   html+=pair('stock','t C per planted hectare at season end')+pair('erosion','soil loss · t/ha/year')+'<p class="tip">A smaller carbon loss than dryland can still mean declining soil carbon. Initial stock is '+fmt(v.carbon*26,1)+' t C/ha. The capacity effect and avoided nutrient depletion default to zero. Include any extra amendment expense under ridge care.</p>';
   head=['Year','Dry C','Ridge C','Soil lost t/ha','Capacity mm','Nutrients %','Run-on mm','Drain mm'];
   rows=Y.map((y,i)=>[date(i),fmt(d.years[i].stock,2),fmt(y.stock,2),fmt(y.erosion,2),fmt(y.capacity,1),fmt(y.fertility,1),fmt(y.runon,1),fmt(y.drain,1)])
  }
  if(tab===2){
   metric([['Farm NPV',money(r.npv*v.size)],['Planted ha',fmt(r.area,1)],['Ridge km',fmt(r.ridgeKm,1)],['First build',money(r.build)]]);
   const sizes=[...new Set([10,50,100,500,1000,v.size])].sort((a,b)=>a-b);
   const series=sizes.map(size=>size===v.size?[d,r]:compare({...v,size}));
   html+=table(['Farm','Planted','Pass km/yr','Turns/yr','Build','NPV/ha','Farm Δ NPV'],series.map(([b,a],i)=>['<button data-size="'+sizes[i]+'">'+sizes[i]+' ha</button>',fmt(a.coverage*100,1)+'%',fmt(a.distance),a.turns,money(a.build),money(a.npv),money((a.npv-b.npv)*sizes[i])]),sizes.indexOf(v.size))+'<p class="tip">The selected square field is '+fmt(r.side)+' m across. Each of '+r.passes+' planting and harvest passes runs '+fmt(r.length)+' m. Two '+v.head+' m headlands and partial bands are excluded. Annual machine work costs '+money(r.operations)+'.</p>'+schematic(r)
  }
  if(tab===3){
   metric([['Gap reduction t/yr',fmt(mean(f,'reduction'))],['Grain Δ t/yr',fmt(mean(f,'delivered'))],['Treated ha/yr',fmt(mean(f,'treated'))],['15 yr works',money(mean(f,'investment')*15)]]);
   html+=chart(f.map(x=>x.gap/1000),f.map(x=>x.after/1000),'thousand tonnes',['Before adoption','After adoption'])+'<p class="tip">Estimated change in domestic production shortfall before trade and stocks. A negative reduction indicates a wider gap. This does not estimate people fed or famine prevented.</p><p>Each year uses Mali’s reported sorghum area, output and domestic use. The local modeled yield difference applies to '+v.eligible+'% eligible land × '+v.adopt+'% adoption × '+v.transfer+'% transfer × '+v.delivery+'% delivery. National works spending includes builds and repairs only.</p>';
   head=['Market year','Treated ha','Baseline t','Δ delivered t','Gap before t','Gap after t','Works USD'];
   rows=f.map(y=>[y.year,fmt(y.treated),fmt(y.baseline),fmt(y.delivered),fmt(y.gap),fmt(y.after),money(y.investment)])
  }
  if(tab===4){
   metric([['Elevation · m',t.z],['Local slope',fmt(t.slope,2)+'%'],['ERA5 mean mm',fmt(mean(mali.years.map(s=>({r:s.daily.reduce((x,y)=>x+y)})),'r'))],['FAO kg/ha',fmt(mean(mali.years,'kg'))]]);
   html+='<p>Tap the map to change the local slope used in erosion calculations. North is up. The window spans about 4.8 km. Rain stays on the same ERA5 grid cell.</p><canvas id="dem16" width="640" height="640" aria-label="Elevation grid around Koutiala"></canvas><p>Lower elevations in teal · higher in ochre · selected cell '+(12.38-(v.y-39.75)/1800).toFixed(4)+'° N, '+(5.47-(v.x-39.75)/1800).toFixed(4)+'° W</p>'+chart(mali.years.map(s=>s.daily.reduce((x,y)=>x+y)),Y.map(y=>y.rain),'June 1–September 28 · mm',['ERA5','Scenario'])+'<p>FAO national yields provide a comparison only. Regional weather and a national yield series cannot validate a specific field. See credits below.</p>';
   head=['Year','ERA5 mm','Scenario mm','FAO kg/ha','USDA ha','Production t','Use t'];
   rows=mali.years.map((s,i)=>[s.year,fmt(s.daily.reduce((x,y)=>x+y)),fmt(Y[i].rain),fmt(s.kg),fmt(s.ha),fmt(s.tonnes),fmt(s.use)])
  }
  view.innerHTML=html;
  if($('dem16')){
   const canvas=$('dem16'),c=canvas.getContext('2d');
   mali.z.forEach((row,j)=>row.forEach((z,i)=>{
    const q=(z-340)/55;c.fillStyle='rgb('+[22+220*q,99+86*q,102-17*q].join(',')+')';c.fillRect(i*8,j*8,8,8)
   }));
   c.strokeStyle='white';c.lineWidth=4;c.beginPath();c.arc(v.x*8+4,v.y*8+4,18,0,Math.PI*2);c.stroke();
   canvas.onclick=e=>{
    const b=canvas.getBoundingClientRect(),cell=x=>Math.max(4,Math.min(75,Math.floor(80*x)));
    v.x=cell((e.clientX-b.left)/b.width);v.y=cell((e.clientY-b.top)/b.height);render()
   }
  }
  if($('toolPos16'))$('toolPos16').oninput=e=>{
   const a=e.target.value/50,q=a%1;
   $('tool16').setAttribute('transform','translate('+(40+240*a)+' '+(84+(a<1?-24:24)*q*(1-q))+')')
  };
  if(!head){
   head=['Year','Rain mm','Dry kg/ha','Ridge kg/ha','Works $/ha','Other $/ha','Net $/ha','NPV/ha'];
   rows=Y.map((y,i)=>[date(i),fmt(y.rain),fmt(d.years[i].grain*1000),fmt(y.grain*1000),money(y.works),money(y.operating),money(y.margin),money(y.npv)])
  }
  $('annual16').innerHTML=table(head,rows);
  raw=Y.map((y,i)=>({...v,slot:i+1,marketYear:2009+i,siteSlope:t.slope,siteElevation:t.z,
   ...Object.fromEntries([['dry',d.years[i]],['ridge',y],['national',f[i]]].flatMap(([prefix,obj])=>Object.entries(obj).map(([k,n])=>[prefix+'_'+k,n]))),
   observedYieldKgHa:mali.years[i].kg,harvestedHa:mali.years[i].ha,productionT:mali.years[i].tonnes,useT:mali.years[i].use,era5mm:mali.years[i].daily.reduce((x,y)=>x+y)}))
 }
 controls.oninput=e=>{
  const k=e.target.dataset.k;if(!k)return;
  v[k]=+e.target.value;$('out16'+k).textContent=v[k];clearTimeout(timer);$('csv16').disabled=true;timer=setTimeout(render,130)
 };
 $('tabs16').onclick=e=>{if(e.target.dataset.i===undefined)return;tab=+e.target.dataset.i;fields();render()};
 weather.onchange=()=>{v.mode=weather.value;fields();if(v.mode!=='history')controls.lastElementChild.open=true;render()};
 view.onclick=e=>{
  const {w,size}=e.target.dataset;
  if(w)v.spacing=+w;else if(size)v.size=+size;else return;
  fields();render()
 };
 $('csv16').onclick=()=>{
  const a=document.createElement('a'),csv=[Object.keys(raw[0]),...raw.map(x=>Object.values(x))].map(row=>row.join(',')).join('\n');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='TerraScoop-impact-'+v.mode+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 };
 $('settings16').onclick=()=>controls.parentElement.scrollIntoView();
 $('back16').onclick=()=>$('tabs16').scrollIntoView();
 $('reset16').onclick=()=>{v={...defaults16};fields();render()};
 for(const id of ['exc','wet','eng','farm','ag','future','hybrid'])$(id).addEventListener('click',()=>{
  if(pane.hidden)return;
  clearTimeout(timer);pane.hidden=true;btn.classList.remove('active');
  if(id==='exc'){document.querySelector('main').hidden=document.querySelector('footer').hidden=false;$('exc').classList.add('active')}
 });
 btn.onclick=()=>{
  if(!pane.hidden)return;
  $('ag').click();$('exc').click();
  document.querySelector('main').hidden=document.querySelector('footer').hidden=true;
  $('exc').classList.remove('active');btn.classList.add('active');pane.hidden=false;fields();render();window.scrollTo(0,0)
 };
 if(location.hash==='#impact')btn.click()
}
