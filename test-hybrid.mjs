import {evaluate,best,setup,widths} from './hybrid.mjs';
import {assumptions} from './lifetime.mjs';
import {settings,cropTypes} from './agriculture.mjs';
import {plan} from './mission.mjs';
import {defaults} from './engineering.mjs';
import assert from 'node:assert/strict';
const m=plan({...defaults,seed:7,relief:5,slope:4,travel:1.5,turn:3.5,barriers:4});
const p={...settings,...cropTypes.sorghum,crop:'sorghum',relief:5};
const state={m,p,a:assumptions,trial:0};
const plans=widths.map(w=>evaluate(state,setup,w));
for(const r of plans){
 console.log(r.width,r.reason,r.sites.length,r.ha,r.redirected,r.margin);
 assert.ok(!r.reason&&r.donor<=r.area&&r.ha<=1);
 assert.equal(r.row.years.length,15);
 assert.equal(r.plant.length,2*r.cut.length);
 for(const site of r.sites)for(const {top} of r.blocks)
  assert.ok(site.y+m.outer<=top-setup.buffer||site.y-m.outer*Math.abs(Math.sin(site.angle))>=top+setup.header+setup.buffer);
 for(const [i,y] of r.row.years.entries()){
  const b=r.moon.years[i];
  assert.equal(y.rain,b.rain);
  assert.ok(y.direct*r.area+(b.direct+b.runon)*r.basin<=y.rain*r.ha+1e-7)
 }
 assert.ok(Math.abs(r.margin+r.spent-(r.row.tonnes+r.moon.tonnes)*p.price)<1e-6)
}
assert.equal(plans.at(-1).redirected,0);
assert.ok(best(plans,setup));
assert.equal(best(plans,{...setup,minArea:100}),undefined);
assert.ok(evaluate(state,{...setup,gap:2},12).reason);
assert.ok(evaluate(state,{...setup,header:9},12).reason);
assert.equal(evaluate({...state,p:{...p,runoff:0}},setup,12).redirected,0);
