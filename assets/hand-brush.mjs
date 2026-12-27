/* Brushing him, stroke by stroke. The brush goes where the player's finger goes on him; left alone, she works her way
   over him by herself, from the neck to the croup, and then round to his other side. Where the brush was the dust is gone
   and the coat shines (coat-shine.mjs). hands-on.mjs calls this while she brushes; places on him are given in his resting
   place (z ahead, y up, metres), so that they stay where they are whichever way he stands. */
import {skinAt,spotsOf} from './hand-touch.mjs?v=brush-1';
import {createShine} from './coat-shine.mjs?v=1';
import {createSteps} from './side-step.mjs?v=1';
const GZ=27,GY=20,Z0=-.92,Z1=1.16,Y0=.66,Y1=1.99,DZ=(Z1-Z0)/(GZ-1),DY=(Y1-Y0)/(GY-1);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ez=k=>{k=clamp(k,0,1);return k*k*(3-2*k);},lerp=(a,b,k)=>a+(b-a)*k;
export const THICK=.030;                                                // wood and bristles: so far her palm is from his coat
const grids=new WeakMap();
/** The outermost points of his skin on each side, on a net over his body: for every knot of the net a point, or the nearest one there is. */
export function bodyNet(geometry){
 let g=grids.get(geometry);if(g)return g;const P=geometry.attributes.position,N=geometry.attributes.normal,out={wide:new Float32Array(GZ)};
 for(const side of [1,-1]){const n=GZ*GY,most=new Float32Array(n).fill(-1),near=new Float32Array(n).fill(9),idx=new Int32Array(n).fill(-1);
  const each=f=>{for(let v=0;v<P.count;v++){if(N.getX(v)*side<.10)continue;const z=P.getZ(v),y=P.getY(v),i=Math.round((z-Z0)/DZ),j=Math.round((y-Y0)/DY);if(i<0||j<0||i>=GZ||j>=GY)continue;f(v,i*GY+j,P.getX(v)*side,Math.hypot(z-Z0-i*DZ,y-Y0-j*DY));}};
  each((v,c,x)=>{if(x>most[c])most[c]=x;});each((v,c,x,d)=>{if(x>most[c]-.03&&d<near[c]){near[c]=d;idx[c]=v;}});
  const all=[];for(let c=0;c<n;c++)if(idx[c]>=0){all.push(c);const i=Math.floor(c/GY),y=Y0+(c%GY)*DY;if(y>.85&&y<1.62)out.wide[i]=Math.max(out.wide[i],most[c]);}
  const fill=idx.slice();for(let c=0;c<n;c++)if(fill[c]<0){let b=1e9;for(const q of all){const d=Math.hypot((Math.floor(q/GY)-Math.floor(c/GY))*DZ,(q%GY-c%GY)*DY);if(d<b){b=d;fill[c]=idx[q];}}}
  out[side]={idx,fill,all};}
 grids.set(geometry,out);return out;
}
/** The ways the brush takes by itself, in the order she would choose: lines of two places, with the hair. neck: [upper end, lower end] of three lines. */
export function strokesOf(neck,winged){
 const out=neck.map(([a,b])=>[a,b]);out.push([{z:.66,y:1.36},{z:.47,y:.96}],[{z:.50,y:1.46},{z:.36,y:1.08}]);
 if(!winged)out.push([{z:.38,y:1.45},{z:-.08,y:1.43}],[{z:.36,y:1.27},{z:-.08,y:1.24}],[{z:.30,y:1.08},{z:-.12,y:1.04}],[{z:-.04,y:1.44},{z:-.48,y:1.47}],[{z:-.04,y:1.25},{z:-.48,y:1.25}],[{z:-.08,y:1.05},{z:-.46,y:1.08}],[{z:-.44,y:1.45},{z:-.78,y:1.28}],[{z:-.46,y:1.24},{z:-.76,y:1.04}],[{z:-.52,y:1.02},{z:-.68,y:.80}]);
 return out;
}
/** The three lines on his neck, from the points hand-touch.mjs knows. */
export function neckLines(geometry,spots,side){
 const P=geometry.attributes.position,at=(L,u)=>{const x=u*(L.length-1),i=Math.min(L.length-2,Math.floor(x)),f=x-i;return {z:lerp(P.getZ(L[i]),P.getZ(L[i+1]),f),y:lerp(P.getY(L[i]),P.getY(L[i+1]),f)};},mix=(a,b,k)=>({z:lerp(a.z,b.z,k),y:lerp(a.y,b.y,k)}),N=spots.neck[side],C=spots.crest;
 return [[mix(at(N,.14),at(C,.45),.48),mix(at(N,.72),at(C,.95),.42)],[at(N,.12),at(N,.80)],[mix(at(N,.22),at(C,.55),-.42),mix(at(N,.74),at(C,.95),-.40)]];
}
const pointAt=(s,k)=>({z:lerp(s[0].z,s[1].z,k),y:lerp(s[0].y,s[1].y,k)}),len=s=>Math.hypot(s[0].z-s[1].z,s[0].y-s[1].y);
/** how far a side is done, 0..1: what the brush went over along all its ways */
export function progress(shine,side,strokes){let a=0,n=0;for(const s of strokes)for(let k=0;k<=4;k++){const p=pointAt(s,k/4);a+=Math.min(1,shine.at(side,p.z,p.y)/.62);n++;}return n?a/n:1;}

/** A brush: a curved wooden back, a leather strap over it, and bristles. y towards the coat, x along her fingers. */
export function buildBrush(T){
 const parts=[],add=(g,hex,rough)=>{const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');parts.push(g.index?g.toNonIndexed():g);},m=new T.Matrix4();
 const oval=(a,b,k=34)=>{const s=new T.Shape();for(let i=0;i<k;i++){const w=i/k*Math.PI*2,x=Math.sign(Math.cos(w))*Math.pow(Math.abs(Math.cos(w)),.82)*a,y=Math.sign(Math.sin(w))*Math.pow(Math.abs(Math.sin(w)),.82)*b;i?s.lineTo(x,y):s.moveTo(x,y);}return s;};
 const slab=(a,b,h,bevel)=>{const g=new T.ExtrudeGeometry(oval(a-bevel,b-bevel),{depth:h-bevel*2,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:1});g.rotateX(Math.PI/2);g.translate(0,h-bevel,0);return g;};   // from y=0 to y=h
 add(slab(.088,.046,.016,.005),'#9a6236');add(slab(.082,.041,.005,.001).translate(0,.0155,0),'#5b3a22');
 for(let r=0;r<5;r++){const k=[1,12,18,24,30][r],q=r/4*.92;for(let i=0;i<k;i++){const w=i/k*Math.PI*2+r*.3,x=Math.cos(w)*.078*q,z=Math.sin(w)*.037*q,g=new T.CylinderGeometry(.0034,.0024,.0145,4,1,true);g.translate(x*1.02,.0275,z*1.03);add(g,(i+r)%3?'#d9c39a':'#c7ab7c');}}
 {const n=22,w=.025,pos=[],ix=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI,c=Math.cos(a),z=Math.sign(c)*Math.pow(Math.abs(c),.62)*.0478,y=.010-Math.pow(Math.sin(a),.55)*.052;for(const x of [-w/2,w/2])pos.push(x,y,z);if(i<n){const q=i*2;ix.push(q,q+1,q+2,q+2,q+1,q+3);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();add(g,'#6a3024');}
 let n=0;for(const g of parts)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;for(const g of parts){if(!g.attributes.normal)g.computeVertexNormals();P.set(g.attributes.position.array,o);N.set(g.attributes.normal.array,o);C.set(g.attributes.color.array,o);o+=g.attributes.position.count*3;g.dispose();}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.computeBoundingSphere();
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:0,side:T.DoubleSide}));mesh.castShadow=true;mesh.name='Body brush';return mesh;
}

export function createBrushing(G,{toWorld,inHis}){
 const T=G.THREE,W=G.world,F=G.onFoot,P=G.horse.player,V=()=>new T.Vector3(),p=V(),n=V(),f=V(),q=V(),m=V(),up=new T.Vector3(0,1,0),scr=V(),a4=[0,1,2,3].map(V),n4=[0,1,2,3].map(V);
 const shines=new Map(),steps=createSteps((x,z)=>W.groundH(x,z));let B=null,mesh=null,ready=false,pointer=null,film=null;
 const shineOf=id=>{let s=shines.get(id);if(!s)shines.set(id,s=Object.assign(createShine(),{film:0,gloss:0}));return s;};
 const looks=rig=>rig?.horseCoat?.uniforms?.csMap?rig.horseCoat.uniforms:rig?.skin?.material?.userData?.shine||null;
 function lay(rig,s){const u=looks(rig);if(!u)return;u.csMap.value=s.map;u.csLook.value.set(s.film,s.gloss);}
 /** A place on him now, and which way his skin faces there. */
 function at(S,z,y,o,on){const net=bodyNet(S.mesh.geometry)[S.side],i=clamp((z-Z0)/DZ,0,GZ-1.001),j=clamp((y-Y0)/DY,0,GY-1.001),a=Math.floor(i),b=Math.floor(j),u=i-a,v=j-b;o.set(0,0,0);on.set(0,0,0);
  [[a,b,(1-u)*(1-v)],[a+1,b,u*(1-v)],[a,b+1,(1-u)*v],[a+1,b+1,u*v]].forEach(([k,l,w],c)=>{skinAt(T,S.mesh,net.fill[k*GY+l],a4[c],n4[c]);o.addScaledVector(a4[c],w);on.addScaledVector(n4[c],w);});on.normalize();return o;}
 const wide=(S,z)=>{const w=bodyNet(S.mesh.geometry).wide,i=(z/S.sc-Z0)/DZ;let x=.10;for(let k=Math.max(0,Math.floor(i-1.9));k<=Math.min(GZ-1,Math.ceil(i+1.9));k++)x=Math.max(x,w[k]);return x*S.sc;};
 /** Where she stands to brush a place that is z ahead of his middle (his own frame, metres of the world). */
 const limits=S=>S.winged?[.60*S.sc,.98*S.sc]:[-.60*S.sc,.98*S.sc];
 const stand=(S,z)=>{const L=limits(S),hz=clamp(z+.17,L[0],L[1]);return {x:S.side*(wide(S,hz)+.145-.10*clamp((.95-S.sc)*2.5,0,1)),z:hz};};
 /** Where on him the player points: the four nearest knots of the net on the screen, and how far off they are. */
 function point(S,cx,cy){
  const r=G.renderer.domElement.getBoundingClientRect(),net=bodyNet(S.mesh.geometry)[S.side],cam=G.camera,best=[];
  for(const c of net.all){const z=Z0+Math.floor(c/GY)*DZ,y=Y0+(c%GY)*DY;if(S.winged&&z<.34)continue;skinAt(T,S.mesh,net.idx[c],scr);scr.project(cam);if(scr.z>1)continue;const d=Math.hypot((scr.x*.5+.5)*r.width+r.left-cx,(.5-scr.y*.5)*r.height+r.top-cy);if(best.length<4||d<best[3].d){best.push({d,z,y});best.sort((a,b)=>a.d-b.d);if(best.length>4)best.length=4;}}
  if(!best.length)return null;let z=0,y=0,w=0;for(const b of best){const k=1/(b.d*b.d+9);z+=b.z*k;y+=b.y*k;w+=k;}
  skinAt(T,S.mesh,net.idx[net.all[0]],q);const unit=.10*S.sc*r.height/(2*Math.tan(cam.fov*Math.PI/360)*Math.max(.5,cam.position.distanceTo(S.hold||P.pos)));return {z:z/w,y:y/w,off:best[0].d/unit};
 }
 const grab=e=>{if(!B||B.S.come||e.button>0||e.target!==G.renderer.domElement)return;const h=point(B.S,e.clientX,e.clientY);if(!h||h.off>1.5)return;e.stopImmediatePropagation();e.preventDefault();pointer={id:e.pointerId,x:e.clientX,y:e.clientY,to:h,fresh:true};B.hand=true;B.idle=0;B.taught=true;},drag=e=>{if(!pointer||e.pointerId!==pointer.id)return;e.stopImmediatePropagation();pointer.x=e.clientX;pointer.y=e.clientY;pointer.fresh=true;},drop=e=>{if(pointer&&e.pointerId===pointer.id){pointer=null;if(B)B.idle=0;}};
 function listen(on){const g=on?'addEventListener':'removeEventListener';window[g]('pointerdown',grab,true);window[g]('pointermove',drag,true);window[g]('pointerup',drop,true);window[g]('pointercancel',drop,true);}
 function tool(H,s){if(!mesh){mesh=buildBrush(T);mesh.visible=false;}const bone=H.bones['hand_'+s];if(mesh.parent!==bone){bone.add(mesh);const h=H.made[s],size=bone.getWorldScale(q).x;mesh.scale.setScalar(1/size);mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(h.f,h.palm,V().crossVectors(h.f,h.palm)));mesh.position.copy(h.f).multiplyScalar(h.long*.56).addScaledVector(h.palm,.022/size);
   if(!ready){Promise.resolve(G.programWarmup?.soon?.(mesh,6000)).catch(()=>{}).then(()=>{ready=true;});}}mesh.visible=ready;}

 const api={
  shineOf,get state(){return B;},
  /** all of him shines at once */
  polish(id){const m=shineOf(id);m.fill(1);m.gloss=1;m.film=0;},
  /** a place on him as it is now (for the tests) */
  debug:(z,y)=>({...at(B.S,z,y,V(),V())}),
  /** begin on this side of him. S: what hands-on.mjs knows about the two */
  enter(S){S.sc=S.size||1;S.winged=!!(S.h.wings||S.h.dragon||S.e.rig?.nativeFantasy?.pair);const spots=spotsOf(S.mesh.geometry.attributes.position.count),shine=shineOf(S.h.id);
   const ways={};for(const s of [1,-1])ways[s]=strokesOf(neckLines(S.mesh.geometry,spots,s),S.winged);
   B={S,shine,ways,z:ways[S.side][0][0].z,y:ways[S.side][0][0].y,off:.10,on:0,way:null,t:0,lean:.10,drop:0,twist:0,hand:false,idle:0,rub:0,moved:0,taught:false,vx:0,vz:0,px:P.pos.x,pz:P.pos.z,ends:0,sound:0};
   if(progress(shine,1,ways[1])>.96&&progress(shine,-1,ways[-1])>.96){shine.fill(0);}                         // a second time from the beginning
   steps.end();listen(true);api.undress(S);return B;},
  undress(S){const rig=S.bare=S.e.rig;S.off||=[];rig.unsaddled=true;for(const [name,on]of G.mastery?.LOOKS?.get(rig)?.on||[])if(/^acc(?!mane|tail)/.test(name))for(const h of on.made?.handles||[])if(h.visible){h.visible=false;S.off.push(h);}},
  leave(){if(!B)return;const S=B.S;listen(false);pointer=null;if(S.bare)S.bare.unsaddled=false;for(const h of S.off||[])h.visible=true;S.off=null;if(mesh)mesh.visible=false;film={s:B.shine,rig:S.bare};steps.end();B=null;},
  /** she walks round to his other side: her feet are her own again */
  rest(){steps.end();if(mesh)mesh.visible=false;B.off=.10;B.lean=.10;B.drop=B.twist=0;},
  place:S=>stand(S,(B?B.z:.7)*S.sc),
  done:side=>B?progress(B.shine,side,B.ways[side]):0,
  get part(){return B?(api.done(1)+api.done(-1))/2:0;},
  /** the dust settles again after she has gone, and what shines goes on shining */
  tick(dt){if(!B&&film){film.s.film=Math.max(0,film.s.film-dt*.25);lay(film.rig,film.s);if(!film.s.film)film=null;}},
  dress(rig,id){const s=shines.get(id);if(s&&(s.film||s.gloss))lay(rig,s);},
  /** one picture. H: her arms and legs, ctx: {ahead,right,K,pose,hd} → the state */
  work(dt,H,ctx){
   const S=B.S,{ahead,right,K}=ctx,side=S.side,near=side>0?'r':'l',far=side>0?'l':'r',ways=B.ways[side],shine=B.shine,here=!S.come;B.t+=dt;if(here)B.begun=true;
   shine.film+=((B.begun?1:0)*.9-shine.film)*(1-Math.exp(-dt*1.6));shine.gloss+=(1-shine.gloss)*(1-Math.exp(-dt*1.2));lay(S.e.rig,shine);
   // where the brush wants to be: under the finger, or on its own way
   const z0=B.z,y0=B.y;let on=false;
   if(here&&S.k>.9){
    if(pointer){if(pointer.fresh||S.n%3===0){const h=point(S,pointer.x,pointer.y);pointer.fresh=false;if(h)pointer.to=h;}const to=pointer.to,d=Math.hypot(to.z-B.z,to.y-B.y),v=Math.min(d,dt*Math.min(2.4,d*11));if(d>1e-4){B.z+=(to.z-B.z)/d*v;B.y+=(to.y-B.y)/d*v;}on=to.off<2.2;B.way=null;}
    else if(B.hand){B.idle+=dt;if(B.idle>1.5)B.hand=false;}
    else if(!B.way){let best=null,cost=1e9;for(const w of ways){if(w===B.last)continue;const c=progress(shine,side,[w])+.22*Math.hypot(w[0].z-B.z,(w[0].y-B.y)*.8);if(c<cost){cost=c;best=w;}}B.last=best;B.way={s:best,from:{z:B.z,y:B.y},t:0,fly:.24+.62*Math.hypot(best[0].z-B.z,best[0].y-B.y),rub:len(best)/.44};}
    if(B.way){const w=B.way;w.t+=dt;if(w.t<w.fly){const k=ez(w.t/w.fly);B.z=lerp(w.from.z,w.s[0].z,k);B.y=lerp(w.from.y,w.s[0].y,k);}else{const k=clamp((w.t-w.fly)/w.rub,0,1),r=pointAt(w.s,k*.75+ez(k)*.25);B.z=r.z;B.y=r.y;on=k<.97;if(k>=1){B.way=null;B.ends++;}}}
   }
   const went=Math.hypot(B.z-z0,B.y-y0);B.off+=((on?0:.055)-B.off)*(1-Math.exp(-dt*(on?16:11)));B.on=clamp(1-B.off/.02,0,1);B.rub=on&&B.on>.3?went/Math.max(dt,.004):0;
   if(B.on>.2&&went)B.moved+=shine.rub(side,B.z,B.y,went*8.5*B.on);
   const all=api.done(side);if(all>.05)shine.rest(side,all*.9,1-Math.exp(-dt*1.5),(z,y)=>S.winged?z>.36&&y>.85:y>.78&&z<1.05);
   // she goes along with it
   at(S,B.z,B.y,p,n);if(B.p&&here){const k=1-Math.exp(-dt*24);B.p.lerp(p,k);B.n.lerp(n,1-Math.exp(-dt*15)).normalize();p.copy(B.p);n.copy(B.n);}else{(B.p||=V()).copy(p);(B.n||=V()).copy(n);}
   const me=inHis(S.e,P.pos.x,P.pos.z),b=inHis(S.e,p.x,p.z),want=stand(S,b.z),gone=Math.hypot(want.x-me.x,want.z-me.z);
   if(here&&(gone>.17||B.short>.03&&gone>.05||B.going&&gone>.02)){B.going=true;const w=toWorld(S.e,want);F.slide({x:w.x,z:w.z,soft:pointer?.85:.6});}else B.going=false;
   const ivx=(P.pos.x-B.px)/Math.max(dt,.004),ivz=(P.pos.z-B.pz)/Math.max(dt,.004);B.px=P.pos.x;B.pz=P.pos.z;B.vx+=(ivx-B.vx)*Math.min(1,dt*10);B.vz+=(ivz-B.vz)*Math.min(1,dt*10);
   if(K>.02){if(!steps.started){H.at('foot_l',q);H.at('foot_r',m);steps.begin(q,m);}steps.tick(dt,{x:P.pos.x,z:P.pos.z,fx:ahead.x,fz:ahead.z,rx:right.x,rz:right.z,vx:B.vx,vz:B.vz});}
   // the lower the brush, the deeper she bends: first in the hips, then in the knees
   const g=W.groundH(P.pos.x,P.pos.z),high=p.y-g,low=clamp((1.0-high)*.42,0,.17),most=.54+clamp((1.05-high)*1.5,0,.46);B.drop+=(low-B.drop)*(1-Math.exp(-dt*3.4));
   H.stand(F.rider.g,{drop:B.drop,back:B.lean*.20,tilt:B.lean*.50,ahead,right,feet:steps.feet,k:K});
   const turn=clamp((me.z-b.z)*.75-.06,-.42,.50);B.twist+=(turn-B.twist)*(1-Math.exp(-dt*5));
   H.at('Head',m);{const d=q.copy(p).sub(m).dot(ahead);m.copy(p).addScaledVector(ahead,Math.max(0,.24-d));}      // she looks at the brush, never behind herself
   ctx.pose(H,B.lean*.56,-side*B.twist,m,K);
   const tail=q.copy(ahead).applyAxisAngle(up,-side*Math.PI/2);f.copy(tail).multiplyScalar(.55).addScaledVector(up,clamp((high-1.02)*2.2,-.9,.9)).addScaledVector(ahead,.25);
   const short=B.short=H.short(near,p,n,f)+THICK+.012;B.lean=clamp(B.lean+clamp(short+.045,-.10,.16)*4.6*dt*(here?1:.2),.02,most);
   H.reach(near,{p,n,f,k:K,off:THICK+B.off,curl:.06,hook:1.05,spread:.02,soft:.03,pole:ctx.elbow(near,.75)});tool(H,near);
   // her other hand lies on him, where it steadies them both
   const hz=clamp(me.z/S.sc+.15,S.winged?.62:-.60,.92),hy=clamp((1.38-B.lean*.36)/S.sc+(hz>.55?(hz-.55)*.55:0),.95,1.47+(hz>.4?(hz-.4)*.45:0));B.hz=B.hz===undefined?hz:B.hz+(hz-B.hz)*Math.min(1,dt*3);B.hy=B.hy===undefined?hy:B.hy+(hy-B.hy)*Math.min(1,dt*3);
   at(S,B.hz,B.hy,m,n);f.copy(up).addScaledVector(ahead,.35);const miss=H.short(far,m,n,f);H.reach(far,{p:m,n,f,k:K*clamp(1-miss*9,0,1),off:.004,curl:.16,soft:.03,pole:ctx.elbow(far,.6)});
   S.hold=S.hold||V();S.hold.copy(p);return B;
  }};
 return api;
}
