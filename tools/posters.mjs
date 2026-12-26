// Finished pictures of the three scenes, cut to the same squares the page uses. usage: node tools/posters.mjs [base url]
import {chromium} from 'playwright-core';import sharp from 'sharp';import fs from 'fs';fs.mkdirSync('public/img',{recursive:true});
const base=process.argv[2]||'http://localhost:3123';const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11']});const p=await b.newPage({viewport:{width:2200,height:1300}});
await p.goto(base);await p.waitForSelector('[data-mode="3d"]',{timeout:40000});await p.addStyleTag({content:'.back,.text,.labels,.lines,nextjs-portal{display:none!important}html,body,.site{background:transparent!important}'});
for(const[i,x]of[[0,0],[1,.62],[2,1]]){await p.evaluate(x=>{const s=document.querySelector('[data-story]'),v=document.querySelector('[data-view]');scrollTo(0,(s.offsetHeight-v.offsetHeight)*x)},x);await p.waitForTimeout(700);
 const r=await p.evaluate(i=>{const b=document.querySelector(`[data-slot="${i}"]`).getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height}},i);
 // the slot may be taller than the window, so pad the crop with transparency
 const shot=await p.screenshot({omitBackground:true}),W=2200,H=1300;const l=Math.round(r.x),t=Math.round(r.y),s=Math.round(r.width);const cut=await sharp(shot).extract({left:Math.max(0,l),top:Math.max(0,t),width:Math.min(W,l+s)-Math.max(0,l),height:Math.min(H,t+s)-Math.max(0,t)}).extend({top:Math.max(0,-t),left:Math.max(0,-l),bottom:Math.max(0,t+s-H),right:Math.max(0,l+s-W),background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();
 await sharp(cut).resize(1200,1200).webp({quality:74,alphaQuality:80}).toFile(`public/img/scene-${i+1}.webp`);if(!i)await sharp(cut).resize(640,640).webp({quality:70,alphaQuality:75}).toFile('public/img/scene-1-small.webp')}
await b.close();for(const f of fs.readdirSync('public/img'))console.log(f,fs.statSync('public/img/'+f).size);
