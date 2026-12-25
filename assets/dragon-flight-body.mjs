/* The body of a horse-shaped dragon in the air: legs, loins, neck and tail.
 *
 * Nobody has seen a horse fly, so the feeling comes from what a real one does when nothing carries it: over a fence, in
 * deep water, stretched out at a gallop. While it climbs, all four work with the wings in one slow bound: gathered under
 * the belly when the wings stand high, then the hind legs push off from hip and stifle and the forelegs reach out while the
 * wings strike down. Level flight keeps only an echo of that, and now and then one leg stretches or draws up for itself. In a
 * glide they swim on slowly, forelegs softly folded, hind legs trailing. In a turn the inner foreleg folds and the outer one
 * reaches. In a trick or a dive everything is drawn in. No leg ever does what its neighbour does at the same moment.
 *
 * A leg is written as the angles of its bones seen from the side, in degrees: 0 hangs straight down, + points forward.
 * Foreleg: shoulder blade, upper arm, forearm, cannon, pastern. Hind leg: thigh, gaskin, cannon, pastern. The angles are
 * laid over whatever clip plays, so another horse body with these joints needs no new numbers. The first half of this file
 * is plain arithmetic without a picture library. */
const TAU=Math.PI*2,RAD=Math.PI/180,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,soft=x=>{x=clamp(x);return x*x*(3-2*x);},ease=(a,b,dt,r)=>a+(b-a)*(1-Math.exp(-dt*r));
export const AIR_LEGS=Object.freeze({
 // At rest in the glide, left and right.
 rest:{fore:[[45,-23,37,-42,-74],[40,-31,20,-60,-92]],hind:[[19,-61,-2,-32],[-4,-53,-25,-50]]},
 // One bound: [when, pose]; it runs round. 0 = gathered (hind) and stretched out in front (fore).
 bound:{
  fore:[[0,[57,-8,56,36,8]],[.16,[50,-15,34,18,-6]],[.34,[37,-32,4,-9,-34]],[.50,[32,-37,-6,-44,-84]],[.64,[39,-39,14,-72,-112]],[.78,[52,-33,45,-64,-110]],[.90,[60,-17,64,-10,-62]]],
  hind:[[0,[38,-27,47,5]],[.15,[32,-28,30,14]],[.32,[18,-38,5,-2]],[.48,[-3,-54,-21,-46]],[.62,[2,-69,-13,-60]],[.76,[23,-66,21,-38]],[.89,[36,-46,45,-16]]]},
 /* Where each leg is in its bound when the wings stand high: forelegs left, right, then hind legs. */
 phase:[.64,.51,0,.86],
 // On the level and in the glide they swim: the same bound, small and slow, each leg elsewhere in it: size, rounds a second, how far left and right give up what tells them apart at rest.
 swim:{phase:[.10,.54,.32,.76],size:[.35,.46],pace:.31,even:.9},
 // One leg by itself: stretched out, or drawn up.
 reach:{fore:[58,-7,58,40,6],hind:[-8,-58,-32,-70]},draw:{fore:[50,-36,46,-68,-108],hind:[37,-33,44,0]},
 // All four in: in a trick; and in a dive, where the forelegs stay folded, one lower than the other, and the hind legs trail long and close together.
 gather:{fore:[[53,-37,54,-66,-112],[48,-41,43,-74,-120]],hind:[[58,-64,73,11],[52,-71,61,-7]]},dive:{fore:[[56,-30,62,-50,-96],[45,-44,33,-80,-122]],hind:[[11,-58,-23,-50],[-7,-78,-47,-76]]},
 // Coming down: forelegs reaching for the ground, hocks coming under.
 down:{fore:[[49,-15,28,6,-14],[45,-22,13,-20,-46]],hind:[[38,-24,30,6],[29,-32,14,-4]]},
 // How fast a bone follows (radians a second) and how much it swings past: the lower, the looser.
 loose:{fore:[[17,.95],[16,.85],[13,.75],[10.5,.62],[8.5,.46]],hind:[[14,.88],[13,.80],[10.5,.66],[8.5,.46]]},
 // What a horse's joints can do: the angle between a bone and the one above it, [least, most].
 limit:{fore:[[14,66],[-108,-34],[20,106],[-120,4],[-62,44]],hind:[[-14,62],[-130,-38],[24,142],[-72,42]]}});
const FORE=0,HIND=1,LEGS=[[FORE,0,1],[FORE,1,-1],[HIND,0,1],[HIND,1,-1]];                    // kind, left or right, side (+ its left)
const round=(keys,p,o)=>{p-=Math.floor(p);const n=keys.length;let i=n-1;while(i>0&&keys[i][0]>p)i--;const a=keys[i],b=keys[(i+1)%n],z=keys[(i+n-1)%n],y=keys[(i+2)%n],ta=a[0],tb=b[0]+(i===n-1?1:0),t=(p-ta)/(tb-ta),h=tb-ta,ha=ta-(z[0]-(i===0?1:0)),hb=(y[0]+(i+2>=n?1:0))-tb;
 for(let k=0;k<a[1].length;k++){const A=a[1][k],B=b[1][k],m0=((A-z[1][k])/ha*h+(B-A))*.5,m1=((B-A)+(y[1][k]-B)/hb*h)*.5,t2=t*t,t3=t2*t;o[k]=A*(2*t3-3*t2+1)+m0*(t3-2*t2+t)+B*(3*t2-2*t3)+m1*(t3-t2);}return o;};
/** One leg of the bound at a moment 0..1, for tests and pictures. */
export const boundPose=(kind,p)=>round(AIR_LEGS.bound[kind],p,[]);

/** The four legs from moment to moment, as angles. */
export function createAirLegs({random=Math.random}={}){
 const L=AIR_LEGS,legs=LEGS.map(([kind,right,side],i)=>{const name=kind===FORE?'fore':'hind',start=L.rest[name][right].slice();return {kind,name,right,side,a:start,v:start.map(()=>0),want:start.slice(),out:0,p:random()*TAU,q:random()*TAU,own:0,ownTo:0,ownT:9,ownS:1,gather:0,phase:L.phase[i],rate:[21,15,24,17][i]};}),bound=[],swim=[];
 let next=1.5+random()*2,slowly=random(),last=-1,time=random()*30,go=0,bank=0;
 /* m: beat 0..1 (0 the wings high, going down first), stroke 0..1 how large it is, work 0..1 how hard it climbs, turn -1..1 (+ to
    its left), legs and dive 0..1 (see air-tricks.mjs), pull 0..1 the wings taking the air again, down 0..1 the ground is near,
    heave: metres a second its body is carried up. */
 function step(dt,m){
  dt=clamp(dt,0,.1);time+=dt;const work=clamp(m.work||0),calm=(1-clamp(m.legs||0))*(1-clamp(m.down||0));
  go=ease(go,clamp(m.stroke||0)*(.40+.60*work),dt,3.2);const turn=clamp(m.turn||0,-1,1);bank=ease(bank,turn,dt,3);
  slowly=(slowly+dt*L.swim.pace*(1+.22*Math.sin(time*.31)))%1;
  // Now and then one leg does something for itself; never while the animal works hard.
  next-=dt*(1-work);if(next<0){next=1.3+random()*2.6;let i=Math.floor(random()*4);if(i===last)i=(i+1+Math.floor(random()*3))%4;last=i;const leg=legs[i];leg.ownTo=random()<.55?1:-1;leg.ownT=0;leg.ownS=1.3+random()*1.1;}
  for(let i=0;i<4;i++){const leg=legs[i],{name,right,side,want,a,v}=leg,n=a.length,rest=L.rest[name][right],gather=L.gather[name][right],dive=L.dive[name]?.[right],down=L.down[name][right];
   // The bound goes with the wings, but every leg a little early or late, a little larger or smaller, never the same twice.
   const loose=Math.sin(time*.83+leg.p),slow=Math.sin(time*.37+leg.q),w=go*(.91+.09*slow);round(L.bound[name],(m.beat||0)+leg.phase+.035*loose,bound);round(L.bound[name],slowly+L.swim.phase[i]+.05*slow,swim);const paddle=(1-clamp(go*1.15))*(1-.18*Math.abs(bank))*(1+.16*loose),other=L.rest[name][1-right],mid=.5*L.swim.even*clamp(paddle);
   if(leg.ownT<leg.ownS)leg.ownT+=dt;const act=(1-.8*work)*soft(leg.ownT/(leg.ownS*.42))*(1-soft((leg.ownT-leg.ownS*.55)/(leg.ownS*.45)));leg.own=calm*act;const own=leg.ownTo>0?L.reach[name]:L.draw[name];
   leg.gather=ease(leg.gather,clamp(m.legs||0),dt,leg.rate);const inner=clamp(bank*side)*(1+.30*loose),outer=clamp(-bank*side)*(1-.22*loose+.34*slow),g=leg.gather,   // a long turn is no statue: folding and reaching come and go
    d=clamp(m.dive||0)*(m.legs?1:0),near=clamp(m.down||0);
   const sway=(1-g)*(1-near)*(1-.6*go);                                          // hanging free, they swing a little with the body
   const stream=g*d*(1-near);                                                    // in the dive the wind plays with them, each in its own time
   for(let k=0;k<n;k++){const deep=(k+1)/n;const hang=rest[k]+(other[k]-rest[k])*mid;let x=hang+(bound[k]-hang)*w+(swim[k]-hang)*paddle*L.swim.size[leg.kind];
    x+=sway*deep*(3.4*Math.sin(time*1.31+leg.p-k*.42)+2.4*Math.sin(time*.71+leg.q-k*.3));
    x+=(own[k]-x)*leg.own*.72;
    if(leg.kind===FORE){x+=(L.draw.fore[k]-x)*inner*.62+(L.reach.fore[k]-x)*outer*.55;}else x+=(L.draw.hind[k]-x)*inner*.30+(L.reach.hind[k]-x)*outer*.35;
    if(g>0){const to=dive?gather[k]+(dive[k]-gather[k])*d:gather[k];x+=(to-x)*g;}
    if(stream>0){x+=(own[k]-x)*stream*act*.32;x+=stream*(.42+.58*deep)*(8.5*Math.sin(time*2.3+leg.p-k*.5)+8*Math.sin(time*1.05+leg.q-k*.35));}
    // Wings that take the air hold the body back: the legs swing on, forward and down.
    x+=clamp(m.pull||0)*(1-near)*(leg.kind===FORE?[3,8,16,30,20][k]:[13,15,12,16][k])*(1-.4*g);
    x+=(down[k]-x)*near;x-=clamp(m.heave||0,-1.5,1.5)*deep*3.2;want[k]=x;}
   const F=L.loose[name],lim=L.limit[name],quick=1+.55*(m.legs||0);      // drawn in, a leg is held by its muscles and hurries
   for(let h=dt,left=dt;left>1e-6;left-=h){h=Math.min(left,1/50);for(let k=0;k<n;k++){const [f0,z]=F[k],f=f0*quick;v[k]+=(f*f*(want[k]-a[k])-2*z*f*v[k])*h;a[k]+=v[k]*h;}}
   for(let k=0;k<n;k++){const up=k?a[k-1]:0,x=a[k]-up,[lo,hi]=lim[k],c=clamp(x,lo,hi);if(c!==x){a[k]=up+c;v[k]=(k?v[k-1]:0);}}
   // Hanging, a leg falls a little outward and swings; in the bound the hind legs pass outside the forelegs.
   leg.out=ease(leg.out,(1-g)*(side*(leg.kind===FORE?1.6-1.8*go:1.2+3.2*go)+1.5*Math.sin(time*.9+leg.q))-bank*4,dt,5);
  }
  return legs;
 }
 return {step,legs,get go(){return go;},reset(){for(const l of legs){for(let k=0;k<l.a.length;k++){l.a[k]=L.rest[l.name][l.right][k];l.v[k]=0;}l.gather=l.out=0;}go=bank=0;}};
}

/** A tail that comes after: how far (radians) it is behind the body's own turning, at its root and near its tip. rate: how
 * fast the body turns (radians a second). It is carried along, slides back through the air, and swings past at the end. */
export function createLateTail(){
 const s=[[0,0],[0,0]];
 return {step(dt,rate){for(let left=clamp(dt,0,.1);left>1e-6;){const h=Math.min(left,1/90);left-=h;let from=rate;for(let i=0;i<2;i++){const [f,z,drag]=i?[8.5,.40,4.2]:[13,.55,5.5],q=s[i];q[0]+=(from-q[1])*h;q[1]+=(f*f*q[0]+2*z*f*(from-q[1])-drag*q[1])*h;q[0]=clamp(q[0],-2.6,2.6);}}return this;},
  get root(){return s[0][0];},get tip(){return s[1][0];},reset(){for(const q of s)q[0]=q[1]=0;}};
}

/* ---- on the skeleton ------------------------------------------------------------------------------- */
const JOINTS={fore:['scapula','humerus','radius','metacarpus','fore_pastern','fore_hoof'],hind:['femur','tibia','metatarsus','hind_pastern','hind_hoof']};
// Small bones in the bend of a joint, beside the bone of the leg with that number: they go three quarters of the way with it.
const HELPERS=[['shoulder_helper',1],['elbow_helper',2]],HELP=.75;
/** Laid over whatever clip plays and taken off again exactly, because the animation system does not write a joint again
 * that did not change. stand: a clip whose first moment shows the horse standing square. */
export function createFlightBody(THREE,{root,stand,random=Math.random}={}){
 if(!root||!stand)return null;root.updateWorldMatrix(true,true);
 const bones=new Map();root.traverse(o=>{if(o.isBone)bones.set(o.name,o);});const named=(stem,side='')=>bones.get('DEF-'+stem+side)||null;
 // The standing horse is looked at once, then everything is put back.
 const first=new Map();for(const t of stand.tracks){const dot=t.name.lastIndexOf('.'),b=bones.get(t.name.slice(0,dot));if(b&&t.name.slice(dot+1)==='quaternion')first.set(b,new THREE.Quaternion().fromArray(t.values));}
 const kept=[...first.keys()].map(b=>[b,b.quaternion.clone()]);for(const [b,q] of first)b.quaternion.copy(q);root.updateWorldMatrix(true,true);
 const base=root.getWorldQuaternion(new THREE.Quaternion()),inverse=base.clone().invert(),P=b=>b.getWorldPosition(new THREE.Vector3()).applyQuaternion(inverse),axis=(b,x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(base).applyQuaternion(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
 const list=[],layer=(bone,o)=>{const e={bone,was:new THREE.Quaternion(),set:new THREE.Quaternion(),on:false,side:axis(bone,1,0,0),up:axis(bone,0,1,0),ahead:axis(bone,0,0,1),...o};list.push(e);return e;};
 const chains=[];let whole=true;
 for(const [kind,right] of LEGS){const names=JOINTS[kind===FORE?'fore':'hind'],side=right?'R':'L',b=names.map(n=>named(n,side));if(b.some(x=>!x)){whole=false;break;}
  const p=b.map(P),n=b.length-1,at=Array.from({length:n},(_,i)=>Math.atan2(p[i+1].z-p[i].z,-(p[i+1].y-p[i].y))/RAD);chains.push({at,n,rows:b.map(bone=>layer(bone,{home:bone.quaternion.clone()})),beside:kind===FORE?HELPERS.map(([stem,at])=>[named(stem,side),at]).filter(q=>q[0]).map(([bone,at])=>layer(bone,{home:bone.quaternion.clone(),at})):[]});}
 const hips=named('pelvis'),loin=named('spine_01'),neck=[['neck_01',.34,.12],['neck_02',.33,.03],['neck_03',.33,-.21],['head',-.62,-1]].map(([n,k,d])=>[named(n),k,d]).filter(q=>q[0]);
 const pelvis=hips&&loin?[layer(hips,{}),layer(loin,{})]:null,stretch=neck.map(([b,k,d])=>layer(b,{k,d}));
 // The tail streams: raised at the root, and every joint further out hangs a little more behind.
 const tail=[['tail_01',.20,.12,.01],['tail_02',.18,.12,.02],['tail_03',.17,.12,.03],['tail_04',.15,.11,.05],['tail_05',.12,.10,.07],['tail_06',.07,.07,.10],['tail_07',.05,.04,.13],['tail_hair_01',.02,.02,.15],['tail_hair_02',.01,0,.17],['tail_hair_03',0,0,.15],['tail_hair_04',0,0,.12]].map(([n,lift,r,t],i,all)=>{const b=named(n);return b&&layer(b,{lift,r,t,i:i*5/(all.length-1),few:6/all.length});}).filter(Boolean);
 for(const [b,q] of kept)b.quaternion.copy(q);root.updateWorldMatrix(true,true);if(!whole)return null;
 const legs=createAirLegs({random}),late={roll:createLateTail(),spin:createLateTail(),flip:createLateTail()},q=new THREE.Quaternion(),to=new THREE.Quaternion();let loins=0,reach=0,turned=0,kind=null,quiet=true;
 const swing=(e,ax,angle)=>{if(angle)to.premultiply(q.setFromAxisAngle(ax,angle));};
 return {count:list.length,legs,late,
  /** w: 0..1 off the ground; m: see createAirLegs, and tuck: how far the wings are drawn in, trick: its kind, angle: how far it has turned (radians, with its direction). */
  update(dt,w,time,m){
   for(const e of list){const now=e.bone.quaternion;if(e.on&&now.equals(e.set))now.copy(e.was);else e.was.copy(now);e.on=false;}
   if(w<=.001){if(!quiet){legs.reset();for(const l of Object.values(late))l.reset();loins=reach=0;kind=null;quiet=true;}return;}quiet=false;
   const lay=e=>{const now=e.bone.quaternion;now.slerp(to,w);e.set.copy(now);e.on=true;};
   legs.step(dt,m);
   for(let i=0;i<4;i++){const leg=legs.legs[i],c=chains[i];let above=0,home=0;for(let k=0;k<c.rows.length;k++){const e=c.rows[k];let turn;if(k<c.n){turn=(leg.a[k]-above)-(c.at[k]-home);above=leg.a[k];home=c.at[k];}else turn=.30*((leg.a[k-1]-leg.a[k-2])-(c.at[k-1]-c.at[k-2]));   // the hoof hangs from the pastern
     to.copy(e.home);swing(e,e.side,-turn*RAD);if(k===(c.n===5?1:0))swing(e,e.ahead,leg.out*RAD);lay(e);
      for(const h of c.beside)if(h.at===k){to.copy(h.home);swing(h,h.side,-turn*HELP*RAD);if(k===1)swing(h,h.ahead,leg.out*HELP*RAD);lay(h);}}}
   // Loins and croup come under when the legs gather and stretch when they push off; the ribs with wings and rider stay.
   const push=Math.cos(((m.beat||0)-.02)*TAU);loins=ease(loins,2.6*legs.go*push+5.5*(m.legs||0)*(1-.6*(m.dive||0))+3*(m.pull||0),dt,9);
   if(pelvis){to.copy(pelvis[0].bone.quaternion);swing(pelvis[0],pelvis[0].side,-loins*RAD);lay(pelvis[0]);to.copy(pelvis[1].bone.quaternion);swing(pelvis[1],pelvis[1].side,loins*RAD);lay(pelvis[1]);}
   // In a dive the neck reaches far out ahead and down and the nose points the way (d), in a trick only a little.
   reach=ease(reach,26*(m.dive||0)+9*(m.trick?m.legs||0:0),dt,6);const seek=m.dive||0;if(reach>.02)for(const e of stretch){to.copy(e.bone.quaternion);swing(e,e.side,(reach+seek*(2.6*Math.sin(time*.93)+1.4*Math.sin(time*2.1)))*(e.k+seek*e.d)*RAD);if(seek)swing(e,e.up,seek*3.4*Math.sin(time*.67+.8)*Math.abs(e.k)*RAD);lay(e);}
   if(m.trick!==kind){kind=m.trick||null;turned=m.angle||0;}const rate=kind&&dt>0?((m.angle||0)-turned)/dt:0;turned=m.angle||0;
   for(const k in late)late[k].step(dt,(k===kind?rate:0)+(k==='spin'?(m.turn||0)*1.5:0));
   const held=1-.66*soft((m.tuck||0)/.7),sweep=.052*(m.dive||0);                    // between drawn-in wings it stays near the middle and swings out as they open; in a long dive it sweeps slowly
   const hang=.62;                                                              // how much the tail is bent out of a straight line: that bend lags behind a roll
   for(const e of tail){const of=k=>late[k].root*e.r+late[k].tip*e.t,roll=late.roll.root*(1-e.i/5)+late.roll.tip*e.i/5,part=e.r+e.t;to.copy(e.bone.quaternion);
    swing(e,e.side,e.lift*(1-.35*(m.dive||0))+.07*e.few*(1-.1*e.i)*Math.sin(time*1.7+e.i*2.6)+(e.i<3?.05*e.few*(m.swing||0):0)-of('flip')+hang*part*(1-Math.cos(roll)));
    swing(e,e.up,.045*e.few*Math.sin(time*1.13+e.i*.9)+sweep*e.few*Math.sin(time*1.55-e.i*.55)-held*(of('spin')+hang*part*Math.sin(roll)));lay(e);}
  }};
}
