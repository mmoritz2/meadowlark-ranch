/* The valley in its feast clothes: the wreath sledge at the ranch, a fir with lights in every
   village, a few own words from the people, and a first kind hint. */
import * as R from './rules.mjs?v=letters-1';
import {giftRows} from './words.mjs?v=feasts-1';
const hyp=Math.hypot,esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export async function dressValley({G,feast,open}){
 const T=G.THREE,W=G.world,P=G.horse.player,{land,stretches,Art,mats,group,words,ui}=feast,ground=W.groundH,breathe=()=>new Promise(r=>setTimeout(r,0));
 /* a free place as close as possible to a wish */
 const spot=(x,z,clear=1.2,far=12)=>{for(let r=0;r<=far;r+=.7)for(let a=0;a<(r?12:1);a++){const px=x+Math.cos(a*Math.PI/6)*r,pz=z+Math.sin(a*Math.PI/6)*r;if(land.room(px,pz,{own:clear+1})>=.6&&feast.posts.every(p=>hyp(p.x-px,p.z-pz)>clear+1.9)&&[0,1,2,3].every(k=>land.room(px+Math.cos(k*Math.PI/2)*clear,pz+Math.sin(k*Math.PI/2)*clear)>0))return [px,pz];}return null;};
 const solid=(geometry,x,z,rot,name)=>{const m=new T.Mesh(geometry,mats.plain);m.name=name;m.position.set(x,ground(x,z),z);m.rotation.y=rot;m.castShadow=true;m.receiveShadow=true;group.add(m);return m;};
 /* ---- the sledge ---- */
 const wish=land.sledge||[7,-26.5],at=spot(wish[0],wish[1],1.5)||wish,pile=new Art.Pile();Art.buildSledge(pile);await breathe();
 for(const [k,x,z,t] of [[1,-.62,.10,.3],[2,-.12,-.13,-.2],[3,.40,.12,.5]]){const p=new Art.Pile();Art.buildWreath(p,{fine:true,seed:k*4+1,centre:[0,0,0],hang:false,snow:false,fir:.8});const c=Math.cos(t),s=Math.sin(t),first=pile.count;
  for(let i=0;i<p.count;i++){const X=p.p[i*3],Y=p.p[i*3+1],Z=p.p[i*3+2],nx=p.n[i*3],ny=p.n[i*3+1],nz=p.n[i*3+2];pile.p.push(x+X*c-Y*s,.50+k*.035+Z,z+X*s+Y*c);pile.n.push(nx*c-ny*s,nz,nx*s+ny*c);pile.u.push(p.u[i*2],p.u[i*2+1]);pile.c.push(p.c[i*3],p.c[i*3+1],p.c[i*3+2]);pile.s.push(p.s[i*4],p.s[i*4+1],p.s[i*4+2],p.s[i*4+3]);}
  for(let i=0;i<p.i.length;i+=3)pile.i.push(first+p.i[i],first+p.i[i+1],first+p.i[i+2]);await breathe();}
 const sledge=solid(pile.geometry(T),at[0],at[1],.5,'Wreath Road sledge');W.colliders.push({x:at[0],z:at[1],r:1.15,feast:true});
 const lampPile=new Art.Pile();Art.buildLantern(lampPile,{fine:true});
 const sl=new T.Mesh(lampPile.geometry(T),mats.plain);sl.name='Wreath Road sledge lantern';sl.position.set(at[0]+.55,ground(at[0],at[1])+.89,at[1]-.20);group.add(sl);
 feast.extras.push({x:sl.position.x,y:sl.position.y-.356,z:sl.position.z,size:.7,bright:.8,phase:.31});
 W.addThing({kind:'wreath-sledge',id:'wreathSledge',x:at[0],z:at[1],g:null,reach:4.4,label:()=>'The wreath sledge (E)',use:open});
 W.mapMarkers?.push({x:at[0],z:at[1],glyph:'',label:words.title,kind:'feast'});
 /* ---- the hay that waits for the herd ---- */
 if(land.meadow){const hp=new Art.Pile(),hf=new Art.Pile();Art.buildHayHeap(hp,{seed:3});await breathe();Art.buildHayHeap(hf,{seed:3,far:true});const g=Art.layered(T,[hp,hf,Art.shadeHay(new Art.Pile())]);feast.hay=land.meadow.heaps.map((h,i)=>{const m=solid(g,h.x,h.z,i*2.1+.4,'Wreath Road hay '+(i+1));Art.layers(m,{far:[17]});m.position.y=Math.min(ground(h.x,h.z),(ground(h.x+.8,h.z)+ground(h.x-.8,h.z)+ground(h.x,h.z+.8)+ground(h.x,h.z-.8))/4)-.02;W.colliders.push({x:h.x,z:h.z,r:.95,feast:true});return m;});await breathe();}
 /* ---- a fir for each square ---- */
 const firs=(land.firs||[]).map(([x,z,h],i)=>({at:spot(x,z,2.1,14)||spot(x,z,1.1,14),h,i})).filter(f=>f.at);
 for(const f of firs)W.colliders.push({x:f.at[0],z:f.at[1],r:.7,feast:true});
 // the needles are those of the scanned firs in the woods; without them the painted boughs do
 const growFirs=async()=>{await G.photoscans?.ready?.catch?.(()=>{});const scan=G.photoscans?.treeSources?.flatMap(t=>t.parts).find(p=>p.mat.name==='fir_sapling_medium_twigs')?.mat,twigs=scan?.map&&scan.normalMap?Art.scannedTwigs(mats,scan):null;feast.twigs=twigs;
  for(const f of firs){if(!group.parent)return;const p=new Art.Pile(),q=new Art.Pile(),needles=twigs&&new Art.Pile(),lamps=Art.buildFir(p,{seed:f.i+2,height:f.h,needles});await breathe();Art.buildFir(q,{seed:f.i+2,height:f.h,far:true});const g=Art.layered(T,[p,q,Art.shadeFir(new Art.Pile(),f.h)]),m=solid(g,f.at[0],f.at[1],f.i*1.3,'Wreath Road fir '+(f.i+1));Art.layers(m,{far:[30]});await breathe();
   if(needles){const none=new Art.Pile();for(let k=0;k<3;k++)none.i.push(none.raw([0,1,0],[0,1,0],0,0,[0,0,0],[1,0,0,0]));/* a part without a triangle would never be asked for again */const n=new T.Mesh(Art.layered(T,[needles,none,none]),twigs);n.name=m.name+' twigs';n.receiveShadow=true;Art.layers(n,{far:[30]});m.add(n);}
   const c=Math.cos(m.rotation.y),s=Math.sin(m.rotation.y);for(const [k,l] of lamps.entries())feast.extras.push({x:m.position.x+l[0]*c+l[2]*s,y:m.position.y+l[1],z:m.position.z-l[0]*s+l[2]*c,size:.20,bright:.62,phase:(k*.618+f.i*.3)%1});await breathe();}};
 feast.firsReady=growFirs();feast.firsReady.catch(e=>console.error('wreath road firs',e));
 mats.plain.userData.lit.value.set(1,.3,99,0);
 /* ---- people ---- */
 const say=(def)=>{const w=words.people[def.id];if(!w)return '';const done=R.allDone(feast.rec,stretches);return '<p style="margin:10px 0 12px;padding:9px 13px;border-left:3px solid #c0703a;border-radius:4px 10px 10px 4px;background:#fbeed0;color:#5b3517"><i>'+esc(w[done?1:0])+'</i></p>';};
 const defs=new Set([...(G.quest?.NPC_DEFS||[]),...(W.npcList||[]).map(n=>n.def)]),undo=[];
 for(const def of defs){if(!def||!words.people[def.id])continue;const before=def.extraHtml;def.extraHtml=s=>(typeof before==='function'?(before(s)||''):'')+(G.wreathRoad?.feast===feast?say(def):'');undo.push(()=>{def.extraHtml=before;});}
 /* ---- the page of the feast ---- */
 feast.panel=()=>{const rec=feast.rec,now=feast.now(),all=R.allDone(rec,stretches),year=R.feastYear(new Date()),row='display:flex;align-items:center;gap:10px;justify-content:space-between;padding:8px 12px;border-radius:10px;margin:5px 0;';
  let h='<b>'+esc(words.title)+'</b><div class="wrPage"><p>'+esc(all?words.done.falls.title+' '+words.home.lines[0]:words.story)+'</p>'+(all?'':'<p style="opacity:.85">'+esc(words.how)+'</p>');
  h+='<div class="wrDo" style="display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px">'+(all?'<button data-fx="wreath:herd" class="claimBtn">'+esc(rec.herd.year?words.again:words.meetHerd)+'</button>'+(rec.herd.year&&rec.herd.year<year?'<button data-fx="wreath:fresh">'+esc(words.newWinter)+'</button>':''):'<button data-fx="wreath:ride" class="claimBtn">'+esc(feast.ride.on?words.rideOn:words.rideOut)+'</button>')+(feast.ride.on?'<button data-fx="wreath:stop">'+esc(words.stop):'<button data-fx="close:wreathPanel">'+esc(words.later))+'</button></div></div>';
  for(const q of stretches){const n=R.litCount(rec,q),done=!!rec.done[q.id],here=now===q;h+='<div style="'+row+'background:'+(done?'#fbe7b4':here?'#fff3d6':'#efe6d2')+(done||here?'':';opacity:.72')+'"><span><b style="font-weight:800">'+esc(q.name)+'</b><br><small>'+esc(words.roads[q.id])+'</small></span><b style="white-space:nowrap">'+(done?'All lit':n+' of '+q.posts.length)+'</b></div>';}
  h+=giftRows(rec,R.GIFTS,feast.gifts?.fits?.()!==false);
  return h;};
 const shut=()=>{const p=document.getElementById('wreathPanel');if(p)p.style.display='none';G.hidePanels?.();document.getElementById('seFrameClose')?.click?.();};
 feast.act=(op,arg)=>{
  if(op==='wear'&&R.GIFTS.includes(arg)){feast.change(r=>{r.wear[arg]=!r.wear[arg];});G.ui.rerender?.('wreathPanel');return;}
  if(op==='fresh'){feast.change(r=>R.takeDown(r,stretches));feast.relight(feast.rec);G.ui.rerender?.('wreathPanel');return;}
  shut();
  if(op==='ride')setOut();else if(op==='stop')feast.endRide();else if(op==='herd')setTimeout(()=>feast.herd(),60);
 };
 function setOut(){const q=feast.now();if(!q)return;const i=R.nextPost(P.pos,q.posts,feast.rec,q.id),p=q.posts[i??0];feast.startRide();if(hyp(P.pos.x-p[0],P.pos.z-p[1])>75)feast.carry(q);}
 /* ---- the first evening: a hint, not a wall ---- */
 let wait=7,told=false;
 const calm=()=>!document.getElementById('load')&&!G.input?.blocked?.()&&!G.dialogue?.active&&!G.course?.get?.()&&!G.rideDays?.state&&!G.showDay?.state&&!G.trail?.ride&&!G.roundup?.isActive?.()&&!G.foalTale?.busy&&!G.foalTale?.asking&&!G.valleyTales?.busy&&!ui.cardOpen&&!P.flying&&!document.body.classList.contains('freecam');
 const early=()=>{const s=G.save.fresh();return !s||s.story&&s.story.era!=null&&s.story.era<1;};
 feast.hint=dt=>{if(told)return;if(feast.ride.on||feast.film?.running){told=true;return;}if(!calm()||G.letterDay?.feast?.ride.on||G.newYear?.show||G.newYear?.mid){wait=Math.max(wait,3);return;}wait-=dt;if(wait>0)return;const year=R.feastYear(new Date()),rec=feast.rec,next=R.welcome(rec,stretches,year),q=feast.now(),b=words.back;
  if(next==='hint'&&early()){wait=20;return;}told=true;if(!next)return;
  // once in every visit the feast says where it stands, so nobody has to look for it
  if(rec.told!==year)feast.change(r=>{r.told=year;});
  const back=(line,label,go)=>ui.card({title:b.title,lines:[line],seconds:24,buttons:[{label,main:true,go},{label:words.later}]});
  if(next==='again')return back(b.again,words.hint.go,open);
  if(next==='herd')return back(b.herd,words.meetHerd,()=>feast.herd());
  if(next==='some')return back(b.some(q.name,R.litCount(rec,q),q.posts.length),words.rideOn,setOut);
  if(next==='next')return back(b.next(q.name),words.rideOn,setOut);
  if(next==='none')return ui.card({title:words.title,lines:[b.none],seconds:24,buttons:[{label:words.rideOut,main:true,go:setOut},{label:words.later}]});
  ui.card({first:true,title:words.hint.title,lines:words.hint.lines,seconds:24,buttons:[{label:words.hint.go,main:true,go:open},{label:words.hint.later}]});};
 feast.undress=()=>{for(const f of undo)f();for(let i=W.colliders.length-1;i>=0;i--)if(W.colliders[i].feast)W.colliders.splice(i,1);for(let i=W.things.length-1;i>=0;i--)if(W.things[i].id==='wreathSledge')W.things.splice(i,1);const mk=W.mapMarkers;if(mk)for(let i=mk.length-1;i>=0;i--)if(mk[i].kind==='feast')mk.splice(i,1);};
 feast.sledge=sledge;feast.firs=firs;
}
