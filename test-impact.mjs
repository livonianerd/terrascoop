import assert from 'node:assert/strict';
import {compare,terrain,nation,defaults16 as v,layout16} from './impact.mjs';
import {mali} from './mali.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
assert.equal(mali.years.length,15);
assert.equal(mali.years[14].tonnes,1528000);
assert.equal(mali.years[14].ha,1633000);
for(const [i,s] of mali.years.entries()){
 assert.equal(s.year,2009+i);assert.equal(s.daily.length,120);assert.ok(s.daily.every(x=>Number.isFinite(x)&&x>=0));
 assert.ok(s.kg>0&&s.use>0&&s.ha>0)
}
for(const x of [4,40,75])for(const y of [4,40,75])assert.ok(terrain({...v,x,y}).slope>=0);
assert.equal(layout16({...v,planter:4},12),null);
for(const size of [10,50,100,500,1000]){
 const [d,r]=compare({...v,size});assert.ok(r.area<d.area&&d.area<=size);
 close(r.distance,r.passes*r.length/1000)
}
for(const mode of ['history','synthetic','drought']){
 const a={...v,mode};
 const [d,...rest]=compare(a,[6,12,18,24]);
 for(const r of rest){
  let total=0,npv=0;
  for(const [i,y] of r.years.entries()){
   close(y.rain,d.years[i].rain);
   close(y.direct+y.runon+y.water,y.evap+y.transp+y.final+y.drain);
   assert.ok(y.direct+y.runon<=y.rain+1e-6);
   total+=y.margin;close(total,y.total);
   npv+=((y.grain*a.price-y.operating)/1.04-y.works)/1.04**i;close(npv,y.npv);
   close(y.works,r.build/a.size*(i%a.life?.08:1));
   if(mode==='drought')close(y.rain,mali.years[i].daily.reduce((x,b)=>x+b)*((i+1)%5?1:.6))
  }
  close(r.npv,npv);assert.ok(r.both<=r.wins&&r.both<=r.positive);
  for(const q of nation({...a,adopt:0},d,r))close(q.after,q.gap);
  for(const q of nation(a,d,r)){close(q.reduction,q.gap-q.after);assert.ok(q.after>=0)}
 }
 console.log(mode,rest.map(r=>[r.w,(r.npv-d.npv).toFixed(2),r.wins,r.both]))
}
const [d,r]=compare(v),[d2,r2]=compare({...v,care:.5,gain:1});
assert.ok(r2.years.at(-1).stock>r.years.at(-1).stock);
assert.ok(r2.years.at(-1).capacity>r.years.at(-1).capacity);
const f=nation(v,d,r);
console.log('Mean supply change and gap reduction',...['delivered','reduction'].map(k=>f.reduce((a,y)=>a+y[k],0)/15));
close(compare({...v,price:r.breakEven})[1].npv,0);
console.log('Impact checks passed')
