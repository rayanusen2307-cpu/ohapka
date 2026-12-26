// node tools/look.mjs <out prefix> <w> <h> <p,p,...> [query] : screenshots of the story at given progress
import {chromium} from 'playwright-core';const [out,w,h,ps,q='',base='http://localhost:3123']=process.argv.slice(2);
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11']});const p=await b.newPage({viewport:{width:+w,height:+h},hasTouch:+w<800,isMobile:+w<800,deviceScaleFactor:1});
p.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.type(),m.text().slice(0,400)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(base+'/'+q);await p.waitForSelector('[data-mode="3d"],[data-mode="flat"]',{timeout:40000}).catch(()=>console.log('no 3d'));await p.waitForTimeout(900);
for(const x of ps.split(',')){const v=x.startsWith('#')?await p.evaluate(s=>{const e=document.querySelector(s);e.scrollIntoView();return scrollY},x.replace('#','.')):await p.evaluate(x=>{const s=document.querySelector('[data-story]'),v=document.querySelector('[data-view]');scrollTo(0,(s.offsetHeight-v.offsetHeight)*x);return scrollY},+x);await p.waitForTimeout(650);await p.screenshot({path:`${out}-${x.replace(/[#.]/g,'')}.png`})}
console.log(JSON.stringify(await p.evaluate(()=>window.__stage?.stats())));await b.close();
