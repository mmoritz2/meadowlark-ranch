// Larkgate Valley: the old border may never hold her once the land is made, and the hills never jump into view.
import test from 'node:test';
import assert from 'node:assert/strict';
const O=await import('../assets/endless/opening.mjs'),L=await import('../assets/endless/land.mjs');
const [MX,MZ]=L.GATE.centre,mouth=(x,z)=>L.atHome(x,z)?Math.hypot(x-MX,z-MZ):0;
const ask=(x,z,more)=>O.decide({open:false,ready:true,warm:true,d:mouth(x,z),r:Math.hypot(x,z),cut:false,seen:true,...more});
const way=[[150,175],[200,215],[225,238],...L.HOME_WAY];for(let u=463;u<=1235;u+=8){const p=L.wayPoint(u);way.push([p.x,p.z]);}
/** A ride along points at one speed. `lit(x,z,s)` says when the surfaces are ready. Answers what she met. */
function ride(points,speed,{lit,seen=()=>true,dt=1/30}){
 let [x,z]=points[0],i=1,open=false,turned=0,pace=0,s=0;const out={opened:null,held:0,between:0,pops:0};
 while(i<points.length&&s<900){
  let step=speed*dt;const bx=x,bz=z;while(step>0&&i<points.length){const dx=points[i][0]-x,dz=points[i][1]-z,l=Math.hypot(dx,dz);if(l<=step){[x,z]=points[i++];step-=l;}else{x+=dx/l*step;z+=dz/l*step;step=0;}}
  const r=Math.hypot(x,z);if(r>L.GATE.homeRadius&&!open){x=bx;z=bz;out.held+=dt;}
  const d=mouth(x,z),a=O.decide({open,ready:true,warm:lit(x,z,s),d,r:Math.hypot(x,z),cut:false,seen:seen(x,z)});
  if(a&&a.open!==open){open=a.open;if(!a.seconds){turned=1;if(seen(x,z))out.pops++;}else pace=1/a.seconds;if(open)out.opened??={x,z,d,seconds:a.seconds,seen:seen(x,z)};}
  if(open&&turned<1){turned=Math.min(1,turned+dt*pace);if(turned===1)out.whole={x,z,d};if(mouth(x,z)===0)out.between+=dt;}
  s+=dt;
 }
 return out;
}
test('along the marked way she is never held, at any speed, whatever she looks at',()=>{
 for(const speed of [1.6,6,13,20,40])for(const seen of [()=>true,()=>false,(x,z)=>(x|0)%40<20]){
  const r=ride(way,speed,{lit:()=>true,seen});assert.equal(r.held,0,`${speed} m/s`);assert.equal(r.pops,0);
  assert.ok(r.opened.d>400,'the hills are far away when they come');if(r.opened.seen)assert.equal(r.opened.seconds,6);
 }
});
test('nor when the surfaces are finished only when she is almost there, or never',()=>{
 for(const speed of [6,13,20,40])for(const late of [5,15,25,1e9]){const r=ride(way,speed,{lit:(x,z,s)=>s>late});assert.equal(r.held,0,`${speed} m/s, ready after ${late} s`);assert.ok(r.opened.seconds>=2.5);}
});
test('every place on the border in front of the gap lets her through',()=>{
 let n=0;
 for(let a=.40;a<1.0;a+=.002)for(const r of [433,440,448,454.9,455]){const x=Math.cos(a)*r,z=Math.sin(a)*r;if(!L.inGate(Math.cos(a)*456,Math.sin(a)*456))continue;n++;for(const seen of [true,false])for(const warm of [true,false]){const does=ask(x,z,{seen,warm});assert.ok(does?.open,`shut at ${x.toFixed(0)},${z.toFixed(0)}`);}}
 assert.ok(n>300);
});
test('set down by the map she finds it open, and never sees it jump',()=>{
 for(const p of [[310,300],[150,190],[0,100]]){const does=ask(...p,{cut:true,warm:false});if(mouth(...p)<O.OPEN_AT)assert.deepEqual(does,{open:true,seconds:0});else assert.equal(does,null);}
 assert.ok(mouth(310,300)<O.OPEN_AT,'Willowmere is near enough');
 for(let d=0;d<900;d+=5){const open=O.decide({open:false,ready:true,warm:true,d,r:300,cut:false,seen:true});if(open)assert.ok(open.seconds>=2.5);const shut=O.decide({open:true,ready:true,warm:true,d,r:300,cut:false,seen:true});if(shut)assert.ok(shut.seconds>=2.5&&d>O.FORGET_AT);}
});
test('it neither flickers nor opens before the land is made',()=>{
 assert.ok(O.OPEN_AT<O.SHUT_AT&&O.SHUT_AT<O.FORGET_AT);
 for(let d=0;d<900;d+=1)for(const seen of [true,false])for(const cut of [true,false]){
  assert.equal(O.decide({open:false,ready:false,warm:false,d,r:440,cut,seen}),null);
  const a=O.decide({open:false,ready:true,warm:true,d,r:300,cut,seen});if(a)assert.equal(O.decide({open:true,ready:true,warm:true,d,r:300,cut,seen}),null,`opens and shuts at ${d} m`);
 }
});
test('in the picture means in the picture: nothing that changes is ever missed',()=>{
 const spots=[];for(let u=600;u<1580;u+=40)for(let v=-.165*u;v<=.165*u;v+=.033*u){const [x,z]=L.place(u,v);if(L.onLand(x,z))spots.push([x,z]);}
 let away=0,all=0;const half=.72;
 for(let x=-450;x<=450;x+=75)for(let z=-450;z<=450;z+=75){if(Math.hypot(x,z)>455)continue;for(let yaw=-3.14;yaw<3.14;yaw+=.157){
  const lx=Math.sin(yaw),lz=Math.cos(yaw),said=O.gapInView(x,z,lx,lz,half);all++;if(!said)away++;
  if(!said)for(const [sx,sz] of spots){const a=Math.atan2(sx-x,sz-z)-yaw,w=a-Math.PI*2*Math.round(a/(Math.PI*2));assert.ok(Math.abs(w)>half,`missed from ${x},${z}`);}
 }}
 assert.ok(away>all*.5,`only ${away} of ${all} views are free of it`);
});
test('while one turns into the other each point of the picture belongs to exactly one',()=>{
 const shown={value:.4},of=leaving=>{const s={uniforms:{},fragmentShader:'uniform float a;\nvoid main() {\n x();}'};O.veil(s,shown,leaving);assert.equal(s.uniforms.larkgateShown,shown);return s.fragmentShader.match(/if\((.*)\)discard;/)[1];};
 const point=/fract\(52\.98.*?\)\)\)\)/,coming=of(false),leaving=of(true);assert.equal(coming.match(point)[0],leaving.match(point)[0]);
 const run=(text,p,s)=>new Function('P','larkgateShown','return '+text.replace(point,'P').replace('<1.0','<1'))(p,s);
 for(let p=0;p<1;p+=.01)for(const s of [0,.01,.33,.5,.99,1])assert.notEqual(run(coming,p,s),run(leaving,p,s));
 assert.equal(O.unveiled.length,0);const odd={uniforms:{},fragmentShader:'void main(){}'};assert.equal(O.veil(odd,shown),false);assert.equal(odd.fragmentShader,'void main(){}');assert.equal(O.unveiled.length,1);
});
