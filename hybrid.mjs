import {project,horizon} from './lifetime.mjs';
export const setup={header:6,planter:3,tractor:2.4,combine:3.6,head:12,gap:6,buffer:.5,track:.25,km:24,compact:1,target:20,minArea:0};
export const widths=[6,12,18,24,0];
export function evaluate({m,p,a,trial},s,width){
 const {header,planter,tractor,combine,head,gap,buffer,track}=s;
 const dry=!width,w=width||header,L=100-2*head;
 const blocks=[],sites=[],excluded=[],plant=[],cut=[],tracks=[];
 const out={width,blocks,sites,excluded,plant,cut,tracks,skipped:0};
 const fail=reason=>({...out,reason});
 if(header%planter||w%header)return fail('Choose whole planter passes per header and whole headers per band.');
 if(tractor>planter||combine>header)return fail('A vehicle exceeds its working width.');
 const R=m.outer,inner=m.p.R-m.width/2;
 let area=0,donor=0;
 for(let y=2,j=0;y+w+(dry?0:gap)<=98;y+=w+(dry?0:gap),j++){
  let productive=0;
  for(let top=y;top<y+w;top+=header){
   if(m.obstacles.some(o=>o.x+o.r+buffer>=head&&o.x-o.r-buffer<=100-head&&o.y+o.r+buffer>=top&&o.y-o.r-buffer<=top+header)){
    out.skipped++;continue
   }
   blocks.push({top});
   const strips=[];
   function pass(list,center,body,tool){
    list.push({center,body,tool});
    for(const sign of [-1,1]){
     const left=center+sign*(body*.35)-track/2;
     strips.push([left,left+track])
    }
   }
   pass(cut,top+header/2,combine,header);
   for(let k=0;k<header;k+=planter)pass(plant,top+k+planter/2,tractor,planter);
   let last=top,net=header;
   for(const [lo,hi] of strips.sort((a,b)=>a[0]-b[0])){
    const start=Math.max(lo,last);
    if(hi>start){net-=hi-start;tracks.push([start,hi-start])}
    last=Math.max(hi,last)
   }
   productive+=net
  }
  area+=productive*L/10000;
  if(dry||!productive)continue;
  // Fit the full rotated half disk, including the outer spoil allowance.
  for(let x=head+R+(j%2)*m.p.pitch/2;x<=100-head-R;x+=m.p.pitch){
   const angle=Math.atan2(m.offset(x+.05)-m.offset(x-.05),.1);
   const up=R*Math.abs(Math.sin(angle)),cy=y+w+(gap+up-R)/2;
   const site={x,y:cy,angle};
   if(cy-up<y+w+buffer||cy+R>y+w+gap-buffer||
      m.obstacles.some(o=>Math.hypot(x-o.x,cy-o.y)<R+o.r+buffer)||
      sites.some(o=>Math.hypot(x-o.x,cy-o.y)<2*R+buffer)){
    excluded.push(site);continue
   }
   sites.push(site);
   // Disjoint mouth projections receive runoff only from this upslope band.
   donor+=productive*2*inner*Math.cos(angle)/10000
  }
 }
 if(!blocks.length)return fail('Obstacles exclude every full pass.');
 if(!dry&&!sites.length)return fail('No basins fit. Widen the water strip or reduce the footprint.');
 if(!dry&&(m.mech.issues.length||!m.sites.length))return fail('Check Engineering and Field for a viable earthworks plan.');
 const basin=sites.length*Math.PI*inner**2/20000;
 const distance=L*(plant.length+cut.length)/1000;
 const build=sites.length?m.cost*sites.length/m.sites.length:0;
 const [row,moon]=project({...m,cost:build},{...p,passCost:distance*s.km,basinCost:s.compact*sites.length},a,
  [{area,catchment:0,moon:false,contour:false},{area:basin,catchment:donor,moon:true,contour:false}],trial);
 const redirected=moon.years.reduce((sum,r)=>sum+r.runon*basin*10,0)/horizon;
 return {...out,row,moon,donor,area,basin,distance,redirected,ha:area+basin,
  margin:row.total+moon.total,npv:row.npv+moon.npv,spent:row.spent+moon.spent,
  rowsKg:row.tonnes*1000/horizon,moonKg:moon.tonnes*1000/horizon}
}
export function best(plans,s){
 return plans.filter(r=>r.width&&!r.reason&&r.redirected>=s.target&&r.ha*100>=s.minArea).sort((a,b)=>b.margin-a.margin)[0]
}
