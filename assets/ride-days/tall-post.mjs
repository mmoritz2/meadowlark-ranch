/* The Tall Post: the rules of a tower of parcels behind the saddle. No drawing and no game in here.
 *
 * The tower is a chain of parcels. Every joint is a soft spring that gives a little when the horse turns, speeds up,
 * stops or lands. The more there is on top, the softer it is. When the whole tower leans too far, the top one goes. */
export const LEAN=.62,          // how far the top may lean (rad) before the uppermost parcel slides off
 GRACE=1.1,                     // after a fall the tower gets this long to come to rest
 REACH=5.2, SLOW=2.6,           // handing over: this near (m) and this slowly (m/s)
 FIND=2.6, FIND_SLOW=4.2;       // picking up a parcel that lies in the grass
export const COUNT=9;
/** what is in the post; `for` is who waits for it, `h` its height and `w` its width in metres */
export const PARCELS=[
 {id:'cheese',h:.17,w:.40,title:'a wheel of cheese'},
 {id:'books',h:.21,w:.38,title:'a stack of books'},
 {id:'crate',h:.27,w:.40,title:'a crate that clucks'},
 {id:'quilt',h:.20,w:.38,title:'a folded quilt'},
 {id:'hat',h:.20,w:.36,title:'a hat box'},
 {id:'teapot',h:.23,w:.29,title:'a teapot, wrapped twice'},
 {id:'cake',h:.17,w:.33,title:'a birthday cake'},
 {id:'jam',h:.18,w:.30,title:'six jars of jam'},
 {id:'letterbox',h:.15,w:.27,title:'a very small box'},
];
const stiff=(n,i)=>Math.max(30,74-5*(n-1-i)),SOFT=.60,DAMP=3.4;
/** a tower of the parcels in `list`, lowest first */
export function createTower(list=[]){
 const joint=()=>({x:0,z:0,vx:0,vz:0}),T={list:[...list],j:list.map(joint),rest:0,t:0};
 const lean=()=>{let x=0,z=0;for(const j of T.j){x+=j.x;z+=j.z;}return {x,z,k:Math.hypot(x,z)};};
 /** side: push to the left in m/s2, along: push forwards, bounce 0..1.  Returns the parcel that fell, or null. */
 function step(dt,{side=0,along=0,bounce=0}={}){
  dt=Math.min(.05,Math.max(0,dt||0));if(!dt||!T.list.length)return null;
  const n=T.list.length,parts=Math.max(1,Math.ceil(dt/.012)),h=dt/parts;let fell=null;
  for(let s=0;s<parts;s++){T.t+=h;T.rest=Math.max(0,T.rest-h);
   const sway=bounce*Math.sin(T.t*7.3)*1.5,nod=bounce*Math.sin(T.t*13.1)*1.1;
   for(let i=0;i<n;i++){const j=T.j[i],k=stiff(n,i);
    j.vx+=(-k*j.x-DAMP*j.vx+(side+sway)*SOFT)*h;j.vz+=(-k*j.z-DAMP*j.vz+(along+nod)*SOFT)*h;j.x+=j.vx*h;j.z+=j.vz*h;}
   if(!fell&&!T.rest){const l=lean();if(l.k>LEAN){fell=T.list.pop();const top=T.j.pop();fell={parcel:fell,x:l.x/l.k,z:l.z/l.k,vx:top.vx,vz:top.vz};T.rest=GRACE;for(const j of T.j){j.vx*=.25;j.vz*=.25;j.x*=.7;j.z*=.7;}break;}}
  }
  return fell;
 }
 /** a jolt: landing after a hop, a bump, a gust */
 function jolt(x=0,z=0){const n=T.j.length;T.j.forEach((j,i)=>{const u=.5+.5*(i+1)/n;j.vx+=x*u;j.vz+=z*u;});}
 function add(parcel){T.list.push(parcel);T.j.push(joint());T.rest=Math.max(T.rest,.6);}
 /** hand out every parcel for one person, wherever it is in the tower */
 function take(who){const out=[];for(let i=T.list.length-1;i>=0;i--)if(T.list[i].for===who){out.push(T.list[i]);T.list.splice(i,1);T.j.splice(i,1);}if(out.length)T.rest=Math.max(T.rest,.8);return out;}
 return {step,jolt,add,take,lean,get list(){return T.list;},get joints(){return T.j;},get resting(){return T.rest>0;}};
}
/** a ditch or a log: how hard the landing shakes the tower. `clean` 0 (in the ditch) .. 1 (a perfect hop) */
export const landing=clean=>({x:(1-clean)*2.1+.25,z:-(1-clean)*1.6-.35});
/** the push the tower feels when a horse of this speed turns: m/s2 to the side */
export const turning=(speed,turn)=>Math.max(-16,Math.min(16,speed*turn));
/** a gust pushes a tower that walks far less than one that canters: whoever slows down when the leaves start to fly keeps it */
export const gust=speed=>.24+.76*Math.max(0,Math.min(1,(Math.abs(speed)-2.3)/2.5));
/** the push when the horse starts or stops: a hard stop is felt, but never throws the tower down by itself */
export const pulling=acc=>-3.6*Math.tanh(acc*.55/3.6);
/** how lively the back is under the tower at this speed */
export const bounce=speed=>{const v=Math.abs(speed);return v<.4?.05:v<3?.22:v<6?.55:v<11?.45:Math.min(1.25,.45+(v-11)*.13);};
/** three stars for all nine, two for six, one for anything that came home at all */
export const stars=(given,all=COUNT)=>given>=all?3:given>=Math.ceil(all*2/3)?2:given>0?1:0;
/** post stamps for the long row of gifts: one for each parcel, two more for the whole tower */
export const stamps=(given,all=COUNT)=>given+(given>=all?2:0);
