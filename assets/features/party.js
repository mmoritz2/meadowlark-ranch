/* Feature package 'party': the Lantern Meadow, and the parties one gives there. Five riders of the other ranches come, there is music, cake
   for the horses, and four real games besides a picture of everybody; the first time a day each of them unwraps a present. Rules and
   places: assets/party/{plan,rules}.mjs; what stands there: set.js; the party itself: play.js; the invitation: page.js. Everything is
   fetched when somebody comes near or opens the invitation. Save: s.party. Nothing costs anything, and nobody is ever sent home. */
import * as K from '../party/plan.mjs?v=1';
export const id='party';
export function install(G){
 const S=G.save,W=G.world,H=G.horse,P=H?.player;if(!P||!W?.addThing)return;
 let set=null,play=null,page=null,coming=null,failed=0,rec=null,bare=false,slow=0,up=0,lamp=null,bright=0,asked=false;const want=new G.THREE.Vector3();
 const {x:X,z:Z}=K.GROUND,kept=()=>rec||=K.clean(S.fresh()?.party),today=()=>G.time.dateKey(),far=()=>Math.hypot(P.pos.x-X,P.pos.z-Z);
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.()||G.house?.on||G.skyIsles?.on||G.oldMine?.mine?.on||document.body.classList.contains('fr-play')||P.flying);
 const why=()=>G.onFoot?.on?'Please mount your horse first.':H.ridden?.()?.foal?'Please choose a grown horse first.':busy()?'Please finish what you are doing first.':'';
 const load=()=>set?Promise.resolve(set):coming||=Promise.all([import('../party/set.js?v=2'),import('../party/play.js?v=1'),W.ranchBuilderArt?.ready]).then(async([b,p])=>{const made=await b.buildParty(G,{first:kept().c});made.root.visible=false;G.scene.add(made.root);await made.live.presents(K.presents(kept(),today()));
   await Promise.resolve(G.programWarmup?.soon?.(made.root,8000,{files:true})).catch(()=>{});made.root.visible=true;/* only what is solid: flags, lanterns, light and leaves stand in nobody's way */const body=new G.THREE.Group();body.name=made.root.name;body.position.copy(made.root.position);body.userData.solidParts=made.solids;W.followCamera?.register?.(body);lamp=G.lampLight?.lamp?.('#ffb56a',0,17,1.5)||null;if(lamp){lamp.name='Lantern Meadow | lamp';lamp.position.set(X,W.groundH(X,Z)+3.3,Z-1.2);G.scene.add(lamp);}
   play=p.createPlay({G,set:made,onGame:game,onEnd:over,due:()=>kept().day===today()?kept().did:[],keep:async row=>{const s=await import('../photo-studio/store.js?v=1');return s.put(row);}});set=made;return made;}).catch(e=>{console.warn('the party',e);failed++;return null;}).finally(()=>{coming=null;});

 /* ---- the invitation ---- */
 const online=()=>!!(G.net?.net?.client?.connected&&G.net.net.club);
 const friends=()=>{if(!online())return null;const s=S.fresh(),n=Object.keys(s?.friends||{}).length,club=G.ranch?.canHostPublic?.()!==false;return {label:'Friends who are playing now',value:n?'friends':'',options:[['','are not told'],['friends',n?'are invited':'are invited (your list is empty)',!n],['club','and my whole club are invited'+(club?'':' (from '+G.ranch.PARTY_PTS+' builder points)'),!club]]};};
 async function open(){const no=why();if(no){G.toast?.(no);return false;}if(play?.on){play.menu();return true;}load();try{page||=(await import('../party/page.js?v=1')).createPage({act,now:()=>({rec:kept(),day:today(),friends:friends()})});}catch(e){console.warn('the invitation',e);return false;}G.hidePanels?.();G.riding?.releaseAll?.();G.riding?.lock?.('party-page',true);page.show();return true;}
 function close(){if(!page?.on)return;page.close();G.riding?.lock?.('party-page',false);}
 function act(op,o){if(op==='close')close();else if(op==='go')go(o);}
 async function go(o){
  if(asked)return false;asked=true;try{close();S.sync(s=>{const r=K.clean(s.party);r.c=o.colour;r.e=o.evening?1:0;r.g=o.guests.slice(0,K.MOST);r.n=Math.min(999,r.n+1);s.party=rec=K.clean(r);});
   const late=!set&&G.travelMist?.cover?.(K.GROUND.name,!!o.evening,{small:'A party on',ready:()=>!!set||failed>0,most:22000});const made=await load();if(!made){G.toast?.('The lanterns are not hung yet. Please try again in a moment.');return false;}const no=why();if(no){G.toast?.(no);return false;}
   const said=play.begin({guests:o.guests,evening:!!o.evening,colour:o.colour});if(said){if(late)G.travelMist?.open?.();G.toast?.(said);return false;}S.sync(s=>{(s.stats||={}).parties=(s.stats.parties||0)+1;});tell(o.friends);G.run('party',{began:true});return true;}finally{asked=false;}
 }
 /** friends who play at the same time see the party too, and may ride over */
 function tell(k){if(!k||!online())return;try{const s=S.fresh();G.ranchSys?.tellParty?.({priv:k!=='club',to:Object.keys(s.friends||{}).slice(0,40),x:X,z:Z,len:600,game:'Lantern party'});}catch(e){console.warn('the friends',e);}}

 /** a letter tells where the meadow is, once the ranch has had its first days */
 function post(){const s0=S.fresh();if(!s0||s0.story?.era===2&&(s0.story.idx||0)<3)return;const l=K.letterDue(kept());if(!l||(s0.inbox||[]).some(q=>q.id===l.id))return;S.sync(q=>{G.inbox?.push(q,{id:l.id,from:l.from,title:l.title,body:l.body});});G.toast?.('A letter from Maren is in your inbox.');}
 let posted=false;

 /* ---- a game is over ---- */
 function game(id,{won,seconds}){
  let out={};const was=kept().hide;S.sync(s=>{const r=K.played(s.party,id,{won,day:today(),seconds});s.party=rec=r.rec;if(r.pay){G.money?.payReward?.(s,r.pay);out={gift:'Present number '+r.rec.did.length+': +'+r.pay.c+' coins'+(r.pay.g?' and +'+r.pay.g+' gem':''),left:5-r.rec.did.length,burst:true};}});if(out.gift)G.money?.refreshWallet?.();
  if(id==='seek'&&seconds>0&&was&&rec.hide<was)out.best=true;G.run('party',{game:id,won});return out;
 }
 const over=()=>{set?.live.presents(K.presents(kept(),today()));G.toast?.('Good night! You can give a party whenever you like.');};

 /* ---- the meadow ---- */
 W.addThing({kind:'party',id:'party_board',x:X,z:Z-1.15,g:null,reach:7.2,label:()=>!set||busy()||page?.on?'':play?.on?(play.S.phase==='free'&&!play.ui.carded?'What shall we play? (E)':''):'Give a party (E)',use:()=>play?.on?play.menu():open()});
 W.mapMarkers?.push({x:X,z:Z,glyph:'🎉',label:K.GROUND.name});W.miniMarkers?.push({x:X,z:Z,col:'#e0574a',r:4});
 const sweep=()=>{const p=G.photoscans,was=p?.excludesGroundCover;if(!was)return;const worn=(x,z)=>{const u=x-X,v=z-Z,o=Math.hypot(u,v);if(o>27)return false;const a=Math.atan2(u,v);return o<15.7+.45*Math.sin(a*5)+.3*Math.sin(a*13+.7)||v<-11&&v>-22&&Math.abs(u+.3*Math.sin(v*.9))<1.8||K.COVER.some(c=>Math.hypot(u-c.x,v-c.z)<c.r-.5);};p.excludesGroundCover=(x,z)=>worn(x,z)||was(x,z);bare=true;};
 const soft=(a,b,v)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k);};
 G.on('tick',dt0=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0)||document.getElementById('load'))return;if(!bare)sweep();up+=dt;if(!posted&&up>75&&!busy()&&!play?.on){posted=true;post();}const d=far();if(play?.on&&busy())play.drop();play?.tick(dt);if(set&&d<130)set.live.tick(dt);if(page?.on&&busy())close();
  if(lamp){/* the light of the lanterns goes with you while you play, and stands before everybody for the picture */const s=play?.on?play.S:null,film=s?.phase==='film',m=s?.film?.a||0;if(film)want.set(X+Math.sin(m)*10.6,3.5,Z+Math.cos(m)*10.6);else if(s){const o=Math.hypot(P.pos.x-X,P.pos.z-Z)||1,q=(o-2.1)/o;want.set(X+(P.pos.x-X)*q,3.1,Z+(P.pos.z-Z)*q);}else want.set(X,3.3,Z-1.2);want.y+=W.groundH(want.x,want.z);lamp.position.lerp(want,film||!s?1:1-Math.exp(-dt*4));lamp.intensity=bright*(film?1.9:s?1.15:1);}
  slow-=dt;if(slow>0)return;slow=.5;if(set){const t=G.time?.dayT?.()??.5,k=Math.max(soft(.80,.87,t),1-soft(.125,.18,t));set.night(k);bright=d<120?k*13:0;if(!play?.on&&d<130)for(let i=0;i<8;i++)set.live.light(i,k*.62,'#ffc45e');}
  if(document.hidden||failed>3)return;if(!set&&(d<85||d<200&&up>25)&&H.RIG?.()?.ready)load();});
 G.on('camera',()=>play?.camera());G.on('ride',(r,dt)=>{if(page?.on){r.target=0;r.noJump=true;}play?.ride(r,Math.min(.1,dt||.016));});G.on('screenKey',e=>play?.key(e)||false);
 G.on('escape',()=>{if(page?.on){close();return true;}return play?.escape()||undefined;});G.on('travelGate',()=>{close();if(play?.on)play.drop();return undefined;});G.on('rebuild',()=>{rec=null;});
 for(const gate of ['activityGate','courseGate'])G.on(gate,()=>{if(play?.on){G.toast?.('Say goodbye to your guests first.');return true;}return undefined;});
 S.ensure?.(s=>{if(s.party!==undefined)s.party=K.clean(s.party);});
 const wins=s=>Object.keys(K.clean(s.party).won).length;
 G.quest?.addAch?.({id:'party_games',icon:'🎉',label:'The heart of the party',desc:'Win each of the four games on the Lantern Meadow',v:wins,goal:4,r:{g:4,c:400}});
 G.party={K,load,post,open,close,go,kept,act,reread(){rec=null;},get set(){return set;},get play(){return play;},get page(){return page;},get on(){return !!play?.on;},get alone(){return play?.alone||null;},why};
}
