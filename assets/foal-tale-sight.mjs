/* A clear view. Reeds and rushes are lovely round the edge of a picture and a nuisance in the middle of it: whatever is
 * tall and stands right before the eye, or between the eye and a face, bends down out of the way for as long as the
 * picture lasts, and stands up again afterwards. One rule for every camera place of the tale. */
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
/* near: metres before the eye that stay free. eye and face: half the width of the free way at either end; a face is
 * wider than itself, for the chest that breathes belongs to it. low: how far under a face the free way still reaches. */
export const SIGHT=Object.freeze({near:2.1,eye:.16,face:.46,low:.34,under:.30,every:.22});
/** A plant is {x,z, tx,tz (where its tip is), y (its foot), top (its tip), r (how far its leaves reach)}.
 * eye {x,y,z}, look {x,z} the way the eye looks, faces [{x,y,z}]. True when it has to go. */
export function inTheWay(p,eye,look,faces){
 for(let k=0;k<=4;k++){
  const s=k/4,x=mix(p.x,p.tx??p.x,s),z=mix(p.z,p.tz??p.z,s),y=mix(p.y,p.top,s),dx=x-eye.x,dz=z-eye.z,d=Math.hypot(dx,dz);
  // right before the eye: everything that comes up into the picture there
  if(d<SIGHT.near&&y>eye.y-SIGHT.under-.22*d&&(d<.35||dx*look.x+dz*look.z>d*.25))return true;
  // between the eye and a face
  for(const f of faces){const fx=f.x-eye.x,fz=f.z-eye.z,l=Math.hypot(fx,fz);if(l<.3)continue;const t=(dx*fx+dz*fz)/(l*l);if(t<=0||t*l>l-.12)continue;const off=Math.abs(dx*fz-dz*fx)/l;if(off<mix(SIGHT.eye,f.r??SIGHT.face,t)+(p.r||0)&&y>mix(eye.y-.1,f.y-(f.low??SIGHT.low),t))return true;}
 }
 return false;
}
/** The eye glides from a to b, e of the way (0..1), and her head is in between: the way bends round it, so that nobody
 * ever looks out of a helmet. Moves eye and gives it back. Nothing happens when a or b is close to her on purpose. */
export function roundHead(eye,a,b,e,head,room=1.35){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l2=dx*dx+dy*dy+dz*dz,far=p=>Math.hypot(p.x-head.x,p.y-head.y,p.z-head.z);if(l2<.04||e<=0||e>=1||far(a)<room||far(b)<room)return eye;
 const s=clamp(((head.x-a.x)*dx+(head.y-a.y)*dy+(head.z-a.z)*dz)/l2),px=a.x+dx*s-head.x,py=a.y+dy*s-head.y,pz=a.z+dz*s-head.z,d=Math.hypot(px,py,pz);if(d>=room||s<=0||s>=1)return eye;
 // straight through her: then past her on the side, level
 const h=Math.hypot(dx,dz)||1,n=clamp(d/.35),qx=mix(dz/h,d>1e-4?px/d:0,n),qy=mix(0,d>1e-4?py/d:0,n),qz=mix(-dx/h,d>1e-4?pz/d:0,n),q=Math.hypot(qx,qy,qz)||1,l=Math.sqrt(l2),w=Math.exp(-(((e-s)*l/1.5)**2))*Math.min(1,e*l*1.6,(1-e)*l*1.6),k=(Math.sqrt(room*room)-d)*w/q;
 eye.x+=qx*k;eye.y+=qy*k;eye.z+=qz*k;return eye;
}
/* The rushes of the land itself, by the names they are drawn under. Trees, hedges and fences are not touched. */
const TALL=/reed|rush|cattail|bulrush|sedge|flora_brack/i;
/** beds(): the reeds of the tale, each {plants():[…], bend(i,k)}. Everything else is looked for in the scene. */
export function createClearSight({THREE:T,scene,beds=()=>[],ground=()=>0}){
 const m=new T.Matrix4(),box=new T.Vector3(),bent=new Map();let banks=null,rest=0,bankT=0;
 const key=(o,i)=>o.uuid+'|'+i;
 function find(){banks=[];scene?.traverse?.(o=>{if(!o.isInstancedMesh||!TALL.test(o.name||'')&&!TALL.test(o.geometry?.name||''))return;if(o.userData.taleReeds)return;const g=o.geometry;if(!g)return;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;b.getSize(box);if(!(box.y>.3))return;banks.push({o,h:b.max.y,r:Math.min(.35,Math.max(box.x,box.z)*.3)});});}
 const shownNow=o=>{for(let q=o;q;q=q.parent)if(q.visible===false)return false;return true;};
 function wild(eye){                                       // [the plants of the land round the eye]
  const out=[];for(const b of banks){const o=b.o;if(!o.parent||!shownNow(o))continue;const a=o.instanceMatrix.array,w=o.matrixWorld.elements,n=Math.min(o.count,a.length/16);for(let i=0;i<n;i++){const k=i*16,x=a[k+12]+w[12],z=a[k+14]+w[14];if(Math.abs(x-eye.x)>13||Math.abs(z-eye.z)>13)continue;const sy=Math.hypot(a[k+4],a[k+5],a[k+6]);if(sy<.05)continue;const h=b.h*sy;if(h<.42)continue;const y=a[k+13]+w[13],lx=a[k+4]/sy,ly=a[k+5]/sy,lz=a[k+6]/sy;out.push({o,i,x,z,y,tx:x+lx*h,tz:z+lz*h,top:y+Math.max(.2,ly)*h,r:b.r*Math.hypot(a[k],a[k+1],a[k+2])});}}
  return out;}
 const hold=(e,k)=>{if(e.bend){e.bend(e.i,k);return;}const o=e.o;if(!o.parent)return;m.fromArray(e.was);if(k<1){const c=Math.max(.0001,k),E=m.elements;for(const q of [4,5,6])E[q]*=c;if(k<.02)for(const q of [0,1,2,8,9,10])E[q]*=.0001;}o.setMatrixAt(e.i,m);o.instanceMatrix.needsUpdate=true;};
 const still=e=>{if(e.bend)return true;const a=e.o.instanceMatrix.array,k=e.i*16;return Math.abs(a[k+12]-e.was[12])<1e-4&&Math.abs(a[k+14]-e.was[14])<1e-4;};   // somebody else may have laid the bank anew
 function begin(p,cut){const k=p.bed?p.bed.id+'|'+p.i:key(p.o,p.i);let e=bent.get(k);if(e&&!still(e)){bent.delete(k);e=null;}if(!e){e={i:p.i,k:1,to:0,bend:p.bed?.bend||null,o:p.o||null,was:p.bed?null:p.o.instanceMatrix.array.slice(p.i*16,p.i*16+16)};bent.set(k,e);}e.to=0;if(cut)e.k=0;if(cut)hold(e,0);return k;}
 return {
  /** While the tale holds the camera. views: [{eye,at}], where the eye is and where it is going. cut: the picture has
   * just changed at once, so what stood up again is bent anew before anybody sees it. */
  look(dt,{views,faces,cut=false,beds:tale=true}){
   rest-=dt;bankT-=dt;if(!banks||bankT<0){bankT=20;find();}if(cut)for(const e of bent.values())e.to=1;
   if(!cut&&rest>0)return;rest=SIGHT.every;const land=wild(views[0].eye),lists=tale?beds().map(b=>[b,b.plants()]):[];
   for(const {eye,at}of views){const l=Math.hypot(at.x-eye.x,at.z-eye.z)||1,look={x:(at.x-eye.x)/l,z:(at.z-eye.z)/l},seen=faces(eye,look);
    for(const p of land)if(inTheWay(p,eye,look,seen))begin(p,cut);
    for(const [bed,l]of lists)l.forEach((p,i)=>{p.i=i;p.bed=bed;if(inTheWay(p,eye,look,seen))begin(p,cut);});}
   if(cut)for(const [k,e]of bent)if(e.to===1){e.k=1;if(still(e))hold(e,1);bent.delete(k);}
  },
  /** Once a frame: they bend and stand up softly. */
  tick(dt){for(const [k,e]of bent){if(e.k!==e.to){e.k=e.k<e.to?Math.min(e.to,e.k+dt*1.1):Math.max(e.to,e.k-dt*2.6);if(still(e))hold(e,e.k);}else if(e.to===1)bent.delete(k);}},
  /** The picture is over: they stand up again. at once, or softly. */
  release(soft=false){rest=0;for(const e of bent.values()){e.to=1;if(!soft&&e.k!==1){e.k=1;if(still(e))hold(e,1);}}if(!soft)bent.clear();},
  get bent(){return bent.size;},find,banks:()=>banks,wild:eye=>{if(!banks)find();return wild(eye);}
 };
}
