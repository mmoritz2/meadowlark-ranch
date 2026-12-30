/* The view on the way behind the water: a step behind the rider, along the bend of the way, with the falling water on the open side.
   The ordinary camera needs eight metres behind the horse; in here there are four. While `on` is true the
   riding camera of course-guide.js steps aside. */
import {AT,WAY} from './plan.mjs?v=1';
const LEN=[0];for(let i=1;i<WAY.length;i++)LEN.push(LEN[i-1]+Math.hypot(WAY[i][0]-WAY[i-1][0],WAY[i][1]-WAY[i-1][1]));
const ALL=LEN.at(-1),IN=[4.6,ALL-3.6];
/** the place on the way t metres from its west end, and its direction to the east */
export function on(t){let i=1;while(i<WAY.length-1&&t>LEN[i])i++;const a=WAY[i-1],b=WAY[i],l=LEN[i]-LEN[i-1],k=(t-LEN[i-1])/l;return {x:a[0]+(b[0]-a[0])*k,z:a[1]+(b[1]-a[1])*k,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l};}
/** how far along the way a place is, and how far beside it */
export function along(x,z){let best={d:1e9,t:0};for(let i=1;i<WAY.length;i++){const a=WAY[i-1],b=WAY[i],u=b[0]-a[0],v=b[1]-a[1],l=LEN[i]-LEN[i-1],k=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(l*l))),d=Math.hypot(x-a[0]-u*k,z-a[1]-v*k);if(d<best.d)best={d,t:LEN[i-1]+l*k};}return best;}
export function createWayView(G,falls){
 const T=G.THREE,W=G.world,cam=G.camera,floor=falls.floor,other=()=>G.followCam?.yielding?.()||G.dialogue?.speaker||G.dialogue?.framing||G.photoStudio?.state||G.rideDays?.state||G.showDay?.state||document.body.classList.contains('posing'),eye=new T.Vector3(),look=new T.Vector3();let way=0,run=0,on_=false,yaw=0,was=null;
 G.on('camera',({camLook,dt})=>{
  const P=G.horse?.player;if(!falls.built||!P?.mesh||Math.abs(P.pos.x-AT.x)>18||Math.abs(P.pos.z-AT.z+5)>6||other()){on_=false;return false;}
  const x=P.pos.x-AT.x,z=P.pos.z-AT.z,q=along(x,z),inside=q.d<2.5&&q.t>IN[0]-(on_?.8:0)&&q.t<IN[1]+(on_?.8:0);if(!inside||P.y>2.5){on_=false;return false;}
  const at=on(q.t),fx=Math.sin(P.heading),fz=Math.cos(P.heading),f=fx*at.dx+fz*at.dz;if(!on_||!way){way=f<0?-1:1;run=way;yaw=0;was=null;}else if(f*way<-.35)way=-way;on_=true;run+=(way-run)*(1-Math.exp(-2.6*dt));
  // `run` swings from one way to the other when the rider turns round; the eye stays by the back wall all the while
  const e=on(Math.max(-3,Math.min(ALL+3,q.t-run*3.7))),inn=.62+.5*(1-Math.abs(run)),ex=e.x+e.dz*inn,ez=e.z-e.dx*inn,ground=(a,b)=>{const h=floor(a+AT.x,b+AT.z);return h>-50?h:W.groundH(a+AT.x,b+AT.z);},gy=ground(x,z);
  eye.set(ex+AT.x,Math.max(ground(ex,ez)+1.75,Math.min(gy+2.25,ground(ex,ez)+2.55)),ez+AT.z);
  const o=on(Math.max(0,Math.min(ALL,q.t+run*2.6))),out=.85+2.3*Math.exp(-(((x-run*1.2)/3.4)**2));   // right behind the water one looks out through it
  look.set((x*.55+o.x*.45)-o.dz*out+AT.x,gy+P.y+1.62,(z*.55+o.z*.45)+o.dx*out+AT.z);
  // whoever drags the picture looks about; let go, and the view comes slowly back to the way
  const orbit=W.camOrbit?.yaw||0;if(W.camOrbit?.dragging&&was!==null)yaw=Math.max(-1.7,Math.min(1.7,yaw+orbit-was));else yaw*=Math.exp(-.9*dt);was=orbit;
  const c=Math.cos(yaw),s=Math.sin(yaw),lx=look.x-eye.x,lz=look.z-eye.z;look.x=eye.x+lx*c+lz*s;look.z=eye.z-lx*s+lz*c;
  const k=1-Math.exp(-4.2*dt);cam.position.lerp(eye,k);camLook.lerp(look,1-Math.exp(-5.5*dt));cam.lookAt(camLook);if(Math.abs(cam.fov-60)>.05){cam.fov+=(60-cam.fov)*Math.min(1,dt*2.5);cam.updateProjectionMatrix();}
  return true;});
 return {get on(){return on_;}};
}
