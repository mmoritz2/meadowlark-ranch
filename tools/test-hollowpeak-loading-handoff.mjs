/* The loading picture goes only when the horse and the whole land are there. One unfinished far mountain keeps nobody out: it is written
   down, and the ranch opens all the same. Real lines of ranch3d.html and the real loader, without a network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const entry=await readFile(new URL('../ranch3d.html',import.meta.url),'utf8'),loading=await readFile(new URL('../assets/game-loading.js',import.meta.url),'utf8');
const oneLine=needle=>{const rows=entry.split('\n').filter(l=>l.includes(needle));assert.equal(rows.length,1,'one source line: '+needle);return rows[0];};
const cut=(a,b)=>{const i=entry.indexOf(a),j=entry.indexOf(b,i);assert(i>0&&j>i&&entry.indexOf(a,i+1)<0,a);return entry.slice(i,j+b.length);};
const START=oneLine('let hollowpeakStartupReady=false;'),SET=oneLine('const setLoad=(f,label)=>');
const FINISH=cut('G.world.hollowpeakRuntimeReady=','requestLoadingCurtainRelease();}return value;});');

function setup({generated=true,fails='',horseFirst=true}={}){
 let now=0;const timers=[],nodes={},done=[],errors=[];
 for(const id of ['load','loadpct','loadTitle','loadRetry','loadHelp']){const classes=new Set();nodes[id]={textContent:'',hidden:id==='loadRetry'||id==='loadHelp',classes,style:{setProperty(){}},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},focus(){}};}
 const step=(name,value)=>()=>{done.push(name);if(fails===name)throw Error(name+' failed');return value;},runtime={status:'field-ready'},world={},player={mesh:{}},RIG={ready:false,loadingBreed:true,attachedTo:null};
 const context={window:{addEventListener(){}},document:{getElementById:id=>nodes[id]??null,visibilityState:'visible',addEventListener(){}},performance:{now:()=>now,getEntriesByType:()=>[]},location:{reload(){}},localStorage:{getItem:()=>null,setItem(){}},setTimeout:fn=>timers.push(fn),
  console:{error:(...a)=>errors.push(a.join(' '))},released:0,requestLoadingCurtainRelease(){context.released++;},G:{world,photoscans:{installSnowpeakBoulderContact:step('boulder')},makeRoom:{begin:step('room')}},snowpeakBoulderSource:{},FALLS:{},hollowpeakRuntime:runtime,USE_GEN_HORSE:generated,RIG,player,nearGrass:null,
  finishHollowpeakRuntime:async()=>step('mountain',runtime)(),finalizeHollowpeakAnchorGrounding:step('chest'),installOchreArch:async()=>step('arch')(),installGrandFalls:async()=>step('falls')(),configureOchreCoverFrame:()=>false};
 vm.createContext(context);vm.runInContext(loading,context);vm.runInContext(START.replace('//','\n//'),context);vm.runInContext(SET+"\nwindow.__setLoad=setLoad;setLoad(.05,'reading the map…');",context);
 const horse=()=>{RIG.ready=true;RIG.loadingBreed=false;RIG.attachedTo=player.mesh;vm.runInContext("window.__setLoad(1,'ready!')",context);};
 return {horse,done,errors,world,get released(){return context.released;},async land(){vm.runInContext(FINISH,context);return world.hollowpeakRuntimeReady;},look:()=>({ready:nodes.load.classes.has('load-ready'),failed:nodes.load.classes.has('load-failed'),says:nodes.loadpct.textContent,whole:vm.runInContext('hollowpeakStartupReady',context)})};
}
test('the horse alone is not enough, the land alone is not enough',async()=>{
 const a=setup();a.horse();assert.deepEqual(a.look(),{ready:false,failed:false,says:'Finishing the mountain landscape…',whole:false});await a.land();assert(a.look().ready&&a.released===1);
 const b=setup();await b.land();assert(b.look().whole&&!b.look().ready&&b.released===0);b.horse();assert(b.look().ready);
 const c=setup({generated:false});await c.land();assert(c.look().ready&&c.released===1);
});
test('everything happens in its order',async()=>{const a=setup();a.horse();await a.land();assert.deepEqual(a.done,['mountain','chest','boulder','arch','falls','room']);assert.equal(a.errors.length,0);});
for(const part of ['mountain','chest','boulder','arch','falls','room'])test('the ranch opens when this fails: '+part,async()=>{
 const a=setup({fails:part});a.horse();await a.land();const s=a.look();assert(s.ready&&s.whole&&!s.failed&&a.released===1);assert(a.done.includes('room'),'glades are made in any case');assert.equal(a.errors.length,1);
 const mountain=['mountain','chest','boulder'].includes(part);assert.equal(!!a.world.hollowpeakRuntimeError,mountain);assert.equal(a.done.includes('falls'),!mountain);
});
test('the sky does not wait for the mountain',()=>{const s=cut('G.world.daylightSkyReady=','});');assert(!/return null/.test(s));});
