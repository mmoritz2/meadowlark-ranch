/* What is left of the ten houses: the lowest row of stones with a doorstep and a hearth, a bench made of half a trunk, and the cloth that is
   unrolled when somebody sits down on it. Joinery and materials come from the ranch builder (assets/ranch-builder-art.js). */
const hash=(i,s=0)=>{const v=Math.sin(i*127.1+s*311.7+17.3)*43758.5453;return v-Math.floor(v);},TAU=Math.PI*2;
export function createGround({G}){
 const W=G.world,K=W.ranchBuilderArt.kit,T=K.T,{stone,oak,aged,straw,red,cloth:linen}=K.mats,cache=new Map();
 const crust=K.material('bread crust','#a8692e',.86,0,'scanned/rock_boulder_cracked',.5),clay=K.material('brown jug','#7a4a30',.42,0,'scanned/rock_boulder_cracked',.7);
 for(const m of[crust,clay])m.map=null;
 /** an uneven stone: a rounded box whose corners have been pushed about */
 function block(w,h,d,s){const g=new T.BoxGeometry(w,h,d,3,2,3),p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const x=v.x/w*2,y=v.y/h*2,z=v.z/d*2,r=1-.075*(x*x*z*z+y*y*(x*x+z*z)*.5),n=Math.sin(x*2.3+s*5.1)*Math.cos(z*2.9-s*3.7)+Math.sin(y*3.1+s*2.3+x);p.setXYZ(i,v.x*r+n*.013,v.y*r+n*.010,v.z*r+n*.012);}g.computeVertexNormals();return g;}
 /** the ground follows the hill: every stone is set to the height of the land under it */
 function house(x,z,turn,seed,{w=5.4,d=4.2}={}){
  const b=new K.Model('Hob’s round | old foundation'),y0=W.groundH(x,z),c=Math.cos(turn),s=Math.sin(turn),at=(u,v)=>W.groundH(x+u*c+v*s,z-u*s+v*c)-y0;let i=0;
  const put=(u,v,l,h,t,ry)=>{i++;const k=hash(i,seed);b.mesh(block(l,h,t,i*.37+seed),stone,u,at(u,v)+h*.5-.07-.03*k,v,[(hash(i,seed+2)-.5)*.10,ry+(hash(i,seed+4)-.5)*.16,(hash(i,seed+6)-.5)*.10]);};
  for(const [ax,az,bx,bz,gap]of[[-w/2,-d/2,w/2,-d/2],[w/2,-d/2,w/2,d/2],[w/2,d/2,-w/2,d/2,.5],[-w/2,d/2,-w/2,-d/2]]){const len=Math.hypot(bx-ax,bz-az),ry=-Math.atan2(bz-az,bx-ax);let t=0;while(t<len-.12){const l=.34+.34*hash(i,seed+1),m=(t+l/2)/len,u=ax+(bx-ax)*m,v=az+(bz-az)*m;if(!(gap&&Math.abs(m-gap)<.13)&&hash(i,seed+9)>.17)put(u,v,l*.95,.17+.17*hash(i,seed+3),.30+.10*hash(i,seed+5),ry);else i++;t+=l;}}
  for(const [u,v]of[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]])if(hash(++i,seed)>.25)put(u,v,.46,.40+.16*hash(i,seed+8),.44,0);
  put(0,d/2+.34,1.12,.20,.48,0);                                                        // the doorstep, worn hollow by a hundred years of boots
  for(let q=0;q<5;q++)put(-.72+q*.36,-d/2+.42,.34,.16+.05*(q%2),.40,0);for(const q of[-.92,.92])put(q,-d/2+.50,.34,.52+.14*hash(q>0?1:2,seed),.52,0);   // the hearth
  for(let q=0;q<7;q++){const a=hash(q,seed+11)*TAU,r=2.6+2.2*hash(q,seed+13);put(Math.sin(a)*r,Math.cos(a)*r,.22+.18*hash(q,seed+14),.13,.20,a);}
  const root=b.finish();root.name='Hob’s round | old foundation';root.position.set(x,y0,z);root.rotation.y=turn;return root;}
 /** half an oak trunk on two stones; top of the seat .46 above the ground */
 const SEAT=.46;
 function bench(x,z,turn){let m=cache.get('bench');if(!m){const b=new K.Model('Hob’s round | bench');const g=new T.CylinderGeometry(.215,.235,1.72,22,1,false,0,Math.PI);g.rotateX(Math.PI/2);g.rotateZ(-Math.PI/2);b.mesh(g,aged,0,SEAT-.012,0,[0,Math.PI/2,0]);b.box(1.70,.026,.43,oak,0,SEAT-.013,0,null,.010);for(const q of[-.55,.55])b.mesh(block(.30,.34,.38,q*3),stone,q,.10,0,[0,q*.4,0]);cache.set('bench',m=b.finish());}
  const g=m.clone(true);g.name='Hob’s round | bench';g.position.set(x,W.groundH(x,z),z);g.rotation.y=turn;return g;}
 /** one of the old house's stones with a level top: here a small thing waits, clear of the grass and the snow */
 const TOP=.25;
 function plinth(x,z,i){const k='plinth'+i%4;let m=cache.get(k);if(!m){const b=new K.Model('Hob’s round | stone');b.mesh(block(.46+.05*(i%2),.40,.40+.04*(i%3),i*2.3+1),stone,0,TOP-.196,0,[0,0,0]);cache.set(k,m=b.finish());}const g=m.clone(true);g.name='Hob’s round | stone';g.position.set(x,W.groundH(x,z),z);g.rotation.y=i*1.7;g.traverse(o=>{o.userData.collisionIgnore=true;});return g;}
 /** the cloth beside the bench, with bread, apples, a jug and a basket. It grows out of its own fold: k 0…1 */
 function picnic(){const g=new T.Group(),b=new K.Model('Hob’s round | picnic');
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)b.box(.232,.007,.232,(i+j)%2?red:linen,-.575+i*.23,.012+.004*Math.sin(i*1.7+j*2.3),-.46+j*.23,[0,0,0],.001);
  b.lathe([[0,0],[.155,0],[.185,.05],[.205,.20],[.196,.205],[.175,.05],[0,.03]],straw,-.36,.02,-.20);b.torus(.20,.013,straw,-.36,.215,-.20,[Math.PI/2,0,0]);b.torus(.195,.011,straw,-.36,.215,-.20,[0,.5,0],Math.PI);
  for(let i=0;i<5;i++){const a=i*1.257;b.torus(.172+.007*i,.006,aged,-.36,.05+i*.034,-.20,[Math.PI/2,0,a]);}
  b.sphere(.155,.062,.085,crust,.10,.075,-.02,[0,.5,0]);for(const q of[-.07,0,.07])b.box(.011,.010,.10,linen,.10+q*.88,.133,-.02-q*.48,[0,1.0,0],.002);
  for(const [q,w]of[[.38,.18],[.47,.11],[.41,.05]])b.sphere(.037,.034,.037,red,q,.052,w);b.lathe([[0,0],[.055,0],[.082,.045],[.086,.10],[.050,.165],[.043,.215],[.052,.232],[.040,.230],[.034,.17],[0,.15]],clay,.36,.016,-.26);b.torus(.042,.009,clay,.36+.082,.155,-.26,[0,0,0]);
  for(const q of[0,1])b.lathe([[0,0],[.028,0],[.036,.07],[.031,.07],[.024,.008],[0,.008]],clay,.12+q*.10,.016,-.30+q*.05);
  const m=b.finish();m.traverse(o=>{o.userData.collisionIgnore=true;});g.add(m);g.name='Hob’s round | picnic';g.visible=false;return {g,set(k){g.visible=k>.004;const e=k*k*(3-2*k);g.scale.set(.25+.75*Math.min(1,e*1.6),Math.max(.02,e),Math.max(.05,e));}};}
 /* what a line in the notebook speaks of, set round its chest: a tree that fell asleep, three small firs in a row, stones that were too heavy to carry away */
 const art=W.ranchBuilderArt;
 art.extend('hr_trunk',b=>{if(!K.scan(b,'dead_tree_trunk_02',{width:4.4}))b.cylinder(.24,.30,4.2,aged,0,.24,0,[0,0,Math.PI/2]);},[{id:'dead_tree_trunk_02',url:'assets/models/world/realism/dead_tree_trunk_02.glb'}]);
 art.extend('hr_fir',b=>K.tree(b,true));
 art.extend('hr_stone',b=>{if(!K.scan(b,'rock_moss_set_01',{height:.8}))b.sphere(.6,.42,.5,stone,0,.34,0);});
 const SETS={amber:[['hr_trunk',.3,-.95,.22,1]],white:[['hr_fir',-1.9,-1.35,.3,.78],['hr_fir',0,-1.5,1.9,.92],['hr_fir',1.9,-1.3,4.1,.82]],
  barley:[['hr_stone',-1.5,-.5,.4,1],['hr_stone',1.45,-.7,2.6,.86],['hr_stone',.1,-1.5,4.4,1.15],['hr_stone',-2.5,.9,1.2,.62],['hr_stone',2.3,.8,5.2,.55],['hr_stone',-.9,-2.6,3.3,.7]]};
 function scenery(id,x,z,turn){const set=SETS[id];if(!set)return null;const g=new T.Group(),c=Math.cos(turn),s=Math.sin(turn);g.name='Hob’s round | scenery '+id;
  for(const [type,u,v,ry,k]of set){const m=art.create(type);if(!m)continue;const px=x+u*c+v*s,pz=z-u*s+v*c;m.position.set(px,W.groundH(px,pz)-.04,pz);m.rotation.y=turn+ry;m.scale.setScalar(k);g.add(m);}return g;}
 return {house,bench,plinth,picnic,scenery,SETS,SEAT,TOP};
}
