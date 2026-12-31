/* assets/solid-collisions.js: leaving out the triangles whose rectangle is out of reach must change nothing about the contacts. */
import test from 'node:test';import assert from 'node:assert/strict';
import {triangleSlabContact,circleContact} from '../assets/solid-collisions.js';
const die=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
test('no triangle that is left out would have touched, over 120000 throws',()=>{const r=die(7);let left=0,hit=0;
 for(let n=0;n<120000;n++){const at=[r()*900-450,r()*900-450],size=.05+r()*2.4,p=()=>Math.fround(at[0]+(r()-.5)*size),q=()=>Math.fround(at[1]+(r()-.5)*size),tri=[0,1,2].map(()=>[p(),(r()-.3)*3,q()]);if(n%9===0){tri[1][0]=tri[0][0];tri[2][0]=tri[0][0];}
  const x=at[0]+(r()-.5)*4,z=at[1]+(r()-.5)*4,radius=.3+r()*.5,a=tri.map(v=>v[0]),b=tri.map(v=>v[2]),ox=Math.max(Math.min(...a)-x,x-Math.max(...a),0),oz=Math.max(Math.min(...b)-z,z-Math.max(...b),0),out=ox*ox+oz*oz>(radius+1e-4)**2,previous=n%2?{x:x+r()-.5,z:z+r()-.5}:null;
  const c=triangleSlabContact(tri,x,z,radius,.08,1.78,circleContact,previous);if(c)hit++;if(out){left++;assert.equal(c,null,JSON.stringify([tri,x,z,radius]));}}
 assert.ok(left>30000&&hit>5000,left+' '+hit);});
