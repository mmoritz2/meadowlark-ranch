/* Breath you can see. In the cold, and early in the morning, a small cloud leaves the horse's nostrils, stands a moment
   and is gone; the faster the ride, the quicker it comes. One draw for everybody near you. */
export function createBreath({THREE:T,scene,count=48}){
 const geo=new T.InstancedBufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));geo.setIndex([0,1,2,0,2,3]);
 const from=new Float32Array(count*4),way=new Float32Array(count*4),A=new T.InstancedBufferAttribute(from,4),B=new T.InstancedBufferAttribute(way,4);for(let i=0;i<count;i++)from[i*4+3]=-99;
 A.setUsage(T.DynamicDrawUsage);B.setUsage(T.DynamicDrawUsage);geo.setAttribute('at',A);geo.setAttribute('way',B);geo.instanceCount=count;
 const u={now:{value:0},color:{value:new T.Color('#eef3f8')}};
 const mat=new T.ShaderMaterial({name:'Breath in the cold',uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`uniform float now;attribute vec4 at,way;varying vec2 vP;varying float vA;varying float vSeed;
   void main(){float age=(now-at.w)/1.35;vP=position.xy;vSeed=way.w;
    float slow=1.-exp(-age*2.6);vec3 p=at.xyz+way.xyz*slow*.42+vec3(0.,.10*age*age,0.);
    float r=mix(.030,.19,sqrt(clamp(age,0.,1.)));vA=age<0.||age>1.?0.:smoothstep(0.,.10,age)*pow(1.-age,1.5);
    vec4 v=viewMatrix*vec4(p,1.);vA*=smoothstep(.35,.9,-v.z);v.xy+=position.xy*r;gl_Position=vA>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);}`,
  fragmentShader:`uniform vec3 color;varying vec2 vP;varying float vA;varying float vSeed;
   float n(vec2 p){return .5+.25*(sin(p.x*3.1+vSeed*9.)*cos(p.y*2.7-vSeed*7.)+sin(p.x*6.3-p.y*4.9+vSeed*17.)*.6);}
   void main(){float d=length(vP);float a=smoothstep(1.,.12,d+.34*(n(vP*1.6)-.5))*vA*.40;if(a<.004)discard;gl_FragColor=vec4(color,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(geo,mat);mesh.name='Breath in the cold';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=7;mesh.raycast=()=>{};scene.add(mesh);
 let clock=0,next=0,quiet=9;const waits=new WeakMap(),h=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),fwd=new T.Vector3(),side=new T.Vector3();
 function puff(rig,speed,wind){
  const bone=rig?.boneMap?.[rig.profile?.nativeHeadBone||'DEF-head'];if(!bone)return false;const root=rig.scene||rig.root;if(!root)return false;
  bone.matrixWorld.decompose(h,q,s);root.getWorldQuaternion(q);fwd.set(0,0,1).applyQuaternion(q);side.set(1,0,0).applyQuaternion(q);const size=(rig.profile.withersM||1.53)/1.53;
  const tip=nostrils(rig,bone);
  for(const k of [-1,1]){const i=next;next=(next+1)%count;from[i*4]=tip.x+side.x*k*.045*size;from[i*4+1]=tip.y;from[i*4+2]=tip.z+side.z*k*.045*size;from[i*4+3]=clock+(k>0?.02:0);
   way[i*4]=fwd.x*(.9+speed)+side.x*k*.5+wind*.9;way[i*4+1]=-.38;way[i*4+2]=fwd.z*(.9+speed)+side.z*k*.5+wind*.3;way[i*4+3]=Math.random();}
  A.needsUpdate=true;B.needsUpdate=true;return true;
 }
 /* the end of the nose, in the head bone's own measure: found once for each body */
 const noses=new WeakMap(),out=new T.Vector3();
 function nostrils(rig,bone){
  let p=noses.get(rig.skin?.geometry||bone);
  if(!p){p=new T.Vector3(0,.5,0);const g=rig.skin?.geometry,sk=rig.skin?.skeleton,bi=sk?.bones.indexOf(bone)??-1;
   if(g&&bi>=0){const pos=g.attributes.position,ix=g.attributes.skinIndex,w=g.attributes.skinWeight,m=new T.Matrix4().multiplyMatrices(sk.boneInverses[bi],rig.skin.bindMatrix),best=[];const v=new T.Vector3();
    for(let i=0;i<pos.count;i+=3){let on=0;for(let k=0;k<4;k++)if(ix.getComponent(i,k)===bi)on+=w.getComponent(i,k);if(on<.35)continue;v.fromBufferAttribute(pos,i).applyMatrix4(m);best.push([v.length(),v.x,v.y,v.z]);}
    best.sort((a,b)=>b[0]-a[0]);const top=best.slice(0,Math.max(6,Math.min(40,best.length*.04|0)));if(top.length){p.set(0,0,0);for(const t of top)p.add(v.set(t[1],t[2],t[3]));p.divideScalar(top.length).multiplyScalar(.96);}}
   noses.set(rig.skin?.geometry||bone,p);}
  return out.copy(p).applyMatrix4(bone.matrixWorld);
 }
 return {mesh,count,nostrils,tick(dt,{cold,riders=[],wind=0,light=1}){
  clock+=dt;u.now.value=clock;u.color.value.set('#eef3f8').multiplyScalar(light);let made=0;
  if(cold>.05)for(const {rig,speed=0} of riders){if(!rig?.ready&&!rig?.scene)continue;let w=waits.get(rig);if(w===undefined)w=Math.random()*1.5;w-=dt;if(w<=0){if(puff(rig,Math.abs(speed)*.55,wind))made++;w=speed>6?.62:speed>2?1.05:2.5+Math.random()*.7;w/=.6+.4*cold;}waits.set(rig,w);}
  quiet=made?0:quiet+dt;mesh.visible=quiet<1.6;return made;
 },dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();}};
}
