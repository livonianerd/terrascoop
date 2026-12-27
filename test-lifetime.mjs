import assert from 'node:assert/strict';
import {assumptions,project,calendar,summarize} from './lifetime.mjs';
import {settings,cropTypes,layout} from './agriculture.mjs';
import {plan} from './mission.mjs';
import {defaults} from './engineering.mjs';
const m=plan({...defaults,seed:7,relief:5,slope:4,travel:1.5,turn:3.5,barriers:4});
const p={...settings,...cropTypes.sorghum,crop:'sorghum',relief:5};
const g=[0,1,2,3,4].map(i=>layout(m,p,i));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
const run=(a={},i=0)=>project(m,p,{...assumptions,...a},g,i);
const results=run();
assert.deepEqual(calendar(p,assumptions,0),calendar(p,assumptions,0));
assert.notEqual(results[0].rain,run({},1)[0].rain);
for(const s of results){
 assert.equal(s.years.length,20);
 let sum=0;
 for(const [j,y] of s.years.entries()){
  close(y.rain,results[0].years[j].rain);
  close(y.water+y.direct+y.runon,y.finalWater+y.transp+y.drain+y.evap);
  if(j)close(y.water,s.years[j-1].finalWater*assumptions.carry/100);
  close(y.cost,y.operations+y.inputs+y.construction+y.maintenance);
  close(y.total,sum+=y.revenue-y.cost);
  assert.ok(y.condition>=0&&y.condition<=1);
  if(s.type&&j%3===0){close(y.condition,1);close(y.maintenance,0)}
 }
 close(s.total,sum);close(s.roi,100*s.total/s.spent)
}
close(results[0].capital+results[0].upkeep,0);
close(results[1].capital,7*m.cost);
close(results[2].capital,700);close(results[2].upkeep,104);
close(run({discount:0})[2].npv,results[2].total);
close(run({repair:0})[1].upkeep,0);
assert.ok(run({repair:0})[1].years[1].condition<results[1].years[1].condition);
assert.ok(run({storageGain:1})[1].capacity>p.storage);
assert.ok(results[3].nutrients>results[1].nutrients);
for(const life of [1,3,5,10,20]){
 const budget=run({rowLife:life,moonLife:life});
 close(budget[2].capital,100*Math.ceil(20/life));
 console.log('Life',life,budget.map(s=>Math.round(s.total)))
}
const stats=summarize(Array.from({length:100},(_,i)=>run({},i)));
console.log(stats);
for(const r of stats)assert.ok(r.low<=r.median&&r.median<=r.high);
console.log('Long-term checks passed')
