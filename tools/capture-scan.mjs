import http from 'http';import fs from 'fs';import {chromium} from 'playwright-core';
const [f,out,ext='5.1',rx='1.5708']=process.argv.slice(2);
const html=`<body style="margin:0"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module">
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(2048,2048,false);R.setClearColor(0,1);
const g=(await new GLTFLoader().loadAsync('/${f}')).scene;const b=new T.Box3().setFromObject(g),c=b.getCenter(new T.Vector3());g.position.sub(c);const h=new T.Group();h.add(g);h.rotation.x=${rx};const s=new T.Scene();s.add(h);const E=${ext};const cam=new T.OrthographicCamera(-E,E,E,-E,-20,20);
const shot=()=>{R.render(s,cam);return R.domElement.toDataURL('image/png')};
g.traverse(o=>{if(o.isMesh)o.material=new T.MeshBasicMaterial({map:o.material.map,side:2})});window.a=shot();
const hm=new T.ShaderMaterial({side:2,vertexShader:'varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);h=p.z/10.+.5;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float h;void main(){float v=clamp(h,0.,.9999)*255.;gl_FragColor=vec4(floor(v)/255.,fract(v),1.,1.);}'});g.traverse(o=>{if(o.isMesh)o.material=hm});window.h=shot();window.done=1</script>`;
const srv=http.createServer((q,r)=>{const p='.'+q.url;if(p=='./'){r.setHeader('content-type','text/html');return r.end(html)}try{const b=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('js')?'text/javascript':'application/octet-stream');r.end(b)}catch{r.statusCode=404;r.end()}}).listen(0);
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11']});const p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto('http://localhost:'+srv.address().port);await p.waitForFunction('window.done',null,{timeout:60000});
for(const k of ['a','h'])fs.writeFileSync(out+'_'+k+'.png',Buffer.from((await p.evaluate(k=>window[k],k)).split(',')[1],'base64'));await b.close();srv.close();
