// Petal toolkit: bends the scanned petal (vein texture, tip outline, relief) into flower heads.
import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';import fs from 'fs';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const lin=h=>new T.Color(h);export const mix=(a,b,t)=>a.clone().lerp(b,Math.min(1,Math.max(0,t)));
export const sstep=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const maps=dir=>JSON.parse(fs.readFileSync(dir+'/petal.json'));
const INSET=[[.09,.9],[.03,.86],[.08,.9],[.22,.86],[.02,.98],[.02,.98]];
export const tileUV=(k,s,t)=>[((k%3)+INSET[k][0]+(INSET[k][1]-INSET[k][0])*s)/3,(((k/3)|0)+.04+.92*t)/2];
export class Head{constructor(maps){this.m=maps;this.p=[];this.n=[];this.uv=[];this.c=[];this.i=[]}
 tip(k,u){const t=this.m[k%4].tip,x=(u*.42+.5)*32,i=Math.min(31,x|0);return t[i]+(t[i+1]-t[i])*(x-i)}
 relief(k,u,v){const r=this.m[k%4].relief,x=(u*.4+.5)*32,y=v*8,i=Math.min(31,x|0),j=Math.min(7,y|0),a=x-i,b=y-j,g=(q,w)=>r[w*33+q];return(g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b}
 // S(u in -1..1, v in 0..1) gives the point, col(u,v) the linear tint
 petal(S,col,k,nu,nv,flip=false){const o=this.p.length/3;const vv=Array.from({length:nv+1},(_,y)=>1-Math.pow(1-y/nv,1.55)); // rows crowd towards the tip, so the rim is round
  for(let y=0;y<=nv;y++)for(let x=0;x<=nu;x++){const u=x/nu*2-1,v=vv[y],e=.004,p=S(u,v),du=S(Math.min(1,u+e),v).sub(S(Math.max(-1,u-e),v)),dv=S(u,Math.min(1,v+e)).sub(S(u,Math.max(0,v-e)));let n=du.cross(dv).normalize();if(flip)n.negate();if(!isFinite(n.x)||n.lengthSq()<.5)n.set(0,1,0);
   this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);const s=x/nu;this.uv.push(...tileUV(k,flip?1-s:s,v));const c=col(u,v);{const rim=1+.16*Math.max(sstep(.9,1,Math.abs(u))*sstep(.25,.5,v),sstep(.955,1,v));c.multiplyScalar(rim)}this.c.push(c.r,c.g,c.b)}
  for(let y=0;y<nv;y++)for(let x=0;x<nu;x++){const q=o+y*(nu+1)+x,r=q+nu+1;flip?this.i.push(q,r,q+1,q+1,r,r+1):this.i.push(q,q+1,r,q+1,r+1,r)}}
 add(g,col,uv=[.84,.75]){const o=this.p.length/3,P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++){this.p.push(P.getX(i),P.getY(i),P.getZ(i));this.n.push(N.getX(i),N.getY(i),N.getZ(i));this.uv.push(...uv);const c=typeof col=='function'?col(V().fromBufferAttribute(P,i)):col;this.c.push(c.r,c.g,c.b)}const I=g.index?g.index.array:Array.from({length:P.count},(_,i)=>i);for(const i of I)this.i.push(o+i)}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g}
}
// Bakes soft occlusion into vertex colours; occluded colour stays saturated, as light bounces between petals.
export function bakeAO(g,dist,strength=1,rays=48){const src=g.clone();const bvh=new MeshBVH(src);const P=g.attributes.position,N=g.attributes.normal,C=g.attributes.color;const R=rng(7),dirs=Array.from({length:rays},(_,i)=>{const z=1-(i+.5)/rays,a=i*2.399963,r=Math.sqrt(1-z*z);return V(Math.cos(a)*r,Math.sin(a)*r,z)});const ray=new T.Ray(),q=new T.Quaternion(),n=V(),p=V();
 for(let i=0;i<P.count;i++){let best=0;for(const s of [1,-1]){n.fromBufferAttribute(N,i).multiplyScalar(s);p.fromBufferAttribute(P,i).addScaledVector(n,dist*.012);q.setFromUnitVectors(V(0,0,1),n);let o=0,w=0;for(const d of dirs){ray.origin.copy(p);ray.direction.copy(d).applyQuaternion(q);const h=bvh.raycastFirst(ray,T.DoubleSide);w+=d.z;if(!h||h.distance>dist)o+=d.z;else o+=d.z*.8*h.distance/dist}best=Math.max(best,o/w)}
  const ao=1-(1-best)*strength,k=.36+.64*ao,e=1+(1-ao)*1.0;C.setXYZ(i,Math.pow(C.getX(i),e)*k,Math.pow(C.getY(i),e)*k,Math.pow(C.getZ(i),e)*k)}
 return g}
