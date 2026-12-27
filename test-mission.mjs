import assert from 'node:assert/strict';
import {axle,clear} from './steering.mjs';
import {defaults} from './engineering.mjs';
import {plan,position,fieldBeds,fieldStorm} from './mission.mjs';
const params={...defaults,seed:7,slope:4,relief:5,travel:1.5};
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b);
for(const options of [{},{turn:3,barriers:0},{turn:5,barriers:6},{rows:4,pitch:4,relief:9,R:2.6},{rows:30,pitch:20,slope:0},{R:1.7,seed:93,slope:12,relief:9}]){
 const m=plan({...params,...options});
 assert.ok(m.sites.length);
 m.rows.forEach(({level,row},i)=>{
  for(const s of row)close(m.height(s.x,s.y),(100-level)*m.p.slope/100);
  if(row.length>1)assert.equal(row[0].x<row.at(-1).x,i%2===0)
 });
 let distance=0;
 m.sites.forEach((s,i)=>{
  for(const v of [s.x,s.y])assert.ok(v>=m.outer&&v<=100-m.outer);
  for(const b of m.sites.slice(0,i))assert.ok(Math.hypot(s.x-b.x,s.y-b.y)>=2*m.outer);
  assert.ok(clear(axle(s),m.obstacles));
  if(i){
   const path=m.legs[i].path;
   const start=path.at(0),end=path.at(path.length);
   for(const [a,b] of [[start,m.sites[i-1]],[end,s]]){
    close(a.x,b.x);close(a.y,b.y);close(Math.cos(a.a-b.a),1)
   }
   let prev=start,chord=0;
   for(const q of path.points){
    assert.ok(clear({x:q.ax,y:q.ay},m.obstacles));
    assert.ok(Math.abs(q.curvature)<=1/m.turn+1e-9);
    const d=Math.hypot(q.ax-prev.ax,q.ay-prev.ay);
    assert.ok(d<.241);
    assert.ok(Math.abs(Math.sin((q.a-prev.a)/2))*2*m.turn<=d+1e-6);
    chord+=d;prev=q
   }
   assert.ok(Math.abs(chord-path.length)<.001*path.length);
   distance+=path.length
  }
  assert.equal(position(m,m.legs[i].end).done,i+1)
 });
 close(m.distance,distance);
 close(m.hours,(distance/m.p.travel+m.sites.length*(m.p.move+m.mech.cycle))/3600/(m.p.util/100));
 const [base,cut]=fieldBeds(m);
 close(base.reduce((n,h,i)=>n+h-cut[i],0),0);
 assert.ok(cut.some((h,i)=>h<base[i])&&cut.some((h,i)=>h>base[i]))
}
const m=plan(params);
assert.equal(m.sites.length,81);
assert.ok(m.legs.some(l=>l.path?.gear===-1));
assert.ok(m.legs.some(l=>l.path?.gear===1));
for(const plot of fieldStorm(m)){
 for(let i=0;i<1350;i++)plot.step(50,8,30);
 const {rain,out,soaked,stored}=plot.stats();
 close(rain,250000,.001);close(rain,soaked+stored+out,.001);
 assert.ok(plot.water.every(h=>Number.isFinite(h)&&h>=0));
 console.log({rain,out,soaked,stored})
}
console.log('Mission tests passed');
