/* The birds of Loon Lake: two swans and a few geese. Here is only what they decide, without a single picture:
   where a flock swims next, when the geese go ashore to graze, and how far a horse may come. All numbers in metres and seconds. */
export const FLOCKS=[
 {id:'swans',key:'swan',n:2,small:2,pace:.46,gap:1.5,ashore:0,calls:[38,80]},
 {id:'geese',key:'goose',n:4,small:2,pace:.38,gap:1.15,ashore:.34,calls:[22,55]}];
/** near: they are made; far: they are given back; shy: how close a horse and somebody on foot may come */
export const NEAR=62,FAR=88,SHY={horse:4.6,foot:2.1},DEEP={swan:.27,goose:.33};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/** Is the straight way from a to b all water? `wet(x,z)` says it for one point. */
export function clear(a,b,wet){const n=Math.max(1,Math.ceil(dist(a,b)/.6));for(let i=0;i<=n;i++){const t=i/n;if(!wet(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false;}return true;}
/** The next place on the water: not too near, away from what frightens them, and with nothing in the way. */
export function swimTo(at,box,wet,rnd,{from=null,least=4,most=16}={}){let best=null,score=-1;
 for(let i=0;i<36;i++){const p=[box.minX+(box.maxX-box.minX)*rnd(),box.minZ+(box.maxZ-box.minZ)*rnd()],d=dist(at,p);if(d<(from?2:least)||d>most||!wet(...p)||!clear(at,p,wet))continue;
  const s=from?dist(p,from)-d*.25:rnd();if(s>score){score=s;best=p;}}
 return best;}
/** Where they walk ashore: a dry, free place within a few metres of the water, straight out from where they swim. */
export function landing(at,dry,wet,rnd){for(let i=0;i<48;i++){const a=rnd()*Math.PI*2,s=Math.sin(a),c=Math.cos(a);let r=.5,shore=0;for(;r<13;r+=.5){const w=wet(at[0]+s*r,at[1]+c*r);if(!w){shore=r;break;}}
  if(!shore)continue;const d=shore+2.2+rnd()*2.4;let good=true;for(let q=shore+.4;q<=d+.8&&good;q+=.4)good=dry(at[0]+s*q,at[1]+c*q);if(good)return {edge:[at[0]+s*(shore-.6),at[1]+c*(shore-.6)],land:[at[0]+s*d,at[1]+c*d],turn:a};}
 return null;}
/** The places of the others: swans side by side, geese in a slanting line. `turn` is where the first one looks. */
export function beside(i,gap,turn){const row=Math.ceil(i/2),side=i%2?1:-1,back=gap*(.55+.62*(row-1)),out=gap*.62*row*side;return [out*Math.cos(turn)-back*Math.sin(turn),-out*Math.sin(turn)-back*Math.cos(turn)];}
/** What a flock does when it has finished with the last thing. */
export function next(f,{ashore,night},a,b){if(night)return ashore?{do:'water'}:{do:'rest',sec:12+10*b};if(ashore)return a<.72?{do:'graze',sec:9+9*b}:{do:'water'};if(a<f.ashore)return {do:'ashore'};return a>.80?{do:'rest',sec:5+8*b}:{do:'swim'};}
