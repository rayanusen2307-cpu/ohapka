// Turns an orthographic capture of the cosmos scan into petal maps: vein atlas, normal atlas, silhouette and relief.
// usage: node tools/petal-maps.mjs <capture prefix> <out dir>
import sharp from 'sharp';import fs from 'fs';
const [pre,out]=process.argv.slice(2);const N=2048,k=N/900,C=[455*k,425*k],R0=128*k,T=512;
const A=await sharp(pre+'_a.png').removeAlpha().raw().toBuffer(),H=await sharp(pre+'_h.png').removeAlpha().raw().toBuffer();
// [left base, left outer, right base, right outer] in degrees, x right, y down
const petals=[[98,101,66,66],[-69,-68,-46,-29],[53,55,17,15],[107,113,150,147]];
const px=(b,x,y,c)=>b[(Math.min(N-1,Math.max(0,y|0))*N+Math.min(N-1,Math.max(0,x|0)))*3+c];
const height=(x,y)=>(px(H,x,y,0)+px(H,x,y,1)/255)/255*10;
// plain separable box blur x3, edge clamped
const smooth=(a,r)=>{let s=Float32Array.from(a);for(let i=0;i<3;i++)for(const d of [1,T]){const o=new Float32Array(T*T);for(let y=0;y<T;y++)for(let x=0;x<T;x++){let t=0;const p=d==1?x:y;for(let q=-r;q<=r;q++){const c=Math.min(T-1,Math.max(0,p+q));t+=s[d==1?y*T+c:c*T+x]}o[y*T+x]=t/(2*r+1)}s=o}return s};
const col=Buffer.alloc(4*T*T*3),nor=Buffer.alloc(4*T*T*3),meta=[];
petals.forEach((p,i)=>{
 const L=new Float32Array(T*T),Z=new Float32Array(T*T),tip=[];
 for(let x=0;x<T;x++){const u=x/(T-1);const ang=v=>((p[0]+(p[1]-p[0])*v)*(1-u)+(p[2]+(p[3]-p[2])*v)*u)*Math.PI/180;
  let r=R0;const ao=ang(1);while(r<N&&px(H,C[0]+Math.cos(ao)*r,C[1]+Math.sin(ao)*r,2)>200)r+=1;const Rm=r-9;tip.push(r);
  for(let y=0;y<T;y++){const v=y/(T-1),a=ang(v),q=R0+(Rm-R0)*v,X=C[0]+Math.cos(a)*q,Y=C[1]+Math.sin(a)*q;const g=px(A,X,Y,1),rr=px(A,X,Y,0);L[y*T+x]=g>45?-1:rr;Z[y*T+x]=height(X,Y)}}
 for(let y=0;y<T;y++){let last=80;for(let x=0;x<T;x++){const j=y*T+x;if(L[j]<0)L[j]=last;else last=L[j]}} // pollen specks
 const lo=smooth(L,22),mid=smooth(L,1),zl=smooth(Z,18),zf=smooth(Z,1);
 const ox=(i%2)*T,oy=(i>>1)*T;const h=new Float32Array(T*T);
 for(let j=0;j<T*T;j++){const d=mid[j]/Math.max(lo[j],8);h[j]=d;L[j]=Math.min(1,Math.max(.45,.93*Math.pow(d,.85)))}
 for(let y=0;y<T;y++)for(let x=0;x<T;x++){const j=y*T+x,o=((oy+y)*2*T+ox+x)*3;const c=L[j]*255;col[o]=255-(255-c)*.72;col[o+1]=255-(255-c)*1;col[o+2]=255-(255-c)*1.02;
  const xp=Math.min(T-1,x+1),xm=Math.max(0,x-1),yp=Math.min(T-1,y+1),ym=Math.max(0,y-1);const s=(a,b)=>(h[a]-h[b])*3.2+((zf[a]-zl[a])-(zf[b]-zl[b]))*9;
  let nx=-s(y*T+xp,y*T+xm),ny=-s(yp*T+x,ym*T+x),nz=1;const l=Math.hypot(nx,ny,nz);nor[o]=127.5+127.5*nx/l;nor[o+1]=127.5+127.5*ny/l;nor[o+2]=127.5+127.5*nz/l}
 const mean=tip.reduce((a,b)=>a+b)/T;const S=33;
 const relief=[];for(let y=0;y<9;y++)for(let x=0;x<S;x++){relief.push(+((zl[Math.round(y/8*(T-1))*T+Math.round(x/(S-1)*(T-1))])).toFixed(3))}
 const zm=relief.reduce((a,b)=>a+b)/relief.length;
 meta.push({tip:Array.from({length:S},(_,x)=>+((tip[Math.round(x/(S-1)*(T-1))]-R0)/(mean-R0)).toFixed(3)),relief:relief.map(z=>+(z-zm).toFixed(3))});
});
await sharp(col,{raw:{width:2*T,height:2*T,channels:3}}).webp({quality:82}).toFile(out+'/petal.webp');
await sharp(nor,{raw:{width:2*T,height:2*T,channels:3}}).webp({quality:85}).toFile(out+'/petal-n.webp');
fs.writeFileSync(out+'/petal.json',JSON.stringify(meta));console.log(meta.map(m=>m.tip.filter((_,i)=>i%4==0)));
