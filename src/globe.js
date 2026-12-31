import * as THREE from 'three';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {Line2} from 'three/addons/lines/Line2.js';
import {LineGeometry} from 'three/addons/lines/LineGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
import world from '../data/world.bin';

export const LOOK={ocean:0x176b87,land:0xf2dfb8,coast:0xffffff,border:0xc3a877,route:0xff5436,glow:0x8fe3f2};
const D=Math.PI/180;
export function toVec(lon,lat,r=1){const a=lat*D,b=lon*D;return new THREE.Vector3(r*Math.cos(a)*Math.sin(b),r*Math.sin(a),r*Math.cos(a)*Math.cos(b));}
function spread(q,r){const o=new Float32Array(q.length/2*3);for(let i=0,j=0;i<q.length;i+=2,j+=3){const v=toVec(q[i]/180,q[i+1]/180,r);o[j]=v.x;o[j+1]=v.y;o[j+2]=v.z;}return o;}
export function slerp(a,b,t){const w=a.angleTo(b);if(w<1e-6)return a.clone();const s=Math.sin(w);return a.clone().multiplyScalar(Math.sin((1-t)*w)/s).add(b.clone().multiplyScalar(Math.sin(t*w)/s));}

function planeMesh(){
  // Original simple top-down airliner, nose pointing to +Y.
  const s=new THREE.Shape(),h=[[0,1],[.09,.86],[.12,.35],[.95,-.2],[.95,-.38],[.12,-.12],[.09,-.62],[.38,-.84],[.38,-.98],[0,-.88]];
  s.moveTo(...h[0]);h.slice(1).forEach(p=>s.lineTo(...p));h.slice(1,-1).reverse().forEach(([x,y])=>s.lineTo(-x,y));s.closePath();
  const g=new THREE.Group();
  const rim=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({color:0x0b2f3d,side:THREE.DoubleSide,transparent:true,opacity:.35,depthWrite:false}));
  rim.scale.setScalar(1.12);rim.position.z=-.05;
  g.add(rim,new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:false}),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true})));
  g.children.forEach((m,i)=>m.renderOrder=5+i);return g;
}

export class Globe{
  constructor(route){
    this.route=route;
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    this.renderer.setPixelRatio(1);
    this.scene=new THREE.Scene();
    this.camera=new THREE.PerspectiveCamera(36,9/16,.05,20);
    this.lineMats=[];
    this.#earth();this.#paths();
    this.plane=planeMesh();this.scene.add(this.plane);
  }
  #mat(color,width,extra={}){const m=new LineMaterial({color,linewidth:width,...extra});m.userData.w=width;this.lineMats.push(m);return m;}
  #earth(){
    const buf=world.buffer.slice(world.byteOffset,world.byteOffset+world.byteLength),[p,i,c,b]=new Uint32Array(buf,0,4);
    let o=16;const idx=new Uint32Array(buf,o,i);o+=i*4;const pos=new Int16Array(buf,o,p);o+=p*2;const co=new Int16Array(buf,o,c);o+=c*2;const bo=new Int16Array(buf,o,b);
    const sea=new THREE.Mesh(new THREE.SphereGeometry(.9975,96,64),new THREE.ShaderMaterial({
      uniforms:{c:{value:new THREE.Color(LOOK.ocean)},g:{value:new THREE.Color(LOOK.glow)}},
      vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader:'uniform vec3 c,g;varying vec3 n,v;void main(){float f=pow(1.-max(dot(normalize(n),normalize(v)),0.),3.);gl_FragColor=vec4(mix(c,g,f*.75),1.);\n#include <colorspace_fragment>\n}'}));
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(spread(pos,1),3));lg.setIndex(new THREE.BufferAttribute(idx,1));
    const land=new THREE.Mesh(lg,new THREE.MeshBasicMaterial({color:LOOK.land,side:THREE.DoubleSide}));
    const seg=(q,r,m)=>{const g=new LineSegmentsGeometry();g.setPositions(spread(q,r));return new LineSegments2(g,m);};
    this.scene.add(sea,land,seg(bo,1.0006,this.#mat(LOOK.border,1.6)),seg(co,1.0004,this.#mat(LOOK.coast,1.8)));
    const halo=new THREE.Mesh(new THREE.SphereGeometry(1.09,96,64),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{g:{value:new THREE.Color(LOOK.glow)}},
      vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader:'uniform vec3 g;varying vec3 n,v;void main(){float f=pow(clamp(-dot(normalize(n),normalize(v))*2.2,0.,1.),2.2);gl_FragColor=vec4(g,f*.55);}'}));
    this.scene.add(halo);
  }
  #paths(){
    this.legs=this.route.legs.map(l=>{
      const N=160,pts=[];for(let k=0;k<=N;k++)pts.push(this.arc(l,k/N));
      const flat=pts.flatMap(v=>[v.x,v.y,v.z]);
      const mk=(color,w,o)=>{const g=new LineGeometry();g.setPositions(flat);const L=new Line2(g,this.#mat(color,w,o));this.scene.add(L);return L;};
      const L={N,ghost:mk(0xffffff,4,{transparent:true,opacity:.45,depthWrite:false}),done:mk(LOOK.route,10,{transparent:true})};L.ghost.renderOrder=1;L.done.renderOrder=2;return L;
    });
    this.dots=this.route.stops.map(s=>{const v=toVec(s.lon,s.lat,1.002),g=new THREE.Group();
      const ring=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthTest:false})),dot=new THREE.Mesh(new THREE.CircleGeometry(.62,40),new THREE.MeshBasicMaterial({color:LOOK.route,transparent:true,depthTest:false}));ring.renderOrder=3;dot.renderOrder=4;
      dot.position.z=.1;g.add(ring,dot);g.position.copy(v);g.lookAt(v.clone().multiplyScalar(2));this.scene.add(g);return g;});
  }
  arc(l,t){return slerp(l.a,l.b,t).multiplyScalar(1.002+l.lift*Math.sin(Math.PI*t));}
  setSize(w,h){this.w=w;this.h=h;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
    this.lineMats.forEach(m=>{m.linewidth=m.userData.w*Math.min(w,h)/1080;m.resolution.set(w,h);});}
  draw(st){
    // Lean the camera back towards the south so flights read as raised arcs.
    const n=st.look,north=new THREE.Vector3(0,1,0).addScaledVector(n,-n.y).normalize(),d=st.dist-1;
    this.camera.position.copy(n).addScaledVector(n,d*Math.cos(st.tilt)).addScaledVector(north,-d*Math.sin(st.tilt));this.camera.up.copy(north);this.camera.lookAt(n);this.camera.updateMatrixWorld();
    const unit=(st.dist-1)*.05;
    this.legs.forEach((L,i)=>{const p=i<st.leg?1:i===st.leg?st.p:0,n=Math.floor(p*L.N);L.done.geometry.instanceCount=n;L.done.visible=n>0;});
    this.dots.forEach(d=>{d.scale.setScalar(unit*.3);d.visible=d.position.clone().normalize().dot(this.camera.position)>1;});
    const l=this.route.legs[st.leg],pos=this.arc(l,st.p),q=Math.min(st.p,.999),fwd=this.arc(l,q+.001).sub(this.arc(l,q)).normalize();
    const up=pos.clone().normalize(),side=fwd.clone().cross(up).normalize(),nose=up.clone().cross(side);
    this.plane.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side,nose,up));
    this.plane.position.copy(pos).addScaledVector(up,unit*.15);this.plane.scale.setScalar(unit*.95*st.planeSize);this.plane.visible=st.planeSize>.01;
    this.renderer.render(this.scene,this.camera);
  }
  project(v){const c=this.camera.position,hidden=v.clone().normalize().dot(c)<1.0;const p=v.clone().project(this.camera);return{x:(p.x+1)/2*this.w,y:(1-p.y)/2*this.h,hidden};}
}
