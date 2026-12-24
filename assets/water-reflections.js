import * as THREE from 'three';

// One nearby water plane, refreshed at most 15 Hz on High. Actual static water
// must overlap the main view/local reflection footprint before scene submission.
// Lower tiers and XR keep the PBR sky reflection.
export function createWaterReflections({scene,renderer,camera,material,levelAt,quality,omitFromReflection=()=>false}) {
  const reflection=material.userData.reflection;
  const target=new THREE.WebGLRenderTarget(640,360,{type:THREE.HalfFloatType,depthBuffer:true});
  target.texture.name='Nearby water reflection';
  reflection.map.value=target.texture;
  const mirror=new THREE.PerspectiveCamera(),textureMatrix=reflection.matrix.value;
  const direction=new THREE.Vector3(),up=new THREE.Vector3(),plane=new THREE.Plane();
  const clip=new THREE.Vector4(),corner=new THREE.Vector4(),normal=new THREE.Vector3(0,1,0);
  let last=-Infinity,lastLevel=Infinity,ticks=0,lastTick=-99,share=0,mirrored=0,away=0,seenAt=0;
  const hidden=[];
  const viewProjection=new THREE.Matrix4(),frustum=new THREE.Frustum(),waterBounds=new WeakMap();
  const state={renders:0,active:false,visible:false,invisibleSkips:0};
  const alive=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true;};
  // Small consecutive triangle blocks keep long river ribbons conservative but
  // useful. Only water geometry is read, once per actual source/version change.
  function blocks(o){
    const g=o.geometry,p=g?.attributes?.position,index=g?.index,start=Math.max(0,Math.floor(g?.drawRange?.start||0));
    if(!g?.isBufferGeometry||!p||p.itemSize!==3||p.isGLBufferAttribute||o.userData.reflectionDynamic||o.isInstancedMesh||o.isSkinnedMesh||o.morphTargetInfluences?.some(v=>v!==0))return null;
    const count=Math.max(0,Math.min(index?index.count:p.count,start+(g.drawRange.count===Infinity?(index?index.count:p.count):g.drawRange.count))-start);
    if(!Number.isFinite(start+count)||start%3||count%3)return null;
    let c=waterBounds.get(o);o.updateWorldMatrix(true,false);
    const sourceSame=c&&c.geometry===g&&c.position===p&&c.array===p.array&&c.version===p.version&&c.dataVersion===(p.data?.version??null)&&c.index===index&&c.indexArray===index?.array&&c.indexVersion===index?.version&&c.start===start&&c.count===count;
    if(!sourceSame){
      const local=[];
      for(let a=start;a<start+count;a+=64*3){
        const b=new THREE.Box3();b.makeEmpty();
        for(let j=a;j<Math.min(start+count,a+64*3);j++){const k=index?index.getX(j):j;corner.set(p.getX(k),p.getY(k),p.getZ(k),1);if(!Number.isFinite(corner.x+corner.y+corner.z))return null;b.expandByPoint(corner);}
        if(!b.isEmpty())local.push(b);
      }
      c={geometry:g,position:p,array:p.array,version:p.version,dataVersion:p.data?.version??null,index,indexArray:index?.array,indexVersion:index?.version,start,count,local,world:local.map(()=>new THREE.Box3()),matrix:null};waterBounds.set(o,c);
    }
    if(!c.matrix||c.matrix.some((v,i)=>v!==o.matrixWorld.elements[i])){for(let i=0;i<c.local.length;i++)c.world[i].copy(c.local[i]).applyMatrix4(o.matrixWorld).expandByScalar(.05);c.matrix=o.matrixWorld.elements.slice();}
    return c.world;
  }
  function waterCanContribute(o,level){
    if(!alive(o)||!o.layers.test(camera.layers))return false;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    if(mats.some(m=>m?.isShaderMaterial||m?.displacementMap))return true;
    const bounds=blocks(o);if(!bounds)return true; // Unsupported water stays eligible.
    return bounds.some(b=>b.max.y>=level-.65&&b.min.y<=level+.65&&b.distanceToPoint(camera.position)<=110.05&&frustum.intersectsBox(b));
  }

  // Water and labels are found once in a while, not by two walks per refresh.
  let waters=[],labels=[],listed=-Infinity;
  const isWater=m=>!!(m?.userData.waterTime||m?.userData.reflection);
  function list(now){
    if(now-listed<900&&now>=listed)return;
    listed=now;waters=[];labels=[];
    scene.traverse(o=>{
      if(!o.isMesh&&!o.isSprite)return;
      const mats=Array.isArray(o.material)?o.material:[o.material];
      if(mats.some(isWater)){if(o.isMesh)waters.push(o);else labels.push(o);}
      else if(omitFromReflection(o)||mats.some(m=>m?.name==='World | floating label'))labels.push(o);
    });
  }
  // Rough share of the screen a stretch of water fills. A ditch far away does not
  // justify drawing the world a second time; the sky reflection fades in instead.
  function screenShare(o){
    const c=waterBounds.get(o);if(!c)return 1;
    const focal=1/Math.tan(camera.fov*Math.PI/360);let sum=0;
    for(const b of c.world){
      if(!frustum.intersectsBox(b))continue;
      const d=Math.max(1,b.distanceToPoint(camera.position)),rise=Math.min(1,Math.max(.05,Math.abs(camera.position.y-b.max.y)/d));
      sum+=(b.max.x-b.min.x)*(b.max.z-b.min.z)*rise*focal*focal/(d*d*4*camera.aspect);if(sum>.2)break;
    }
    return sum;
  }

  // In a trick seen in first person the view goes round faster than the picture is renewed, and the picture's edge would
  // cut straight across the water. So it fades out as the view leaves the level one (userData.level) and comes back
  // softly afterwards; in between nothing is drawn for it. A picture that belongs to another level is not shown:
  // that is what the water's own shader fades by, so the level is moved away from it.
  function fadeAway(now){
    const level=camera.userData.level,x=level?Math.max(0,Math.min(1,(level.angleTo(camera.quaternion)-.02)/.18)):0;
    away=Math.max(x*x*(3-2*x),away-Math.max(0,now-seenAt)/350);seenAt=now;return away;
  }

  return {
    state,
    update(now=performance.now()) {
      ticks++;fadeAway(now);
      if(quality()!=='high'||renderer.xr.isPresenting){state.active=false;reflection.amount.value=0;return;}
      const water=levelAt(camera.position.x,camera.position.z);
      const active=quality()==='high'&&!renderer.xr.isPresenting&&water.distance<48&&camera.position.y>water.level+.08;
      state.active=active;reflection.amount.value=active?1:0;
      if(!active)return;
      if(away>=1){reflection.amount.value=0;return;}
      reflection.level.value=mirrored+.8*away;
      // Never more than every third frame, however slowly the frames arrive.
      reflection.amount.value=share;
      if((now-last<(water.refreshIntervalMs||66)||ticks-lastTick<3)&&Math.abs(lastLevel-water.level)<.04)return;
      camera.updateMatrixWorld();viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(viewProjection);
      list(now);let visibleWater=false,covers=0;
      for(const o of waters){
        if(!o.visible||!o.parent||!waterCanContribute(o,water.level))continue;
        visibleWater=true;covers+=screenShare(o);
      }
      const fade=Math.max(0,Math.min(1,(covers-.004)/.008));share=reflection.amount.value=fade*fade*(3-2*fade);
      if(visibleWater&&share===0){last=now;lastTick=ticks;lastLevel=water.level;state.visible=false;return;}
      state.visible=visibleWater;if(!visibleWater){state.invisibleSkips++;return;}
      last=now;lastTick=ticks;lastLevel=water.level;
      mirrored=water.level;reflection.level.value=mirrored+.8*away;
      camera.updateMatrixWorld();camera.getWorldDirection(direction);
      mirror.position.copy(camera.position);mirror.position.y=2*water.level-camera.position.y;
      direction.y=-direction.y;
      up.set(0,1,0).transformDirection(camera.matrixWorld);up.y=-up.y;mirror.up.copy(up);
      mirror.lookAt(direction.add(mirror.position));
      mirror.near=camera.near;mirror.far=camera.far;
      mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.updateMatrixWorld();
      textureMatrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
        .multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
      plane.set(normal,-water.level+.025).applyMatrix4(mirror.matrixWorldInverse);
      clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
      const projection=mirror.projectionMatrix.elements;
      corner.set((Math.sign(clip.x)+projection[8])/projection[0],
        (Math.sign(clip.y)+projection[9])/projection[5],-1,(1+projection[10])/projection[14]);
      clip.multiplyScalar(2/clip.dot(corner));
      projection[2]=clip.x;projection[6]=clip.y;projection[10]=clip.z+1-.001;projection[14]=clip.w;
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
      // Hide water skins to avoid attachment feedback, and omit floating UI labels.
      hidden.length=0;
      for(const o of waters)if(o.visible){hidden.push(o);o.visible=false;}
      for(const o of labels)if(o.visible){hidden.push(o);o.visible=false;}
      const previousTarget=renderer.getRenderTarget(),shadowUpdate=renderer.shadowMap.autoUpdate;
      const callback=scene.onBeforeRender,xr=renderer.xr.enabled,selfMask=renderer.cullSelfMask,treeMask=renderer.cullTreeMask;
      try {
        renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=false;renderer.cullSelfMask=selfMask|64;renderer.cullTreeMask=treeMask|128;scene.onBeforeRender=()=>{};
        renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,mirror);state.renders++;
      } finally {
        for(const o of hidden)o.visible=true;
        scene.onBeforeRender=callback;renderer.shadowMap.autoUpdate=shadowUpdate;renderer.cullSelfMask=selfMask;renderer.cullTreeMask=treeMask;renderer.xr.enabled=xr;
        renderer.setRenderTarget(previousTarget);
      }
    },
    dispose(){target.dispose();},
  };
}
