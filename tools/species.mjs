import * as T from 'three';import {KINDS} from '../data/flowers.ts';import {Head,V,rng,lin,mix,sstep,bakeAO,tileUV} from './petals.mjs';import {scan} from './scan.mjs';
const TAU=Math.PI*2,GA=2.399963;
export function ranunculus(maps,seed,pal){const R=rng(seed),H=new Head(maps),N=78;const[deep,mid,tip,heart]=pal.map(lin);
 for(let i=0;i<N;i++){const t=i/(N-1),k=i%4,yaw=i*GA+R()*.35;
  const rad=.075+.415*Math.pow(t,.86);                                      // shell radius
  const open=T.MathUtils.lerp(2.86,1.72,Math.pow(t,.75))+(R()-.5)*.14-(t>.86?(t-.86)*3:0); // how far the cup closes over
  const W=T.MathUtils.lerp(1.25,.72,t)*(1+(R()-.5)*.16),ph=R()*9,lean=(R()-.5)*.05*t,ruf=.006+.016*t,cy=.43-.13*t;
  const S=(u,v)=>{const q=Math.max(0,(v-.5)/.5),tipw=Math.sqrt(1-q*q*.97),a=yaw+u*W*(.45+.55*sstep(0,.45,v))*(.4+.6*tipw);
   const th=.12+(open-.12)*v*(1-.085*Math.pow(Math.abs(u),2.4)*sstep(.4,1,v))*(1-.07*sstep(.6,1,v)*(1-H.tip(k,u*.8)));
   const r=rad*(1+.07*t*v*v*v)+.010*u*u*(1+t)+ruf*Math.pow(v,4)*(Math.sin(u*3.1+ph)+.5*Math.sin(u*6.4+ph*2)+.14*Math.sin(u*11+ph*3))+H.relief(k,u,v)*.010*t+.022*t*sstep(.8,1,v);
   return V(Math.cos(a)*Math.sin(th)*r+lean*v,cy-Math.cos(th)*r*.92,Math.sin(a)*Math.sin(th)*r)};
  const shade=.95+R()*.1,warm=R()*.3;
  const col=(u,v)=>{let c=mix(deep,mid,sstep(.05,.5,v));c=mix(c,tip,sstep(.55,1,v)*.9);c=mix(heart,c,sstep(.0,.2,t));c=mix(c,mid,warm*(1-v));return c.multiplyScalar(shade)};
  H.petal(S,col,k,t<.2?7:13,t<.2?7:10,true)}
 // green heart and sepals
 const g=new T.SphereGeometry(.035,8,6);g.translate(0,.43,0);H.add(g,lin('#a8963c'));
 for(let i=0;i<5;i++){const yaw=i/5*TAU+R()*.3;const S=(u,v)=>{const a=yaw+u*.42*Math.sin(Math.PI*Math.min(1,.2+v*.78)),r=.02+.27*Math.sin(v*1.25);return V(Math.cos(a)*r,-.075+.0*v-.05*v*(1-v)+.085*v*v+ .015*u*u,Math.sin(a)*r)};H.petal(S,(u,v)=>mix(lin('#5d7a2e'),lin('#9bab55'),v),i%4,4,4,true)}
 return bakeAO(H.geo(),.22,.95)}

// An open petal: L length, W half width, e0/e1 elevation at base and tip, cup sideways curl
const open=(H,k,{yaw,L,W,e0,e1,cup=.5,r0=.05,y0=0,crinkle=0,ruf=.02,point=0,ph=0,tipk=1,base=.35,lobes=0,saw=0,oval=0,at0=null})=>{const st=24,cr=[r0],cy=[y0];for(let i=1;i<=st;i++){const e=e0+(e1-e0)*(i-.5)/st;cr.push(cr[i-1]+Math.cos(e)*L/st);cy.push(cy[i-1]+Math.sin(e)*L/st)}
 const at=(a,v)=>{const x=Math.min(st-1e-6,Math.max(0,v)*st),i=x|0;return a[i]+(a[i+1]-a[i])*(x-i)};const ca=Math.cos(yaw),sa=Math.sin(yaw);
 return(u,v)=>{const t=Math.max(0,(v-.4)/.6),tw=Math.sqrt(1-t*t*.985)*(1-point)+(1-Math.pow(t,1.35)*.97)*point;let w=W*(base+(1-base)*sstep(0,.5,v))*(.13+.87*tw);if(oval)w=W*Math.pow(Math.sin(Math.PI*Math.pow(Math.min(1,.03+v*.965),.72)),.85);if(lobes)w*=1-lobes*Math.pow(.5+.5*Math.cos(v*26+1),1.5)*sstep(.1,.3,v);if(saw)w*=1+saw*(((v*15)%1)-.5)*sstep(.12,.3,v);const vv=v*(1-(.05+.05*point)*u*u*sstep(.4,1,v))*(1-tipk*.35*sstep(.5,1,v)*(1-H.tip(k,u*.8)));
  const x=u*w,e=e0+(e1-e0)*vv;let d=cup*x*x/Math.max(.12,W)+H.relief(k,u,v)*.03*L+ruf*Math.pow(v,3)*(Math.sin(u*3+ph)+.5*Math.sin(u*7+ph*2.3));
  if(crinkle)d+=crinkle*sstep(.1,.5,v)*(Math.sin(u*11+ph*3+v*4)*.6+Math.sin(u*19-v*9+ph)*.35+Math.sin(v*17+u*5+ph)*.35);
  const r=at(cr,vv)-Math.sin(e)*d,y=at(cy,vv)+Math.cos(e)*d;const o=V(r*ca-x*sa,y,r*sa+x*ca);return at0?o.add(at0):o}};
// Stamens: a bent filament and a two-lobed anther, thrown from a ring
const ANT=(()=>{const g=new T.SphereGeometry(1,7,5),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),k=1-.34*Math.exp(-x*x*9)*(P.getZ(i)>0?1:.3);P.setXYZ(i,x*1.05,P.getY(i)*1.55,P.getZ(i)*.72*k)}g.computeVertexNormals();return g})();
const stamens=(H,R,{n,r,len,lean,fil,anth,s=.014,y=0,spread=.35})=>{for(let i=0;i<n;i++){const a=i*GA+R()*.3,q=r*(.7+R()*.45),l=len*(.68+R()*.5),e=lean+(R()-.5)*spread,d=e=>V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));const p0=V(Math.cos(a)*q,y,Math.sin(a)*q),p1=p0.clone().addScaledVector(d(e+.22),l*.55),p2=p1.clone().addScaledVector(d(e-.25),l*.45);
  for(const[A,B]of[[p0,p1],[p1,p2]]){const dir=B.clone().sub(A),L=dir.length(),g=new T.CylinderGeometry(s*.2,s*.26,L*1.04,4,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()));g.translate(...A.clone().add(B).multiplyScalar(.5).toArray());H.add(g,fil)}
  const b=ANT.clone(),k=s*(.82+R()*.36);b.scale(k,k,k);b.rotateX((R()-.5)*1.3);b.rotateY(R()*6);b.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d(e-.25)));b.translate(...p2.toArray());const sh=.72+R()*.5;H.add(b,p=>anth.clone().multiplyScalar(sh*(.85+.3*R())))}};
// A dome of tiny seeds: every vertex rises near one of n evenly spread points
const seeds=(R,rx,ry,n,h)=>{const g=new T.SphereGeometry(1,34,22),P=g.attributes.position,F=Array.from({length:n},(_,i)=>{const z=1-(i+.5)/n*1.6,r=Math.sqrt(Math.max(0,1-z*z));return V(Math.cos(i*GA)*r,z,Math.sin(i*GA)*r)});const w=Math.sqrt(12/n);for(let i=0;i<P.count;i++){const p=V().fromBufferAttribute(P,i);let m=9;for(const f of F)m=Math.min(m,f.distanceToSquared(p));const k=1+h*Math.max(0,1-m/(w*w*.3));P.setXYZ(i,p.x*rx*k,p.y*ry*k,p.z*rx*k)}g.computeVertexNormals();return g};
const bracts=(H,R,n,L,y,c1,c2)=>{for(let i=0;i<n;i++){const S=open(H,i%4,{yaw:i/n*TAU+R()*.3,L:L*(.8+R()*.4),W:L*.34,e0:-.5+R()*.3,e1:.3+R()*.4,cup:.8,r0:.02,y0:y,point:1,lobes:.55,ph:R()*9});H.petal(S,(u,v)=>mix(c1,c2,v),4,6,16,true)}};
export function anemone(maps,seed,[inner,ring,main,edge]){const R=rng(seed),H=new Head(maps);const c=[inner,ring,main,edge].map(lin);
 [[6,.52,.30,.30,.62,.0],[6,.57,.33,.12,.42,.52]].forEach(([n,L,W,e0,e1,o],q)=>{for(let i=0;i<n;i++){const k=(i+q)%4,sh=.95+R()*.08;const S=open(H,k,{yaw:(i+o)/n*TAU+(R()-.5)*.2,L:L*(.93+R()*.14),W,e0:e0+(R()-.5)*.12,e1:e1+(R()-.5)*.35,cup:.55,r0:.05,y0:.03-q*.02,ruf:.014,ph:R()*9,tipk:.8});
  H.petal(S,(u,v)=>{let m=mix(c[0],c[1],sstep(.06,.16,v));m=mix(m,c[2],sstep(.2,.42,v));return mix(m,c[3],sstep(.6,1,v)).multiplyScalar(sh)},k,18,16,true)}});
 const dk=lin('#171a2c');const g=seeds(R,.1,.082,120,.13);g.translate(0,.09,0);H.add(g,p=>mix(lin('#141829'),lin('#3a4160'),sstep(.1,.18,p.y)));
 stamens(H,R,{n:125,r:.1,len:.135,lean:.72,fil:lin('#2a2c48'),anth:dk,s:.0125,y:.05,spread:.8});
 bracts(H,R,7,.4,-.12,lin('#4f7030'),lin('#8aa556'));return bakeAO(H.geo(),.24,.8)}
export function poppy(maps,seed,[inner,main,edge]){const R=rng(seed),H=new Head(maps);const c=[inner,main,edge].map(lin);
 [[3,.60,.50,.62,.95,0],[3,.66,.56,.28,.72,.5]].forEach(([n,L,W,e0,e1,o],q)=>{for(let i=0;i<n;i++){const k=(i*2+q)%4;const S=open(H,k,{yaw:(i+o)/n*TAU+(R()-.5)*.3,L:L*(.93+R()*.14),W,e0,e1:e1+(R()-.5)*.3,cup:.42,r0:.03,y0:.02-q*.015,ruf:.034,crinkle:.0075,ph:R()*9,tipk:.6,base:.3});
  H.petal(S,(u,v)=>mix(mix(c[0],c[1],sstep(.02,.35,v)),c[2],sstep(.55,1,v)*.9),k,30,24,true)}});
 const g=seeds(R,.058,.08,60,.05);g.translate(0,.1,0);H.add(g,lin('#9fb05a'));for(let i=0;i<8;i++){const b=new T.CapsuleGeometry(.006,.042,2,5);b.rotateZ(Math.PI/2);b.translate(.03,.181,0);b.rotateY(i/8*TAU);H.add(b,lin('#d9d27a'))}
 stamens(H,R,{n:140,r:.06,len:.2,lean:.98,fil:lin('#e9dc7c'),anth:lin('#eeb01e'),s:.0125,y:.03,spread:.75});return bakeAO(H.geo(),.26,.75)}
export function hellebore(maps,seed,[inner,main,edge,vein]){const R=rng(seed),H=new Head(maps);const c=[inner,main,edge,vein].map(lin);
 for(let i=0;i<5;i++){const k=i%4,o=i%2;const S=open(H,k,{yaw:i/5*TAU+(R()-.5)*.12,L:.56*(.95+R()*.1),W:.36,e0:.42-.1*o,e1:.5+(R()-.5)*.25,cup:.62,r0:.03,y0:.02*o,ruf:.008,point:.3,ph:R()*9,tipk:.25,base:.36});const sx=R()*50;
  H.petal(S,(u,v)=>{let m=mix(c[0],c[1],sstep(.08,.42,v));m=mix(m,c[2],Math.max(sstep(.75,1,v),sstep(.7,1,Math.abs(u))*.8));const sp=Math.sin(u*23+sx)*Math.sin(v*31+sx*2)*Math.sin(u*11-v*17);return mix(m,c[3],sstep(.4,.62,sp)*sstep(.8,.35,v)*.75+.25*Math.exp(-u*u*60)*(1-v))},k,22,20,true)}
 for(let i=0;i<10;i++){const a=i/10*TAU,g=new T.ConeGeometry(.024,.07,10,3,true);g.rotateX(Math.PI);g.rotateZ(-.5);g.translate(.1,.075,0);g.rotateY(a);H.add(g,lin('#a9b84a'))}
 for(let i=0;i<4;i++){const g=new T.ConeGeometry(.014,.2,5);g.rotateZ(-.12);g.translate(.018,.16,0);g.rotateY(i/4*TAU);H.add(g,lin('#c3cc86'))}
 stamens(H,R,{n:125,r:.055,len:.2,lean:.95,fil:lin('#e9eac4'),anth:lin('#efe2a0'),s:.0125,y:.04,spread:.7});bracts(H,R,3,.46,-.05,lin('#4c6b34'),lin('#88a05a'));return bakeAO(H.geo(),.26,.8)}
// Stem: straight along -y, its top bends by `nod` and ends at (0,0,reach) where the head sits. A few leaves near the top.
export function stem(maps,seed,{len,nod,reach,r,c1,c2,g1=c1,g2=c2,leaves=0,leafL=.5,from=.72,to=1.02,style='',thorns=0,hairs=0}){const R=rng(seed),H=new Head(maps),h=.8;const P2=V(0,0,reach),P1=nod?V(0,-reach/Math.tan(nod),0):V(0,-.4,0),P0=V(0,-h,0);
 const bend=new T.QuadraticBezierCurve3(P0,P1,P2);const pts=[],tan=[];for(let i=10;i>=0;i--){pts.push(bend.getPoint(i/10));tan.push(bend.getTangent(i/10).negate())}for(let i=1;i<=8;i++){pts.push(V(0,-h-(len-h)*i/8,0));tan.push(V(0,-1,0))}
 const rad=11,seg=pts.length-1;pts.forEach((p,i)=>{const x=V(1,0,0),z=x.clone().cross(tan[i]).normalize(),t=i/seg;for(let j=0;j<=rad;j++){const a=j/rad*TAU,n=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z,Math.sin(a)),rr=r*(1+.3*Math.exp(-i*.8))*(1+.07*Math.sin(j*1.9+i*.4));H.p.push(p.x+n.x*rr,p.y+n.y*rr,p.z+n.z*rr);H.n.push(n.x,n.y,n.z);H.uv.push(...tileUV(5,j/rad,(i*.31)%1));const c=mix(lin(c1),lin(c2),t);H.c.push(c.r,c.g,c.b)}});
 for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const q=i*(rad+1)+j,w=q+rad+1;H.i.push(q,w,q+1,q+1,w,w+1)}
 const o=H.p.length/3,e=pts[seg];H.p.push(e.x,e.y,e.z);H.n.push(0,-1,0);H.uv.push(.84,.75);{const c=lin('#c9d3a0');H.c.push(c.r,c.g,c.b)}for(let j=0;j<rad;j++)H.i.push(o,seg*(rad+1)+j+1,seg*(rad+1)+j);
 const leaf=(o,yaw,L,W,e0,e1,x={})=>{const S=open(H,4,{yaw,L,W,e0,e1,cup:.9,r0:.004,y0:0,point:.75,oval:1,ruf:.012,ph:R()*9,tipk:0,base:.12,at0:o,...x});const sh=.85+R()*.3;H.petal(S,(u,v)=>mix(lin(g1),lin(g2),v*.6+.3*Math.exp(-u*u*40)).multiplyScalar(sh),4,8,x.lobes?22:16,true)};
 const twig=(a,b,q)=>{const d=b.clone().sub(a),l=d.length(),g=new T.CylinderGeometry(q*.7,q,l,6,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());H.add(g,lin(c1))};
 for(let i=0;i<leaves;i++){const y=-(from+(to-from)*i/Math.max(1,leaves-1)),yaw=i*GA+seed,L=leafL*(.85+R()*.3),e=.75,D=e=>V(Math.cos(yaw)*Math.cos(e),Math.sin(e),Math.sin(yaw)*Math.cos(e)),A=V(0,y,0);
  if(style=='rose'){const B=A.clone().addScaledVector(D(e),L*.55),C=B.clone().addScaledVector(D(e-.35),L*.45);twig(A,B,r*.32);twig(B,C,r*.24);leaf(C,yaw,L*.72,L*.23,e-.4,e-1.1,{saw:.13});for(const[o,k]of[[B,.52],[B.clone().lerp(C,.85),.6]])for(const s of[-1,1])leaf(o,yaw+s*1.15,L*k,L*k*.33,.35,-.35,{saw:.13})}
  else{const B=A.clone().addScaledVector(D(e+.2),L*.3);twig(A,B,r*.35);for(const s of[-1,0,1])leaf(B,yaw+s*.75,L*(s?.62:.85),L*.2,e-.1,-.1+R()*.3,{lobes:.6,point:1,oval:0})}}
 if(thorns)for(let i=0;i<thorns;i++){const y=-(.85+(len-1.2)*(i+R()*.6)/thorns),a=R()*TAU,g=new T.ConeGeometry(r*.42,r*1.7,6,2);const P=g.attributes.position;for(let j=0;j<P.count;j++){const h=P.getY(j)/(r*1.7)+.5;P.setX(j,P.getX(j)-h*h*r*.7);P.setZ(j,P.getZ(j)*.5)}g.computeVertexNormals();g.rotateZ(-Math.PI/2);g.translate(r*1.5,y,0);g.rotateY(a);H.add(g,p=>mix(lin('#7d8a4a'),lin('#9a4b3c'),sstep(r*1.2,r*2.2,Math.hypot(p.x,p.z))))}
 if(hairs)for(let i=0;i<hairs;i++){const t=R(),y=-len*t*.96,a=R()*TAU,l=.02+R()*.022,c=y>-h?bend.getPoint(1+y/h):V(0,y,0),d=V(Math.cos(a),.25,Math.sin(a)),o=H.p.length/3,p=c.clone().addScaledVector(d,r*.9),q=p.clone().addScaledVector(d,l),w=.0022;H.p.push(p.x,p.y-w,p.z,p.x,p.y+w,p.z,q.x,q.y,q.z);for(let k=0;k<3;k++){H.n.push(d.x,d.y,d.z);H.uv.push(.84,.75);const cc=lin('#c9c79a');H.c.push(cc.r,cc.g,cc.b)}H.i.push(o,o+1,o+2)}
 return bakeAO(H.geo(),.15,.5,24)}
// Eucalyptus branches cut out of the "Flowers" arrangement; the grey-green bloom is painted per vertex
export function eucalyptus(doc,nodes,simplify){const M=new T.Matrix4(),P=[],N=[],U=[],C=[],I=[];const stemN=nodes[0];const pts=[];const read=n=>{const p=n.getMesh().listPrimitives()[0],a=p.getAttribute('POSITION').getArray(),ix=p.getIndices().getArray();M.fromArray(n.getWorldMatrix());const v=[];for(let i=0;i<a.length;i+=3)v.push(V(a[i],a[i+1],a[i+2]).applyMatrix4(M));return{v,ix}};
 const st=read(stemN);const lo=st.v.reduce((a,b)=>a.y<b.y?a:b).clone(),hi=st.v.reduce((a,b)=>a.distanceTo(lo)>b.distanceTo(lo)?a:b).clone();const len=hi.distanceTo(lo);const low=[...st.v].sort((a,b)=>a.y-b.y),avg=a=>a.reduce((s,p)=>s.add(p),V()).divideScalar(a.length);lo.copy(avg(low.slice(0,12)));const q=new T.Quaternion().setFromUnitVectors(avg(low.slice(12,24)).sub(lo).normalize(),V(0,1,0));const k=1.75/len;const raw=v=>v.sub(lo).applyQuaternion(q).multiplyScalar(k);
 // the scanned twig droops a lot: take half of its bend out so that it stands above its stem
 const mid=[...new Map(st.v.map(p=>{const c=raw(p.clone());return[c.toArray().map(x=>x.toFixed(3)).join(),c]})).values()].sort((a,b)=>a.y-b.y);const line=[];for(let i=0;i+3<mid.length;i+=4)line.push(avg(mid.slice(i,i+4)));
 const fix=v=>{raw(v);let i=1;while(i<line.length-1&&line[i].y<v.y)i++;const A=line[i-1],B=line[i],t=Math.min(1,Math.max(0,(v.y-A.y)/(B.y-A.y||1)));v.x-=.55*(A.x+(B.x-A.x)*t);v.z-=.55*(A.z+(B.z-A.z)*t);return v};
 const R=rng(5);nodes.forEach((n,ni)=>{const{v,ix}=read(n);v.forEach(p=>fix(p));const g=new T.BufferGeometry().setFromPoints(v);let idx=new Uint32Array(ix);const c=v.reduce((a,b)=>a.add(b),V()).divideScalar(v.length);
  // leaf axes by covariance power iteration
  let d=V(1,.3,.2);for(let i=0;i<20;i++){const o=V();for(const p of v){const w=p.clone().sub(c);o.addScaledVector(w,w.dot(d))}d=o.normalize()}let e=V(.2,1,.4).cross(d);for(let i=0;i<20;i++){const o=V();for(const p of v){const w=p.clone().sub(c);w.addScaledVector(d,-w.dot(d));o.addScaledVector(w,w.dot(e))}e=o.normalize()}
  const wm=new Map(),rp=v.map((p,i)=>{const k=p.toArray().map(x=>x.toFixed(4)).join();if(!wm.has(k))wm.set(k,i);return wm.get(k)});idx=idx.map(i=>rp[i]);if(ni)idx=simplify(idx,v,.62);g.setIndex(Array.from(idx));g.computeVertexNormals();let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of v){const w=p.clone().sub(c),x=w.dot(d),y=w.dot(e);a0=Math.min(a0,x);a1=Math.max(a1,x);b0=Math.min(b0,y);b1=Math.max(b1,y)}
  const o=P.length/3,sh=.88+R()*.24,warm=R();v.forEach((p,i)=>{const w=p.clone().sub(c),s=(w.dot(e)-b0)/(b1-b0||1),t=(w.dot(d)-a0)/(a1-a0||1);P.push(p.x,p.y,p.z);const nn=g.attributes.normal;N.push(nn.getX(i),nn.getY(i),nn.getZ(i));U.push(...(ni?tileUV(4,s,t):tileUV(5,s,t)));let col=ni?mix(lin('#7fa594'),lin('#c3d8c8'),Math.exp(-Math.pow((s-.5)*9,2))*.22+warm*.55).multiplyScalar(sh):lin('#8a7a5c');if(ni)col=mix(col,lin('#c79c86'),Math.pow(Math.abs(s-.5)*2,6)*.35);C.push(col.r,col.g,col.b)});for(const i of g.index.array)I.push(o+i)});
 const g=new T.BufferGeometry();[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]].forEach(([n,a,s])=>g.setAttribute(n,new T.Float32BufferAttribute(a,s)));g.setIndex(I);return g}
// one stem carries two scanned twigs, so the greenery is as thick as in a real bunch
const twigs=(a,b,turn)=>{const q=b.clone();q.scale(.86,.8,.86);q.rotateX(.16);q.rotateY(turn);const o={},n=a.attributes.position.count;for(const k of['position','normal','uv','color'])o[k]=[...a.attributes[k].array,...q.attributes[k].array];const g=new T.BufferGeometry();for(const k in o)g.setAttribute(k,new T.Float32BufferAttribute(o[k],k=='uv'?2:3));g.setIndex([...a.index.array,...Array.from(q.index.array,i=>i+n)]);return bakeAO(g,.3,.75)};
// A scanned rose stands on its stem: the calyx goes to the origin, the bloom gets the given width
const seat=(o,w,sink,foot=.12)=>{const g=o.g,P=g.attributes.position;g.computeBoundingBox();const b=g.boundingBox,h=b.max.y-b.min.y;let x=0,z=0,n=0;for(let i=0;i<P.count;i++)if(P.getY(i)<b.min.y+foot*h){x+=P.getX(i);z+=P.getZ(i);n++}g.translate(-x/n,-b.min.y,-z/n);const k=w/(b.max.x-b.min.x);g.scale(k,k,k);g.translate(0,-sink,0);bakeAO(g,.3,.45,32);return o};
export async function build({m,put,petal,raw,io,Simp,sharp}){
 await put('ranunculus_peach',()=>ranunculus(m,11,['#ea5a26','#fa9460','#ffd2b0','#c98a3c']),petal);
 await put('ranunculus_coral',()=>ranunculus(m,23,['#c22a26','#ee5f4c','#ffa58c','#b5702c']),petal);
 await put('ranunculus_white',()=>ranunculus(m,37,['#e6cf9a','#f8ecd6','#fffaf1','#b7b562']),petal);
 await put('anemone_white',()=>anemone(m,5,['#cfd2b0','#f3efe6','#fbf8f2','#ffffff']),petal);
 await put('anemone_wine',()=>anemone(m,8,['#f0dcd8','#efd2cf','#8c1030','#b02348']),petal);
 await put('poppy_yellow',()=>poppy(m,3,['#dcae18','#fbc22a','#ffe07a']),petal);
 await put('poppy_peach',()=>poppy(m,14,['#e2b840','#fb9a62','#ffc79c']),petal);
 await put('hellebore_white',()=>hellebore(m,6,['#b9c777','#eef0da','#f6efe6','#a64f6a']),petal);
 await put('hellebore_wine',()=>hellebore(m,9,['#a9a866','#7d2340','#a4506a','#3f0d20']),petal);
 const fl=await io.read(raw+'/flowers.glb');const all=fl.getRoot().listNodes().filter(n=>n.getMesh());const s1=all.findIndex(n=>n.getName().startsWith('eucalyptus1')),s2=all.findIndex(n=>n.getName().startsWith('eucalyptus2'));const end=all.findIndex(n=>n.getName().startsWith('bbg3'));
 const simp=(ix,v,r)=>{const p=new Float32Array(v.length*3);v.forEach((q,i)=>p.set([q.x,q.y,q.z],i*3));return Simp.simplify(ix,p,3,Math.round(ix.length*r/3)*3,.05)[0]};
 const ea=()=>eucalyptus(fl,all.slice(s1,s2),simp),eb=()=>eucalyptus(fl,all.slice(s2,end),simp);await put('eucalyptus_a',()=>twigs(ea(),eb(),2.4),petal);await put('eucalyptus_b',()=>twigs(eb(),ea(),2.9),petal);
 await put('rose',async()=>seat(await scan(io,raw+'/rose-scan.glb',Simp,sharp,{tris:20000,size:1536,width:4.5}),1.02,.04),'rose');
 await put('rose_peche',async()=>seat(await scan(io,raw+'/rose-peche.glb',Simp,sharp,{tris:17000,size:1536,width:.25,turn:new T.Matrix4().makeRotationX(-Math.PI/2),drop:(c,p)=>c[1]>c[0]*1.04||(p.x>.12&&p.z>.2&&c[0]<.42)}),1.06,.24,1),'rose_peche');
 const st=(k,o)=>stem(m,k.length,{...KINDS[k],...o});
 await put('stem_ranunculus',()=>st('ranunculus',{r:.032,c1:'#76913f',c2:'#a3b56a',g1:'#54742f',g2:'#86a04c',leaves:3,leafL:.52,hairs:150}),petal);
 await put('stem_rose',()=>st('rose',{r:.04,c1:'#4c6b33',c2:'#7c8a4a',g1:'#2f5227',g2:'#577a3a',style:'rose',leaves:3,leafL:.5,from:.55,thorns:9}),petal);
 await put('stem_anemone',()=>st('anemone',{r:.031,c1:'#7c8f4c',c2:'#a08a68',hairs:170}),petal);
 await put('stem_poppy',()=>st('poppy',{r:.02,c1:'#8fa050',c2:'#7f9148',hairs:320}),petal);
 await put('stem_hellebore',()=>st('hellebore',{r:.034,c1:'#8a6458',c2:'#8f9c5c',g1:'#41602f',g2:'#7a9450',leaves:2,leafL:.6}),petal);
 await put('stem_eucalyptus',()=>st('eucalyptus',{r:.019,c1:'#8a7458',c2:'#7a6248'}),petal);
}
