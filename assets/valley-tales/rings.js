/* Sound one can see: a ring runs over the land from where somebody rings or hammers, and whoever it reaches hears it. Only the part of it
   near the rider is drawn, and it gets thinner the farther it has come. The bell and the anvil themselves are made here, in code. */
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,TAU=Math.PI*2,SPEED=42,ROWS=[[-1,0],[-.34,.55],[0,1],[.22,.42],[.5,0]];
export function createRings(G,group){
 const T=G.THREE,W=G.world,pool=[],live=new Set(),H=W.terrainH||W.groundH,N=112;
 const mat=new T.MeshBasicMaterial({name:'Valley tale | sound over the snow',vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false});
 function make(){const g=new T.BufferGeometry(),n=(N+1)*ROWS.length,ix=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage));
  for(let i=0;i<N;i++)for(let j=0;j<ROWS.length-1;j++){const q=i*ROWS.length+j;ix.push(q,q+1,q+ROWS.length,q+1,q+ROWS.length+1,q+ROWS.length);}g.setIndex(ix);
  const m=new T.Mesh(g,mat);m.name='A ring of sound';m.frustumCulled=false;m.raycast=()=>{};m.renderOrder=11;m.visible=false;m.onBeforeRender=()=>{};m.userData.collisionIgnore=true;group.add(m);return m;}
 pool.push(make());   // one is there from the start, so that its program is ready
 /** from [x,z]; reach = how far it runs; heard(distance) once, when it comes to whoever listens; whole = the whole circle, for a film */
 function send(at,{color='#ffc45e',reach=170,heard=null,whole=false,power=1,ear=null,speed=SPEED}={}){const m=pool.pop()||make();m.visible=true;live.add({m,x:at[0],z:at[1],r:1.5,c:new T.Color(color),reach,heard,whole,power,ear,speed});}
 const put=(o,eye)=>{const g=o.m.geometry,p=g.attributes.position.array,c=g.attributes.color.array,d=Math.hypot(eye.x-o.x,eye.z-o.z),a0=Math.atan2(eye.x-o.x,eye.z-o.z),half=o.whole?Math.PI:Math.min(Math.PI,62/Math.max(6,o.r)),wide=(.55+o.r*.012)*(o.whole?1.9:1),fade=o.power*cl(1.15-o.r/o.reach)*cl(o.r/4);let k=0,q=0;void d;
  for(let i=0;i<=N;i++){const t=i/N*2-1,a=a0+t*half,s=Math.sin(a),z=Math.cos(a),x0=o.x+s*o.r,z0=o.z+z*o.r,y0=H(x0,z0),y1=H(x0+s*wide,z0+z*wide),edge=o.whole?1:cl((1-Math.abs(t))*3.2);
   for(const [u,f]of ROWS){const r=u*wide;p[k++]=x0+s*r;p[k++]=Math.max(y0,y0+(y1-y0)*u)+.10+.05*f;p[k++]=z0+z*r;c[q++]=o.c.r;c[q++]=o.c.g;c[q++]=o.c.b;c[q++]=f*edge*fade*.92;}}
  g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;};
 /** eye = whom the ring is drawn for, ear = who hears it */
 function tick(dt,eye,ear=eye){for(const o of live){const was=o.r;o.r+=o.speed*dt;const to=o.ear||ear,d=Math.hypot(to.x-o.x,to.z-o.z);if(o.heard&&was<=Math.max(1.6,d)&&o.r>=d){const f=o.heard;o.heard=null;f(d);}if(o.r>o.reach){o.m.visible=false;live.delete(o);pool.push(o.m);}else put(o,eye);}}
 return {send,tick,get count(){return live.size;},clear(){for(const o of live){o.m.visible=false;pool.push(o.m);}live.clear();},mat,dispose(){for(const o of [...live].map(o=>o.m).concat(pool))o.geometry.dispose();mat.dispose();}};
}
/* ---- what it sounds like ---- */
export function createVoices(G){
 const ctx=()=>{try{const c=G.audio?.ctx?.();return c&&c.state==='running'?c:null;}catch(e){return null;}},loud=()=>G.audio?.muted?.()?0:cl(G.audio?.vol?.()??.6);
 const parts=(f,list,v,at,cut)=>{const c=ctx(),l=loud()*v;if(!c||l<.002)return;const t=c.currentTime+at,low=c.createBiquadFilter();low.type='lowpass';low.frequency.value=cut;low.connect(c.destination);
  for(const [k,a,s,late=0]of list){const o=c.createOscillator(),g=c.createGain();o.frequency.value=f*k;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(l*a,t+.006+late);g.gain.exponentialRampToValueAtTime(.0002,t+s);o.connect(g).connect(low);o.start(t);o.stop(t+s+.05);}};
 return {
  /** a bronze bell: a low hum, the note itself, the minor third that makes a bell a bell, and a short bright stroke */
  bell(v=1){const far=1-v;parts(311,[[.5,.10,6.5,.05],[1,.15,4.6],[1.19,.085,3.4],[1.5,.05,2.6],[2,.12,2.3],[2.52,.035,1.3],[3.01,.045,1.0],[4.2,.03,.45],[5.4,.018,.25]],Math.pow(v,1.25),0,700+5200*v*v);void far;},
  /** hammer on anvil: short and high, and it hops once */
  anvil(v=1){const l=[[1,.11,.75],[1.007,.05,.6],[2.74,.085,.42],[5.36,.05,.20],[8.9,.03,.09]];parts(1046,l,v,0,1200+9000*v);parts(1046,l,v*.22,.115,1200+7000*v);}
 };
}
