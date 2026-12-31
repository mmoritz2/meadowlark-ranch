// Long work in small slices (assets/in-steps.mjs): the same result as in one go, one slice in each picture, and nothing held back while the game loads.
import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three/build/three.module.js';
import {inSteps,atOnce,each} from '../assets/in-steps.mjs?v=1';
import {prepareHorseHairSurface,hairSurfaceSteps} from '../assets/horse-hair-surface.js';
import {hairRoots,levelSteps} from '../assets/akhal-hair.js';
const slow=ms=>{const e=performance.now()+ms;while(performance.now()<e);};
function* work(log,name,n){for(let i=0;i<n;i++){slow(2);log.push(name+i);yield;}return name;}

test('one slice in each picture, whoever asks',async()=>{
 const pictures=[];let now=0;globalThis.requestAnimationFrame=fn=>setTimeout(()=>{now++;fn();},1);
 const log=[],mark=n=>fn=>{pictures.push([n,now]);fn();};
 const [a,b]=await Promise.all([inSteps(work(log,'a',9),mark('a'),4),inSteps(work(log,'b',9),mark('b'),4)]);
 assert.equal(a,'a');assert.equal(b,'b');assert.deepEqual(log.filter(q=>q[0]==='a'),Array.from({length:9},(_,i)=>'a'+i));
 assert.equal(new Set(pictures.map(p=>p[1])).size,pictures.length,'two slices fell into one picture');assert.ok(pictures.length>=8);delete globalThis.requestAnimationFrame;
});
test('while the game loads nothing is held back',async()=>{
 globalThis.document={getElementById:id=>id==='load'?{}:null};let slices=0;await inSteps(work([],'c',9),fn=>{slices++;fn();},4);assert.equal(slices,1);delete globalThis.document;
});
test('an error stops the work and comes through',async()=>{await assert.rejects(inSteps((function*(){yield;throw Error('broken');})()),/broken/);});
test('each() takes everything once',()=>{const seen=[];atOnce((function*(){yield* each(10,4,(a,b)=>seen.push([a,b]));})());assert.deepEqual(seen,[[0,4],[4,8],[8,10]]);});

/** A mane of many locks on a body of points, with normals and triangles. */
export function horse(locks=90,R=24){
 const names=['DEF-spine_03','DEF-neck_01','DEF-neck_02','DEF-neck_03','DEF-neck_04','DEF-neck_05','DEF-head'],bones=names.map((n,i)=>{const b=new T.Bone();b.name=n;b.position.set(0,1.2+i*.13,.4+i*.09);b.updateMatrixWorld(true);return b;}),skeleton=new T.Skeleton(bones),frame=new T.Group();
 const skin=(P,N,U,H,ix)=>{const g=new T.BufferGeometry(),n=P.length/3,J=new Uint8Array(n*4),W=new Uint8Array(n*4);for(let i=0;i<n;i++){const y=P[i*3+1],w=names.map((_,b)=>[b,Math.exp(-(((1.2+b*.13-y)*6)**2))+1e-6]).sort((a,b)=>b[1]-a[1]).slice(0,4),s=w.reduce((q,e)=>q+e[1],0);let left=255;w.forEach(([b,v],c)=>{const q=c===3?left:Math.min(left,Math.round(v/s*255));left-=q;J[i*4+c]=b;W[i*4+c]=q;});}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));if(U){g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('_hang',new T.BufferAttribute(new Uint8Array(H),2));}g.setAttribute('skinIndex',new T.BufferAttribute(J,4));g.setAttribute('skinWeight',new T.BufferAttribute(W,4,true));g.setIndex(ix);const m=new T.SkinnedMesh(g,new T.MeshStandardMaterial());m.bind(skeleton,new T.Matrix4());frame.add(m);return m;};
 const P=[],N=[],U=[],H=[],ix=[];for(let l=0;l<locks;l++){const s=l%2?-1:1,a=l/locks;for(let r=0;r<R;r++)for(let k=0;k<3;k++){const t=r/(R-1),i=P.length/3;P.push(s*(.02+.10*t)+.004*k,1.3+a*.75-.5*t,.42+a*.5+.01*Math.sin(l+r));N.push(s,.1,.02*k);U.push((k+l%7)/9,t);H.push(l%9===8?2:0,0);if(r<R-1&&k<2)ix.push(i,i+1,i+3,i+1,i+4,i+3);}}
 const B=[],BN=[],bx=[];for(let i=0;i<1600;i++){const a=i*2.4,y=1.1+i/1600*.95;B.push(Math.cos(a)*.09,y,.4+(y-1.1)*.6+Math.sin(a)*.12);BN.push(Math.cos(a),0,Math.sin(a));if(i%3===0&&i<1597)bx.push(i,i+1,i+2);}
 const hair=skin(P,N,U,H,ix),body=skin(B,BN,null,null,bx);hair.userData={middle:900,far:300};frame.updateMatrixWorld(true);return {hair,body,frame};
}
test('a mane worked out in slices is the same as in one go',async()=>{
 const a=horse(),b=horse(),one=prepareHorseHairSurface({THREE:T,mesh:a.hair,body:a.body,frame:a.frame});hairRoots(T,a.hair.geometry,a.hair.skeleton);let slices=0;
 const two=await inSteps((function*(){const r=yield* hairSurfaceSteps({THREE:T,mesh:b.hair,body:b.body,frame:b.frame});yield* levelSteps(T,b.hair);return r;})(),fn=>{slices++;fn();},.2);
 assert.deepEqual(two,one);assert.ok(slices>3);assert.ok(one.cards===90);const A=a.hair.geometry,B=b.hair.geometry;
 for(const k of ['hairMass','hairLay','akRoot','skinIndex','skinWeight'])assert.deepEqual(B.attributes[k].array,A.attributes[k].array,k);assert.deepEqual(B.userData.akLines,A.userData.akLines);assert.equal(B.userData.akPoll,A.userData.akPoll);assert.equal(B.userData.hairLevels.length,3);
});
test('the far bodies of an animal come out the same in slices and at once',async()=>{
 const T=await import('../assets/vendor/three/build/three.module.js'),L=await import('../assets/animal-lod.mjs');
 const make=()=>{const g=new T.TorusKnotGeometry(1,.3,120,24),N=g.attributes.normal,n=N.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){si[4*i]=i%7;si[4*i+1]=i*3%11;sw[4*i]=.7;sw[4*i+1]=.3;if(i%5===0)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i));}g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));return g;};
 const a=make(),b=make(),P=[.022,.06],once=L.bodySteps(T,a,P),[one,two]=await Promise.all([inSteps(L.bodyWork(T,b,P)),inSteps(L.bodyWork(T,b,P))]);
 assert.equal(one,two);assert.equal(L.bodySteps(T,b,P),one);assert.equal(one.length,3);
 for(let i=0;i<3;i++){for(const k in once[i].attributes)assert.deepEqual(once[i].attributes[k].array,one[i].attributes[k].array,i+' '+k);assert.deepEqual(once[i].index.array,one[i].index.array);}
 assert.ok(one[2].index.count<one[1].index.count&&one[1].index.count<one[0].index.count);
});
