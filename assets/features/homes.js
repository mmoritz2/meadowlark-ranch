/* Feature package 'homes': the five ranches besides Meadowlark (assets/homes/plan.mjs). They stand in the world
   from the first day. Each is put together, a slice at a time, when somebody comes near it or lives there; far away it rests unseen.
   Buying and moving in: features/ranch.js. */
import * as K from '../homes/plan.mjs?v=3';
import {picture} from '../homes/page.js?v=3';
import {inSteps} from '../in-steps.mjs?v=1';
export const id='homes';
const NEAR=330,REST=460;
export function install(G){
 const W=G.world,S=G.save,T=G.THREE,P=G.horse?.player;if(!W?.ranchBuilderArt||!P)return;
 const homes={},soft=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};let parts=W.meadow?.X||null,failed=0,slow=0,bare=false;
 /* ---- the apple trees: the woodland draws them with the other orchard trees (assets/world-photoscans.js) ---- */
 const trees=new T.Group();trees.name='Homes | apple trees';
 K.APPLE_TREES.forEach(([x,z,height,yaw],i)=>{const t=new T.Group();t.name='Orchard | apple tree';t.userData.orchard={index:40+i,height,yaw};t.position.set(x,W.groundH(x,z),z);trees.add(t);W.colliders.push({x,z,r:.5,height,trunk:true});});
 G.scene.add(trees);

 /* ---- putting one together ---- */
 const MAKER={windfall:()=>import('../homes/windfall.js?v=2'),sundown:()=>import('../homes/sundown.js?v=2'),firelight:()=>import('../homes/firelight.js?v=2'),loon:()=>import('../homes/loon.js?v=2'),barleyfold:()=>import('../homes/barleyfold.js?v=2')};
 async function make(id){
  const h=K.HOMES[id],[lib,me]=await Promise.all([import('../homes/parts.js?v=light-1'),MAKER[id]()]);await W.ranchBuilderArt.ready;parts||=lib.createParts({G});
  const got=await inSteps(me.build(parts,h)),root=new T.Group();root.name='Homes | '+id;root.onBeforeRender=()=>{};for(const g of[...got.groups,...got.ground])root.add(g);
  const sale=await inSteps(saleBoard(h));root.add(sale);sale.visible=!owned(id);
  root.visible=false;G.scene.add(root);root.updateMatrixWorld(true);await G.programWarmup?.soon?.(root,6000,{files:true});root.visible=true;
  for(const g of got.groups)W.followCamera.register(g);
  const lamps=lights(got.lamps),full=boxes(got.groups);
  homes[id]={id,h,root,sale,lamps,full,smoke:got.smoke||[],puffs:null};look(true);shine();return homes[id];}
 /* Meadowlark itself stands from the first picture on (assets/homes/meadowlark.js); its flowers, barrels, lamps and smoke come when the scans are there */
 const boxes=groups=>groups.flatMap(g=>(g.userData.solidParts||[]).map(q=>{const m=q.matrix;return[m[12],m[14],Math.atan2(-m[2],m[0]),(q.max[0]-q.min[0])/2,(q.max[2]-q.min[2])/2];}));
 async function yard(){await W.ranchBuilderArt.ready;const M=W.meadow,g=await inSteps(M.garden()),root=new T.Group();root.name='Homes | meadowlark garden';root.onBeforeRender=()=>{};root.add(g);root.visible=false;G.scene.add(root);root.updateMatrixWorld(true);await G.programWarmup?.soon?.(root,6000,{files:true});root.visible=true;W.followCamera.register(g);
  homes.meadowlark={id:'meadowlark',h:{at:[0,-10]},root,sale:null,lamps:lights(M.lamps()),full:M.full,smoke:M.smoke(),puffs:null};look(true);shine();return homes.meadowlark;}
 const lights=list=>(list||[]).map(([x,y,z,power,fire])=>{const l=G.lampLight.lamp(fire?'#ff9a4c':'#ffb765',0,14,1.7);l.name='Homes | lamp';l.userData={power,fire};l.position.set(x,y,z);G.scene.add(l);return l;});
 /* the board beside the gate, as long as nobody lives there */
 function* saleBoard(h){const row=G.ranch?.RANCHES.find(r=>r.id===h.id),[x,z,turn]=h.sign,b=new parts.Part('for sale');b.at(x,W.groundH(x,z),z,turn);b.box(.11,2.05,.11,'oak',-.62,.85,0);b.box(1.62,.09,.09,'oak',.12,1.72,0);b.beam([-.62,1.35,0],[-.25,1.70,0],.06,.06,'oak');for(const at of[-.22,.62])b.box(.016,.16,.016,'iron',at,1.62,0,null,0);
  b.box(1.12,.68,.05,'cream',.20,1.22,0,null,.012);for(const s of[1,-1]){parts.words(b,'For sale',.92,.26,.20,1.36,s*.029,s>0?0:Math.PI);parts.words(b,(row?.price||0).toLocaleString('en-US')+' coins',.98,.20,.20,1.08,s*.029,s>0?0:Math.PI,'#7a2f1c');}b.solid(.14,2,.14,-.62,0,0);return yield* b.finish();}
 const peek=S.look||S.fresh,owned=id=>!!peek()?.ranches?.owned?.includes(id),lives=id=>peek()?.ranches?.home===id;

 /* ---- at the gate: look, buy, move in ---- */
 let card=null,asked=null,learning=null;const getCard=()=>card?Promise.resolve(card):learning||=import('../shadow-clock/card.js?v=old-mine-1').then(c=>card=c.createCard({G,onAct:act})).catch(()=>{learning=null;return null;});
 const coins=n=>n.toLocaleString('en-US'),pic=id=>'<span style="display:block;width:100%;height:100%;border-radius:inherit;background:url('+picture(id)+') center/cover"></span>';
 async function gate(id){const row=G.ranch?.RANCHES.find(r=>r.id===id);if(!row||!await getCard())return;asked=id;const mine=owned(id),have=S.fresh()?.coins||0,near=row.barn.n+' stalls, '+row.pasture+' horses out to grass, '+(row.slots.length>6?'eight':'six')+' plots to build on. '+(row.perkText?row.perkText[0].toUpperCase()+row.perkText.slice(1)+'.':'');
  if(mine)card.show({pic:pic(id),title:row.label,lines:['This ranch is yours. Do you want to live here? Your horses come along.'],small:near,buttons:[['move','Move in'],['on','Ride on']]});
  else card.show({pic:pic(id),title:row.label+' is for sale',lines:[row.blurb,near],small:coins(row.price)+' coins'+(have<row.price?' · you have '+coins(have):''),buttons:have>=row.price?[['buy','Buy it'],['on','Ride on']]:[['on','Ride on']]});}
 function act(op){const id=asked;if(!id)return;if(op==='buy'){if(G.ranch.buyRanch(id)){shine();setTimeout(()=>gate(id),60);}}else if(op==='move')G.ranch.setHome(id);}
 for(const id in K.HOMES){const h=K.HOMES[id],name=()=>G.ranch?.RANCHES.find(r=>r.id===id)?.label||'';
  W.addThing({kind:'homegate',id:'home-'+id,x:h.sign[0],z:h.sign[1],g:null,reach:6.5,label:()=>!homes[id]||card?.on||lives(id)||G.course?.get?.()?'':owned(id)?'Move in at '+name()+' (E)':'Look at '+name()+' (E)',use:()=>gate(id)});}
 G.on('boot',()=>{for(const r of G.ranch?.RANCHES||[])if(K.HOMES[r.id]){const [x,z]=K.HOMES[r.id].at;W.mapMarkers?.push({x,z,glyph:'🏡',label:r.label+', for sale',hidden:()=>owned(r.id)},{x,z,glyph:'🏡',label:r.label,hidden:()=>!owned(r.id)});}});
 G.on('escape',()=>{if(card?.mine){card.hide();return true;}});
 let dark=0,clock=0;function shine(){const t=G.time?.dayT?.()??.5;dark=Math.max(soft(.835,.885,t),1-soft(.115,.165,t));parts?.night(dark);for(const id in homes){const o=homes[id];if(o.sale)o.sale.visible=!owned(id);for(const l of o.lamps)l.intensity=o.root.visible&&o.d<140?dark*l.userData.power:0;}}
 const coming={},load=id=>homes[id]?Promise.resolve(homes[id]):coming[id]||=(id==='meadowlark'?yard():make(id)).then(o=>{if(o)tidy();return o;}).catch(e=>{console.warn('home',id,e);failed++;return null;}).finally(()=>{delete coming[id];});

 /** somebody is on the way to `to` ('ranch:windfall'): the travel mist stays closed until the house stands there */
 const arriving=to=>{const id=typeof to==='string'&&to.startsWith('ranch:')?to.slice(6):'';if(!K.HOMES[id]||homes[id])return undefined;let done=false;load(id).then(()=>{done=true;});return{ready:()=>done,most:9000};};

 /* a piece of one's own that has stood where a new house stands now goes to the nearest free place beside it */
 function tidy(){const R=G.ranchSys,DC=G.tables?.DECOR_CAT,gone=[];if(!R?.decorObjs||!DC)return 0;
  const field=(x,z)=>{const p=R.PAST;return x>p.x1&&x<p.x2&&z>p.z1&&z<p.z2;},fenced=(x,z,r)=>(W.walls||[]).some(w=>{const a=w.x2-w.x1,b=w.z2-w.z1,t=Math.max(0,Math.min(1,((x-w.x1)*a+(z-w.z1)*b)/(a*a+b*b||1)));return Math.hypot(x-w.x1-t*a,z-w.z1-t*b)<r;})||W.colliders.some(q=>!q.decor&&Math.hypot(q.x-x,q.z-z)<q.r+r);
  for(const o of R.decorObjs){const c=DC[o.d.t],{x,z}=o.d;if(!c||c.cat==='indoor'||G.ranch?.roomAt?.(x,z)||!blocks(x,z,0))continue;let to=null;
   for(let far=1;far<34&&!to;far++)for(let i=0;i<20;i++){const a=i*Math.PI/10+far*.7,u=+(x+Math.sin(a)*far).toFixed(2),v=+(z+Math.cos(a)*far).toFixed(2);if(!blocks(u,v,c.r+1.4)&&field(u,v)===field(x,z)&&!fenced(u,v,c.r+1.1)&&!R.decorOk(o.d.t,u,v,o)){to=[u,v];break;}}
   if(!to)continue;[o.d.x,o.d.z]=to;o.g.position.set(to[0],W.groundH(...to),to[1]);if(!c.flat)W.solidWorld.register(o.g,{primitives:true});if(o.coll)[o.coll.x,o.coll.z]=to;gone.push(o);}
  if(gone.length){const at=new Map(gone.map(o=>[o.d.id,o.d]));S.sync(all=>{for(const d of all.decor||[]){const n=at.get(d.id);if(n){d.x=n.x;d.z=n.z;}}});if(gone.some(o=>o.d.t==='post'))G.horse.reloadHorses?.();G.toast?.(gone.length===1?DC[gone[0].d.t].label+' moved a little: a new building stands there now':gone.length+' of your pieces moved a little: new buildings stand there now');}
  return gone.length;}

 /* ---- pieces of one's own in the yard: `ground` = this far land is the player's to build on, `blocks` = a wall, a well, a fence post stands there ---- */
 const at=(x,z,far)=>{for(const id in K.HOMES)if(Math.hypot(x-K.HOMES[id].at[0],z-K.HOMES[id].at[1])<far)return id;return null;};
 const ground=(x,z)=>{const id=at(x,z,75);return !!id&&owned(id);};
 const stands=(o,B,house,x,z,r)=>{if(Math.abs(x-B.x)<2.2+r*.6&&z>B.z0-B.step/2&&z<B.z0+B.step*(B.n-.5))return true;if(!o)return false;if(house&&Math.hypot(x-house.x,z-house.z)<2.8+r*.6)return true;
  return o.full.some(([a,b,ry,w,d])=>{const c=Math.cos(ry),s=Math.sin(ry),q=x-a,e=z-b;return Math.abs(q*c-e*s)<w+r*.6&&Math.abs(q*s+e*c)<d+r*.6;});};
 const blocks=(x,z,r=.3)=>{const id=at(x,z,75);return !!id&&stands(homes[id],K.HOMES[id].barn,K.HOMES[id].house,x,z,r)||!!W.meadow&&Math.hypot(x,z+10)<60&&stands(W.meadow,K.MEADOW.barn,null,x,z,r);};   // Loon Lake Shore begins where Meadowlark ends: both are asked

 /* ---- a stable for two on a plot, built like the big one of its ranch: put together when somebody is near, taken away with the plot ---- */
 const STYLE={windfall:['windfall'],sundown:['sundown'],firelight:['firelight'],loon:['loon'],barleyfold:['barleyfold'],meadowlark:['loon',{paint:['oat','moss'],vane:false}]},sheds=new Set();
 function block({ranch,x,z,ry,into}){const o={ranch,x,z,ry,into,root:null,busy:false,gone:false};sheds.add(o);slow=0;return()=>{o.gone=true;sheds.delete(o);if(o.root)W.solidWorld.unregister(o.root);};}
 async function raise(o){o.busy=true;try{const [file,more]=STYLE[o.ranch]||STYLE.meadowlark,[lib,me]=await Promise.all([import('../homes/parts.js?v=light-1'),MAKER[file]()]);await W.ranchBuilderArt.ready;parts||=lib.createParts({G});
   const y=Math.max(...[[0,0],[3,1.4],[-3,1.4],[3,-2],[-3,-2]].map(([a,b])=>W.groundH(o.x+a*Math.cos(o.ry)+b*Math.sin(o.ry),o.z-a*Math.sin(o.ry)+b*Math.cos(o.ry))))-.04,root=await inSteps(me.stable(parts,{n:2,st:3.3,x:o.x,y,z:o.z,ry:o.ry,name:'plot stable',...more}));if(o.gone)return;
   root.visible=false;root.onBeforeRender=()=>{};o.into.add(root);root.updateMatrixWorld(true);await G.programWarmup?.soon?.(root,6000,{files:true});if(o.gone)return;root.visible=true;o.root=root;W.followCamera.register(root);shine();}catch(e){console.warn('plot stable',e);failed++;}finally{o.busy=false;}}

 /* ---- smoke from the chimneys: twelve soft puffs each ---- */
 let puffMat=null;const haze=new T.Color('#dfe2e4');
 function puffs(o){if(!puffMat){const c=document.createElement('canvas');c.width=c.height=64;const pen=c.getContext('2d'),g=pen.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.62)');g.addColorStop(.45,'rgba(255,255,255,.26)');g.addColorStop(1,'rgba(255,255,255,0)');pen.fillStyle=g;pen.fillRect(0,0,64,64);pen.globalCompositeOperation='destination-out';for(let i=0;i<16;i++){const a=i*2.4,r=9+15*((i*.618)%1),x=32+Math.cos(a)*r,y=32+Math.sin(a)*r,h=pen.createRadialGradient(x,y,0,x,y,8);h.addColorStop(0,'rgba(0,0,0,.42)');h.addColorStop(1,'rgba(0,0,0,0)');pen.fillStyle=h;pen.fillRect(0,0,64,64);}puffMat=new T.CanvasTexture(c);}
  o.puffs=o.smoke.flatMap(([x,y,z],j)=>Array.from({length:12},(_,i)=>{const m=new T.Sprite(new T.SpriteMaterial({map:puffMat,color:'#dfe2e4',transparent:true,opacity:0,depthWrite:false}));m.name='Homes | smoke';m.userData={x,y,z,t:i/12+j*.13,turn:i*2.4,wide:.8+.4*((i*.618)%1)};m.onBeforeRender=()=>{};o.root.add(m);return m;}));}
 function drift(o,dt){if(!o.puffs)puffs(o);const w=1+.5*Math.sin(performance.now()/7000);for(const m of o.puffs){const d=m.userData;d.t=(d.t+dt*.105)%1;const t=d.t;m.position.set(d.x+w*t*t*3.2+Math.sin(t*9+d.x)*.14*t,d.y+t*4.6,d.z+t*t*1.3);m.scale.setScalar((.42+t*2.5)*d.wide);m.material.rotation=d.turn+t*1.1;m.material.color.copy(haze).multiplyScalar(1-.72*dark);m.material.opacity=(.20-.05*dark)*soft(0,.16,t)*(1-soft(.36,1,t));}}

 /* ---- every moment ---- */
 const far=id=>{const [x,z]=(homes[id]?.h||K.HOMES[id]).at;return Math.hypot(P.pos.x-x,P.pos.z-z);};
 function look(now){for(const id in homes){const o=homes[id],d=far(id),on=d<REST&&!G.skyIsles?.on&&!G.oldMine?.mine?.on;if(o.root.visible!==on)o.root.visible=on;o.d=d;}}
 const sweep=()=>{const p=G.photoscans,was=p?.excludesGroundCover;if(!was)return;p.excludesGroundCover=(x,z)=>K.bare(x,z)||was(x,z);bare=true;};
 G.on('tick',(dt0)=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0))return;if(!bare)sweep();
  for(const id in homes)if(homes[id].d<150){drift(homes[id],dt);if(dark>.02)for(const l of homes[id].lamps)if(l.userData.fire)l.intensity=dark*l.userData.power*(.86+.09*Math.sin(clock*9.1)+.06*Math.sin(clock*17.3));}clock+=dt;
  slow-=dt;if(slow>0)return;slow=.5;look();shine();
  if(document.hidden||failed>4||document.getElementById('load'))return;if(W.meadow&&!homes.meadowlark&&!coming.meadowlark&&G.horse.RIG?.()?.ready)load('meadowlark');else for(const id in K.HOMES)if(!homes[id]&&!coming[id]&&far(id)<NEAR&&G.horse.RIG?.()?.ready){load(id);break;}
  if(!Object.keys(coming).length&&![...sheds].some(o=>o.busy)){let best=null,least=170;for(const o of sheds)if(!o.root){const d=Math.hypot(P.pos.x-o.x,P.pos.z-o.z);if(d<least){least=d;best=o;}}if(best)raise(best);}});
 G.homes={K,load,gate,arriving,ground,blocks,tidy,get card(){return card;},get dark(){return dark;},get all(){return homes;},get parts(){return parts;},own:id=>!!K.HOMES[id],block,get plots(){return sheds;}};
}
