/* The feast on the real ground: reads the paths, the water, the walls and the trees of the
   running world and gives back where every post stands and where the hay lies. */
import {PLAN,roadLines,placePosts,distanceToLine,findMeadow,meadowAt} from './road.mjs?v=wreath-road-4';
import {nearThings} from '../near-things.mjs?v=quick-colours-1';
const hyp=Math.hypot;
/* The planted borders round the ranch (assets/ranch-arrival-landscape.mjs, ARRIVAL_BORDERS). They have
   no walls, so the survey has to be told: x, z to x, z, and half their width. */
const BORDERS=[[-24,-35.3,-9,-35,1.85],[1,-27,16,-28,1.65],[33,-19,35,-7,1.5],[-47,-24,-47,-14,1.5]].map(([x1,z1,x2,z2,half])=>({x1,z1,x2,z2,half}));
export function surveyRoom(G){
 const W=G.world,H=W.groundH,trees=W.forestPoints||[],roads=[...(W.groundPaths||[]).map(p=>[p,1.45]),...(G.worldPaths?.tracks||[]).map(t=>[t.pts,(t.w||2.6)/2])].filter(r=>r[0]?.length>1);
 const wet=(x,z)=>{try{return !!G.onFoot?.waterAt?.(x,z);}catch(e){return false;}};
 const wallGap=(w,x,z)=>{const dx=w.x2-w.x1,dz=w.z2-w.z1,t=Math.max(0,Math.min(1,((x-w.x1)*dx+(z-w.z1)*dz)/(dx*dx+dz*dz||1)));return hyp(w.x1+dx*t-x,w.z1+dz*t-z);};
 return (x,z,{own=1.75}={})=>{
  const y=H(x,z);if(!Number.isFinite(y))return 0;
  // dry feet all round, and ground a post can be dug into
  for(let a=0;a<6;a++){const c=Math.cos(a*Math.PI/3),s=Math.sin(a*Math.PI/3);if(wet(x+c*.9,z+s*.9))return 0;if(Math.abs(H(x+c*.6,z+s*.6)-y)>.36)return 0;}
  if(wet(x,z))return 0;
  for(const w of W.walls||[])if(wallGap(w,x,z)<.95)return 0;
  for(const b of BORDERS)if(wallGap(b,x,z)<b.half+.45)return 0;
  for(const [line,half] of roads)if(distanceToLine(line,x,z)<half+own-1.05)return 0;
  let good=1.2;
  for(const c of W.colliders||[]){const d=hyp(c.x-x,c.z-z)-c.r;if(d<.7)return 0;good=Math.min(good,(d-.7)/.8+.2);}
  for(const t of trees){const d=hyp(t.x-x,t.z-z);if(d<1)return 0;good=Math.min(good,(d-1)/1.4+.1);}
  return good;
 };
}
export function survey(G){
 const W=G.world,H=W.groundH,room=surveyRoom(G),roads={};for(const t of G.worldPaths?.tracks||[])roads[t.id]=t.pts;
 const lines=roadLines({ground:W.groundPaths||[],roads});
 const stretches=PLAN.map(q=>{const line=lines[q.id],posts=placePosts(line,{spacing:q.spacing,side:q.side,room});return {...q,line,posts};});
 // a horse needs dry, level, empty ground; a road under its feet is fine
 const wet=(x,z)=>{try{return !!G.onFoot?.waterAt?.(x,z);}catch(e){return false;}},trees=W.forestPoints||[],arena=(x,z)=>Math.abs(x)<25.5&&z>-23.5&&z<23.5;
 // What stands more than five or six metres away changes nothing, so each place asks only its neighbours; the search looks at thousands of places.
 const colliders=nearThings(W.colliders,c=>{const r=c.r+5.01;return [c.x-r,c.z-r,c.x+r,c.z+r];}),woods=nearThings(trees,t=>[t.x-6.01,t.z-6.01,t.x+6.01,t.z+6.01]),walls=nearThings(W.walls,w=>[Math.min(w.x1,w.x2)-1.51,Math.min(w.z1,w.z2)-1.51,Math.max(w.x1,w.x2)+1.51,Math.max(w.z1,w.z2)+1.51]);
 const open=(x,z)=>{if(arena(x,z)||wet(x,z))return 0;let g=1;for(const c of colliders(x,z)){const d=hyp(c.x-x,c.z-z)-c.r;if(d<1.2)return 0;g=Math.min(g,.4+d*.12);}for(const t of woods(x,z)){const d=hyp(t.x-x,t.z-z);if(d<1.8)return 0;g=Math.min(g,.4+d*.1);}for(const w of walls(x,z)){const dx=w.x2-w.x1,dz=w.z2-w.z1,t=Math.max(0,Math.min(1,((x-w.x1)*dx+(z-w.z1)*dz)/(dx*dx+dz*dz||1)));if(hyp(w.x1+dx*t-x,w.z1+dz*t-z)<1.5)return 0;}return g;};
 // where the road comes down to the ranch; if that is built over, beside another lit road
 const paths=[...(W.groundPaths||[]).map(p=>[p,1.45]),...(G.worldPaths?.tracks||[]).map(t=>[t.pts,(t.w||2.6)/2])].filter(p=>p[0]?.length>1),path=(x,z)=>paths.reduce((m,[l,h])=>Math.min(m,distanceToLine(l,x,z)-h),99);
 let meadow=meadowAt([...lines.pines].reverse(),{open});if(!meadow)for(const [id,back] of [['pines',true],['home',false],['home',true],['barley',true]]){const L=back?[...lines[id]].reverse():lines[id];meadow=findMeadow(L,{open,heightAt:H,path});if(meadow)break;}
 return {lines,stretches,room,open,meadow,height:H,sledge:[18.9,-26.2],firs:[[-7,-27,4.6],[45,-58,5],[206,-104,5],[-160,-206,4.6]]};
}
