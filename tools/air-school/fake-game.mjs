/* A small stand-in for the game, so that the real flying school can be flown without a browser: the same hooks in the
 * same order, the game's own flight arithmetic, the measured land, the real three.js without a screen. */
import {ground,floor,wet} from './land.mjs';
export async function fakeGame({dt=1/60,horse={id:1,wings:true},speedStat=5,agilityStat=5,maxFlight=13,dragon=false,base=0}={}){
 const el=()=>{const e={style:{},dataset:{},classList:{s:new Set,add(...a){a.forEach(x=>this.s.add(x));},remove(...a){a.forEach(x=>this.s.delete(x));},toggle(x,on){on??!this.s.has(x)?this.s.add(x):this.s.delete(x);},contains(x){return this.s.has(x);}},children:[],hidden:false,on:{},setAttribute(){},appendChild(c){this.children.push(c);return c;},addEventListener(n,f){(this.on[n]=this.on[n]||[]).push(f);},querySelector(){return el();},querySelectorAll:()=>[],getContext:()=>new Proxy({},{get:(t,k)=>k in t?t[k]:(k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}),set:(t,k,v)=>(t[k]=v,true)}),remove(){},focus(){},click(){let stop=false;for(const f of this.on.click||[]){f({stopImmediatePropagation(){stop=true;},preventDefault(){}});if(stop)return;}this.onclick?.();}};e.firstChild=e;return e;};
 globalThis.document??={createElement:el,getElementById:()=>null,head:el(),body:el(),addEventListener(){}};globalThis.matchMedia??=()=>({matches:false});globalThis.MutationObserver??=class{observe(){}};globalThis.innerWidth??=1280;globalThis.innerHeight??=720;
 const THREE=await import('../../assets/vendor/three/build/three.module.js'),scene=new THREE.Scene(),sun=new THREE.DirectionalLight(0xfff0dd,3),hemi=new THREE.HemisphereLight(0xbfd4ee,0x7f7a5e,1.2);sun.position.set(40,60,20);scene.add(sun,sun.target,hemi);scene.fog=new THREE.FogExp2(0xbcd,.00125);
 const camera=new THREE.PerspectiveCamera(55,16/9,.1,900),hooks={},P={pos:new THREE.Vector3(),heading:0,speed:0,y:0,vy:0,flyAlt:0,flying:false,landing:false,turnSm:0,climbInput:0,stam:1},keys={wings:false,down:false,turn:0,back:false},toasts=[],fly=el();let blocked=false,save={horses:[horse],airSchool:undefined},ensures=[],coins=0;
 const run=(n,...a)=>{for(const f of hooks[n]||[]){const r=f(...a);if(r)return r;}},setFlying=on=>{if(on&&run('activityGate','flight'))return;const was=P.flying;if(!on&&P.flying&&dragon&&P.y>.08){P.landing=true;P.flyAlt=0;return;}P.flying=!!on;P.landing=false;if(on)P.flyAlt=was?Math.max(P.y,.5):Math.max(P.y,6);};fly.onclick=()=>setFlying(P.landing||!P.flying);
 const G={THREE,scene,camera,renderer:{domElement:{clientHeight:720}},$:id=>id==='flyBtn'?fly:null,toast:t=>toasts.push(t),hidePanels(){},beep(){},sChime(){},
  save:{fresh:()=>{ensures.forEach(f=>f(save));return save;},sync(f){ensures.forEach(g=>g(save));f(save);return save;},ensure:f=>ensures.push(f)},money:{payReward(s,r){coins+=r.c||0;},refreshWallet(){}},
  tables:{},ranchSys:null,horse:{player:P,ridden:()=>horse},input:{blocked:()=>blocked},riding:{releaseAll(){}},cam:{isFree:()=>false},ui:{action(){},panel(){},open(){}},course:{get:()=>null,drillActive:()=>false},
  world:{groundH:(x,z)=>ground(x,z)+base,terrainH:(x,z)=>ground(x,z)+base,riverZ:x=>120+45*Math.sin(.012*x),riverLevel:x=>wet(x,120+45*Math.sin(.012*x))?floor(x,120+45*Math.sin(.012*x))+base:-99,solidWorld:null,loonLake:{waterAt:(x,z)=>wet(x,z)&&x>10&&x<70&&z>-10&&z<40?{surface:floor(x,z)+base,depth:floor(x,z)-ground(x,z)}:null}},
  on:(n,f)=>(hooks[n]=hooks[n]||[]).push(f),run};
 let t=0;const fake={G,P,keys,save:()=>save,hooks,toasts,run,fly,get coins(){return coins;},get time(){return t;},set horse(h){horse=h;},setBlocked:b=>blocked=b,
  step(d=dt){
   t+=d;const R={target:P.flying?0:0,spMul:1,acMul:1,agMul:1,jpMul:1,jumpMul:1,noJump:false,fwd:false,back:keys.back,gallop:false,HS:{speed:speedStat,agility:agilityStat},PM:{},jump:!!keys.wings,drain:1,regen:1};
   P.turnSm=keys.turn;run('ride',R,d);
   const accel=R.target>P.speed?1.7*R.acMul:2.8;P.speed+=(Math.min(R.target,P.flying?maxFlight:12)-P.speed)*(1-Math.exp(-d*accel));
   const yaw=P.turnSm*(1.7+Math.min(1.5,Math.abs(P.speed)*.1))*R.agMul,n=Math.max(1,Math.ceil(Math.abs(P.speed)*d/.3)),q=d/n;for(let i=0;i<n;i++){P.heading+=q*yaw;P.pos.x+=Math.sin(P.heading)*P.speed*q;P.pos.z+=Math.cos(P.heading)*P.speed*q;}
   if(P.flying){const climb=P.landing?-1:(keys.wings?1:0)-(keys.down?1:0);P.climbInput=climb;P.flyAlt=P.landing?0:Math.max(0,Math.min(G.skyIsles?.ceiling?.()??42,P.flyAlt+climb*16*d));let s=(P.flyAlt-P.y)*(dragon?1-Math.exp(-d*2.4):Math.min(1,d*2.4));if(dragon)s=Math.max(-5*d,Math.min(7*d,s));P.y+=s;
    if(P.flyAlt<.35&&P.y<(dragon?.08:.5)){P.flying=false;P.landing=false;P.y=0;P.vy=0;}}
   else if(keys.wings&&!R.noJump&&horse.wings)setFlying(true);
   camera.position.set(P.pos.x-Math.sin(P.heading)*7,G.world.groundH(P.pos.x,P.pos.z)+P.y+3,P.pos.z-Math.cos(P.heading)*7);camera.lookAt(P.pos.x,G.world.groundH(P.pos.x,P.pos.z)+P.y+1.5,P.pos.z);camera.updateMatrixWorld();
   run('tick',d,t);
  }};
 return fake;
}
