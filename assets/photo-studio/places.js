/* Which corner of the valley a picture shows. A place counts when it can really be seen: near enough, inside the frame and
   not hidden behind a hill or a house. `see` gets {cam, box, seen, o}, see report.js. */
export function createPlaces({G}){
 const T=G.THREE,W=G.world,V=(x,z,up=0)=>new T.Vector3(x,W.groundH(x,z)+up,z),far=(cam,p)=>cam.position.distanceTo(p),name=n=>{let o=null;G.scene.traverse(q=>{if(!o&&q.name===n)o=q;});return o;};
 /** a few points of one thing: at least `part` of them in the picture and in sight */
 const sight=({cam,box,seen},pts,{near=60,part=.6,tall=0,slack=2.5}={})=>{const m=box(pts,cam);return !!m&&m.share>=part&&m.tall>=tall&&Math.min(...pts.map(p=>far(cam,p)))<near&&seen(pts,slack)>=part*.6;};
 const around=(x,z,r,up,n=6)=>Array.from({length:n},(_,i)=>V(x+Math.cos(i*6.283/n)*r,z+Math.sin(i*6.283/n)*r,up));
 let balloons=null;const spot=new T.Vector3();
 const mill=(x,z,turn)=>{const g=V(x,z,6.8),a=turn;g.x+=Math.sin(a)*1.7;g.z+=Math.cos(a)*1.7;return [0,1,2,3,4,5,6,7].map(i=>{const k=i*Math.PI/4,r=3.6;return new T.Vector3(g.x+Math.cos(k)*r*Math.cos(a),g.y+Math.sin(k)*r,g.z-Math.cos(k)*r*Math.sin(a));});};
 const list=[
  {id:'lake',see:c=>{const L=W.loonLake,j=G.waterPkg?.jetty?.getWorldPosition?.(new T.Vector3());if(!L||!j)return false;return sight(c,[j,j.clone().setY(j.y+.3),new T.Vector3(L.center.x??L.center[0],L.level+.05,L.center.z??L.center[1])],{near:55,part:.6});}},
  {id:'mill',see:c=>[[85,-40,-.7],[215,-108,.4]].some(m=>sight(c,mill(...m),{near:75,part:1,tall:.22}))},
  {id:'bridge',see:c=>{const z=W.riverZ(0),pts=[-6,-3,0,3,6].map(d=>new T.Vector3(0,W.groundH(0,z+d)+.7,z+d));return Math.abs(c.cam.position.x)>3.2&&sight(c,pts,{near:42,part:.8});}},
  {id:'village',see:c=>{const L=(G.worldPkg?.LANDMARKS||[]).filter(l=>/^cottonwood/.test(l.id||'')&&l.kind!=='arena').map(l=>V(l.x,l.z,3.2)),m=L.filter(p=>c.box([p],c.cam)?.share===1&&far(c.cam,p)<95);return m.length>=2&&c.seen(m,14)>.3;}},
  {id:'canyon',see:c=>c.o.region==='coyote'&&c.o.cam.down<.25&&c.o.sky<.95},
  {id:'falls',see:c=>sight(c,[V(-150,-232,2),V(-150,-232,5),V(-148,-228,1)],{near:80,part:.6,slack:16})},
  {id:'chalk',see:c=>{const s=G.vistas?.SCARP;if(!s)return false;/* the tips of tail, hooves, nose and ears, where chalk-downland.mjs draws them on the slope */const f=Math.atan2(s.x,s.z);return sight(c,[[-15,8],[-13,-2],[-2,4],[13,-1],[13,9],[11,12]].map(([x,y])=>{const u=x*.8-5,v=(.185+y*.0265-.5)*s.depth;return V(s.x+Math.sin(f)*v+Math.cos(f)*u,s.z+Math.cos(f)*v-Math.sin(f)*u,.4);}),{near:150,part:.8,tall:.045,slack:7});}},
  {id:'larkgate',see:c=>['larkgate','skylark','oldpine'].includes(c.o.region)&&c.o.cam.down<.45},
  {id:'balloon',see:c=>{if(!balloons){balloons=[];G.scene.traverse(o=>{if(o.name==='Scenery | sewn touring balloon')balloons.push(o);});}return balloons.some(b=>{b.getWorldPosition(spot);return sight(c,[2,6,10].map(y=>new T.Vector3(spot.x,spot.y+y,spot.z)),{near:95,part:1,tall:.1,slack:7});});}},
  {id:'barn',see:c=>sight(c,[V(-16,-14,3),V(-16,-14,5.5),V(-13,-14,3)],{near:220,part:1,slack:9})},
 ];
 /** the arch of the rainbow: it stands 42 degrees round the point opposite the sun, as pastoral-sky.js paints it */
 function bow(cam,box){const s=W.sunDir,flat=Math.max(Math.hypot(s.x,s.z),.05),c=new T.Vector3(-s.x,-Math.min(s.y,.24*flat),-s.z).normalize(),a=new T.Vector3(-c.z,0,c.x).normalize(),b=new T.Vector3().crossVectors(a,c),q=41.6*Math.PI/180,pts=[];
  for(let i=0;i<=20;i++){const w=i/20*Math.PI,p=c.clone().multiplyScalar(Math.cos(q)).addScaledVector(a,Math.sin(q)*Math.cos(w)).addScaledVector(b,Math.sin(q)*Math.sin(w)*(b.y<0?-1:1));if(p.y>.05)pts.push(p.multiplyScalar(900).add(cam.position));}
  const m=pts.length>4&&box(pts,cam);return !!m&&m.share>=.5;}
 /** how large the largest flower is that one can see, as a share of the picture */
 let beds=null;const M=new T.Matrix4();
 function flower(cam,box,seen){
  beds||=(()=>{const l=[];G.scene.traverse(o=>{if(o.isInstancedMesh&&/^(Wildflowers \| \w+|Modelled meadow lupins|Cottonwood \| living square flowers)$/.test(o.name))l.push(o);});return l;})();const near=[];
  for(const b of beds){if(!b.visible)continue;b.updateWorldMatrix(true,false);for(let i=0;i<b.count;i++){b.getMatrixAt(i,M);M.premultiply(b.matrixWorld);spot.setFromMatrixPosition(M);const d=spot.distanceToSquared(cam.position);if(d<16)near.push([d,spot.clone(),/lupin/.test(b.name)?.6:.32]);}}
  near.sort((a,b)=>a[0]-b[0]);for(const [,p,h]of near.slice(0,14)){const m=box([p,p.clone().setY(p.y+h)],cam);if(m&&m.share>=.5&&seen([p.clone().setY(p.y+h*.85)])>0)return m.tall;}return 0;
 }
 return {list,bow,flower};
}
