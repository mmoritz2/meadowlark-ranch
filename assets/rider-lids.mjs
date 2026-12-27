/* Her eyelids. The rider's face came without a way to close its eyes; here the skin between the lash line and the crease
   slides down over the ball of the eye, as lids do, and the lashes go with it. Measured on Rain's head as it is bound
   (metres; degrees round the middle of the eye). Only the few hundred points that move are sent to the graphics card. */
const EYE=[.0333,1.7298,.0253],FOLD=11.5,RAD=Math.PI/180;
/** Across the eye from the nose outwards: angle, upper lash line, lower lash line. */
export const RIM=Object.freeze([[-31,-15,-15],[-29,-16.5,-22],[-25,-4.7,-19.1],[-21,1.4,-20.6],[-17,5.4,-21.6],[-13,8.3,-22.4],[-9,10.2,-23.1],[-5,11.9,-23.5],[-1,13,-23.6],[3,13.5,-23.5],[7,13.6,-23.4],[11,13.4,-23],[15,13,-22.5],[19,12.3,-21.8],[23,11.4,-21],[27,10.3,-20],[31,8.9,-18.9],[35,7.1,-17.6],[39,5,-15.9],[43,2.4,-13.7],[47,-.4,-10.9],[53,-5.5,-5.5]]);
/** Upper and lower line at an angle; null beside the eye. */
export function rimAt(a){if(!(a>RIM[0][0]&&a<RIM[RIM.length-1][0]))return null;let i=1;while(RIM[i][0]<a)i++;const p=RIM[i-1],q=RIM[i],f=(a-p[0])/(q[0]-p[0]);return [p[1]+(q[1]-p[1])*f,p[2]+(q[2]-p[2])*f];}
/** How far a point turns down when the eye is shut, in degrees; 0 = it stays. */
export function lidTurn(az,el,r,lash=false){const e=rimAt(az);if(!e)return 0;const [u,l]=e,shut=-(u-l)*1.03;if(lash)return shut*.93;if(r>.0285||el<(u+l)/2||el>=u+FOLD)return 0;return shut*(1-Math.min(1,Math.max(0,(el-u)/FOLD)));}
export function createLids(T,rig){
 const parts=rig?.rain109?.parts,list=[];if(!parts)return null;
 for(const name of ['head','eyelashes']){const mesh=parts.get(name);if(!mesh)continue;const from=mesh.geometry,p=from.attributes.position,n=from.attributes.normal,at=[],set=[];
  if(p.isInterleavedBufferAttribute||!p.array||!n?.array)return null;
  for(let i=0;i<p.count;i++){const s=p.getX(i)<0?-1:1,x=p.getX(i)*s-EYE[0],y=p.getY(i)-EYE[1],z=p.getZ(i)-EYE[2],r=Math.hypot(x,y,z);if(r>.045||z<0)continue;const az=Math.atan2(x,z),el=Math.atan2(y,Math.hypot(x,z)),d=lidTurn(az/RAD,el/RAD,r,name==='eyelashes')*RAD;if(Math.abs(d)<1e-4)continue;at.push(i);set.push(s,az,el,r,d,n.getX(i),n.getY(i),n.getZ(i));}
  if(!at.length)continue;const g=new T.BufferGeometry();for(const k in from.attributes)g.setAttribute(k,k==='position'||k==='normal'?new T.BufferAttribute(from.attributes[k].array.slice(),3,from.attributes[k].normalized):from.attributes[k]);g.setIndex(from.index);for(const q of from.groups)g.addGroup(q.start,q.count,q.materialIndex);g.boundingBox=from.boundingBox;g.boundingSphere=from.boundingSphere;g.userData=from.userData;
  const runs=[];for(const i of at){const l=runs[runs.length-1];if(l&&i-l[1]<48)l[1]=i;else runs.push([i,i]);}
  mesh.geometry=g;list.push({mesh,from,g,at,set,runs});}
 if(!list.length)return null;let now=0;
 function close(k){k=Math.max(0,Math.min(1,k));if(Math.abs(k-now)<.004&&!(k===0&&now)&&!(k===1&&now<1))return;now=k;
  for(const {g,at,set,runs}of list){const p=g.attributes.position,n=g.attributes.normal;
   for(let j=0;j<at.length;j++){const o=j*8,s=set[o],az=set[o+1],el=set[o+2]+set[o+4]*k,r=set[o+3]+.0004*k,c=Math.cos(el)*r;p.setXYZ(at[j],(Math.sin(az)*c+EYE[0])*s,Math.sin(el)*r+EYE[1],Math.cos(az)*c+EYE[2]);
    // the skin turns with it, about the level line across the way it looks
    const d=set[o+4]*k,ax=Math.cos(az)*s,az2=-Math.sin(az),x=set[o+5],y=set[o+6],z=set[o+7],co=Math.cos(-d),si=Math.sin(-d),dot=(x*ax+z*az2)*(1-co);n.setXYZ(at[j],x*co+(-az2*y)*si+ax*dot,y*co+(az2*x-ax*z)*si,z*co+(ax*y)*si+az2*dot);}
   for(const a of [p,n]){a.clearUpdateRanges();for(const [b,e]of runs)a.addUpdateRange(b*3,(e-b+1)*3);a.needsUpdate=true;}}}
 return {close,get now(){return now;},count:list.reduce((s,l)=>s+l.at.length,0),dispose(){for(const {mesh,from,g}of list){if(mesh.geometry===g)mesh.geometry=from;for(const k in g.attributes)if(k!=='position'&&k!=='normal')g.deleteAttribute(k);g.setIndex(null);g.dispose();}list.length=0;}};
}
