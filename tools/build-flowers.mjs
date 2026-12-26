// Builds public/3d/flowers.glb from CC BY scans. usage: node tools/build-flowers.mjs <raw dir> <petal dir> [only]
import {Document,NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTTextureWebP} from '@gltf-transform/extensions';import {meshopt} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import fs from 'fs';import {createHash} from 'crypto';import sharp from 'sharp';import {maps} from './petals.mjs';import * as SP from './species.mjs';
const [raw,pd,only]=process.argv.slice(2);await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=new Document(),buf=d.createBuffer();d.createExtension(EXTTextureWebP).setRequired(true);const scene=d.createScene();
const tex=(n,f)=>d.createTexture(n).setMimeType('image/webp').setImage(fs.readFileSync(f));
const petal=d.createMaterial('petal').setBaseColorTexture(tex('petal',pd+'/petal.webp')).setNormalTexture(tex('petal-n',pd+'/petal-n.webp')).setRoughnessFactor(.62).setMetallicFactor(0).setDoubleSided(true);
const src=fs.readFileSync(new URL('./species.mjs',import.meta.url),'utf8')+fs.readFileSync(new URL('./petals.mjs',import.meta.url),'utf8');
const cached=async(name,make)=>{ // geometry cache keyed by the generator source, so only an edit costs time
 const f=pd+'/'+name+'.json',key=createHash('md5').update(src).digest('hex');if(fs.existsSync(f)){const j=JSON.parse(fs.readFileSync(f));if(j.key==key||(only&&!name.startsWith(only)))return j.g}
 const t=Date.now(),g=await make();const o={attributes:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{array:Array.from(a.array,x=>+x.toFixed(5))}])),index:{array:Array.from(g.index.array),count:g.index.count}};fs.writeFileSync(f,JSON.stringify({key,g:o}));console.log(name,Date.now()-t,'ms');return o};
const put=async(name,make,mat)=>{const g=await cached(name,make);const A=(n,t)=>d.createAccessor().setType(t).setArray(new Float32Array(g.attributes[n].array)).setBuffer(buf);const p=d.createPrimitive().setMaterial(mat).setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(g.index.array)).setBuffer(buf)).setAttribute('POSITION',A('position','VEC3')).setAttribute('NORMAL',A('normal','VEC3')).setAttribute('TEXCOORD_0',A('uv','VEC2')).setAttribute('COLOR_0',A('color','VEC3'));scene.addChild(d.createNode(name).setMesh(d.createMesh(name).addPrimitive(p))); console.log(name,g.index.count/3,'tris')};
const m=maps(pd);
await SP.build({m,put,petal,raw,d,io,tex,only,Simp:MeshoptSimplifier,sharp});
await d.transform(meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeNormal:9,quantizeTexcoord:12,quantizeColor:8}));
await io.write('public/3d/flowers.glb',d);console.log('flowers.glb',fs.statSync('public/3d/flowers.glb').size);
