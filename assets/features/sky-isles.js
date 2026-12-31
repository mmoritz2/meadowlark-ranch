/* Feature package 'sky-isles': three islands above the clouds. This file holds the ways up and down, what is remembered and what is
   given; the islands themselves are in assets/sky-isles/ and are only fetched when somebody comes near a warm wind. */
import * as K from '../sky-isles/plan.mjs?v=sky-flights-1';
export const id='sky-isles';
export function install(G){
 const S=G.save,W=G.world,P=G.horse?.player,T=G.THREE;if(!P||!W||!T)return;
 let sky=null,coming=null,failed=0,art=null,making=null,card=null,busy=false,seconds=0,slow=0,near=null,nearD=1e9,clear=0,below=null,age=0,high=false,ride=null,basket=null,told=0,clock=null,bands=null,rise=0,nine=null,letter=false;
 const kept=()=>K.clean(S.fresh()?.skyIsles),write=fn=>{let r=null;S.sync(s=>{const k=K.clean(s.skyIsles);if(fn(k,s)===false)return;s.skyIsles=k;r=k;});return r;};
 const [X,,Z]=K.OFFSET,local=()=>({x:P.pos.x-X,z:P.pos.z-Z}),winged=()=>{const h=G.horse.ridden?.();return !!(h?.wings||h?.dragon||G.horse.RIG?.()?.profile?.nativeDragon);},calm=()=>!!(S.fresh()?.a11y?.motion)||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const night=()=>{const t=G.time?.dayT?.()??.5;return t<.13||t>.87;},pause=ms=>new Promise(r=>setTimeout(r,ms));
 const taken=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.photoStudio?.on||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.worldPkg?.vehicle?.()||G.oldMine?.mine?.on||G.airSchool?.active?.());

 /* ---- fetched when needed ---- */
 const load=()=>sky?Promise.resolve(sky):coming||=Promise.all([import('../sky-isles/world.js?v=quick-change-1'),import('../sky-isles/nine.js?v=sky-flights-1'),wind()]).then(async([m,n])=>{const s=await m.createSky({G,onIn,onOut});nine=n.createNine({G,sky:s,feel:s.feel,kept});return sky=s;}).catch(e=>{console.warn('sky islands',e);failed++;return null;}).finally(()=>{coming=null;});
 const wind=()=>art?Promise.resolve(art):making||=Promise.all([import('../air-school-art.mjs?v=sky-flights-1'),import('../shadow-clock/card.js?v=old-mine-1'),import('../sky-isles/wind.js?v=sky-flights-1')]).then(([m,c,b])=>{card||=c.createCard({G,onAct:act});art=m.createAirArt(G,{calm:calm(),ground:W.groundH,surface:W.groundH});art.setRings([]);art.setLifts(K.WINDS.map(w=>({x:w.x,z:w.z,r:K.WIND_R,h:66,power:9,y:W.groundH(w.x,w.z)})));bands=b.createWindBands(T,G);G.scene.add(bands.mesh);return art;}).catch(e=>{console.warn('warm wind',e);failed++;return null;}).finally(()=>{making=null;});

 /* ---- through the clouds: mist closes, the place changes, mist opens again when everything runs ---- */
 async function through(label,small,fn){if(busy)return false;busy=true;const misty=G.travelMist?.cover?.(label,night(),{small,ready:()=>!busy,most:9000});if(misty)await pause(230);try{await fn();}catch(e){console.warn('sky islands',e);}busy=false;return true;}
 function up(w){if(busy||sky?.on)return;const I=K.isle(w.to);return through('Above the clouds','Up and up',async()=>{const s=await load();if(!s){P.flyAlt=Math.min(P.flyAlt,30);P.y=Math.min(P.y,30);return;}
   s.put(w.x,3,w.z,Math.atan2(I.x-w.x,I.z-w.z));P.flyAlt=9;rise=I.base+13;P.speed=Math.max(6,Math.min(9,P.speed));age=0;high=false;});}
 /** straight to a place on an island, for the flying school: from the valley up through the mist, up here only a short veil */
 async function visit(p){if(busy||ride||swap)return false;const on=!!sky?.on,from={x:P.pos.x,z:P.pos.z};let there=false;if(P.onFoot)G.onFoot?.mount?.();await through('Above the clouds',on?'':'Up and up',async()=>{const s=await load();if(!s)return;if(!on)below=from;rise=0;high=false;age=0;s.put(p.x,null,p.z,p.heading);there=true;});return there;}
 /** down through the clouds to the same place of the valley; where the valley is still closed, to the wind one came by */
 function down(){if(busy||!sky?.on)return;return through('Back to the valley','Down and down',()=>{const p=local(),r=Math.hypot(p.x,p.z);if(r>440){p.x*=440/r;p.z*=440/r;}const shut=G.worldPkg?.lockedRegionsAt?.(p.x,p.z)?.length;if(shut){const w=K.nearestWind(p.x,p.z);p.x=w.x+12;p.z=w.z;}
   P.pos.set(p.x,0,p.z);P.y=P.flyAlt=K.FALL_TO;P.flyAlt-=9;P.vy=0;if(!P.flying){P.flyAlt=P.y=0;}G.followCam?.reset?.();sky.tick(1/60);});}
 function onIn(){clear=0;nine?.look();below??={x:K.nearestWind(...Object.values(local())).x,z:K.nearestWind(...Object.values(local())).z};if(art)art.group.visible=bands.mesh.visible=false;write(k=>{k.up=Math.min(999,k.up+1);});G.run('skyIsles',{up:true});}
 function onOut(){below=null;nine?.rest();G.weather?.hold?.('clear',40);late=false;clockHome();}

 /* ---- the balloon: for everybody, with wings or without ---- */
 function moor(){if(basket)return basket;const g=W.sceneryArt.balloon(['#4f86a8','#f3ead6']),b=new T.Mesh(new T.SphereGeometry(.16,12,8),new T.MeshStandardMaterial({color:0xffc779,emissive:0xff891d,emissiveIntensity:1.2,transparent:true,opacity:.8}));b.scale.y=2.7;b.position.set(0,4.3,0);g.add(b);g.name='Sky balloon';g.userData.sky=true;const alone=()=>{};g.traverse(o=>{if(o.isMesh||o.isLine)o.onBeforeRender=alone;});   // kept out of the valley's nets, see world.js
  g.visible=false;G.scene.add(g);W.followCamera?.register?.(g);return basket={g,burner:b,at:null};}
 function stand(x,z,key){const b=moor();if(b.at!==key){b.at=key;b.g.position.set(x,W.groundH(x,z),z);b.g.rotation.set(0,.6,0);}b.g.visible=true;}
 function board(go){if(ride||busy||taken()||G.run('travelGate','balloon'))return;const g=moor().g;if(P.onFoot)G.onFoot?.mount?.();ride={t:0,go,x:g.position.x,z:g.position.z,y:g.position.y,h:P.heading};P.speed=0;P.flying=false;P.y=0;load();G.sChime?.();}
 function carry(dt){const r=ride,g=basket.g;r.t+=dt;const u=r.t/6.5,y=r.y+34*u*u*(u<1?1:0)+(u>=1?34:0);g.position.set(r.x+Math.sin(r.t*.6)*.5*u,y,r.z);g.rotation.y+=dt*.05;basket.burner.material.emissiveIntensity=.6+.9*Math.abs(Math.sin(r.t*9));P.pos.set(g.position.x,0,g.position.z);P.speed=0;P.mesh.position.set(g.position.x,y+.2,g.position.z);P.mesh.rotation.x=0;
  if(u>=.86&&!r.over){r.over=true;through(r.go==='up'?'Above the clouds':'Back to the valley',r.go==='up'?'Up and up':'Down and down',async()=>{const s=await load();const L=K.LANDING,I=K.isle(L.isle);ride=null;basket.at=null;if(!s){const w=near||K.WINDS[0];P.pos.set(w.balloon[0]+4.5,0,w.balloon[1]+2);return;}
    if(r.go==='up'){below={x:r.x,z:r.z};s.put(I.x+L.out[0],null,I.z+L.out[1],L.turn);stand(X+I.x+L.x,Z+I.z+L.z,'sky');}else{const w=K.nearestWind(below?.x??-97,below?.z??42);P.pos.set(w.balloon[0]+4.5,0,w.balloon[1]+2);P.heading=0;P.y=0;P.speed=0;G.followCam?.reset?.();s.tick(1/60);stand(...w.balloon,w.id);}});}}
 G.on('camera',c=>{if(!ride)return false;const r=ride,y=basket.g.position.y,a=r.h+.5;c.camLook.lerp(new T.Vector3(basket.g.position.x,y+2.4,basket.g.position.z),1-Math.exp(-6*c.dt));G.camera.position.lerp(new T.Vector3(r.x-Math.sin(a)*17,y+4.5,r.z-Math.cos(a)*17),1-Math.exp(-3*c.dt));G.camera.lookAt(c.camLook);return true;});
 G.on('tick',dt=>{if(ride)carry(Math.min(dt||0,.1));});

 /* ---- what can be asked ---- */
 function act(op){if(op==='sky-balloon')board('up');else if(op==='sky-mare')join();else if(op==='sky-ride')mount();}
 /* ---- the nine feathers, and whose they are ---- */
 const note=(f,sec,v,late=0)=>G.beep?.(f,f*1.002,sec,'triangle',v,late);
 function pick(o){const k=write(r=>{if(r.feathers[o.f.id])return false;r.feathers[o.f.id]=1;});if(!k)return;const n=K.found(k);nine.look();[587.33,739.99,880,1174.66].slice(0,2+Math.ceil(n/3)-1).forEach((f,i)=>note(f*(1+(n-1)*.03),1.1,.04,i*.12));G.horse.burst?.(X+o.x,sky.state.abs+1.2,Z+o.z,'star',14);
  G.toast?.((n<9?'Feather '+n+' of 9. ':'The ninth feather! ')+o.f.say+(n===9?' Now back to Cirrus.':''));G.run('skyIsles',{feather:o.f.id,n});}
 const row=()=>G.tables.BREEDS3.find(b=>b[0]===K.MARE.key),face=()=>G.ui?.k?.thumb?.(K.MARE.key,{size:158,alt:''})||'';
 W.addThing?.({kind:'cirrus',id:'cirrus',x:X+K.isle(K.MARE.isle).x+K.MARE.x,z:Z+K.isle(K.MARE.isle).z+K.MARE.z,g:null,reach:5.5,first:()=>!!nine?.ent,label:()=>sky?.on&&nine?.ent?.parts.group.visible&&!P.flying&&!card?.on&&!kept().mare?(K.found(kept())===9?'Give Cirrus her feathers (E)':'Say hello to Cirrus (E)'):'',use:()=>{const m=nine.ent?.rig?.heroMotion;if(m?.supportsAction?.('nuzzle'))m.startAction('nuzzle');G.petVoice?.('horse');wind().then(()=>{const w=K.meeting(kept());card?.show({pic:face(),title:w.title,lines:w.lines,small:w.small,buttons:w.done?[['sky-mare','Come home with me'],['on','Not yet']]:[['on',K.found(kept())?'I will find them':'I will look for them']]});});}});
 let mine=null;
 function join(){let h=null;write((k,s)=>{if(k.mare||K.found(k)<9)return false;h=G.horse.grantHorse(s,K.MARE.key,{name:'Cirrus',noName:true,src:'exclusive',bond:45,extra:{exclusive:'You brought her nine feathers back to the islands above the clouds',sex:'f'}});if(!h)return false;k.mare=1;G.money?.payReward?.(s,K.MARE.gift);});if(!h)return;mine=h.id;G.horse.reloadHorses?.();G.money?.refreshWallet?.();
  G.horse.burst?.(nine.spot.x,nine.spot.y+1.4,nine.spot.z,'heart',18);[523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>note(f,1.4,.035,i*.15));G.run('skyIsles',{mare:true,id:h.id});
  card.show({pic:face(),title:'Cirrus belongs to your ranch now',lines:['She opens both wings, and the whole meadow bends in the wind.','Up here she is at home, and she will show you every cloud.'],small:'+'+K.MARE.gift.c+' coins · +'+K.MARE.gift.g+' gems',buttons:[['sky-ride','Ride her now'],['on','Later']]});}
 /* The horse one came on stays under the saddle until Cirrus is really there; only then does the mare on the meadow make room for her. */
 let swap=null;
 function mount(){const at=S.fresh().horses.findIndex(h=>h.id===mine),box=document.getElementById('horseSel');if(at<0||!box?.onchange)return;if(P.onFoot)G.onFoot?.mount?.();swap={skin:G.horse.RIG?.()?.skin,t:0};box.value=String(at);box.onchange();}
 function swapped(dt){const r=G.horse.RIG?.(),e=nine.ent;swap.t+=dt;P.speed=0;if(swap.t<12&&!(r?.ready&&r.skin!==swap.skin))return;swap=null;if(e&&!P.flying){P.pos.set(e.pos.x,0,e.pos.z);P.heading=e.heading;G.followCam?.reset?.();}nine.away();}
 for(const w of K.WINDS){
  W.addThing?.({kind:'warmwind',id:'wind_'+w.id,x:w.x,z:w.z,g:null,reach:7,label:()=>sky?.on||P.flying||taken()?'':winged()?'Let the warm wind lift you (E)':'A warm wind (E)',use:()=>{if(winged()){if(P.onFoot)return G.toast?.('Get on your horse, and the wind will carry you both.');G.horse.setFlying(true);load();}else ask(w);}});
  W.addThing?.({kind:'skyballoon',id:'balloon_'+w.id,x:w.balloon[0],z:w.balloon[1],g:null,reach:5,label:()=>ride||sky?.on||P.flying||taken()?'':'Fly above the clouds with the balloon (E)',use:()=>board('up')});}
 async function ask(w){await wind();card?.show({title:'A warm wind',lines:['It rises out of the grass and does not stop at the clouds. Leaves and birds go round and round in it, up and up.','It carries wings. For everybody else there is the balloon.'],buttons:[['sky-balloon','Take the balloon'],['on','Not now']]});}
 {const L=K.LANDING,I=K.isle(L.isle);W.addThing?.({kind:'skyballoon',id:'balloon_sky',x:X+I.x+L.x,z:Z+I.z+L.z,g:null,reach:5,label:()=>ride||!sky?.on||P.flying?'':'Fly home with the balloon (E)',use:()=>board('down')});}

 /* ---- on Evening Island the sun never quite goes down: the day waits for whoever comes near, and goes on where it was ---- */
 const LATE=.812;let late=false;
 function evening(dt){const I=K.isle('evening'),p=local(),d=Math.hypot(p.x-I.x,p.z-I.z)-I.r,t=G.time?.dayT?.();if(t===undefined)return;
  if(d<34||late){clock??={home:t};let e=LATE-t;if(e<-.5)e+=1;if(e>.5)e-=1;const v=Math.sign(e)*Math.min(Math.abs(e),dt*Math.min(.16,.02+Math.abs(e)*.5));G.time.setDay((t+v+1)%1);}
  else if(clock&&d>46){let e=clock.home-t;if(e<-.5)e+=1;if(e>.5)e-=1;if(Math.abs(e)<.004){clock=null;return;}G.time.setDay((t+Math.sign(e)*Math.min(Math.abs(e),dt*Math.min(.16,.02+Math.abs(e)*.5))+1)%1);}}
 function clockHome(){if(clock){G.time?.setDay?.(clock.home);clock=null;}}

 /* ---- every moment ---- */
 G.on('lighting',(dt,t)=>{dt=Math.min(dt||0,.1);if(!(dt>0))return;seconds+=dt;if(sky)sky.tick(dt);
  if(sky?.on){age+=dt;clear-=dt;
   // still carried by the wind for a while, up to the height of the island
   if(rise&&!busy){if(!P.flying||(P.climbInput||0)<0||sky.state.isle||P.flyAlt>=rise)rise=0;else P.flyAlt=Math.min(rise,P.flyAlt+Math.min(11,4+age*3)*dt);}
   if(clear<=0){clear=25;G.weather?.hold?.('clear',60);}
   const h=sky.state.abs;if(h>K.THROUGH+7)high=true;if(!busy&&!ride&&P.flying&&high&&h<K.THROUGH&&!sky.state.isle&&!G.airSchool?.active?.())down();
   if(nine){nine.tick(dt,!!G.small);if(!busy&&!ride){const o=nine.reach(P.pos.x-X,h+1.2,P.pos.z-Z,K.REACH);if(o)pick(o);}if(swap)swapped(dt);else if(nine.ent&&kept().mare&&!card?.on&&Math.hypot(P.pos.x-nine.spot.x,P.pos.z-nine.spot.z)>45)nine.away();}
   evening(dt);slow-=dt;if(slow<=0){slow=.4;const L=K.LANDING,I=K.isle(L.isle);if(!ride)stand(X+I.x+L.x,Z+I.z+L.z,'sky');const q=sky.state.isle;if(q&&!q.I.islet&&!P.flying&&!kept().seen[q.I.id])first(q.I);}return;}
  slow-=dt;if(slow<=0){slow=.4;near=K.nearestWind(P.pos.x,P.pos.z);nearD=Math.hypot(P.pos.x-near.x,P.pos.z-near.z);if(!document.hidden&&!document.getElementById('load')&&failed<4){if(nearD<400&&!art)wind();if(nearD<(winged()?120:46)&&!sky&&!taken())load();}
   if(art)art.group.visible=nearD<150,bands.mesh.visible=nearD<420;if(!ride){if(nearD<170)stand(...near.balloon,near.id);else if(basket)basket.g.visible=false;}
   if(nearD<60&&winged()&&!told&&!taken()){told=1;if(!kept().up)G.toast?.(P.flying?'A warm wind! Fly into it and let it carry you.':'Leaves are flying straight up over there. A warm wind!');}}
  if(art?.group.visible)art.update(dt,t??seconds,{});if(bands?.mesh.visible)bands.tick(seconds);
  if(near&&P.flying&&nearD<30&&!busy&&!taken()){const x=P.pos.x-near.x,z=P.pos.z-near.z,l=K.lift(x,z,P.y);if(l>0&&!P.landing){if((P.climbInput||0)>=0)P.flyAlt=Math.min(K.WIND_TOP,(P.flyAlt||0)+l*dt);if(Math.abs(P.speed)<7){const k=1-Math.exp(-dt*.5);P.pos.x-=x*k;P.pos.z-=z*k;}if(P.y>K.WAY_UP)up(near);}}});
 function first(I){write(k=>{k.seen[I.id]=1;});G.sChime?.();}
 const inWind=()=>near&&P.flying&&Math.hypot(P.pos.x-near.x,P.pos.z-near.z)<K.WIND_R+3;

 {const css=document.createElement('style');css.append('#scCard .scStone .mk-thumb{width:100%!important;height:100%!important;min-width:0!important;min-height:0!important}body.in-sky :is(#mini,#seNorth,#seWay,#rushQuick,#ftWay){display:none!important}');document.head.append(css);}

 /* ---- a letter, once somebody knows the valley ---- */
 function post(){const s=S.fresh();if(!s||letter)return;if((s.inbox||[]).some(q=>q.id===K.LETTER.id)){letter=true;return;}if(kept().up||s.story?.era===2&&(s.story.idx||0)<3||(s.horses||[]).filter(h=>!h.foal&&!h.egg).length<2)return;letter=true;S.sync(q=>{G.inbox?.push(q,{id:K.LETTER.id,from:K.LETTER.from,title:K.LETTER.title,body:K.LETTER.body});});G.toast?.('A letter from Wick is in your inbox.');}
 G.on('interval30',post);G.on('boot',()=>setTimeout(post,15500));
 G.quest?.addAch?.({id:'cirrus',icon:'🐴',label:'Mares’ tails',desc:'Find the nine feathers above the clouds',v:s=>K.found(K.clean(s.skyIsles)),goal:9,r:{g:8,c:700}});

 /* ---- a ring of light in the grass of the High Meadow: here the flights above the clouds begin ---- */
 const RING={x:54,z:137,yaw:.9,r:2.5},flown=s=>Object.keys(s.airSchool?.best||{}).filter(k=>/^sky/.test(k)).length;let ring=null,asked=0;
 async function hang(){if(ring||asked)return;asked=1;try{const m=await import('../air-school-art.mjs?v=sky-flights-1'),y=sky.floor(X+RING.x,Z+RING.z);ring=m.createAirArt(G,{calm:calm(),ground:W.groundH,surface:W.groundH,gold:true});ring.setRings([{x:X+RING.x,y:y+RING.r+.35,z:Z+RING.z,yaw:RING.yaw,r:RING.r}]);}catch(e){console.warn('sky ring',e);}}
 W.addThing?.({kind:'skyring',id:'skyring',x:X+RING.x,z:Z+RING.z,g:null,reach:5,label:()=>!sky?.on||P.flying||ride||taken()?'':'The flights above the clouds (E)',use:()=>{if(!winged())return G.toast?.('Come back on a horse with wings, and you can fly from island to island.');G.airSchool?.open?.('sky');}});
 G.on('tick',(dt,t)=>{if(!sky?.on){if(ring)ring.group.visible=false;return;}if(!ring)return void hang();const busyAir=!!G.airSchool?.active?.();ring.group.visible=!busyAir;if(!busyAir)ring.update(Math.min(dt||0,.1),t??seconds,{});});
 G.quest?.addAch?.({id:'cloudrings',icon:'☁️',label:'From island to island',desc:'Fly all six flights above the clouds',v:s=>flown(s),goal:6,r:{g:6,c:600}});

 /* ---- on the maps, for the others, and for everything that must not happen up there ---- */
 for(const w of K.WINDS){W.mapMarkers?.push({x:w.x,z:w.z,glyph:'🎈',label:w.name,kind:'warmwind'});}
 const gate=kind=>{if(!sky?.on&&!ride&&!busy||kind==='flight')return;G.toast?.('First fly back down to the valley.');return true;};G.on('activityGate',gate);G.on('courseGate',()=>gate('course'));G.on('travelGate',()=>busy||ride?true:undefined);
 G.on('ride',r=>{if(ride||swap||busy&&!sky?.on){r.target=0;r.noJump=true;}});
 G.on('netPos',p=>{if(!sky?.on)return;const q=local();p.x=+q.x.toFixed(1);p.z=+q.z.toFixed(1);});
 G.on('state',o=>{if(sky?.on)o.skyIsles={isle:sky.state.isle?.I.id||null,abs:+sky.state.abs.toFixed(1)};});
 S.ensure?.(s=>{if(s.skyIsles!==undefined)s.skyIsles=K.clean(s.skyIsles);});
 G.skyIsles={load,wind,K,kept,up,down,board,visit,/** the last sun for the long glide, wherever it begins */late(on){late=!!on;},ceiling:()=>sky?.on?sky.ceiling():inWind()?K.WIND_TOP:42,
  /** whoever comes along without wings waits in the valley */get below(){return sky?.on||ride?below:null;},get on(){return !!sky?.on;},get busy(){return busy||!!ride;},get sky(){return sky;},get ride(){return ride;},get near(){return near;},get nine(){return nine;},get card(){return card;},pick,join,post,get art(){return art;}};
}
