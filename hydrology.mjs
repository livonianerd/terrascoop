// Depths in metres, rates in mm/hour, time in seconds. Two-second fixed step.
export const N=64, dx=8/N, area=dx*dx, size=N*N;
export function terrain(slope, sample){
 const z=new Float64Array(size);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=(i+.5)*dx-4,y=(j+.5)*dx-4;
  z[j*N+i]=x*slope/100+(sample?sample(x,y):0)
 }
 return z
}
export class Plot{
 constructor(bed,side=N,cell=dx){
  this.side=side;this.cell=cell;
  if(bed.length!==side*side)throw Error("Grid dimensions do not match");
  this.bed=bed;this.water=new Float64Array(bed.length);
  this.seconds=this.rain=this.out=this.soaked=0
 }
 step(rate,capacity,duration,flux){
  const N=this.side,size=N*N,w=this.water,b=this.bed,add=this.seconds<duration*60?rate/1800000:0,limit=capacity/1800000;
  this.rain+=add*size;
  let soaked=0;
  for(let i=0;i<size;i++){
   const h=w[i]+add,loss=Math.min(h,limit);w[i]=h-loss;soaked+=loss
  }
  this.soaked+=soaked;
  // Relax each adjacent pair toward equal free-surface elevation.
  // Alternate sweep direction to reduce directional bias. Never overdraw a cell.
  const reverse=this.seconds%4!==0;
  for(let axis=0;axis<2;axis++){
   const stride=(axis===0)!==reverse?1:N;
   const transfers=flux?.[stride===1?1:0];
   for(let k=0;k<size-stride;k++){
    const i=reverse?size-stride-1-k:k;
    if(stride===1&&i%N===N-1)continue;
    const j=i+stride;
    const flow=Math.max(-w[j],Math.min(w[i],.45*(b[i]-b[j]+w[i]-w[j])));
    if(transfers)transfers[i]=flow;
    w[i]-=flow;w[j]+=flow
   }
  }
  // Open low edge at column zero. No upstream inflow or lateral exchange.
  for(let i=0;i<size;i+=N){this.out+=w[i];w[i]=0}
  this.seconds+=2
 }
 stats(){
  const L=this.cell**2*1000;
  return {rain:this.rain*L,out:this.out*L,soaked:this.soaked*L,stored:this.water.reduce((a,b)=>a+b,0)*L}
 }
}
