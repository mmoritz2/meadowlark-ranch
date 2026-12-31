/* What is seen of the black bowl: the potter's old kiln by the river with bench, wheel and flat stone, the six pieces where the friends hid
   them, the mended bowl, and the one who comes to drink from it. Rules and places: plan.mjs. What is kept and given: features/gold-bowl.js. */
import * as K from './plan.mjs?v=1';
import {glaze,trace,gold} from './glaze.js?v=1';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),hyp=Math.hypot,PI=Math.PI,TAU=PI*2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),dice=n=>{const s=Math.sin(n*12.9898+4.1)*43758.5453;return s-Math.floor(s);};
/** how wide the bowl is, in metres from the middle to the rim */
export const RIM=.185;
const CSS=`#gbLine{position:fixed;left:50%;top:calc(20px + env(safe-area-inset-top));transform:translateX(-50%);z-index:12;display:none;width:max-content;max-width:min(560px,calc(100vw - 32px));box-sizing:border-box;padding:10px 20px 11px;border-radius:18px;background:rgba(38,27,18,.88);border:1px solid rgba(255,218,150,.32);color:#fff6e2;font:800 18px/1.25 Nunito,system-ui,sans-serif;text-align:center;text-wrap:balance;pointer-events:none}#gbLine.on{display:block}
body:is(.se-ov-open,.se-screen-open,.se-frame-open,.dialogue-open,.freecam,.posing,.photo-studio,.sc-card,.sc-rest,.gb-page) #gbLine{display:none!important}
@media(max-height:500px){#gbLine{left:calc(50% + 47px);top:calc(8px + env(safe-area-inset-top));font-size:15.5px;padding:7px 16px 8px;max-width:min(376px,calc(100vw - 474px))}}
@media(max-width:600px){#gbLine{top:calc(188px + env(safe-area-inset-top));font-size:16px}}
body.gb-guest :is(#rushQuick,#seWay,#ftWay){display:none!important}
body.gb-film :is(#seRidePace,#seGoal,#statusCard,#leadBtn,#flyBtn,#rrChip,#rrBadge,#seNorth,#ctx,#questTrack){display:none!important}`;

/* ---- the kiln: a beehive of brick, course by course ---- */
const R0=1.02,WALL=.56,FOOT=.26,H=.105,GAP=.010;
function kiln(b,art){const {stone,mortar,iron}=art.kit.mats,m=(n,c,k=.42)=>art.kit.material(n,c,.94,0,'scanned/rock_boulder_cracked',k);
 const bricks=[m('fired brick','#c39c80'),m('fired brick, darker','#a3816b'),m('fired brick, burnt','#75645a'),m('fired brick, pale','#d3b89e')],soot=art.kit.material('soot','#14100e',1);
 const radius=y=>{const h=y-FOOT-WALL;return h<=0?R0:R0*Math.sqrt(Math.max(0,1-(h/1.06)**2));},mouth=(x,y)=>{const h=y-FOOT;return Math.abs(x)<(h<.34?.31:.31*Math.sqrt(Math.max(0,1-((h-.34)/.36)**2)));};
 for(let i=0;i<30;i++){const a=i/30*TAU,s=.86+.24*dice(i);b.mesh(new art.kit.T.DodecahedronGeometry(.16,1),stone,Math.sin(a)*1.10,.09,Math.cos(a)*1.10,[dice(i+9)*3,a,dice(i+5)*3],[s*1.02,.92,.86]);}
 b.cylinder(1.08,1.14,FOOT-.03,mortar,0,(FOOT-.03)/2,0,null,40);
 let y=FOOT+H/2;for(let row=0;row<15;row++){const r=radius(y),next=radius(y+H+GAP),n=Math.max(7,Math.round(TAU*r/.225)),tilt=Math.atan2(r-next,H+GAP);if(r<.24)break;
  for(let i=0;i<n;i++){const a=(i+(row%2)*.5)/n*TAU,x=Math.sin(a)*r,z=Math.cos(a)*r;if(z>0&&mouth(x,y))continue;const k=dice(row*31+i),high=row>9?.45:0;b.box(TAU*r/n-GAP,H,.125,bricks[k<.10+high?2:k<.40+high*.4?1:k>.90?3:0],x*(.985+.02*dice(i*7+row)),y,z*(.985+.02*dice(i*7+row)),[-tilt,a,0,'YXZ'],.010);}
  y+=(H+GAP)*Math.max(.62,Math.cos(tilt*.92));}
 /* mortar behind the bricks, and black inside */
 const prof=[];for(let i=0;i<=16;i++){const h=FOOT+i/16*(WALL+1.0);prof.push([Math.max(.12,radius(h)-.035),h]);}const cut=(list,mat,back)=>{const g=new art.kit.T.LatheGeometry(list.map(p=>new art.kit.T.Vector2(...p)),64),p=g.attributes.position,ix=[...g.index.array],keep=[];for(let i=0;i<ix.length;i+=3){let x=0,h=0,z=0;for(let j=0;j<3;j++){x+=p.getX(ix[i+j])/3;h+=p.getY(ix[i+j])/3;z+=p.getZ(ix[i+j])/3;}if(!(z>0&&mouth(x,h)))keep.push(...(back?[ix[i],ix[i+2],ix[i+1]]:ix.slice(i,i+3)));}g.setIndex(keep);if(back){const n=g.attributes.normal;for(let i=0;i<n.array.length;i++)n.array[i]*=-1;}b.mesh(g,mat,0,0,0,null,null,false);};
 cut(prof,mortar,false);cut(prof.map(([r,h])=>[r-.05,h]),soot,true);b.cylinder(R0-.08,R0-.08,.03,soot,0,FOOT+.012,0,null,32);
 /* an arch of standing bricks round the mouth, and its sill */
 const n=11;for(let i=0;i<=n;i++){const a=-PI/2+PI*i/n,x=Math.sin(a)*.375,h=FOOT+.34+Math.cos(a)*.42,z=Math.sqrt(Math.max(.01,radius(h)**2-x*x))+.015;b.box(.105,.17,.17,bricks[i%3===1?1:i%4===2?2:0],x,h,z,[0,Math.atan2(x,z)*.6,-a*.98],.012);}
 for(const k of[-1,1])for(let i=0;i<3;i++)b.box(.115,.105,.17,bricks[(i+k+2)%3],k*.375,FOOT+.055+i*.115,Math.sqrt(R0*R0-.14)+.02,[0,k*.2,0],.012);
 b.box(.98,.06,.30,stone,0,FOOT-.01,1.06,null,.02);
 /* the smoke hole: a short neck, and an iron plate leaning on it */
 const top=FOOT+WALL+.985;for(let row=0;row<3;row++)for(let i=0;i<8;i++){const a=(i+(row%2)*.5)/8*TAU;b.box(.155,H,.11,bricks[(i+row)%3===0?1:2],Math.sin(a)*.215,top+row*.113,Math.cos(a)*.215,[0,a,0],.010);}
 b.cylinder(.165,.165,.34,soot,0,top+.10,0,null,16);
 /* old ash in front of the mouth, a poker, and wood that nobody burnt */
 b.beam([.62,.05,1.28],[.80,1.25,.86],.018,.018,iron);b.torus(.045,.008,iron,.812,1.29,.845,[0,.5,0]);
}
/* ---- pots: turned shapes in five glazes ---- */
function pots(b,art){const M=(n,c,r,s=null)=>art.kit.material(n,c,r,.0,s),dark=M('black glaze','#17110f',.17),green=M('green glaze','#7f9d86',.20),ash=M('ash glaze','#b7a584',.34),blue=M('blue glaze','#33475f',.20),clay=M('bare clay','#b4775a',.93);
 const S={jug:[[0,0],[.060,0],[.066,.01],[.098,.075],[.106,.13],[.090,.19],[.054,.235],[.046,.262],[.060,.292],[.054,.292],[.040,.262],[.046,.235],[0,.20]],bowl:[[0,0],[.042,0],[.044,.012],[.082,.036],[.104,.082],[.106,.092],[.100,.092],[.078,.042],[0,.022]],vase:[[0,0],[.05,0],[.075,.04],[.088,.12],[.070,.21],[.030,.27],[.026,.32],[.042,.35],[.036,.35],[.020,.32],[.024,.27],[0,.24]],cup:[[0,0],[.034,0],[.040,.01],[.044,.075],[.046,.09],[.041,.09],[.038,.02],[0,.014]],crock:[[0,0],[.12,0],[.145,.03],[.165,.16],[.155,.28],[.125,.33],[.135,.35],[.125,.35],[.112,.33],[.14,.27],[0,.24]]};
 return {S,dark,green,ash,blue,clay,put:(kind,mat,x,y,z,s=1)=>b.mesh(new art.kit.T.LatheGeometry(S[kind].map(p=>new art.kit.T.Vector2(p[0]*s,p[1]*s)),28),mat,x,y,z,null,null,false)};}
function bench(b,art){const {aged,oak,iron,brass,cloth,stone}=art.kit.mats,P=pots(b,art),y=K.BENCH.top;
 for(let i=0;i<5;i++)b.box(2.05,.045,.146,aged,0,y-.022,-.30+i*.150,[0,(dice(i)-.5)*.008,0],.008);for(const x of[-.90,.90]){for(const z of[-.27,.27])b.box(.085,y-.05,.085,aged,x,(y-.05)/2,z,[0,0,-x*.03]);b.box(.06,.09,.62,aged,x,y-.10,0);}b.box(1.8,.05,.07,aged,0,.24,-.27);
 b.box(1.72,.03,.40,aged,0,.27,-.06);
 /* a roof of boards over it, on four posts */
 const top=(z)=>2.02+.20*(z+.62);for(const x of[-1.14,1.14])for(const z of[-.62,.66])b.box(.095,top(z),.095,aged,x,top(z)/2,z,[0,.1*x,0]);for(const z of[-.62,.66])b.beam([-1.32,top(z)-.03,z],[1.32,top(z)-.03,z],.075,.095,aged);
 const lean=Math.atan(.20);for(let i=0;i<17;i++)b.box(.158,.026,1.86,aged,-1.30+i*.1625,top(.02)+.055+(i%2)*.014+dice(i+60)*.006,.02,[-lean,0,(dice(i+3)-.5)*.02],.006);
 /* on the bench: what a potter leaves behind */
 P.put('jug',P.green,-.84,y,-.20);P.put('vase',P.blue,-.62,y,-.25,.9);P.put('cup',P.ash,-.70,y,.02);P.put('cup',P.dark,-.58,y,.08);P.put('crock',P.ash,-.62,.285,-.06);P.put('bowl',P.clay,-.12,.285,-.05,1.25);P.put('bowl',P.clay,-.12,.345,-.05,1.25);P.put('bowl',P.clay,-.12,.405,-.05,1.25);P.put('jug',P.clay,.30,.285,-.08,1.1);P.put('crock',P.green,.66,.285,-.06,.86);
 /* the little box with the gold, the brush, and the note under a pebble */
 const x=.70,z=-.14;b.box(.20,.012,.14,oak,x,y+.006,z);for(const k of[-1,1]){b.box(.20,.07,.012,oak,x,y+.04,z+k*.064);b.box(.012,.07,.14,oak,x+k*.094,y+.04,z);}b.box(.20,.012,.14,oak,x,y+.125,z-.115,[-1.25,0,0]);const dust=art.kit.material('gold powder','#e8a83a',.38,.75);dust.emissive?.set?.('#6a3c06');b.mesh(new art.kit.T.SphereGeometry(1,20,8,0,TAU,0,PI/2),dust,x,y+.030,z,null,[.084,.034,.054],false);
 b.beam([x-.24,y+.012,z+.12],[x-.02,y+.018,z+.16],.009,.009,oak);b.cylinder(.004,.011,.045,P.dark,x-.262,y+.012,z+.116,[0,.18,PI/2],10);b.box(.19,.002,.15,cloth,.40,y+.003,-.22,[0,.22,0],.0005);b.sphere(.030,.017,.024,stone,.34,y+.016,-.25);b.cylinder(.05,.05,.004,brass,.44,y+.003,.20,null,20);
}
function wheel(b,art){const {aged,oak,iron,stone}=art.kit.mats,P=pots(b,art);b.cylinder(.44,.44,.085,stone,0,.17,0,null,40);b.cylinder(.030,.030,.60,iron,0,.36,0,null,12);b.cylinder(.170,.150,.030,oak,0,.665,0,null,32);for(const x of[-.52,.52]){for(const z of[-.44,.44])b.box(.075,.60,.075,aged,x,.30,z);b.box(.06,.075,.94,aged,x,.58,0);}for(const z of[-.44,.44])b.box(1.10,.07,.06,aged,0,.50,z);b.box(1.12,.04,.20,aged,0,.615,-.47);b.box(.94,.04,.26,aged,0,.62,-.80);for(const x of[-.40,.40])b.box(.07,.60,.07,aged,x,.30,-.80);P.put('bowl',P.clay,0,.68,0,1.05);b.box(.05,.012,.24,oak,.42,.625,.12,[0,.4,0]);}
function flat(b,art){const T=art.kit.T,top=K.STONE.top,n=30,ring=[[.30,top],[.545,top-.004],[.600,top-.022],[.632,top-.075],[.655,top*.42],[.690,-.05]],P=[];
 /* every little face for itself, so that the picture of the rock lies flat on each of them */
 const at=(j,i)=>{const [r,y]=ring[j],a=(i%n)/n*TAU,k=1+.10*Math.sin(a*3+1)+.06*Math.sin(a*5+2.2)+(j>1?.035*(dice(i%n+j*41)-.5):.02*(dice(i%n+5)-.5)),d=(dice(i%n*3+j*17)-.5);return [Math.sin(a)*r*k*1.12,y+d*(j<2?.007:.022),Math.cos(a)*r*k*.92];};
 for(let i=0;i<n;i++){P.push(...at(0,i),...at(0,i+1),0,top+.002,0);for(let j=1;j<ring.length;j++)P.push(...at(j-1,i),...at(j,i),...at(j-1,i+1),...at(j-1,i+1),...at(j,i),...at(j,i+1));}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.computeVertexNormals();b.mesh(g,art.kit.mats.stone,0,0,0);}
function wood(b,art){const {aged}=art.kit.mats;for(let r=0,n=6;r<4;r++,n--)for(let i=0;i<n;i++){const s=.050+.016*dice(r*9+i);b.cylinder(s,s*1.04,.62+.10*dice(i+r),aged,(i-(n-1)/2)*.128,.065+r*.108,(dice(i*3+r)-.5)*.07,[PI/2,0,dice(r+i*5)*3],9);}}

/* ---- the bowl: its two shells, seen through a picture of the piece ---- */
const HIGH=.108,rise=r=>.014+HIGH*Math.pow(r,2.1);
function shells(T,ring){const P=[],U=[],I=[],seg=72,rows=16,add=(out)=>{const from=P.length/3;for(let j=0;j<=rows;j++){const r=j/rows,R=RIM*r*(out?1.028:1),y=rise(r)-(out?.0105*(1-.45*r):0);for(let i=0;i<=seg;i++){const a=i/seg*TAU,x=Math.cos(a),y2=Math.sin(a);P.push(x*R,y,-y2*R);U.push(.5+.4965*x*Math.min(r,.996),.5+.4965*y2*Math.min(r,.996));}}for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){const a=from+j*(seg+1)+i,b=a+seg+1;I.push(...(out?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));}return from+rows*(seg+1);};
 const inner=add(false),outer=add(true);for(let i=0;i<seg;i++)I.push(inner+i,inner+i+1,outer+i,inner+i+1,outer+i+1,outer+i);
 if(ring){const from=P.length/3;for(const [r,y]of[[.058,.010],[.060,-.012],[.050,-.012],[.049,.006]])for(let i=0;i<=seg;i++){const a=i/seg*TAU;P.push(Math.cos(a)*r,y,-Math.sin(a)*r);U.push(.5+.02*Math.cos(a),.5+.02*Math.sin(a));}for(let j=0;j<3;j++)for(let i=0;i<seg;i++){const a=from+j*(seg+1)+i,b=a+seg+1;I.push(a,a+1,b,a+1,b+1,b);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}
const canvasMap=(T,e,color=true)=>{const t=new T.CanvasTexture(e);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};

export function createStage({G,onTouch}){
 const T=G.THREE,W=G.world,H=G.horse,P=H.player,A=G.anim,ground=W.groundH,own=o=>{o.onBeforeRender=()=>{};o.raycast=()=>{};return o;};
 const root=new T.Group(),at=K.KILN,stoneAt=K.spot(K.STONE.x,K.STONE.z);root.name='The old kiln';G.scene.add(root);
 let built=null,solid=false,clock=0,line=null,said='',until=0,base=null,shard=null,mats={},lying={},onBench={},bowl=null,water=null,glint=null,S=null,rings=[],marked=false,film=null;
 const tone=(f,sec,v,late=0,kind='sine')=>G.beep?.(f,f*1.002,sec,kind,v,late),SCALE=[293.66,349.23,392,440,523.25,587.33,698.46,783.99,880];
 /** a part of the place stands on the ground where it is, not where the kiln is */
 const stand=(name,fn,x,z,turn=0)=>{const art=W.ranchBuilderArt;art.extend(name,b=>fn(b,art));const g=art.create(name),p=K.spot(x,z);g.name='Old kiln | '+name.slice(3);g.position.set(p.x,ground(p.x,p.z)-.015,p.z);g.rotation.y=at.turn+turn;root.add(g);return g;};
 function build(){return built||=(async()=>{const art=W.ranchBuilderArt;if(!art?.kit)throw Error('builder not ready');await art.ready;
  for(const [n,f,x,z,t]of[['gb_kiln',kiln,0,0,0],['gb_bench',bench,K.BENCH.x,K.BENCH.z,K.BENCH.turn],['gb_wheel',wheel,-2.35,.35,1.9],['gb_stone',flat,K.STONE.x,K.STONE.z,.3],['gb_wood',wood,1.55,-.85,.5]]){stand(n,f,x,z,t);await new Promise(r=>setTimeout(r,30));}
  base=glaze(512,{light:false});shard=shells(T,false);
  glint=own(new T.Sprite(new T.SpriteMaterial({name:'Black bowl | glint',map:star(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0})));glint.name='Black bowl | glint';glint.visible=false;glint.renderOrder=5;G.scene.add(glint);
  root.updateMatrixWorld(true);const put=(x,z,r,height)=>{const p=K.spot(x,z);W.colliders?.push({x:p.x,z:p.z,r,height});};put(0,0,1.26,2);put(-2.35,.35,.72,.7);put(1.55,-.85,.5,.45);{const s=Math.sin(K.BENCH.turn),c=Math.cos(K.BENCH.turn);for(const k of[-.95,-.35,.35,.95])put(K.BENCH.x+c*k,K.BENCH.z-s*k,.48,2);}
  root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});root.visible=false;await G.programWarmup?.soon?.(root,6000,{files:true});root.visible=true;solid=true;return true;})().catch(e=>{built=null;root.clear();throw e;});}
 function star(){const e=document.createElement('canvas');e.width=e.height=64;const c=e.getContext('2d');c.translate(32,32);const q=c.createRadialGradient(0,0,0,0,0,30);q.addColorStop(0,'rgba(255,246,214,1)');q.addColorStop(.16,'rgba(255,220,140,.55)');q.addColorStop(1,'rgba(255,200,90,0)');c.fillStyle=q;for(let k=0;k<2;k++){c.beginPath();c.moveTo(0,-31);c.quadraticCurveTo(1.6,-1.6,31,0);c.quadraticCurveTo(1.6,1.6,0,31);c.quadraticCurveTo(-1.6,1.6,-31,0);c.quadraticCurveTo(-1.6,-1.6,0,-31);c.fill();c.scale(.42,.42);c.rotate(PI/4);}return canvasMap(T,e);}
 /* ---- the pieces ---- */
 function skin(id){if(mats[id])return mats[id];const n=512,e=document.createElement('canvas');e.width=e.height=n;const c=e.getContext('2d');c.translate(n/2,n/2);trace(c,id,n/2);c.save();c.clip();c.drawImage(base,-n/2,-n/2,n,n);c.restore();c.lineWidth=n*.010;c.strokeStyle='#8d7059';c.stroke();return mats[id]=new T.MeshStandardMaterial({name:'Black bowl | '+id,map:canvasMap(T,e),alphaTest:.5,side:T.DoubleSide,roughness:.36,metalness:0,envMapIntensity:.42});}
 function piece(id){const g=new T.Group(),m=new T.Mesh(shard,skin(id)),[x,y]=K.middleOf(K.SHAPES[id]);m.position.set(-x*RIM,-rise(hyp(x,y))+.012,y*RIM);m.castShadow=m.receiveShadow=true;own(m);g.add(m);g.name='Black bowl | piece '+id;return g;}
 function hide(id){const p=K.pieceOf(id),g=lying[id]=piece(id);g.scale.setScalar(1.35);const y=ground(p.x,p.z),e=.5,nx=(ground(p.x-e,p.z)-ground(p.x+e,p.z))/(2*e),nz=(ground(p.x,p.z-e)-ground(p.x,p.z+e))/(2*e);g.position.set(p.x,y+.035,p.z);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(nx,1,nz).normalize()).multiply(new T.Quaternion().setFromEuler(new T.Euler(.34,p.turn,.16,'YXZ')));G.scene.add(g);return g;}
 function bench2(k){for(const [i,id]of K.IDS.entries()){const want=!!k[id]&&!k.whole;if(want&&!onBench[id]){const g=onBench[id]=piece(id),p=K.spot(K.BENCH.x,K.BENCH.z),turn=at.turn+K.BENCH.turn,x=-.16+(i%3)*.27,z=.00+(i>2?.21:0)-(i%3===2?.0:.03);g.position.set(p.x+Math.cos(turn)*x+Math.sin(turn)*z,ground(p.x,p.z)+K.BENCH.top+.006,p.z-Math.sin(turn)*x+Math.cos(turn)*z);g.rotation.set(0,i*1.3,0);root.add(g);}if(onBench[id])onBench[id].visible=want;}}
 /* ---- the mended bowl ---- */
 function mended(){if(bowl)return bowl;const n=768,e=document.createElement('canvas');e.width=e.height=n;const c=e.getContext('2d');c.drawImage(glaze(n,{light:false}),0,0);const l=document.createElement('canvas');l.width=l.height=n;const q=l.getContext('2d');q.fillStyle='#000';q.fillRect(0,0,n,n);for(const o of[c,q]){o.save();o.translate(n/2,n/2);gold(o,n/2,()=>true,1.25);o.restore();}
  bowl=new T.Group();bowl.name='Black bowl | mended';const m=new T.Mesh(shells(T,true),new T.MeshStandardMaterial({name:'Black bowl | mended',map:canvasMap(T,e),emissiveMap:canvasMap(T,l),emissive:new T.Color(1,.72,.34),emissiveIntensity:.42,metalnessMap:canvasMap(T,l,false),metalness:1,roughness:.17,side:T.DoubleSide,envMapIntensity:1.2}));m.castShadow=m.receiveShadow=true;own(m);bowl.add(m);
  water=own(new T.Mesh(new T.CircleGeometry(RIM*.83,40).rotateX(-PI/2),new T.MeshStandardMaterial({name:'Black bowl | water',color:'#16333c',transparent:true,opacity:.62,roughness:.04,metalness:.05,envMapIntensity:1.6,depthWrite:false})));water.position.y=rise(.83);water.name='Black bowl | water';water.visible=false;water.renderOrder=3;bowl.add(water);bowl.scale.setScalar(1.25);bowl.position.set(stoneAt.x,ground(stoneAt.x,stoneAt.z)+K.STONE.top+.004,stoneAt.z);root.add(bowl);return bowl;}
 /* ---- the line ---- */
 function say(key){if(!line){const s=document.createElement('style');s.textContent=CSS;document.head.append(s);line=document.createElement('div');line.id='gbLine';line.setAttribute('role','status');document.body.append(line);}
  const text=K.SAY[key]||'';if(text&&text!==said&&clock>until-1.3){said=text;until=clock+3.2;line.textContent=text;line.classList.add('on');}else if(text&&text===said)until=Math.max(until,clock+.8);if(clock>until&&said){said='';line.classList.remove('on');}}
 const hush=()=>{said='';until=0;line?.classList.remove('on');};
 /* ---- the guest ---- */
 /** what it is to do next: it begins as soon as it stands still, for a step still being walked would stop it again */
 /** The head goes down as if to grass, but only as far as the water in the bowl; there it sips. down, nod: degrees the neck and the head are held
  * higher for that; the rest is found while it drinks, by looking how high the lip is. */
 const SIP={down:-24,nod:10,lip:.030},here=new T.Vector3(),sip=(e,t,dt=0)=>{const o=e.rig?.heroMotion?.own?.felt;if(!o)return;const u=(a,b)=>{const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k);},k=u(.25,1.7)*(1-u(K.DRINK-1.9,K.DRINK-.4)),s=u(1.9,2.4)*(1-u(4.9,5.5));
  S.lip??=(()=>{let b=null;e.parts.group.traverse(q=>{if(q.isBone&&/lip_upperC$/.test(q.name))b=q;});return b;})();
  if(S.lip&&dt&&t>1.2&&t<K.DRINK-1.8){S.lip.getWorldPosition(here);const more=bowl.position.y+water.position.y*bowl.scale.y+SIP.lip-here.y;S.more=clamp((S.more||0)-more*150*dt,-16,18);}
  o.on=k>.001;o.down=(SIP.down+(S.more||0))*k+.6*s*Math.sin(t*5.2);o.nod=SIP.nod*k;o.lip=.004*s*(.5+.5*Math.sin(t*5.2+1));o.yaw=o.tip=0;};
 const act=(e,k)=>{S.want=k;},begin=e=>{const m=e.rig?.heroMotion;if(!S?.want||e.v>.06)return;if(!m?.supportsAction?.(S.want)||m.startAction(S.want))S.want=null;};
 const gilt=(e,k)=>{const u=e.rig?.skin?.material?.userData?.fantasyUniforms?.uFcPage;if(u)u.value.set(1-k,0,0);return !!u;};
 const free=(x,z)=>G.worldPkg?.open?.(x,z)!==false&&!G.onFoot?.waterAt?.(x,z)&&!(W.colliders||[]).some(c=>hyp(c.x-x,c.z-z)<(c.r||.3)+.75);
 /** the way it comes: straight to the stone from where most of the ground is free, rather from behind it as you see it */
 function wayIn(){const you=Math.atan2(stoneAt.x-P.pos.x,stoneAt.z-P.pos.z);let best=null,most=-1;for(let i=0;i<24;i++){const a=you+(i%2?-1:1)*Math.ceil(i/2)*TAU/24,k=wrap(a-Math.atan2(at.x-stoneAt.x,at.z-stoneAt.z));if(Math.abs(k)<.75)continue;let r=2;for(;r<30;r+=1){if(!free(stoneAt.x+Math.sin(a)*r,stoneAt.z+Math.cos(a)*r)||hyp(stoneAt.x+Math.sin(a)*r-P.pos.x,stoneAt.z+Math.cos(a)*r-P.pos.z)<2.4)break;}const score=r-i*.35;if(score>most){most=score;best={a,r:r-1};}}return best;}
 function make(way){const row=G.tables.BREEDS3.find(b=>b[0]===K.KEY);if(!row||!H.standing)return null;const h={id:-834,name:K.NAME,breed:K.KEY,sex:'m',colors:{body:row[5],mane:row[6],page:'100'},coat:row[7]?.coat||null,glow:true,horn:false,wings:false,dragon:false,foal:false,bond:0,stats:{speed:9,stamina:10,jump:9,accel:9,agility:9}},e=H.standing.make(h),g=e.parts.group;
  Object.assign(e,{h,row,pos:new T.Vector3(stoneAt.x+Math.sin(way.a)*way.r,0,stoneAt.z+Math.cos(way.a)*way.r),heading:wrap(way.a+PI),v:0,phase:0});g.name=K.NAME+' at the old kiln';g.visible=false;return e;}
 function pose(e,v,dt){const g=e.parts.group,quiet=v<.08,G0=A.gaitFor(v);e.phase+=quiet?dt*1.2:v*dt/G0.len*TAU;A.animateHorse(e.parts,e.phase,quiet?.05:G0.amp,G0,true,clock,0,dt);H.dressWithRig(e,e.parts,e.h.colors,{inTurn:true,breed:e.h.breed,coat:e.h.coat,seed:e.h.id});A.tickRig(e,quiet?0:v,dt,clock,0);g.position.set(e.pos.x,ground(e.pos.x,e.pos.z),e.pos.z);g.rotation.y=e.heading;g.visible=!!e.rig&&!e.rigStandIn;}
 /** how far its feet stand from the bowl when it drinks */
 const REACH=1.68;
 function fill(){if(S||!bowl)return false;const way=wayIn();if(!way)return false;const e=make(way);if(!e)return false;water.visible=true;[587.33,523.25,659.25,440].forEach((f,i)=>tone(f,.5,.03,i*.09,'triangle'));S={e,m:{step:'come',t:0},notes:0,wait:0,left:99};return true;}
 function leave(){hush();if(film){film=null;document.body.classList.remove('gb-film');}if(S?.e)H.standing.away(S.e);S=null;}
 function tick(dt,{busy=false,kept={}}={}){
  clock+=dt;if(!solid)return;const far=hyp(P.pos.x-at.x,P.pos.z-at.z);root.visible=far<260;if(far<60){bench2(kept);if(kept.whole)mended().visible=true;else if(bowl)bowl.visible=false;}
  if(water?.visible&&bowl){water.position.y=rise(.83)+.0006*Math.sin(clock*2.1);}
  /* the piece that is nearest and still lies there */
  let near=null,least=190;for(const p of K.PIECES){const d=hyp(P.pos.x-p.x,P.pos.z-p.z),on=!kept[p.id]&&!kept.whole;if(on&&d<130&&!lying[p.id])hide(p.id);if(lying[p.id])lying[p.id].visible=on&&d<130;if(on&&d<least){least=d;near=p;}}
  glint.visible=!!near&&least<75&&!busy;if(glint.visible){const t=(clock%2.6)/2.6,k=Math.max(0,Math.sin(Math.min(1,t*2.4)*PI)),s=clamp(.10+least*.021,.16,1.05);glint.position.set(near.x,lying[near.id].position.y+.09+s*.16,near.z);glint.material.opacity=k*(least<1.6?.35:.95);glint.material.rotation=t*.5;glint.scale.setScalar(s*(.5+.5*k));}
  if(marked!==!!S){marked=!!S;document.body.classList.toggle('gb-guest',marked);}
  if(!S)return;const e=S.e,m=S.m;if(busy||far>K.FAR){leave();return;}
  const dx=P.pos.x-e.pos.x,dz=P.pos.z-e.pos.z,d=hyp(dx,dz),you=Math.atan2(dx,dz),v=Math.abs(P.speed||0),sx=stoneAt.x-e.pos.x,sz=stoneAt.z-e.pos.z,left=S.left=hyp(sx,sz)-REACH;
  if(e.rigStandIn||!e.rig){S.wait+=dt;pose(e,0,dt);gilt(e,0);if(S.wait>25)leave();return;}
  if(m.step==='touch'){m.t+=dt;e.heading+=wrap(you-e.heading)*Math.min(1,dt*2.2);if(!S.nuzzled&&m.t>.15){S.nuzzled=true;e.v=0;act(e,'nuzzle');G.petVoice?.('horse');SCALE.slice(4).forEach((f,i)=>tone(f,1.1,.034,i*.13,'triangle'));}begin(e);pose(e,0,dt);gilt(e,1);if(m.t>2.8){const to={x:e.pos.x,z:e.pos.z,h:e.heading};leave();onTouch(to);}return;}
  const o=K.moment(m,{d,v,there:left<.04&&e.v<.07},dt);let w=0;
  if(m.step==='come'){const to=Math.atan2(sx,sz);e.heading+=wrap(to-e.heading)*Math.min(1,dt*2.6);w=clamp(left*.55,.28,1.75);if(left>0){e.pos.x+=Math.sin(e.heading)*w*dt;e.pos.z+=Math.cos(e.heading)*w*dt;}else w=0;}
  else if(m.step==='drink'){if(!S.drinks){S.drinks=true;act(e,'graze');}sip(e,m.t,dt);const k=Math.floor(o.mend*(SCALE.length-.01));if(k>S.notes)tone(SCALE[k],1.8,.034,0,'triangle');S.notes=Math.max(S.notes,k);}
  else if(m.step==='look'){if(!S.shone){S.shone=true;sip(e,99);act(e,'toss');e.h.colors={...e.h.colors,page:'000'};try{e.rig.syncOwnTraits?.(e.h,e.row);}catch(q){}}
   if(o.walk>.02){const side=S.side||=(-dx*Math.cos(P.heading)+dz*Math.sin(P.heading))<0?-1:1,b=G.onFoot?.on?.5:1.7,sn=Math.sin(P.heading),cs=Math.cos(P.heading),tx=P.pos.x+sn*1.7+cs*side*b,tz=P.pos.z+cs*1.7-sn*side*b,q=hyp(tx-e.pos.x,tz-e.pos.z);if(q>.4&&d>1.8){let a=Math.atan2(tx-e.pos.x,tz-e.pos.z);const ks=hyp(sx,sz);if(ks<1.5&&Math.abs(wrap(Math.atan2(sx,sz)-a))<1.1)a+=wrap(a-Math.atan2(sx,sz))<0?-1.1:1.1;const turn=wrap(a-e.heading);e.heading+=turn*Math.min(1,dt*2.2);if(Math.abs(turn)<1.0){w=o.walk;const nx=e.pos.x+Math.sin(e.heading)*w*dt,nz=e.pos.z+Math.cos(e.heading)*w*dt;if(free(nx+Math.sin(e.heading)*.6,nz+Math.cos(e.heading)*.6)){e.pos.x=nx;e.pos.z=nz;}else w=0;}}else e.heading+=wrap(you-e.heading)*Math.min(1,dt*1.8);}
   else if(m.t>1.6)e.heading+=wrap(you-e.heading)*Math.min(1,dt*1.2);}
  e.v+=(w-e.v)*Math.min(1,dt*5);begin(e);pose(e,e.v,dt);if(!S.shone)gilt(e,o.mend);say(o.say);}
 /** While it drinks, the picture goes over to the stone; whoever rides on has the old picture back at once.
  * The side is the one with the freest view: not through the kiln, not through you. */
 const aim=new T.Vector3(),eye=new T.Vector3(),safe=new T.Vector3();
 function side(e,reach){const h=e.heading,cam=G.camera,near=(W.colliders||[]).filter(c=>(c.height??2)>.9&&hyp(c.x-aim.x,c.z-aim.z)<reach+3);let best=null;
  /* how much of a thing at (x,z), so wide, stands between the eye and the horse, or right before the eye */
  const stands=(x,z,wide,sn,cs)=>{const dx=x-aim.x,dz=z-aim.z,along=dx*sn+dz*cs,off=Math.abs(dx*cs-dz*sn);return along>.4&&along<reach+wide+.7&&off<wide?1:0;};
  for(const s of [-1,1])for(const lean of [0,-.25,.25,-.5,.5,.75]){const a=h+s*(PI/2+lean),sn=Math.sin(a),cs=Math.cos(a),x=aim.x+sn*reach,z=aim.z+cs*reach;eye.set(x,Math.max(W.groundH(x,z)+.9,aim.y+reach*.13),z);
   const open=W.followCamera?W.followCamera.resolve(aim,eye,safe):1;let cost=(1-(typeof open==='number'?Math.min(1,open):1))*6+Math.abs(lean)*.6+hyp(x-cam.position.x,z-cam.position.z)*.03+stands(P.pos.x,P.pos.z,1.5,sn,cs)*4;
   for(const o of H.herd?.()||[])if(o.parts?.group?.visible&&hyp(o.pos.x-aim.x,o.pos.z-aim.z)<reach+3)cost+=stands(o.pos.x,o.pos.z,1.3,sn,cs)*3;let solid=0;for(const c of near)if(stands(c.x,c.z,(c.r||.3)+.5,sn,cs))solid=1;cost+=solid*7;
   if(!best||cost<best.cost)best={a,cost};}return best.a;}
 const from=new T.Vector3(),turned=new T.Quaternion();
 function cut(c){const f=film;if(f){film=null;document.body.classList.remove('gb-film');}if(!f?.hard||!c)return false;G.camera.position.copy(f.home);G.camera.quaternion.copy(f.homeTurn);c.camLook.copy(f.homeLook);return true;}
 function view(c){const dt=Math.min(.1,Math.max(0,c?.dt||0)),m=S?.m,e=S?.e,cam=G.camera;
  if(!e||e.rigStandIn||G.photoStudio?.state||document.body.classList.contains('freecam'))return cut();
  const go=S.film!==false&&(m.step==='come'&&S.left<2.4||m.step==='drink'||m.step==='look'&&m.t<2.4);
  if(go&&(Math.abs(P.speed||0)>.6||P.flying))S.film=false;
  if(!film){if(!go||S.film===false)return false;}
  if(!film||film.k<=0||go){const h=e.heading;if(m.step!=='look')aim.set(stoneAt.x-Math.sin(h)*1.35,W.groundH(stoneAt.x,stoneAt.z)+1.02,stoneAt.z-Math.cos(h)*1.35);}
  if(!film){const reach=clamp(2.15/(Math.tan(cam.fov*PI/360)*cam.aspect),4.3,9);const a=side(e,reach);cam.getWorldDirection(from);/* from behind the horse's back to its other side is no way to fly: there the picture simply changes */film={t:0,k:0,reach,a,home:cam.position.clone(),homeTurn:cam.quaternion.clone(),homeLook:c.camLook.clone(),hard:Math.abs(wrap(Math.atan2(from.x,from.z)-(a+PI)))>1.45};document.body.classList.add('gb-film');}
  film.t+=dt;film.k=clamp(film.k+(go&&S.film!==false?dt/(film.hard?.001:1.9):-dt/(film.hard?.001:S.film===false?.7:1.5)),0,1);if(film.k<=0)return cut(c);
  const r=film.reach*(1-.07*(1-Math.exp(-film.t/6))),a=film.a+Math.sin(film.t*.21)*.03,x=aim.x+Math.sin(a)*r,z=aim.z+Math.cos(a)*r;eye.set(x,Math.max(W.groundH(x,z)+.9,aim.y+r*.13),z);if(W.followCamera)W.followCamera.resolve(aim,eye,safe);else safe.copy(eye);
  /* the rider's own picture has just been made; this one is laid over it, so that nothing jumps when it comes or goes */
  const k=film.k*film.k*(3-2*film.k);from.copy(cam.position);turned.copy(cam.quaternion);cam.position.copy(safe);cam.lookAt(aim);cam.position.copy(from).lerp(safe,k);const g=W.groundH(cam.position.x,cam.position.z)+.6;if(cam.position.y<g)cam.position.y=g;cam.quaternion.copy(turned.slerp(cam.quaternion,k));c.camLook.copy(aim);return true;}
 return {root,build,tick,fill,leave,view,get film(){return film;},mended,get ready(){return solid;},SIP,get guest(){return S;},get bowl(){return bowl;},lying,onBench,glint:()=>glint};}
