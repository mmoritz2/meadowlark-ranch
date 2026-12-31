/* The seat without a saddle and the places where the reins lie are looked for once for each breed (assets/akhal-rider.js):
   always on the horse as it was made, also when the first one asked is grazing, and in small steps before she sits on it. */
import test from 'node:test';import assert from 'node:assert/strict';import {register} from 'node:module';
const root=new URL('../',import.meta.url),three=new URL('assets/vendor/three/build/three.module.js',root).href;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(three)},shortCircuit:true}:n(s,c);}`));
const T=await import(three),{createAkhalTackModes,ridingAhead}=await import('../assets/akhal-rider.js');

/** a horse of a few thousand points: a barrel and a neck. `grazing` lowers the neck, `asMade` puts it back for as long as somebody looks */
function horse(points,pose={graze:0}){
 const mount=new T.Group(),scene=new T.Group(),seat=new T.Object3D();mount.add(scene);scene.add(seat);seat.position.set(0,1.5,0);mount.position.set(40,0,-7);mount.rotation.y=.8;let looks=0;
 const mesh=(n,at)=>{const m=new T.Mesh(new T.BufferGeometry());m.geometry.setAttribute('position',n);m.getVertexPosition=(i,v)=>{looks++;v.fromBufferAttribute(n,i);if(v.z>.3)v.y-=pose.graze*(v.z-.3);return v;};scene.add(m);return m;};
 const bits=new T.BufferAttribute(new Float32Array([-.06,1.9,1.4,.06,1.9,1.4]),3),skin=mesh(points),tack=mesh(bits);
 return {mount,pose,get looks(){return looks;},rig:{scene,skin,nativeSeatFollower:seat,nativeContacts:{tack,bitRanges:{left:[0,0],right:[1,1]}},asMade(make){const was=pose.graze;pose.graze=0;try{return make();}finally{pose.graze=was;}}}};
}
const cloud=()=>{const a=[];for(let i=0;i<6000;i++){const u=(i*.61803)%1,w=(i*.41421)%1,f=u*6.283;if(i%2)a.push(Math.sin(f)*.3,1.2+Math.cos(f)*.3,w*1.4-.8);else a.push(Math.sin(f)*.14,1.5+w*.5+Math.cos(f)*.2,.2+w*1.2);}return new T.BufferAttribute(new Float32Array(a),3);};
const bare=(h)=>createAkhalTackModes({THREE:T,rig:h.rig,mount:h.mount}).inspect().barebackSeatVertices;

test('a grazing horse and a standing one give the same seat',()=>{
 const a=bare(horse(cloud())),b=bare(horse(cloud(),{graze:1.6}));assert.equal(a.length,8);assert.deepEqual(b,a);
});
test('what is found on one holds for its whole breed and is not looked for again',()=>{
 const points=cloud(),first=horse(points,{graze:1.6}),a=bare(first),second=horse(points);assert(first.looks>6000);const b=bare(second);assert.deepEqual(b,a);assert(second.looks<100,'looked at '+second.looks);
});
test('ahead it is done in steps, and the horse keeps its pose in between',()=>{
 const points=cloud(),h=horse(points,{graze:.7}),work=ridingAhead({THREE:T,rig:h.rig,mount:h.mount});let steps=0,most=0,was=0;while(!work.next().done){steps++;most=Math.max(most,h.looks-was);was=h.looks;assert.equal(h.pose.graze,.7);}
 assert(steps>=3,steps+' steps');assert(most<=2600,most+' points in one step');const done=h.looks;assert.deepEqual(bare(h),bare(horse(cloud())));assert(h.looks-done<100);
});
