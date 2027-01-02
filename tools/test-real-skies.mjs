import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';import {register} from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`const B=${JSON.stringify(new URL('../assets/',import.meta.url).href)};export async function resolve(s,c,n){if(s==='three')return {url:B+'vendor/three/build/three.module.js',shortCircuit:true};return n(s,c);}`));
const THREE=await import('three');const {createPastoralSky}=await import('../assets/pastoral-sky.js');
const {SKIES,DAYS,pickSky,presence,brightness,stretch,skyFile,firstSky,dateNumber,sideOf,height,START_T}=await import('../assets/sky-days.mjs?v=1');
const {createRealSkies,FADE}=await import('../assets/real-skies.mjs');
const root=new URL('../',import.meta.url).pathname,read=f=>readFileSync(root+f,'utf8');
test('every sky of the plan is there in both sizes, light enough, and no picture lies about unused',()=>{
 const dir=root+'assets/textures/';let all=0;for(const key of Object.keys(SKIES))for(const small of [false,true]){const f=skyFile(key,small).split('?')[0];assert(existsSync(dir+f),f);const n=statSync(dir+f).size;all+=n;assert(n<(small?8e4:2e5),f+' '+n);}
 assert(all<3e6,'all skies together '+all);
 const known=new Set(Object.keys(SKIES).flatMap(k=>[k+'.webp',k+'-s.webp']));for(const f of readdirSync(dir+'sky'))assert(f==='LICENSE.txt'||known.has(f),f);
 const text=read('assets/textures/sky/LICENSE.txt');for(const k of Object.keys(SKIES))assert.match(text,new RegExp('^'+k+' ','m'));assert.match(text,/CC0/);
});
test('a day goes from fair through gold to the afterglow, and rain and storm have their own sky',()=>{
 for(const row of DAYS){assert.deepEqual(row.map(k=>SKIES[k].kind),['fair','gold','dusk']);}
 for(const k of Object.keys(SKIES))if(['fair','gold','dusk'].includes(SKIES[k].kind))assert(DAYS.some(r=>r.includes(k)),k+' never hangs');
 for(let i=0;i<DAYS.length;i++)for(const n of [0,1])assert.notEqual(DAYS[i][n],DAYS[(i+1)%DAYS.length][n],'two days alike');
 const kind=o=>SKIES[pickSky(o)].kind;
 assert.equal(kind({elev:50}),'fair');assert.equal(kind({elev:12}),'gold');assert.equal(kind({elev:1}),'dusk');
 assert.equal(kind({elev:50,grey:.9}),'grey');assert.equal(kind({elev:2,grey:.9}),'grey');assert.equal(kind({elev:50,grey:1,dark:.8}),'storm');assert.equal(kind({elev:50,bow:.8}),'mixed');assert.equal(kind({elev:50,grey:.25}),'mixed');
 assert.equal(pickSky({day:-3}),pickSky({day:DAYS.length-3}),'days before the first one count too');
});
test('a sky does not flicker at the edge between two',()=>{
 for(const [from,to,vary]of [['elev',22.5,19.5],['elev',6.5,3.5],['grey',.05,.2],['grey',.34,.46],['dark',.5,.7]].map(([n,a,b])=>[a,b,v=>({grey:n==='dark'?1:0,[n]:v})])){
  const first=pickSky(vary(from));let now=first;const edge=(a,b)=>{for(let i=0;i<=300;i++){const k=pickSky({...vary(a+(b-a)*i/300),now});if(k!==now){now=k;return a+(b-a)*i/300;}}};
  const there=edge(from,to);assert(there!==undefined,'changes '+from);const back=edge(to,from);assert(back!==undefined);assert((back-there)*(from-to)>0,'holds on a little: '+there+' '+back);assert.equal(now,first);}
});
test('the picture is away at night, and the sun of the photograph stands where the sun of the game stands',()=>{
 assert.equal(presence(-9),0);assert.equal(presence(0),1);assert(brightness(40)>.99);assert(brightness(-7)<.06);for(let e=-7;e<20;e++)assert(brightness(e+1)>=brightness(e));
 const at=(sun,elev)=>Math.atan(Math.tan(sun*Math.PI/180)/stretch(sun,elev))*180/Math.PI;
 for(const row of DAYS)for(const e of [21,30,54])if(SKIES[row[0]].veil!==1)assert(Math.abs(at(SKIES[row[0]].sun,e)-e)<.6,row[0]+' at '+e);
 assert(Math.abs(height(.5)-54)<1e-9&&Math.abs(height(0)+12)<1e-9);assert.match(read('ranch3d.html'),/-12\+66\*\(0?\.5-0?\.5\*Math\.cos\(/,'the same sun as in the game');
 assert.match(read('ranch3d.html'),new RegExp('dayT=0?'+String(START_T).replace(/^0/,'').replace('.','\\.')));assert.notEqual(sideOf(3),sideOf(4));
 assert.equal(dateNumber(new Date(2027,0,1)),0);assert.equal(dateNumber(new Date(2027,0,9,23,50)),8);assert(firstSky(true,new Date(2027,0,1)).includes('-s.webp'));
});
const world=(o={})=>{const m=createPastoralSky(THREE),U=m.uniforms,asked=[],said=[];let t=.5;U.sunPosition.value.set(.4,.8,-.3);
 const s=createRealSkies({material:m,clock:()=>t,day:0,show:async()=>{},warn:(...a)=>said.push(a[1]),load:async key=>{asked.push(key);if(o.fail?.(key))throw Error('line');const x=new THREE.Texture();x.name=key;x.addEventListener('dispose',()=>{x.gone=true;});return x;},...o.with});
 const run=async(sec,per=.1)=>{for(let i=0;i<sec/per;i++){U.time.value+=per;m.onBeforeRender();if(i%4===0)await null;}await new Promise(r=>setImmediate(r));};
 return {m,U,s,asked,said,run,at:v=>{t=v;},t:()=>t};};
test('the sky keeps its name: the islands and the weather find it by that',()=>{
 const w=world();for(const f of ['assets/sky-isles/world.js','assets/features/world-atmosphere.js'])assert(read(f).includes(`name==='${w.m.name}'`),f);w.s.dispose();
});
test('a shower takes the blue away softly and gives it back',async()=>{
 const w=world();await w.run(9);assert.equal(w.s.stats().shown,DAYS[0][0]);assert(w.U.photoHere.value>.99);
 w.U.rain.value=.8;await w.run(1);assert.equal(w.s.stats().coming,'wool');const m=w.U.photoMix.value;assert(m>0&&m<.5,'not at once');await w.run(FADE.weather+1);assert.equal(w.s.stats().shown,'wool');assert.equal(w.U.photoMix.value,0);
 w.U.dark.value=.9;await w.run(12);assert.equal(w.s.stats().shown,'slate');w.U.dark.value=w.U.rain.value=1e-9;await w.run(12);assert.equal(w.s.stats().shown,DAYS[0][0]);w.s.dispose();assert.equal(w.U.photoHere.value,0);
});
test('the sky of the next hour is fetched before it is needed, and never more than a few are kept',async()=>{
 const w=world();await w.run(4);let most=0;for(let i=0;i<=480*2;i++){w.at((.5+i/960)%1);await w.run(1,.25);most=Math.max(most,w.s.stats().held.length);}
 assert(most<=FADE.keep+1,'held '+most);for(const row of DAYS.slice(0,2))for(const k of row)assert(w.asked.includes(k),k);assert.equal(w.s.stats().day,1,'a new day has come');w.s.dispose();
});
test('after a leap in time no noon clouds hang in the dusk, and a lost picture leaves the drawn sky',async()=>{
 const w=world({fail:k=>k===DAYS[0][1]});await w.run(4);w.at(.8);await w.run(8);assert.equal(w.said.length,1);assert(w.U.photoHere.value<.01,'the drawn sky');
 w.at(.5);await w.run(9);assert(w.U.photoHere.value>.99,'and the day is as before');w.at(.84);await w.run(8);const n=w.s.stats();assert(n.weight<.01||SKIES[n.shown].kind!=='fair',JSON.stringify(n));w.s.dispose();
});
test('at night nothing is drawn from the picture, and the drawn clouds are left out when it covers them',()=>{
 const f=createPastoralSky(THREE).fragmentShader;assert.match(f,/if\(photoHere<\.999\)\{high=cloudLayer/);assert.match(f,/if\(photoHere>0\.\)/);assert.equal((f.match(/photoSky\(/g)||[]).length,3,'one function, two pictures');
});
