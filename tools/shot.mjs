// node tools/shot.mjs <url> <out> <w> <h>
import {chromium} from 'playwright-core';const [url,out,w=1200,h=800]=process.argv.slice(2);
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11']});const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('console',m=>m.type()!='log'&&m.type()!='info'&&!/DevTools/.test(m.text())&&console.log(m.type(),m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(url);await p.waitForFunction(()=>document.title=='ready',null,{timeout:60000});await p.waitForTimeout(200);await p.screenshot({path:out});await b.close();
