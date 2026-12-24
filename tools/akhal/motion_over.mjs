/* node tools/akhal/motion_over.mjs - finds, for every change of gait and every moment of the old stride, where the new
 * stride must begin so that the hooves which stand go on standing while one gait fades into the other. Prints the table
 * OVER of assets/akhal-motion.js. */
import {stage} from './motion_check.mjs';import {THREE} from './game.mjs';
const st=await stage('akhal'),{inst,mount,hero,soles,low}=st,F=['FL','FR','HL','HR'],N=48,v=new THREE.Vector3(),ease=t=>t*t*t*(t*(t*6-15)+10);
const bones=inst.skin.skeleton.bones,root=inst.nativeRoot,qa=new THREE.Quaternion(),qb=new THREE.Quaternion();
/** all bones over the stride at a speed, as the game mixes them */
function path(gait,speed){
 mount.position.set(0,0,0);mount.rotation.y=0;inst.nativeReverse=false;inst.nativeRequestedGait=gait.replace(/Right/,'Left');
 const turn=gait.endsWith('Right')?-.5:.5,got=[],dt=1/240;let last=null,rate=0,steps=0;
 for(let i=0;i<240*5;i++){hero.tickGameHero(inst,speed,dt,turn);if(i<480)continue;const m=inst.heroMotion.state,p=m.phase01;if(m.gait!==gait.replace(/Left|Right/,''))throw Error(gait+' '+speed+' became '+m.gait);if(last!==null){rate+=((p-last+1.5)%1-.5)/dt;steps++;}last=p;got.push([p,bones.map(b=>[...b.position.toArray(),...b.quaternion.toArray()])]);}
 const at=[];for(let k=0;k<N;k++){let best=9,pose=null;for(const [p,q]of got){const d=Math.abs(((p-k/N+1.5)%1)-.5);if(d<best){best=d;pose=q;}}at.push(pose);}
 return {rate:rate/steps,at:p=>at[Math.round((((p%1)+1)%1)*N)%N]};
}
/** the four hooves (sideways, lowest point, ahead) when a part `w` of pose b is mixed into pose a */
function mixed(a,b,w){
 for(let i=0;i<bones.length;i++){const x=a[i],y=b[i],o=bones[i];o.position.set(x[0]+(y[0]-x[0])*w,x[1]+(y[1]-x[1])*w,x[2]+(y[2]-x[2])*w);qa.fromArray(x,3);qb.fromArray(y,3);o.quaternion.copy(qa.slerp(qb,w));}
 root.updateMatrixWorld(true);return F.map(f=>{const s=soles[f];let x=0,z=0,y=9;for(const q of s.p){v.copy(q).applyMatrix4(s.bone.matrixWorld);x+=v.x;z+=v.z;y=Math.min(y,v.y);}return [x/s.p.length,y-low,z/s.p.length];});
}
/** one change of gait: cm the standing hooves are dragged, cm the horse must be lifted because a hoof would be under the ground,
 * and how far apart the legs of the two gaits are, so that no leg has to hurry through the air */
function change(A,B,p,q,speed,fade=.2){
 const n=10,dt=fade/n;let old=null,drag=0,lift=0,apart=0;
 for(let i=0;i<=n;i++){const t=i*dt,w=ease(i/n),a=A.at(p+t*A.rate),b=B.at(q+t*B.rate),h=mixed(a,b,w),up=Math.max(0,-Math.min(...h.map(c=>c[1]))-.008);lift=Math.max(lift,up);
  if(i%5===0&&i&&i<n){const u=mixed(a,a,0),k=mixed(b,b,0);for(let f=0;f<4;f++)apart+=Math.hypot(u[f][1]-k[f][1],u[f][2]-k[f][2])/4;}
  for(const c of h){c[1]+=up;c[2]+=speed*t;}if(old)for(let f=0;f<4;f++){const y=Math.max(0,(h[f][1]+old[f][1])/2);drag+=Math.hypot(h[f][0]-old[f][0],h[f][2]-old[f][2])*Math.exp(-((y/.018)**2));}old=h;}
 return {drag:drag*100,lift:lift*100,apart:apart*100};
}
const LIFT=Number(process.argv[2]??2),APART=Number(process.argv[3]??.15),score=c=>c.drag+LIFT*c.lift+APART*c.apart;
const V={up:{'walk>trot':2.1,'trot>canterLeft':4.45,'trot>canterRight':4.45,'canterLeft>gallopLeft':7.8,'canterRight>gallopRight':7.8,'canterLeft>canterRight':6.5,'canterRight>canterLeft':6.5,'gallopLeft>gallopRight':12,'gallopRight>gallopLeft':12},down:{'trot>walk':1.95,'canterLeft>trot':4.2,'canterRight>trot':4.2,'gallopLeft>canterLeft':7.6,'gallopRight>canterRight':7.6,'canterLeft>walk':2,'canterRight>walk':2,'gallopLeft>trot':4.2,'gallopRight>trot':4.2}},out={},can=(g,s)=>{for(const e of [0,.2,-.2,.4,-.4,.8,-.8,1.4,2.2,3.2,4.5])try{return path(g,s+e);}catch(q){}throw Error('no '+g+' near '+s);};
for(const list of Object.values(V))for(const [name,s]of Object.entries(list)){const [a,b]=name.split('>'),A=can(a,s),B=can(b,s),row=[],was=[],now=[];
 for(let i=0;i<16;i++){let best=9e9,at=0,found=null;for(let k=0;k<N;k++){const c=change(A,B,i/16,k/N,s),e=score(c);if(e<best){best=e;at=k/N;found=c;}}row.push(+at.toFixed(2));now.push(found);const off={walk:.25,trot:0,canterLeft:.42,canterRight:.225,gallopLeft:.475,gallopRight:.33},same=/^[cg]/.test(a)&&/^[cg]/.test(b);was.push(change(A,B,i/16,same?i/16:i/16-off[a]+off[b],s));}
 out[name]=row;const m=(l,k)=>(l.reduce((x,y)=>x+y[k],0)/l.length).toFixed(1)+' (worst '+Math.max(...l.map(q=>q[k])).toFixed(1)+')';console.log('//',name.padEnd(24),'dragged cm, before',m(was,'drag'),'now',m(now,'drag'),'| lifted cm, before',m(was,'lift'),'now',m(now,'lift'));}
console.log('export const OVER='+JSON.stringify(out).replace(/([\[,])0\./g,'$1.')+';');process.exit(0);
