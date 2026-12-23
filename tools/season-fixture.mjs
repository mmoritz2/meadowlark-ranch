/* A ranch without a picture: the real season code of ranch3d.html and the real season packages, on a
   clock the test may set to any day. Used by test-season-calendar.mjs and test-season-rows.mjs. */
import fs from 'node:fs';
import * as calendar from '../assets/season-calendar.mjs';
import * as seasons from '../assets/features/seasons.js';
import * as hunts from '../assets/features/season-hunts.js';
import * as quests from '../assets/features/season-quests.js';
const RealDate=Date;
let NOW=RealDate.now();
class TestDate extends RealDate{constructor(...a){a.length?super(...a):super(NOW);}static now(){return NOW;}}
export const clock={
 set(...a){NOW=new RealDate(...a).getTime();globalThis.Date=TestDate;return NOW;},      // local time: set(2026,11,25,10)
 now:()=>NOW,add(days){NOW+=days*864e5;}
};
const html=fs.readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');
const between=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error('ranch3d.html no longer holds: '+(i<0?a:b));return html.slice(i,j);};
const code=between('const SEASONS=[','const VIP_PLANS=')
 +between('/* Every 28 days the row is a fresh one.','/* ---- the end of the week')
 +between('function isoWeekKey(','function dateKey(')+between('function weekKey(','\n')+'\n'
 +'return {SEASONS,PASS_FREE,PASS_GOLD,PASS_STEP,PASS_TIERS,passTier,seasonNow,passSeason,seasonRoll,payPassRows,passClaim,isoWeekKey,weekKey,south:()=>SOUTH,setSouth(on){SOUTH=!!on;}};';
const roster=fs.readFileSync(new URL('../assets/features/horse-roster.js',import.meta.url),'utf8');
const part=(a,b)=>{const i=roster.indexOf(a),j=roster.indexOf(b,i);if(i<0||j<0)throw Error('horse-roster.js no longer holds: '+(i<0?a:b));return roster.slice(i,j);};
const rosterCode=part('const NEW_BREEDS=[','const SEASON_CALL_GEMS')+part(' function seasonHorses(','/* ---- 4. save shape')+'return {seasonHorses,seasonInfo,grantSeasonHorse,tierHorse};';
/* anything the world is asked for: takes every call and every property */
export const anything=()=>{const f=function(){};return new Proxy(f,{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?undefined:k in t&&k!=='name'&&k!=='length'?t[k]:(t[k]=anything()),set:(t,k,v)=>{t[k]=v;return true;},apply:()=>anything(),construct:()=>anything()});};
export const clone=x=>JSON.parse(JSON.stringify(x));
export function newSave(extra){return Object.assign({coins:0,gems:0,keys:0,horses:[{id:1,name:'Bramble',breed:'bay-sporthorse',level:1}],items:{},life:{},stats:{},flags:{},story:{era:2},tokens:{key:'',n:0},inbox:[]},extra);}
/* One visit to the game with a save: the early pass of ranch3d.html, then the packages, then 'boot'. */
export function visit(save,{packages=['seasons','hunts','quests'],vip=false,search=''}={}){
 const HOOKS={},ENS=[],said=[],kinds={},DECOR_CAT={};
 globalThis.location={search};globalThis.document={getElementById:()=>null};
 let stored=JSON.stringify(save);
 const ensure=s=>{for(const f of ENS)f(s);return s;};
 const G={on(n,f){(HOOKS[n]=HOOKS[n]||[]).push(f);return f;},
  run(n,...a){let out;for(const f of HOOKS[n]||[]){const r=f(...a);if(r&&out===undefined)out=r;}return out;}};
 const kind=(k,pay,label)=>{kinds[k]={pay,label:label||(v=>v+' '+k)};};
 for(const [k,f] of [['c','coins'],['g','gems'],['k','keys'],['dust','dust'],['btok','btok'],['sp','sp']])kind(k,(s,v)=>{s[f]=(s[f]||0)+v;});
 kind('tok',(s,v)=>{s.tokens=s.tokens||{key:'',n:0};s.tokens.n+=v;},v=>v+' season tokens');
 kind('p',(s,v)=>{s.pass=s.pass||{pts:0};s.pass.pts+=v;});
 kind('xp',(s,v)=>{s.xpPaid=(s.xpPaid||0)+v;});kind('sxp',(s,v)=>{s.sxpPaid=(s.sxpPaid||0)+1;});kind('items',()=>{});
 const payReward=(s,r)=>{for(const k in r)if(kinds[k]&&r[k])kinds[k].pay(s,r[k],r);};
 const isVIP=s=>vip||((s&&s.vip&&s.vip.until)||0)>Date.now();
 const names=['seasonAt','seasonByNumber','rowAt','rowTier','turnRow','payOldRows','ROW_DAYS'];
 const early=new Function(...names,'G','payReward','isVIP','freshSave',code)(...names.map(n=>calendar[n]),G,payReward,isVIP,()=>JSON.parse(stored));
 const first=JSON.parse(stored),rolled=early.seasonRoll(first);stored=JSON.stringify(first);
 const S={KEY:'starRanchFable_v1',ensure:f=>{ENS.push(f);return f;},fresh:()=>ensure(JSON.parse(stored)),
  sync(f){const s=ensure(JSON.parse(stored));f(s);stored=JSON.stringify(s);},flag(s,n){s.flags=s.flags||{};if(s.flags[n])return false;s.flags[n]=1;return true;}};
 const boards=[],W={things:[],colliders:[],mapMarkers:[],miniMarkers:[],npcList:[],groundH:()=>0,riverZ:()=>9999,riverLevel:()=>-99,streamX:()=>9999,
  addThing(t){W.things.push(t);return t;},addNPC:d=>d,addBoard:b=>boards.push(b),followCamera:{register(){}},box:()=>anything(),tube:()=>anything(),blob:()=>anything(),buildDecorMesh:()=>anything(),avoid:(b,h)=>h,pushOut(){},steer:()=>0};
 const actions={};
 Object.assign(G,{THREE:anything(),scene:anything(),$:()=>null,toast:m=>said.push(String(m)),hidePanels(){},sChime(){},sGem(){},sCoin(){},nameSprite:()=>anything(),save:S,installed:[],
  money:{payReward,rewardLabel:r=>Object.keys(r||{}).filter(k=>kinds[k]&&r[k]).map(k=>kinds[k].label(r[k])).join(' '),refreshWallet(){},isVIP},xp:{addXp3D(){},passAdd(n){S.sync(s=>{s.pass.pts+=n;});}},
  quest:{addDaily(){},addAch(){},questEvt(){},dailyEvt(t,v){G.run('dailyEvt',t,v);}},
  tables:{SEASONS:early.SEASONS,PASS_FREE:early.PASS_FREE,PASS_GOLD:early.PASS_GOLD,REWARD_KINDS:kinds,TACK_SETS:{},DECOR_CAT,GEAR_SLOTS:[],NEIGHBOURS:[['Willowbrook',1.1]],WILD_BREEDS:[{breed:'bay',body:'#000',mane:'#000',base:4}],EVENTS3:[],SUMMON_TIERS:[]},
  horse:{player:{pos:{x:0,z:0},y:0,speed:0,heading:0},rideIdx:()=>0,breedSrc:()=>'season',grantHorse(s,breed,o){const h={id:s.horses.length+1,name:breed,breed,src:o.src};s.horses.push(h);return h;},reloadHorses(){},sourceRule(){},breedLabel:k=>k,genGear:()=>({}),dressSaddle(){},refreshTack(){},makeHorse:()=>({group:anything()}),myHorses:[]},
  world:W,worldPkg:{findClear:(x,z)=>[x,z],WILD_HERDS:[]},anim:null,net:{SOCIAL:false,publishMyBoards(){},sendChat(){}},course:{},
  time:{seasonNow:early.seasonNow,passSeason:early.passSeason,seasonByNumber:n=>calendar.seasonByNumber(n,early.south()),south:early.south,setSouth:early.setSouth,turnRow:early.seasonRoll,payPassRows:early.payPassRows,isoWeekKey:early.isoWeekKey,weekKey:early.weekKey,dateKey:()=>new Date().toDateString()},
  ui:{hud:{stat(){},badge(){}},shopTab(){},eventCard(){},lbTab(){},questTab(d){(G.tabs=G.tabs||{})[d.id]=d;},panel(){},action(n,f){actions[n]=f;},rerender(){},openLB(){},openShop(){},renderLB(){}}});
 const R=G.horse.roster=new Function('G','T','byKey',rosterCode)(G,G.tables,k=>[k,k]);
 kind('seasonHorse',(s,v)=>{R.grantSeasonHorse(s,v);},v=>'🐴 season '+v+' horse');
 G.tables.PASS_FREE[29].seasonHorse='pass';G.tables.PASS_GOLD[19].seasonHorse='deluxe';
 const P={seasons,hunts,quests};
 for(const n of packages)P[n].install(G);
 S.sync(()=>{});
 G.run('boot',S.fresh(),{rolled});
 return {G,said,rolled,actions,boards,claim(i,gold=false){let got=null;S.sync(s=>{got=early.passClaim(s,i,gold);});return got;},
  add(pts){S.sync(s=>{s.pass.pts+=pts;});},pass30s(){const s=S.fresh();G.run('interval30',s,Date.now());stored=JSON.stringify(s);},
  sync:S.sync,get save(){return JSON.parse(stored);}};
}
