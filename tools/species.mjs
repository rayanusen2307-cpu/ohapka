import * as T from 'three';import {KINDS} from '../data/flowers.ts';import {Head,V,rng,lin,mix,sstep,bakeAO} from './petals.mjs';
const TAU=Math.PI*2,GA=2.399963;
export function ranunculus(maps,seed,pal){const R=rng(seed),H=new Head(maps),N=78;const[deep,mid,tip,heart]=pal.map(lin);
 for(let i=0;i<N;i++){const t=i/(N-1),k=i%4,yaw=i*GA+R()*.35;
  const rad=.075+.415*Math.pow(t,.86);                                      // shell radius
  const open=T.MathUtils.lerp(2.86,1.72,Math.pow(t,.75))+(R()-.5)*.14-(t>.86?(t-.86)*3:0); // how far the cup closes over
  const W=T.MathUtils.lerp(1.25,.72,t)*(1+(R()-.5)*.16),ph=R()*9,lean=(R()-.5)*.05*t,ruf=.006+.016*t,cy=.43-.13*t;
  const S=(u,v)=>{const tipw=Math.sqrt(1-Math.pow(sstep(.45,1.06,v)*.93,2)),a=yaw+u*W*(.45+.55*sstep(0,.45,v))*(.25+.75*tipw);
   const th=.12+(open-.12)*v*(1-.07*u*u)*(1-.1*sstep(.6,1,v)*(1-H.tip(k,u*.8)));
   const r=rad*(1+.07*t*v*v*v)+.010*u*u*(1+t)+ruf*Math.pow(v,4)*(Math.sin(u*3.1+ph)+.45*Math.sin(u*6.4+ph*2))+H.relief(k,u,v)*.010*t+.022*t*sstep(.8,1,v);
   return V(Math.cos(a)*Math.sin(th)*r+lean*v,cy-Math.cos(th)*r*.92,Math.sin(a)*Math.sin(th)*r)};
  const shade=.95+R()*.1,warm=R()*.3;
  const col=(u,v)=>{let c=mix(deep,mid,sstep(.05,.5,v));c=mix(c,tip,sstep(.55,1,v)*.9);c=mix(heart,c,sstep(.0,.2,t));c=mix(c,mid,warm*(1-v));return c.multiplyScalar(shade)};
  H.petal(S,col,k,t<.2?6:9,t<.2?6:8,true)}
 // green heart and sepals
 const g=new T.SphereGeometry(.035,8,6);g.translate(0,.43,0);H.add(g,lin('#a8963c'));
 for(let i=0;i<5;i++){const yaw=i/5*TAU+R()*.3;const S=(u,v)=>{const a=yaw+u*.42*Math.sin(Math.PI*Math.min(1,.2+v*.78)),r=.02+.27*Math.sin(v*1.25);return V(Math.cos(a)*r,-.075+.0*v-.05*v*(1-v)+.085*v*v+ .015*u*u,Math.sin(a)*r)};H.petal(S,(u,v)=>mix(lin('#5d7a2e'),lin('#9bab55'),v),i%4,4,4,true)}
 return bakeAO(H.geo(),.22,.95)}

// An open petal: L length, W half width, e0/e1 elevation at base and tip, cup sideways curl
const open=(H,k,{yaw,L,W,e0,e1,cup=.5,r0=.05,y0=0,crinkle=0,ruf=.02,point=0,ph=0,tipk=1,base=.35})=>{const st=24,cr=[r0],cy=[y0];for(let i=1;i<=st;i++){const e=e0+(e1-e0)*(i-.5)/st;cr.push(cr[i-1]+Math.cos(e)*L/st);cy.push(cy[i-1]+Math.sin(e)*L/st)}
 const at=(a,v)=>{const x=Math.min(st-1e-6,Math.max(0,v)*st),i=x|0;return a[i]+(a[i+1]-a[i])*(x-i)};const ca=Math.cos(yaw),sa=Math.sin(yaw);
 return(u,v)=>{const tw=Math.sqrt(Math.max(0,1-Math.pow(sstep(.3,1.03,v)*(.93+.065*point),2)));const w=W*(base+(1-base)*sstep(0,.5,v))*(.12+.88*tw);const vv=v*(1-(.1+.12*point)*u*u*sstep(.4,1,v))*(1-tipk*.35*sstep(.5,1,v)*(1-H.tip(k,u*.8)));
  const x=u*w,e=e0+(e1-e0)*vv;let d=cup*x*x/Math.max(.12,W)+H.relief(k,u,v)*.03*L+ruf*Math.pow(v,3)*(Math.sin(u*3+ph)+.5*Math.sin(u*7+ph*2.3));
  if(crinkle)d+=crinkle*sstep(.1,.5,v)*(Math.sin(u*11+ph*3+v*4)*.6+Math.sin(u*19-v*9+ph)*.35+Math.sin(v*17+u*5+ph)*.35);
  const r=at(cr,vv)-Math.sin(e)*d,y=at(cy,vv)+Math.cos(e)*d;return V(r*ca-x*sa,y,r*sa+x*ca)}};
// Stamens: a thin three-sided filament with an anther, thrown from a ring
const stamens=(H,R,{n,r,len,lean,fil,anth,s=.016,y=0,spread=.35})=>{for(let i=0;i<n;i++){const a=i*GA+R()*.3,q=r*(.75+R()*.35),l=len*(.75+R()*.45),e=lean+(R()-.5)*spread;const p0=V(Math.cos(a)*q,y,Math.sin(a)*q),dir=V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)),p1=p0.clone().addScaledVector(dir,l);
  const g=new T.CylinderGeometry(s*.22,s*.3,l,3,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir));g.translate(...p0.clone().add(p1).multiplyScalar(.5).toArray());H.add(g,fil);
  const b=new T.IcosahedronGeometry(s,0);b.scale(1,1.7,.8);b.rotateY(R()*6);b.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir));b.translate(...p1.toArray());b.setIndex(Array.from({length:b.attributes.position.count},(_,i)=>i));const sh=.8+R()*.4;H.add(b,anth.clone().multiplyScalar(sh))}};
const bracts=(H,R,n,L,y,c1,c2)=>{for(let i=0;i<n;i++){const S=open(H,i%4,{yaw:i/n*TAU+R()*.3,L:L*(.8+R()*.4),W:L*.2,e0:-.5+R()*.3,e1:.3+R()*.4,cup:.8,r0:.02,y0:y,point:1,ph:R()*9});H.petal(S,(u,v)=>mix(c1,c2,v),i%4,3,5,true)}};
export function anemone(maps,seed,[inner,ring,main,edge]){const R=rng(seed),H=new Head(maps);const c=[inner,ring,main,edge].map(lin);
 [[6,.52,.30,.30,.62,.0],[6,.57,.33,.12,.42,.52]].forEach(([n,L,W,e0,e1,o],q)=>{for(let i=0;i<n;i++){const k=(i+q)%4,sh=.95+R()*.08;const S=open(H,k,{yaw:(i+o)/n*TAU+(R()-.5)*.2,L:L*(.93+R()*.14),W,e0:e0+(R()-.5)*.12,e1:e1+(R()-.5)*.35,cup:.55,r0:.05,y0:.03-q*.02,ruf:.014,ph:R()*9,tipk:.8});
  H.petal(S,(u,v)=>{let m=mix(c[0],c[1],sstep(.06,.16,v));m=mix(m,c[2],sstep(.2,.42,v));return mix(m,c[3],sstep(.6,1,v)).multiplyScalar(sh)},k,12,12,true)}});
 const dk=lin('#171a2c');const g=new T.SphereGeometry(.105,14,9);g.scale(1,.8,1);const P=g.attributes.position;for(let i=0;i<P.count;i++){const s=1+(R()-.5)*.1;P.setXYZ(i,P.getX(i)*s,P.getY(i)*s,P.getZ(i)*s)}g.computeVertexNormals();g.translate(0,.09,0);H.add(g,lin('#262b3e'));
 stamens(H,R,{n:80,r:.1,len:.13,lean:.75,fil:lin('#2a2c48'),anth:dk,s:.017,y:.05,spread:.8});
 bracts(H,R,9,.36,-.12,lin('#4f7030'),lin('#8aa556'));return bakeAO(H.geo(),.24,.8)}
export function poppy(maps,seed,[inner,main,edge]){const R=rng(seed),H=new Head(maps);const c=[inner,main,edge].map(lin);
 [[3,.60,.50,.62,.95,0],[3,.66,.56,.28,.72,.5]].forEach(([n,L,W,e0,e1,o],q)=>{for(let i=0;i<n;i++){const k=(i*2+q)%4;const S=open(H,k,{yaw:(i+o)/n*TAU+(R()-.5)*.3,L:L*(.93+R()*.14),W,e0,e1:e1+(R()-.5)*.3,cup:.42,r0:.03,y0:.02-q*.015,ruf:.034,crinkle:.0085,ph:R()*9,tipk:.6,base:.3});
  H.petal(S,(u,v)=>mix(mix(c[0],c[1],sstep(.02,.35,v)),c[2],sstep(.55,1,v)*.9),k,22,18,true)}});
 const g=new T.SphereGeometry(.06,10,7);g.scale(1,1.35,1);g.translate(0,.1,0);H.add(g,lin('#9fb05a'));for(let i=0;i<8;i++){const b=new T.BoxGeometry(.05,.012,.012);b.translate(.03,.185,0);b.rotateY(i/8*TAU);H.add(b,lin('#d9d27a'))}
 stamens(H,R,{n:95,r:.06,len:.2,lean:1.0,fil:lin('#e9dc7c'),anth:lin('#f0b21c'),s:.0165,y:.03,spread:.75});return bakeAO(H.geo(),.26,.75)}
export function hellebore(maps,seed,[inner,main,edge,vein]){const R=rng(seed),H=new Head(maps);const c=[inner,main,edge,vein].map(lin);
 for(let i=0;i<5;i++){const k=i%4,o=i%2;const S=open(H,k,{yaw:i/5*TAU+(R()-.5)*.12,L:.56*(.95+R()*.1),W:.345,e0:.42-.1*o,e1:.5+(R()-.5)*.25,cup:.62,r0:.03,y0:.02*o,ruf:.008,point:1,ph:R()*9,tipk:.25,base:.4});const sx=R()*50;
  H.petal(S,(u,v)=>{let m=mix(c[0],c[1],sstep(.08,.42,v));m=mix(m,c[2],Math.max(sstep(.75,1,v),sstep(.7,1,Math.abs(u))*.8));const sp=Math.sin(u*23+sx)*Math.sin(v*31+sx*2)*Math.sin(u*11-v*17);return mix(m,c[3],sstep(.35,.6,sp)*sstep(.75,.3,v)*.8+.25*Math.exp(-u*u*60)*(1-v))},k,16,16,true)}
 for(let i=0;i<10;i++){const a=i/10*TAU,g=new T.ConeGeometry(.024,.07,6,1,true);g.rotateX(Math.PI);g.rotateZ(-.5);g.translate(.1,.075,0);g.rotateY(a);H.add(g,lin('#a9b84a'))}
 for(let i=0;i<4;i++){const g=new T.ConeGeometry(.014,.2,5);g.rotateZ(-.12);g.translate(.018,.16,0);g.rotateY(i/4*TAU);H.add(g,lin('#c3cc86'))}
 stamens(H,R,{n:85,r:.055,len:.2,lean:.95,fil:lin('#e9eac4'),anth:lin('#efe2a0'),s:.0155,y:.04,spread:.7});bracts(H,R,3,.42,-.05,lin('#4c6b34'),lin('#88a05a'));return bakeAO(H.geo(),.26,.8)}
// Stem: straight along -y, its top bends by `nod` and ends at (0,0,reach) where the head sits. A few leaves near the top.
export function stem(maps,seed,{len,nod,reach,r,c1,c2,leaves=0,leafL=.5,leafW=.13,from=.75,to=1.1}){const R=rng(seed),H=new Head(maps),h=.8;const P2=V(0,0,reach),P1=nod?V(0,-reach/Math.tan(nod),0):V(0,-.4,0),P0=V(0,-h,0);
 const bend=new T.QuadraticBezierCurve3(P0,P1,P2);const pts=[],tan=[];for(let i=10;i>=0;i--){pts.push(bend.getPoint(i/10));tan.push(bend.getTangent(i/10).negate())}for(let i=1;i<=8;i++){pts.push(V(0,-h-(len-h)*i/8,0));tan.push(V(0,-1,0))}
 const rad=7,seg=pts.length-1;pts.forEach((p,i)=>{const x=V(1,0,0),z=x.clone().cross(tan[i]).normalize(),t=i/seg;for(let j=0;j<=rad;j++){const a=j/rad*TAU,n=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z,Math.sin(a)),rr=r*(1+.3*Math.exp(-i*.8))*(1+.05*Math.sin(j*2.7));H.p.push(p.x+n.x*rr,p.y+n.y*rr,p.z+n.z*rr);H.n.push(n.x,n.y,n.z);H.uv.push((.1+.8*j/rad)*.5,.05+.4*((i*.3)%1));const c=mix(lin(c1),lin(c2),t);H.c.push(c.r,c.g,c.b)}});
 for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const q=i*(rad+1)+j,w=q+rad+1;H.i.push(q,w,q+1,q+1,w,w+1)}
 const o=H.p.length/3,e=pts[seg];H.p.push(e.x,e.y,e.z);H.n.push(0,-1,0);H.uv.push(.2,.2);{const c=lin('#c9d3a0');H.c.push(c.r,c.g,c.b)}for(let j=0;j<rad;j++)H.i.push(o,seg*(rad+1)+j+1,seg*(rad+1)+j);
 for(let i=0;i<leaves;i++){const y=-(from+(to-from)*i/Math.max(1,leaves-1)),L=leafL*(.8+R()*.4);const S=open(H,i%4,{yaw:i*GA+R(),L,W:leafW*(.85+R()*.3),e0:1.05,e1:.1+R()*.4,cup:1.1,r0:r*.5,y0:y,point:1,ruf:.012,ph:R()*9,tipk:.2,base:.18});H.petal(S,(u,v)=>mix(lin(c1),lin(c2),v*.7+.3*Math.exp(-u*u*40)),i%4,6,9,true)}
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
  if(ni)idx=simplify(idx,v,.3);g.setIndex(Array.from(idx));g.computeVertexNormals();let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of v){const w=p.clone().sub(c),x=w.dot(d),y=w.dot(e);a0=Math.min(a0,x);a1=Math.max(a1,x);b0=Math.min(b0,y);b1=Math.max(b1,y)}
  const o=P.length/3,sh=.88+R()*.24,warm=R();v.forEach((p,i)=>{const w=p.clone().sub(c),s=(w.dot(e)-b0)/(b1-b0||1),t=(w.dot(d)-a0)/(a1-a0||1);P.push(p.x,p.y,p.z);const nn=g.attributes.normal;N.push(nn.getX(i),nn.getY(i),nn.getZ(i));U.push(.25+s*.02,.25+t*.02);let col=ni?mix(lin('#6f9384'),lin('#a5bfae'),Math.exp(-Math.pow((s-.5)*9,2))*.18+warm*.35).multiplyScalar(sh):lin('#8a7a5c');if(ni)col=mix(col,lin('#b98f7a'),Math.pow(Math.abs(s-.5)*2,6)*.35);C.push(col.r,col.g,col.b)});for(const i of g.index.array)I.push(o+i)});
 const g=new T.BufferGeometry();[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]].forEach(([n,a,s])=>g.setAttribute(n,new T.Float32BufferAttribute(a,s)));g.setIndex(I);return bakeAO(g,.3,.6)}
// The rose scan has thousands of texture islands, so its photo colour moves to the vertices and the welded surface is simplified
export async function rose(io,raw,Simp,sharp){const src=await io.read(raw+'/rose-scan.glb');const M=new T.Matrix4(),nm=new T.Matrix3(),map=new Map(),P=[],N=[],C=[],W=[],I=[];
 for(const n of src.getRoot().listNodes().filter(n=>n.getMesh())){const p=n.getMesh().listPrimitives()[0];M.fromArray(n.getWorldMatrix());nm.getNormalMatrix(M);const a=p.getAttribute('POSITION').getArray(),b=p.getAttribute('NORMAL').getArray(),u=p.getAttribute('TEXCOORD_0').getArray();
  const{data,info}=await sharp(Buffer.from(p.getMaterial().getBaseColorTexture().getImage())).removeAlpha().blur(.8).raw().toBuffer({resolveWithObject:true});const re=[];
  for(let j=0;j<a.length/3;j++){const v=V(a[j*3],a[j*3+1],a[j*3+2]).applyMatrix4(M),w=V(b[j*3],b[j*3+1],b[j*3+2]).applyMatrix3(nm).normalize();const key=(v.x*2e3|0)+'_'+(v.y*2e3|0)+'_'+(v.z*2e3|0);let q=map.get(key);if(q===undefined){q=W.length;map.set(key,q);P.push(v.x,v.y,v.z);N.push(0,0,0);C.push(0,0,0);W.push(0)}
   const x=Math.min(info.width-1,u[j*2]*info.width|0),y=Math.min(info.height-1,u[j*2+1]*info.height|0),o=(y*info.width+x)*3;const c=new T.Color().setRGB(data[o]/255,data[o+1]/255,data[o+2]/255,T.SRGBColorSpace);C[q*3]+=c.r;C[q*3+1]+=c.g;C[q*3+2]+=c.b;N[q*3]+=w.x;N[q*3+1]+=w.y;N[q*3+2]+=w.z;W[q]++;re.push(q)}
  const ix=p.getIndices().getArray();for(let j=0;j<ix.length;j+=3){const x=re[ix[j]],y=re[ix[j+1]],z=re[ix[j+2]];if(x!=y&&y!=z&&x!=z)I.push(x,y,z)}}
 const at=new Float32Array(W.length*3);for(let q=0;q<W.length;q++)for(let c=0;c<3;c++){C[q*3+c]/=W[q];at[q*3+c]=Math.sqrt(C[q*3+c])}
 const[r,err]=Simp.simplifyWithAttributes(new Uint32Array(I),new Float32Array(P),3,at,3,[.5,.5,.5],null,19000*3,.06);console.log('rose',I.length/3,'->',r.length/3,err);
 const m2=new Map(),p2=[],n2=[],c2=[],i2=[];for(const q of r){let j=m2.get(q);if(j===undefined){j=m2.size;m2.set(q,j);p2.push(P[q*3],P[q*3+1],P[q*3+2]);const n=V(N[q*3],N[q*3+1],N[q*3+2]).normalize();n2.push(n.x,n.y,n.z);c2.push(C[q*3],C[q*3+1],C[q*3+2])}i2.push(j)}
 const g=new T.BufferGeometry();[['position',p2],['normal',n2],['color',c2]].forEach(([k,v])=>g.setAttribute(k,new T.Float32BufferAttribute(v,3)));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p2.length/3*2).fill(.27),2));g.setIndex(i2);g.computeBoundingBox();const bb=g.boundingBox;let bx=0,bz=0,bn=0;for(let j=0;j<p2.length;j+=3)if(p2[j+1]<bb.min.y+.25){bx+=p2[j];bz+=p2[j+2];bn++}g.translate(-bx/bn,-bb.min.y,-bz/bn);const k=1.02/(bb.max.x-bb.min.x);g.scale(k,k,k);g.translate(0,-.04,0);return g}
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
 await put('eucalyptus_a',()=>eucalyptus(fl,all.slice(s1,s2),simp),petal);await put('eucalyptus_b',()=>eucalyptus(fl,all.slice(s2,end),simp),petal);
 await put('rose',()=>rose(io,raw,Simp,sharp),petal);
 const st=(k,o)=>stem(m,k.length,{...KINDS[k],...o});
 await put('stem_ranunculus',()=>st('ranunculus',{r:.034,c1:'#7f9a48',c2:'#a3b56a',leaves:3,leafL:.4,leafW:.06}),petal);
 await put('stem_rose',()=>st('rose',{r:.042,c1:'#4e6b34',c2:'#7c8f4e',leaves:4,leafL:.5,leafW:.15,from:.6}),petal);
 await put('stem_anemone',()=>st('anemone',{r:.033,c1:'#7c8f4c',c2:'#a89a72'}),petal);
 await put('stem_poppy',()=>st('poppy',{r:.021,c1:'#8fa050',c2:'#7f9148'}),petal);
 await put('stem_hellebore',()=>st('hellebore',{r:.036,c1:'#8a6a58',c2:'#8f9c5c',leaves:2,leafL:.5,leafW:.11}),petal);
 await put('stem_eucalyptus',()=>st('eucalyptus',{r:.019,c1:'#8a7a5c',c2:'#7d6c50'}),petal);
}
