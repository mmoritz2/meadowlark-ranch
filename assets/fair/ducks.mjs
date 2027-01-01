/* Ducks on a string: a tin trough in the shape of a racecourse, nine wooden ducks that swim round it, and a hook on a string that swings when
   the hand is in a hurry. Metres and seconds, seen from the player: x to the right, z away. What is drawn stands in stage.js. */
const hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2;
export const TROUGH={half:.52,round:.27,wide:.19,flow:.135},LAP=4*TROUGH.half+TAU*TROUGH.round;
/** Worth, pace and size. The golden one is quick and its ring is small. Everybody can see which is which. */
export const KINDS=Object.freeze([{worth:1,pace:.85,ring:.030,col:'red'},{worth:2,pace:1.1,ring:.026,col:'blue'},{worth:3,pace:1.5,ring:.022,col:'gold'}].map(Object.freeze));
const WHO=[0,1,0,2,0,1,0,1,0];
/** The place on the middle line after `s` metres, and the way the water runs there. */
export function along(s){const {half:a,round:r}=TROUGH;s=((s%LAP)+LAP)%LAP;if(s<2*a)return [-a+s,r,1,0];s-=2*a;const q=Math.PI*r;if(s<q){const w=s/r;return [a+Math.sin(w)*r,Math.cos(w)*r,Math.cos(w),-Math.sin(w)];}s-=q;if(s<2*a)return [a-s,-r,-1,0];s-=2*a;const w=s/r;return [-a-Math.sin(w)*r,-Math.cos(w)*r,-Math.cos(w),Math.sin(w)];}
export const HOOK={string:.30,up:.34,low:.085,ring:.085,fast:1.9};   // heights over the water
export function createDucks({sec=45}={}){
 const S={left:sec,points:0,caught:0,t:0,done:false,hit:'',ducks:WHO.map((k,i)=>({i,k:KINDS[k],s:i*LAP/WHO.length,side:0,out:0,x:0,z:0,way:0,bob:i*1.7})),rod:{x:0,z:0},hook:{x:0,z:0,h:HOOK.up,vx:0,vz:0,ox:0,oz:0},held:null,hand:0};
 const lay=d=>{const [x,z,ax,az]=along(d.s),off=.045*Math.sin(d.s*2.3+d.i*2);d.x=x-az*off;d.z=z+ax*off;d.way=Math.atan2(ax,az)+.35*Math.sin(S.t*.9+d.i);};S.ducks.forEach(lay);
 /** aim: where the hand wants the rod to be, down: whether the hook is let down. */
 S.step=(dt,aim,down)=>{S.hit='';for(let left=Math.min(dt,.1);left>1e-6&&!S.done;left-=.005){const h=Math.min(left,.005);S.t+=h;S.left-=h;if(S.left<=0){S.left=0;S.done=true;}
   const R=S.rod,H=S.hook,tx=cl(aim?.x??R.x,-.9,.9),tz=cl(aim?.z??R.z,-.5,.5),dx=tx-R.x,dz=tz-R.z,d=hyp(dx,dz),go=Math.min(d*Math.min(1,16*h),HOOK.fast*h);if(d>1e-5){R.x+=dx/d*go;R.z+=dz/d*go;}
   // the string: the hook hangs after the rod and swings on when the rod stops
   const w=9.81/HOOK.string,c=7.6;H.vx+=(w*(R.x-H.x)-c*H.vx)*h;H.vz+=(w*(R.z-H.z)-c*H.vz)*h;H.x+=H.vx*h;H.z+=H.vz*h;const ox=H.x-R.x,oz=H.z-R.z,o=hyp(ox,oz);if(o>.17){H.x=R.x+ox/o*.17;H.z=R.z+oz/o*.17;}H.ox=H.x-R.x;H.oz=H.z-R.z;
   const want=down&&!S.held?HOOK.low:HOOK.up;H.h+=cl(want-H.h,-.9*h,.75*h);
   // nobody swims through the one in front: who comes too near goes on at the pace of that one
   const at=a=>((a.s%LAP)+LAP)%LAP,row=S.ducks.filter(a=>a.out<=0&&S.held!==a).sort((p,q)=>at(p)-at(q)),pace=row.map(a=>a.k.pace);
   for(let n=0;n<2;n++)for(let i=row.length-1;i>=0;i--){const b=(i+1)%row.length,gap=(at(row[b])-at(row[i])+LAP)%LAP;if(b!==i&&gap<.17)pace[i]=Math.min(pace[i],pace[b]*cl((gap-.10)/.07,.2,1));}
   row.forEach((a,i)=>{a.s+=TROUGH.flow*pace[i]*h;});
   for(const a of S.ducks){if(a.out>0){a.out-=h;if(a.out<=0){const free=!row.some(b=>{const g=Math.abs(at(b)-LAP*.5);return g<.17;});if(free){a.s=LAP*.5;lay(a);}else a.out=.1;}}else if(S.held===a){a.x=H.x;a.z=H.z;if(H.h>=HOOK.up-.01){S.hand+=h;if(S.hand>.75){S.hand=0;S.points+=a.k.worth;S.caught++;S.hit='basket';S.held=null;a.out=2.4;}}}else lay(a);}
   if(!S.held&&down&&H.h<HOOK.ring+.03)for(const a of row)if(hyp(a.x-H.x,a.z-H.z)<a.k.ring){S.held=a;S.hit='catch';break;}}
  return S;};
 return S;}
