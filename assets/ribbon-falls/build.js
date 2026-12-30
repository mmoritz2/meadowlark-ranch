/* Ribbon Falls as it stands in the valley: the crag near and from afar, its walls and floors, the water with spray and a rainbow,
   and ferns where it is damp. */
import {AT,LIP,POOL,LOW,covers,behind} from './plan.mjs?v=1';
import {loadFalls,rockMaterial} from './rock.js?v=1';
import {createWater} from './water.js?v=1';
import {createBow} from './bow.js?v=1';
const frame=()=>new Promise(f=>setTimeout(f,12));
export async function buildFalls(G){
 const T=G.THREE,W=G.world,scene=G.scene,skin=W.fallsLandscape.rock.material,F=await loadFalls(T),time={value:0},mat=rockMaterial(T,{map:skin.map,normal:skin.normalMap,time}),group=new T.Group();
 group.name='Ribbon Falls';group.position.set(AT.x,0,AT.z);group.userData.collisionIgnore=true;
 const mesh=(g,name)=>{const o=new T.Mesh(g,mat);o.name='Ribbon Falls | '+name;o.castShadow=o.receiveShadow=true;o.userData.collisionIgnore=true;group.add(o);return o;},near=mesh(F.near,'the crag'),far=mesh(F.far,'the crag from afar');near.visible=false;
 const water=createWater(T,F.water,time);group.add(water.root);
 /* ---- spray and mist ---- */
 const spray=W.waterfallArt?[W.waterfallArt.effects({x:AT.x,z:AT.z+LIP.z,top:LIP.y,bottom:POOL.y+.03,width:LIP.half,run:water.land[1]-LIP.z,name:'Ribbon upper',counts:{falling:46,spray:96,mist:26}}),W.waterfallArt.effects({x:AT.x+water.end[0],z:AT.z+water.end[1]-.4,top:LOW.y+.8,bottom:LOW.y+.05,width:1.5,run:0,name:'Ribbon lower',counts:{falling:0,spray:56,mist:14}})]:[];
 for(const s of spray){scene.add(s.group);s.group.traverse(o=>{if(o.material&&W.waterfallArt.mistMaterials?.includes(o.material))G.atmos?.registerMist?.(o.material);});}const bow=createBow(T);group.add(bow.mesh);
 try{await Promise.race([Promise.resolve(G.programWarmup?.soon?.(group,6000,{files:true})),new Promise(f=>setTimeout(f,9000))]);}catch(e){}
 group.updateMatrixWorld(true);
 /* the walls: nobody rides through them and the camera stays on this side. Measured a little at a time, so that no frame waits. */
 const walls=new T.Mesh(F.walls,mat);walls.name='Ribbon Falls | walls';walls.layers.mask=0;walls.raycast=()=>{};group.add(walls);scene.add(group);walls.updateWorldMatrix(true,false);
 {const job=W.solidWorld.prepareSurface(walls,F.walls,null,{camera:true});while(!job.step({maximumOperations:9000}).done)await frame();job.commit();}
 /* ferns: they join the plants of the wood, which know about wind, riders and how much this computer can draw */
 const ferns=[];Promise.resolve(G.undergrowth?.ready).then(()=>{const all=G.undergrowth;if(!all?.templates?.length)return;const up=new T.Vector3(0,1,0),n=new T.Vector3(),q=new T.Quaternion(),turn=new T.Quaternion();for(let i=all.records.length-1;i>=0;i--){const r=all.records[i];if(covers(r.x,r.z,.2))all.records.splice(i,1);}
  F.ferns.forEach(([x,y,z,nx,nz,h,a,k],i)=>{n.set(nx,1,nz).normalize();q.setFromUnitVectors(up,n).multiply(turn.setFromAxisAngle(up,a));const at=new T.Vector3(x+AT.x,y-.03,z+AT.z),v=.86+.14*((i*.618)%1),r={x:at.x,y:at.y,z:at.z,kind:'fern',biome:'wood',dry:0,index:k,height:h,matrix:new T.Matrix4().compose(at,q,new T.Vector3(h,h,h)),color:new T.Color().setRGB(v*.96,v*1.04,v*.84),order:-1000+i};ferns.push(r);all.records.push(r);});});
 /* ---- where one can stand ---- */
 const f=F.floor,at=(i,k)=>i<0||k<0||i>=f.nx||k>=f.nz?null:f.h[k*f.nx+i];
 function floor(x,z){const u=(x-AT.x-f.x)/f.step,v=(z-AT.z-f.z)/f.step;if(u<0||v<0||u>=f.nx-1||v>=f.nz-1)return -Infinity;const i=Math.floor(u),k=Math.floor(v),a=at(i,k),b=at(i+1,k),c=at(i,k+1),d=at(i+1,k+1);if(a===null||b===null||c===null||d===null)return -Infinity;const p=u-i,q=v-k;return (a*(1-p)+b*p)*(1-q)+(c*(1-p)+d*p)*q;}
 G.run('ground',{x:AT.x,z:AT.z,r:18});   // whatever stood on the land here before now stands on the rock
 G.followCam?.invalidateTrees?.();const eye=G.camera.position;let slow=0,t=0;
 return {group,near,far,walls,water,ferns,spray,bow,floor,
  tick(dt){t+=dt;water.time.value=t%4000;const d=Math.hypot(eye.x-AT.x,eye.z-AT.z),close=d<(near.visible?66:60);near.visible=close;far.visible=!close;const mist=d<150;for(const s of spray)s.group.visible=mist;
   slow-=dt;if(slow<=0){slow=.4;const w=G.weather?.now;water.wind.value.set((w?.wind||0)*.35,(w?.wind||0)*.10);}bow.tick(G,d,dt);},
  get behind(){const p=G.horse.player.pos;return behind(p.x,W.groundH(p.x,p.z),p.z);}};
}
