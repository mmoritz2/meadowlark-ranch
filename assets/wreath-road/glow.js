/* Light without light sources: a soft shine round every flame (one draw for all of them) and
   a warm pool on the ground below it (one more). The pool multiplies what is already there,
   so stones and grass keep their own colour in it. */
export function createGlow(T,{max=360,uTime}){
 const uDark={value:1},uMin={value:.0016};
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
 const at=new T.InstancedBufferAttribute(new Float32Array(max*4),4),lit=new T.InstancedBufferAttribute(new Float32Array(max*4),4);at.setUsage(T.DynamicDrawUsage);lit.setUsage(T.DynamicDrawUsage);g.setAttribute('at',at);g.setAttribute('lit',lit);g.instanceCount=0;g.boundingSphere=new T.Sphere(new T.Vector3(),1e5);
 const fogU=T.UniformsUtils.clone(T.UniformsLib.fog);
 const m=new T.ShaderMaterial({name:'Wreath Road shine',transparent:true,depthWrite:false,fog:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{...fogU,uTime,uDark,uMin},
  vertexShader:`attribute vec4 at; attribute vec4 lit; uniform float uTime,uMin; varying vec2 vQ; varying vec4 vLit; varying float vFar,vNear;
#include <fog_pars_vertex>
void main(){vQ=position.xy;vLit=lit;vec4 mvPosition=viewMatrix*vec4(at.xyz,1.);float d=-mvPosition.z;
 float s=max(at.w*(1.+d*.006),d*uMin*2.2);vFar=smoothstep(26.,90.,d);vNear=smoothstep(.9,6.5,d);
 mvPosition.xyz-=normalize(mvPosition.xyz)*min(.22,max(0.,d-.3)*.5);mvPosition.xy+=position.xy*s;
 vLit.x*=.93+.05*sin(uTime*9.+lit.y*40.)+.03*sin(uTime*23.+lit.y*90.);
 vLit.x*=smoothstep(.35,1.6,d);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader:`uniform float uDark; varying vec2 vQ; varying vec4 vLit; varying float vFar,vNear;
#include <common>
#include <fog_pars_fragment>
void main(){float r=length(vQ);if(r>1.)discard;float e=1.-r;
 float core=exp(-r*r*46.),halo=e*e*e*(.10+.24*exp(-r*r*7.));
 // far away the flame itself is smaller than a dot: let the shine carry it
 vec3 warm=mix(vec3(1.,.36,.085),vec3(1.,.66,.30),core),cool=mix(vec3(.55,.72,1.),vec3(.92,.96,1.),core);
 vec3 c=mix(warm,cool,vLit.z)*(halo*mix(.22,1.05,vNear)+core*mix(.55,2.6,vFar)*mix(.35,1.,vNear)*(1.-.8*vLit.w))*vLit.x*uDark;
#ifdef USE_FOG
 #ifdef FOG_EXP2
 float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
 #else
 float ff=smoothstep(fogNear,fogFar,vFogDepth);
 #endif
 c*=1.-ff*.75;
#endif
 gl_FragColor=vec4(c,1.);}`});
 const mesh=new T.Mesh(g,m);mesh.name='Wreath Road shine';mesh.frustumCulled=false;mesh.renderOrder=6;mesh.raycast=()=>{};mesh.userData.collisionIgnore=true;
 let n=0;
 return {mesh,uDark,uMin,
  begin(){n=0;},
  add(x,y,z,size,bright,phase=0,cool=0,soft=0){if(n>=max||bright<=.002)return;at.setXYZW(n,x,y,z,size);lit.setXYZW(n,bright,phase,cool,soft);n++;},
  end(){g.instanceCount=n;at.clearUpdateRanges?.();lit.clearUpdateRanges?.();at.addUpdateRange?.(0,n*4);lit.addUpdateRange?.(0,n*4);at.needsUpdate=lit.needsUpdate=true;mesh.visible=n>0;},
  get count(){return n;},dispose(){g.dispose();m.dispose();}};
}
/* Pools of light, laid on the ground as it really is. spots: [[x,z],…]; bright(i) sets one. */
export function createPools(T,{spots,heightAt,uTime,uDark,radius=4.6,cells=10,lift=.045}){
 const N=cells+1,count=spots.length*N*N,pos=new Float32Array(count*3),q=new Float32Array(count*2),lit=new Float32Array(count*2),index=[];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('q',new T.BufferAttribute(q,2));const la=new T.BufferAttribute(lit,2);la.setUsage(T.DynamicDrawUsage);g.setAttribute('lit',la);
 spots.forEach((s,k)=>{const base=k*N*N;for(let r=0;r<cells;r++)for(let c=0;c<cells;c++){const a=base+r*N+c;index.push(a,a+N,a+1,a+1,a+N,a+N+1);}});g.setIndex(index);
 const m=new T.ShaderMaterial({name:'Wreath Road ground light',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uTime,uDark},
  vertexShader:`attribute vec2 q; attribute vec2 lit; varying vec2 vQ; varying vec2 vLit; void main(){vQ=q;vLit=lit;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uTime,uDark; varying vec2 vQ; varying vec2 vLit; void main(){float r2=dot(vQ,vQ);if(r2>1.||vLit.x<.004)discard;
 float fl=.92+.05*sin(uTime*9.+vLit.y*40.)+.03*sin(uTime*23.+vLit.y*90.),edge=(1.-r2)*(1.-r2),k=edge*(.55+2.6/(1.+r2*16.))*vLit.x*fl*uDark;
 gl_FragColor=vec4(vec3(5.6,2.55,.92)*k,1.);}`});
 const mesh=new T.Mesh(g,m);mesh.name='Wreath Road ground light';mesh.renderOrder=3;mesh.raycast=()=>{};mesh.userData.collisionIgnore=true;mesh.visible=false;
 const now=new Float32Array(spots.length);
 return {mesh,
  lay(k){const [x,z]=spots[k],base=k*N*N;for(let r=0;r<N;r++)for(let c=0;c<N;c++){const i=base+r*N+c,u=c/cells*2-1,v=r/cells*2-1,px=x+u*radius,pz=z+v*radius;pos[i*3]=px;pos[i*3+1]=heightAt(px,pz)+lift;pos[i*3+2]=pz;q[i*2]=u;q[i*2+1]=v;lit[i*2+1]=(k*.618)%1;}},
  done(){g.attributes.position.needsUpdate=g.attributes.q.needsUpdate=true;g.computeBoundingSphere();},
  set(k,b){if(Math.abs(now[k]-b)<.004)return false;now[k]=b;const base=k*N*N;for(let i=0;i<N*N;i++)lit[(base+i)*2]=b;return true;},
  push(){la.needsUpdate=true;mesh.visible=now.some(v=>v>0);},dispose(){g.dispose();m.dispose();}};
}
