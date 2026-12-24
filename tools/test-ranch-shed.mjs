/* The shed: all placed ranch things put away with one question, and nothing lost by it. The building code of
   the game itself (placeAt to removeDecor in ranch3d.html) runs here with the real shed package. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as shed from '../assets/features/ranch-shed.js';
import * as calm from '../assets/features/calm-ask.js';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const html=read('ranch3d.html'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>0&&j>i,a);return html.slice(i,j);};
const CAT={lantern:{label:'Lantern',emoji:'L',price:40,pts:4,r:.3},trough:{label:'Trough',emoji:'T',price:80,pts:8,r:.8},post:{label:'Hitching post',emoji:'P',price:30,pts:3,r:.3},idol:{label:'Golden horse',emoji:'G',gems:5,pts:15,r:.6},pony:{label:'Snow pony',emoji:'S',price:3100,gems:12,pts:310,r:.6}};

function game(save,{yes=true}={}){
 let sv=save;const hooks=new Map(),log=[],actions={},panels={},asked=[],decorObjs=[],colliders=[];
 globalThis.document={createElement:()=>({}),head:{appendChild(){}},body:{classList:{contains:()=>false}}};
 const G={save:{fresh:()=>structuredClone(sv),sync:f=>{const s=structuredClone(sv);f(s);sv=s;}},tables:{DECOR_CAT:CAT},toast:t=>log.push(t),$:()=>null,horse:{reloadHorses(){log.push('horses');}},money:{refreshWallet(){}},quest:{questEvt:(t,v)=>log.push('quest:'+t),dailyEvt:t=>log.push('daily:'+t)},
  ranch:{refreshCaches(){},rebuildStanding(){}},ask:o=>{asked.push(o);if(yes)o.onYes();},ui:{panel:d=>{panels[d.id]=d;},action:(k,f)=>{actions[k]=f;},rerender(){},open(){},openBuild(){}},on:(k,f)=>{(hooks.get(k)||hooks.set(k,[]).get(k)).push(f);},run:(k,...a)=>{for(const f of hooks.get(k)||[])f(...a);}};
 const env={G,DECOR_CAT:CAT,build:{type:null,rot:0},decorObjs,colliders,solidWorld:{register:()=>1,unregister:g=>log.push('unsolid')},scene:{add(){},remove(){}},player:{pos:{x:0,z:0}},freshSave:G.save.fresh,syncSave:G.save.sync,toast:G.toast,
  ranchBuilderArt:{status:t=>G.lost===t?'lost':'ready',fetch(){}},buildDecorMesh:()=>({position:{set(){}},rotation:{}}),groundH:()=>0,riverZ:()=>999,refreshWallet(){},sCoin(){},sGem(){},sChime(){},addSP:(s,n)=>{s.sp=(s.sp||0)+n;},passAdd:n=>log.push('pass'),statBump:k=>log.push('built'),questEvt:G.quest.questEvt,dailyEvt:G.quest.dailyEvt,endBuild(){env.build.type=null;}};
 const code='let _ranchLvlCache=1;const RANCH_LEVELS=[0,60,160,320,560,900],RANCH_PERKS={};\n'+cut('const decorGems=','\n')+'\n'+cut('function decorPts(c)','let _ranchLvlCache=1;')+cut('function decorOk(t,x,z,skip)','const build={type:null')+cut('function placeAt(x,z)','function pickDecor(')+cut('function liftDecor(o)','function openBuild()')
  +'\nreturn {placeAt,removeDecor,liftDecor,rebuildDecor,decorOk,ranchPts,ranchLevel,refreshLevel(){return _ranchLvlCache=ranchLevel(freshSave());}};';
 const core=new Function(...Object.keys(env).filter(k=>k!=='endBuild'),'endBuild',code)(...Object.keys(env).filter(k=>k!=='endBuild').map(k=>env[k]),env.endBuild);
 G.ranchSys={...core,decorObjs,endBuild:env.endBuild};shed.install(G);core.rebuildDecor();
 return {G,core,log,asked,decorObjs,colliders,press:(...a)=>actions.shed(a),page:()=>panels.shedPanel.render(),place(t,x,z,pay=''){env.build.type=t;env.build.pay=pay;return core.placeAt(x,z);},get building(){return env.build.type;},get save(){return sv;}};
}
const ranch=()=>({coins:500,gems:20,horses:[{name:'A',hitch:'p1'},{name:'B'}],decor:[{id:'l1',t:'lantern',x:50,z:50,ry:1.5},{id:'l2',t:'lantern',x:60,z:50,ry:0},{id:'t1',t:'trough',x:70,z:50,ry:0},{id:'p1',t:'post',x:80,z:50,ry:0},{id:'g1',t:'idol',x:90,z:50,ry:.4}]});
const pieces=s=>[...(s.decor||[]),...(s.decorShed||[])].map(d=>[d.id,d.t,d.x,d.z,d.ry].join()).sort();

test('one question first; "no" changes nothing',()=>{
 const g=game(ranch(),{yes:false}),was=JSON.stringify(g.save);g.press('ask');assert.equal(g.asked.length,1);assert.equal(JSON.stringify(g.save),was);assert.equal(g.decorObjs.length,5);
 assert.match(g.asked[0].text,/All 5 things/);assert.match(g.asked[0].text,/Nothing is lost/);assert.match(g.asked[0].text,/Horses at a post/);
});
test('yes: all of it in the shed, out of the world, with points, level, coins and gems as before',()=>{
 const s=ranch();const g=game(s),pts=g.core.ranchPts(g.save),had=pieces(g.save);g.press('ask');
 assert.equal(g.asked.length,1,'one question, not two');assert.equal(g.save.decor.length,0);assert.equal(g.save.decorShed.length,5);assert.deepEqual(pieces(g.save),had);
 assert.equal(g.decorObjs.length,0);assert.equal(g.colliders.length,0);assert.equal(g.log.filter(x=>x==='unsolid').length,5);assert.equal(g.core.ranchPts(g.save),pts);assert.equal(g.save.coins,500);assert.equal(g.save.gems,20);
 assert.equal(g.save.horses[0].hitch,null,'the horse at the post goes home');assert(g.log.includes('horses'));g.press('ask');assert.equal(g.asked.length,1,'nothing outside, nothing to ask');
});
test('all back at once, every piece on its old spot, and again and again without a change',()=>{
 const g=game(ranch()),had=pieces(g.save);for(let i=0;i<4;i++){g.G.ranchShed.awayAll();g.G.ranchShed.backAll();}
 assert.deepEqual(pieces(g.save),had);assert.equal(g.save.decorShed.length,0);assert.equal(g.decorObjs.length,5);assert.equal(g.colliders.length,5);assert.equal(g.save.coins,500);assert.equal(g.save.sp||0,0);assert(!g.log.includes('pass'));
});
test('a reload in the middle keeps the shed',()=>{
 const g=game(ranch()),had=pieces(g.save);g.G.ranchShed.awayAll();const h=game(JSON.parse(JSON.stringify(g.save)));assert.equal(h.decorObjs.length,0);assert.match(h.page(),/5 things here/);h.G.ranchShed.backAll();assert.deepEqual(pieces(h.save),had);
});
test('one by one: free, no points a second time, and building stops before it would cost again',()=>{
 const g=game(ranch());g.G.ranchShed.awayAll();const pts=g.core.ranchPts(g.save);
 assert(g.place('lantern',100,100));assert.equal(g.building,'lantern','one more lantern waits');assert(g.place('lantern',110,100));assert.equal(g.building,null,'the shed has no lantern left');
 assert.equal(g.save.coins,500);assert.equal(g.save.sp||0,0);assert(!g.log.includes('pass')&&!g.log.includes('built')&&!g.log.includes('daily:build'));assert(g.log.includes('quest:build'),'a story step still counts');assert.equal(g.core.ranchPts(g.save),pts);
 assert(g.place('idol',120,100));assert.equal(g.save.gems,20,'paid with gems long ago');
 assert(g.place('lantern',130,100));assert.equal(g.save.coins,460,'a new one costs what it costs');assert(g.save.sp>0);assert(g.place('idol',140,100));assert.equal(g.save.gems,15);assert.equal(g.building,null,'one question, one spend');
});
test('a piece with two prices (New arrivals): the shed remembers what it was paid with, and half of that comes back',()=>{
 const s=ranch();s.coins=9000;const g=game(s);assert(g.place('pony',100,100,'gems'));assert.equal(g.building,null,'gems: one question, one spend');assert(g.place('pony',110,100));assert.equal(g.building,'pony','coins: the next one may follow');g.G.ranchSys.endBuild();
 assert.deepEqual([g.save.coins,g.save.gems],[5900,8]);g.G.ranchShed.awayAll();assert(g.place('pony',120,100)&&g.place('pony',130,100));assert.deepEqual([g.save.coins,g.save.gems],[5900,8],'free out of the shed');
 const ponies=()=>g.decorObjs.filter(o=>o.d.t==='pony');assert.deepEqual(ponies().map(o=>o.d.pay||'coins').sort(),['coins','gems']);g.core.removeDecor(ponies().find(o=>o.d.pay==='gems'));assert.deepEqual([g.save.coins,g.save.gems],[5900,14]);g.core.removeDecor(ponies()[0]);assert.deepEqual([g.save.coins,g.save.gems],[7450,14]);
});
test('a piece whose model is lost is neither sold nor taken out of the shed',()=>{
 const g=game(ranch());g.G.ranchShed.awayAll();g.G.lost='trough';assert.equal(g.place('trough',100,100),false);assert.equal(g.save.coins,500);assert.equal(g.G.ranchShed.count('trough'),1);g.G.lost='';assert(g.place('trough',100,100));assert.equal(g.G.ranchShed.count('trough'),0);
});
test('"remove last" puts a thing from the shed back in the shed and does not sell it',()=>{
 const g=game(ranch());g.G.ranchShed.awayAll();g.place('trough',100,100);const o=g.decorObjs[0];assert(g.G.ranchShed.giveBack(o));assert.equal(g.save.coins,500);assert.equal(g.save.decorShed.length,5);assert.equal(g.decorObjs.length,0);
 g.place('lantern',100,100);g.place('lantern',110,100);g.place('lantern',130,100);assert.equal(g.G.ranchShed.giveBack(g.decorObjs.at(-1)),false,'a bought one is not');
});
test('a spot that is taken now keeps its piece in the shed; pieces that stood close together all return',()=>{
 const s=ranch();s.decor.push({id:'n1',t:'lantern',x:50.1,z:50,ry:0});const g=game(s);g.G.ranchShed.awayAll();assert.equal(g.save.decorShed.filter(d=>d.tight).length,2);
 g.place('trough',60,50);g.G.ranchShed.backAll();assert.deepEqual(g.save.decorShed.map(d=>d.id),['l2'],'only the lantern under the new trough');assert(g.save.decor.some(d=>d.id==='n1')&&g.save.decor.some(d=>d.id==='l1'));assert(g.save.decor.every(d=>!('tight' in d)));assert(g.log.some(t=>/1 thing still in the shed/.test(t)));
});
test('old saves, pieces without a number, unknown pieces and a full valley',()=>{
 for(const s of [{horses:[]},{horses:[],decor:[]}]){const g=game(s);assert.deepEqual(g.G.ranchShed.awayAll(),{n:0,horses:0});g.G.ranchShed.backAll();assert.match(g.page(),/shed is empty/);}
 const s={decor:[{t:'lantern',x:1,z:60},{t:'from-another-day',id:'u',x:2,z:60}],horses:[]};shed.putAway(s);assert(s.decorShed.every(d=>d.id));shed.putBack(s,new Set(s.decorShed.map(d=>d.id)));assert.equal(s.decor.length,2);
 const full={decor:Array.from({length:shed.MOST-1},(_,i)=>({id:'d'+i,t:'lantern'})),decorShed:[{id:'a',t:'lantern'},{id:'b',t:'lantern'}]};assert.deepEqual(shed.putBack(full,new Set(['a','b'])),{n:1,left:1});assert.equal(full.decorShed[0].id,'b');
});
test('gems: one calm question with the right sums; free things and an empty purse ask nothing',()=>{
 const t=calm.gemText(20,5,'The golden horse');assert.equal(t.title,'Spend 5 gems?');assert.equal(t.text,'The golden horse for 5 gems. You have 20, so 15 will be left.');assert.equal(calm.gemText(1,1,'x').title,'Spend 1 gem?');
 const el=()=>({style:{},classList:{s:new Set(),add(c){this.s.add(c);},remove(c){this.s.delete(c);},contains(c){return this.s.has(c);}},kids:{},focus(){globalThis.document.activeElement=this;},addEventListener(k,f){this['on'+k]=f;},querySelector(q){return this.kids[q]||(this.kids[q]=el());}});
 let box;globalThis.document={createElement:()=>box=el(),head:{appendChild(){}},body:{appendChild(){}},activeElement:null};const locks=[];globalThis.window={addEventListener(k,f){window[k==='keydown'?'key':k]=f;}};
 let gems=20,n=0;const G={save:{fresh:()=>({gems})},riding:{releaseAll(){},lock:(why,on)=>locks.push(why+':'+on)}};calm.install(G);const press=key=>{const e={key,stopped:false,preventDefault(){},stopImmediatePropagation(){this.stopped=true;}};window.key(e);return e.stopped;},click=q=>box.onclick({target:{closest:s=>s===q?{}:null}});
 G.askGems(0,'a',()=>n++);gems=3;G.askGems(5,'a',()=>n++);assert.equal(n,2);assert.equal(press('w'),false);gems=20;
 G.askGems(5,'a',()=>n++);assert(G.calmAsk.isOpen());assert.equal(n,2);assert.equal(document.activeElement,box.kids['.caNo'],'"Not now" is ready, so a stray key never spends');assert.equal(press('w'),true,'the ride does not hear the keys');press('Escape');assert.equal(n,2);assert(!G.calmAsk.isOpen());
 G.askGems(5,'a',()=>n++);click('.caNo');assert.equal(n,2);G.askGems(5,'a',()=>n++);click('.caYes');click('.caYes');assert.equal(n,3,'once');
 assert.deepEqual(locks.slice(-2),['calm-ask:true','calm-ask:false'],'the horse waits while the question is open, and rides on after it');
 // two quick presses are one: the second neither answers the question nor presses what lies under it
 const second=detail=>{const e={detail,stopped:false,stopImmediatePropagation(){this.stopped=true;},preventDefault(){}};window.click(e);return e.stopped;};
 G.askGems(5,'a',()=>n++);assert.equal(second(2),true);assert.equal(second(1),false,'a press of its own counts');assert.equal(second(0),false,'and so does the Enter key');click('.caYes');assert.equal(second(2),true);assert.equal(n,4);
 // every question that used to come in the browser's own bare window comes on the same card, and "no" is heard as well
 let no=0,yes=0;const H={save:G.save,riding:G.riding,ui:{confirm:()=>{throw Error('the bare window');}}};calm.install(H);
 H.ui.confirm({title:'Buy it?',body:'This uses 3,600 coins.',yes:'Buy',onYes:()=>yes++,onNo:()=>no++});assert(H.calmAsk.isOpen());assert.equal(box.kids['.caYes'].textContent,'Buy');assert.equal(box.kids['#caText'].textContent,'This uses 3,600 coins.');
 click('.caNo');assert.deepEqual([yes,no],[0,1]);H.ui.confirm({title:'Buy it?',onYes:()=>yes++});click('.caYes');assert.deepEqual([yes,no],[1,1]);
});
test('the places that spend gems outside the shop files ask first, and the button is in the build page',()=>{
 for(const [f,re] of [['assets/features/ranch.js',/op==='place'\)\{const c=DC\[a\[1\]\];if\(c\)G\.askGems/],['assets/features/ranch.js',/G\.ranchShed\?\.buttons\(sv\)/],['assets/features/breeding.js',/what==='hurry'\)\{.*G\.askGems/],['assets/features/horse-roster.js',/what==='call'\)\{G\.askGems/],['assets/features/mastery-style.js',/op==='buy'\)\{.*G\.askGems/],['assets/features/account-economy.js',/op==='gem'\)\{.*G\.askGems/],['assets/features/account-economy.js',/op==='pbuy'\)\{.*G\.askGems/],['ranch3d.html',/G\.askGems\(pl\.g/]])assert.match(read(f),re,f);
 assert.match(read('assets/features/index.js'),/calmAsk,ranchShed[,\]]/);assert.doesNotMatch(read('assets/features/ranch-shed.js')+read('assets/features/calm-ask.js'),/localStorage/);
});
