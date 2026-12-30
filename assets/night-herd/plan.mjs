/* The horses of the night: who they are, when they are here, and the ways they fly. No drawing in this file, so a test can ask it
   everything (tools/test-night-herd.mjs). Heights are over the ground of the place itself. */
export const KEEP=Object.freeze({x:-280,z:-90,top:23,r:6.6});   // Wrenfell Keep: the wall is 22 metres high in the north, broken down to five in the south, and the door looks north
export const HERD=Object.freeze({id:'owls',region:'owls',x:-279,z:-64.5,r:10.5,n:3,night:true,hears:19,calm:3.2,sight:150,label:'horses of the night',
 hello:'✨ Not a sound, and there they are: the horses of the night. Walk, do not trot. They hear everything.',
 own:Object.freeze([['Gold and Pearl','#c69a62','#efe5cd'],['Moonlight','#ddcaa2','#f3ecdb'],['Dusk','#8f7450','#d8ccb4']].map(([variant,body,mane])=>Object.freeze({breed:'barnowl',variant,body,mane,base:8})))});
/** Day time 0..1, midnight 0: they come when it is dark, and they are gone before the sun is over the hills. */
export const COME=.868,LAST=.10,GO=.148;
export const comes=t=>t>=COME||t<LAST,stays=t=>t>=COME||t<GO;
/** Two on fallen stones in front of the wall and one on the floor inside; up: how high that is over the ground there. */
export const FEATHERS=Object.freeze([[-276.72,-78.74,1.1,.605],[-283.85,-79.2,2.5,.505],[-278,-88.3,4.4,.242]].map(([x,z,turn,up])=>Object.freeze({x,z,turn,up})));
const near=(a,b,k)=>a+(b-a)*k;
/** In from behind the tower as somebody at `eye` sees it, over the broken wall, and down onto `spot`. */
export function wayIn(eye,spot,i=0){
 let dx=KEEP.x-eye.x,dz=KEEP.z-eye.z;const d=Math.hypot(dx,dz);if(d<9){dx=.05;dz=-1;}const l=Math.hypot(dx,dz);dx/=l;dz/=l;
 const s=i%2?-1:1,px=-dz*s,pz=dx*s,w=i*4;
 // low over the grass, past the one who watches: halfway between eye and place, and never closer than 24 metres to the tower
 let qx=near(spot.x,eye.x,.5)+px*12,qz=near(spot.z,eye.z,.5)+pz*12,ux=qx-KEEP.x,uz=qz-KEEP.z,far=Math.hypot(ux,uz)||1;ux/=far;uz/=far;
 if(far<24){ux=near(ux,(spot.x-KEEP.x)/26,.5);uz=near(uz,(spot.z-KEEP.z)/26,.5);const m=Math.hypot(ux,uz)||1;ux/=m;uz/=m;far=24;qx=KEEP.x+ux*far;qz=KEEP.z+uz*far;}
 let ex=spot.x-qx,ez=spot.z-qz;const e=Math.hypot(ex,ez)||1;ex/=e;ez/=e;const back=Math.min(8,e*.5);
 return [[KEEP.x+dx*140+px*(20+w),44+i*3,KEEP.z+dz*140+pz*(20+w)],[KEEP.x+dx*58+px*(8+w),37+i*2,KEEP.z+dz*58+pz*(8+w)],[KEEP.x+px*(1+w*.5),KEEP.top+9+i,KEEP.z+pz*(1+w*.5)],
  [KEEP.x+ux*13,KEEP.top-1,KEEP.z+uz*13],[qx,10,qz],[spot.x-ex*back,3.6,spot.z-ez*back],[spot.x,0,spot.z]];
}
/** Up from `from` and away, never through the tower and never over the one who watches. */
export function wayOut(from,heading,eye,i=0){
 let ax=from.x-eye.x,az=from.z-eye.z,l=Math.hypot(ax,az)||1;ax/=l;az/=l;let kx=from.x-KEEP.x,kz=from.z-KEEP.z;l=Math.hypot(kx,kz)||1;kx/=l;kz/=l;
 let x=ax*.6+kx*1.1,z=az*.6+kz*1.1;l=Math.hypot(x,z);if(l<.2){x=kx;z=kz;l=1;}x/=l;z/=l;const fx=Math.sin(heading),fz=Math.cos(heading);
 return [[from.x,0,from.z],[from.x+fx*3+x*3,3.4,from.z+fz*3+z*3],[from.x+x*17,13,from.z+z*17],[from.x+x*52-z*(10+i*4),27+i*2,from.z+z*52+x*(10+i*4)],[from.x+x*165-z*(40+i*9),58+i*5,from.z+z*165+x*(40+i*9)]];
}
/** Startled: one soft jump into the air, and down again a little further off. */
export function hop(from,to){
 const d=Math.hypot(to.x-from.x,to.z-from.z),h=Math.min(8,3.2+d*.24);
 return [[from.x,0,from.z],[near(from.x,to.x,.24),h*.72,near(from.z,to.z,.24)],[near(from.x,to.x,.55),h,near(from.z,to.z,.55)],[near(from.x,to.x,.86),h*.36,near(from.z,to.z,.86)],[to.x,0,to.z]];
}
/** How fast it goes with `done` metres behind it and `left` to go: slowly up, slowly down. */
export const pace=(done,left,top=14.5)=>Math.min(top,2.6+done*.62,1.5+left*.36);
/** May this one go home? Not while it walks with somebody, and one that has begun to like her waits until the middle of the morning. */
export const WAITS=.31,bound=m=>!!(m.follow||m.taming||m.pending),mayLeave=(m,t=GO)=>!bound(m)&&!(m.trust>22&&(t<WAITS||t>=COME));
