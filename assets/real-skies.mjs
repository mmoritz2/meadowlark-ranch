/* The sky over the valley is a photograph: one for the fair day, one for the low sun, one for the afterglow, one for rain and one
   for the storm, and another set of them every day. Two hang there at most, one fading into the next; the drawn sky of
   pastoral-sky.js stays underneath for the night, for the first seconds and wherever a picture cannot be had. Display only:
   the light of the land comes from elsewhere. */
import {SKIES,pickSky,presence,brightness,stretch,skyFile,dateNumber,sideOf,height} from './sky-days.mjs?v=1';
import {beforeDrawn} from './pictures-ahead.mjs?v=mill-run-1';
export const FADE=Object.freeze({first:1.2,hour:9,weather:6,jump:.35,ahead:.05,keep:3});
export function loadSky(THREE,{small=false,base=new URL('./textures/',import.meta.url)}={}){return async key=>{
 const url=new URL(skyFile(key,small),base).href;let image,flip=false;
 try{const r=await fetch(url);if(!r.ok)throw Error('Sky picture '+r.status);const file=await r.blob();image=await createImageBitmap(file,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});image.file=file;}
 catch(e){if(/^Sky picture/.test(e?.message))throw e;image=await new THREE.ImageLoader().loadAsync(url);flip=true;} // older Safari lacks these options
 const t=new THREE.Texture(image);t.flipY=flip;t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.name='Sky | '+key;t.needsUpdate=true;
 if(image.close)t.addEventListener('dispose',()=>image.close());return t;
};}
/** clock: the hour of the game 0..1. load: key → texture. show: brings a texture to the graphics card before it is drawn. */
export function createRealSkies({material,load,clock,day=dateNumber(),show=beforeDrawn,strength=1,warn=console.warn}){
 const U=material.uniforms,here=new Map(),before=material.onBeforeRender;let last=null,was=null,days=day,a='',b='',k=0,pace=FADE.first,wish=strength,weight=0,turned=0,disposed=false,wrong=false;
 const ask=key=>{let e=here.get(key);if(e?.failed&&turned-e.lost>3600){here.delete(key);e=null;}if(!e){e={key,texture:null,failed:false,used:0};here.set(key,e);e.ready=Promise.resolve(load(key)).then(t=>Promise.resolve(show(t)).then(()=>{if(disposed||here.get(key)!==e){t.dispose();return null;}e.texture=t;return t;})).catch(error=>{e.failed=true;e.lost=turned;warn('Sky picture could not load',key,error);return null;});}e.used=turned;return e;};
 const place=(slot,key,elev)=>{const s=SKIES[key],h=U['photo'+slot+'How'].value;h.set(stretch(s.sun,elev,s.least),1-(s.veil||0));};
 const low=key=>SKIES[key].low,fair=key=>SKIES[key].kind==='fair'?1:0,lerp=(x,y,m)=>x+(y-x)*m;
 function tidy(){if(here.size<=FADE.keep)return;for(const [key,e]of [...here].sort((x,y)=>x[1].used-y[1].used)){if(here.size<=FADE.keep)break;if(key===a||key===b||key===next)continue;here.delete(key);e.texture?.dispose();}}
 let next='';
 function tick(){
  if(disposed)return;const t=U.time.value;if(t===last)return;const dt=last===null?0:Math.max(0,Math.min(.25,t-last));last=t;turned++;
  const hour=clock(),jump=was!==null&&Math.min(Math.abs(hour-was),1-Math.abs(hour-was))>.01;if(was!==null&&was-hour>.5)days++;was=hour;
  const elev=height(hour),grey=U.rain.value,dark=U.dark.value,bow=U.bow.value,want=pickSky({elev,grey,dark,bow,day:days,now:b||a});
  // the one that comes after this one is fetched half a minute early
  next=pickSky({elev:height((hour+FADE.ahead)%1),grey,dark,bow,day:days+(hour+FADE.ahead>=1?1:0),now:want});
  const there=presence(elev);if(there>0||presence(height((hour+FADE.ahead)%1))>0){const e=ask(want);if(e.texture&&next!==want)ask(next);}
  if(b){k=Math.min(1,k+dt/pace);if(k>=1){a=b;b='';k=0;U.photoA.value=U.photoB.value;}}
  else if(want!==a&&here.get(want)?.texture){const e=here.get(want);if(!a||weight<.01||jump||wrong){a=want;U.photoA.value=e.texture;}else{b=want;k=0;U.photoB.value=e.texture;pace=SKIES[want].kind==='grey'||SKIES[want].kind==='storm'||SKIES[a].kind==='grey'||SKIES[a].kind==='storm'?FADE.weather:FADE.hour;}}
  if(jump&&b){a=b;b='';k=0;U.photoA.value=U.photoB.value;}
  if(jump||here.get(want)?.failed)wrong=true;else if(a===want||b)wrong=false;
  const aim=a&&!wrong?wish*there:0; // after a leap in time no noon clouds in the dusk while the right ones are on their way
  weight+=(aim-weight)*(1-Math.exp(-dt/(jump?FADE.jump:FADE.first)));if(Math.abs(aim-weight)<.002)weight=aim;
  if(a)place('A',a,elev);if(b)place('B',b,elev);
  U.photoHere.value=weight;U.photoMix.value=b?k*k*(3-2*k):0;const m=U.photoMix.value,g=U.photoGain.value=brightness(elev);if(a){const p=low(a),q=low(b||a),c=U.photoLow.value.setRGB(lerp(p[0],q[0],m)*g,lerp(p[1],q[1],m)*g,lerp(p[2],q[2],m)*g),l=(c.r*.2126+c.g*.7152+c.b*.0722)*.8,r=grey*.82;c.setRGB(lerp(c.r,l,r),lerp(c.g,l,r),lerp(c.b,l,r)).multiplyScalar(1-.10*dark);const f=lerp(fair(a),fair(b||a),m);U.photoEdge.value.set(lerp(-.002,.015,f),lerp(.035,.09,f));}const s=U.sunPosition.value;U.photoTurn.value.x=Math.atan2(s.z,s.x)/(Math.PI*2);if(weight<.01||U.photoTurn.value.y===0)U.photoTurn.value.y=sideOf(days); // turned over at night only
  tidy();
 }
 material.onBeforeRender=(...args)=>{before?.(...args);tick();};
 return {tick,ask,stats:()=>({weight,shown:a,coming:b,mix:k,next,day:days,held:[...here.keys()]}),
  setStrength(v){if(!Number.isFinite(v)||v<0||v>1)throw Error('Strength must be between 0 and 1');wish=v;},
  /** for pictures and tests: another day of the fourteen, and everything at once as it will be */
  setDay(n){days=n;},
  async settle(){const elev=height(clock()),want=pickSky({elev,grey:U.rain.value,dark:U.dark.value,bow:U.bow.value,day:days}),e=ask(want);await e.ready;if(!e.texture)return false;a=want;b='';k=0;wrong=false;U.photoA.value=e.texture;weight=wish*presence(elev);U.photoTurn.value.y=sideOf(days);last=null;was=clock();tick();return true;},
  dispose(){disposed=true;material.onBeforeRender=before;U.photoHere.value=0;for(const e of here.values())e.texture?.dispose();here.clear();}};
}
/** the first picture is waited for (the loading picture goes when it is there) */
export async function hangRealSkies({THREE,material,clock,small=false}){const s=createRealSkies({material,clock,load:loadSky(THREE,{small})}),U=material.uniforms;
 const e=s.ask(pickSky({elev:height(clock()),grey:U.rain.value,dark:U.dark.value,bow:U.bow.value,day:s.stats().day}));await e.ready;return s;}
