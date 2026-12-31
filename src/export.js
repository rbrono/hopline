import {Output,Mp4OutputFormat,BufferTarget,CanvasSource,canEncodeVideo} from 'mediabunny';
import {drawFrame} from './frame.js';
export const FPS=30;
export async function exportMp4({globe,route,w,h,onProgress,cancelled}){
  if(!('VideoEncoder' in window))throw new Error(window.isSecureContext?'This browser has no built-in video encoder. On iPhone, update to iOS 16.4 or newer.':'Video export needs a secure (https) page. It cannot run from this address.');
  const bitrate=10e6;
  if(!await canEncodeVideo('avc',{width:w,height:h,bitrate}))throw new Error(`This device cannot make a ${w}×${h} H.264 video.`);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{alpha:false});
  const out=new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target:new BufferTarget()});
  const src=new CanvasSource(canvas,{codec:'avc',bitrate,keyFrameInterval:2});out.addVideoTrack(src,{frameRate:FPS});
  const n=Math.round(route.duration*FPS),old=[globe.w,globe.h];
  try{
    await out.start();globe.setSize(w,h);
    for(let i=0;i<n;i++){
      if(cancelled()){await out.cancel();return null;}
      drawFrame(ctx,globe,route,i/FPS);await src.add(i/FPS,1/FPS);
      if(i%5===0){onProgress((i+1)/n);await new Promise(r=>setTimeout(r));}
    }
    await out.finalize();onProgress(1);
    return new Blob([out.target.buffer],{type:'video/mp4'});
  }catch(e){try{await out.cancel();}catch{}throw e;}
  finally{globe.setSize(...old);canvas.width=canvas.height=0;}
}
