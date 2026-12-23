/* The barn: the player's own stall, the aisle in front of it, and a row of stalls across the aisle.
 * The row repeats every two stalls (4.8 m, posts on the seams), so the walk past any number of horses never
 * needs more barn than this: after a step the whole picture slips back by one repeat and nobody can tell. */
import * as THREE from 'three';
import {V,rng,board,rbox,tube,lathe,Builder,sheet} from './kit.mjs?v=stall-menu-2';

export const L={XL:-2.1,XR:2.5,ZF:-2.1,ZB:-5.3,ZR:2.6,DOOR:[-1.72,-.66],DOORH:2.3,OPEN:[-4.2,-.95],OPENH:3.0,W:2.4,END:-7.2,SEAM:2.7,TWO:4.8,PAIRS:4,FAR:13};
export const slotX=p=>1.5+p*L.W;
export const SUN=V(1.7,-.52,2.6).normalize();
const warm=(r,k=1)=>{const a=.86+r()*.34;return [1.72*a*k,(1.50+r()*.08)*a*k,(1.25+r()*.12)*a*k];};       // the grey boards, warmed by age and lamplight

/* straw is deepest along the walls and trodden down where horse and rider stand */
export function strawH(x,z){const w=Math.max(0,Math.min(1,1-Math.min(x-L.XL,L.XR-x)/.9)),f=Math.max(0,Math.min(1,1-(z-L.ZF)/.55));
 const doorway=Math.exp(-((x+1.19)**2)/.32)*Math.exp(-((z-L.ZF)**2)/.7);
 const n=Math.sin(x*3.1+z*1.7)*.5+Math.sin(x*1.3-z*2.9+1.7)*.5+Math.sin(x*6.7+z*5.1)*.22;
 return Math.max(.012,.10+.13*w*w+.10*f*f+.026*n-doorway*.13);}

function wall(b,r,{x0,x1,y0=0,y1,z,ry=0,h=.165,t=.026,gap=.0012,skip,k=1,nails=k>.9}){       // horizontal boards on a vertical plane
 const n=Math.round((y1-y0)/h),hh=(y1-y0)/n,len=x1-x0;
 for(let i=0;i<n;i++){const y=y0+hh*(i+.5);if(skip&&skip(y))continue;const split=len>2.4&&r()<.8?.3+r()*.4:0,parts=split?[[0,split],[split,1]]:[[0,1]];
  for(const [a,c] of parts){const l=(c-a)*len-.004,cx=x0+len*(a+c)/2;b.add(board(l,hh-gap-(r()<.09?.002+r()*.004:r()*.0008),t,{r}),'wood',ry?{p:[z+(r()-.5)*.004,y,cx],r:[0,ry,(r()-.5)*.002]}:{p:[cx,y,z+(r()-.5)*.004],r:[0,0,(r()-.5)*.003]},warm(r,k));
   if(nails)for(const e of[-1,1])for(const q of[-.25,.25]){const nx=cx+e*(l/2-.05),ny=y+q*hh;nail(b,ry?[z+Math.sign(ry)*(t/2+.0045),ny,nx]:[nx,ny,z+t/2+.0045],ry);}}}
}
const nail=(b,p,ry=0)=>b.add(new THREE.CircleGeometry(.0044,6),'iron',{p,r:ry?[0,ry,0]:[0,0,0]},0xffffff,.8);
const post=(b,r,x,z,h=2.6,s=.13,y0=0)=>b.add(board(h,s,s,{r,ch:.012,warp:.004,tile:2.6}),'wood',{p:[x,y0+h/2,z],r:[0,0,Math.PI/2]},warm(r,.84));
const beam=(b,r,a,c,s=.16,h=s)=>{const A=V(...a),C=V(...c),d=C.clone().sub(A),l=d.length();const m=new THREE.Matrix4().compose(A.add(C).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(1,0,0),d.normalize()),V(1,1,1));b.add(board(l,h,s,{r,ch:.012,warp:.006,tile:2.6}),'wood',m,warm(r,.8));};
function bars(b,x0,x1,y0,y1,z){const n=Math.round((x1-x0)/.105);for(let i=1;i<n;i++){const x=x0+(x1-x0)*i/n;b.add(new THREE.CylinderGeometry(.0085,.0085,y1-y0,8,1,true),'iron',{p:[x,(y0+y1)/2,z]});}}
/* a half door: boards, frame, one diagonal brace, strap hinges and a latch. Origin at the hinge, bottom. */
export function halfDoor(b,r,w,h,k=1){
 const n=Math.round(w/.145);for(let i=0;i<n;i++)b.add(board(h-.02,w/n-.004,.024,{r}),'wood',{p:[(i+.5)*w/n,h/2,0],r:[0,0,Math.PI/2]},warm(r,k*1.04));
 for(const s of[1,-1]){const z=s*.024;for(const y of[.08,h-.07])b.add(board(w,.115,.024,{r}),'wood',{p:[w/2,y,z]},warm(r,k*.92));
  const l=Math.hypot(w-.05,h-.28);b.add(board(l,.105,.022,{r}),'wood',{p:[w/2,h/2,z*.96],r:[0,0,Math.atan2(h-.28,w-.05)]},warm(r,k*.92));}
 b.add(rbox(w+.03,.03,.10,.008),'wood',{p:[w/2,h+.012,0],uv:[.4,.06,.1,.25]},warm(r,k*1.1));                 // worn cap rail
 for(const y of[.2,h-.2])for(const s of[1,-1]){b.add(rbox(.34,.034,.005,.002),'iron',{p:[.17,y,s*.039]});for(const x of[.06,.17,.28])b.add(new THREE.SphereGeometry(.007,8,6),'iron',{p:[x,y,s*.043],s:[1,1,.5]});}
}
function stallFront(b,r,cx,k){                                                                        // one stall across the aisle, seen from the aisle (+z)
 const z=L.ZB,w=L.W/2,d=.56;post(b,r,cx-w,z,3.0,.14);
 for(const [a,c] of[[cx-w+.07,cx-d],[cx+d,cx+w-.07]]){wall(b,r,{x0:a,x1:c,y1:1.3,z,k});b.add(board(c-a,.09,.07,{r}),'wood',{p:[(a+c)/2,1.335,z]},warm(r,.9));bars(b,a,c,1.38,2.32,z);}
 for(const s of[-1,1])post(b,r,cx+s*(d+.045),z,2.42,.09);
 beam(b,r,[cx-w,2.4,z],[cx+w,2.4,z],.10,.13);
 b.at({p:[cx-d,.05,z+.02]},()=>halfDoor(b,r,d*2,1.12,k));
 b.at({p:[cx+d+.02,.98,z+.075]},()=>{b.add(rbox(.05,.11,.008,.002),'iron');b.add(tube([[-.02,.0,.006],[-.02,.0,.03],[-.12,.0,.03],[-.13,-.012,.03]],.006),'iron');});
 wall(b,r,{x0:cx-w,x1:cx+w,y1:3.5,z:z-2.7,k:.7});                                                         // back wall
 wall(b,r,{x0:z-2.7,x1:z,y1:2.1,z:cx-w,ry:Math.PI/2,k:.8});b.add(board(w*2,2.8,.03,{r,seg:2}),'wood',{p:[cx,3.52,z-1.35],r:[Math.PI/2,0,0]},[.7,.6,.5]);
}

/* Built a little at a time: whoever builds it decides when to go on, so the game never waits for a barn. */
export function* barnSteps(M){
 const r=rng(71),b=new Builder(M,'barn');const {XL,XR,ZF,ZB,ZR,SEAM}=L,[d0,d1]=L.DOOR,H=2.44;
 /* own stall ------------------------------------------------ */
 wall(b,r,{x0:XL,x1:d0-.06,y1:H,z:ZF});
 wall(b,r,{x0:d1+.06,x1:.62,y1:H,z:ZF});
 wall(b,r,{x0:.62,x1:XR,y1:1.32,z:ZF});b.add(board(XR-.62,.09,.08,{r}),'wood',{p:[(XR+.62)/2,1.355,ZF]},warm(r));bars(b,.66,XR,1.4,2.36,ZF);
 for(const x of[d0,d1,.62,XR])post(b,r,x,ZF+.015,x===.62?2.44:2.6,.13);
 beam(b,r,[XL-.1,2.52,ZF+.01],[XR+.1,2.52,ZF+.01],.16,.16);
 beam(b,r,[d0,2.36,ZF+.02],[d1,2.36,ZF+.02],.13,.12);yield;
 wall(b,r,{x0:ZF,x1:ZR,y1:2.7,z:XL,ry:Math.PI/2,k:.92});
 for(const z of[-1.0,1.4]){b.add(board(2.7,.12,.09,{r,ch:.012}),'wood',{p:[XL+.05,1.35,z],r:[0,Math.PI/2,Math.PI/2],order:'YXZ'},warm(r,.85));}
 wall(b,r,{x0:ZF,x1:ZR,y1:1.5,z:XR,ry:-Math.PI/2,k:.86});for(let z=ZF+.12;z<ZR;z+=.115)b.add(new THREE.CylinderGeometry(.0085,.0085,.96,8,1,true),'iron',{p:[XR,1.98,z]});
 wall(b,r,{x0:XL,x1:XR,y1:2.7,z:ZR,k:.8});yield;
 /* the stall door, swung open against the left wall */
 b.at({p:[d0-.015,.09,ZF+.09],r:[0,-1.86,0]},()=>halfDoor(b,r,d1-d0-.06,1.2,.95));
 for(const y of[.42,1.0])b.add(new THREE.CylinderGeometry(.012,.012,.07,10),'iron',{p:[d0-.01,y,ZF+.09]});
 b.add(rbox(d1-d0,.05,.16,.014),'wood',{p:[(d0+d1)/2,.02,ZF],uv:[.45,.06,.2,.33]},warm(r,1.1));                       // worn sill
 /* near side of the aisle, left and right of the stall */
 wall(b,r,{x0:L.END,x1:XL,y1:H,z:ZF-.02,k:.9});for(const x of[L.END,-4.6,XL-.02])post(b,r,x,ZF,2.9,.14);
 wall(b,r,{x0:XR,x1:SEAM,y1:1.32,z:ZF-.01,k:.95});post(b,r,SEAM,ZF,2.9,.14);yield;
 beam(b,r,[L.END,2.5,ZF-.01],[XL,2.5,ZF-.01],.15);beam(b,r,[XR,2.5,ZF-.01],[SEAM,2.5,ZF-.01],.15);
 /* far side */
 wall(b,r,{x0:L.OPEN[1]+.08,x1:.3,y1:2.9,z:ZB});wall(b,r,{x0:L.END,x1:L.OPEN[0]-.08,y1:2.9,z:ZB});
 for(const x of L.OPEN)post(b,r,x,ZB,3.1,.17);beam(b,r,[L.OPEN[0]-.2,3.08,ZB],[L.OPEN[1]+.2,3.08,ZB],.17,.2);
 wall(b,r,{x0:L.END,x1:SEAM,y0:3.2,y1:3.7,z:ZB});yield;
 stallFront(b,r,slotX(0),1);beam(b,r,[.2,3.0,ZB],[SEAM,3.0,ZB],.16,.16);yield;
 /* the left end of the aisle, open to the yard */
 for(const z of[ZB+.35,ZF-.35])post(b,r,L.END,z,2.9,.17);beam(b,r,[L.END,2.86,ZB],[L.END,2.86,ZF],.17,.2);
 wall(b,r,{x0:ZB,x1:ZB+.35,y1:3.6,z:L.END,ry:Math.PI/2});wall(b,r,{x0:ZF-.35,x1:ZF,y1:3.6,z:L.END,ry:Math.PI/2});wall(b,r,{x0:ZB,x1:ZF,y0:2.95,y1:3.6,z:L.END,ry:Math.PI/2});
 /* roof of the aisle: beams and boards, with a hayloft feel */
 for(const x of[-5.9,-3.3,-.8,.3])beam(b,r,[x,3.2,ZB-.1],[x,3.2,ZF+.1],.15,.2);
 for(let i=0;i<9;i++)beam(b,r,[L.END,3.34,ZB+.2+i*.375],[SEAM,3.34,ZB+.2+i*.375],.35,.03);
 for(let i=0;i<13;i++)beam(b,r,[XL-.2,2.95,ZF+.2+i*.375],[XR+.2,2.95,ZF+.2+i*.375],.36,.03);                        // ceiling over the stall
 for(const z of[-.6,1.2])beam(b,r,[XL,2.84,z],[XR,2.84,z],.13,.17);yield;
 const own=yield* b.steps();
 /* floors --------------------------------------------------- */
 const f=new Builder(M,'floor'),ground=(x0,x1)=>{const w=x1-x0,g=new THREE.PlaneGeometry(w,3.3,Math.round(w*3.2),10);g.rotateX(-Math.PI/2);const p=g.attributes.position,uv=g.attributes.uv,k=Math.PI*2/L.TWO;
  for(let i=0;i<p.count;i++){const x=p.getX(i)+(x0+x1)/2,z=p.getZ(i);p.setY(i,(Math.sin(x*k*2)+Math.sin(z*3.7+x*k))*.008);uv.setXY(i,(x-SEAM)/L.TWO*3,z/1.6);}g.computeVertexNormals();return g;};
 f.add(ground(L.END,SEAM),'dirt',{p:[(L.END+SEAM)/2,0,(ZF+ZB)/2]},[1.05,.80,.56]);
 const out=new THREE.PlaneGeometry(26,9);out.rotateX(-Math.PI/2);f.add(out,'dirt',{p:[-4,-.03,ZB-4.5],uv:[13,4.5]},[1.0,.95,.55]);
 const out2=new THREE.PlaneGeometry(9,14);out2.rotateX(-Math.PI/2);f.add(out2,'dirt',{p:[L.END-4.5,-.03,-3.7],uv:[4.5,7]},[1.0,.92,.55]);
 own.add(f.build({cast:false}));yield;
 /* two stalls of the row, and the same two again and again ---- */
 const c=new Builder(M,'row'),a0=SEAM,a1=SEAM+L.TWO,mid=(a0+a1)/2;
 stallFront(c,r,slotX(1),1);yield;stallFront(c,r,slotX(2),1);yield;
 for(const [p,q] of[[a0,mid],[mid,a1]]){wall(c,r,{x0:p,x1:q,y1:1.32,z:ZF-.01,k:.95});c.add(board(q-p,.09,.08,{r}),'wood',{p:[(p+q)/2,1.355,ZF-.01]},warm(r,.9));bars(c,p,q,1.4,2.36,ZF);post(c,r,q,ZF,2.9,.14);wall(c,r,{x0:p,x1:q,y1:2.6,z:ZF+2.6,k:.5});}yield;
 beam(c,r,[a0,2.5,ZF-.01],[a1,2.5,ZF-.01],.15);wall(c,r,{x0:a0,x1:a1,y0:3.2,y1:3.7,z:ZB});beam(c,r,[a0,3.0,ZB],[a1,3.0,ZB],.16,.16);
 for(const x of[a0,mid])beam(c,r,[x,3.2,ZB-.1],[x,3.2,ZF+.1],.15,.2);
 for(let i=0;i<9;i++)beam(c,r,[a0,3.34,ZB+.2+i*.375],[a1,3.34,ZB+.2+i*.375],.35,.03);
 const pair=yield* c.steps();{const g=new Builder(M,'row-floor');g.add(ground(a0,a1),'dirt',{p:[(a0+a1)/2,0,(ZF+ZB)/2]},[1.05,.80,.56]);pair.add(g.build({cast:false}));}
 const row=new THREE.Group();row.name='row';row.add(pair);for(let i=1;i<L.PAIRS;i++){const q=pair.clone();q.position.x=i*L.TWO;row.add(q);}yield;
 /* the end of the aisle always stays the same way off */
 const e=new Builder(M,'end');wall(e,r,{x0:ZB,x1:ZF,y1:3.6,z:0,ry:-Math.PI/2,k:.8,nails:false});const end=e.build();
 return {own,row,end};
}

/* The ranch beyond the door: a photograph taken inside the real game, of just the piece one can see from here and
 * with more than a screen's worth of detail in it. The ground runs on from the door sill. Kept bright, because
 * outside is brighter than a barn. VIEW is the piece of the picture plane it covers, in metres. */
export const VIEW={z:-6.15,x:[-5.6,-.2],y:[-.4,3.6]};
export function buildView(loadTex){
 const t=loadTex('menu-stall/img/view-door.webp',{srgb:true,repeat:false,flipY:true});
 const m=new THREE.ShaderMaterial({uniforms:{t:{value:t},g:{value:1.6}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 u;uniform sampler2D t;uniform float g;void main(){vec3 c=texture2D(t,u).rgb;c=c/(1.03-.72*c);c=mix(c,vec3(1.,.86,.62)*dot(c,vec3(.3,.6,.1)),.10);gl_FragColor=vec4(c*g,1.);}'});m.name='ranch-view';
 const q=new THREE.Mesh(new THREE.PlaneGeometry(VIEW.x[1]-VIEW.x[0],VIEW.y[1]-VIEW.y[0]),m);q.position.set((VIEW.x[0]+VIEW.x[1])/2,(VIEW.y[0]+VIEW.y[1])/2,VIEW.z);q.name='view-door';q.castShadow=q.receiveShadow=false;
 return q;
}
