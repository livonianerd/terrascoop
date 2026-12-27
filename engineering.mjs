// SI except where noted. Illustrative quasi-static operating envelope.
const pi=Math.PI;
export const defaults={
 R:2.2,D:.15,B:30,length:7,draft:80,factor:1.5,vertical:25,mass:250,
 bar:200,flow:60,bore:80,rod:45,cc:250,ratio:50,hp:60,pull:20,
 pitch:8,rows:8,move:12,util:75,burn:7,diesel:1.15,hourly:40
};
export function linkage(r,h){
 const a=-Math.atan2(h,r);
 const x=-1.23*Math.cos(a)-.12*Math.sin(a),y=-1.23*Math.sin(a)+.12*Math.cos(a);
 const span=Math.hypot(x,y-.52);
 return {span,lever:.52*Math.abs(x)/span}
}
export function estimate(p,swale){
 const radius=swale?1.7:p.R, distance=swale?p.length:pi*p.R;
 const width=.88*Math.cos(p.B*pi/180),area=.72*width*p.D;
 const nominal=p.draft*area,force=nominal*p.factor; // kN
 const weight=p.mass*9.81/1000,down=force*p.vertical/100;
 const torque=swale?0:force*radius;
 const pitchMoment=(down+weight)*radius+(swale?force*(.98+p.D):0);
 const roll=swale?0:force*(.98+p.D);
 const low=linkage(radius,-p.D),high=linkage(radius,.32);
 const stroke=low.span-high.span;
 const ram=pitchMoment/low.lever; // retraction load
 const cap=pi*p.bore**2/4,annulus=cap-pi*p.rod**2/4;
 if(annulus<=0)throw Error('Rod diameter must be smaller than bore.');
 const liftBar=ram*10000/(annulus*.9);
 const minBore=Math.sqrt(p.rod**2+4*ram*10000/(pi*p.bar*.9));
 // Full-bore lowering and annular lift use average travel rates.
 const lowerSeconds=swale?2:1;
 const lowerFlow=cap*stroke*.06/lowerSeconds,liftFlow=annulus*stroke*.06/2;
 const outputCC=p.cc*p.ratio;
 const motorBar=torque*1e3*2*pi*10/(outputCC*.9*.9);
 const slewFlow=swale?0:outputCC*3/(1000*.9);
 const peakFlow=Math.max(lowerFlow,liftFlow,slewFlow*2.5);
 const capTime=(seconds,flow)=>seconds*Math.max(1,flow/p.flow);
 const cutSeconds=swale?16:capTime(10,slewFlow);
 const cycle=capTime(lowerSeconds,lowerFlow)+capTime(2,liftFlow)+cutSeconds+
  (swale?0:2+capTime(2,2.5*slewFlow)+capTime(3,5*slewFlow/3));
 // Pump and traction are sequential. Free slew and lowering assumed lightly loaded.
 const cutKW=swale?force*distance/cutSeconds/.65:motorBar*Math.min(slewFlow,p.flow)/600/.85;
 const liftKW=liftBar*Math.min(liftFlow,p.flow)/600/.85;
 const hp=Math.max(cutKW,liftKW)/.745699872;
 const passes=10000/(p.pitch*p.rows),hours=passes*(cycle+p.move)/3600/(p.util/100);
 const litres=p.burn*hours,cost=litres*p.diesel+hours*p.hourly;
 const issues=[];
 if(liftBar>p.bar)issues.push('lift pressure');
 if(motorBar>p.bar)issues.push('slew pressure');
 if(swale&&force>p.pull)issues.push('drawbar pull');
 if(hp>p.hp)issues.push('engine power');
 return {distance,width,area,nominal,force,down,weight,torque,pitchMoment,roll,
  lever:low.lever,stroke:stroke*1000,ram,liftBar,minBore,lowerFlow,liftFlow,motorBar,
  slewFlow,peakFlow,cycle,cutSeconds,hp,passes,hours,litres,cost,issues,
  pressure:Math.max(liftBar,motorBar),speed:distance/cutSeconds,capacity:1/hours}
}
