// Turns Natural Earth outlines into a compact globe mesh.
import fs from 'fs'; import earcut from 'earcut'; import pc from 'polygon-clipping';
const R=process.argv[2]; const load=f=>JSON.parse(fs.readFileSync(`${R}/${f}.geojson`)).features;
const S=5, Q=v=>Math.round(v*180), pos=[], idx=[];
let fails=0;
for(const f of load('ne_50m_land')){
  const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  for(const p of polys){
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const [x,y] of p[0]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    for(let gx=Math.floor(x0/S)*S;gx<x1;gx+=S)for(let gy=Math.floor(y0/S)*S;gy<y1;gy+=S){
      let r; try{r=pc.intersection([p],[[[gx,gy],[gx+S,gy],[gx+S,gy+S],[gx,gy+S],[gx,gy]]]);}catch(e){fails++;continue;}
      for(const q of r){ const d=earcut.flatten?earcut.flatten(q):null; const flat=d||flatten(q);
        const t=earcutFn(flat.vertices,flat.holes,2); const b=pos.length/2;
        for(let i=0;i<flat.vertices.length;i++)pos.push(Q(flat.vertices[i])); for(const i of t)idx.push(b+i);} } } }
function flatten(q){const v=[],h=[];q.forEach((r,i)=>{if(i)h.push(v.length/2);r.slice(0,-1).forEach(c=>v.push(c[0],c[1]))});return{vertices:v,holes:h};}
function earcutFn(...a){return (typeof earcut==='function'?earcut:earcut.default)(...a);}
function lines(file){const seg=[];for(const f of load(file)){const g=f.geometry;if(!g)continue;const ls=g.type==='LineString'?[g.coordinates]:g.coordinates;
  for(const l of ls)for(let i=1;i<l.length;i++)seg.push(Q(l[i-1][0]),Q(l[i-1][1]),Q(l[i][0]),Q(l[i][1]));}return seg;}
const coast=lines('ne_50m_coastline'),border=lines('ne_50m_admin_0_boundary_lines_land');
const head=new Uint32Array([pos.length,idx.length,coast.length,border.length]);
const parts=[head,new Uint32Array(idx),new Int16Array(pos),new Int16Array(coast),new Int16Array(border)];
fs.writeFileSync('data/world.bin',Buffer.concat(parts.map(a=>Buffer.from(a.buffer))));
console.log({verts:pos.length/2,tris:idx.length/3,coast:coast.length/4,border:border.length/4,fails,bytes:fs.statSync('data/world.bin').size});
