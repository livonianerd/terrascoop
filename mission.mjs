import {estimate} from './engineering.mjs';
import {Plot} from './hydrology.mjs';
import {connect,axle,clear} from './steering.mjs';
export const side=250,cell=100/side;
const pi=Math.PI;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function plan(p){
 const phase=p.seed*2.399963,amplitude=p.slope===0?0:p.relief;
 const offset=x=>amplitude*(.73*Math.sin(x*.072+phase)+.27*Math.cos(x*.141-phase));
 const height=(x,y)=>(100-y+offset(x))*p.slope/100;
 const rows=[],sites=[],legs=[];
 const width=.88*Math.cos(p.B*pi/180),outer=p.R+width/2+.8;
 const turn=p.turn??3.5,margin=10;
 const obstacles=Array.from({length:p.barriers??4},(_,i)=>({
   x:23+(i%2)*46+8*Math.cos(phase+i*2),y:21+Math.floor(i/2)*26+5*Math.sin(phase+i),r:i%2?1.6:1.2,tree:i%2===0
 }));
 let skipped=0;
 const paths=[];
 let rejected=0;
 // For this height function y=level+offset(x) is an exact contour.
 for(let j=0,level=margin;level<=100-margin+p.relief;level+=p.rows,j++){
  const row=[];
  for(let x=margin+(j%2)*p.pitch/2;x<=100-margin;x+=p.pitch){
   const y=level+offset(x),a=Math.atan2(offset(x+.05)-offset(x-.05),.1);
   const point={x,y,a,level,row:j};
   if(!clear(axle(point),obstacles)||y<margin||y>100-margin||sites.some(q=>dist(q,point)<2*outer)||row.some(q=>dist(q,point)<2*outer)){rejected++;continue}
   row.push(point)
  }
  if(!row.length)continue;
  if(rows.length%2)row.reverse();
  const accepted=[];
  for(const b of row){
   const prev=sites.at(-1),path=prev?connect(prev,b,turn,obstacles):null;
   if(prev&&!path){skipped++;continue}
   paths.push(path);sites.push(b);accepted.push(b)
  }
  if(accepted.length)rows.push({level,row:accepted});
 }
 const mech=estimate(p,false);
 let distance=0,seconds=0,roll=0;
 for(const [i,b] of sites.entries()){
  const a=sites[i-1]||b,path=paths[i],d=path?.length||0;
  distance+=d;
  const arrival=seconds+d/p.travel,begin=arrival+p.move,end=begin+mech.cycle;
  legs.push({a,b,path,roll,start:seconds,arrival,begin,end});roll+=d*(path?.gear||1);seconds=end
 }
 const hours=seconds/(36*p.util),fuel=hours*p.burn,cost=hours*p.hourly+fuel*p.diesel;
 return {roll,obstacles,turn,skipped,sites,rows,legs,seconds,distance,hours,fuel,cost,height,offset,mech,rejected,outer,width,p}
}
export function position(plan,time){
 const i=plan.legs.findIndex(l=>l.end>time);
 if(i<0)return {done:plan.sites.length,state:'Complete',roll:plan.roll,...plan.sites.at(-1),fraction:0};
 const l=plan.legs[i],{a,b}=l;
 if(time<l.arrival){
  const t=(time-l.start)/(l.arrival-l.start);
  const s=t*l.path.length;
  return {done:i,state:l.path.gear>0?'Drive':'Reverse',...l.path.at(s),roll:l.roll+s*l.path.gear,fraction:0}
 }
 const start=l.begin+1+Math.max(2,5*plan.mech.slewFlow/plan.p.flow)+Math.max(1,plan.mech.lowerFlow/plan.p.flow);
 const fraction=Math.min(1,Math.max(0,(time-start)/plan.mech.cutSeconds));
 const clamp=v=>Math.max(0,Math.min(1,v)),cutEnd=start+plan.mech.cutSeconds;
 const lowering=Math.max(1,plan.mech.lowerFlow/plan.p.flow),lift=Math.max(2,2*plan.mech.liftFlow/plan.p.flow);
 const depth=clamp((time-start+lowering)/lowering)-clamp((time-cutEnd)/lift);
 const deploy=clamp(time-l.begin)-clamp(time-l.end+1);
 const sweep=clamp((time-l.begin-1)/(start-lowering-l.begin-1))-2*fraction+clamp((time-cutEnd-lift)/(l.end-1-cutEnd-lift));
 return {...b,roll:l.roll+(l.path?.length||0)*(l.path?.gear||1),depth,deploy,sweep,done:i,state:time<l.begin?'Position':time<start?'Lower':fraction<1?'Cut':'Lift & return',fraction}
}
// Map screen south to solver column zero. Sample each earthwork at nine points per cell.
export const index=(x,y)=>x*side+side-1-y;
export function fieldBeds(plan){
 const {p,outer,width,height}=plan,base=new Float64Array(side*side);
 for(let x=0;x<side;x++)for(let y=0;y<side;y++)base[index(x,y)]=height((x+.5)*cell,(y+.5)*cell);
 const bed=base.slice();
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 for(const site of plan.sites){
  const parts=[],c=Math.cos(site.a),s=Math.sin(site.a);
  let cut=0,fill=0;
  for(let x=Math.floor((site.x-outer)/cell);x<Math.ceil((site.x+outer)/cell);x++)
   for(let y=Math.floor((site.y-outer)/cell);y<Math.ceil((site.y+outer)/cell);y++){
    let removed=0,added=0;
    for(let u=0;u<3;u++)for(let v=0;v<3;v++){
     const X=(x+(u+.5)/3)*cell-site.x,Y=(y+(v+.5)/3)*cell-site.y;
     const down=Y*c-X*s,across=X*c+Y*s;
     if(down<=0)continue;
     const r=Math.hypot(X,Y)-p.R,taper=smooth(Math.atan2(down,Math.abs(across))*p.R/.22);
     removed+=p.D*smooth((width/2-Math.abs(r))/(width*.28))*taper/9;
     added+=Math.max(0,1-Math.abs(r-width/2-.4)/.4)*taper/9
    }
    if(removed||added){parts.push([index(x,y),removed,added]);cut+=removed;fill+=added}
   }
  for(const [i,r,a] of parts)bed[i]+=a*cut/fill-r
 }
 return [base,bed]
}
export function fieldStorm(plan){
 return fieldBeds(plan).map(b=>new Plot(b,side,cell))
}
