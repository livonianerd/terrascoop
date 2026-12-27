import assert from 'node:assert/strict';
import {settings,weather,cropTypes,names,season,layout} from './agriculture.mjs';
import {defaults} from './engineering.mjs';
import {plan} from './mission.mjs';
const m=plan({...defaults,seed:7,relief:5,slope:4,travel:1.5,turn:3.5,barriers:4});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
for(const [crop,spec] of Object.entries(cropTypes)){
 const p={...settings,...spec,crop,relief:5},rain=weather(p);
 close(rain.reduce((a,b)=>a+b),350);
 assert.deepEqual(weather(p),rain);
 assert.equal(rain.filter(v=>v>0).length,p.storms);
 const results=names.map((_,i)=>season(m,p,i,rain));
 for(const s of results){
  const {area,points,catchment}=s.geometry;
  close(points.length*.125,area*10000);
  assert.ok(area>0&&area+catchment<=.810001);
  close(s.profit,s.tonnes*p.price-s.earth-s.operations-s.inputs);
  close(s.tonnes,s.yieldT*area*(1-(s.type===4?p.robotLoss:p.loss)/100));
  let rainfall=0;
  for(const d of s.days){
   rainfall+=d.rain;
   close(d.moisture+d.transp+d.evap+d.drain,s.days[0].moisture+d.runon+d.retained);
   assert.ok(d.moisture>=0&&d.moisture<=p.storage);
   assert.ok((d.retained+d.runon)*area<=rainfall*(area+catchment)+1e-6);
  }
  for(const opts of [{initial:0,rain:0},{fertility:0,boost:0}]){
   close(season(m,{...p,...opts},s.type,undefined,s.geometry).tonnes,0)
  }
 }
 close(results[2].yieldT,results[4].yieldT);
 close(results[1].geometry.area,results[3].geometry.area);
 assert.ok(results[0].geometry.area>results[2].geometry.area);
 assert.ok(layout(m,{...p,strip:2},2).area>results[2].geometry.area);
 console.log(crop,results.map(s=>[Math.round(s.tonnes*1000),Math.round(s.profit)]));
}
console.log('Daily balance, five layouts, dry and nutrient-limited cases and budgets passed.');
