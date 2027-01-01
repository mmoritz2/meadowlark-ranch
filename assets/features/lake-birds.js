/* Feature package 'lake-birds': two swans and a few geese on Loon Lake. They are there when somebody is near the lake and cost nothing
   from further away. What they decide: assets/lake-birds/plan.mjs; their bodies and how they move: valley-tales/critter.js. */
import * as L from '../lake-birds/plan.mjs?v=1';
import {smallMemory} from '../small-memory.mjs?v=light-1';
export const id='lake-birds';
export function install(G){
 const W=G.world,P=G.horse?.player,T=G.THREE,lake=W?.loonLake;if(!P||!lake?.waterAt||!T||!G.petModels?.realInstance)return;
 const few=smallMemory(),rnd=Math.random,box=lake.bounds,mid=[(box.minX+box.maxX)/2,(box.minZ+box.maxZ)/2];let flocks=null,kit=null,busy=false,failed=0,slow=6,tex=null;
 const blocked=(x,z,r)=>(W.colliders||[]).some(c=>Math.hypot(c.x-x,c.z-z)<(c.r||.3)+r),bridge=(x,z)=>W.groundH(x,z)>W.terrainH(x,z)+.25;
 const wet=(x,z)=>lake.containsWater(x,z,-1.6)&&!bridge(x,z)&&!blocked(x,z,.7)&&Math.hypot(x-L.BOAT.x,z-L.BOAT.z)>L.BOAT.r;
 const dry=(x,z)=>!lake.containsWater(x,z,.25)&&!bridge(x,z)&&!blocked(x,z,.6)&&Math.abs(W.groundH(x+.5,z)-W.groundH(x-.5,z))<.42&&Math.abs(W.groundH(x,z+.5)-W.groundH(x,z-.5))<.42;

 /* the two soft lines a swimming bird draws behind it */
 function wakeTexture(){const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d'),im=g.createImageData(128,256);
  for(let y=0;y<256;y++)for(let x=0;x<128;x++){const v=y/255,u=(x-63.5)/63.5,wide=.10+.78*v,k=Math.exp(-(((Math.abs(u)-wide)/(.06+.15*v))**2)),cross=Math.abs(u)<wide?.32*(.5+.5*Math.sin(v*46-Math.abs(u)*7)):0,a=(k*.8+cross)*(1-v)**2.1*Math.min(1,v*9);im.data.set([236,246,250,Math.min(255,a*215)],(y*128+x)*4);}
  g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
 function wake(size){tex??=wakeTexture();const g=new T.PlaneGeometry(size*1.5,size*3);g.rotateX(-Math.PI/2);g.rotateY(Math.PI);g.translate(0,0,-size*1.30);const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,toneMapped:true}));m.name='Loon Lake | wake';m.renderOrder=3;m.visible=false;m.raycast=()=>{};G.scene.add(m);return m;}

 async function make(){if(busy||failed>2)return;busy=true;try{kit??=await import('../valley-tales/critter.js?v=yard-1');flocks??=L.FLOCKS.map(f=>({f,birds:[],task:'',left:0,ashore:false,turn:rnd()*6.28,call:12+rnd()*20,shy:0,at:null}));
   for(const F of flocks)for(let i=F.birds.length;i<(few?F.f.small:F.f.n);i++){const c=await kit.createCritter(G,F.f.key,{seed:rnd()*20,kind:'bird'});if(!flocks){c.dispose();return;}
     c.g.name='Loon Lake | '+F.f.key;c.g.visible=false;G.scene.add(c.g);await G.programWarmup?.soon?.(c.g,5000,{files:true});if(!flocks){c.dispose();G.scene.remove(c.g);return;}
     const h=c.I.dims.h,deep=h*(L.DEEP[F.f.key]||.3),b={c,i,h,deep,clock:rnd()*9,wake:wake(h*.62),pace:F.f.pace*(.95+.1*rnd()),busy:0};
     c.floor=(x,z)=>{const bed=W.groundH(x,z),w=lake.waterAt(x,z);if(!w){c.afloat=false;return bed;}const y=w.surface-deep+.010*Math.sin(b.clock*1.9+i);c.afloat=y>bed+.01;return Math.max(y,bed);};
     if(!F.at){for(let k=0;k<200&&!F.at;k++){const p=[box.minX+(box.maxX-box.minX)*rnd(),box.minZ+(box.maxZ-box.minZ)*rnd()];if(wet(...p)&&!flocks.some(o=>o!==F&&o.at&&Math.hypot(o.at[0]-p[0],o.at[1]-p[1])<6))F.at=p;}F.at||=mid.slice();}
     if(i){const a=F.birds[0].c;F.at=[a.x,a.z];}let p=F.at;if(i){const [ox,oz]=L.beside(i,F.f.gap,F.turn);if(wet(p[0]+ox,p[1]+oz))p=[p[0]+ox,p[1]+oz];}
     c.put(...p,F.turn);c.g.visible=true;F.birds.push(b);await new Promise(r=>setTimeout(r,120));}
  }catch(e){failed++;console.warn('lake birds',e);}finally{busy=false;}}
 function gone(){if(!flocks)return;for(const F of flocks)for(const b of F.birds){b.c.dispose();G.scene.remove(b.wake);b.wake.geometry.dispose();b.wake.material.dispose();}flocks=null;}

 /* everybody goes with the first one, a little later and a little to the side */
 function lead(F,way,speed,then,sec){const last=way.at(-1),from=way.length>1?way.at(-2):[F.birds[0].c.x,F.birds[0].c.z];F.turn=Math.atan2(last[0]-from[0],last[1]-from[1]);F.at=last;F.task='go';F.left=70;
  F.birds.forEach((b,i)=>{const [ox,oz]=i?L.beside(i,F.f.gap,F.turn):[0,0],end=[last[0]+ox,last[1]+oz],ok=F.ashore?dry(...end):wet(...end),pts=[...way.slice(0,-1).map(p=>[p[0]+(i?(rnd()-.5)*.8:0),p[1]+(i?(rnd()-.5)*.8:0)]),ok?end:[last[0]+(rnd()-.5)*.9,last[1]+(rnd()-.5)*.9]];
   b.c.do('').see(0,0);b.c.go(pts,b.pace*speed*(i?1.06:1),i?()=>still(F,b,then):()=>{F.task=then;F.left=sec;still(F,b,then);});});}
 const apartFrom=F=>flocks.filter(o=>o!==F&&o.birds.length).map(o=>o.at);
 function still(F,b,what){b.c.do(what==='graze'&&b.c.g.visible?'nibble':'');b.busy=2+rnd()*5;}
 function decide(F,night){const a=F.birds[0].c,here=[a.x,a.z],o=L.next(F.f,{ashore:F.ashore,night},rnd(),rnd());
  if(o.do==='swim'){const p=L.swimTo(here,box,wet,rnd,{others:apartFrom(F)});if(p)return lead(F,[p],1,'rest',2+5*rnd());}
  if(o.do==='ashore'){const l=L.landing(here,dry,wet,rnd);if(l&&Math.hypot(P.pos.x-l.land[0],P.pos.z-l.land[1])>L.SHY.horse+4){F.ashore=true;return lead(F,[l.edge,l.land],1.1,'graze',10+8*rnd());}}
  if(o.do==='water'){const p=back(here);if(p){F.ashore=false;return lead(F,p,1.15,'rest',3);}}
  F.task=o.do==='graze'&&F.ashore?'graze':'rest';F.left=o.sec||6;for(const b of F.birds)still(F,b,F.task);}
 function back(here,from=null){let best=null,far=1e9;for(let k=0;k<60;k++){const p=[box.minX+(box.maxX-box.minX)*rnd(),box.minZ+(box.maxZ-box.minZ)*rnd()];if(!wet(...p))continue;const d=Math.hypot(p[0]-here[0],p[1]-here[1])-(from?Math.hypot(p[0]-from[0],p[1]-from[1])*.8:0);if(d<far){far=d;best=p;}}return best&&[best];}
 function frightened(F){const horse=!P.onFoot,r=horse?L.SHY.horse:L.SHY.foot;if(F.shy>0||!F.birds.some(b=>Math.hypot(b.c.x-P.pos.x,b.c.z-P.pos.z)<r))return;F.shy=2.4;const a=F.birds[0].c,here=[a.x,a.z],from=[P.pos.x,P.pos.z];
  const way=F.ashore?back(here,from):[L.swimTo(here,box,wet,rnd,{from,most:12})].filter(Boolean);F.ashore=false;if(way?.length)lead(F,way,F.f.key==='goose'?2.6:2.1,'rest',4);if(F.call<30){G.petVoice?.(F.f.key);F.call=30+rnd()*20;}}

 G.on('lighting',dt=>{dt=Math.min(dt||0,.1);if(!(dt>0)||document.getElementById('load'))return;slow-=dt;const d=Math.hypot(P.pos.x-mid[0],P.pos.z-mid[1]);
  if(slow<=0&&!document.hidden){slow=.5;if(d<L.NEAR&&!G.photoStudio?.on&&(!flocks||flocks.some(F=>F.birds.length<(few?F.f.small:F.f.n))))make();else if(d>L.FAR&&flocks&&!busy)gone();}
  if(!flocks)return;const t=G.time?.dayT?.()??.5,night=t<.17||t>.87;
  {const all=flocks.flatMap(F=>F.birds);for(let i=0;i<all.length;i++)for(let k=0;k<i;k++){const a=all[i].c,b=all[k].c,o=L.apart(a.x-b.x,a.z-b.z,(all[i].h+all[k].h)*.47,dt);if(o){a.g.position.x+=o[0];a.g.position.z+=o[1];b.g.position.x-=o[0];b.g.position.z-=o[1];}}}
  for(const F of flocks){if(!F.birds.length)continue;F.left-=dt;F.shy=Math.max(0,F.shy-dt);F.call-=dt;const all=F.birds.length>=(few?F.f.small:F.f.n);if(!night||!F.ashore)F.home=false;else if(!F.home){F.home=true;F.left=Math.min(F.left,1+3*rnd());}   // at nightfall they go back to the water, wherever they are
   if(all){frightened(F);if(F.left<=0)decide(F,night);}
   if(F.call<=0){F.call=F.f.calls[0]+rnd()*(F.f.calls[1]-F.f.calls[0]);if(d<34&&!night)G.petVoice?.(F.f.key);}
   for(const b of F.birds){b.clock+=dt;b.busy-=dt;
    if(b.busy<=0&&!b.c.walking){b.busy=3+rnd()*6;if(F.task==='graze')b.c.do(rnd()<.8?'nibble':rnd()<.5?'wash':'');else if(!b.c.afloat)b.c.do(rnd()<.3?'wash':'');b.c.see((rnd()-.5)*.8,0);}
    b.c.tick(dt);const v=b.c.afloat?Math.min(1,b.c.speed/.42):0,m=b.wake.material;m.opacity+=(v*.42-m.opacity)*Math.min(1,dt*2.2);b.wake.visible=m.opacity>.02;if(b.wake.visible){b.wake.position.set(b.c.x,(lake.level||0)+.014,b.c.z);b.wake.rotation.y=b.c.heading;}}}});
 G.lakeBirds={L,get flocks(){return flocks;},make,gone,decide,lead,wet,dry};
}
