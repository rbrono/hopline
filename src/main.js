import './style.css';
import {Globe} from './globe.js';
import {TRIP,makeRoute} from './trip.js';
import {drawFrame} from './frame.js';
import {exportMp4} from './export.js';
const $=s=>document.querySelector(s),cv=$('#stage'),ctx=cv.getContext('2d',{alpha:false});
let globe,route,time=0,playing=false,last=0,busy=false,stop=false,file=null,url=null;
const say=(t,bad)=>{$('#msg').textContent=t;$('#msg').className=bad?'bad':'';};
const paint=()=>{drawFrame(ctx,globe,route,time);$('#seek').value=time/route.duration;$('#clock').textContent=`${time.toFixed(1)} / ${route.duration.toFixed(1)} s`;};
const setPlay=p=>{playing=p;$('#play').textContent=p?'Pause':'Play';if(p){if(time>=route.duration-.05)time=0;last=performance.now();requestAnimationFrame(tick);}};
function tick(now){if(!playing||busy)return;time=Math.min(route.duration,time+(now-last)/1000);last=now;paint();time>=route.duration?setPlay(false):requestAnimationFrame(tick);}
async function start(){
  await Promise.all([450,650,700].map(w=>document.fonts.load(`${w} 40px "Outfit Variable"`)));
  route=makeRoute(TRIP);globe=new Globe(route);
  const k=Math.min(1,(cv.clientWidth*Math.min(devicePixelRatio||1,2))/1080)||.5;cv.width=Math.round(1080*k);cv.height=Math.round(1920*k);globe.setSize(cv.width,cv.height);paint();
  $('#play').onclick=()=>setPlay(!playing);
  $('#seek').oninput=e=>{setPlay(false);time=e.target.value*route.duration;paint();};
  $('#make').onclick=async()=>{
    if(busy){stop=true;return;}
    setPlay(false);busy=true;stop=false;$('#result').hidden=true;$('#make').textContent='Cancel';$('#play').disabled=$('#seek').disabled=true;const t0=performance.now();
    let lock;try{lock=await navigator.wakeLock?.request('screen');}catch{}
    try{const b=await exportMp4({globe,route,w:1080,h:1920,cancelled:()=>stop,onProgress:p=>say(`Making your video: ${Math.round(p*100)}%. Keep this page open.`)});
      if(!b)say('Export cancelled.');else{if(url)URL.revokeObjectURL(url);file=new File([b],'hopline-test.mp4',{type:'video/mp4'});url=URL.createObjectURL(file);
        $('#video').src=url;$('#save').href=url;$('#save').download=file.name;$('#share').hidden=!navigator.canShare?.({files:[file]});$('#result').hidden=false;
        say(`Done in ${((performance.now()-t0)/1000).toFixed(0)} seconds. ${(b.size/1e6).toFixed(1)} MB, 1080 × 1920.`);$('#result').scrollIntoView({behavior:'smooth'});}
    }catch(e){console.error(e);say(`Export failed: ${e.message}`,true);}
    lock?.release?.();busy=false;$('#make').textContent='Make MP4';$('#play').disabled=$('#seek').disabled=false;paint();
  };
  $('#share').onclick=async()=>{try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')say(`Sharing failed: ${e.message}. Try Download instead.`,true);}};
  window.__ready=true;
}
start().catch(e=>{console.error(e);say(`The globe could not start: ${e.message}`,true);});
