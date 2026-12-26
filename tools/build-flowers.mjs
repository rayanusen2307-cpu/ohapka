// Builds public/3d/flowers.glb from CC BY scans. usage: node tools/build-flowers.mjs <raw dir> <petal dir> [only]
import {Document,NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTTextureWebP} from '@gltf-transform/extensions';import {meshopt} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import fs from 'fs';import {createHash} from 'crypto';import sharp from 'sharp';import {maps} from './petals.mjs';import * as SP from './species.mjs';
const [raw,pd,only]=process.argv.slice(2);await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=new Document(),buf=d.createBuffer();d.createExtension(EXTTextureWebP).setRequired(true);const scene=d.createScene();
const tex=(n,f)=>d.createTexture(n).setMimeType('image/webp').setImage(fs.readFileSync(f));
const petal=d.createMaterial('petal').setBaseColorTexture(tex('petal',pd+'/petal.webp')).setNormalTexture(tex('petal-n',pd+'/petal-n.webp')).setRoughnessFactor(.62).setMetallicFactor(0).setDoubleSided(true);
const src=fs.readFileSync(new URL('./species.mjs',import.meta.url),'utf8')+fs.readFileSync(new URL('./petals.mjs',import.meta.url),'utf8')+fs.readFileSync(new URL('./scan.mjs',import.meta.url),'utf8');
const cached=async(name,make)=>{ // geometry cache keyed by the generator source, so only an edit costs time
 const f=pd+'/'+name+'.json',key=createHash('md5').update(src).digest('hex');if(fs.existsSync(f)){const j=JSON.parse(fs.readFileSync(f));if(j.key==key||(only&&!name.startsWith(only)))return j.g}
 if(process.env.PART&&!name.startsWith(only))return{attributes:Object.fromEntries(['position','normal','uv','color'].map(k=>[k,{array:[0,0,0]}])),index:{array:[0,0,0],count:3}};
 const t=Date.now();let g=await make();if(g.col){fs.writeFileSync(pd+'/'+name+'.webp',g.col);fs.writeFileSync(pd+'/'+name+'-n.webp',g.nor);g=g.g}const o={attributes:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{array:Array.from(a.array,x=>+x.toFixed(5))}])),index:{array:Array.from(g.index.array),count:g.index.count}};fs.writeFileSync(f,JSON.stringify({key,g:o}));console.log(name,Date.now()-t,'ms');return o};
const put=async(name,make,mat)=>{const g=await cached(name,make);if(typeof mat=='string')if(process.env.PART)return;else{const small=async f=>{const o=f.replace('.webp','-1k.webp');await sharp(f).resize(1024).webp({quality:78}).toFile(o);return o};mat=d.createMaterial(mat).setBaseColorTexture(tex(mat,await small(pd+'/'+mat+'.webp'))).setNormalTexture(tex(mat+'-n',await small(pd+'/'+mat+'-n.webp'))).setRoughnessFactor(.6).setMetallicFactor(0).setDoubleSided(true)}const A=(n,t)=>d.createAccessor().setType(t).setArray(new Float32Array(g.attributes[n].array)).setBuffer(buf);const p=d.createPrimitive().setMaterial(mat).setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(g.index.array)).setBuffer(buf)).setAttribute('POSITION',A('position','VEC3')).setAttribute('NORMAL',A('normal','VEC3')).setAttribute('TEXCOORD_0',A('uv','VEC2')).setAttribute('COLOR_0',A('color','VEC3'));scene.addChild(d.createNode(name).setMesh(d.createMesh(name).addPrimitive(p))); console.log(name,g.index.count/3,'tris')};
const m=maps(pd);
if(process.env.PART)console.log=(l=>(...a)=>/ms$/.test(a.join(' '))&&l(...a))(console.log);
await SP.build({m,put,petal,raw,d,io,tex,only,Simp:MeshoptSimplifier,sharp});
if(process.env.PART)process.exit(0);
await d.transform(meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:12,quantizeNormal:8,quantizeTexcoord:12,quantizeColor:8}));
await io.write('public/3d/flowers.glb',d);console.log('flowers.glb',fs.statSync('public/3d/flowers.glb').size);
