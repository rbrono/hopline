import {stateAt,labelAlpha} from './trip.js';
import {toVec} from './globe.js';
const F='"Outfit Variable",system-ui,sans-serif';
export const CREDIT='Places: GeoNames  ·  Map: Natural Earth';
// Draws one finished video frame. Preview and export both use this, so they match.
export function drawFrame(ctx,globe,route,time){
  const w=ctx.canvas.width,h=ctx.canvas.height,u=Math.min(w,h)/1080,st=stateAt(route,time);
  const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#071c2b');bg.addColorStop(1,'#0f3a4c');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  globe.draw(st);ctx.drawImage(globe.renderer.domElement,0,0,w,h);
  const shade=(y0,y1,a)=>{const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,`rgba(5,22,34,${a})`);g.addColorStop(1,'rgba(5,22,34,0)');ctx.fillStyle=g;ctx.fillRect(0,Math.min(y0,y1),w,Math.abs(y1-y0));};
  shade(0,h*.3,.6);shade(h,h*.62,.7);
  ctx.textBaseline='alphabetic';ctx.textAlign='center';ctx.lineJoin='round';
  route.stops.forEach((s,i)=>{const a=labelAlpha(route,i,time);if(a<=0)return;const p=globe.project(toVec(s.lon,s.lat,1.002));if(p.hidden)return;
    ctx.globalAlpha=a;ctx.font=`650 ${46*u}px ${F}`;const y=p.y+92*u;ctx.strokeStyle='rgba(6,32,45,.8)';ctx.lineWidth=11*u;ctx.strokeText(s.name,p.x,y);ctx.fillStyle='#fff';ctx.fillText(s.name,p.x,y);ctx.globalAlpha=1;});
  ctx.textAlign='left';ctx.fillStyle='#fff';ctx.shadowColor='rgba(4,24,36,.9)';ctx.shadowBlur=16*u;const x=72*u,top=h*.125;
  let size=84*u;ctx.font=`700 ${size}px ${F}`;const max=w-2*x,tw=ctx.measureText(route.title).width;if(tw>max){size*=max/tw;ctx.font=`700 ${size}px ${F}`;}
  ctx.fillText(route.title,x,top+size*.7);
  const by=h*.79;ctx.font=`700 ${66*u}px ${F}`;const km=Math.round(st.km),mi=Math.round(st.km*.621371);
  ctx.fillText(`${mi.toLocaleString('en-US')} mi`,x,by);const mw=ctx.measureText(`${mi.toLocaleString('en-US')} mi`).width;
  ctx.font=`450 ${38*u}px ${F}`;ctx.fillStyle='#fff';ctx.fillText(`${km.toLocaleString('en-US')} km`,x+mw+22*u,by);
  ctx.font=`450 ${26*u}px ${F}`;ctx.fillStyle='#fff';ctx.fillText(CREDIT,x,by+50*u);ctx.shadowBlur=0;ctx.shadowColor='transparent';
}
