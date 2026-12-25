// node tools/picture-press-check.cjs http://127.0.0.1:PORT KIND file… : packs these pictures of the ranch on the graphics
// card (assets/picture-press.mjs) and prints how near the packed form comes (dB: 40 and more cannot be told apart).
const {chromium}=require('playwright');(async()=>{const [,,root,kind,...files]=process.argv;const b=await chromium.launch({headless:true,args:['--use-angle=metal','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('console',m=>console.log('page:',m.text()));p.on('pageerror',e=>console.log('page error',e.message));
await p.goto(root+'/tools/picture-press-check.html?kind='+kind);await p.waitForFunction(()=>window.kind);console.log(await p.evaluate(()=>kind));
for(const f of files){const r=await p.evaluate(([u,o])=>check(u,o),['/'+f,{repeat:process.env.REPEAT|0}]);console.log(r.odd?'  odd size '+r.w+'x'+r.h:String(r.db[0]).padStart(5)+' dB  small '+String(r.db[1]).padStart(5)+'  clear '+r.alpha.join('/')+'  seen '+r.big0+'%'+(r.ms?'  ms '+r.ms:'')+(r.error?'  GL ERROR '+r.error:''),r.w+'x'+r.h,f);}
await b.close();})();
