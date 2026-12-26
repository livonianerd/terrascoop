import assert from 'node:assert/strict';
import {terrain,Plot,dx} from './hydrology.mjs';
function close(a,b){assert.ok(Math.abs(a-b)<1e-6, [a,b].join(' != '))}
function simulate(slope,rate,cap,duration,sample){
 const plot=new Plot(terrain(slope,sample));
 for(let i=0;i<(duration+15)*30;i++){
  plot.step(rate,cap,duration);
  if(i%30===29){
   const {rain,out,soaked,stored}=plot.stats();
   close(rain,rate*64*Math.min((i+1)/30,duration)/60);
   close(rain,out+soaked+stored);
   assert.ok(plot.water.every(h=>Number.isFinite(h)&&h>=0))
  }
 }
 return plot.stats()
}
const dry=simulate(4,0,10,5);close(dry.stored+dry.soaked+dry.out,0);
const absorb=simulate(12,30,40,20);close(absorb.soaked,640);
const storm=simulate(4,50,8,30);close(storm.rain,1600);close(storm.out,1344);
const flat=simulate(0,60,0,15);close(flat.soaked,0);
const ridge=(x,z)=>Math.abs(z)<2&&Math.abs(x+2)<2*dx ? .18 : 0;
const flood=simulate(12,120,0,60,ridge);close(flood.rain,7680);assert.ok(flood.out>0);
const basin=simulate(4,50,8,30,ridge);assert.ok(basin.stored>storm.stored);
console.log('Passed six storm cases, including minute-by-minute conservation and nonnegative depth.');
