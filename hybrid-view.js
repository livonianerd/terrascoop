import {evaluate,best,setup,widths} from './hybrid.mjs';
const $=id=>document.getElementById(id),cash=n=>(n<0?'−':'')+'$'+Math.abs(n).toFixed(0);
const groups=[
 ['Combine and planter',[
 ['header','Header','m',3,12,3],['combine','Combine body','m',2,5,.1],['planter','Planter','m',2,6,1],['tractor','Tractor body','m',1.6,3.5,.1],['track','Tire lane','m',.15,.45,.05]]],
 ['Access and basins',[
 ['head','Headland per end','m',6,20,1],['gap','Water strip','m',3,10,.5],['buffer','Clearance','m',0,2,.1]]],
 ['Selection and costs',[
 ['target','Min. delivered','m³/yr',0,250,5],['minArea','Min. planted','%',0,90,5],['km','Machine work','$/km',0,100,1],['compact','Basin work','$/site/yr',0,5,.1]]]
];
export function installHybrid(read){
 const pane=$('hybridPane'),button=$('hybrid'),time=$('time11'),play=$('play11'),band=$('band11');
 const c=$('plan11').getContext('2d');
 let state,r,s,frame;
 $('controls11').innerHTML=groups.map(([name,items])=>'<details open><summary>'+name+'</summary>'+items.map(([k,label,u,min,max,step])=>'<label>'+label+'<output id="out11'+k+'"></output><input type="range" id="h11'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+setup[k]+'"></label>').join('')+'</details>').join('');
 function stop(){cancelAnimationFrame(frame);frame=null;play.textContent='Run season'}
 function refresh(){
  stop();s={};
  for(const [,items] of groups)for(const [k,,u] of items){
   s[k]=+$('h11'+k).value;$('out11'+k).textContent=s[k]+' '+u
  }
  const plans=widths.map(w=>evaluate(state,s,w)),choice=best(plans,s);
  r=plans.find(x=>x.width===+band.value);
  $('best11').textContent=choice?'Highest hybrid margin meeting both minimums is '+choice.width+' m at '+cash(choice.margin)+(choice.margin<0?' (a loss).':'.')+' Rows only '+(plans.at(-1).reason?'unavailable.':cash(plans.at(-1).margin)+'.'):'No hybrid meets both minimums with this equipment.';
  $('compare11').innerHTML=plans.map(x=>'<tr class="'+(x===r?'chosen':'')+'"><td><button data-band="'+x.width+'">'+(x.width?x.width+' m':'Rows')+'</button></td>'+(x.reason?'<td colspan="6">Unavailable</td>':[percent(x.ha),x.redirected.toFixed(1),Math.round(x.rowsKg),Math.round(x.moonKg),cash(x.margin),cash(x.npv)].map(v=>'<td>'+v+'</td>').join(''))+'</tr>').join('');
  const {p,a,trial}=state;
  $('basis11').textContent=p.crop+' · '+p.rain+' mm mean · Weather '+(trial+1)+' · rebuild every '+a.moonLife+' yr. Change the crop in Agriculture and the sequence in 15 years. Estimates are illustrative.';
  const line=(label,value)=>'<div class="line">'+label+'<b>'+value+'</b></div>';
  $('stats11').innerHTML=r.reason?'<p>'+r.reason+'</p>':'<small>Annual average</small><h2>'+Math.round(r.rowsKg+r.moonKg)+' kg grain</h2>'+
    line('Row crops',Math.round(r.rowsKg)+' kg')+line('Basin crops',Math.round(r.moonKg)+' kg')+line('Planted',percent(r.ha))+line('Runoff delivered',r.redirected.toFixed(1)+' m³')+
    '<hr>'+line('Plant / cut passes',r.plant.length+' / '+r.cut.length)+line('Blocked strips',r.skipped)+line('Half-moons',r.sites.length)+line('Rejected sites',r.excluded.length)+
    '<hr><small>15 years</small>'+line('Build + upkeep',cash(r.moon.capital+r.moon.upkeep))+line('All costs',cash(r.spent))+line('Margin',cash(r.margin))+'<p>Working passes only. Turns and basin harvest are separate.</p>';
  play.disabled=time.disabled=!!r.reason;draw()
 }
 function percent(x){return (100*x).toFixed(1)+'%'}
 function draw(){
  const m=state.m,H=s.head,L=100-2*H,t=+time.value/1000;
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  c.setTransform(9,0,0,9,0,0);
  rect(0,0,100,100,'#e3c79a');
  for(const x of [0,100-H])rect(x,0,H,100,'#c7ac87');
  for(const b of r.blocks)rect(H,b.top,L,s.header,'#a37149');
  const harvest=t>=.55,passes=harvest?r.cut:r.plant;
  const progress=(harvest?(t-.55):t)/.45*passes.length;
  $('stage11').textContent=r.reason?'Layout blocked':t>=1?'Harvested':harvest?'Combine':t>=.45?'Growing':'Planting';
  function swath(list,f,color){
   list.forEach(({center,tool},i)=>{
    const length=L*Math.max(0,Math.min(1,f-i));
    const x=i%2?100-H-length:H;
    for(let y=center-tool/2;y<center+tool/2;y+=.5)rect(x,y+.05,length,.4,color)
   })
  }
  if(!r.reason){
   swath(r.plant,t/.45*r.plant.length,t<.45?'#9db45d':'#618843');
   if(harvest)swath(r.cut,progress,'#e3b968')
  }
  for(const [y,w] of r.tracks)rect(H,y,L,w,'#65543b');
  for(const o of m.obstacles){
   c.beginPath();c.arc(o.x,o.y,o.r,0,Math.PI*2);c.fillStyle='#495451';c.fill()
  }
  for(const o of r.sites){
   c.save();c.translate(o.x,o.y);c.rotate(o.angle);
   c.beginPath();c.arc(0,0,m.p.R,0,Math.PI);c.fillStyle='#6db7c5';c.fill();
   c.strokeStyle='#9b522b';c.lineWidth=m.width;c.stroke();c.restore()
  }
  for(const o of r.excluded){
   c.save();c.translate(o.x,o.y);c.rotate(.785);
   for(let i=0;i<2;i++){rect(-1,-.2,2,.4,'#af372c');c.rotate(Math.PI/2)}c.restore()
  }
  const i=Math.floor(progress),pass=passes[i];
  if(!pass||r.reason||(!harvest&&t>=.45))return;
  const {tool,body}=pass;
  c.save();c.translate(i%2?100-H-L*(progress-i):H+L*(progress-i),pass.center);if(i%2)c.rotate(Math.PI);
  rect(-.35,-tool/2,.7,tool,'#27352f');
  const x=harvest?-5:.5;
  rect(x,-body/2,4.5,body,'#223331');rect(x,-body*.38,4.5,body*.76,harvest?'#f5bf35':'#f07428');
  rect(x+2.1,-body*.3,1.3,body*.6,'#e8f5f1');c.restore()
 }
 play.onclick=()=>{
  if(frame){stop();return}
  if(+time.value===1000)time.value=0;
  const start=performance.now()-time.value*24;play.textContent='Pause';
  function tick(now){time.value=(now-start)/24;draw();if(+time.value<1000)frame=requestAnimationFrame(tick);else stop()}
  frame=requestAnimationFrame(tick)
 };
 time.oninput=()=>{stop();draw()};
 $('compare11').onclick=e=>{if(e.target.dataset.band){band.value=e.target.dataset.band;refresh()}};
 band.onchange=$('controls11').oninput=refresh;
 $('reset11').onclick=()=>{for(const k in setup)$('h11'+k).value=setup[k];band.value=12;time.value=500;refresh()};
 for(const id of ['exc','wet','eng','farm','ag','future'])$(id).addEventListener('click',()=>{
  if(pane.hidden)return;
  stop();pane.hidden=true;button.classList.remove('active');
  if(id==='exc'){document.querySelector('main').hidden=document.querySelector('footer').hidden=false;$('exc').classList.add('active')}
 });
 button.onclick=()=>{
  if(!pane.hidden)return;
  $('ag').click();state=read();$('exc').click();
  document.querySelector('main').hidden=document.querySelector('footer').hidden=true;
  $('exc').classList.remove('active');button.classList.add('active');pane.hidden=false;refresh();window.scrollTo(0,0)
 };
 if(location.hash==='#hybrid')button.click()
}
