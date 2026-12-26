// Writes data/poses.json: three poses for every stem, 15 places in the vase, poses of the vase and the card.
import * as T from 'three';import fs from 'fs';import {BOUQUET,KINDS,NECK_Y,MAX_STEMS} from '../data/flowers.ts';
const V=(x,y,z)=>new T.Vector3(x,y,z),GA=2.399963,TIE=-2.2;const r4=a=>a.map(x=>+x.toFixed(4));
const rnd=s=>{const x=Math.sin(s*127.1)*43758.5453;return x-Math.floor(x)};
// stem along `dir`, head leaning towards `face`
const orient=(dir,face)=>{const y=dir.clone().normalize(),z=face.clone().addScaledVector(y,-face.dot(y)).normalize(),x=y.clone().cross(z);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
const pose=(p,q,s)=>({p:r4(p.toArray()),q:r4(q.toArray()),s:+s.toFixed(3)});
// place in the bouquet for each stem: [polar angle 0..1, azimuth in degrees with 90 = towards the viewer]
const PLACE=[[.38,100],[.52,28],[.62,152],[.12,250],[.9,62],[.93,112],[.95,8],[.62,300],[.93,172],[.66,238],[.98,140],[1.18,197],[1.2,342],[1.2,158],[.85,270]];
const dirOf=([k,a],max)=>{const th=k*max*Math.PI/180,f=a*Math.PI/180;return V(Math.cos(f)*Math.sin(th),Math.cos(th),Math.sin(f)*Math.sin(th))};
const faceOf=d=>V(d.x*.8,0,Math.max(0,d.z)*.6+.75);
const inVase=(i,kind)=>{const d=dirOf([Math.min(PLACE[i][0],1.06),PLACE[i][1]],50),euc=kind=='eucalyptus';const out=V(d.x,0,d.z),n=out.length()/Math.sin(50*Math.PI/180);out.normalize();const side=V(-out.z,0,out.x);
 const neck=V(0,NECK_Y,0).addScaledVector(out,.27*n).addScaledVector(side,.05);const L=(euc?1.02:1.62)+(rnd(i+3)-.5)*.14+(euc?0:.22*(1-n));return pose(neck.addScaledVector(d,L),orient(d,faceOf(d)),1)};
const APART=[[-.05,2.45],[1.1,1.75],[-1.15,1.6],[-1.12,.35],[1.12,.5],[.02,1.15],[0,-.12],[1.1,-.72],[-1.1,-.88],[.0,-1.36],[1.02,-1.86],[1.82,-.95],[-1.82,-1.75],[.62,-2.05]];
const items=BOUQUET.map(([kind,variant],i)=>{const euc=kind=='eucalyptus';
 const d=dirOf(PLACE[i],37),n=Math.hypot(d.x,d.z),tie=V(0,TIE,0).add(V(-d.z,0,d.x).multiplyScalar(.16)).addScaledVector(V(d.x,0,d.z),.12);const s1=euc?1:1.04+(rnd(i)-.5)*.12;
 const a=pose(tie.addScaledVector(d,(euc?1.7:2.08)+(rnd(i+9)-.5)*.16+.12*(1-n)),orient(d,faceOf(d)),s1);
 const[x,y]=APART[i],lean=x*.1+(rnd(i+5)-.5)*.12,dir=V(euc?Math.sign(x)*.32:lean,1,0);
 const b=pose(V(x,y,-1.75+(2.45-y)*.05-(i==13?.35:0)),orient(dir,V((rnd(i+1)-.5)*.7-x*.18,0,1)),.96+(rnd(i+2)-.5)*.1);
 return{kind,variant,tint:r4([.95+rnd(i+20)*.09,.94+rnd(i+30)*.1,.94+rnd(i+40)*.1]),poses:[a,b,inVase(i,kind)]}});
const slots=Array.from({length:MAX_STEMS},(_,i)=>({flower:inVase(i,'rose'),branch:inVase(i,'eucalyptus')}));
const q=(x,y,z)=>r4(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)).toArray());
const vase=[-7,-7,0].map(y=>({p:[0,y,0],q:[0,0,0,1],s:1}));
const card=[{p:[3.2,-7,1],q:q(-.2,-.3,0),s:1},{p:[3.2,-7,1],q:q(-.2,-.3,0),s:1},{p:[1.5,-2.33,.62],q:q(-.26,-.3,.03),s:1}];
fs.writeFileSync('data/poses.json',JSON.stringify({items,slots,vase,card},null,1));console.log(items.length,'items',slots.length,'slots');
