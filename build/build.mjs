import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',target:'safari16.4',loader:{'.bin':'binary','.woff2':'dataurl'},outdir:'dist',write:false,legalComments:'inline'});
const get=e=>r.outputFiles.find(f=>f.path.endsWith(e)).text;
const html=fs.readFileSync('src/index.html','utf8').replace('/*CSS*/',()=>get('.css')).replace('/*JS*/',()=>get('.js').replace(/<\/script/g,'<\\/script'));
const APP='Hopline'; // working name, change it here
fs.writeFileSync('index.html',html.replaceAll('__APP__',APP));console.log((html.length/1e6).toFixed(2)+' MB');
