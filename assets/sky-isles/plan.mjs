/* The islands above the clouds: where they are, what they are called, and the ways up and down. No browser, no THREE: the baker
   (tools/sky-isles/bake.mjs), the tests and the game all read these numbers.
   Everything up there is counted from the middle of the valley, metre for metre: a place in the sky lies right above the same place
   on the land. OFFSET puts that second sky far away from the valley, where nobody can ride by chance; 0 is the top of the clouds. */
export const OFFSET=Object.freeze([-2800,0,2800]);
/** how far one can fly from the middle, how high above the clouds, and how deep into them before the valley comes back */
export const RADIUS=440,CEILING=124,THROUGH=7;
export const ISLES=Object.freeze([
 {id:'meadow',name:'High Meadow',x:30,z:112,r:84,base:54,deep:64,hue:0},
 {id:'towers',name:'The Nest Towers',x:-206,z:-66,r:54,base:68,deep:66,hue:1},
 {id:'evening',name:'Evening Island',x:132,z:-196,r:60,base:46,deep:52,hue:2}].map(Object.freeze));
export const isle=id=>ISLES.find(i=>i.id===id)||ISLETS.find(i=>i.id===id);
/** The water of High Meadow, counted from the middle of the island: a spring pond, a brook, and the notch in the rim it leaves by. */
export const POND=Object.freeze({x:-14,z:-22,rx:13,rz:9.5,level:1.15,deep:1.15});
export const BROOK=Object.freeze([[-4,-14],[5,-7],[9,3],[18,9],[31,10],[41,17],[52,19],[63,25],[84,31]].map(Object.freeze));
export const BROOK_HALF=1.35;
/** the nearest point of the brook: metres to it, metres it has run there, its whole length */
export const along=(x,z,P=BROOK)=>{let best=1e9,t=0,run=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],u=b[0]-a[0],v=b[1]-a[1],l=Math.hypot(u,v),q=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(l*l))),d=Math.hypot(x-a[0]-u*q,z-a[1]-v*q);if(d<best){best=d;t=run+l*q;}run+=l;}return [best,t,run];};
/** the place of the brook after so many metres, and where it is going */
export const brookAt=(t,P=BROOK)=>{for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],u=b[0]-a[0],v=b[1]-a[1],l=Math.hypot(u,v);if(t<=l||i===P.length-1)return {x:a[0]+u*t/l,z:a[1]+v*t/l,dx:u/l,dz:v/l};t-=l;}};
const slope=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k);};
/** how high the water of the brook stands over the foot of the island (the baker digs its bed by the same words) */
export const brookLevel=t=>POND.level-.02*t-.55*slope(30,44,t)-.35*slope(60,66,t);
/** level ground made for something to stand on: the old tree's hill, the two towers, the fire place of Evening Island */
export const SPOTS=Object.freeze({tree:{isle:'meadow',x:-30,z:26,r:3.2},tall:{isle:'towers',x:-4,z:-6,r:6.6},small:{isle:'towers',x:24,z:20,r:5.2},ring:{isle:'evening',x:-16,z:0,r:8}});
/** the small pieces of land that float between the three: which of the three baked shapes (each about ISLET_R wide), where, how much
    smaller, how it is turned. One can land on every one of them. */
export const ISLET_R=26;
export const SHAPES=Object.freeze([0,1,2].map(i=>Object.freeze({id:'islet'+i,islet:true,r:ISLET_R,base:0,deep:[34,46,28][i],hue:i,x:0,z:0})));
export const ISLETS=Object.freeze([[0,-62,50,76,.46,.4],[1,-84,62,64,.36,2.1],[2,-124,57,24,.30,4.0],[1,-132,70,-4,.44,1.2],[0,-146,76,-28,.34,5.2],
 [2,124,50,40,.42,.9],[0,140,59,-2,.33,3.3],[1,120,48,-52,.38,2.6],[2,158,43,-92,.30,1.7],[1,34,62,-176,.36,.3],[0,-22,70,-150,.44,2.2],[2,-76,76,-134,.33,4.4],[1,-130,68,-120,.29,.8],[2,96,68,176,.27,5.5],[0,-34,44,212,.30,1.1]]
 .map(([shape,x,y,z,scale,turn],i)=>Object.freeze({id:'small'+(i+1),name:'Above the clouds',islet:true,shape:'islet'+shape,x,z,base:y,scale,turn,r:ISLET_R*scale})));

/* ---- the ways up and down ----
   Three warm winds rise out of the valley, each a stone's throw outside the rim of an island as seen from above, so that nobody comes
   up through its rock. In a warm wind the sky is open: past WAY_UP metres a rider is in the clouds, and above them after that. */
const F=Object.freeze;
export const WINDS=F([F({id:'home',name:'The pasture wind',x:-97,z:42,to:'meadow',balloon:F([-109,49])}),F({id:'west',name:'The west wind',x:-103,z:-68,to:'towers',balloon:F([-92,-76])}),F({id:'east',name:'The ford wind',x:88,z:-106,to:'evening',balloon:F([98,-98])})]);
export const WIND_R=8.5,WAY_UP=54,WIND_TOP=78,FALL_TO=38;
/** metres a second that a warm wind lifts, x and z from its middle, y over the ground */
export const lift=(x,z,y)=>{const d=Math.hypot(x,z)/WIND_R;return d>=1?0:(1-d*d*.55)*(y<3?6+y*1.6:10.8);};
export const windAt=(x,z,r=WIND_R)=>WINDS.find(w=>Math.hypot(x-w.x,z-w.z)<r)||null;
export const nearestWind=(x,z)=>WINDS.reduce((a,w)=>Math.hypot(x-w.x,z-w.z)<Math.hypot(x-a.x,z-a.z)?w:a);
/** no tree of the random woods stands in a warm wind or under a balloon */
export const ISLE_GLADES=F(WINDS.flatMap(w=>[F({x:w.x,z:w.z,r:8,trees:true}),F({x:w.balloon[0],z:w.balloon[1],r:5,trees:true})]));
/** where the balloon stands on High Meadow, and where one steps out of it (island-local) */
export const LANDING=F({isle:'meadow',x:34,z:48,out:F([29.5,45.5]),turn:-2.2});

/* ---- what is remembered: s.skyIsles={up,seen:{meadow,towers,evening},feathers:{id:1},mare} ---- */
export const FEATHERS=F([['meadow',-22,31],['meadow',58,14],['meadow',-52,-24],['towers',-4,-6],['towers',24,20],['towers',-28,-22],['evening',-16,0],['evening',34,-12],['evening',-20,38]].map(([isle,x,z],i)=>F({id:'f'+(i+1),isle,x,z,turn:+(i*2.4%6.283).toFixed(2)})));
export function clean(r){const o={up:0,seen:{},feathers:{},mare:0};if(!r||typeof r!=='object')return o;o.up=Math.max(0,Math.min(999,Math.floor(+r.up)||0));for(const i of ISLES)if(r.seen?.[i.id])o.seen[i.id]=1;for(const f of FEATHERS)if(r.feathers?.[f.id])o.feathers[f.id]=1;if(r.mare)o.mare=1;return o;}
export const found=r=>FEATHERS.filter(f=>r.feathers[f.id]).length;
