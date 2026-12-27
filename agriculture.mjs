// Areas in hectares, daily water in mm over the planted area unless specified.
export const cropTypes={
 sorghum:{name:'Sorghum',days:120,ky:.9,et:500,potential:4,price:240},
 maize:{name:'Maize',days:135,ky:1.25,et:560,potential:6,price:210}
};
export const settings={rain:350,storms:16,weather:7,storage:110,initial:30,runoff:30,capture:55,
 fertility:65,boost:20,strip:3,seedCost:160,passCost:110,robotCost:140,basinCost:130,
 contourCost:100,compost:160,loss:8,robotLoss:5,years:3};
export const names=['Dryland rows','Half-moons','Contour rows','Half-moons + compost','Precision contour'];
const clamp=x=>Math.min(1,Math.max(0,x));
export function weather(p){
 let seed=p.weather;
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const n=cropTypes[p.crop].days,rain=new Float64Array(n);
 const available=Array.from({length:n},(_,i)=>i);
 for(let j=0;j<p.storms;j++){
  const [day]=available.splice(Math.floor(rand()*available.length),1);
  rain[day]=.4+rand()*1.2
 }
 const total=rain.reduce((a,b)=>a+b,0);
 return rain.map(x=>x*p.rain/total)
}
function place(m,p,type){
 const moon=type===1||type===3,contour=type===2||type===4;
 const points=[],bands=[];
 // One point per 25 cm in a 50 cm strip. A contour pass seeds two rows.
 function point(x,y,a){
  if(x<5||x>95||y<5||y>95||m.obstacles.some(o=>Math.hypot(x-o.x,y-o.y)<o.r+2))return;
  points.push({x,y,a})
 }
 if(moon){
  const inner=m.p.R-m.width/2;
  for(const s of m.sites){
   const c=Math.cos(s.a),sn=Math.sin(s.a);
   for(let y=.25;y<inner;y+=.5){
    const half=Math.sqrt(inner**2-y**2);
    for(let x=-half+.125;x<=half-.125;x+=.25)
     point(s.x+c*x-sn*y,s.y+sn*x+c*y,s.a)
   }
  }
 }else{
  const pitch=contour?p.strip:1;
  for(let j=0,level=5.5-(contour?p.relief:0);level<=94.5+(contour?p.relief:0);level+=pitch,j++){
   const band=[];
   for(let k=0;k<360;k++){
    const x=j%2?94.875-k*.25:5.125+k*.25,y=level+(contour?m.offset(x):0);
    const a=(j%2?Math.PI:0)+(contour?Math.atan2(m.offset(x+.05)-m.offset(x-.05),.1):0);
    if(y>=5.25&&y<=94.75){point(x,y-.25,a);point(x,y+.25,a);band.push({x,y})}
   }
   if(band.length)bands.push(band)
  }
 }
 return {points,bands}
}
export function layout(m,p,type){
 const {points,bands}=place(m,p,type);
 const moon=type===1||type===3,contour=type===2||type===4;
 const area=points.length/80000;
 // Bound the donor strip for each basin by its spacing rectangle.
 const footprint=moon?m.sites.length*m.p.pitch*m.p.rows/10000:area*(contour?p.strip:1);
 const catchment=Math.max(0,Math.min(.81,footprint)-area);
 return {points,bands,area,catchment,moon,contour}
}
export function season(m,p,type,rain=weather(p),geometry=layout(m,p,type)){
 const {area,catchment,moon,contour}=geometry,crop=cropTypes[p.crop],amended=type===3,robot=type===4;
 const demand=rain.map((_,i)=>.35+.85*Math.sin(Math.PI*(i+.5)/rain.length)**2);
 const sum=demand.reduce((a,b)=>a+b,0);
 const nutrient=clamp((p.fertility+(amended?p.boost:0))/100);
 const start=p.storage*p.initial/100;
 let moisture=start,evap=0,transp=0,drain=0,runon=0,retained=0,wetDays=0;
 const days=[{moisture,evap,transp,drain,runon,retained,canopy:0,rain:0}];
 for(let i=0;i<rain.length;i++){
  const f=(i+.5)/rain.length,canopy=clamp(f/.4)*clamp((1.15-f)/.4);
  const direct=rain[i]*(1-p.runoff/100);
  const extra=area?rain[i]*p.runoff/100*p.capture/100*catchment/area:0;
  retained+=direct;runon+=extra;moisture+=direct+extra;
  drain+=Math.max(0,moisture-p.storage);moisture=Math.min(p.storage,moisture);
  if(moisture>1&&i<20)wetDays++;
  const need=p.et*demand[i]/sum;
  const e=Math.min(moisture,need*(.65-.55*canopy));moisture-=e;evap+=e;
  const t=Math.min(moisture,(need-need*(.65-.55*canopy))*clamp(moisture/(p.storage*.45)));
  transp+=t;moisture-=t;
  days.push({moisture,evap,transp,drain,runon,retained,canopy,rain:rain[i]})
 }
 const response=clamp(1-crop.ky*(1-(transp+evap)/p.et));
 const yieldT=wetDays&&transp>0?p.potential*response*nutrient:0;
 const tonnes=yieldT*area*(1-(robot?p.robotLoss:p.loss)/100);
 const earth=(moon?m.cost:contour?p.contourCost:0)/p.years;
 const operations=moon?p.basinCost:robot?p.robotCost:p.passCost;
 const inputs=area*(p.seedCost+(amended?p.compost:0));
 const cost=earth+operations+inputs,revenue=tonnes*p.price;
 const valid=!moon||!m.mech.issues.length;
 return {type,geometry,days,yieldT,tonnes,earth,inputs,operations,cost,revenue,profit:revenue-cost,valid,nutrient}
}
