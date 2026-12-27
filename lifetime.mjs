import {season,weather,names} from './agriculture.mjs';
export const horizon=15;
export const assumptions={spread:30,carry:20,moonLife:3,rowLife:3,sediment:6,damage:4,repair:50,repairCost:8,
 depletion:.5,residual:1,storageGain:0,discount:4};
const clamp=(x,max=1)=>Math.max(0,Math.min(x,max));
export function calendar(p,a,trial){
 // Reproducible, independent synthetic wet-season totals and event schedules.
 let state=(Math.imul(trial+1,2246822519)^Math.imul(p.weather,3266489917))>>>0;
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return (state+.5)/4294967296};
 const sigma=Math.sqrt(Math.log1p((a.spread/100)**2));
 return Array.from({length:horizon},()=>{
  const z=Math.sqrt(-2*Math.log(rand()))*Math.cos(2*Math.PI*rand());
  const rain=p.rain*Math.exp(z*sigma-sigma*sigma/2);
  return {rain,daily:weather({...p,rain,weather:Math.floor(rand()*4294967296)})}
 })
}
export function project(m,p,a,geometries,trial=0){
 const climate=calendar(p,a,trial);
 return names.slice(0,geometries.length).map((name,type)=>{
  const g=geometries[type],works=g.moon||g.contour;
  const build=g.moon?m.cost:g.contour?p.contourCost:0;
  const life=g.moon?a.moonLife:a.rowLife;
  let silt=0,wear=0,nutrients=p.fertility,capacity=p.storage,water=capacity*p.initial/100;
  let total=0,spent=0,npv=0,tonnes=0,capital=0,upkeep=0,failures=0;
  const years=climate.map(({rain,daily},i)=>{
   const rebuild=works&&i%life===0;
   if(rebuild){silt=0;wear=0}
   const service=works&&!rebuild&&a.repair>0&&(silt>0||wear>0);
   if(service){silt*=1-a.repair/100;wear*=1-a.repair/100}
   const construction=rebuild?build:0,maintenance=service?build*a.repairCost/100:0;
   const condition=works?(1-silt)*(1-wear):0;
   // Use the daily root-zone solver. Replace its annual allocation with dated cash expenses.
   const harvest=season(m,{...p,storage:capacity,initial:100*water/capacity,weather:p.weather,
     capture:p.capture*condition,fertility:nutrients,rain},type,daily,g);
   const end=harvest.days.at(-1),cost=harvest.inputs+harvest.operations+construction+maintenance;
   const margin=harvest.revenue-cost;
   capital+=construction;upkeep+=maintenance;total+=margin;spent+=cost;tonnes+=harvest.tonnes;
   const factor=1+a.discount/100;
   npv-=(construction+maintenance)/factor**i;
   npv+=(harvest.revenue-harvest.inputs-harvest.operations)/factor**(i+1);
   if(harvest.tonnes===0)failures++;
   // Silt and erosion are scenario indices, not measured sediment volumes.
   const exposure=rain/350;
   if(works){
    silt=clamp(silt+a.sediment/100*exposure);
    wear=clamp(wear+a.damage/100*exposure*Math.max(...daily)/50)
   }
   const record={year:i+1,rain,action:rebuild?(i?'Rebuild':'Build'):service?'Repair':works?'Reuse':'None',
    construction,maintenance,condition,silt,wear,water,finalWater:end.moisture,runon:end.runon,drain:end.drain,
    direct:end.retained,evap:end.evap,transp:end.transp,capacity,nutrients,available:harvest.nutrient*100,
    grain:harvest.tonnes*1000,revenue:harvest.revenue,operations:harvest.operations,inputs:harvest.inputs,
    cost,margin,total,spent,npv,capital,upkeep,tonnes,failures};
   // Net nutrient drawdown after ordinary replenishment. Annual compost is paid every season.
   nutrients=clamp(nutrients-a.depletion*harvest.yieldT+(type===3?a.residual:0),100);
   capacity=Math.min(1.5*p.storage,capacity+a.storageGain*condition);
   water=end.moisture*a.carry/100;
   return record
  });
  const last=years.at(-1);
  return {name,type,years,valid:!g.moon||!m.mech.issues.length,roi:last.spent?100*last.total/last.spent:null,...last}
 })
}
export function summarize(runs){
 return names.map((_,i)=>{
  const sorted=runs.map(run=>run[i].total).sort((a,b)=>a-b);
  const q=f=>sorted[Math.round(f*(sorted.length-1))];
  return {low:q(.1),median:q(.5),high:q(.9),positive:sorted.filter(x=>x>0).length/runs.length,
    beat:runs.filter(run=>run[i].total>run[0].total).length/runs.length}
 })
}
