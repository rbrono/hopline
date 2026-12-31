import {toVec,slerp} from './globe.js';
// Positions from GeoNames (CC BY 4.0).
export const TRIP={title:'Honolulu to Manila',stops:[
  {name:'Honolulu',lon:-157.85833,lat:21.30694},{name:'Tokyo',lon:139.69171,lat:35.6895},{name:'Manila',lon:120.9822,lat:14.6042}]};
const HOLD=1.1,END=1.8,R=6371.0088;
const ease=t=>t*t*t*(t*(t*6-15)+10),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export function makeRoute(trip){
  const v=trip.stops.map(s=>toVec(s.lon,s.lat));let t=0,km=0;
  const legs=v.slice(1).map((b,i)=>{const a=v[i],ang=a.angleTo(b),start=t+HOLD,dur=2.6+ang*2.2;t=start+dur;const l={a,b,ang,lift:.04+ang*.2,start,end:t,km:ang*R,before:km};km+=l.km;return l;});
  return{...trip,legs,km,duration:Math.round((t+END)*30)/30};
}
export function stateAt(route,time){
  const {legs}=route;let i=legs.findIndex(l=>time<l.end+HOLD/2);if(i<0)i=legs.length-1;
  const l=legs[i],u=clamp((time-l.start)/(l.end-l.start)),p=ease(u);
  const near=1.95,far=2.15+l.ang*1.15,bump=Math.sin(Math.PI*ease(u))**1.4;
  const nearNow=near+.35*(1-ease(clamp(time/1.1)));
  const planeSize=ease(clamp((time-l.start+.35)/.45))*(i===legs.length-1?1-ease(clamp((time-l.end-.1)/.5)):1-ease(clamp((time-l.end)/.4)));
  return{leg:i,p,tilt:.35+.3*bump,look:slerp(l.a,l.b,p),dist:nearNow+(far-near)*bump,planeSize,km:l.before+l.km*p,time,legs};
}
export function labelAlpha(route,i,time){const at=i===0?0.15:route.legs[i-1].end-.35;return ease(clamp((time-at)/.45));}
