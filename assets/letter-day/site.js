/* Where the letterboxes stand on the real ground: along the same roads as the winter lights, never in water, in a
   wall, in a trunk or where a lantern of the winter feast already stands. */
import {roadLines,placePosts,lengthOf} from '../wreath-road/road.mjs?v=wreath-road-4';
import {surveyRoom} from '../wreath-road/site.js?v=quick-load-1';
import {ROUNDS,BENCH} from './rules.mjs?v=letters-1';
export function survey(G){
 const W=G.world,room=surveyRoom(G),roads={};for(const t of G.worldPaths?.tracks||[])roads[t.id]=t.pts;
 const lines=roadLines({ground:W.groundPaths||[],roads}),taken=(G.wreathRoad?.feast?.posts||[]).map(p=>[p.x,p.z]);
 const free=(x,z)=>taken.some(p=>Math.hypot(p[0]-x,p[1]-z)<2.4)?0:room(x,z,{own:2});
 const rounds=ROUNDS.map(q=>{
  const line=q.back?[...lines[q.road]].reverse():lines[q.road],n=q.boxes.length,ends=[9,5],o={spacing:(lengthOf(line)-ends[0]-ends[1])/(n-1),side:q.side,offset:3.1,ends};
  let posts=placePosts(line,{...o,room:free});if(posts.length<n)posts=placePosts(line,{...o,room:(x,z,p)=>Math.max(.001,free(x,z,p))});
  return {...q,line,posts};});
 // the bench: dry ground at the water, as near as can be to the place it always had
 let bench=null;for(let r=0;r<=9&&!bench;r+=.75)for(let k=0;k<(r?12:1);k++){const x=BENCH.x+Math.cos(k*Math.PI/6)*r,z=BENCH.z+Math.sin(k*Math.PI/6)*r;if(room(x,z,{own:1.2})>.4){bench={x,z,y:W.groundH(x,z),look:BENCH.look,r:BENCH.r};break;}}
 return {lines,rounds,room,bench:bench||{x:BENCH.x,z:BENCH.z,y:W.groundH(BENCH.x,BENCH.z),look:BENCH.look,r:BENCH.r}};
}
