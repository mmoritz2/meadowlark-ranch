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

/* ---- the two broken towers ----
   Round, a wall as thick as an arm is long, one side fallen in. `gap` is where the wall is lowest, `door` where one rides in,
   `nest` how high the nest lies over the floor. Angles are counted from +z toward +x, as everywhere in the game. */
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const TOWERS=Object.freeze([{id:'tall',spot:'tall',R:4.6,wall:.95,high:15.2,low:8.9,gap:1.9,door:.35,half:1.35,spring:2.25,nest:9.1,bowl:2.75},
 {id:'small',spot:'small',R:3.5,wall:.80,high:7.8,low:4.4,gap:-1.0,door:2.5,half:1.0,spring:1.3,nest:4.7,bowl:2.05}].map(o=>Object.freeze({...o,x:isle('towers').x+SPOTS[o.spot].x,z:isle('towers').z+SPOTS[o.spot].z})));
/** how high the wall still stands in a direction */
export const wallTop=(t,a)=>t.low+(t.high-t.low)*slope(.45,2.1,Math.abs(wrap(a-t.gap)))+.42*Math.sin(a*3+t.R)+.30*Math.sin(a*7+1);
/** half the width of the doorway at a height, 0 above it */
export const doorHalf=(t,y,more=0)=>y<t.spring?t.half+more:Math.sqrt(Math.max(0,(t.half+more)**2-(y-t.spring)**2));
/** metres of air between a point (x and z from the middle of the tower, y over its floor) and its wall or its nest */
export function towerAir(t,x,y,z){const d=Math.hypot(x,z),a=Math.atan2(x,z);let m=Math.max(Math.abs(d-t.R+t.wall/2)-t.wall/2,y-wallTop(t,a),-1-y);
 if(y<t.spring+t.half&&d>.5){const w=Math.abs(wrap(a-t.door))*t.R,h=doorHalf(t,y);if(w<h)m=Math.max(m,h-w);}
 return Math.min(m,Math.max(d-t.R+t.wall,Math.abs(y-t.nest)-.35));}
/** keeps a body on the floor out of the wall, and lets it through the door; `pad` is half its width */
export function towerStop(t,p,pad){const x=p.x-t.x,z=p.z-t.z,d=Math.hypot(x,z),inner=t.R-t.wall;if(d>t.R+pad||d<inner-pad||d<.01)return false;const a=Math.atan2(x,z),off=wrap(a-t.door)*d;
 if(Math.abs(off)<t.half){const lim=t.half-pad;if(Math.abs(off)<=lim)return false;const b=t.door+Math.sign(off)*Math.max(0,lim)/d;p.x=t.x+Math.sin(b)*d;p.z=t.z+Math.cos(b)*d;return true;}
 const r=d>inner+t.wall/2?t.R+pad:inner-pad;p.x=t.x+x/d*r;p.z=t.z+z/d*r;return true;}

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
export const LANDING=F({isle:'meadow',x:34,z:48,out:F([37.5,42.6]),turn:-1.87});

/** the ring on Evening Island: nine stones, one for each feather, open where one rides in (island-local; `turn` is where the cut face looks) */
export const STANDING=F([1.15,1.55,1.30,1.85,2.25,1.70,1.40,1.60,1.10].map((high,i)=>{const a=Math.PI/2+.62+i*(2*Math.PI-1.24)/8;return F({x:+(SPOTS.ring.x+Math.sin(a)*6.4).toFixed(2),z:+(SPOTS.ring.z+Math.cos(a)*6.4).toFixed(2),turn:+(a+Math.PI).toFixed(3),high,wide:+(.78+.16*((i*5)%3)).toFixed(2)});}));

/* ---- what is remembered: s.skyIsles={up,seen:{meadow,towers,evening},feathers:{id:1},mare} ---- */
export const FEATHERS=F([
 ['meadow',-24,31,0,'It lay in the grass under the old tree, as if somebody had tucked it in.','under the old tree on the High Meadow'],
 ['meadow',58,13,0,'One more step, and the brook would have taken it over the edge.','where the brook falls over the edge'],
 ['small3',0,0,0,'The wind has put it down on the smallest rock, very gently.','on a little rock between the High Meadow and the towers'],
 ['towers',-4,-6,9.1,'The gryphlings wanted to keep it. They have let you have it all the same.','in the big nest in the tall tower'],
 ['towers',24,20,4.7,'Somebody small has slept on it. It is still warm.','in the nest in the small tower'],
 ['small12',0,0,0,'Gold leaves everywhere, and one feather as blue as the sky.','on a golden rock behind the towers'],
 ['evening',-16,0,0,'Right in the middle of the ring, where the last sun falls.','in the ring on Evening Island'],
 ['evening',34,-12,0,'It was caught in the grass and wanted to fly on.','on the far side of Evening Island'],
 ['small6',0,0,0,'From up here you can see all three islands at once.','on a golden rock between the High Meadow and Evening Island']
].map(([isle,x,z,up,say,hint],i)=>F({id:'f'+(i+1),isle,x,z,up,say,hint,turn:+(i*2.4%6.283).toFixed(2)})));
/** how near one has to come, in the air as on the ground */
export const REACH=3.8;
export const NUMBERS=F(['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine']);
/** The mare of the high clouds, and what she says without a word */
export const MARE=F({key:'cirrus',isle:'meadow',x:14,z:36,turn:1.1,gift:F({c:900,g:6})});
export function meeting(k){const n=found(k),left=FEATHERS.filter(f=>!k.feathers[f.id]);
 if(n>=FEATHERS.length)return {title:'All nine of them',lines:['She smells every single feather. Then she opens her wings, very slowly, and you put them back where they belong.','A small wind goes through the grass. Not one is missing now.'],small:'',done:true};
 if(!n)return {title:'Cirrus',lines:['A mare as blue as the high sky, with thin white clouds drawn out over her sides. She opens one wing, and now you see it: feathers are missing.','The last storm has blown nine of them all over the islands. They shine in the grass, so you can see them from afar.'],small:'Some lie where only wings can go.',done:false};
 return {title:NUMBERS[n]+(n===1?' feather':' feathers')+' of nine',lines:['She counts them with her nose. '+(left.length===1?'Only one is missing now.':NUMBERS[left.length]+' are still missing.'),'She looks out over the clouds for a long time. '+(left.length===1?'It must be ':'One must be ')+left[0].hint+'.'],small:'',done:false};}
export const LETTER=F({id:'wind-1',from:'Wick the Almanac-Keeper',title:'It is blowing upward',body:'In my book there are winds from the north, the south, the east and the west. Now I need a new page. Near your big pasture there is a wind that blows UP! Leaves go into it and do not come down again, and the birds go round and round in it as if somebody had invited them. I have moored an old balloon beside it. I would go and look myself, but my knees and a balloon basket are no friends. With wings it must be easy. Will you tell me what is up there?'});
export const windLetter=l=>l?.id===LETTER.id&&l.from===LETTER.from&&l.title===LETTER.title&&l.body===LETTER.body?LETTER:null;
export function clean(r){const o={up:0,seen:{},feathers:{},mare:0};if(!r||typeof r!=='object')return o;o.up=Math.max(0,Math.min(999,Math.floor(+r.up)||0));for(const i of ISLES)if(r.seen?.[i.id])o.seen[i.id]=1;for(const f of FEATHERS)if(r.feathers?.[f.id])o.feathers[f.id]=1;if(r.mare)o.mare=1;return o;}
export const found=r=>FEATHERS.filter(f=>r.feathers[f.id]).length;
