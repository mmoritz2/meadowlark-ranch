/* Feature package 'photo-studio': the camera button. This file only holds the door, the albums' page and what is remembered;
   the studio itself (assets/photo-studio/) is fetched when somebody wants to take a picture. */
import * as K from '../photo-studio/keep.mjs?v=1';
import * as store from '../photo-studio/store.js?v=1';
import {createAlbumPage} from '../photo-studio/page.js?v=living-sky-1';
export const id='photo-studio';
export function install(G){
 const S=G.save,P=G.horse?.player;if(!P)return;let studio=null,coming=null,asked=false,back=false;const kept=()=>K.clean(S.fresh()?.photoBook);
 const load=()=>studio?Promise.resolve(studio):coming||=import('../photo-studio/studio.js?v=living-sky-1').then(m=>studio=m.createStudio({G,kept,onPicture,onAlbum:()=>{setTimeout(()=>page.open(),30);}})).catch(e=>{console.error('photo studio',e);G.toast('The camera would not open. Please try again in a little while.');return null;}).finally(()=>{coming=null;});
 /** what is in the way, or nothing */
 function why(){
  if(document.getElementById('load'))return 'A moment, the ranch is not ready yet.';if(G.renderer?.xr?.isPresenting)return 'Take the headset off for a picture.';
  if(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy)return 'After the finish line.';if(G.rideDays?.state||G.showDay?.state)return 'Finish your ride first.';
  if(G.cam?.isFree?.())return 'Close the free camera first.';if(G.tackSummon?.ceremony?.active||document.body.classList.contains('summoning'))return 'In a moment.';if(G.worldPkg?.vehicle?.())return 'Step out first.';
  if(G.dialogue?.active||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy)return 'Let them finish first.';if(G.social?.spectate||G.social?.tour)return 'Return to your horse first.';if(G.roundup?.isActive?.())return 'Bring the herd home first.';return '';
 }
 async function start(){
  if(studio?.on||asked)return false;const no=why();if(no){G.toast(no);return false;}asked=true;const s=await load();asked=false;if(!s)return false;const late=why();if(late){G.toast(late);return false;}
  G.hidePanels?.();G.seFrame?.settle?.();G.dialogue?.settle?.();return s.open();
 }
 /** the picture goes into the drawer, and what it shows into the book */
 async function onPicture({facts,got,files,little,w,h,shape}){
  let r=null;S.sync(s=>{r=K.record(s.photoBook,got);s.photoBook=r.rec;if(r.coins||r.gems)G.money.payReward(s,{c:r.coins,g:r.gems});});if(r.coins||r.gems)G.money.refreshWallet?.();
  try{G.photo?.taken?.(little,{wild:facts.see.filter(s=>s.kind==='animal'&&s.tall>=.015).map(s=>s.id)});}catch(e){console.error('photo',e);}
  {const row={id:'p'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),t:Date.now(),tasks:r.got,w,h,shape};store.put(files.then(f=>({...row,small:f.small,pic:f.pic})));}page.refresh();G.run('photograph',{facts,got:r.got});return r;
 }
 const page=createAlbumPage({G,kept,start});
 G.ui?.panel?.({id:'photoPanel',title:'Photo albums',render:page.render});G.ui?.action?.('photos',a=>page.act(a));
 for(const k of ['photoBtn','poseBtn']){const b=document.getElementById(k);if(b)b.onclick=()=>start();}
 /* the studio runs with the world, in real time, even while the world holds still */
 G.on('tick',()=>{if(studio?.on)studio.tick(Math.min(G.frameDt||0,.1));});
 G.on('camera',()=>studio?.on?studio.camera(Math.min(G.frameDt||0,.1)):false);
 const gate=()=>{if(!studio?.on)return;G.toast('Close the camera first.');return true;};G.on('activityGate',gate);G.on('courseGate',gate);G.on('travelGate',gate);
 G.on('escape',()=>{if(!studio?.on)return;studio.close();return true;});G.on('state',o=>{o.photo={open:!!studio?.on,...(studio?.state||{}),filter:G.clubs?.filter?.()||'none',taken:kept().n,found:Object.keys(kept().done).length};});
 S.ensure?.(s=>{if(s.photoBook!==undefined)s.photoBook=K.clean(s.photoBook);});
 G.photoStudio={open:start,albums:k=>page.open(k),load,why,kept,page,store,close:()=>studio?.close(),get studio(){return studio;},get state(){return studio?.state||null;},get on(){return !!studio?.on;}};
}
