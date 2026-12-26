// Turns orthographic captures of the scans into one 3x2 atlas: four cosmos petals, a rose leaf and plain fibre,
// plus the outline and relief of every petal. usage: node tools/petal-maps.mjs <cosmos capture> <rose capture> <out dir>
import sharp from 'sharp';import fs from 'fs';
const [pre,rose,out]=process.argv.slice(2);const N=4096,k=N/900,C=[455*k,425*k],R0=128*k,T=768,W=3*T;
const A=await sharp(pre+'_a.png').removeAlpha().raw().toBuffer(),H=await sharp(pre+'_h.png').removeAlpha().raw().toBuffer();
// [left base, left outer, right base, right outer] in degrees, x right, y down
const petals=[[98,101,66,66],[-69,-68,-46,-29],[53,55,17,15],[107,113,150,147]];
const px=(b,x,y,c)=>b[(Math.min(N-1,Math.max(0,y|0))*N+Math.min(N-1,Math.max(0,x|0)))*3+c];
const height=(x,y)=>(px(H,x,y,0)+px(H,x,y,1)/255)/255*10;
// plain separable box blur x3, edge clamped
const smooth=(a,r)=>{let s=Float32Array.from(a);for(let i=0;i<3;i++)for(const d of [1,T]){const o=new Float32Array(T*T);for(let y=0;y<T;y++)for(let x=0;x<T;x++){let t=0;const p=d==1?x:y;for(let q=-r;q<=r;q++){const c=Math.min(T-1,Math.max(0,p+q));t+=s[d==1?y*T+c:c*T+x]}o[y*T+x]=t/(2*r+1)}s=o}return s};
const col=Buffer.alloc(6*T*T*3,245),nor=Buffer.alloc(6*T*T*3),meta=[];
// veins keep their contrast, large stains only a third of it
const write=(i,L,Z,gain=1.15,bump=3.4)=>{const lo=smooth(L,33),fine=smooth(L,1),zl=smooth(Z,27),zf=smooth(Z,1),h=new Float32Array(T*T);const mean=lo.reduce((a,b)=>a+b)/lo.length;const ox=(i%3)*T,oy=((i/3)|0)*T;
 for(let j=0;j<T*T;j++){const d=(fine[j]*.6+L[j]*.4)/Math.max(lo[j],8);h[j]=fine[j]/Math.max(lo[j],8);L[j]=Math.min(1,Math.max(.3,.92*Math.pow(d,gain)*Math.pow(lo[j]/mean,.28)))}
 for(let y=0;y<T;y++)for(let x=0;x<T;x++){const j=y*T+x,o=((oy+y)*W+ox+x)*3,c=L[j]*255;col[o]=255-(255-c)*.78;col[o+1]=255-(255-c);col[o+2]=255-(255-c)*1.02;
  const xp=Math.min(T-1,x+1),xm=Math.max(0,x-1),yp=Math.min(T-1,y+1),ym=Math.max(0,y-1),s=(a,b)=>(h[a]-h[b])*bump+Math.max(-.12,Math.min(.12,(zf[a]-zl[a])-(zf[b]-zl[b])))*7;
  const nx=-s(y*T+xp,y*T+xm),ny=-s(yp*T+x,ym*T+x),l=Math.hypot(nx,ny,1);nor[o]=127.5+127.5*nx/l;nor[o+1]=127.5+127.5*ny/l;nor[o+2]=127.5+127.5/l}};
petals.forEach((p,i)=>{
 const L=new Float32Array(T*T),Z=new Float32Array(T*T),tip=[];
 for(let x=0;x<T;x++){const u=x/(T-1);const ang=v=>((p[0]+(p[1]-p[0])*v)*(1-u)+(p[2]+(p[3]-p[2])*v)*u)*Math.PI/180;
  let r=R0;const ao=ang(1);while(r<N&&px(H,C[0]+Math.cos(ao)*r,C[1]+Math.sin(ao)*r,2)>200)r+=1;const Rm=r-18;tip.push(r);
  for(let y=0;y<T;y++){const v=y/(T-1),a=ang(v),q=R0+(Rm-R0)*v,X=C[0]+Math.cos(a)*q,Y=C[1]+Math.sin(a)*q;const g=px(A,X,Y,1),rr=px(A,X,Y,0);L[y*T+x]=g>45?-1:rr;Z[y*T+x]=height(X,Y)}}
 for(let y=0;y<T;y++){let last=80;for(let x=0;x<T;x++){const j=y*T+x;if(L[j]<0)L[j]=last;else last=L[j]}} // pollen specks
 write(i,L,Z);
 const zl=smooth(Z,27);
 const mean=tip.reduce((a,b)=>a+b)/T;const S=33;
 const relief=[];for(let y=0;y<9;y++)for(let x=0;x<S;x++){relief.push(+((zl[Math.round(y/8*(T-1))*T+Math.round(x/(S-1)*(T-1))])).toFixed(3))}
 const zm=relief.reduce((a,b)=>a+b)/relief.length;
 meta.push({tip:Array.from({length:S},(_,x)=>+((tip[Math.round(x/(S-1)*(T-1))]-R0)/(mean-R0)).toFixed(3)),relief:relief.map(z=>+(z-zm).toFixed(3))});
});
// the rose leaf: middle line and half widths measured on the capture, base to tip
{const B=await sharp(rose+'_a.png').removeAlpha().raw().toBuffer();const K=[[0,570,248,55,215],[.2,464,272,182,230],[.42,350,300,205,197],[.62,241,315,176,162],[.8,146,326,112,74],[.95,66,333,32,16],[1,46,333,12,8]];const L=new Float32Array(T*T),Z=new Float32Array(T*T);
 for(let y=0;y<T;y++){const v=y/(T-1);let i=1;while(i<K.length-1&&K[i][0]<v)i++;const t=(v-K[i-1][0])/(K[i][0]-K[i-1][0]),g=c=>K[i-1][c]+(K[i][c]-K[i-1][c])*t;for(let x=0;x<T;x++){const u=x/(T-1)*2-1,X=1920+1.28*(g(2)+u*(u<0?g(3):g(4))*.95),Y=832+1.28*g(1),fx=X-(X|0),fy=Y-(Y|0),q=(a,b)=>{const o=((Y|0)+b)*N*3+((X|0)+a)*3;return .35*B[o]+.65*B[o+1]};L[y*T+x]=(q(0,0)*(1-fx)+q(1,0)*fx)*(1-fy)+(q(0,1)*(1-fx)+q(1,1)*fx)*fy}}
 write(4,L,Z,.9,2.2)}
{let s=5;const rnd=()=>((s=(s*16807)%2147483647)/2147483647);const row=Float32Array.from({length:T},rnd),L=new Float32Array(T*T),Z=new Float32Array(T*T);for(let j=0;j<T*T;j++){const x=j%T;L[j]=200+34*(row[x]-.5)+26*(row[(x*7)%T]-.5)+10*(rnd()-.5)}write(5,L,Z,1,1.6)}
await sharp(col,{raw:{width:3*T,height:2*T,channels:3}}).webp({quality:80}).toFile(out+'/petal.webp');
await sharp(nor,{raw:{width:3*T,height:2*T,channels:3}}).webp({quality:80}).toFile(out+'/petal-n.webp');
fs.writeFileSync(out+'/petal.json',JSON.stringify(meta));console.log(meta.map(m=>m.tip.filter((_,i)=>i%4==0)));
