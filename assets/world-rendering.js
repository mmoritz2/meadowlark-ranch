import {riderMaterialLifecycle15} from './rider-material-lifecycle.js?v=character-polish-20261009';
import * as THREE from 'three';
import {createRiderAOReception} from './rider-ao-reception.js?v=character-polish-20261009';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

// Read the existing scene depth immediately after RenderPass. There is no second
// geometry render: alpha-tested foliage, animated horses and buildings all share
// the same depth and silhouette as the visible frame.
let activeOwner=null;
export function createWorldFinish({composer, camera}) {
  // A single main-world pipeline owns the receiver; replay its live rig set once.
  activeOwner?.dispose();
  const depthOwners=[];
  for (const target of [composer.renderTarget1, composer.renderTarget2]) {
    if (!target.depthTexture) {
      const texture=new THREE.DepthTexture(target.width,target.height,THREE.UnsignedIntType);
      texture.name='World contact depth';
      texture.minFilter=texture.magFilter=THREE.NearestFilter;
      depthOwners.push({target,texture,previous:null});target.depthTexture=texture;
    }
  }
  // Two steps. First a half-size occlusion image, whose sample ring turns from
  // pixel to pixel; then a depth-aware 4x4 average over exactly one turn of that
  // pattern. A single fixed ring, as used before, printed every strap, rein and
  // pad edge twelve more times on the surface behind it.
  // The third channel holds how much open sky lies between a pixel and the sun,
  // for the shafts of light: at half size and averaged with the rest it is free
  // of grain and costs a quarter as much.
  const occlusionTarget=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false});
  occlusionTarget.texture.name='World contact occlusion';
  const shared={
    tDepth: {value: null},
    resolution: {value: new THREE.Vector2()},
    inverseProjection: {value: new THREE.Matrix4()},
    projection: {value: new THREE.Matrix4()},
    radius: {value: 1.15}, strength: {value: .72}, sampleCount: {value: 12},
    airSun: {value: new THREE.Vector3(0,1,0)}, airUp: {value: new THREE.Vector3(0,1,0)}, airColor: {value: new THREE.Color(0,0,0)},
    airDensity: {value: 0}, sunScreen: {value: new THREE.Vector3()}, shaftSteps: {value: 10},
  };
  const occlusionMaterial=new THREE.ShaderMaterial({
    name:'World contact occlusion',uniforms:shared,depthTest:false,depthWrite:false,
    vertexShader: `void main(){gl_Position=vec4(position.xy,0.0,1.0);}`,
    fragmentShader: `precision highp float;
      uniform sampler2D tDepth;
      uniform vec2 resolution;
      uniform mat4 inverseProjection, projection;
      uniform float radius, strength;
      uniform int sampleCount,shaftSteps;
      uniform vec3 sunScreen;
      vec3 viewPoint(vec2 uv,float depth){
        vec4 p=inverseProjection*vec4(uv*2.0-1.0,depth*2.0-1.0,1.0);
        return p.xyz/p.w;
      }
      vec3 at(vec2 uv){return viewPoint(uv,texture2D(tDepth,uv).x);}
      float bayer2(vec2 a){a=mod(floor(a),2.0);return fract(a.x*.5+a.y*a.y*.75);}
      // Walk from the pixel toward the sun's place in the picture and count sky.
      float openToSun(vec2 uv0,float start){
        if(sunScreen.z<=0.0||shaftSteps<1)return 1.0;
        vec2 way=sunScreen.xy-uv0,stride=way*min(1.0,.55/max(length(way),.001))/float(shaftSteps);
        float seen=0.0;
        for(int i=0;i<10;i++){
          if(i>=shaftSteps)break;
          vec2 uv=uv0+stride*(float(i)+start);
          seen+=uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0?1.0:step(.999999,texture2D(tDepth,uv).x);
        }
        return seen/float(shaftSteps);
      }
      void main(){
        // A half-size pixel centre lies on the corner of four depth texels, where
        // nearest lookup is a coin toss. Read one definite texel of the four.
        vec2 texel=1.0/resolution,uv0=(floor(gl_FragCoord.xy)*2.0+.5)*texel;
        float depth=texture2D(tDepth,uv0).x;
        float order=bayer2(floor(gl_FragCoord.xy)*.5)*.25+bayer2(gl_FragCoord.xy);
        float seen=openToSun(uv0,order+.03125);
        if(depth>=.999999){gl_FragColor=vec4(1.0,1.0e4,seen,1.0);return;}
        vec3 p=viewPoint(uv0,depth);
        if(-p.z>=150.0){gl_FragColor=vec4(1.0,-p.z,seen,1.0);return;}
        // Choose the nearest neighbour on each axis: derivatives across a horse's
        // silhouette would invent a tilted normal and put a dark halo on the sky.
        vec3 l=at(uv0-vec2(texel.x,0.0)), r=at(uv0+vec2(texel.x,0.0));
        vec3 b=at(uv0-vec2(0.0,texel.y)), t=at(uv0+vec2(0.0,texel.y));
        vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p;
        vec3 dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p;
        vec3 n=normalize(cross(dx,dy));
        if(dot(n,-p)<0.0)n=-n;
        float worldRadius=min(radius,max(.22,-p.z*.055));
        vec2 screenRadius=vec2(projection[0][0],projection[1][1])*worldRadius/max(-p.z,.1)*.5;
        screenRadius=min(screenRadius,vec2(90.0)/resolution);
        // Ordered 4x4 turn and reach, fixed to the screen: the average below
        // covers every value once, so nothing flickers from frame to frame.
        float turn=order*6.2831853,reach=fract(order*7.0+.03125);
        float occlusion=0.0;
        for(int i=0;i<12;i++){
          if(i>=sampleCount)break;
          float f=(float(i)+reach)/float(sampleCount);
          float a=float(i)*2.39996323+turn;
          vec2 uv=uv0+vec2(cos(a),sin(a))*sqrt(f)*screenRadius;
          // Samples outside the image never clamp to a false wall.
          if(uv.x<=0.0||uv.y<=0.0||uv.x>=1.0||uv.y>=1.0)continue;
          float sd=texture2D(tDepth,uv).x;
          if(sd>=.999999)continue;
          vec3 delta=viewPoint(uv,sd)-p;
          float d=length(delta);
          float horizon=max(0.0,dot(n,delta)/max(d,.001)-.105);
          float falloff=1.0-smoothstep(worldRadius*.20,worldRadius*1.7,d);
          occlusion+=horizon*falloff;
        }
        float ao=1.0-clamp(occlusion/float(sampleCount)*strength*4.4,0.0,.46);
        ao=mix(1.0,ao,1.0-smoothstep(65.0,150.0,-p.z));
        gl_FragColor=vec4(ao,-p.z,seen,1.0);
      }`,
  });
  const occlusionQuad=new FullScreenQuad(occlusionMaterial);
  const pass = new ShaderPass({
    name: 'World contact shading',
    uniforms: {
      tDiffuse: {value: null}, tOcclusion: {value: null}, riderAOReceptionEnabled:{value:1}, riderAOReceptionDebug:{value:0},
      occlusionTexel: {value: new THREE.Vector2()},
    },
    vertexShader: `varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `precision highp float;
      varying vec2 vUv;
      uniform sampler2D tDiffuse, tDepth, tOcclusion;
      uniform float riderAOReceptionEnabled,riderAOReceptionDebug;
      uniform vec2 occlusionTexel;
      uniform mat4 inverseProjection;
      uniform vec3 airSun,airUp,airColor,sunScreen;
      uniform float airDensity;
      // Sunlight scattered by the air between the eye and whatever is seen.
      // The scene fog fades distance to one sky colour; this adds the part of
      // haze that depends on looking toward the sun, and where trees or roofs
      // stand in front of it, the shafts between them. p is a view-space point.
      vec3 sunInAir(vec3 p,bool sky,float seen){
        if(airColor.r+airColor.g+airColor.b<=0.0)return vec3(0.0);
        vec3 look=normalize(p);
        float toward=max(dot(look,airSun),0.0);
        float open=sky?exp(-max(dot(look,airUp),0.0)*7.0):1.0-exp(-length(p)*airDensity*2.2);
        float glow=toward*toward;glow=.10*glow+.45*glow*glow*glow+.60*pow(toward,40.0);
        float clear=mix(1.0,mix(.35,1.35,seen),sunScreen.z*toward);
        // Shafts hang in the near air too, not only in the far haze.
        open=max(open,.16*sunScreen.z*seen*toward);
        return airColor*open*glow*clear;
      }
      void main(){
        vec4 source=texture2D(tDiffuse,vUv);
        float depth=texture2D(tDepth,vUv).x;
        // The opaque main-world target uses alpha solely for receiver metadata.
        // Filtering the -32 rider marker against +1 scenery can cross zero;
        // decode the complete range before any bloom/output pass sees it.
        float receiverCoverage=riderAOReceptionEnabled>.5?clamp((source.a+32.0)/33.0,0.0,1.0):1.0;
        float outputAlpha=riderAOReceptionEnabled>.5?1.0:source.a;
        if(riderAOReceptionDebug>.5){gl_FragColor=vec4(mix(vec3(0),vec3(0,1,0),1.0-receiverCoverage),1.0);return;}
        if(receiverCoverage<=0.0){gl_FragColor=vec4(source.rgb,outputAlpha);return;}
        bool sky=depth>=.999999;
        vec4 h=inverseProjection*vec4(vUv*2.0-1.0,min(depth,.9999995)*2.0-1.0,1.0);
        vec3 p=h.xyz/h.w;
        float z=-p.z;
        // Nothing to average where there is neither contact shade nor a shaft.
        if((sky||z>=150.0)&&sunScreen.z<=0.0){gl_FragColor=vec4(source.rgb+sunInAir(p,sky,1.0),outputAlpha);return;}
        vec2 origin=(floor(vUv/occlusionTexel-.5)-1.0+.5)*occlusionTexel;
        float total=0.0,weight=0.0,seen=0.0,tolerance=.035+z*.012;
        for(int y=0;y<4;y++)for(int x=0;x<4;x++){
          vec3 s=texture2D(tOcclusion,origin+vec2(float(x),float(y))*occlusionTexel).xyz;
          float w=max(1.0e-4,1.0-abs(s.y-z)/tolerance);
          total+=s.x*w;weight+=w;seen+=s.z;
        }
        vec3 air=sunInAir(p,sky,seen/16.0);
        if(sky){gl_FragColor=vec4(source.rgb+air,outputAlpha);return;}
        float ao=total/weight;
        // Contact shade belongs to skylight: full in the open shade, lighter on
        // a surface the sun is striking, and none on lamps and lit windows.
        float light=max(source.r,max(source.g,source.b));
        float skylit=(1.0-.55*smoothstep(.25,.9,light))*(1.0-smoothstep(1.8,4.0,light));
        // Slightly warm, because what little light arrives has bounced.
        vec3 shade=mix(vec3(1.0),vec3(ao*.985+.015,ao,ao*.985+.015),skylit);
        if(receiverCoverage<1.0)shade=mix(vec3(1.0),shade,receiverCoverage);
        gl_FragColor=vec4(source.rgb*shade+air,outputAlpha);
      }`,
  });
  Object.assign(pass.uniforms,shared);
  pass.material.depthTest = false;
  pass.material.depthWrite = false;
  pass.setSize = (w,h) => {
    pass.uniforms.resolution.value.set(w,h);
    const hw=Math.max(1,Math.ceil(w/2)),hh=Math.max(1,Math.ceil(h/2));
    occlusionTarget.setSize(hw,hh);pass.uniforms.occlusionTexel.value.set(1/hw,1/hh);
  };
  const render = pass.render.bind(pass);
  // Set by the atmosphere each step: where the sun is, its colour, how much of
  // it the air holds, and the scene fog density the haze should agree with.
  const air={sun:new THREE.Vector3(0,1,0),color:new THREE.Color(1,1,1),amount:0,density:.0015};
  const aim=new THREE.Vector3();
  function placeSun(){
    const u=pass.uniforms,rotation=camera.matrixWorldInverse;
    u.airSun.value.copy(air.sun).transformDirection(rotation);
    u.airUp.value.set(0,1,0).transformDirection(rotation);
    u.airColor.value.copy(air.color).multiplyScalar(Math.max(0,air.amount));
    u.airDensity.value=air.density;
    // Shafts only while the sun is in front of the lens and close to the frame.
    const s=u.airSun.value,screen=u.sunScreen.value.set(0,0,0);
    if(quality==='high'&&s.z<-.05&&air.sun.y>-.02){
      aim.copy(s).multiplyScalar(1000).applyMatrix4(camera.projectionMatrix);
      const x=aim.x*.5+.5,y=aim.y*.5+.5,off=Math.max(0,Math.abs(aim.x)-1,Math.abs(aim.y)-1);
      screen.set(x,y,Math.max(0,1-off/.7)*Math.min(1,air.amount/.25));
    }
  }
  pass.render = (renderer, write, read, ...args) => {
    pass.uniforms.tDepth.value = read.depthTexture;
    pass.uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse);
    pass.uniforms.projection.value.copy(camera.projectionMatrix);
    placeSun();
    const previousAutoClear=renderer.autoClear;renderer.autoClear=false;
    renderer.setRenderTarget(occlusionTarget);occlusionQuad.render(renderer);renderer.autoClear=previousAutoClear;
    pass.uniforms.tOcclusion.value=occlusionTarget.texture;
    render(renderer, write, read, ...args);
  };
  const renderPass=composer.passes.find(p=>p.scene&&p.camera===camera);
  if(!renderPass)throw Error('Main world RenderPass required');
  composer.insertPass(pass,composer.passes.indexOf(renderPass)+1);
  const lifecycle=composer.__riderMaterialLifecycle || riderMaterialLifecycle15;
  let receiver;
  // Dispose the old receiver BEFORE the next factory wraps a reused RenderPass.
  const subscription=lifecycle.replaceReceiver(()=>receiver=createRiderAOReception({THREE,renderPass,contactPass:pass}));
  composer.__riderAOReception=receiver;
  composer.__riderMaterialLifecycle=lifecycle;
  let disposed=false,quality='high';
  const originalComposerDispose=composer.dispose;
  const owner={
    registerRider:rig=>lifecycle.trackRig(rig),
    unregisterRider:rig=>lifecycle.dropRig(rig),
    dispose(){
      if(disposed)return false;disposed=true;
      subscription.dispose();composer.removePass(pass);pass.dispose();occlusionTarget.dispose();occlusionMaterial.dispose();occlusionQuad.dispose();
      for(const{target,texture,previous}of depthOwners){if(target.depthTexture===texture)target.depthTexture=previous;texture.dispose();}
      if(composer.dispose===composerDispose)composer.dispose=originalComposerDispose;
      if(composer.__worldFinish18===owner)delete composer.__worldFinish18;
      if(composer.__riderAOReception===receiver)delete composer.__riderAOReception;
      if(activeOwner===owner)activeOwner=null;
      return true;
    },
    inspect:()=>({disposed,quality,receiver:receiver.inspect(),lifecycle:lifecycle.inspect(),ownedPassCount:composer.passes.filter(p=>p===pass).length}),
    pass,air,
    setQuality(tier) {
      quality=tier;pass.enabled = tier !== 'low';
      pass.uniforms.sampleCount.value = tier === 'high' ? 12 : 6;
      pass.uniforms.strength.value = tier === 'high' ? .72 : .60;
      pass.uniforms.shaftSteps.value = tier === 'high' ? 10 : 0;
    },
  };
  const composerDispose=function(...args){owner.dispose();return originalComposerDispose.apply(this,args);};
  composer.dispose=composerDispose;composer.__worldFinish18=owner;activeOwner=owner;
  return owner;
}
