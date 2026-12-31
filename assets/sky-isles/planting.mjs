/* Where the trees of the islands stand: set by hand in groups, thrown by a fixed die, so the same in every game. No browser and no THREE,
   because the rings of the flights above the clouds are laid round these trees (tools/air-school/sky.mjs). */
import {OFFSET,ISLES,ISLETS,isle,POND,BROOK_HALF,along,SPOTS} from './plan.mjs?v=sky-flights-1';
const [X,,Z]=OFFSET;
export const die=s=>{let a=s;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
/** is a place on an island taken: by water, by a tower, by the fire place? `e` more metres are kept free */
export function taken(id,u,w,e=0){
 if(id==='meadow'){if(Math.hypot((u-POND.x)/(POND.rx+e),(w-POND.z)/(POND.rz+e))<1.04)return true;if(along(u,w)[0]<BROOK_HALF+e)return true;}
 for(const k in SPOTS){const s=SPOTS[k];if(k!=='tree'&&s.isle===id&&Math.hypot(u-s.x,w-s.z)<s.r+e)return true;}return false;}
/* groups of trees: island, middle, how far they spread, how many, how high, which kinds */
const GROUPS=[['meadow',42,-38,15,9,[9,17],[4,5,6]],['meadow',-56,4,10,5,[8,14],[5,6]],['meadow',12,58,14,6,[8,15],[4,6]],['meadow',62,-2,6,2,[7,10],[5]],['meadow',-34,-54,11,5,[8,13],[5,6]],
 ['towers',-30,14,12,8,[9,18],[0,1,2,3]],['towers',8,-34,12,7,[8,16],[0,1,2]],['towers',34,-10,9,5,[8,15],[1,2,3]],['towers',-2,36,9,4,[7,13],[1,3]],
 ['evening',30,-24,12,8,[9,17],[4,5,6]],['evening',38,8,12,7,[9,18],[4,5,6]],['evening',22,36,11,6,[8,15],[5,6]],['evening',-6,-42,8,3,[8,12],[5,6]]];
/** [[x,y,z,height,turn,kind,shade]…] in world places as one flat list, and beside it whose they are and where on their island */
export function treeRows(feel){
 const rows=[],R=die(7),spots=[];
 const plant=(I,u,w,h,kind,shade=R())=>{const q=feel.list.find(q=>q.I.id===I.id);rows.push(X+I.x+u,feel.top(q,I.x+u,I.z+w),Z+I.z+w,h,R()*6.283,kind,shade);spots.push([I.id,u,w]);};
 plant(isle('meadow'),SPOTS.tree.x,SPOTS.tree.z,25,4,.6);
 for(const [id,u0,w0,r,n,[lo,hi],kinds]of GROUPS){const I=isle(id),q=feel.list.find(q=>q.I.id===I.id);let made=0;for(let i=0;i<n*14&&made<n;i++){const a=R()*6.283,d=Math.sqrt(R())*r,u=u0+Math.cos(a)*d,w=w0+Math.sin(a)*d,h=lo+(hi-lo)*R();
   if(feel.rim(q,I.x+u,I.z+w)<3.2||taken(id,u,w,2.6)||spots.some(s=>s[0]===id&&Math.hypot(s[1]-u,s[2]-w)<3.1+h*.12))continue;plant(I,u,w,h,kinds[Math.floor(R()*kinds.length)]);made++;}}
 // one tree on every other islet, a little out of the middle
 ISLETS.forEach((I,i)=>{if(I.scale<.33||i%5===3)return;const a=R()*6.283,d=I.r*.22;plant(I,Math.cos(a)*d,Math.sin(a)*d,I.r*(.62+.2*R()),I.shape==='islet1'?1+i%2:4+i%3);});
 return {rows,spots};}
