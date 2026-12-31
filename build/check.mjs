import {chromium} from 'playwright-core';import fs from 'fs';
const mode=process.argv[2];const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,acceptDownloads:true});const errs=[];p.on('console',m=>['error','warning'].includes(m.type())&&errs.push(m.text().slice(0,200)));p.on('pageerror',e=>errs.push(String(e)));
p.on('request',r=>/^https?:/.test(r.url())&&errs.push('NETWORK '+r.url()));
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForFunction('window.__ready',null,{timeout:60000});
fs.mkdirSync('/tmp/s',{recursive:true});
if(mode==='look'){for(const f of [0.05,.25,.5,.8,1]){await p.$eval('#seek',(e,f)=>{e.value=f;e.dispatchEvent(new Event('input'))},f);fs.writeFileSync(`/tmp/s/f${f}.png`,Buffer.from((await p.$eval('#stage',c=>c.toDataURL())).split(',')[1],'base64'));}
 await p.screenshot({path:'/tmp/s/page.png'});}
else{
 await p.click('#play');await p.waitForTimeout(2500);await p.click('#play');const a=await p.textContent('#clock');await p.waitForTimeout(600);console.log('paused at',a,'still',await p.textContent('#clock'));
 await p.click('#make');await p.waitForFunction(()=>/^(Done|Export failed)/.test(document.querySelector('#msg').textContent),null,{timeout:560000});console.log(await p.textContent('#msg'));
 const [d]=await Promise.all([p.waitForEvent('download'),p.click('#save')]);await d.saveAs('/tmp/s/out.mp4');await p.screenshot({path:'/tmp/s/done.png',fullPage:true});}
console.log('overflow',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),'errors',errs);await b.close();
