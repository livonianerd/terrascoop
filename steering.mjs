// East/south coordinates. Tangent arc-line-arc paths for the rear axle.
const pi=Math.PI, tau=pi*2, wrap=a=>((a%tau)+tau)%tau;
export const hitch=1.46,base=2.32;
export function axle(p){
 const h=p.a-pi/2;
 return {x:p.x+hitch*Math.cos(h),y:p.y+hitch*Math.sin(h),h}
}
export function clear(p,obstacles){
 const {x,y}=p;
 if(Math.min(x,y,100-x,100-y)<4.7)return false;
 return obstacles.every(o=>(x-o.x)**2+(y-o.y)**2>(o.r+4.7)**2)
}
function center(p,k,r){return {x:p.x-k*r*Math.sin(p.h),y:p.y+k*r*Math.cos(p.h)}}
export function connect(a,b,r,obstacles){
 let best=null;
 for(const gear of [1,-1]){
  const start=axle(a),end=axle(b),flip=gear===1?0:pi;
  start.h+=flip;end.h+=flip;
  for(const l of [1,-1])for(const u of [1,-1]){
   const c=center(start,l,r),d=center(end,u,r);
   const x=d.x-c.x,y=d.y-c.y,L=Math.hypot(x,y);
   if(L<Math.abs(u-l)*r||L<1e-6)continue;
   const h=Math.atan2(y,x)-Math.asin((u-l)*r/L);
   const first=wrap(l*(h-start.h))*r,last=wrap(u*(end.h-h))*r;
   const line=Math.sqrt(Math.max(0,L*L-((u-l)*r)**2)),length=first+last+line;
   if(best&&length>=best.length)continue;
   function at(s){
    const k=s<first?l:s>=first+line?u:0;
    const angle=s<first?start.h+l*s/r:h+u*Math.max(0,s-first-line)/r;
    const o=s<first+line?c:d,sign=o===c?l:u,travel=k?0:s-first;
    const X=o.x+sign*r*Math.sin(angle)+travel*Math.cos(h),Y=o.y-sign*r*Math.cos(angle)+travel*Math.sin(h);
    const heading=angle-flip;
    return {x:X-hitch*Math.cos(heading),y:Y-hitch*Math.sin(heading),a:heading+pi/2,gear,curvature:k*gear/r,ax:X,ay:Y}
   }
   const points=[];let ok=true;
   for(let j=0,n=Math.ceil(length/.24);j<=n;j++){
    const p=at(length*j/n);
    if(!clear({x:p.ax,y:p.ay},obstacles)){ok=false;break}
    points.push(p)
   }
   if(ok)best={at,length,points,gear}
  }
 }
 return best
}
