import {mali} from './mali.mjs';
import {season,cropTypes,settings} from './agriculture.mjs';
import {calendar,assumptions,horizon} from './lifetime.mjs';
export const defaults16={size:100,head:12,header:6,planter:3,spacing:12,foot:.6,km:24,turn:1,build:100,life:10,repair:8,price:275,discount:4,capture:55,rain:350,stress:40,frequency:5,erosion:6,carbon:1,returnC:.12,care:0,save:0,gain:0,extra:0,adopt:20,eligible:30,delivery:80,transfer:50,mode:'history',x:40,y:40};
const sum=a=>a.reduce((x,y)=>x+y,0);
export function terrain(v){
 const {x,y}=v,z=mali.z;
 // Centered differences over ~245 m, averaged over a 5 x 5 neighborhood.
 let slope=0;
 for(let j=y-2;j<=y+2;j++)for(let i=x-2;i<=x+2;i++)
  slope+=Math.hypot((z[j][i+2]-z[j][i-2])/241,(z[j+2][i]-z[j-2][i])/247)*4;
 return {slope,z:z[y][x]}
}
export function layout16(v,w){
 const side=Math.sqrt(v.size*10000),length=side-2*v.head,unit=w||v.header;
 if(unit%v.header||v.header%v.planter||length<=0||v.foot>=unit)return null;
 const bands=Math.floor(side/unit),span=bands*unit,usable=span-(w?bands*v.foot:0);
 const area=usable*length/10000,passes=span/v.header+span/v.planter;
 const distance=passes*length/1000,turns=passes-2,ridgeKm=w?bands*length/1000:0;
 const build=ridgeKm*v.build*1.2; // one hectare of 12 m spacing has 0.833 km of ridges
 return {w,side,length,bands,span,area,passes,turns,distance,ridgeKm,build,
  operations:distance*v.km+turns*v.turn,coverage:area/v.size}
}
export function climate(v,i){
 const seq=v.mode==='synthetic'?calendar({...settings,crop:'sorghum',rain:v.rain},assumptions,i):mali.years;
 return seq.map((s,j)=>{
  const shock=v.mode==='drought'&&(j+1)%v.frequency===0;
  const daily=Float64Array.from(s.daily,n=>n*(shock?1-v.stress/100:1));
  return {daily,rain:sum(daily),shock}
 })
}
function farm(v,g,weather,slope){
 const ridge=g.w>0;
 const p={...settings,...cropTypes.sorghum,crop:'sorghum'};
 let stock=v.carbon*26,capacity=p.storage,fertility=p.fertility,water=33,silt=0,wear=0,npv=0,total=0;
 const years=weather.map(({rain,daily,shock},i)=>{
  const rebuild=ridge&&i%v.life===0;
  if(rebuild)silt=wear=0;
  else if(ridge&&v.repair){silt*=.5;wear*=.5}
  const condition=ridge?(1-silt)*(1-wear):0;
  const capture=Math.min(100,v.capture*12/(g.w||12))*condition;
  const h=season({mech:{issues:[]}}, {...p,initial:100*water/capacity,storage:capacity,fertility,capture},0,daily,
   {area:g.area,catchment:g.area,moon:false,contour:false});
  const end=h.days.at(-1),grain=h.tonnes/v.size,scale=1/v.size;
  const works=g.build*scale*(rebuild?1:v.repair/100),operating=(g.operations+h.inputs)*scale+(ridge?v.extra:0);
  const net=grain*v.price-operating;
  total+=net-works;npv+=(net/(1+v.discount/100)-works)/(1+v.discount/100)**i;
  const erosion=v.erosion*rain/350*(1+slope/4)*(1-capture/100);
  const lost=stock/2600*erosion;
  stock=Math.max(0,stock*.99-lost+h.yieldT*v.returnC+(ridge?v.care:0));
  const record={year:i+1,rain,shock,grain,works,operating,margin:net-works,total,npv,erosion,stock,capacity,fertility,
    capture,runon:end.runon,drain:end.drain,water,direct:end.retained,final:end.moisture,evap:end.evap,transp:end.transp};
  capacity=Math.max(55,Math.min(165,110+(stock-v.carbon*26)*v.gain));
  fertility=Math.max(0,fertility-.5*h.yieldT*(1-(ridge?v.save/100:0)));
  water=end.moisture*.2;
  silt=Math.min(1,silt+.06*rain/350);wear=Math.min(1,wear+.04*rain/350*Math.max(...daily)/50);
  return record
 });
 return years
}
export function compare(v,options=[v.spacing]){
 const {slope}=terrain(v),runs=v.mode==='synthetic'?100:1;
 const layouts=[0,...options].map(w=>layout16(v,w));
 const out=layouts.map(g=>g&&({...g,years:Array.from({length:horizon},()=>({})),wins:0,both:0,positive:0,annual:0,discountGrain:0}));
 for(let i=0;i<runs;i++){
  const weather=climate(v,i);
  let base;
  for(const row of out){
   if(!row)continue;
   const years=farm(v,row,weather,slope),last=years.at(-1);
   if(!row.w)base=years;
   if(last.npv>base.at(-1).npv){row.wins++;if(last.npv>0)row.both++}
   if(last.npv>0)row.positive++;
   years.forEach((y,j)=>{
    for(const k in y)row.years[j][k]=(row.years[j][k]||0)+y[k]/runs;
    row.annual+=y.grain/runs/horizon;
    row.discountGrain+=y.grain/runs/(1+v.discount/100)**(j+1)
   })
  }
 }
 for(const r of out)if(r){
  const last=r.years.at(-1);
  Object.assign(r,{runs,npv:last.npv,total:last.total,breakEven:r.discountGrain?v.price-last.npv/r.discountGrain:null})
 }
 return out
}
export function nation(v,d,r){
 const reference=v.mode==='history'?d:compare({...v,mode:'history'},[])[0];
 return mali.years.map((s,i)=>{
  const treated=s.ha*v.eligible*v.adopt/10000;
  // Treat weather as a scenario on eligible land only. Retain the rest of national supply.
  const eligible=s.ha*v.eligible/100;
  const baseline=Math.max(0,s.tonnes+(d.years[i].grain-reference.years[i].grain)*eligible*v.transfer/100);
  const change=(r.years[i].grain-d.years[i].grain)*treated*v.transfer/100;
  const delivered=Math.max(-baseline,change*v.delivery/100);
  const gap=Math.max(0,s.use-baseline),after=Math.max(0,s.use-baseline-delivered);
  return {year:s.year,treated,baseline,delivered,gap,after,reduction:gap-after,investment:treated*r.years[i].works}
 })
}
