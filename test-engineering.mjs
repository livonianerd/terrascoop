import assert from 'node:assert/strict';
import {defaults,estimate,linkage} from './engineering.mjs';
const calc=(changes={},s=false)=>estimate({...defaults,...changes},s);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
const moon=calc(),swale=calc({},true);
close(moon.area,.88*Math.sqrt(.75)*.15*.72);
close(moon.nominal,80*moon.area);
close(moon.torque,moon.force*2.2);
close(swale.torque,0);
close(swale.pitchMoment,(swale.down+swale.weight)*1.7+1.13*swale.force);
close(moon.peakFlow,250*50*7.5/900);
close(calc({flow:200}).cycle,20);
close(swale.cycle,20);
close(swale.hours,10000/64*32/2700);
close(swale.cost,swale.hours*(40+7*1.15));
close(calc({bore:moon.minBore}).liftBar,200);
close(calc({cc:500}).motorBar,moon.motorBar/2);
close(calc({cc:500}).slewFlow,moon.slewFlow*2);
assert.ok(calc({flow:10}).cycle>moon.cycle);
assert.ok(calc({pull:5},true).issues.includes('drawbar pull'));
assert.ok(calc({bar:80}).issues.includes('slew pressure'));
assert.ok(calc({hp:5}).issues.includes('engine power'));
assert.throws(()=>calc({rod:80}));
for(const swale of [true,false])for(const D of [.05,.15,.25])for(const R of [1.7,2.6]){
 const r=calc({D,R},swale);
 assert.ok(r.stroke>0&&r.lever>0&&Object.values(r).filter(x=>typeof x==='number').every(Number.isFinite));
 const arm=swale?1.7:R;
 close(r.stroke,1000*(linkage(arm,-D).span-linkage(arm,.32).span))
}
console.log('Load, pin geometry, pressure, flow, time, cost and limit checks passed.')
